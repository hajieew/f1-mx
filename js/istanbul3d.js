// Istanbul Park (Tuzla, Türkiye) – procedural 3D diorama (Three.js r128), same API as the other map files; reuses Baku.util.
// Research notes: the circuit sits in the dry, rolling hills of Tuzla on the Asian side of Istanbul (anti-clockwise, 5.338 km,
// famous multi-apex Turn 8); a big main grandstand with red seats; Turkish red pines on the slopes; on the horizon the city
// skyline – mosque domes and pencil minarets, Levent towers. Golden hour, blue Bosphorus sky.
// Layout: track along local +X; far side (−Z): barrier + fence. Home crop puts the car on the right and the UI text on the left,
// so the left of the frame stays calm (soft hills, pines), and the busy bits (grandstand, flags, skyline) sit centre-right.
const Istanbul = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.5, .3, .81).normalize(); // to the sun: low, behind-left of the camera
  const SKY = [[0, "#1b4f9e"], [.25, "#2f6cc0"], [.35, "#5b93d6"], [.41, "#93b8e2"], [.445, "#c9cfd8"], [.468, "#f0d2ae"], [.488, "#ffc98e"], [.5, "#ffb878"], [.51, "#dca67c"], [1, "#9a7a5c"]];
  const ENV = [[0, "#3a6cb6"], [.28, "#86aede"], [.42, "#efcaa8"], [.48, "#ffb46e"], [.5, "#ffa058"], [.52, "#7a5e40"], [1, "#2a2218"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .88;
    sc.environment = envMap(r, ENV, [[430, .4]]); sc.fog = new THREE.FogExp2(0xe2c39e, .0012); skyDome(sc, SKY);
    sc.add(new THREE.HemisphereLight(0x96b6e2, 0x7a6040, .6));
    const sun = new THREE.DirectionalLight(0xffb26a, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 130 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const add = (geo, mat, x, y, z, parent = track) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

    // ---- textures
    const asphalt = cv(256, 256, (g, w, h) => { g.fillStyle = "#3e3f44"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const v = 50 + rnd() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},${.18 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });
    const kerb = cv(128, 32, (g, w, h) => { g.fillStyle = "#d3151b"; g.fillRect(0, 0, w / 2, h); g.fillStyle = "#f4f4f2"; g.fillRect(w / 2, 0, w / 2, h); });
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#f2f2f0"; g.fillRect(0, 0, w, h); g.fillStyle = "#e30a17"; g.fillRect(0, h * .34, w, h * .26); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(222,224,228,.95)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const dry = cv(256, 256, (g, w, h) => { g.fillStyle = "#b39a5e"; g.fillRect(0, 0, w, h); // sun-dried grass: straw + olive tufts
      for (let i = 0; i < 4200; i++) { const k = rnd(); g.fillStyle = k < .45 ? `rgba(222,196,130,${.15 + rnd() * .25})` : k < .8 ? `rgba(120,104,58,${.15 + rnd() * .25})` : `rgba(96,110,52,${.2 + rnd() * .25})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 4); } });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#b4121c"; g.fillRect(0, 0, w, h); const cols = ["#e30a17", "#f4f4f2", "#e30a17", "#ff5a3a", "#2a2e38", "#e30a17"];
      for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(60,0,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .55) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const turkey = cv(300, 200, (g, w, h) => { // ay yıldız: crescent + five-point star (proportions after the flag law, G = height)
      g.fillStyle = "#e30a17"; g.fillRect(0, 0, w, h); const G = h;
      g.fillStyle = "#fff"; g.beginPath(); g.arc(.5 * G, h / 2, .25 * G, 0, 2 * PI); g.fill();
      g.fillStyle = "#e30a17"; g.beginPath(); g.arc(.5625 * G, h / 2, .2 * G, 0, 2 * PI); g.fill();
      const sx = .5625 * G + .2 * G + .3333 * G * .5 - .02 * G, R = .125 * G; g.fillStyle = "#fff"; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = PI + i * PI / 5, rr = i % 2 ? R * .382 : R; g.lineTo(sx + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.closePath(); g.fill(); });
    const chequer = cv(300, 200, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { g.fillStyle = (x + y) % 2 ? "#111" : "#f4f4f2"; g.fillRect(x * 50, y * 50, 50, 50); } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#e30a17"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 42px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("ISTANBUL PARK · TÜRKİYE", w / 2, h / 2 + 3); });
    const cityTex = lit => cv(64, 128, (g, w, h) => { g.fillStyle = lit ? "#000" : "#e9dcc4"; g.fillRect(0, 0, w, h); seed2 = 7;
      for (let y = 6; y < h - 4; y += 10) for (let x = 4; x < w - 4; x += 9) { const on = rnd2() < .14; if (lit && !on) continue; g.fillStyle = on ? "#ffc070" : "#5d6878"; g.fillRect(x, y, 5, 6); } });
    let seed2 = 7; const rnd2 = () => (seed2 = seed2 * 16807 % 2147483647) / 2147483647; // same window layout for map + emissive map
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,238,216,.8)"); gr.addColorStop(.55, "rgba(250,210,180,.35)"); gr.addColorStop(1, "rgba(250,200,170,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, kerbs, barrier, fence
    plane(L, 13.2, std({ map: tex(asphalt, L / 10, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .14, depthWrite: false }), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = add(new THREE.BoxGeometry(L, 1.0, .55), bandMat, XC, .5, s * 11.7); b.castShadow = true; });
    const FL = 400, ft = tex(fenceT, FL / .55, 4.2 / .55); ft.encoding = THREE.LinearEncoding;
    add(new THREE.PlaneGeometry(FL, 4.2), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 }), -205, 3.1, -11.9);
    const fp = []; for (let x = 0; x > -405; x -= 5) fp.push([x, 2.6, -11.9]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5.2, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    const lawn = (w, d) => std({ map: tex(dry, w / 14, d / 14), roughness: 1 });
    plane(L, 4, lawn(L, 4), XC, -.004, -9.2); plane(L, 4, lawn(L, 4), XC, -.004, 9.2);
    plane(L, 300, lawn(L, 300), XC, -.012, -162); plane(L, 70, lawn(L, 70), XC, -.012, 48);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0xa48c58, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- main grandstand (centre-right, behind the car): red seats, white cantilever roof, banner
    const gs = new THREE.Group(), W = 40, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xf2f3f5, roughness: .5 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 8; i++) { const h = 1.05 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -15 - i * 2 - 1); gs.add(b); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 4, .5, 21), white); roof.position.set(0, 12.6, -25); roof.rotation.x = .08; roof.castShadow = true; gs.add(roof);
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.6, 13, .6), steel); c.position.set(k * (W + 4) / 4, 6.5, -32); gs.add(c); }
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11.6, -14.6); gs.add(bn);
    gs.position.set(7, 0, -10); track.add(gs);

    // ---- Tuzla hills (calm, left of frame) + red pines + a few umbrella pines
    const HILLS = [[-60, -70, 80, 5, 34], [-130, -62, 70, 7, 30], [-200, -84, 100, 9, 40], [-30, -130, 90, 7, 40], [-270, -115, 120, 11, 50]]; // [x, z, radiusX, height, radiusZ] – low, so the skyline shows above them
    const hillMat = std({ map: tex(dry, 6, 3), roughness: 1, color: 0xe6d6b0 });
    HILLS.forEach(([x, z, rx, h, rz]) => {
      const m = add(new THREE.SphereGeometry(1, 32, 12, 0, PI * 2, 0, PI / 2), hillMat, x, -.2, z); m.scale.set(rx, h, rz); });
    const hillY = (x, z) => HILLS
      .reduce((m, [hx, hz, rx, h, rz]) => Math.max(m, h * Math.sqrt(Math.max(0, 1 - ((x - hx) / rx) ** 2 - ((z - hz) / rz) ** 2))), 0);
    const trunks = [], cones = [], ups = [];
    for (let i = 0; i < 150; i++) { const x = -30 - rnd() * 320, z = -24 - rnd() * 110, y = hillY(x, z) - .3, h = 4 + rnd() * 4;
      if (x > -36 && z > -40) continue;
      if (rnd() < .78) { trunks.push([x, y + h * .2, z, .6, h * .4, .6]); cones.push([x, y + h * .6, z, h * .24, h * .7, h * .24]); }
      else { trunks.push([x, y + h * .35, z, .5, h * .7, .5]); ups.push([x, y + h * .75, z, h * .38, h * .14, h * .38]); } }
    track.add(instanced(new THREE.CylinderGeometry(.18, .3, 1, 6), std({ color: 0x5a4632, roughness: 1 }), trunks));
    const coneM = instanced(new THREE.ConeGeometry(1, 1, 8), std({ roughness: .95, envMapIntensity: .3 }), cones, ["#08130a", "#0a170b", "#061008", "#0d1c0c"]); coneM.castShadow = true; track.add(coneM);
    track.add(instanced(new THREE.SphereGeometry(1, 10, 6), std({ roughness: .95, envMapIntensity: .3 }), ups, ["#0b1a09", "#081407"]));
    const far = []; for (let i = 0; i < 90; i++) far.push([-900 + rnd() * 600, 0, -380 - rnd() * 160, 60 + rnd() * 90, 5 + rnd() * 7, 40 + rnd() * 50]);
    world.add(instanced(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI / 2), std({ roughness: 1 }), far, ["#9c8556", "#a48e5e", "#8f7a4e"]));
    const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x8c7a5c, roughness: 1 })); ridge.scale.set(1500, 12, 140); ridge.position.set(200, -1, -560); world.add(ridge);

    // ---- Istanbul skyline on the horizon (centre-right): blocks with lit windows, Levent towers, mosques with domes + minarets
    const city = [], tw = [];
    for (let i = 0; i < 240; i++) { const x = -420 + rnd() * 760, z = -560 - rnd() * 160; city.push([x, -1, z, 10 + rnd() * 16, 12 + rnd() * 22, 10 + rnd() * 16]); }
    for (let i = 0; i < 12; i++) tw.push([240 + rnd() * 200, -1, -700 - rnd() * 80, 14 + rnd() * 8, 60 + rnd() * 70, 14 + rnd() * 8]);
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
    world.add(instanced(bGeo, std({ map: ctex(cityTex(false)), emissiveMap: ctex(cityTex(true)), emissive: 0xffb860, emissiveIntensity: .6, roughness: .9 }), city, ["#efe2c8", "#e2d0b0", "#f4ece0", "#d8c8b0"]));
    world.add(instanced(bGeo, std({ color: 0xb8ccdc, metalness: .8, roughness: .15 }), tw));
    const stoneM = std({ color: 0xe4dccb, roughness: .8 }), leadM = std({ color: 0x8e9aa4, metalness: .5, roughness: .45 });
    const domes = [], semis = [], minarets = [], tips = [], balc = [], bases = [];
    [[-80, -560, 1.4, 4], [-20, -600, 1.9, 6], [45, -550, 1.5, 6], [-150, -610, 1.2, 2], [105, -620, 1.3, 4]].forEach(([x, z, s, nm]) => { // [x, z, scale, minarets]
      const D = 14 * s; bases.push([x, -1, z, D * 2.6, D * .9, D * 2.6]); domes.push([x, D * .9 - 1, z, D, D * .95, D]);
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => semis.push([x + a * D, D * .9 - 1, z + b * D, D * .55, D * .5, D * .55]));
      const mh = D * 2.6, off = D * 1.7; // minarets ≈ 1.4 × the dome top (Süleymaniye-like)
      [[-off, -off], [off, -off], [-off, off], [off, off], [-off * 1.5, 0], [off * 1.5, 0]].slice(0, nm).forEach(([a, b]) => { minarets.push([x + a, mh / 2 - 1, z + b, s, mh, s]); tips.push([x + a, mh - 1 + 2.6 * s, z + b, s * 1.1, 5.2 * s, s * 1.1]); balc.push([x + a, mh * .72, z + b, s * 2, s * .5, s * 2]); }); });
    const half = new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI / 2);
    world.add(instanced(bGeo, stoneM, bases), instanced(half, leadM, domes), instanced(half, leadM, semis),
      instanced(new THREE.CylinderGeometry(.9, 1.1, 1, 8), stoneM, minarets), instanced(new THREE.ConeGeometry(1, 1, 8), leadM, tips), instanced(new THREE.CylinderGeometry(1, 1, 1, 8), stoneM, balc));

    // ---- flags: one Turkish flag + one chequered flag, waving
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [turkey, chequer].map(c => std({ map: ctex(c), color: 0xd8d8d8, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2; i++) { const x = -14 - i * 7, z = -13.6, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .8, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    const wp = new THREE.Vector3();
    function update(now, car) {
      const t = now * .001;
      flags.forEach(f => { const p = f.gg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (f.base[i * 3] * Math.SQRT1_2 - f.base[i * 3 + 2] * Math.SQRT1_2) / 2.8, d = Math.sin(u * 7 - t * 4 + f.ph) * .2 * u;
        p.setXYZ(i, f.base[i * 3] + n.x * d, f.base[i * 3 + 1] + Math.sin(u * 5 - t * 3 + f.ph) * .05 * u, f.base[i * 3 + 2] + n.z * d); } p.needsUpdate = true; f.gg.computeVertexNormals(); });
      clouds.forEach((c, i) => { c.position.x += .06 * (1 + i * .1); if (c.position.x > 1400) c.position.x = -1400; });
      if (car) { car.getWorldPosition(wp); sun.target.position.copy(wp); sun.position.copy(wp).addScaledVector(SUN, 60); }
    }
    const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
    update(0, null);
    return { track, update, dress };
  }
  return { create, bg: "#e6c49c" };
})();
