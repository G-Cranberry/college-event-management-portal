import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CrestIcon } from "./CrestIcon";

export function Footer() {
  const { isOrganiser } = useAuth();

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-about">
          <Link className="brand" to="/home">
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
          <Link to="/home">Home</Link>
          <Link to="/events">Events</Link>
          <Link to="/transport">Transport</Link>
          <Link to="/gallery">Gallery</Link>
        </nav>

        <nav className="footer-col" aria-label="Your space">
          <h4>Your space</h4>
          {isOrganiser ? (
            <>
              <Link to="/create">Create Event</Link>
              <Link to="/manage">Manage Events</Link>
              <Link to="/scanner">Scanner</Link>
            </>
          ) : (
            <>
              <Link to="/wallet">Wallet</Link>
              <Link to="/registrations">My Registrations</Link>
              <Link to="/certificates">Certificates</Link>
            </>
          )}
          <Link to="/profile">Profile</Link>
        </nav>

        <div className="footer-col footer-contact" id="contact">
          <h4>Contact</h4>
          <a href="mailto:hello@campusly.example">hello@campusly.example</a>
          <span>Student Activity Centre, Main Campus</span>
          <span>Mon – Sat · 9:00 AM – 5:00 PM</span>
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
