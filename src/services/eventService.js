import { DEFAULT_EVENTS, normalizeEvents } from "../data/defaults";
import { cleanFirestoreData, formatFirestoreError, initFirebase, isFirebaseEnabled } from "./firebaseClient";

const EVENTS_COLLECTION = "events";
const DEFAULT_EVENT_IDS = new Set(DEFAULT_EVENTS.map((e) => String(e.id)));

function normalizeEventId(rawId) {
  const str = String(rawId);
  const num = Number(str);
  return Number.isFinite(num) && String(num) === str ? num : rawId;
}

/**
 * Merge Firestore event documents with built-in defaults so updates override defaults
 * and newly created organiser events appear newest-first ahead of defaults.
 */
export function mergeEventsWithDefaults(remoteEvents = []) {
  const map = new Map(DEFAULT_EVENTS.map((e) => [String(e.id), e]));
  (Array.isArray(remoteEvents) ? remoteEvents : []).forEach((ev) => {
    if (!ev || ev.id === undefined || ev.id === null) return;
    const key = String(ev.id);
    const base = map.get(key) || {};
    map.set(key, { ...base, ...ev, id: normalizeEventId(ev.id) });
  });

  const all = [...map.values()];
  const created = all
    .filter((e) => !DEFAULT_EVENT_IDS.has(String(e.id)))
    .sort((a, b) => (Number(b.createdAt) || Number(b.id) || 0) - (Number(a.createdAt) || Number(a.id) || 0));
  const defaults = DEFAULT_EVENTS.map((d) => map.get(String(d.id))).filter(Boolean);

  return normalizeEvents([...created, ...defaults]);
}

/**
 * Subscribe in real time to the shared Firestore `events` collection.
 */
export function subscribeToEvents(onEvents, onError) {
  if (!isFirebaseEnabled) return () => {};

  let cancelled = false;
  let unsubscribe = null;

  initFirebase()
    .then(({ db }) => {
      if (cancelled) return;
      unsubscribe = db.collection(EVENTS_COLLECTION).onSnapshot(
        (snapshot) => {
          const docs = snapshot.docs.map((doc) => {
            const data = doc.data() || {};
            const id = normalizeEventId(data.id !== undefined ? data.id : doc.id);
            return { ...data, id };
          });
          onEvents(mergeEventsWithDefaults(docs), snapshot.metadata);
        },
        (err) => {
          console.error("[Campusly] Firestore events onSnapshot error:", err?.code, err?.message, err);
          if (onError) onError(err);
        }
      );
    })
    .catch((err) => {
      if (cancelled) return;
      console.error("[Campusly] Failed to initialize Firestore events listener:", err);
      if (onError) onError(err);
    });

  return () => {
    cancelled = true;
    if (unsubscribe) {
      try {
        unsubscribe();
      } catch {
        // ignore unsubscribe errors
      }
    }
  };
}

/**
 * Save a newly created event to the shared Firestore `events` collection.
 */
export async function saveEventToFirestore(eventData) {
  const { auth, db } = await initFirebase();
  const docId = String(eventData.id);
  const payload = cleanFirestoreData({
    ...eventData,
    createdAt: eventData.createdAt || Date.now(),
    updatedAt: Date.now()
  });

  try {
    await db.collection(EVENTS_COLLECTION).doc(docId).set(payload);
    return payload;
  } catch (err) {
    console.error("[Campusly] Firestore write error saving event:", {
      docId,
      hasAuthUser: !!auth?.currentUser,
      code: err?.code,
      message: err?.message,
      err
    });
    const wrapped = new Error(formatFirestoreError(err, "publish this event"));
    wrapped.code = err?.code || "";
    wrapped.friendly = true;
    throw wrapped;
  }
}

/**
 * Persist updates (registrations count, custom form fields, cover poster) to Firestore `events`.
 */
export async function updateEventInFirestore(eventId, patch, fallbackEvent = null) {
  if (!isFirebaseEnabled) return null;
  const { auth, db } = await initFirebase();
  const docId = String(eventId);
  const payload = cleanFirestoreData({
    ...(fallbackEvent || {}),
    ...patch,
    id: normalizeEventId(fallbackEvent?.id ?? eventId),
    updatedAt: Date.now()
  });

  try {
    await db.collection(EVENTS_COLLECTION).doc(docId).set(payload, { merge: true });
    return payload;
  } catch (err) {
    console.error("[Campusly] Firestore write error updating event:", {
      docId,
      hasAuthUser: !!auth?.currentUser,
      code: err?.code,
      message: err?.message,
      err
    });
    const wrapped = new Error(formatFirestoreError(err, "update this event"));
    wrapped.code = err?.code || "";
    wrapped.friendly = true;
    throw wrapped;
  }
}
