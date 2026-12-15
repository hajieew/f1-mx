// Red Bull Ring (Spielberg, Styria, Austria) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: circuit in the hills of Spielberg surrounded by the Austrian Alps; Styria is ~60% forest; sloping "natural arena" terrain with the
// 18 m "Bull of Spielberg" landmark and the curved voestalpine Wing; red-white-red Austrian flags; sea of orange fans.
// Layout: track along local +X; far side (−Z): gravel + red/white barrier + fence, wing-roof grandstand (left), hill with the Bull (right), spruce forests + Alps behind.
const RedBullRing = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .54, .72).normalize();
  const SKY = [[0, "#1d66c4"], [.278, "#3480d8"], [.378, "#58a2e8"], [.411, "#80baee"], [.439, "#a6d0f2"], [.461, "#c6e3f6"], [.483, "#e3f1f9"], [.5, "#f1f7fa"], [.51, "#d2dcde"], [1, "#a0aca4"]];
  const ENV = [[0, "#3a7fd0"], [.3, "#7cb4ea"], [.46, "#e2eff8"], [.5, "#f4f8fa"], [.52, "#5f7f50"], [1, "#26331f"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .88;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xd8e6ee, .001); MapFX.sky(sc, SKY, { warm: "255,228,198", k: .14 });
    sc.add(new THREE.HemisphereLight(0xc4def8, 0x5a7a46, .85));
    const sun = new THREE.DirectionalLight(0xfff2dc, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (base, n, lo, hi, s = 128) => cv(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 28},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#48494e"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#6a9c46" : "#5b8c3c"; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 40 : 190},${rnd() < .5 ? 90 : 210},${rnd() < .5 ? 30 : 90},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#f4f4f2"; g.fillRect(0, 0, w, h); g.fillStyle = "#d3151b"; g.fillRect(0, h * .32, w, h * .3); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#e8620a"; g.fillRect(0, 0, w, h); const cols = ["#ff8a1f", "#f4f4f2", "#1d2f6f", "#ffb347", "#d3151b"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(80,30,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .75) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#0f1f5c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2c200"; g.beginPath(); g.arc(70, h / 2, 26, 0, 2 * PI); g.fill(); g.beginPath(); g.arc(w - 70, h / 2, 26, 0, 2 * PI); g.fill(); g.fillStyle = "#d3151b"; g.beginPath(); g.arc(70, h / 2, 14, 0, 2 * PI); g.fill(); g.beginPath(); g.arc(w - 70, h / 2, 14, 0, 2 * PI); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 46px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("RED BULL RING · SPIELBERG", w / 2, h / 2 + 3); });
    const austria = cv(300, 200, (g, w, h) => { g.fillStyle = "#ed2939"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.fillRect(0, h / 3, w, h / 3); });
    const orange = cv(300, 200, (g, w, h) => { g.fillStyle = "#ff6a00"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 90px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1", w / 2, h / 2 + 6); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.92)"); gr.addColorStop(.55, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, gravel, kerbs, red/white barrier, fence, grass
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 3.5, std({ map: tex(speck("#c9bb98", 2400, 150, 230), L / 6, .6), roughness: 1 }), XC, -.004, s * 9.2); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 11.4); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 4.5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.2, -11.6); track.add(fence);
    const fp = []; for (let x = -10; x > -425; x -= 5) fp.push([x, 2.7, -11.6]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5.4, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    MapFX.patch(grass, { dark: "28,58,20", light: "160,190,100" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 300, lawn(L, 300), XC, -.012, -162); plane(L, 70, lawn(L, 70), XC, -.012, 45);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x5f8f45, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- wing-roof grandstand (orange fans) with banner
    const gs = new THREE.Group(), W = 40, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xf4f6f8, roughness: .5 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -20 - i * 2 - 1); gs.add(b); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 10, .6), std({ color: 0xdfe3e6 })); back.position.set(0, 5, -35.5); gs.add(back);
    const sh = new THREE.Shape(); sh.moveTo(-W / 2 + 4, 0); sh.lineTo(W / 2 - 4, 0); sh.lineTo(W / 2 + 6, 20); sh.lineTo(-W / 2 - 6, 20); sh.closePath();
    const wgeo = new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false }); wgeo.rotateX(PI / 2); const wing = new THREE.Mesh(wgeo, white); wing.position.set(0, 12.5, -38); wing.rotation.x = .07; wing.castShadow = true; gs.add(wing);
    [-.4, -.13, .13, .4].forEach(k => { const c = new THREE.Mesh(new THREE.BoxGeometry(.6, 12.5, .6), steel); c.position.set(k * (W + 8), 6.2, -19); gs.add(c); });
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11.2, -18.1); gs.add(bn);
    gs.position.x = -70; track.add(gs);

    // ---- hill with the Bull of Spielberg
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), lawn(40, 40)); hill.scale.set(52, 17, 36); hill.position.set(-42, -.5, -72); track.add(hill);
    const bull = new THREE.Group(), red = std({ color: 0xc8231d, metalness: .6, roughness: .3 }), add = (m, x, y, z, rx = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; m.castShadow = true; bull.add(m); return m; };
    const body = add(new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), red), 0, 7, 0); body.scale.set(6.4, 3.6, 3.4);
    const hump = add(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), red), 3.6, 9.2, 0); hump.scale.set(2.8, 2.2, 2.6);
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), red), 7.8, 6.6, 0); head.scale.set(2.4, 1.9, 1.9);
    [-1, 1].forEach(s => { add(new THREE.Mesh(new THREE.ConeGeometry(.5, 3.6, 8), std({ color: 0xe8e8e4, metalness: .5, roughness: .3 })), 8.4, 9, s * 2.1, 0, -s * .9 + (s > 0 ? 0 : 0)); add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 5.6, 1.3), red), 4.2, 2.8, s * 2); add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 5.6, 1.3), red), -4.2, 2.8, s * 2); });
    add(new THREE.Mesh(new THREE.CylinderGeometry(.12, .3, 4.2, 6), red), -6.9, 6.4, 0, 0, -.5);   // tail
    add(new THREE.Mesh(new THREE.BoxGeometry(17, 2.4, 7), std({ color: 0x6f6f6c, roughness: .85 })), 0, -.6, 0);       // stone plinth
    bull.rotation.y = PI / 2 - .3; bull.scale.setScalar(1.05); bull.position.set(-42, 14.2, -72); track.add(bull);

    // ---- spruce forests on distant hills, Alps, flags, clouds
    const hills = [[-350, -300, 420, 60, 150], [120, -330, 520, 80, 160], [560, -310, 420, 55, 150], [-80, -470, 800, 110, 190]], cols = [0x4f7f3c, 0x486f38, 0x557f3f, 0x3f6a38];
    hills.forEach(([x, z, sx, sy, sz], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: cols[i], roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    const sp = []; for (let i = 0; i < 520; i++) { const [hx, hz, sx, sy, sz] = hills[rnd() * hills.length | 0], dx = (rnd() * 2 - 1) * .9, dz = (rnd() * 2 - 1) * .9, q = 1 - dx * dx - dz * dz; if (q <= .05) continue;
      const hh = 9 + rnd() * 9; sp.push([hx + dx * sx, sy * Math.sqrt(q) - 1, hz + dz * sz, hh * .32, hh, hh * .32]); }
    const cone = new THREE.ConeGeometry(1, 1, 8); cone.translate(0, .5, 0);
    world.add(instanced(cone, std({ roughness: 1 }), sp, ["#2f5a35", "#27492c", "#35653b", "#2a5030"]));
    [[-300, -900, 900, 230, 200], [450, -950, 1000, 280, 220]].forEach(([x, z, sx, sy, sz]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x8a9db0, roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [austria, orange].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -12.6, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i % 2]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .9, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const s2 = new THREE.Sprite(cmat); s2.position.set(x, y, z); s2.scale.set(s, s * .2, 1); world.add(s2); return s2; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "redbullring", sc, track, world, sun,
      barrier: { z: -11.4, zn: 11.4, belt: "#e8261d" },
      crowd: { stands: [{ x: -70, w: 40, n: 7, z0: -20, dz: 2, dh: 1.1 }], cols: ["#ff6a00", "#ff8a1f", "#f4f4f2", "#1d3a7c", "#d3151b"], density: 1.1 },
      props: [{ kind: "tuft", n: 50, x: [-20, -420], z: [-13.4, -16], s: [.35, .7], cols: ["#4f7f3c", "#5f8a44", "#3f6a34"] }] });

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
  return { create, bg: "#cfe2f0" };
})();
