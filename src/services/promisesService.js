import { isPastEventDate } from "../utils/dates";

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const jitter = (min, max) => min + Math.random() * (max - min);

export function withTimeout(promise, ms, label) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`${label} took too long`)), ms)
  );
  return Promise.race([promise, timeout]);
}

export async function fetchCampusPulseData({ events, registrations, role, uid }) {
  const liveEvents = events.filter((e) => !isPastEventDate(e.date));
  const isOwn = (e) => !!e.createdBy && e.createdBy === uid;

  const fetchEventCount = () => wait(jitter(450, 950)).then(() => liveEvents.length);

  const fetchSeatsLeft = () =>
    new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(
            liveEvents.reduce(
              (sum, e) => sum + Math.max(0, (Number(e.seats) || 0) - (Number(e.registered) || 0)),
              0
            )
          );
        } catch (err) {
          reject(err);
        }
      }, jitter(520, 1100));
    });

  const fetchMine = () =>
    wait(jitter(400, 900)).then(() => {
      if (role === "organiser") {
        return events.filter(isOwn).reduce((sum, e) => sum + (Number(e.registered) || 0), 0);
      }
      return events.filter((e) => registrations.includes(e.id)).length;
    });

  const fetchFeatured = () =>
    wait(jitter(550, 1150)).then(() => {
      const first = liveEvents[0];
      return first ? first.title : "Nothing yet";
    });

  const [count, seats, mine, next] = await withTimeout(
    Promise.all([fetchEventCount(), fetchSeatsLeft(), fetchMine(), fetchFeatured()]),
    5000,
    "Campus Pulse"
  );

  return { count, seats, mine, next };
}

function deliverOwlAttempt(eventTitle) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < 0.25) {
        reject(new Error("The owl got lost in the fog"));
      } else {
        resolve({
          id: "OWL-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
          eventTitle,
          at: new Date()
        });
      }
    }, jitter(800, 1400));
  });
}

export function sendOwlWithRetry(eventTitle, onRetry, tries = 3) {
  return deliverOwlAttempt(eventTitle).catch((err) => {
    if (tries <= 1) throw err;
    onRetry?.(err.message);
    return sendOwlWithRetry(eventTitle, onRetry, tries - 1);
  });
}

export function readFileAsDataURL(file, { compress = true, maxDim = 1080, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = reader.result;
      if (!compress || !file.type.startsWith("image/") || /svg/i.test(file.type)) {
        resolve(raw);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL("image/jpeg", quality));
        } catch {
          resolve(raw);
        }
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}
