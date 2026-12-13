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
              <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.35 1.12 2.92.85.09-.66.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
            </svg>
            <span>GitHub Repository ↗</span>
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <small>© 2026 Campusly · Made by Nandita and Shilpa Garg</small>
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
