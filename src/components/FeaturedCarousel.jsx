import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FALLBACK_EVENT_IMAGE } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function FeaturedCarousel() {
  const { isOrganiser } = useAuth();
  const { visibleEvents, registrations, openModal } = usePortal();
  const navigate = useNavigate();

  const featured = visibleEvents.slice(0, 12);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const rootRef = useRef(null);
  const dragStartRef = useRef(null);
  const dragDeltaRef = useRef(0);
  const capturedRef = useRef(false);
  const didDragRef = useRef(false);
  const wheelLockRef = useRef(0);

  const count = featured.length;
  const safeIndex = count ? ((activeIndex % count) + count) % count : 0;

  const move = useCallback(
    (dir) => {
      if (!count) return;
      setActiveIndex((prev) => (prev + dir + count) % count);
    },
    [count]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !count) return;
    const onWheel = (e) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX <= absY || absX < 18) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < 320) return;
      wheelLockRef.current = now;
      move(e.deltaX > 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [count, move]);

  if (!count) {
    return (
      <div className="soft-card empty-card">
        <p className="eyebrow">NO EVENTS YET</p>
        <h3>No events available yet.</h3>
        {isOrganiser && (
          <button type="button" className="btn btn-dark" onClick={() => navigate("/create")}>
            Create your first event ↗
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`featured-carousel${isDragging ? " is-dragging" : ""}`}
      tabIndex={0}
      aria-label="Featured events carousel"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
      }}
    >
      <div
        className="featured-track"
        onPointerDown={(e) => {
          if (e.target.closest("button, a")) return;
          dragStartRef.current = e.clientX;
          dragDeltaRef.current = 0;
          capturedRef.current = false;
          didDragRef.current = false;
          setIsDragging(true);
        }}
        onPointerMove={(e) => {
          if (dragStartRef.current === null) return;
          const delta = e.clientX - dragStartRef.current;
          dragDeltaRef.current = delta;
          if (!capturedRef.current && Math.abs(delta) > 8) {
            capturedRef.current = true;
            didDragRef.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }
          if (didDragRef.current) {
            setDragOffset(Math.max(-140, Math.min(140, delta)));
          }
        }}
        onPointerUp={() => {
          if (dragStartRef.current === null) return;
          if (Math.abs(dragDeltaRef.current) >= 32) {
            move(dragDeltaRef.current < 0 ? 1 : -1);
          }
          dragStartRef.current = null;
          dragDeltaRef.current = 0;
          capturedRef.current = false;
          setDragOffset(0);
          setIsDragging(false);
          setTimeout(() => {
            didDragRef.current = false;
          }, 0);
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
          dragDeltaRef.current = 0;
          capturedRef.current = false;
          didDragRef.current = false;
          setDragOffset(0);
          setIsDragging(false);
        }}
      >
        {featured.map((event, index) => {
          const diff = (index - safeIndex + count) % count;
          let posClass = "is-hidden";
          if (diff === 0) posClass = "is-center";
          else if (diff === 1) posClass = "is-right";
          else if (diff === count - 1) posClass = "is-left";

          const isRegistered = registrations.includes(event.id);
          const image = event.image || FALLBACK_EVENT_IMAGE;
          const dragStyle =
            diff === 0 && dragOffset
              ? {
                  transform: `translateX(calc(-50% + ${dragOffset}px)) rotate(${(dragOffset * 0.03).toFixed(2)}deg)`,
                  transition: "none"
                }
              : undefined;

          return (
            <article
              key={event.id}
              className={`featured-card ${posClass}`}
              style={dragStyle}
              onClick={() => {
                if (didDragRef.current) return;
                if (posClass === "is-left") move(-1);
                else if (posClass === "is-right") move(1);
              }}
            >
              <div className={`featured-cover ${event.cover || ""}`}>
                <img
                  className="cover-img"
                  src={image}
                  alt={event.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <span className="featured-badge">{event.category}</span>
                <span className="featured-live">● LIVE</span>
                <div className="featured-card-content">
                  <h3>{event.title}</h3>
                  <p>
                    ◷ {event.date} · {event.time}
                  </p>
                  <p>⌖ {event.venue}</p>
                  <button
                    className="btn btn-lime featured-action"
                    type="button"
                    onClick={() => openModal("eventDetail", { eventId: event.id })}
                  >
                    {isOrganiser ? "View details →" : "View details & Register →"}
                  </button>
                  {isRegistered && !isOrganiser && <span className="featured-registered">Registered ✓</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="carousel-controls">
        <div className="carousel-dots">
          {featured.map((event, index) => (
            <button
              key={event.id}
              type="button"
              className={`carousel-dot ${index === safeIndex ? "active" : ""}`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show ${event.title}`}
            />
          ))}
        </div>
      </div>
      <p className="carousel-hint">Swipe left or right to slide featured events.</p>
    </div>
  );
}
