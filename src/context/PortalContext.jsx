import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  BUS_ROUTES,
  DEFAULT_EVENTS,
  DEFAULT_GALLERY_ITEMS,
  normalizeEvents,
  sanitizeFields
} from "../data/defaults";
import { buildAchievements, getMedalForRole, levelInfo } from "../utils/achievements";
import { eventHasStarted, formatEventDate, parseEventDate, startOfToday, toISODate } from "../utils/dates";
import { formatFirestoreError, isFirebaseEnabled } from "../services/firebaseClient";
import {
  mergeEventsWithDefaults,
  saveEventToFirestore,
  subscribeToEvents,
  updateEventInFirestore
} from "../services/eventService";
import {
  cancelRegistrationInFirestore,
  createRegistrationInFirestore,
  deleteBusBookingInFirestore,
  deleteCarpoolInFirestore,
  deleteCertTemplateInFirestore,
  deleteGalleryItemInFirestore,
  deleteNotificationsInFirestore,
  deleteRideRequestInFirestore,
  markNotificationsReadInFirestore,
  migrateLegacyLocalDataToFirestore,
  saveAchievementsInFirestore,
  saveAttendanceBatchInFirestore,
  saveBusBookingInFirestore,
  saveCarpoolInFirestore,
  saveCertificatesBatchInFirestore,
  saveCertTemplateInFirestore,
  saveGalleryItemsInFirestore,
  saveNotificationInFirestore,
  saveRideRequestInFirestore,
  setFavouriteInFirestore,
  subscribeAchievements,
  subscribeBusBookings,
  subscribeCarpoolsAndRequests,
  subscribeCertTemplates,
  subscribeFavourites,
  subscribeGallery,
  subscribeNotifications,
  subscribeUserPortalRecords,
  updateRegistrationRecordInFirestore,
  updateRideRequestStatusInFirestore
} from "../services/firestoreSyncService";
import { useAuth } from "./AuthContext";

const PortalContext = createContext(null);

/* Local fallback helpers used ONLY when Firebase is not configured (local mode). */
const PASS_KEY = "campuslyPassRegistry";
const USER_SCOPED_KEYS = new Set([
  "campuslyRegistrations",
  "campuslyRegistrationDetails",
  "campuslyFavourites"
]);

function scopedKeyFor(key, user) {
  if (!USER_SCOPED_KEYS.has(key)) return key;
  return user && user.uid ? `${key}:${user.uid}` : key;
}

function loadLocalJson(key, fallback, user = null) {
  if (isFirebaseEnabled) return fallback;
  try {
    const raw = localStorage.getItem(scopedKeyFor(key, user));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function broadcastLocalSync(key) {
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

function saveLocalJson(key, value, user = null) {
  if (isFirebaseEnabled) return;
  try {
    localStorage.setItem(scopedKeyFor(key, user), JSON.stringify(value));
    if (!USER_SCOPED_KEYS.has(key)) broadcastLocalSync(key);
  } catch {
    // Ignore storage quota overflow cleanly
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

export function PortalProvider({ children }) {
  const { user, uid, role, canOrganise: accountCanOrganise, displayName, firebaseReady } = useAuth();

  /* UI-only preferences stay in localStorage */
  const [theme, setTheme] = useState(() => localStorage.getItem("campuslyTheme") || "dark");
  const [selectedGalleryEventId, setSelectedGalleryEventId] = useState(() => {
    const id = Number(localStorage.getItem("campuslyGalleryEventId") || 0) || null;
    return id;
  });

  /* Dynamic & shared domain state (backed by Firestore when Firebase is enabled) */
  const [events, setEvents] = useState(() => normalizeEvents(loadLocalJson("campuslyEvents", DEFAULT_EVENTS)));
  const [registrations, setRegistrations] = useState(() => loadLocalJson("campuslyRegistrations", [], user));
  const [registrationDetails, setRegistrationDetails] = useState(() => loadLocalJson("campuslyRegistrationDetails", {}, user));
  const [passRegistry, setPassRegistry] = useState(() => loadLocalJson(PASS_KEY, []));
  const [galleryItems, setGalleryItems] = useState(() => {
    const evs = normalizeEvents(loadLocalJson("campuslyEvents", DEFAULT_EVENTS));
    return hydrateGalleryItems(loadLocalJson("campuslyGalleryItems", DEFAULT_GALLERY_ITEMS), evs);
  });
  const [busBookings, setBusBookings] = useState(() => loadLocalJson("campuslyBusBookings", []));
  const [rides, setRides] = useState(() => loadLocalJson("campuslyRides", []));
  const [notifications, setNotifications] = useState(() => loadLocalJson(`campuslyNotifications:${uid}`, []));
  const [certTemplates, setCertTemplates] = useState(() => loadLocalJson("campuslyCertTemplates", []));
  const [favourites, setFavourites] = useState(() => loadLocalJson("campuslyFavourites", [], user));
  const [achievementsDoc, setAchievementsDoc] = useState(null);

  const [toast, setToast] = useState({ message: "", visible: false });
  const [modal, setModal] = useState(null);
  const toastTimerRef = useRef(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const lastAchievementSigRef = useRef("");

  const showToast = useCallback((message, duration = 2600) => {
    setToast({ message, visible: true });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, duration);
  }, []);

  const openModal = useCallback((type, payload = {}) => {
    setModal({ type, payload });
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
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

  /* Local-only fallback sync when Firebase is disabled */
  const reloadLocalFallback = useCallback(() => {
    if (isFirebaseEnabled) return;
    const evs = normalizeEvents(loadLocalJson("campuslyEvents", DEFAULT_EVENTS));
    setEvents(evs);
    setRegistrations(loadLocalJson("campuslyRegistrations", [], user));
    setRegistrationDetails(loadLocalJson("campuslyRegistrationDetails", {}, user));
    setPassRegistry(loadLocalJson(PASS_KEY, []));
    setGalleryItems(hydrateGalleryItems(loadLocalJson("campuslyGalleryItems", DEFAULT_GALLERY_ITEMS), evs));
    setBusBookings(loadLocalJson("campuslyBusBookings", []));
    setRides(loadLocalJson("campuslyRides", []));
    setNotifications(loadLocalJson(`campuslyNotifications:${uid}`, []));
    setCertTemplates(loadLocalJson("campuslyCertTemplates", []));
    setFavourites(loadLocalJson("campuslyFavourites", [], user));
  }, [user, uid]);

  useEffect(() => {
    if (isFirebaseEnabled) return undefined;
    reloadLocalFallback();
    const onStorage = (e) => {
      if (e.key) reloadLocalFallback();
    };
    let channel = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel("campusly-sync");
        channel.onmessage = () => reloadLocalFallback();
      }
    } catch {
      channel = null;
    }
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      try {
        channel?.close();
      } catch {
        // ignore close errors
      }
    };
  }, [reloadLocalFallback]);

  /* Firestore real-time subscription for `events` (works for visitors + signed-in users) */
  useEffect(() => {
    if (!isFirebaseEnabled) return undefined;
    const unsubscribe = subscribeToEvents(
      (mergedEvents) => {
        setEvents(mergedEvents);
      },
      (err) => {
        if (err?.code === "permission-denied" && (!user || uid === "guest")) {
          console.warn("[Campusly] Public read of Firestore events denied; will retry after sign-in.");
          return;
        }
        showToast(formatFirestoreError(err, "load events from Firestore"), 4800);
      }
    );
    return unsubscribe;
  }, [uid, user, firebaseReady, showToast]);

  /* Firestore real-time subscriptions + idempotent legacy migration for signed-in users */
  useEffect(() => {
    if (!isFirebaseEnabled) return undefined;
    if (!firebaseReady || !user || !uid || uid === "guest") {
      if (!user || uid === "guest") {
        setRegistrations([]);
        setRegistrationDetails({});
        setPassRegistry([]);
        setGalleryItems(hydrateGalleryItems(DEFAULT_GALLERY_ITEMS, DEFAULT_EVENTS));
        setBusBookings([]);
        setRides([]);
        setNotifications([]);
        setCertTemplates([]);
        setFavourites([]);
        setAchievementsDoc(null);
        lastAchievementSigRef.current = "";
      }
      return undefined;
    }

    let active = true;
    const handleSnapError = (label) => (err) => {
      if (!active) return;
      if (err?.code === "permission-denied") {
        showToast(
          `Firestore permission denied reading ${label}. Publish the updated firestore.rules.`,
          5000
        );
      }
    };

    migrateLegacyLocalDataToFirestore(uid, user);

    const canOrganise = accountCanOrganise;
    const unsubs = [
      subscribeUserPortalRecords(
        uid,
        canOrganise,
        ({ registrations: nextRegs, registrationDetails: nextDetails, passRegistry: nextPasses }) => {
          if (!active) return;
          setRegistrations(nextRegs);
          setRegistrationDetails(nextDetails);
          setPassRegistry(nextPasses);
        },
        handleSnapError("registrations & passes")
      ),
      subscribeCertTemplates(uid, (docs) => active && setCertTemplates(docs), handleSnapError("certificate templates")),
      subscribeBusBookings(uid, (docs) => active && setBusBookings(docs), handleSnapError("bus bookings")),
      subscribeCarpoolsAndRequests(uid, (docs) => active && setRides(docs), handleSnapError("carpools")),
      subscribeGallery(uid, (docs) => active && setGalleryItems(hydrateGalleryItems(docs, eventsRef.current)), handleSnapError("gallery")),
      subscribeFavourites(uid, (docs) => active && setFavourites(docs), handleSnapError("favourites")),
      subscribeNotifications(uid, (docs) => active && setNotifications(docs), handleSnapError("notifications")),
      subscribeAchievements(uid, (doc) => active && setAchievementsDoc(doc), handleSnapError("achievements"))
    ];

    return () => {
      active = false;
      unsubs.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // ignore
        }
      });
    };
  }, [uid, user, role, accountCanOrganise, showToast]);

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

  /* Persist user achievements & milestone progress to Firestore `achievements/{uid}` */
  useEffect(() => {
    if (!isFirebaseEnabled || !firebaseReady || !user || !uid || uid === "guest") return;
    const mine = events.filter(isOwnEvent);
    const regsIn = mine.flatMap((e) => passRegistry.filter((r) => Number(r.eventId) === Number(e.id)));
    const attendedCount = derivedStats.attendanceStats.attended;
    const myPhotos = galleryItems.filter((i) => !i.demo && galleryEvents.some((e) => e.id === Number(i.eventId))).length;

    const achievementInput = {
      attended: attendedCount,
      registered: registrations.length,
      teamRegs: registrations.filter((id) => (registrationDetails[id] || {}).mode === "team").length,
      categories: new Set(events.filter((e) => registrations.includes(e.id)).map((e) => e.category)).size,
      certs: derivedStats.certificates.length,
      photos: myPhotos,
      created: mine.length,
      regs: regsIn.length,
      checkedIn: regsIn.filter((r) => r.attended).length,
      certsIssued: regsIn.filter((r) => r.certificate).length
    };

    const attendeeBadges = buildAchievements(false, achievementInput);
    const organiserBadges = buildAchievements(true, achievementInput);
    const lvl = levelInfo(attendedCount);
    const myPasses = passRegistry.filter((r) => r.uid === uid);
    const latestAttendancePassNo = myPasses.find((r) => r.attended)?.passNo || null;
    const latestCertificatePassNo = myPasses.find((r) => r.certificate)?.passNo || null;
    const isRealOrganiser = accountCanOrganise;
    const payload = {
      activeRole: role,
      medal: medal.name,
      attendeeLevel: lvl.current.slug,
      attendedCount,
      streak: derivedStats.attendanceStats.streak,
      registeredCount: registrations.length,
      certsCount: derivedStats.certificates.length,
      organiserEventsCount: isRealOrganiser ? mine.length : 0,
      organiserRegsCount: isRealOrganiser ? regsIn.length : 0,
      organiserCheckedInCount: isRealOrganiser ? achievementInput.checkedIn : 0,
      organiserCertsIssuedCount: isRealOrganiser ? achievementInput.certsIssued : 0,
      latestAttendancePassNo,
      latestCertificatePassNo,
      unlockedAttendeeBadges: attendeeBadges.filter((b) => b.unlocked).map((b) => b.title),
      unlockedOrganiserBadges: isRealOrganiser ? organiserBadges.filter((b) => b.unlocked).map((b) => b.title) : []
    };
    const sig = JSON.stringify(payload);
    if (sig === lastAchievementSigRef.current) return;
    lastAchievementSigRef.current = sig;
    saveAchievementsInFirestore(uid, payload);
  }, [
    user,
    uid,
    firebaseReady,
    role,
    medal,
    events,
    isOwnEvent,
    passRegistry,
    registrations,
    registrationDetails,
    derivedStats,
    galleryItems,
    galleryEvents
  ]);

  /* ---------- Notifications ---------- */
  const buildNotifPayload = useCallback(
    (targetUid, mode, title, text, meta = {}) => ({
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetUid,
      senderUid: uid || targetUid,
      mode,
      title,
      text,
      time: new Date().toISOString(),
      read: false,
      createdAt: Date.now(),
      ...(meta.eventId !== undefined ? { eventId: meta.eventId } : {}),
      ...(meta.passNo ? { passNo: meta.passNo } : {}),
      ...(meta.rideId ? { rideId: meta.rideId } : {})
    }),
    [uid]
  );

  const pushNotification = useCallback(
    (targetUid, mode, title, text, meta = {}) => {
      if (!targetUid) return;
      const notif = buildNotifPayload(targetUid, mode, title, text, meta);

      if (targetUid === uid) {
        setNotifications((prev) => [notif, ...prev].slice(0, 40));
      }

      if (isFirebaseEnabled) {
        saveNotificationInFirestore(notif);
      } else {
        let list = [];
        try {
          list = JSON.parse(localStorage.getItem(`campuslyNotifications:${targetUid}`) || "[]");
        } catch {
          list = [];
        }
        const next = [notif, ...list].slice(0, 40);
        localStorage.setItem(`campuslyNotifications:${targetUid}`, JSON.stringify(next));
      }
    },
    [uid, buildNotifPayload]
  );

  const myNotifications = useMemo(
    () => notifications.filter((n) => n.mode === role),
    [notifications, role]
  );

  const markNotificationsRead = useCallback(() => {
    const targetIds = notifications.filter((n) => n.mode === role && !n.read).map((n) => n.id);
    const prev = notifications;
    const next = prev.map((n) => (n.mode === role ? { ...n, read: true } : n));
    setNotifications(next);
    if (isFirebaseEnabled) {
      if (targetIds.length) {
        markNotificationsReadInFirestore(targetIds).catch((err) => {
          setNotifications(prev);
          showToast(err?.message || formatFirestoreError(err, "mark notifications read"), 4500);
        });
      }
    } else {
      localStorage.setItem(`campuslyNotifications:${uid}`, JSON.stringify(next));
    }
  }, [notifications, role, uid, showToast]);

  const clearNotifications = useCallback(() => {
    const targetIds = notifications.filter((n) => n.mode !== role ? false : true).map((n) => n.id);
    const prev = notifications;
    const next = prev.filter((n) => n.mode !== role);
    setNotifications(next);
    if (isFirebaseEnabled) {
      if (targetIds.length) {
        deleteNotificationsInFirestore(targetIds).catch((err) => {
          setNotifications(prev);
          showToast(err?.message || formatFirestoreError(err, "clear notifications"), 4500);
        });
      }
    } else {
      localStorage.setItem(`campuslyNotifications:${uid}`, JSON.stringify(next));
    }
  }, [notifications, role, uid, showToast]);

  /* ---------- Registrations, Passes, Attendance & Certificates ---------- */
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
    async (eventId, data) => {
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

      const base = `CP-${String(event.id).padStart(2, "0")}-${String(studentId).slice(-3)}`;
      let passNo = base;
      let n = 1;
      while (passRegistry.some((r) => r.passNo === passNo)) passNo = `${base}-${++n}`;

      const passRecord = {
        passNo,
        eventId: event.id,
        eventCreatedBy: event.createdBy || "",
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
      };

      if (isFirebaseEnabled) {
        try {
          await createRegistrationInFirestore({
            uid,
            eventId,
            passRecord,
            registrationData: data,
            event
          });
        } catch (err) {
          showToast(err?.message || formatFirestoreError(err, "submit registration"), 5000);
          return false;
        }
      }

      const nextDetails = { ...registrationDetails, [eventId]: data };
      const nextRegs = [...registrations, eventId];
      const nextEvents = events.map((e) => (e.id === eventId ? { ...e, registered: e.registered + 1 } : e));
      const nextPasses = passRegistry.some((r) => r.uid === uid && Number(r.eventId) === Number(event.id))
        ? passRegistry
        : [...passRegistry, passRecord];

      setRegistrationDetails(nextDetails);
      setRegistrations(nextRegs);
      setEvents(nextEvents);
      setPassRegistry(nextPasses);

      if (!isFirebaseEnabled) {
        saveLocalJson("campuslyRegistrationDetails", nextDetails, user);
        saveLocalJson("campuslyRegistrations", nextRegs, user);
        saveLocalJson("campuslyEvents", nextEvents);
        saveLocalJson(PASS_KEY, nextPasses);
      }

      pushNotification(uid, "attendee", "Registration confirmed", `Your pass for ${event.title} is in your Passbook.`);
      if (event.createdBy) {
        pushNotification(
          event.createdBy,
          "organiser",
          "New registration",
          `${data.name} registered for ${event.title}.`,
          { eventId: event.id }
        );
      }
      showToast("Registration submitted successfully.");
      return true;
    },
    [events, registrations, isOwnEvent, registrationDetails, user, passRegistry, uid, studentId, pushNotification, showToast]
  );

  const cancelRegistration = useCallback(
    async (eventId) => {
      if (!registrations.includes(eventId)) return;
      const event = events.find((e) => e.id === eventId);
      const prevRegs = registrations;
      const prevEvents = events;
      const prevPasses = passRegistry;
      const targetPass = passRegistry.find((r) => r.uid === uid && Number(r.eventId) === Number(eventId));

      const nextRegs = registrations.filter((id) => id !== eventId);
      const nextEvents = events.map((e) =>
        e.id === eventId && e.registered > 0 ? { ...e, registered: e.registered - 1 } : e
      );
      const nextRegList = passRegistry.filter((r) => !(r.uid === uid && Number(r.eventId) === Number(eventId)));

      setRegistrations(nextRegs);
      setEvents(nextEvents);
      setPassRegistry(nextRegList);

      const cancelNotif = event?.createdBy
        ? buildNotifPayload(
            event.createdBy,
            "organiser",
            "Registration cancelled",
            `${displayName || "A participant"} cancelled their registration for ${event.title}.`,
            { eventId: event.id }
          )
        : null;

      if (isFirebaseEnabled) {
        try {
          await cancelRegistrationInFirestore({
            uid,
            eventId,
            passNo: targetPass?.passNo,
            notif: cancelNotif
          });
        } catch (err) {
          setRegistrations(prevRegs);
          setEvents(prevEvents);
          setPassRegistry(prevPasses);
          showToast(err?.message || formatFirestoreError(err, "cancel registration"), 5000);
          return;
        }
      } else {
        saveLocalJson("campuslyRegistrations", nextRegs, user);
        saveLocalJson("campuslyEvents", nextEvents);
        saveLocalJson(PASS_KEY, nextRegList);
        if (cancelNotif) {
          pushNotification(
            event.createdBy,
            "organiser",
            cancelNotif.title,
            cancelNotif.text,
            { eventId: event.id }
          );
        }
      }

      showToast("Registration cancelled.");
    },
    [registrations, events, passRegistry, uid, user, buildNotifPayload, pushNotification, displayName, showToast]
  );

  const publishEvent = useCallback(
    async (formInput) => {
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

      const now = Date.now();
      const newEvent = {
        id: now,
        title: formInput.title.trim(),
        category: formInput.category,
        date: formatEventDate(pickedDate),
        dateISO: toISODate(pickedDate),
        time: formInput.time.trim(),
        venue: formInput.venue.trim(),
        seats: parseInt(formInput.seats, 10) || 1,
        registered: 0,
        registrationMode: mode,
        ...(mode === "team" ? { teamMin: range.min, teamMax: range.max } : {}),
        formFields: sanitizeFields(formInput.formFields, mode),
        description: formInput.description.trim(),
        cover: coverMap[formInput.category] || "cover-tech",
        organiser: displayName || "Campusly Organizer",
        createdBy: uid,
        createdAt: now,
        image: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1000&q=80"
      };

      if (isFirebaseEnabled) {
        try {
          await saveEventToFirestore(newEvent);
        } catch (err) {
          showToast(err?.message || formatFirestoreError(err, "publish this event"), 5000);
          return false;
        }
      }

      setEvents((prev) => {
        const nextEvents = mergeEventsWithDefaults([newEvent, ...prev]);
        saveLocalJson("campuslyEvents", nextEvents);
        return nextEvents;
      });
      pushNotification(uid, "organiser", "Event published", `${newEvent.title} is now live for registrations.`);
      showToast("Event published successfully.");
      return true;
    },
    [displayName, uid, pushNotification, showToast]
  );

  const updateEventForm = useCallback(
    async (eventId, formFields) => {
      const targetEvent = events.find((ev) => ev.id === eventId);
      const sanitized = sanitizeFields(formFields, targetEvent?.registrationMode || "individual");
      if (isFirebaseEnabled) {
        try {
          await updateEventInFirestore(eventId, { formFields: sanitized }, targetEvent);
        } catch (err) {
          showToast(err?.message || formatFirestoreError(err, "update registration form"), 5000);
          return false;
        }
      }
      setEvents((prev) => {
        const nextEvents = prev.map((ev) =>
          ev.id === eventId ? { ...ev, formFields: sanitizeFields(formFields, ev.registrationMode || "individual") } : ev
        );
        saveLocalJson("campuslyEvents", nextEvents);
        return nextEvents;
      });
      showToast("Registration form updated.");
      return true;
    },
    [events, showToast]
  );

  const setAttendance = useCallback(
    (passNo, present) => {
      const target = passRegistry.find((r) => r.passNo === passNo);
      if (!target) return null;
      const ev = events.find((e) => e.id === target.eventId);
      if (present && !eventHasStarted(ev)) return null;

      const prevList = passRegistry;
      const nowIso = present ? new Date().toISOString() : null;
      const nextList = passRegistry.map((r) =>
        r.passNo === passNo ? { ...r, attended: present, attendedAt: nowIso } : r
      );
      setPassRegistry(nextList);

      if (isFirebaseEnabled) {
        saveAttendanceBatchInFirestore([target], present, uid, ev)
          .then(() => {
            if (present) {
              pushNotification(
                target.uid,
                "attendee",
                "Attendance marked",
                `You were checked in to ${ev ? ev.title : "an event"}.`,
                { eventId: target.eventId, passNo: target.passNo }
              );
            }
          })
          .catch((err) => {
            setPassRegistry(prevList);
            showToast(err?.message || formatFirestoreError(err, "update attendance"), 4800);
          });
      } else {
        saveLocalJson(PASS_KEY, nextList);
        if (present) {
          pushNotification(
            target.uid,
            "attendee",
            "Attendance marked",
            `You were checked in to ${ev ? ev.title : "an event"}.`,
            { eventId: target.eventId, passNo: target.passNo }
          );
        }
      }
      return nextList.find((r) => r.passNo === passNo);
    },
    [passRegistry, events, uid, pushNotification, showToast]
  );

  const markAllAttendance = useCallback(
    (eventId) => {
      const ev = events.find((e) => e.id === eventId);
      if (!ev || !isOwnEvent(ev)) return;
      if (!eventHasStarted(ev)) {
        showToast(`Attendance opens on ${ev.date}.`);
        return;
      }
      const pendingTargets = passRegistry.filter((r) => Number(r.eventId) === Number(eventId) && !r.attended);
      if (!pendingTargets.length) {
        showToast("Everyone is already marked present.");
        return;
      }
      const prevList = passRegistry;
      const nowIso = new Date().toISOString();
      const nextList = passRegistry.map((r) =>
        Number(r.eventId) === Number(eventId) && !r.attended ? { ...r, attended: true, attendedAt: nowIso } : r
      );
      setPassRegistry(nextList);

      if (isFirebaseEnabled) {
        saveAttendanceBatchInFirestore(pendingTargets, true, uid, ev)
          .then(() => {
            pendingTargets.forEach((r) => {
              pushNotification(r.uid, "attendee", "Attendance marked", `You were checked in to ${ev.title}.`, {
                eventId: r.eventId,
                passNo: r.passNo
              });
            });
            showToast("Everyone is marked present.");
          })
          .catch((err) => {
            setPassRegistry(prevList);
            showToast(err?.message || formatFirestoreError(err, "mark everyone present"), 4800);
          });
      } else {
        saveLocalJson(PASS_KEY, nextList);
        pendingTargets.forEach((r) => {
          pushNotification(r.uid, "attendee", "Attendance marked", `You were checked in to ${ev.title}.`, {
            eventId: r.eventId,
            passNo: r.passNo
          });
        });
        showToast("Everyone is marked present.");
      }
    },
    [events, isOwnEvent, passRegistry, uid, pushNotification, showToast]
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
      const prevList = passRegistry;
      const nextList = passRegistry.map((r) => (r.passNo === passNo ? { ...r, certificate: cert } : r));
      setPassRegistry(nextList);

      if (isFirebaseEnabled) {
        saveCertificatesBatchInFirestore([{ passRecord: target, certificate: cert }], uid, ev)
          .then(() => {
            pushNotification(
              target.uid,
              "attendee",
              "Certificate issued",
              `Your ${type.toLowerCase()} certificate for ${ev ? ev.title : "an event"} is ready.`,
              { eventId: target.eventId, passNo: target.passNo }
            );
          })
          .catch((err) => {
            setPassRegistry(prevList);
            showToast(err?.message || formatFirestoreError(err, "issue certificate"), 4800);
          });
      } else {
        saveLocalJson(PASS_KEY, nextList);
        pushNotification(
          target.uid,
          "attendee",
          "Certificate issued",
          `Your ${type.toLowerCase()} certificate for ${ev ? ev.title : "an event"} is ready.`,
          { eventId: target.eventId, passNo: target.passNo }
        );
      }
      return true;
    },
    [passRegistry, events, uid, pushNotification, showToast]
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
      const eligible = passRegistry.filter((r) => Number(r.eventId) === Number(eventId) && r.attended && !r.certificate);
      if (!eligible.length) {
        showToast("No eligible participants without certificates.");
        return;
      }
      const prevList = passRegistry;
      const updates = eligible.map((r) => ({
        passRecord: r,
        certificate: { type, date: dateStr, ...tplPatch }
      }));
      const nextList = passRegistry.map((r) => {
        const hit = updates.find((u) => u.passRecord.passNo === r.passNo);
        return hit ? { ...r, certificate: hit.certificate } : r;
      });
      setPassRegistry(nextList);

      if (isFirebaseEnabled) {
        saveCertificatesBatchInFirestore(updates, uid, ev)
          .then(() => {
            eligible.forEach((r) => {
              pushNotification(
                r.uid,
                "attendee",
                "Certificate issued",
                `Your ${type.toLowerCase()} certificate for ${ev.title} is ready.`,
                { eventId: r.eventId, passNo: r.passNo }
              );
            });
            showToast("Certificates issued.");
          })
          .catch((err) => {
            setPassRegistry(prevList);
            showToast(err?.message || formatFirestoreError(err, "issue certificates"), 4800);
          });
      } else {
        saveLocalJson(PASS_KEY, nextList);
        eligible.forEach((r) => {
          pushNotification(
            r.uid,
            "attendee",
            "Certificate issued",
            `Your ${type.toLowerCase()} certificate for ${ev.title} is ready.`,
            { eventId: r.eventId, passNo: r.passNo }
          );
        });
        showToast("Certificates issued.");
      }
    },
    [events, isOwnEvent, passRegistry, uid, pushNotification, showToast]
  );

  const addCertTemplate = useCallback(
    (tpl) => {
      const item = {
        id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: String(tpl.name || "Uploaded Template").trim().slice(0, 60),
        dataUrl: tpl.dataUrl,
        uid,
        createdAt: new Date().toISOString()
      };
      const prev = certTemplates;
      const next = [item, ...prev].slice(0, 12);
      setCertTemplates(next);
      if (isFirebaseEnabled) {
        saveCertTemplateInFirestore(item, uid)
          .then(() => showToast(`Template "${item.name}" uploaded.`))
          .catch((err) => {
            setCertTemplates(prev);
            showToast(err?.message || formatFirestoreError(err, "upload template"), 4800);
          });
      } else {
        saveLocalJson("campuslyCertTemplates", next);
        showToast(`Template "${item.name}" uploaded.`);
      }
      return item;
    },
    [certTemplates, uid, showToast]
  );

  const deleteCertTemplate = useCallback(
    (id) => {
      const prev = certTemplates;
      const next = prev.filter((t) => t.id !== id);
      setCertTemplates(next);
      if (isFirebaseEnabled) {
        deleteCertTemplateInFirestore(id)
          .then(() => showToast("Certificate template removed."))
          .catch((err) => {
            setCertTemplates(prev);
            showToast(err?.message || formatFirestoreError(err, "remove template"), 4800);
          });
      } else {
        saveLocalJson("campuslyCertTemplates", next);
        showToast("Certificate template removed.");
      }
    },
    [certTemplates, showToast]
  );

  const updateRegistrationRecord = useCallback(
    (passNo, patch) => {
      const target = passRegistry.find((r) => r.passNo === passNo);
      if (!target) return;
      const ev = events.find((e) => e.id === target.eventId);
      const prevList = passRegistry;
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
      setPassRegistry(nextList);

      if (isFirebaseEnabled) {
        updateRegistrationRecordInFirestore(target, patch, uid, ev).catch((err) => {
          setPassRegistry(prevList);
          showToast(err?.message || formatFirestoreError(err, "update participant record"), 4800);
        });
      } else {
        saveLocalJson(PASS_KEY, nextList);
      }
    },
    [passRegistry, events, uid, showToast]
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

  /* ---------- Transport: Bus Bookings, Carpools & Ride Requests ---------- */
  const myTransport = useCallback(
    (eventId) => {
      const id = Number(eventId);
      const evRides = rides.filter((r) => Number(r.eventId) === id);
      const bus = busBookings.some((b) => b.uid === uid && Number(b.eventId) === id);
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
      return route.capacity - busBookings.filter((b) => Number(b.eventId) === Number(eventId) && b.routeId === routeId).length;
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
      const booking = { id, uid, eventId, routeId, name, phone, createdAt: new Date().toISOString() };
      const prev = busBookings;
      const next = [...prev, booking];
      setBusBookings(next);
      const rt = BUS_ROUTES.find((r) => r.id === routeId);
      const evTitle = (events.find((e) => e.id === Number(eventId)) || {}).title || "Event";

      if (isFirebaseEnabled) {
        saveBusBookingInFirestore(booking)
          .then(() => {
            pushNotification(uid, "attendee", "Bus seat reserved", `${rt.name} at ${rt.time} for ${evTitle}.`);
          })
          .catch((err) => {
            setBusBookings(prev);
            showToast(err?.message || formatFirestoreError(err, "reserve bus seat"), 4800);
          });
      } else {
        saveLocalJson("campuslyBusBookings", next);
        pushNotification(uid, "attendee", "Bus seat reserved", `${rt.name} at ${rt.time} for ${evTitle}.`);
      }
      return { id, route: rt, eventTitle: evTitle };
    },
    [myTransport, seatsLeftBus, busBookings, uid, events, pushNotification, showToast]
  );

  const cancelBusBooking = useCallback(
    (bookingId) => {
      const targetBooking = busBookings.find((b) => b.id === bookingId);
      if (!targetBooking) return;
      const prev = busBookings;
      const next = prev.filter((b) => b.id !== bookingId);
      setBusBookings(next);
      if (isFirebaseEnabled) {
        deleteBusBookingInFirestore(targetBooking)
          .then(() => showToast("Bus reservation cancelled."))
          .catch((err) => {
            setBusBookings(prev);
            showToast(err?.message || formatFirestoreError(err, "cancel bus reservation"), 4800);
          });
      } else {
        saveLocalJson("campuslyBusBookings", next);
        showToast("Bus reservation cancelled.");
      }
    },
    [busBookings, showToast]
  );

  const publishRideOffer = useCallback(
    ({ eventId, from, time, seats, fare, name, phone, vehicle }) => {
      const id = `RIDE-${Date.now().toString().slice(-6)}`;
      const ride = {
        id,
        uid,
        driverName: name,
        phone,
        vehicle,
        eventId,
        from,
        time,
        seats,
        acceptedCount: 0,
        fare,
        createdAt: Date.now(),
        requests: []
      };
      const prev = rides;
      const next = [ride, ...prev];
      setRides(next);
      const evTitle = (events.find((e) => e.id === Number(eventId)) || {}).title || "Event";

      if (isFirebaseEnabled) {
        saveCarpoolInFirestore(ride)
          .then(() => {
            pushNotification(uid, "attendee", "Ride published", `Your ride to ${evTitle} is open for requests.`);
          })
          .catch((err) => {
            setRides(prev);
            showToast(err?.message || formatFirestoreError(err, "publish ride offer"), 4800);
          });
      } else {
        saveLocalJson("campuslyRides", next);
        pushNotification(uid, "attendee", "Ride published", `Your ride to ${evTitle} is open for requests.`);
      }
      return { id, eventTitle: evTitle };
    },
    [rides, uid, events, pushNotification, showToast]
  );

  const requestRideSeat = useCallback(
    ({ rideId, name, phone, note }) => {
      const ride = rides.find((r) => r.id === rideId);
      const taken = ride ? Math.max(Number(ride.acceptedCount) || 0, ride.requests.filter((q) => q.status === "accepted").length) : 0;
      const seatsLeft = ride ? ride.seats - taken : 0;
      if (!ride || seatsLeft < 1 || myTransport(ride.eventId).any) {
        showToast("This ride is no longer available to you.");
        return null;
      }
      const prev = rides;
      const next = prev.map((r) => {
        if (r.id !== rideId) return r;
        if (r.requests.some((q) => q.uid === uid)) return r;
        return { ...r, requests: [...r.requests, { uid, name, phone, note, status: "pending" }] };
      });
      setRides(next);
      const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";

      if (isFirebaseEnabled) {
        saveRideRequestInFirestore({
          rideId,
          driverUid: ride.uid,
          eventId: ride.eventId,
          uid,
          name,
          phone,
          note
        })
          .then(() => {
            pushNotification(ride.uid, "attendee", "New ride request", `${name} asked for a seat to ${evTitle}.`, {
              rideId
            });
          })
          .catch((err) => {
            setRides(prev);
            showToast(err?.message || formatFirestoreError(err, "request ride seat"), 4800);
          });
      } else {
        saveLocalJson("campuslyRides", next);
        pushNotification(ride.uid, "attendee", "New ride request", `${name} asked for a seat to ${evTitle}.`, {
          rideId
        });
      }
      return ride;
    },
    [rides, myTransport, uid, events, pushNotification, showToast]
  );

  const answerRideRequest = useCallback(
    (rideId, requesterUid, accept) => {
      const ride = rides.find((r) => r.id === rideId);
      const req = ride?.requests.find((q) => q.uid === requesterUid);
      if (!req || req.status !== "pending") return;
      const taken = Math.max(Number(ride.acceptedCount) || 0, ride.requests.filter((q) => q.status === "accepted").length);
      const seatsLeft = ride.seats - taken;
      if (accept && seatsLeft < 1) {
        showToast("No seats left.");
        return;
      }
      const nextStatus = accept ? "accepted" : "declined";
      const prev = rides;
      const next = prev.map((r) =>
        r.id !== rideId
          ? r
          : {
              ...r,
              acceptedCount: accept ? (Number(r.acceptedCount) || 0) + 1 : r.acceptedCount,
              requests: r.requests.map((q) =>
                q.uid === requesterUid ? { ...q, status: nextStatus } : q
              )
            }
      );
      setRides(next);
      const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";

      if (isFirebaseEnabled) {
        updateRideRequestStatusInFirestore(rideId, requesterUid, nextStatus, accept ? ride.phone : "")
          .then(() => {
            pushNotification(
              requesterUid,
              "attendee",
              accept ? "Ride request accepted" : "Ride request declined",
              `${ride.driverName} ${nextStatus} your request for ${evTitle}.`,
              { rideId }
            );
          })
          .catch((err) => {
            setRides(prev);
            showToast(err?.message || formatFirestoreError(err, "respond to ride request"), 4800);
          });
      } else {
        saveLocalJson("campuslyRides", next);
        pushNotification(
          requesterUid,
          "attendee",
          accept ? "Ride request accepted" : "Ride request declined",
          `${ride.driverName} ${nextStatus} your request for ${evTitle}.`,
          { rideId }
        );
      }
    },
    [rides, events, pushNotification, showToast]
  );

  const cancelRideRequest = useCallback(
    (rideId) => {
      const prev = rides;
      const next = prev.map((r) =>
        r.id === rideId ? { ...r, requests: r.requests.filter((q) => q.uid !== uid) } : r
      );
      setRides(next);
      if (isFirebaseEnabled) {
        deleteRideRequestInFirestore(rideId, uid)
          .then(() => showToast("Ride request cancelled."))
          .catch((err) => {
            setRides(prev);
            showToast(err?.message || formatFirestoreError(err, "cancel ride request"), 4800);
          });
      } else {
        saveLocalJson("campuslyRides", next);
        showToast("Ride request cancelled.");
      }
    },
    [rides, uid, showToast]
  );

  const cancelRideOffer = useCallback(
    (rideId) => {
      const ride = rides.find((r) => r.id === rideId);
      if (!ride) return;
      const evTitle = (events.find((e) => e.id === Number(ride.eventId)) || {}).title || "Event";
      const affectedRequesters = ride.requests.filter((q) => q.status !== "declined");
      const allRequestUids = ride.requests.map((q) => q.uid);
      const cancelNotifs = affectedRequesters.map((q) =>
        buildNotifPayload(
          q.uid,
          "attendee",
          "Ride cancelled",
          `${ride.driverName} cancelled the ride to ${evTitle}.`,
          { rideId }
        )
      );
      const prev = rides;
      const next = prev.filter((r) => r.id !== rideId);
      setRides(next);

      if (isFirebaseEnabled) {
        deleteCarpoolInFirestore(rideId, allRequestUids, cancelNotifs)
          .then(() => {
            showToast("Ride cancelled.");
          })
          .catch((err) => {
            setRides(prev);
            showToast(err?.message || formatFirestoreError(err, "cancel ride offer"), 4800);
          });
      } else {
        saveLocalJson("campuslyRides", next);
        cancelNotifs.forEach((n) => {
          pushNotification(n.targetUid, n.mode, n.title, n.text, { rideId });
        });
        showToast("Ride cancelled.");
      }
    },
    [rides, events, buildNotifPayload, pushNotification, showToast]
  );

  /* ---------- Gallery ---------- */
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
      const stamped = newItems.map((item, idx) => ({
        ...item,
        createdAt: item.createdAt || Date.now() + idx
      }));
      const prev = galleryItems;
      const next = [...stamped, ...prev].slice(0, 60);
      setGalleryItems(next);
      if (isFirebaseEnabled) {
        saveGalleryItemsInFirestore(stamped)
          .then(() => showToast(customToast || "Photo added to this event album."))
          .catch((err) => {
            setGalleryItems(prev);
            showToast(err?.message || formatFirestoreError(err, "upload gallery photos"), 5000);
          });
      } else {
        saveLocalJson("campuslyGalleryItems", next);
        showToast(customToast || "Photo added to this event album.");
      }
    },
    [galleryItems, showToast]
  );

  const postEventPoster = useCallback(
    async ({ eventId, dataUrl, title, caption, setAsCover = false, posterStyle = null }) => {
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
        demo: false,
        createdAt: Date.now()
      };

      const prevGallery = galleryItems;
      const nextGallery = [posterItem, ...prevGallery].slice(0, 60);
      setGalleryItems(nextGallery);

      if (isFirebaseEnabled) {
        try {
          await saveGalleryItemsInFirestore([posterItem]);
        } catch (err) {
          setGalleryItems(prevGallery);
          showToast(err?.message || formatFirestoreError(err, "save poster to gallery"), 5000);
          return;
        }
      } else {
        saveLocalJson("campuslyGalleryItems", nextGallery);
      }

      if (setAsCover || posterStyle) {
        const coverPatch = {
          ...(setAsCover ? { image: dataUrl } : {}),
          ...(posterStyle ? { posterStyle } : {})
        };
        setEvents((prev) => {
          const nextEvents = prev.map((e) => (e.id === idNum ? { ...e, ...coverPatch } : e));
          saveLocalJson("campuslyEvents", nextEvents);
          return nextEvents;
        });
        if (isFirebaseEnabled && isOwnEvent(ev) && accountCanOrganise) {
          try {
            await updateEventInFirestore(idNum, coverPatch, { ...ev, ...coverPatch });
          } catch (err) {
            showToast(err?.message || formatFirestoreError(err, "save event cover"), 4800);
          }
        }
      }

      showToast(setAsCover ? "Event poster posted to gallery and set as event cover." : "Event poster posted to gallery.");
    },
    [events, galleryItems, displayName, uid, showToast]
  );

  const deleteGalleryPhoto = useCallback(
    (id) => {
      const prev = galleryItems;
      const next = prev.filter((g) => g.id !== id);
      setGalleryItems(next);
      if (isFirebaseEnabled) {
        deleteGalleryItemInFirestore(id)
          .then(() => showToast("Photo deleted."))
          .catch((err) => {
            setGalleryItems(prev);
            showToast(err?.message || formatFirestoreError(err, "delete photo"), 4800);
          });
      } else {
        saveLocalJson("campuslyGalleryItems", next);
        showToast("Photo deleted.");
      }
    },
    [galleryItems, showToast]
  );

  /* ---------- Favourites ---------- */
  const toggleFavourite = useCallback(
    (eventId) => {
      if (!user || !uid || uid === "guest") {
        showToast("Sign in to save favourite events.");
        return;
      }
      const exists = favourites.some((id) => String(id) === String(eventId));
      const prev = favourites;
      const next = exists ? prev.filter((id) => String(id) !== String(eventId)) : [...prev, eventId];
      setFavourites(next);

      if (isFirebaseEnabled) {
        setFavouriteInFirestore(uid, eventId, !exists).catch((err) => {
          setFavourites(prev);
          showToast(err?.message || formatFirestoreError(err, "update favourites"), 4500);
        });
      } else {
        saveLocalJson("campuslyFavourites", next, user);
      }
    },
    [user, uid, favourites, showToast]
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
      achievements: achievementsDoc,
      favourites,
      toggleFavourite,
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
      achievementsDoc,
      favourites,
      toggleFavourite,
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
