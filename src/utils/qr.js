import jsQR from "jsqr";

/**
 * Generates a real, scannable QR code matrix (byte mode, error correction M, versions 1-10).
 */
export function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BL = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const raw = (v) => {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const a = Math.floor(v / 7) + 2;
      r -= (25 * a - 10) * a - 55;
      if (v >= 7) r -= 36;
    }
    return r;
  };

  let ver = 1;
  for (; ; ver++) {
    if (ver > 10) throw new Error("QR payload too long");
    if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= (Math.floor(raw(ver) / 8) - EC[ver] * BL[ver]) * 8) break;
  }

  const cap = Math.floor(raw(ver) / 8) - EC[ver] * BL[ver];
  const d = EC[ver];
  const bits = [];
  const put = (v, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, ver < 10 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let p = 0xec; bits.length < cap * 8; p ^= 0xec ^ 0x11) put(p, 8);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));

  const mul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  };

  const div = new Array(d).fill(0);
  div[d - 1] = 1;
  let root = 1;
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) {
      div[j] = mul(div[j], root);
      if (j + 1 < d) div[j] ^= div[j + 1];
    }
    root = mul(root, 2);
  }

  const rs = (block) => {
    const r = new Array(d).fill(0);
    block.forEach((b) => {
      const f = b ^ r.shift();
      r.push(0);
      div.forEach((c, i) => {
        r[i] ^= mul(c, f);
      });
    });
    return r;
  };

  const nb = BL[ver];
  const rawCw = Math.floor(raw(ver) / 8);
  const shortN = nb - (rawCw % nb);
  const shortLen = Math.floor(rawCw / nb);
  const blocks = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const len = shortLen - d + (i < shortN ? 0 : 1);
    const dat = data.slice(k, k + len);
    k += len;
    const ecc = rs(dat);
    if (i < shortN) dat.push(0);
    blocks.push(dat.concat(ecc));
  }

  const out = [];
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((b, j) => {
      if (i !== shortLen - d || j >= shortN) out.push(b[i]);
    });
  }

  const size = ver * 4 + 17;
  const grid = () => Array.from({ length: size }, () => new Array(size).fill(false));
  const m = grid();
  const fn = grid();
  const set = (x, y, v) => {
    m[y][x] = v;
    fn[y][x] = true;
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  [
    [3, 3],
    [size - 4, 3],
    [3, size - 4]
  ].forEach(([cx, cy]) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const k = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, k !== 2 && k !== 4);
      }
    }
  });

  if (ver > 1) {
    const na = Math.floor(ver / 7) + 2;
    const step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
    const pos = [6];
    for (let p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((px, i) =>
      pos.forEach((py, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) set(px + dx, py + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      })
    );
  }

  const bit = (v, i) => ((v >>> i) & 1) !== 0;
  const fmt = (mask) => {
    let r = mask;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((mask << 10) | r) ^ 0x5412;
    for (let i = 0; i <= 5; i++) set(8, i, bit(b, i));
    set(8, 7, bit(b, 6));
    set(8, 8, bit(b, 7));
    set(7, 8, bit(b, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(b, i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(b, i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(b, i));
    set(8, size - 8, true);
  };
  fmt(0);

  if (ver >= 7) {
    let r = ver;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) {
      const c = bit(b, i);
      const a = size - 11 + (i % 3);
      const q = Math.floor(i / 3);
      set(a, q, c);
      set(q, a, c);
    }
  }

  let bi = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < size; v++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - v : v;
        if (!fn[y][x] && bi < out.length * 8) {
          m[y][x] = bit(out[bi >>> 3], 7 - (bi & 7));
          bi++;
        }
      }
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!fn[y][x] && (x + y) % 2 === 0) m[y][x] = !m[y][x];
    }
  }
  fmt(0);
  return m;
}

export function qrSvgData(text) {
  const m = qrMatrix(text);
  const n = m.length;
  const q = 4;
  let path = "";
  m.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) path += `M${x + q} ${y + q}h1v1h-1z`;
    })
  );
  return { viewBox: `0 0 ${n + q * 2} ${n + q * 2}`, path };
}

export const qrPayload = (passNo) => `CAMPUSLY:${passNo}`;

export async function createQrDecoder() {
  if ("BarcodeDetector" in window) {
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (formats.includes("qr_code")) {
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        return async (src) => (await detector.detect(src))[0]?.rawValue || "";
      }
    } catch {
      // Fall back to jsQR
    }
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  return async (src, w, h) => {
    if (!w || !h || !ctx) return "";
    const scale = Math.min(1, 800 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const r = jsQR(img.data, canvas.width, canvas.height);
    return r ? r.data : "";
  };
}
