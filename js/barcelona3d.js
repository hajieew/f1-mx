// Circuit de Barcelona-Catalunya (Montmeló) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: built for the 1992 Olympics near Montmeló; Main Grandstand opposite the pits with a big portico roof (steel columns + beams);
// the tall timing "totem" tower; Turn 10 "La Caixa" (named after a giant bank advert); wide gravel traps; the Privilege Corner terrace building on a hill;
// Catalan (senyera) + Spanish flags; dry Mediterranean hills, stone pines and distant blue mountains under a clear sky.
// Layout: track along local +X; far side (−Z): gravel trap, red/yellow barrier + fence, main grandstand + totem, hill terrace building; hills + pines behind.
const Barcelona = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .54, .72).normalize();
  const SKY = [[0, "#1f6fcb"], [.278, "#3787dc"], [.378, "#5aa5ea"], [.411, "#82bcee"], [.439, "#a8d1f2"], [.461, "#c8e3f6"], [.483, "#e6f1f8"], [.5, "#f4f7f8"], [.51, "#d8dcd8"], [1, "#a8aea4"]];
  const ENV = [[0, "#3a82d4"], [.3, "#7cb6ec"], [.46, "#e4eff8"], [.5, "#f6f8f8"], [.52, "#8a8660"], [1, "#35321f"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .85;
    sc.environment = envMap(r, ENV, [[110, .42], [370, .42]]); sc.fog = new THREE.FogExp2(0xdde6ec, .0009); MapFX.sky(sc, SKY, { warm: "255,214,166", k: .22 });
    sc.add(new THREE.HemisphereLight(0xc8e0fa, 0x8a8260, .8));
    const sun = new THREE.DirectionalLight(0xfff0d6, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (base, n, lo, hi, s = 128) => cv(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 28},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#4b4c51"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const band = cv(8, 64, (g, w, h) => { g.fillStyle = "#f3c300"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8102e"; g.fillRect(0, h * .3, w, h * .4); });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#c8281e"; g.fillRect(0, 0, w, h); const cols = ["#f3c300", "#f4f4f2", "#2a3a8c", "#e8e8e8", "#c9d2e6"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(60,0,0,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .7) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#c8102e"); gr.addColorStop(1, "#e8a800"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 44px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("CIRCUIT DE BARCELONA-CATALUNYA", w / 2, h / 2 + 3); });
    const totemT = cv(128, 512, (g, w, h) => { g.fillStyle = "#0b0c10"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3c300"; g.fillRect(0, 0, w, 36); g.fillStyle = "#111"; g.font = "bold 22px Arial"; g.textBaseline = "middle"; g.fillText("P  DRIVER", 8, 19); g.fillStyle = "#fff"; g.font = "bold 24px Arial";
      ["VER", "NOR", "LEC", "HAM", "PIA", "RUS", "ALO", "SAI", "ALB", "GAS", "HUL", "TSU", "OCO", "STR"].forEach((c, i) => { g.fillText(String(i + 1).padStart(2, " ") + "  " + c, 8, 60 + i * 32); }); });
    const senyera = cv(270, 180, (g, w, h) => { g.fillStyle = "#fcdd09"; g.fillRect(0, 0, w, h); g.fillStyle = "#da121a"; for (let i = 0; i < 4; i++) g.fillRect(0, i * h / 4 * 1 + h / 8 - h / 18, w, h / 9); });
    const spain = cv(300, 200, (g, w, h) => { g.fillStyle = "#aa151b"; g.fillRect(0, 0, w, h); g.fillStyle = "#f1bf00"; g.fillRect(0, h / 4, w, h / 2); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(.55, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, gravel traps, kerbs, red/yellow barrier + fence
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 5.5, std({ map: tex(speck("#a89a78", 2600, 120, 200), L / 6, .9), roughness: 1 }), XC, -.004, s * 10.2); plane(L, 1.5, std({ color: 0x5b5c60, roughness: .95 }), XC, -.006, s * 13.2); });
    const bandMat = std({ map: tex(band), roughness: .7 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.0, .55), bandMat); b.position.set(XC, .5, s * 13.3); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 4.5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 4.5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.2, -13.8); track.add(fence);
    const fp = []; for (let x = -10; x > -425; x -= 5) fp.push([x, 2.7, -13.8]);
    track.add(instanced(new THREE.BoxGeometry(.1, 5.4, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));

    // ---- dry grass, hills
    const dry = (w, d) => std({ map: tex(MapFX.patch(speck("#5f5d34", 3000, 80, 140, 256), { dark: "50,48,20", light: "150,140,90" }), w / 14, d / 14), roughness: 1 });
    plane(L, 12, dry(L, 12), XC, -.012, -20); plane(L, 70, dry(L, 70), XC, -.012, 50); plane(L, 250, dry(L, 250), XC, -.02, -150);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x6c6a3e, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- main grandstand with portico roof + timing totem + hill terrace building
    const gs = new THREE.Group(), W = 44, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xf2f3f5, roughness: .55 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -25 - i * 2 - 1); gs.add(b); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 10, .6), std({ color: 0xdfe3e6 })); back.position.set(0, 5, -40.5); gs.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 4, .7, 22), white); roof.position.set(0, 12.5, -32); roof.rotation.x = .05; roof.castShadow = true; gs.add(roof);
    for (let k = -3; k <= 3; k++) { const beam = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.4, 22), steel); beam.position.set(k * (W + 4) / 6, 11.6, -32); gs.add(beam); }
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.7, 12.5, .7), steel); c.position.set(k * (W + 4) / 4, 6.2, -23); gs.add(c); }
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11.2, -21.1); gs.add(bn);
    gs.position.x = -60; track.add(gs);
    const totem = new THREE.Group(), tb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 22, 3.4), std({ color: 0x1b1d22, metalness: .5, roughness: .4 })); tb.position.y = 11; tb.castShadow = true;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 12.4), new THREE.MeshBasicMaterial({ map: ctex(totemT) })); scr.position.set(0, 11.5, 1.75); const scr2 = scr.clone(); scr2.rotation.y = PI; scr2.position.z = -1.75;
    totem.add(tb, scr, scr2); totem.position.set(-30, 0, -19); totem.rotation.y = PI / 4; track.add(totem);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, PI * 2, 0, PI / 2), std({ color: 0x76743f, roughness: 1 })); mound.scale.set(34, 9, 26); mound.position.set(-14, -.5, -62); track.add(mound);
    const pc = new THREE.Group(), p1 = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 12), white), p2 = new THREE.Mesh(new THREE.BoxGeometry(22, 4.5, 11), white), pgl = new THREE.Mesh(new THREE.BoxGeometry(22.1, 2, 11.1), std({ color: 0x2f4f6e, metalness: .7, roughness: .15 })), pr = new THREE.Mesh(new THREE.BoxGeometry(25, .5, 13), std({ color: 0xc8102e }));
    p1.position.y = 2.5; p2.position.y = 7.25; pgl.position.y = 7.5; pr.position.y = 5.2; [p1, p2].forEach(m => m.castShadow = true); pc.add(p1, p2, pgl, pr); pc.position.set(-14, 8.2, -62); track.add(pc);

    // ---- stone pines, flags
    const pines = [], canopies = []; for (let x = -4; x > -340; x -= 9 + rnd() * 10) { if (x > -86 && x < -34) continue; const z = -16 - rnd() * 10, h = 5 + rnd() * 3; pines.push([x, h / 2, z, 1, h, 1]); canopies.push([x, h + 1, z, 3.4 + rnd() * 1.2, 1.5 + rnd() * .4, 3.4 + rnd() * 1.2]); }
    for (let i = 0; i < 40; i++) { const x = -20 - rnd() * 300, z = -50 - rnd() * 90, h = 5 + rnd() * 3; pines.push([x, h / 2, z, 1, h, 1]); canopies.push([x, h + 1, z, 3.6 + rnd(), 1.6, 3.6 + rnd()]); }
    track.add(instanced(new THREE.CylinderGeometry(.14, .26, 1, 6), std({ color: 0x5a4636, roughness: 1 }), pines));
    track.add(instanced(new THREE.SphereGeometry(1, 9, 6), std({ roughness: .95 }), canopies, ["#3f6a38", "#35602f", "#4a7a40"]));
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [senyera, spain].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -14.6, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i % 2]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- backdrop: rolling dry hills, blue mountains, clouds
    [[-400, -330, 520, 55, 150, 0x6d6b3d], [150, -360, 600, 70, 160, 0x5f6540], [650, -340, 480, 50, 150, 0x6d6b3d], [-100, -520, 900, 110, 200, 0x56684f]].forEach(([x, z, sx, sy, sz, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: c, roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    [[-300, -900, 900, 220, 220], [500, -950, 1000, 260, 220]].forEach(([x, z, sx, sy, sz]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: 0x8aa0b8, roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .85, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-520, 230, -1700, 900], [-150, 330, -1700, 1000], [260, 190, -1650, 800], [620, 300, -1600, 950]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .2, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "barcelona", sc, track, world, sun,
      barrier: { z: -13.3, zn: 13.3, belt: "#c8102e", marshals: [-24, -100, -190, -280] },
      crowd: { stands: [{ x: -60, w: 44, n: 7, z0: -25, dz: 2, dh: 1.1 }], cols: ["#c8102e", "#f2c200", "#f4f4f2", "#2a2e38", "#1f3f8a"] },
      props: [{ kind: "bush", n: 36, x: [-20, -420], z: [-15.6, -17], s: [.5, 1.1], cols: ["#5f6a34", "#6e7440", "#4f5c2e", "#7a7a48"] }, { kind: "rock", n: 14, x: [-20, -420], z: [-15.4, -17], s: [.25, .5], cols: ["#a89a7a", "#8f846a"] }] });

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
