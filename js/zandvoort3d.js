// Circuit Zandvoort (Netherlands) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: seaside circuit among the North Sea sand dunes (dunes act as natural grandstands); two heavily banked corners (Hugenholtz T3, Arie Luyendyk T14, ~18–19°);
// a "sea of orange" for Verstappen, Dutch flags; windy coastal weather with fast clouds.
// Layout: track along local +X; far side (−Z): banked corner ramp (left-centre), orange grandstand, dune hills with beach grass (right), North Sea + wind turbines far behind.
const Zandvoort = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .52, .74).normalize();
  const SKY = [[0, "#2e78c8"], [.278, "#4a90da"], [.378, "#72aee6"], [.411, "#94c2ec"], [.439, "#b6d4ee"], [.461, "#d0e1ee"], [.483, "#e6eef3"], [.5, "#f2f5f5"], [.51, "#d4dad8"], [1, "#a8b0a6"]];
  const ENV = [[0, "#4a86d0"], [.3, "#86b6e8"], [.46, "#e4eef6"], [.5, "#f6f8f6"], [.52, "#b0a276"], [1, "#3a3424"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .86;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xd8e2e8, .0009); MapFX.sky(sc, SKY, { warm: "255,230,202", k: .12 });
    sc.add(new THREE.HemisphereLight(0xcfe0f2, 0xb0a070, .9));
    const sun = new THREE.DirectionalLight(0xfff2de, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (base, n, lo, hi, s = 128) => cv(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 36},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#4a4b50"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff6a00"; g.fillRect(0, h * .32, w, h * .3); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(225,226,228,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#ee6a0a"; g.fillRect(0, 0, w, h); const cols = ["#ff8a1f", "#f4f4f2", "#ffb347", "#1d3a7c", "#d9d9d9"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(80,30,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .78) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#ff6a00"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 44px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("CIRCUIT ZANDVOORT · DUTCH GP", w / 2, h / 2 + 3); });
    const dutch = cv(300, 200, (g, w, h) => { g.fillStyle = "#ae1c28"; g.fillRect(0, 0, w, h / 3); g.fillStyle = "#fff"; g.fillRect(0, h / 3, w, h / 3); g.fillStyle = "#21468b"; g.fillRect(0, 2 * h / 3, w, h / 3 + 1); });
    const orange = cv(300, 200, (g, w, h) => { g.fillStyle = "#ff6a00"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 90px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1", w / 2, h / 2 + 6); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.92)"); gr.addColorStop(.55, "rgba(246,248,250,.5)"); gr.addColorStop(1, "rgba(246,248,250,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, kerbs, orange/white barrier, fence, sand
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 4, std({ map: tex(speck("#b8a06a", 2600, 130, 200), L / 6, .6), roughness: 1 }), XC, -.004, s * 9.2); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 11.7); b.receiveShadow = true; track.add(b); });
    const sand = (w, d) => std({ map: tex(MapFX.patch(speck("#b39a62", 3200, 120, 190, 256), { dark: "120,100,60", light: "230,214,170", a: .12 }), w / 14, d / 14), roughness: 1 });
    plane(L, 300, sand(L, 300), XC, -.012, -162); plane(L, 70, sand(L, 70), XC, -.012, 48);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0xa89050, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- banked corner ramp (≈19°) with fence on top, orange grandstand
    const a = .33, rampTex = std({ map: tex(asphalt, 3.5, 2), roughness: .86 });
    const ramp = new THREE.Mesh(new THREE.PlaneGeometry(70, 17), rampTex); ramp.rotation.x = -PI / 2 + a; ramp.position.set(-150, 17 * .5 * Math.sin(a), -12.6 - 17 * .5 * Math.cos(a)); ramp.receiveShadow = true; track.add(ramp);
    const rline = new THREE.Mesh(ramp.geometry, MapFX.rubberMat(.24)); rline.rotation.copy(ramp.rotation); rline.position.copy(ramp.position); rline.position.y += .03; track.add(rline);
    const rk = new THREE.Mesh(new THREE.PlaneGeometry(70, 1), std({ map: tex(kerb, 44, 1), roughness: .6 })); rk.rotation.x = -PI / 2 + a; rk.position.set(-150, .06, -12.9); track.add(rk);
    const rf = new THREE.Mesh(new THREE.BoxGeometry(70, 1, .4), std({ color: 0xe8e8e4, roughness: .8 })); rf.position.set(-150, 17 * Math.sin(a) + .6, -12.6 - 17 * Math.cos(a)); track.add(rf);
    const gs = new THREE.Group(), W = 40, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xf2f3f5, roughness: .55 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -17 - i * 2 - 1); gs.add(b); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 4, .6, 20), white); roof.position.set(0, 12, -27); roof.rotation.x = .06; roof.castShadow = true; gs.add(roof);
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.6, 12, .6), steel); c.position.set(k * (W + 4) / 4, 6, -17); gs.add(c); }
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11, -16.9); gs.add(bn);
    gs.position.x = -66; track.add(gs);
    const FL = 300, ft = tex(fenceT, FL / .55, 4.5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-230, 3.2, -11.9); track.add(fence);

    // ---- dunes with beach grass, pines, North Sea + wind turbines
    const dz = [[-150, -90, 130, 14, 40], [-260, -120, 150, 18, 50], [-40, -150, 160, 20, 60], [60, -120, 110, 14, 40], [-120, -210, 260, 26, 70], [-360, -200, 200, 22, 60]];
    dz.forEach(([x, z, sx, sy, sz], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, PI * 2, 0, PI / 2), std({ color: [0xa88e54, 0xa28850, 0xb09658, 0x9c824a, 0xa68c52, 0x967e46][i], roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -.5, z); track.add(m); });
    const tuft = new THREE.ConeGeometry(1, 1, 5); tuft.translate(0, .5, 0); const tf = [];
    for (let i = 0; i < 520; i++) { const [hx, hz, sx, sy, sz] = dz[rnd() * dz.length | 0], dx = (rnd() * 2 - 1) * .95, dy = (rnd() * 2 - 1) * .95, q = 1 - dx * dx - dy * dy; if (q <= .03) continue; tf.push([hx + dx * sx, sy * Math.sqrt(q) - .6, hz + dy * sz, .7 + rnd() * .6, 1.4 + rnd() * 1.4, .7 + rnd() * .6]); }
    track.add(instanced(tuft, std({ roughness: 1 }), tf, ["#8a8a44", "#76833c", "#9a9650", "#66763a"]));
    const pines = [], canopies = []; for (let i = 0; i < 40; i++) { const x = -rnd() * 380, z = -40 - rnd() * 100, h = 5 + rnd() * 4; pines.push([x, h / 2, z, 1, h, 1]); canopies.push([x, h + .8, z, 3 + rnd(), 1.4, 3 + rnd()]); }
    track.add(instanced(new THREE.CylinderGeometry(.14, .26, 1, 6), std({ color: 0x5a4636, roughness: 1 }), pines));
    track.add(instanced(new THREE.SphereGeometry(1, 9, 6), std({ roughness: .95 }), canopies, ["#3a5f34", "#2f5230", "#46703a"]));
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 900), std({ color: 0x4f7f98, metalness: .2, roughness: .25, envMapIntensity: .6 })); sea.rotation.x = -PI / 2; sea.position.set(0, -.3, -800); world.add(sea);
    const turbines = [], tm = std({ color: 0xf4f6f8, roughness: .5 });
    [[-300, -820], [-100, -850], [120, -830], [330, -860], [540, -840]].forEach(([x, z]) => { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.8, 70, 8), tm); pole.position.y = 35; const rotor = new THREE.Group(); rotor.position.set(0, 70, 3);
      for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 36, .5), tm); bl.position.y = 18; const arm = new THREE.Group(); arm.rotation.z = k * 2 * PI / 3; arm.add(bl); rotor.add(arm); }
      g.add(pole, rotor); g.position.set(x, 0, z); world.add(g); turbines.push(rotor); });

    // ---- flags (Dutch + orange), clouds
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [dutch, orange].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -12.8, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i % 2]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .9, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950], [-800, 160, -1500, 700]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "zandvoort", sc, track, world, sun,
      barrier: { z: -11.7, zn: 11.7, belt: "#ff6a00", tyres: [-46, -232, -300], marshals: [-32, -112, -250, -330] },
      crowd: { stands: [{ x: -66, w: 40, n: 7, z0: -17, dz: 2, dh: 1.1 }], cols: ["#ff6a00", "#ff8a1f", "#ffb347", "#f4f4f2", "#21468b"], density: 1.1 },
      water: [{ parent: "world", w: 3000, d: 900, x: 0, y: -.27, z: -800, a: .1 }], clouds: { speed: 7 } });

    function update(now, car) {
      const t = now * .001; turbines.forEach((r2, i) => { r2.rotation.z = -t * .5 - i; });
      flags.forEach(f => { const p = f.gg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (f.base[i * 3] * Math.SQRT1_2 - f.base[i * 3 + 2] * Math.SQRT1_2) / 2.8, d = (Math.sin(u * 6 - t * 3.3 + f.ph) * .16 + Math.sin(u * 11 - t * 5.2 + f.ph * 1.7) * .035) * u;
        p.setXYZ(i, f.base[i * 3] + n.x * d, f.base[i * 3 + 1] + Math.sin(u * 5 - t * 3 + f.ph) * .05 * u, f.base[i * 3 + 2] + n.z * d); } p.needsUpdate = true; f.gg.computeVertexNormals(); });
      clouds.forEach((c, i) => { c.position.x += .1 * (1 + i * .1); if (c.position.x > 1400) c.position.x = -1400; });
      fx.update(now);
      if (car) { const w = car.getWorldPosition(MapFX.wp); sun.target.position.copy(w); sun.position.copy(w).addScaledVector(SUN, 60); }
    }
    const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
    update(0, null);
    return { track, update, dress };
  }
  return { create, bg: "#d6e4ee" };
})();
