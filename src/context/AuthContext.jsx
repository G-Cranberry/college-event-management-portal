import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CampuslyAuth } from "../services/authService";
import { getMissingProfileFields, isProfileComplete } from "../utils/profile";

const AuthContext = createContext(null);

function readCachedSession() {
  try {
    const user = JSON.parse(localStorage.getItem("campuslyUser") || "null");
    return user && user.uid ? user : null;
  } catch {
    return null;
  }
}

// Every signed-in Campusly account is dual-role: it may use attendee and organiser mode.
// This mirrors firestore.rules isOrganiser(), which authorises any signed-in user with a
// profile. Event ownership (createdBy) is still enforced per document by the rules.
function canUseOrganiserMode(session) {
  return !!session && !!session.uid;
}

function getInitialRole(session) {
  if (!session) return "attendee";
  const uid = session.uid || session.email || "guest";
  const saved = localStorage.getItem(`campuslyMode:${uid}`);
  if (saved === "organiser" || saved === "attendee") return saved;
  // First sign-in on this device: start in the mode chosen at signup.
  return session.role === "organiser" ? "organiser" : "attendee";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedSession());
  const [authReady, setAuthReady] = useState(() => !!readCachedSession());
  const [firebaseReady, setFirebaseReady] = useState(() => CampuslyAuth.mode !== "firebase");
  const [role, setRole] = useState(() => getInitialRole(readCachedSession()));
  const [splashVisible, setSplashVisible] = useState(false);
  const mountTimeRef = useRef(performance.now());
  const splashTimerRef = useRef(null);

  const triggerSplash = useCallback((duration = 800, enforceMin = false) => {
    setSplashVisible(true);
    clearTimeout(splashTimerRef.current);
    const delay = enforceMin ? Math.max(duration, 1800 - (performance.now() - mountTimeRef.current)) : duration;
    splashTimerRef.current = setTimeout(() => setSplashVisible(false), Math.max(250, delay));
  }, []);

  const hideSplash = useCallback((enforceMin = false) => {
    clearTimeout(splashTimerRef.current);
    if (enforceMin) {
      const remaining = 1800 - (performance.now() - mountTimeRef.current);
      if (remaining > 0) {
        splashTimerRef.current = setTimeout(() => setSplashVisible(false), remaining);
        return;
      }
    }
    setSplashVisible(false);
  }, []);

  useEffect(() => {
    let active = true;
    const cached = readCachedSession();

    CampuslyAuth.ready()
      .then((session) => {
        if (!active) return;
        setUser(session);
        setRole(getInitialRole(session));
        setAuthReady(true);
        setFirebaseReady(true);
        if (!cached) {
          hideSplash(false);
        }
        if (session && CampuslyAuth.cloudChanged()) {
          window.dispatchEvent(new Event("campusly:cloud"));
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthReady(true);
        setFirebaseReady(true);
        hideSplash(false);
      });

    const onSignedOut = () => {
      setUser(null);
      setRole("attendee");
    };
    window.addEventListener("campusly:signed-out", onSignedOut);

    return () => {
      active = false;
      clearTimeout(splashTimerRef.current);
      window.removeEventListener("campusly:signed-out", onSignedOut);
    };
  }, [hideSplash]);

  const canOrganise = canUseOrganiserMode(user);

  // Never stay in organiser mode without organiser authorisation (e.g. stale or tampered cache).
  useEffect(() => {
    if (user && role === "organiser" && !canOrganise) setRole("attendee");
  }, [user, role, canOrganise]);

  useEffect(() => {
    document.body.classList.toggle("role-organiser", role === "organiser");
    document.body.classList.toggle("role-attendee", role !== "organiser");
  }, [role]);

  const uid = user ? user.uid || user.email || "guest" : "guest";
  const displayName = useMemo(() => {
    if (!user) return "Guest";
    return (user.name || "").trim() || (user.email || "").split("@")[0] || "Guest";
  }, [user]);

  const signIn = useCallback(async (email, password) => {
    const session = await CampuslyAuth.signIn(email, password);
    setUser(session);
    setRole(getInitialRole(session));
    setAuthReady(true);
    setFirebaseReady(true);
    if (CampuslyAuth.cloudChanged()) {
      window.dispatchEvent(new Event("campusly:cloud"));
    }
    triggerSplash(650);
    return session;
  }, [triggerSplash]);

  const signUp = useCallback(async (input) => {
    const session = await CampuslyAuth.signUp(input);
    setUser(session);
    setRole(getInitialRole(session));
    setAuthReady(true);
    setFirebaseReady(true);
    if (CampuslyAuth.cloudChanged()) {
      window.dispatchEvent(new Event("campusly:cloud"));
    }
    triggerSplash(700);
    return session;
  }, [triggerSplash]);

  const signInWithGoogle = useCallback(async (options) => {
    const session = await CampuslyAuth.signInWithGoogle(options);
    if (!session || session.redirected) return session;
    setUser(session);
    setRole(getInitialRole(session));
    setAuthReady(true);
    setFirebaseReady(true);
    if (CampuslyAuth.cloudChanged()) {
      window.dispatchEvent(new Event("campusly:cloud"));
    }
    triggerSplash(650);
    return session;
  }, [triggerSplash]);

  const resetPassword = useCallback((email) => CampuslyAuth.resetPassword(email), []);

  const signOut = useCallback(async () => {
    try {
      await CampuslyAuth.signOut();
    } catch {
      // Clear local state regardless
    }
    localStorage.removeItem("campuslyRole");
    localStorage.removeItem("campuslyUser");
    setUser(null);
    setRole("attendee");
  }, []);

  const switchMode = useCallback(
    (target) => {
      const next = typeof target === "string" ? target : role === "organiser" ? "attendee" : "organiser";
      if (next !== "organiser" && next !== "attendee") return false;
      if (next === role) return false;
      if (next === "organiser" && !canOrganise) return false;
      localStorage.setItem(`campuslyMode:${uid}`, next);
      setRole(next);
      triggerSplash(550);
      return true;
    },
    [role, uid, canOrganise, triggerSplash]
  );

  const updateProfile = useCallback(
    async (partial) => {
      const base = user || readCachedSession() || {};
      const next = {
        ...base,
        ...partial,
        role: base.role || "attendee",
        id: base.id || `CLY-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        joined: base.joined || new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        profileUpdatedAt: Date.now()
      };
      localStorage.setItem("campuslyUser", JSON.stringify(next));
      setUser(next);
      await CampuslyAuth.syncProfile(next);
      return next;
    },
    [user]
  );

  const profileComplete = useMemo(() => isProfileComplete(user), [user]);
  const missingProfileFields = useMemo(() => getMissingProfileFields(user), [user]);

  const value = useMemo(
    () => ({
      user,
      uid,
      displayName,
      authReady,
      firebaseReady,
      authMode: CampuslyAuth.mode,
      role,
      isOrganiser: role === "organiser" && canOrganise,
      canOrganise,
      profileComplete,
      missingProfileFields,
      splashVisible,
      triggerSplash,
      hideSplash,
      signIn,
      signUp,
      signInWithGoogle,
      resetPassword,
      signOut,
      switchMode,
      updateProfile
    }),
    [
      user,
      uid,
      displayName,
      authReady,
      firebaseReady,
      role,
      canOrganise,
      profileComplete,
      missingProfileFields,
      splashVisible,
      triggerSplash,
      hideSplash,
      signIn,
      signUp,
      signInWithGoogle,
      resetPassword,
      signOut,
      switchMode,
      updateProfile
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
