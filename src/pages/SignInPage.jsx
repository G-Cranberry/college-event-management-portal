import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import castleBg from "../assets/castle-bg.jpg";
import { CrestIcon } from "../components/CrestIcon";
import { ThemeOrbButton } from "../components/ThemeOrbButton";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { isProfileComplete } from "../utils/profile";

export function SignInPage() {
  const { signIn, signInWithGoogle, resetPassword, authMode } = useAuth();
  const { theme, toggleTheme } = usePortal();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState({ text: "", type: "error" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const pendingError = sessionStorage.getItem("campuslyGoogleError");
      if (pendingError) {
        sessionStorage.removeItem("campuslyGoogleError");
        setMessage({ text: pendingError, type: "error" });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: "", type: "error" });
    if (!email.trim() || !password) {
      setMessage({ text: "Enter your email and password.", type: "error" });
      return;
    }
    setBusy(true);
    try {
      const session = await signIn(email.trim(), password);
      navigate(isProfileComplete(session) ? "/" : "/profile?complete=1");
    } catch (err) {
      setMessage({ text: err.message || "Couldn't sign you in. Try again.", type: "error" });
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setMessage({ text: "", type: "error" });
    setBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result && result.redirected) return;
      navigate(isProfileComplete(result) ? "/" : "/profile?complete=1");
    } catch (err) {
      setMessage({ text: err.message || "Google sign-in failed.", type: "error" });
      setBusy(false);
    }
  };

  const handleForgot = async () => {
    setMessage({ text: "", type: "error" });
    try {
      await resetPassword(email);
      setMessage({ text: "Password reset email sent. Check your inbox.", type: "info" });
    } catch (err) {
      setMessage({ text: err.message || "Couldn't send the reset email.", type: "error" });
    }
  };

  return (
    <div className="auth-shell">
      <ThemeOrbButton className="auth-theme-toggle" theme={theme} onToggle={toggleTheme} />

      <section className="login-screen">
        <div className="login-visual">
          <div
            className="login-castle-layer"
            style={{ backgroundImage: `url("${castleBg}")` }}
            aria-hidden="true"
          />
          <div className="login-top">
            <Link className="brand brand-light" to="/">
              <span className="brand-crest">
                <CrestIcon size={24} />
              </span>
              CAMPUSLY<span>.</span>
            </Link>
            <span className="eyebrow">COLLEGE EVENT PLATFORM</span>
          </div>
          <div className="visual-copy">
            <p className="eyebrow">ONE PLACE. EVERY EVENT.</p>
            <h1>
              Make campus
              <br />
              <em>feel alive.</em>
            </h1>
            <p>
              Discover events, join communities, find a ride and keep every achievement in one beautiful place.
            </p>
            <div className="auth-seal-row" aria-hidden="true">
              <span className="auth-wax-seal">C</span>
              <span>CURATED BY HOUSES · ARCHIVAL PASSES &amp; OWL DISPATCH</span>
            </div>
          </div>
          <div className="floating-stat stat-one">
            <strong>48</strong>
            <span>events this month</span>
          </div>
          <div className="floating-stat stat-two">
            <strong>2.4k</strong>
            <span>active attendees</span>
          </div>
          <div className="visual-orbit">
            <span>TECH</span>
            <span>CULTURE</span>
            <span>SPORTS</span>
            <span>ART</span>
          </div>
        </div>

        <div className="login-panel">
          <div className="mobile-brand">
            <Link className="brand" to="/">
              <span className="brand-crest">
                <CrestIcon size={22} />
              </span>
              CAMPUSLY<span>.</span>
            </Link>
          </div>

          <div className="auth-panel-nav">
            <Link className="auth-back-home" to="/">
              ← Back to Home
            </Link>
          </div>

          <div className="login-heading">
            <p className="eyebrow">WELCOME BACK</p>
            <h2>
              Sign in to
              <br />
              <span>your campus.</span>
            </h2>
            <p>Use your Campusly account to continue as an attendee or organiser.</p>
          </div>

          <form className="signup-form" onSubmit={handleSubmit} noValidate>
            {authMode === "firebase" && (
              <div className="signup-provider-row">
                <button type="button" className="google-btn" onClick={handleGoogle} disabled={busy}>
                  <span className="google-mark">G</span> Continue with Google
                </button>
                <div className="signup-divider">
                  <span>or sign in with email</span>
                </div>
              </div>
            )}

            <div className="signup-grid">
              <label className="signup-field full">
                <span>Email</span>
                <input
                  type="email"
                  required
                  disabled={busy}
                  autoComplete="email"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="signup-field full">
                <span>Password</span>
                <input
                  type="password"
                  required
                  disabled={busy}
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            </div>

            {message.text && (
              <p className={`auth-message ${message.type === "error" ? "error" : ""}`} role="alert">
                {message.text}
              </p>
            )}

            <button className="btn btn-lime signup-submit" type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"} <span>→</span>
            </button>
            <button type="button" className="auth-link" onClick={handleForgot}>
              Forgot password?
            </button>
          </form>

          <div className="auth-switch">
            <span>New to Campusly?</span>
            <button type="button" onClick={() => navigate("/signup")}>
              Create an account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
