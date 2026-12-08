export const CERT_THEMES = {
  Technical: { name: "Circuit", bg: "#0f1b17", bg2: "#17302a", ink: "#eaf7ee", accent: "#f0c24b", sub: "#9fc3b0", motif: "circuit" },
  Cultural: { name: "Rangoli", bg: "#fbf1e4", bg2: "#f6dcc0", ink: "#3b1d12", accent: "#c4572b", sub: "#8a5a44", motif: "rangoli" },
  Sports: { name: "Podium", bg: "#10202e", bg2: "#1b3a52", ink: "#f4f8fb", accent: "#ffb703", sub: "#9db8cc", motif: "stripes" },
  Academic: { name: "Scholar", bg: "#f3f0e8", bg2: "#e4e0d2", ink: "#171613", accent: "#8a6d2f", sub: "#6b685f", motif: "laurel" },
  Art: { name: "Palette", bg: "#fff6f2", bg2: "#fadcd2", ink: "#2a1a22", accent: "#d6336c", sub: "#8c5d6e", motif: "blobs" },
  Music: { name: "Rhythm", bg: "#1a1226", bg2: "#2e1d46", ink: "#f6f0ff", accent: "#b794f6", sub: "#a897c4", motif: "waves" }
};

export function certTheme(category) {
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
  const t = certTheme(ev && ev.category);
  const title = String((ev && ev.title) || cert.event || "Event");
  const size = title.length > 34 ? 36 : title.length > 22 ? 44 : 54;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Certificate of ${escapeSvg(cert.type)}">
  <defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg}"/><stop offset="1" stop-color="${t.bg2}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#cg)"/>
  ${certMotif(t, W, H)}
  <rect x="34" y="34" width="${W - 68}" height="${H - 68}" rx="14" fill="none" stroke="${t.accent}" stroke-width="3"/>
  <rect x="48" y="48" width="${W - 96}" height="${H - 96}" rx="8" fill="none" stroke="${t.accent}" stroke-width="1" opacity=".5"/>
  <text x="${W / 2}" y="135" text-anchor="middle" fill="${t.accent}" font-family="Arial, sans-serif" font-size="20" letter-spacing="8">CAMPUSLY</text>
  <text x="${W / 2}" y="215" text-anchor="middle" fill="${t.ink}" font-family="Georgia, serif" font-size="58">Certificate of ${escapeSvg(cert.type)}</text>
  <text x="${W / 2}" y="280" text-anchor="middle" fill="${t.sub}" font-family="Arial, sans-serif" font-size="20">This is proudly presented to</text>
  <text x="${W / 2}" y="375" text-anchor="middle" fill="${t.accent}" font-family="Georgia, serif" font-style="italic" font-size="68">${escapeSvg(name)}</text>
  <line x1="300" y1="400" x2="${W - 300}" y2="400" stroke="${t.accent}" stroke-width="1.5" opacity=".7"/>
  <text x="${W / 2}" y="455" text-anchor="middle" fill="${t.sub}" font-family="Arial, sans-serif" font-size="20">for ${cert.type === "Winner" ? "winning" : cert.type === "Runner-up" ? "finishing as runner-up in" : cert.type === "Volunteer" ? "volunteering at" : "participating in"}</text>
  <text x="${W / 2}" y="525" text-anchor="middle" fill="${t.ink}" font-family="Arial, sans-serif" font-weight="700" font-size="${size}">${escapeSvg(title)}</text>
  <text x="${W / 2}" y="575" text-anchor="middle" fill="${t.sub}" font-family="Arial, sans-serif" font-size="20">${escapeSvg((ev && ev.category) || "")} · ${escapeSvg((ev && ev.date) || "")}${ev && ev.venue ? " · " + escapeSvg(ev.venue) : ""}</text>
  <line x1="150" y1="680" x2="400" y2="680" stroke="${t.sub}" stroke-width="1"/>
  <text x="275" y="705" text-anchor="middle" fill="${t.sub}" font-family="Arial, sans-serif" font-size="16">${escapeSvg((ev && ev.organiser) || "Organiser")}</text>
  <g transform="translate(${W / 2} 664)">
    <circle r="30" fill="#741620" stroke="${t.accent}" stroke-width="2"/>
    <circle r="23" fill="none" stroke="#f0c24b" stroke-width="1" stroke-dasharray="3 2" opacity=".8"/>
    <text x="0" y="9" text-anchor="middle" fill="#ffe9b3" font-family="Georgia, serif" font-weight="700" font-size="26">C</text>
  </g>
  <line x1="${W - 400}" y1="680" x2="${W - 150}" y2="680" stroke="${t.sub}" stroke-width="1"/>
  <text x="${W - 275}" y="705" text-anchor="middle" fill="${t.sub}" font-family="Arial, sans-serif" font-size="16">Issued ${escapeSvg(cert.date)}</text>
  <text x="${W / 2}" y="${H - 62}" text-anchor="middle" fill="${t.sub}" font-family="Arial, sans-serif" font-size="13" letter-spacing="2" opacity=".8">ID ${escapeSvg(cert.passNo)} · ${escapeSvg(certTheme(ev && ev.category).name.toUpperCase())} TEMPLATE</text>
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

export function downloadEventPosterSVG(event) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#171713"/><stop offset="1" stop-color="#596052"/></linearGradient>
  </defs>
  <rect width="1080" height="1350" fill="url(#g)"/>
  <circle cx="860" cy="220" r="260" fill="#a8bd9f" opacity=".22"/>
  <circle cx="180" cy="1180" r="320" fill="#c99b6b" opacity=".18"/>
  <text x="72" y="110" fill="#d7dfd0" font-family="Arial" font-size="26" letter-spacing="7">CAMPUSLY EVENT POSTER</text>
  <text x="72" y="640" fill="#f7f4eb" font-family="Arial" font-size="88" font-weight="700">${escapeSvg(event.title)}</text>
  <text x="72" y="710" fill="#f0c24b" font-family="Arial" font-size="30">${escapeSvg(event.category)}</text>
  <text x="72" y="790" fill="#f7f4eb" font-family="Arial" font-size="36">${escapeSvg(event.date)} · ${escapeSvg(event.time)}</text>
  <text x="72" y="845" fill="#f7f4eb" font-family="Arial" font-size="30">${escapeSvg(event.venue)}</text>
  <text x="72" y="1220" fill="#d8ddd5" font-family="Arial" font-size="22">Organised by ${escapeSvg(event.organiser)}</text>
  <text x="72" y="1260" fill="#9da59c" font-family="Arial" font-size="18">One campus. Every experience.</text>
</svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${event.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-poster.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
