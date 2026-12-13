import { DEFAULT_GALLERY_ITEMS } from "../data/defaults";
import { cleanFirestoreData, formatFirestoreError, initFirebase, isFirebaseEnabled } from "./firebaseClient";

const COLLECTIONS = {
  events: "events",
  registrations: "registrations",
  passes: "passes",
  attendance: "attendance",
  certificates: "certificates",
  certTemplates: "certTemplates",
  busBookings: "busBookings",
  busStats: "busStats",
  carpools: "carpools",
  carpoolContacts: "carpoolContacts",
  rideRequests: "rideRequests",
  gallery: "gallery",
  favourites: "favourites",
  notifications: "notifications",
  achievements: "achievements"
};

const MAX_INLINE_IMAGE_CHARS = 900000;

function safeError(err, action) {
  const msg = formatFirestoreError(err, action);
  const wrapped = new Error(msg);
  wrapped.code = err?.code || "";
  wrapped.friendly = true;
  return wrapped;
}

function logWriteError(action, err, meta = {}) {
  console.error(`[Campusly] Firestore write error (${action}):`, {
    ...meta,
    code: err?.code,
    message: err?.message,
    err
  });
}

function normalizeIdValue(rawId) {
  if (rawId === undefined || rawId === null) return rawId;
  const str = String(rawId);
  const num = Number(str);
  return Number.isFinite(num) && String(num) === str ? num : rawId;
}

async function commitBatchedOps(db, ops) {
  for (let i = 0; i < ops.length; i += 400) {
    const batch = db.batch();
    ops.slice(i, i + 400).forEach((fn) => fn(batch));
    await batch.commit();
  }
}

function subscribeCollectionQuery(buildQuery, onDocs, onError, label, expectedUid = null) {
  if (!isFirebaseEnabled) return () => {};
  let cancelled = false;
  let unsubscribe = null;

  initFirebase()
    .then(({ auth, db }) => {
      if (cancelled) return;
      if (expectedUid && (!auth?.currentUser || auth.currentUser.uid !== expectedUid)) return;
      const query = buildQuery(db);
      unsubscribe = query.onSnapshot(
        (snapshot) => {
          const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data(), _docId: doc.id }));
          onDocs(items, snapshot.metadata);
        },
        (err) => {
          console.error(`[Campusly] Firestore ${label} onSnapshot error:`, err?.code, err?.message, err);
          if (onError) onError(err);
        }
      );
    })
    .catch((err) => {
      if (cancelled) return;
      console.error(`[Campusly] Failed to subscribe to ${label}:`, err);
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

/* =====================================================================
   REGISTRATIONS, PASSES, ATTENDANCE & CERTIFICATES
   ===================================================================== */

/**
 * Subscribe to the user's own registrations/passes/attendance/certificates and, for organiser accounts,
 * to records belonging to events the organiser created.
 */
export function subscribeUserPortalRecords(uid, canOrganise, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") {
    return () => {};
  }

  const state = {
    myRegs: [],
    orgRegs: [],
    myPasses: [],
    orgPasses: [],
    myAttendance: [],
    orgAttendance: [],
    myCerts: [],
    orgCerts: []
  };

  const emit = () => {
    const regMap = new Map();
    [...state.myRegs, ...state.orgRegs].forEach((r) => {
      if (!r || r.eventId === undefined) return;
      const key = `${r.uid}_${String(r.eventId)}`;
      regMap.set(key, r);
    });

    const attMap = new Map();
    [...state.myAttendance, ...state.orgAttendance].forEach((a) => {
      if (a?.passNo) attMap.set(a.passNo, a);
    });

    const certMap = new Map();
    [...state.myCerts, ...state.orgCerts].forEach((c) => {
      if (c?.passNo) certMap.set(c.passNo, c);
    });

    const passMap = new Map();
    [...state.myPasses, ...state.orgPasses].forEach((p) => {
      if (!p?.passNo) return;
      const att = attMap.get(p.passNo);
      const cert = certMap.get(p.passNo);
      const mergedPass = {
        ...p,
        eventId: normalizeIdValue(p.eventId),
        ...(att ? { attended: !!att.attended, attendedAt: att.attendedAt || null } : {}),
        ...(cert
          ? {
              certificate: {
                type: cert.type,
                date: cert.date,
                ...(cert.templateId ? { templateId: cert.templateId } : {}),
                ...(cert.templateName ? { templateName: cert.templateName } : {}),
                ...(cert.templateUrl ? { templateUrl: cert.templateUrl } : {})
              }
            }
          : {})
      };
      passMap.set(p.passNo, mergedPass);
    });

    const myRegsList = [];
    const myDetails = {};
    [...regMap.values()].forEach((r) => {
      if (r.uid !== uid) return;
      const evId = normalizeIdValue(r.eventId);
      if (!myRegsList.some((x) => String(x) === String(evId))) {
        myRegsList.push(evId);
      }
      myDetails[evId] = {
        name: r.name || "",
        email: r.email || "",
        college: r.college || "",
        mode: r.mode || "individual",
        phone: r.phone || "",
        teamName: r.teamName || "",
        teamSize: r.teamSize || 0,
        members: r.members || "",
        memberList: r.memberList || null,
        answers: r.answers || null
      };
    });

    onData({
      registrations: myRegsList,
      registrationDetails: myDetails,
      passRegistry: [...passMap.values()]
    });
  };

  const unsubs = [
    subscribeCollectionQuery(
      (db) => db.collection(COLLECTIONS.registrations).where("uid", "==", uid),
      (docs) => {
        state.myRegs = docs;
        emit();
      },
      onError,
      "my registrations",
      uid
    ),
    subscribeCollectionQuery(
      (db) => db.collection(COLLECTIONS.passes).where("uid", "==", uid),
      (docs) => {
        state.myPasses = docs;
        emit();
      },
      onError,
      "my passes",
      uid
    ),
    subscribeCollectionQuery(
      (db) => db.collection(COLLECTIONS.attendance).where("uid", "==", uid),
      (docs) => {
        state.myAttendance = docs;
        emit();
      },
      onError,
      "my attendance",
      uid
    ),
    subscribeCollectionQuery(
      (db) => db.collection(COLLECTIONS.certificates).where("uid", "==", uid),
      (docs) => {
        state.myCerts = docs;
        emit();
      },
      onError,
      "my certificates",
      uid
    )
  ];

  if (canOrganise) {
    unsubs.push(
      subscribeCollectionQuery(
        (db) => db.collection(COLLECTIONS.registrations).where("eventCreatedBy", "==", uid),
        (docs) => {
          state.orgRegs = docs;
          emit();
        },
        onError,
        "organiser registrations",
        uid
      ),
      subscribeCollectionQuery(
        (db) => db.collection(COLLECTIONS.passes).where("eventCreatedBy", "==", uid),
        (docs) => {
          state.orgPasses = docs;
          emit();
        },
        onError,
        "organiser passes",
        uid
      ),
      subscribeCollectionQuery(
        (db) => db.collection(COLLECTIONS.attendance).where("eventCreatedBy", "==", uid),
        (docs) => {
          state.orgAttendance = docs;
          emit();
        },
        onError,
        "organiser attendance",
        uid
      ),
      subscribeCollectionQuery(
        (db) => db.collection(COLLECTIONS.certificates).where("eventCreatedBy", "==", uid),
        (docs) => {
          state.orgCerts = docs;
          emit();
        },
        onError,
        "organiser certificates",
        uid
      )
    );
  }

  return () => unsubs.forEach((u) => u());
}

export async function createRegistrationInFirestore({ uid, eventId, passRecord, registrationData, event }) {
  const { db, firebase } = await initFirebase();
  const eventCreatedBy = event?.createdBy || "";
  const regDocId = `${uid}_${String(eventId)}`;
  const regRef = db.collection(COLLECTIONS.registrations).doc(regDocId);
  const passRef = db.collection(COLLECTIONS.passes).doc(String(passRecord.passNo));
  const eventRef = db.collection(COLLECTIONS.events).doc(String(eventId));

  const regPayload = cleanFirestoreData({
    id: regDocId,
    uid,
    eventId: normalizeIdValue(eventId),
    eventCreatedBy,
    passNo: passRecord.passNo,
    userId: passRecord.userId,
    ...registrationData,
    registeredAt: passRecord.registeredAt || new Date().toISOString()
  });

  const passPayload = cleanFirestoreData({
    ...passRecord,
    eventId: normalizeIdValue(eventId),
    eventCreatedBy,
    attended: false,
    certificate: null
  });

  try {
    const eventSnap = await eventRef.get();
    const batch = db.batch();
    batch.set(regRef, regPayload);
    batch.set(passRef, passPayload);
    if (eventSnap.exists) {
      batch.update(eventRef, {
        registered: firebase.firestore.FieldValue.increment(1),
        updatedAt: Date.now()
      });
    }
    await batch.commit();
  } catch (err) {
    logWriteError("register for event", err, { regDocId, passNo: passRecord.passNo });
    throw safeError(err, "complete your registration");
  }
}

export async function cancelRegistrationInFirestore({ uid, eventId, passNo, notif = null }) {
  const { db, firebase } = await initFirebase();
  const regDocId = `${uid}_${String(eventId)}`;
  const regRef = db.collection(COLLECTIONS.registrations).doc(regDocId);
  const eventRef = db.collection(COLLECTIONS.events).doc(String(eventId));

  try {
    const eventSnap = await eventRef.get();
    const batch = db.batch();
    batch.delete(regRef);
    if (passNo) {
      batch.delete(db.collection(COLLECTIONS.passes).doc(String(passNo)));
    }
    if (eventSnap.exists) {
      batch.update(eventRef, {
        registered: firebase.firestore.FieldValue.increment(-1),
        updatedAt: Date.now()
      });
    }
    if (notif?.id) {
      batch.set(db.collection(COLLECTIONS.notifications).doc(String(notif.id)), cleanFirestoreData(notif));
    }
    await batch.commit();
  } catch (err) {
    logWriteError("cancel registration", err, { regDocId, passNo });
    throw safeError(err, "cancel your registration");
  }
}

export async function saveAttendanceBatchInFirestore(items, present, markedByUid, event) {
  if (!items.length) return;
  const { db } = await initFirebase();
  const nowIso = present ? new Date().toISOString() : null;
  const eventCreatedBy = event?.createdBy || "";
  const ops = [];

  items.forEach((rec) => {
    const passRef = db.collection(COLLECTIONS.passes).doc(String(rec.passNo));
    const attRef = db.collection(COLLECTIONS.attendance).doc(String(rec.passNo));
    ops.push((batch) => batch.set(passRef, { attended: !!present, attendedAt: nowIso }, { merge: true }));
    ops.push((batch) =>
      batch.set(
        attRef,
        cleanFirestoreData({
          passNo: rec.passNo,
          eventId: normalizeIdValue(rec.eventId),
          uid: rec.uid,
          attendeeName: rec.name || "",
          attended: !!present,
          attendedAt: nowIso,
          markedBy: markedByUid,
          eventCreatedBy,
          updatedAt: Date.now()
        })
      )
    );
  });

  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("save attendance", err, { count: items.length });
    throw safeError(err, "update attendance");
  }
}

export async function saveCertificatesBatchInFirestore(updates, issuedByUid, event) {
  if (!updates.length) return;
  const { db } = await initFirebase();
  const eventCreatedBy = event?.createdBy || "";
  const ops = [];

  updates.forEach(({ passRecord, certificate }) => {
    const passRef = db.collection(COLLECTIONS.passes).doc(String(passRecord.passNo));
    const certRef = db.collection(COLLECTIONS.certificates).doc(String(passRecord.passNo));
    ops.push((batch) =>
      batch.set(passRef, { certificate: certificate ? cleanFirestoreData(certificate) : null }, { merge: true })
    );
    if (certificate) {
      ops.push((batch) =>
        batch.set(
          certRef,
          cleanFirestoreData({
            passNo: passRecord.passNo,
            eventId: normalizeIdValue(passRecord.eventId),
            eventTitle: event?.title || "Event",
            uid: passRecord.uid,
            attendeeName: passRecord.name || "",
            ...certificate,
            issuedBy: issuedByUid,
            eventCreatedBy,
            issuedAt: Date.now()
          })
        )
      );
    } else {
      ops.push((batch) => batch.delete(certRef));
    }
  });

  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("issue certificates", err, { count: updates.length });
    throw safeError(err, "save certificates");
  }
}

export async function updateRegistrationRecordInFirestore(passRecord, patch, actorUid, event) {
  const { db } = await initFirebase();
  const eventCreatedBy = event?.createdBy || passRecord.eventCreatedBy || "";
  const ops = [];
  const nextAttended = patch.attended !== undefined ? !!patch.attended : !!passRecord.attended;
  const nextAttendedAt =
    patch.attended === true && !passRecord.attendedAt
      ? new Date().toISOString()
      : patch.attended === false
      ? null
      : passRecord.attendedAt || null;

  const passRef = db.collection(COLLECTIONS.passes).doc(String(passRecord.passNo));
  ops.push((batch) =>
    batch.set(
      passRef,
      cleanFirestoreData({
        ...patch,
        attended: nextAttended,
        attendedAt: nextAttendedAt
      }),
      { merge: true }
    )
  );

  if (patch.attended !== undefined) {
    const attRef = db.collection(COLLECTIONS.attendance).doc(String(passRecord.passNo));
    ops.push((batch) =>
      batch.set(
        attRef,
        cleanFirestoreData({
          passNo: passRecord.passNo,
          eventId: normalizeIdValue(passRecord.eventId),
          uid: passRecord.uid,
          attendeeName: patch.name || passRecord.name || "",
          attended: nextAttended,
          attendedAt: nextAttendedAt,
          markedBy: actorUid,
          eventCreatedBy,
          updatedAt: Date.now()
        })
      )
    );
  }

  if (patch.certificate !== undefined) {
    const certRef = db.collection(COLLECTIONS.certificates).doc(String(passRecord.passNo));
    if (patch.certificate) {
      ops.push((batch) =>
        batch.set(
          certRef,
          cleanFirestoreData({
            passNo: passRecord.passNo,
            eventId: normalizeIdValue(passRecord.eventId),
            eventTitle: event?.title || "Event",
            uid: passRecord.uid,
            attendeeName: patch.name || passRecord.name || "",
            ...patch.certificate,
            issuedBy: actorUid,
            eventCreatedBy,
            issuedAt: Date.now()
          })
        )
      );
    } else {
      ops.push((batch) => batch.delete(certRef));
    }
  }

  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("update registration record", err, { passNo: passRecord.passNo });
    throw safeError(err, "update participant record");
  }
}

/* =====================================================================
   CERTIFICATE TEMPLATES
   ===================================================================== */

export function subscribeCertTemplates(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  return subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.certTemplates).where("uid", "==", uid),
    (docs) => {
      const sorted = docs.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
      onData(sorted);
    },
    onError,
    "certificate templates",
    uid
  );
}

export async function saveCertTemplateInFirestore(item, uid) {
  if (typeof item.dataUrl === "string" && item.dataUrl.length > MAX_INLINE_IMAGE_CHARS) {
    throw safeError({ code: "invalid-argument" }, "upload template (file exceeds 900 KB limit)");
  }
  const { db } = await initFirebase();
  try {
    await db
      .collection(COLLECTIONS.certTemplates)
      .doc(String(item.id))
      .set(cleanFirestoreData({ ...item, uid }));
  } catch (err) {
    logWriteError("save cert template", err, { id: item.id });
    throw safeError(err, "save certificate template");
  }
}

export async function deleteCertTemplateInFirestore(id) {
  const { db } = await initFirebase();
  try {
    await db.collection(COLLECTIONS.certTemplates).doc(String(id)).delete();
  } catch (err) {
    logWriteError("delete cert template", err, { id });
    throw safeError(err, "delete certificate template");
  }
}

/* =====================================================================
   TRANSPORT: BUS BOOKINGS, CARPOOLS & RIDE REQUESTS
   ===================================================================== */

export function subscribeBusBookings(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  let myBookings = [];
  let stats = [];

  const emit = () => {
    const mineByRoute = new Map();
    myBookings.forEach((b) => {
      const key = `${String(b.eventId)}_${b.routeId}`;
      mineByRoute.set(key, (mineByRoute.get(key) || 0) + 1);
    });
    const slots = [...myBookings];
    stats.forEach((st) => {
      const total = Math.max(0, Number(st.count) || 0);
      const key = `${String(st.eventId)}_${st.routeId}`;
      const mineCount = mineByRoute.get(key) || 0;
      const extra = Math.max(0, total - mineCount);
      for (let i = 0; i < extra; i += 1) {
        slots.push({
          id: `stat-${key}-${i}`,
          uid: "__masked__",
          eventId: normalizeIdValue(st.eventId),
          routeId: st.routeId
        });
      }
    });
    onData(slots);
  };

  const unsub1 = subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.busBookings).where("uid", "==", uid),
    (docs) => {
      myBookings = docs.map((d) => ({ ...d, eventId: normalizeIdValue(d.eventId) }));
      emit();
    },
    onError,
    "my bus bookings",
    uid
  );
  const unsub2 = subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.busStats),
    (docs) => {
      stats = docs;
      emit();
    },
    onError,
    "bus seat counts",
    uid
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export async function saveBusBookingInFirestore(booking) {
  const { db, firebase } = await initFirebase();
  const statId = `${String(booking.eventId)}_${booking.routeId}`;
  const bookingRef = db.collection(COLLECTIONS.busBookings).doc(String(booking.id));
  const statRef = db.collection(COLLECTIONS.busStats).doc(statId);
  try {
    const statSnap = await statRef.get();
    const batch = db.batch();
    batch.set(bookingRef, cleanFirestoreData({ ...booking, eventId: normalizeIdValue(booking.eventId) }));
    if (statSnap.exists) {
      batch.update(statRef, {
        count: firebase.firestore.FieldValue.increment(1),
        lastBookingId: String(booking.id),
        updatedAt: Date.now()
      });
    } else {
      batch.set(statRef, {
        id: statId,
        eventId: normalizeIdValue(booking.eventId),
        routeId: booking.routeId,
        count: 1,
        lastBookingId: String(booking.id),
        updatedAt: Date.now()
      });
    }
    await batch.commit();
  } catch (err) {
    logWriteError("save bus booking", err, { id: booking.id });
    throw safeError(err, "reserve bus seat");
  }
}

export async function deleteBusBookingInFirestore(booking) {
  const { db, firebase } = await initFirebase();
  const bookingRef = db.collection(COLLECTIONS.busBookings).doc(String(booking.id));
  const statId = `${String(booking.eventId)}_${booking.routeId}`;
  const statRef = db.collection(COLLECTIONS.busStats).doc(statId);
  try {
    const statSnap = await statRef.get();
    const batch = db.batch();
    batch.delete(bookingRef);
    if (statSnap.exists) {
      batch.update(statRef, {
        count: firebase.firestore.FieldValue.increment(-1),
        lastBookingId: String(booking.id),
        updatedAt: Date.now()
      });
    }
    await batch.commit();
  } catch (err) {
    logWriteError("delete bus booking", err, { bookingId: booking?.id });
    throw safeError(err, "cancel bus reservation");
  }
}

export function subscribeCarpoolsAndRequests(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  let carpools = [];
  let myContacts = [];
  let myRequests = [];
  let driverRequests = [];

  const emit = () => {
    const contactByRide = new Map();
    myContacts.forEach((c) => {
      if (c?.rideId) contactByRide.set(String(c.rideId), c.phone || "");
    });

    const reqMap = new Map();
    [...myRequests, ...driverRequests].forEach((q) => {
      if (q?.id) reqMap.set(q.id, q);
    });

    const reqByRide = new Map();
    [...reqMap.values()].forEach((q) => {
      const arr = reqByRide.get(String(q.rideId)) || [];
      arr.push(q);
      reqByRide.set(String(q.rideId), arr);
    });

    const combined = carpools
      .map((c) => {
        const rideReqs = reqByRide.get(String(c.id)) || [];
        const acceptedForMe = rideReqs.find((q) => q.uid === uid && q.status === "accepted" && q.driverPhone);
        const resolvedPhone =
          c.uid === uid ? contactByRide.get(String(c.id)) || c.phone || "" : acceptedForMe?.driverPhone || "";
        return {
          ...c,
          phone: resolvedPhone,
          eventId: normalizeIdValue(c.eventId),
          acceptedCount: Number(c.acceptedCount) || 0,
          requests: rideReqs
        };
      })
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
    onData(combined);
  };

  const unsub1 = subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.carpools),
    (docs) => {
      carpools = docs;
      emit();
    },
    onError,
    "carpools",
    uid
  );
  const unsub2 = subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.carpoolContacts).where("uid", "==", uid),
    (docs) => {
      myContacts = docs;
      emit();
    },
    onError,
    "my carpool contacts",
    uid
  );
  const unsub3 = subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.rideRequests).where("uid", "==", uid),
    (docs) => {
      myRequests = docs;
      emit();
    },
    onError,
    "my ride requests",
    uid
  );
  const unsub4 = subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.rideRequests).where("driverUid", "==", uid),
    (docs) => {
      driverRequests = docs;
      emit();
    },
    onError,
    "driver ride requests",
    uid
  );

  return () => {
    unsub1();
    unsub2();
    unsub3();
    unsub4();
  };
}

export async function saveCarpoolInFirestore(carpool) {
  const { db } = await initFirebase();
  const { requests: _requests, phone, ...rest } = carpool;
  const createdAt = carpool.createdAt || Date.now();
  try {
    const batch = db.batch();
    batch.set(
      db.collection(COLLECTIONS.carpools).doc(String(carpool.id)),
      cleanFirestoreData({
        ...rest,
        acceptedCount: Number(rest.acceptedCount) || 0,
        eventId: normalizeIdValue(carpool.eventId),
        createdAt
      })
    );
    batch.set(
      db.collection(COLLECTIONS.carpoolContacts).doc(String(carpool.id)),
      cleanFirestoreData({
        rideId: String(carpool.id),
        uid: carpool.uid,
        phone: phone || "",
        createdAt
      })
    );
    await batch.commit();
  } catch (err) {
    logWriteError("save carpool", err, { id: carpool.id });
    throw safeError(err, "publish ride offer");
  }
}

export async function deleteCarpoolInFirestore(rideId, requestUids = [], notifs = []) {
  const { db } = await initFirebase();
  const ops = [
    (batch) => batch.delete(db.collection(COLLECTIONS.carpools).doc(String(rideId))),
    (batch) => batch.delete(db.collection(COLLECTIONS.carpoolContacts).doc(String(rideId)))
  ];
  requestUids.forEach((reqUid) => {
    ops.push((batch) => batch.delete(db.collection(COLLECTIONS.rideRequests).doc(`${rideId}_${reqUid}`)));
  });
  notifs.forEach((notif) => {
    if (notif?.id) {
      ops.push((batch) => batch.set(db.collection(COLLECTIONS.notifications).doc(String(notif.id)), cleanFirestoreData(notif)));
    }
  });
  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("delete carpool", err, { rideId });
    throw safeError(err, "cancel ride offer");
  }
}

export async function saveRideRequestInFirestore({ rideId, driverUid, eventId, uid, name, phone, note }) {
  const { db } = await initFirebase();
  const docId = `${rideId}_${uid}`;
  try {
    await db
      .collection(COLLECTIONS.rideRequests)
      .doc(docId)
      .set(
        cleanFirestoreData({
          id: docId,
          rideId,
          driverUid,
          eventId: normalizeIdValue(eventId),
          uid,
          name,
          phone,
          note: note || "",
          status: "pending",
          createdAt: Date.now(),
          updatedAt: Date.now()
        })
      );
  } catch (err) {
    logWriteError("save ride request", err, { docId });
    throw safeError(err, "request a ride seat");
  }
}

export async function updateRideRequestStatusInFirestore(rideId, requesterUid, status, driverPhone = "") {
  const { db, firebase } = await initFirebase();
  const docId = `${rideId}_${requesterUid}`;
  const reqRef = db.collection(COLLECTIONS.rideRequests).doc(docId);
  const rideRef = db.collection(COLLECTIONS.carpools).doc(String(rideId));
  try {
    const batch = db.batch();
    batch.update(
      reqRef,
      cleanFirestoreData({
        status,
        ...(status === "accepted" && driverPhone ? { driverPhone } : {}),
        updatedAt: Date.now()
      })
    );
    if (status === "accepted") {
      batch.update(rideRef, {
        acceptedCount: firebase.firestore.FieldValue.increment(1),
        updatedAt: Date.now()
      });
    }
    await batch.commit();
  } catch (err) {
    logWriteError("update ride request", err, { docId, status });
    throw safeError(err, "respond to ride request");
  }
}

export async function deleteRideRequestInFirestore(rideId, requesterUid) {
  const { db } = await initFirebase();
  const docId = `${rideId}_${requesterUid}`;
  try {
    await db.collection(COLLECTIONS.rideRequests).doc(docId).delete();
  } catch (err) {
    logWriteError("delete ride request", err, { docId });
    throw safeError(err, "cancel ride request");
  }
}

/* =====================================================================
   GALLERY
   ===================================================================== */

export function mergeGalleryWithDefaults(remoteItems = []) {
  const map = new Map();
  (Array.isArray(remoteItems) ? remoteItems : []).forEach((item) => {
    if (item?.id) map.set(String(item.id), { ...item, eventId: normalizeIdValue(item.eventId) });
  });
  const uploaded = [...map.values()].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  return [...uploaded, ...DEFAULT_GALLERY_ITEMS].slice(0, 60);
}

export function subscribeGallery(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  return subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.gallery),
    (docs) => onData(mergeGalleryWithDefaults(docs)),
    onError,
    "gallery",
    uid
  );
}

export async function saveGalleryItemsInFirestore(items) {
  const valid = items.filter((item) => {
    if (typeof item.src === "string" && item.src.length > MAX_INLINE_IMAGE_CHARS) {
      throw safeError({ code: "invalid-argument" }, "upload image (exceeds 900 KB Firestore document limit)");
    }
    return !!item?.id;
  });
  if (!valid.length) return;
  const { db } = await initFirebase();
  const ops = valid.map((item) => (batch) =>
    batch.set(
      db.collection(COLLECTIONS.gallery).doc(String(item.id)),
      cleanFirestoreData({
        ...item,
        eventId: normalizeIdValue(item.eventId),
        createdAt: item.createdAt || Date.now()
      })
    )
  );
  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("save gallery photos", err, { count: valid.length });
    throw safeError(err, "upload gallery photos");
  }
}

export async function deleteGalleryItemInFirestore(photoId) {
  const { db } = await initFirebase();
  try {
    await db.collection(COLLECTIONS.gallery).doc(String(photoId)).delete();
  } catch (err) {
    logWriteError("delete gallery photo", err, { photoId });
    throw safeError(err, "delete photo");
  }
}

/* =====================================================================
   FAVOURITES
   ===================================================================== */

export function subscribeFavourites(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  return subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.favourites).where("uid", "==", uid),
    (docs) => onData(docs.map((d) => normalizeIdValue(d.eventId))),
    onError,
    "favourites",
    uid
  );
}

export async function setFavouriteInFirestore(uid, eventId, active) {
  const { db } = await initFirebase();
  const docId = `${uid}_${String(eventId)}`;
  try {
    const ref = db.collection(COLLECTIONS.favourites).doc(docId);
    if (active) {
      await ref.set({ uid, eventId: normalizeIdValue(eventId), createdAt: Date.now() });
    } else {
      await ref.delete();
    }
  } catch (err) {
    logWriteError("update favourite", err, { docId, active });
    throw safeError(err, "update saved events");
  }
}

/* =====================================================================
   NOTIFICATIONS
   ===================================================================== */

export function subscribeNotifications(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  return subscribeCollectionQuery(
    (db) => db.collection(COLLECTIONS.notifications).where("targetUid", "==", uid),
    (docs) => {
      const sorted = docs
        .sort((a, b) => String(b.time || "").localeCompare(String(a.time || "")))
        .slice(0, 40);
      onData(sorted);
    },
    onError,
    "notifications",
    uid
  );
}

export async function saveNotificationInFirestore(notif) {
  const { db } = await initFirebase();
  try {
    await db
      .collection(COLLECTIONS.notifications)
      .doc(String(notif.id))
      .set(cleanFirestoreData(notif));
  } catch (err) {
    logWriteError("save notification", err, { id: notif.id });
  }
}

export async function markNotificationsReadInFirestore(ids) {
  if (!ids.length) return;
  const { db } = await initFirebase();
  const ops = ids.map((id) => (batch) =>
    batch.update(db.collection(COLLECTIONS.notifications).doc(String(id)), { read: true })
  );
  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("mark notifications read", err, { count: ids.length });
    throw safeError(err, "mark notifications read");
  }
}

export async function deleteNotificationsInFirestore(ids) {
  if (!ids.length) return;
  const { db } = await initFirebase();
  const ops = ids.map((id) => (batch) =>
    batch.delete(db.collection(COLLECTIONS.notifications).doc(String(id)))
  );
  try {
    await commitBatchedOps(db, ops);
  } catch (err) {
    logWriteError("clear notifications", err, { count: ids.length });
    throw safeError(err, "clear notifications");
  }
}

/* =====================================================================
   ACHIEVEMENTS
   ===================================================================== */

export function subscribeAchievements(uid, onData, onError) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return () => {};
  let cancelled = false;
  let unsubscribe = null;

  initFirebase()
    .then(({ auth, db }) => {
      if (cancelled || !auth?.currentUser || auth.currentUser.uid !== uid) return;
      unsubscribe = db
        .collection(COLLECTIONS.achievements)
        .doc(uid)
        .onSnapshot(
          (snap) => {
            onData(snap.exists ? snap.data() : null);
          },
          (err) => {
            console.error("[Campusly] Firestore achievements onSnapshot error:", err?.code, err?.message, err);
            if (onError) onError(err);
          }
        );
    })
    .catch((err) => {
      if (!cancelled && onError) onError(err);
    });

  return () => {
    cancelled = true;
    if (unsubscribe) {
      try {
        unsubscribe();
      } catch {
        // ignore
      }
    }
  };
}

export async function saveAchievementsInFirestore(uid, payload) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return;
  const { auth, db } = await initFirebase();
  if (!auth?.currentUser || auth.currentUser.uid !== uid) return;
  try {
    await db
      .collection(COLLECTIONS.achievements)
      .doc(uid)
      .set(cleanFirestoreData({ ...payload, uid, updatedAt: Date.now() }), { merge: true });
  } catch (err) {
    logWriteError("save achievements", err, { uid });
  }
}

/* =====================================================================
   ONE-TIME IDEMPOTENT LEGACY LOCALSTORAGE -> FIRESTORE MIGRATION
   ===================================================================== */

const MIGRATION_KEY = (uid) => `campuslyMigratedV2:${uid}`;

function readLegacyJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function clearLegacyDynamicStorage(uid) {
  const keysToRemove = [
    "campuslyEvents",
    "campuslyPassRegistry",
    "campuslyGalleryItems",
    "campuslyRides",
    "campuslyBusBookings",
    "campuslyCertTemplates",
    "campuslyRegistrations",
    "campuslyRegistrationDetails",
    "campuslyFavourites",
    `campuslyRegistrations:${uid}`,
    `campuslyRegistrationDetails:${uid}`,
    `campuslyNotifications:${uid}`,
    `campuslyFavourites:${uid}`
  ];
  keysToRemove.forEach((k) => localStorage.removeItem(k));
  for (let i = localStorage.length - 1; i >= 0; i -= 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith("campuslyCloudDirty:")) {
      localStorage.removeItem(key);
    }
  }
}

/**
 * Migrate any pre-existing localStorage dynamic/shared items for `uid` into Firestore
 * using deterministic document IDs and existence checks so no duplicates are created,
 * then purge dynamic keys so localStorage keeps UI preferences only.
 */
export async function migrateLegacyLocalDataToFirestore(uid, user) {
  if (!isFirebaseEnabled || !uid || uid === "guest") return;
  const { auth, db } = await initFirebase();
  if (!auth?.currentUser || auth.currentUser.uid !== uid) return;

  const alreadyMigrated = localStorage.getItem(MIGRATION_KEY(uid)) === "1";
  if (alreadyMigrated) {
    clearLegacyDynamicStorage(uid);
    return;
  }

  const writeIfMissing = async (colName, docId, data) => {
    const ref = db.collection(colName).doc(String(docId));
    const snap = await ref.get().catch(() => null);
    if (snap && snap.exists) return;
    await ref.set(cleanFirestoreData(data)).catch((err) => logWriteError(`migrate ${colName}`, err, { docId }));
  };

  try {
    const userSnap = await db.collection("users").doc(uid).get().catch(() => null);
    const isRealOrganiser = !!userSnap?.exists || !!user?.uid; // dual-role: any signed-in account may own events
    const legacyEvents = readLegacyJson("campuslyEvents", []);
    const eventOwnerMap = new Map();
    legacyEvents.forEach((ev) => {
      if (ev?.id !== undefined) eventOwnerMap.set(String(ev.id), ev.createdBy || "");
    });

    // 1. Custom events created by this user (any signed-in account; ownership via createdBy)
    if (isRealOrganiser) {
      for (const ev of legacyEvents) {
        if (ev && Number(ev.id) >= 1e12 && ev.createdBy === uid) {
          await writeIfMissing(COLLECTIONS.events, ev.id, {
            ...ev,
            registered: 0,
            createdAt: ev.createdAt || Number(ev.id) || Date.now(),
            updatedAt: Date.now()
          });
        }
      }
    }

    // 2. Registrations & passes (migrated together in an atomic batch to satisfy cross-existsAfter rules)
    const legacyRegs = [
      ...new Set([...readLegacyJson(`campuslyRegistrations:${uid}`, []), ...readLegacyJson("campuslyRegistrations", [])])
    ];
    const legacyDetails = {
      ...readLegacyJson("campuslyRegistrationDetails", {}),
      ...readLegacyJson(`campuslyRegistrationDetails:${uid}`, {})
    };
    const legacyPasses = readLegacyJson("campuslyPassRegistry", []);

    for (const evId of legacyRegs) {
      const det = legacyDetails[evId] || {};
      const pass = legacyPasses.find((p) => p.uid === uid && String(p.eventId) === String(evId));
      const passNo = pass?.passNo || `CP-${String(evId).padStart(2, "0")}-${String(user?.id || "042").slice(-3)}`;
      const evCreatedBy = eventOwnerMap.get(String(evId)) || "";
      const regRef = db.collection(COLLECTIONS.registrations).doc(`${uid}_${String(evId)}`);
      const passRef = db.collection(COLLECTIONS.passes).doc(String(passNo));
      const [regSnap, passSnap] = await Promise.all([regRef.get().catch(() => null), passRef.get().catch(() => null)]);
      if ((!regSnap || !regSnap.exists) && (!passSnap || !passSnap.exists)) {
        const batch = db.batch();
        batch.set(
          regRef,
          cleanFirestoreData({
            id: `${uid}_${String(evId)}`,
            uid,
            eventId: normalizeIdValue(evId),
            eventCreatedBy: evCreatedBy,
            passNo,
            userId: user?.id || "CLY-2026-042",
            ...det,
            registeredAt: pass?.registeredAt || new Date().toISOString()
          })
        );
        batch.set(
          passRef,
          cleanFirestoreData({
            ...(pass || {}),
            passNo,
            uid,
            userId: pass?.userId || user?.id || "CLY-2026-042",
            name: pass?.name || det.name || user?.name || "",
            email: pass?.email || det.email || user?.email || "",
            college: pass?.college || det.college || user?.college || "",
            mode: pass?.mode || det.mode || "individual",
            eventId: normalizeIdValue(evId),
            eventCreatedBy: evCreatedBy,
            registeredAt: pass?.registeredAt || new Date().toISOString(),
            attended: false,
            attendedAt: null,
            certificate: null
          })
        );
        await batch.commit().catch((err) => logWriteError("migrate registration+pass", err, { passNo }));
      }
    }

    for (const pass of legacyPasses) {
      if (!pass?.passNo) continue;
      const evCreatedBy = eventOwnerMap.get(String(pass.eventId)) || "";
      if (isRealOrganiser && evCreatedBy === uid) {
        if (pass.attended) {
          await writeIfMissing(COLLECTIONS.attendance, pass.passNo, {
            passNo: pass.passNo,
            eventId: normalizeIdValue(pass.eventId),
            uid: pass.uid,
            attendeeName: pass.name || "",
            attended: true,
            attendedAt: pass.attendedAt || new Date().toISOString(),
            markedBy: uid,
            eventCreatedBy: uid,
            updatedAt: Date.now()
          });
        }
        if (pass.certificate) {
          await writeIfMissing(COLLECTIONS.certificates, pass.passNo, {
            passNo: pass.passNo,
            eventId: normalizeIdValue(pass.eventId),
            uid: pass.uid,
            attendeeName: pass.name || "",
            ...pass.certificate,
            issuedBy: uid,
            eventCreatedBy: uid,
            issuedAt: Date.now()
          });
        }
      }
    }

    // 3. Bus bookings & private-safe seat counts
    for (const b of readLegacyJson("campuslyBusBookings", [])) {
      if (b?.id && b.uid === uid) {
        const ref = db.collection(COLLECTIONS.busBookings).doc(String(b.id));
        const snap = await ref.get().catch(() => null);
        if (!snap || !snap.exists) {
          await saveBusBookingInFirestore(b).catch((err) => logWriteError("migrate busBooking", err, { id: b.id }));
        }
      }
    }

    // 4. Carpools, private driver contacts & ride requests
    for (const ride of readLegacyJson("campuslyRides", [])) {
      if (!ride?.id) continue;
      const { requests: rideReqs, phone: ridePhone, ...rideRest } = ride;
      if (ride.uid === uid) {
        await writeIfMissing(COLLECTIONS.carpools, ride.id, {
          ...rideRest,
          acceptedCount: 0,
          eventId: normalizeIdValue(ride.eventId),
          createdAt: Date.now()
        });
        await writeIfMissing(COLLECTIONS.carpoolContacts, ride.id, {
          rideId: String(ride.id),
          uid,
          phone: ridePhone || "",
          createdAt: Date.now()
        });
      }
      for (const req of Array.isArray(rideReqs) ? rideReqs : []) {
        if (req?.uid === uid) {
          await writeIfMissing(COLLECTIONS.rideRequests, `${ride.id}_${req.uid}`, {
            id: `${ride.id}_${req.uid}`,
            rideId: ride.id,
            driverUid: ride.uid,
            eventId: normalizeIdValue(ride.eventId),
            ...req,
            status: "pending",
            createdAt: Date.now(),
            updatedAt: Date.now()
          });
        }
      }
    }

    // 5. Gallery uploads
    for (const item of readLegacyJson("campuslyGalleryItems", [])) {
      if (!item?.id || item.demo) continue;
      if (item.uid === uid && !(typeof item.src === "string" && item.src.length > MAX_INLINE_IMAGE_CHARS)) {
        await writeIfMissing(COLLECTIONS.gallery, item.id, {
          ...item,
          eventId: normalizeIdValue(item.eventId),
          createdAt: Date.now()
        });
      }
    }

    // 6. Certificate templates
    for (const tpl of readLegacyJson("campuslyCertTemplates", [])) {
      if (tpl?.id && !(typeof tpl.dataUrl === "string" && tpl.dataUrl.length > MAX_INLINE_IMAGE_CHARS)) {
        await writeIfMissing(COLLECTIONS.certTemplates, tpl.id, { ...tpl, uid });
      }
    }

    // 7. Notifications
    for (const notif of readLegacyJson(`campuslyNotifications:${uid}`, [])) {
      if (notif?.id) {
        await writeIfMissing(COLLECTIONS.notifications, notif.id, {
          id: String(notif.id),
          targetUid: uid,
          senderUid: uid,
          mode: notif.mode === "organiser" ? "organiser" : "attendee",
          title: String(notif.title || "Notification").slice(0, 100),
          text: String(notif.text || "Activity update").slice(0, 300),
          time: notif.time || new Date().toISOString(),
          read: false,
          createdAt: notif.createdAt || Date.now()
        });
      }
    }

    // 8. Favourites
    const legacyFavs = [
      ...new Set([...readLegacyJson(`campuslyFavourites:${uid}`, []), ...readLegacyJson("campuslyFavourites", [])])
    ];
    for (const evId of legacyFavs) {
      await writeIfMissing(COLLECTIONS.favourites, `${uid}_${String(evId)}`, {
        uid,
        eventId: normalizeIdValue(evId),
        createdAt: Date.now()
      });
    }

    localStorage.setItem(MIGRATION_KEY(uid), "1");
    clearLegacyDynamicStorage(uid);
  } catch (err) {
    console.error("[Campusly] Legacy data migration error:", err);
  }
}
