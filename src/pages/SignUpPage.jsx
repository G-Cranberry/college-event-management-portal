import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import castleBg from "../assets/castle-bg.jpg";
import { CrestIcon } from "../components/CrestIcon";
import { ThemeOrbButton } from "../components/ThemeOrbButton";
import { useAuth } from "../context/AuthContext";
import { usePortal } from "../context/PortalContext";
import { isProfileComplete } from "../utils/profile";

export function SignUpPage() {
  const { signUp, signInWithGoogle, authMode } = useAuth();
  const { theme, toggleTheme } = usePortal();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [college, setCollege] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [degree, setDegree] = useState("");
  const [year, setYear] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState("attendee");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const paramRole = searchParams.get("role");
    if (paramRole === "attendee" || paramRole === "organiser") {
      setRole(paramRole);
    }
    try {
      const pendingError = sessionStorage.getItem("campuslyGoogleError");
      if (pendingError) {
        sessionStorage.removeItem("campuslyGoogleError");
        setMessage(pendingError);
      }
    } catch {
      // ignore storage errors
    }
  }, [searchParams]);

  const handleGoogle = async () => {
    setMessage("");
    setBusy(true);
    try {
      const result = await signInWithGoogle({ role });
      if (result && result.redirected) return;
      navigate(isProfileComplete(result) ? "/" : "/profile?complete=1");
    } catch (err) {
      setMessage(err.message || "Google sign-in failed.");
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    if (password !== confirm) {
      setMessage("The two passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      await signUp({ name, email, college, rollNo, degree, year, role, password });
      navigate("/");
    } catch (err) {
      setMessage(err.message || "Couldn't create your account. Try again.");
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <ThemeOrbButton className="auth-theme-toggle" theme={theme} onToggle={toggleTheme} />

      <section className="login-screen signup-screen-page">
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
            <span className="eyebrow">CREATE YOUR SPACE</span>
          </div>
          <div className="visual-copy">
            <p className="eyebrow">CAMPUS / COMMUNITY / CREATE</p>
            <h1>
              Your next
              <br />
              <em>experience.</em>
            </h1>
            <p>
              Set up your account once, then keep every campus event, pass and achievement in one place.
            </p>
            <div className="auth-seal-row" aria-hidden="true">
              <span className="auth-wax-seal">C</span>
              <span>ONE ARCHIVE · EVENTS, PASSES, TRANSPORT &amp; CERTIFICATES</span>
            </div>
          </div>
          <div className="floating-stat stat-one">
            <strong>QR</strong>
            <span>smart event passes</span>
          </div>
          <div className="floating-stat stat-two">
            <strong>24/7</strong>
            <span>campus activity</span>
          </div>
          <div className="visual-orbit">
            <span>PASS</span>
            <span>EVENTS</span>
            <span>PASSBOOK</span>
            <span>PROFILE</span>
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

          <div className="auth-switch signup-switch">
            <span>Already have an account?</span>
            <button type="button" onClick={() => navigate("/signin")}>
              Sign in
            </button>
          </div>

          <div className="login-heading signup-heading">
            <p className="eyebrow">JOIN CAMPUSLY</p>
            <h2>
              Create your
              <br />
              <span>account.</span>
            </h2>
            <p>Choose your role and set up your student or organiser profile.</p>
          </div>

          <form className="signup-form" onSubmit={handleSubmit} noValidate>
            {authMode === "firebase" && (
              <div className="signup-provider-row">
                <button type="button" className="google-btn" onClick={handleGoogle} disabled={busy}>
                  <span className="google-mark">G</span> Continue with Google
                </button>
                <div className="signup-divider">
                  <span>or sign up with email</span>
                </div>
              </div>
            )}

            <div className="signup-grid">
              <label className="signup-field">
                <span>Full name</span>
                <input
                  required
                  disabled={busy}
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label className="signup-field">
                <span>Email</span>
                <input
                  required
                  disabled={busy}
                  type="email"
                  autoComplete="email"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className="signup-field full">
                <span>College / University</span>
                <input
                  required
                  disabled={busy}
                  autoComplete="organization"
                  placeholder="Your college"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                />
              </label>

              <label className="signup-field">
                <span>Roll No</span>
                <input
                  required
                  disabled={busy}
                  autoComplete="off"
                  placeholder="e.g. 21CS101"
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                />
              </label>

              <label className="signup-field">
                <span>Degree</span>
                <input
                  required
                  disabled={busy}
                  autoComplete="off"
                  placeholder="e.g. B.Tech CSE"
                  list="degreeList"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                />
                <datalist id="degreeList">
                  <option value="B.Tech" />
                  <option value="B.E." />
                  <option value="B.Sc" />
                  <option value="B.Com" />
                  <option value="BBA" />
                  <option value="BCA" />
                  <option value="B.A." />
                  <option value="M.Tech" />
                  <option value="M.Sc" />
                  <option value="MBA" />
                  <option value="MCA" />
                  <option value="Ph.D" />
                </datalist>
              </label>

              <label className="signup-field full">
                <span>Year</span>
                <select required disabled={busy} value={year} onChange={(e) => setYear(e.target.value)}>
                  <option value="" disabled>
                    Select your year
                  </option>
                  <option value="1">1st year</option>
                  <option value="2">2nd year</option>
                  <option value="3">3rd year</option>
                  <option value="4">4th year</option>
                  <option value="5">5th year</option>
                </select>
              </label>

              <label className="signup-field">
                <span>Password</span>
                <input
                  type="password"
                  required
                  disabled={busy}
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>

              <label className="signup-field">
                <span>Confirm password</span>
                <input
                  type="password"
                  required
                  disabled={busy}
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>

              <label className="signup-field full">
                <span>Continue as</span>
                <select disabled={busy} value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="attendee">Participant / Student</option>
                  <option value="organiser">Organizer</option>
                </select>
                <small className="signup-hint">
                  You can switch between Participant and Organizer any time from your profile menu.
                </small>
              </label>
            </div>

            {message && (
              <p className="auth-message error" role="alert">
                {message}
              </p>
            )}

            <button className="btn btn-lime signup-submit" type="submit" disabled={busy}>
              {busy ? "Creating account…" : "Create account"} <span>→</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
