import express from "express";
import cors from "cors";
import { ApiError, listEvents, getEvent, verifyToken, createEvent, deleteEvent } from "./firestore.js";

export const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new ApiError(401, "Missing Authorization: Bearer <Firebase ID token>");
  req.user = await verifyToken(token);
  req.token = token;
  next();
}

// GET /api/health - service status
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "campusly-api", time: new Date().toISOString() }));

// GET /api/events?q=hack&limit=10 - list / search public events
app.get(
  "/api/events",
  wrap(async (req, res) => {
    let events = await listEvents();
    const q = String(req.query.q || "").trim().toLowerCase();
    if (q) events = events.filter((e) => `${e.title} ${e.category || ""} ${e.venue || ""}`.toLowerCase().includes(q));
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || events.length, 1), 300);
    res.json({ count: Math.min(events.length, limit), events: events.slice(0, limit) });
  })
);

// GET /api/events/stats - summary numbers
app.get(
  "/api/events/stats",
  wrap(async (_req, res) => {
    const events = await listEvents();
    const totalSeats = events.reduce((n, e) => n + (Number(e.seats) || 0), 0);
    const registered = events.reduce((n, e) => n + (Number(e.registered) || 0), 0);
    res.json({ events: events.length, totalSeats, registered, seatsLeft: Math.max(totalSeats - registered, 0) });
  })
);

// GET /api/events/:id - one event
app.get("/api/events/:id", wrap(async (req, res) => res.json(await getEvent(req.params.id))));

// POST /api/events - create event (login required; ownership taken from the token, never the body)
app.post(
  "/api/events",
  wrap(requireAuth),
  wrap(async (req, res) => {
    const { title, seats } = req.body || {};
    if (typeof title !== "string" || !title.trim()) throw new ApiError(400, "title is required");
    if (!Number.isInteger(seats) || seats < 1) throw new ApiError(400, "seats must be an integer >= 1");
    const { description, venue, date, time, category } = req.body;
    const created = await createEvent(
      { title: title.trim(), seats, description, venue, date, time, category, registered: 0, createdBy: req.user.uid, createdAt: Date.now(), updatedAt: Date.now() },
      req.token
    );
    res.status(201).json(created);
  })
);

// DELETE /api/events/:id - delete own event (Firestore rules enforce ownership)
app.delete(
  "/api/events/:id",
  wrap(requireAuth),
  wrap(async (req, res) => {
    await deleteEvent(req.params.id, req.token);
    res.status(204).end();
  })
);

app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Internal server error" : err.message });
});

if (process.argv[1] && process.argv[1].endsWith("index.js")) {
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`Campusly API running on http://localhost:${port}`));
}
