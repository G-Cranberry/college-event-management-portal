import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CrestIcon } from "../components/CrestIcon";
import { GrimoirePhoenixArt, SkeletonKeySvg } from "../components/GrimoireCoverArt";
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
        "--hp-bg1": "#f4e5c4",
        "--hp-bg2": "#dfc492",
        "--hp-ink": "#2d1a0e",
        "--hp-sub": "#6b472c",
        "--hp-accent": "#6f371b",
        "--hp-gold": "#b6802a"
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

  const [bookPhase, setBookPhase] = useState("closed"); // "closed" | "flipping" | "open"
  const [activeIdx, setActiveIdx] = useState(0);
  const [pageTurn, setPageTurn] = useState(""); // "" | "next" | "prev"
  const [dragOffset, setDragOffset] = useState(0);
  const [coverTilt, setCoverTilt] = useState({ rx: 6, ry: -14 });

  const stageRef = useRef(null);
  const openTimerRef = useRef(null);
  const turnTimerRef = useRef(null);
  const wheelLockRef = useRef(0);
  const dragStartRef = useRef(null);
  const didDragRef = useRef(false);

  const count = sortedPasses.length;
  const safeIdx = count ? Math.min(activeIdx, count - 1) : 0;
  const currentEntry = sortedPasses[safeIdx] || null;
  const selectedEvent = currentEntry?.event || null;
  const selectedIsOver = !!currentEntry?.isOver;
  const selectedIsToday = !!currentEntry?.isToday;
  const nextUpcomingEntry = sortedPasses.find((entry) => !entry.isOver) || null;
  const userName = user?.name || displayName || "Participant";
  const userId = user?.id || "CLY-2026-042";
  const level = getEventLevel(attendanceStats.attended);

  useEffect(() => {
    return () => {
      clearTimeout(openTimerRef.current);
      clearTimeout(turnTimerRef.current);
    };
  }, []);

  const openBooklet = useCallback((immediate = false) => {
    if (bookPhase !== "closed") return;
    if (immediate) {
      clearTimeout(openTimerRef.current);
      setBookPhase("open");
      return;
    }
    setBookPhase("flipping");
    clearTimeout(openTimerRef.current);
    openTimerRef.current = setTimeout(() => {
      setBookPhase("open");
    }, 240);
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
      }, 240);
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

  const statusLabel = selectedIsOver
    ? "EVENT OVER"
    : selectedIsToday
      ? "HAPPENING TODAY"
      : safeIdx === 0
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
          Untie your vintage Phoenix-embossed grimoire to flip through parchment passes — sorted with your nearest
          upcoming events first and finished events archived at the back.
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
        aria-label="Enchanted Hogwarts Passbook"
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
              turnToPage(safeIdx + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              turnToPage(safeIdx - 1);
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
          if (bookPhase === "closed") {
            if (didDragRef.current && delta < 0) {
              setDragOffset(Math.max(-140, delta));
            }
            return;
          }
          if (bookPhase === "open" && didDragRef.current) {
            setDragOffset(Math.max(-90, Math.min(90, delta)));
          }
        }}
        onPointerUp={(e) => {
          if (dragStartRef.current === null) return;
          const delta = e.clientX - dragStartRef.current;
          dragStartRef.current = null;
          setDragOffset(0);
          if (bookPhase === "closed" && delta <= -24) {
            openBooklet(true);
          } else if (bookPhase === "open" && Math.abs(delta) >= 32 && count > 1) {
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
        <div className="hp-stage-sparkles" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>

        {bookPhase !== "open" && (
          <div
            className={`hp-book-closed-wrap${bookPhase === "flipping" ? " is-opening" : ""}`}
            onPointerMove={(e) => {
              if (bookPhase !== "closed") return;
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width - 0.5;
              const ny = (e.clientY - rect.top) / rect.height - 0.5;
              setCoverTilt({
                rx: Number((6 - ny * 14).toFixed(2)),
                ry: Number((-14 + nx * 18).toFixed(2))
              });
            }}
            onPointerLeave={() => setCoverTilt({ rx: 6, ry: -14 })}
          >
            <div
              className="hp-book-3d"
              style={
                bookPhase === "closed"
                  ? { transform: `rotateX(${coverTilt.rx}deg) rotateY(${coverTilt.ry}deg)` }
                  : undefined
              }
            >
              {/* True 3D book volume: back board, deckled right/bottom page walls, X-stitched brown spine */}
              <div className="hp-book-back-board" aria-hidden="true" />
              <div className="hp-book-foreedge" aria-hidden="true" />
              <div className="hp-book-bottom-edge" aria-hidden="true" />
              <div className="hp-book-pages-block" aria-hidden="true">
                <span className="hp-leaf hp-leaf-1" />
                <span className="hp-leaf hp-leaf-2" />
                <span className="hp-leaf hp-leaf-3" />
              </div>

              <div className="hp-book-spine" aria-hidden="true">
                <span className="hp-spine-x" />
                <span className="hp-spine-rib" />
                <span className="hp-spine-x" />
                <span className="hp-spine-title">PASSBOOK IX¾</span>
                <span className="hp-spine-x" />
                <span className="hp-spine-rib" />
                <span className="hp-spine-x" />
              </div>

              <div className="hp-bookmark-ribbon" aria-hidden="true" />

              {/* First-page 3D Embossed Phoenix & Key-Wrapped Vintage Brown Cover */}
              <button
                type="button"
                className="hp-front-cover hp-grimoire-cover"
                style={
                  bookPhase === "closed" && dragOffset < 0
                    ? {
                        transform: `translateZ(2px) rotateY(${Math.max(-130, dragOffset * 0.95).toFixed(1)}deg)`,
                        transition: "none"
                      }
                    : undefined
                }
                onClick={(e) => {
                  e.stopPropagation();
                  if (didDragRef.current) return;
                  openBooklet();
                }}
                aria-label="Open Hogwarts Passbook"
              >
                <GrimoirePhoenixArt />
                <span className="hp-corner tl" aria-hidden="true" />
                <span className="hp-corner tr" aria-hidden="true" />
                <span className="hp-corner bl" aria-hidden="true" />
                <span className="hp-corner br" aria-hidden="true" />

                {/* Wrap-around leather cord/strap & hanging bronze skeleton key */}
                <div className="hp-wrap-belt" aria-hidden="true">
                  <span className="hp-wrap-flap" />
                  <span className="hp-key-charm">
                    <SkeletonKeySvg />
                  </span>
                </div>

                <div className="hp-cover-top">
                  <span className="hp-cover-eyebrow">HOGWARTS ARCHIVE OF EVENTS</span>
                </div>

                <div className="hp-cover-bottom-plate">
                  <strong className="hp-cover-title">Passbook</strong>
                  <span className="hp-cover-holder">
                    {userName} · {pad(count)} {count === 1 ? "Pass" : "Passes"}
                  </span>
                  {nextUpcomingEntry && (
                    <span className="hp-cover-next-pill">
                      Next: {nextUpcomingEntry.event.title} · {nextUpcomingEntry.event.date}
                    </span>
                  )}
                  <span className="hp-cover-prompt">
                    {bookPhase === "flipping" ? "Alohomora · Untying leather seal…" : "Click to untie key & open ✦"}
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        {bookPhase === "open" && (
          <div className="hp-open-wrap">
            <div className="hp-book-topbar">
              <span className="hp-book-indicator">
                {count > 0
                  ? `✦ Spread ${pad(safeIdx + 1)} of ${pad(count)} · ${
                      selectedIsOver ? "Archived (Event Over)" : "Upcoming Priority"
                    }`
                  : "✦ Empty Parchment Folio"}
              </span>
              <button type="button" className="hp-seal-btn" onClick={closeBooklet}>
                Mischief Managed · Seal book
              </button>
            </div>

            {count > 0 && selectedEvent && selectedDesign ? (
              <div
                className={`hp-open-board ${selectedIsOver ? "is-over-pass" : ""} ${
                  pageTurn ? `is-turning-${pageTurn}` : ""
                }`}
                style={{
                  ...selectedDesign.vars,
                  transform: dragOffset
                    ? `perspective(1600px) rotateY(${(dragOffset * 0.05).toFixed(2)}deg)`
                    : undefined
                }}
              >
                <span className="hp-board-corner tl" aria-hidden="true" />
                <span className="hp-board-corner tr" aria-hidden="true" />
                <span className="hp-board-corner bl" aria-hidden="true" />
                <span className="hp-board-corner br" aria-hidden="true" />
                <div className="hp-open-ribbon" aria-hidden="true" />

                <div className="hp-page-stack hp-page-stack-left" aria-hidden="true" />
                <div className="hp-page-stack hp-page-stack-right" aria-hidden="true" />

                <div
                  className={`hp-spread ${selectedDesign.isOrganizerCustom ? "is-organizer-ui" : "is-hp-default"}`}
                >
                  <div className="hp-spine-crease" aria-hidden="true" />
                  {pageTurn && <div className={`hp-turning-leaf is-${pageTurn}`} aria-hidden="true" />}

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
                          <CrestIcon size={30} />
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
                        <span className="hp-folio-num">Folio · p. {pad(safeIdx * 2 + 1)}</span>
                        <span className="hp-solemn-note">
                          {selectedIsOver ? "Event concluded · Kept in archive" : "Sorted by nearest upcoming date"}
                        </span>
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
                            : "Present to Gatekeeper · Lumos ready"}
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
                        <span className="hp-folio-num">Leaf {pad(safeIdx * 2 + 2)}</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            ) : (
              <div className="hp-open-board">
                <span className="hp-board-corner tl" aria-hidden="true" />
                <span className="hp-board-corner tr" aria-hidden="true" />
                <span className="hp-board-corner bl" aria-hidden="true" />
                <span className="hp-board-corner br" aria-hidden="true" />
                <div className="hp-open-ribbon" aria-hidden="true" />
                <div className="hp-page-stack hp-page-stack-left" aria-hidden="true" />
                <div className="hp-page-stack hp-page-stack-right" aria-hidden="true" />

                <div className="hp-spread hp-spread-empty">
                  <div className="hp-spine-crease" aria-hidden="true" />
                  <article className="hp-page hp-page-left hp-empty-folio">
                    <div className="hp-page-frame hp-empty-frame">
                      <CrestIcon size={54} />
                      <p className="eyebrow">MARAUDER&apos;S ARCHIVE</p>
                      <h2 className="hp-event-title">Blank parchment awaits.</h2>
                      <p className="hp-event-copy">
                        “I solemnly swear that I am up to no good.” Register for any campus event and your enchanted
                        entry pass will appear in order of upcoming dates.
                      </p>
                      <div className="hp-folio-footer">
                        <span className="hp-folio-num">Folio · p. 01</span>
                        <span className="hp-solemn-note">Hogwarts Registry</span>
                      </div>
                    </div>
                  </article>
                  <article className="hp-page hp-page-right hp-empty-folio">
                    <div className="hp-page-frame hp-empty-frame">
                      <span className="hp-wax-emblem hp-empty-wax" aria-hidden="true">
                        9¾
                      </span>
                      <p className="eyebrow">NO ACTIVE PASSES YET</p>
                      <h3>Summon your first pass.</h3>
                      <p className="hp-event-copy">
                        Explore upcoming technical, cultural, sports, and music gatherings to claim your Hogwarts-sealed
                        QR ticket.
                      </p>
                      <button type="button" className="btn btn-dark" onClick={() => navigate("/events")}>
                        Explore events ↗
                      </button>
                      <div className="hp-folio-footer">
                        <span className="hp-seal-stamp">OWLERY POST READY</span>
                        <span className="hp-folio-num">Leaf 02</span>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            )}

            {count > 0 && (
              <div className="hp-page-dots-bar">
                <div className="hp-page-nav-row">
                  {count > 1 && (
                    <button
                      type="button"
                      className="hp-turn-btn"
                      onClick={() => turnToPage(safeIdx - 1)}
                      aria-label="Previous pass page"
                    >
                      ← Prev leaf
                    </button>
                  )}

                  <div className="hp-page-dots" role="tablist" aria-label="Turn folio pages">
                    {sortedPasses.map((entry, idx) => (
                      <button
                        key={entry.event.id}
                        type="button"
                        role="tab"
                        aria-selected={idx === safeIdx}
                        aria-label={`Turn to ${entry.event.title}`}
                        className={`hp-page-dot${idx === safeIdx ? " active" : ""}${entry.isOver ? " is-over" : ""}`}
                        onClick={() => turnToPage(idx)}
                      />
                    ))}
                  </div>

                  {count > 1 && (
                    <button
                      type="button"
                      className="hp-turn-btn"
                      onClick={() => turnToPage(safeIdx + 1)}
                      aria-label="Next pass page"
                    >
                      Next leaf →
                    </button>
                  )}
                </div>
                <p className="hp-swipe-note">
                  {count > 1
                    ? "Nearest upcoming events appear first; completed events are archived at the end."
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
