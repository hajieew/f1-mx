// Hungaroring (Mogyoród, near Budapest) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: built in 1985–86 in a natural valley/bowl of low hills (≈80% of the track visible from the stands); very hot, dry, dusty summer race;
// tight twisty layout ("Monaco without walls"); hillside grandstands full of fans (many Finns); Hungarian red-white-green flags; Budapest skyline faintly in the distance.
// Layout: track along local +X; far side (−Z): dusty run-off, red/white/green barrier + fence, grandstand (left), golden dry hills + sunflower field (right), hazy city far behind.
const Hungaroring = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .58, .66).normalize();
  const SKY = [[0, "#2a74c8"], [.278, "#3f89d8"], [.378, "#67a8e6"], [.411, "#8dbfec"], [.439, "#b2d4f0"], [.461, "#d2e4f2"], [.483, "#ebf1f5"], [.5, "#f6f6f2"], [.51, "#ddd8c8"], [1, "#b0a890"]];
  const ENV = [[0, "#4a86d0"], [.3, "#86b8ea"], [.46, "#e8f0f6"], [.5, "#f8f6ee"], [.52, "#9a8a58"], [1, "#3a3220"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .8;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xd9d0b4, .0006); MapFX.sky(sc, SKY, { warm: "255,214,160", k: .22 });
    sc.add(new THREE.HemisphereLight(0xd0e0f4, 0x9a8a50, .75));
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (base, n, lo, hi, s = 128) => cv(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 8},${v - 40},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#4e4e4f"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#c8102e"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#f4f4f2"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#2f8f4e"; g.fillRect(0, 2 * h / 3, w, h / 3 + 1); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(225,226,228,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#c8102e"; g.fillRect(0, 0, w, h); const cols = ["#f4f4f2", "#2f8f4e", "#f2c200", "#1d3a7c", "#e8e8e8"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(60,0,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .75) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#c8102e"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#f4f4f2"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#2f8f4e"; g.fillRect(0, 2 * h / 3, w, h / 3 + 1); g.fillStyle = "#16181d"; g.font = "bold 40px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("HUNGARORING · MOGYORÓD", w / 2, h / 2 + 2); });
    const hungary = cv(300, 200, (g, w, h) => { g.fillStyle = "#ce2939"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#fff"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#477050"; g.fillRect(0, 2 * h / 3, w, h / 3 + 1); });
    const finland = cv(300, 200, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = "#003580"; g.fillRect(0, h * .4, w, h * .2); g.fillRect(w * .28, 0, w * .16, h); });
    const sunflower = cv(256, 256, (g, w, h) => { g.fillStyle = "#6f8a3a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = "#f2b705"; g.beginPath(); g.arc(x, y, 3 + rnd() * 2, 0, 2 * PI); g.fill(); g.fillStyle = "#5a3a10"; g.beginPath(); g.arc(x, y, 1.6, 0, 2 * PI); g.fill(); } });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.85)"); gr.addColorStop(.55, "rgba(255,255,255,.4)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, dusty run-off, barrier, fence, dry golden grass
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 4, std({ map: tex(speck("#c4ad7e", 2600, 150, 230), L / 6, .6), roughness: 1 }), XC, -.004, s * 9.2); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 11.7); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 4.5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.2, -11.9); track.add(fence);
    const fp = []; for (let x = -10; x > -425; x -= 5) fp.push([x, 2.7, -11.9]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5.4, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    const dry = (w, d) => std({ map: tex(MapFX.patch(speck("#8c7e3e", 3200, 90, 160, 256), { dark: "80,70,26", light: "200,180,110" }), w / 14, d / 14), roughness: 1 });
    plane(L, 300, dry(L, 300), XC, -.012, -162); plane(L, 70, dry(L, 70), XC, -.012, 48);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x8c7e3e, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- grandstand with tricolour roof band, hillside terrace, totem-free
    const gs = new THREE.Group(), W = 42, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xf2f3f5, roughness: .55 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -16 - i * 2 - 1); gs.add(b); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 4, .6, 20), white); roof.position.set(0, 12, -26); roof.rotation.x = .06; roof.castShadow = true; gs.add(roof);
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.6, 12, .6), steel); c.position.set(k * (W + 4) / 4, 6, -16); gs.add(c); }
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11, -15.9); gs.add(bn);
    gs.position.x = -64; track.add(gs);

    // ---- dry golden hills (the natural bowl), sunflower field, sparse trees
    const hz = [[-40, -150, 230, 20, 60], [-210, -190, 260, 28, 80], [130, -230, 300, 34, 90], [-80, -280, 520, 60, 150], [450, -260, 380, 50, 130], [-520, -250, 420, 55, 130]], hc = [0x6f6128, 0x685b26, 0x76672b, 0x645825, 0x6d5f28, 0x5e5322];
    hz.forEach(([x, z, sx, sy, sz], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, PI * 2, 0, PI / 2), std({ color: hc[i], roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); track.add(m); });
    plane(110, 30, std({ map: tex(sunflower, 8, 3), roughness: 1 }), -100, .02, -52);
    const trunks = [], blobs = []; for (let i = 0; i < 70; i++) { const x = -rnd() * 360, z = -22 - rnd() * 120, rr = 2.2 + rnd() * 1.6; trunks.push([x, 2, z, 1, 4, 1]); blobs.push([x, 4 + rr * .6, z, rr, rr * .85, rr]); }
    track.add(instanced(new THREE.CylinderGeometry(.15, .26, 1, 6), std({ color: 0x5a4636, roughness: 1 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), blobs, ["#6a8a3a", "#5c7e34", "#7a9640", "#4f7030"]));
    const city = [], pc = ["#cfc7b4", "#bdb6a6", "#d8d0bc", "#aeb4b8"]; for (let i = 0; i < 60; i++) { const x = -300 + rnd() * 700, z = -900 - rnd() * 80; city.push([x, 0, z, 18 + rnd() * 20, 20 + rnd() * 50, 16 + rnd() * 16]); }
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0); world.add(instanced(bGeo, std({ roughness: .95 }), city, pc));

    // ---- flags (Hungary + Finland), clouds
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [hungary, finland].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -12.8, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i % 2]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .8, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "hungaroring", sc, track, world, sun,
      barrier: { z: -11.7, zn: 11.7, belt: "#477050" },
      crowd: { stands: [{ x: -64, w: 42, n: 7, z0: -16, dz: 2, dh: 1.1 }], cols: ["#ce2939", "#f4f4f2", "#477050", "#2a2e38", "#f2c230"] },
      props: [{ kind: "bush", n: 40, x: [-20, -420], z: [-13.6, -15.6], s: [.5, 1.1], cols: ["#7a7a3a", "#6a7034", "#8a8442", "#5c6630"] }] });

    function update(now, car) {
      const t = now * .001;
      flags.forEach(f => { const p = f.gg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (f.base[i * 3] * Math.SQRT1_2 - f.base[i * 3 + 2] * Math.SQRT1_2) / 2.8, d = (Math.sin(u * 6 - t * 3.3 + f.ph) * .16 + Math.sin(u * 11 - t * 5.2 + f.ph * 1.7) * .035) * u;
        p.setXYZ(i, f.base[i * 3] + n.x * d, f.base[i * 3 + 1] + Math.sin(u * 5 - t * 3 + f.ph) * .05 * u, f.base[i * 3 + 2] + n.z * d); } p.needsUpdate = true; f.gg.computeVertexNormals(); });
      clouds.forEach((c, i) => { c.position.x += .06 * (1 + i * .1); if (c.position.x > 1400) c.position.x = -1400; });
      fx.update(now);
      if (car) { const w = car.getWorldPosition(MapFX.wp); sun.target.position.copy(w); sun.position.copy(w).addScaledVector(SUN, 60); }
    }
    const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
    update(0, null);
    return { track, update, dress };
  }
  return { create, bg: "#e6e2d0" };
})();
