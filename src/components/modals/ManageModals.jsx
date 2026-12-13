import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LOCKED_FIELD_IDS, sanitizeFields } from "../../data/defaults";
import { usePortal } from "../../context/PortalContext";
import { readFileAsDataURL } from "../../services/promisesService";
import {
  BUILTIN_CERT_TEMPLATES,
  POSTER_THEMES,
  buildCertificateSVG,
  buildEventPosterSVG,
  certTheme,
  renderPosterPngDataUrl
} from "../../utils/certificates";
import { eventHasStarted, formatEventDate } from "../../utils/dates";
import { downloadExcelWorkbook } from "../../utils/excel";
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

  const [saving, setSaving] = useState(false);

  if (!event || !isOwnEvent(event)) return null;
  const count = eventRegistry(eventId).length;

  const handleSave = async () => {
    if (saving) return;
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
    setSaving(true);
    try {
      const ok = await updateEventForm(eventId, fields);
      if (ok !== false) closeModal();
    } finally {
      setSaving(false);
    }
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
        <button type="button" className="btn btn-dark" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save form"}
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
  const {
    events,
    isOwnEvent,
    eventRegistry,
    certTemplates,
    addCertTemplate,
    deleteCertTemplate,
    issueCertificate,
    issueAllCertificates,
    showToast
  } = usePortal();
  const [certType, setCertType] = useState("Participation");
  const [selectedTemplateId, setSelectedTemplateId] = useState("category");
  const tplInputRef = useRef(null);

  const event = events.find((e) => e.id === eventId);
  if (!event || !isOwnEvent(event)) return null;

  const list = eventRegistry(eventId);
  const ready = list.filter((r) => r.attended && !r.certificate).length;
  const issuedCount = list.filter((r) => r.certificate).length;
  const started = eventHasStarted(event);

  const allTemplates = [
    ...BUILTIN_CERT_TEMPLATES,
    ...certTemplates.map((t) => ({ ...t, custom: true }))
  ];
  const activeTpl = allTemplates.find((t) => t.id === selectedTemplateId) || BUILTIN_CERT_TEMPLATES[0];

  const handleUploadTemplate = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const isImage =
      (file.type && file.type.startsWith("image/")) ||
      /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name || "");
    if (!isImage) {
      showToast("Please upload an image file (PNG, JPG, WebP, or SVG).");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast("Keep template images under 15 MB.");
      return;
    }
    try {
      const dataUrl = await readFileAsDataURL(file);
      const saved = addCertTemplate({
        name: file.name.replace(/\.[^/.]+$/, "") || "Custom Template",
        dataUrl
      });
      setSelectedTemplateId(saved.id);
    } catch {
      showToast("Could not read the selected template file.");
    }
  };

  const previewSvg = buildCertificateSVG(
    {
      type: certType,
      date: formatEventDate(new Date()),
      passNo: "CP-00-000",
      templateId: activeTpl.id,
      templateName: activeTpl.name,
      templateUrl: activeTpl.dataUrl
    },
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

      <div className="cert-tpl-bar">
        <label className="form-field">
          <span>Choose certificate template</span>
          <select value={activeTpl.id} onChange={(e) => setSelectedTemplateId(e.target.value)}>
            {allTemplates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} {t.custom ? "(Uploaded)" : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="cert-tpl-actions">
          <label htmlFor="certTemplateUpload" className="btn btn-outline">
            Upload template
          </label>
          {activeTpl.custom && (
            <button
              type="button"
              className="btn btn-outline btn-danger"
              onClick={() => {
                deleteCertTemplate(activeTpl.id);
                setSelectedTemplateId("category");
              }}
            >
              Remove
            </button>
          )}
          <input
            id="certTemplateUpload"
            ref={tplInputRef}
            className="sr-file-input"
            type="file"
            accept="image/*"
            onChange={handleUploadTemplate}
          />
        </div>
      </div>

      <div className="cert-template-preview" dangerouslySetInnerHTML={{ __html: previewSvg }} />
      <p className="muted-note">
        Template: {activeTpl.name} · {activeTpl.custom ? "Custom organizer image" : certTheme(event.category, activeTpl.id).name}
      </p>

      <div className="modal-actions-row">
        <select className="cert-type" value={certType} onChange={(e) => setCertType(e.target.value)}>
          <option value="Participation">Participation</option>
          <option value="Winner">Winner</option>
          <option value="Runner-up">Runner-up</option>
          <option value="Volunteer">Volunteer</option>
        </select>
        {ready > 0 && started && (
          <button
            type="button"
            className="btn btn-dark"
            onClick={() => issueAllCertificates(eventId, certType, activeTpl)}
          >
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
                  {r.certificate?.templateName ? ` · ${r.certificate.templateName}` : ""}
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
                    issueCertificate(r.passNo, certType, activeTpl);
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

export function ExcelSheetModal({ initialEventId = "all" }) {
  const {
    events,
    isOwnEvent,
    passRegistry,
    busBookings,
    rides,
    updateRegistrationRecord,
    showToast
  } = usePortal();

  const ownEvents = useMemo(() => events.filter(isOwnEvent), [events, isOwnEvent]);
  const [selectedEvent, setSelectedEvent] = useState(() => {
    if (initialEventId && initialEventId !== "all") return String(initialEventId);
    return ownEvents.length > 0 ? "all" : "campus";
  });
  const [query, setQuery] = useState("");
  const [exporting, setExporting] = useState(false);

  const ownEventIds = useMemo(() => new Set(ownEvents.map((e) => Number(e.id))), [ownEvents]);
  const effectiveSelectedEvent = selectedEvent === "all" && ownEvents.length === 0 ? "campus" : selectedEvent;
  const scopedEvents = useMemo(() => {
    if (effectiveSelectedEvent === "campus") return events;
    if (effectiveSelectedEvent === "all") return ownEvents;
    return events.filter((e) => Number(e.id) === Number(effectiveSelectedEvent));
  }, [effectiveSelectedEvent, events, ownEvents]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return passRegistry
      .filter((r) => {
        if (effectiveSelectedEvent === "all" && !ownEventIds.has(Number(r.eventId))) return false;
        if (
          effectiveSelectedEvent !== "all" &&
          effectiveSelectedEvent !== "campus" &&
          Number(r.eventId) !== Number(effectiveSelectedEvent)
        ) {
          return false;
        }
        const ev = events.find((e) => Number(e.id) === Number(r.eventId));
        if (!q) return true;
        return [r.passNo, r.name, r.email, r.college, r.teamName, r.note, ev?.title]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .map((r) => {
        const ev = events.find((e) => Number(e.id) === Number(r.eventId));
        const hasBus = busBookings.some((b) => b.uid === r.uid && Number(b.eventId) === Number(r.eventId));
        const hasRide = rides.some(
          (rd) =>
            Number(rd.eventId) === Number(r.eventId) &&
            (rd.uid === r.uid || rd.requests.some((req) => req.uid === r.uid && req.status !== "declined"))
        );
        return {
          ...r,
          eventTitle: ev?.title || "Event",
          eventDate: ev?.date || "",
          transportLabel: hasBus ? "College Bus" : hasRide ? "Carpool" : "None"
        };
      });
  }, [passRegistry, ownEventIds, effectiveSelectedEvent, query, events, busBookings, rides]);

  const handleDownloadExcel = async () => {
    setExporting(true);
    try {
      const regColumns = [
        "Pass No",
        "Event",
        "Event Date",
        "Participant Name",
        "Email",
        "Student ID",
        "College",
        "Mode",
        "Team Name",
        "Team Members",
        "Attendance",
        "Check-In Time",
        "Certificate",
        "Template",
        "Transport",
        "Organizer Notes"
      ];
      const regRows = rows.map((r) => [
        r.passNo,
        r.eventTitle,
        r.eventDate,
        r.name || "",
        r.email || "",
        r.studentId || "",
        r.college || "",
        r.mode === "team" ? "Team" : "Individual",
        r.teamName || "",
        Array.isArray(r.memberList) && r.memberList.length
          ? r.memberList.map((m) => `${m.name} (${m.email})`).join("; ")
          : "",
        r.attended ? "Checked In" : "Registered",
        r.attendedAt ? new Date(r.attendedAt).toLocaleString() : "",
        r.certificate ? `${r.certificate.type} (${r.certificate.date})` : "Pending",
        r.certificate?.templateName || "",
        r.transportLabel,
        r.note || ""
      ]);

      const summaryColumns = ["Event", "Category", "Date", "Venue", "Capacity", "Registered", "Checked In", "Certificates Issued"];
      const filteredEvents = scopedEvents;
      const summaryRows = filteredEvents.map((ev) => {
        const evRegs = rows.filter((r) => Number(r.eventId) === Number(ev.id));
        return [
          ev.title,
          ev.category,
          ev.date,
          ev.venue,
          Number(ev.seats) || 0,
          evRegs.length,
          evRegs.filter((r) => r.attended).length,
          evRegs.filter((r) => r.certificate).length
        ];
      });

      const fileSlug =
        effectiveSelectedEvent === "all"
          ? "campusly-live-registrations"
          : effectiveSelectedEvent === "campus"
          ? "campusly-all-events-registrations"
          : `${(filteredEvents[0]?.title || "event").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-sheet`;

      await downloadExcelWorkbook(fileSlug, [
        { name: "Registrations", columns: regColumns, rows: regRows },
        { name: "Event Summary", columns: summaryColumns, rows: summaryRows }
      ]);
      showToast("Live Excel (.xlsx) workbook downloaded.");
    } catch {
      showToast("Could not generate the Excel workbook.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="excel-modal">
      <p className="eyebrow">LIVE SPREADSHEET · ORGANIZER SYNC</p>
      <h2>Live Registrations Sheet</h2>
      <p>
        Synced in real time with registrations, attendance check-ins, certificates, and transport records. Edit check-in status or notes directly below, then download as <code>.xlsx</code>.
      </p>

      <div className="excel-toolbar">
        <select value={effectiveSelectedEvent} onChange={(e) => setSelectedEvent(e.target.value)} aria-label="Filter by event">
          {ownEvents.length > 0 && <option value="all">All my events ({ownEvents.length})</option>}
          <option value="campus">All campus events ({events.length})</option>
          {(ownEvents.length > 0 ? ownEvents : events).map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
        <input
          type="search"
          placeholder="Search pass, name, email, team…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className="btn btn-lime" disabled={exporting} onClick={handleDownloadExcel}>
          {exporting ? "Preparing .xlsx…" : "Download Excel (.xlsx)"}
        </button>
      </div>

      <div className="excel-stats-strip">
        <span>{rows.length} rows</span>
        <span>{rows.filter((r) => r.attended).length} checked in</span>
        <span>{rows.filter((r) => r.certificate).length} certified</span>
      </div>

      {rows.length ? (
        <div className="table-shell excel-table-wrap">
          <table className="data-table excel-table">
            <thead>
              <tr>
                <th>Pass</th>
                <th>Event</th>
                <th>Participant</th>
                <th>Mode / Team</th>
                <th>Present</th>
                <th>Certificate</th>
                <th>Transport</th>
                <th>Live Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.passNo}>
                  <td>
                    <code>{r.passNo}</code>
                  </td>
                  <td>
                    <strong>{r.eventTitle}</strong>
                    <br />
                    <span className="table-sub">{r.eventDate}</span>
                  </td>
                  <td>
                    <strong>{r.name}</strong>
                    <br />
                    <span className="table-sub">{r.email}</span>
                  </td>
                  <td>
                    {r.mode === "team" ? `Team · ${r.teamName || "Registered"}` : "Individual"}
                  </td>
                  <td>
                    <label className="excel-check">
                      <input
                        type="checkbox"
                        checked={!!r.attended}
                        onChange={(e) => updateRegistrationRecord(r.passNo, { attended: e.target.checked })}
                      />
                      <span>{r.attended ? "Present" : "Absent"}</span>
                    </label>
                  </td>
                  <td>{r.certificate ? `${r.certificate.type} ✓` : "Pending"}</td>
                  <td>{r.transportLabel}</td>
                  <td>
                    <input
                      type="text"
                      className="excel-note-input"
                      placeholder="Add remark…"
                      value={r.note || ""}
                      onChange={(e) => updateRegistrationRecord(r.passNo, { note: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="soft-card empty-card">
          <p className="eyebrow">NO RECORDS MATCH</p>
          <h3>Waiting for registrations.</h3>
          <p>As students register for your events, rows appear live here and export cleanly into Excel.</p>
        </div>
      )}
    </div>
  );
}

export function PosterStudioModal({ eventId }) {
  const { events, postEventPoster, closeModal, showToast } = usePortal();
  const initialEvent = events.find((e) => e.id === Number(eventId)) || events[0];

  const [targetId, setTargetId] = useState(initialEvent ? String(initialEvent.id) : "");
  const selectedEvent = events.find((e) => e.id === Number(targetId)) || initialEvent;

  const [themeId, setThemeId] = useState("cream-maroon");
  const [title, setTitle] = useState(selectedEvent?.title || "");
  const [badge, setBadge] = useState(selectedEvent ? `${selectedEvent.category} · Official Poster` : "Campusly Event");
  const [tagline, setTagline] = useState(selectedEvent?.description || "");
  const [setAsCover, setSetAsCover] = useState(true);
  const [busy, setBusy] = useState(false);

  if (!selectedEvent) return null;

  const handleSelectEvent = (nextId) => {
    setTargetId(nextId);
    const ev = events.find((e) => e.id === Number(nextId));
    if (ev) {
      setTitle(ev.title);
      setBadge(`${ev.category} · Official Poster`);
      setTagline(ev.description || "");
    }
  };

  const posterOptions = { themeId, title, badge, tagline };
  const previewSvg = buildEventPosterSVG(selectedEvent, posterOptions);

  const handlePostPoster = async () => {
    setBusy(true);
    try {
      const dataUrl = await renderPosterPngDataUrl(selectedEvent, posterOptions);
      await postEventPoster({
        eventId: selectedEvent.id,
        dataUrl,
        title: `${title || selectedEvent.title} — Official Poster`,
        caption: `${selectedEvent.date} · ${selectedEvent.venue}`,
        setAsCover,
        posterStyle: {
          themeId,
          title: title || selectedEvent.title,
          badge,
          tagline
        }
      });
      closeModal();
    } catch {
      showToast("Could not generate event poster image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="poster-studio-modal">
      <p className="eyebrow">EVENT POSTER STUDIO</p>
      <h2>Create &amp; Post Poster</h2>
      <p>Design an editorial poster directly from your event details, set it as the event cover, and post it into the event gallery.</p>

      <div className="poster-studio-grid">
        <div className="poster-controls">
          <label className="form-field">
            <span>Target event</span>
            <select value={targetId} onChange={(e) => handleSelectEvent(e.target.value)}>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.date})
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Poster theme</span>
            <select value={themeId} onChange={(e) => setThemeId(e.target.value)}>
              {Object.entries(POSTER_THEMES).map(([id, t]) => (
                <option key={id} value={id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Headline</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Badge label</span>
            <input value={badge} onChange={(e) => setBadge(e.target.value)} />
          </label>
          <label className="form-field">
            <span>Tagline</span>
            <textarea rows={2} value={tagline} onChange={(e) => setTagline(e.target.value)} />
          </label>
          <label className="excel-check">
            <input type="checkbox" checked={setAsCover} onChange={(e) => setSetAsCover(e.target.checked)} />
            <span>Also update event cover card</span>
          </label>
        </div>

        <div className="poster-preview-box" dangerouslySetInnerHTML={{ __html: previewSvg }} />
      </div>

      <div className="modal-actions-row">
        <button type="button" className="btn btn-lime" disabled={busy} onClick={handlePostPoster}>
          {busy ? "Posting poster…" : "Post poster to gallery"}
        </button>
        <button type="button" className="btn btn-light" onClick={closeModal}>
          Cancel
        </button>
      </div>
    </div>
  );
}
