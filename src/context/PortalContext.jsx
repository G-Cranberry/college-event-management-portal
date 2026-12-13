import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  BUS_ROUTES,
  DEFAULT_EVENTS,
  DEFAULT_GALLERY_ITEMS,
  normalizeEvents,
  sanitizeFields
} from "../data/defaults";
import { eventHasStarted, formatEventDate, parseEventDate, startOfToday, toISODate } from "../utils/dates";
import { getMedalForRole } from "../utils/achievements";
import { subscribeToCloudEvents, syncEventToCloud } from "../services/eventsService";
import { useAuth } from "./AuthContext";

const PortalContext = createContext(null);

const PASS_KEY = "campuslyPassRegistry";
const USER_SCOPED_KEYS = new Set([
  "campuslyRegistrations",
  "campuslyRegistrationDetails",
  "campuslyCertificates",
  "campuslyAttendanceStats",
  "campuslyAttendanceRecords"
]);

function scopedKeyFor(key, user) {
  if (!USER_SCOPED_KEYS.has(key)) return key;
  return user && user.uid ? `${key}:${user.uid}` : key;
}

function loadJson(key, fallback, user = null) {
  try {
    const raw = localStorage.getItem(scopedKeyFor(key, user));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function broadcastSync(key) {
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("campusly-sync");
      ch.postMessage({ key, ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore channel errors
  }
}

function saveJson(key, value, user = null) {
  try {
    localStorage.setItem(scopedKeyFor(key, user), JSON.stringify(value));
    if (!USER_SCOPED_KEYS.has(key)) broadcastSync(key);
  } catch {
    if (key === "campuslyGalleryItems" && Array.isArray(value) && value.length > 6) {
      try {
        localStorage.setItem(scopedKeyFor(key, user), JSON.stringify(value.slice(0, 12)));
        broadcastSync(key);
      } catch {
        // Ignore storage quota overflow cleanly
      }
    }
  }
}

function hydrateGalleryItems(items, eventsList) {
  return (Array.isArray(items) ? items : DEFAULT_GALLERY_ITEMS).map((item) => {
    if (item.eventId) return item;
    const match = eventsList.find((ev) => ev.title === item.title || String(item.title || "").includes(ev.title));
    return {
      ...item,
      eventId: match ? match.id : eventsList[0]?.id,
      teamMember: item.teamMember || "Campusly Team"
    };
  });
}

function deriveUserRecords(uid, eventsList, registrationsList, registrationDetailsMap, registryList, studentId) {
  let changed = false;
  const nextRegistry = [...registryList];

  registrationsList.forEach((id) => {
    const details = registrationDetailsMap[id];
    const ev = eventsList.find((e) => e.id === id);
    if (!ev || !details) return;
    if (nextRegistry.some((r) => r.uid === uid && Number(r.eventId) === Number(ev.id))) return;

    const base = `CP-${String(ev.id).padStart(2, "0")}-${String(studentId).slice(-3)}`;
    let passNo = base;
    let n = 1;
    while (nextRegistry.some((r) => r.passNo === passNo)) passNo = `${base}-${++n}`;

    nextRegistry.push({
      passNo,
      eventId: ev.id,
      uid,
      userId: studentId,
      name: details.name,
      email: details.email,
      college: details.college,
      mode: details.mode,
      teamName: details.teamName || "",
      teamSize: details.teamSize || 0,
      answers: details.answers || null,
      memberList: details.memberList || null,
      registeredAt: new Date().toISOString(),
      attended: false,
      attendedAt: null,
      certificate: null
    });
    changed = true;
  });

  if (changed) localStorage.setItem(PASS_KEY, JSON.stringify(nextRegistry));

  const mine = nextRegistry.filter((r) => r.uid === uid);
  const attended = mine.filter((r) => r.attended).length;
  const certs = mine
    .filter((r) => r.certificate)
    .map((r) => ({
      eventId: r.eventId,
      event: (eventsList.find((e) => e.id === r.eventId) || {}).title || "Event",
      type: r.certificate.type,
      date: r.certificate.date,
      passNo: r.passNo
    }));

  return {
    registry: nextRegistry,
    attendanceStats: { attended, streak: attended },
    certificates: certs
  };
}

export function PortalProvider({ children }) {
  const { user, uid, role, displayName } = useAuth();

  const [theme, setTheme] = useState(() => localStorage.getItem("campuslyTheme") || "dark");
  const [events, setEvents] = useState(() => normalizeEvents(loadJson("campuslyEvents", DEFAULT_EVENTS)));
  const [registrations, setRegistrations] = useState(() => loadJson("campuslyRegistrations", [], user));
  const [registrationDetails, setRegistrationDetails] = useState(() => loadJson("campuslyRegistrationDetails", {}, user));
  const [passRegistry, setPassRegistry] = useState(() => loadJson(PASS_KEY, []));
  const [galleryItems, setGalleryItems] = useState(() => {
    const evs = normalizeEvents(loadJson("campuslyEvents", DEFAULT_EVENTS));
    return hydrateGalleryItems(loadJson("campuslyGalleryItems", DEFAULT_GALLERY_ITEMS), evs);
  });
  const [busBookings, setBusBookings] = useState(() => loadJson("campuslyBusBookings", []));
  const [rides, setRides] = useState(() => loadJson("campuslyRides", []));
  const [notifications, setNotifications] = useState(() => loadJson(`campuslyNotifications:${uid}`, []));
  const [selectedGalleryEventId, setSelectedGalleryEventId] = useState(() => {
    const id = Number(localStorage.getItem("campuslyGalleryEventId") || 0) || null;
    return id;
  });
  const [certTemplates, setCertTemplates] = useState(() => loadJson("campuslyCertTemplates", []));

  const [toast, setToast] = useState({ message: "", visible: false });
  const [modal, setModal] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast({ message, visible: true });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2600);
  }, []);

  const openModal = useCallback((type, payload = {}) => {
    setModal({ type, payload });
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "campuslyEvents" && e.newValue) {
        try {
          const parsed = normalizeEvents(JSON.parse(e.newValue));
          setEvents(parsed);
        } catch {
          // Ignore malformed storage payload.
        }
      }
    };
    window.addEventListener("storage", onStorage);
    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("campusly-events");
      channel.onmessage = (msg) => {
        if (Array.isArray(msg.data)) {
          setEvents(normalizeEvents(msg.data));
        }
      };
    }
    const stopCloud = subscribeToCloudEvents((cloudEvents) => {
      setEvents((prev) => {
        const byId = new Map(prev.map((ev) => [String(ev.id), ev]));
        let changed = false;
        for (const ev of cloudEvents) {
          const key = String(ev.id);
          if (!byId.has(key)) {
            byId.set(key, ev);
            changed = true;
          }
        }
        if (!changed) return prev;
        const merged = normalizeEvents(Array.from(byId.values()));
        saveJson("campuslyEvents", merged);
        return merged;
      });
    });
    return () => {
      window.removeEventListener("storage", onStorage);
      if (channel) channel.close();
      stopCloud();
    };
  }, []);

  useEffect(() => {
    const isDark = theme === "dark";
    document.documentElement.classList.toggle("dark-mode", isDark);
    document.body.classList.toggle("dark-mode", isDark);
    localStorage.setItem("campuslyTheme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      showToast(next === "dark" ? "Dark mode enabled." : "Light mode enabled.");
      return next;
    });
  }, [showToast]);

  const studentId = user?.id || "CLY-2026-042";

  const reloadFromStorage = useCallback(() => {
    const evs = normalizeEvents(loadJson("campuslyEvents", DEFAULT_EVENTS));
    const regs = loadJson("campuslyRegistrations", [], user);
    const dets = loadJson("campuslyRegistrationDetails", {}, user);
    const regList = loadJson(PASS_KEY, []);
    const gal = hydrateGalleryItems(loadJson("campuslyGalleryItems", DEFAULT_GALLERY_ITEMS), evs);
    const derived = deriveUserRecords(uid, evs, regs, dets, regList, studentId);

    setEvents(evs);
    setRegistrations(regs);
    setRegistrationDetails(dets);
    setPassRegistry(derived.registry);
    setGalleryItems(gal);
    setBusBookings(loadJson("campuslyBusBookings", []));
    setRides(loadJson("campuslyRides", []));
    setNotifications(loadJson(`campuslyNotifications:${uid}`, []));
    setCertTemplates(loadJson("campuslyCertTemplates", []));
  }, [user, uid, studentId]);

  useEffect(() => {
    reloadFromStorage();
  }, [reloadFromStorage]);

  useEffect(() => {
    const onCloud = () => reloadFromStorage();
    const onStorage = (e) => {
      if (!e.key) return;
      if (
        e.key.startsWith("campuslyNotifications") ||
        [
          "campuslyRides",
          "campuslyBusBookings",
          "campuslyPassRegistry",
          "campuslyEvents",
          "campuslyGalleryItems",
          "campuslyCertTemplates"
        ].includes(e.key)
      ) {
        reloadFromStorage();
      }
    };
    let channel = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("campusly-sync");
        channel.onmessage = () => reloadFromStorage();
      }
    } catch {
      channel = null;
    }
    window.addEventListener("campusly:cloud", onCloud);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("campusly:cloud", onCloud);
      window.removeEventListener("storage", onStorage);
      try {
        channel?.close();
      } catch {
        // ignore close errors
      }
    };
  }, [reloadFromStorage]);

  const isOwnEvent = useCallback((event) => !!event?.createdBy && event.createdBy === uid, [uid]);

  const visibleEvents = useMemo(() => {
    if (role === "organiser") {
      return [...events.filter(isOwnEvent), ...events.filter((e) => !isOwnEvent(e))];
    }
    return events;
  }, [events, role, isOwnEvent]);

  const galleryEvents = useMemo(() => {
    if (role === "organiser") {
      const own = events.filter(isOwnEvent);
      const others = events.filter((e) => !isOwnEvent(e));
      return [...own, ...others];
    }
    const postedIds = new Set(
      galleryItems.filter((item) => !item.demo).map((item) => Number(item.eventId))
    );
    return events.filter((e) => registrations.includes(e.id) || postedIds.has(Number(e.id)));
  }, [events, role, isOwnEvent, registrations, galleryItems]);

  const derivedStats = useMemo(() => {
    const mine = passRegistry.filter((r) => r.uid === uid);
    const attended = mine.filter((r) => r.attended).length;
    const certificates = mine
      .filter((r) => r.certificate)
      .map((r) => ({
        eventId: r.eventId,
        event: (events.find((e) => e.id === r.eventId) || {}).title || "Event",
        type: r.certificate.type,
        date: r.certificate.date,
        templateId: r.certificate.templateId,
        templateName: r.certificate.templateName,
        templateUrl: r.certificate.templateUrl,
        passNo: r.passNo
      }));
    return {
      attendanceStats: { attended, streak: attended },
      certificates
    };
  }, [passRegistry, uid, events]);

  const medal = useMemo(
    () => getMedalForRole(role, derivedStats.attendanceStats.attended),
    [role, derivedStats.attendanceStats.attended]
  );

  const pushNotification = useCallback(
    (targetUid, mode, title, text) => {
      if (!targetUid) return;
      const key = `campuslyNotifications:${targetUid}`;
      let list = [];
      try {
        list = JSON.parse(localStorage.getItem(key) || "[]");
      } catch {
        list = [];
      }
      const next = [
        {
          id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mode,
          title,
          text,
          time: new Date().toISOString(),
          read: false
        },
        ...list
      ].slice(0, 40);
      localStorage.setItem(key, JSON.stringify(next));
      if (targetUid === uid) setNotifications(next);
    },
    [uid]
  );

  const myNotifications = useMemo(
    () => notifications.filter((n) => n.mode === role),
    [notifications, role]
  );

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.mode === role ? { ...n, read: true } : n));
      localStorage.setItem(`campuslyNotifications:${uid}`, JSON.stringify(next));
      return next;
    });
  }, [role, uid]);

  const clearNotifications = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.filter((n) => n.mode !== role);
      localStorage.setItem(`campuslyNotifications:${uid}`, JSON.stringify(next));
      return next;
    });
  }, [role, uid]);

  const passNoFor = useCallback(
    (eventId) => {
      const rec = passRegistry.find((r) => r.uid === uid && Number(r.eventId) === Number(eventId));
      return rec ? rec.passNo : "";
    },
    [passRegistry, uid]
  );

  const eventRegistry = useCallback(
    (eventId) => passRegistry.filter((r) => Number(r.eventId) === Number(eventId)),
    [passRegistry]
  );

  const registerForEvent = useCallback(
    (eventId, data) => {
      const event = events.find((e) => e.id === eventId);
      if (!event || registrations.includes(eventId)) return false;
      if (isOwnEvent(event)) {
        showToast("You created this event, so you can't register for it.");
        return false;
      }
      if (event.registered >= event.seats) {
        showToast("This event is currently full.");
        return false;
      }

      const nextDetails = { ...registrationDetails, [eventId]: data };
      const nextRegs = [...registrations, eventId];
      const nextEvents = events.map((e) => (e.id === eventId ? { ...e, registered: e.registered + 1 } : e));

      saveJson("campuslyRegistrationDetails", nextDetails, user);
      saveJson("campuslyRegistrations", nextRegs, user);
      saveJson("campuslyEvents", nextEvents);

      const currentReg = [...passRegistry];
      if (!currentReg.some((r) => r.uid === uid && r.eventId === event.id)) {
        const base = `CP-${String(event.id).padStart(2, "0")}-${String(studentId).slice(-3)}`;
        let passNo = base;
        let n = 1;
        while (currentReg.some((r) => r.passNo === passNo)) passNo = `${base}-${++n}`;
        currentReg.push({
          passNo,
          eventId: event.id,
          uid,
          userId: studentId,
          name: data.name,
          email: data.email,
          college: data.college,
          mode: data.mode,
          teamName: data.teamName || "",
          teamSize: data.teamSize || 0,
          answers: data.answers || null,
          memberList: data.memberList || null,
          registeredAt: new Date().toISOString(),
          attended: false,
          attendedAt: null,
          certificate: null
        });
        localStorage.setItem(PASS_KEY, JSON.stringify(currentReg));
      }

      setRegistrationDetails(nextDetails);
      setRegistrations(nextRegs);
      setEvents(nextEvents);
      setPassRegistry(currentReg);

      pushNotification(uid, "attendee", "Registration confirmed", `Your pass for ${event.title} is in your Passbook.`);
      if (event.createdBy) {
        pushNotification(event.createdBy, "organiser", "New registration", `${data.name} registered for ${event.title}.`);
      }
      showToast("Registration submitted successfully.");
      return true;
    },
    [events, registrations, isOwnEvent, registrationDetails, user, passRegistry, uid, studentId, pushNotification, showToast]
  );

  const cancelRegistration = useCallback(
    (eventId) => {
      if (!registrations.includes(eventId)) return;
      const event = events.find((e) => e.id === eventId);
      const nextRegs = registrations.filter((id) => id !== eventId);
      const nextEvents = events.map((e) =>
        e.id === eventId && e.registered > 0 ? { ...e, registered: e.registered - 1 } : e
      );
      const nextRegList = passRegistry.filter((r) => !(r.uid === uid && r.eventId === eventId));

      saveJson("campuslyRegistrations", nextRegs, user);
      saveJson("campuslyEvents", nextEvents);
      localStorage.setItem(PASS_KEY, JSON.stringify(nextRegList));

      setRegistrations(nextRegs);
      setEvents(nextEvents);
      setPassRegistry(nextRegList);

      if (event?.createdBy) {
        pushNotification(
          event.createdBy,
          "organiser",
          "Registration cancelled",
          `${displayName || "A participant"} cancelled their registration for ${event.title}.`
        );
      }
      showToast("Registration cancelled.");
    },
    [registrations, events, passRegistry, uid, user, pushNotification, displayName, showToast]
  );

  const publishEvent = useCallback(
    (formInput) => {
      const coverMap = {
        Technical: "cover-tech",
        Cultural: "cover-culture",
        Sports: "cover-sports",
        Academic: "cover-academic",
        Art: "cover-art",
        Music: "cover-music"
      };
      const pickedDate = parseEventDate(formInput.date);
      if (!pickedDate) {
        showToast("Please choose a valid event date.");
        return false;
      }
      if (pickedDate < startOfToday()) {
        showToast("Event date can't be in the past. Choose today or a later date.");
        return false;
      }

      const mode = formInput.registrationMode;
      let range = { min: 2, max: 4 };
      if (mode === "team") {
        const raw = String(formInput.teamRange || "").trim();
        const pair = raw.match(/^(\d+)\s*(?:-|–|—|to)\s*(\d+)$/i);
        const single = raw.match(/^(\d+)$/);
        if (pair) range = { min: Number(pair[1]), max: Number(pair[2]) };
        else if (single) range = { min: Number(single[1]), max: Number(single[1]) };
        else {
          showToast("Enter the team size as a range like 2-4.");
          return false;
        }
        if (range.min < 1 || range.min > range.max) {
          showToast("Team size range is invalid. Use a range like 2-4.");
          return false;
        }
      }

      const newEvent = {
        id: Date.now(),
        title: formInput.title.trim(),
        category: formInput.category,
        date: formatEventDate(pickedDate),
        dateISO: toISODate(pickedDate),
        time: formInput.time.trim(),
        venue: formInput.venue.trim(),
        seats: Number(formInput.seats),
        registered: 0,
        registrationMode: mode,
        ...(mode === "team" ? { teamMin: range.min, teamMax: range.max } : {}),
        formFields: sanitizeFields(formInput.formFields, mode),
        description: formInput.description.trim(),
        cover: coverMap[formInput.category] || "cover-tech",
        organiser: displayName || "Campusly Organizer",
        createdBy: uid,
        image: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1000&q=80"
      };

      setEvents((prev) => {
        const nextEvents = [newEvent, ...prev];
        saveJson("campuslyEvents", nextEvents);
        if (typeof BroadcastChannel !== "undefined") {
          const ch = new BroadcastChannel("campusly-events");
          ch.postMessage(nextEvents);
          ch.close();
        }
        return nextEvents;
      });
      syncEventToCloud(newEvent);
      pushNotification(uid, "organiser", "Event published", `${newEvent.title} is now live for registrations.`);
      showToast("Event published successfully.");
      return true;
    },
    [displayName, uid, pushNotification, showToast]
  );

  const updateEventForm = useCallback(
    (eventId, formFields) => {
      setEvents((prev) => {
        const nextEvents = prev.map((ev) =>
          ev.id === eventId ? { ...ev, formFields: sanitizeFields(formFields, ev.registrationMode || "individual") } : ev
        );
        saveJson("campuslyEvents", nextEvents);
        return nextEvents;
      });
      showToast("Registration form updated.");
    },
    [showToast]
  );

  const setAttendance = useCallback(
    (passNo, present) => {
      const target = passRegistry.find((r) => r.passNo === passNo);
      if (!target) return null;
      const ev = events.find((e) => e.id === target.eventId);
      if (present && !eventHasStarted(ev)) return null;

      const nextList = passRegistry.map((r) =>
        r.passNo === passNo
          ? { ...r, attended: present, attendedAt: present ? new Date().toISOString() : null }
          : r
      );
      localStorage.setItem(PASS_KEY, JSON.stringify(nextList));
      setPassRegistry(nextList);

      if (present) {
        pushNotification(
          target.uid,
          "attendee",
          "Attendance marked",
          `You were checked in to ${ev ? ev.title : "an event"}.`
        );
      }
      return nextList.find((r) => r.passNo === passNo);
    },
    [passRegistry, events, pushNotification]
  );

  const markAllAttendance = useCallback(
    (eventId) => {
      const ev = events.find((e) => e.id === eventId);
      if (!ev || !isOwnEvent(ev)) return;
      if (!eventHasStarted(ev)) {
        showToast(`Attendance opens on ${ev.date}.`);
        return;
      }
      const nextList = passRegistry.map((r) => {
        if (Number(r.eventId) === Number(eventId) && !r.attended) {
          pushNotification(r.uid, "attendee", "Attendance marked", `You were checked in to ${ev.title}.`);
          return { ...r, attended: true, attendedAt: new Date().toISOString() };
        }
        return r;
      });
      localStorage.setItem(PASS_KEY, JSON.stringify(nextList));
      setPassRegistry(nextList);
      showToast("Everyone is marked present.");
    },
    [events, isOwnEvent, passRegistry, pushNotification, showToast]
  );

  const issueCertificate = useCallback(
    (passNo, type, template = null) => {
      const target = passRegistry.find((r) => r.passNo === passNo);
      if (!target || !target.attended) return false;
      const ev = events.find((e) => e.id === target.eventId);
      if (!eventHasStarted(ev)) return false;

      const cert = {
        type,
        date: new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }),
        ...(template
          ? {
              templateId: template.id || "custom",
              templateName: template.name || "Custom Template",
              ...(template.dataUrl ? { templateUrl: template.dataUrl } : {})
            }
          : {})
      };
      const nextList = passRegistry.map((r) => (r.passNo === passNo ? { ...r, certificate: cert } : r));
      localStorage.setItem(PASS_KEY, JSON.stringify(nextList));
      setPassRegistry(nextList);
      pushNotification(
        target.uid,
        "attendee",
        "Certificate issued",
        `Your ${type.toLowerCase()} certificate for ${ev ? ev.title : "an event"} is ready.`
      );
      return true;
    },
    [passRegistry, events, pushNotification]
  );

  const issueAllCertificates = useCallback(
    (eventId, type, template = null) => {
      const ev = events.find((e) => e.id === eventId);
      if (!ev || !isOwnEvent(ev)) return;
      if (!eventHasStarted(ev)) {
        showToast(`Certificates open on ${ev.date}.`);
        return;
      }
      const dateStr = new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
      const tplPatch = template
        ? {
            templateId: template.id || "custom",
            templateName: template.name || "Custom Template",
            ...(template.dataUrl ? { templateUrl: template.dataUrl } : {})
          }
        : {};
      const nextList = passRegistry.map((r) => {
        if (Number(r.eventId) === Number(eventId) && r.attended && !r.certificate) {
          pushNotification(
            r.uid,
            "attendee",
            "Certificate issued",
            `Your ${type.toLowerCase()} certificate for ${ev.title} is ready.`
          );
          return { ...r, certificate: { type, date: dateStr, ...tplPatch } };
        }
        return r;
      });
      localStorage.setItem(PASS_KEY, JSON.stringify(nextList));
      setPassRegistry(nextList);
      showToast("Certificates issued.");
    },
    [events, isOwnEvent, passRegistry, pushNotification, showToast]
  );

  const addCertTemplate = useCallback(
    (tpl) => {
      const item = {
        id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: String(tpl.name || "Uploaded Template").trim().slice(0, 60),
        dataUrl: tpl.dataUrl,
        createdAt: new Date().toISOString()
      };
      const next = [item, ...certTemplates].slice(0, 12);
      saveJson("campuslyCertTemplates", next);
      setCertTemplates(next);
      showToast(`Template "${item.name}" uploaded.`);
      return item;
    },
    [certTemplates, showToast]
  );

  const deleteCertTemplate = useCallback(
    (id) => {
      const next = certTemplates.filter((t) => t.id !== id);
      saveJson("campuslyCertTemplates", next);
      setCertTemplates(next);
      showToast("Certificate template removed.");
    },
    [certTemplates, showToast]
  );

  const updateRegistrationRecord = useCallback(
    (passNo, patch) => {
      const nextList = passRegistry.map((r) => {
        if (r.passNo !== passNo) return r;
        const nextRec = { ...r, ...patch };
        if (patch.attended === true && !r.attendedAt) {
          nextRec.attendedAt = new Date().toISOString();
        } else if (patch.attended === false) {
          nextRec.attendedAt = null;
        }
        return nextRec;
      });
      localStorage.setItem(PASS_KEY, JSON.stringify(nextList));
      setPassRegistry(nextList);
    },
    [passRegistry]
  );

  const processScan = useCallback(
    (raw) => {
      const value = String(raw).trim().replace(/^CAMPUSLY:/i, "").trim().toUpperCase();
      if (!value) {
        showToast("Enter or scan a pass ID first.");
        return null;
      }
      const entry = passRegistry.find((r) => r.passNo.toUpperCase() === value);
      const event = entry && events.find((e) => e.id === entry.eventId);
      const canScan = event && (isOwnEvent(event) || !event.createdBy);

      let result;
      if (!entry || !event) {
        result = { valid: false, message: "No registration matches this pass ID." };
      } else if (!canScan) {
        result = { valid: false, message: `This pass is for "${event.title}", which another organizer created.` };
      } else if (!eventHasStarted(event)) {
        result = { valid: false, message: `Attendance for "${event.title}" opens on ${event.date}.` };
      } else {
        const already = entry.attended;
        if (!already) setAttendance(entry.passNo, true);
        result = { valid: true, already, event, userName: entry.name, passNo: entry.passNo };
      }
      showToast(result.valid ? (result.already ? "Pass already checked in." : "Attendance marked.") : "Pass not accepted.");
      return result;
    },
    [passRegistry, events, isOwnEvent, setAttendance, showToast]
  );

  /* ---------- Transport helpers ---------- */
  const myTransport = useCallback(
    (eventId) => {
      const id = Number(eventId);
      const evRides = rides.filter((r) => r.eventId === id);
      const bus = busBookings.some((b) => b.uid === uid && b.eventId === id);
      const offer = evRides.some((r) => r.uid === uid);
      const req = evRides.some((r) => r.requests.some((q) => q.uid === uid && q.status !== "declined"));
      return { bus, offer, req, carpool: offer || req, any: bus || offer || req };
    },
    [rides, busBookings, uid]
  );

  const seatsLeftBus = useCallback(
    (eventId, routeId) => {
      const route = BUS_ROUTES.find((r) => r.id === routeId);
      if (!route) return 0;
      return route.capacity - busBookings.filter((b) => b.eventId === Number(eventId) && b.routeId === routeId).length;
    },
    [busBookings]
  );

  const bookBusSeat = useCallback(
    ({ eventId, routeId, name, phone }) => {
      if (myTransport(eventId).any) {
        showToast("Transport is already arranged for this event.");
        return { error: "already" };
      }
      if (seatsLeftBus(eventId, routeId) < 1) {
        return { error: "full" };
      }
      const id = `BUS-${Date.now().toString().slice(-6)}`;
      const next = [
        ...busBookings,
        { id, uid, eventId, routeId, name, phone, createdAt: new Date().toISOString() }
      ];
      saveJson("campuslyBusBookings", next);
      setBusBookings(next);
      const rt = BUS_ROUTES.find((r) => r.id === routeId);
      const evTitle = (events.find((e) => e.id === Number(eventId)) || {}).title || "Event";
      pushNotification(uid, "attendee", "Bus seat reserved", `${rt.name} at ${rt.time} for ${evTitle}.`);
      return { id, route: rt, eventTitle: evTitle };
    },
    [myTransport, seatsLeftBus, busBookings, uid, events, pushNotification, showToast]
  );

  const cancelBusBooking = useCallback(
    (bookingId) => {
      const next = busBookings.filter((b) => b.id !== bookingId);
      saveJson("campuslyBusBookings", next);
      setBusBookings(next);
      showToast("Bus reservation cancelled.");
    },
    [busBookings, showToast]
  );

  const publishRideOffer = useCallback(
    ({ eventId, from, time, seats, fare, name, phone, vehicle }) => {
      const id = `RIDE-${Date.now().toString().slice(-6)}`;
      const next = [
        { id, uid, driverName: name, phone, vehicle, eventId, from, time, seats, fare, requests: [] },
        ...rides
      ];
      saveJson("campuslyRides", next);
      setRides(next);
      const evTitle = (events.find((e) => e.id === Number(eventId)) || {}).title || "Event";
      pushNotification(uid, "attendee", "Ride published", `Your ride to ${evTitle} is open for requests.`);
      return { id, eventTitle: evTitle };
    },
    [rides, uid, events, pushNotification]
  );

  const requestRideSeat = useCallback(
    ({ rideId, name, phone, note }) => {
      const ride = rides.find((r) => r.id === rideId);
      const seatsLeft = ride ? ride.seats - ride.requests.filter((q) => q.status === "accepted").length : 0;
      if (!ride || seatsLeft < 1 || myTransport(ride.eventId).any) {
        showToast("This ride is no longer available to you.");
        return null;
      }
      const next = rides.map((r) => {
        if (r.id !== rideId) return r;
        if (r.requests.some((q) => q.uid === uid)) return r;
        return { ...r, requests: [...r.requests, { uid, name, phone, note, status: "pending" }] };
      });
      saveJson("campuslyRides", next);
      setRides(next);
      const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";
      pushNotification(ride.uid, "attendee", "New ride request", `${name} asked for a seat to ${evTitle}.`);
      return ride;
    },
    [rides, myTransport, uid, events, pushNotification, showToast]
  );

  const answerRideRequest = useCallback(
    (rideId, requesterUid, accept) => {
      const ride = rides.find((r) => r.id === rideId);
      const req = ride?.requests.find((q) => q.uid === requesterUid);
      if (!req || req.status !== "pending") return;
      const seatsLeft = ride.seats - ride.requests.filter((q) => q.status === "accepted").length;
      if (accept && seatsLeft < 1) {
        showToast("No seats left.");
        return;
      }
      const next = rides.map((r) =>
        r.id !== rideId
          ? r
          : {
              ...r,
              requests: r.requests.map((q) =>
                q.uid === requesterUid ? { ...q, status: accept ? "accepted" : "declined" } : q
              )
            }
      );
      saveJson("campuslyRides", next);
      setRides(next);
      const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";
      pushNotification(
        requesterUid,
        "attendee",
        accept ? "Ride request accepted" : "Ride request declined",
        `${ride.driverName} ${accept ? "accepted" : "declined"} your request for ${evTitle}.`
      );
    },
    [rides, events, pushNotification, showToast]
  );

  const cancelRideRequest = useCallback(
    (rideId) => {
      const next = rides.map((r) =>
        r.id === rideId ? { ...r, requests: r.requests.filter((q) => q.uid !== uid) } : r
      );
      saveJson("campuslyRides", next);
      setRides(next);
      showToast("Ride request cancelled.");
    },
    [rides, uid, showToast]
  );

  const cancelRideOffer = useCallback(
    (rideId) => {
      const ride = rides.find((r) => r.id === rideId);
      if (!ride) return;
      const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";
      ride.requests
        .filter((q) => q.status !== "declined")
        .forEach((q) => {
          pushNotification(q.uid, "attendee", "Ride cancelled", `${ride.driverName} cancelled the ride to ${evTitle}.`);
        });
      const next = rides.filter((r) => r.id !== rideId);
      saveJson("campuslyRides", next);
      setRides(next);
      showToast("Ride cancelled.");
    },
    [rides, events, pushNotification, showToast]
  );

  /* ---------- Gallery helpers ---------- */
  const selectGalleryEvent = useCallback((eventId) => {
    if (eventId) {
      localStorage.setItem("campuslyGalleryEventId", String(eventId));
      setSelectedGalleryEventId(Number(eventId));
    } else {
      localStorage.removeItem("campuslyGalleryEventId");
      setSelectedGalleryEventId(null);
    }
  }, []);

  const addGalleryPhotos = useCallback(
    (newItems, customToast) => {
      setGalleryItems((prev) => {
        const next = [...newItems, ...prev].slice(0, 60);
        saveJson("campuslyGalleryItems", next);
        return next;
      });
      showToast(customToast || "Photo added to this event album.");
    },
    [showToast]
  );

  const postEventPoster = useCallback(
    ({ eventId, dataUrl, title, caption, setAsCover = false, posterStyle = null }) => {
      const idNum = Number(eventId);
      const ev = events.find((e) => e.id === idNum);
      if (!ev || !dataUrl) return;

      const posterItem = {
        id: `poster-${Date.now()}`,
        eventId: idNum,
        src: dataUrl,
        title: title || `${ev.title} — Official Poster`,
        caption: caption || `${ev.date} · ${ev.venue}`,
        teamMember: displayName || ev.organiser || "Organizer",
        uid,
        isPoster: true,
        ...(posterStyle ? { posterStyle } : {}),
        demo: false
      };
      setGalleryItems((prev) => {
        const nextGallery = [posterItem, ...prev].slice(0, 60);
        saveJson("campuslyGalleryItems", nextGallery);
        return nextGallery;
      });

      if (setAsCover || posterStyle) {
        setEvents((prev) => {
          const nextEvents = prev.map((e) =>
            e.id === idNum
              ? {
                  ...e,
                  ...(setAsCover ? { image: dataUrl } : {}),
                  ...(posterStyle ? { posterStyle } : {})
                }
              : e
          );
          saveJson("campuslyEvents", nextEvents);
          return nextEvents;
        });
      }

      showToast(setAsCover ? "Event poster posted to gallery and set as event cover." : "Event poster posted to gallery.");
    },
    [events, displayName, uid, showToast]
  );

  const deleteGalleryPhoto = useCallback(
    (id) => {
      setGalleryItems((prev) => {
        const next = prev.filter((g) => g.id !== id);
        saveJson("campuslyGalleryItems", next);
        return next;
      });
      showToast("Photo deleted.");
    },
    [showToast]
  );

  const value = useMemo(
    () => ({
      theme,
      toggleTheme,
      events,
      visibleEvents,
      registrations,
      registrationDetails,
      passRegistry,
      attendanceStats: derivedStats.attendanceStats,
      certificates: derivedStats.certificates,
      medal,
      galleryItems,
      galleryEvents,
      selectedGalleryEventId,
      selectGalleryEvent,
      addGalleryPhotos,
      postEventPoster,
      deleteGalleryPhoto,
      certTemplates,
      addCertTemplate,
      deleteCertTemplate,
      updateRegistrationRecord,
      busBookings,
      rides,
      myTransport,
      seatsLeftBus,
      bookBusSeat,
      cancelBusBooking,
      publishRideOffer,
      requestRideSeat,
      answerRideRequest,
      cancelRideRequest,
      cancelRideOffer,
      notifications,
      myNotifications,
      pushNotification,
      markNotificationsRead,
      clearNotifications,
      isOwnEvent,
      passNoFor,
      eventRegistry,
      registerForEvent,
      cancelRegistration,
      publishEvent,
      updateEventForm,
      setAttendance,
      markAllAttendance,
      issueCertificate,
      issueAllCertificates,
      processScan,
      toast,
      showToast,
      modal,
      openModal,
      closeModal
    }),
    [
      theme,
      toggleTheme,
      events,
      visibleEvents,
      registrations,
      registrationDetails,
      passRegistry,
      derivedStats,
      medal,
      galleryItems,
      galleryEvents,
      selectedGalleryEventId,
      selectGalleryEvent,
      addGalleryPhotos,
      postEventPoster,
      deleteGalleryPhoto,
      certTemplates,
      addCertTemplate,
      deleteCertTemplate,
      updateRegistrationRecord,
      busBookings,
      rides,
      myTransport,
      seatsLeftBus,
      bookBusSeat,
      cancelBusBooking,
      publishRideOffer,
      requestRideSeat,
      answerRideRequest,
      cancelRideRequest,
      cancelRideOffer,
      notifications,
      myNotifications,
      pushNotification,
      markNotificationsRead,
      clearNotifications,
      isOwnEvent,
      passNoFor,
      eventRegistry,
      registerForEvent,
      cancelRegistration,
      publishEvent,
      updateEventForm,
      setAttendance,
      markAllAttendance,
      issueCertificate,
      issueAllCertificates,
      processScan,
      toast,
      showToast,
      modal,
      openModal,
      closeModal
    ]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider");
  return ctx;
}
