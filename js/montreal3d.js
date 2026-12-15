// Circuit Gilles Villeneuve (Montreal) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: built on the man-made Île Notre-Dame (St. Lawrence River, Expo 67); a big part of the lap runs beside the Olympic (rowing) Basin;
// the outside wall of the last chicane is the "Wall of Champions" painted "Bienvenue au Québec"; the Biosphere (geodesic sphere) on Île Sainte-Hélène
// and the Montreal skyline are the classic TV backdrop; Canadian + Québec flags; summer green parkland (Parc Jean-Drapeau).
// Layout: track along local +X; far side (−Z): painted wall, lawn + maples, rowing basin with lane lines, pit/Villeneuve building; Biosphere + skyline far behind.
const Montreal = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .56, .7).normalize();
  const SKY = [[0, "#1f6fcb"], [.278, "#3787dc"], [.378, "#5aa5ea"], [.411, "#82bcee"], [.439, "#a8d1f2"], [.461, "#c8e3f6"], [.483, "#e3f1fa"], [.5, "#f3f8fb"], [.51, "#d2dade"], [1, "#a4abae"]];
  const ENV = [[0, "#3a82d4"], [.3, "#7cb6ec"], [.46, "#e2eff9"], [.5, "#f6f9fb"], [.52, "#6f8460"], [1, "#2c3526"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .88;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xd6e6f2, .0009); MapFX.sky(sc, SKY, { warm: "255,226,192", k: .16 });
    sc.add(new THREE.HemisphereLight(0xc8e0fa, 0x6c7e56, .8));
    const sun = new THREE.DirectionalLight(0xfff3dc, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

    // ---- textures
    const asphalt = MapFX.asphalt("#47484d"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#6fa04a" : "#608f3f"; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 40 : 190},${rnd() < .5 ? 90 : 210},${rnd() < .5 ? 30 : 90},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const wall = cv(1024, 128, (g, w, h) => { g.fillStyle = "#ececea"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8141b"; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
      g.fillStyle = "#0b3a8c"; g.font = "bold 72px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("BIENVENUE AU QUÉBEC", w / 2, h / 2 + 4); });
    const water = cv(256, 256, (g, w, h) => { g.fillStyle = "#4d7f9c"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.7)"; [40, 128, 216].forEach(y => { for (let x = 0; x < w; x += 8) g.fillRect(x, y, 4, 2); }); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${.04 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 8 + rnd() * 30, 1); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#c8141b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 46px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("CIRCUIT GILLES VILLENEUVE", w / 2, h / 2 + 3); });
    const canada = cv(300, 150, (g, w, h) => { g.fillStyle = "#d52b1e"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(w / 4, 0, w / 2, h); g.fillStyle = "#d52b1e"; g.beginPath();
      [[0, -50], [10, -30], [26, -36], [20, -10], [40, -18], [36, -2], [50, 4], [24, 22], [28, 36], [4, 30], [4, 54], [-4, 54], [-4, 30], [-28, 36], [-24, 22], [-50, 4], [-36, -2], [-40, -18], [-20, -10], [-26, -36], [-10, -30]].forEach(([x, y]) => g.lineTo(w / 2 + x * .95, h / 2 + y * .9)); g.fill(); });
    const quebec = cv(300, 200, (g, w, h) => { g.fillStyle = "#0055a4"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(w / 2 - 12, 0, 24, h); g.fillRect(0, h / 2 - 12, w, 24); [[75, 50], [225, 50], [75, 150], [225, 150]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y - 24); g.lineTo(x + 14, y); g.lineTo(x, y + 24); g.lineTo(x - 14, y); g.fill(); }); });
    const glass = cv(64, 128, (g, w, h) => { g.fillStyle = "#9fb8cc"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(${rnd() < .5 ? "255,255,255" : "30,50,80"},${.1 + rnd() * .14})`; g.fillRect(0, y, w, 4); } g.fillStyle = "rgba(20,40,70,.22)"; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.55, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, kerbs, "Wall of Champions" barrier, fence
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 17, std({ color: 0x55565a, roughness: .95 }), XC, -.006, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95); });
    const wallMat = std({ map: tex(wall, L / 28, 1), roughness: .8 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), wallMat); b.position.set(XC, .5, s * 8.2); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 4 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3, -8.4); track.add(fence);
    const posts = []; for (let x = -35; x > -425; x -= 5) posts.push([x, 2.5, -8.4]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), posts));

    // ---- lawn, Olympic rowing basin, far bank
    MapFX.patch(grass, { dark: "30,58,20", light: "170,192,104" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 12, lawn(L, 12), XC, -.012, -14.5); plane(L, 70, lawn(L, 70), XC, -.012, 45);
    plane(L, 110, std({ map: tex(water, L / 40, 110 / 40), color: 0xd8e4ea, metalness: .15, roughness: .2, envMapIntensity: .6 }), XC, -.4, -76);
    plane(L, 200, lawn(L, 200), XC, -.02, -231);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x6f8f55, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- pit / Villeneuve building (glass + red banner)
    const pit = new THREE.Group(), wh = std({ color: 0xe4e8eb, roughness: .4 }), gl = std({ color: 0x2f4f6e, metalness: .7, roughness: .15 });
    const pb = new THREE.Mesh(new THREE.BoxGeometry(60, 9, 16), wh), pg = new THREE.Mesh(new THREE.BoxGeometry(60.1, 3.2, 14), gl), pr = new THREE.Mesh(new THREE.BoxGeometry(62, .5, 18), std({ color: 0xc8141b }));
    pb.position.y = 4.5; pg.position.set(0, 5, 1); pr.position.y = 9.2; pb.castShadow = true;
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(36, 36 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 8, 8.1);
    pit.add(pb, pg, pr, bn); pit.position.set(-75, 0, -34); track.add(pit);

    // ---- maples, flags
    const trunks = [], blobs = [], leaf = ["#3f7a38", "#4a8a3f", "#35692f", "#56933f"];
    for (let x = -8; x > -330; x -= 7 + rnd() * 8) { if (x > -108 && x < -2) continue; const z = -12.5 - rnd() * 7, h = 4 + rnd() * 3; trunks.push([x, h / 2, z, 1, h, 1]);
      for (let k = 0; k < 3; k++) { const rr = 2.4 + rnd() * 1.8; blobs.push([x + (rnd() - .5) * 3.6, h + (rnd() - .2) * 1.6, z + (rnd() - .5) * 3.6, rr, rr * .85, rr]); } }
    track.add(instanced(new THREE.CylinderGeometry(.16, .3, 1, 6), std({ color: 0x5a4636, roughness: 1 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), blobs, leaf));
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), mats = [canada, quebec].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -10 - i * 6.5, z = -10.2, gg = new THREE.PlaneGeometry(2.8, i % 2 ? 1.87 : 1.4, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, mats[i % 2 ? 1 : 0]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- backdrop: far bank trees, skyline + Mount Royal, Biosphere, clouds
    const bank = []; for (let i = 0; i < 260; i++) { const rr = 7 + rnd() * 7; bank.push([-1100 + rnd() * 2200, rr * .5, -440 - rnd() * 80, rr, rr * 1.0, rr]); }
    world.add(instanced(new THREE.SphereGeometry(1, 7, 5), std({ roughness: 1 }), bank, ["#3f7a38", "#35692f", "#4a8a3f", "#2f5f2c"]));
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x4f7a47, roughness: 1 })); hill.scale.set(520, 70, 160); hill.position.set(-120, -1, -900); world.add(hill);
    const sky = [], pal = ["#9fb4c8", "#7d97b0", "#b9c7d6", "#6f8aa6", "#a9aeb4", "#c9bfa6"];
    for (let i = 0; i < 90; i++) { const x = -500 + rnd() * 1000, z = -700 - rnd() * 90, hot = x > -150 && x < 250; sky.push([x, -.2, z, 18 + rnd() * 24, 25 + rnd() * (hot ? 120 : 45), 18 + rnd() * 24]); }
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
    world.add(instanced(bGeo, std({ map: tex(glass), roughness: .5, metalness: .25 }), sky, pal));
    const pvm = new THREE.Mesh(new THREE.BoxGeometry(34, 150, 34), std({ map: tex(glass), color: 0xb8c8d8, metalness: .5, roughness: .25 })); pvm.position.set(-20, 75, -690); world.add(pvm);
    const bio = new THREE.Group(), sphG = new THREE.IcosahedronGeometry(38, 3);
    bio.add(new THREE.Mesh(sphG, std({ color: 0xa9bccb, metalness: .7, roughness: .18, flatShading: true, envMapIntensity: 1.2 })), new THREE.LineSegments(new THREE.EdgesGeometry(sphG), new THREE.LineBasicMaterial({ color: 0xe2e8ee })));
    bio.position.set(100, 38, -520); world.add(bio);
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .9, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950], [-800, 160, -1500, 700]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const buoys = [], bc = []; [-42, -58, -74, -90, -106].forEach(z => { for (let x = -24; x > -420; x -= 9) { buoys.push([x, -.36, z, 1, 1, 1, 0]); bc.push((x / 9 | 0) % 2 ? "#f07a1a" : "#f4f4f2"); } }); // rowing-lane buoys (Olympic basin)
    track.add(MapFX.inst(new THREE.SphereGeometry(.22, 6, 4), std({ roughness: .5 }), buoys, bc));
    const fx = MapFX.enhance({ id: "montreal", sc, track, world, sun,
      barrier: { z: -8.2, zn: 8.2, belt: "#c8141b", marshals: [-118, -200, -290] },
      crowd: { stands: [{ x: -75, w: 56, n: 2, z0: -27, dz: 1.3, dh: 0, y0: 9.45 }], cols: ["#d52b1e", "#f4f4f2", "#1f4fa8", "#2a2e38"] },
      water: [{ parent: "track", w: 520, d: 110, x: -200, y: -.37, z: -76, a: .1 }] });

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
  return { create, bg: "#d2e6f4" };
})();
