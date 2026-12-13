import { CAMPUSLY_FIREBASE } from "./firebaseConfig";

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${CAMPUSLY_FIREBASE.projectId}/databases/(default)/documents/events`;

function toFirestoreFields(event) {
  return {
    fields: {
      payload: { stringValue: JSON.stringify(event) }
    }
  };
}

function fromFirestoreDoc(doc) {
  const raw = doc?.fields?.payload?.stringValue;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && parsed.id && parsed.title ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Persist a newly published event to Firestore via REST API so all users
 * across browsers and devices can see it. Fails silently if offline/blocked.
 */
export async function syncEventToCloud(event) {
  if (!event || !event.id) return;
  try {
    await fetch(`${FIRESTORE_BASE}/${encodeURIComponent(String(event.id))}?key=${CAMPUSLY_FIREBASE.apiKey}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toFirestoreFields(event))
    });
  } catch {
    // LocalStorage remains the immediate fallback.
  }
}

/**
 * Fetch shared cloud events and poll periodically so other users' newly
 * created events appear automatically.
 */
export function subscribeToCloudEvents(onEvents) {
  let active = true;

  const pull = async () => {
    try {
      const res = await fetch(`${FIRESTORE_BASE}?key=${CAMPUSLY_FIREBASE.apiKey}`);
      if (!res.ok || !active) return;
      const data = await res.json();
      const docs = Array.isArray(data.documents) ? data.documents : [];
      const cloudEvents = docs.map(fromFirestoreDoc).filter(Boolean);
      if (cloudEvents.length && active) {
        onEvents(cloudEvents);
      }
    } catch {
      // Ignore network/permission errors silently.
    }
  };

  pull();
  const timer = setInterval(pull, 15000);
  return () => {
    active = false;
    clearInterval(timer);
  };
}
