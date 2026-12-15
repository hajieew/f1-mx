// MapFX – shared "light polish" layer for the non-Baku map scenes (Three.js r128, global THREE, no modules, no assets).
// Load after js/baku3d.js and before the map files. Every texture is painted once on a small canvas (≤ 512 px) and cached;
// every helper adds at most one or two draw calls (InstancedMesh, merged geometry, Points or a sprite), nothing allocates per frame.
//
//   MapFX.asphalt(base)        512×256 asphalt: aggregate, tone blotches, repair patches, sealed cracks, oil drops (tile = 20 m)
//   MapFX.kerb(c1, c2)         worn kerb: bevel shading, block joints, paint chips, rubber smears (same layout as the old 128×32)
//   MapFX.rubberMat()          soft racing-line overlay (two tyre tracks inside a wide rubbered band), replaces the hard 14% box
//   MapFX.patch(canvas, o)     paints soft two-tone, seamlessly tiling patches into an existing ground canvas
//   MapFX.sky(sc, stops, o)    dithered sky dome (no banding) + warm horizon band; tints the fog toward the horizon colour
//   MapFX.enhance(cfg)         per-scene extras: light balance, horizon glow, layered clouds, barrier detail (contact shadow,
//                              grime, fictional sponsor boards, tyre bundles, marshal posts), instanced crowd, props, night lamp
//                              halos + light pools, water glitter. Returns { update(now) } – call it from the map's update().
//
// Quality: one switch below. LOW halves instance counts, uses 1024 shadows, one extra cloud and no horizon glow.
const MAPFX_QUALITY = "MEDIUM"; // "LOW" | "MEDIUM" | "HIGH"
const MapFX = (() => {
  const PI = Math.PI;
  const PRESETS = { LOW: { shadow: 1024, inst: .5, clouds: 1, crowd: .45, glow: false }, MEDIUM: { shadow: 2048, inst: 1, clouds: 3, crowd: 1, glow: true }, HIGH: { shadow: 4096, inst: 1.4, clouds: 4, crowd: 1.25, glow: true } };
  const Q = PRESETS[String((typeof window !== "undefined" && window.MAPFX_QUALITY) || MAPFX_QUALITY).toUpperCase()] || PRESETS.MEDIUM;
  let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;          // own generator: map layouts that use Baku's rnd() stay unchanged
  const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483646; return h + 1; };
  const cache = {}, memo = (k, f) => cache[k] || (seed = hash(k), cache[k] = f());       // canvases are shared by every map / renderer
  const cv = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c; };
  const ctex = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; if (srgb) t.encoding = THREE.sRGBEncoding; return t; };
  const wrap = (w, h, x, y, r, fn) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const px = x + i * w, py = y + j * h; if (px > -r && px < w + r && py > -r && py < h + r) fn(px, py); } }; // tileable stamp
  const blob = (g, x, y, r, rgb, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color(), wp = new THREE.Vector3();
  function inst(geo, mat, list, cols) { // list: [x, y, z, sx, sy, sz, rotY]; cols: one colour per instance (optional)
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length;
    list.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.scale.set(p[3], p[4], p[5]); dummy.rotation.set(0, p[6] || 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (cols) m.setColorAt(i, tmpC.set(cols[i])); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; return m;
  }
  const pick = a => a[rnd() * a.length | 0];

  // ---------- track surface ----------
  const asphalt = (base = "#47484d", lo = 60) => memo("asph" + base + lo, () => cv(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { const x = rnd() * w, y = rnd() * h, r = 24 + rnd() * 70, dark = rnd() < .55; wrap(w, h, x, y, r, (px, py) => blob(g, px, py, r, dark ? "18,18,22" : "150,150,156", dark ? .11 : .06)); }
    for (let i = 0; i < 11000; i++) { const v = lo + rnd() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},${.14 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
    for (let i = 0; i < 1600; i++) { g.fillStyle = rnd() < .5 ? `rgba(8,8,10,${.1 + rnd() * .2})` : `rgba(185,185,188,${.08 + rnd() * .14})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
    for (let i = 0; i < 3; i++) { const pw = 34 + rnd() * 80, ph = 16 + rnd() * 34, x = rnd() * w, y = rnd() * h;                    // repair patches
      wrap(w, h, x, y, pw + ph, (px, py) => { g.fillStyle = "rgba(24,24,28,.2)"; g.fillRect(px, py, pw, ph); g.strokeStyle = "rgba(12,12,14,.3)"; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, pw, ph); }); }
    g.lineCap = g.lineJoin = "round";
    for (let i = 0; i < 8; i++) { let x = rnd() * w, y = rnd() * h, a = rnd() * 2 * PI; const pts = [[x, y]], lw = .6 + rnd() * .6;   // sealed cracks
      for (let k = 0; k < 10; k++) { a += (rnd() - .5) * 1.3; x += Math.cos(a) * 8; y += Math.sin(a) * 8; pts.push([x, y]); }
      wrap(w, h, pts[0][0], pts[0][1], 100, (px, py) => { const ox = px - pts[0][0], oy = py - pts[0][1]; g.strokeStyle = "rgba(14,14,16,.24)"; g.lineWidth = lw; g.beginPath(); pts.forEach(([qx, qy], j) => j ? g.lineTo(qx + ox, qy + oy) : g.moveTo(qx + ox, qy + oy)); g.stroke(); }); }
    for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, r = 1.5 + rnd() * 4.5; wrap(w, h, x, y, r, (px, py) => blob(g, px, py, r, "6,6,8", .14 + rnd() * .16)); } // oil / rubber drops
  }));
  const kerb = (c1 = "#d3151b", c2 = "#f4f4f2") => memo("kerb" + c1 + c2, () => cv(256, 64, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w / 2, h); g.fillStyle = c2; g.fillRect(w / 2, 0, w / 2, h);
    const gr = g.createLinearGradient(0, 0, 0, h); [[0, ".26"], [.2, "0"], [.5, "0"], [.8, "0"], [1, ".26"]].forEach(([p, a]) => gr.addColorStop(p, `rgba(0,0,0,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const hl = g.createLinearGradient(0, h * .3, 0, h * .6); hl.addColorStop(0, "rgba(255,255,255,0)"); hl.addColorStop(.5, "rgba(255,255,255,.09)"); hl.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = hl; g.fillRect(0, h * .3, w, h * .3);
    g.fillStyle = "rgba(0,0,0,.32)"; g.fillRect(0, 0, 2, h); g.fillRect(w / 2 - 1, 0, 2, h);                                     // block joints
    for (let i = 0; i < 1000; i++) { g.fillStyle = rnd() < .62 ? `rgba(70,66,64,${.06 + rnd() * .18})` : `rgba(255,255,255,${.04 + rnd() * .09})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let i = 0; i < 30; i++) { const y = rnd() < .5 ? rnd() * h * .28 : h - rnd() * h * .28; g.fillStyle = `rgba(18,18,20,${.08 + rnd() * .16})`; g.fillRect(rnd() * w, y, 10 + rnd() * 34, 1 + rnd() * 3); } // rubber smears
    for (let i = 0; i < 8; i++) blob(g, rnd() * w, rnd() * h, 6 + rnd() * 12, "120,104,84", .12);                                  // dust
  }));
  const profile = () => memo("profile", () => cv(4, 128, (g, w, h) => { const d = g.createImageData(w, h);                          // alpha: plateau in the middle, soft falloff to both edges
    for (let y = 0; y < h; y++) { const e = Math.max(0, Math.abs(y / (h - 1) - .5) - .1), a = Math.exp(-((e / .17) ** 2)) * 255 | 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = a; d.data[i + 3] = 255; } }
    g.putImageData(d, 0, 0); }));
  const rubberMat = (op = .3) => { const c = memo("rubber", () => cv(4, 128, (g, w, h) => { const d = g.createImageData(w, h);
      for (let y = 0; y < h; y++) { const v = y / (h - 1) * 2 - 1, k = .62 * Math.exp(-v * v * 3.4) + .38 * (Math.exp(-(((v - .27) / .1) ** 2)) + Math.exp(-(((v + .27) / .1) ** 2))), a = Math.min(255, k * 255) | 0;
        for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = a; d.data[i + 3] = 255; } }
      g.putImageData(d, 0, 0); }));
    return new THREE.MeshBasicMaterial({ color: 0x050506, alphaMap: new THREE.CanvasTexture(c), transparent: true, opacity: op, depthWrite: false });
  };
  function patch(c, o = {}) { // soft two-tone patches, tileable; o: { dark: "r,g,b", light: "r,g,b", a, n }
    const g = c.getContext("2d"), w = c.width, h = c.height, n = o.n || 14;
    for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = w * (.08 + rnd() * .17), a = (o.a || .13) * (.5 + rnd() * .5), rgb = i % 2 ? (o.light || "196,186,120") : (o.dark || "36,56,22");
      wrap(w, h, x, y, r, (px, py) => blob(g, px, py, r, rgb, a)); }
    return c;
  }

  // ---------- sky, fog, light ----------
  function sky(sc, stops, o = {}) { // dithered gradient (kills 8-bit banding) + warm horizon band; o: { warm: "r,g,b", k, fog }
    const c = cv(32, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, col]) => gr.addColorStop(p, col)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (o.warm) { const b = g.createLinearGradient(0, h * .37, 0, h * .515); b.addColorStop(0, `rgba(${o.warm},0)`); b.addColorStop(.78, `rgba(${o.warm},${o.k || .2})`); b.addColorStop(1, `rgba(${o.warm},0)`); g.fillStyle = b; g.fillRect(0, h * .37, w, h * .145); }
      const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - .5) * 3.2; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0); });
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = -10; sc.add(m);
    if (sc.fog && o.fog !== 0) { // aerial perspective: shift the fog hue toward the horizon colour, keep its brightness
      const p = c.getContext("2d").getImageData(16, 254, 1, 1).data, hz = new THREE.Color(p[0] / 255, p[1] / 255, p[2] / 255), f = sc.fog.color, lum = x => .3 * x.r + .59 * x.g + .11 * x.b;
      hz.multiplyScalar(lum(f) / Math.max(.01, lum(hz))); f.lerp(hz, o.fog || .45);
    }
    return m;
  }
  function light(sc, sun, o = {}) {
    sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    const hemi = sc.children.find(c => c.isHemisphereLight);
    if (hemi) { hemi.intensity *= o.hemi || .92; if (o.bounce) hemi.groundColor.lerp(tmpC.set(o.bounce), .45); }
    sun.intensity *= o.sun || 1.05; sun.color.lerp(tmpC.set(o.sunCol || 0xffe0b6), o.warm === undefined ? .15 : o.warm);
  }
  function horizonGlow(world, o = {}) { // soft additive haze just above the horizon (warm by day, city glow at night)
    const c = memo("hglow", () => cv(128, 128, g => blob(g, 64, 64, 64, "255,255,255", 1)));
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: o.col || 0xffd6a8, transparent: true, opacity: o.a || .16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    s.position.set(o.x === undefined ? -150 : o.x, o.y || 50, -1450); s.scale.set(o.w || 2800, o.h || 420, 1); world.add(s); return s;
  }
  const cloudCanvas = tint => memo("cloud" + tint, () => cv(256, 160, (g, w, h) => {
    for (let i = 0; i < 18; i++) { const x = 44 + rnd() * 168, s = Math.sin((x - 44) / 168 * PI), y = 88 + (rnd() - .5) * 24 - s * 18, r = 18 + rnd() * 26 * (.4 + .6 * s);
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${tint},.5)`); gr.addColorStop(.6, `rgba(${tint},.2)`); gr.addColorStop(1, `rgba(${tint},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.globalCompositeOperation = "source-atop"; const sh = g.createLinearGradient(0, 60, 0, 130); sh.addColorStop(0, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(110,120,140,.3)"); g.fillStyle = sh; g.fillRect(0, 0, w, h); // shaded underside
    g.globalCompositeOperation = "destination-in"; const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#000"); f.addColorStop(.7, "#000"); f.addColorStop(.94, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, w, h); // flat base
  }));
  function clouds(parent, o = {}) { // extra cloud layers at different depths, time-based drift (parallax); o: { tint, a, n, layers, speed }
    const t = new THREE.CanvasTexture(cloudCanvas(o.tint || "255,255,255")); t.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: t, transparent: true, opacity: o.a || .6, depthWrite: false, fog: false, toneMapped: false });
    const L = (o.layers || [[-420, 150, -1080, 560, 1.8], [260, 220, -1220, 700, 1.2], [-60, 118, -960, 440, 2.3], [640, 270, -1320, 760, .9]]).slice(0, o.layers ? 99 : Q.clouds);
    const sp = L.map(([x, y, z, s]) => { const c = new THREE.Sprite(mat); c.position.set(x, y, z); c.scale.set(s, s * .34, 1); parent.add(c); return c; });
    const span = o.span || 2800, k = o.speed || 4;
    return tt => { for (let i = 0; i < sp.length; i++) { const x = L[i][0] + tt * L[i][4] * k; sp[i].position.x = ((x + span / 2) % span + span) % span - span / 2; } };
  }
  function glitter(parent, o) { // additive sun glints on water, scrolled slowly
    const c = memo("glitter", () => cv(256, 256, (g, w, h) => { for (let i = 0; i < 280; i++) { g.fillStyle = `rgba(255,255,255,${.1 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 24, 1 + rnd() * 1.3); } }));
    const t = ctex(c, o.w / 70, o.d / 70, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d), new THREE.MeshBasicMaterial({ map: t, color: o.col || 0xffffff, transparent: true, opacity: o.a || .14, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -PI / 2; m.position.set(o.x || 0, o.y, o.z || 0); parent.add(m);
    return tt => { t.offset.set((tt * .004) % 1, (tt * .0016) % 1); };
  }

  // ---------- trackside detail ----------
  const BRANDS = [["VELTRANO", "#1d2433", "#f4f4f2"], ["AXIOMA FUEL", "#f4f4f2", "#1f3f8a"], ["KESTRAL AIR", "#253a5e", "#e9eef4"], ["ORBELLE", "#2b2b2f", "#e8c25a"],
    ["LUMIVA", "#f2f2ee", "#c0392b"], ["NORDVIK", "#16443a", "#f4f4f2"], ["ZEPHRA", "#3a3f48", "#9fd3ff"], ["TORVANE TYRES", "#111214", "#f2c230"]]; // invented names only
  const boards = () => memo("boards", () => cv(512, 256, (g, w, h) => { BRANDS.forEach(([n, bg, fg], i) => { const y = i * 32;
    g.fillStyle = bg; g.fillRect(0, y, w, 32); g.fillStyle = fg; g.font = "bold 21px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, w / 2, y + 17);
    g.fillRect(14, y + 13, 18, 6); g.fillRect(w - 32, y + 13, 18, 6); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, y + 30, w, 2); }); }));
  const tyreCanvas = belt => memo("tyre" + belt, () => cv(64, 64, (g, w, h) => { g.fillStyle = "#151517"; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) { const y = k * 16; g.fillStyle = "#26272a"; g.fillRect(0, y + 3, w, 10); g.fillStyle = "#0a0a0b"; g.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 4) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, y + 4, 2, 8); } }
    g.fillStyle = belt; g.fillRect(0, 29, w, 7); }));
  const marshalCanvas = () => memo("marshal", () => cv(64, 64, (g, w, h) => { g.fillStyle = "#f2f2ee"; g.fillRect(0, 0, w, h); g.fillStyle = "#ee7a1a"; g.fillRect(0, 40, w, 24);
    g.fillStyle = "#2a3440"; g.fillRect(10, 12, 44, 18); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(12, 14, 14, 4); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, 38, w, 2); }));
  function barrier(track, o) { // o: { z (far barrier centre, <0), zn (near), d, h, y0, L, XC, banners, tyres: [x…] | false, belt, marshals: [x…] | false, ao }
    const L = o.L || 520, XC = o.XC === undefined ? -200 : o.XC, d = o.d || .55, h = o.h || 1, y0 = o.y0 || 0, front = o.z + d / 2, x0 = XC - L / 2, x1 = XC + L / 2;
    // contact shadow on the ground along both barriers + grime at the foot of the far barrier: one mesh, one alpha profile
    const P = [], U = [], I = [], quad = (a, b, c, e, va, vb) => { const n = P.length / 3; P.push(...a, ...b, ...c, ...e); U.push(0, va, 1, va, 1, vb, 0, vb); I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    [o.z, o.zn].forEach(z => { if (z === undefined) return; const r = d / 2 + 1.1; quad([x0, .007, z + r], [x1, .007, z + r], [x1, .007, z - r], [x0, .007, z - r], 0, 1); });
    quad([x0, y0, front + .005], [x1, y0, front + .005], [x1, y0 + .5 * h, front + .005], [x0, y0 + .5 * h, front + .005], .5, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    track.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x15120e, alphaMap: new THREE.CanvasTexture(profile()), transparent: true, opacity: o.ao || .4, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })));
    if (o.banners !== false) { // fictional sponsor boards on the far barrier face (one merged mesh); kept off the zone right behind the car
      const BP = [], BU = [], BI = [], bl = o.boardLen || 7.5, by0 = y0 + h * .14, by1 = y0 + h * .86, z = front + .012; let k = (o.seedBoard || 0);
      for (let x = (o.bx1 === undefined ? 44 : o.bx1); x > (o.bx0 || -300); x -= bl + 10 + (k % 3) * 6) { if (x > -26 && x - bl < 6) continue; const r = k++ % 8, v0 = 1 - (r + 1) / 8 + .004, v1 = 1 - r / 8 - .01, n = BP.length / 3;
        BP.push(x - bl, by0, z, x, by0, z, x, by1, z, x - bl, by1, z); BU.push(0, v0, 1, v0, 1, v1, 0, v1); BI.push(n, n + 1, n + 2, n, n + 2, n + 3); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(BP, 3)); bg.setAttribute("uv", new THREE.Float32BufferAttribute(BU, 2)); bg.setIndex(BI); bg.computeVertexNormals();
      const bm = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ map: ctex(boards()), roughness: .65, polygonOffset: true, polygonOffsetFactor: -1 })); bm.receiveShadow = true; track.add(bm);
    }
    if (o.tyres !== false) { // tyre bundles in front of the far barrier (belted stacks of four)
      const list = []; (o.tyres || [-46, -152, -268]).forEach(x => { for (let i = 0; i < 9; i++) list.push([x - i * .64, y0, front + .36 + (i % 2) * .05, 1, 1, 1, i]); });
      const tg = new THREE.CylinderGeometry(.31, .31, 1.02, 12, 1); tg.translate(0, .51, 0);
      const tm = inst(tg, new THREE.MeshStandardMaterial({ map: ctex(tyreCanvas(o.belt || "#d3151b"), 3, 1), roughness: .95 }), list); tm.castShadow = true; track.add(tm);
    }
    if (o.marshals !== false) { // marshal posts behind the barrier
      const xs = o.marshals || [-32, -114, -198, -284], z = o.z - (o.mz || 2.3), list = xs.map(x => [x, 0, z, 1, 1, 1, 0]);
      const bg = new THREE.BoxGeometry(1.4, 2.3, 1.4); bg.translate(0, 1.15, 0); const rg = new THREE.BoxGeometry(1.8, .16, 1.8); rg.translate(0, 2.38, 0);
      const a = inst(bg, new THREE.MeshStandardMaterial({ map: ctex(marshalCanvas()), roughness: .7 }), list), b = inst(rg, new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: .6, metalness: .3 }), list);
      a.castShadow = b.castShadow = true; a.receiveShadow = true; track.add(a, b);
    }
  }
  function crowd(track, o) { // o: { stands: [{ x, w, n, z0, dz, dh, y0 }], cols, density } – seated fans on the tier tops, gentle bob + an occasional wave
    const list = [], cols = [], fan = o.cols || ["#e8362a", "#f4f4f2", "#2a7be0", "#f2c200", "#2a2e38"], neu = ["#d9b99a", "#3a3530", "#f0efe8", "#7d8590", "#2b2f38", "#c49a78"], dens = .62 * Q.crowd * (o.density || 1);
    o.stands.forEach(s => { for (let i = 0; i < s.n; i++) { const y = (s.y0 || 0) + s.dh * (i + 1), z = s.z0 - i * s.dz - s.dz * .42, cnt = s.w * dens | 0;
      for (let k = 0; k < cnt; k++) { if (rnd() < .16) continue; list.push([s.x - s.w / 2 + (k + .5 + (rnd() - .5) * .5) * s.w / cnt, y, z + (rnd() - .5) * .25, .85 + rnd() * .3, .8 + rnd() * .4, 1, (rnd() - .5) * .5]); cols.push(rnd() < .6 ? pick(fan) : pick(neu)); } } });
    const geo = new THREE.BoxGeometry(.44, .64, .32); geo.translate(0, .32, 0);
    const uT = { value: 0 }, mat = new THREE.MeshStandardMaterial({ roughness: .95 });
    mat.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = "uniform float uT;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n  vec3 ip = instanceMatrix[3].xyz;\n  transformed.y += .045 * max(0., sin(uT * 2.2 + ip.x * 1.7 + ip.z * 2.3)) + .2 * smoothstep(.94, 1., sin(uT * .42 - ip.x * .05));\n#endif"); };
    const m = inst(geo, mat, list, cols); m.receiveShadow = true; track.add(m);
    return t => { uT.value = t; };
  }
  function props(track, o) { // o: { kind: bush|rock|tuft, n, x:[x0,x1], z:[z0,z1], s:[min,max], cols, skip:[x0,x1] } – small instanced vegetation / stones
    const geo = o.kind === "tuft" ? new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0) : o.kind === "rock" ? new THREE.DodecahedronGeometry(1, 0).translate(0, .3, 0) : new THREE.IcosahedronGeometry(1, 0).translate(0, .45, 0);
    const list = [], cols = [], n = Math.round((o.n || 40) * Q.inst), s = o.s || [.5, 1.3], c = o.cols || ["#4a6e32", "#5a7c3a", "#3d5e2a", "#6a8642"];
    for (let i = 0; i < n * 3 && list.length < n; i++) { const x = o.x[0] + rnd() * (o.x[1] - o.x[0]); if (o.skip && x > o.skip[0] && x < o.skip[1]) continue;
      const k = s[0] + rnd() * (s[1] - s[0]); list.push([x, 0, o.z[0] + rnd() * (o.z[1] - o.z[0]), k * (1 + rnd() * .4), k * (o.kind === "tuft" ? 1.6 : .7 + rnd() * .3), k * (1 + rnd() * .4), rnd() * 6]); cols.push(pick(c)); }
    const m = inst(geo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: o.kind === "rock" }), list, cols); m.castShadow = o.kind !== "tuft"; m.receiveShadow = true; track.add(m); return m;
  }
  const glowCanvas = () => memo("glow", () => cv(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(.18, "rgba(255,255,255,.42)"); gr.addColorStop(.5, "rgba(255,255,255,.1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  function lamps(track, o) { // night: soft halos around lamp heads (one Points draw) + warm light pools on the asphalt (one instanced draw)
    const col = new THREE.Color(o.col || 0xffe2a8), heads = o.heads || [], gt = new THREE.CanvasTexture(glowCanvas()); gt.encoding = THREE.sRGBEncoding;
    const pos = new Float32Array(heads.length * 3), cl = new Float32Array(heads.length * 3), ph = heads.map((p, i) => i * 1.7 + rnd() * 3);
    heads.forEach((p, i) => { pos.set(p, i * 3); cl.set([col.r, col.g, col.b], i * 3); });
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: o.size || 5, map: gt, vertexColors: true, transparent: true, opacity: o.a || .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    track.add(pts);
    if (o.pools && o.pools.length) { const pl = new THREE.PlaneGeometry(1, 1); pl.rotateX(-PI / 2);
      const pm = inst(pl, new THREE.MeshBasicMaterial({ map: gt, color: o.poolCol || col, transparent: true, opacity: o.poolA || .22, blending: THREE.AdditiveBlending, depthWrite: false }), o.pools.map(([x, z, r]) => [x, .02, z, r * 2, 1, r * 1.5, 0]));
      pm.renderOrder = 2; track.add(pm); }
    const ca = pg.attributes.color;
    return t => { for (let i = 0; i < heads.length; i++) { const k = .9 + .1 * Math.sin(t * 1.3 + ph[i]) * Math.sin(t * .37 + ph[i] * 2.1); ca.array[i * 3] = col.r * k; ca.array[i * 3 + 1] = col.g * k; ca.array[i * 3 + 2] = col.b * k; } ca.needsUpdate = true; };
  }

  // ---------- one call per scene ----------
  function enhance(o) { // o: { id, sc, track, world, sun, light, glow, clouds, barrier, crowd, props, lamps, water }
    seed = hash(o.id || "map");
    const anim = [], parentOf = p => p === "world" ? o.world : o.track;
    light(o.sc, o.sun, o.light || {});
    if (o.glow !== false && Q.glow) horizonGlow(o.world, o.glow || {});
    if (o.clouds !== false) anim.push(clouds(o.world, o.clouds || {}));
    if (o.barrier) barrier(o.track, o.barrier);
    if (o.crowd) anim.push(crowd(o.track, o.crowd));
    (o.props || []).forEach(p => props(o.track, p));
    if (o.lamps) anim.push(lamps(o.track, o.lamps));
    (o.water || []).forEach(w => anim.push(glitter(parentOf(w.parent), w)));
    (o.mist || []).forEach(m => anim.push(clouds(parentOf(m.parent), m)));
    return { update(now) { const t = now * .001; for (let i = 0; i < anim.length; i++) anim[i](t); }, add(f) { anim.push(f); } };
  }

  return { Q, QUALITY: MAPFX_QUALITY, wp, rnd: () => rnd(), cv, ctex, inst, asphalt, kerb, rubberMat, patch, sky, light, horizonGlow, clouds, glitter, barrier, crowd, props, lamps, glowCanvas, enhance };
})();
