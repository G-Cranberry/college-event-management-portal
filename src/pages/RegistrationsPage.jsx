import { useNavigate } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { usePortal } from "../context/PortalContext";

export function RegistrationsPage() {
  const { events, registrations } = usePortal();
  const navigate = useNavigate();

  const registeredEvents = events.filter((event) => registrations.includes(event.id));

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">YOUR ACTIVITY</p>
          <h1>
            My
            <br />
            <span>registrations.</span>
          </h1>
        </div>
        <p>Keep track of everything you have signed up for. Your event schedule stays here until the day arrives.</p>
      </div>

      {registeredEvents.length > 0 ? (
        <div className="events-grid">
          {registeredEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="soft-card empty-card">
          <p className="eyebrow">NOTHING HERE YET</p>
          <h2>Your next event is waiting.</h2>
          <p className="muted-note" style={{ marginBottom: "20px" }}>
            Explore campus events and reserve your first spot.
          </p>
          <button type="button" className="btn btn-dark" onClick={() => navigate("/events")}>
            Explore events ↗
          </button>
        </div>
      )}
    </section>
  );
}
