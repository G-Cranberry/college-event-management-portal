export const CERT_THEMES = {
  Technical: { name: "Circuit", bg: "#0f1b17", bg2: "#17302a", ink: "#eaf7ee", accent: "#f0c24b", sub: "#9fc3b0", motif: "circuit" },
  Cultural: { name: "Rangoli", bg: "#fbf1e4", bg2: "#f6dcc0", ink: "#3b1d12", accent: "#c4572b", sub: "#8a5a44", motif: "rangoli" },
  Sports: { name: "Podium", bg: "#10202e", bg2: "#1b3a52", ink: "#f4f8fb", accent: "#ffb703", sub: "#9db8cc", motif: "stripes" },
  Academic: { name: "Scholar", bg: "#f3f0e8", bg2: "#e4e0d2", ink: "#171613", accent: "#8a6d2f", sub: "#6b685f", motif: "laurel" },
  Art: { name: "Palette", bg: "#fff6f2", bg2: "#fadcd2", ink: "#2a1a22", accent: "#d6336c", sub: "#8c5d6e", motif: "blobs" },
  Music: { name: "Rhythm", bg: "#1a1226", bg2: "#2e1d46", ink: "#f6f0ff", accent: "#b794f6", sub: "#a897c4", motif: "waves" }
};

export const BUILTIN_CERT_TEMPLATES = [
  { id: "category", name: "Category Signature", desc: "Matches the event's category palette" },
  { id: "cream-maroon", name: "Parchment & Maroon", desc: "Warm archival cream with burgundy seal" },
  { id: "midnight-crest", name: "Midnight Crest", desc: "Deep obsidian slate with brushed gold" }
];

export const POSTER_THEMES = {
  "cream-maroon": { name: "Cream & Maroon", bg1: "#f5ede0", bg2: "#e8dac2", ink: "#2d1a14", accent: "#5b1a28", sub: "#6f5646", gold: "#b88735" },
  midnight: { name: "Midnight Hogwarts", bg1: "#0e101f", bg2: "#1b1430", ink: "#f7f1e3", accent: "#e5c37a", sub: "#c2b6d9", gold: "#cfa355" },
  crimson: { name: "Gryffindor Velvet", bg1: "#2a0c14", bg2: "#5b1a28", ink: "#fff4e4", accent: "#f0c24b", sub: "#e5c9bc", gold: "#f0c24b" },
  emerald: { name: "Slytherin Vault", bg1: "#091c15", bg2: "#163b2d", ink: "#eef8f2", accent: "#9be5c4", sub: "#a7cbba", gold: "#d8b36a" }
};

export function certTheme(category, templateId) {
  if (templateId === "cream-maroon") {
    return { name: "Parchment & Maroon", bg: "#f5ede0", bg2: "#e8dac2", ink: "#2d1a14", accent: "#5b1a28", sub: "#6a4c3e", motif: "laurel" };
  }
  if (templateId === "midnight-crest") {
    return { name: "Midnight Crest", bg: "#0d0f1c", bg2: "#1c1732", ink: "#f6efe0", accent: "#d8b36a", sub: "#b8afd0", motif: "circuit" };
  }
  return CERT_THEMES[category] || { name: "Classic", bg: "#f3f0e8", bg2: "#e8eddf", ink: "#171613", accent: "#6b8f5e", sub: "#77756e", motif: "laurel" };
}

export function escapeSvg(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function certMotif(t, W, H) {
  const a = t.accent;
  switch (t.motif) {
    case "circuit":
      return `<g stroke="${a}" stroke-width="2" fill="none" opacity=".35"><path d="M40 120h120v60h80M40 200h70v80M${W - 40} ${H - 120}h-120v-60h-80M${W - 40} ${H - 200}h-70v-80"/></g><g fill="${a}" opacity=".6"><circle cx="240" cy="180" r="6"/><circle cx="110" cy="280" r="6"/><circle cx="${W - 240}" cy="${H - 180}" r="6"/><circle cx="${W - 110}" cy="${H - 280}" r="6"/></g>`;
    case "rangoli":
      return [
        [90, 90],
        [W - 90, 90],
        [90, H - 90],
        [W - 90, H - 90]
      ]
        .map(
          ([x, y]) =>
            `<g transform="translate(${x} ${y})" fill="${a}" opacity=".35">${[0, 45, 90, 135]
              .map((r) => `<ellipse rx="10" ry="40" transform="rotate(${r})"/>`)
              .join("")}<circle r="8" fill="${t.ink}" opacity=".6"/></g>`
        )
        .join("");
    case "stripes":
      return `<g fill="${a}" opacity=".85"><path d="M0 0h${W}v22H0z"/><path d="M0 ${H - 22}h${W}v22H0z"/></g><g fill="${t.sub}" opacity=".25"><path d="M0 40h${W}v6H0z"/><path d="M0 ${H - 46}h${W}v6H0z"/></g>`;
    case "laurel":
      return [60, W - 60]
        .map(
          (x, i) =>
            `<g transform="translate(${x} ${H / 2}) scale(${i ? -1 : 1} 1)" fill="${a}" opacity=".4">${[-120, -80, -40, 0, 40, 80, 120]
              .map((y) => `<ellipse cx="${Math.abs(y) / 6}" cy="${y}" rx="26" ry="9" transform="rotate(${y / 3} 0 ${y})"/>`)
              .join("")}</g>`
        )
        .join("");
    case "blobs":
      return `<circle cx="80" cy="80" r="90" fill="${a}" opacity=".18"/><circle cx="${W - 70}" cy="${H - 60}" r="110" fill="#f4a261" opacity=".22"/><circle cx="${W - 150}" cy="70" r="40" fill="#4cc9f0" opacity=".22"/>`;
    case "waves":
      return [0, 1, 2]
        .map(
          (i) =>
            `<path d="M0 ${H - 90 + i * 22} Q ${W / 8} ${H - 130 + i * 22} ${W / 4} ${H - 90 + i * 22} T ${W / 2} ${H - 90 + i * 22} T ${(3 * W) / 4} ${H - 90 + i * 22} T ${W} ${H - 90 + i * 22}" stroke="${a}" stroke-width="3" fill="none" opacity="${0.5 - i * 0.14}"/>`
        )
        .join("");
    default:
      return "";
  }
}

export function buildCertificateSVG(cert, ev, name) {
  const W = 1123;
  const H = 794;
  const hasCustom = !!cert.templateUrl;
  const t = certTheme(ev && ev.category, cert.templateId);
  const title = String((ev && ev.title) || cert.event || "Event");
  const size = title.length > 34 ? 36 : title.length > 22 ? 44 : 54;
  const textInk = hasCustom ? "#1f1410" : t.ink;
  const textSub = hasCustom ? "#543f34" : t.sub;
  const textAccent = hasCustom ? "#5b1a28" : t.accent;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Certificate of ${escapeSvg(cert.type)}">
  <defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#cg)"/>
  ${
    hasCustom
      ? `<image href="${escapeSvg(cert.templateUrl)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/><rect x="64" y="64" width="${W - 128}" height="${H - 128}" rx="18" fill="#fbf6ec" fill-opacity="0.86" stroke="#b88735" stroke-width="2"/>`
      : certMotif(t, W, H)
  }
  <rect x="34" y="34" width="${W - 68}" height="${H - 68}" rx="14" fill="none" stroke="${textAccent}" stroke-width="3"/>
  <rect x="48" y="48" width="${W - 96}" height="${H - 96}" rx="8" fill="none" stroke="${textAccent}" stroke-width="1" opacity=".5"/>
  <text x="${W / 2}" y="135" text-anchor="middle" fill="${textAccent}" font-family="Arial, sans-serif" font-size="20" letter-spacing="8">CAMPUSLY</text>
  <text x="${W / 2}" y="215" text-anchor="middle" fill="${textInk}" font-family="Georgia, serif" font-size="58">Certificate of ${escapeSvg(cert.type)}</text>
  <text x="${W / 2}" y="280" text-anchor="middle" fill="${textSub}" font-family="Arial, sans-serif" font-size="20">This is proudly presented to</text>
  <text x="${W / 2}" y="375" text-anchor="middle" fill="${textAccent}" font-family="Georgia, serif" font-style="italic" font-size="68">${escapeSvg(name)}</text>
  <line x1="300" y1="400" x2="${W - 300}" y2="400" stroke="${textAccent}" stroke-width="1.5" opacity=".7"/>
  <text x="${W / 2}" y="455" text-anchor="middle" fill="${textSub}" font-family="Arial, sans-serif" font-size="20">for ${cert.type === "Winner" ? "winning" : cert.type === "Runner-up" ? "finishing as runner-up in" : cert.type === "Volunteer" ? "volunteering at" : "participating in"}</text>
  <text x="${W / 2}" y="525" text-anchor="middle" fill="${textInk}" font-family="Arial, sans-serif" font-weight="700" font-size="${size}">${escapeSvg(title)}</text>
  <text x="${W / 2}" y="575" text-anchor="middle" fill="${textSub}" font-family="Arial, sans-serif" font-size="20">${escapeSvg((ev && ev.category) || "")} · ${escapeSvg((ev && ev.date) || "")}${ev && ev.venue ? " · " + escapeSvg(ev.venue) : ""}</text>
  <line x1="150" y1="680" x2="400" y2="680" stroke="${textSub}" stroke-width="1"/>
  <text x="275" y="705" text-anchor="middle" fill="${textSub}" font-family="Arial, sans-serif" font-size="16">${escapeSvg((ev && ev.organiser) || "Organiser")}</text>
  <g transform="translate(${W / 2} 664)">
    <circle r="30" fill="#741620" stroke="${textAccent}" stroke-width="2"/>
    <circle r="23" fill="none" stroke="#f0c24b" stroke-width="1" stroke-dasharray="3 2" opacity=".8"/>
    <text x="0" y="9" text-anchor="middle" fill="#ffe9b3" font-family="Georgia, serif" font-weight="700" font-size="26">C</text>
  </g>
  <line x1="${W - 400}" y1="680" x2="${W - 150}" y2="680" stroke="${textSub}" stroke-width="1"/>
  <text x="${W - 275}" y="705" text-anchor="middle" fill="${textSub}" font-family="Arial, sans-serif" font-size="16">Issued ${escapeSvg(cert.date)}</text>
  <text x="${W / 2}" y="${H - 62}" text-anchor="middle" fill="${textSub}" font-family="Arial, sans-serif" font-size="13" letter-spacing="2" opacity=".8">ID ${escapeSvg(cert.passNo)} · ${escapeSvg((cert.templateName || certTheme(ev && ev.category, cert.templateId).name).toUpperCase())}</text>
</svg>`;
}

export function downloadCertificateFile(cert, ev, userName, format) {
  const svg = buildCertificateSVG(cert, ev, userName || "Participant");
  const base = `${String(cert.event).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-certificate`;
  const triggerSave = (href, ext) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = `${base}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  if (format === "svg") {
    triggerSave(url, "svg");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 2246;
      c.height = 1588;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((blob) => {
        if (!blob) {
          URL.revokeObjectURL(url);
          reject(new Error("Couldn't create PNG"));
          return;
        }
        const pngUrl = URL.createObjectURL(blob);
        triggerSave(pngUrl, "png");
        setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        URL.revokeObjectURL(url);
        resolve();
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't make a PNG; try the SVG download."));
    };
    img.src = url;
  });
}

export function buildEventPosterSVG(event, options = {}) {
  const t = POSTER_THEMES[options.themeId] || POSTER_THEMES.midnight;
  const title = String(options.title || event.title || "Campusly Event");
  const tagline = String(options.tagline || event.description || "One campus. Every experience.").slice(0, 140);
  const titleSize = title.length > 26 ? 62 : title.length > 16 ? 76 : 90;
  const badge = String(options.badge || `${event.category || "Event"} · Official Poster`).toUpperCase();

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg1}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient>
    <radialGradient id="pr" cx="80%" cy="22%" r="55%"><stop offset="0" stop-color="${t.gold}" stop-opacity="0.24"/><stop offset="1" stop-color="${t.gold}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#pg)"/>
  <rect width="1080" height="1350" fill="url(#pr)"/>
  <rect x="44" y="44" width="992" height="1262" rx="28" fill="none" stroke="${t.gold}" stroke-width="2" opacity="0.55"/>
  <rect x="60" y="60" width="960" height="1230" rx="20" fill="none" stroke="${t.gold}" stroke-width="1" opacity="0.28"/>
  <circle cx="880" cy="230" r="190" fill="none" stroke="${t.gold}" stroke-width="1.2" stroke-dasharray="6 10" opacity="0.45"/>
  <circle cx="880" cy="230" r="130" fill="none" stroke="${t.accent}" stroke-width="1" opacity="0.35"/>
  <text x="96" y="136" fill="${t.gold}" font-family="Georgia, serif" font-size="24" letter-spacing="7">CAMPUSLY ARCHIVES</text>
  <rect x="96" y="176" width="380" height="44" rx="22" fill="${t.accent}" fill-opacity="0.16" stroke="${t.accent}" stroke-opacity="0.45"/>
  <text x="122" y="205" fill="${t.accent}" font-family="Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="3">${escapeSvg(badge)}</text>
  <text x="96" y="540" fill="${t.ink}" font-family="Georgia, serif" font-size="${titleSize}" font-weight="700">${escapeSvg(title)}</text>
  <text x="96" y="625" fill="${t.sub}" font-family="Georgia, serif" font-style="italic" font-size="30">${escapeSvg(tagline.slice(0, 56))}</text>
  ${tagline.length > 56 ? `<text x="96" y="668" fill="${t.sub}" font-family="Georgia, serif" font-style="italic" font-size="30">${escapeSvg(tagline.slice(56, 112))}</text>` : ""}
  <line x1="96" y1="740" x2="984" y2="740" stroke="${t.gold}" stroke-width="1.5" opacity="0.45"/>
  <text x="96" y="810" fill="${t.gold}" font-family="Arial, sans-serif" font-size="18" letter-spacing="4">DATE &amp; TIME</text>
  <text x="96" y="856" fill="${t.ink}" font-family="Georgia, serif" font-size="38">${escapeSvg(event.date || "")} · ${escapeSvg(event.time || "")}</text>
  <text x="96" y="940" fill="${t.gold}" font-family="Arial, sans-serif" font-size="18" letter-spacing="4">VENUE</text>
  <text x="96" y="986" fill="${t.ink}" font-family="Georgia, serif" font-size="36">${escapeSvg(event.venue || "")}</text>
  <text x="96" y="1070" fill="${t.gold}" font-family="Arial, sans-serif" font-size="18" letter-spacing="4">HOSTED BY</text>
  <text x="96" y="1116" fill="${t.ink}" font-family="Georgia, serif" font-size="32">${escapeSvg(event.organiser || "Campusly Organizer")} · ${escapeSvg(String(event.seats || 0))} seats</text>
  <g transform="translate(920 1165)">
    <circle r="44" fill="#6b1d28" stroke="${t.gold}" stroke-width="2.5"/>
    <circle r="34" fill="none" stroke="#f0c24b" stroke-width="1" stroke-dasharray="4 3" opacity="0.8"/>
    <text x="0" y="12" text-anchor="middle" fill="#ffe9b3" font-family="Georgia, serif" font-weight="700" font-size="36">C</text>
  </g>
  <text x="96" y="1216" fill="${t.sub}" font-family="Arial, sans-serif" font-size="20">Reserve your pass on Campusly Portal</text>
</svg>`;
}

export function renderPosterPngDataUrl(event, options = {}) {
  const svg = buildEventPosterSVG(event, options);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 900;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL("image/jpeg", 0.86);
      URL.revokeObjectURL(url);
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not render event poster."));
    };
    img.src = url;
  });
}

export function downloadEventPosterSVG(event, options = {}) {
  const svg = buildEventPosterSVG(event, options);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${(event.title || "campusly-event").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-poster.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
