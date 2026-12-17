/* Voyager Systems — scroll-linked depth (preview v3)
   Nothing here runs on a clock. Every state is a function of scroll
   position, so scrolling back up plays it backwards and the page is
   never left half-finished.

   Off completely for prefers-reduced-motion and for the site's own
   "Reduce motion" setting: the page then sits at rest, complete. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var coarseMQ = window.matchMedia("(hover: none), (pointer: coarse)");
  function reduced() { return reduceMQ.matches || root.classList.contains("a11y-motion"); }
  function coarse() { return coarseMQ.matches; }

  var stats = { frames: 0, deltas: [], draws: 0 };
  window.__vsStats = stats;

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var px = 0, py = 0;               /* pointer, -1..1 (eased) */
  var tpx = 0, tpy = 0;
  var sc = 0;                        /* scroll */
  var need = true, queued = false;

  /* ---------- 1. field ---------- */
  var field = document.getElementById("vs-field");
  var fctx = field && field.getContext("2d");
  var FW = 0, FH = 0, DPR = 1;

  function sizeField() {
    if (!fctx) return;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    FW = window.innerWidth; FH = window.innerHeight;
    field.width = Math.round(FW * DPR);
    field.height = Math.round(FH * DPR);
    field.style.width = FW + "px";
    field.style.height = FH + "px";
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function hash(i, j) {
    var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function drawField() {
    if (!fctx) return;
    var light = root.getAttribute("data-theme") === "light";
    var base = light ? "18, 17, 15" : "236, 231, 222";
    fctx.clearRect(0, 0, FW, FH);

    var gap = FW < 900 ? 46 : 58;
    var cols = Math.ceil(FW / gap) + 2, rows = Math.ceil(FH / gap) + 2;
    var span = rows * gap;

    for (var i = -1; i < cols; i++) {
      for (var j = -1; j < rows; j++) {
        var d = hash(i, j);
        var x = i * gap + (px * (3 + d * 11));
        var y = j * gap - (sc * (0.02 + d * 0.11)) + (py * (2 + d * 7));
        y = ((y % span) + span) % span;
        if (y < -2 || y > FH + 2) continue;
        var edge = Math.min(1, y / 90, (FH - y) / 90);
        if (edge <= 0) continue;
        var a = (0.075 + d * 0.17) * edge;
        fctx.fillStyle = "rgba(" + base + "," + a.toFixed(3) + ")";
        if (d > 0.82) fctx.fillRect(x, y, 1, 4);
        else if (d > 0.55) fctx.fillRect(x, y, 2, 2);
        else fctx.fillRect(x, y, 1, 1);
      }
    }

    var inset = 28, sx = px * 11, ly = FH - 26;
    fctx.strokeStyle = "rgba(" + base + "," + (light ? 0.10 : 0.09) + ")";
    fctx.lineWidth = 1;
    fctx.beginPath();
    fctx.moveTo(inset + sx, ly + 0.5);
    fctx.lineTo(FW - inset + sx, ly + 0.5);
    fctx.stroke();
    for (var k = 0; k < 40; k++) {
      var tx = inset + sx + k * 48;
      if (tx < inset - 1 || tx > FW - inset + 1) continue;
      fctx.beginPath();
      fctx.moveTo(tx + 0.5, ly);
      fctx.lineTo(tx + 0.5, ly + (k % 4 === 0 ? 7 : 3));
      fctx.stroke();
    }
  }

  /* ---------- 2. WebGL core, turned by the page ---------- */
  var coreCanvas = document.getElementById("vs-core3d");
  var core = null;

  function buildSphere() {
    var v = [], i, j, LAT = 12, LON = 24, SEG = 56;
    for (i = 1; i < LAT; i++) {
      var phi = Math.PI * i / LAT, y = Math.cos(phi), r = Math.sin(phi);
      for (j = 0; j < SEG; j++) {
        var a0 = 2 * Math.PI * j / SEG, a1 = 2 * Math.PI * (j + 1) / SEG;
        v.push(r * Math.cos(a0), y, r * Math.sin(a0), r * Math.cos(a1), y, r * Math.sin(a1));
      }
    }
    for (i = 0; i < LON; i++) {
      var th = 2 * Math.PI * i / LON, ct = Math.cos(th), st = Math.sin(th);
      for (j = 0; j < SEG; j++) {
        var p0 = Math.PI * j / SEG, p1 = Math.PI * (j + 1) / SEG;
        v.push(Math.sin(p0) * ct, Math.cos(p0), Math.sin(p0) * st,
               Math.sin(p1) * ct, Math.cos(p1), Math.sin(p1) * st);
      }
    }
    return new Float32Array(v);
  }

  function initCore() {
    if (!coreCanvas) return null;
    var gl = coreCanvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: false })
          || coreCanvas.getContext("experimental-webgl", { alpha: true, premultipliedAlpha: false });
    if (!gl) return null;
    var vs = [
      "attribute vec3 aPos;",
      "uniform mat3 uRot;",
      "uniform float uDist;",
      "varying float vZ;",
      "void main(){",
      "  vec3 p = uRot * aPos;",
      "  float s = uDist / (uDist + p.z);",
      "  gl_Position = vec4(p.xy * s * 0.92, 0.0, 1.0);",
      "  vZ = p.z;",
      "}"
    ].join("\n");
    var fs = [
      "precision mediump float;",
      "uniform vec3 uColor;",
      "varying float vZ;",
      "void main(){",
      "  float a = mix(0.85, 0.14, clamp((vZ + 1.0) * 0.5, 0.0, 1.0));",
      "  gl_FragColor = vec4(uColor, a);",
      "}"
    ].join("\n");
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    var data = buildSphere();
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    return {
      gl: gl, prog: prog, count: data.length / 3,
      uRot: gl.getUniformLocation(prog, "uRot"),
      uColor: gl.getUniformLocation(prog, "uColor"),
      uDist: gl.getUniformLocation(prog, "uDist"),
      theme: null
    };
  }

  function sizeCore() {
    if (!core) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = coreCanvas.clientWidth || 420;
    coreCanvas.width = Math.round(w * dpr);
    coreCanvas.height = Math.round(w * dpr);
    core.gl.viewport(0, 0, coreCanvas.width, coreCanvas.height);
  }

  function renderCore(p) {
    if (!core) return;
    var gl = core.gl;
    var light = root.getAttribute("data-theme") === "light";
    if (light !== core.theme) { core.theme = light; gl.clearColor(0, 0, 0, 0); }

    /* the page is the clock: one full turn across the hero, and the
       camera eases in as the hero leaves */
    var yaw = 0.6 + p * Math.PI * 1.9 + px * 0.42;
    var pitch = 0.38 + p * 0.55 + py * 0.26;
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var m = new Float32Array([cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]);

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(core.prog);
    gl.uniformMatrix3fv(core.uRot, false, m);
    gl.uniform1f(core.uDist, 3.25 - p * 0.85);
    if (light) gl.uniform3f(core.uColor, 0.07, 0.066, 0.059);
    else gl.uniform3f(core.uColor, 0.925, 0.906, 0.871);
    gl.drawArrays(gl.LINES, 0, core.count);
    stats.draws++;
    return yaw;
  }

  /* ---------- 3. annotations ---------- */
  var svg = null, lines = [], labels = [];

  function buildAnnotations() {
    if (!coreCanvas || coarse() || window.innerWidth < 900) return;
    var NS = "http://www.w3.org/2000/svg";
    svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "vs-anno");
    svg.setAttribute("viewBox", "0 0 420 420");
    svg.setAttribute("aria-hidden", "true");

    var cx = 210, cy = 210, r = 186;
    var pts = [
      { x: cx - r * 0.70, y: cy - r * 0.58, label: "LAT", val: "38.4" },
      { x: cx - r * 0.94, y: cy + r * 0.02, label: "ROT", val: "000.0" },
      { x: cx - r * 0.58, y: cy + r * 0.70, label: "DEP", val: "0.00" }
    ];

    pts.forEach(function (pt, i) {
      var g = document.createElementNS(NS, "g");
      var poly = document.createElementNS(NS, "polyline");
      poly.setAttribute("pathLength", "1");
      poly.setAttribute("stroke-dasharray", "1");
      poly.setAttribute("stroke-dashoffset", "1");
      poly.setAttribute("points", pt.x + "," + pt.y + " " + pt.x + "," + pt.y);
      g.appendChild(poly);

      var dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); dot.setAttribute("r", "1.6");
      dot.setAttribute("opacity", "0");
      g.appendChild(dot);

      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", pt.x - 8);
      t.setAttribute("y", pt.y + 3);
      t.setAttribute("text-anchor", "end");
      t.setAttribute("opacity", "0");
      t.textContent = pt.label + " " + pt.val;
      g.appendChild(t);

      svg.appendChild(g);
      lines.push({ el: poly, x: pt.x, y: pt.y, dot: dot, text: t, label: pt.label, i: i });
    });

    coreCanvas.parentNode.appendChild(svg);
  }

  function drawAnnotations(a, yaw) {
    if (!svg) return;
    var deg = ((yaw * 180 / Math.PI) % 360 + 360) % 360;
    lines.forEach(function (L, i) {
      var ai = clamp(a * 1.35 - i * 0.16, 0, 1);
      var len = 26 + 52 * ai;
      L.el.setAttribute("points", L.x + "," + L.y + " " + (L.x - len) + "," + L.y);
      L.el.setAttribute("stroke-dashoffset", (1 - ai).toFixed(3));
      L.dot.setAttribute("opacity", ai.toFixed(2));
      L.text.setAttribute("opacity", ai.toFixed(2));
      L.text.setAttribute("x", (L.x - len - 6).toFixed(1));
      if (L.label === "ROT") L.text.textContent = "ROT " + deg.toFixed(1) + "\u00B0";
      else if (L.label === "DEP") L.text.textContent = "DEP " + (0.30 + a * 0.62).toFixed(2);
    });
  }

  /* ---------- 4. rail ---------- */
  var railMark = null;

  function buildRail() {
    if (coarse() || window.innerWidth < 900) return;
    var rail = document.createElement("div");
    rail.className = "vs-rail";
    rail.setAttribute("aria-hidden", "true");
    railMark = document.createElement("i");
    rail.appendChild(railMark);
    document.body.appendChild(rail);
  }

  /* ---------- 5. section state from scroll ---------- */
  var sections = [], targets = [], docH = 1, vh = 1;

  function collect() {
    root.classList.add("vs-ready");
    sections = [].slice.call(document.querySelectorAll(".section, .hero"));
    var sel = [".hero .inner > *", ".section-head > *", ".card", ".price-card", ".product-card",
               ".split > div", ".cta-row", ".trust-row", ".footer-grid > div", ".legal h2"].join(",");
    targets = [].slice.call(document.querySelectorAll(sel));
    targets.forEach(function (el) {
      el.classList.add("js-reveal");
      var i = 0, sibs = el.parentNode ? el.parentNode.children : [];
      for (var k = 0; k < sibs.length; k++) {
        if (sibs[k] === el) break;
        if (sibs[k].classList && sibs[k].classList.contains("js-reveal")) i++;
      }
      el.style.setProperty("--vs-i", Math.min(i, 6));
    });
    docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    vh = window.innerHeight;
  }

  function paint() {
    sc = window.pageYOffset || 0;
    vh = window.innerHeight;
    docH = Math.max(1, document.documentElement.scrollHeight - vh);

    /* each section's progress: 0 when its top is at the fold, 1 once it
       has risen a little past it. Scrolling up reverses it. */
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      var p = clamp((vh - r.top) / (vh * 0.35), 0, 1);
      sections[i].style.setProperty("--p", p.toFixed(3));
    }

    drawField();

    if (railMark) {
      var pr = clamp(sc / docH, 0, 1);
      railMark.style.transform = "translateY(" + (pr * 219).toFixed(1) + "px)";
    }

    paintPin();

    var heroP = clamp(sc / Math.max(1, vh), 0, 1);
    var yaw = renderCore(heroP);
    drawAnnotations(clamp(1 - sc / (vh * 0.55), 0, 1), yaw || 0);
  }


  /* ---------- 6. pinned section: pre-rendered sequence ---------- */
  var pin = document.getElementById("vs-pin");
  var seqC = document.getElementById("vs-seq");
  var seqCtx = seqC && seqC.getContext("2d");
  var SEQ_N = 90, seqImgs = [], seqDrawn = -1, seqLoading = false;
  var pinOn = false, steps = [], meterBar = null, meterTxt = null, pinObserver = null;

  var SHEET_COLS = 5, SHEET_ROWS = 6, PER_SHEET = SHEET_COLS * SHEET_ROWS;
  var SHEET_W = 900, SHEET_H = 562;
  var SHEETS = 3;

  function seqSrc(i) { return "sheet" + i + ".webp"; }

  function loadSeq() {
    if (seqLoading) return;
    seqLoading = true;
    for (var i = 0; i < SHEETS; i++) {
      (function (k) {
        var im = new Image();
        im.decoding = "async";
        im.onload = function () { paint(); };   /* draw as soon as a sheet arrives, without waiting for a scroll */
        im.src = seqSrc(k);
        seqImgs[k] = im;
      })(i);
    }
  }

  function sizeSeq() {
    if (!seqC || !seqCtx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = seqC.getBoundingClientRect();
    seqC.width = Math.max(1, Math.round(r.width * dpr));
    seqC.height = Math.max(1, Math.round(r.height * dpr));
    seqDrawn = -1;
  }

  function drawSeq(p) {
    if (!seqCtx) return;
    var i = Math.round(p * (SEQ_N - 1));
    if (i === seqDrawn) return;
    var sh = Math.floor(i / PER_SHEET), pos = i % PER_SHEET;
    var im = seqImgs[sh];
    if (!im || !im.complete || !im.naturalWidth) return;
    seqDrawn = i;
    var w = seqC.width, h = seqC.height;
    var sx = (pos % SHEET_COLS) * SHEET_W, sy = Math.floor(pos / SHEET_COLS) * SHEET_H;
    seqCtx.clearRect(0, 0, w, h);
    var k = Math.max(w / SHEET_W, h / SHEET_H);
    var dw = SHEET_W * k, dh = SHEET_H * k;
    seqCtx.drawImage(im, sx, sy, SHEET_W, SHEET_H, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  function paintSteps(p) {
    var n = steps.length;
    if (!n) return;
    var t = p * n;
    for (var i = 0; i < n; i++) {
      var d = Math.abs(t - (i + 0.5));
      /* full strength across the middle of the step, a 0.5/0.5 handover at the
         boundary so two statements cross-fade instead of both going blank */
      var a = d <= 0.32 ? 1 : Math.max(0.5, 1 - 0.5 * (d - 0.32) / 0.18);
      if (i === 0 && t < 0.5) a = 1;
      if (i === n - 1 && t > n - 0.5) a = 1;
      steps[i].style.opacity = a.toFixed(3);
    }
  }

  function paintPin() {
    if (!pin || !pinOn) return;
    var r = pin.getBoundingClientRect();
    var total = pin.offsetHeight - window.innerHeight;
    if (total <= 0) return;
    var p = clamp(-r.top / total, 0, 1);
    if (!seqLoading) loadSeq();          /* never depend on the observer alone */
    drawSeq(p);
    paintSteps(p);
    if (meterBar) meterBar.style.transform = "translateX(" + (p * 119).toFixed(1) + "px)";
    if (meterTxt) meterTxt.textContent = ("00" + Math.round(p * 100)).slice(-3);
  }

  function initPin() {
    if (!pin) return;
    steps = [].slice.call(pin.querySelectorAll(".vs-step"));
    meterBar = pin.querySelector(".vs-pin-meter i b");
    meterTxt = pin.querySelector("[data-vs-meter]");
    sizeSeq();

    if (reduced() || coarse() || window.innerWidth < 900) {
      pin.classList.add("vs-static");
      pinOn = false;
      if (!reduced()) loadSeq();
      var still = new Image();
      still.onload = function () {
        if (!seqCtx) return;
        sizeSeq();
        var w = seqC.width, h = seqC.height;
        var sx = (28 % SHEET_COLS) * SHEET_W, sy = Math.floor(28 / SHEET_COLS) * SHEET_H;
        var k = Math.max(w / SHEET_W, h / SHEET_H);
        var dw = SHEET_W * k, dh = SHEET_H * k;
        seqCtx.clearRect(0, 0, w, h);
        seqCtx.drawImage(still, sx, sy, SHEET_W, SHEET_H, (w - dw) / 2, (h - dh) / 2, dw, dh);
      };
      still.src = seqSrc(0);
      steps.forEach(function (s) { s.style.opacity = 1; });
      return;
    }

    pinOn = true;
    if ("IntersectionObserver" in window) {
      pinObserver = new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) loadSeq();
      }, { rootMargin: "150% 0px" });
      pinObserver.observe(pin);
    } else loadSeq();
  }

  /* ---------- loop: only runs when something changed ---------- */
  function frame(t) {
    queued = false;
    stats.frames++;
    paint();
  }

  function queue() {
    if (queued || reduced()) return;
    queued = true;
    requestAnimationFrame(frame);
  }

  function onScroll() {
    if (reduced()) return;
    /* ease the pointer-driven bits, then draw */
    need = true; queue();
  }

  function onPointer(e) {
    if (reduced() || coarse()) return;
    tpx = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
    tpy = (e.clientY / (window.innerHeight || 1)) * 2 - 1;
    var start = performance.now();
    (function ease() {
      var k = 0.18;
      px += (tpx - px) * k; py += (tpy - py) * k;
      paint();
      if (Math.abs(tpx - px) > 0.002 || Math.abs(tpy - py) > 0.002) requestAnimationFrame(ease);
    })();
  }

  /* ---------- start ---------- */
  function start() {
    if (reduced()) { root.classList.add("vs-ready"); initPin(); return; }
    sizeField();
    buildRail();
    collect();
    core = initCore();
    if (core) sizeCore();
    buildAnnotations();
    initPin();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("resize", function () {
      sizeField(); sizeCore(); sizeSeq(); docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      paint();
    }, { passive: true });

    var mo = new MutationObserver(function () {
      if (reduced()) { if (fctx) fctx.clearRect(0, 0, FW, FH); }
      else paint();
    });
    mo.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
    if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", function () { if (!reduced()) paint(); });

    paint();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
