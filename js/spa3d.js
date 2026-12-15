// Circuit de Spa-Francorchamps (Ardennes, Belgium) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: carved into the dense Ardennes forest; the steep Eau Rouge–Raidillon climb after La Source; colourful (red/yellow) run-off zones, tyre walls;
// a new covered grandstand faces Raidillon / La Source; modern pit complex; Belgian (black-yellow-red) flags + orange Dutch fans; moody, often overcast Ardennes sky.
// Layout: track along local +X; far side (−Z): painted run-off, tyre wall + fence, covered grandstand (left), forested Raidillon-style hill (right), spruce wall + misty hills behind.
const Spa = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .47, .8).normalize();
  const SKY = [[0, "#5f7f9f"], [.278, "#7792ae"], [.378, "#8ea6b8"], [.411, "#a4b6c4"], [.439, "#b8c6d0"], [.461, "#c8d2d8"], [.483, "#d6dcde"], [.5, "#dfe3e3"], [.51, "#bcc3c0"], [1, "#98a198"]];
  const ENV = [[0, "#6f8aa6"], [.3, "#94aabc"], [.46, "#d0d8dc"], [.5, "#dde2e2"], [.52, "#4f6644"], [1, "#222c1c"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .92;
    sc.environment = envMap(r, ENV, [[110, .46], [370, .46]]); sc.fog = new THREE.FogExp2(0xc6cdd0, .0011); MapFX.sky(sc, SKY, { warm: "232,224,212", k: .08 });
    sc.add(new THREE.HemisphereLight(0xcfdbe6, 0x4f6a3e, 1.1));
    const sun = new THREE.DirectionalLight(0xf4f0e6, 1.15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
    const speck = (base, n, lo, hi, s = 128) => cv(s, s, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 14},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });

    // ---- textures
    const asphalt = MapFX.asphalt("#46474c"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#5f8c42" : "#527d38"; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 30 : 160},${rnd() < .5 ? 80 : 190},${rnd() < .5 ? 30 : 80},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const tyres = cv(128, 64, (g, w, h) => { g.fillStyle = "#17181a"; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const cx = x * 32 + 16, cy = y * 32 + 16; g.fillStyle = "#2a2b2e"; g.beginPath(); g.arc(cx, cy, 14, 0, 2 * PI); g.fill(); g.fillStyle = "#0b0b0c"; g.beginPath(); g.arc(cx, cy, 6, 0, 2 * PI); g.fill(); g.strokeStyle = (x + y) % 2 ? "#f2c200" : "#e8e8e8"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 14, 0, 2 * PI); g.stroke(); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#2a2e38"; g.fillRect(0, 0, w, h); const cols = ["#ff7a00", "#f4f4f2", "#f2c200", "#c8102e", "#ff9a30", "#d9d9d9"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .78) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#16181d"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2c200"; g.fillRect(0, h - 22, w, 11); g.fillStyle = "#c8102e"; g.fillRect(0, h - 11, w, 11); g.fillStyle = "#fff"; g.font = "bold 44px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("CIRCUIT DE SPA-FRANCORCHAMPS", w / 2, h / 2 - 8); });
    const belgium = cv(300, 200, (g, w, h) => { g.fillStyle = "#111"; g.fillRect(0, 0, w / 3, h); g.fillStyle = "#fae042"; g.fillRect(w / 3, 0, w / 3, h); g.fillStyle = "#ed2939"; g.fillRect(2 * w / 3, 0, w / 3 + 1, h); });
    const orange = cv(300, 200, (g, w, h) => { g.fillStyle = "#ff6a00"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 90px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("1", w / 2, h / 2 + 6); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(220,225,230,.95)"); gr.addColorStop(.5, "rgba(205,212,220,.6)"); gr.addColorStop(1, "rgba(205,212,220,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, red/yellow run-off, tyre wall, fence, grass
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95);
      plane(L, 2.6, std({ color: 0xa8453a, roughness: .95 }), XC, -.004, s * 8.8); plane(L, 2.6, std({ color: 0xd9ae2c, roughness: .95 }), XC, -.004, s * 11.4); });
    const tw = std({ map: tex(tyres, L / 4.5, 1), roughness: .9 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.2, .8), tw); b.position.set(XC, .6, s * 13.2); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.5, -13.9); track.add(fence);
    const fp = []; for (let x = -10; x > -425; x -= 5) fp.push([x, 3, -13.9]);
    track.add(instanced(new THREE.BoxGeometry(.1, 6, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    MapFX.patch(grass, { dark: "22,46,18", light: "140,170,96" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 300, lawn(L, 300), XC, -.012, -164); plane(L, 70, lawn(L, 70), XC, -.012, 48);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x4f7a3a, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);

    // ---- covered grandstand facing the corner (left), pit complex further left
    const gs = new THREE.Group(), W = 40, sm = std({ map: tex(seats, W / 6, 1), roughness: .9 }), white = std({ color: 0xe8ecee, roughness: .5 }), steel = std({ color: 0xcfd3d7, metalness: .5, roughness: .4 });
    for (let i = 0; i < 7; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(W, h, 2, 6), sm); b.position.set(0, h / 2, -19 - i * 2 - 1); gs.add(b); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 4, .6, 20), white); roof.position.set(0, 12, -29); roof.rotation.x = .06; roof.castShadow = true; gs.add(roof);
    for (let k = -2; k <= 2; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.6, 12, .6), steel); c.position.set(k * (W + 4) / 4, 6, -19); gs.add(c); }
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * .8, W * .8 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 11, -18.9); gs.add(bn);
    gs.position.x = -64; track.add(gs);
    const pit = new THREE.Group(), pb = new THREE.Mesh(new THREE.BoxGeometry(70, 8, 14), white), pg = new THREE.Mesh(new THREE.BoxGeometry(70.1, 3, 12), std({ color: 0x2f4a60, metalness: .7, roughness: .15 })); pb.position.y = 4; pg.position.set(0, 4.6, 1); pb.castShadow = true; pit.add(pb, pg); pit.position.set(-150, 0, -44); track.add(pit);

    // ---- forested Raidillon-style hill + the Ardennes spruce wall
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), lawn(40, 40)); hill.scale.set(70, 30, 50); hill.position.set(-30, -.5, -72); track.add(hill);
    const cone = new THREE.ConeGeometry(1, 1, 8), tr = []; cone.translate(0, .5, 0);
    const spruce = (x, y, z, h) => { tr.push([x, y, z, h * .34, h * .62, h * .34]); tr.push([x, y + h * .42, z, h * .26, h * .58, h * .26]); };
    for (let i = 0; i < 260; i++) { const a = rnd() * 2 * PI, q = Math.sqrt(rnd()) * .95, x = -30 + Math.cos(a) * q * 66, z = -72 + Math.sin(a) * q * 46, y = 30 * Math.sqrt(Math.max(0, 1 - Math.pow((x + 30) / 70, 2) - Math.pow((z + 72) / 50, 2))) - 1; spruce(x, y, z, 6 + rnd() * 5); }
    for (let x = -8; x > -380; x -= 2.2 + rnd() * 2.5) spruce(x, 0, -17 - rnd() * 18, 5.5 + rnd() * 5);
    track.add(instanced(cone, std({ roughness: 1 }), tr, ["#17301f", "#1d3a25", "#122a1a", "#244630"]));
    const hz = [[-350, -300, 460, 70, 150], [130, -330, 540, 90, 160], [560, -310, 440, 65, 150], [-80, -470, 820, 120, 190]];
    hz.forEach(([x, z, sx, sy, sz], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2), std({ color: [0x3f6a40, 0x365f3a, 0x40693f, 0x3a5f3c][i], roughness: 1 })); m.scale.set(sx, sy, sz); m.position.set(x, -1, z); world.add(m); });
    const wf = []; for (let i = 0; i < 420; i++) { const [hx, hz2, sx, sy, sz] = hz[rnd() * hz.length | 0], dx = (rnd() * 2 - 1) * .92, dz = (rnd() * 2 - 1) * .92, q = 1 - dx * dx - dz * dz; if (q <= .04) continue; const hh = 10 + rnd() * 10;
      wf.push([hx + dx * sx, sy * Math.sqrt(q) - 1, hz2 + dz * sz, hh * .34, hh, hh * .34]); }
    world.add(instanced(cone, std({ roughness: 1 }), wf, ["#1d3a25", "#17301f", "#244630"]));

    // ---- flags, clouds
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fmats = [belgium, orange].map(c => std({ map: ctex(c), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 }));
    for (let i = 0; i < 2 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -14.6, gg = new THREE.PlaneGeometry(2.8, 1.87, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fmats[i % 2]); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .95, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-700, 170, -1500, 1000], [-350, 280, -1600, 1100], [-60, 200, -1500, 900], [250, 310, -1650, 1100], [560, 190, -1500, 950], [880, 290, -1600, 1000], [100, 130, -1400, 800]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .22, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "spa", sc, track, world, sun,
      barrier: { z: -13.2, zn: 13.2, d: .8, h: 1.2, tyres: false, marshals: [-30, -108, -196, -286] },
      crowd: { stands: [{ x: -64, w: 40, n: 7, z0: -19, dz: 2, dh: 1.1 }], cols: ["#f2c230", "#1d1d1d", "#e8362a", "#f4f4f2", "#ff6a00"] },
      light: { warm: .06, hemi: .97 }, clouds: { tint: "222,227,232", a: .72 }, glow: { col: 0xe8e0d4, a: .1 },
      mist: [{ parent: "track", layers: [[-34, 13, -62, 96, .3], [-170, 9, -60, 130, .22], [-300, 12, -58, 120, .26]], a: .26, tint: "236,240,242", span: 900 }] });

    function update(now, car) {
      const t = now * .001;
      flags.forEach(f => { const p = f.gg.attributes.position; for (let i = 0; i < p.count; i++) { const u = (f.base[i * 3] * Math.SQRT1_2 - f.base[i * 3 + 2] * Math.SQRT1_2) / 2.8, d = (Math.sin(u * 6 - t * 3.3 + f.ph) * .16 + Math.sin(u * 11 - t * 5.2 + f.ph * 1.7) * .035) * u;
        p.setXYZ(i, f.base[i * 3] + n.x * d, f.base[i * 3 + 1] + Math.sin(u * 5 - t * 3 + f.ph) * .05 * u, f.base[i * 3 + 2] + n.z * d); } p.needsUpdate = true; f.gg.computeVertexNormals(); });
      clouds.forEach((c, i) => { c.position.x += .08 * (1 + i * .08); if (c.position.x > 1500) c.position.x = -1500; });
      fx.update(now);
      if (car) { const w = car.getWorldPosition(MapFX.wp); sun.target.position.copy(w); sun.position.copy(w).addScaledVector(SUN, 60); }
    }
    const dress = o => { if (o.userData.rim) o.remove(o.userData.rim); o.traverse(m => { if (m.isMesh && m.material && m.material.type !== "MeshBasicMaterial") m.castShadow = true; }); return o; };
    update(0, null);
    return { track, update, dress };
  }
  return { create, bg: "#c6ced2" };
})();
