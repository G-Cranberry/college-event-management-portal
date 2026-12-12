import { useCallback, useEffect, useRef, useState } from "react";
import { FALLBACK_EVENT_IMAGE } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function SpotlightCarousel() {
  const { isOrganiser } = useAuth();
  const { visibleEvents, registrations, openModal } = usePortal();

  const list = visibleEvents.slice(0, 12);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const rootRef = useRef(null);
  const dragStartRef = useRef(null);
  const dragDeltaRef = useRef(0);
  const capturedRef = useRef(false);
  const didDragRef = useRef(false);
  const wheelLockRef = useRef(0);

  const total = list.length;
  const safeIndex = total ? ((activeIndex % total) + total) % total : 0;

  const move = useCallback(
    (step) => {
      if (!total) return;
      setActiveIndex((prev) => (prev + step + total) % total);
    },
    [total]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !total) return;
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
  }, [total, move]);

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
        <p className="events-spotlight-copy">Swipe left or right across the cards, or click any card to inspect its details.</p>
      </div>

      <div
        ref={rootRef}
        className={`events-page-carousel${isDragging ? " is-dragging" : ""}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <div
          className="events-page-track"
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
              setDragOffset(Math.max(-160, Math.min(160, delta)));
            }
          }}
          onPointerUp={() => {
            if (dragStartRef.current === null) return;
            if (Math.abs(dragDeltaRef.current) >= 32) move(dragDeltaRef.current < 0 ? 1 : -1);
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
            const dragStyle =
              offset === 0 && dragOffset
                ? {
                    transform: `translateX(calc(-50% + ${dragOffset}px)) rotate(${(dragOffset * 0.025).toFixed(2)}deg)`,
                    transition: "none"
                  }
                : undefined;

            return (
              <article
                key={event.id}
                className={`events-page-card ${posClass}`}
                style={dragStyle}
                onClick={() => {
                  if (didDragRef.current) return;
                  if (posClass === "is-left") move(-1);
                  else if (posClass === "is-right") move(1);
                }}
              >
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
