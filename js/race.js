// F1 Race – 2D top-down driving game (Games page → "F1 Race" tab).
// 1) pick a team  2) pick a circuit  3) pick laps → drive with W A S D / arrow keys.
// The car skin is cut from the team's livery atlas (assets/liveries/<key>.jpg or LIVERIES[key]); the track is the real
// circuit layout from Views.loadTracks() (bacinger/f1-circuits) and falls back to a generated layout when offline.
const Race = (() => {
  const $id = id => document.getElementById(id);
  // ---- tuning (world units are pixels) ----
  const MPX = 8, TRACK_W = 128, HALF = TRACK_W / 2, CURB = 16, SP = 16, WIN = 45;
  const CAR_L = 72, CAR_H = CAR_L * 2 / 5.25, SC = 3;
  const MAXV = 780, ACC = 880, BRAKE = 1100, REV_MAX = 170, STEER = 2.7, KMH = .4;
  const GEARS = [0, 110, 190, 270, 360, 450, 545, 650, 780];
  // ---- weather (menu step 4). Gameplay multipliers apply to the constants above:
  //   grip  × tyre grip (on track 9, off track 4, handbrake 2.2)   maxV × MAXV   acc × ACC   brake × BRAKE
  //   offCap = off-track speed cap as a share of top speed (base game .4; lower = stronger slowdown)
  // Look: tint = "r,g,b" colour-grade overlay at tintA alpha (≤ .12), vig = vignette darkness at the edges,
  //   n = particles at 1920×1080 (scaled by canvas area), grass/gravel/asphalt = ground colours.
  // Everything visual fades in over FADE seconds; prefers-reduced-motion keeps 30% of the particles and drops screen effects.
  const WEATHER = {
    sunny: {label: "Sunny", icon: "☀️", grip: 1,   maxV: 1,   acc: 1,   brake: 1,   offCap: .4,  tint: "255,190,110", tintA: .04, vig: .22, n: 0,
            grass: "#14401d", gravel: "rgba(150,130,80,.38)", asphalt: "#2b2c33"},
    rain:  {label: "Rain",  icon: "🌧️", grip: .7,  maxV: 1,   acc: 1,   brake: .9,  offCap: .4,  tint: "60,85,120",   tintA: .12, vig: .26, n: 170,
            grass: "#0f3519", gravel: "rgba(105,92,62,.5)",   asphalt: "#22242b"},
    snow:  {label: "Snow",  icon: "❄️", grip: .55, maxV: .92, acc: .85, brake: .85, offCap: .3,  tint: "205,222,255", tintA: .10, vig: .18, n: 110,
            grass: "#c9d3d8", gravel: "rgba(232,236,240,.6)", asphalt: "#2f3138"}
  };
  const FADE = 1.5, MAXP = 360, NSPRAY = 48, NRIP = 14, MAXSK = 900;
  const DEF_SKIN ={cx: .5, kz: .21875, y0: 0, y1: .996, podL: [.1758, .3516, .2214, .5469], podR: [.8333, .6706, .2214, .5469]};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = ms => { if (ms == null) return "—"; const m = Math.floor(ms / 60000), s = (ms % 60000) / 1000; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(3); };

  let built = false, state = "menu", sel, ctx, cv, dpr = 1, view = {w: 960, h: 540}, raf = 0, lastT = 0;
  let T = null, car = null, cam = {x: 0, y: 0, z: 1}, keys = {}, parts = [], skids = [], banner = null, grassPat = null;
  let run = null; // per-race data
  let cdSnd = null; // scheduled countdown beeps (Sound.lights handle)
  // weather state: pooled particle arrays (allocated once), spray + ripple pools, cached styles
  const px = new Float32Array(MAXP), py = new Float32Array(MAXP), pv = new Float32Array(MAXP), ps = new Float32Array(MAXP), pp = new Float32Array(MAXP);
  const spray = {x: new Float32Array(NSPRAY), y: new Float32Array(NSPRAY), vx: new Float32Array(NSPRAY), vy: new Float32Array(NSPRAY), l: new Float32Array(NSPRAY).fill(9), m: new Float32Array(NSPRAY).fill(1), r: new Float32Array(NSPRAY), i: 0};
  const rip = {x: new Float32Array(NRIP), y: new Float32Array(NRIP), l: new Float32Array(NRIP).fill(9), i: 0, t: 0};
  let W = WEATHER.sunny, wx = {n: 0, fade: 0, t: 0, pcx: 0, pcy: 0, rm: false, grad: null, tintS: "", skI: 0, skT: 0};
  const wxOk = k => WEATHER[k] ? k : "sunny";
  const bestKey = (i, w) => CIRCUITS[i].circuit + (w && w !== "sunny" ? " · " + w : ""); // sunny keeps the old key
  const trackCache = {}, atlas = {}, sprites = {};

  // ================= car sprite (cut from livery atlas) =================
  function loadAtlas(key) {
    if (atlas[key]) return atlas[key];
    const a = atlas[key] = {img: new Image(), ready: false, cbs: []};
    a.img.onload = () => { a.ready = true; delete sprites[key]; a.cbs.forEach(f => f()); a.cbs = []; };
    a.img.onerror = () => { a.failed = true; };
    a.img.src = (window.LIVERIES && LIVERIES[key]) || `assets/liveries/${key}.jpg`;
    return a;
  }
  // nose points to +x. u = 0 (rear) … 1 (nose), v = 0 … 1 across the car
  function carShapes(g, W, H, paint) {
    const R = (u0, v0, u1, v1) => { g.beginPath(); g.rect(u0 * W, v0 * H, (u1 - u0) * W, (v1 - v0) * H); paint(); };
    const prof = [[.06, .06], [.16, .09], [.24, .14], [.30, .36], [.42, .40], [.54, .36], [.60, .22], [.68, .14], [.80, .10], [.93, .07]];
    g.beginPath();
    prof.forEach(([u, h], i) => i ? g.lineTo(u * W, (.5 - h) * H) : g.moveTo(u * W, (.5 - h) * H));
    for (let i = prof.length - 1; i >= 0; i--) g.lineTo(prof[i][0] * W, (.5 + prof[i][1]) * H);
    g.closePath(); paint();
    R(0, .11, .07, .89);      // rear wing
    R(.92, .02, 1, .98);      // front wing
    R(.86, .30, .93, .70);    // front wing / nose link
  }
  function drawRot(g, img, sx, sy, sw, sh, u0, u1, v0, v1, W, H) { // atlas (nose down) → sprite (nose right)
    const dl = (u1 - u0) * W, dh = (v1 - v0) * H;
    g.save(); g.translate((u0 + u1) / 2 * W, (v0 + v1) / 2 * H); g.rotate(-Math.PI / 2);
    g.drawImage(img, sx, sy, sw, sh, -dh / 2, -dl / 2, dh, dl); g.restore();
  }
  function spriteFor(key) {
    if (sprites[key]) return sprites[key];
    const t = TEAMS[key], a = loadAtlas(t.livery || key), W = Math.round(CAR_L * SC), H = Math.round(CAR_H * SC);
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const out = mk(), g = out.getContext("2d"), art = mk(), ag = art.getContext("2d");
    // suspension arms + wheels
    g.strokeStyle = "#1c1c1c"; g.lineWidth = SC * 1.3;
    [[.22, .22, .22, .38], [.22, .78, .22, .62], [.77, .23, .77, .40], [.77, .77, .77, .60]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a * W, b * H); g.lineTo(c * W, d * H); g.stroke(); });
    g.fillStyle = "#0a0a0a";
    [[.12, 0, .32, .22], [.12, .78, .32, 1], [.70, .05, .85, .23], [.70, .77, .85, .95]].forEach(([u0, v0, u1, v1]) => { g.fillRect(u0 * W, v0 * H, (u1 - u0) * W, (v1 - v0) * H); });
    g.fillStyle = t.c2; [[.14, .04, .30, .07], [.14, .93, .30, .96]].forEach(([u0, v0, u1, v1]) => g.fillRect(u0 * W, v0 * H, (u1 - u0) * W, (v1 - v0) * H));
    // livery art
    if (a.ready) {
      const k = {...DEF_SKIN, ...(t.skin || {})}, iw = a.img.width, ih = a.img.height;
      drawRot(ag, a.img, (k.cx - k.kz) * iw, k.y0 * ih, 2 * k.kz * iw, (k.y1 - k.y0) * ih, 0, 1, 0, 1, W, H);
      [[k.podL, .6, .88], [k.podR, .12, .40]].forEach(([p, v0, v1]) => { const x0 = Math.min(p[0], p[1]), x1 = Math.max(p[0], p[1]);
        drawRot(ag, a.img, x0 * iw, p[2] * ih, (x1 - x0) * iw, (p[3] - p[2]) * ih, .24, .60, v0, v1, W, H); });
    } else { ag.fillStyle = t.c1; ag.fillRect(0, 0, W, H); ag.fillStyle = t.c2; ag.fillRect(0, H * .46, W, H * .08); }
    const mask = mk(), mg = mask.getContext("2d"); mg.fillStyle = "#000"; carShapes(mg, W, H, () => mg.fill());   // union of all body shapes
    mg.globalCompositeOperation = "source-in"; mg.drawImage(art, 0, 0);                                           // keep livery only inside the silhouette
    g.drawImage(mask, 0, 0);
    // outline + details
    g.lineJoin = "round"; g.lineWidth = SC * .7; g.strokeStyle = "rgba(0,0,0,.65)"; carShapes(g, W, H, () => g.stroke());
    g.fillStyle = t.c2; g.fillRect(.925 * W, .02 * H, .02 * W, .96 * H);
    g.strokeStyle = "#111"; g.lineWidth = SC * 1.1; g.beginPath(); g.arc(.5 * W, .5 * H, .13 * H, -2.2, 2.2); g.stroke();
    g.fillStyle = t.c2; g.beginPath(); g.arc(.5 * W, .5 * H, .085 * H, 0, 7); g.fill();
    g.fillStyle = "#050505"; g.beginPath(); g.ellipse(.51 * W, .5 * H, .02 * W, .06 * H, 0, 0, 7); g.fill();
    return sprites[key] = out;
  }

  // ================= track =================
  function resample(pts, sp) {
    const a = pts.concat([pts[0]]), cum = [0];
    for (let i = 1; i < a.length; i++) cum.push(cum[i - 1] + Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]));
    const total = cum[cum.length - 1], n = Math.max(40, Math.round(total / sp)), step = total / n, out = [];
    let j = 0;
    for (let k = 0; k < n; k++) { const t = k * step; while (j < a.length - 2 && cum[j + 1] < t) j++;
      const f = (t - cum[j]) / ((cum[j + 1] - cum[j]) || 1); out.push([a[j][0] + (a[j + 1][0] - a[j][0]) * f, a[j][1] + (a[j + 1][1] - a[j][1]) * f]); }
    return out;
  }
  function smooth(p, passes) {
    for (let k = 0; k < passes; k++) p = p.map((q, i) => { const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length]; return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4]; });
    return p;
  }
  function genTrack(seed) { // fallback layout (no internet): deterministic wobbly loop
    let s = (seed + 3) * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const h = [[2, .22 * rnd() + .08, rnd() * 6.28], [3, .16 * rnd() + .06, rnd() * 6.28], [5, .09 * rnd() + .03, rnd() * 6.28], [7, .05 * rnd() + .02, rnd() * 6.28]], pts = [], R = 5200;
    for (let i = 0; i < 360; i++) { const t = i / 360 * Math.PI * 2; let r = 1; h.forEach(([k, a, ph]) => r += a * Math.sin(k * t + ph)); pts.push([Math.cos(t) * R * r * 1.35, Math.sin(t) * R * r * .8]); }
    return pts;
  }
  // ---- real-layout pipeline: project → stitch → orient (c.dir) → adaptive smoothing → start on a straight → de-pinch ----
  const SEP = TRACK_W + CURB * 2 + 8 * MPX; // min gap between centre-lines of separate parallel sections (asphalt + kerbs + 8 m) so they never merge
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const project = (line, c) => { const kx = Math.cos(c.lat * Math.PI / 180) * 111320 * MPX, ky = 110540 * MPX; return line.map(p => [(p[1] - c.lng) * kx, -(p[0] - c.lat) * ky]); };
  const area = p => { let s = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }; // y-down: > 0 = clockwise on screen
  const tanAt = (p, i) => { const n = p.length, a = p[(i - 1 + n) % n], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  function turnAt(p, i, w) { // heading change (rad) between the w samples before and after i
    const n = p.length, a = p[((i - w) % n + n) % n], b = p[(i % n + n) % n], c = p[(i + w) % n];
    const d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
  }
  function stitch(segs) { // multi-segment polylines: chain them via the nearest endpoints (reversing as needed); gaps > 60 m are not bridged
    segs = segs.filter(s => s.length > 1).map(s => s.slice()).sort((a, b) => b.length - a.length);
    if (!segs.length) return null; let line = segs.shift();
    while (segs.length) { let bk = -1, bd = (60 * MPX) ** 2, how = 0; const h = line[0], e = line[line.length - 1];
      segs.forEach((s, k) => { const z = s[s.length - 1]; [d2(e, s[0]), d2(e, z), d2(h, z), d2(h, s[0])].forEach((d, m) => { if (d < bd) { bd = d; bk = k; how = m; } }); });
      if (bk < 0) break; const s = segs.splice(bk, 1)[0];
      line = how === 0 ? line.concat(s) : how === 1 ? line.concat(s.reverse()) : how === 2 ? s.concat(line) : s.reverse().concat(line); }
    if (line.length > 2 && d2(line[0], line[line.length - 1]) < 4 * MPX * MPX) line.pop(); // closed loop: drop the repeated end point
    return line;
  }
  function spline(p, sp) { // centripetal Catmull-Rom through every vertex: rounds sparse polylines without cutting corners or overshooting
    const n = p.length, out = [];
    for (let i = 0; i < n; i++) {
      const P0 = p[(i - 1 + n) % n], P1 = p[i], P2 = p[(i + 1) % n], P3 = p[(i + 2) % n];
      const t01 = d2(P0, P1) ** .25 || 1e-3, t12 = d2(P1, P2) ** .25 || 1e-3, t23 = d2(P2, P3) ** .25 || 1e-3, m1 = [], m2 = [];
      for (let k = 0; k < 2; k++) { m1[k] = P2[k] - P1[k] + t12 * ((P1[k] - P0[k]) / t01 - (P2[k] - P0[k]) / (t01 + t12));
        m2[k] = P2[k] - P1[k] + t12 * ((P3[k] - P2[k]) / t23 - (P3[k] - P1[k]) / (t12 + t23)); }
      const steps = Math.max(1, Math.ceil(Math.sqrt(d2(P1, P2)) / sp));
      for (let s = 0; s < steps; s++) { const t = s / steps, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = 3 * t2 - 2 * t3, h11 = t3 - t2;
        out.push([h00 * P1[0] + h10 * m1[0] + h01 * P2[0] + h11 * m2[0], h00 * P1[1] + h10 * m1[1] + h01 * P2[1] + h11 * m2[1]]); }
    }
    return out;
  }
  function startLine(p, c) { // keeps the dataset's start/finish line if it is on a straight; otherwise walks back (≤ 800 m) onto one. c.startOff (m) overrides.
    const n = p.length, w = Math.round(60 * MPX / SP), W = Math.round(150 * MPX / SP); let s = 0;
    if (c.startOff) s = Math.round(c.startOff * MPX / SP);
    else if (turnAt(p, 0, W) > .35) for (let k = w; k < 800 * MPX / SP; k++) if (turnAt(p, n - k, w) < .06 && turnAt(p, n - k, W) < .3) { s = -k; break; }
    s = (s % n + n) % n; return s ? p.slice(s).concat(p.slice(0, s)) : p;
  }
  function pinches(p) { // closest centre-line pairs of separate (≥ 250 m apart along the lap), parallel sections; crossings (Suzuka bridge) are ignored
    const n = p.length, gap = Math.round(250 * MPX / SP), grid = new Map(), key = (x, y) => x + "," + y, near = new Int32Array(n).fill(-1), nd = new Float32Array(n).fill(1e9);
    p.forEach((q, i) => { const k = key(Math.floor(q[0] / SEP), Math.floor(q[1] / SEP)); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
    for (let i = 0; i < n; i++) { const q = p[i], gx = Math.floor(q[0] / SEP), gy = Math.floor(q[1] / SEP), ti = tanAt(p, i);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of grid.get(key(gx + a, gy + b)) || []) {
        const di = Math.abs(i - j); if (Math.min(di, n - di) < gap) continue;
        const d = Math.sqrt(d2(q, p[j])); if (d >= SEP || d >= nd[i]) continue;
        const tj = tanAt(p, j); if (Math.abs(ti[0] * tj[0] + ti[1] * tj[1]) < .85) continue;
        nd[i] = d; near[i] = j; } }
    return {near, nd};
  }
  function depinch(p) { // pushes such sections apart to SEP, spreading the shift smoothly along the lap (Baku castle section, Monaco)
    const n = p.length, R = Math.round(40 * MPX / SP);
    for (let it = 0; it < 24; it++) {
      const {near, nd} = pinches(p); let dx = new Float32Array(n), dy = new Float32Array(n), any = false;
      for (let i = 0; i < n; i++) { const j = near[i]; if (j < 0 || nd[i] < .5) continue; const f = (SEP - nd[i]) / nd[i] * .6; dx[i] = (p[i][0] - p[j][0]) * f; dy[i] = (p[i][1] - p[j][1]) * f; any = true; }
      if (!any) break;
      for (let pass = 0; pass < 2; pass++) { const bx = new Float32Array(n), by = new Float32Array(n); let sx = 0, sy = 0;
        for (let k = -R; k <= R; k++) { sx += dx[(k + n) % n]; sy += dy[(k + n) % n]; }
        for (let i = 0; i < n; i++) { bx[i] = sx / (2 * R + 1); by[i] = sy / (2 * R + 1); sx += dx[(i + R + 1) % n] - dx[(i - R + n) % n]; sy += dy[(i + R + 1) % n] - dy[(i - R + n) % n]; }
        dx = bx; dy = by; }
      p = p.map((q, i) => [q[0] + dx[i] * 2, q[1] + dy[i] * 2]);
    }
    return p;
  }
  const minSep = p => { const {nd} = pinches(p); let m = 1e9; nd.forEach(d => m = Math.min(m, d)); return m >= SEP ? null : m / MPX; };
  function layout(polys, c, idx) {
    let raw = null, src = "generated";
    if (polys && polys.length) { const l = stitch(polys.map(s => project(s, c))); if (l && l.length >= 20) { raw = l; src = "dataset"; } }
    if (!raw && typeof TRACK_FALLBACKS !== "undefined" && TRACK_FALLBACKS[c.trackId]) { raw = project(TRACK_FALLBACKS[c.trackId], c); src = "fallback"; }
    if (!raw) return {pts: resample(smooth(resample(genTrack(idx), SP), 2), SP), src, real: false, dbg: {}};
    let per = 0; raw.forEach((q, k) => per += Math.sqrt(d2(q, raw[(k + 1) % raw.length])));
    const seg = per / raw.length / MPX, ccw0 = area(raw) < 0; // mean metres between source vertices
    if ((c.dir === "cw" || c.dir === "ccw") && ccw0 !== (c.dir === "ccw")) raw = [raw[0]].concat(raw.slice(1).reverse());
    let pts = seg > 12 ? smooth(resample(spline(raw, SP), SP), 1) : smooth(resample(raw, SP), 3); // sparse → spline; dense/noisy → low-pass
    pts = startLine(resample(pts, SP), c); const sep0 = minSep(pts);
    if (sep0 != null) pts = smooth(resample(depinch(pts), SP), 1);
    pts = resample(pts, SP);
    return {pts, src, real: true, dbg: {seg, flipped: ccw0 !== (area(raw) < 0), sep0, sep: minSep(pts), cw: area(pts) > 0, startTurn: turnAt(pts, 0, Math.round(150 * MPX / SP)) * 180 / Math.PI}};
  }
  function buildTrack(i) {
    if (trackCache[i]) return trackCache[i];
    const c = CIRCUITS[i];
    const fin = polys => {
      const {pts, real, src, dbg} = layout(polys, c, i), N = pts.length, P = pts.map(p => ({x: p[0], y: p[1]})), tx = [], ty = [];
      for (let k = 0; k < N; k++) { const a = P[(k - 1 + N) % N], b = P[(k + 1) % N], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; tx.push((b.x - a.x) / d); ty.push((b.y - a.y) / d); }
      const path = new Path2D(); P.forEach((p, k) => k ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)); path.closePath();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
      const mm = document.createElement("canvas"), MW = 220, MH = 160; mm.width = MW; mm.height = MH;
      const sc = Math.min((MW - 24) / (x1 - x0 || 1), (MH - 24) / (y1 - y0 || 1)), ox = (MW - (x1 - x0) * sc) / 2 - x0 * sc, oy = (MH - (y1 - y0) * sc) / 2 - y0 * sc, mg = mm.getContext("2d");
      mg.lineJoin = "round"; mg.lineCap = "round"; mg.beginPath(); P.forEach((p, k) => k ? mg.lineTo(p.x * sc + ox, p.y * sc + oy) : mg.moveTo(p.x * sc + ox, p.y * sc + oy)); mg.closePath();
      mg.strokeStyle = "rgba(0,0,0,.6)"; mg.lineWidth = 8; mg.stroke(); mg.strokeStyle = "#e10600"; mg.lineWidth = 4; mg.stroke();
      const sx = P[0].x * sc + ox, sy = P[0].y * sc + oy; mg.fillStyle = "#fff"; mg.fillRect(sx - 4, sy - 4, 8, 8);
      mg.save(); mg.translate(sx, sy); mg.rotate(Math.atan2(ty[0], tx[0])); mg.beginPath(); mg.moveTo(17, 0); mg.lineTo(9, -5); mg.lineTo(9, 5); mg.closePath(); mg.fill(); mg.restore(); // driving direction
      return {P, N, tx, ty, path, real, src, dbg, len: N * SP, mini: mm, ms: sc, mox: ox, moy: oy, c, i};
    };
    const timeout = new Promise(r => setTimeout(() => r("timeout"), 6000));
    const p = (typeof Views !== "undefined" && Views.loadTracks ? Promise.race([Views.loadTracks().catch(() => null), timeout]) : Promise.resolve(null))
      .then(tr => fin(Array.isArray(tr) ? tr[i] : null)).catch(() => fin(null))
      .then(t => { if (t.src !== "dataset" && trackCache[i] === p) delete trackCache[i]; return t; }); // offline/slow: retry the real data next time
    return trackCache[i] = p;
  }
  function locate(t, x, y, hint) {
    let best = 1e18, bi = hint;
    for (let k = -WIN; k <= WIN; k++) {
      const i = (hint + k + t.N) % t.N, a = t.P[i], b = t.P[(i + 1) % t.N], dx = b.x - a.x, dy = b.y - a.y;
      const f = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = a.x + dx * f - x, py = a.y + dy * f - y, d = px * px + py * py;
      if (d < best) { best = d; bi = i; }
    }
    return {i: bi, d: Math.sqrt(best)};
  }


  // ================= menu =================
  function build() {
    if (built) return; built = true;
    const stored = Store.get("raceSel") || {};
    const firstOk = CIRCUITS.findIndex(c => !c.cancelled);
    sel = {team: TEAMS[stored.team] ? stored.team : Store.get("team"), circuit: CIRCUITS[stored.circuit] && !CIRCUITS[stored.circuit].cancelled ? stored.circuit : firstOk, laps: [0, 1, 3, 5, 10].includes(stored.laps) ? stored.laps : 3, weather: wxOk(stored.weather)};
    $id("raceArea").innerHTML = `
    <div id="rcMenu" class="panel game race-menu">
      <h3>🏁 F1 Race</h3>
      <p class="muted">Pick a team and a circuit, then race a time-trial style grand prix. <b>W A S D</b> or arrow keys to drive · <b>Space</b> handbrake · <b>R</b> back to track · <b>Esc</b> pause. On phones, use the on-screen buttons.</p>
      <h4>1 · Team</h4><div id="rcTeams" class="rc-teams"></div>
      <h4>2 · Circuit</h4>
      <div class="rc-circ"><div id="rcList" class="rc-list"></div>
        <div class="rc-prev"><canvas id="rcPrev" width="220" height="160"></canvas><div id="rcPrevInfo" class="muted"></div></div></div>
      <h4>3 · Laps</h4><div id="rcLaps" class="btns rc-laps"></div>
      <h4>4 · Weather</h4><div id="rcWx" class="btns rc-wx"></div><p id="rcWxInfo" class="muted rc-wx-info"></p>
      <div class="btns"><button id="rcStart" class="rc-go">🏁 START RACE</button></div>
    </div>
    <div id="rcStage" class="race-stage" hidden>
      <canvas id="rcCanvas"></canvas>
      <button id="rcFull" class="rc-fs" title="Fullscreen">⛶</button>
      <div id="rcTouch" class="rc-touch"><div><button data-k="left">◀</button><button data-k="right">▶</button></div><div><button data-k="brake">▼</button><button data-k="up" class="gas">▲</button></div></div>
      <div id="rcOverlay" class="rc-overlay" hidden></div>
    </div>`;
    $id("rcTeams").innerHTML = Object.keys(TEAMS).map(k => `<button class="rc-team" data-k="${k}"><canvas width="168" height="64"></canvas><span>${typeof teamLogo === "function" ? teamLogo(k, {size:22, cls:"rc-logo"}) : ""}${TEAMS[k].name}</span></button>`).join("");
    document.querySelectorAll("#rcTeams .rc-team").forEach(b => { const k = b.dataset.k, paint = () => { const c = b.querySelector("canvas"), g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); const s = spriteFor(k); g.drawImage(s, 4, (c.height - 62 * s.height / s.width * 1.0) / 2 + 0, c.width - 8, (c.width - 8) * s.height / s.width); };
      paint(); loadAtlas(TEAMS[k].livery || k).cbs.push(paint); b.onclick = () => { sel.team = k; pickUI(); }; });
    $id("rcList").innerHTML = CIRCUITS.map((c, i) => c.cancelled ? "" : `<button class="rc-c" data-i="${i}">${flag(c.cc)}<span>${c.circuit}</span>${c.season && c.season !== SEASON ? `<em class="rc-new">${c.season}</em>` : ""}</button>`).join("");
    document.querySelectorAll("#rcList .rc-c").forEach(b => b.onclick = () => { sel.circuit = +b.dataset.i; pickUI(); });
    $id("rcLaps").innerHTML = [[1, "1 lap"], [3, "3 laps"], [5, "5 laps"], [10, "10 laps"], [0, "Free roam ∞"]].map(([n, l]) => `<button class="rc-l" data-n="${n}">${l}</button>`).join("");
    document.querySelectorAll("#rcLaps .rc-l").forEach(b => b.onclick = () => { sel.laps = +b.dataset.n; pickUI(); });
    $id("rcWx").innerHTML = Object.keys(WEATHER).map(k => `<button class="rc-l" data-w="${k}"><span class="wx-i">${WEATHER[k].icon}</span>${WEATHER[k].label}</button>`).join("");
    document.querySelectorAll("#rcWx .rc-l").forEach(b => b.onclick = () => { sel.weather = b.dataset.w; pickUI(); });
    $id("rcStart").onclick = startRace;
    $id("tabReact").onclick = () => tab("react"); $id("tabRace").onclick = () => tab("race");
    ctx = ($id("rcCanvas")).getContext("2d"); cv = $id("rcCanvas");
    $id("rcFull").onclick = () => { const s = $id("rcStage"); if (document.fullscreenElement) document.exitFullscreen(); else if (s.requestFullscreen) s.requestFullscreen(); };
    document.querySelectorAll("#rcTouch button").forEach(b => { const k = b.dataset.k, on = v => e => { e.preventDefault(); keys[k] = v; };
      b.addEventListener("pointerdown", on(true)); ["pointerup", "pointercancel", "pointerleave"].forEach(ev => b.addEventListener(ev, on(false))); });
    addEventListener("keydown", e => onKey(e, true)); addEventListener("keyup", e => onKey(e, false));
    addEventListener("hashchange", () => { if (location.hash !== "#games") { pause(true); silence(); } });
    addEventListener("resize", resize); document.addEventListener("fullscreenchange", () => setTimeout(resize, 60));
    addEventListener("blur", () => { keys = {}; pause(true); });
    pickUI();
  }
  function tab(w) {
    const race = w === "race";
    $id("gameArea").hidden = race; $id("raceArea").hidden = !race;
    $id("tabReact").classList.toggle("sel", !race); $id("tabRace").classList.toggle("sel", race);
    if (race) { if (state === "menu") pickUI(); } else { pause(true); silence(); if (typeof Games !== "undefined" && Games.abort) Games.abort(); }
  }
  function pickUI() {
    Store.set("raceSel", sel);
    document.querySelectorAll("#rcTeams .rc-team").forEach(b => { const on = b.dataset.k === sel.team; b.classList.toggle("sel", on); if (on) { b.style.setProperty("--tc", TEAMS[sel.team].c1); } });
    document.querySelectorAll("#rcList .rc-c").forEach(b => b.classList.toggle("sel", +b.dataset.i === sel.circuit));
    document.querySelectorAll("#rcLaps .rc-l").forEach(b => b.classList.toggle("sel", +b.dataset.n === sel.laps));
    document.querySelectorAll("#rcWx .rc-l").forEach(b => b.classList.toggle("sel", b.dataset.w === sel.weather));
    $id("rcWxInfo").textContent = {sunny: "Dry track, full grip.", rain: "Wet track: less grip, longer braking.", snow: "Snow: lowest grip, lower top speed, gentler acceleration."}[sel.weather];
    const t = TEAMS[sel.team], r = document.documentElement.style; $id("rcMenu").style.setProperty("--tc", t.c1);
    previewTrack();
  }
  function bestOf(i, w = sel.weather) { const r = Store.get("race") || {}; return (r.best || {})[bestKey(i, w)] || null; } // best lap per circuit + weather
  function previewTrack() {
    const i = sel.circuit, c = CIRCUITS[i], pc = $id("rcPrev"), g = pc.getContext("2d"), info = $id("rcPrevInfo");
    g.clearRect(0, 0, pc.width, pc.height); info.innerHTML = `<b>${c.gp}</b><br>Loading layout…`;
    buildTrack(i).then(t => { if (sel.circuit !== i) return; g.clearRect(0, 0, pc.width, pc.height); g.drawImage(t.mini, 0, 0);
      info.innerHTML = `<b>${c.gp}</b><br>${c.city}, ${c.country}<br>Lap ≈ ${(t.len / MPX / 1000).toFixed(2)} km${t.src === "dataset" ? "" : t.real ? " · <i>offline layout</i>" : " · <i>approximate layout (offline)</i>"}<br>Best lap (${WEATHER[sel.weather].icon} ${WEATHER[sel.weather].label}): <b>${fmt(bestOf(i))}</b>`; });
  }

  // ================= race flow =================
  function resize() {
    if (!cv || $id("rcStage").hidden) return;
    const st = $id("rcStage"), fs = document.fullscreenElement === st, w = Math.max(320, st.clientWidth || 960), h = fs ? innerHeight : clamp(Math.round(w * .5625), 260, Math.round(innerHeight * .8));
    dpr = Math.min(2, devicePixelRatio || 1); view = {w, h}; cv.style.width = w + "px"; cv.style.height = h + "px"; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (car) wxInit(false);
  }
  function makeGrass() {
    const t = document.createElement("canvas"); t.width = t.height = 256; const g = t.getContext("2d"), snow = W === WEATHER.snow; g.fillStyle = W.grass; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? "rgba(255,255,255,.035)" : snow ? "rgba(70,95,80,.1)" : "rgba(0,0,0,.08)"; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 2 + Math.random() * 6); }
    return ctx.createPattern(t, "repeat");
  }
  // ================= weather =================
  function addSkid(a, b, c, d) { if (skids.length < MAXSK) { skids.push([a, b, c, d]); return; } const k = skids[wx.skI++ % MAXSK]; k[0] = a; k[1] = b; k[2] = c; k[3] = d; } // ring buffer: reuse oldest
  function wxInit(reset) { // (re)seed the particle pool for the current canvas size; reset = new race (fade in again)
    W = WEATHER[wxOk(sel.weather)]; wx.rm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    const {w, h} = view, rain = W === WEATHER.rain;
    wx.n = Math.min(MAXP, Math.round(W.n * Math.max(.35, w * h / (1920 * 1080)) * (wx.rm ? .3 : 1)));
    for (let i = 0; i < wx.n; i++) { px[i] = Math.random() * w; py[i] = Math.random() * h; pp[i] = Math.random() * 6.283;
      if (rain) { pv[i] = 520 + Math.random() * 240; ps[i] = 9 + Math.random() * 9; } else { pv[i] = 26 + Math.random() * 34; ps[i] = 1.5 + Math.random() * 2.5; } }
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .32, w / 2, h / 2, Math.hypot(w, h) / 2);  // tint + vignette in ONE full-screen fill
    g.addColorStop(0, `rgba(${W.tint},${W.tintA})`); g.addColorStop(1, wx.rm ? `rgba(${W.tint},${W.tintA})` : `rgba(14,16,22,${W.tintA + W.vig})`); wx.grad = g;
    if (reset) { wx.fade = 0; wx.t = 0; wx.skI = 0; wx.skT = 0; spray.l.fill(9); rip.l.fill(9); if (cam) { wx.pcx = cam.x; wx.pcy = cam.y; } }
  }
  function wxStep(dt) {
    wx.fade = Math.min(1, wx.fade + dt / FADE); wx.t += dt;
    const {w, h} = view, z = cam.z, rain = W === WEATHER.rain; let ox = (cam.x - wx.pcx) * z * .3, oy = (cam.y - wx.pcy) * z * .3; wx.pcx = cam.x; wx.pcy = cam.y;
    if (Math.abs(ox) > 60 || Math.abs(oy) > 60) ox = oy = 0;                                         // camera jump (back on track) → no streak burst
    for (let i = 0; i < wx.n; i++) {
      if (rain) { px[i] += pv[i] * .26 * dt - ox; py[i] += pv[i] * dt - oy; }
      else { px[i] += (Math.sin(wx.t * .6 + pp[i]) * 14 + 8) * dt - ox; py[i] += pv[i] * dt - oy; }        // snow: slow fall + gentle sway
      if (py[i] > h + 20) { py[i] -= h + 40; px[i] = Math.random() * w; } else if (py[i] < -20) py[i] += h + 40;
      if (px[i] > w + 20) px[i] -= w + 40; else if (px[i] < -20) px[i] += w + 40;
    }
    for (let j = 0; j < NSPRAY; j++) if (spray.l[j] < spray.m[j]) { spray.l[j] += dt; spray.x[j] += spray.vx[j] * dt; spray.y[j] += spray.vy[j] * dt; }
    for (let j = 0; j < NRIP; j++) rip.l[j] += dt;
    if (rain && (rip.t += dt) > (wx.rm ? .3 : .09)) { rip.t = 0; const j = rip.i++ % NRIP; rip.x[j] = cam.x + (Math.random() - .5) * w / z; rip.y[j] = cam.y + (Math.random() - .5) * h / z; rip.l[j] = 0; }
  }
  function wxOverlay() { // screen space, before the HUD: particles + tint/vignette
    const {w, h} = view, f = wx.fade; if (f <= 0) return;
    if (W === WEATHER.rain) { ctx.lineWidth = 1; ctx.lineCap = "round"; ctx.strokeStyle = "rgb(200,214,234)";
      for (let b = 0; b < 2; b++) { ctx.globalAlpha = (b ? .3 : .18) * f; ctx.beginPath(); for (let i = b; i < wx.n; i += 2) { ctx.moveTo(px[i], py[i]); ctx.lineTo(px[i] - ps[i] * .26, py[i] - ps[i]); } ctx.stroke(); } }
    else if (W === WEATHER.snow) { ctx.fillStyle = "rgb(242,246,252)";
      for (let b = 0; b < 3; b++) { ctx.globalAlpha = (.2 + b * .07) * f; ctx.beginPath(); for (let i = b; i < wx.n; i += 3) { ctx.moveTo(px[i] + ps[i], py[i]); ctx.arc(px[i], py[i], ps[i], 0, 6.283); } ctx.fill(); } }
    ctx.globalAlpha = f; ctx.fillStyle = wx.grad; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  }
  async function startRace() {
    Sound.unlock();                                                  // START RACE click: allow audio
    const btn = $id("rcStart"); btn.disabled = true; btn.textContent = "Loading…";
    const t = await buildTrack(sel.circuit); btn.disabled = false; btn.textContent = "🏁 START RACE";
    spriteFor(sel.team); T = t; sel.weather = wxOk(sel.weather); W = WEATHER[sel.weather];
    $id("rcMenu").hidden = true; $id("rcStage").hidden = false; $id("rcTouch").classList.toggle("on", matchMedia("(pointer:coarse)").matches);
    resize(); grassPat = makeGrass(); newRace();
    cancelAnimationFrame(raf); lastT = performance.now(); raf = requestAnimationFrame(loop);
  }
  function placeOnGrid(idx) {
    const i = (idx + T.N) % T.N; car = {x: T.P[i].x, y: T.P[i].y, a: Math.atan2(T.ty[i], T.tx[i]), vx: 0, vy: 0, steer: 0, idx: i, prog: 0, dist: 0, off: false, away: 0};
  }
  function newRace() {
    placeOnGrid(T.N - 3); car.prog = -3; cam = {x: car.x, y: car.y, z: 1}; parts = []; skids = []; keys = {}; $id("rcOverlay").hidden = true; wxInit(true);
    run = {t: 0, lapStart: 0, lap: 1, laps: sel.laps, lapTimes: [], best: bestOf(sel.circuit), lastLap: null, newBest: false, penalty: 0, jump: false, cd: 0, lights: 0, goAt: 5 * .9 + .8 + Math.random() * 1.6, done: false, total: 0, gear: 1, rpm: .55, thr: 0};
    state = "countdown"; banner = null;
    Sound.engine.start(); cdSound();                                 // engine idles on the grid; light beeps on the audio clock
  }
  // ---- sound ----
  // (re)schedules the countdown beeps still ahead (light n at n × 0.9 s, lights out at run.goAt) from the current run.cd
  function cdSound() {
    if (cdSnd) { cdSnd.cancel(); cdSnd = null; } if (state !== "countdown" || !run) return;
    const beeps = [1, 2, 3, 4, 5].map(n => ({n, at: n * .9 - run.cd})).filter(b => b.at > 0);
    cdSnd = Sound.lights({beeps, out: Math.max(0, run.goAt - run.cd)});
  }
  function silence() { if (cdSnd) { cdSnd.cancel(); cdSnd = null; } Sound.engine.stop(); Sound.resume(); }   // left the game: stop everything
  // per frame: engine follows rpm / throttle / gear; tyres follow slip, brakes and the surface (parameters only, no new nodes)
  function audio(ctl, dt) {
    const sp = car.speed || 0, moving = state !== "countdown", v = sp / MAXV;
    Sound.engine.update({rpm: run.rpm, throttle: moving && ctl.up ? 1 : 0, speed: v, gear: run.gear, brake: moving && !!ctl.brake && car.vF > 5, hand: moving && !!ctl.hand, wet: W === WEATHER.rain, dt});
    Sound.skid.update(moving && !car.off ? Sound.skid.amount(car.slip || 0, v, !!ctl.hand) : 0);
    Sound.offTrack(moving && car.off ? clamp(sp / 520, 0, 1) : 0);
  }
  function pause(auto) {
    if (state !== "race" && state !== "countdown") return;
    run.resumeTo = state; state = "paused"; keys = {};
    if (cdSnd) { cdSnd.cancel(); cdSnd = null; }
    if (auto) Sound.engine.stop(); else Sound.pause();              // window blur / page change: stop; Esc / P: suspend
    const o = $id("rcOverlay"); o.hidden = false;
    o.innerHTML = `<div class="rc-box"><h3>⏸ Paused</h3><div class="btns"><button id="rcResume">▶ Resume</button><button id="rcRestart" class="danger">↻ Restart</button><button id="rcQuit" class="danger">☰ Menu</button></div></div>`;
    $id("rcResume").onclick = resume; $id("rcRestart").onclick = () => newRace(); $id("rcQuit").onclick = quit;
  }
  function resume() { if (state !== "paused") return; $id("rcOverlay").hidden = true; state = run.resumeTo || "race"; lastT = performance.now();
    Sound.unlock(); Sound.resume(); Sound.engine.start(); cdSound(); }
  function quit() { silence(); state = "menu"; cancelAnimationFrame(raf); $id("rcStage").hidden = true; $id("rcMenu").hidden = false; if (document.fullscreenElement) document.exitFullscreen(); pickUI(); }
  function finish() {
    run.done = true; state = "finished"; run.total = run.t + run.penalty;
    const r = Store.get("race") || {best: {}}; r.best = r.best || {}; const nm = bestKey(sel.circuit, sel.weather), bl = Math.min(...run.lapTimes);
    if (!r.best[nm] || bl < r.best[nm]) { r.best[nm] = bl; } r.races = (r.races || 0) + 1; Store.set("race", r);
    const o = $id("rcOverlay"); o.hidden = false;
    o.innerHTML = `<div class="rc-box"><h3>🏆 Chequered flag!</h3><p>${CIRCUITS[sel.circuit].gp} · ${TEAMS[sel.team].name} · ${W.icon} ${W.label}</p>
      <div class="rc-total">${fmt(run.total)}</div>${run.penalty ? `<p class="muted">includes +${run.penalty / 1000}s jump-start penalty</p>` : ""}
      <div class="rc-laps-list">${run.lapTimes.map((l, i) => `<span class="${l === bl ? "best" : ""}">L${i + 1} ${fmt(l)}</span>`).join("")}</div>
      <p>Best lap: <b>${fmt(bl)}</b></p><div class="btns"><button id="rcAgain">↻ Race again</button><button id="rcMenuB" class="danger">☰ Menu</button></div></div>`;
    $id("rcAgain").onclick = () => newRace(); $id("rcMenuB").onclick = quit;
  }
  function onKey(e, down) {
    if ($id("rcStage").hidden || location.hash !== "#games" || $id("raceArea").hidden) return;
    const m = {KeyW: "up", ArrowUp: "up", KeyS: "brake", ArrowDown: "brake", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", Space: "hand"}[e.code];
    if (m) { keys[m] = down; e.preventDefault(); return; }
    if (!down) return;
    if (e.code === "Escape" || e.code === "KeyP") { e.preventDefault(); state === "paused" ? resume() : pause(); }
    else if (e.code === "KeyR" && (state === "race")) { toTrack(); }
  }
  function toTrack() { const p = car.prog, i = car.idx; placeOnGrid(i); car.prog = p; showBanner("BACK ON TRACK", "#ffd24a"); Sound.tick(); }
  function showBanner(text, color) { banner = {text, color: color || "#fff", t: 2.2}; }

  // ================= update =================
  function update(dt) {
    if (state === "countdown") {
      run.cd += dt; const n = clamp(Math.floor(run.cd / .9), 0, 5);
      if (n > run.lights && n <= 5) run.lights = n;
      if (keys.up && run.cd < run.goAt && run.cd > .3 && !run.jump) { run.jump = true; run.penalty = 2000; showBanner("JUMP START  +2s", "#ff4d4d"); Sound.jumpStart(); }
      if (run.cd >= run.goAt) { state = "race"; run.lights = 0; showBanner("GO! GO! GO!", "#3dff7a"); }
    }
    const racing = state === "race" || (state === "finished");
    const ctl = state === "race" ? keys : {}, f = {x: Math.cos(car.a), y: Math.sin(car.a)};
    if (state === "race" && !run.done) run.t += dt * 1000;
    if (state !== "countdown") {
      const vF0 = car.vx * f.x + car.vy * f.y; let vF = vF0;
      const topV = MAXV * W.maxV, maxV = car.off ? topV * W.offCap : topV;   // weather: top speed + off-track cap
      if (ctl.up) { if (vF < 0) vF = Math.min(0, vF + BRAKE * W.brake * dt); else vF += ACC * W.acc * (1 - vF / topV) * dt; }
      else if (vF !== 0) vF -= Math.sign(vF) * Math.min(Math.abs(vF), (40 + .22 * Math.abs(vF)) * dt);
      if (ctl.brake) { if (vF > 5) vF = Math.max(0, vF - BRAKE * W.brake * dt); else vF = Math.max(-REV_MAX, vF - 420 * dt); }
      if (ctl.hand) vF -= vF * 1.1 * dt;
      if (vF > maxV) vF -= (vF - maxV) * Math.min(1, 3.5 * dt);
      if (state === "finished") vF -= vF * 1.4 * dt;
      car.vx += f.x * (vF - vF0); car.vy += f.y * (vF - vF0);          // longitudinal forces act along the old heading
      // steering (turn rate grows with speed, shrinks at very high speed)
      const target = (ctl.right ? 1 : 0) - (ctl.left ? 1 : 0); car.steer += (target - car.steer) * Math.min(1, dt * 9);
      const sf = Math.min(1, Math.abs(vF) / 140), hs = 1 - .5 * Math.min(1, Math.abs(vF) / MAXV);
      car.a += car.steer * STEER * sf * hs * (vF >= 0 ? 1 : -1) * (ctl.hand ? 1.35 : 1) * dt;
      const nf = {x: Math.cos(car.a), y: Math.sin(car.a)}, nr = {x: -nf.y, y: nf.x};
      // tyre grip: kill sideways velocity relative to the NEW heading (this is what makes the car drift)
      const vFn = car.vx * nf.x + car.vy * nf.y, grip = (ctl.hand ? 2.2 : car.off ? 4 : 9) * W.grip, vL = (car.vx * nr.x + car.vy * nr.y) * Math.exp(-grip * dt);
      car.vx = nf.x * vFn + nr.x * vL; car.vy = nf.y * vFn + nr.y * vL;
      car.x += car.vx * dt; car.y += car.vy * dt;
      car.speed = Math.hypot(car.vx, car.vy); car.slip = Math.abs(vL); car.vF = vFn;
      // gears / rpm
      const sp = Math.abs(vFn); let g = 1; while (g < GEARS.length - 1 && sp > GEARS[g]) g++;
      const fr = clamp((sp - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]), 0, 1); run.gear = vFn < -5 ? "R" : g; run.rpm = .55 + .45 * fr; run.thr = ctl.up ? 1 : .2;
      
      // track position
      const loc = locate(T, car.x, car.y, car.idx); let d = loc.i - car.idx; if (d > T.N / 2) d -= T.N; if (d < -T.N / 2) d += T.N;
      car.idx = loc.i; car.prog += d; car.dist = loc.d; car.off = loc.d > HALF + CURB * .6;
      if (loc.d < HALF) run.safe = loc.i;
      car.away = loc.d > HALF + CURB + 520 ? car.away + dt : 0; if (car.away > 1.2 && state === "race") toTrack();
      // laps
      if (state === "race" && car.prog >= run.lap * T.N) {
        const lt = run.t - run.lapStart; run.lapTimes.push(lt); run.lastLap = lt; run.lapStart = run.t;
        if (run.best == null || lt < run.best) { run.best = lt; showBanner("NEW BEST LAP  " + fmt(lt), "#c77dff"); Sound.jingle(); } else showBanner("LAP " + run.lap + "  " + fmt(lt), "#fff");
        if (run.laps && run.lap >= run.laps) finish(); else run.lap++;
      }
      // effects
      const slipping = car.slip > 110 || (ctl.hand && car.speed > 150);
      if (car.speed > 60 && (car.off || slipping)) { const n = car.off ? 1 : 2; for (let k = 0; k < n && parts.length < 140; k++) {
        const bx = car.x - nf.x * CAR_L * .38 + nr.x * (Math.random() - .5) * 20, by = car.y - nf.y * CAR_L * .38 + nr.y * (Math.random() - .5) * 20;
        parts.push({x: bx, y: by, vx: -car.vx * .1 + (Math.random() - .5) * 40, vy: -car.vy * .1 + (Math.random() - .5) * 40, l: 0, m: .6 + Math.random() * .5, r: 5 + Math.random() * 6, c: car.off ? "120,95,55" : "230,230,230"}); } }
      const snowTr = W === WEATHER.snow && car.speed > 40 && (wx.skT += dt) > .05;        // snow: continuous tyre tracks, sampled every 50 ms
      if ((slipping || snowTr) && !car.off) { if (snowTr) wx.skT = 0; [-1, 1].forEach(s => { const x = car.x - nf.x * CAR_L * .3 + nr.x * s * CAR_H * .38, y = car.y - nf.y * CAR_L * .3 + nr.y * s * CAR_H * .38; const L = car._sk && car._sk[s];
        if (L) addSkid(L[0], L[1], x, y); (car._sk = car._sk || {})[s] = [x, y]; }); }
      else if (W !== WEATHER.snow || car.off || car.speed <= 40) car._sk = null;
      if (W === WEATHER.rain && car.speed > 220 && !car.off) for (let k = 0; k < (wx.rm ? 1 : 2); k++) { const j = spray.i++ % NSPRAY, sd = k ? 1 : -1; // wet spray off the rear tyres
        spray.x[j] = car.x - nf.x * CAR_L * .45 + nr.x * sd * CAR_H * .32; spray.y[j] = car.y - nf.y * CAR_L * .45 + nr.y * sd * CAR_H * .32;
        spray.vx[j] = -car.vx * .16 + (Math.random() - .5) * 50; spray.vy[j] = -car.vy * .16 + (Math.random() - .5) * 50; spray.l[j] = 0; spray.m[j] = .45 + Math.random() * .3; spray.r[j] = 5 + Math.random() * 4; }
    }
    audio(ctl, dt);
    parts.forEach(p => { p.l += dt; p.x += p.vx * dt; p.y += p.vy * dt; }); parts = parts.filter(p => p.l < p.m);
    if (banner && (banner.t -= dt) <= 0) banner = null;
    // camera
    const k = Math.min(1, dt * 4), v = car.speed || 0, tz = 1.25 - .42 * Math.min(1, v / MAXV);
    cam.x += (car.x + car.vx * .28 - cam.x) * k; cam.y += (car.y + car.vy * .28 - cam.y) * k; cam.z += (tz * Math.min(1, view.w / 900 + .25) - cam.z) * Math.min(1, dt * 2);
  }

  // ================= render =================
  function render() {
    const {w, h} = view, z = cam.z;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = W.grass; ctx.fillRect(0, 0, w, h);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (w / 2 - cam.x * z), dpr * (h / 2 - cam.y * z));
    ctx.fillStyle = grassPat; ctx.fillRect(cam.x - w / 2 / z - 4, cam.y - h / 2 / z - 4, w / z + 8, h / z + 8);
    ctx.lineJoin = "round"; ctx.lineCap = "butt";
    ctx.setLineDash([]); ctx.lineWidth = TRACK_W + CURB * 2 + 110; ctx.strokeStyle = W.gravel; ctx.stroke(T.path);       // gravel run-off
    const snow = W === WEATHER.snow, rain = W === WEATHER.rain;
    if (snow) ctx.globalAlpha = .82;                                                                                                   // curbs under a thin snow layer
    ctx.lineWidth = TRACK_W + CURB * 2; ctx.setLineDash([26, 26]); ctx.strokeStyle = "#e10600"; ctx.stroke(T.path);                       // curbs
    ctx.lineDashOffset = 26; ctx.strokeStyle = "#f4f4f4"; ctx.stroke(T.path); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    if (snow) { ctx.lineWidth = TRACK_W; ctx.strokeStyle = "rgba(236,240,246,.3)"; ctx.stroke(T.path); }                                // snowy track edges
    ctx.lineWidth = snow ? TRACK_W - 12 : TRACK_W; ctx.strokeStyle = W.asphalt; ctx.stroke(T.path);                                    // asphalt
    if (rain) { ctx.lineWidth = TRACK_W * .4; ctx.strokeStyle = "rgba(175,195,222,.07)"; ctx.stroke(T.path); ctx.lineWidth = TRACK_W * .14; ctx.strokeStyle = "rgba(222,232,246,.06)"; ctx.stroke(T.path); } // wet sheen on the racing line
    else if (snow) { ctx.lineCap = "round"; ctx.lineWidth = TRACK_W * .9; ctx.setLineDash([70, 260]); ctx.strokeStyle = "rgba(235,240,246,.07)"; ctx.stroke(T.path);   // faint snow patches
      ctx.lineWidth = TRACK_W * .45; ctx.setLineDash([40, 180]); ctx.lineDashOffset = 120; ctx.stroke(T.path); ctx.lineDashOffset = 0; ctx.setLineDash([]); ctx.lineCap = "butt"; }
    else { ctx.lineWidth = TRACK_W * .55; ctx.strokeStyle = "rgb(255,244,222)"; ctx.globalAlpha = .025 + (wx.rm ? 0 : .012 * Math.sin(wx.t * .5)); ctx.stroke(T.path); ctx.globalAlpha = 1; } // racing line (+ slow shimmer)
    ctx.lineWidth = 3; ctx.setLineDash([22, 38]); ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.stroke(T.path); ctx.setLineDash([]);
    // start / finish
    { const p = T.P[0], a = Math.atan2(T.ty[0], T.tx[0]); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      const rows = 2, cols = 8, cw = TRACK_W / cols, ch = 12; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { ctx.fillStyle = (r + c) % 2 ? "#fff" : "#111"; ctx.fillRect(-ch + r * ch, -HALF + c * cw, ch, cw); }
      ctx.fillStyle = "rgba(255,255,255,.7)"; for (let s = -1; s <= 1; s += 2) ctx.fillRect(-130, s * 22 - 3, 32, 6); ctx.restore(); }
    // skid marks
    if (rain) { ctx.lineWidth = 1.2; ctx.strokeStyle = "rgb(200,215,235)"; for (let j = 0; j < NRIP; j++) if (rip.l[j] < .9) { ctx.globalAlpha = .14 * (1 - rip.l[j] / .9) * wx.fade; ctx.beginPath(); ctx.arc(rip.x[j], rip.y[j], 2 + rip.l[j] * 12, 0, 6.283); ctx.stroke(); } ctx.globalAlpha = 1; } // puddle ripples
    ctx.lineWidth = snow ? 4 : 3; ctx.strokeStyle = rain ? "rgba(0,0,0,.16)" : snow ? "rgba(12,14,18,.34)" : "rgba(0,0,0,.3)"; ctx.beginPath(); skids.forEach(s => { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }); ctx.stroke();
    // smoke / dust
    parts.forEach(p => { const a = 1 - p.l / p.m; ctx.fillStyle = `rgba(${p.c},${(a * .35).toFixed(3)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + p.l * 2), 0, 7); ctx.fill(); });
    if (rain) { ctx.fillStyle = "rgb(205,215,230)"; for (let j = 0; j < NSPRAY; j++) { const l = spray.l[j], m = spray.m[j]; if (l >= m) continue; ctx.globalAlpha = (1 - l / m) * .22 * wx.fade; ctx.beginPath(); ctx.arc(spray.x[j], spray.y[j], spray.r[j] * (1 + l * 2.5), 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; } // spray
    // car
    const s = spriteFor(sel.team); ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.a);
    ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-CAR_L / 2 + 4, -CAR_H / 2 + 5, CAR_L, CAR_H);
    ctx.drawImage(s, -CAR_L / 2, -CAR_H / 2, CAR_L, CAR_H); ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); wxOverlay();   // weather in screen space; the HUD is drawn after it, untinted
    hud();
  }
  function hud() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const {w, h} = view, t = TEAMS[sel.team], c1 = t.c1, sm = w < 640, F = "'Segoe UI',Arial,sans-serif";
    const txt = (s, x, y, size, col, al, wt) => { ctx.font = `${wt || 800} italic ${size}px ${F}`; ctx.textAlign = al || "left"; ctx.fillStyle = col || "#fff"; ctx.fillText(s, x, y); };
    // top-left timing board
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(10, 10, sm ? 150 : 196, sm ? 86 : 104); ctx.fillStyle = c1; ctx.fillRect(10, 10, 5, sm ? 86 : 104);
    txt(`LAP ${Math.min(run.lap, run.laps || run.lap)}${run.laps ? " / " + run.laps : ""}`, 24, sm ? 32 : 36, sm ? 16 : 20);
    txt(fmt(state === "countdown" ? 0 : run.t - run.lapStart), 24, sm ? 58 : 66, sm ? 20 : 26, "#fff");
    txt("BEST " + fmt(run.best), 24, sm ? 76 : 88, sm ? 11 : 13, "#c77dff", "left", 700); if (!sm) txt("LAST " + fmt(run.lastLap), 24, 102 - 2, 13, "#aaa", "left", 700);
    { const by = sm ? 102 : 120, bw = sm ? 96 : 116, bh = sm ? 22 : 26; ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(10, by, bw, bh); ctx.fillStyle = c1; ctx.fillRect(10, by, 5, bh);   // weather badge
      ctx.font = `700 ${sm ? 12 : 14}px ${F}`; ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.fillText(W.icon + " " + W.label, 22, by + bh * .7); }
    // minimap
    const mw = sm ? 120 : 176, mh = mw * 160 / 220, mx = w - mw - 10, my = 10; ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(mx, my, mw, mh); ctx.drawImage(T.mini, mx, my, mw, mh);
    { const k = mw / 220, px = mx + (car.x * T.ms + T.mox) * k, py = my + (car.y * T.ms + T.moy) * k; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(px, py, 3.6, 0, 7); ctx.fill(); }
    // start lights
    if (state === "countdown" || (state === "paused" && run.resumeTo === "countdown")) { const n = run.lights, r = sm ? 13 : 18, gap = r * 2.7, x0 = w / 2 - gap * 2, y = sm ? 46 : 64;
      ctx.fillStyle = "rgba(0,0,0,.7)"; ctx.fillRect(x0 - r * 1.8, y - r * 1.9, gap * 4 + r * 3.6, r * 3.8);
      for (let i = 0; i < 5; i++) { const on = i < n; ctx.fillStyle = on ? "#ff1a1a" : "#2b0a0a"; ctx.shadowColor = "#ff1a1a"; ctx.shadowBlur = on ? 18 : 0; ctx.beginPath(); ctx.arc(x0 + i * gap, y, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; } }
    // bottom: shift lights + speed
    const kmh = Math.round((car.speed || 0) * KMH), cx = w / 2, by = h - (sm ? 96 : 40);
    const nl = 15, lw = sm ? 12 : 17, lg = 4, tw = nl * (lw + lg), lit = Math.round(clamp((run.rpm - .6) / .4, 0, 1) * nl), blink = run.rpm > .985 && (performance.now() / 70 | 0) % 2;
    for (let i = 0; i < nl; i++) { const on = i < lit; ctx.fillStyle = (on || (blink && lit >= nl)) ? (i < 5 ? "#27e36b" : i < 10 ? "#ff2a2a" : "#4aa8ff") : "rgba(255,255,255,.1)"; ctx.fillRect(cx - tw / 2 + i * (lw + lg), by - (sm ? 44 : 58), lw, 9); }
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(cx - (sm ? 96 : 120), by - (sm ? 32 : 44), sm ? 192 : 240, sm ? 54 : 70);
    txt(String(kmh), cx - (sm ? 14 : 18), by + (sm ? 8 : 14), sm ? 34 : 46, "#fff", "right", 900); txt("km/h", cx - (sm ? 8 : 12), by + (sm ? 8 : 14), sm ? 12 : 14, "#aaa", "left", 700);
    txt("G" + run.gear, cx + (sm ? 62 : 82), by + (sm ? 6 : 12), sm ? 20 : 26, c1, "center", 900);
    if (car.off && state === "race") txt("⚠ OFF TRACK", cx, sm ? 100 : 128, sm ? 14 : 18, "#ffd24a", "center");
    if (banner) { const a = clamp(banner.t / .5, 0, 1); ctx.globalAlpha = a; txt(banner.text, w / 2, h * .34, sm ? 26 : 44, banner.color, "center", 900); ctx.globalAlpha = 1; }
    if (!sm && state === "countdown" && run.lights === 0) txt("Hold on… lights out and away we go!", w / 2, h * .34, 18, "#ddd", "center", 600);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (state === "race" || state === "countdown" || state === "finished") update(dt);
    if (car && state !== "paused") wxStep(dt);
    if (T && car) render();
  }

  function init() { build(); }
  return {init, track: buildTrack, _s: () => ({state, car, run, T}), _keys: k => { keys = k; }};
})();
