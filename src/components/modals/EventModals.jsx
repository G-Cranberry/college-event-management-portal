import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { sanitizeFields } from "../../data/defaults";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";
import { sendOwlWithRetry } from "../../services/promisesService";
import { buildCertificateSVG, downloadCertificateFile } from "../../utils/certificates";
import { QrCode } from "../QrCode";

export function EventDetailModal({ eventId }) {
  const { user, isOrganiser, profileComplete } = useAuth();
  const { events, registrations, isOwnEvent, openModal, cancelRegistration, closeModal, showToast } = usePortal();
  const navigate = useNavigate();

  const event = events.find((e) => e.id === eventId);
  if (!event) return null;

  const isRegistered = registrations.includes(event.id);
  const mode = event.registrationMode || "individual";
  const teamText =
    mode === "team"
      ? `Team registration · ${event.teamMin || 2}-${event.teamMax || 4} members`
      : "Individual registration";

  return (
    <>
      <p className="eyebrow">
        {event.category} · {event.organiser}
      </p>
      <h2>{event.title}</h2>
      <p>{event.description}</p>
      <div className="detail-list">
        <div className="detail-row">
          <span>Date</span>
          <strong>{event.date}</strong>
        </div>
        <div className="detail-row">
          <span>Time</span>
          <strong>{event.time}</strong>
        </div>
        <div className="detail-row">
          <span>Venue</span>
          <strong>{event.venue}</strong>
        </div>
        <div className="detail-row">
          <span>Registration</span>
          <strong>{teamText}</strong>
        </div>
        <div className="detail-row">
          <span>Capacity</span>
          <strong>
            {event.registered} / {event.seats}
          </strong>
        </div>
      </div>

      {!isOrganiser &&
        (isOwnEvent(event) ? (
          <p className="scan-note">You created this event, so you can't register for it as a participant.</p>
        ) : (
          <button
            type="button"
            className={`btn ${isRegistered ? "btn-light" : "btn-dark"}`}
            onClick={() => {
              if (!user) {
                closeModal();
                showToast("Please sign in to register for events.");
                navigate("/signin");
                return;
              }
              if (!profileComplete) {
                closeModal();
                showToast("Complete your profile before registering for events.");
                navigate("/profile?complete=1");
                return;
              }
              if (isRegistered) {
                cancelRegistration(event.id);
                closeModal();
              } else {
                openModal("registerEvent", { eventId: event.id });
              }
            }}
          >
            {isRegistered ? "Cancel registration" : "Register now ↗"}
          </button>
        ))}
    </>
  );
}

export function RegisterEventModal({ eventId }) {
  const { user, displayName } = useAuth();
  const { events, registrations, registrationDetails, registerForEvent, openModal, showToast } = usePortal();

  const event = events.find((e) => e.id === eventId);
  if (!event || registrations.includes(eventId)) return null;

  const mode = event.registrationMode || "individual";
  const teamMin = event.teamMin || 2;
  const teamMax = event.teamMax || 4;
  const fields = sanitizeFields(event.formFields, mode);
  const saved = registrationDetails[eventId] || {};

  const initialAnswer = (m, f) => {
    const list = m === 1 && !(saved.memberList && saved.memberList.length)
      ? saved.answers
      : (saved.memberList || [])[m - 1]?.answers;
    const hit = (list || []).find((a) => a.id === f.id);
    if (hit) return hit.value;
    if (m === 1) {
      if (f.id === "name") return user?.name || displayName || "";
      if (f.id === "email") return user?.email || "";
      if (f.id === "college") return user?.college || "";
    }
    return "";
  };

  const [teamName, setTeamName] = useState(saved.teamName || "");
  const [teamSize, setTeamSize] = useState(() =>
    Math.min(teamMax, Math.max(teamMin, Number(saved.teamSize) || teamMin))
  );
  const [answersMap, setAnswersMap] = useState(() => {
    const init = {};
    const count = mode === "team" ? teamMax : 1;
    for (let m = 1; m <= count; m++) {
      init[m] = {};
      fields.forEach((f) => {
        init[m][f.id] = initialAnswer(m, f);
      });
    }
    return init;
  });

  const setFieldVal = (m, fid, val) => {
    setAnswersMap((prev) => ({
      ...prev,
      [m]: { ...(prev[m] || {}), [fid]: val }
    }));
  };

  const addMemberSlot = () => {
    if (teamSize >= teamMax) {
      showToast(`You can add up to ${teamMax} members for this event.`);
      return;
    }
    const nextSize = teamSize + 1;
    setAnswersMap((prev) => {
      if (prev[nextSize]) return prev;
      const blank = {};
      fields.forEach((f) => {
        blank[f.id] = initialAnswer(nextSize, f);
      });
      return { ...prev, [nextSize]: blank };
    });
    setTeamSize(nextSize);
  };

  const removeMemberSlot = (memberIdx) => {
    if (teamSize <= teamMin || memberIdx <= teamMin) return;
    setAnswersMap((prev) => {
      const next = {};
      let target = 1;
      for (let i = 1; i <= teamSize; i++) {
        if (i === memberIdx) continue;
        next[target++] = prev[i] || {};
      }
      for (let i = target; i <= teamMax; i++) {
        next[i] = prev[i + 1] || {};
      }
      return next;
    });
    setTeamSize((prev) => Math.max(teamMin, prev - 1));
  };

  const collectMember = (m) => {
    const who = m > 1 ? `Member ${m}: ` : "";
    const answers = [];
    for (const f of fields) {
      const value = String(answersMap[m]?.[f.id] || "").trim();
      if (f.required && !value) return { error: `${who}${f.label} is required.` };
      if (value) {
        if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return { error: `${who}enter a valid email for "${f.label}".` };
        }
        if (f.type === "tel" && !/^\d{10}$/.test(value)) {
          return { error: `${who}enter a valid 10-digit phone number (digits only) for "${f.label}".` };
        }
        if (f.type === "number" && !Number.isFinite(Number(value))) {
          return { error: `${who}"${f.label}" must be a number.` };
        }
        if (f.type === "select" && !(f.options || []).includes(value)) {
          return { error: `${who}choose an option for "${f.label}".` };
        }
      }
      answers.push({
        id: f.id,
        label: f.label,
        value: f.type === "textarea" ? value.slice(0, 1000) : value.slice(0, 200)
      });
    }
    const pick = (key) => (answers.find((a) => a.id === key) || {}).value || "";
    return {
      member: { name: pick("name"), email: pick("email").toLowerCase(), answers }
    };
  };

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (event.registered >= event.seats) {
      showToast("This event is currently full.");
      return;
    }

    const answerOf = (member, key) => (member.answers.find((a) => a.id === key) || {}).value || "";
    let data;

    if (mode === "team") {
      if (!Number.isInteger(teamSize) || teamSize < teamMin || teamSize > teamMax) {
        showToast(`Team size must be between ${teamMin} and ${teamMax} members.`);
        return;
      }
      if (!teamName.trim()) {
        showToast("Please enter a team name.");
        return;
      }
      const memberList = [];
      const seen = new Set();
      for (let m = 1; m <= teamSize; m++) {
        const res = collectMember(m);
        if (res.error) {
          showToast(res.error);
          return;
        }
        if (seen.has(res.member.email)) {
          showToast(`${res.member.email} is listed more than once.`);
          return;
        }
        seen.add(res.member.email);
        memberList.push(res.member);
      }
      const lead = memberList[0];
      data = {
        name: lead.name,
        email: lead.email,
        college: answerOf(lead, "college") || user?.college || "",
        mode,
        phone: answerOf(lead, "phone"),
        teamName: teamName.trim(),
        teamSize,
        members: memberList.map((x) => `${x.name}, ${x.email}`).join("\n"),
        memberList,
        answers: lead.answers
      };
    } else {
      const res = collectMember(1);
      if (res.error) {
        showToast(res.error);
        return;
      }
      data = {
        name: res.member.name,
        email: res.member.email,
        college: answerOf(res.member, "college") || user?.college || "",
        mode,
        phone: answerOf(res.member, "phone"),
        teamName: "",
        teamSize: 0,
        members: "",
        answers: res.member.answers
      };
    }

    setSubmitting(true);
    try {
      if (await registerForEvent(eventId, data)) {
        openModal("registrationSuccess", { eventId });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (f, m) => {
    const val = answersMap[m]?.[f.id] || "";
    const isPhone = f.type === "tel";
    return (
      <label key={`${m}-${f.id}`} className={`form-field ${f.type === "textarea" ? "full" : ""}`}>
        <span>
          {f.label}
          {f.required ? (
            <em className="req-mark" aria-label="important">
              {" "}*
            </em>
          ) : (
            <small className="opt-mark"> (optional)</small>
          )}
        </span>
        {f.type === "textarea" ? (
          <textarea required={f.required} value={val} onChange={(e) => setFieldVal(m, f.id, e.target.value)} />
        ) : f.type === "select" ? (
          <select required={f.required} value={val} onChange={(e) => setFieldVal(m, f.id, e.target.value)}>
            <option value="">Select…</option>
            {(f.options || []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={f.type}
            inputMode={isPhone ? "numeric" : undefined}
            maxLength={isPhone ? 10 : undefined}
            pattern={isPhone ? "\\d{10}" : undefined}
            placeholder={isPhone ? "10-digit mobile number" : undefined}
            title={isPhone ? "Enter a 10-digit phone number (digits only)" : undefined}
            required={f.required}
            value={val}
            onChange={(e) =>
              setFieldVal(
                m,
                f.id,
                isPhone ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value
              )
            }
          />
        )}
        {isPhone && val.length > 0 && val.length !== 10 && (
          <small className="field-hint-warn">Phone number must be exactly 10 digits ({val.length}/10).</small>
        )}
      </label>
    );
  };

  return (
    <>
      <p className="eyebrow">REGISTRATION · {event.category}</p>
      <h2>Join {event.title}.</h2>
      <p>
        Fill in the details below. Fields marked with <em className="req-mark">*</em> are important. Your pass will be
        generated in your Passbook once submitted.
      </p>
      <form className="registration-form" onSubmit={handleSubmit}>
        <div className="registration-mode-row">
          <button type="button" className={`mode-chip ${mode === "individual" ? "active" : ""}`} disabled>
            Individual
          </button>
          <button type="button" className={`mode-chip ${mode === "team" ? "active" : ""}`} disabled>
            Team
          </button>
        </div>

        {mode === "team" ? (
          <>
            <div className="team-config-note">
              <strong>
                Team size: {teamMin}–{teamMax} members ({teamSize} added)
              </strong>
              <span>
                Minimum {teamMin} members required. Use “+ Add member” below to add up to {teamMax} members.
              </span>
            </div>
            <label className="form-field">
              <span>
                Team name
                <em className="req-mark" aria-label="important">
                  {" "}*
                </em>
              </span>
              <input
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Byte Force"
              />
            </label>
            <label className="form-field">
              <span>
                Team size
                <em className="req-mark" aria-label="important">
                  {" "}*
                </em>
              </span>
              <select value={teamSize} onChange={(e) => setTeamSize(Number(e.target.value))}>
                {Array.from({ length: teamMax - teamMin + 1 }, (_, k) => teamMin + k).map((n) => (
                  <option key={n} value={n}>
                    {n} member{n === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </label>
            <div className="member-stack">
              {Array.from({ length: teamSize }, (_, k) => k + 1).map((m) => (
                <fieldset key={m} className="member-card">
                  <legend>
                    Member {m}
                    {m === 1 ? " · you (team lead)" : ""}
                  </legend>
                  {m > teamMin && (
                    <div className="member-card-head">
                      <button
                        type="button"
                        className="btn-link-remove"
                        onClick={() => removeMemberSlot(m)}
                      >
                        Remove member {m}
                      </button>
                    </div>
                  )}
                  <div className="member-fields">{fields.map((f) => renderField(f, m))}</div>
                </fieldset>
              ))}
              <div className="team-add-row">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={teamSize >= teamMax}
                  onClick={addMemberSlot}
                >
                  {teamSize < teamMax
                    ? `+ Add member (${teamSize}/${teamMax})`
                    : `Maximum ${teamMax} members reached`}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="member-fields member-fields-solo">{fields.map((f) => renderField(f, 1))}</div>
        )}

        <div className="registration-actions">
          <button type="submit" className="btn btn-dark" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit registration ↗"}
          </button>
          <button type="button" className="btn btn-light" onClick={() => openModal("eventDetail", { eventId })}>
            Back
          </button>
        </div>
      </form>
    </>
  );
}

export function RegistrationSuccessModal({ eventId }) {
  const { uid } = useAuth();
  const { events, closeModal, pushNotification } = usePortal();
  const navigate = useNavigate();

  const event = events.find((e) => e.id === eventId);
  const eventTitle = event?.title;
  const [owlState, setOwlState] = useState({
    status: "sending",
    text: "Sending your confirmation letter…"
  });

  useEffect(() => {
    if (!eventTitle) return;
    let active = true;
    sendOwlWithRetry(eventTitle, (msg) => {
      if (active) setOwlState({ status: "sending", text: `${msg} — sending another owl…` });
    })
      .then((receipt) => {
        if (!active) return;
        setOwlState({ status: "ok done", text: `Delivered ✓ · letter ${receipt.id}` });
        pushNotification(
          uid,
          "attendee",
          "Owl post delivered",
          `Your confirmation letter for ${receipt.eventTitle} arrived (${receipt.id}).`
        );
      })
      .catch((err) => {
        if (!active) return;
        setOwlState({
          status: "fail done",
          text: `Couldn't deliver the letter (${err.message}). Your pass is still safe in your Passbook.`
        });
      });

    return () => {
      active = false;
    };
  }, [eventId, eventTitle, uid, pushNotification]);

  if (!event) return null;

  return (
    <div className="registration-success">
      <div className="success-mark">✓</div>
      <p className="eyebrow">REGISTRATION CONFIRMED</p>
      <h2>You’re in.</h2>
      <p>
        Your registration for {event.title} was submitted successfully. Your digital pass is now available in your Passbook.
      </p>
      <div className="success-actions">
        <button
          type="button"
          className="btn btn-dark"
          onClick={() => {
            closeModal();
            navigate("/wallet");
          }}
        >
          Open Passbook ↗
        </button>
        <button
          type="button"
          className="btn btn-light"
          onClick={() => {
            closeModal();
            navigate("/events");
          }}
        >
          Back to events
        </button>
      </div>
      <div className={`owl-post ${owlState.status}`}>
        <span className="owl-post-seal" aria-hidden="true">✦</span>
        <div>
          <strong>Owl post</strong>
          <small className="owl-post-text">{owlState.text}</small>
        </div>
      </div>
    </div>
  );
}

export function FullPassModal({ eventId }) {
  const { user, displayName } = useAuth();
  const { events, registrationDetails, passNoFor, closeModal } = usePortal();

  const event = events.find((e) => e.id === Number(eventId));
  if (!event) return null;
  const details = registrationDetails[event.id] || {};
  const userId = user?.id || "CLY-2026-042";
  const isTeam = details.mode === "team";
  const passNo = passNoFor(event.id);

  return (
    <div className="scan-pass-modal">
      <div className="scan-pass-head">
        <div>
          <p className="eyebrow">CAMPUSLY PASSBOOK</p>
          <h2>{event.title}</h2>
          <p>
            {event.date} · {event.time} · {event.venue}
          </p>
        </div>
        <span className="pass-live">ACTIVE</span>
      </div>
      <div className="scan-pass-body">
        <div className="scan-pass-info">
          <span>PASS HOLDER</span>
          <strong>{user?.name || displayName}</strong>
          <span>STUDENT ID</span>
          <strong>{userId}</strong>
          <span>PASS NO.</span>
          <strong>{passNo}</strong>
          <span>ENTRY</span>
          <strong>{isTeam ? `TEAM · ${details.teamName || "REGISTERED"}` : "INDIVIDUAL"}</strong>
        </div>
        <div className="scan-qr-large">
          <QrCode passNo={passNo} />
        </div>
      </div>
      <p className="scan-note">
        Show this QR at event entry. The organizer scans it to mark your attendance. If scanning fails, they can type your pass ID instead.
      </p>
      <div className="pass-preview-actions">
        <button type="button" className="btn btn-dark" onClick={closeModal}>
          Done
        </button>
      </div>
    </div>
  );
}

export function CertificatePreviewModal({ eventId }) {
  const { user } = useAuth();
  const { events, certificates, showToast } = usePortal();

  const cert = certificates.find((c) => Number(c.eventId) === Number(eventId));
  if (!cert) return null;
  const ev = events.find((e) => e.id === Number(eventId)) || { title: cert.event };
  const holderName = user?.name || "Participant";
  const svgMarkup = buildCertificateSVG(cert, ev, holderName);

  const handleDownload = async (format) => {
    try {
      await downloadCertificateFile(cert, ev, holderName, format);
      showToast("Certificate downloaded.");
    } catch (err) {
      showToast(err.message || "Couldn't make a PNG; try the SVG download.");
    }
  };

  return (
    <>
      <p className="eyebrow">DIGITAL CERTIFICATE</p>
      <h2>{cert.event}</h2>
      <div className="cert-template-preview" dangerouslySetInnerHTML={{ __html: svgMarkup }} />
      <div className="modal-actions-row">
        <button type="button" className="btn btn-dark" onClick={() => handleDownload("png")}>
          Download PNG
        </button>
        <button type="button" className="btn btn-outline" onClick={() => handleDownload("svg")}>
          Download SVG
        </button>
      </div>
    </>
  );
}
