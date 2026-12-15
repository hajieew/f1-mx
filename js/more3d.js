// Extra Grand Prix maps (Singapore, Las Vegas, Abu Dhabi, Qatar, Austin, Mexico City, Interlagos, Madrid, Bahrain, Jeddah).
// One shared scene factory (same API as the other map files: create(r, scene) -> {track, update, dress}) + a small "landmarks" function per circuit.
// To add another map: add a CFG entry below, a MAPS entry in js/data.js and (optionally) a thumbnail line in README.
const MoreMaps = (() => {
  const PI = Math.PI;
  function factory(C) {
    return { bg: C.bg, create(r, sc) {
      const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
      const night = !!C.night;
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = C.exp || .86;
      sc.environment = envMap(r, C.env, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(C.fog, C.fogD || .001); MapFX.sky(sc, C.sky, { warm: C.warm || (night ? "255,150,90" : "255,220,176"), k: C.warmK || (night ? .08 : .2) });
      sc.add(new THREE.HemisphereLight(C.hemi[0], C.hemi[1], C.hemi[2]));
      const SUN = new THREE.Vector3(...C.sunDir).normalize();
      const sun = new THREE.DirectionalLight(C.sunCol, C.sunI); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
      sc.add(sun, sun.target);
      const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
      const world = new THREE.Group(); sc.add(world);
      const L = 520, XC = -200;
      const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
      const box = (w, h, d, mat, x, y, z, parent = track, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
      const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
      const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
      const asphalt = MapFX.asphalt(night ? "#2c2d33" : "#48494e", night ? 40 : 60); // js/mapfx.js
      const kerb = MapFX.kerb(C.kerb[0], C.kerb[1]);
      const band = cv(8, 64, (g, w, h) => { g.fillStyle = C.band[0]; g.fillRect(0, 0, w, h); g.fillStyle = C.band[1]; g.fillRect(0, h * .32, w, h * .3); });
      const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(225,226,228,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
      const verge = cv(128, 128, (g, w, h) => { g.fillStyle = C.verge; g.fillRect(0, 0, w, h); for (let i = 0; i < 1800; i++) { const v = rnd() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${.04 + rnd() * .08})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });
      const ground = cv(256, 256, (g, w, h) => { g.fillStyle = C.ground; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { const v = rnd() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${.03 + rnd() * .07})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 3); } });
      MapFX.patch(ground, { dark: "0,0,0", light: "255,255,240", a: .07 }); MapFX.patch(verge, { dark: "0,0,0", light: "255,255,240", a: .06, n: 8 });
      const seats = cv(128, 128, (g, w, h) => { g.fillStyle = C.seat; g.fillRect(0, 0, w, h); const cols = C.crowd; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, y + 5, w, 2); for (let x = 2; x < w; x += 6) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 4); } } });
      const winT = cv(128, 256, (g, w, h) => { g.fillStyle = "#14171f"; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { if (rnd() < (night ? .6 : .25)) { g.fillStyle = night ? ["#ffd98a", "#fff1c8", "#9fd0ff"][rnd() * 3 | 0] : "#6d8fb4"; g.fillRect(x, y, 5, 5); } } });

      plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
      plane(L, 6, MapFX.rubberMat(night ? .22 : .3), XC, .004, .4);
      [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
        plane(L, 4, std({ map: tex(verge, L / 6, .6), roughness: 1 }), XC, -.004, s * 9.2);
        box(L, 1.0, .55, std({ map: tex(band), roughness: .7 }), XC, .5, s * 11.7, track, false); });
      const FL = 400, ft = tex(fenceT, FL / .55, 4.5 / .55); ft.encoding = THREE.LinearEncoding;
      const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.2, -11.9); track.add(fence);
      const lawn = (w, d) => std({ map: tex(ground, w / 16, d / 16), roughness: 1 });
      plane(L, 300, lawn(L, 300), XC, -.012, -162); plane(L, 70, lawn(L, 70), XC, -.012, 48);
      const gnd = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: C.far, roughness: 1 })); gnd.rotation.x = -PI / 2; gnd.position.y = -.9; world.add(gnd);

      // grandstand (left of the car), with canopy
      const gs = new THREE.Group(), W = 44, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 });
      for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1); box(W, h, 2, sm, 0, h / 2, -16 - i * 2 - 1, gs, false); }
      box(W + 4, .6, 20, std({ color: C.roof, roughness: .55 }), 0, 12, -26, gs).rotation.x = .06;
      for (let k = -2; k <= 2; k++) box(.6, 12, .6, std({ color: 0xd8dade, metalness: .5, roughness: .4 }), k * (W + 4) / 4, 6, -16, gs);
      gs.position.x = -66; track.add(gs);

      // floodlight masts (night) / light poles
      const masts = []; for (let x = -20; x > -420; x -= 40) masts.push([x, 11, -14, .5, 22, .5]);
      track.add(instanced(new THREE.CylinderGeometry(.3, .5, 1, 6), std({ color: 0x9aa0a8, metalness: .6, roughness: .4 }), masts));
      if (night) { const hl = []; for (let x = -20; x > -420; x -= 40) hl.push([x, 22.4, -14, 3.6, .5, 1.2]); track.add(instanced(new THREE.BoxGeometry(1, 1, 1), glow(0xfff4d0), hl)); }

      const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = C.flags.map(c => std({ map: ctex(cv(300, 200, c)), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
      for (let i = 0; i < fmats.length; i++) { const x = -8 - i * 6, z = -12.8, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
        const fl = new THREE.Mesh(gg, fmats[i]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
        flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

      // helper: lit skyscraper
      const tower = (w, h, d, x, z, parent = track, col = 0xffffff) => { const t = ctex(winT); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 12), Math.max(1, h / 24)); const m = new THREE.MeshStandardMaterial({ map: t, color: col, roughness: .5, metalness: .3, emissive: night ? 0xffffff : 0, emissiveMap: night ? t : null, emissiveIntensity: night ? .9 : 0 }); return box(w, h, d, m, x, h / 2, z, parent); };
      const H = { heads: [], PI, std, box, glow, tower, instanced, rnd, plane, ctex, cv, tex, sbox, sprite: (c, x, y, z, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(c), transparent: true, depthWrite: false, fog: false, toneMapped: false })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); world.add(sp); return sp; } };
      const anim = [];
      C.land(track, world, H, anim);

      // distant skyline / hills
      const far = []; for (let i = 0; i < 200; i++) { const rr = 8 + rnd() * 10; far.push([-1100 + rnd() * 2200, rr * (C.farH || .5), -430 - rnd() * 90, rr * (C.farW || 1.4), rr * (C.farH || .5) * 2, rr * (C.farW || 1.4)]); }
      world.add(instanced(new THREE.BoxGeometry(1, 1, 1), std({ roughness: 1, color: 0xffffff }), far, C.farCols));
      const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, `rgba(${C.cloud},.8)`); gr.addColorStop(.55, `rgba(${C.cloud},.35)`); gr.addColorStop(1, `rgba(${C.cloud},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
      const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: night ? .35 : .8, depthWrite: false, fog: false, toneMapped: false });
      const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

      // ---- light polish (js/mapfx.js): light balance, horizon/city glow, clouds, barrier detail, crowd, lamp halos + light pools
      const mastX = []; for (let x = -20; x > -420; x -= 40) mastX.push(x);
      const heads = H.heads.concat(night ? mastX.map(x => [x, 22.4, -14]) : []);
      const fx = MapFX.enhance(Object.assign({ id: C.id, sc, track, world, sun,
        light: night ? { warm: 0, hemi: 1 } : {},
        barrier: { z: -11.7, zn: 11.7, belt: C.band[1] },
        crowd: { stands: [{ x: -66, w: W, n: 7, z0: -16, dz: 2, dh: 1.1 }], cols: C.crowd },
        glow: night ? { col: C.glowCol || 0xff9a5a, a: .2 } : { col: C.glowCol || 0xffd6a8 },
        clouds: night ? { tint: C.cloud, a: .22 } : { tint: C.cloud },
        lamps: heads.length ? { heads, pools: night ? mastX.map(x => [x, -2.5, 9]) : [], col: C.lampCol || 0xffe2a8, size: 3 } : null
      }, C.fx || {}));

      function update(now, car) {
        const t = now * .001;
        flags.forEach(f => { const p = f.gg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (f.base[i * 3] * Math.SQRT1_2 - f.base[i * 3 + 2] * Math.SQRT1_2) / 2.8, d = (Math.sin(u * 6 - t * 3.3 + f.ph) * .16 + Math.sin(u * 11 - t * 5.2 + f.ph * 1.7) * .035) * u;
          p.setXYZ(i, f.base[i * 3] + n.x * d, f.base[i * 3 + 1] + Math.sin(u * 5 - t * 3 + f.ph) * .05 * u, f.base[i * 3 + 2] + n.z * d); } p.needsUpdate = true; f.gg.computeVertexNormals(); });
        clouds.forEach((c, i) => { c.position.x += .06 * (1 + i * .1); if (c.position.x > 1400) c.position.x = -1400; });
        anim.forEach(f => f(t));
        fx.update(now);
        if (car) { const w = car.getWorldPosition(MapFX.wp); sun.target.position.copy(w); sun.position.copy(w).addScaledVector(SUN, 60); }
      }
      const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
      update(0, null);
      return { track, update, dress };
    } };
  }

  const dusk = [[0, "#1a2350"], [.3, "#3b3f7a"], [.42, "#8a5a8c"], [.47, "#e3875e"], [.5, "#f7b86a"], [.51, "#4a3a44"], [1, "#1c1a22"]];
  const nightSky = [[0, "#03050d"], [.3, "#070c1e"], [.42, "#101a3a"], [.5, "#2a2f5a"], [.51, "#0b0c16"], [1, "#05060a"]];
  const nightEnv = [[0, "#101830"], [.4, "#26305a"], [.5, "#59507a"], [.52, "#1a1a22"], [1, "#07070a"]];
  const day = [[0, "#2f78c4"], [.278, "#4a8fd4"], [.378, "#74aee2"], [.439, "#bcd6ec"], [.483, "#ece9de"], [.5, "#f6efdc"], [.51, "#cfc7b0"], [1, "#a8a090"]];
  const dayEnv = [[0, "#4a86cc"], [.3, "#86b4e2"], [.46, "#e8eef2"], [.5, "#f8f2e0"], [.52, "#7a6a50"], [1, "#2d2a20"]];
  const tri = (a, b, c, v) => (g, w, h) => { const cs = [a, b, c]; for (let i = 0; i < 3; i++) { g.fillStyle = cs[i]; if (v) g.fillRect(0, i * h / 3, w, h / 3 + 1); else g.fillRect(i * w / 3, 0, w / 3 + 1, h); } };
  const plain = c => (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
  const lamps = (track, H, x0, x1, z, col) => { const a = []; for (let x = x0; x > x1; x -= 14) { a.push([x, 2.4, z, .5, .5, .5]); H.heads.push([x, 2.4, z]); } track.add(H.instanced(new THREE.SphereGeometry(1, 6, 5), H.glow(col), a)); };

  // ---------- landmarks ----------
  const L = {
    singapore(track, world, H, anim) { // Marina Bay skyline + Flyer wheel
      const { std, box, tower, glow, PI } = H;
      [[-30, 70, 22, -120], [-12, 95, 22, -140], [-70, 60, 20, -150], [30, 85, 24, -170], [-110, 110, 24, -160], [-150, 75, 20, -130], [-190, 90, 22, -170], [-240, 65, 24, -150]].forEach(([x, h, w, z]) => tower(w, h, w, x - 60, z, track));
      // three-tower resort with sky park
      [-55, -40, -25].forEach(x => { const t = tower(11, 55, 22, x - 160, -190, track); t.rotation.z = (x + 40) * .0015; });
      box(70, 3.5, 14, std({ color: 0xdadada, metalness: .4, roughness: .4 }), -200, 58, -190); box(30, 1, 6, glow(0x62d8ff), -192, 60, -190); box(16, 2.6, 12, std({ color: 0xdadada, metalness: .4, roughness: .4 }), -243, 58.4, -190); // Sky Park cantilever
      // flyer wheel
      const wheel = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(34, .7, 8, 48), std({ color: 0xdfe3e8, metalness: .6, roughness: .3 })); wheel.add(ring);
      for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, cab = box(2.2, 1.6, 2.2, glow(0xffe3a2), Math.cos(a) * 34, Math.sin(a) * 34, 0, wheel, false); }
      wheel.position.set(-120, 38, -100); track.add(wheel); anim.push(t => { wheel.rotation.z = t * .05; });
      box(1, 36, 1, std({ color: 0xcfd3d9 }), -120, 18, -102); lamps(track, H, -10, -420, -13, 0xfff0c8);
    },
    lasvegas(track, world, H, anim) { // The Sphere + Strip towers
      const { std, box, tower, glow, PI } = H;
      const sph = new THREE.Mesh(new THREE.SphereGeometry(38, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); sph.position.set(-170, 38, -170); track.add(sph);
      const sc2 = H.cv(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#ff2a8a"); gr.addColorStop(.5, "#ffe83a"); gr.addColorStop(1, "#2affc2"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#000"; g.fillStyle = "rgba(0,0,0,.45)"; for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) g.fillRect(x + 3, y, 1, 4), g.fillRect(x, y + 3, 3, 1); }); // LED dot matrix
      const tx = H.ctex(sc2); tx.wrapS = THREE.RepeatWrapping; sph.material.map = tx; anim.push(t => { tx.offset.x = t * .02; sph.material.color.setScalar(.92 + .08 * Math.sin(t * .5)); });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(MapFX.glowCanvas()), color: 0xff7ad0, transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); halo.position.set(-170, 38, -176); halo.scale.set(150, 150, 1); track.add(halo);
      box(1, 1, 1, std({ color: 0x1a1a24, roughness: .6 }), -170, .5, -170).scale.set(90, 1, 90);   // podium
      [[-40, 80, 26, -120], [-80, 110, 24, -130], [-250, 120, 30, -150], [-290, 95, 24, -135], [-330, 140, 28, -170], [0, 60, 22, -150], [-120, 70, 22, -240]].forEach(([x, h, w, z]) => tower(w, h, w, x - 30, z));
      // neon sign boards along the fence
      const cols = [0xff2a8a, 0x2affc2, 0xffe83a, 0x6a5cff]; for (let i = 0; i < 12; i++) box(14, 5, .4, glow(cols[i % 4]), -20 - i * 30, 7.5, -13.5, track, false);
      lamps(track, H, -10, -420, -13, 0xff9ad0);
    },
    abudhabi(track, world, H, anim) { // Yas Marina hotel arch over the track + marina yachts
      const { std, box, glow, tower, PI } = H;
      const hotel = new THREE.Group(); hotel.position.set(-150, 0, 0);
      box(10, 22, 18, std({ color: 0x1d2236, metalness: .6, roughness: .3 }), 0, 11, -14, hotel); box(10, 22, 18, std({ color: 0x1d2236, metalness: .6, roughness: .3 }), 0, 11, 14, hotel);
      const bridge = H.bridge = box(12, 7, 50, new THREE.MeshStandardMaterial({ color: 0x25335a, emissive: 0x3da4ff, emissiveIntensity: .8, roughness: .3, metalness: .5 }), 0, 24, 0, hotel); bridge.position.z = -2; hotel.position.z = -42; hotel.rotation.y = 0; track.add(hotel);
      const strip = []; for (let i = 0; i < 18; i++) strip.push([-150, 24, -44 + i * 2.6 - 22, .4, 6, .4]); track.add(H.instanced(new THREE.BoxGeometry(1, 1, 1), glow(0x66c8ff), strip));
      [[-30, 50, 16, -110], [-250, 45, 16, -120], [-330, 60, 18, -140], [-380, 40, 14, -100]].forEach(([x, h, w, z]) => tower(w, h, w, x, z));
      for (let i = 0; i < 9; i++) { const y = new THREE.Group(); box(14 + i % 3 * 5, 2, 4, std({ color: 0xf6f6f6, roughness: .4 }), 0, 1, 0, y); box(7, 2.2, 3.4, std({ color: 0xe8ecf2, roughness: .3 }), 1, 3.2, 0, y); y.position.set(-20 - i * 42, -.3, -38 - (i % 2) * 8); track.add(y); anim.push(t => { y.position.y = -.3 + Math.sin(t * 1.2 + i) * .08; }); }
      lamps(track, H, -10, -420, -13, 0xffd89a); anim.push(t => { H.bridge.material.emissiveIntensity = .7 + .2 * Math.sin(t * .4); });   // gridshell glow breathing
    },
    qatar(track, world, H, anim) { // Lusail: desert, ring of floodlights, sand dunes, Doha towers
      const { std, box, glow, tower, PI } = H;
      [[-60, 80, 22, -250], [-100, 100, 20, -270], [-160, 120, 24, -260], [-210, 70, 22, -240]].forEach(([x, h, w, z]) => tower(w, h, w, x, z));
      const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2), std({ color: 0xd9a86c, roughness: 1 }));
      [[-120, 12, -90, 90], [-260, 18, -110, 120], [-50, 8, -100, 60], [-340, 14, -90, 100]].forEach(([x, h, z, s]) => { const d = dune.clone(); d.scale.set(s, h, s * .5); d.position.set(x, -.5, z); track.add(d); });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(60, 1, 6, 64), glow(0xfff2c8)); ring.rotation.x = PI / 2; ring.position.set(-190, 70, -160); track.add(ring);
      anim.push(MapFX.lamps(track, { heads: Array.from({ length: 16 }, (_, i) => [-190 + Math.cos(i / 16 * PI * 2) * 60, 70, -160 + Math.sin(i / 16 * PI * 2) * 60]), size: 16, a: .55, col: 0xfff2c8 }));
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; box(.8, 70, .8, std({ color: 0xb9b9b9, metalness: .5 }), -190 + Math.cos(a) * 60, 35, -160 + Math.sin(a) * 60); }
      lamps(track, H, -10, -420, -13, 0xffe6b0);
    },
    austin(track, world, H, anim) { // COTA tower, big hill, Texas flags
      const { std, box, glow, PI } = H;
      const tw = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4, 70, 12), std({ color: 0xd8d4cc, roughness: .6 })); shaft.position.y = 35; shaft.castShadow = true; tw.add(shaft);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(9, 5, 5, 16), std({ color: 0xe9e6df, metalness: .3, roughness: .4 })); pod.position.y = 72; pod.castShadow = true; tw.add(pod);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 3, 16), std({ color: 0x1c2b3f, metalness: .8, roughness: .1 })); glass.position.y = 76; tw.add(glass); tw.position.set(-170, 0, -120); track.add(tw);
      const veil = new THREE.InstancedMesh(new THREE.CylinderGeometry(.14, .14, 1, 5), std({ color: 0xc8202a, roughness: .5 }), 16), d3 = new THREE.Object3D(), a0 = new THREE.Vector3(), a1 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; a0.set(Math.cos(a) * 8.5, 71, Math.sin(a) * 8.5); a1.set(Math.cos(a + .5) * 17, 0, Math.sin(a + .5) * 17); // the tower's red "veil" cables
        d3.position.copy(a0).add(a1).multiplyScalar(.5); d3.quaternion.setFromUnitVectors(up, a1.clone().sub(a0).normalize()); d3.scale.set(1, a0.distanceTo(a1), 1); d3.updateMatrix(); veil.setMatrixAt(i, d3.matrix); }
      tw.add(veil);
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x8fa65a, roughness: 1 })); hill.scale.set(180, 45, 90); hill.position.set(-70, -.5, -120); track.add(hill);
      const trees = [], crowns = []; for (let x = -20; x > -420; x -= 6 + Math.random() * 8) { const z = -40 - Math.random() * 70, h = 4 + Math.random() * 4; trees.push([x, h / 2, z, .5, h, .5]); crowns.push([x, h + 1.5, z, 3.2, 2.4, 3.2]); }
      track.add(H.instanced(new THREE.CylinderGeometry(.3, .5, 1, 6), std({ color: 0x5a4632, roughness: 1 }), trees)); track.add(H.instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: 1 }), crowns, ["#6e8a3a", "#7c9a42", "#5f7a30"]));
    },
    mexico(track, world, H, anim) { // Foro Sol stadium section, volcanoes, Mexican flags
      const { std, box, glow, PI } = H;
      const st = new THREE.Group(); const seatMat = std({ color: 0xf26d21, roughness: .8 }); for (let i = 0; i < 9; i++) box(90, 1.3, 2.4, i % 2 ? seatMat : std({ color: 0xffffff }), 0, .65 + i * 1.3, -26 - i * 2.4, st, false);
      box(92, 3, 8, std({ color: 0x1f6a3a, roughness: .7 }), 0, 15, -50, st); st.position.x = -150; track.add(st);
      const vol = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24), std({ color: 0x7b6e86, roughness: 1 })); [[-100, 260, -760, 380], [-420, 200, -820, 420], [250, 180, -820, 360]].forEach(([x, h, z, s]) => { const v = vol.clone(); v.scale.set(s, h, s); v.position.set(x, h / 2 - 1, z); world.add(v); });
      const snow = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24), std({ color: 0xf4f6fa, roughness: 1 })); snow.scale.set(90, 60, 90); snow.position.set(-100, 250, -760); world.add(snow);
      const crowns = []; for (let x = -20; x > -400; x -= 8 + Math.random() * 8) crowns.push([x, 5, -30 - Math.random() * 20, 4, 3, 4]); track.add(H.instanced(new THREE.SphereGeometry(1, 7, 5), std({ roughness: 1 }), crowns, ["#3c7a3a", "#2f6a34"]));
    },
    interlagos(track, world, H, anim) { // São Paulo: green hills, yellow-green stands, city towers
      const { std, box, tower, PI } = H;
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x4d8a3c, roughness: 1 })); [[-60, 28, -110, 130], [-230, 38, -130, 170], [-380, 24, -100, 120]].forEach(([x, h, z, s]) => { const d = hill.clone(); d.scale.set(s, h, s * .5); d.position.set(x, -.5, z); track.add(d); });
      [[-120, 50, 20, -300], [-170, 70, 22, -320], [-230, 45, 18, -290], [-60, 40, 18, -280]].forEach(([x, h, w, z]) => tower(w, h, w, x, z));
      const palms = [], tops = []; for (let x = -20; x > -400; x -= 10 + Math.random() * 10) { const z = -25 - Math.random() * 25, h = 7 + Math.random() * 3; palms.push([x, h / 2, z, .35, h, .35]); tops.push([x, h + .6, z, 2.6, 1.1, 2.6]); }
      track.add(H.instanced(new THREE.CylinderGeometry(.3, .45, 1, 6), std({ color: 0x7a5a3a, roughness: 1 }), palms)); track.add(H.instanced(new THREE.SphereGeometry(1, 8, 5), std({ roughness: 1 }), tops, ["#2e8a3c", "#3a9a46"]));
      box(50, 2, 10, std({ color: 0xf7d41a, roughness: .5 }), -110, 14, -40);
      const hs = [], hc = [], hl = [[-60, 28, -110, 130], [-230, 38, -130, 170]]; // colourful hillside houses (São Paulo)
      for (let i = 0; i < 150; i++) { const [x0, h, z0, s0] = hl[i % 2], dx = (MapFX.rnd() * 2 - 1) * .8, dz = -MapFX.rnd() * .8, q = 1 - dx * dx - dz * dz; if (q < .05) continue; hs.push([x0 + dx * s0, h * Math.sqrt(q) - 1.5, z0 + dz * s0 * .5, 3 + MapFX.rnd() * 3, 3 + MapFX.rnd() * 3, 3 + MapFX.rnd() * 3]); hc.push(["#e8d4a8", "#d97a54", "#7fb0d0", "#f2e2b0", "#c9c2b4", "#e0a05a"][i % 6]); }
      track.add(H.instanced(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), std({ roughness: .9 }), hs, hc));
    },
    madrid(track, world, H, anim) { // Madring: Cuatro Torres skyline + banked wall corner
      const { std, box, tower, PI } = H;
      [[-60, 160, 22, -260], [-100, 200, 24, -270], [-140, 175, 22, -280], [-180, 215, 24, -265]].forEach(([x, h, w, z]) => tower(w, h, w, x, z));
      const fr = std({ color: 0xcfd3d8, metalness: .6, roughness: .3 }); [-10, 10].forEach(dx => box(4, 26, 24, fr, -100 + dx, 213, -270)); box(24, 4, 24, fr, -100, 228, -270); // arch crown (Torre Cepsa)
      box(25, 16, 25, std({ color: 0x9fc8b8, metalness: .6, roughness: .1, transparent: true, opacity: .7 }), -180, 223, -265); // glass garden crown
      [[-250, 60, 30, -200], [-290, 45, 28, -190], [-20, 40, 26, -190]].forEach(([x, h, w, z]) => tower(w, h, w, x, z, track, 0xe4cfa8));
      const wall = box(120, 7, 2, std({ color: 0xd9d5cc, roughness: .8 }), -300, 3.5, -40); wall.rotation.x = -.35;
      const trees = [], crowns = []; for (let x = -20; x > -420; x -= 6 + Math.random() * 8) { const z = -22 - Math.random() * 30, h = 5 + Math.random() * 3; trees.push([x, h / 2, z, .5, h, .5]); crowns.push([x, h + 1.5, z, 3, 2.6, 3]); }
      track.add(H.instanced(new THREE.CylinderGeometry(.3, .5, 1, 6), std({ color: 0x5a4632, roughness: 1 }), trees)); track.add(H.instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: 1 }), crowns, ["#6b8a3a", "#8a9a44", "#587a30"]));
    },
    bahrain(track, world, H, anim) { // Sakhir: desert, palm trees, Tower with sky bridge
      const { std, box, glow, PI } = H;
      const t = new THREE.Group(); box(14, 36, 14, std({ color: 0xd8cdb8, roughness: .6 }), 0, 18, 0, t); box(30, 4, 8, std({ color: 0xcfd6dc, metalness: .4, roughness: .3 }), 0, 34, 0, t); box(14, 40, 14, std({ color: 0xd8cdb8, roughness: .6 }), 0, 20, 36, t); box(8, 3, 36, std({ color: 0xcfd6dc, metalness: .4 }), 0, 38, 18, t); t.position.set(-170, 0, -90); track.add(t);
      const wb = []; for (let k = 0; k < 9; k++) { wb.push([-170, 3 + k * 3.6, -82.9, 14.2, .9, .3]); wb.push([-170, 3 + k * 3.8, -46.9, 14.2, .9, .3]); } track.add(H.instanced(new THREE.BoxGeometry(1, 1, 1), std({ color: 0x3a4a5a, metalness: .6, roughness: .2 }), wb)); // window bands
      const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2), std({ color: 0xd2a56d, roughness: 1 })); [[-80, 10, -100, 80], [-300, 14, -110, 110], [-360, 9, -90, 70]].forEach(([x, h, z, s]) => { const d = dune.clone(); d.scale.set(s, h, s * .5); d.position.set(x, -.5, z); track.add(d); });
      const palms = [], tops = []; for (let x = -16; x > -400; x -= 12 + Math.random() * 12) { const z = -22 - Math.random() * 14, h = 7 + Math.random() * 3; palms.push([x, h / 2, z, .35, h, .35]); tops.push([x, h + .6, z, 2.8, 1, 2.8]); }
      track.add(H.instanced(new THREE.CylinderGeometry(.3, .45, 1, 6), std({ color: 0x8a6a46, roughness: 1 }), palms)); track.add(H.instanced(new THREE.SphereGeometry(1, 8, 5), std({ roughness: 1 }), tops, ["#4c8a3a", "#5a9a44"]));
    },
    jeddah(track, world, H, anim) { // Corniche: Red Sea, high-rise coast, night lights, walls
      const { std, box, tower, glow, PI } = H;
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 500), std({ color: 0x0a2a4a, roughness: .2, metalness: .6 })); sea.rotation.x = -PI / 2; sea.position.set(-200, -.3, -120); world.add(sea);
      [[-40, 70, 20, -280], [-110, 95, 22, -300], [-180, 120, 22, -310], [-260, 80, 22, -290], [-330, 100, 24, -300]].forEach(([x, h, w, z]) => tower(w, h, w, x, z));
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1.6, 90, 10), glow(0xcfe8ff)); jet.position.set(-170, 45, -160); track.add(jet);
      const spray = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(MapFX.glowCanvas()), color: 0xcfe8ff, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); spray.position.set(-170, 90, -160); spray.scale.set(40, 30, 1); track.add(spray); // fountain spray
      anim.push(t => { jet.scale.y = .9 + Math.sin(t * 1.8) * .1; spray.material.opacity = .32 + .08 * Math.sin(t * 2.3); });
      const cols = [0x2affc2, 0xffe83a, 0xff2a8a]; for (let i = 0; i < 12; i++) box(10, 3, .4, glow(cols[i % 3]), -20 - i * 30, 6.5, -13.5, track, false);
      lamps(track, H, -10, -420, -13, 0xfff0c8);
    }
  };

  const base = (o) => Object.assign({ fogD: .001, kerb: ["#d3151b", "#f4f4f2"], band: ["#f4f4f2", "#d3151b"], seat: "#c8c8d0", roof: 0xf2f3f5, crowd: ["#e8362a", "#f4f4f2", "#f2c200", "#2a2e38", "#2f8f4e", "#2a7be0"], cloud: "250,248,244", farH: .5, farW: 1.4, hemi: [0xcfe0f0, 0x6a6a5a, .9], sunDir: [-.3, .5, .78], sunCol: 0xfff0d4, sunI: 1.9, exp: .86 }, o);
  const NIGHT = { sky: nightSky, env: nightEnv, night: true, fog: 0x0a0e22, fogD: .0012, hemi: [0x4a5a9a, 0x15151f, .75], sunCol: 0xb9c8ff, sunI: .9, exp: 1.05, bg: "#070b1a", cloud: "90,100,150", ground: "#14161c", far: 0x0c0d12, verge: "#3a3b42", farCols: ["#161a2e", "#1c2240", "#141828"] };
  const DESERT = { sky: day, env: dayEnv, fog: 0xe6d6b4, ground: "#c9a56c", far: 0xc2a070, verge: "#d9bb85", farCols: ["#caa86e", "#b9955c", "#d4b27c"], bg: "#e6d6b4" };
  const CFG = {
    singapore: base({ ...NIGHT, kerb: ["#d3151b", "#f4f4f2"], flags: [plain("#ee2536"), (g, w, h) => { g.fillStyle = "#ee2536"; g.fillRect(0, 0, w, h / 2); g.fillStyle = "#fff"; g.fillRect(0, h / 2, w, h / 2); }], seat: "#3b3f58", glowCol: 0xff9a5a, land: L.singapore }),
    lasvegas: base({ ...NIGHT, sky: [[0, "#05020f"], [.3, "#0d0724"], [.45, "#2a1252"], [.5, "#6a2a7a"], [.51, "#0b0710"], [1, "#05030a"]], fog: 0x1a0c2e, bg: "#0b0518", kerb: ["#ff2a8a", "#f4f4f2"], band: ["#101018", "#ff2a8a"], flags: [tri("#c8102e", "#fff", "#1d3f9b", true), plain("#ff2a8a")], seat: "#2a2a44", glowCol: 0xff4aa0, lampCol: 0xffc8e8, land: L.lasvegas }),
    abudhabi: base({ sky: dusk, env: nightEnv, fog: 0x3a2f50, fogD: .0011, hemi: [0xe9a574, 0x2a2a3a, .85], sunDir: [-.5, .3, .7], sunCol: 0xffb070, sunI: 1.6, exp: .95, bg: "#7a4f6a", cloud: "230,150,110", ground: "#2e2f3a", far: 0x2a2630, verge: "#4a4350", farCols: ["#352f40", "#2c2838", "#3d3548"], kerb: ["#d3151b", "#f4f4f2"], flags: [(g, w, h) => { g.fillStyle = "#00732f"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#fff"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#000"; g.fillRect(0, 2 * h / 3, w, h / 3); g.fillStyle = "#ff0000"; g.fillRect(0, 0, w / 4, h); }], seat: "#d8c8a8", warm: "255,170,110", warmK: .25, glowCol: 0xffa070, fx: { light: { warm: .05 } }, land: L.abudhabi }),
    qatar: base({ ...DESERT, sky: dusk, env: nightEnv, fog: 0xc99a7a, fogD: .0011, hemi: [0xf0b48a, 0x5a4636, .9], sunDir: [-.5, .3, .7], sunCol: 0xffb070, sunI: 1.7, bg: "#c99a7a", cloud: "240,170,120", kerb: ["#8a1538", "#f4f4f2"], band: ["#f4f4f2", "#8a1538"], flags: [(g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#8a1538"; g.fillRect(w * .3, 0, w * .7, h); }], seat: "#8a1538", warm: "255,170,110", warmK: .25, glowCol: 0xffa070, land: L.qatar }),
    austin: base({ sky: day, env: dayEnv, fog: 0xdcd2b8, ground: "#8a9a4e", far: 0x7b8a46, verge: "#a6a870", farCols: ["#6e8a3a", "#7c9a42", "#8a9a50"], bg: "#cfe0ee", kerb: ["#c8102e", "#f4f4f2"], band: ["#f4f4f2", "#1d3f9b"], flags: [(g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h / 2); g.fillStyle = "#bf0a30"; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = "#002868"; g.fillRect(0, 0, w / 3, h); }, tri("#c8102e", "#fff", "#1d3f9b", true)], seat: "#c8c8d0", land: L.austin }),
    mexico: base({ sky: day, env: dayEnv, fog: 0xd4d6d8, ground: "#7a9a50", far: 0x6a8a46, verge: "#9aa868", farCols: ["#587a3a", "#4a6a34", "#6a8a46"], bg: "#c4d8ec", kerb: ["#006847", "#f4f4f2"], band: ["#f4f4f2", "#ce1126"], flags: [tri("#006847", "#fff", "#ce1126")], seat: "#f26d21", fx: { mist: [{ parent: "world", layers: [[-100, 40, -700, 420, .4], [-420, 30, -760, 460, .3], [250, 34, -760, 400, .35]], a: .35, tint: "236,236,240", span: 2400 }] }, land: L.mexico }),
    interlagos: base({ sky: day, env: dayEnv, fog: 0xd8dcd4, ground: "#4d8a3c", far: 0x3f7a34, verge: "#6a9a4a", farCols: ["#3f7a34", "#356a2e", "#4a8a3c"], bg: "#c4dcee", kerb: ["#2e8a3c", "#f7d41a"], band: ["#f7d41a", "#2e8a3c"], flags: [(g, w, h) => { g.fillStyle = "#009c3b"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffdf00"; g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w - 24, h / 2); g.lineTo(w / 2, h - 14); g.lineTo(24, h / 2); g.fill(); g.fillStyle = "#002776"; g.beginPath(); g.arc(w / 2, h / 2, 38, 0, 7); g.fill(); }], seat: "#f7d41a", land: L.interlagos }),
    madrid: base({ sky: day, env: dayEnv, fog: 0xe0d8c8, ground: "#a8a070", far: 0xa09468, verge: "#c2b88a", farCols: ["#b4a878", "#a09468", "#c0b484"], bg: "#d4e2ee", kerb: ["#c60b1e", "#ffc400"], band: ["#ffc400", "#c60b1e"], flags: [(g, w, h) => { g.fillStyle = "#c60b1e"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffc400"; g.fillRect(0, h / 4, w, h / 2); }], seat: "#c60b1e", land: L.madrid }),
    bahrain: base({ ...DESERT, kerb: ["#ce1126", "#f4f4f2"], band: ["#f4f4f2", "#ce1126"], flags: [(g, w, h) => { g.fillStyle = "#ce1126"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(0, 0, w * .28, h); }], seat: "#ce1126", land: L.bahrain }),
    jeddah: base({ ...NIGHT, sky: [[0, "#06101e"], [.3, "#0a1c36"], [.45, "#173a5e"], [.5, "#3a6a8a"], [.51, "#08121e"], [1, "#04080e"]], fog: 0x0a1a2e, bg: "#08162a", kerb: ["#006c35", "#f4f4f2"], band: ["#f4f4f2", "#006c35"], flags: [(g, w, h) => { g.fillStyle = "#006c35"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(w * .2, h * .45, w * .6, 6); }], seat: "#2a3a4a", glowCol: 0x5ab0ff, fx: { water: [{ parent: "world", w: 2400, d: 500, x: -200, y: -.27, z: -120, a: .1, col: 0xffe6b0 }] }, land: L.jeddah })
  };
  const out = {}; Object.keys(CFG).forEach(k => out[k] = factory(Object.assign({ id: k }, CFG[k])));
  return out;
})();
