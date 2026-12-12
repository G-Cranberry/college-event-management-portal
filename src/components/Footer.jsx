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
        </div>
      </div>

      <div className="footer-bottom">
        <small>© 2026 Campusly. Made for campus life.</small>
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
