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

  /* ---------- OWL v4.4: realistic brown eagle-owl in flight, letter in beak ----------
     Same idea as the reference picture (owl flying at you, wings swept up, letter in its beak) but in warm brown plumage.
     Every feather is generated with a seeded RNG: asymmetric vanes, emarginated primaries, barbs, bars, splits.
     The owl is split into separate SVG layers (left/right arm, left/right hand, body, letter, head). Each layer is
     rasterised once by the browser and then only moved by the GPU, so the extra detail costs nothing during the wingbeat. */
  function owl() {
    var id = "ow" + (++uid), seed = 31 + uid * 977;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function r(a, b) { return a + (b - a) * rnd(); }
    function n(v) { return Math.round(v * 10) / 10; }
    var W = 460, H = 370, CX = 260;
    function pct(v, tot) { return n(v / tot * 100) + "%"; }

    /* ----- one feather, drawn from its base (0,0) pointing +Y; the caller rotates / places it ----- */
    var TS = [0, .06, .14, .24, .36, .48, .6, .7, .78, .85, .91, .96, .99, 1];
    function F(x, y, rot, len, wid, o) {
      o = o || {};
      var hw = wid / 2, asym = o.asym == null ? .2 : o.asym, bend = (o.bend == null ? r(-.05, .05) : o.bend) * len;
      function prof(t) {
        var f = t < .3 ? .26 + .74 * Math.sin(t / .3 * Math.PI / 2) : 1, s = o.pointy ? .5 : .72;
        if (t > s) { var u = (t - s) / (1 - s); f *= o.pointy ? Math.pow(Math.max(0, 1 - Math.pow(u, 1.5)), .9) : Math.pow(Math.max(0, 1 - Math.pow(u, 2.3)), .5); }
        return f;
      }
      function side(t, sd) {
        var f = prof(t), k = sd > 0 ? 1 - asym : 1 + asym;
        if (o.notch && sd > 0 && t > .56 && t < .82) f *= 1 - .45 * Math.sin((t - .56) / .26 * Math.PI);
        if (o.notchIn && sd < 0 && t > .6 && t < .86) f *= 1 - .36 * Math.sin((t - .6) / .26 * Math.PI);
        return hw * f * k;
      }
      function cx(t) { return bend * t * t; }
      var Lp = [], Rp = [], i, t, jy;
      for (i = 0; i < TS.length; i++) {
        t = TS[i]; jy = (i > 1 && i < TS.length - 2) ? r(-.3, .3) : 0;
        Lp.push([cx(t) - side(t, -1) + r(-.25, .25), len * t + jy]);
        Rp.push([cx(t) + side(t, 1) + r(-.25, .25), len * t + jy]);
      }
      var d = "M" + n(Lp[0][0]) + " 0";
      for (i = 1; i < Lp.length; i++) d += "L" + n(Lp[i][0]) + " " + n(Lp[i][1]);
      for (i = Rp.length - 2; i >= 0; i--) d += "L" + n(Rp[i][0]) + " " + n(Rp[i][1]);
      var fill = o.fill || ("url(#" + id + o.g + Math.floor(rnd() * 3) + ")");
      var s = '<path d="' + d + 'Z" fill="' + fill + '" stroke="#34200f" stroke-opacity="' + (o.edge || .5) + '" stroke-width=".6" stroke-linejoin="round"/>';
      if (len > 22) {   /* barbs: fine diagonal hairlines from the shaft toward the tip */
        var dk = "", lt = "", m = Math.round(len / 4.4), t2, xr, seg, e1, e2;
        for (i = 1; i < m; i++) {
          t = .05 + .9 * i / m; t2 = Math.min(.985, t + .08); xr = cx(t);
          e1 = cx(t2) + side(t2, 1) * .94; e2 = cx(t2) - side(t2, -1) * .94;
          seg = "M" + n(xr) + " " + n(len * t) + "L" + n(e1) + " " + n(len * t2) + "M" + n(xr) + " " + n(len * t) + "L" + n(e2) + " " + n(len * t2);
          if (i % 2) dk += seg; else lt += seg;
        }
        s += '<path d="' + dk + '" stroke="#1f1004" stroke-opacity=".2" stroke-width=".55" fill="none"/><path d="' + lt + '" stroke="#fff2d0" stroke-opacity=".2" stroke-width=".55" fill="none"/>';
      }
      if (o.bars) {     /* dark transverse bars, kept inside the vane */
        var bs = "", t0 = o.barT0 == null ? .34 : o.barT0, sp = o.barSpan == null ? .5 : o.barSpan, wl, wr, yy, cc;
        for (i = 0; i < o.bars; i++) {
          t = t0 + i * (sp / o.bars) + r(-.015, .015); wl = side(t, -1) * .92; wr = side(t, 1) * .92; yy = len * t; cc = cx(t);
          bs += "M" + n(cc - wl) + " " + n(yy) + "Q" + n(cc) + " " + n(yy + len * .06) + " " + n(cc + wr) + " " + n(yy);
        }
        s += '<path d="' + bs + '" fill="none" stroke="' + (o.barCol || "#47290f") + '" stroke-opacity="' + (o.barOp || .5) + '" stroke-width="' + n(Math.max(1.3, len * .052)) + '"/>';
      }
      if (o.tip) {      /* dark sub-terminal band */
        var td = "M" + n(Lp[9][0]) + " " + n(Lp[9][1]);
        for (i = 10; i < TS.length; i++) td += "L" + n(Lp[i][0]) + " " + n(Lp[i][1]);
        for (i = TS.length - 2; i >= 9; i--) td += "L" + n(Rp[i][0]) + " " + n(Rp[i][1]);
        s += '<path d="' + td + 'Z" fill="#33200f" fill-opacity="' + (o.tipOp || .52) + '"/>';
      }
      if (o.spot) {     /* chevron spot on cream coverts */
        s += '<path d="M' + n(Lp[8][0] * .8) + " " + n(Lp[8][1]) + "Q" + n(cx(1)) + " " + n(len * 1.03) + " " + n(Rp[8][0] * .8) + " " + n(Rp[8][1]) + '" fill="none" stroke="#583519" stroke-opacity=".34" stroke-width="' + n(Math.max(1.1, wid * .12)) + '" stroke-linecap="round"/>';
      }
      if (o.streak) {   /* dark central streak (breast feathers) */
        var w = o.streak;
        s += '<path d="M' + n(-w) + " " + n(len * .04) + "Q" + n(-w * .55) + " " + n(len * .5) + " " + n(cx(.86)) + " " + n(len * .88) + "Q" + n(w * .55) + " " + n(len * .5) + " " + n(w) + " " + n(len * .04) + 'Z" fill="#3a2010" fill-opacity="' + (o.streakOp || .72) + '"/>';
      }
      s += '<path d="M0 0Q' + n(cx(.5)) + " " + n(len * .5) + " " + n(cx(.96)) + " " + n(len * .96) + '" fill="none" stroke="#f6e7c0" stroke-opacity="' + (o.rach == null ? .4 : o.rach) + '" stroke-width=".7"/>';
      if (len > 26 && rnd() < .55) {   /* a split in the vane */
        var ts = r(.45, .78), sdn = rnd() < .5 ? 1 : -1, ex = cx(ts) + sdn * side(ts, sdn);
        s += '<path d="M' + n(ex) + " " + n(len * ts) + "L" + n(ex * .45 + cx(ts) * .55) + " " + n(len * (ts + .13)) + '" stroke="#1d0f05" stroke-opacity=".55" stroke-width=".8" fill="none"/>';
      }
      return '<g transform="translate(' + n(x) + " " + n(y) + ") rotate(" + n(rot) + ')"' + (o.op ? ' opacity="' + o.op + '"' : "") + ">" + s + "</g>";
    }

    /* ----- gradients / filters (one hidden svg, referenced by every layer) ----- */
    function lg(nm, st) { return '<linearGradient id="' + id + nm + '" x1="0" y1="0" x2="0" y2="1">' + st.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"/>'; }).join("") + "</linearGradient>"; }
    var defs = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
      lg("f0", [[0, "#d6b684"], [.55, "#b98d58"], [1, "#82552d"]]) + lg("f1", [[0, "#dfc08e"], [.55, "#c39c66"], [1, "#936539"]]) + lg("f2", [[0, "#c9a572"], [.55, "#a67a49"], [1, "#6f4825"]]) +
      lg("c0", [[0, "#f3e2ba"], [.6, "#e4ca98"], [1, "#c9a672"]]) + lg("c1", [[0, "#f7ead0"], [.6, "#ead3a4"], [1, "#d3b080"]]) + lg("c2", [[0, "#ecd4a0"], [.6, "#dbbb88"], [1, "#b98f5c"]]) +
      lg("d0", [[0, "#8a5c33"], [.6, "#6a4222"], [1, "#442612"]]) + lg("d1", [[0, "#97683a"], [.6, "#774b27"], [1, "#4d2c15"]]) + lg("d2", [[0, "#7a5230"], [.6, "#5b3920"], [1, "#3a2010"]]) +
      lg("b0", [[0, "#e6c692"], [.7, "#d6b07a"], [1, "#b88c57"]]) + lg("b1", [[0, "#ecd3a2"], [.7, "#ddbb86"], [1, "#c09762"]]) + lg("b2", [[0, "#dcb780"], [.7, "#c9a068"], [1, "#a97c48"]]) +
      '<radialGradient id="' + id + 'bd" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#e8cb96"/><stop offset=".6" stop-color="#c79c65"/><stop offset="1" stop-color="#7d5430"/></radialGradient>' +
      '<radialGradient id="' + id + 'sh" cx=".5" cy=".42" r=".62"><stop offset=".55" stop-color="#2a1608" stop-opacity="0"/><stop offset="1" stop-color="#2a1608" stop-opacity=".42"/></radialGradient>' +
      '<radialGradient id="' + id + 'hd" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#8d5e33"/><stop offset="1" stop-color="#4a2c15"/></radialGradient>' +
      '<radialGradient id="' + id + 'dc" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#dcb67c"/><stop offset=".6" stop-color="#c39458"/><stop offset="1" stop-color="#8a5c2d"/></radialGradient>' +
      '<radialGradient id="' + id + 'ir" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f6ae24"/><stop offset=".55" stop-color="#e5811a"/><stop offset="1" stop-color="#8e4308"/></radialGradient>' +
      '<linearGradient id="' + id + 'bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b6450"/><stop offset=".5" stop-color="#3b362b"/><stop offset="1" stop-color="#1c1912"/></linearGradient>' +
      '<linearGradient id="' + id + 'ws" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b0d03" stop-opacity=".5"/><stop offset=".45" stop-color="#1b0d03" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 'rm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bcd2ff" stop-opacity=".2"/><stop offset="1" stop-color="#bcd2ff" stop-opacity=".6"/></linearGradient>' +
      '<linearGradient id="' + id + 'pp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6eacb"/><stop offset="1" stop-color="#dcc999"/></linearGradient>' +
      '<filter id="' + id + 'F" x="-8%" y="-25%" width="116%" height="150%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="' + (uid % 7 + 3) + '" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="' + id + 'B" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.2"/></filter>' +
      '<filter id="' + id + 'b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1"/></filter>' +
      "</defs></svg>";

    function layer(inner, cls) { return '<svg class="ow-layer' + (cls ? " " + cls : "") + '" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' + inner + "</svg>"; }

    /* ----- one wing, built in right-wing coordinates (origin = shoulder, +x outward, +y down) and mirrored for the left ----- */
    var SY = 108, SOFF = 32;
    function lead(x) { return -22 * Math.sin(Math.min(x, 104) / 104 * Math.PI / 2); }
    function wing(sx, SY, far) {
      var dir = -1, i, arm = "", hand = "";
      var baseD = "M-8 -4Q50 -30 106 -23L114 -6L102 48L40 50L-6 46Z";
      arm += '<path d="' + baseD + '" fill="#5a3819"/>';
      for (i = 10; i >= 0; i--) {                         /* secondaries */
        var lx = 6 + i * 8.7, len = 55 + 15 * Math.sin(Math.min(1, i / 6) * Math.PI / 2) + (i < 3 ? 7 : 0) + r(-2, 2);
        arm += F(lx, lead(lx) + 20, -(-10 + i * 1.8 + r(-1.3, 1.3)), len, 17.5, { g: "f", bars: 4, tip: true, asym: .24, barT0: .3, barSpan: .5 });
      }
      for (i = 10; i >= 0; i--) {                         /* greater coverts */
        var gx = 8 + i * 8.7;
        arm += F(gx, lead(gx) + 7, -(-9 + i * 1.8 + r(-1.3, 1.3)), 38 + r(-2, 2), 16.5, { g: "c", spot: true, asym: .15, rach: .2 });
      }
      for (i = 10; i >= 0; i--) {                         /* median coverts */
        var mx = 10 + i * 8.5;
        arm += F(mx, lead(mx) - 1, -(-8 + i * 1.7 + r(-1.5, 1.5)), 29 + r(-2, 2), 14.5, { g: "c", spot: true, asym: .12, rach: .2 });
      }
      for (i = 11; i >= 0; i--) {                         /* lesser coverts */
        var ex = 6 + i * 8.2;
        arm += F(ex, lead(ex) - 7, -(-7 + i * 1.5 + r(-1.5, 1.5)), 21 + r(-2, 2), 12.5, { g: "b", asym: .1, bars: 1, barT0: .5, barSpan: .1, rach: .2 });
      }
      for (i = 13; i >= 0; i--) {                         /* leading-edge fringe */
        var fx = 3 + i * 7.6;
        arm += F(fx, lead(fx) - 12, -(-6 + i * 1.3 + r(-1.5, 1.5)), 13 + r(-1.5, 1.5), 9.5, { g: i % 3 ? "b" : "c", asym: .05, edge: .3, rach: .15 });
      }
      arm += '<ellipse cx="101" cy="-5" rx="18" ry="10" fill="#1e0f06" opacity=".55" filter="url(#' + id + 'B)"/>';   /* carpal patch */
      for (i = 0; i < 5; i++) arm += F(86 + i * 5.6, -9 + i * .8, -(6 + i * 5 + r(-2, 2)), 21 + r(-2, 2), 10.5, { g: "d", asym: .1, bars: 1, barT0: .6, barSpan: .1, edge: .3, rach: .15 });
      for (i = 0; i < 2; i++) arm += F(108 + i * 2, -21 + i * 1.2, -(62 + i * 12), 15 - i * 3, 7, { g: "d", pointy: true, edge: .3 });   /* alula */
      arm += '<path d="' + baseD + '" fill="url(#' + id + 'ws)"/>';
      arm += '<path d="M-8 -5Q50 -31 106 -24" fill="none" stroke="url(#' + id + 'rm)" stroke-width="1.6" stroke-opacity=".6" stroke-linecap="round" filter="url(#' + id + 'b)"/>';

      var plen = [78, 86, 92, 96, 97, 94, 87, 78, 62];   /* primaries: fingers spread */
      for (i = 8; i >= 0; i--) {
        hand += F(102 + i * 7.4, -9 + i * 1.1, -(5 + i * 7.6 + r(-1.2, 1.2)), plen[i] + r(-2, 2), 14.8 - i * .45,
          { g: "f", bars: 5, tip: true, pointy: i > 4, notch: i >= 2 && i <= 6, notchIn: i >= 5, asym: .3, barT0: .26, barSpan: .52, tipOp: .6 });
      }
      for (i = 6; i >= 0; i--) hand += F(104 + i * 7.6, -15 + i * 1.1, -(6 + i * 9.4 + r(-1.2, 1.2)), 41 - i * 2.2 + r(-2, 2), 12.6, { g: "c", spot: true, asym: .2, rach: .2 });

      function wrap(c) { return '<g transform="translate(' + n(sx) + " " + SY + ") scale(" + dir + ' 1)"><g filter="url(#' + id + 'F)">' + c + "</g></g>"; }
      var wx = sx + dir * 104, wy = SY - 14, sOrg = pct(sx, W) + " " + pct(SY, H), wOrg = pct(wx, W) + " " + pct(wy, H);
      return '<div class="ow-arm' + (far ? ' ow-far' : '') + '" style="--d:' + dir + ";transform-origin:" + sOrg + '"><div class="ow-hand" style="--d:' + dir + ";transform-origin:" + wOrg + '">' + layer(wrap(hand)) + "</div>" + layer(wrap(arm)) + "</div>";
    }

    /* ----- SIDE VIEW: body, legs, tail (owl faces right) ----- */
    function interp(pts, x) {
      for (var q = 0; q < pts.length - 1; q++) if (x >= pts[q][0] && x <= pts[q + 1][0]) return pts[q][1] + (pts[q + 1][1] - pts[q][1]) * (x - pts[q][0]) / (pts[q + 1][0] - pts[q][0]);
      return null;
    }
    var TOP = [[140, 214], [200, 164], [250, 156], [300, 152], [322, 178]], BOT = [[140, 226], [168, 250], [214, 268], [262, 262], [306, 250], [324, 214]];
    function toe(x0, t) {
      var tx = x0 + t * 7, s = '<path d="M' + n(x0 + t * 3 - 3.8) + " 214L" + n(tx - 3.3) + " 234Q" + n(tx) + " 238 " + n(tx + 3.3) + " 234L" + n(x0 + t * 3 + 3.8) + ' 214Z" fill="url(#' + id + 'c1)" stroke="#5a3b1c" stroke-opacity=".6" stroke-width=".7"/>';
      for (var k = 0; k < 2; k++) s += '<path d="M' + n(tx - 2.8) + " " + (221 + k * 6) + "q2.8 2 5.6 0" + '" fill="none" stroke="#7b5530" stroke-opacity=".5" stroke-width=".8"/>';
      s += '<path d="M' + n(tx - 3.3) + " 234Q" + n(tx - 4.2) + " 244 " + n(tx + t * 1.6) + " 251Q" + n(tx + 4.4) + " 243 " + n(tx + 3.3) + ' 234Z" fill="#1d130a" stroke="#0b0703" stroke-width=".5"/>';
      return s;
    }
    function body() {
      var s = "", i, k, x, y;
      for (i = 0; i < 7; i++) s += F(152, 212 + (i - 3) * 3.5, 84 + (i - 3) * 8, 112 - Math.abs(i - 3) * 6 + r(-2, 2), 28, { g: "f", bars: 5, tip: true, asym: 0, barT0: .22, barSpan: .6, tipOp: .55 });
      /* tucked legs gripping the letter */
      s += '<path d="M248 250L250 292L280 292L282 250Z" fill="#c9a572"/>';
      for (k = 0; k < 8; k++) s += F(265 + r(-9, 9), 252 + k * 5, r(-6, 6), 21, 14, { g: "c", bars: 2, barT0: .5, barSpan: .3, asym: .05, edge: .35 });
      s += '<g transform="translate(266 292) scale(.8 .58) translate(-266 -214)">' + toe(256, 0) + toe(266, 0) + toe(276, 0) + "</g>";
      var torso = "M140 214C160 178 200 160 250 156C290 152 316 160 322 188C326 222 306 252 262 262C214 270 168 250 140 226Z";
      var tors = '<path d="' + torso + '" fill="url(#' + id + 'bd)" stroke="#4a2c14" stroke-opacity=".6" stroke-width="1"/>', fe = "";
      for (x = 150; x <= 322; x += 12) {                  /* rear feathers first, front ones overlap them */
        var t0 = interp(TOP, x), b0 = interp(BOT, x); if (t0 == null || b0 == null) continue;
        for (y = t0 + 2; y <= b0 - 2; y += 10.5) {
          var u = (y - t0) / (b0 - t0), up = u < .42, rot = 8 + (322 - x) / 172 * 74 + r(-7, 7);
          fe += F(x + r(-1.5, 1.5), y + r(-1, 1), rot, 30 + r(-3, 3), 14.5, up ? { g: "d", bars: 3, barT0: .35, barSpan: .45, barCol: "#e2c895", barOp: .3, asym: .08, edge: .35, rach: .25 } : { g: "b", streak: 3.2 * (1 - u * .4), streakOp: .82 - u * .25, bars: 2, barT0: .45, barSpan: .3, asym: 0, edge: .22, barOp: .3, rach: .22 });
        }
      }
      s += tors + '<g filter="url(#' + id + 'F)">' + fe + "</g>";
      s += '<path d="' + torso + '" fill="url(#' + id + 'sh)"/>';
      for (k = 0; k < 9; k++) s += F(250 + r(-14, 14), 256 + r(0, 6), r(-12, 12), 20, 14, { g: "b", asym: .05, edge: .3, bars: 1, barT0: .5, barSpan: .1 });   /* thigh feathers over the belly edge */
      return layer(s);
    }

    /* ----- letter hanging from the talons ----- */
    function letter() {
      var s = '<g transform="rotate(-7 266 316)">' +
        '<rect x="240" y="322" width="56" height="42" rx="2" fill="#120a04" opacity=".4" filter="url(#' + id + 'b)"/>' +
        '<rect x="238" y="316" width="58" height="42" rx="2" fill="url(#' + id + 'pp)" stroke="#a78d55" stroke-width=".9"/>' +
        '<path d="M238 317L267 339L296 317" fill="none" stroke="#a78d55" stroke-width=".9"/><path d="M238 358L260 334M296 358L274 334" stroke="#c5ad78" stroke-width=".7" fill="none"/>' +
        '<circle cx="267" cy="340" r="6" fill="#86182c" stroke="#52101d" stroke-width=".8"/><circle cx="265.4" cy="338" r="2" fill="#c04258" opacity=".6"/>' +
        '<path d="M264 337.4v5.2M270 337.4v5.2M264 340h6" stroke="#e8bcc6" stroke-width=".8" stroke-linecap="round"/></g>';
      return '<div class="ow-letter" style="transform-origin:' + pct(266, W) + " " + pct(300, H) + '">' + layer(s) + "</div>";
    }

    /* ----- eye / barbs helpers ----- */
    function eye(cx, cy) {
      var fib = "";
      for (var k = 0; k < 18; k++) { var a = k / 18 * Math.PI * 2; fib += "M" + n(cx + Math.cos(a) * 5.2) + " " + n(cy + Math.sin(a) * 5.2) + "L" + n(cx + Math.cos(a) * 9.6) + " " + n(cy + Math.sin(a) * 9.6); }
      return '<g transform="translate(' + cx + " " + cy + ") scale(.88) translate(" + -cx + " " + -cy + ')">' +
        '<ellipse cx="' + cx + '" cy="' + (cy + 1) + '" rx="19" ry="17" fill="#1c0f06" opacity=".62" filter="url(#' + id + 'B)"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="12.4" fill="#25150a"/><circle cx="' + cx + '" cy="' + cy + '" r="10.2" fill="url(#' + id + 'ir)"/>' +
        '<path d="' + fib + '" stroke="#6b2f05" stroke-opacity=".5" stroke-width=".6" fill="none"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="10.2" fill="none" stroke="#4f2305" stroke-opacity=".75" stroke-width="1.3"/>' +
        '<ellipse cx="' + cx + '" cy="' + cy + '" rx="5.2" ry="5.5" fill="#030201"/>' +
        '<path d="M' + (cx - 11.5) + " " + (cy + 1) + "Q" + cx + " " + (cy - 14) + " " + (cx + 11.5) + " " + (cy + 1) + "Q" + cx + " " + (cy - 6) + " " + (cx - 11.5) + " " + (cy + 1) + 'Z" fill="#1a0e06" opacity=".7"/>' +
        '<ellipse cx="' + (cx - 3.3) + '" cy="' + (cy - 3.6) + '" rx="2.1" ry="1.7" fill="#fff" opacity=".95"/><circle cx="' + (cx + 2.8) + '" cy="' + (cy + 3) + '" r=".9" fill="#fff" opacity=".5"/></g>';
    }
    function ringBarbs(cx, cy, rx, ry, N, r0, r1, col, op, w) {
      var s = "";
      for (var k = 0; k < N; k++) { var a = k / N * Math.PI * 2 + r(-.03, .03), q = r(r0, r0 + .04), q2 = r(r1 - .03, r1 + .04); s += "M" + n(cx + Math.cos(a) * rx * q) + " " + n(cy + Math.sin(a) * ry * q) + "L" + n(cx + Math.cos(a) * rx * q2) + " " + n(cy + Math.sin(a) * ry * q2); }
      return '<path d="' + s + '" stroke="' + col + '" stroke-opacity="' + op + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>';
    }

    /* ----- head in profile: ear tuft, tawny disc, one glaring eye, hooked beak ----- */
    function head() {
      var s = "", k;
      for (k = 4; k >= 0; k--) s += F(316 - k * 4.5, 128 + k * 1.6, 180 - (12 + k * 7 + r(-2, 2)), 42 - k * 4.2 + r(-1.5, 1.5), 10.5, { g: "d", bars: 3, barT0: .3, barSpan: .5, barCol: "#e0c58f", barOp: .4, asym: .1, pointy: true, edge: .55 });
      for (k = 0; k < 8; k++) s += F(304 + k * 7, 192 + r(-2, 3), 10 + k * 3 + r(-5, 5), 24, 13, { g: "b", asym: .05, edge: .3, bars: 1, barT0: .5, barSpan: .1 });   /* throat / neck feathers */
      var skull = "M296 162C294 132 314 116 340 118C362 121 374 142 372 164C370 186 352 202 328 202C308 200 297 186 296 162Z";
      s += '<path d="' + skull + '" fill="url(#' + id + 'hd)" stroke="#2e1a0b" stroke-opacity=".75" stroke-width="1"/>';
      var mt = "", lt = "", mx, my;
      for (k = 0; k < 60; k++) { mx = r(300, 366); my = r(122, 150); if (Math.pow((mx - 334) / 40, 2) + Math.pow((my - 160) / 42, 2) > .95) continue; if (k % 3) mt += "M" + n(mx) + " " + n(my) + "q3 -3 6 0"; else lt += "M" + n(mx) + " " + n(my) + "l3 -2"; }
      s += '<path d="' + mt + '" stroke="#24130a" stroke-opacity=".5" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="' + lt + '" stroke="#d6b27c" stroke-opacity=".55" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
      s += '<ellipse cx="342" cy="168" rx="27" ry="31" fill="url(#' + id + 'dc)" stroke="#3a210e" stroke-opacity=".5" stroke-width="1.4"/>';
      s += ringBarbs(342, 168, 27, 31, 90, .56, .82, "#f1dcae", .22, .8) + ringBarbs(342, 168, 27, 31, 110, .84, 1.03, "#3f2410", .4, .8) + ringBarbs(342, 168, 27, 31, 60, .3, .62, "#5b3517", .2, .7);
      s += '<path d="M330 148Q350 144 368 158Q350 155 333 158Z" fill="#1d0f06" opacity=".88"/><path d="M330 144Q350 140 366 152" fill="none" stroke="#e8cf9c" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/>';
      s += eye(352, 166);
      s += '<path d="M362 168C378 167 390 178 388 196C381 187 372 183 362 184Z" fill="url(#' + id + 'bk)" stroke="#0e0b06" stroke-width=".8"/>' +
        '<path d="M364 185Q376 188 379 195Q370 196 363 190Z" fill="#26221a" stroke="#0e0b06" stroke-width=".6"/>' +
        '<path d="M366 172Q380 174 385 188" fill="none" stroke="#a9a28c" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/><ellipse cx="368" cy="173" rx="1.6" ry="2" fill="#0a0805"/>';
      var bs = ""; for (k = 0; k < 8; k++) bs += "M" + n(360 - k * .6) + " " + n(172 + k * 1.6) + "q" + n(5 + k * .7) + " " + n(1 + k * .4) + " " + n(8 + k) + " " + n(4 + k * .9);
      s += '<path d="' + bs + '" stroke="#f1dfb4" stroke-opacity=".5" stroke-width=".8" fill="none" stroke-linecap="round"/>';
      s += '<path d="M298 150C300 130 318 118 340 119C356 121 368 130 372 144" fill="none" stroke="url(#' + id + 'rm)" stroke-width="1.5" stroke-opacity=".7" stroke-linecap="round" filter="url(#' + id + 'b)"/>';
      return '<div class="ow-head">' + layer('<g filter="url(#' + id + 'G)">' + s + "</g>") + "</div>";
    }

    var bodyLayer = body();
    defs = defs.replace("</defs>", '<filter id="' + id + 'G" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>');
    return '<div class="ow-stage" aria-hidden="true">' + defs + wing(204, 170, true) + letter() +
      '<div class="ow-body">' + bodyLayer + "</div>" + head() + wing(232, 184, false) + "</div>";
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
