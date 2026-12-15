// Albert Park Circuit (Melbourne) – simple procedural 3D diorama (Three.js r128), same layout/API as js/baku3d.js.
// What makes Albert Park recognisable: the circuit is public road around Albert Park Lake, ~3 km south of the Melbourne CBD.
// So: a silver lake with sailing boats, the CBD skyline across the water (gold-topped Eureka Tower), the palm-lined Lakeside Drive,
// eucalyptus/gum trees, mown lawn, temporary concrete barriers + debris fencing and a named grandstand. Bright late-summer (March) light.
// Layout: track runs along local +X, the lake is on the far side (−Z); everything far away lives in world space behind the cars.
const Albert = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .52, .72).normalize(); // direction TO the sun: high, behind-left of the camera
  const SKY = [[0, "#2563b8"], [.278, "#3f84d4"], [.378, "#5f9fe0"], [.411, "#79b0e6"], [.439, "#9cc4ec"], [.461, "#bcd6ee"], [.483, "#d6e6f4"], [.5, "#e6eef6"], [.51, "#cfdbe6"], [1, "#8fa7b8"]];
  const ENV = [[0, "#4a86d0"], [.3, "#8db8e6"], [.46, "#dfeaf5"], [.5, "#f2f6fa"], [.52, "#5f7a48"], [1, "#2a3a22"]];

  function mergeGeos(gs) { const P = [], N = []; gs.forEach(g => { const n = g.index ? g.toNonIndexed() : g; P.push(...n.attributes.position.array); N.push(...n.attributes.normal.array); });
    const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); m.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); return m; }

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .88;
    sc.environment = envMap(r, ENV, [[110, .4], [370, .4]]); sc.fog = new THREE.FogExp2(0xc8dcef, .0008); MapFX.sky(sc, SKY, { warm: "255,222,182", k: .2 });
    sc.add(new THREE.HemisphereLight(0xbfd9ff, 0x5c7a40, .7));
    const sun = new THREE.DirectionalLight(0xfff0d6, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);

    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, X0 = -460, XC = X0 + L / 2;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };

    // ---- textures
    const asphalt = MapFX.asphalt("#44454a"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#79a74e" : "#6a9843"; g.fillRect(i * 64, 0, 64, h); }
      for (let i = 0; i < 3500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 40 : 200},${rnd() < .5 ? 90 : 220},${rnd() < .5 ? 30 : 90},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#eceeef"; g.fillRect(0, 0, w, h); g.fillStyle = "#16357a"; g.fillRect(0, h * .36, w, h * .26); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#233c7a"; g.fillRect(0, 0, w, h); const cols = ["#e8423a", "#f4f4f2", "#f2c230", "#ee8a2c", "#2fb6a8", "#f4f4f2", "#c9d2e6"];
      for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(10,20,50,.5)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .72) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 64, (g, w, h) => { g.fillStyle = "#16357a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 40px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("AUSTRALIAN GRAND PRIX  ·  MELBOURNE", w / 2, h / 2 + 2); });
    const glass = cv(64, 128, (g, w, h) => { g.fillStyle = "#9fb6cb"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = `rgba(${rnd() < .5 ? "255,255,255" : "30,50,80"},${.1 + rnd() * .14})`; g.fillRect(0, y, w, 4); } g.fillStyle = "rgba(20,40,70,.22)"; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); });
    const glitter = cv(256, 256, (g, w, h) => { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.1 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 26, 1 + rnd() * 1.4); } });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.55, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track surface, kerbs, barriers, debris fence
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 17, std({ color: 0x55565a, roughness: .95 }), XC, -.006, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95); });
    const bandMat = std({ map: tex(band), roughness: .75 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 8); b.receiveShadow = true; track.add(b); });
    const FL = 400, FX = -220, ft = tex(fenceT, FL / .55, 4.2 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.2), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(FX, 3.1, -8.1); track.add(fence);
    const posts = []; for (let x = -20; x > -420; x -= 5) posts.push([x, 2.6, -8.1]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5.2, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), posts));
    const rail = new THREE.Mesh(new THREE.BoxGeometry(FL, .08, .08), std({ color: 0x8f949c, metalness: .7, roughness: .4 })); rail.position.set(FX, 5.2, -8.1); track.add(rail);

    // ---- lawn, footpath, lake embankment
    MapFX.patch(grass, { dark: "34,62,20", light: "176,196,110" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 22.5, lawn(L, 22.5), XC, -.012, -19.75);
    plane(L, 70, lawn(L, 70), XC, -.012, 43);
    plane(L, 2.4, std({ color: 0xcfc5ad, roughness: .95 }), XC, -.004, -10.6);
    const emb = new THREE.Mesh(new THREE.BoxGeometry(L, .9, 1), std({ color: 0x8f9296, roughness: .95 })); emb.position.set(XC, -.45, -31.3); track.add(emb);

    // ---- Lakeside Drive palms
    const crown = mergeGeos(Array.from({ length: 9 }, (_, k) => { const g = new THREE.ConeGeometry(.32, 4.6, 4); g.translate(0, 2.3, 0); g.rotateZ(-1.25 - (k % 2) * .25); g.rotateY(k * 2 * PI / 9); return g; }));
    const inGS = x => (x > -106 && x < -54) || (x > -166 && x < -134);
    const palms = []; for (let x = -12; x > -330; x -= 7.5 + rnd() * 2.5) if (!inGS(x)) palms.push({ x, z: -12.4 + (rnd() - .5) * .8, h: 5.5 + rnd() * 2.5 });
    track.add(instanced(new THREE.CylinderGeometry(.11, .2, 1, 6), std({ color: 0x6b5a44, roughness: .95 }), palms.map(p => [p.x, p.h / 2, p.z, 1, p.h, 1])));
    track.add(instanced(crown, std({ roughness: .8, side: THREE.DoubleSide }), palms.map(p => [p.x, p.h, p.z, 1 + rnd() * .3, 1, 1 + rnd() * .3, rnd() * 6]), ["#3e7d2e", "#4b8a34", "#367428"]));

    // ---- eucalyptus / gum trees
    const trunks = [], blobs = [];
    for (let x = -30; x > -330; x -= 10 + rnd() * 9) { if (inGS(x)) continue; const z = -15.5 - rnd() * 11, h = 6 + rnd() * 4;
      trunks.push([x, h / 2, z, 1, h, 1]); for (let k = 0; k < 3; k++) { const rr = 2 + rnd() * 1.6; blobs.push([x + (rnd() - .5) * 4, h + (rnd() - .2) * 2.5, z + (rnd() - .5) * 4, rr, rr * .8, rr]); } }
    track.add(instanced(new THREE.CylinderGeometry(.18, .3, 1, 6), std({ color: 0xa99f8c, roughness: .9 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), blobs, ["#3d5f31", "#33542b", "#486b3a", "#2d4f27"]));

    // ---- grandstands (stepped seating, white roof, banner)
    const stand = (cx, w) => { const g = new THREE.Group(), sm = std({ map: tex(seats, w / 6, 1), roughness: .9 });
      for (let i = 0; i < 6; i++) { const h = .9 * (i + 1), b = new THREE.Mesh(sbox(w, h, 1.8, 6), sm); b.position.set(0, h / 2, -14 - i * 1.8 - .9); g.add(b); }
      const wm = std({ color: 0x1d2e5c, roughness: .9 }); const back = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 9, .6), wm); back.position.set(0, 4.5, -26); g.add(back);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 2, .35, 11), std({ color: 0xf2f3f5, roughness: .6 })); roof.position.set(0, 8.7, -19.5); roof.rotation.x = .06; g.add(roof);
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, (w + 2) * 64 / 1024 * 1.6), new THREE.MeshBasicMaterial({ map: (() => { const t = new THREE.CanvasTexture(banner); t.encoding = THREE.sRGBEncoding; return t; })() })); bm.position.set(0, 8.2, -13.9); g.add(bm);
      [-1, -.34, .34, 1].forEach(k => { const c = new THREE.Mesh(new THREE.BoxGeometry(.3, 8.6, .3), std({ color: 0xd8dade, metalness: .5, roughness: .4 })); c.position.set(k * w / 2, 4.3, -14.2); g.add(c); });
      g.position.x = cx; track.add(g); };
    stand(-80, 46); stand(-150, 30);

    // ---- world: lake, far shore, skyline, boats, clouds
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), std({ color: 0x4f86ad, metalness: .2, roughness: .14, envMapIntensity: .65 })); lake.rotation.x = -PI / 2; lake.position.y = -.7; world.add(lake);
    const gt = tex(glitter, 60, 60); gt.encoding = THREE.LinearEncoding;
    const glit = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false })); glit.rotation.x = -PI / 2; glit.position.y = -.65; world.add(glit);
    const shore = new THREE.Mesh(new THREE.PlaneGeometry(5000, 460), std({ color: 0x5f8a44, roughness: 1 })); shore.rotation.x = -PI / 2; shore.position.set(0, -.2, -690); world.add(shore);
    const park = []; for (let i = 0; i < 280; i++) { const rr = 10 + rnd() * 9; park.push([-1300 + rnd() * 2600, rr * .35, -560 - rnd() * 90, rr, rr * .75, rr]); }
    world.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: 1 }), park, ["#2f5a2c", "#3b6a34", "#284f2a", "#47763a"]));
    // Melbourne CBD skyline
    const sky = [], pal = ["#9fb4c8", "#7d97b0", "#b9c7d6", "#6f8aa6", "#a9aeb4", "#c9bfa6"];
    for (let i = 0; i < 90; i++) { const x = -650 + rnd() * 1500, z = -680 - rnd() * 120, hot = x > -80 && x < 420; sky.push([x, -.2, z, 18 + rnd() * 22, 26 + rnd() * (hot ? 95 : 40), 18 + rnd() * 22]); }
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
    world.add(instanced(bGeo, std({ map: tex(glass), roughness: .5, metalness: .25 }), sky, pal));
    const eureka = new THREE.Group(), eg = new THREE.Mesh(new THREE.BoxGeometry(34, 140, 34), std({ map: tex(glass, 3, 14), color: 0x3a5478, metalness: .65, roughness: .22 })); eg.position.y = 70; eureka.add(eg);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 128, .8), std({ color: 0xb8241c, roughness: .45 })); stripe.position.set(7, 64, 17.2); eureka.add(stripe); // Eureka's red "blood" stripe
    const gold = new THREE.Mesh(new THREE.BoxGeometry(34.6, 22, 34.6), std({ color: 0xd9a830, metalness: .7, roughness: .25, emissive: 0x4a3410, emissiveIntensity: .4 })); gold.position.y = 151; eureka.add(gold);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(.3, 1, 22, 6), std({ color: 0xd9dde2, metalness: .6, roughness: .3 })); spire.position.y = 173; eureka.add(spire);
    eureka.position.set(150, -.2, -690); world.add(eureka);
    const rialto = new THREE.Mesh(new THREE.BoxGeometry(30, 118, 30), std({ map: tex(glass), color: 0x9fb4c8, metalness: .5, roughness: .25 })); rialto.position.set(50, 59, -700); world.add(rialto);
    // sailing boats
    const sailG = new THREE.BufferGeometry(); sailG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 8.5, 0, 0, 0, 4.6], 3)); sailG.computeVertexNormals();
    const hullM = std({ color: 0xf2f3f5, roughness: .5 }), sailM = std({ color: 0xffffff, roughness: .8, side: THREE.DoubleSide }), boats = [];
    [[-120, -170], [-40, -240], [60, -190], [140, -300], [230, -250], [-200, -330], [20, -400], [-90, -120]].forEach(([x, z], i) => {
      const b = new THREE.Group(), hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, .8, 6.5), hullM); hull.position.y = .4; b.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 9, 6), std({ color: 0xcfd2d6, metalness: .6 })); mast.position.set(0, 4.5, .4); b.add(mast);
      const sail = new THREE.Mesh(sailG, i % 3 === 0 ? std({ color: 0xc8312b, roughness: .8, side: THREE.DoubleSide }) : sailM); sail.position.set(0, .8, -1.4); b.add(sail);
      b.position.set(x, -.45, z); b.rotation.y = rnd() * 6; b.scale.setScalar(1.8); world.add(b); boats.push(b); });
    // clouds
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .9, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 800], [-150, 330, -1700, 900], [260, 190, -1650, 700], [620, 300, -1600, 850], [-800, 160, -1500, 600], [20, 450, -1800, 1000]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "albert", sc, track, world, sun,
      barrier: { z: -8, zn: 8, belt: "#16357a", marshals: [-30, -118, -204, -292] },
      crowd: { stands: [{ x: -80, w: 46, n: 6, z0: -14, dz: 1.8, dh: .9 }, { x: -150, w: 30, n: 6, z0: -14, dz: 1.8, dh: .9 }], cols: ["#e8423a", "#f4f4f2", "#f2c230", "#2fb6a8", "#16357a"] },
      props: [{ kind: "bush", n: 44, x: [-24, -420], z: [-27, -30.4], s: [.6, 1.4] }] });
    fx.add(t => { gold.material.emissiveIntensity = .4 + .1 * Math.sin(t * .6); });   // Eureka's gold crown catching the light

    function update(now, car) {
      const t = now * .001; clouds.forEach((c, i) => { c.position.x += .08 * (1 + i * .1); if (c.position.x > 1400) c.position.x = -1400; });
      boats.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.1 + i) * .04; });
      gt.offset.x = (t * .004) % 1; gt.offset.y = (t * .0015) % 1;
      fx.update(now);
      if (car) { const w = car.getWorldPosition(MapFX.wp); sun.target.position.copy(w); sun.position.copy(w).addScaledVector(SUN, 60); }
    }
    const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
    update(0, null);
    return { track, update, dress };
  }
  return { create, bg: "#9fc2e8" };
})();
