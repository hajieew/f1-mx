// Shanghai International Circuit – simple procedural 3D diorama (Three.js r128), same API as js/baku3d.js / js/albert3d.js.
// Research notes: Tilke-designed circuit in Jiading, built on former swamp / rice paddies (flat land, hazy Shanghai sky); layout is said to
// resemble the character 上 (shang); huge main grandstand with wing-like roof/bridge platforms; some grandstand roofs are lotus-leaf shaped;
// the team buildings are pavilions on stilts above an infield lake (inspired by Yu Garden); wide grey run-offs with tyre walls.
// Layout: track runs along local +X; far side (−Z) = tyre wall + fence, lawn, infield lake with team pavilions, wing-roof grandstand.
const Shanghai = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .5, .78).normalize();
  const SKY = [[0, "#6fa0d4"], [.278, "#8db5de"], [.378, "#a8c6e4"], [.411, "#bcd3e8"], [.439, "#cfdfec"], [.461, "#dde7ef"], [.483, "#e8eef2"], [.5, "#eef1f3"], [.51, "#d5d9dc"], [1, "#a9b0b5"]];
  const ENV = [[0, "#6fa0d4"], [.3, "#a8c6e4"], [.46, "#e8eef2"], [.5, "#f4f6f7"], [.52, "#6f7f5c"], [1, "#2c3526"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .92;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xd3dde6, .0012); MapFX.sky(sc, SKY, { warm: "250,226,196", k: .16 });
    sc.add(new THREE.HemisphereLight(0xdbe6f2, 0x6c7a5a, .95));
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);

    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

    // ---- textures
    const asphalt = MapFX.asphalt("#47484d"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const runoff = cv(128, 128, (g, w, h) => { g.fillStyle = "#74767b"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { const v = 100 + rnd() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#86a45c" : "#789852"; g.fillRect(i * 64, 0, 64, h); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 50 : 200},${rnd() < .5 ? 90 : 220},${rnd() < .5 ? 40 : 100},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const tyres = cv(128, 64, (g, w, h) => { g.fillStyle = "#17181a"; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const cx = x * 32 + 16 + (y % 2) * 0, cy = y * 32 + 16; g.fillStyle = "#2a2b2e"; g.beginPath(); g.arc(cx, cy, 14, 0, 2 * PI); g.fill(); g.fillStyle = "#0b0b0c"; g.beginPath(); g.arc(cx, cy, 6, 0, 2 * PI); g.fill(); g.strokeStyle = (x + y) % 2 ? "#d3151b" : "#e8e8e8"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 14, 0, 2 * PI); g.stroke(); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#8f2227"; g.fillRect(0, 0, w, h); const cols = ["#f4f4f2", "#f2c230", "#2a2e38", "#e8e8e8", "#c9d2e6", "#d9d9d9"];
      for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(60,0,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .7) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const glyph = (g, x, y, s, col) => { g.fillStyle = col; g.fillRect(x + 28 * s, y, 8 * s, 100 * s); g.fillRect(x + 28 * s, y + 38 * s, 34 * s, 8 * s); g.fillRect(x, y + 92 * s, 90 * s, 9 * s); }; // the character 上 drawn from strokes
    const banner = cv(1024, 128, (g, w, h) => { g.fillStyle = "#c8141b"; g.fillRect(0, 0, w, h); glyph(g, 40, 12, 1.05, "#fff"); g.fillStyle = "#fff"; g.font = "bold 44px Arial, sans-serif"; g.textBaseline = "middle"; g.fillText("SHANGHAI INTERNATIONAL CIRCUIT", 170, h / 2 - 8); g.font = "28px Arial, sans-serif"; g.fillText("CHINESE GRAND PRIX", 172, h / 2 + 34); });
    const flagC = cv(300, 200, (g, w, h) => { g.fillStyle = "#de2910"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffde00";
      const star = (cx, cy, rr, rot) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * PI / 5 - PI / 2, q = i % 2 ? rr * .382 : rr; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill(); };
      star(50, 50, 30, 0); [[100, 20], [120, 40], [120, 70], [100, 90]].forEach(([x, y]) => star(x, y, 10, Math.atan2(50 - y, 50 - x) + PI / 2)); });
    const win = cv(64, 128, (g, w, h) => { g.fillStyle = "#e9e4d8"; g.fillRect(0, 0, w, h); for (let y = 5; y < h - 4; y += 9) for (let x = 5; x < w - 3; x += 10) { g.fillStyle = rnd() < .1 ? "#e6c98a" : "#8ea3b4"; g.fillRect(x, y, 6, 5); g.fillStyle = "rgba(150,140,125,.5)"; g.fillRect(x - 1, y + 6, 8, 1); } });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(.55, "rgba(245,247,250,.45)"); gr.addColorStop(1, "rgba(245,247,250,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, wide grey run-off, kerbs, tyre walls, catch fence
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 29, std({ map: tex(runoff, L / 8, 3.6), roughness: .95 }), XC, -.006, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95); });
    const tw = std({ map: tex(tyres, L / 4.5, 1), roughness: .9 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.2, .8), tw); b.position.set(XC, .6, s * 14); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 5.5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 5.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-215, 3.9, -14.9); track.add(fence);
    const posts = []; for (let x = -10; x > -415; x -= 5) posts.push([x, 3.4, -14.9]);
    track.add(instanced(new THREE.BoxGeometry(.1, 6.8, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), posts));

    // ---- lawn, infield lake, fields
    MapFX.patch(grass, { dark: "40,64,26", light: "190,196,130" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 7, lawn(L, 7), XC, -.012, -18.7);                       // far lawn strip behind the tyre wall
    plane(L, 70, lawn(L, 70), XC, -.012, 50);                        // near side
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(L, 90), std({ color: 0x6d9a96, metalness: .2, roughness: .14, envMapIntensity: .6 })); lake.rotation.x = -PI / 2; lake.position.set(XC, -.5, -67); track.add(lake);
    const emb = new THREE.Mesh(new THREE.BoxGeometry(L, .7, .8), std({ color: 0x9a9c98, roughness: .95 })); emb.position.set(XC, -.35, -22.4); track.add(emb);
    plane(L, 300, lawn(L, 300), XC, -.03, -262);                     // paddy fields / grass beyond the lake
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x7e9462, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- main grandstand with wing-shaped roof (left of frame)
    const stand = (cx, w, tiers, roof) => { const g = new THREE.Group(), sm = std({ map: tex(seats, w / 6, 1), roughness: .9 });
      for (let i = 0; i < tiers; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(w, h, 2, 6), sm); b.position.set(0, h / 2, -24 - i * 2 - 1); g.add(b); }
      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 10, .6), std({ color: 0xdfe3e6, roughness: .8 })); back.position.set(0, 5, -24 - tiers * 2 - .5); g.add(back);
      roof(g, w); g.position.x = cx; track.add(g); return g; };
    const white = std({ color: 0xf4f6f8, roughness: .5 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    stand(-58, 54, 8, (g, w) => {
      const sh = new THREE.Shape(); sh.moveTo(-w / 2 + 6, 0); sh.lineTo(w / 2 - 6, 0); sh.lineTo(w / 2 + 8, 24); sh.lineTo(-w / 2 - 8, 24); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: .8, bevelEnabled: false }); geo.rotateX(PI / 2);            // wing: narrow at the back, sweeping wide at the front
      const wing = new THREE.Mesh(geo, white); wing.position.set(0, 14, -48); wing.rotation.x = .07; wing.castShadow = true; g.add(wing);
      const le = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, w + 16, 14), white); le.rotation.z = PI / 2; le.position.set(0, 12.3, -24.1); le.castShadow = true; g.add(le);   // thick aerofoil leading edge
      const under = new THREE.Mesh(geo, std({ color: 0xaeb6bf, roughness: .45, metalness: .35, side: THREE.DoubleSide })); under.position.set(0, 13.15, -48); under.rotation.x = .07; under.scale.set(.96, .25, .96); g.add(under); // shaded underside
      [-.42, -.14, .14, .42].forEach(k => { const c = new THREE.Mesh(new THREE.BoxGeometry(.7, 14, .7), steel); c.position.set(k * (w + 10), 7, -25); g.add(c); });
      const bm = new THREE.Mesh(new THREE.PlaneGeometry(w * .62, w * .62 * 128 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bm.position.set(0, 12.9, -23.7); bm.rotation.x = .07; g.add(bm); });
    // lotus-leaf roof stand
    stand(-132, 30, 5, (g, w) => { const disc = new THREE.Mesh(new THREE.CylinderGeometry(16, 13, .5, 40), std({ color: 0xcfe3c8, roughness: .6 })); disc.position.set(0, 10.5, -30); g.add(disc);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(15.6, .25, 6, 40), std({ color: 0xf4f6f8 })); rim.rotation.x = PI / 2; rim.position.set(0, 10.75, -30); g.add(rim);
      [[-10, -22], [10, -22], [0, -38]].forEach(([x, z]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, 10.5, 8), steel); c.position.set(x, 5.2, z); g.add(c); }); });

    // ---- team pavilions on stilts above the infield lake (Yu Garden inspired), red trim, pyramid roofs
    const pav = (x, z, w, d) => { const g = new THREE.Group();
      [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].forEach(([a, b]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 4.6, 8), steel); c.position.set(a * (w / 2 - 1.2), 1.8, b * (d / 2 - 1)); g.add(c); });
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 4.2, d), white); body.position.y = 5.2; g.add(body);
      const glassB = new THREE.Mesh(new THREE.BoxGeometry(w + .1, 1.8, d - 1.5), std({ color: 0x7fa0b5, metalness: .7, roughness: .15 })); glassB.position.y = 5.4; g.add(glassB);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, .35, d + 1.2), std({ color: 0xc8141b, roughness: .5 })); trim.position.y = 7.45; g.add(trim);
      const roofG = new THREE.Mesh(new THREE.ConeGeometry(.75 * Math.hypot(w, d) / 1.2, 3.2, 4), std({ color: 0x5e6670, roughness: .5, metalness: .2 })); roofG.rotation.y = PI / 4; roofG.scale.set(w / d * .85, 1, 1); roofG.position.y = 9.2; roofG.castShadow = true; g.add(roofG);
      const hz = new THREE.Mesh(new THREE.BoxGeometry(w - 2, .8, .1), new THREE.MeshBasicMaterial({ map: ctex(banner) })); hz.position.set(0, 7, d / 2 + .6); g.add(hz);
      g.position.set(x, -.3, z); track.add(g); };
    pav(-30, -52, 20, 9); pav(-66, -56, 22, 9.5); pav(-14, -70, 18, 8.5);

    // ---- trees (poplars/camphors) along the lake, Chinese flags
    const prof = [[.001, 0], [.7, .05], [.85, .4], [.6, .8], [.001, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    const poplars = []; for (let x = -4; x > -330; x -= 8 + rnd() * 9) poplars.push([x, 0, -20.3 - rnd() * 2, .8 + rnd() * .3, 7 + rnd() * 5, .8 + rnd() * .3]);
    track.add(instanced(new THREE.LatheGeometry(prof, 10), std({ roughness: .95 }), poplars, ["#557a3a", "#4a6f34", "#5f8640", "#40622e"]));
    const blobs = []; for (let x = 0; x > -330; x -= 14 + rnd() * 14) { const z = -20 - rnd() * 3, rr = 2.6 + rnd() * 1.6; blobs.push([x, rr + .6, z, rr, rr * .85, rr]); }
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), blobs, ["#4f7c3a", "#456f34", "#5d8a42"]));
    const flags = [], poleM = std({ color: 0xe6e8ea, metalness: .6, roughness: .3 }), fm = std({ map: ctex(flagC), color: 0xb4b4b4, side: THREE.DoubleSide, roughness: .8 });
    for (let i = 0; i < 1 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -17.5, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fm); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), poleM); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- hazy backdrop: apartment blocks, tree band, clouds
    const apts = [], ac = ["#f1ede2", "#e4dccb", "#d8e0e6", "#e6cdb8", "#f6f3ea"];
    for (let i = 0; i < 130; i++) { const x = -1000 + rnd() * 2000, z = -520 - rnd() * 140; apts.push([x, -.5, z, 30 + rnd() * 30, 40 + rnd() * 70, 16 + rnd() * 6]); }
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0);
    world.add(instanced(bGeo, std({ map: tex(win), roughness: .9 }), apts, ac));
    const band = []; for (let i = 0; i < 260; i++) { const rr = 6 + rnd() * 6; band.push([-1100 + rnd() * 2200, rr * .5, -380 - rnd() * 60, rr, rr * 1.1, rr]); }
    world.add(instanced(new THREE.SphereGeometry(1, 7, 5), std({ roughness: 1 }), band, ["#5d8a42", "#4f7c3a", "#6f9b4a", "#456f34"]));
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .85, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950], [-800, 160, -1500, 700], [20, 450, -1800, 1100]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    const n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "shanghai", sc, track, world, sun,
      barrier: { z: -14, zn: 14, d: .8, h: 1.2, tyres: false, marshals: [-28, -104, -186, -270] },
      crowd: { stands: [{ x: -58, w: 54, n: 8, z0: -24, dz: 2, dh: 1.1 }, { x: -132, w: 30, n: 5, z0: -24, dz: 2, dh: 1.1 }], cols: ["#c8141b", "#f4f4f2", "#f2c230", "#2a2e38", "#c9d2e6"] },
      props: [{ kind: "bush", n: 40, x: [-20, -400], z: [-16.4, -17.6], s: [.5, 1.1] }],
      water: [{ parent: "track", w: 520, d: 90, x: -200, y: -.47, z: -67, a: .1 }] });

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
  return { create, bg: "#cfdce8" };
})();
