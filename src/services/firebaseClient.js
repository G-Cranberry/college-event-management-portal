import { CAMPUSLY_FIREBASE } from "./firebaseConfig";

const FIREBASE_VERSION = "10.12.5";

export const isFirebaseEnabled = !!(
  CAMPUSLY_FIREBASE &&
  CAMPUSLY_FIREBASE.apiKey &&
  CAMPUSLY_FIREBASE.projectId &&
  !/YOUR_/i.test(CAMPUSLY_FIREBASE.apiKey)
);

let initPromise = null;

function createFriendlyError(message, code = "") {
  const err = new Error(message);
  err.friendly = true;
  if (code) err.code = code;
  return err;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const el = document.createElement("script");
    el.src = src;
    el.async = false;
    el.onload = resolve;
    el.onerror = () => reject(createFriendlyError("Couldn't load Firebase. Check your internet connection."));
    document.head.appendChild(el);
  });
}

/**
 * Lazily load the Firebase compat SDK once and return shared auth/db instances.
 */
export function initFirebase() {
  if (!isFirebaseEnabled) {
    return Promise.reject(createFriendlyError("Firebase is not configured in firebaseConfig.js."));
  }
  if (!initPromise) {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
    initPromise = Promise.all([
      loadScript(base + "firebase-app-compat.js"),
      loadScript(base + "firebase-auth-compat.js"),
      loadScript(base + "firebase-firestore-compat.js")
    ])
      .then(() => {
        if (!window.firebase.apps.length) {
          window.firebase.initializeApp(CAMPUSLY_FIREBASE);
        }
        return {
          firebase: window.firebase,
          auth: window.firebase.auth(),
          db: window.firebase.firestore()
        };
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

/**
 * Recursively strip undefined values so Firestore writes never fail on optional fields.
 */
export function cleanFirestoreData(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map(cleanFirestoreData);
  }
  if (value && typeof value === "object") {
    const out = {};
    Object.entries(value).forEach(([k, v]) => {
      if (v !== undefined) out[k] = cleanFirestoreData(v);
    });
    return out;
  }
  return value;
}

/**
 * Convert Firestore error codes into clear user-facing messages.
 */
export function formatFirestoreError(err, context = "save data to Firestore") {
  const code = err?.code || "";
  if (code === "permission-denied") {
    return "Firestore rejected this action (permission denied). Ensure you are signed in and check Firestore rules for the events collection.";
  }
  if (code === "unauthenticated") {
    return "Please sign in with your Campusly account before publishing or updating events.";
  }
  if (code === "unavailable") {
    return "Firestore is currently unreachable. Check your internet connection and try again.";
  }
  if (code === "resource-exhausted") {
    return "Firestore quota exceeded. Please try again later.";
  }
  if (code === "invalid-argument") {
    return `Unable to ${context}: event data is invalid or exceeds size limits.`;
  }
  return err?.message || `Unable to ${context}. Please try again.`;
}
