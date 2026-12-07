import { useCallback, useRef, useState } from "react";
import { FALLBACK_EVENT_IMAGE } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function SpotlightCarousel() {
  const { isOrganiser } = useAuth();
  const { visibleEvents, registrations, openModal } = usePortal();

  const list = visibleEvents.slice(0, 6);
  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartRef = useRef(null);
  const dragDeltaRef = useRef(0);

  const total = list.length;
  const safeIndex = total ? ((activeIndex % total) + total) % total : 0;

  const move = useCallback(
    (step) => {
      if (!total) return;
      setActiveIndex((prev) => (prev + step + total) % total);
    },
    [total]
  );

  if (!total) return null;

  return (
    <div className="events-spotlight" aria-label="Event spotlight carousel">
      <div className="events-spotlight-head">
        <div>
          <p className="eyebrow">EVENT SPOTLIGHT</p>
          <h2>
            Pick an event.
            <br />
            <span>Make it yours.</span>
          </h2>
        </div>
        <p className="events-spotlight-copy">Use the arrows, swipe the cards, or click any card to open its details.</p>
      </div>

      <div
        className="events-page-carousel"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <div
          className="events-page-track"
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
            if (Math.abs(dragDeltaRef.current) > 55) move(dragDeltaRef.current < 0 ? 1 : -1);
            dragStartRef.current = null;
            dragDeltaRef.current = 0;
          }}
          onPointerCancel={() => {
            dragStartRef.current = null;
            dragDeltaRef.current = 0;
          }}
        >
          {list.map((event, index) => {
            let offset = index - safeIndex;
            if (offset > total / 2) offset -= total;
            if (offset < -total / 2) offset += total;
            let posClass = "is-hidden";
            if (offset === 0) posClass = "is-center";
            else if (offset === -1) posClass = "is-left";
            else if (offset === 1) posClass = "is-right";

            const image = event.image || FALLBACK_EVENT_IMAGE;
            const registered = !isOrganiser && registrations.includes(event.id);

            return (
              <article key={event.id} className={`events-page-card ${posClass}`}>
                <div className={`events-page-cover ${event.cover || ""}`}>
                  <img
                    className="cover-img"
                    src={image}
                    alt={event.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <div className="cover-scrim" aria-hidden="true" />
                  <span className="events-page-category">{event.category}</span>
                  <div className="events-page-content">
                    <span>
                      {event.date} · {event.time}
                    </span>
                    <h3>{event.title}</h3>
                    <p>⌖ {event.venue}</p>
                    <button
                      className="btn btn-lime"
                      type="button"
                      onClick={() => openModal("eventDetail", { eventId: event.id })}
                    >
                      {isOrganiser ? "View Details →" : "View Details and Register →"}
                    </button>
                    {registered && <small className="events-page-registered">Registered ✓</small>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <button className="events-page-arrow prev" type="button" onClick={() => move(-1)} aria-label="Previous event">
          ←
        </button>
        <button className="events-page-arrow next" type="button" onClick={() => move(1)} aria-label="Next event">
          →
        </button>

        <div className="events-page-dots">
          {list.map((event, index) => (
            <button
              key={event.id}
              type="button"
              className={`events-page-dot ${index === safeIndex ? "active" : ""}`}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show ${event.title}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
