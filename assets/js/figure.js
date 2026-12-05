/* Figure 1: particles moving along exact W2-optimal matchings between point
   clouds. The clouds, matchings and W2 values come from assets/js/ot-data.js,
   which _tools/make_figure_data.py generates. */
(function () {
  "use strict";

  var data = window.OT_DATA;
  var fig = document.querySelector("[data-ot-figure]");
  if (!data || !fig) return;
  var canvas = fig.querySelector("canvas");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  if (!ctx) return;

  var nowEl = fig.querySelector("[data-ot-now]");
  var w2El = fig.querySelector("[data-ot-w2]");
  var toggleBtn = fig.querySelector("[data-ot-toggle]");
  var nextBtn = fig.querySelector("[data-ot-next]");

  var N = data.n;
  var K = data.names.length;
  var HOLD = 1700;      // ms resting on each distribution
  var MOVE = 2600;      // ms moving to the next one
  var FIRST_HOLD = 900; // shorter first rest after the page loads
  var EXTENT = 1.1;     // data units from the centre to each edge of the canvas
  var TAU = Math.PI * 2;

  // Point clouds as flat arrays [x0, y0, x1, y1, ...].
  var clouds = data.pts.map(function (ints) {
    var out = new Float32Array(ints.length);
    for (var i = 0; i < ints.length; i++) out[i] = ints[i] / 1000;
    return out;
  });
  var perms = data.perm;

  // Particle p sits on point slot[p] of cloud `shape`; on a move it goes to
  // point perms[shape][slot[p]] of the next cloud.
  var shape = 0;
  var slot = new Int32Array(N);
  var hue = new Float32Array(N);       // colour value in [0, 1]
  var hueFrom = new Float32Array(N);
  var hueTo = new Float32Array(N);
  var px = new Float32Array(N), py = new Float32Array(N);   // positions this frame
  var ox = new Float32Array(N), oy = new Float32Array(N);   // pointer displacement
  for (var p = 0; p < N; p++) { slot[p] = p; hue[p] = data.u0[p] / 999; }

  var phase = "hold";
  var phaseStart = 0;
  var holdFor = FIRST_HOLD;
  var skipHold = false;    // set by a click during a move: go straight on to the next one
  var recolouring = false;
  var pointer = null;
  var running = true;
  var stillView = false;   // reduced motion: show the matching as a still picture
  var onScreen = true;
  var raf = 0;
  var stoppedAt = 0;

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Colour ------------------------------------------------------------
  var VIRIDIS = [[68,1,84],[72,24,106],[71,45,123],[66,64,134],[59,82,139],[51,99,141],[44,114,142],[38,130,142],[33,145,140],[31,160,136],[40,174,128],[63,188,115],[94,201,98],[132,212,75],[173,220,48],[216,226,25],[253,231,37]];
  function viridis(t) {
    t = Math.max(0, Math.min(1, t)) * (VIRIDIS.length - 1);
    var i = Math.min(VIRIDIS.length - 2, Math.floor(t)), f = t - i, a = VIRIDIS[i], b = VIRIDIS[i + 1];
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * f) + "," + Math.round(a[1] + (b[1] - a[1]) * f) + "," + Math.round(a[2] + (b[2] - a[2]) * f) + ")";
  }
  var LEVELS = 48;
  var palettes = { light: [], dark: [] };
  for (var L = 0; L < LEVELS; L++) {
    var t = L / (LEVELS - 1);
    palettes.light.push(viridis(0.02 + 0.84 * t)); // skip the palest yellows on white
    palettes.dark.push(viridis(0.14 + 0.86 * t));  // skip the darkest purples on navy
  }
  function theme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  // ---- Canvas size -------------------------------------------------------
  var W = 1, H = 1, dpr = 1, scale = 1, cx = 0, cy = 0, radius = 2;
  function resize() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(rect.width * dpr));
    H = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    scale = Math.min(W, H) / (2 * EXTENT);
    cx = W / 2;
    cy = H / 2;
    radius = Math.max(1.4, Math.min(2.3, rect.width / 200)) * dpr;
    if (!running) redraw();
  }

  function redraw() {
    if (stillView) renderCoupling(); else render();
  }

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function capitalise(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function updateCaption() {
    if (nowEl) nowEl.textContent = capitalise(data.names[shape]) + " → " + data.names[(shape + 1) % K];
    if (w2El) w2El.innerHTML = "W<sub>2</sub> = " + data.w2[shape].toFixed(2);
  }

  // ---- Simulation --------------------------------------------------------
  function setPositions(progress) {
    var from = clouds[shape], to = clouds[(shape + 1) % K], perm = perms[shape];
    var e = progress > 0 ? ease(progress) : 0;
    for (var p = 0; p < N; p++) {
      var a = slot[p], b = perm[a];
      var x0 = from[2 * a], y0 = from[2 * a + 1];
      px[p] = x0 + (to[2 * b] - x0) * e;
      py[p] = y0 + (to[2 * b + 1] - y0) * e;
    }
  }

  function applyPointer() {
    var R = 0.34, push = 0.13;
    for (var p = 0; p < N; p++) {
      var tx = 0, ty = 0;
      if (pointer) {
        var dx = px[p] - pointer.x, dy = py[p] - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < R * R && d2 > 1e-9) {
          var d = Math.sqrt(d2), f = 1 - d / R;
          tx = (dx / d) * push * f * f;
          ty = (dy / d) * push * f * f;
        }
      }
      ox[p] += (tx - ox[p]) * 0.16;
      oy[p] += (ty - oy[p]) * 0.16;
    }
  }

  function arrive() {
    var perm = perms[shape];
    for (var p = 0; p < N; p++) slot[p] = perm[slot[p]];
    shape = (shape + 1) % K;
    if (shape === 0) {
      // Back at the Gaussian: fade colours back to a smooth gradient.
      for (var q = 0; q < N; q++) { hueFrom[q] = hue[q]; hueTo[q] = data.u0[slot[q]] / 999; }
      recolouring = true;
    }
    updateCaption();
  }

  // ---- Drawing -----------------------------------------------------------
  var counts = new Int32Array(LEVELS), cursor = new Int32Array(LEVELS);
  var level = new Int32Array(N), order = new Int32Array(N);

  function render(keepCanvas) {
    var pal = palettes[theme()];
    counts.fill(0);
    for (var p = 0; p < N; p++) {
      var l = (hue[p] * (LEVELS - 1) + 0.5) | 0;
      level[p] = l;
      counts[l]++;
    }
    var start = 0;
    for (var L = 0; L < LEVELS; L++) { cursor[L] = start; start += counts[L]; }
    for (var q = 0; q < N; q++) order[cursor[level[q]]++] = q;

    if (!keepCanvas) ctx.clearRect(0, 0, W, H);
    var i = 0, r = radius;
    for (var lv = 0; lv < LEVELS; lv++) {
      var n = counts[lv];
      if (!n) continue;
      ctx.fillStyle = pal[lv];
      ctx.beginPath();
      for (var k = 0; k < n; k++, i++) {
        var j = order[i];
        var x = cx + (px[j] + ox[j]) * scale, y = cy - (py[j] + oy[j]) * scale;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
    }
  }

  // For reduced motion: the optimal matching between the current cloud and
  // the next one, drawn as faint segments, instead of an animation.
  function renderCoupling() {
    var from = clouds[shape], to = clouds[(shape + 1) % K], perm = perms[shape];
    var dark = theme() === "dark";
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 0.7 * dpr;
    ctx.strokeStyle = dark ? "rgba(230,233,240,0.16)" : "rgba(22,32,58,0.13)";
    ctx.beginPath();
    for (var p = 0; p < N; p++) {
      var a = slot[p], b = perm[a];
      ctx.moveTo(cx + from[2 * a] * scale, cy - from[2 * a + 1] * scale);
      ctx.lineTo(cx + to[2 * b] * scale, cy - to[2 * b + 1] * scale);
    }
    ctx.stroke();
    // Where the particles are going: small plain dots.
    ctx.fillStyle = dark ? "rgba(230,233,240,0.5)" : "rgba(22,32,58,0.4)";
    ctx.beginPath();
    for (var q = 0; q < N; q++) {
      var bq = perm[slot[q]], x = cx + to[2 * bq] * scale, y = cy - to[2 * bq + 1] * scale;
      ctx.moveTo(x + radius * 0.75, y);
      ctx.arc(x, y, radius * 0.75, 0, TAU);
    }
    ctx.fill();
    // Where they start: the coloured particles.
    setPositions(0);
    for (var s = 0; s < N; s++) { ox[s] = 0; oy[s] = 0; }
    render(true);
  }

  // ---- Loop --------------------------------------------------------------
  function frame(now) {
    raf = 0;
    if (!phaseStart) phaseStart = now;
    var elapsed = now - phaseStart;

    if (phase === "hold") {
      if (recolouring) {
        var k = Math.min(1, elapsed / HOLD), e = ease(k);
        for (var p = 0; p < N; p++) hue[p] = hueFrom[p] + (hueTo[p] - hueFrom[p]) * e;
        if (k >= 1) recolouring = false;
      }
      setPositions(0);
      if (elapsed >= holdFor) { phase = "move"; phaseStart = now; holdFor = HOLD; }
    } else {
      var progress = Math.min(1, elapsed / MOVE);
      setPositions(progress);
      if (progress >= 1) {
        arrive();
        setPositions(0);
        phase = skipHold ? "move" : "hold";
        skipHold = false;
        phaseStart = now;
      }
    }

    applyPointer();
    render();
    schedule();
  }

  function schedule() {
    if (!raf && running && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function stopClock() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    stoppedAt = performance.now();
  }
  function startClock() {
    if (stoppedAt && phaseStart) phaseStart += performance.now() - stoppedAt;
    stoppedAt = 0;
    schedule();
  }

  function setRunning(value) {
    running = value;
    if (running) stillView = false;
    if (toggleBtn) toggleBtn.textContent = running ? "Pause" : "Play";
    if (running) startClock(); else stopClock();
  }

  function next() {
    if (!running) {
      // While paused, step to the next distribution at once.
      arrive();
      phase = "hold";
      phaseStart = 0;
      stoppedAt = 0;
      if (recolouring) { for (var q = 0; q < N; q++) hue[q] = hueTo[q]; recolouring = false; }
      setPositions(0);
      for (var p = 0; p < N; p++) { ox[p] = 0; oy[p] = 0; }
      redraw();
      return;
    }
    if (phase === "hold") {
      phase = "move";
      phaseStart = performance.now();
      holdFor = HOLD;
    } else {
      skipHold = true;
    }
    schedule();
  }

  // ---- Events ------------------------------------------------------------
  if (toggleBtn) toggleBtn.addEventListener("click", function () { setRunning(!running); });
  if (nextBtn) nextBtn.addEventListener("click", next);
  canvas.addEventListener("click", next);

  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    var rect = canvas.getBoundingClientRect();
    var x = (e.clientX - rect.left) * dpr, y = (e.clientY - rect.top) * dpr;
    pointer = { x: (x - cx) / scale, y: -(y - cy) / scale };
  });
  canvas.addEventListener("pointerleave", function () { pointer = null; });

  document.addEventListener("themechange", function () { if (!running) redraw(); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopClock(); else if (running && onScreen) startClock();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen && running) startClock(); else if (!onScreen) stopClock();
    }).observe(canvas);
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  // ---- Start -------------------------------------------------------------
  resize();
  updateCaption();
  setPositions(0);
  if (reduceMotion) {
    running = false;
    stillView = true;
    if (toggleBtn) toggleBtn.textContent = "Play";
    renderCoupling();
  } else {
    render();
    schedule();
  }
})();
