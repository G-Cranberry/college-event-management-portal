import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import passbookClosedImg from "../assets/passbook-closed.jpg";
import passbookOpenImg from "../assets/passbook-open.jpg";
import { CrestIcon } from "../components/CrestIcon";
import { QrCode } from "../components/QrCode";
import { POSTER_THEMES } from "../utils/certificates";
import { parseEventDate, startOfToday } from "../utils/dates";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { getEventLevel } from "../utils/achievements";

function parseTimeMinutes(timeStr) {
  const m = String(timeStr || "").trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return 0;
  let hours = parseInt(m[1], 10);
  const mins = parseInt(m[2] || "0", 10);
  const period = (m[3] || "").toUpperCase();
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function getEventTiming(event, todayMs) {
  const d = parseEventDate(event?.dateISO || event?.date);
  if (!d) {
    return { dateMs: Number.MAX_SAFE_INTEGER, sortMs: Number.MAX_SAFE_INTEGER, isOver: false, isToday: false };
  }
  const dateMs = d.getTime();
  const sortMs = dateMs + parseTimeMinutes(event?.time) * 60000;
  return {
    dateMs,
    sortMs,
    isOver: dateMs < todayMs,
    isToday: dateMs === todayMs
  };
}

function resolveOrganizerPassTheme(event, galleryItems) {
  const posterItem = galleryItems.find((item) => Number(item.eventId) === Number(event.id) && item.isPoster);
  const style = event.posterStyle || posterItem?.posterStyle || null;
  const hasUploadedCover = typeof event.image === "string" && event.image.startsWith("data:");

  if (!style && !posterItem && !hasUploadedCover) {
    return {
      isOrganizerCustom: false,
      themeLabel: "Hogwarts Sepia Parchment",
      artSrc: "",
      badge: `${event.category} · Enchanted Pass`,
      tagline: event.description || "",
      vars: {
        "--hp-ink": "#2d1a0e",
        "--hp-sub": "#6b472c",
        "--hp-accent": "#6f371b",
        "--hp-gold": "#9e6e24"
      }
    };
  }

  const preset = POSTER_THEMES[style?.themeId] || POSTER_THEMES["cream-maroon"];
  return {
    isOrganizerCustom: true,
    themeLabel: `House Edition · ${preset.name}`,
    artSrc: posterItem?.src || event.image || "",
    badge: style?.badge || `${event.category} · Official Poster`,
    tagline: style?.tagline || event.description || "",
    vars: {
      "--hp-ink": "#2d1a0e",
      "--hp-sub": "#6b472c",
      "--hp-accent": preset.accent || "#6f371b",
      "--hp-gold": preset.gold || "#9e6e24"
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

  const todayMs = startOfToday().getTime();

  const sortedPasses = useMemo(() => {
    const registered = events.filter((e) => registrations.includes(e.id));
    return registered
      .map((event) => ({ event, ...getEventTiming(event, todayMs) }))
      .sort((a, b) => {
        if (a.isOver !== b.isOver) return a.isOver ? 1 : -1;
        if (!a.isOver) return a.sortMs - b.sortMs;
        return b.sortMs - a.sortMs;
      });
  }, [events, registrations, todayMs]);

  // Spread 0 = Oath & Index; Spread 1..count = individual sorted passes; Spread count+1 = Closing leaf
  const [bookPhase, setBookPhase] = useState("closed"); // "closed" | "opening" | "open"
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [mobileLeafIdx, setMobileLeafIdx] = useState(0);
  const [isMobileBook, setIsMobileBook] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches
  );
  const [flipState, setFlipState] = useState(null); // { key, dir: "next" | "prev" } | null

  const stageRef = useRef(null);
  const wheelLockRef = useRef(0);
  const dragStartRef = useRef(null);
  const didDragRef = useRef(false);
  const openTimerRef = useRef(null);
  const flipTimerRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const sync = () => setIsMobileBook(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      clearTimeout(openTimerRef.current);
      clearTimeout(flipTimerRef.current);
    };
  }, []);

  const count = sortedPasses.length;
  // Spread 0 = Oath & Index; 1..count = Passes; count+1 = Empty Closing Flyleaf (when count > 0)
  const totalSpreads = count > 0 ? count + 2 : 1;
  // Mobile single-leaf mode: 0=Oath, 1=Index, 2..2*count+1=Pass pages, 2*count+2=Closing leaf
  const totalMobileLeaves = count > 0 ? count * 2 + 3 : 2;
  const safeMobileLeaf = Math.min(mobileLeafIdx, totalMobileLeaves - 1);
  const mobileSide = safeMobileLeaf % 2 === 0 ? "left" : "right";

  const safeSpread = isMobileBook ? Math.floor(safeMobileLeaf / 2) : Math.min(spreadIdx, totalSpreads - 1);
  const activeStep = isMobileBook ? safeMobileLeaf : safeSpread;
  const totalSteps = isMobileBook ? totalMobileLeaves : totalSpreads;

  const isClosingLeaf = count > 0 && safeSpread === count + 1;
  const passIdx = safeSpread >= 1 && safeSpread <= count ? safeSpread - 1 : -1;
  const currentEntry = passIdx >= 0 ? sortedPasses[passIdx] || null : null;
  const selectedEvent = currentEntry?.event || null;
  const selectedIsOver = !!currentEntry?.isOver;
  const selectedIsToday = !!currentEntry?.isToday;
  const nextUpcomingEntry = sortedPasses.find((entry) => !entry.isOver) || null;
  const userName = user?.name || displayName || "Participant";
  const userId = user?.id || "CLY-2026-042";
  const level = getEventLevel(attendanceStats.attended);

  const openBooklet = useCallback(() => {
    if (bookPhase !== "closed") return;
    clearTimeout(openTimerRef.current);
    setSpreadIdx(0);
    setMobileLeafIdx(0);
    setFlipState(null);
    setBookPhase("opening");
    openTimerRef.current = setTimeout(() => {
      setBookPhase("open");
    }, 660);
  }, [bookPhase]);

  const closeBooklet = useCallback(() => {
    clearTimeout(openTimerRef.current);
    clearTimeout(flipTimerRef.current);
    setFlipState(null);
    setBookPhase("closed");
  }, []);

  const turnToStep = useCallback(
    (nextStep) => {
      if (bookPhase !== "open") return;
      if (nextStep < 0) return;
      if (nextStep >= totalSteps) {
        closeBooklet();
        return;
      }
      if (nextStep === activeStep) return;
      const dir = nextStep > activeStep ? "next" : "prev";
      clearTimeout(flipTimerRef.current);
      setFlipState({ key: Date.now(), dir });
      if (isMobileBook) {
        setMobileLeafIdx(nextStep);
      } else {
        setSpreadIdx(nextStep);
      }
      flipTimerRef.current = setTimeout(() => {
        setFlipState(null);
      }, 480);
    },
    [bookPhase, totalSteps, activeStep, isMobileBook, closeBooklet]
  );

  const turnToSpread = useCallback(
    (nextSpread) => {
      if (isMobileBook) {
        turnToStep(Math.max(0, nextSpread) * 2);
      } else {
        turnToStep(nextSpread);
      }
    },
    [isMobileBook, turnToStep]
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
      if (bookPhase === "open" && totalSteps > 1) {
        turnToStep(activeStep + (e.deltaX > 0 ? 1 : -1));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [bookPhase, totalSteps, activeStep, openBooklet, turnToStep]);

  const pad = (n) => String(n).padStart(2, "0");
  const selectedDesign = useMemo(
    () => (selectedEvent ? resolveOrganizerPassTheme(selectedEvent, galleryItems) : null),
    [selectedEvent, galleryItems]
  );
  const selectedDetails = selectedEvent ? registrationDetails[selectedEvent.id] || {} : {};
  const selectedPassNo = selectedEvent ? passNoFor(selectedEvent.id) : "";

  const statusLabel = selectedIsOver
    ? "EVENT OVER"
    : selectedIsToday
      ? "HAPPENING TODAY"
      : passIdx === 0
        ? "NEXT UPCOMING"
        : "UPCOMING PASS";

  return (
    <section className="page wallet-page wl-page">
      <div className="page-header wallet-heading">
        <div>
          <p className="eyebrow">HOGWARTS ARCHIVAL FOLIO</p>
          <h1>
            Your
            <br />
            <span>passbook.</span>
          </h1>
        </div>
        <p>
          Open your antique leather passbook to swear the folio oath and browse your passes — nearest upcoming events
          appear first, and finished events are archived at the end.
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
            <small>TOTAL PASSES</small>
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
            <small>WIZARD RANK</small>
          </div>
        </article>
      </div>

      <div
        ref={stageRef}
        className={`hp-book-stage phase-${bookPhase}`}
        tabIndex={0}
        role="region"
        aria-label="Antique Leather Passbook"
        onClick={() => {
          if (bookPhase === "closed" && !didDragRef.current) {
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
              turnToStep(activeStep + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              turnToStep(activeStep - 1);
            }
          }
        }}
        onPointerDown={(e) => {
          if (bookPhase === "open" && e.target.closest("button, a")) return;
          dragStartRef.current = e.clientX;
          didDragRef.current = false;
        }}
        onPointerMove={(e) => {
          if (dragStartRef.current === null) return;
          const delta = e.clientX - dragStartRef.current;
          if (Math.abs(delta) > 8) didDragRef.current = true;
        }}
        onPointerUp={(e) => {
          if (dragStartRef.current === null) return;
          const delta = e.clientX - dragStartRef.current;
          dragStartRef.current = null;
          if (bookPhase === "closed" && delta <= -24) {
            openBooklet();
          } else if (bookPhase === "open" && Math.abs(delta) >= 28) {
            turnToStep(activeStep + (delta < 0 ? 1 : -1));
          }
          setTimeout(() => {
            didDragRef.current = false;
          }, 0);
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
          didDragRef.current = false;
        }}
      >
        {(bookPhase === "closed" || bookPhase === "opening") && (
          <div className={`hp-book-closed-wrap${bookPhase === "opening" ? " is-opening" : ""}`}>
            <div className="hp-book-cast-shadow" aria-hidden="true" />
            <div className={`hp-book-3d${bookPhase === "opening" ? " is-opening" : ""}`}>
              <div
                className="hp-book-back-board"
                style={{ backgroundImage: `url("${passbookClosedImg}")` }}
                aria-hidden="true"
              />
              <div
                className="hp-first-parchment-peek"
                style={{ backgroundImage: `url("${passbookOpenImg}")` }}
                aria-hidden="true"
              >
                <span className="hp-peek-oath">“I solemnly swear that I am up to no good.”</span>
              </div>
              <div className="hp-book-foreedge" aria-hidden="true" />
              <div className="hp-book-bottom-edge" aria-hidden="true" />
              <span className="hp-book-ribbon" aria-hidden="true" />

              {bookPhase === "opening" && (
                <div className="hp-auto-flip-stack" aria-hidden="true">
                  <div className="hp-auto-flip-leaf leaf-1" />
                  <div className="hp-auto-flip-leaf leaf-2" />
                  <div className="hp-auto-flip-leaf leaf-3" />
                  <div className="hp-auto-flip-leaf leaf-4" />
                </div>
              )}

              <div
                className="hp-book-spine"
                style={{ backgroundImage: `url("${passbookClosedImg}")` }}
                aria-hidden="true"
              >
                <i className="hp-spine-band" />
                <i className="hp-spine-band" />
                <i className="hp-spine-band" />
                <i className="hp-spine-band" />
                <i className="hp-spine-band" />
              </div>

              <div className={`hp-cover-leaf${bookPhase === "opening" ? " is-opening" : ""}`}>
                <button
                  type="button"
                  className="hp-front-cover hp-front-cover--crimson"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (didDragRef.current) return;
                    openBooklet();
                  }}
                  aria-label="Open the Folio"
                >
                  {/* Art-Nouveau golden botanical vinework & blossoms (vintage crimson folio) */}
                  <svg className="hp-cover-botanical-svg" viewBox="0 0 260 360" fill="none" aria-hidden="true">
                    <rect x="8" y="8" width="244" height="344" rx="4" stroke="#e4bc68" strokeWidth="1.4" strokeOpacity="0.82" />
                    <rect x="14" y="14" width="232" height="332" rx="3" stroke="#e4bc68" strokeWidth="0.8" strokeOpacity="0.6" />
                    <path
                      d="M130 342 C130 270, 128 210, 130 130 M130 285 C95 260, 62 248, 38 205 M130 265 C168 242, 202 225, 224 176 M130 212 C88 188, 52 162, 34 110 M130 192 C172 168, 208 140, 226 88 M130 315 C105 305, 82 320, 56 332 M130 315 C155 305, 178 320, 204 332"
                      stroke="#e4bc68"
                      strokeWidth="1.25"
                      strokeOpacity="0.72"
                      strokeLinecap="round"
                    />
                    {[
                      [42, 46],
                      [218, 52],
                      [36, 152],
                      [220, 184],
                      [74, 276],
                      [184, 278],
                      [130, 118],
                    ].map(([cx, cy], idx) => (
                      <g key={idx} transform={`translate(${cx}, ${cy})`}>
                        <circle r="11" fill="#f3d88c" fillOpacity="0.16" stroke="#e4bc68" strokeWidth="1" />
                        <path
                          d="M0-10 L2.5-3 L10 0 L2.5 3 L0 10 L-2.5 3 L-10 0 L-2.5-3 Z"
                          fill="#f6df9d"
                          fillOpacity="0.78"
                        />
                        <circle r="3" fill="#b47e28" stroke="#f6df9d" strokeWidth="0.8" />
                      </g>
                    ))}
                  </svg>

                  <span className="hp-cover-eyebrow">— CAMPUSLY FOLIO —</span>

                  <div className="hp-cover-emblem-block">
                    <div className="hp-cover-crest-ring" aria-hidden="true">
                      <CrestIcon size={54} />
                    </div>
                    <strong className="hp-cover-title">
                      STANDARD BOOK
                      <br />
                      OF EVENT PASSES
                    </strong>
                    <div className="hp-cover-ornament" aria-hidden="true">
                      <span />
                      <i>✦</i>
                      <span />
                    </div>
                    <span className="hp-cover-holder">
                      {userName} · {pad(count)} {count === 1 ? "Pass" : "Passes"}
                    </span>
                    {nextUpcomingEntry && (
                      <span className="hp-cover-next-line">
                        Next: {nextUpcomingEntry.event.title} · {nextUpcomingEntry.event.date}
                      </span>
                    )}
                  </div>

                  <span className="hp-cover-open-engraving">Open the Folio ✦</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {bookPhase === "open" && (
          <div className="hp-open-wrap is-entered">
            <div className="hp-book-topbar">
              <span className="hp-book-indicator">
                {safeSpread === 0
                  ? "✦ First Page · The Marauder's Oath"
                  : isClosingLeaf
                    ? "✦ Final Leaf · End of Passbook"
                    : `✦ Pass ${pad(passIdx + 1)} of ${pad(count)} · ${
                        selectedIsOver ? "Event Over (Archived)" : "Upcoming Priority"
                      }`}
              </span>
              <button type="button" className="hp-seal-btn" onClick={closeBooklet}>
                Mischief Managed · Close book
              </button>
            </div>

            {safeSpread === 0 ? (
              <div
                className={`hp-real-open-book${isMobileBook ? ` is-mobile-single side-${mobileSide}` : ""}`}
                style={isMobileBook ? { backgroundImage: `url("${passbookClosedImg}")` } : undefined}
              >
                <img src={passbookOpenImg} alt="" aria-hidden="true" className="hp-real-open-bg" />
                <div className="hp-spine-gutter" aria-hidden="true" />
                {flipState && (
                  <div key={flipState.key} className={`hp-turning-leaf is-${flipState.dir}`} aria-hidden="true" />
                )}
                <div className="hp-real-pages-grid" key={`step-${activeStep}`}>
                  <article
                    className="hp-page hp-page-left hp-oath-page"
                    style={isMobileBook ? { backgroundImage: `url("${passbookOpenImg}")` } : undefined}
                    onClick={(e) => {
                      if (!isMobileBook || didDragRef.current || e.target.closest("button, a")) return;
                      turnToStep(activeStep + 1);
                    }}
                  >
                    <div className="hp-page-frame hp-oath-frame">
                      <div className="hp-oath-crest">
                        <CrestIcon size={36} />
                      </div>
                      <p className="hp-oath-eyebrow">THE MARAUDER&apos;S ARCHIVE</p>
                      <h2 className="hp-oath-quote">
                        “I solemnly swear that I am up to no good.”
                      </h2>
                      <p className="hp-oath-sub">
                        Herein lie the enchanted entry scrolls of <strong>{userName}</strong>, bound in order of
                        upcoming gatherings at Campusly.
                      </p>

                      <dl className="hp-holder-ledger hp-oath-ledger">
                        <div>
                          <dt>BEARER</dt>
                          <dd>{userName}</dd>
                        </div>
                        <div>
                          <dt>WIZARD ID</dt>
                          <dd>{userId}</dd>
                        </div>
                        <div>
                          <dt>RANK</dt>
                          <dd>{level.name}</dd>
                        </div>
                        <div>
                          <dt>INSCRIBED PASSES</dt>
                          <dd>{pad(count)}</dd>
                        </div>
                      </dl>

                      <div className="hp-folio-footer">
                        <span className="hp-folio-num">Folio · p. 01</span>
                        <span className="hp-solemn-note">Messrs Moony, Wormtail, Padfoot &amp; Prongs</span>
                      </div>
                    </div>
                  </article>

                  <article
                    className="hp-page hp-page-right hp-index-page"
                    style={isMobileBook ? { backgroundImage: `url("${passbookOpenImg}")` } : undefined}
                    onClick={(e) => {
                      if (didDragRef.current || e.target.closest("button, a")) return;
                      turnToStep(activeStep + 1);
                    }}
                  >
                    <div className="hp-page-frame">
                      <div className="hp-ticket-banner">
                        <span>CHAMBER OF PASSES · INDEX</span>
                        <b>{pad(count)} {count === 1 ? "SCROLL" : "SCROLLS"}</b>
                      </div>

                      {count > 0 ? (
                        <>
                          <div className="hp-index-list">
                            {sortedPasses.slice(0, 5).map((entry, idx) => (
                              <button
                                key={entry.event.id}
                                type="button"
                                className={`hp-index-row${entry.isOver ? " is-over" : ""}`}
                                onClick={() => turnToSpread(idx + 1)}
                              >
                                <span className="hp-index-num">{pad(idx + 1)}</span>
                                <span className="hp-index-info">
                                  <strong>{entry.event.title}</strong>
                                  <small>
                                    {entry.event.date} · {entry.event.venue}
                                  </small>
                                </span>
                                <span className={`hp-index-tag${entry.isOver ? " is-over" : ""}`}>
                                  {entry.isOver ? "OVER" : entry.isToday ? "TODAY" : idx === 0 ? "NEXT" : "SOON"}
                                </span>
                              </button>
                            ))}
                            {sortedPasses.length > 5 && (
                              <div className="hp-index-more">
                                +{sortedPasses.length - 5} more {sortedPasses.length - 5 === 1 ? "pass" : "passes"} ahead →
                              </div>
                            )}
                          </div>
                          <div className="hp-pass-actions">
                            <button type="button" className="btn btn-dark" onClick={() => turnToSpread(1)}>
                              Open first pass →
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="hp-empty-index">
                          <h3>No passes inscribed yet.</h3>
                          <p className="hp-event-copy">
                            Explore upcoming campus events and register to summon your first Hogwarts-sealed QR ticket
                            onto these pages.
                          </p>
                          <button type="button" className="btn btn-dark" onClick={() => navigate("/events")}>
                            Explore events ↗
                          </button>
                        </div>
                      )}

                      <div className="hp-folio-footer">
                        <span className="hp-wax-stamp" aria-label="Owlery verified wax seal">
                          <i>C</i>
                          <span>OWLERY REGISTRY</span>
                        </span>
                        <span className="hp-folio-num">Leaf 02</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            ) : isClosingLeaf ? (
              <div
                className={`hp-real-open-book${isMobileBook ? ` is-mobile-single side-${mobileSide}` : ""}`}
                style={isMobileBook ? { backgroundImage: `url("${passbookClosedImg}")` } : undefined}
              >
                <img src={passbookOpenImg} alt="" aria-hidden="true" className="hp-real-open-bg" />
                <div className="hp-spine-gutter" aria-hidden="true" />
                {flipState && (
                  <div key={flipState.key} className={`hp-turning-leaf is-${flipState.dir}`} aria-hidden="true" />
                )}
                <div className="hp-real-pages-grid" key={`step-${activeStep}`}>
                  <article
                    className="hp-page hp-page-left hp-closing-page"
                    style={isMobileBook ? { backgroundImage: `url("${passbookOpenImg}")` } : undefined}
                    onClick={(e) => {
                      if (didDragRef.current || e.target.closest("button, a")) return;
                      if (isMobileBook) closeBooklet();
                      else turnToStep(activeStep - 1);
                    }}
                  >
                    <div className="hp-page-frame hp-oath-frame hp-closing-frame">
                      <p className="hp-oath-eyebrow">MISCHIEF MANAGED</p>
                      <h2 className="hp-closing-title">End of Registered Passes</h2>
                      <p className="hp-oath-sub">
                        You have turned past all {pad(count)} {count === 1 ? "pass" : "passes"} inscribed for{" "}
                        <strong>{userName}</strong>.
                      </p>
                      <div className="hp-closing-actions">
                        <button type="button" className="btn btn-outline" onClick={() => turnToSpread(safeSpread - 1)}>
                          ← Back to last pass
                        </button>
                        <button type="button" className="btn btn-dark" onClick={closeBooklet}>
                          Close book ✦
                        </button>
                      </div>
                      <div className="hp-folio-footer">
                        <span className="hp-folio-num">Folio · p. {pad(safeSpread * 2 + 1)}</span>
                        <span className="hp-solemn-note">Tap right leaf to close</span>
                      </div>
                    </div>
                  </article>

                  <article
                    className="hp-page hp-page-right hp-blank-flyleaf"
                    onClick={(e) => {
                      if (didDragRef.current || e.target.closest("button, a")) return;
                      closeBooklet();
                    }}
                    title="Click to close passbook"
                  >
                    <div className="hp-page-frame hp-blank-flyleaf-frame">
                      <span className="hp-blank-mark" aria-hidden="true">✦</span>
                      <div className="hp-folio-footer">
                        <span className="hp-wax-stamp" aria-label="Owlery seal">
                          <i>C</i>
                          <span>FINIS</span>
                        </span>
                        <span className="hp-folio-num">Leaf {pad(safeSpread * 2 + 2)}</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            ) : (
              selectedEvent &&
              selectedDesign && (
                <div
                  className={`hp-real-open-book ${selectedIsOver ? "is-over-pass" : ""}${
                    isMobileBook ? ` is-mobile-single side-${mobileSide}` : ""
                  }`}
                  style={{
                    ...selectedDesign.vars,
                    ...(isMobileBook ? { backgroundImage: `url("${passbookClosedImg}")` } : {})
                  }}
                >
                  <img src={passbookOpenImg} alt="" aria-hidden="true" className="hp-real-open-bg" />
                  <div className="hp-spine-gutter" aria-hidden="true" />
                  {flipState && (
                    <div key={flipState.key} className={`hp-turning-leaf is-${flipState.dir}`} aria-hidden="true" />
                  )}

                  <div className="hp-real-pages-grid" key={`step-${activeStep}`}>
                    <article
                      className="hp-page hp-page-left"
                      style={isMobileBook ? { backgroundImage: `url("${passbookOpenImg}")` } : undefined}
                      onClick={(e) => {
                        if (didDragRef.current || e.target.closest("button, a")) return;
                        turnToStep(isMobileBook ? activeStep + 1 : activeStep - 1);
                      }}
                    >
                      <div className="hp-page-frame">
                        <div className="hp-page-toprow">
                          <span className="hp-edition-pill">{selectedDesign.themeLabel}</span>
                          <span className={`hp-status-pill${selectedIsOver ? " is-over" : ""}`}>{statusLabel}</span>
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
                            <CrestIcon size={28} />
                            <div>
                              <small>{selectedEvent.category}</small>
                              <span>{selectedIsOver ? "Archived Chronicle" : "Hogwarts Official Scroll"}</span>
                            </div>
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
                            <span>CHAMBER / VENUE</span>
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
                          {!selectedIsOver && (
                            <button type="button" className="btn btn-outline" onClick={() => navigate("/transport")}>
                              Find a ride
                            </button>
                          )}
                        </div>

                        <div className="hp-folio-footer">
                          <span className="hp-folio-num">Folio · p. {pad(safeSpread * 2 + 1)}</span>
                          <span className="hp-solemn-note">
                            {selectedIsOver ? "Event concluded · Archived" : "Sorted by nearest upcoming date"}
                          </span>
                        </div>
                      </div>
                    </article>

                    <article
                      className="hp-page hp-page-right"
                      style={isMobileBook ? { backgroundImage: `url("${passbookOpenImg}")` } : undefined}
                      onClick={(e) => {
                        if (didDragRef.current || e.target.closest("button, a")) return;
                        turnToStep(activeStep + 1);
                      }}
                    >
                      <div className="hp-page-frame hp-ticket-folio">
                        <div className="hp-ticket-banner">
                          <span>{selectedIsOver ? "ARCHIVE · EVENT CONCLUDED" : "PLATFORM 9¾ · ADMIT ONE"}</span>
                          <b>{selectedEvent.organiser || "Campusly House"}</b>
                        </div>

                        <div className="hp-qr-altar">
                          <div className="hp-qr-card">
                            <QrCode passNo={selectedPassNo} />
                          </div>
                          <small>
                            {selectedIsOver
                              ? "Archived entry record · Event date has passed"
                              : "Present to Gatekeeper at entry"}
                          </small>
                        </div>

                        <div className="hp-perforation" aria-hidden="true">
                          <i />
                          <span />
                          <b>✦</b>
                          <span />
                          <i />
                        </div>

                        <dl className="hp-holder-ledger">
                          <div>
                            <dt>PASS HOLDER</dt>
                            <dd>{userName}</dd>
                          </div>
                          <div>
                            <dt>WIZARD ID</dt>
                            <dd>{userId}</dd>
                          </div>
                          <div>
                            <dt>SCROLL NUMBER</dt>
                            <dd>
                              <code>{selectedPassNo}</code>
                            </dd>
                          </div>
                          <div>
                            <dt>ENTRY TYPE</dt>
                            <dd>
                              {selectedDetails.mode === "team"
                                ? `Order · ${selectedDetails.teamName || "Team"}`
                                : "Solo Wizard"}
                            </dd>
                          </div>
                        </dl>

                        <div className="hp-folio-footer">
                          <span className="hp-wax-stamp" aria-label="Owlery verified wax seal">
                            <i>C</i>
                            <span>{selectedIsOver ? "ARCHIVED BY OWLERY" : "OWLERY VERIFIED"}</span>
                          </span>
                          <span className="hp-folio-num">Leaf {pad(safeSpread * 2 + 2)}</span>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              )
            )}

            {bookPhase === "open" && (
              <div className="hp-page-dots-bar">
                <div className="hp-page-nav-row">
                  <button
                    type="button"
                    className="hp-turn-btn"
                    disabled={activeStep === 0}
                    onClick={() => turnToStep(activeStep - 1)}
                    aria-label="Previous folio page"
                  >
                    ← Prev leaf
                  </button>

                  {totalSteps > 1 && (
                    <div className="hp-page-dots" role="tablist" aria-label="Turn folio pages">
                      {Array.from({ length: totalSteps }, (_, idx) => {
                        const spreadForDot = isMobileBook ? Math.floor(idx / 2) : idx;
                        const isEndDot = count > 0 && spreadForDot === count + 1;
                        const entry = spreadForDot >= 1 && spreadForDot <= count ? sortedPasses[spreadForDot - 1] : null;
                        return (
                          <button
                            key={`${idx}-${entry ? entry.event.id : isEndDot ? "finis" : "oath"}`}
                            type="button"
                            role="tab"
                            aria-selected={idx === activeStep}
                            aria-label={
                              entry
                                ? `Turn to ${entry.event.title}`
                                : isEndDot
                                  ? "Turn to Closing leaf"
                                  : "Turn to Oath first page"
                            }
                            className={`hp-page-dot${idx === activeStep ? " active" : ""}${
                              entry?.isOver || isEndDot ? " is-over" : ""
                            }`}
                            onClick={() => turnToStep(idx)}
                          />
                        );
                      })}
                    </div>
                  )}

                  <button
                    type="button"
                    className="hp-turn-btn"
                    onClick={() => turnToStep(activeStep + 1)}
                    aria-label={activeStep >= totalSteps - 1 ? "Close passbook" : "Next folio page"}
                  >
                    {activeStep >= totalSteps - 1 ? "Close book ✦" : "Next leaf →"}
                  </button>
                </div>
                <p className="hp-swipe-note">
                  {isMobileBook
                    ? "Swipe left or right to flip pages; past the last pass closes the folio."
                    : "First page starts with your Oath & Index; turning past the last pass reaches the end leaf and closes the book."}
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
