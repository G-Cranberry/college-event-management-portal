import { demoDate, isPastEventDate } from "../utils/dates";

export const DEFAULT_EVENTS = [
  {
    id: 1,
    title: "Hack the Campus",
    category: "Technical",
    date: demoDate(5),
    time: "10:00 AM",
    venue: "Innovation Lab",
    seats: 120,
    registered: 86,
    description: "A 24-hour product sprint where teams turn campus problems into working digital solutions.",
    cover: "cover-tech",
    organiser: "Tech Society",
    registrationMode: "team",
    teamMin: 2,
    teamMax: 4,
    image: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: 2,
    title: "Rang — Cultural Night",
    category: "Cultural",
    date: demoDate(12),
    time: "06:30 PM",
    venue: "Open Air Theatre",
    seats: 800,
    registered: 542,
    description: "Music, dance, fashion and performances from across campus in one high-energy evening.",
    cover: "cover-culture",
    organiser: "Cultural Committee",
    registrationMode: "individual",
    image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: 3,
    title: "Campus Cup",
    category: "Sports",
    date: demoDate(18),
    time: "04:00 PM",
    venue: "Main Sports Ground",
    seats: 300,
    registered: 218,
    description: "Inter-department football, basketball and athletics with live points and leaderboards.",
    cover: "cover-sports",
    organiser: "Sports Council",
    registrationMode: "team",
    teamMin: 5,
    teamMax: 8,
    image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: 4,
    title: "Future of AI",
    category: "Academic",
    date: demoDate(23),
    time: "11:00 AM",
    venue: "Auditorium 01",
    seats: 450,
    registered: 327,
    description: "A practical talk and panel on how AI is changing products, careers and campus life.",
    cover: "cover-academic",
    organiser: "CSE Department",
    registrationMode: "individual",
    image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: 5,
    title: "Frame by Frame",
    category: "Art",
    date: demoDate(27),
    time: "02:00 PM",
    venue: "Design Studio",
    seats: 90,
    registered: 64,
    description: "A visual storytelling workshop covering photography, composition and short-form filmmaking.",
    cover: "cover-art",
    organiser: "Design Club",
    registrationMode: "individual",
    image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1000&q=80"
  },
  {
    id: 6,
    title: "Unplugged Sessions",
    category: "Music",
    date: demoDate(33),
    time: "07:00 PM",
    venue: "Student Plaza",
    seats: 500,
    registered: 281,
    description: "An intimate open-mic night for singers, musicians, poets and performers.",
    cover: "cover-music",
    organiser: "Music Society",
    registrationMode: "individual",
    image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80"
  }
];

export const DEFAULT_GALLERY_ITEMS = [
  { id: "demo-1", eventId: 1, src: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1000&q=80", title: "Hack the Campus — Coding Sprint", caption: "24-hour build floor at Innovation Lab", teamMember: "Tech Society Team", demo: true },
  { id: "demo-1b", eventId: 1, src: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1000&q=80", title: "Hack the Campus — Demo Pitch", caption: "Teams presenting prototypes to judges", teamMember: "Aarav · Team Lead", demo: true },
  { id: "demo-2", eventId: 2, src: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80", title: "Rang — Main Stage Crowd", caption: "Open Air Theatre · Cultural Committee", teamMember: "Cultural Committee", demo: true },
  { id: "demo-2b", eventId: 2, src: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80", title: "Rang — Stage Lights & Finale", caption: "Evening spotlight performance", teamMember: "Nandita · Media Team", demo: true },
  { id: "demo-3", eventId: 3, src: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80", title: "Campus Cup — Track & Finals", caption: "Main Sports Ground · Sports Council", teamMember: "Sports Council", demo: true },
  { id: "demo-3b", eventId: 3, src: "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1000&q=80", title: "Campus Cup — Team Huddle", caption: "Inter-department championship", teamMember: "UV · Sports Media", demo: true },
  { id: "demo-4", eventId: 4, src: "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80", title: "Design Sprint — Wireframe Critique", caption: "Studio 2B · Design Guild", teamMember: "Design Guild", demo: true },
  { id: "demo-5", eventId: 5, src: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=1000&q=80", title: "Canvas & Clay — Gallery Walk", caption: "Fine Arts Pavilion", teamMember: "Fine Arts Club", demo: true },
  { id: "demo-6", eventId: 6, src: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80", title: "Unplugged Sessions — Live", caption: "Student Plaza · Music Society", teamMember: "Music Society", demo: true }
];

export const BUS_ROUTES = [
  { id: "A", name: "Route A · North Gate", time: "07:15 AM", capacity: 40 },
  { id: "B", name: "Route B · Hostel Block", time: "07:30 AM", capacity: 25 },
  { id: "C", name: "Route C · City Centre", time: "08:00 AM", capacity: 20 }
];

export const EVENT_CATEGORIES = ["All", "Technical", "Cultural", "Sports", "Academic", "Art", "Music"];

export const FIELD_TYPES = {
  text: "Short text",
  email: "Email",
  tel: "Phone number",
  number: "Number",
  textarea: "Long text",
  select: "Dropdown"
};

export const LOCKED_FIELD_IDS = ["name", "email"];
export const MAX_FORM_FIELDS = 20;

export function defaultFormFields(mode) {
  const fields = [
    { id: "name", label: "Full name", type: "text", required: true, locked: true },
    { id: "email", label: "Email", type: "email", required: true, locked: true }
  ];
  if (mode !== "team") {
    fields.push({ id: "college", label: "College / Department", type: "text", required: true });
  }
  fields.push({ id: "phone", label: "Phone number", type: "tel", required: true });
  return fields;
}

export function sanitizeFields(list, mode) {
  if (!Array.isArray(list) || !list.length) return defaultFormFields(mode);
  const seen = new Set();
  const out = [];
  list.forEach((raw) => {
    if (!raw || typeof raw !== "object") return;
    const label = String(raw.label || "").trim().slice(0, 60);
    const id = String(raw.id || "").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24);
    if (!label || !id || seen.has(id) || out.length >= MAX_FORM_FIELDS) return;
    const type = FIELD_TYPES[raw.type] ? raw.type : "text";
    const field = { id, label, type, required: !!raw.required };
    if (type === "select") {
      const options = (Array.isArray(raw.options) ? raw.options : String(raw.options || "").split(","))
        .map((o) => String(o).trim())
        .filter(Boolean)
        .filter((o, i, a) => a.indexOf(o) === i)
        .slice(0, 30);
      if (options.length < 2) field.type = "text";
      else field.options = options;
    }
    seen.add(id);
    out.push(field);
  });
  const base = defaultFormFields(mode);
  LOCKED_FIELD_IDS.slice()
    .reverse()
    .forEach((id) => {
      const i = out.findIndex((f) => f.id === id);
      const def = base.find((f) => f.id === id);
      const field = i >= 0 ? out.splice(i, 1)[0] : { ...def };
      out.unshift({ ...field, label: def.label, type: def.type, required: true, locked: true });
    });
  return out;
}

export function normalizeEvents(list) {
  return (Array.isArray(list) ? list : DEFAULT_EVENTS).map((item) => {
    const base = DEFAULT_EVENTS.find((def) => def.id === item.id) || {};
    const mode = item.registrationMode || base.registrationMode || "individual";
    const event = { ...item, registrationMode: mode, formFields: sanitizeFields(item.formFields, mode) };
    if (base.date && isPastEventDate(item.date)) event.date = base.date;
    if (mode === "team") {
      let min = parseInt(item.teamMin ?? base.teamMin, 10);
      let max = parseInt(item.teamMax ?? base.teamMax, 10);
      if (!Number.isFinite(min) || min < 1) min = 2;
      if (!Number.isFinite(max) || max < 1) max = Math.max(min, 4);
      if (min > max) [min, max] = [max, min];
      event.teamMin = min;
      event.teamMax = max;
    }
    return event;
  });
}

export const WALLET_THEMES = {
  Technical: ["#16302a", "#3f7a54", "#f0c24b"],
  Cultural: ["#5a2412", "#e0692b", "#ffd9a8"],
  Sports: ["#10294a", "#2f78c4", "#b5dcff"],
  Academic: ["#3a2f12", "#b8903a", "#ffe9a8"],
  Art: ["#4a1230", "#d6336c", "#ffc2da"],
  Music: ["#25164a", "#7a4fd1", "#dccbff"]
};

export function walletTheme(category) {
  return WALLET_THEMES[category] || ["#262a24", "#5f7a58", "#d9f99d"];
}

export function walletStyleVars(category) {
  const [c1, c2, ac] = walletTheme(category);
  return { "--c1": c1, "--c2": c2, "--ac": ac };
}

export const FALLBACK_EVENT_IMAGE =
  "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80";
