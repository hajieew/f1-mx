// Baku City Circuit – procedural 3D diorama (Three.js r128). No external assets: every texture is painted on a canvas at start-up.
// Used by the intro (Car3D.play) and by the Home page background when Settings → Map = "Baku City Circuit".
//
// Coordinates: `track` group is rotated -45° (same as the intro). Inside it the track runs along +X (cars face +X),
// y is up, the Old City wall (İçərişəhər) is on the far side (−Z). Everything far away (Flame Towers, TV tower, skyline,
// sea, sky) lives in WORLD coordinates behind the cars, to the right of the wall.
// Both cameras look across the track at the wall; the far track leaves the frame on the left, so the open view is the band
// right of where the wall ends: Maiden Tower in front, Flame Towers on the hill behind, the bay below.
// Light: golden hour, sun ~15° up behind-left of the camera, so limestone and glass catch warm light.
// All sponsor names on the barrier banners are invented.
const Baku = (() => {
  const PI = Math.PI;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; // deterministic layout
  const active = () => typeof Store !== "undefined" && Store.get("map") === "baku";
  const cv = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c; };
  const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return t; };
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const SUN = new THREE.Vector3(-.55, .27, .79).normalize(); // direction TO the sun (world)
  // ---- Flame Towers LED show: the flag of Azerbaijan on the facades (see "Flame Towers" in create()) ----
  const FLAG_MODE = "shared";  // "shared": one flag spread across all three towers (stripes continue) · "perTower": a full flag on each tower
  const FLAG_STRENGTH = .9;    // 0 = plain glass … 1 = LED flag only (opacity of the LED skin over the glass)
  const FLAG_BRIGHT = 1;       // LED colour multiplier (≤ 1.1 keeps the colours saturated, not blown out)
  const FLAG_PULSE = .05;      // slow brightness breathing, ± share
  const FLAG_SWEEP = .12;      // brightness of the soft light band that slowly rises up the facades
  const FLAG_GLOW = .16;       // opacity of the additive halo behind the towers

  // ---------- noise ----------
  function fbm(W, H, cell, oct = 4) { // tileable fractal value noise, ~0..1
    const out = new Float32Array(W * H); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++, amp *= .5, cell /= 2) {
      const cx = Math.max(1, Math.round(W / cell)), cy = Math.max(1, Math.round(H / cell)), gr = Float32Array.from({ length: cx * cy }, () => rnd());
      for (let y = 0; y < H; y++) { const fy = y / H * cy, y0 = fy | 0, sy = fy - y0, ty = sy * sy * (3 - 2 * sy), y1 = (y0 + 1) % cy;
        for (let x = 0; x < W; x++) { const fx = x / W * cx, x0 = fx | 0, sx = fx - x0, tx = sx * sx * (3 - 2 * sx), x1 = (x0 + 1) % cx,
          a = gr[y0 * cx + x0] + (gr[y0 * cx + x1] - gr[y0 * cx + x0]) * tx, b = gr[y1 * cx + x0] + (gr[y1 * cx + x1] - gr[y1 * cx + x0]) * tx;
          out[y * W + x] += amp * (a + (b - a) * ty); } }
      tot += amp; }
    for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
  }
  const px = (g, w, h, fn) => { const d = g.getImageData(0, 0, w, h); for (let j = 0; j < w * h; j++) fn(d.data, j * 4, j); g.putImageData(d, 0, 0); };
  const lin = t => { t.encoding = THREE.LinearEncoding; return t; };

  // ---------- canvas textures ----------
  const stoneCanvas = (base = [33, 38]) => cv(256, 256, (g, w, h) => { // simple paving slabs (promenade)
    g.fillStyle = "#b89a68"; g.fillRect(0, 0, w, h);
    const rh = 32;
    for (let y = 0; y < h; y += rh) { let x = -((y / rh) % 2) * 30;
      while (x < w) { const bw = 48 + rnd() * 44; g.fillStyle = `hsl(${base[0] + rnd() * 6},${base[1] - 6 + rnd() * 12}%,${60 + rnd() * 14}%)`; g.fillRect(x + 1.5, y + 1.5, bw - 3, rh - 3); x += bw; } }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 60 : 255},${rnd() < .5 ? 50 : 240},${rnd() < .5 ? 30 : 200},${.05 + rnd() * .09})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    g.fillStyle = "rgba(70,52,30,.4)"; for (let y = 0; y < h; y += rh) g.fillRect(0, y, w, 2);
  });
  function stoneTex(hsl = [36, 34, 62], S = 512) { // 4 m tile of irregular ashlar in porous Absheron limestone + matching bump map
    const P = S / 4, rows = []; let tot = 0;
    while (tot < S) { const h = P * (.26 + rnd() * .2); rows.push(h); tot += h; }
    const blocks = []; let y = 0;
    rows.forEach(h => { h *= S / tot; const x0 = rnd() * S; let x = x0;
      while (x < x0 + S - 3) { const w = Math.min(P * (.42 + rnd() * .75), x0 + S - x); blocks.push([x % S, y, w, h, rnd()]); x += w; }
      y += h; });
    const each = fn => blocks.forEach(b => { fn(b[0], b); if (b[0] + b[2] > S) fn(b[0] - S, b); });
    const n1 = fbm(S, S, 128, 4), n2 = fbm(S, S, 12, 2);
    const map = cv(S, S, (g, w, h) => {
      g.fillStyle = "#7a6447"; g.fillRect(0, 0, w, h); // mortar
      each((x, [, y, bw, bh, r]) => {
        g.fillStyle = `hsl(${hsl[0] - 3 + r * 7},${hsl[1] - 6 + r * 12}%,${hsl[2] - 8 + r * 15}%)`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        g.fillStyle = "rgba(255,243,220,.3)"; g.fillRect(x + 2, y + 2, bw - 4, 3); g.fillRect(x + 2, y + 2, 2, bh - 4);        // lit top/left arris
        g.fillStyle = "rgba(46,30,14,.4)"; g.fillRect(x + 2, y + bh - 5, bw - 4, 3); g.fillRect(x + bw - 4, y + 2, 2, bh - 4); // shaded bottom/right
        if (r < .45) { const cx = x + (r < .2 ? 3 : bw - 3), cy = y + (r < .3 ? 3 : bh - 3); g.fillStyle = "rgba(70,48,26,.45)"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (rnd() - .5) * 20, cy); g.lineTo(cx, cy + (rnd() - .5) * 20); g.fill(); } // chipped corner
      });
      for (let i = 0; i < 6000; i++) { const s = .8 + rnd() * 1.8; g.fillStyle = rnd() < .7 ? `rgba(72,50,28,${.15 + rnd() * .3})` : `rgba(255,246,228,${.1 + rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, s, s); } // shell pores
      for (let i = 0; i < 24; i++) { const x = rnd() * w, y0 = rnd() * h * .6, l = h * (.12 + rnd() * .4), gr = g.createLinearGradient(0, y0, 0, y0 + l);
        gr.addColorStop(0, "rgba(62,44,26,.24)"); gr.addColorStop(1, "rgba(62,44,26,0)"); g.fillStyle = gr; g.fillRect(x, y0, 2 + rnd() * 9, l); } // rain streaks
      px(g, w, h, (p, i, j) => { const k = .74 + n1[j] * .5 + (n2[j] - .5) * .16; p[i] *= k; p[i + 1] *= k; p[i + 2] *= k * .96; });
    });
    const bump = cv(S, S, (g, w, h) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      each((x, [, y, bw, bh, r]) => { g.fillStyle = "#666"; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); const v = 175 + r * 55 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 4, y + 4, bw - 8, bh - 8); });
      for (let i = 0; i < 5000; i++) { const s = 1 + rnd() * 2.2; g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(rnd() * w, rnd() * h, s, s); }
      px(g, w, h, (p, i, j) => { const v = p[i] * (.78 + n2[j] * .44); p[i] = p[i + 1] = p[i + 2] = v; });
    });
    return { map: tex(map), bump: lin(tex(bump)) };
  }
  const asphaltCanvas = (S = 512) => cv(S, S, (g, w, h) => { // 5 m tile
    const n = fbm(S, S, 128, 4), f = fbm(S, S, 8, 2), d = g.createImageData(S, S), p = d.data;
    for (let j = 0; j < S * S; j++) { const v = 50 + n[j] * 30 + (f[j] - .5) * 36 + (rnd() - .5) * 26; p[j * 4] = v; p[j * 4 + 1] = v + 1; p[j * 4 + 2] = v + 5; p[j * 4 + 3] = 255; }
    g.putImageData(d, 0, 0);
    for (let i = 0; i < 9000; i++) { const s = .8 + rnd() * 1.8; g.fillStyle = rnd() < .5 ? `rgba(185,182,174,${.18 + rnd() * .3})` : `rgba(14,14,17,${.3 + rnd() * .4})`; g.fillRect(rnd() * w, rnd() * h, s, s); } // aggregate
  });
  const wearCanvas = () => cv(1024, 256, (g, w, h) => { // 60 m × 13.2 m overlay: rubbered line, repairs, sealed cracks, a joint, a manhole
    const nz = fbm(w, h, 64, 3), row = Float32Array.from({ length: h }, () => rnd()), d = g.createImageData(w, h), p = d.data;
    for (let y = 0; y < h; y++) { const z = 6.6 - y / h * 13.2;
      for (let x = 0; x < w; x++) { const j = y * w + x, s = Math.sin(x / w * 2 * PI) * .3, band = (c, wd) => Math.exp(-(((z - c - s) / wd) ** 2));
        let a = (.18 * band(1.4, 1.6) + .34 * band(.62, .32) + .34 * band(2.2, .32)) * (.55 + nz[j] * .9) * (.8 + row[y] * .4);
        p[j * 4] = 12; p[j * 4 + 1] = 12; p[j * 4 + 2] = 14; p[j * 4 + 3] = Math.min(.8, a) * 255; } }
    g.putImageData(d, 0, 0);
    const wrap = fn => [0, -w].forEach(o => { g.save(); g.translate(o, 0); fn(); g.restore(); });
    for (let i = 0; i < 7; i++) { const x = rnd() * w, y = rnd() * h * .9, pw = 30 + rnd() * 150, ph = 14 + rnd() * 50, dark = rnd() < .6;
      wrap(() => { g.fillStyle = dark ? "rgba(16,16,18,.4)" : "rgba(150,150,148,.14)"; g.fillRect(x, y, pw, ph); g.strokeStyle = "rgba(8,8,8,.55)"; g.lineWidth = 1.5; g.strokeRect(x, y, pw, ph); }); }
    g.strokeStyle = "rgba(6,6,6,.6)"; g.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) { let x = 40 + rnd() * (w - 300), y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += rnd() * 18; y += (rnd() - .5) * 14; g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = "rgba(6,6,6,.5)"; g.fillRect(w * .37, 0, 2.5, h); // transverse joint
    for (let i = 0; i < 4; i++) { const x = 60 + rnd() * (w - 120), y = rnd() * h, rr = 6 + rnd() * 14, gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, "rgba(5,5,6,.45)"); gr.addColorStop(1, "rgba(5,5,6,0)"); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); } // oil drops
  });
  const kerbCanvas = () => cv(256, 64, (g, w, h) => { // 2.4 m: red + white
    g.fillStyle = "#c8161d"; g.fillRect(0, 0, w / 2, h); g.fillStyle = "#ecebe5"; g.fillRect(w / 2, 0, w / 2, h);
    g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 3, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,20,22,${rnd() * .18})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 7, 1 + rnd() * 2); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,.15)"); gr.addColorStop(.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.25)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const concreteCanvas = () => cv(256, 256, (g, w, h) => { // 3 m tile, one block joint
    const n = fbm(w, h, 64, 4), d = g.createImageData(w, h);
    for (let j = 0; j < w * h; j++) { const v = 150 + n[j] * 60 + (rnd() - .5) * 18; d.data[j * 4] = v; d.data[j * 4 + 1] = v - 2; d.data[j * 4 + 2] = v - 7; d.data[j * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); g.fillStyle = "rgba(40,36,30,.55)"; g.fillRect(0, 0, 3, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(30,28,26,${.05 + rnd() * .12})`; g.fillRect(rnd() * w, h * .62 + rnd() * h * .38, 4 + rnd() * 30, 2 + rnd() * 8); } // tyre scuffs
  });
  const bannerCanvas = () => cv(4096, 128, (g, w, h) => { // 36 m strip: six invented sponsors, 6 m each
    const B = [["VELTRAX", "#0d2a5c", "#ffffff"], ["ORBEXA", "#f2f2ee", "#d4161c"], ["KAVORA ENERGY", "#0f6e38", "#ffffff"], ["ZEFRANO", "#121316", "#f5c400"], ["QELVA AIR", "#e8e9ea", "#1a3d8f"], ["NOVAKKO", "#c8161d", "#ffffff"]], bw = w / 6;
    B.forEach(([t, bg, fg], i) => { const x = i * bw; g.fillStyle = bg; g.fillRect(x, 0, bw, h);
      g.fillStyle = fg; g.globalAlpha = .85; g.fillRect(x, h * .84, bw, h * .06); g.globalAlpha = 1;
      g.save(); g.translate(x + bw / 2, h * .48); g.scale(.76, 1); g.font = `900 ${h * .5}px Arial, Helvetica, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = fg; g.fillText(t, 0, 0, bw * 1.1); g.restore();
      g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(x, 0, 3, h); });
    const gr = g.createLinearGradient(0, h * .5, 0, h); gr.addColorStop(0, "rgba(40,30,20,0)"); gr.addColorStop(1, "rgba(40,30,20,.32)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const meshCanvas = () => cv(32, 32, (g, w, h) => { g.strokeStyle = "rgba(208,212,218,1)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
  const beltCanvas = () => cv(256, 64, (g, w, h) => { g.fillStyle = "#1d3f8c"; g.fillRect(0, 0, w, h); g.fillStyle = "#e9e9e6"; g.fillRect(0, h * .4, w, h * .2);
    g.fillStyle = "rgba(0,0,0,.35)"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(10,10,10,${rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 10, 1 + rnd() * 3); } });
  const ivyCanvas = () => cv(128, 256, (g, w, h) => { // hangs from the top; flipped it climbs from the ground
    const leaf = (x, y, s) => { g.fillStyle = `hsl(${85 + rnd() * 35},${32 + rnd() * 25}%,${16 + rnd() * 20}%)`; g.beginPath(); g.ellipse(x, y, s, s * .75, rnd() * PI, 0, 2 * PI); g.fill(); };
    for (let i = 0; i < 300; i++) leaf(10 + rnd() * (w - 20), Math.pow(rnd(), 1.5) * h * .25, 3 + rnd() * 4);
    for (let k = 0; k < 10; k++) { let x = 12 + rnd() * (w - 24); const len = h * (.3 + rnd() * .65); for (let y = 0; y < len; y += 3) { x += (rnd() - .5) * 3; if (rnd() < .8) leaf(x + (rnd() - .5) * 10, y, 2 + rnd() * 3.5 * (1 - y / len)); } }
  });
  const grimeCanvas = () => cv(1024, 128, (g, w, h) => { // 60 m of wall face: rising damp, run-off streaks, darker parapet line
    const n = fbm(w, h, 64, 4), col = fbm(w, 1, 12, 3), d = g.createImageData(w, h), p = d.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = y * w + x, v = y / h, damp = Math.max(0, (v - .66 - (n[j] - .5) * .4) / .34),
      streak = Math.max(0, col[x] - .55) * 2.2 * (1 - v) * (.5 + n[j] * .7), a = Math.min(.78, damp * .8 + streak * .6 + Math.max(0, 1 - v / .08) * .22);
      p[j * 4] = 44 + damp * 6; p[j * 4 + 1] = 38 + damp * 12; p[j * 4 + 2] = 24; p[j * 4 + 3] = a * 255; }
    g.putImageData(d, 0, 0);
  });
  const aoCanvas = () => cv(8, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(20,14,8,.6)"); gr.addColorStop(.4, "rgba(20,14,8,.22)"); gr.addColorStop(1, "rgba(20,14,8,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  function windowTex(wall = "#efe3cc") { // facade + matching lit-window emissive map
    const cells = []; for (let y = 8; y < 248; y += 14) for (let x = 6; x < 122; x += 12) cells.push([x, y, rnd() < .16, rnd()]);
    const draw = lit => cv(128, 256, (g, w, h) => { g.fillStyle = lit ? "#000" : wall; g.fillRect(0, 0, w, h);
      if (!lit) { g.fillStyle = "rgba(0,0,0,.08)"; for (let y = 0; y < h; y += 14) g.fillRect(0, y + 4, w, 2); }
      cells.forEach(([x, y, on, r]) => { if (lit && !on) return; g.fillStyle = on ? `hsl(${30 + r * 16},${lit ? 95 : 70}%,${lit ? 58 : 64}%)` : r < .5 ? "#465468" : "#5b687a"; g.fillRect(x, y, 7, 9); }); });
    return [tex(draw(false)), tex(draw(true))];
  }
  const glassCanvas = () => cv(128, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, "#3a6680"); gr.addColorStop(.5, "#76a2ba"); gr.addColorStop(.85, "#cddbe0"); gr.addColorStop(1, "#ead8bc"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? "20,40,60" : "225,236,244"},${rnd() * .14})`; g.fillRect((rnd() * 16 | 0) * 8, (rnd() * 64 | 0) * 8, 8, 8); } // panel tint variance
    g.fillStyle = "rgba(12,24,36,.4)"; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1.5);  // floor slabs
    g.fillStyle = "rgba(230,240,246,.18)"; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); // mullions
  });
  const flagLEDCanvas = () => cv(1024, 512, (g, w, h) => { // Azerbaijan flag, 1:2: blue / red / green, white crescent opening right + 8-pointed star
    [["#00b5e2", 0], ["#ef3340", 1], ["#509e2f", 2]].forEach(([c, i]) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3 + 1); });
    const cy = h / 2, cx = w / 2 - .075 * h, R = .12 * h;
    g.fillStyle = "#fff"; g.beginPath(); g.arc(cx, cy, R, 0, 2 * PI); g.fill();
    g.fillStyle = "#ef3340"; g.beginPath(); g.arc(cx + .033 * h, cy, R * .82, 0, 2 * PI); g.fill();                     // offset red disc → crescent opens right
    const sx = w / 2 + .095 * h, so = .06 * h, si = .027 * h; g.fillStyle = "#fff"; g.beginPath();
    for (let i = 0; i < 16; i++) { const a = i * PI / 8 - PI / 2, rr = i % 2 ? si : so; g.lineTo(sx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fill();
    g.fillStyle = "rgba(0,0,0,.12)"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);                               // LED scanlines
    g.fillStyle = "rgba(0,0,0,.06)"; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h);                               // LED column grid
  });
  const leafCanvas = () => cv(64, 256, (g, w, h) => { // palm frond: rachis + leaflets (alpha)
    g.lineCap = "round";
    for (let y = h; y > 4; y -= 4) { const k = y / h, len = 28 * Math.sin(PI * Math.min(1, (1 - k) * 1.1 + .05)); g.strokeStyle = `hsl(${80 + rnd() * 25},${38 + rnd() * 20}%,${20 + rnd() * 14}%)`; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 - len, y - 12); g.moveTo(w / 2, y); g.lineTo(w / 2 + len, y - 12); g.stroke(); }
    g.strokeStyle = "#5a5a2e"; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
  });
  const barkCanvas = () => cv(32, 128, (g, w, h) => { g.fillStyle = "#7a6650"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(40,30,20,${.3 + rnd() * .3})`; g.fillRect(0, y, w, 2); g.fillStyle = "rgba(200,180,150,.15)"; g.fillRect(0, y + 3, w, 1); } });
  const flagCanvas = () => cv(256, 128, (g, w, h) => {
    g.fillStyle = "#00b5e2"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#ef3340"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#509e2f"; g.fillRect(0, 2 * h / 3, w, h / 3 + 1);
    g.fillStyle = "#fff"; g.beginPath(); g.arc(w * .46, h / 2, 14, 0, 2 * PI); g.fill();
    g.fillStyle = "#ef3340"; g.beginPath(); g.arc(w * .46 + 4.5, h / 2, 11.5, 0, 2 * PI); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8 - PI / 2, rr = i % 2 ? 3.2 : 7; g.lineTo(w * .46 + 20 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.fill();
  });
  const cloudCanvas = () => cv(512, 128, (g, w, h) => { // soft stratocumulus bank, warm underside
    for (let i = 0; i < 9; i++) { const x = 110 + rnd() * (w - 220), y = h * (.48 + rnd() * .1), r = 60 + rnd() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,236,214,.42)"); gr.addColorStop(.55, "rgba(250,206,176,.2)"); gr.addColorStop(1, "rgba(240,182,150,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  const glitterCanvas = () => cv(256, 256, (g, w, h) => { for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, l = 6 + rnd() * 26; g.fillStyle = `rgba(255,226,170,${.12 + rnd() * .3})`; g.fillRect(x, y, l, 1 + rnd() * 1.4); } });
  function waterNormals(S = 256) { // tileable wave height field → normal map
    const n = fbm(S, S, 32, 4), H = (x, y) => n[((y + S) % S) * S + (x + S) % S] * 1.4 + .16 * Math.sin(2 * PI * (3 * x + y) / S * 2) + .1 * Math.sin(2 * PI * (-2 * x + 5 * y) / S) + .05 * Math.sin(2 * PI * (7 * x - 3 * y) / S);
    return lin(tex(cv(S, S, (g) => { const d = g.createImageData(S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 9, dy = (H(x, y + 1) - H(x, y - 1)) * 9, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
        d.data[i] = (-dx / l * .5 + .5) * 255; d.data[i + 1] = (dy / l * .5 + .5) * 255; d.data[i + 2] = (.5 / l + .5) * 255; d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0); })));
  }

  // ---------- sky + reflections ----------
  function skyDome(sc, stops = [[0, "#1c4a97"], [.278, "#2e66b8"], [.378, "#4f88d0"], [.411, "#78a8e0"], [.439, "#a9c4e6"], [.461, "#d9d6dc"], [.483, "#fbd9b0"], [.5, "#ffc88a"], [.51, "#e8b98c"], [1, "#b88f6c"]]) {
    const t = new THREE.CanvasTexture(cv(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h);
      stops.forEach(([p, c]) => gr.addColorStop(p, c));
      g.fillStyle = gr; g.fillRect(0, 0, w, h); }));
    t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = -10; sc.add(m);
  }
  function envMap(r, stops = [[0, "#3f78c4"], [.3, "#8fb6e0"], [.46, "#ffd9a8"], [.5, "#ffb870"], [.52, "#6b5240"], [1, "#241d18"]], blobs = [[110, .46], [370, .46]]) { // sunset equirect for PMREM → warm reflections on paint, glass and sea
    const t = new THREE.CanvasTexture(cv(512, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      stops.forEach(([p, c]) => gr.addColorStop(p, c));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      blobs.forEach(([x, y]) => { const rg = g.createRadialGradient(x, h * y, 0, x, h * y, 70); rg.addColorStop(0, "rgba(255,246,220,1)"); rg.addColorStop(1, "rgba(255,200,130,0)"); g.fillStyle = rg; g.fillRect(x - 80, h * y - 80, 160, 160); });
    }));
    t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
    return new THREE.PMREMGenerator(r).fromEquirectangular(t).texture;
  }

  // ---------- geometry helpers ----------
  function boxUV(g, w, h, d, tile) { // world-scaled UVs so stone blocks keep their size on any box
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile); }
    return g;
  }
  const sbox = (w, h, d, tile = 4) => boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, tile);
  const scaleUV = (g, su, sv) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; };
  const scyl = (r0, r1, h, seg = 30, tile = 4) => scaleUV(new THREE.CylinderGeometry(r0, r1, h, seg), 2 * PI * Math.max(r0, r1) / tile, h / tile); // stone cylinder
  const extrude = (shape, depth, tile = 4) => { const g = scaleUV(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 }), 1 / tile, 1 / tile); g.translate(0, 0, -depth / 2); return g; };
  function merge(list) { // [[geometry, matrix?], …] → one non-indexed geometry
    const P = [], N = [], U = [];
    list.forEach(([g, m]) => { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); return g;
  }
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(sx, sy, sz));
  function flameGeo(W, H, lean = 1, seg = 44, rings = 64) { // flame-shaped tower: elliptic section swelling then tapering to a tip that curls sideways
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= rings; j++) { const t = j / rings, prof = Math.pow(1 - Math.pow(t, 2.2), .6) * (1 + .12 * Math.sin(PI * t)), a = W * prof, b = W * .6 * prof, cx = lean * W * .6 * Math.pow(t, 1.6);
      for (let i = 0; i <= seg; i++) { const u = i / seg, an = u * 2 * PI; pos.push(cx + Math.cos(an) * a, H * t, Math.sin(an) * b); uv.push(u * 2, t); } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const dummy = new THREE.Object3D(), dummy2 = new THREE.Object3D(); dummy2.rotation.order = "YXZ";
  function instanced(geo, mat, list, colors) { // list of [x,y,z,sx,sy,sz,rotY]
    const m = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
    list.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.scale.set(p[3] ?? 1, p[4] ?? 1, p[5] ?? 1); dummy.rotation.set(0, p[6] || 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (colors) m.setColorAt(i, c.set(colors[i % colors.length])); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; return m;
  }
  function inst(geo, mat, list, colors) { // list of [x,y,z,rx,ry,rz,sx,sy,sz] (Euler YXZ)
    const m = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
    list.forEach((p, i) => { dummy2.position.set(p[0], p[1], p[2]); dummy2.rotation.set(p[3] || 0, p[4] || 0, p[5] || 0); dummy2.scale.set(p[6] ?? 1, p[7] ?? p[6] ?? 1, p[8] ?? p[6] ?? 1); dummy2.updateMatrix(); m.setMatrixAt(i, dummy2.matrix); if (colors) m.setColorAt(i, c.set(colors[i % colors.length])); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; return m;
  }
  function palmCrown() { // 11 drooping, V-folded fronds
    const parts = [];
    for (let k = 0; k < 11; k++) { const pos = [], uv = [], idx = [], N = 8, len = 2.3 + rnd() * .9, lift = .55 + rnd() * .45;
      for (let s = 0; s <= N; s++) { const t = s / N, d = t * len, y = lift * d - .65 * d * d / len, w = .5 * Math.sin(PI * Math.min(1, t * 1.1 + .04)) + .03;
        pos.push(d, y - .18 * w, -w, d, y, 0, d, y - .18 * w, w); uv.push(0, t, .5, t, 1, t); }
      for (let s = 0; s < N; s++) { const a = s * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      parts.push([g, M(0, 0, 0, 0, k / 11 * 2 * PI + rnd() * .3, (rnd() - .35) * .6)]); }
    return merge(parts);
  }
  function yachtGeo(L, sail) { // hull side profile extruded to the beam, + cabin (+ mast)
    const s = new THREE.Shape(); s.moveTo(-L / 2, 0); s.lineTo(L * .3, 0); s.lineTo(L / 2, L * .1); s.lineTo(-L / 2, L * .085); s.lineTo(-L / 2, 0);
    const hull = new THREE.ExtrudeGeometry(s, { depth: L * .28, bevelEnabled: false }); hull.translate(0, 0, -L * .14);
    const parts = [[hull], [new THREE.BoxGeometry(L * .42, L * .07, L * .2), M(-L * .06, L * .12, 0)], [new THREE.BoxGeometry(L * .24, L * .05, L * .16), M(-L * .1, L * .18, 0)]];
    if (sail) parts.push([new THREE.CylinderGeometry(.06, .08, L * 1.1, 6), M(L * .05, L * .6, 0)], [new THREE.ConeGeometry(L * .22, L * .9, 3), M(L * .02, L * .58, 0, 0, 0, 0, .9, 1, .05)]);
    return merge(parts);
  }
  function waveRoof(Lx, D, H) { // flowing white shell, Heydar Aliyev Centre-style
    const U = 56, V = 22, pos = [], idx = [];
    for (let i = 0; i <= U; i++) { const u = i / U, hu = H * (.25 + .75 * Math.exp(-(((u - .3) / .17) ** 2)) + .5 * Math.exp(-(((u - .78) / .12) ** 2))) * Math.min(1, u * 9, (1 - u) * 9);
      for (let j = 0; j <= V; j++) { const v = j / V, s = Math.sin(PI * v); pos.push((u - .5) * Lx, hu * Math.pow(s, .5), (v - .5) * D + s * hu * .45); } }
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = i * (V + 1) + j, b = a + V + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  // ---------- the scene ----------
  function create(r, sc) {
    // --- golden-hour light
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .86;
    sc.environment = envMap(r, [[0, "#3a6cb6"], [.28, "#86aede"], [.42, "#efc6a6"], [.47, "#ffb36c"], [.5, "#ff9c50"], [.52, "#6a4c38"], [1, "#221a14"]], [[433, .41]]);
    sc.fog = new THREE.FogExp2(0xe0bc98, .0017);
    skyDome(sc, [[0, "#1d4b9c"], [.25, "#3a71bf"], [.35, "#6a9ad6"], [.41, "#a7bfdf"], [.445, "#d9c3c2"], [.468, "#f4c7a4"], [.486, "#ffc48c"], [.5, "#ffb274"], [.51, "#e0a074"], [1, "#9c7458"]]);
    sc.add(new THREE.HemisphereLight(0x8eaedc, 0x6e5240, .55));
    const sun = new THREE.DirectionalLight(0xffae66, 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 140 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);

    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track); track.updateMatrixWorld(true);
    const world = new THREE.Group(); sc.add(world);
    const add = (geo, mat, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; if (o.rx) m.rotation.x = o.rx;
      m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false; (o.parent || track).add(m); return m; };
    const plane = (w, d, mat, x, y, z) => add(new THREE.PlaneGeometry(w, d), mat, x, y, z, { rx: -PI / 2 });
    const decal = o => std({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o });
    const L = 520, X0 = -460, XC = X0 + L / 2; // track slab length / centre
    const metal = std({ color: 0x8f949c, metalness: .7, roughness: .4 }), dark = std({ color: 0x15151a, metalness: .5, roughness: .45 }), white = std({ color: 0xeeeeea, roughness: .55 });

    // --- track surface: asphalt, rubber + repairs overlay, lines, kerbs
    const asph = tex(asphaltCanvas(), L / 5, 13.2 / 5);
    plane(L, 13.2, std({ map: asph, bumpMap: asph, bumpScale: .012, roughness: .82 }), XC, 0, 0);
    plane(L, 17, std({ color: 0x55534f, roughness: .95 }), XC, -.006, 0);
    plane(L, 13.2, decal({ map: tex(wearCanvas(), L / 60, 1), roughness: .6 }), XC, .003, 0);
    [-1, 1].forEach(s => plane(L, .18, std({ color: 0xf1f1ec, roughness: .6 }), XC, .005, s * 6.5));
    const kerbMat = std({ map: tex(kerbCanvas(), 74 / 2.4, 1), roughness: .55 });
    [-1, 1].forEach(s => add(new THREE.BoxGeometry(74, .05, .9), kerbMat, -14, .02, s * 7.08));

    // --- land (promenade) – the sea shows through everywhere else
    const pav = (w, d) => std({ map: tex(stoneCanvas([34, 20]), w / 6, d / 6), roughness: .95, color: 0x6e624f });
    plane(410, 90, pav(410, 90), -215, -.012, -53);         // far side, behind the wall
    plane(72, 4.2, pav(72, 4.2), 24, -.012, -9.5);          // far side apron, where the wall opens onto the sea
    plane(L, 70, pav(L, 70), XC, -.012, 43);                // near side
    add(new THREE.BoxGeometry(72, 1.0, .7), std({ color: 0x9a8f76, roughness: .9 }), 24, -.5, -11.9);
    const qp = []; for (let x = -11; x < 60; x += 1.6) qp.push([x, .5, -11.7]);
    track.add(inst(new THREE.CylinderGeometry(.04, .05, 1, 6), dark, qp)); // promenade railing
    add(new THREE.BoxGeometry(71, .06, .08), dark, 24.5, 1, -11.7);

    // --- concrete barriers with sponsor banners, AO at their feet
    const concMat = std({ map: tex(concreteCanvas()), roughness: .85 }), banner = tex(bannerCanvas(), L / 36, 1), bannerMat = std({ map: banner, roughness: .42, envMapIntensity: .9 });
    const aoT = lin(tex(aoCanvas())), aoMat = decal({ map: aoT, color: 0xffffff, roughness: 1 });
    [-1, 1].forEach(s => { add(sbox(L, 1.05, .6, 3), concMat, XC, .525, s * 8, { cast: true });
      add(new THREE.PlaneGeometry(L, .82), bannerMat, XC, .56, s * 7.694, { ry: s > 0 ? PI : 0 });
      const ao = plane(L, .7, aoMat, XC, .002, s * 7.35); if (s > 0) ao.rotation.z = PI; });

    // --- debris fence on the far barrier: vertical panel + overhang, posts, cables
    const FL = 414, FX = -213, mt = lin(tex(meshCanvas(), FL / .16, 3.35 / .16)), mt2 = lin(tex(meshCanvas(), FL / .16, 1.06 / .16));
    const fmat = t => std({ map: t, transparent: true, alphaTest: .02, depthWrite: false, side: THREE.DoubleSide, metalness: .6, roughness: .45, color: 0xcfd3d8 });
    add(new THREE.PlaneGeometry(FL, 3.35), fmat(mt), FX, 2.72, -8).renderOrder = 3;
    add(new THREE.PlaneGeometry(FL, 1.06), fmat(mt2), FX, 4.78, -7.63, { rx: PI / 4 }).renderOrder = 3;
    const posts = [], arms = []; for (let x = -6; x > -420; x -= 4) { posts.push([x, 2.75, -8.05]); arms.push([x, 4.78, -7.66, PI / 4]); }
    const pm = inst(new THREE.CylinderGeometry(.05, .06, 3.5, 6), metal, posts), am = inst(new THREE.BoxGeometry(.06, 1.1, .06), metal, arms); pm.castShadow = am.castShadow = true; track.add(pm, am);
    [1.3, 2.9, 4.4].forEach(y => add(new THREE.BoxGeometry(FL, .03, .03), metal, FX, y, -8.02));

    // --- tyre barrier (belt-covered) in front of the far wall, marshal post, TV camera platform, street lamps
    add(new THREE.BoxGeometry(14, 1.1, .95), std({ map: tex(beltCanvas(), 14 / 4, 1), roughness: .7 }), -37, .55, -7.2, { cast: true });
    const tyres = []; for (let x = -43.6; x < -30.4; x += .66) [-7.45, -6.95].forEach(z => tyres.push([x, 1.16, z]));
    track.add(inst(new THREE.TorusGeometry(.26, .1, 6, 12).rotateX(PI / 2), std({ color: 0x1b1b1d, roughness: .9 }), tyres));
    const marshal = new THREE.Group(); marshal.position.set(-24, 0, -9.6); track.add(marshal);
    add(new THREE.BoxGeometry(1.8, 2.3, 1.4), white, 0, 1.15, 0, { parent: marshal, cast: true });
    add(new THREE.BoxGeometry(1.84, .3, 1.44), std({ color: 0xff7a00, roughness: .6 }), 0, 1.7, 0, { parent: marshal });
    add(new THREE.BoxGeometry(2.2, .12, 1.8), dark, 0, 2.36, 0, { parent: marshal, cast: true });
    add(new THREE.BoxGeometry(.9, .55, .08), new THREE.MeshBasicMaterial({ color: 0x29ff6a, toneMapped: false }), 0, 2.0, 1.62, { parent: marshal }); // light panel (green)
    const tv = new THREE.Group(); tv.position.set(-12, 0, -10.6); track.add(tv);
    const frame = []; [[-.9, -.9], [.9, -.9], [-.9, .9], [.9, .9]].forEach(([x, z]) => frame.push([new THREE.BoxGeometry(.08, 4.6, .08), M(x, 2.3, z)]));
    [1.2, 2.4, 3.6].forEach(y => [[0, -.9, 0], [0, .9, 0], [-.9, 0, PI / 2], [.9, 0, PI / 2]].forEach(([x, z, ry]) => frame.push([new THREE.BoxGeometry(1.8, .05, .05), M(x, y, z, 0, ry, .55)])));
    [[0, -1, 0], [0, 1, 0], [-1, 0, PI / 2], [1, 0, PI / 2]].forEach(([x, z, ry]) => frame.push([new THREE.BoxGeometry(2.1, .05, .05), M(x, 5.6, z, 0, ry)]));
    add(merge(frame), metal, 0, 0, 0, { parent: tv, cast: true });
    add(new THREE.BoxGeometry(2.2, .14, 2.2), std({ color: 0x6b6f75, roughness: .7 }), 0, 4.65, 0, { parent: tv, cast: true });
    add(new THREE.BoxGeometry(.45, .4, .9), dark, 0, 5.25, .1, { parent: tv }); add(new THREE.CylinderGeometry(.13, .13, .5, 10).rotateX(PI / 2), dark, 0, 5.28, .78, { parent: tv });
    add(new THREE.ConeGeometry(1.25, .5, 12), std({ color: 0x2b59c3, roughness: .7, side: THREE.DoubleSide }), 0, 6.6, 0, { parent: tv, cast: true });
    add(new THREE.CylinderGeometry(.03, .03, 1.4, 5), metal, 0, 6.0, 0, { parent: tv });
    const lampP = [], lampA = [], lampH = [];
    [-17, -31, -47, -66, -88].forEach(x => { lampP.push([x, 4.5, -9.4]); [-1, 1].forEach(s => { lampA.push([x + s * .45, 8.7, -9.4, 0, 0, -s * .5]); lampH.push([x + s * .85, 8.75, -9.4]); }); });
    const lp = inst(new THREE.CylinderGeometry(.08, .14, 9, 8), dark, lampP); lp.castShadow = true; track.add(lp);
    track.add(inst(new THREE.CylinderGeometry(.04, .04, 1.1, 6), dark, lampA));
    track.add(inst(new THREE.SphereGeometry(.24, 10, 8), std({ color: 0xfff0d0, emissive: 0xffc070, emissiveIntensity: .45, roughness: .2 }), lampH));

    // --- Old City (İçərişəhər) wall: limestone ashlar, round towers, rounded merlons, the Double Gates, grime, ivy
    const ws = stoneTex(), stoneMat = std({ map: ws.map, bumpMap: ws.bump, bumpScale: .035, roughness: .92, color: 0xe0c49a });
    const WL = 410, WX = -215, WZ = -16.3, WH = 5.2, WF = WZ + 1.2; // WF = wall front face
    add(sbox(WL, WH, 2.4), stoneMat, WX, WH / 2, WZ);
    add(sbox(WL, .32, 2.75), stoneMat, WX, WH - .2, WZ + .05); // string course under the parapet
    const ms = new THREE.Shape(); ms.moveTo(-.42, 0); ms.lineTo(.42, 0); ms.lineTo(.42, .62); ms.absarc(0, .62, .42, 0, PI, false); ms.lineTo(-.42, 0);
    const merlGeo = extrude(ms, .7), merl = [], slits = [];
    for (let x = -11; x > -418; x -= 1.8) merl.push([x, WH, WF - .4]);
    const towers = [[-19, 3.0, 8.6], [-31, 3.4, 9.8], [-60, 3.0, 8.8], [-92, 3.3, 9.6], [-126, 3.0, 8.6], [-162, 3.4, 10], [-200, 3.0, 8.4], [-240, 3.4, 9.6], [-282, 3.0, 8.6], [-326, 3.3, 9.8], [-372, 3.0, 8.8]];
    let flagTop = null;
    const grimeC = grimeCanvas(), grimeT = c => { const t = lin(tex(grimeC)); t.encoding = THREE.sRGBEncoding; return t; };
    towers.forEach(([x, rr, h], k) => { const zc = WF + .5, rt = rr * .94;
      add(scyl(rt, rr, h, 30), stoneMat, x, h / 2, zc);
      add(scyl(rt + .28, rt + .08, .55, 30), stoneMat, x, h + .27, zc);                                       // corbelled parapet
      const R = rt + .1, n = Math.round(2 * PI * R / 1.5);
      for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; merl.push([x + Math.sin(a) * R, h + .55, zc + Math.cos(a) * R, 0, a]); }
      [-.55, 0, .55].forEach(a => [.38, .68].forEach(f => { const rad = rr - (rr - rt) * f + .01; if (a || f > .5) slits.push([x + Math.sin(a) * rad, h * f, zc + Math.cos(a) * rad, 0, a]); }));
      const gm = add(new THREE.CylinderGeometry(rt + .015, rr + .015, h, 30, 1, true), decal({ map: grimeT(), roughness: 1, color: 0xffffff }), x, h / 2, zc, { recv: false });
      gm.material.map.repeat.set(2 * PI * rr / 60 * 1.0, 1); gm.renderOrder = 1;
      if (k === 1) flagTop = new THREE.Vector3(x, h + .55, zc);
    });
    // Double Gates: two pointed arches in a projecting gatehouse
    const gx = -45, gw = 9, gh = 6.8, gd = 1.6, gs = new THREE.Shape();
    gs.moveTo(-gw / 2, -.3); gs.lineTo(gw / 2, -.3); gs.lineTo(gw / 2, gh); gs.lineTo(-gw / 2, gh); gs.lineTo(-gw / 2, -.3);
    [-2.1, 2.1].forEach(cx => { const a = 2.5, hs = 2.3, p = new THREE.Path(); p.moveTo(cx - a / 2, 0); p.lineTo(cx - a / 2, hs); p.absarc(cx + a / 2, hs, a, PI, PI * 2 / 3, true); p.absarc(cx - a / 2, hs, a, PI / 3, 0, true); p.lineTo(cx + a / 2, 0); p.lineTo(cx - a / 2, 0); gs.holes.push(p); });
    add(extrude(gs, gd), stoneMat, gx, 0, WF + gd / 2 - .2);
    add(new THREE.PlaneGeometry(8, 4.8), std({ color: 0x1a130c, roughness: 1 }), gx, 2.4, WF + .02);
    for (let x = gx - 4; x <= gx + 4.01; x += 1.6) merl.push([x, gh, WF + gd - .6]);
    add(sbox(gw + .4, .3, gd + .3), stoneMat, gx, gh - .1, WF + gd / 2 - .2);
    track.add(inst(merlGeo, stoneMat, merl));
    track.add(inst(new THREE.BoxGeometry(.16, 1.1, .12), std({ color: 0x1e1610, roughness: 1 }), slits));
    const wg = add(new THREE.PlaneGeometry(WL, WH), decal({ map: grimeT(), roughness: 1 }), WX, WH / 2, WF + .015, { recv: false }); wg.material.map.repeat.set(WL / 60, 1); wg.renderOrder = 1;
    plane(WL, 1.6, aoMat, WX, -.004, WF + .8);
    const ivyT = tex(ivyCanvas()), ivy = [];
    for (let i = 0; i < 30; i++) { const x = -12 - rnd() * 330, up = rnd() < .45, h = 1.2 + rnd() * 2.2, w = h * .5 * (.8 + rnd() * .6);
      if (towers.some(t => Math.abs(t[0] - x) < t[1] + w / 2) || Math.abs(x - gx) < gw / 2 + w / 2) continue;
      ivy.push([x, up ? h / 2 : WH - h / 2 - .1, WF + .03, 0, 0, up ? PI : 0, w, h, 1]); }
    const ivyM = inst(new THREE.PlaneGeometry(1, 1), std({ map: ivyT, alphaTest: .5, roughness: .85, side: THREE.DoubleSide }), ivy); ivyM.renderOrder = 2; track.add(ivyM);

    // --- Maiden Tower (Qız Qalası): battered cylinder + the buttress fin, string courses, parapet, slit windows
    const mst = stoneTex([34, 16, 60]), maidMat = std({ map: mst.map, bumpMap: mst.bump, bumpScale: .035, roughness: .93, color: 0xd6c4a4 });
    const mx = -40, mz = -62, mr = 4.4, mh = 15, mrt = mr * .93, mtw = new THREE.Group(); mtw.position.set(mx, 0, mz); track.add(mtw);
    add(scyl(mrt, mr, mh, 44), maidMat, 0, mh / 2, 0, { parent: mtw });
    add(sbox(2.6, mh - .7, 3.2), maidMat, mr + .55, (mh - .7) / 2, 0, { parent: mtw });
    add(scyl(1.6, 1.68, mh - .7, 20), maidMat, mr + 1.85, (mh - .7) / 2, 0, { parent: mtw });
    [4.2, 8.6].forEach(y => add(scyl(mr - (mr - mrt) * y / mh + .1, mr - (mr - mrt) * y / mh + .12, .28, 44), maidMat, 0, y, 0, { parent: mtw }));
    add(scyl(mrt + .12, mrt + .05, .9, 44), std({ map: mst.map, roughness: .9, color: 0xeadbbd }), 0, mh + .4, 0, { parent: mtw });
    const mw = []; for (let i = 0; i < 16; i++) { const a = -.4 + rnd() * 2.6, y = 2 + rnd() * (mh - 4), rad = mr - (mr - mrt) * y / mh + .01; if (Math.abs(a - PI / 2) < .35) continue; mw.push([Math.sin(a) * rad, y, Math.cos(a) * rad, 0, a, 0, 1, .6 + rnd() * .5]); }
    mtw.add(inst(new THREE.BoxGeometry(.22, 1.2, .14), std({ color: 0x1e1610, roughness: 1 }), mw));
    // Old City roofs + a minaret peeking over the wall
    const [ow, owE] = windowTex("#e6d2ae"), oc = [];
    for (let i = 0; i < 70; i++) { const x = -38 - rnd() * 370, z = -21 - rnd() * 70; if (Math.hypot(x - mx, z - mz) < 8) continue; oc.push([x, 0, z, 5 + rnd() * 9, 3.5 + rnd() * 5.5, 5 + rnd() * 9, rnd() * .3]); }
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
    track.add(instanced(bGeo, std({ map: ow, emissiveMap: owE, emissive: 0xffb860, emissiveIntensity: .35, roughness: .92 }), oc, ["#efdcb8", "#e3cba2", "#f2e6cc", "#d8c09a"]));
    add(scyl(.7, .85, 15, 14), stoneMat, -64, 7.5, -36); add(scyl(1.15, .9, .5, 14), stoneMat, -64, 12, -36); add(new THREE.ConeGeometry(.75, 1.8, 14), std({ color: 0x9b8a6c, roughness: .8 }), -64, 15.9, -36);

    // --- trees between barrier and wall, palms on the boulevard
    const prof = [[.001, 0], [.8, .04], [.95, .34], [.72, .74], [.001, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const trees = []; for (let x = -11; x > -260; x -= 7 + rnd() * 9) { const h = 4 + rnd() * 3.2; trees.push([x, 0, -11 - rnd() * 2.4, .85 + rnd() * .3, h, .85 + rnd() * .3]); }
    const treeMesh = instanced(new THREE.LatheGeometry(prof, 10), std({ roughness: .95, envMapIntensity: .3 }), trees, ["#0f230e", "#163019", "#0d1f0c", "#1b3618"]); treeMesh.castShadow = true; track.add(treeMesh);
    const palms = [[12, -10.5, 6.6, .06], [22, -10.3, 5.8, -.05], [36, -10.5, 6.4, .07], [50, -10.3, 6, -.06]];
    const trunks = inst(new THREE.CylinderGeometry(.15, .24, 1, 8).translate(0, .5, 0), std({ map: tex(barkCanvas(), 1, 3), roughness: .95 }), palms.map(([x, z, h, l]) => [x, 0, z, 0, 0, l, 1, h, 1]));
    const crowns = inst(palmCrown(), std({ map: tex(leafCanvas()), alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), palms.map(([x, z, h, l], i) => [x - h * Math.sin(l), h * Math.cos(l), z, 0, i * 1.3, 0]));
    trunks.castShadow = crowns.castShadow = true; track.add(trunks, crowns);

    // --- backdrop in world space: hills, skyline, Flame Towers, TV tower, wave building, sea, boats, clouds
    const hillMat = c => std({ color: c, roughness: 1 });
    [[95, -318, 230, 16, 70, 0x5f5a42], [-150, -600, 900, 46, 180, 0x7a6c55], [560, -560, 500, 34, 160, 0x7d705a]].forEach(([x, z, rx, h, rz, c]) => { const m = add(new THREE.SphereGeometry(1, 40, 16), hillMat(c), x, -.3, z, { parent: world, recv: false }); m.scale.set(rx, h, rz); });
    const hillH = (x, z) => 16 * Math.sqrt(Math.max(0, 1 - ((x - 95) / 230) ** 2 - ((z + 318) / 70) ** 2));
    const bl = [], tw = [];
    for (let i = 0; i < 320; i++) { const x = -520 + rnd() * 1000, z = -250 - rnd() * 130, w = 10 + rnd() * 18, d = 10 + rnd() * 20, h = 6 + rnd() * (x > 50 && x < 140 ? 8 : 18);
      bl.push([x, hillH(x, z) - .5, z, w, h, d]); }
    for (let i = 0; i < 26; i++) { const x = (rnd() < .5 ? -480 + rnd() * 380 : 160 + rnd() * 300), z = -330 - rnd() * 90; tw.push([x, -.5, z, 14 + rnd() * 10, 34 + rnd() * 50, 14 + rnd() * 10]); }
    const [wt, wtE] = windowTex();
    world.add(instanced(bGeo, std({ map: wt, emissiveMap: wtE, emissive: 0xffb860, emissiveIntensity: .5, roughness: .9 }), bl, ["#efe2c8", "#d8c29c", "#f4efe6", "#c8ccd4", "#e1c7b0", "#e8d9bd"]));
    const glass = std({ map: tex(glassCanvas()), metalness: .88, roughness: .12, envMapIntensity: 1.5 });
    world.add(instanced(bGeo, glass, tw, ["#cfe0ea", "#b8c8d6", "#e0e4e8"]));
    // ---- Flame Towers (Alov Qüllələri): glass + LED skin showing the flag of Azerbaijan ----------------------------------
    // The flag is projected onto the facades in world X/Y (both cameras look roughly along −Z), so it is never mirrored (the
    // crescent opens to the right) and keeps its 1:2 proportion whatever the flame curvature. Flag height = 70% of the
    // reference tower; ClampToEdge wrapping carries the blue stripe up to the tips and the green one down to the hill.
    // Animation is uniforms/colour only (no canvas redraws): a slow per-tower brightness pulse + a soft light band rising up.
    const FT = [[74, -300, 50, 7.4, .9], [97, -314, 66, 9.2, .2], [121, -298, 46, 7.0, -.9]].map(([x, z, H, W, lean]) => ({ x, z, H, W, lean, y: hillH(x, z) - .5, g: flameGeo(W, H, lean) }));
    const flagT = tex(flagLEDCanvas()); flagT.wrapS = flagT.wrapT = THREE.ClampToEdgeWrapping;
    const sweep = { value: 0 }, flagMats = [], mid = FT[1], ftY0 = Math.min(...FT.map(t => t.y)), ftH = Math.max(...FT.map(t => t.y + t.H)) - ftY0;
    const ledMat = () => { const m = new THREE.MeshBasicMaterial({ map: flagT, transparent: true, opacity: FLAG_STRENGTH, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      m.onBeforeCompile = sh => { sh.uniforms.uSweep = sweep; sh.uniforms.uAmp = { value: FLAG_SWEEP };
        sh.vertexShader = "varying float vWY;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vWY = (modelMatrix * vec4(transformed, 1.0)).y;");
        sh.fragmentShader = "uniform float uSweep, uAmp;\nvarying float vWY;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb *= 1.0 + uAmp * exp(-pow((vWY - uSweep) / 9.0, 2.0));"); };
      flagMats.push(m); return m; };
    const midX = (t, k) => t.x + t.lean * t.W * .6 * Math.pow(k, 1.6);   // tower centre line at height share k (matches flameGeo)
    const planarUV = (t, x0, y0, hf) => { const g = t.g.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = (t.x + p.getX(i) - x0) / (2 * hf); uv[i * 2 + 1] = (t.y + p.getY(i) - y0) / hf; }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; };
    FT.forEach(t => { const ref = FLAG_MODE === "perTower" ? t : mid, hf = ref.H * .7, y0 = (FLAG_MODE === "perTower" ? t.y : ftY0) + ref.H * .06, x0 = midX(ref, .41) - hf; // emblem centred on the (middle) tower
      add(t.g, glass, t.x, t.y, t.z, { parent: world, recv: false });
      const o = add(planarUV(t, x0, y0, hf), ledMat(), t.x, t.y, t.z, { parent: world, recv: false }); o.scale.setScalar(1.006); o.renderOrder = 4; });
    const glowT = new THREE.CanvasTexture(cv(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,236,214,1)"); gr.addColorStop(.45, "rgba(255,196,156,.35)"); gr.addColorStop(1, "rgba(255,170,130,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
    glowT.encoding = THREE.sRGBEncoding;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffd8b4, transparent: true, opacity: FLAG_GLOW, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.position.set(midX(mid, .41), mid.y + mid.H * .45, mid.z - 30); glow.scale.set(130, 100, 1); world.add(glow); // behind the towers: shows only around them
    // Heydar Aliyev Centre-style wave on the far shore
    add(waveRoof(46, 22, 15), std({ color: 0xf4f1ea, roughness: .28, metalness: .05, side: THREE.DoubleSide }), 62, -.6, -215, { parent: world, ry: .25, recv: false });
    // TV tower
    const tvx = 162, tvz = -352, tvy = hillH(tvx, tvz) - .5, conc = std({ color: 0xe9ddc9, roughness: .8 });
    add(new THREE.CylinderGeometry(.9, 1.8, 54, 16), conc, tvx, tvy + 27, tvz, { parent: world });
    [[36, 3.4, 2.4, 2.4], [38.4, 2.9, 3.1, 1.4], [42, 1.4, 1.4, 1]].forEach(([y, a, b, h]) => add(new THREE.CylinderGeometry(a, b, h, 24), conc, tvx, tvy + y, tvz, { parent: world }));
    add(new THREE.CylinderGeometry(.08, .4, 16, 8), std({ color: 0xcfd2d6, metalness: .6, roughness: .4 }), tvx, tvy + 62, tvz, { parent: world });
    add(new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }), tvx, tvy + 70.2, tvz, { parent: world });

    // sea: low-roughness surface with scrolling wave normals + sun glitter
    const wn = waterNormals(); wn.repeat.set(320, 320);
    add(new THREE.PlaneGeometry(4000, 4000), std({ color: 0x0e4a6a, roughness: .12, metalness: .1, normalMap: wn, normalScale: new THREE.Vector2(.45, .45), envMapIntensity: 1.15 }), 0, -.9, 0, { parent: world, rx: -PI / 2, recv: false });
    const gt = lin(tex(glitterCanvas(), 60, 60));
    add(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false }), 0, -.85, 0, { parent: world, rx: -PI / 2, recv: false });
    const hullMat = std({ color: 0xf6f5f1, roughness: .35 }), boats = [[22, -78, 16, 0, .4], [46, -128, 22, 0, -.3], [70, -172, 14, 1, .9], [32, -196, 12, 1, .2], [140, -236, 60, 0, .05]].map(([x, z, Ln, sail, ry], i) => {
      const b = add(yachtGeo(Ln, sail), i === 4 ? std({ color: 0x8a3a2e, roughness: .6 }) : hullMat, x, -.9, z, { parent: world, ry, recv: false }); b.userData.ph = i * 1.7; return b; });
    // clouds
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloudCanvas()), transparent: true, opacity: .85, depthWrite: false, fog: false, toneMapped: false });
    cmat.map.encoding = THREE.sRGBEncoding;
    const clouds = [[-420, 170, -900, 560], [-120, 250, -900, 640], [220, 150, -880, 480], [520, 215, -860, 600], [-640, 120, -800, 440], [10, 330, -950, 740], [300, 90, -820, 380]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .22, 1); world.add(sp); return sp; });

    // Azerbaijan flag on the second tower
    const flagGeo = new THREE.PlaneGeometry(2.6, 1.3, 20, 6); flagGeo.translate(1.3, 0, 0); flagGeo.rotateY(PI / 2); // faces +X, extends toward −Z
    const flagBase = flagGeo.attributes.position.array.slice(), ft = tex(flagCanvas()); ft.wrapS = ft.wrapT = THREE.ClampToEdgeWrapping;
    const flag = new THREE.Mesh(flagGeo, std({ map: ft, side: THREE.DoubleSide, roughness: .8 }));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 3.6, 8), std({ color: 0xcfd2d6, metalness: .7, roughness: .3 }));
    pole.position.set(flagTop.x, flagTop.y + 1.8, flagTop.z); flag.position.set(flagTop.x, flagTop.y + 3.0, flagTop.z); track.add(pole, flag);

    const wp = new THREE.Vector3();
    function update(now, car) {
      const t = now * .001, p = flagGeo.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = flagBase[i * 3 + 2] * -1 / 2.6; // 0 at the pole → 1 at the free edge (after rotateY: z = −u)
        p.setX(i, flagBase[i * 3] + Math.sin(k * 7 - t * 4.2) * .17 * k); p.setY(i, flagBase[i * 3 + 1] + Math.sin(k * 5 - t * 3) * .04 * k); }
      p.needsUpdate = true; flagGeo.computeVertexNormals();
      clouds.forEach((c, i) => { c.position.x += .05 * (1 + i * .1); if (c.position.x > 800) c.position.x = -800; });
      gt.offset.set((t * .004) % 1, (t * .0015) % 1); wn.offset.set((t * .0035) % 1, (t * .006) % 1);
      flagMats.forEach((m, i) => m.color.setScalar(FLAG_BRIGHT * (1 + FLAG_PULSE * Math.sin(t * .6 + i * .9)))); // LED breathing, tower by tower
      sweep.value = ftY0 - 20 + (t * 3.5) % (ftH + 40); glow.material.opacity = FLAG_GLOW * (1 + FLAG_PULSE * Math.sin(t * .6 + .9));
      boats.forEach(b => { b.position.y = -.9 + Math.sin(t * 1.1 + b.userData.ph) * .06; b.rotation.z = Math.sin(t * .8 + b.userData.ph) * .015; });
      if (car) { car.getWorldPosition(wp); sun.target.position.copy(wp); sun.position.copy(wp).addScaledVector(SUN, 70); }
    }
    const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); /* studio rim light would tint the road */ o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
    const makeRival = team => { const key = team === TEAMS.redbull ? "ferrari" : "redbull", c = dress(Car3D.build(TEAMS[key])); c.position.set(-8.5, 0, -1.2); track.add(c); return c; };
    update(0, null);
    return { track, update, dress, makeRival };
  }

  return { active, create, bg: "#e2b88e", util: { cv, tex, std, instanced, boxUV, sbox, rnd: () => rnd(), skyDome, envMap } };
})();
