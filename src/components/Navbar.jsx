import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { timeAgo } from "../utils/dates";
import { CrestIcon } from "./CrestIcon";
import { ThemeOrbButton } from "./ThemeOrbButton";

const NOTIF_ICONS = {
  cert: (
    <>
      <path d="M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z" />
      <path d="m8.5 14.5-1.5 7 5-3 5 3-1.5-7" />
    </>
  ),
  ticket: (
    <>
      <rect x="5" y="3.5" width="14" height="17.5" rx="3" />
      <path d="M9 3.5h6V6H9z" />
      <path d="m9 13.5 2 2 4-4" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="3" width="16" height="14" rx="3" />
      <path d="M4 11h16M8 21v-4M16 21v-4" />
      <path d="M8.5 14h.01M15.5 14h.01" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 3 3 5-6" />
    </>
  ),
  bell: (
    <>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8.5 3 8.5H3S6 15 6 8" />
      <path d="M10.3 20.5a2 2 0 0 0 3.4 0" />
    </>
  )
};

export function notifKind(n) {
  const t = `${n.title} ${n.text}`;
  if (/certificate/i.test(t)) return "cert";
  if (/ride|bus|seat|driver|carpool/i.test(t)) return "bus";
  if (/check|attend|scan/i.test(t)) return "check";
  if (/regist|pass|team/i.test(t)) return "ticket";
  return "bell";
}

function notifTarget(n) {
  const t = `${n.title} ${n.text}`;
  const org = n.mode === "organiser";
  if (/certificate/i.test(t)) return org ? "/manage" : "/certificates";
  if (/ride|bus|seat|driver|carpool/i.test(t)) return "/transport";
  if (/attendance|checked in/i.test(t)) return org ? "/manage" : "/registrations";
  if (/event published/i.test(t)) return "/manage";
  if (/registration (confirmed)|pass/i.test(t) && !org) return "/wallet";
  if (/registration|registered|cancelled/i.test(t)) return org ? "/manage" : "/registrations";
  return "";
}

export function Navbar() {
  const { user, displayName, role, isOrganiser, profileComplete, switchMode, signOut } = useAuth();
  const {
    theme,
    toggleTheme,
    myNotifications,
    markNotificationsRead,
    clearNotifications,
    medal,
    openModal
  } = usePortal();

  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const actionsRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const unreadCount = myNotifications.filter((n) => !n.read).length;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayNotifs = myNotifications.filter((n) => new Date(n.time) >= startOfDay);
  const earlierNotifs = myNotifications.filter((n) => new Date(n.time) < startOfDay);

  const handleToggleNotifs = (e) => {
    e.stopPropagation();
    setProfileOpen(false);
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) markNotificationsRead();
  };

  const handleOpenNotif = (n) => {
    setNotifOpen(false);
    const target = notifTarget(n);
    if (target && target !== location.pathname) {
      navigate(target);
      return;
    }
    openModal("notification", { notification: n });
  };

  const handleSwitchMode = (targetMode) => {
    setProfileOpen(false);
    if (switchMode(targetMode)) {
      navigate("/");
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await signOut();
    navigate("/");
  };

  const avatarSrc = user?.avatar?.src;
  const initial = (displayName || "G").charAt(0).toUpperCase();
  const isDark = theme === "dark";

  const navItems = isOrganiser
    ? [
        { to: "/", label: "Home" },
        { to: "/events", label: "Events" },
        { to: "/transport", label: "Transport" },
        { to: "/gallery", label: "Gallery" },
        { to: "/scanner", label: "Scanner" },
        { to: "/create", label: "Create Event" },
        { to: "/manage", label: "Manage" }
      ]
    : [
        { to: "/", label: "Home" },
        { to: "/events", label: "Events" },
        { to: "/transport", label: "Transport" },
        { to: "/wallet", label: "Passbook" },
        { to: "/gallery", label: "Gallery" },
        { to: "/registrations", label: "My Registrations" }
      ];

  const renderNotifGroup = (label, list) =>
    list.length ? (
      <>
        <div className="notif-group">
          <span>{label}</span>
        </div>
        {list.map((n) => {
          const kind = notifKind(n);
          const hasTarget = !!notifTarget(n);
          return (
            <div
              key={n.id}
              className={`notif-item ${n.read ? "" : "unread"}`}
              role="button"
              tabIndex={0}
              onClick={() => handleOpenNotif(n)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleOpenNotif(n);
                }
              }}
            >
              <span className={`notif-ico k-${kind}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {NOTIF_ICONS[kind]}
                </svg>
              </span>
              <div className="notif-body">
                <strong>{n.title}</strong>
                <p>{n.text}</p>
                <small>{timeAgo(n.time)}</small>
              </div>
              {hasTarget && (
                <svg className="notif-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 6 6 6-6 6" />
                </svg>
              )}
              {!n.read && <i className="notif-dot" />}
            </div>
          );
        })}
      </>
    ) : null;

  return (
    <>
      <div className="scroll-progress" style={{ width: `${scrollProgress}%` }} />
      <header className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <Link className="brand" to="/">
          <span className="brand-crest">
            <CrestIcon size={24} />
          </span>
          CAMPUSLY<span>.</span>
        </Link>

        <nav className="main-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions" ref={actionsRef}>
          <ThemeOrbButton theme={theme} onToggle={toggleTheme} />

          <button
            type="button"
            className={`notification-btn ${unreadCount > 0 ? "has-unread" : ""}`}
            onClick={handleToggleNotifs}
            aria-label={unreadCount ? `Notifications (${unreadCount} unread owl messages)` : "Notifications"}
            aria-haspopup="true"
            aria-expanded={notifOpen}
            data-count={unreadCount > 9 ? "9+" : String(unreadCount)}
          >
            <svg className="owlery-svg" viewBox="0 0 40 36" fill="none" aria-hidden="true">
              {/* Cozy wooden birdhouse roost */}
              <g className="owlery-birdhouse">
                {/* Base / perch */}
                <rect x="6" y="30.5" width="24" height="3" rx="1.2" fill="#5e3a1a" stroke="#3a210d" strokeWidth="1" />
                {/* Wooden house body */}
                <path
                  d="M9 17.5h18v13H9z"
                  fill="#9b6a35"
                  stroke="#4e2e12"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                {/* Wood plank grain lines */}
                <path
                  d="M10 22.5h16M10 26.8h16"
                  stroke="#6b4423"
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                />
                {/* Round entrance hole */}
                <circle cx="18" cy="24" r="3.4" fill="#2c1709" stroke="#d4a056" strokeWidth="1" />
                {/* Perch peg */}
                <rect x="16.5" y="28.2" width="3" height="1.5" rx="0.7" fill="#d4a056" />
                {/* Pitched shingled roof */}
                <path
                  d="M5.5 18.5 18 7.5l12.5 11"
                  fill="#784622"
                  stroke="#3a210d"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M7 18 18 8.6 29 18"
                  stroke="#d4a056"
                  strokeWidth="0.9"
                  strokeOpacity="0.75"
                  strokeLinecap="round"
                />
              </g>

              {/* Snowy white speckled owl perched on the birdhouse until all notifications are cleared */}
              {myNotifications.length > 0 && (
                <g className="owl-messenger">
                  {/* Plump snowy body */}
                  <ellipse cx="22.5" cy="15.5" rx="6.8" ry="7.2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.15" />
                  {/* Folded wings */}
                  <path
                    d="M16.2 14.2c-.8 3.1.4 6.2 3.1 7.2M28.8 14.2c.8 3.1-.4 6.2-3.1 7.2"
                    fill="#f8fafc"
                    stroke="#94a3b8"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  {/* Hedwig dark feather speckles */}
                  <path
                    d="M18.8 15.8h1.5M23.2 15.8h1.5M20.8 18.2h1.6M18.2 18.8h1.2M24.6 18.8h1.2M21.2 13.6h1.3"
                    stroke="#64748b"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  {/* Owl head */}
                  <circle cx="22.5" cy="8.6" r="4.9" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.15" />
                  {/* Dark expressive eyes */}
                  <circle cx="20.7" cy="8.2" r="1.05" fill="#1e1b24" />
                  <circle cx="24.3" cy="8.2" r="1.05" fill="#1e1b24" />
                  <circle cx="20.4" cy="7.9" r="0.3" fill="#ffffff" />
                  <circle cx="24.0" cy="7.9" r="0.3" fill="#ffffff" />
                  {/* Beak */}
                  <path d="m21.7 9.6.8 1.5.8-1.5Z" fill="#e0942e" stroke="#8a5216" strokeWidth="0.7" />
                  {/* Sealed parchment envelope with red wax seal at beak */}
                  <g transform="translate(23 9.6) rotate(7)">
                    <rect x="0" y="0" width="11" height="7.4" rx="1.2" fill="#fff7e2" stroke="#784622" strokeWidth="1.15" />
                    <path d="m.4.5 5.1 3.6L10.6.5" stroke="#784622" strokeWidth="1.05" fill="none" />
                    <circle cx="5.5" cy="4.3" r="1.3" fill="#b32034" />
                  </g>
                </g>
              )}
            </svg>
            <span className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount || ""}</span>
          </button>

          {notifOpen && (
            <div className="notif-panel show" role="region" aria-label="Notifications">
              <div className="notif-head">
                <div>
                  <strong>Notifications</strong>
                  <small>{unreadCount ? `${unreadCount} new` : "All caught up"}</small>
                </div>
                {myNotifications.length > 0 && (
                  <button type="button" onClick={clearNotifications}>
                    Clear all
                  </button>
                )}
              </div>
              <div className="notif-scroll">
                {myNotifications.length > 0 ? (
                  <>
                    {renderNotifGroup("Today", todayNotifs)}
                    {renderNotifGroup("Earlier", earlierNotifs)}
                  </>
                ) : (
                  <div className="notif-empty">
                    <span className="notif-empty-ico">
                      <svg viewBox="0 0 38 34" fill="none" aria-hidden="true">
                        <ellipse cx="19" cy="21" rx="12" ry="3.4" fill="#6b4423" fillOpacity="0.26" stroke="#8a5a2b" strokeWidth="1.4" />
                        <path d="M7 21c1.2 6.8 6.2 9.5 12 9.5s10.8-2.7 12-9.5" fill="#9b6a35" fillOpacity="0.78" stroke="#5e3a1a" strokeWidth="1.5" />
                        <path d="M8.5 23.5c4.2 1.8 16.8 1.8 21 0M10.5 26.5c3.5 1.3 13.5 1.3 17 0" stroke="#d4a056" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </span>
                    <strong>You're all caught up</strong>
                    <p>
                      {user
                        ? "Registrations, check-ins and certificates will show up here."
                        : "Sign in or register for an event to receive owl messages in this nest."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {user ? (
            <>
              <button
                type="button"
                className="profile-chip"
            data-role={role}
            onClick={(e) => {
              e.stopPropagation();
              setNotifOpen(false);
              setProfileOpen((p) => !p);
            }}
            aria-haspopup="true"
            aria-expanded={profileOpen}
            aria-label="Account menu"
          >
            <span className="av-wrap">
              <div
                className={`avatar ${avatarSrc ? "has-img" : ""}`}
                style={avatarSrc ? { backgroundImage: `url("${avatarSrc}")` } : undefined}
              >
                {avatarSrc ? "" : initial}
              </div>
              <span className={`medal-pin ${medal.slug} medal-pin-sm`} title={medal.detail} aria-label={`${medal.name} medal`}>
                {medal.icon}
              </span>
            </span>
            <div className="profile-name">
              <strong>{displayName}</strong>
              <small>{isOrganiser ? "ORGANIZER" : "PARTICIPANT"}</small>
            </div>
            <svg className="ico chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          <div className={`profile-menu ${profileOpen ? "show" : ""}`} role="menu">
            <div className="pm-head">
              <button
                type="button"
                className="pm-avatar-btn"
                onClick={() => {
                  setProfileOpen(false);
                  openModal("avatarPicker");
                }}
                aria-label="Change profile picture"
              >
                <span
                  className={`avatar avatar-lg ${avatarSrc ? "has-img" : ""}`}
                  style={avatarSrc ? { backgroundImage: `url("${avatarSrc}")` } : undefined}
                >
                  {avatarSrc ? "" : initial}
                </span>
                <span className={`medal-pin ${medal.slug} medal-pin-md`} title={medal.detail}>
                  {medal.icon}
                </span>
                <span className="pm-cam">
                  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 8h3l1.8-2.5h6.4L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </span>
              </button>
              <div className="pm-id">
                <strong>{displayName}</strong>
                <span>{user?.email || ""}</span>
                <em className={`pm-role ${isOrganiser ? "org" : "att"}`}>
                  {isOrganiser ? "Organizer" : "Participant"}
                </em>
                {!isOrganiser && <em className={`pm-level ${medal.slug}`}>{medal.name}</em>}
              </div>
            </div>

            <div className="pm-label">Using Campusly as</div>
            <div className="pm-seg" data-mode={role} role="group" aria-label="Switch mode">
              <span className="pm-seg-thumb" />
              <button
                type="button"
                className={!isOrganiser ? "active" : ""}
                onClick={() => handleSwitchMode("attendee")}
              >
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {NOTIF_ICONS.ticket}
                </svg>
                Participant
              </button>
              <button
                type="button"
                className={isOrganiser ? "active" : ""}
                onClick={() => handleSwitchMode("organiser")}
              >
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="7.5" height="9" rx="2" />
                  <rect x="13.5" y="3" width="7.5" height="5" rx="2" />
                  <rect x="13.5" y="11" width="7.5" height="10" rx="2" />
                  <rect x="3" y="15" width="7.5" height="6" rx="2" />
                </svg>
                Organizer
              </button>
            </div>

            <div className="pm-links">
              <Link to={profileComplete ? "/profile" : "/profile?complete=1"} role="menuitem" onClick={() => setProfileOpen(false)}>
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21a8 8 0 0 1 16 0" />
                </svg>
                <span>My profile</span>
                {!profileComplete && <em className="pm-incomplete-pill">Incomplete</em>}
              </Link>
              {!isOrganiser && (
                <Link to="/certificates" role="menuitem" onClick={() => setProfileOpen(false)}>
                  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {NOTIF_ICONS.cert}
                  </svg>
                  <span>Certificates</span>
                </Link>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  openModal("avatarPicker");
                }}
              >
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 8h3l1.8-2.5h6.4L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span>Change photo</span>
              </button>
              <button type="button" role="menuitem" className="pm-theme" onClick={toggleTheme}>
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {isDark ? (
                    <>
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                    </>
                  ) : (
                    <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
                  )}
                </svg>
                <span>Dark mode</span>
                <i className={`pm-switch ${isDark ? "on" : ""}`} />
              </button>
            </div>

            <div className="pm-foot">
              <button type="button" className="pm-logout" role="menuitem" onClick={handleLogout}>
                <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
                  <path d="m16 17 5-5-5-5M21 12H9" />
                </svg>
                <span>Log out</span>
              </button>
            </div>
          </div>
            </>
          ) : (
            <div className="nav-auth-actions">
              <Link to="/signin" className="btn btn-outline nav-auth-btn">
                Sign in
              </Link>
              <Link to="/signup" className="btn btn-lime nav-auth-btn">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
