import { useNavigate } from "react-router-dom";
import { CampusPulse } from "../components/CampusPulse";
import { FeaturedCarousel } from "../components/FeaturedCarousel";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function HomePage() {
  const { isOrganiser } = useAuth();
  const { events, visibleEvents, isOwnEvent, eventRegistry } = usePortal();
  const navigate = useNavigate();

  const regs = isOrganiser
    ? visibleEvents.reduce((sum, e) => sum + eventRegistry(e.id).length, 0)
    : events.reduce((sum, e) => sum + (Number(e.registered) || 0), 0);

  const features = isOrganiser
    ? [
        ["Discover", "See how the events you publish look to students across campus."],
        ["Create", "Publish an event with venue, capacity and registration type in minutes."],
        ["Move", "Share college bus routes and carpools so people can reach your event."],
        ["Remember", "Mark attendance, issue certificates and keep each event's album."]
      ]
    : [
        ["Discover", "Browse technical, cultural, sports, academic and social events."],
        ["Register", "Reserve a spot in seconds and keep all your registrations together."],
        ["Move", "Check college bus routes or find a carpool for your event."],
        ["Remember", "Build a digital record of events, achievements and certificates."]
      ];

  return (
    <>
      <section className="hero-editorial">
        <div className="hero-editorial-grid">
          <div className="hero-content">
            <p className="eyebrow">THE CAMPUS EVENT EXPERIENCE</p>
            <h1>
              {isOrganiser ? (
                <>
                  Create your next
                  <br />
                  <em>big event.</em>
                </>
              ) : (
                <>
                  Find your next
                  <br />
                  <em>thing to do.</em>
                </>
              )}
            </h1>
            <p className="hero-copy">
              {isOrganiser
                ? "Publish an event, track registrations, scan passes at the door and issue certificates — all from one place."
                : "Discover what is happening around campus, reserve your spot, find a ride and keep every achievement with you."}
            </p>
            <div className="hero-actions">
              {isOrganiser ? (
                <>
                  <button type="button" className="btn btn-lime" onClick={() => navigate("/create")}>
                    Create event ↗
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => navigate("/manage")}>
                    Manage events
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-lime" onClick={() => navigate("/events")}>
                    Explore events ↗
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => navigate("/transport")}>
                    Find a ride
                  </button>
                </>
              )}
            </div>
            <div className="hero-meta-strip">
              <span>
                {isOrganiser ? events.filter(isOwnEvent).length : visibleEvents.length}{" "}
                {isOrganiser ? "EVENTS CREATED" : "LIVE EVENT LISTINGS"}
              </span>
              <span className="hero-meta-sep" aria-hidden="true">✦</span>
              <span>{regs.toLocaleString()} REGISTRATIONS &amp; COUNTING</span>
            </div>
          </div>

          <div className="hero-featured" aria-label="Featured events">
            <FeaturedCarousel />
          </div>
        </div>
      </section>

      <section className="page home-overview-page">
        <div className="page-header">
          <div>
            <p className="eyebrow">EVERYTHING CONNECTED</p>
            <h2>
              Your campus,
              <br />
              <span>in one place.</span>
            </h2>
          </div>
          <p>
            {isOrganiser
              ? "Campusly takes you from idea to certificate: create the event, scan entries, track attendance and issue certificates from one portal."
              : "Campusly removes the friction between hearing about an event and actually being there. Everything from registration to certificates lives in one simple portal."}
          </p>
        </div>

        <div className="mini-features">
          {features.map(([title, copy], i) => (
            <article key={title} className="mini-feature">
              <div className="feature-number">0{i + 1}</div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>

        <CampusPulse />
      </section>
    </>
  );
}
