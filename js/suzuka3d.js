// Suzuka Circuit (Mie, Japan) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: only F1 figure-eight layout with a crossover bridge; the red/white ~50 m Ferris wheel is the symbol of Suzuka;
// the race is in spring so cherry blossoms line the track; forested hills of Mie, gravel traps, passionate fans, Honda red.
// Layout: track along local +X; far side (−Z): gravel trap, barrier + fence, cherry trees, grandstand, crossover viaduct; Ferris wheel + hills behind.
const Suzuka = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .52, .75).normalize();
  const SKY = [[0, "#3f84d4"], [.278, "#5f9fe0"], [.378, "#84b4e6"], [.411, "#a3c6ec"], [.439, "#c2d9ee"], [.461, "#dbe7f0"], [.483, "#eaf0f3"], [.5, "#f3f4f2"], [.51, "#d6dcd8"], [1, "#9fae9f"]];
  const ENV = [[0, "#4a86d0"], [.3, "#8db8e6"], [.46, "#e4ecf3"], [.5, "#f6f6f2"], [.52, "#6c7f56"], [1, "#2a3524"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .9;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xd0e0e8, .0012); MapFX.sky(sc, SKY, { warm: "255,224,192", k: .18 });
    sc.add(new THREE.HemisphereLight(0xcfe0f4, 0x62784a, .8));
    const sun = new THREE.DirectionalLight(0xfff2da, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const noise = (base, n, lo, hi) => cv(128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 14},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#46474c"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#7aa84f" : "#6b9944"; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 40 : 200},${rnd() < .5 ? 90 : 220},${rnd() < .5 ? 30 : 90},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#eceeef"; g.fillRect(0, 0, w, h); g.fillStyle = "#d3151b"; g.fillRect(0, h * .36, w, h * .26); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#b8262c"; g.fillRect(0, 0, w, h); const cols = ["#f4f4f2", "#f2c230", "#2a2e38", "#e8e8e8", "#c9d2e6"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(60,0,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .7) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#d3151b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 42px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("SUZUKA CIRCUIT  ·  JAPANESE GRAND PRIX", w / 2, h / 2 + 3); });
    const flagC = cv(300, 200, (g, w, h) => { g.fillStyle = "#f8f8f6"; g.fillRect(0, 0, w, h); g.fillStyle = "#bc002d"; g.beginPath(); g.arc(w / 2, h / 2, 60, 0, 2 * PI); g.fill(); });
    const concrete = noise("#bfbfbb", 1500, 120, 190);
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(.55, "rgba(250,250,252,.45)"); gr.addColorStop(1, "rgba(250,250,252,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, gravel traps, kerbs, barrier, fence
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 4, std({ map: tex(noise("#cdbb98", 2500, 150, 230), L / 6, .7), roughness: 1 }), XC, -.004, s * 9.5); });
    plane(L, 13.2, MapFX.rubberMat(), XC, .004, .4);
    const bandMat = std({ map: tex(band), roughness: .75 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 11.8); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-215, 3.5, -12.2); track.add(fence);
    const posts = []; for (let x = -10; x > -415; x -= 5) posts.push([x, 3, -12.2]);
    track.add(instanced(new THREE.BoxGeometry(.1, 6, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), posts));

    // ---- lawn + fields
    MapFX.patch(grass, { dark: "34,62,22", light: "180,198,112" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 300, lawn(L, 300), XC, -.012, -164); plane(L, 70, lawn(L, 70), XC, -.012, 50);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x6f9250, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- grandstand with red banner
    const gs = new THREE.Group(), sm = std({ map: tex(seats, 6, 1), roughness: .9 }), W = 34;
    for (let i = 0; i < 6; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -16 - i * 2 - 1); gs.add(b); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 9, .6), std({ color: 0xdfe3e6 })); back.position.set(0, 4.5, -29); gs.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 3, .4, 15), std({ color: 0xf2f3f5, roughness: .6 })); roof.position.set(0, 9, -22); roof.rotation.x = .08; roof.castShadow = true; gs.add(roof);
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bm.position.set(0, 8.3, -14.4); gs.add(bm);
    [-1, -.33, .33, 1].forEach(k => { const c = new THREE.Mesh(new THREE.BoxGeometry(.35, 9, .35), std({ color: 0xd8dade, metalness: .5, roughness: .4 })); c.position.set(k * W / 2, 4.5, -14.8); gs.add(c); });
    gs.position.x = -40; track.add(gs);

    // ---- crossover viaduct (deck + piers + barriers) heading away on the left
    const deck = new THREE.Mesh(sbox(9, 1.3, 110, 6), std({ map: tex(concrete, 1, 1), roughness: .9 })); deck.position.set(-80, 7.2, -70); deck.castShadow = true; track.add(deck);
    [-1, 1].forEach(s => { const rail = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.1, 110), std({ color: 0xe6e6e2, roughness: .8 })); rail.position.set(-80 + s * 4.3, 8.4, -70); track.add(rail); });
    for (let z = -26; z > -120; z -= 18) { const p = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 1.6), std({ color: 0xc4c4c0, roughness: .9 })); p.position.set(-80, 3.5, z); p.castShadow = true; track.add(p); }

    // ---- cherry blossoms + Japanese cedars
    const trunks = [], blobs = [], cedars = [], pink = ["#e48aa6", "#d97594", "#ee9db6", "#cf6a8c"];
    for (let x = -22; x > -330; x -= 7 + rnd() * 8) { const z = (x > -60 && x < -20 ? -38 - rnd() * 25 : -18 - rnd() * 12), h = 4 + rnd() * 2.5;
      trunks.push([x, h / 2, z, 1, h, 1]); for (let k = 0; k < 3; k++) { const rr = 2.1 + rnd() * 1.5; blobs.push([x + (rnd() - .5) * 3.4, h + (rnd() - .2) * 1.4, z + (rnd() - .5) * 3.4, rr, rr * .8, rr]); } }
    track.add(instanced(new THREE.CylinderGeometry(.12, .24, 1, 6), std({ color: 0x4a3a30, roughness: 1 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), blobs, pink));
    const prof = [[.001, 0], [.6, .04], [.75, .35], [.5, .75], [.001, 1]].map(p => new THREE.Vector2(p[0], p[1]));
    for (let x = -10; x > -330; x -= 9 + rnd() * 10) cedars.push([x, 0, -40 - rnd() * 40, 1 + rnd() * .5, 12 + rnd() * 8, 1 + rnd() * .5]);
    track.add(instanced(new THREE.LatheGeometry(prof, 8), std({ roughness: 1 }), cedars, ["#2d5233", "#35603a", "#27472d"]));
    // Japanese flags
    const flags = [], fm = std({ map: ctex(flagC), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 });
    for (let i = 0; i < 1 /* one flag per type */; i++) { const x = -12 - i * 7, z = -14.8, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fm); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- world: hills, forest band, Ferris wheel, clouds
    [[-500, -520, 380, 90, 150], [-100, -570, 420, 120, 170], [350, -540, 400, 100, 150], [820, -500, 380, 85, 140]].forEach(([x, z, sx, sy, sz]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x4f7248, roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    const forest = []; for (let i = 0; i < 300; i++) { const rr = 8 + rnd() * 9; forest.push([-1100 + rnd() * 2200, rr * .5, -330 - rnd() * 90, rr, rr * 1.1, rr]); }
    world.add(instanced(new THREE.SphereGeometry(1, 7, 5), std({ roughness: 1 }), forest, ["#35603a", "#2d5233", "#3f6e40", "#4a7a45"]));
    const wheel = new THREE.Group(), R = 20, red = std({ color: 0xd3151b, roughness: .5 }), wht = std({ color: 0xf4f4f2, roughness: .5 }), gond = [];
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(R, .55, 6, 56), red), new THREE.Mesh(new THREE.TorusGeometry(R * .55, .3, 6, 40), wht));
    for (let i = 0; i < 12; i++) { const a = i * PI / 6, sp = new THREE.Mesh(new THREE.BoxGeometry(.25, R, .25), i % 2 ? red : wht); sp.position.set(Math.cos(a) * R / 2 * -Math.sin(0), 0, 0); sp.rotation.z = a; sp.position.set(-Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0); wheel.add(sp);
      const g = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), std({ color: [0xd3151b, 0xf4f4f2, 0xf2c230][i % 3], roughness: .6 })); g.position.set(Math.cos(a) * R, Math.sin(a) * R - 1.2, 0); wheel.add(g); gond.push(g); }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), wht); wheel.add(hub);
    [-1.3, 1.3].forEach(z => { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .28, 5, 56), red); rim.position.z = z; wheel.add(rim); }); // twin rims give the wheel depth
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 3.6, 10), wht); axle.rotation.x = PI / 2; wheel.add(axle);
    const fw = new THREE.Group(); fw.add(wheel); wheel.position.y = 27;
    [-1, 1].forEach(s => { const leg = new THREE.Mesh(new THREE.BoxGeometry(1, 29, 1), wht); leg.position.set(0, 13.5, s * 1.6); leg.rotation.x = s * .12; fw.add(leg); });
    fw.position.set(56, 0, -184); fw.scale.setScalar(1.15); world.add(fw);
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .85, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950], [-800, 160, -1500, 700]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    const n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2);
    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "suzuka", sc, track, world, sun,
      barrier: { z: -11.8, zn: 11.8, belt: "#d3151b", tyres: [-62, -150, -268] },
      crowd: { stands: [{ x: -40, w: 34, n: 6, z0: -16, dz: 2, dh: 1.1 }], cols: ["#d3151b", "#f4f4f2", "#f2c230", "#2a2e38", "#e48aa6"] },
      props: [{ kind: "bush", n: 40, x: [-62, -420], z: [-14.2, -16.4], s: [.5, 1.2], cols: ["#3f6a34", "#4c7a3c", "#6a8a46", "#d98aa6"] }] });

    function update(now, car) {
      const t = now * .001; wheel.rotation.z = -t * .06; gond.forEach(g => { g.rotation.z = t * .06; });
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
  return { create, bg: "#cfe0ec" };
})();
