// Autodromo Nazionale Monza (Italy) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: the "Temple of Speed" sits inside the Parco di Monza (one of Europe's largest walled parks, centuries-old trees); the weathered concrete
// Pista di Alta Velocità banking still lurks in the woods above the track; the tifosi turn the grandstands into a sea of Ferrari red with Italian flags;
// the park/pit area is leafy, late-summer light.
// Layout: track along local +X; far side (−Z): red/white barrier + fence, red tifosi grandstand (left), old banking in the trees (centre-right), tall park trees behind.
const Monza = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .5, .78).normalize();
  const SKY = [[0, "#2f78c4"], [.278, "#4a8fd4"], [.378, "#74aee2"], [.411, "#98c4e8"], [.439, "#bcd6ec"], [.461, "#d8e4ec"], [.483, "#ece9de"], [.5, "#f6efdc"], [.51, "#d8d0bc"], [1, "#a8a890"]];
  const ENV = [[0, "#4a86cc"], [.3, "#86b4e2"], [.46, "#e8eef2"], [.5, "#f8f2e0"], [.52, "#5f7a4a"], [1, "#27331f"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .86;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xdad6c2, .001); MapFX.sky(sc, SKY, { warm: "255,216,164", k: .2 });
    sc.add(new THREE.HemisphereLight(0xcfe0f0, 0x5a7a44, .9));
    const sun = new THREE.DirectionalLight(0xfff0d4, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (base, n, lo, hi, s = 128) => cv(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 2},${v - 8},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#48494e"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, w, h); g.fillStyle = "#d3151b"; g.fillRect(0, h * .32, w, h * .3); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(225,226,228,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#5f9040" : "#52823a"; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 30 : 160},${rnd() < .5 ? 80 : 190},${rnd() < .5 ? 30 : 80},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#c8102e"; g.fillRect(0, 0, w, h); const cols = ["#e8362a", "#f4f4f2", "#f2c200", "#ff4a3a", "#2a2e38", "#2f8f4e"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(60,0,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .8) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#009246"; g.fillRect(0, 0, w / 3, h); g.fillStyle = "#f4f4f2"; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = "#ce2b37"; g.fillRect(2 * w / 3, 0, w / 3 + 1, h); g.fillStyle = "#16181d"; g.font = "bold 40px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("AUTODROMO NAZIONALE MONZA", w / 2, h / 2 + 3); });
    const italy = cv(300, 200, (g, w, h) => { g.fillStyle = "#009246"; g.fillRect(0, 0, w / 3, h); g.fillStyle = "#f1f2f1"; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = "#ce2b37"; g.fillRect(2 * w / 3, 0, w / 3 + 1, h); });
    const redflag = cv(300, 200, (g, w, h) => { g.fillStyle = "#d3151b"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2c200"; g.beginPath(); g.arc(w / 2, h / 2, 48, 0, 2 * PI); g.fill(); g.fillStyle = "#16181d"; g.fillRect(w / 2 - 6, h / 2 - 30, 12, 60); });
    const conc = cv(256, 256, (g, w, h) => { g.fillStyle = "#77766e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 80 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v - 6},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(70,100,50,${.12 + rnd() * .2})`; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 22, 3 + rnd() * 8); } g.strokeStyle = "rgba(60,60,55,.5)"; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.88)"); gr.addColorStop(.55, "rgba(250,248,244,.45)"); gr.addColorStop(1, "rgba(250,248,244,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, kerbs, red/white barrier, fence, lawn
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 4, std({ map: tex(speck("#c9bb98", 2400, 150, 230), L / 6, .6), roughness: 1 }), XC, -.004, s * 9.2); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 11.7); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 4.5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.2, -11.9); track.add(fence);
    const fp = []; for (let x = -10; x > -425; x -= 5) fp.push([x, 2.7, -11.9]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5.4, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    MapFX.patch(grass, { dark: "26,54,18", light: "160,186,96" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 300, lawn(L, 300), XC, -.012, -162); plane(L, 70, lawn(L, 70), XC, -.012, 48);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x547c3c, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- tifosi grandstand (left) + pit/tricolour banner
    const gs = new THREE.Group(), W = 44, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xf2f3f5, roughness: .55 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -16 - i * 2 - 1); gs.add(b); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 4, .6, 20), white); roof.position.set(0, 12, -26); roof.rotation.x = .06; roof.castShadow = true; gs.add(roof);
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.6, 12, .6), steel); c.position.set(k * (W + 4) / 4, 6, -16); gs.add(c); }
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11, -15.9); gs.add(bn);
    gs.position.x = -66; track.add(gs);

    // ---- the old concrete banking in the woods
    const bank = new THREE.Mesh(new THREE.BoxGeometry(64, 3, 26), std({ map: tex(conc, 5, 2), roughness: .95 })); bank.rotation.x = .5; bank.position.set(-30, 7, -78); bank.castShadow = true; track.add(bank);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(64, 1.1, .4), std({ color: 0x6e6d66, roughness: .9 })); rail.position.set(-30, 14.7, -88); rail.rotation.x = .5; track.add(rail);

    // ---- ancient park trees (tall, dense), flags
    const trunks = [], crowns = [], leaf = ["#2f5e2a", "#3a6e32", "#264f24", "#477a38", "#356a2e"];
    for (let x = -4; x > -380; x -= 4 + rnd() * 5) { if (x > -96 && x < -50 && rnd() < .8) continue; const z = -17 - rnd() * 40, h = 12 + rnd() * 10, rr = 5 + rnd() * 3.5; trunks.push([x, h / 2, z, 1, h, 1]); crowns.push([x, h + rr * .5, z, rr, rr * .9, rr]); crowns.push([x + (rnd() - .5) * 4, h + rr * .9, z + (rnd() - .5) * 4, rr * .8, rr * .7, rr * .8]); }
    track.add(instanced(new THREE.CylinderGeometry(.3, .55, 1, 7), std({ color: 0x5a4a3a, roughness: 1 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 9, 7), std({ roughness: .95 }), crowns, leaf));
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [italy, redflag].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -8 - i * 6, z = -12.8, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i % 2]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }
    const far = []; for (let i = 0; i < 260; i++) { const rr = 10 + rnd() * 9; far.push([-1100 + rnd() * 2200, rr * .6, -420 - rnd() * 90, rr, rr, rr]); }
    world.add(instanced(new THREE.SphereGeometry(1, 7, 5), std({ roughness: 1 }), far, ["#3f6e36", "#35602f", "#4a7a3e", "#2f5a2c"]));
    const alps = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x9db0c4, roughness: 1 })); alps.scale.set(1400, 240, 200); alps.position.set(0, -1, -1100); world.add(alps);
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .85, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const pil = []; [-56, -43, -30, -17, -4].forEach(x => [-82, -87].forEach(z => { const h = 5.3 - .544 * (z + 78); pil.push([x, 0, z, 1, h, 1, 0]); })); // the banking stands on pillars
    track.add(MapFX.inst(new THREE.CylinderGeometry(.6, .7, 1, 8).translate(0, .5, 0), std({ map: tex(conc, 1, 1), roughness: .95 }), pil));
    const fx = MapFX.enhance({ id: "monza", sc, track, world, sun,
      barrier: { z: -11.7, zn: 11.7, belt: "#009246" },
      crowd: { stands: [{ x: -66, w: 44, n: 7, z0: -16, dz: 2, dh: 1.1 }], cols: ["#d3151b", "#e8362a", "#f2c200", "#f4f4f2", "#2a2e38"], density: 1.15 } });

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
  return { create, bg: "#d8e4ee" };
})();
