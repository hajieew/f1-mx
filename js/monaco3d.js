// Circuit de Monaco – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: street circuit through Monte-Carlo / La Condamine around Port Hercule; narrow road squeezed between steel Armco barriers;
// harbour packed with luxury yachts moored stern-to the quay; Belle Époque Casino de Monte-Carlo (twin domed towers); Prince's Palace on the Rock;
// pastel apartment blocks climbing the hillside; Mediterranean light. Layout: track along local +X; far side (−Z): Armco + fence, quay with yachts
// (right/centre), Casino on land (left); world backdrop = Palace rock, terracotta hillside town and grey mountains.
const Monaco = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .54, .72).normalize();
  const SKY = [[0, "#1f70cc"], [.278, "#3688dd"], [.378, "#5ba8ec"], [.411, "#84bff0"], [.439, "#aad3f3"], [.461, "#cbe5f6"], [.483, "#e6f2fa"], [.5, "#f4f8fa"], [.51, "#d3dde0"], [1, "#a6aeb0"]];
  const ENV = [[0, "#3a82d4"], [.3, "#7cb6ec"], [.46, "#e4f0f9"], [.5, "#f6f9fb"], [.52, "#6d7a6a"], [1, "#2a302a"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .9;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xdde8f0, .0009); MapFX.sky(sc, SKY, { warm: "255,220,178", k: .2 });
    sc.add(new THREE.HemisphereLight(0xc8e0fa, 0x8a8068, .8));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

    // ---- textures
    const asphalt = MapFX.asphalt("#4a4b50"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const armco = cv(16, 64, (g, w, h) => { g.fillStyle = "#b9bec4"; g.fillRect(0, 0, w, h); [14, 26, 38, 50].forEach(y => { g.fillStyle = "#8d949c"; g.fillRect(0, y, w, 5); g.fillStyle = "#e4e8ec"; g.fillRect(0, y + 5, w, 2); }); });
    const stone = cv(256, 256, (g, w, h) => { g.fillStyle = "#cdbfa6"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32; x < w; x += 64) { g.fillStyle = `hsl(36,${18 + rnd() * 10}%,${66 + rnd() * 10}%)`; g.fillRect(x + 1, y + 1, 62, 30); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(225,228,232,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const facade = cv(256, 128, (g, w, h) => { g.fillStyle = "#ece0c8"; g.fillRect(0, 0, w, h); for (let y = 12; y < h - 12; y += 40) for (let x = 12; x < w - 8; x += 24) { g.fillStyle = "#6c4a32"; g.beginPath(); g.moveTo(x, y + 28); g.lineTo(x, y + 8); g.arc(x + 6, y + 8, 6, PI, 0); g.lineTo(x + 12, y + 28); g.fill(); g.fillStyle = "rgba(255,225,160,.5)"; g.fillRect(x + 2, y + 12, 8, 14); } g.fillStyle = "rgba(150,130,100,.5)"; for (let y = 0; y < h; y += 40) g.fillRect(0, y, w, 3); });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#c8102e"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 46px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("GRAND PRIX DE MONACO", w / 2, h / 2 + 3); });
    const flagC = cv(300, 200, (g, w, h) => { g.fillStyle = "#ce1126"; g.fillRect(0, 0, w, h / 2); g.fillStyle = "#f6f6f6"; g.fillRect(0, h / 2, w, h / 2); });
    const bwin = cv(64, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); for (let y = 6; y < h - 4; y += 14) for (let x = 6; x < w - 4; x += 14) { g.fillStyle = "#5f5a52"; g.fillRect(x, y, 7, 9); } });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(.55, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- narrow track between Armco, fence, quay + land
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, .8, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.9); });
    plane(L, 4, std({ color: 0x5a5b60, roughness: .95 }), XC, -.006, -8.2); plane(L, 4, std({ color: 0x5a5b60, roughness: .95 }), XC, -.006, 8.2);
    const armMat = std({ map: tex(armco, L / 3, 1), metalness: .6, roughness: .45 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, .9, .3), armMat); b.position.set(XC, .55, s * 7.7); b.receiveShadow = true; track.add(b);
      const posts = []; for (let x = 10; x > -420; x -= 4) posts.push([x, .45, s * 7.55]); track.add(instanced(new THREE.BoxGeometry(.12, .9, .12), std({ color: 0x70757c, metalness: .6, roughness: .5 }), posts)); });
    const FL = 400, ft = tex(fenceT, FL / .55, 3.4 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 3.4), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-220, 2.6, -8.3); track.add(fence);
    const fp = []; for (let x = -10; x > -420; x -= 5) fp.push([x, 2.4, -8.3]);
    track.add(instanced(new THREE.BoxGeometry(.1, 4.8, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    MapFX.patch(stone, { dark: "120,100,70", light: "240,232,210", a: .1 });
    const sm = (w, d) => std({ map: tex(stone, w / 8, d / 8), roughness: .95 });
    plane(120, 9, sm(120, 9), 0, -.012, -13); plane(380, 92, sm(380, 92), -252, -.012, -54);     // quay promenade + land (Casino side)
    plane(L, 70, sm(L, 70), XC, -.012, 45);
    const qe = new THREE.Mesh(new THREE.BoxGeometry(120, .8, .6), std({ color: 0x9d927f, roughness: .9 })); qe.position.set(0, -.4, -17.6); track.add(qe);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x2f8fa3, metalness: .25, roughness: .16, envMapIntensity: .55 })); sea.rotation.x = -PI / 2; sea.position.y = -.8; world.add(sea);

    // ---- yachts moored stern-to the quay (bows point into the harbour)
    const wh = std({ color: 0xe8ecef, roughness: .4 }), navy = std({ color: 0x1d3552, roughness: .35 }), gl = std({ color: 0x2a4a68, metalness: .7, roughness: .15 });
    const yacht = (x, len, s, dark) => { const g = new THREE.Group(), add = (m, px, py, pz) => { m.position.set(px, py, pz); m.castShadow = true; g.add(m); }, hm = dark ? navy : wh;
      add(new THREE.Mesh(new THREE.BoxGeometry(len, 3, 7.5), hm), 0, 1.5, 0); add(new THREE.Mesh(new THREE.BoxGeometry(len + .1, .4, 7.6), dark ? wh : navy), 0, 2.4, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(len * .72, 3, 6.3), wh), -len * .08, 4.5, 0); add(new THREE.Mesh(new THREE.BoxGeometry(len * .72 + .1, 1, 6.4), gl), -len * .08, 4.7, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(len * .5, 2.8, 5.2), wh), -len * .12, 7.4, 0); add(new THREE.Mesh(new THREE.BoxGeometry(len * .5 + .1, .9, 5.3), gl), -len * .12, 7.5, 0);
      add(new THREE.Mesh(new THREE.BoxGeometry(len * .25, 2.4, 4), wh), -len * .18, 10, 0);
      add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 7, 6), std({ color: 0xd0d4d8, metalness: .6 })), -len * .1, 14, 0);
      g.rotation.y = PI / 2; g.scale.setScalar(s); g.position.set(x, -.1, -19.2 - len * s / 2); track.add(g); };
    [[-24, 34, .42, 0], [-32, 40, .42, 1], [-40, 30, .45, 0], [-48, 38, .42, 0]].forEach(a => yacht(...a));

    // ---- Casino de Monte-Carlo (cream facade, twin domed towers) on the land to the left
    const cas = new THREE.Group(), fm = std({ map: tex(facade, 4, 1), roughness: .85 }), cream = std({ color: 0xe9dcc2, roughness: .85 }), dome = std({ color: 0x5b9a86, metalness: .4, roughness: .45 });
    const wing = new THREE.Mesh(sbox(64, 15, 16, 8), fm); wing.position.y = 7.5; const cen = new THREE.Mesh(sbox(24, 19, 18, 8), fm); cen.position.set(0, 9.5, 2); [wing, cen].forEach(m => m.castShadow = true);
    const bal = new THREE.Mesh(new THREE.BoxGeometry(64.6, 1, 16.6), cream); bal.position.y = 15.3;
    cas.add(wing, cen, bal);
    [-9, 9].forEach(x => { const t = new THREE.Mesh(sbox(6, 12, 6, 6), fm); t.position.set(x, 25, 3); const c = new THREE.Mesh(new THREE.ConeGeometry(4.6, 7, 8), dome); c.position.set(x, 34.5, 3); const ball = new THREE.Mesh(new THREE.SphereGeometry(.8, 8, 6), std({ color: 0xd4a93a, metalness: .7 })); ball.position.set(x, 38.6, 3); cas.add(t, c, ball); });
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(26, 26 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 4.6, 11.1); cas.add(bn);
    cas.position.set(-104, 0, -50); cas.scale.setScalar(.8); track.add(cas);

    // ---- trees, flags
    const trunks = [], blobs = [];
    for (let x = -66; x > -330; x -= 12 + rnd() * 10) { if (x > -132 && x < -64) continue; const z = -12 - rnd() * 3, h = 4 + rnd() * 2; trunks.push([x, h / 2, z, 1, h, 1]); for (let k = 0; k < 2; k++) { const rr = 2 + rnd() * 1.2; blobs.push([x + (rnd() - .5) * 2.4, h + (rnd() - .2), z + (rnd() - .5) * 2.4, rr, rr * .85, rr]); } }
    track.add(instanced(new THREE.CylinderGeometry(.15, .26, 1, 6), std({ color: 0x5a4a3a, roughness: 1 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), blobs, ["#4a7a3a", "#3f6c34", "#5a8a42"]));
    const flags = [], fmat = std({ map: ctex(flagC), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }), n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
    for (let i = 0; i < 1 /* one flag per type */; i++) { const x = -6 - i * 9, z = -9.8, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmat); fl.position.set(x, 7.2, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.2, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.1, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- world backdrop: mountains, terracotta hillside town, Prince's Palace on the Rock
    [[-300, -720, 900, 260, 220, 0x8c9288], [500, -700, 800, 220, 200, 0x7f8a82], [100, -780, 1100, 320, 220, 0x98a094]].forEach(([x, z, sx, sy, sz, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: c, roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    const slope = z => Math.max(0, (-z - 300) * .55), bl = [], rf = [], pc = ["#e8d4a8", "#f0e2c4", "#e6b8a0", "#d9a36f", "#f4efe4", "#e2c58a"];
    for (let i = 0; i < 170; i++) { const x = -520 + rnd() * 1040, z = -300 - rnd() * 90, w = 14 + rnd() * 18, d = 12 + rnd() * 14, h = 14 + rnd() * 26, y = slope(z) - 2; bl.push([x, y, z, w, h, d]); rf.push([x, y + h, z, w * .707, 4 + rnd() * 3, d * .707]); }
    const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, .5, 0); const rGeo = new THREE.ConeGeometry(1, 1, 4); rGeo.rotateY(PI / 4); rGeo.translate(0, .5, 0);
    world.add(instanced(bGeo, std({ map: tex(bwin, 1, 1), roughness: .9 }), bl, pc)); world.add(instanced(rGeo, std({ roughness: .9 }), rf, ["#b5532f", "#c4623a", "#a84a2a"]));
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(52, 78, 46, 9, 1), std({ color: 0x9a8c74, roughness: 1, flatShading: true })); rock.scale.setScalar(.55); rock.position.set(95, 12.6, -330); world.add(rock);
    const pal = new THREE.Group(), och = std({ color: 0xcfa571, roughness: .85 }), pink = std({ color: 0xd69a82, roughness: .85 });
    const ph = new THREE.Mesh(new THREE.BoxGeometry(64, 14, 26), och); ph.position.y = 7; pal.add(ph);
    [-26, 0, 28].forEach((x, i) => { const t = new THREE.Mesh(new THREE.BoxGeometry(9, 24 + i * 4, 9), i % 2 ? och : pink); t.position.set(x, 12 + i * 2, 4); const top = new THREE.Mesh(new THREE.BoxGeometry(11, 3, 11), och); top.position.set(x, 24 + i * 4, 4); pal.add(t, top); });
    pal.scale.setScalar(.55); pal.position.set(95, 25.3, -330); world.add(pal);
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .8, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const hy = [], hc = []; for (let i = 0; i < 7; i++) { hy.push([-58 + i * 6.5, -.1, -64 - (i % 2) * 5, 4 + (i % 3) * .6, 1, 13 + (i % 3) * 3, 0]); hc.push(i % 3 === 1 ? "#1d3552" : "#eef1f3"); } // harbour yachts (hull + cabin)
    track.add(MapFX.inst(new THREE.BoxGeometry(1, 2.2, 1).translate(0, 1.1, 0), std({ roughness: .4 }), hy, hc), MapFX.inst(new THREE.BoxGeometry(.7, 1.8, .5).translate(0, 3.1, -.05), std({ color: 0xe8ecef, roughness: .35 }), hy));
    const pon = new THREE.Mesh(new THREE.BoxGeometry(50, .4, 2), std({ color: 0x9d927f, roughness: .9 })); pon.position.set(-38, -.05, -56); track.add(pon);
    const fx = MapFX.enhance({ id: "monaco", sc, track, world, sun,
      barrier: { z: -7.7, zn: 7.7, d: .3, h: .9, y0: .1, tyres: false, marshals: [-64, -142, -232], mz: 1.9, boardLen: 6 },
      water: [{ parent: "world", w: 2600, d: 1400, x: 0, y: -.76, z: -520, a: .12 }] });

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
  return { create, bg: "#d4e6f2" };
})();
