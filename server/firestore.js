// Minimal Firestore REST client. No Admin SDK or secret key needed:
// reads use the public rules, writes forward the caller's Firebase ID token
// so firestore.rules (ownership checks) are enforced on every request.
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "campusly-edf2d";
const API_KEY = process.env.FIREBASE_API_KEY || "AIzaSyCzOl9gXu8vdznhQ40wwipUNyHuywmu3eM";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/* ---------- JSON <-> Firestore typed value conversion ---------- */
export function toValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toValue) } };
  return { mapValue: { fields: toFields(v) } };
}
export function toFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) fields[k] = toValue(v);
  return fields;
}
export function fromValue(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromValue);
  if ("mapValue" in v) return fromFields(v.mapValue.fields || {});
  return null;
}
export function fromFields(fields = {}) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) out[k] = fromValue(v);
  return out;
}
const fromDoc = (doc) => ({ id: doc.name.split("/").pop(), ...fromFields(doc.fields) });

async function call(url, options = {}, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 404) throw new ApiError(404, "Not found");
    if (res.status === 401 || res.status === 403) throw new ApiError(res.status === 401 ? 401 : 403, "Not allowed by Firestore rules");
    throw new ApiError(502, body?.error?.message || "Upstream Firestore error");
  }
  return body;
}

/* ---------- Public operations ---------- */
export async function listEvents() {
  const body = await call(`${BASE}/events?pageSize=300`);
  return (body.documents || []).map(fromDoc);
}

export async function getEvent(id) {
  return fromDoc(await call(`${BASE}/events/${encodeURIComponent(id)}`));
}

/* ---------- Authenticated operations ---------- */
export async function verifyToken(token) {
  const body = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token })
  }).then((r) => r.json().catch(() => ({})));
  const user = body?.users?.[0];
  if (!user) throw new ApiError(401, "Invalid or expired token");
  return { uid: user.localId, email: user.email };
}

export async function createEvent(data, token) {
  const id = String(Date.now()); // custom events use ids >= 1e12 (default events 1-6 are reserved)
  const doc = await call(
    `${BASE}/events?documentId=${id}`,
    { method: "POST", body: JSON.stringify({ fields: toFields({ ...data, id: Number(id) }) }) },
    token
  );
  return fromDoc(doc);
}

export async function deleteEvent(id, token) {
  await call(`${BASE}/events/${encodeURIComponent(id)}`, { method: "DELETE" }, token);
}
