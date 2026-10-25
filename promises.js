/* =========================================================
   CAMPUSLY — JAVASCRIPT PROMISES
   Two features built on Promises (this file is loaded after script.js):

   1) CAMPUS PULSE  (home.html, below "Your campus, in one place")
      - 4 simulated "server" calls, each returns a Promise
      - Promise.all   -> wait for all four together
      - Promise.race  -> 5 s timeout so the page never hangs
      - async / await + try / catch / finally
   2) OWL POST      (after you register for an event: the green "You're in" popup)
      - new Promise(...) with resolve / reject
      - .then().catch().finally() chain
      - automatic retry: a failed delivery is re-sent (recursion on a rejected Promise)
   ========================================================= */
(function () {
  "use strict";

  /* ---------- tiny Promise helpers ---------- */
  // a Promise that resolves after `ms` milliseconds
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const jitter = (min, max) => min + Math.random() * (max - min);

  // Promise.race: whichever settles first wins -> the real work, or a rejection after `ms`
  function withTimeout(promise, ms, label) {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error(label + " took too long")), ms));
    return Promise.race([promise, timeout]);
  }

  /* =======================================================
     1) CAMPUS PULSE
     ======================================================= */
  // Each function pretends to be an API call (delay) and returns a Promise.
  // Only events that haven't happened yet count as "live" / "open".
  function liveEvents() {
    return visibleEvents().filter(e => !isPastEventDate(e.date));
  }
  function fetchEventCount() {
    return wait(jitter(500, 1200)).then(() => liveEvents().length);
  }
  function fetchSeatsLeft() {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try { resolve(liveEvents().reduce((sum, e) => sum + Math.max(0, (Number(e.seats) || 0) - (Number(e.registered) || 0)), 0)); }
        catch (err) { reject(err); }
      }, jitter(600, 1400));
    });
  }
  function fetchMine() {
    return wait(jitter(400, 1100)).then(() => {
      // organiser: sign-ups across THEIR OWN events only; attendee: registrations for events that still exist
      if (currentRole === "organiser") return events.filter(isOwnEvent).reduce((sum, e) => sum + (Number(e.registered) || 0), 0);
      return events.filter(e => registrations.includes(e.id)).length;
    });
  }
  function fetchFeatured() {
    return wait(jitter(700, 1500)).then(() => {
      // same event the home carousel opens on, skipping ones that already happened
      const first = liveEvents()[0];
      return first ? first.title : "Nothing yet";
    });
  }

  function pulseLabels() {
    const org = currentRole === "organiser";
    return [
      { key: "count", label: org ? "Events on campus" : "Live events", icon: "✦" },
      { key: "seats", label: "Seats still open", icon: "◈" },
      { key: "mine", label: org ? "Registrations to your events" : "Your registrations", icon: "✧" },
      { key: "next", label: "Featured event", icon: "❖", text: true }
    ];
  }

  function pulseSkeleton() {
    return pulseLabels().map(l => `<div class="pulse-tile is-skeleton"><span class="pulse-ico">${l.icon}</span><strong>&nbsp;</strong><small>${l.label}</small></div>`).join("");
  }

  function countUp(el, to) {
    const start = performance.now(), dur = 900;
    function step(now) {
      const t = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(to * eased).toLocaleString();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // async / await version of the same idea
  async function loadPulse(root) {
    const grid = root.querySelector(".pulse-grid"), status = root.querySelector(".pulse-status"), btn = root.querySelector(".pulse-refresh");
    root.classList.add("is-loading");
    btn.disabled = true;
    grid.innerHTML = pulseSkeleton();
    status.textContent = "Sending the owls out…";
    try {
      // Promise.all: resolves with all four values once EVERY promise has resolved
      const [count, seats, mine, next] = await withTimeout(Promise.all([fetchEventCount(), fetchSeatsLeft(), fetchMine(), fetchFeatured()]), 5000, "Campus Pulse");
      const values = { count, seats, mine, next };
      grid.innerHTML = pulseLabels().map(l => `<div class="pulse-tile"><span class="pulse-ico">${l.icon}</span><strong class="${l.text ? "is-text" : ""}" data-key="${l.key}">${l.text ? "" : "0"}</strong><small>${l.label}</small></div>`).join("");
      grid.querySelectorAll("strong").forEach(el => {
        const v = values[el.dataset.key];
        if (typeof v === "number") countUp(el, v); else el.textContent = v;
      });
      status.textContent = "Delivered by owl post · " + new Date().toLocaleTimeString();
    } catch (err) {
      grid.innerHTML = `<div class="pulse-error">The owls got lost: ${err.message}.</div>`;
      status.textContent = "Couldn't load the latest numbers.";
    } finally {
      root.classList.remove("is-loading");
      btn.disabled = false;
    }
  }

  function buildPulse(root) {
    root.innerHTML = `
      <div class="pulse-head">
        <div><p class="eyebrow">LIVE FROM THE OWLERY</p><h2>Campus <span>pulse.</span></h2></div>
        <button type="button" class="btn btn-outline pulse-refresh">Send owls again ↻</button>
      </div>
      <div class="pulse-grid"></div>
      <p class="pulse-foot"><span class="pulse-status"></span><span class="pulse-tech">Promise.all · Promise.race · async/await</span></p>`;
    root.querySelector(".pulse-refresh").addEventListener("click", () => loadPulse(root));
    loadPulse(root);
  }

  /* =======================================================
     2) OWL POST (registration confirmation)
     ======================================================= */
  // One delivery attempt. Resolves with a receipt, or rejects ~25% of the time.
  function deliverOwl(eventTitle) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() < 0.25) reject(new Error("The owl got lost in the fog"));
        else resolve({ id: "OWL-" + Math.random().toString(36).slice(2, 7).toUpperCase(), eventTitle, at: new Date() });
      }, jitter(900, 1600));
    });
  }

  // Retry = catch a rejection and return a NEW promise (up to `tries` times)
  function sendWithRetry(eventTitle, onRetry, tries) {
    tries = tries || 3;
    return deliverOwl(eventTitle).catch(err => {
      if (tries <= 1) throw err;           // out of owls -> pass the rejection on
      onRetry(err.message);
      return sendWithRetry(eventTitle, onRetry, tries - 1);
    });
  }

  function startOwlPost(eventId) {
    const ev = events.find(e => e.id === eventId);
    const host = document.querySelector("#modalContent .registration-success");
    if (!ev || !host) return;
    host.insertAdjacentHTML("beforeend", `<div class="owl-post"><span class="owl-post-bird">🦉</span><div><strong>Owl post</strong><small class="owl-post-text">Sending your confirmation letter…</small></div></div>`);
    const box = host.querySelector(".owl-post"), text = box.querySelector(".owl-post-text");

    sendWithRetry(ev.title, msg => { text.textContent = msg + " — sending another owl…"; })
      .then(receipt => {                       // fulfilled
        text.textContent = "Delivered ✓ · letter " + receipt.id;
        box.classList.add("ok");
        try { pushNotification(currentUid(), "attendee", "Owl post delivered", `Your confirmation letter for ${receipt.eventTitle} arrived (${receipt.id}).`); } catch (e) { /* notifications are optional */ }
      })
      .catch(err => {                          // rejected 3 times in a row
        text.textContent = "Couldn't deliver the letter (" + err.message + "). Your pass is still safe in the Wallet.";
        box.classList.add("fail");
      })
      .finally(() => box.classList.add("done")); // runs either way
  }

  // Hook into the existing registration flow without touching its code
  const originalSubmit = window.submitRegistration;
  if (typeof originalSubmit === "function") {
    window.submitRegistration = function (formEvent, id) {
      const already = registrations.includes(id);
      const result = originalSubmit.apply(this, arguments);
      if (!already && registrations.includes(id)) startOwlPost(id);
      return result;
    };
  }

  /* ---------- mount the pulse whenever the home page renders ---------- */
  function mount() {
    const el = document.getElementById("campusPulse");
    if (el && !el.dataset.ready) { el.dataset.ready = "1"; buildPulse(el); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
})();
