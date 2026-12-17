/* Voyager Systems - particle field (preview v2, ?preview=2)
   Three.js r160 from a pinned CDN build, no bundler, no React.

   Every visual state is a function of scroll position: the shapes morph
   by scroll progress, the camera dollies and orbits by scroll progress.
   Nothing animates on a clock, so scrolling up plays it backwards.

   Off completely for prefers-reduced-motion and for the site's own
   "Reduce motion" setting: one static frame is drawn and never updated.

   If WebGL is missing or Three.js fails to load, the canvas is removed
   and the page reads exactly as it does without it. */
(function () {
  "use strict";

  var canvas = document.getElementById("vs3");
  if (!canvas) return;

  var root = document.documentElement;
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var coarseMQ = window.matchMedia("(hover: none), (pointer: coarse)");

  var stats = { ready: false, points: 0, renderer: "", dpr: 1, frames: 0, static: false };
  window.__vs2 = stats;

  function reduced() {
    return reduceMQ.matches || root.classList.contains("a11y-motion");
  }
  function drop() {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    stats.ready = false;
  }
  function webglOK() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
    } catch (e) { return false; }
  }

  if (!window.THREE || !webglOK()) { drop(); return; }

  var THREE = window.THREE;
  var small = coarseMQ.matches || window.innerWidth < 900;
  var COUNT = small ? 7000 : 40000;
  stats.points = COUNT;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: false,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch (e) { drop(); return; }

  var gl = renderer.getContext();
  var dbg = gl.getExtension("WEBGL_debug_renderer_info");
  stats.renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
                       : String(gl.getParameter(gl.RENDERER) || "unknown");
  stats.dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(stats.dpr);
  renderer.setClearColor(0x000000, 0);

  /* ---------- shapes ---------- */
  var aS = new Float32Array(COUNT * 3);   /* sphere  */
  var aL = new Float32Array(COUNT * 3);   /* lattice */
  var aN = new Float32Array(COUNT * 3);   /* network */
  var aR = new Float32Array(COUNT);
  var i, k, x, y, z, t;

  /* sphere: even fibonacci distribution on a unit ball surface */
  var GA = Math.PI * (3 - Math.sqrt(5));
  for (i = 0; i < COUNT; i++) {
    var yy = 1 - 2 * (i + 0.5) / COUNT;
    var rr = Math.sqrt(Math.max(0, 1 - yy * yy));
    var ph = i * GA;
    aS[i * 3] = Math.cos(ph) * rr;
    aS[i * 3 + 1] = yy;
    aS[i * 3 + 2] = Math.sin(ph) * rr;
    aR[i] = ((i * 0.6180339887) % 1 + 1) % 1;
  }

  /* lattice: cubic grid of nodes, side 2, with a small organic offset */
  var side = Math.ceil(Math.pow(COUNT, 1 / 3));
  var step = 2 / (side - 1);
  k = 0;
  for (x = 0; x < side; x++) {
    for (y = 0; y < side; y++) {
      for (z = 0; z < side; z++) {
        if (k < COUNT) {
          var j = aR[k] - 0.5;
          aL[k * 3] = -1 + x * step + j * step * 0.12;
          aL[k * 3 + 1] = -1 + y * step + j * step * 0.12;
          aL[k * 3 + 2] = -1 + z * step + j * step * 0.12;
          k++;
        }
      }
    }
  }
  while (k < COUNT) {
    aL[k * 3] = (aR[k] - 0.5) * 2;
    aL[k * 3 + 1] = (aR[(k + 7) % COUNT] - 0.5) * 2;
    aL[k * 3 + 2] = (aR[(k + 13) % COUNT] - 0.5) * 2;
    k++;
  }

  /* network: points strung along the edges of an icosahedron */
  var ico = new THREE.IcosahedronGeometry(1, 1);
  var pos = ico.getAttribute("position");
  var seen = {}, verts = [], faces = [], key, v, o;
  for (i = 0; i < pos.count; i++) {
    v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    key = v.map(function (n) { return Math.round(n * 1000); }).join(",");
    if (!(key in seen)) { seen[key] = verts.length; verts.push(v); }
    faces.push(seen[key]);
  }
  var edgeSeen = {}, edges = [];
  function addEdge(a, b) {
    var lo = Math.min(a, b), hi = Math.max(a, b);
    var ek = lo + "-" + hi;
    if (!(ek in edgeSeen)) { edgeSeen[ek] = 1; edges.push([lo, hi]); }
  }
  for (i = 0; i < faces.length; i += 3) {
    addEdge(faces[i], faces[i + 1]);
    addEdge(faces[i + 1], faces[i + 2]);
    addEdge(faces[i + 2], faces[i]);
  }
  for (i = 0; i < COUNT; i++) {
    var e = edges[i % edges.length];
    var a = verts[e[0]], b = verts[e[1]];
    var tt = aR[i];
    var nx = a[0] + (b[0] - a[0]) * tt;
    var ny = a[1] + (b[1] - a[1]) * tt;
    var nz = a[2] + (b[2] - a[2]) * tt;
    var len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    aN[i * 3] = nx / len * 1.02;
    aN[i * 3 + 1] = ny / len * 1.02;
    aN[i * 3 + 2] = nz / len * 1.02;
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(aS.slice(), 3));
  geo.setAttribute("aS", new THREE.BufferAttribute(aS, 3));
  geo.setAttribute("aL", new THREE.BufferAttribute(aL, 3));
  geo.setAttribute("aN", new THREE.BufferAttribute(aN, 3));
  geo.setAttribute("aR", new THREE.BufferAttribute(aR, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.2);

  var light = root.getAttribute("data-theme") === "light";

  var mat = new THREE.ShaderMaterial({
    uniforms: {
      uWL: { value: 0 },
      uWN: { value: 0 },
      uSize: { value: 26 },
      uOpacity: { value: 0.62 },
      uColor: { value: new THREE.Color(0xece7de) }
    },
    vertexShader: [
      "attribute vec3 aS; attribute vec3 aL; attribute vec3 aN; attribute float aR;",
      "uniform float uWL; uniform float uWN; uniform float uSize;",
      "varying float vFade;",
      "void main() {",
      "  vec3 p = mix(mix(aS, aL, uWL), aN, uWN);",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  gl_Position = projectionMatrix * mv;",
      "  gl_PointSize = uSize * (0.55 + aR * 0.85) / max(0.45, -mv.z);",
      "  float dz = clamp((-mv.z - 2.4) / 2.8, 0.0, 1.0);",
      "  vFade = (0.40 + aR * 0.60) * (1.0 - 0.62 * dz);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "uniform vec3 uColor; uniform float uOpacity;",
      "varying float vFade;",
      "void main() {",
      "  vec2 d = gl_PointCoord - vec2(0.5);",
      "  float r = length(d);",
      "  if (r > 0.5) discard;",
      "  float a = smoothstep(0.5, 0.06, r) * uOpacity * vFade;",
      "  gl_FragColor = vec4(uColor, a);",
      "}"
    ].join("\n"),
    transparent: true,
    depthWrite: false,
    blending: light ? THREE.NormalBlending : THREE.AdditiveBlending
  });

  /* the lines of the network, faded in with the network weight */
  var lineGeo = new THREE.BufferGeometry();
  var lp = new Float32Array(edges.length * 6);
  for (i = 0; i < edges.length; i++) {
    var e2 = edges[i], p0 = verts[e2[0]], p1 = verts[e2[1]];
    lp[i * 6] = p0[0] * 1.02; lp[i * 6 + 1] = p0[1] * 1.02; lp[i * 6 + 2] = p0[2] * 1.02;
    lp[i * 6 + 3] = p1[0] * 1.02; lp[i * 6 + 4] = p1[1] * 1.02; lp[i * 6 + 5] = p1[2] * 1.02;
  }
  lineGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  var lineMat = new THREE.LineBasicMaterial({
    color: light ? 0x121110 : 0xece7de,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });

  var scene = new THREE.Scene();
  scene.add(new THREE.Points(geo, mat));
  scene.add(new THREE.LineSegments(lineGeo, lineMat));

  var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);

  function setOpacity() {
    /* phones: the field sits under the copy, so it stays fainter there */
    mat.uniforms.uOpacity.value = small ? (light ? 0.34 : 0.48) : (light ? 0.42 : 0.62);
  }

  function applyTheme() {
    light = root.getAttribute("data-theme") === "light";
    mat.uniforms.uColor.value.setHex(light ? 0x121110 : 0xece7de);
    mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    setOpacity();
    lineMat.color.setHex(light ? 0x121110 : 0xece7de);
    mat.needsUpdate = true;
  }

  setOpacity();

  /* ---------- scroll ---------- */
  var p = 0, tp = 0, raf = 0, running = false, visible = true;

  function smooth(q) {
    q = q < 0 ? 0 : q > 1 ? 1 : q;
    return q * q * (3 - 2 * q);
  }
  function weights(q) {
    if (q < 0.34) return [smooth(q / 0.34), 0];
    if (q < 0.67) return [1, smooth((q - 0.34) / 0.33)];
    var c = smooth((q - 0.67) / 0.33);
    return [1 - c, 1 - c];
  }
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (max <= 0) return 0;
    var v = window.scrollY / max;
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function cameraAt(q) {
    var ang = -0.45 + q * 1.15;
    var wide = window.innerWidth > 1000;
    /* a tall narrow viewport has almost no horizontal field of view, so the
       object is pulled back and set low, clear of the headline */
    var rad = (4.6 - 1.5 * q) * (wide ? 1 : 1.75);
    var off = wide ? -1.02 : 0;
    var lift = wide ? 0 : 1.25;
    camera.position.set(Math.sin(ang) * rad * 0.72, Math.cos(ang * 0.7) * rad * 0.20, Math.cos(ang) * rad);
    camera.lookAt(off, lift, 0);
  }
  function draw(q) {
    var w = weights(q);
    mat.uniforms.uWL.value = w[0];
    mat.uniforms.uWN.value = w[1];
    lineMat.opacity = 0.26 * w[1];
    cameraAt(q);
    renderer.render(scene, camera);
    stats.frames++;
  }
  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mat.uniforms.uSize.value = (h / 900) * (small ? 9 : 14) * stats.dpr;
    draw(p);
  }

  function tick() {
    raf = 0;
    if (!running) return;
    var d = tp - p;
    if (Math.abs(d) < 0.0002) { p = tp; } else { p += d * 0.085; }
    draw(p);
    if (Math.abs(tp - p) < 0.0002) { running = false; return; }
    raf = window.requestAnimationFrame(tick);
  }
  function start() {
    if (running || reduced() || !visible) return;
    running = true;
    if (!raf) raf = window.requestAnimationFrame(tick);
  }
  function onScroll() {
    if (reduced()) return;
    tp = progress();
    start();
  }

  /* ---------- reduced motion: one frame, no listeners ---------- */
  if (reduced()) {
    stats.static = true;
    resize();
    p = tp = 0.22;
    draw(p);
    stats.ready = true;
    return;
  }

  resize();
  p = tp = progress();
  draw(p);
  stats.ready = true;

  window.addEventListener("scroll", onScroll, { passive: true });
  var rt = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(resize, 120);
  }, { passive: true });
  document.addEventListener("visibilitychange", function () {
    visible = !document.hidden;
    if (!visible) {
      running = false;
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
    } else {
      tp = progress();
      start();
    }
  });

  /* the site's own "Reduce motion" switch can be flipped while the page
     is open: honour it at once, leave the page at rest */
  new MutationObserver(function () {
    if (reduced()) {
      running = false;
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      stats.static = true;
      p = tp = 0.22;
      draw(p);
    } else if (stats.static) {
      stats.static = false;
      onScroll();
    }
  }).observe(root, { attributes: true, attributeFilter: ["class"] });

  new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
})();
