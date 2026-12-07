import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { SpotlightCarousel } from "../components/SpotlightCarousel";
import { EVENT_CATEGORIES } from "../data/defaults";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";

export function EventsPage() {
  const { isOrganiser } = useAuth();
  const { visibleEvents, isOwnEvent } = usePortal();
  const navigate = useNavigate();

  const [scope, setScope] = useState("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const scoped = useMemo(() => {
    if (isOrganiser && scope === "mine") return visibleEvents.filter(isOwnEvent);
    return visibleEvents;
  }, [isOrganiser, scope, visibleEvents, isOwnEvent]);

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return scoped.filter((event) => {
      const matchesSearch =
        !term ||
        event.title.toLowerCase().includes(term) ||
        event.description.toLowerCase().includes(term) ||
        event.venue.toLowerCase().includes(term);
      const matchesCategory = category === "All" || event.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [scoped, search, category]);

  return (
    <section className="page events-page-first">
      {visibleEvents.length > 0 && <SpotlightCarousel />}

      <div className="page-header events-all-header">
        <div>
          <p className="eyebrow">DISCOVER</p>
          <h1>
            What's
            <br />
            <span>happening?</span>
          </h1>
        </div>
        <p>
          {isOrganiser
            ? "Every event on campus, with the ones you created shown first and marked. Use the switch below to see only yours."
            : "Search by event name or filter by category. Open any event to see its full details and reserve your place."}
        </p>
      </div>

      {isOrganiser && (
        <div className="scope-toggle" role="group" aria-label="Event scope">
          <button
            type="button"
            className={`scope-btn ${scope === "all" ? "active" : ""}`}
            onClick={() => setScope("all")}
          >
            All events
          </button>
          <button
            type="button"
            className={`scope-btn ${scope === "mine" ? "active" : ""}`}
            onClick={() => setScope("mine")}
          >
            Created by me
          </button>
        </div>
      )}

      <div className="filter-bar">
        <label className="search-box">
          <span>⌕</span>
          <input
            type="search"
            placeholder="Search events..."
            autoComplete="off"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {EVENT_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`filter-btn ${category === c ? "active" : ""}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="events-grid">
        {filtered.length > 0 ? (
          filtered.map((event) => <EventCard key={event.id} event={event} />)
        ) : isOrganiser && scope === "mine" ? (
          <div className="soft-card empty-card" style={{ gridColumn: "1 / -1" }}>
            <p className="eyebrow">NOTHING PUBLISHED YET</p>
            <h3>You haven't created any events.</h3>
            <button type="button" className="btn btn-dark" onClick={() => navigate("/create")}>
              Create an event ↗
            </button>
          </div>
        ) : (
          <div className="soft-card empty-card" style={{ gridColumn: "1 / -1" }}>
            <p className="eyebrow">NO EVENTS</p>
            <h3>No events match your search.</h3>
          </div>
        )}
      </div>
    </section>
  );
}
