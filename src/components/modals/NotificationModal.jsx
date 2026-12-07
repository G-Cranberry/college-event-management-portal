import { usePortal } from "../../context/PortalContext";
import { timeAgo } from "../../utils/dates";
import { notifKind } from "../Navbar";

export function NotificationModal({ notification }) {
  const { closeModal } = usePortal();
  if (!notification) return null;
  const kind = notifKind(notification);

  return (
    <div className="notif-modal">
      <span className={`notif-ico k-${kind}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8.5 3 8.5H3S6 15 6 8" />
          <path d="M10.3 20.5a2 2 0 0 0 3.4 0" />
        </svg>
      </span>
      <p className="eyebrow">OWL POST · {timeAgo(notification.time).toUpperCase()}</p>
      <h2>{notification.title}</h2>
      <p className="notif-modal-text">{notification.text}</p>
      <div className="success-actions">
        <button type="button" className="btn btn-dark" onClick={closeModal}>
          Got it
        </button>
      </div>
    </div>
  );
}
