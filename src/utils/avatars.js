export const AVATAR_HOUSES = [
  { name: "Gryffindor", c1: "#b3202c", c2: "#3d070d", a: "#efbf3a", b: "#a31621", glow: "#ffd36b" },
  { name: "Slytherin", c1: "#3b8f5c", c2: "#0b2517", a: "#c4ccd2", b: "#1f6b3f", glow: "#bfe8d0" },
  { name: "Ravenclaw", c1: "#3d5db0", c2: "#0e1840", a: "#c9944f", b: "#2f4a96", glow: "#b9c9ff" },
  { name: "Hufflepuff", c1: "#f5cf55", c2: "#7d5608", a: "#2b231d", b: "#f2c640", glow: "#fff1b0" }
];

const AV_SKIN = ["#f6d5b8", "#e9b98f", "#c98e62", "#9b6a45", "#6f4630"];

export const AVATAR_STUDENTS = [
  [0, 0, "#1d1a17", 0, 1, 0, 0, "Gryffindor · messy hair & round glasses"],
  [0, 1, "#5a3a22", 3, 0, 0, 0, "Gryffindor · bushy curls"],
  [0, 0, "#b4531f", 5, 0, 0, 1, "Gryffindor · ginger & freckles"],
  [1, 0, "#e6dcb4", 5, 0, 0, 0, "Slytherin · slicked blond"],
  [1, 3, "#17130f", 1, 0, 0, 0, "Slytherin · long dark hair"],
  [1, 1, "#2b1f17", 4, 0, 1, 0, "Slytherin · bob & pointed hat"],
  [2, 0, "#d2ad5e", 1, 0, 0, 0, "Ravenclaw · long golden waves"],
  [2, 4, "#14110e", 3, 0, 0, 0, "Ravenclaw · short curls"],
  [2, 2, "#3b2418", 2, 1, 0, 0, "Ravenclaw · top-knot & glasses"],
  [3, 1, "#6b4222", 0, 0, 1, 0, "Hufflepuff · pointed hat"],
  [3, 3, "#1d1a17", 4, 0, 0, 1, "Hufflepuff · bob & freckles"],
  [3, 0, "#9a4a22", 3, 1, 0, 0, "Hufflepuff · auburn curls"]
];

export const AVATAR_NAMES = AVATAR_STUDENTS.map((s) => s[7]).concat([
  "Brown post owl",
  "Golden snitch",
  "Wand & sparkles",
  "Potion flask"
]);

export const AVATAR_COUNT = 16;

function avStars(seed, glow) {
  let out = "";
  for (let k = 0; k < 9; k++) {
    const x = ((seed * 31 + k * 47) % 120) + 4;
    const y = ((seed * 17 + k * 29) % 62) + 4;
    const r = 0.7 + ((k + seed) % 3) * 0.45;
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${glow}" opacity="${0.35 + (k % 4) * 0.15}"/>`;
  }
  return out;
}

function avStudentSVG(i) {
  const [hi, si, hair, style, glasses, hat, freckles] = AVATAR_STUDENTS[i];
  const H = AVATAR_HOUSES[hi];
  const skin = AV_SKIN[si];
  const robe = "#1d1a28";
  let back = "";
  let front = "";
  if (style === 0) front = `<path d="M38 56c-5-26 11-38 28-37 17 0 29 13 22 38-2-9-6-15-12-17l-6 5-7-6-9 6-7-5c-5 3-8 9-9 16z" fill="${hair}"/>`;
  if (style === 1) {
    back = `<path d="M35 60c-5-32 10-43 29-43s34 11 29 43v38H35z" fill="${hair}"/>`;
    front = `<path d="M37 57c-4-28 11-40 27-40s31 12 27 40c-3-8-7-14-12-18-9 5-21 5-30 0-5 4-9 10-12 18z" fill="${hair}"/>`;
  }
  if (style === 2) {
    back = `<circle cx="64" cy="19" r="11" fill="${hair}"/>`;
    front = `<path d="M40 52c-1-20 12-28 24-28s26 8 24 28c-5-9-12-13-24-13s-19 4-24 13z" fill="${hair}"/>`;
  }
  if (style === 3) {
    front = [
      [42, 38, 12],
      [56, 28, 13],
      [72, 28, 13],
      [86, 38, 12],
      [37, 54, 10],
      [91, 54, 10],
      [34, 68, 8],
      [94, 68, 8],
      [64, 24, 12]
    ]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hair}"/>`)
      .join("");
  }
  if (style === 4) {
    back = `<path d="M36 58c-4-30 10-41 28-41s32 11 28 41l2 24q-7 4-13 0V64H47v18q-6 4-13 0z" fill="${hair}"/>`;
    front = `<path d="M37 57c-4-28 11-40 27-40s31 12 27 40c-3-8-7-14-12-18-9 5-21 5-30 0-5 4-9 10-12 18z" fill="${hair}"/>`;
  }
  if (style === 5) front = `<path d="M38 54c-3-24 12-34 28-33 17 1 28 13 22 33-2-8-6-12-12-15-10 6-26 7-38 15z" fill="${hair}"/>`;

  const hatSvg = hat
    ? `<path d="M41 46L67 3q3 15 19 43z" fill="${robe}"/><path d="M28 47q36-12 72 0q-3 9-36 9t-36-9z" fill="#14111d"/><path d="M41.5 44q22.5-5 45 0l1.4 5q-24-6-47.8 0z" fill="${H.a}"/>`
    : "";
  const specs = glasses
    ? `<g fill="none" stroke="#2a1f16" stroke-width="2.2"><circle cx="54" cy="58" r="7.6"/><circle cx="74" cy="58" r="7.6"/><path d="M61.6 58h4.8"/></g>`
    : "";
  const fr = freckles
    ? `<g fill="#b9703f" opacity=".7"><circle cx="50" cy="65" r="1"/><circle cx="54" cy="67" r="1"/><circle cx="58" cy="65" r="1"/><circle cx="70" cy="65" r="1"/><circle cx="74" cy="67" r="1"/><circle cx="78" cy="65" r="1"/></g>`
    : "";
  const scarf = `<path d="M45 86q19 13 38 0l3 10q-22 17-44 0z" fill="${H.b}"/><path d="M46.2 91q17.8 11 35.6 0l.7 2.6q-18.4 12-37 0z" fill="${H.a}"/><path d="M48.4 97.5q15.6 10 31.2 0l.7 2.4q-16.4 10.6-32.6 0z" fill="${H.a}"/><path d="M71 98h13l3 29H69z" fill="${H.b}"/><path d="M70.2 108h15l.4 3.2H69.8zM69.2 118h17l.4 3.2h-17.8z" fill="${H.a}"/>`;

  return `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${H.c1}"/><stop offset="1" stop-color="${H.c2}"/></linearGradient><radialGradient id="gl" cx=".7" cy=".18" r=".7"><stop offset="0" stop-color="${H.glow}" stop-opacity=".5"/><stop offset="1" stop-color="${H.glow}" stop-opacity="0"/></radialGradient></defs>
<rect width="128" height="128" fill="url(#bg)"/><rect width="128" height="128" fill="url(#gl)"/>${avStars(i + 1, H.glow)}${back}
<path d="M12 128c0-29 21-42 52-42s52 13 52 42z" fill="${robe}"/><path d="M50 88l14 20 14-20z" fill="#f3eee2"/>
<rect x="54" y="68" width="20" height="24" rx="8" fill="${skin}"/><path d="M54 80q10 7 20 0v-6H54z" fill="#000" opacity=".13"/>${scarf}
<ellipse cx="64" cy="57" rx="24" ry="27" fill="${skin}"/><ellipse cx="40.5" cy="60" rx="3.2" ry="5" fill="${skin}"/><ellipse cx="87.5" cy="60" rx="3.2" ry="5" fill="${skin}"/>${front}${hatSvg}
<path d="M48 51q6-3 11 0M69 51q6-3 11 0" fill="none" stroke="${hair}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
${specs}<circle cx="54" cy="58" r="2.8" fill="#1d1a17"/><circle cx="74" cy="58" r="2.8" fill="#1d1a17"/><circle cx="55" cy="57" r=".9" fill="#fff"/><circle cx="75" cy="57" r=".9" fill="#fff"/>
${fr}<circle cx="47" cy="68" r="4.5" fill="#ff7a90" opacity=".25"/><circle cx="81" cy="68" r="4.5" fill="#ff7a90" opacity=".25"/><path d="M56 69q8 7 16 0" fill="none" stroke="#2a1b14" stroke-width="2.4" stroke-linecap="round"/>`;
}

function avMagicSVG(k) {
  if (k === 0) {
    return `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2f6b"/><stop offset=".6" stop-color="#7a4a7e"/><stop offset="1" stop-color="#d89066"/></linearGradient><radialGradient id="mn"><stop offset="0" stop-color="#fff2cc"/><stop offset="1" stop-color="#e9c98a"/></radialGradient></defs>
<rect width="128" height="128" fill="url(#bg)"/>${avStars(21, "#fff1c4")}<circle cx="98" cy="28" r="14" fill="url(#mn)" opacity=".92"/>
<rect x="0" y="108" width="128" height="20" fill="#3a2414"/><rect x="0" y="108" width="128" height="3" fill="#5a3a22"/>
<path d="M32 66c-9 16-7 38 7 50 7-15 6-36-7-50z" fill="#5f3a1e"/><path d="M96 66c9 16 7 38-7 50-7-15-6-36 7-50z" fill="#5f3a1e"/>
<ellipse cx="64" cy="88" rx="29" ry="31" fill="#8a5630"/><ellipse cx="64" cy="94" rx="18" ry="25" fill="#ead3a6"/>
<g fill="none" stroke="#9a6a3c" stroke-width="1.8" stroke-linecap="round"><path d="M55 80q4 4 8 0M65 80q4 4 8 0M50 90q4 4 8 0M60 90q4 4 8 0M70 90q4 4 8 0M55 100q4 4 8 0M65 100q4 4 8 0"/></g>
<path d="M44 108l-3 6M49 109l-1 7M79 109l1 7M84 108l3 6" stroke="#c88a2a" stroke-width="2.6" stroke-linecap="round"/>
<path d="M38 40L33 14l21 14z" fill="#5f3a1e"/><path d="M90 40l5-26-21 14z" fill="#5f3a1e"/><ellipse cx="64" cy="50" rx="30" ry="25" fill="#9a6338"/>
<path d="M44 40q20-12 40 0" fill="none" stroke="#6e431f" stroke-width="2" opacity=".6"/>
<circle cx="52" cy="52" r="14.5" fill="#efdbb2"/><circle cx="76" cy="52" r="14.5" fill="#efdbb2"/>
<circle cx="52" cy="52" r="8.6" fill="#f0a31a"/><circle cx="76" cy="52" r="8.6" fill="#f0a31a"/><circle cx="52" cy="52" r="4.6" fill="#1a1008"/><circle cx="76" cy="52" r="4.6" fill="#1a1008"/><circle cx="53.6" cy="50" r="1.5" fill="#fff"/><circle cx="77.6" cy="50" r="1.5" fill="#fff"/>
<path d="M64 56l-5.5 9 5.5 7 5.5-7z" fill="#c98a2b"/><path d="M64 56l-5.5 9 5.5 2z" fill="#a46c1a"/>`;
  }
  if (k === 1) {
    return `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27346e"/><stop offset="1" stop-color="#0d1233"/></linearGradient><radialGradient id="sn" cx=".35" cy=".3"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#eab534"/><stop offset="1" stop-color="#8a5a0c"/></radialGradient><radialGradient id="gl"><stop offset="0" stop-color="#ffe08a" stop-opacity=".55"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>
<rect width="128" height="128" fill="url(#bg)"/>${avStars(33, "#fff1c4")}<circle cx="64" cy="66" r="48" fill="url(#gl)"/>
<path d="M54 64C40 40 16 34 4 38c8 18 28 32 50 30z" fill="#fbefc4" stroke="#d6a43a" stroke-width="1.4"/><path d="M50 60C38 48 24 44 14 44" fill="none" stroke="#d6a43a" stroke-width="1.2"/><path d="M52 64C38 56 26 56 14 54" fill="none" stroke="#d6a43a" stroke-width="1"/>
<path d="M74 64c14-24 38-30 50-26-8 18-28 32-50 30z" fill="#fbefc4" stroke="#d6a43a" stroke-width="1.4"/><path d="M78 60c12-12 26-16 36-16" fill="none" stroke="#d6a43a" stroke-width="1.2"/><path d="M76 64c14-8 26-8 38-10" fill="none" stroke="#d6a43a" stroke-width="1"/>
<circle cx="64" cy="70" r="19" fill="url(#sn)" stroke="#7a4e0a" stroke-width="1.5"/><path d="M47 66q17 6 34 0M46.6 74q17.4 7 34.8 0" fill="none" stroke="#9a6a14" stroke-width="1" opacity=".7"/><ellipse cx="57" cy="62" rx="5" ry="3" fill="#fff" opacity=".55"/>`;
  }
  if (k === 2) {
    return `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a1a46"/><stop offset="1" stop-color="#1a0d33"/></linearGradient><linearGradient id="wd" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#3a2212"/><stop offset=".6" stop-color="#9a6a3a"/><stop offset="1" stop-color="#e5c58c"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe08a" stop-opacity=".6"/><stop offset="1" stop-color="#ffc84a" stop-opacity="0"/></radialGradient></defs>
<rect width="128" height="128" fill="url(#bg)"/>${avStars(47, "#ffe9a8")}
<circle cx="92" cy="36" r="34" fill="url(#gl)"/>
<path d="M22 108L88 42" stroke="#1a0f08" stroke-width="9" stroke-linecap="round"/><path d="M22 108L88 42" stroke="url(#wd)" stroke-width="6" stroke-linecap="round"/><path d="M26 98l10 10" stroke="#e2a92b" stroke-width="3"/><path d="M30 104l-8 8" stroke="#2a180c" stroke-width="9" stroke-linecap="round"/>
<path d="M92 20l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#fff" stroke="#ffd36b" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M42 36l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM108 78l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM66 22l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#ffe08a"/>`;
  }
  return `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c5a63"/><stop offset="1" stop-color="#0a1c30"/></linearGradient><linearGradient id="lq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7a0ff"/><stop offset="1" stop-color="#6a3fc9"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#c7a0ff" stop-opacity=".5"/><stop offset="1" stop-color="#c7a0ff" stop-opacity="0"/></radialGradient></defs>
<rect width="128" height="128" fill="url(#bg)"/>${avStars(59, "#cfe8ff")}<circle cx="64" cy="86" r="44" fill="url(#gl)"/>
<path d="M52 24h24v8l-3 2v18c0 4 26 18 26 42 0 17-13 24-35 24s-35-7-35-24c0-24 26-38 26-42V34l-3-2z" fill="#d9f2ff" fill-opacity=".22" stroke="#d9f2ff" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M30 92c2-12 12-22 20-28 10 6 18 0 28 0 8 6 18 16 20 28 2 22-12 28-34 28S28 114 30 92z" fill="url(#lq)"/>
<rect x="53" y="14" width="22" height="13" rx="3" fill="#a87a45" stroke="#5a3a1c" stroke-width="1.5"/><path d="M53 22h22" stroke="#5a3a1c" stroke-width="1"/>
<circle cx="52" cy="96" r="4" fill="#fff" opacity=".5"/><circle cx="72" cy="84" r="3" fill="#fff" opacity=".45"/><circle cx="82" cy="102" r="2.4" fill="#fff" opacity=".5"/><circle cx="60" cy="74" r="2" fill="#fff" opacity=".5"/>
<path d="M40 78q-4 14 0 28" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
}

export function presetAvatarSVG(i) {
  const idx = ((i % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
  const body = idx < 12 ? avStudentSVG(idx) : avMagicSVG(idx - 12);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${body}</svg>`;
  return "data:image/svg+xml;base64," + btoa(svg);
}

export const PRESET_AVATARS = Array.from({ length: AVATAR_COUNT }, (_, index) => ({
  id: `preset-${index}`,
  index,
  name: AVATAR_NAMES[index],
  src: presetAvatarSVG(index)
}));
