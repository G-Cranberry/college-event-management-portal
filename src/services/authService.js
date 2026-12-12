import { CAMPUSLY_FIREBASE } from "./firebaseConfig";

const cfg = CAMPUSLY_FIREBASE;
const useFirebase = !!(cfg && cfg.apiKey && cfg.projectId && !/YOUR_/i.test(cfg.apiKey));
const mode = useFirebase ? "firebase" : "local";
const FIREBASE_VERSION = "10.12.5";

const PROFILE_CACHE_PREFIX = "campuslyProfileCache:";

const store = {
  getUser() {
    try {
      return JSON.parse(localStorage.getItem("campuslyUser") || "null");
    } catch {
      return null;
    }
  },
  getCachedProfile(uid) {
    if (!uid) return null;
    try {
      const fromMap = JSON.parse(localStorage.getItem(PROFILE_CACHE_PREFIX + uid) || "null");
      if (fromMap && fromMap.uid === uid) return fromMap;
    } catch {
      // ignore parse errors
    }
    const current = this.getUser();
    return current && current.uid === uid ? current : null;
  },
  setCachedProfile(profile) {
    if (!profile || !profile.uid) return;
    try {
      localStorage.setItem(PROFILE_CACHE_PREFIX + profile.uid, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  },
  setUser(profile) {
    localStorage.setItem("campuslyUser", JSON.stringify(profile));
    localStorage.setItem("campuslyRole", profile.role || "attendee");
    this.setCachedProfile(profile);
  },
  clear() {
    localStorage.removeItem("campuslyUser");
    localStorage.removeItem("campuslyRole");
  }
};

const clean = (value) => String(value || "").trim();
const normEmail = (value) => clean(value).toLowerCase();
const makeId = () => `CLY-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
const joinedLabel = () => new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" });
const fail = (message) => {
  const e = new Error(message);
  e.friendly = true;
  return e;
};
const academic = (i) => ({ rollNo: clean(i.rollNo), degree: clean(i.degree), year: clean(i.year) });

function validateSignup({ name, email, college, rollNo, degree, year, password, role }) {
  if (!clean(name) || !clean(college)) throw fail("Please fill in your name and college.");
  if (!clean(rollNo)) throw fail("Enter your roll number.");
  if (!clean(degree)) throw fail("Enter your degree.");
  if (!/^[1-9]$/.test(clean(year))) throw fail("Select your year.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail(email))) throw fail("Enter a valid email address.");
  if (!password || password.length < 8) throw fail("Password must be at least 8 characters.");
  if (!["attendee", "organiser"].includes(role)) throw fail("Choose a role.");
}

/* ------------------------- LOCAL PROVIDER ------------------------- */
const localProvider = (() => {
  const ACCOUNTS = "campuslyAccounts";
  const SESSION = "campuslySession";
  const accounts = () => {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNTS) || "{}");
    } catch {
      return {};
    }
  };
  const save = (data) => localStorage.setItem(ACCOUNTS, JSON.stringify(data));
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

  async function hash(password, saltB64) {
    if (!window.crypto || !crypto.subtle) {
      throw fail("Secure sign-in needs https or localhost.");
    }
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: 150000 },
      key,
      256
    );
    return b64(bits);
  }

  return {
    async ready() {
      const email = localStorage.getItem(SESSION);
      const account = email && accounts()[email];
      if (!account) {
        store.clear();
        return null;
      }
      const cached = store.getUser();
      const profile = cached && cached.uid === email ? cached : { ...account.profile, uid: email };
      store.setUser(profile);
      return profile;
    },
    async signUp(input) {
      validateSignup(input);
      const email = normEmail(input.email);
      const all = accounts();
      if (all[email]) throw fail("An account with this email already exists. Try signing in.");
      const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      const profile = {
        name: clean(input.name),
        email,
        college: clean(input.college),
        ...academic(input),
        role: input.role,
        id: makeId(),
        joined: joinedLabel()
      };
      all[email] = { salt, hash: await hash(input.password, salt), profile };
      save(all);
      localStorage.setItem(SESSION, email);
      const session = { ...profile, uid: email };
      store.setUser(session);
      return session;
    },
    async signIn(emailRaw, password) {
      const email = normEmail(emailRaw);
      const account = accounts()[email];
      const check = account ? await hash(password, account.salt) : null;
      if (!account || check !== account.hash) throw fail("Incorrect email or password.");
      localStorage.setItem(SESSION, email);
      const session = { ...account.profile, uid: email };
      store.setUser(session);
      return session;
    },
    async google() {
      throw fail("Google sign-in needs Firebase. Configure src/services/firebaseConfig.js.");
    },
    async reset() {
      throw fail("Password reset needs Firebase. In local mode, create a new account with another email.");
    },
    async signOut() {
      localStorage.removeItem(SESSION);
      store.clear();
    },
    async syncProfile(profile) {
      store.setCachedProfile(profile);
      const email = localStorage.getItem(SESSION);
      const all = accounts();
      if (!email || !all[email]) return;
      const { uid: _uid, ...rest } = profile;
      all[email].profile = { ...all[email].profile, ...rest };
      save(all);
    }
  };
})();

/* ------------------------ FIREBASE PROVIDER ------------------------ */
const remoteProvider = (() => {
  let auth;
  let db;
  let loading;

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
      el.onerror = () => reject(fail("Couldn't load Firebase. Check your internet connection."));
      document.head.appendChild(el);
    });
  }

  function init() {
    if (!loading) {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
      loading = Promise.all([
        loadScript(base + "firebase-app-compat.js"),
        loadScript(base + "firebase-auth-compat.js"),
        loadScript(base + "firebase-firestore-compat.js")
      ]).then(() => {
        if (!window.firebase.apps.length) window.firebase.initializeApp(cfg);
        auth = window.firebase.auth();
        db = window.firebase.firestore();
      });
    }
    return loading;
  }

  const USER_BASES = [
    "campuslyRegistrations",
    "campuslyRegistrationDetails",
    "campuslyCertificates",
    "campuslyAttendanceStats",
    "campuslyAttendanceRecords"
  ];
  const SHARED_KEYS = [
    "campuslyEvents",
    "campuslyPassRegistry",
    "campuslyGalleryItems",
    "campuslyRides",
    "campuslyBusBookings"
  ];
  const DIRTY = (key) => `campuslyCloudDirty:${key}`;
  let cloudUid = null;
  let cloudLive = false;
  let cloudChanged = false;
  const earlyWrites = new Set();
  const rawSet = Storage.prototype.setItem;
  const rawRemove = Storage.prototype.removeItem;

  function mergeEvents(remoteList, localList) {
    const out = new Map();
    (Array.isArray(remoteList) ? remoteList : []).forEach((e) => e && out.set(String(e.id), e));
    (Array.isArray(localList) ? localList : []).forEach((e) => e && out.set(String(e.id), e));
    const all = [...out.values()];
    const mine = all.filter((e) => Number(e.id) >= 1e12).sort((x, y) => Number(y.id) - Number(x.id));
    return [...mine, ...all.filter((e) => !(Number(e.id) >= 1e12))];
  }

  const parseList = (s) => {
    try {
      const v = JSON.parse(s);
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };

  function target(key) {
    if (SHARED_KEYS.includes(key)) return { ref: db.collection("shared").doc(key), field: "value" };
    let m = key.match(/^(campuslyRegistrations|campuslyRegistrationDetails|campuslyCertificates|campuslyAttendanceStats|campuslyAttendanceRecords):(.+)$/);
    if (m && m[2] === cloudUid) return { ref: db.collection("userData").doc(cloudUid), field: m[1] };
    m = key.match(/^campuslyNotifications:(.+)$/);
    if (m) return { ref: db.collection("notifs").doc(m[1]), field: "value" };
    return null;
  }

  function push(key) {
    const t = target(key);
    if (!t) return Promise.resolve();
    const value = localStorage.getItem(key);
    if (value === null) return Promise.resolve();
    if (key === "campuslyEvents") {
      return db
        .runTransaction(async (tx) => {
          const snap = await tx.get(t.ref);
          const remote = snap.exists && typeof snap.data().value === "string" ? snap.data().value : "[]";
          const merged = JSON.stringify(mergeEvents(parseList(remote), parseList(value)));
          tx.set(t.ref, { value: merged, updatedAt: Date.now() }, { merge: true });
          return merged;
        })
        .then((merged) => {
          if (localStorage.getItem(key) === value) {
            rawRemove.call(localStorage, DIRTY(key));
            if (merged !== value) {
              rawSet.call(localStorage, key, merged);
              cloudChanged = true;
              window.dispatchEvent(new Event("campusly:cloud"));
            }
          }
        })
        .catch(() => {});
    }
    return t.ref
      .set({ [t.field]: value, updatedAt: Date.now() }, { merge: true })
      .then(() => {
        if (localStorage.getItem(key) === value) rawRemove.call(localStorage, DIRTY(key));
      })
      .catch(() => {});
  }

  function patchStorage() {
    if (Storage.prototype.setItem !== rawSet) return;
    Storage.prototype.setItem = function (key, value) {
      rawSet.call(this, key, value);
      if (this !== window.localStorage || typeof key !== "string") return;
      if (!cloudLive) {
        earlyWrites.add(key);
        return;
      }
      if (target(key)) {
        rawSet.call(this, DIRTY(key), "1");
        push(key);
      }
    };
  }

  function mergeById(remoteList, localList, keyField = "id") {
    const out = new Map();
    (Array.isArray(remoteList) ? remoteList : []).forEach((item) => {
      if (item && item[keyField] !== undefined) out.set(String(item[keyField]), item);
    });
    (Array.isArray(localList) ? localList : []).forEach((item) => {
      if (item && item[keyField] !== undefined) out.set(String(item[keyField]), item);
    });
    return [...out.values()];
  }

  let watching = false;
  let watchUnsubs = [];
  function stopWatching() {
    watchUnsubs.forEach((unsub) => {
      try {
        unsub();
      } catch {
        // ignore unsubscribe errors
      }
    });
    watchUnsubs = [];
    watching = false;
    cloudLive = false;
    cloudUid = null;
  }

  function watchEvents() {
    if (watching) return;
    watching = true;
    SHARED_KEYS.forEach((docKey) => {
      const unsub = db
        .collection("shared")
        .doc(docKey)
        .onSnapshot(
          (snap) => {
            if (snap.metadata.hasPendingWrites || !snap.exists) return;
            const remote = snap.data().value;
            const local = localStorage.getItem(docKey);
            if (typeof remote !== "string" || remote === local) return;
            const isDirty = !!localStorage.getItem(DIRTY(docKey));
            let nextVal = remote;
            if (docKey === "campuslyEvents") {
              const localList = parseList(local);
              const remoteList = parseList(remote);
              if (isDirty) {
                nextVal = JSON.stringify(mergeEvents(remoteList, localList));
              } else {
                const remoteIds = new Set(remoteList.map((e) => e && String(e.id)));
                const unsynced = localList.filter((e) => e && Number(e.id) >= 1e12 && !remoteIds.has(String(e.id)));
                nextVal = JSON.stringify(mergeEvents(remoteList, unsynced));
              }
            } else if (docKey === "campuslyGalleryItems" && isDirty) {
              nextVal = JSON.stringify(mergeById(parseList(remote), parseList(local), "id"));
            } else if (docKey === "campuslyPassRegistry" && isDirty) {
              nextVal = JSON.stringify(mergeById(parseList(remote), parseList(local), "passNo"));
            }
            if (nextVal === local) return;
            rawSet.call(localStorage, docKey, nextVal);
            cloudChanged = true;
            window.dispatchEvent(new Event("campusly:cloud"));
          },
          () => {}
        );
      watchUnsubs.push(unsub);
    });
  }

  function flushDirty() {
    if (!cloudLive) return;
    SHARED_KEYS.forEach((key) => {
      if (localStorage.getItem(DIRTY(key))) push(key);
    });
  }

  window.addEventListener("online", flushDirty);
  window.addEventListener("focus", flushDirty);

  async function hydrate(uid) {
    stopWatching();
    cloudUid = uid;
    const get = (ref) => ref.get().then((s) => (s.exists ? s.data() : null)).catch(() => null);
    const [userDoc, notifDoc, ...sharedDocs] = await Promise.all([
      get(db.collection("userData").doc(uid)),
      get(db.collection("notifs").doc(uid)),
      ...SHARED_KEYS.map((k) => get(db.collection("shared").doc(k)))
    ]);
    const jobs = [];
    const apply = (key, doc, field) => {
      const remote = doc && typeof doc[field] === "string" ? doc[field] : null;
      const local = localStorage.getItem(key);
      if (key === "campuslyEvents" && remote !== null && local !== null && remote !== local) {
        const remoteList = parseList(remote);
        const localList = parseList(local);
        const keepLocalEdits = localStorage.getItem(DIRTY(key)) || earlyWrites.has(key);
        const remoteIds = new Set(remoteList.map((e) => e && String(e.id)));
        const fallbackCustom = keepLocalEdits
          ? localList
          : localList.filter((e) => e && Number(e.id) >= 1e12 && !remoteIds.has(String(e.id)));
        const merged = JSON.stringify(mergeEvents(remoteList, fallbackCustom));
        if (merged !== local) cloudChanged = true;
        rawSet.call(localStorage, key, merged);
        if (merged !== remote) jobs.push(["push", key]);
      } else if (key === "campuslyGalleryItems" && remote !== null && local !== null && remote !== local) {
        const merged = JSON.stringify(
          mergeById(parseList(remote), localStorage.getItem(DIRTY(key)) || earlyWrites.has(key) ? parseList(local) : [], "id")
        );
        if (merged !== local) cloudChanged = true;
        rawSet.call(localStorage, key, merged);
        if (merged !== remote) jobs.push(["push", key]);
      } else if ((localStorage.getItem(DIRTY(key)) || earlyWrites.has(key)) && local !== null) {
        jobs.push(["push", key]);
      } else if (remote !== null) {
        if (remote !== local) cloudChanged = true;
        rawSet.call(localStorage, key, remote);
      } else if (local !== null) {
        jobs.push(["push", key]);
      }
    };
    USER_BASES.forEach((base) => apply(`${base}:${uid}`, userDoc, base));
    apply(`campuslyNotifications:${uid}`, notifDoc, "value");
    SHARED_KEYS.forEach((k, i) => apply(k, sharedDocs[i], "value"));
    earlyWrites.clear();
    cloudLive = true;
    await Promise.all(jobs.map(([, key]) => push(key)));
    watchEvents();
  }

  if (useFirebase) patchStorage();

  const toSession = (user, profile) => ({ ...profile, uid: user.uid, email: user.email || profile.email });

  function mergeProfileData(base, remote, localBackup) {
    const merged = { ...base, ...(remote || {}) };
    if (!localBackup) return merged;
    const localTs = Number(localBackup.profileUpdatedAt) || 0;
    const remoteTs = Number(remote?.profileUpdatedAt) || 0;
    const editableKeys = ["name", "college", "rollNo", "degree", "year", "avatar", "id", "joined"];
    if (localTs > remoteTs) {
      editableKeys.forEach((k) => {
        if (k === "avatar") {
          if (localBackup.avatar !== undefined) merged.avatar = localBackup.avatar;
        } else if (clean(localBackup[k])) {
          merged[k] = clean(localBackup[k]);
        }
      });
      merged.profileUpdatedAt = localTs;
    } else {
      editableKeys.forEach((k) => {
        if (k === "avatar") {
          if (!merged.avatar && localBackup.avatar) merged.avatar = localBackup.avatar;
        } else if (!clean(merged[k]) && clean(localBackup[k])) {
          merged[k] = clean(localBackup[k]);
        }
      });
    }
    return merged;
  }

  async function loadProfile(user, defaults = {}) {
    const localBackup = store.getCachedProfile(user.uid);
    const fallbackProfile = {
      name: defaults.name || user.displayName || (user.email || "").split("@")[0] || "Campusly Member",
      email: user.email || "",
      college: defaults.college || "",
      rollNo: clean(defaults.rollNo),
      degree: clean(defaults.degree),
      year: clean(defaults.year),
      role: defaults.role || localBackup?.role || "attendee",
      id: localBackup?.id || makeId(),
      joined: localBackup?.joined || joinedLabel()
    };
    try {
      const ref = db.collection("users").doc(user.uid);
      const snap = await ref.get();
      if (snap.exists) {
        const remote = snap.data();
        const merged = mergeProfileData(fallbackProfile, remote, localBackup);
        const needsSync =
          (localBackup && Number(localBackup.profileUpdatedAt) > (Number(remote?.profileUpdatedAt) || 0)) ||
          ["college", "rollNo", "degree", "year"].some((k) => !clean(remote?.[k]) && clean(merged[k]));
        if (needsSync) {
          const { uid: _uid, ...toSave } = merged;
          ref.set({ ...toSave, role: remote.role || merged.role || "attendee" }, { merge: true }).catch(() => {});
        }
        return toSession(user, merged);
      }
      const merged = mergeProfileData(fallbackProfile, null, localBackup);
      const { uid: _uid, ...toCreate } = merged;
      await ref.set(toCreate).catch(() => {});
      return toSession(user, merged);
    } catch {
      const merged = mergeProfileData(fallbackProfile, null, localBackup);
      return toSession(user, merged);
    }
  }

  function friendly(err) {
    const map = {
      "auth/email-already-in-use": "An account with this email already exists. Try signing in.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/weak-password": "Password must be at least 8 characters.",
      "auth/user-not-found": "Incorrect email or password.",
      "auth/wrong-password": "Incorrect email or password.",
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/invalid-login-credentials": "Incorrect email or password.",
      "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
      "auth/network-request-failed": "Network error. Check your connection and try again.",
      "auth/popup-closed-by-user": "Google sign-in was cancelled.",
      "auth/cancelled-popup-request": "Google sign-in was cancelled.",
      "auth/popup-blocked": "Your browser blocked the Google sign-in popup. Allow popups and try again.",
      "auth/unauthorized-domain": `Firebase doesn't trust "${window.location.hostname || "this page"}" yet. Add it in Firebase Authentication → Settings → Authorized domains.`,
      "auth/operation-not-allowed": "This sign-in method isn't enabled in Firebase yet.",
      "auth/user-disabled": "This account has been disabled.",
      "auth/internal-error": "Something went wrong on the sign-in service. Try again.",
      "auth/invalid-api-key": "The Firebase API key is invalid.",
      "auth/configuration-not-found": "Authentication isn't set up in this Firebase project yet.",
      unavailable: "Can't reach Firestore right now. Check your connection and try again.",
      "permission-denied": "Firestore rejected the request. Check the security rules in SETUP-AUTH.md."
    };
    return map[err && err.code] ? fail(map[err.code]) : err;
  }

  const wrap = (fn) => async (...args) => {
    try {
      await init();
      return await fn(...args);
    } catch (err) {
      throw friendly(err);
    }
  };

  return {
    cloudChanged: () => {
      const c = cloudChanged;
      cloudChanged = false;
      return c;
    },
    ready: () =>
      init()
        .then(async () => {
          let redirectCred = null;
          try {
            redirectCred = await auth.getRedirectResult();
          } catch (err) {
            try {
              sessionStorage.setItem("campuslyGoogleError", friendly(err).message || "Google sign-in failed.");
            } catch {
              // ignore storage errors
            }
          }
          if (redirectCred && redirectCred.user) {
            let preferredRole = "attendee";
            try {
              const savedRole = sessionStorage.getItem("campuslyGoogleRole");
              if (savedRole === "organiser" || savedRole === "attendee") preferredRole = savedRole;
              sessionStorage.removeItem("campuslyGoogleRole");
            } catch {
              // ignore storage errors
            }
            const session = await loadProfile(redirectCred.user, {
              name:
                redirectCred.user.displayName ||
                (redirectCred.user.email || "").split("@")[0] ||
                "Campusly Member",
              role: preferredRole
            });
            store.setUser(session);
            try {
              await hydrate(redirectCred.user.uid);
            } catch {
              // Stay signed in with cached local data
            }
            return session;
          }
          return new Promise((resolve) => {
            let first = true;
            auth.onAuthStateChanged(async (user) => {
              if (first) {
                first = false;
                if (!user) {
                  store.clear();
                  resolve(null);
                  return;
                }
                try {
                  let profile;
                  try {
                    profile = await loadProfile(user);
                  } catch {
                    const cached = store.getUser();
                    profile =
                      cached && cached.uid === user.uid
                        ? cached
                        : toSession(user, {
                            name: user.displayName || (user.email || "").split("@")[0] || "Campusly Member",
                            email: user.email || "",
                            college: "",
                            role: "attendee",
                            id: makeId(),
                            joined: joinedLabel()
                          });
                  }
                  store.setUser(profile);
                  try {
                    await hydrate(user.uid);
                  } catch {
                    // Stay signed in with cached local data
                  }
                  resolve(profile);
                } catch {
                  store.clear();
                  resolve(null);
                }
              } else if (!user) {
                store.clear();
                window.dispatchEvent(new Event("campusly:signed-out"));
              }
            });
          });
        })
        .catch(() => store.getUser()),
    signUp: wrap(async (input) => {
      validateSignup(input);
      const email = normEmail(input.email);
      const cred = await auth.createUserWithEmailAndPassword(email, input.password);
      await cred.user.updateProfile({ displayName: clean(input.name) });
      const profile = {
        name: clean(input.name),
        email,
        college: clean(input.college),
        ...academic(input),
        role: input.role,
        id: makeId(),
        joined: joinedLabel()
      };
      try {
        await db.collection("users").doc(cred.user.uid).set(profile);
      } catch {
        // Keep session working locally if Firestore rules reject profile write
      }
      cred.user.sendEmailVerification().catch(() => {});
      const session = toSession(cred.user, profile);
      store.setUser(session);
      try {
        await hydrate(cred.user.uid);
      } catch {
        // Continue cleanly
      }
      return session;
    }),
    signIn: wrap(async (emailRaw, password) => {
      const email = normEmail(emailRaw);
      try {
        const cred = await auth.signInWithEmailAndPassword(email, password);
        const session = await loadProfile(cred.user);
        store.setUser(session);
        try {
          await hydrate(cred.user.uid);
        } catch {
          // Continue with local cache if Firestore sync fails
        }
        return session;
      } catch (err) {
        const localAttempt = await localProvider.signIn(email, password).catch(() => null);
        if (localAttempt) return localAttempt;
        throw err;
      }
    }),
    google: wrap(async (options = {}) => {
      const requestedRole = options?.role === "organiser" ? "organiser" : "attendee";
      try {
        sessionStorage.setItem("campuslyGoogleRole", requestedRole);
      } catch {
        // ignore storage errors
      }
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      let cred;
      try {
        cred = await auth.signInWithPopup(provider);
      } catch (err) {
        if (err && (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment")) {
          await auth.signInWithRedirect(provider);
          return { redirected: true };
        }
        throw err;
      }
      try {
        sessionStorage.removeItem("campuslyGoogleRole");
      } catch {
        // ignore storage errors
      }
      const session = await loadProfile(cred.user, {
        name: cred.user.displayName || (cred.user.email || "").split("@")[0] || "Campusly Member",
        role: requestedRole
      });
      store.setUser(session);
      try {
        await hydrate(cred.user.uid);
      } catch {
        // Continue with local session if Firestore is unreachable
      }
      return session;
    }),
    reset: wrap(async (email) => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail(email))) throw fail("Enter your email address first.");
      await auth.sendPasswordResetEmail(normEmail(email));
    }),
    signOut: wrap(async () => {
      stopWatching();
      await auth.signOut();
      store.clear();
    }),
    syncProfile: wrap(async (profile) => {
      store.setCachedProfile(profile);
      const user = auth.currentUser;
      if (!user) {
        await localProvider.syncProfile(profile);
        return;
      }
      const ref = db.collection("users").doc(user.uid);
      const { uid: _uid, role: _role, ...rest } = profile;
      const payload = {
        ...rest,
        name: clean(rest.name),
        college: clean(rest.college),
        rollNo: clean(rest.rollNo),
        degree: clean(rest.degree),
        year: clean(rest.year),
        profileUpdatedAt: rest.profileUpdatedAt || Date.now()
      };
      const snap = await ref.get().catch(() => null);
      if (!snap || !snap.exists) {
        await ref.set({
          ...payload,
          role: profile.role === "organiser" ? "organiser" : "attendee"
        });
      } else {
        const existingRole = snap.data()?.role;
        await ref.set(
          {
            ...payload,
            ...(existingRole ? { role: existingRole } : {})
          },
          { merge: true }
        );
      }
    })
  };
})();

const provider = useFirebase ? remoteProvider : localProvider;

export const CampuslyAuth = {
  mode,
  ready: () => Promise.resolve().then(() => provider.ready()),
  signUp: (input) => provider.signUp(input),
  signIn: (email, password) => provider.signIn(email, password),
  signInWithGoogle: (options) => (useFirebase ? remoteProvider.google(options) : localProvider.google()),
  resetPassword: (email) => provider.reset(email),
  signOut: () => provider.signOut(),
  syncProfile: (profile) => Promise.resolve(provider.syncProfile(profile)).catch(() => {}),
  cloudChanged: () => (provider.cloudChanged ? provider.cloudChanged() : false)
};
