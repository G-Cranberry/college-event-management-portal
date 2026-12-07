import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FALLBACK_EVENT_IMAGE } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function FeaturedCarousel() {
  const { isOrganiser } = useAuth();
  const { visibleEvents, registrations, openModal } = usePortal();
  const navigate = useNavigate();

  const featured = visibleEvents.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartRef = useRef(null);
  const dragDeltaRef = useRef(0);

  const count = featured.length;
  const safeIndex = count ? ((activeIndex % count) + count) % count : 0;

  const move = useCallback(
    (dir) => {
      if (!count) return;
      setActiveIndex((prev) => (prev + dir + count) % count);
    },
    [count]
  );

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
      className="featured-carousel"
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
          if (e.target.closest("button")) return;
          dragStartRef.current = e.clientX;
          dragDeltaRef.current = 0;
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (dragStartRef.current === null) return;
          dragDeltaRef.current = e.clientX - dragStartRef.current;
        }}
        onPointerUp={() => {
          if (dragStartRef.current === null) return;
          if (Math.abs(dragDeltaRef.current) > 55) {
            move(dragDeltaRef.current < 0 ? 1 : -1);
          }
          dragStartRef.current = null;
          dragDeltaRef.current = 0;
        }}
        onPointerCancel={() => {
          dragStartRef.current = null;
          dragDeltaRef.current = 0;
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

          return (
            <article key={event.id} className={`featured-card ${posClass}`}>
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
        <button className="carousel-arrow" type="button" onClick={() => move(-1)} aria-label="Previous event">
          ←
        </button>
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
        <button className="carousel-arrow" type="button" onClick={() => move(1)} aria-label="Next event">
          →
        </button>
      </div>
      <p className="carousel-hint">Swipe, drag, or use the arrows to browse featured events.</p>
    </div>
  );
}
