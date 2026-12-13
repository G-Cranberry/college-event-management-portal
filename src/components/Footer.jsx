import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CrestIcon } from "./CrestIcon";

export function Footer() {
  const { user, isOrganiser } = useAuth();

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-about">
          <Link className="brand" to="/">
            <span className="brand-crest">
              <CrestIcon size={24} />
            </span>
            CAMPUSLY<span>.</span>
          </Link>
          <p className="footer-tagline">One campus. Endless experiences.</p>
          <p className="footer-blurb">
            Campusly brings campus events, registrations, passes, transport and certificates into one simple place for students and organisers.
          </p>
        </div>

        <nav className="footer-col" aria-label="Explore">
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/events">Events</Link>
          <Link to="/transport">Transport</Link>
          <Link to="/gallery">Gallery</Link>
        </nav>

        <nav className="footer-col" aria-label="Your space">
          <h4>Your space</h4>
          {!user ? (
            <>
              <Link to="/signin">Sign in</Link>
              <Link to="/signup">Create account</Link>
              <Link to="/wallet">Passbook</Link>
              <Link to="/registrations">My Registrations</Link>
            </>
          ) : isOrganiser ? (
            <>
              <Link to="/create">Create Event</Link>
              <Link to="/manage">Manage Events</Link>
              <Link to="/scanner">Scanner</Link>
              <Link to="/profile">Profile</Link>
            </>
          ) : (
            <>
              <Link to="/wallet">Passbook</Link>
              <Link to="/registrations">My Registrations</Link>
              <Link to="/certificates">Certificates</Link>
              <Link to="/profile">Profile</Link>
            </>
          )}
        </nav>

        <div className="footer-col footer-contact" id="contact">
          <h4>Contact</h4>
          <a className="footer-contact-item" href="mailto:hello@campusly.edu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2.5" />
              <path d="m3.5 7 8.5 6 8.5-6" />
            </svg>
            <span>hello@campusly.edu</span>
          </a>
          <span className="footer-contact-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            <span>Student Activity Centre, Main Campus</span>
          </span>
          <span className="footer-contact-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>Mon – Sat · 9:00 AM – 5:00 PM</span>
          </span>
          <a
            className="footer-contact-item"
            href="https://github.com/G-Cranberry/college-event-management-portal"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
            </svg>
            <span>GitHub Repository ↗</span>
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <small>© 2026 Campusly · Made by Nandita and Shilpa Garg.</small>
        <a
          className="footer-top"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}
