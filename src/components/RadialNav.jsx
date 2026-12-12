import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ALL_WHEEL_ITEMS = [
  {
    to: "/home",
    label: "Home",
    roles: ["attendee", "organiser"],
    icon: (
      <>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M10 21v-6h4v6" />
      </>
    )
  },
  {
    to: "/events",
    label: "Events",
    roles: ["attendee", "organiser"],
    icon: (
      <>
        <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
        <path d="M8 2.5v4M16 2.5v4M3 10h18" />
      </>
    )
  },
  {
    to: "/transport",
    label: "Transport",
    roles: ["attendee", "organiser"],
    icon: (
      <>
        <rect x="4" y="3" width="16" height="14" rx="3" />
        <path d="M4 11h16M8 21v-4M16 21v-4" />
        <path d="M8.5 14h.01M15.5 14h.01" />
      </>
    )
  },
  {
    to: "/wallet",
    label: "Wallet",
    roles: ["attendee"],
    icon: (
      <>
        <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a2 2 0 0 1 2 2v2" />
        <path d="M3 7.5V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2H5.5A2.5 2.5 0 0 1 3 7.5Z" />
        <path d="M16.5 14h.01" />
      </>
    )
  },
  {
    to: "/gallery",
    label: "Gallery",
    roles: ["attendee", "organiser"],
    icon: (
      <>
        <rect x="3" y="3.5" width="18" height="17" rx="3" />
        <circle cx="9" cy="9.5" r="1.8" />
        <path d="m21 16-5-5-9 9" />
      </>
    )
  },
  {
    to: "/registrations",
    label: "My Registrations",
    roles: ["attendee"],
    icon: (
      <>
        <rect x="5" y="3.5" width="14" height="17.5" rx="3" />
        <path d="M9 3.5h6V6H9z" />
        <path d="m9 13.5 2 2 4-4" />
      </>
    )
  },
  {
    to: "/scanner",
    label: "Scanner",
    roles: ["organiser"],
    icon: (
      <>
        <path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2" />
        <path d="M7 12h10" />
      </>
    )
  },
  {
    to: "/create",
    label: "Create Event",
    roles: ["organiser"],
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </>
    )
  },
  {
    to: "/manage",
    label: "Manage",
    roles: ["organiser"],
    icon: (
      <>
        <rect x="3" y="3" width="7.5" height="9" rx="2" />
        <rect x="13.5" y="3" width="7.5" height="5" rx="2" />
        <rect x="13.5" y="11" width="7.5" height="10" rx="2" />
        <rect x="3" y="15" width="7.5" height="6" rx="2" />
      </>
    )
  },
  {
    to: "/profile",
    label: "Profile",
    roles: ["attendee", "organiser"],
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    )
  },
  {
    to: "/certificates",
    label: "Certificates",
    roles: ["attendee"],
    icon: (
      <>
        <circle cx="12" cy="9" r="6" />
        <path d="m8.5 14.5-1.5 7 5-3 5 3-1.5-7" />
      </>
    )
  }
];

const SLOTS = {
  "-2": { scale: 0.8, opacity: 0.72, z: 20 },
  "-1": { scale: 0.94, opacity: 0.94, z: 25 },
  "0": { scale: 1.14, opacity: 1, z: 40 },
  "1": { scale: 0.94, opacity: 0.94, z: 25 },
  "2": { scale: 0.8, opacity: 0.72, z: 20 }
};

export function RadialNav() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== "undefined" ? window.innerWidth <= 760 : false));

  const navRef = useRef(null);
  const wheelLockRef = useRef(0);
  const touchStartRef = useRef({ x: 0, y: 0 });

  const links = useMemo(
    () => ALL_WHEEL_ITEMS.filter((item) => item.roles.includes(role)),
    [role]
  );

  // Keep active wheel index synced to current route when role or route changes
  useEffect(() => {
    const idx = links.findIndex((l) => l.to === location.pathname);
    if (idx >= 0) setActiveIndex(idx);
    else setActiveIndex(0);
  }, [links, location.pathname]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 760);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const stepNav = useCallback(
    (direction) => {
      if (!links.length) return;
      setActiveIndex((prev) => (prev + direction + links.length) % links.length);
    },
    [links.length]
  );

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("nav-locked");
    } else {
      document.body.classList.remove("nav-locked");
    }
    return () => document.body.classList.remove("nav-locked");
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsOpen(false);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        stepNav(1);
      }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        stepNav(-1);
        return;
      }
      if (e.key === "Enter" && !e.target?.closest?.(".radial-link, .radial-toggle")) {
        const current = links[activeIndex];
        if (current) {
          e.preventDefault();
          setIsOpen(false);
          navigate(current.to);
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, stepNav, links, activeIndex, navigate]);

  useEffect(() => {
    const el = navRef.current;
    if (!el || !isOpen) return;

    const onWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const now = Date.now();
      if (now - wheelLockRef.current < 260) return;
      wheelLockRef.current = now;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta > 0) stepNav(-1);
      else if (delta < 0) stepNav(1);
    };

    const onTouchStart = (e) => {
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const onTouchEnd = (e) => {
      const touch = e.changedTouches[0];
      const dy = touch.clientY - touchStartRef.current.y;
      const dx = touch.clientX - touchStartRef.current.x;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      const dominant = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
      stepNav(dominant > 0 ? 1 : -1);
    };

    el.addEventListener("wheel", onWheel, { passive: false, capture: true });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("wheel", onWheel, { capture: true });
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove, { capture: true });
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [isOpen, stepNav]);

  const geom = isMobile ? { radius: 112, btn: 44, step: 23 } : { radius: 148, btn: 52, step: 22 };
  const outer = geom.radius + 36;
  const inner = geom.radius - 36;
  const rim = geom.radius + 54;
  const size = rim * 2 + 20;
  const c = size / 2;
  const pt = (r, deg) => {
    const a = (deg * Math.PI) / 180;
    return [(c + Math.cos(a) * r).toFixed(1), (c + Math.sin(a) * r).toFixed(1)];
  };
  const [ox0, oy0] = pt(outer, -192);
  const [ox1, oy1] = pt(outer, -78);
  const [ix1, iy1] = pt(inner, -78);
  const [ix0, iy0] = pt(inner, -192);
  const bandPath = `M${ox0} ${oy0} A${outer} ${outer} 0 0 1 ${ox1} ${oy1} L${ix1} ${iy1} A${inner} ${inner} 0 0 0 ${ix0} ${iy0} Z`;
  const [mx, my] = pt(geom.radius, -135);
  const [nx, ny] = pt(outer + 10, -135);
  const [px, py] = pt(inner - 10, -135);
  const circ = 2 * Math.PI * rim;

  return (
    <div ref={navRef} className={`radial-nav ${isOpen ? "is-open" : ""}`} id="radialNav">
      <div className="nav-backdrop" onClick={() => setIsOpen(false)} />
      <div className="radial-orbit" aria-label="Radial navigation">
        <div className="radial-ring">
          <div
            className="radial-deco"
            aria-hidden="true"
            style={{ "--spin": `${activeIndex * -geom.step * 0.6}deg` }}
          >
            <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
              <defs>
                <linearGradient id="rdBand" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="var(--rd-a)" />
                  <stop offset="1" stopColor="var(--rd-b)" />
                </linearGradient>
                <radialGradient id="rdGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="var(--rd-glow)" stopOpacity=".55" />
                  <stop offset="1" stopColor="var(--rd-glow)" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path className="rd-band" d={bandPath} fill="url(#rdBand)" />
              <circle
                className="rd-rim"
                cx={c}
                cy={c}
                r={rim}
                fill="none"
                strokeDasharray={`2 ${(circ / 120 - 2).toFixed(2)}`}
              />
              <circle className="rd-rim2" cx={c} cy={c} r={inner - 12} fill="none" />
              <circle cx={mx} cy={my} r={geom.btn * 1.25} fill="url(#rdGlow)" />
              <path className="rd-pointer" d={`M${nx} ${ny} L${px} ${py}`} />
            </svg>
          </div>

          {links.map((link, i) => {
            let delta = i - activeIndex;
            if (delta > links.length / 2) delta -= links.length;
            if (delta < -links.length / 2) delta += links.length;
            const slot = SLOTS[String(delta)];
            const visible = isOpen && !!slot;
            const angle = ((-135 + delta * geom.step) * Math.PI) / 180;
            const style = visible
              ? {
                  "--slot-x": `${Math.cos(angle) * geom.radius}px`,
                  "--slot-y": `${Math.sin(angle) * geom.radius}px`,
                  "--slot-scale": String(slot.scale),
                  "--slot-opacity": String(slot.opacity),
                  "--slot-delay": `${Math.abs(delta) * 35}ms`,
                  zIndex: slot.z,
                  pointerEvents: "auto"
                }
              : {
                  "--slot-x": "0px",
                  "--slot-y": "0px",
                  "--slot-scale": ".5",
                  "--slot-opacity": "0",
                  zIndex: 0,
                  pointerEvents: "none"
                };

            return (
              <button
                key={link.to}
                type="button"
                className={`radial-link ${isOpen && delta === 0 ? "is-active" : ""}`}
                style={style}
                aria-label={link.label}
                tabIndex={visible ? 0 : -1}
                onClick={() => {
                  setIsOpen(false);
                  navigate(link.to);
                }}
              >
                <span className="radial-icon">
                  <svg
                    className="ico"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {link.icon}
                  </svg>
                </span>
                <span className="radial-label">{link.label}</span>
              </button>
            );
          })}
        </div>

        <button
          className="radial-toggle"
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isOpen}
        >
          <span className="rt-icon">
            <svg
              className="winged-emblem"
              viewBox="0 0 64 40"
              fill="none"
              aria-hidden="true"
            >
              <g className="wing wing-left">
                <path
                  d="M27 21C20 14 10 9 3 12c4.2 3.2 7.2 4.9 11.4 5.7-3.8 1.2-7.1 2.1-9.6 3.7 4.7 1.1 9.2.6 13.4-.5-2.6 1.7-4.8 3-6.4 4.7 4.7-.1 9.1-1.9 13.6-4.7Z"
                  fill="currentColor"
                  opacity="0.94"
                />
                <path
                  d="M26.2 20.2C19.5 13.8 10.5 8.5 2 10.6M24 22c-5 1.8-9.5 2.4-14 2"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              </g>
              <g className="wing wing-right">
                <path
                  d="M37 21C44 14 54 9 61 12c-4.2 3.2-7.2 4.9-11.4 5.7 3.8 1.2 7.1 2.1 9.6 3.7-4.7 1.1-9.2.6-13.4-.5 2.6 1.7 4.8 3 6.4 4.7-4.7-.1-9.1-1.9-13.6-4.7Z"
                  fill="currentColor"
                  opacity="0.94"
                />
                <path
                  d="M37.8 20.2C44.5 13.8 53.5 8.5 62 10.6M40 22c5 1.8 9.5 2.4 14 2"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              </g>
              <circle className="orb-halo" cx="32" cy="22" r="8.4" fill="currentColor" opacity="0.2" />
              <circle className="orb-core" cx="32" cy="22" r="6" fill="currentColor" />
              <path
                d="M27.3 19.9c2.9 1.2 6.5 1.2 9.4 0M27.5 24.1c2.7-1 6.3-1 9 0"
                stroke="#221406"
                strokeWidth="1"
                strokeLinecap="round"
                opacity="0.72"
              />
            </svg>
          </span>
        </button>
      </div>
    </div>
  );
}
