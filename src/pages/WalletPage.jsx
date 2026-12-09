import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QrCode } from "../components/QrCode";
import { walletStyleVars } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { getEventLevel } from "../utils/achievements";

function walletDateParts(dateStr) {
  const m = String(dateStr || "").match(/([A-Za-z]+)\s+(\d{1,2})/);
  return m ? { mon: m[1].slice(0, 3).toUpperCase(), day: m[2] } : { mon: "", day: "" };
}

export function WalletPage() {
  const { user, displayName } = useAuth();
  const { events, registrations, registrationDetails, attendanceStats, certificates, passNoFor, openModal } =
    usePortal();
  const navigate = useNavigate();

  const activePasses = events.filter((e) => registrations.includes(e.id));
  const [activeIdx, setActiveIdx] = useState(0);
  const [swapping, setSwapping] = useState(false);

  const stageRef = useRef(null);
  const arrowRef = useRef(null);
  const dragStartRef = useRef(null);
  const draggedRef = useRef(false);

  const count = activePasses.length;
  const safeIdx = count ? Math.min(activeIdx, count - 1) : 0;
  const selectedEvent = activePasses[safeIdx];
  const userName = user?.name || displayName || "Participant";
  const userId = user?.id || "CLY-2026-042";
  const level = getEventLevel(attendanceStats.attended);

  const selectIndex = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= count || nextIdx === safeIdx) return;
    setSwapping(true);
    setActiveIdx(nextIdx);
    setTimeout(() => setSwapping(false), 160);
  };

  const pad = (n) => String(n).padStart(2, "0");

  return (
    <section className="page wallet-page wl-page">
      <div className="page-header wallet-heading">
        <div>
          <p className="eyebrow">CAMPUSLY WALLET</p>
          <h1>
            Your
            <br />
            <span>passes.</span>
          </h1>
        </div>
        <p>Your confirmed passes live in this glass pocket. Pick a pass, open its QR and scan it at the gate.</p>
      </div>

      <div className="wl-stats">
        <article className="wl-stat">
          <span className="wl-stat-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="3.5" width="14" height="17.5" rx="3" />
              <path d="m9 13.5 2 2 4-4" />
            </svg>
          </span>
          <div>
            <strong>{pad(count)}</strong>
            <small>ACTIVE PASSES</small>
          </div>
        </article>
        <article className="wl-stat">
          <span className="wl-stat-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>
          <div>
            <strong>{attendanceStats.attended}</strong>
            <small>EVENTS ATTENDED</small>
          </div>
        </article>
        <article className="wl-stat">
          <span className="wl-stat-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
            </svg>
          </span>
          <div>
            <strong>{attendanceStats.streak}</strong>
            <small>CURRENT STREAK</small>
          </div>
        </article>
        <article className="wl-stat">
          <span className="wl-stat-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="9" r="6" />
              <path d="m8.5 14.5-1.5 7 5-3 5 3-1.5-7" />
            </svg>
          </span>
          <div>
            <strong>{level.name}</strong>
            <small>EVENT LEVEL</small>
          </div>
        </article>
      </div>

      <div className={`wl-layout ${count ? "" : "is-empty"}`}>
        <div className="wl-stage-col">
          <div
            ref={stageRef}
            className={`wl-stage ${count ? "" : "is-empty"}`}
            tabIndex={0}
            role="listbox"
            aria-label="Your event passes"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                selectIndex(safeIdx + 1);
              }
              if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                selectIndex(safeIdx - 1);
              }
              if (e.key === "Enter" && e.target === stageRef.current && selectedEvent) {
                openModal("fullPass", { eventId: selectedEvent.id });
              }
            }}
            onPointerMove={(e) => {
              const stage = stageRef.current;
              if (!stage) return;
              const r = stage.getBoundingClientRect();
              stage.style.setProperty("--px", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
              stage.style.setProperty("--py", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
              if (arrowRef.current) {
                const a = arrowRef.current.getBoundingClientRect();
                const deg =
                  (Math.atan2(e.clientY - (a.top + a.height / 2), e.clientX - (a.left + a.width / 2)) * 180) /
                    Math.PI +
                  90;
                arrowRef.current.style.setProperty("--rot", `${deg.toFixed(1)}deg`);
              }
            }}
            onPointerLeave={() => {
              const stage = stageRef.current;
              if (!stage) return;
              stage.style.setProperty("--px", "0");
              stage.style.setProperty("--py", "0");
              arrowRef.current?.style.setProperty("--rot", "-14deg");
              dragStartRef.current = null;
            }}
            onPointerDown={(e) => {
              dragStartRef.current = e.clientX;
              draggedRef.current = false;
            }}
            onPointerUp={(e) => {
              if (dragStartRef.current === null) return;
              const dx = e.clientX - dragStartRef.current;
              dragStartRef.current = null;
              if (Math.abs(dx) > 48) {
                draggedRef.current = true;
                selectIndex(safeIdx + (dx < 0 ? 1 : -1));
                setTimeout(() => {
                  draggedRef.current = false;
                }, 60);
              }
            }}
          >
            <div className="wl-glow" aria-hidden="true" />
            <div className="wl-pocket">
              <div className="wl-pocket-back" aria-hidden="true" />
              <div className="wl-cards">
                {activePasses.map((event, i) => {
                  const d = i - safeIdx;
                  const ad = Math.abs(d);
                  const details = registrationDetails[event.id] || {};
                  const passNo = passNoFor(event.id);
                  const { mon, day } = walletDateParts(event.date);

                  return (
                    <div
                      key={event.id}
                      className={`wl-pcard ${d === 0 ? "is-active" : ""} ${ad > 2 ? "is-far" : ""}`}
                      role="option"
                      aria-selected={d === 0}
                      aria-label={`${event.title} pass`}
                      style={{
                        ...walletStyleVars(event.category),
                        "--d": d,
                        "--ad": ad,
                        zIndex: 20 - ad
                      }}
                      onClick={(e) => {
                        if (draggedRef.current) return;
                        if (e.target.closest(".wl-play")) {
                          e.stopPropagation();
                          openModal("fullPass", { eventId: event.id });
                          return;
                        }
                        if (i === safeIdx) openModal("fullPass", { eventId: event.id });
                        else selectIndex(i);
                      }}
                    >
                      <span className="wl-pcard-art" aria-hidden="true" />
                      <span className="wl-pcard-top">
                        <em>{event.category}</em>
                        <span className="wl-pcard-date">
                          <b>{day}</b>
                          <small>{mon}</small>
                        </span>
                      </span>
                      <strong className="wl-pcard-title">{event.title}</strong>
                      <span className="wl-player">
                        <span className="wl-player-qr" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="3" width="7" height="7" rx="1.5" />
                            <rect x="14" y="3" width="7" height="7" rx="1.5" />
                            <rect x="3" y="14" width="7" height="7" rx="1.5" />
                            <path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4" />
                          </svg>
                        </span>
                        <span className="wl-player-info">
                          <b>{passNo}</b>
                          <small>
                            {event.time} · {details.mode === "team" ? "Team" : "Solo"}
                          </small>
                        </span>
                        <button
                          type="button"
                          className="wl-play"
                          aria-label={`Open ${event.title} pass`}
                        >
                          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
                          </svg>
                        </button>
                      </span>
                      <span className="wl-pcard-bar" aria-hidden="true">
                        <i />
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="wl-pocket-front" aria-hidden="true">
                <span className="wl-fill" />
                <span className="wl-sheen" />
                <span className="wl-vault-ring" />
                <div className="wl-brand">
                  <i>C</i>
                  <b>campusly vault</b>
                </div>
              </div>
            </div>

            <div className="wl-floor" aria-hidden="true" />
            {count > 0 ? (
              <div className="wl-controls">
                <button
                  type="button"
                  className="wl-nav"
                  disabled={safeIdx === 0}
                  onClick={() => selectIndex(safeIdx - 1)}
                  aria-label="Previous pass"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m15 5-7 7 7 7" />
                  </svg>
                </button>
                <div className="wl-arrow-wrap">
                  <i ref={arrowRef} className="wl-arrow" aria-hidden="true" />
                  <small className="wl-count">
                    {pad(safeIdx + 1)} / {pad(count)}
                  </small>
                </div>
                <button
                  type="button"
                  className="wl-nav"
                  disabled={safeIdx === count - 1}
                  onClick={() => selectIndex(safeIdx + 1)}
                  aria-label="Next pass"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 5 7 7-7 7" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="wl-empty-note">
                <p className="eyebrow">EMPTY WALLET</p>
                <h2>No passes yet.</h2>
                <p>Register for an event and its pass will slide into your wallet.</p>
                <button type="button" className="btn btn-lime" onClick={() => navigate("/events")}>
                  Explore events ↗
                </button>
              </div>
            )}
          </div>
          {count > 0 && (
            <p className="wl-hint">
              Tap a side pass to bring it forward · tap the ▶ button to open its QR · swipe or use ← →
            </p>
          )}
        </div>

        {selectedEvent && (
          <aside className={`wl-detail ${swapping ? "swap" : ""}`} aria-live="polite">
            <div className="wl-ticket" style={walletStyleVars(selectedEvent.category)}>
              <div className="wl-ticket-head">
                <div>
                  <p className="eyebrow">{selectedEvent.category} EVENT PASS</p>
                  <h2>{selectedEvent.title}</h2>
                </div>
                <span className="wl-live">ACTIVE</span>
              </div>
              <div className="wl-qr-wrap">
                <div className="wl-qr">
                  <QrCode passNo={passNoFor(selectedEvent.id)} />
                </div>
                <small>Show this QR at the entry gate</small>
              </div>
              <div className="wl-perf" aria-hidden="true">
                <i />
                <span />
                <i />
              </div>
              <dl className="wl-info">
                <div>
                  <dt>Date</dt>
                  <dd>{selectedEvent.date}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{selectedEvent.time}</dd>
                </div>
                <div className="wide">
                  <dt>Venue</dt>
                  <dd>{selectedEvent.venue}</dd>
                </div>
                <div>
                  <dt>Holder</dt>
                  <dd>{userName}</dd>
                </div>
                <div>
                  <dt>Entry</dt>
                  <dd>{(registrationDetails[selectedEvent.id] || {}).mode === "team" ? "Team" : "Individual"}</dd>
                </div>
                <div>
                  <dt>Student ID</dt>
                  <dd>{userId}</dd>
                </div>
                <div>
                  <dt>Pass no.</dt>
                  <dd>{passNoFor(selectedEvent.id)}</dd>
                </div>
              </dl>
              <div className="wl-actions">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => openModal("fullPass", { eventId: selectedEvent.id })}
                >
                  Open full pass ↗
                </button>
                <button type="button" className="btn btn-outline" onClick={() => navigate("/transport")}>
                  Find a ride
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      <div className="section-label certificate-heading">CERTIFICATES</div>
      <div className="certificate-list">
        {certificates.length === 0 ? (
          <div className="soft-card wl-cert-empty">
            <p className="eyebrow">NO CERTIFICATES YET</p>
            <p>Certificates you earn at events will appear here.</p>
          </div>
        ) : (
          certificates.map((certificate) => (
            <article key={certificate.passNo} className="soft-card certificate">
              <div className="certificate-icon">✦</div>
              <div>
                <h3>{certificate.event}</h3>
                <p>
                  {certificate.type} · {certificate.date}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => openModal("certificatePreview", { eventId: certificate.eventId })}
              >
                View
              </button>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
