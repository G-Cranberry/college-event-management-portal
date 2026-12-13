// Offline tests: Firestore/Identity calls are mocked, so no network or credentials needed.
import assert from "node:assert/strict";
import { app } from "./index.js";

const doc = (id, f) => ({ name: `projects/p/databases/(default)/documents/events/${id}`, fields: f });
const S = (s) => ({ stringValue: s });
const I = (n) => ({ integerValue: String(n) });
const store = [doc("1", { title: S("Hackathon"), seats: I(100), registered: I(40), createdBy: S("u1") }), doc("2", { title: S("Dance Night"), seats: I(50), registered: I(10), createdBy: S("u2") })];
const json = (status, body) => ({ status, ok: status < 300, json: async () => body });

globalThis.fetch = async (url, opts = {}) => {
  const u = String(url);
  const method = opts.method || "GET";
  if (u.includes("accounts:lookup")) {
    const t = JSON.parse(opts.body).idToken;
    return t === "good" ? json(200, { users: [{ localId: "u1", email: "a@b.c" }] }) : json(400, {});
  }
  if (method === "POST") {
    const f = JSON.parse(opts.body).fields;
    assert.equal(f.createdBy.stringValue, "u1");
    assert.equal(f.registered.integerValue, "0");
    return json(200, doc("1700000000000", f));
  }
  if (method === "DELETE") return opts.headers.Authorization === "Bearer good" ? json(200, {}) : json(403, {});
  if (u.includes("/events/")) {
    const d = store.find((x) => u.endsWith("/events/" + x.name.split("/").pop()));
    return d ? json(200, d) : json(404, {});
  }
  return json(200, { documents: store });
};

const server = app.listen(0);
const base = `http://localhost:${server.address().port}`;
// Local calls go over real HTTP to our server; Firestore/Identity calls hit the mock above.
const mock = globalThis.fetch;
globalThis.fetch = async (url, o) => (String(url).startsWith(base) ? nodeFetch(url, o) : mock(url, o));
const req = (path, o = {}) => fetch(base + path, o);
import http from "node:http";
function nodeFetch(url, o = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request(url, { method: o.method || "GET", headers: o.headers }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode, json: async () => (data ? JSON.parse(data) : {}) }));
    });
    r.on("error", reject);
    if (o.body) r.write(o.body);
    r.end();
  });
}

const post = (body, token) => req("/api/events", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });

let r = await req("/api/health"); assert.equal(r.status, 200);
r = await req("/api/events"); assert.equal((await r.json()).count, 2);
r = await req("/api/events?q=dance"); assert.equal((await r.json()).events[0].title, "Dance Night");
r = await req("/api/events/stats"); assert.deepEqual(await r.json(), { events: 2, totalSeats: 150, registered: 50, seatsLeft: 100 });
r = await req("/api/events/1"); assert.equal((await r.json()).title, "Hackathon");
r = await req("/api/events/999"); assert.equal(r.status, 404);
r = await post({ title: "X", seats: 5 }); assert.equal(r.status, 401);
r = await post({ title: "X", seats: 5 }, "bad"); assert.equal(r.status, 401);
r = await post({ title: "", seats: 5 }, "good"); assert.equal(r.status, 400);
r = await post({ title: "X", seats: 0 }, "good"); assert.equal(r.status, 400);
r = await post({ title: "Coding Contest", seats: 30, createdBy: "hacker" }, "good"); assert.equal(r.status, 201); assert.equal((await r.json()).createdBy, "u1");
r = await req("/api/events/1", { method: "DELETE" }); assert.equal(r.status, 401);
r = await req("/api/events/1", { method: "DELETE", headers: { Authorization: "Bearer good" } }); assert.equal(r.status, 204);
r = await req("/api/nope"); assert.equal(r.status, 404);
console.log("All API tests passed");
server.close();
