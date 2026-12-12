import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FALLBACK_EVENT_IMAGE } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function EventCard({ event }) {
  const { user, isOrganiser, profileComplete } = useAuth();
  const { registrations, isOwnEvent, openModal, cancelRegistration, showToast } = usePortal();
  const navigate = useNavigate();

  const cardRef = useRef(null);
  const [ripple, setRipple] = useState(null);

  const isRegistered = registrations.includes(event.id);
  const eventImage = event.image || FALLBACK_EVENT_IMAGE;
  const available = Math.max(0, (Number(event.seats) || 0) - (Number(event.registered) || 0));
  const own = isOwnEvent(event);

  const handlePointerMove = (e) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 4;
    const rotateX = (0.5 - y) * 4;
    card.style.setProperty("--card-x", `${x * 100}%`);
    card.style.setProperty("--card-y", `${y * 100}%`);
    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px) scale(1.01)`;
  };

  const handlePointerLeave = () => {
    if (cardRef.current) cardRef.current.style.transform = "";
  };

  const handleCardClick = (e) => {
    if (e.target.closest("button, a, input, select, textarea")) return;
    const card = cardRef.current;
    if (card) {
      const rect = card.getBoundingClientRect();
      setRipple({ left: e.clientX - rect.left, top: e.clientY - rect.top, key: Date.now() });
      setTimeout(() => setRipple(null), 550);
    }
    openModal("eventDetail", { eventId: event.id });
  };

  return (
    <article
      ref={cardRef}
      className="event-card is-clickable"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleCardClick}
    >
      {ripple && (
        <span
          key={ripple.key}
          className="card-ripple"
          style={{ left: `${ripple.left}px`, top: `${ripple.top}px` }}
        />
      )}
      <div className={`event-cover ${event.cover || ""}`}>
        <img
          className="cover-img"
          src={eventImage}
          alt={event.title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="cover-scrim" aria-hidden="true" />
        <div className="event-cover-glass">
          <span>{event.category}</span>
          <strong>{event.title}</strong>
        </div>
        <div className="event-date">
          {String(event.date || "").toUpperCase()} · {event.time}
        </div>
      </div>

      <div className="event-info">
        <div className="event-topline">
          <span className="category-pill">{event.category}</span>
          <span className="seats-left">{available} seats left</span>
        </div>
        <h3>{event.title}</h3>
        <p>{event.description}</p>
        <div className="event-meta">
          <span>◷ {event.time}</span>
          <span>⌖ {event.venue}</span>
        </div>
        <div className="event-footer">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => openModal("eventDetail", { eventId: event.id })}
          >
            View details
          </button>

          {!isOrganiser ? (
            own ? (
              <span className="status">Hosted by you</span>
            ) : (
              <button
                type="button"
                className={`btn ${isRegistered ? "btn-light" : "btn-dark"}`}
                onClick={() => {
                  if (!user) {
                    showToast("Please sign in to register for events.");
                    navigate("/signin");
                    return;
                  }
                  if (!profileComplete) {
                    showToast("Complete your profile before registering for events.");
                    navigate("/profile?complete=1");
                    return;
                  }
                  if (isRegistered) cancelRegistration(event.id);
                  else openModal("registerEvent", { eventId: event.id });
                }}
              >
                {isRegistered ? "Registered ✓" : "Register"}
              </button>
            )
          ) : (
            <span className="status">
              {own ? "Created by you · " : ""}
              {event.registered} registered
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
