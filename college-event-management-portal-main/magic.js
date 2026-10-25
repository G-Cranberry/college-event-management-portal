/* =========================================================
   CAMPUSLY — MAGIC LAYER (plain JS, no libraries)
   Injects the moonlit castle, flying owl + letter, golden snitch,
   floating candles, a crest, ambient dust / petals and a wand
   sparkle trail. Pure DOM + SVG + <canvas>.
   ========================================================= */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  var uid = 0;

  /* ---------- SVG pieces ---------- */
  function crest(size) {
    var id = "cr" + (++uid);
    return '<svg class="crest-svg" viewBox="0 0 64 72" width="' + (size || 30) + '" height="' + (size ? size * 1.12 : 34) + '" aria-hidden="true">' +
      '<defs><clipPath id="' + id + '"><path d="M6 6H58V36C58 54 44 64 32 69C20 64 6 54 6 36Z"/></clipPath>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#c58a1c"/></linearGradient></defs>' +
      '<g clip-path="url(#' + id + ')"><rect x="0" y="0" width="32" height="38" fill="#9c1f3a"/><rect x="32" y="0" width="32" height="38" fill="#d9a22b"/>' +
      '<rect x="0" y="38" width="32" height="40" fill="#1f7a5b"/><rect x="32" y="38" width="32" height="40" fill="#27479a"/></g>' +
      '<path d="M6 6H58V36C58 54 44 64 32 69C20 64 6 54 6 36Z" fill="none" stroke="url(#' + id + 'g)" stroke-width="3"/>' +
      '<circle cx="32" cy="34" r="12" fill="#14101c" stroke="url(#' + id + 'g)" stroke-width="2"/>' +
      '<text x="32" y="40" text-anchor="middle" font-family="Cinzel Decorative, serif" font-weight="700" font-size="17" fill="#f0c24b">C</text></svg>';
  }

  function castle() {
    var wins = [[478, 190], [478, 230], [486, 300], [574, 250], [596, 250], [574, 300], [662, 160], [662, 215], [662, 270], [738, 240], [770, 240], [802, 240], [738, 300], [770, 300], [872, 215], [872, 265], [392, 290], [412, 290], [532, 340], [700, 345], [840, 340], [300, 410], [350, 410]];
    var w = wins.map(function (p, i) {
      return '<rect class="win" style="animation-delay:' + ((i * 0.37) % 4).toFixed(2) + 's" x="' + p[0] + '" y="' + p[1] + '" width="7" height="12" rx="3" fill="#ffd36b"/>';
    }).join("");
    return '<svg class="castle-svg" viewBox="0 0 1000 600" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">' +
      '<defs><linearGradient id="cst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241d3c"/><stop offset="1" stop-color="#0b0914"/></linearGradient>' +
      '<linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1528"/><stop offset="1" stop-color="#07060d"/></linearGradient></defs>' +
      '<g fill="url(#cst)" stroke="#3a3157" stroke-width="1.2">' +
      '<rect x="380" y="300" width="520" height="90"/>' +
      '<rect x="470" y="150" width="44" height="240"/><polygon points="466,152 518,152 492,36"/>' +
      '<rect x="560" y="210" width="60" height="180"/><polygon points="556,212 624,212 590,96"/>' +
      '<rect x="650" y="120" width="36" height="270"/><polygon points="646,122 690,122 668,6"/>' +
      '<rect x="720" y="200" width="112" height="190"/><polygon points="716,202 836,202 800,126 776,90 752,126"/>' +
      '<rect x="858" y="170" width="42" height="220"/><polygon points="854,172 904,172 880,66"/>' +
      '<rect x="378" y="250" width="52" height="140"/><polygon points="374,252 434,252 404,160"/>' +
      '<rect x="920" y="260" width="40" height="130"/><polygon points="916,262 964,262 940,190"/>' +
      '<rect x="200" y="396" width="250" height="12"/><rect x="215" y="408" width="10" height="70"/><rect x="285" y="408" width="10" height="70"/><rect x="355" y="408" width="10" height="70"/><rect x="425" y="408" width="10" height="70"/>' +
      '</g>' +
      '<path d="M0 600V478Q120 448 200 440L330 426L420 372L560 360L700 340L840 330L1000 306V600Z" fill="url(#cliff)"/>' +
      w + '</svg>';
  }

  /* ---------- OWL v5: a small, round, cartoon owl ----------
     Chubby bean body, big shiny eyes, rosy cheeks, tiny beak and a little letter.
     Faces right. Wings flap quickly (CSS); the whole bird bobs while it flies. */
  function owl() {
    var id = "ow" + (++uid);
    var feather = function (cx, cy, rot, sc) {
      return '<path transform="translate(' + cx + ' ' + cy + ') rotate(' + rot + ') scale(' + sc + ')" d="M0 0C-7 6-7 18 0 26C7 18 7 6 0 0Z" fill="#f0d3a0" opacity=".85"/>';
    };
    var wingPath = 'M0 0C-26-6-52 6-58 30C-60 44-48 52-38 46C-34 56-20 58-14 50C-6 54 6 48 6 36C12 24 8 8 0 0Z';
    var wing = function (cls, fill, tip) {
      return '<g class="' + cls + '"><path d="' + wingPath + '" fill="' + fill + '" stroke="#5a3a1f" stroke-opacity=".5" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M-30 38Q-38 46-34 52M-18 40Q-22 50-16 56" stroke="' + tip + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/></g>';
    };
    return '<div class="owl-cute" aria-hidden="true"><svg class="owl-cute-svg" viewBox="0 0 220 190" focusable="false">' +
      '<defs>' +
      '<radialGradient id="' + id + 'b" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#d9a672"/><stop offset=".6" stop-color="#b57a47"/><stop offset="1" stop-color="#8a5a31"/></radialGradient>' +
      '<radialGradient id="' + id + 'e" cx=".5" cy=".45" r=".6"><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#f3e4c4"/></radialGradient>' +
      '</defs>' +
      '<ellipse class="owl-shadow" cx="108" cy="178" rx="46" ry="5" fill="#000" opacity=".12"/>' +
      /* far wing, tucked behind the body */
      '<g transform="translate(88 98) scale(.92)">' + wing("owl-wing owl-wing-far", "#9a6a3c", "#e5c48e") + '</g>' +
      /* tail */
      '<path d="M56 132L26 150Q22 154 28 156L62 150Z" fill="#8a5a31" stroke="#5a3a1f" stroke-opacity=".5" stroke-width="1.4" stroke-linejoin="round"/>' +
      /* feet */
      '<g fill="#f2a43c" stroke="#b9701c" stroke-width="1.2" stroke-linejoin="round"><ellipse cx="94" cy="160" rx="9" ry="4.5"/><ellipse cx="120" cy="160" rx="9" ry="4.5"/></g>' +
      /* body + head: one round bean */
      '<ellipse cx="108" cy="108" rx="54" ry="54" fill="url(#' + id + 'b)" stroke="#5a3a1f" stroke-opacity=".55" stroke-width="1.6"/>' +
      /* ear tufts */
      '<path d="M66 62L62 32L88 52Z" fill="#a06a3b" stroke="#5a3a1f" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M150 62L154 32L128 52Z" fill="#a06a3b" stroke="#5a3a1f" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M69 54L67 41L79 51Z M147 54L149 41L137 51Z" fill="#e5c48e" opacity=".8"/>' +
      /* cream belly with little feather scallops */
      '<ellipse cx="112" cy="128" rx="32" ry="30" fill="#f8e7c3"/>' +
      feather(100, 112, 0, .8) + feather(120, 112, 0, .8) + feather(110, 126, 0, .8) + feather(94, 130, 0, .7) + feather(126, 130, 0, .7) +
      /* face */
      '<ellipse cx="110" cy="82" rx="40" ry="26" fill="#f4dcae" opacity=".5"/>' +
      '<g class="owl-eyes"><circle cx="90" cy="76" r="19" fill="url(#' + id + 'e)" stroke="#7a4b24" stroke-width="2.4"/><circle cx="130" cy="76" r="19" fill="url(#' + id + 'e)" stroke="#7a4b24" stroke-width="2.4"/>' +
      '<circle cx="94" cy="77" r="10.5" fill="#2a1608"/><circle cx="134" cy="77" r="10.5" fill="#2a1608"/>' +
      '<circle cx="98" cy="72" r="4.2" fill="#fff"/><circle cx="138" cy="72" r="4.2" fill="#fff"/>' +
      '<circle cx="91" cy="82" r="2" fill="#fff" opacity=".85"/><circle cx="131" cy="82" r="2" fill="#fff" opacity=".85"/></g>' +
      /* rosy cheeks */
      '<ellipse cx="72" cy="94" rx="8" ry="5" fill="#ff8a8a" opacity=".5"/><ellipse cx="148" cy="94" rx="8" ry="5" fill="#ff8a8a" opacity=".5"/>' +
      /* beak */
      '<path d="M104 88Q110 84 116 88L111 102Q110 104 109 102Z" fill="#f6a935" stroke="#b9701c" stroke-width="1.2" stroke-linejoin="round"/>' +
      /* little letter dangling from the beak */
      '<g class="owl-letter-cute"><rect x="100" y="104" width="30" height="21" rx="3" fill="#fff6dc" stroke="#b08a4a" stroke-width="1.3"/>' +
      '<path d="M101 106L115 117L129 106" fill="none" stroke="#b08a4a" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M115 121.5c-3-2.2-4.6-3.5-4.6-5.1 0-1.3 1-2.1 2.2-2.1.9 0 1.8.5 2.4 1.3.6-.8 1.5-1.3 2.4-1.3 1.2 0 2.2.8 2.2 2.1 0 1.6-1.6 2.9-4.6 5.1Z" fill="#c4302b" transform="translate(0 -1.5) scale(.95) translate(5.6 .8)"/></g>' +
      /* near wing, flaps fast */
      '<g transform="translate(80 104) scale(.92)">' + wing("owl-wing owl-wing-near", "#b9824d", "#f0d3a0") + '</g>' +
      '</svg></div>';
  }

  function snitch() {
    return '<svg class="snitch-svg" viewBox="0 0 120 50" aria-hidden="true"><defs><radialGradient id="sn" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3b0"/><stop offset=".55" stop-color="#e8b232"/><stop offset="1" stop-color="#8a5a0c"/></radialGradient></defs>' +
      '<g class="sn-wing sn-l"><path d="M54 24C40 8 18 4 2 8C14 22 32 30 54 28Z" fill="#f7e6b0" fill-opacity=".92" stroke="#c9972b"/><path d="M50 22C38 14 24 11 12 11" stroke="#c9972b" fill="none"/></g>' +
      '<g class="sn-wing sn-r"><path d="M66 24C80 8 102 4 118 8C106 22 88 30 66 28Z" fill="#f7e6b0" fill-opacity=".92" stroke="#c9972b"/><path d="M70 22C82 14 96 11 108 11" stroke="#c9972b" fill="none"/></g>' +
      '<circle cx="60" cy="26" r="9" fill="url(#sn)" stroke="#8a5a0c"/></svg>';
  }

  function candleSvg(len) {
    var id = "cd" + (++uid), top = 50, bot = top + len, H = bot + 8;
    return '<svg class="m-candle-svg" viewBox="0 0 40 ' + H + '" width="40" height="' + H + '" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'w" x1="0" x2="1"><stop offset="0" stop-color="#a99a7c"/><stop offset=".35" stop-color="#dfd2b0"/><stop offset=".7" stop-color="#cdbf96"/><stop offset="1" stop-color="#8f8264"/></linearGradient>' +
      '<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#f0b45a" stop-opacity=".26"/><stop offset=".45" stop-color="#e08a3a" stop-opacity=".08"/><stop offset="1" stop-color="#d9802a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + 'o" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#df8a38"/><stop offset=".55" stop-color="#ebab4c"/><stop offset="1" stop-color="#f3d58a"/></linearGradient></defs>' +
      '<circle class="cg" cx="20" cy="38" r="30" fill="url(#' + id + 'g)"/>' +
      '<path d="M15 ' + top + ' L25 ' + top + ' L25.6 ' + (bot - 3) + ' Q20 ' + (bot + 2.5) + ' 14.4 ' + (bot - 3) + ' Z" fill="url(#' + id + 'w)"/>' +
      '<path d="M24 ' + (top + 2) + ' q1.6 9 .3 17 M16.6 ' + (top + 3) + ' q-1 6 .2 11" stroke="#e9dec2" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".4"/>' +
      '<ellipse cx="20" cy="' + top + '" rx="5" ry="1.7" fill="#e6d9b6"/><ellipse cx="20" cy="' + top + '" rx="3.2" ry="1" fill="#dcb878"/>' +
      '<path d="M20 ' + (top - 1) + ' L20 ' + (top - 7) + '" stroke="#2a2018" stroke-width="1.1" stroke-linecap="round"/>' +
      '<g class="fl"><g transform="translate(20 ' + (top - 5) + ') scale(.74) translate(-20 -' + (top - 5) + ')"><path d="M20 ' + (top - 34) + 'C25 ' + (top - 24) + ' 26 ' + (top - 14) + ' 20 ' + (top - 5) + 'C14 ' + (top - 14) + ' 15 ' + (top - 24) + ' 20 ' + (top - 34) + 'Z" fill="url(#' + id + 'o)"/>' +
      '<path d="M20 ' + (top - 24) + 'C23 ' + (top - 17) + ' 23 ' + (top - 11) + ' 20 ' + (top - 6) + 'C17 ' + (top - 11) + ' 17 ' + (top - 17) + ' 20 ' + (top - 24) + 'Z" fill="#f8e4a6" opacity=".8"/>' +
      '</g></g></svg>';
  }

  function candles(n) {
    var h = "", xs = [3, 12, 22, 31, 41, 52, 62, 71, 81, 91];
    for (var i = 0; i < n; i++) {
      var x = xs[Math.floor(i * xs.length / n)] + Math.random() * 3;
      var y = Math.random() * 34, len = 22 + Math.round(Math.random() * 26), sc = (.8 + Math.random() * .5).toFixed(2);
      var blur = sc < .95 ? " far" : "";
      h += '<div class="m-candle' + blur + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(0) + 'px;--sc:' + sc + ';animation-duration:' + (7 + Math.random() * 5).toFixed(1) + 's;animation-delay:-' + (Math.random() * 8).toFixed(1) + 's">' + candleSvg(len) + '</div>';
    }
    return '<div class="m-candles" aria-hidden="true">' + h + '</div>';
  }

  function stars(n) {
    var h = "";
    for (var i = 0; i < n; i++) {
      var s = (Math.random() * 2 + 1).toFixed(1);
      h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 62).toFixed(1) + '%;width:' + s + 'px;height:' + s + 'px;animation-delay:-' + (Math.random() * 5).toFixed(1) + 's"></i>';
    }
    return '<div class="m-stars" aria-hidden="true">' + h + "</div>";
  }

  function scene(opts) {
    opts = opts || {};
    return '<div class="magic-scene' + (opts.compact ? " compact" : "") + '" aria-hidden="true">' +
      stars(opts.compact ? 40 : 70) +
      '<div class="m-aurora"></div><div class="m-moon"><span></span></div>' +
      '<div class="m-cloud c1"></div><div class="m-cloud c2"></div><div class="m-cloud c3"></div>' +
      castle() +
      '<div class="m-mist"></div>' +
      '<i class="m-shoot s1"></i><i class="m-shoot s2"></i>' +
      (opts.candles === false ? "" : candles(opts.compact ? 6 : 11)) +
      '<div class="m-owl">' + owl() + "</div>" +
      '<div class="m-snitch">' + snitch() + "</div></div>";
  }

  /* ---------- injection (works with the SPA-style re-renders) ---------- */
  function inject() {
    var hero = document.querySelector(".hero:not([data-magic])");
    if (hero) { hero.setAttribute("data-magic", "1"); hero.insertAdjacentHTML("afterbegin", scene()); }
    var lv = document.querySelector(".login-visual:not([data-magic])");
    if (lv) { lv.setAttribute("data-magic", "1"); lv.insertAdjacentHTML("afterbegin", scene({ compact: true, candles: false })); }
    var ls = document.querySelector(".loading-screen:not([data-magic])");
    if (ls) { ls.setAttribute("data-magic", "1"); ls.insertAdjacentHTML("afterbegin", scene({ compact: true, candles: true })); }
    document.querySelectorAll(".loading-mark:not([data-crest])").forEach(function (m) { m.setAttribute("data-crest", "1"); m.innerHTML = crest(64); });
    document.querySelectorAll(".brand:not([data-crest])").forEach(function (b) { b.setAttribute("data-crest", "1"); b.insertAdjacentHTML("afterbegin", '<span class="brand-crest">' + crest(24) + "</span>"); });
    if (!document.querySelector(".magic-horizon") && document.body.getAttribute("data-page") && document.body.getAttribute("data-page") !== "home" && !document.querySelector(".login-screen")) {
      document.body.insertAdjacentHTML("beforeend", '<div class="magic-horizon" aria-hidden="true">' + castle() + '<div class="m-mist"></div></div>');
    }
    if (!document.querySelector(".page-ornament-done") && document.querySelector(".page-header")) {
      document.querySelectorAll(".page-header:not([data-orn])").forEach(function (p) {
        p.setAttribute("data-orn", "1");
        var e = p.querySelector(".eyebrow");
        if (e) e.insertAdjacentHTML("afterend", '<div class="orn" aria-hidden="true"><i></i><b>✦</b><i></i></div>');
      });
    }
  }

  /* ---------- ambient canvas: dust, petals, stars + wand trail ---------- */
  var cv, cx, W = 0, H = 0, parts = [], trail = [], mouse = { x: -99, y: -99, on: false }, running = true;

  function isDark() { return document.body.classList.contains("dark-mode"); }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn(kind) {
    var p = { kind: kind, x: Math.random() * W, y: Math.random() * H, r: 0, vx: 0, vy: 0, a: Math.random() * 6.28, va: (Math.random() - .5) * .02, t: Math.random() * 6.28, tw: .01 + Math.random() * .03, sway: Math.random() * 30 + 10 };
    if (kind === "dust") { p.r = Math.random() * 1.8 + .6; p.vx = (Math.random() - .5) * .2; p.vy = -(Math.random() * .25 + .05); }
    else { p.r = Math.random() * 4 + 3; p.vx = -(Math.random() * .3 + .1); p.vy = Math.random() * .5 + .25; }
    return p;
  }
  function initParts() {
    parts = [];
    var n = Math.round(Math.min(46, W / 34));
    for (var i = 0; i < n; i++) parts.push(spawn(i % 3 === 0 ? "petal" : "dust"));
  }
  function frame() {
    if (!running) return;
    cx.clearRect(0, 0, W, H);
    var dark = isDark();
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.t += p.tw; p.a += p.va;
      p.x += p.vx + (p.kind === "petal" ? Math.sin(p.t * 3) * .5 : 0);
      p.y += p.vy;
      if (p.y < -12 || p.y > H + 12 || p.x < -12 || p.x > W + 12) { var q = spawn(p.kind); q.y = p.kind === "dust" ? H + 8 : -8; q.x = Math.random() * W; parts[i] = q; continue; }
      if (p.kind === "dust") {
        var al = (.22 + Math.sin(p.t * 4) * .18) * (dark ? .85 : .7);
        var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, dark ? "rgba(255,226,140," + al + ")" : "rgba(184,134,43," + (al*.6) + ")"); g.addColorStop(1, "rgba(255,200,80,0)");
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 5, 0, 6.28); cx.fill();
      } else {
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a);
        cx.fillStyle = dark ? "rgba(214,120,140,.4)" : "rgba(156,31,58,.22)";
        cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * .5, 0, 0, 6.28); cx.fill(); cx.restore();
      }
    }
    // wand trail
    for (var j = trail.length - 1; j >= 0; j--) {
      var s = trail[j]; s.life -= .03;
      if (s.life <= 0) { trail.splice(j, 1); continue; }
      s.x += s.vx; s.y += s.vy; s.vy += .03;
      cx.save(); cx.globalAlpha = s.life; cx.translate(s.x, s.y); cx.rotate(s.life * 4);
      cx.fillStyle = s.c; cx.beginPath();
      var r = s.r * s.life;
      cx.moveTo(0, -r * 2); cx.lineTo(r * .5, -r * .5); cx.lineTo(r * 2, 0); cx.lineTo(r * .5, r * .5); cx.lineTo(0, r * 2); cx.lineTo(-r * .5, r * .5); cx.lineTo(-r * 2, 0); cx.lineTo(-r * .5, -r * .5); cx.closePath(); cx.fill(); cx.restore();
    }
    requestAnimationFrame(frame);
  }
  function setupCanvas() {
    cv = document.createElement("canvas"); cv.id = "magicCanvas"; cv.setAttribute("aria-hidden", "true");
    document.body.insertBefore(cv, document.body.firstChild);
    cx = cv.getContext("2d"); resize(); initParts();
    window.addEventListener("resize", function () { resize(); initParts(); });
    document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) requestAnimationFrame(frame); });
    if (!coarse) {
      var last = 0, colors = ["#f6e6b4", "#f0c24b", "#fff3d2", "#f4cf80", "#d4d6f5"];
      window.addEventListener("mousemove", function (e) {
        var now = performance.now(); if (now - last < 28) return; last = now;
        for (var k = 0; k < 2; k++) trail.push({ x: e.clientX + (Math.random() - .5) * 6, y: e.clientY + (Math.random() - .5) * 6, vx: (Math.random() - .5) * .8, vy: Math.random() * .6 - .2, r: 2.6 + Math.random() * 3, life: 1, c: colors[(Math.random() * colors.length) | 0] });
        if (trail.length > 80) trail.splice(0, trail.length - 80);
      }, { passive: true });
    }
    window.addEventListener("mousedown", function (e) {
      for (var k = 0; k < 16; k++) { var an = Math.random() * 6.28, sp = 1 + Math.random() * 2.6; trail.push({ x: e.clientX, y: e.clientY, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: 2.5 + Math.random() * 3, life: 1, c: k % 3 ? "#f4d27e" : "#fff3d2" }); }
    });
    requestAnimationFrame(frame);
  }

  /* ---------- boot ---------- */
  function boot() {
    inject();
    if (!reduce) setupCanvas();
    var t = null;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(inject, 40); }).observe(document.body, { childList: true, subtree: true });
    // golden snitch: tap it to make it dart away
    document.addEventListener("click", function (e) {
      var s = e.target.closest && e.target.closest(".m-snitch");
      if (s) { s.classList.remove("zap"); void s.offsetWidth; s.classList.add("zap"); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
