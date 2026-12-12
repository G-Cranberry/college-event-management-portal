import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QrCode } from "../components/QrCode";
import { POSTER_THEMES } from "../utils/certificates";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { getEventLevel } from "../utils/achievements";

function resolveOrganizerPassTheme(event, galleryItems) {
  const posterItem = galleryItems.find((item) => Number(item.eventId) === Number(event.id) && item.isPoster);
  const style = event.posterStyle || posterItem?.posterStyle || null;
  const hasUploadedCover = typeof event.image === "string" && event.image.startsWith("data:");

  if (!style && !posterItem && !hasUploadedCover) {
    return {
      isOrganizerCustom: false,
      themeLabel: "Hogwarts Wizarding Parchment",
      artSrc: "",
      badge: `${event.category} · Enchanted Pass`,
      tagline: event.description || "",
      vars: {
        "--hp-bg1": "#f6ecd4",
        "--hp-bg2": "#e6d2a8",
        "--hp-ink": "#2c1712",
        "--hp-sub": "#6c4f3d",
        "--hp-accent": "#6b1929",
        "--hp-gold": "#b6832d"
      }
    };
  }

  const preset = POSTER_THEMES[style?.themeId] || POSTER_THEMES["cream-maroon"];
  return {
    isOrganizerCustom: true,
    themeLabel: `Organizer UI · ${preset.name}`,
    artSrc: posterItem?.src || event.image || "",
    badge: style?.badge || `${event.category} · Official Poster`,
    tagline: style?.tagline || event.description || "",
    vars: {
      "--hp-bg1": preset.bg1,
      "--hp-bg2": preset.bg2,
      "--hp-ink": preset.ink,
      "--hp-sub": preset.sub,
      "--hp-accent": preset.accent,
      "--hp-gold": preset.gold
    }
  };
}

export function WalletPage() {
  const { user, displayName } = useAuth();
  const {
    events,
    registrations,
    registrationDetails,
    attendanceStats,
    certificates,
    galleryItems,
    passNoFor,
    openModal
  } = usePortal();
  const navigate = useNavigate();

  const activePasses = useMemo(
    () => events.filter((e) => registrations.includes(e.id)),
    [events, registrations]
  );

  const [bookPhase, setBookPhase] = useState("closed"); // "closed" | "flipping" | "open"
  const [activeIdx, setActiveIdx] = useState(0);
  const [pageTurn, setPageTurn] = useState(""); // "" | "next" | "prev"
  const [dragOffset, setDragOffset] = useState(0);

  const stageRef = useRef(null);
  const openTimerRef = useRef(null);
  const turnTimerRef = useRef(null);
  const wheelLockRef = useRef(0);
  const dragStartRef = useRef(null);
  const didDragRef = useRef(false);

  const count = activePasses.length;
  const safeIdx = count ? Math.min(activeIdx, count - 1) : 0;
  const selectedEvent = activePasses[safeIdx] || null;
  const userName = user?.name || displayName || "Participant";
  const userId = user?.id || "CLY-2026-042";
  const level = getEventLevel(attendanceStats.attended);

  useEffect(() => {
    return () => {
      clearTimeout(openTimerRef.current);
      clearTimeout(turnTimerRef.current);
    };
  }, []);

  const openBooklet = useCallback(() => {
    if (bookPhase !== "closed") return;
    setBookPhase("flipping");
    clearTimeout(openTimerRef.current);
    openTimerRef.current = setTimeout(() => {
      setBookPhase("open");
    }, 950);
  }, [bookPhase]);

  const closeBooklet = () => {
    clearTimeout(openTimerRef.current);
    clearTimeout(turnTimerRef.current);
    setPageTurn("");
    setDragOffset(0);
    setBookPhase("closed");
  };

  const turnToPage = useCallback(
    (nextIdx) => {
      if (bookPhase !== "open" || !count) return;
      const wrapped = ((nextIdx % count) + count) % count;
      if (wrapped === safeIdx) return;
      const dir = nextIdx > safeIdx ? "next" : "prev";
      setPageTurn(dir);
      clearTimeout(turnTimerRef.current);
      turnTimerRef.current = setTimeout(() => {
        setActiveIdx(wrapped);
        setPageTurn("");
      }, 210);
    },
    [bookPhase, count, safeIdx]
  );

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX <= absY || absX < 18) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < 320) return;
      wheelLockRef.current = now;
      if (bookPhase === "closed") {
        openBooklet();
        return;
      }
      if (bookPhase === "open" && count > 1) {
        turnToPage(safeIdx + (e.deltaX > 0 ? 1 : -1));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [bookPhase, count, safeIdx, openBooklet, turnToPage]);

  const pad = (n) => String(n).padStart(2, "0");
  const selectedDesign = useMemo(
    () => (selectedEvent ? resolveOrganizerPassTheme(selectedEvent, galleryItems) : null),
    [selectedEvent, galleryItems]
  );
  const selectedDetails = selectedEvent ? registrationDetails[selectedEvent.id] || {} : {};
  const selectedPassNo = selectedEvent ? passNoFor(selectedEvent.id) : "";

  return (
    <section className="page wallet-page wl-page">
      <div className="page-header wallet-heading">
        <div>
          <p className="eyebrow">WIZARDING PASS FOLIO</p>
          <h1>
            Your
            <br />
            <span>passbook.</span>
          </h1>
        </div>
        <p>
          Open your enchanted Campusly passbook to flip its parchment pages, reveal organizer-styled or Hogwarts
          passes, and swipe to turn leaves.
        </p>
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

      <div
        ref={stageRef}
        className={`hp-book-stage phase-${bookPhase}`}
        tabIndex={0}
        role="region"
        aria-label="Enchanted Passbook Wallet"
        onClick={(e) => {
          if (bookPhase === "closed") {
            openBooklet();
          }
        }}
        onKeyDown={(e) => {
          if (bookPhase === "closed" && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            openBooklet();
            return;
          }
          if (bookPhase === "open") {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              turnToPage(safeIdx + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              turnToPage(safeIdx - 1);
            }
          }
        }}
        onPointerDown={(e) => {
          if (e.target.closest("button, a")) return;
          dragStartRef.current = e.clientX;
          didDragRef.current = false;
        }}
        onPointerMove={(e) => {
          if (dragStartRef.current === null || bookPhase !== "open") return;
          const delta = e.clientX - dragStartRef.current;
          if (Math.abs(delta) > 8) didDragRef.current = true;
          if (didDragRef.current) {
            setDragOffset(Math.max(-90, Math.min(90, delta)));
          }
        }}
        onPointerUp={(e) => {
          if (dragStartRef.current === null) return;
          const delta = e.clientX - dragStartRef.current;
          dragStartRef.current = null;
          setDragOffset(0);
          if (bookPhase === "open" && Math.abs(delta) >= 32 && count > 1) {
            turnToPage(safeIdx + (delta < 0 ? 1 : -1));
          }
          setTimeout(() => {
            didDragRef.current = false;
          }, 0);
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
          setDragOffset(0);
          didDragRef.current = false;
        }}
      >
        {bookPhase !== "open" && (
          <div className={`hp-book-closed-wrap${bookPhase === "flipping" ? " is-opening" : ""}`}>
            <div className="hp-book-3d">
              <div className="hp-book-pages-block" aria-hidden="true">
                <span className="hp-leaf hp-leaf-1" />
                <span className="hp-leaf hp-leaf-2" />
                <span className="hp-leaf hp-leaf-3" />
              </div>

              <button
                type="button"
                className="hp-front-cover"
                onClick={(e) => {
                  e.stopPropagation();
                  openBooklet();
                }}
                aria-label="Open Harry Potter pass booklet"
              >
                <span className="hp-corner tl" aria-hidden="true" />
                <span className="hp-corner tr" aria-hidden="true" />
                <span className="hp-corner bl" aria-hidden="true" />
                <span className="hp-corner br" aria-hidden="true" />
                <span className="hp-cover-eyebrow">MINISTRY OF CAMPUS EVENTS</span>
                <span className="hp-wax-emblem" aria-hidden="true">C</span>
                <strong className="hp-cover-title">
                  Book of
                  <br />
                  Event Passes
                </strong>
                <span className="hp-cover-holder">
                  {userName} · {pad(count)} {count === 1 ? "Pass" : "Passes"}
                </span>
                <span className="hp-cover-prompt">
                  {bookPhase === "flipping" ? "Unsealing parchment pages…" : "Click to open & flip pages ✦"}
                </span>
              </button>
            </div>
          </div>
        )}

        {bookPhase === "open" && (
          <div className="hp-open-wrap">
            <div className="hp-book-topbar">
              <span className="hp-book-indicator">
                {count > 0 ? `Folio Page ${pad(safeIdx + 1)} of ${pad(count)}` : "Empty Parchment Folio"}
              </span>
              <button type="button" className="hp-seal-btn" onClick={closeBooklet}>
                Close &amp; seal folio
              </button>
            </div>

            {count > 0 && selectedEvent && selectedDesign ? (
              <div
                className={`hp-spread ${pageTurn ? `is-turning-${pageTurn}` : ""} ${
                  selectedDesign.isOrganizerCustom ? "is-organizer-ui" : "is-hp-default"
                }`}
                style={{
                  ...selectedDesign.vars,
                  transform: dragOffset
                    ? `perspective(1400px) rotateY(${(dragOffset * 0.06).toFixed(2)}deg)`
                    : undefined
                }}
              >
                <div className="hp-spine-crease" aria-hidden="true" />

                <article
                  className="hp-page hp-page-left"
                  onClick={(e) => {
                    if (didDragRef.current || e.target.closest("button, a")) return;
                    if (count > 1) turnToPage(safeIdx - 1);
                  }}
                >
                  <div className="hp-page-frame">
                    <div className="hp-page-toprow">
                      <span className="hp-edition-pill">{selectedDesign.themeLabel}</span>
                      <span className="hp-status-pill">ACTIVE PASS</span>
                    </div>

                    {selectedDesign.artSrc ? (
                      <div className="hp-poster-art-frame">
                        <img
                          src={selectedDesign.artSrc}
                          alt={selectedEvent.title}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <span className="hp-art-badge">{selectedDesign.badge}</span>
                      </div>
                    ) : (
                      <div className="hp-crest-medallion" aria-hidden="true">
                        <span>✦</span>
                        <small>{selectedEvent.category}</small>
                      </div>
                    )}

                    <h2 className="hp-event-title">{selectedEvent.title}</h2>
                    <p className="hp-event-copy">{selectedDesign.tagline}</p>

                    <div className="hp-chronicle-grid">
                      <div>
                        <span>DATE</span>
                        <strong>{selectedEvent.date}</strong>
                      </div>
                      <div>
                        <span>TIME</span>
                        <strong>{selectedEvent.time}</strong>
                      </div>
                      <div className="full">
                        <span>VENUE</span>
                        <strong>{selectedEvent.venue}</strong>
                      </div>
                    </div>

                    <div className="hp-pass-actions">
                      <button
                        type="button"
                        className="btn btn-dark"
                        onClick={() => openModal("fullPass", { eventId: selectedEvent.id })}
                      >
                        Inspect full pass ↗
                      </button>
                      <button type="button" className="btn btn-outline" onClick={() => navigate("/transport")}>
                        Find a ride
                      </button>
                    </div>
                  </div>
                </article>

                <article
                  className="hp-page hp-page-right"
                  onClick={(e) => {
                    if (didDragRef.current || e.target.closest("button, a")) return;
                    if (count > 1) turnToPage(safeIdx + 1);
                  }}
                >
                  <div className="hp-page-frame hp-ticket-folio">
                    <div className="hp-ticket-banner">
                      <span>ADMIT ONE · OFFICIAL ENTRY</span>
                      <b>{selectedEvent.organiser || "Campusly House"}</b>
                    </div>

                    <div className="hp-qr-altar">
                      <div className="hp-qr-card">
                        <QrCode passNo={selectedPassNo} />
                      </div>
                      <small>Present at gate · Tap swipe or press dot to flip</small>
                    </div>

                    <div className="hp-perforation" aria-hidden="true">
                      <i />
                      <span />
                      <i />
                    </div>

                    <dl className="hp-holder-ledger">
                      <div>
                        <dt>PASS HOLDER</dt>
                        <dd>{userName}</dd>
                      </div>
                      <div>
                        <dt>STUDENT ID</dt>
                        <dd>{userId}</dd>
                      </div>
                      <div>
                        <dt>PASS NUMBER</dt>
                        <dd>
                          <code>{selectedPassNo}</code>
                        </dd>
                      </div>
                      <div>
                        <dt>ENTRY TYPE</dt>
                        <dd>
                          {selectedDetails.mode === "team"
                            ? `Team · ${selectedDetails.teamName || "Registered"}`
                            : "Individual"}
                        </dd>
                      </div>
                    </dl>

                    <div className="hp-folio-footer">
                      <span className="hp-seal-stamp">VERIFIED BY OWLERY</span>
                      <span className="hp-folio-num">Leaf {pad(safeIdx + 1)}</span>
                    </div>
                  </div>
                </article>
              </div>
            ) : (
              <div className="hp-spread hp-spread-empty">
                <div className="hp-spine-crease" aria-hidden="true" />
                <div className="hp-empty-folio">
                  <p className="eyebrow">EMPTY PARCHMENT FOLIO</p>
                  <h2>No event passes yet.</h2>
                  <p>Register for any event on campus and its parchment pass will materialize inside this book.</p>
                  <button type="button" className="btn btn-dark" onClick={() => navigate("/events")}>
                    Explore events ↗
                  </button>
                </div>
              </div>
            )}

            {count > 0 && (
              <div className="hp-page-dots-bar">
                <div className="hp-page-dots" role="tablist" aria-label="Turn folio pages">
                  {activePasses.map((ev, idx) => (
                    <button
                      key={ev.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === safeIdx}
                      aria-label={`Turn to ${ev.title}`}
                      className={`hp-page-dot${idx === safeIdx ? " active" : ""}`}
                      onClick={() => turnToPage(idx)}
                    />
                  ))}
                </div>
                <p className="hp-swipe-note">
                  {count > 1
                    ? "Swipe left or right across the book (trackpad, touch, or drag) to turn pages."
                    : "Click Inspect full pass to enlarge your QR seal."}
                </p>
              </div>
            )}
          </div>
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
