import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { fetchCampusPulseData } from "../services/promisesService";

function CountUpNumber({ target }) {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const start = performance.now();
    const dur = 900;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(target * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return <>{display.toLocaleString()}</>;
}

export function CampusPulse() {
  const { role, uid } = useAuth();
  const { events, registrations } = usePortal();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [statusText, setStatusText] = useState("Sending the owls out…");
  const reqIdRef = useRef(0);

  const tiles = useMemo(() => {
    const org = role === "organiser";
    return [
      { key: "count", label: org ? "Events on campus" : "Live events", icon: "✦" },
      { key: "seats", label: "Seats still open", icon: "◈" },
      { key: "mine", label: org ? "Registrations to your events" : "Your registrations", icon: "✧" },
      { key: "next", label: "Featured event", icon: "❖", text: true }
    ];
  }, [role]);

  const loadPulse = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    setStatusText("Sending the owls out…");

    try {
      const result = await fetchCampusPulseData({ events, registrations, role, uid });
      if (reqId !== reqIdRef.current) return;
      setData(result);
      setStatusText(`Delivered by owl post · ${new Date().toLocaleTimeString()}`);
    } catch (err) {
      if (reqId !== reqIdRef.current) return;
      setError(err.message || "Request timed out");
      setStatusText("Couldn't load the latest numbers.");
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  }, [events, registrations, role, uid]);

  useEffect(() => {
    loadPulse();
  }, [loadPulse]);

  return (
    <section className={`pulse ${loading ? "is-loading" : ""}`} id="campusPulse" aria-live="polite">
      <div className="pulse-head">
        <div>
          <p className="eyebrow">LIVE FROM THE OWLERY</p>
          <h2>
            Campus <span>pulse.</span>
          </h2>
        </div>
        <button
          type="button"
          className="btn btn-outline pulse-refresh"
          disabled={loading}
          onClick={loadPulse}
        >
          Send owls again ↻
        </button>
      </div>

      <div className="pulse-grid">
        {loading ? (
          tiles.map((t) => (
            <div className="pulse-tile is-skeleton" key={t.key}>
              <span className="pulse-ico">{t.icon}</span>
              <strong>&nbsp;</strong>
              <small>{t.label}</small>
            </div>
          ))
        ) : error ? (
          <div className="pulse-error">The owls got lost: {error}.</div>
        ) : (
          tiles.map((t) => {
            const val = data?.[t.key];
            return (
              <div className="pulse-tile" key={t.key}>
                <span className="pulse-ico">{t.icon}</span>
                <strong className={t.text ? "is-text" : ""}>
                  {typeof val === "number" ? <CountUpNumber target={val} /> : val}
                </strong>
                <small>{t.label}</small>
              </div>
            );
          })
        )}
      </div>

      <p className="pulse-foot">
        <span className="pulse-status">{statusText}</span>
        <span className="pulse-tech">Promise.all · Promise.race · async/await</span>
      </p>
    </section>
  );
}
