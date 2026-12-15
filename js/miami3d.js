// Miami International Autodrome – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: temporary circuit on the Hard Rock Stadium grounds (parking lots, flat concrete); the "fake marina" = yachts moored on a blue-painted
// surface; multi-storey Paddock Club; Hard Rock Beach Club (pools + cabanas); palms; teal-and-pink colour scheme; bright Florida sun; US flags.
// Layout: track along local +X; far side (−Z): barrier, palm row, blue "marina" with yachts, Paddock Club, beach club pool; Hard Rock Stadium far behind.
const Miami = (() => {
  const PI = Math.PI, TEAL = "#00b2a9", PINK = "#ff5fa2";
  const SUN = new THREE.Vector3(-.3, .6, .65).normalize();
  const SKY = [[0, "#1f78d0"], [.278, "#2f8de0"], [.378, "#58a9ec"], [.411, "#7dbdf0"], [.439, "#a4d3f4"], [.461, "#c6e4f6"], [.483, "#e2f1fa"], [.5, "#f2f8fb"], [.51, "#d4dcdf"], [1, "#a8aeb0"]];
  const ENV = [[0, "#3a86d8"], [.3, "#7cb8ee"], [.46, "#e2f0fa"], [.5, "#f6f9fb"], [.52, "#8c8a84"], [1, "#35332f"]];
  function mergeGeos(gs) { const P = [], N = []; gs.forEach(g => { const n = g.index ? g.toNonIndexed() : g; P.push(...n.attributes.position.array); N.push(...n.attributes.normal.array); });
    const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); return m; }

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .85;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xdce9f2, .0009); MapFX.sky(sc, SKY, { warm: "255,214,172", k: .2 });
    sc.add(new THREE.HemisphereLight(0xc8e0fa, 0x8a8a80, .8));
    const sun = new THREE.DirectionalLight(0xfff3dc, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

    // ---- textures
    const asphalt = MapFX.asphalt("#4a4b50"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const concrete = cv(256, 256, (g, w, h) => { g.fillStyle = "#b9b6ae"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = 150 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 10},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } g.strokeStyle = "rgba(90,88,82,.45)"; g.lineWidth = 2; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); });
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = TEAL; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.fillRect(0, h * .4, w, h * .2); g.fillStyle = "#f4f4f2"; g.fillRect(0, h * .62, w, h * .08); });
    const water = cv(256, 256, (g, w, h) => { g.fillStyle = "#2f9fe0"; g.fillRect(0, 0, w, h); for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,255,255,${.06 + rnd() * .14})`; g.fillRect(rnd() * w, rnd() * h, 10 + rnd() * 40, 1 + rnd() * 2); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const banner = cv(1024, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, TEAL); gr.addColorStop(1, PINK); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 44px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("MIAMI INTERNATIONAL AUTODROME", w / 2, h / 2 + 3); });
    const stadiumT = cv(1024, 64, (g, w, h) => { g.fillStyle = "#e6eaec"; g.fillRect(0, 0, w, h); g.fillStyle = "#0e8fa0"; g.fillRect(0, h * .55, w, h * .3); g.fillStyle = "#f0701a"; g.fillRect(0, h * .85, w, h * .08); g.fillStyle = "rgba(60,70,80,.35)"; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h * .55); });
    const flagC = cv(260, 160, (g, w, h) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? "#f4f4f4" : "#b22234"; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = "#3c3b6e"; g.fillRect(0, 0, w * .4, h * 7 / 13); g.fillStyle = "#fff"; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) g.fillRect(10 + x * 16, 10 + y * 14, 4, 4); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.55, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, kerbs, teal/pink barrier, fence, concrete ground
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 18, std({ color: 0x5a5b60, roughness: .95 }), XC, -.006, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 9.5); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 4 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-230, 3, -9.7); track.add(fence);
    const posts = []; for (let x = -30; x > -425; x -= 5) posts.push([x, 2.5, -9.7]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), posts));
    MapFX.patch(concrete, { dark: "70,70,72", light: "236,232,220", a: .1 });
    plane(L, 300, std({ map: tex(concrete, L / 10, 30), roughness: .95 }), XC, -.012, -160); plane(L, 70, std({ map: tex(concrete, L / 10, 7), roughness: .95 }), XC, -.012, 45);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0xa9a69e, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.05; world.add(ground);

    // ---- palms (taller, along the barrier)
    const crown = mergeGeos(Array.from({ length: 9 }, (_, k) => { const g = new THREE.ConeGeometry(.34, 5, 4); g.translate(0, 2.5, 0); g.rotateZ(-1.2 - (k % 2) * .25); g.rotateY(k * 2 * PI / 9); return g; }));
    const palms = []; for (let x = -10; x > -330; x -= 8 + rnd() * 3) palms.push({ x, z: -13 + (rnd() - .5), h: 7 + rnd() * 3 });
    track.add(instanced(new THREE.CylinderGeometry(.13, .24, 1, 6), std({ color: 0x8a7a64, roughness: .95 }), palms.map(p => [p.x, p.h / 2, p.z, 1, p.h, 1])));
    track.add(instanced(crown, std({ roughness: .8, side: THREE.DoubleSide }), palms.map(p => [p.x, p.h, p.z, 1 + rnd() * .3, 1, 1 + rnd() * .3, rnd() * 6]), ["#3c8a35", "#4a9a3c", "#2f7a30"]));

    // ---- the "fake marina": blue painted surface + yachts
    plane(150, 40, std({ map: tex(water, 6, 2), roughness: .6 }), -60, .012, -38.5);
    const wh = std({ color: 0xe4e8eb, roughness: .4 }), gl = std({ color: 0x2a4a68, metalness: .7, roughness: .15 });
    const yacht = (x, z, len, rot) => { const g = new THREE.Group(), add = (m, px, py, pz) => { m.position.set(px, py, pz); m.castShadow = true; g.add(m); };
      add(new THREE.Mesh(new THREE.BoxGeometry(len, 3, 7.5), wh), 0, 1.5, 0); add(new THREE.Mesh(new THREE.BoxGeometry(len + .1, .5, 7.6), std({ color: 0x14385a })), 0, 2.2, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(len * .7, 3, 6.2), wh), -len * .08, 4.5, 0); add(new THREE.Mesh(new THREE.BoxGeometry(len * .7 + .1, 1, 6.3), gl), -len * .08, 4.7, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(len * .45, 2.6, 5), wh), -len * .12, 7.3, 0); add(new THREE.Mesh(new THREE.BoxGeometry(len * .45 + .1, .9, 5.1), gl), -len * .12, 7.4, 0);
      add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .15, 5, 6), std({ color: 0xd0d4d8, metalness: .6 })), -len * .12, 11.5, 0);
      g.position.set(x, .01, z); g.rotation.y = rot; g.scale.setScalar(.72); track.add(g); };
    const pont = new THREE.Mesh(new THREE.BoxGeometry(150, .3, 2.2), std({ color: 0xb79a72, roughness: .85 })); pont.position.set(-60, .16, -20.4); pont.receiveShadow = true; track.add(pont); // marina pontoon + bollards
    const bol = []; for (let x = 12; x > -134; x -= 6) bol.push([x, .3, -19.5, 1, 1, 1, 0]);
    track.add(MapFX.inst(new THREE.CylinderGeometry(.14, .18, .6, 8), std({ color: 0xe4e8eb, roughness: .5 }), bol));
    yacht(-12, -26, 20, .02); yacht(-38, -30, 24, -.03); yacht(-70, -26, 20, .03); yacht(-100, -30, 26, -.02); yacht(-135, -27, 22, .02);
    // ---- Paddock Club (two storeys, rooftop terrace) + beach club pool and cabanas
    const pc = new THREE.Group(), pw = 44;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(pw, 7, 16), wh), upper = new THREE.Mesh(new THREE.BoxGeometry(pw - 4, 6.5, 14), wh), gB = new THREE.Mesh(new THREE.BoxGeometry(pw + .1, 3, 14), gl), gU = new THREE.Mesh(new THREE.BoxGeometry(pw - 3.9, 2.8, 12), gl);
    lower.position.y = 3.5; upper.position.y = 10.25; gB.position.set(0, 4, 1.2); gU.position.set(0, 10.6, 1.2); [lower, upper].forEach(m => m.castShadow = true);
    const roofT = new THREE.Mesh(new THREE.BoxGeometry(pw - 3, .5, 15), std({ color: 0xdfe3e6 })); roofT.position.y = 13.7;
    const fas = new THREE.Mesh(new THREE.PlaneGeometry(pw * .6, pw * .6 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); fas.position.set(0, 8, 8.1);
    const pk = new THREE.Mesh(new THREE.BoxGeometry(pw + .6, .4, 17), std({ color: PINK, roughness: .5 })); pk.position.y = 7.2;
    pc.add(lower, upper, gB, gU, roofT, fas, pk); pc.position.set(-150, 0, -90); track.add(pc);
    plane(26, 13, std({ color: 0x38d0e0, roughness: .15, metalness: .2 }), -45, .02, -76);
    for (let i = 0; i < 6; i++) { const c = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 3.2), std({ color: i % 2 ? PINK : 0xf4f4f2, roughness: .7 })), rf = new THREE.Mesh(new THREE.BoxGeometry(4, .3, 4), std({ color: i % 2 ? 0xf4f4f2 : PINK })); rf.position.y = 2.7; body.position.y = 1.3; c.add(body, rf); c.position.set(-34 - i * 4.8, 0, -66); track.add(c); }

    // ---- US flags
    const flags = [], fm = std({ map: ctex(flagC), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }), n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
    for (let i = 0; i < 1 /* one flag per type */; i++) { const x = -12 - i * 7, z = -11.2, gg = new THREE.PlaneGeometry(2.8, 1.72, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fm); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- Hard Rock Stadium far behind (banded bowl, canopy lip, corner spires), light masts, clouds
    const st = new THREE.Group(), stT = tex(stadiumT, 3, 1);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(120, 108, 34, 56, 1, true), std({ map: stT, side: THREE.DoubleSide, roughness: .7 })); bowl.position.y = 17; st.add(bowl);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(126, 122, 4, 56, 1, true), std({ color: 0xf2f4f5, side: THREE.DoubleSide, roughness: .5 })); lip.position.y = 36; st.add(lip);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const sp = new THREE.Mesh(new THREE.BoxGeometry(5, 90, 5), std({ color: 0xf2f4f5, roughness: .5 })); sp.position.set(a * 92, 45, b * 92); st.add(sp);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 3), new THREE.MeshBasicMaterial({ color: 0xfff6dc })); lamp.position.set(a * 92, 88, b * 92); st.add(lamp); });
    st.position.set(70, 0, -470); world.add(st);
    const masts = []; for (let i = 0; i < 8; i++) masts.push([-400 + i * 140 + rnd() * 40, 15, -330 - rnd() * 60, 1, 30, 1]);
    world.add(instanced(new THREE.CylinderGeometry(.5, .7, 1, 6), std({ color: 0xc8ccd0, metalness: .5, roughness: .5 }), masts));
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .9, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950], [-800, 160, -1500, 700]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "miami", sc, track, world, sun,
      barrier: { z: -9.5, zn: 9.5, belt: "#ff4fa0", marshals: [-150, -236, -320] },
      crowd: { stands: [{ x: -150, w: 38, n: 2, z0: -84, dz: 1.4, dh: 0, y0: 13.95 }], cols: ["#ff4fa0", "#38d0e0", "#f4f4f2", "#f2c230"] },
      water: [{ parent: "track", w: 150, d: 40, x: -60, y: .03, z: -38.5, a: .12 }],
      light: { warm: .12 } });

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
  return { create, bg: "#d6e8f4" };
})();
