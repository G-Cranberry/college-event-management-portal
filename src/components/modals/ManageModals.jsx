import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LOCKED_FIELD_IDS, sanitizeFields } from "../../data/defaults";
import { usePortal } from "../../context/PortalContext";
import { buildCertificateSVG, certTheme } from "../../utils/certificates";
import { eventHasStarted, formatEventDate } from "../../utils/dates";
import { FormBuilder } from "../FormBuilder";

function RegistrationDetails({ r }) {
  const extras = (answers) =>
    (answers || [])
      .filter((a) => !LOCKED_FIELD_IDS.includes(a.id) && a.value)
      .map((a) => (
        <span key={a.id}>
          <b>{a.label}:</b> {a.value}
        </span>
      ));

  const hasTeam = r.mode === "team" && Array.isArray(r.memberList) && r.memberList.length > 0;
  const hasExtras = hasTeam || (r.answers || []).some((a) => !LOCKED_FIELD_IDS.includes(a.id) && a.value);
  if (!hasExtras) return null;

  return (
    <details className="reg-details">
      <summary>{r.mode === "team" ? "Team members" : "Registration details"}</summary>
      {hasTeam
        ? r.memberList.map((m, i) => (
            <div key={`${m.email}-${i}`} className="reg-member">
              <strong>
                Member {i + 1}
                {i === 0 ? " (lead)" : ""}: {m.name}
              </strong>
              <span>{m.email}</span>
              {extras(m.answers)}
            </div>
          ))
        : extras(r.answers)}
    </details>
  );
}

export function ParticipantsModal({ eventId }) {
  const { events, isOwnEvent, eventRegistry } = usePortal();
  const event = events.find((e) => e.id === eventId);
  if (!event || !isOwnEvent(event)) return null;

  const list = eventRegistry(eventId);

  return (
    <>
      <p className="eyebrow">PARTICIPANTS · {event.category}</p>
      <h2>{event.title}</h2>
      <p>
        {list.length} registered out of {event.seats} places.
      </p>
      {list.length ? (
        <div className="people-list">
          {list.map((r) => (
            <div key={r.passNo} className="people-row">
              <div>
                <strong>{r.name}</strong>
                <small>
                  {r.email}
                  {r.teamName ? ` · Team ${r.teamName}` : ""} · {r.passNo}
                </small>
                <RegistrationDetails r={r} />
              </div>
              <span className="status">{r.attended ? "Checked in" : "Registered"}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="soft-card empty-card">
          <p className="eyebrow">NO REGISTRATIONS YET</p>
          <p>Participants will show up here as they register.</p>
        </div>
      )}
    </>
  );
}

export function FormEditorModal({ eventId }) {
  const { events, isOwnEvent, eventRegistry, updateEventForm, closeModal, showToast } = usePortal();
  const event = events.find((e) => e.id === eventId);
  const mode = event?.registrationMode || "individual";

  const [fields, setFields] = useState(() =>
    sanitizeFields(event?.formFields, mode).map((f) => ({
      ...f,
      options: f.options ? [...f.options] : undefined
    }))
  );

  if (!event || !isOwnEvent(event)) return null;
  const count = eventRegistry(eventId).length;

  const handleSave = () => {
    const names = new Set();
    for (const f of fields) {
      if (!String(f.label || "").trim()) {
        showToast("Every form field needs a label. Fill it in or remove the field.");
        return;
      }
      const key = f.label.trim().toLowerCase();
      if (names.has(key)) {
        showToast(`Two fields are both called "${f.label.trim()}". Give each field its own label.`);
        return;
      }
      names.add(key);
      if (f.type === "select" && (f.options || []).filter(Boolean).length < 2) {
        showToast(`"${f.label.trim()}" needs at least two dropdown options.`);
        return;
      }
    }
    updateEventForm(eventId, fields);
    closeModal();
  };

  return (
    <>
      <p className="eyebrow">REGISTRATION FORM · {mode === "team" ? "TEAM" : "INDIVIDUAL"}</p>
      <h2>{event.title}</h2>
      {count > 0 && (
        <div className="gate-note">
          {count} {count === 1 ? "person has" : "people have"} already registered. They keep the answers they gave; only new registrations see the changes.
        </div>
      )}
      <FormBuilder fields={fields} mode={mode} onChange={setFields} />
      <div className="modal-actions-row">
        <button type="button" className="btn btn-dark" onClick={handleSave}>
          Save form
        </button>
        <button type="button" className="btn btn-light" onClick={closeModal}>
          Cancel
        </button>
      </div>
    </>
  );
}

export function AttendanceModal({ eventId }) {
  const { events, isOwnEvent, eventRegistry, setAttendance, markAllAttendance, closeModal, showToast } = usePortal();
  const navigate = useNavigate();

  const event = events.find((e) => e.id === eventId);
  if (!event || !isOwnEvent(event)) return null;

  const list = eventRegistry(eventId);
  const done = list.filter((r) => r.attended).length;
  const started = eventHasStarted(event);

  return (
    <>
      <p className="eyebrow">ATTENDANCE · {event.category}</p>
      <h2>{event.title}</h2>
      <p>
        {done} of {list.length} checked in. You can also scan passes from the Scanner page.
      </p>
      {!started && <div className="gate-note">Attendance marking opens on {event.date}.</div>}
      {list.length > 0 && (
        <div className="modal-actions-row">
          <button
            type="button"
            className="btn btn-dark"
            disabled={!started}
            onClick={() => markAllAttendance(eventId)}
          >
            Mark everyone present
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              closeModal();
              navigate("/scanner");
            }}
          >
            Open scanner ↗
          </button>
        </div>
      )}
      {list.length ? (
        <div className="people-list">
          {list.map((r) => (
            <div key={r.passNo} className="people-row">
              <div>
                <strong>{r.name}</strong>
                <small>
                  {r.email}
                  {r.teamName ? ` · Team ${r.teamName}` : ""} · {r.passNo}
                </small>
              </div>
              <button
                type="button"
                className={`btn ${r.attended ? "btn-light" : "btn-outline"}`}
                disabled={!started}
                onClick={() => {
                  if (!started) {
                    showToast(`Attendance opens on ${event.date}.`);
                    return;
                  }
                  setAttendance(r.passNo, !r.attended);
                }}
              >
                {r.attended ? "Present ✓ (undo)" : "Mark present"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="soft-card empty-card">
          <p className="eyebrow">NO REGISTRATIONS YET</p>
          <p>Participants will show up here as they register.</p>
        </div>
      )}
    </>
  );
}

export function CertificatesManagerModal({ eventId }) {
  const { events, isOwnEvent, eventRegistry, issueCertificate, issueAllCertificates, showToast } = usePortal();
  const [certType, setCertType] = useState("Participation");

  const event = events.find((e) => e.id === eventId);
  if (!event || !isOwnEvent(event)) return null;

  const list = eventRegistry(eventId);
  const ready = list.filter((r) => r.attended && !r.certificate).length;
  const issuedCount = list.filter((r) => r.certificate).length;
  const started = eventHasStarted(event);
  const previewSvg = buildCertificateSVG(
    { type: certType, date: formatEventDate(new Date()), passNo: "CP-00-000" },
    event,
    "Participant Name"
  );

  return (
    <>
      <p className="eyebrow">CERTIFICATES · {event.category}</p>
      <h2>{event.title}</h2>
      <p>
        Certificates can be issued to participants who were checked in. {issuedCount} issued so far.
      </p>
      {!started && <div className="gate-note">Certificate issuing opens on {event.date}.</div>}
      <div className="cert-template-preview" dangerouslySetInnerHTML={{ __html: previewSvg }} />
      <p className="muted-note">
        Template: {certTheme(event.category).name} · matches the “{event.category}” event theme.
      </p>

      <div className="modal-actions-row">
        <select className="cert-type" value={certType} onChange={(e) => setCertType(e.target.value)}>
          <option value="Participation">Participation</option>
          <option value="Winner">Winner</option>
          <option value="Runner-up">Runner-up</option>
          <option value="Volunteer">Volunteer</option>
        </select>
        {ready > 0 && started && (
          <button type="button" className="btn btn-dark" onClick={() => issueAllCertificates(eventId, certType)}>
            Issue to all checked-in ({ready})
          </button>
        )}
      </div>

      {list.length ? (
        <div className="people-list">
          {list.map((r) => (
            <div key={r.passNo} className="people-row">
              <div>
                <strong>{r.name}</strong>
                <small>
                  {r.email}
                  {r.teamName ? ` · Team ${r.teamName}` : ""} · {r.passNo}
                </small>
              </div>
              {r.certificate ? (
                <span className="status">{r.certificate.type} ✓</span>
              ) : r.attended ? (
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={!started}
                  onClick={() => {
                    if (!started) {
                      showToast(`Certificates open on ${event.date}.`);
                      return;
                    }
                    issueCertificate(r.passNo, certType);
                  }}
                >
                  Issue
                </button>
              ) : (
                <span className="status muted">Not checked in</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="soft-card empty-card">
          <p className="eyebrow">NO REGISTRATIONS YET</p>
          <p>Participants will show up here as they register.</p>
        </div>
      )}
    </>
  );
}
