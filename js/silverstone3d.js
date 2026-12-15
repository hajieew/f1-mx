// Silverstone Circuit (Northamptonshire, UK) – simple procedural 3D diorama (Three.js r128), same API as the other map files.
// Research notes: built on the WWII RAF Silverstone bomber airfield (flat, open land; Wellington + Hangar straights named after the airfield's runways and
// two big hangars); "The Wing" pit/paddock complex on the Hamilton Straight; Maggotts–Becketts–Chapel grandstands; Union Jacks; typical British sky and countryside.
// Layout: track along local +X; far side (−Z): wide tarmac run-off, tyre wall + fence, The Wing (left), grandstand (centre-left), airfield hangars + hedgerows + patchwork fields behind.
const Silverstone = (() => {
  const PI = Math.PI;
  const SUN = new THREE.Vector3(-.3, .5, .78).normalize();
  const SKY = [[0, "#6f8fb4"], [.278, "#86a5c6"], [.378, "#9db8d2"], [.411, "#b4c9dc"], [.439, "#c8d6e2"], [.461, "#d8e1e8"], [.483, "#e4e9ec"], [.5, "#edefef"], [.51, "#d0d4d3"], [1, "#a4aca4"]];
  const ENV = [[0, "#7f9cc0"], [.3, "#a8bfd6"], [.46, "#e2e8ec"], [.5, "#eef0f0"], [.52, "#5d7a4c"], [1, "#27331f"]];

  function create(r, sc) {
    const { cv, tex, std, instanced, sbox, rnd, skyDome, envMap } = Baku.util;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMappingExposure = .9;
    sc.environment = envMap(r, ENV, [[110, .44], [370, .44]]); sc.fog = new THREE.FogExp2(0xdde2e5, .0011); MapFX.sky(sc, SKY, { warm: "240,228,212", k: .1 });
    sc.add(new THREE.HemisphereLight(0xd2e0ee, 0x66804e, 1.0));
    const sun = new THREE.DirectionalLight(0xfff6e6, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 120 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    sc.add(sun, sun.target);
    const track = new THREE.Group(); track.rotation.y = -PI / 4; sc.add(track);
    const world = new THREE.Group(); sc.add(world);
    const L = 520, XC = -200;
    const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; track.add(m); return m; };
    const ctex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

    // ---- textures
    const asphalt = MapFX.asphalt("#47484d"); // 20 m tile: aggregate, patches, sealed cracks, oil drops (js/mapfx.js)
    const runoff = cv(128, 128, (g, w, h) => { g.fillStyle = "#6e7075"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { const v = 100 + rnd() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v + 3},${.2 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } });
    const kerb = MapFX.kerb("#d3151b", "#f4f4f2");
    const grass = cv(256, 256, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#6c9c48" : "#5e8e3e"; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 40 : 190},${rnd() < .5 ? 90 : 210},${rnd() < .5 ? 30 : 90},${.06 + rnd() * .1})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 3); } });
    const tyres = cv(128, 64, (g, w, h) => { g.fillStyle = "#17181a"; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const cx = x * 32 + 16, cy = y * 32 + 16; g.fillStyle = "#2a2b2e"; g.beginPath(); g.arc(cx, cy, 14, 0, 2 * PI); g.fill(); g.fillStyle = "#0b0b0c"; g.beginPath(); g.arc(cx, cy, 6, 0, 2 * PI); g.fill(); g.strokeStyle = (x + y) % 2 ? "#1d3fa0" : "#e8e8e8"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 14, 0, 2 * PI); g.stroke(); } });
    const fenceT = cv(64, 64, (g, w, h) => { g.strokeStyle = "rgba(220,224,230,.95)"; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); });
    const seats = cv(128, 128, (g, w, h) => { g.fillStyle = "#1d3a7c"; g.fillRect(0, 0, w, h); const cols = ["#f4f4f2", "#c8102e", "#e8e8e8", "#2a2e38", "#c9d2e6"]; for (let y = 4; y < h; y += 8) { g.fillStyle = "rgba(0,10,40,.45)"; g.fillRect(0, y + 6, w, 2); for (let x = 3; x < w; x += 6) if (rnd() < .72) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(x, y, 4, 5); } } });
    const banner = cv(1024, 96, (g, w, h) => { g.fillStyle = "#0e2a6b"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8102e"; g.fillRect(0, h - 12, w, 12); g.fillStyle = "#fff"; g.font = "bold 46px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("SILVERSTONE · HOME OF BRITISH MOTOR RACING", w / 2, h / 2 - 3); });
    const jack = cv(300, 150, (g, w, h) => { g.fillStyle = "#012169"; g.fillRect(0, 0, w, h); const dg = (lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); };
      dg(34, "#fff"); dg(14, "#c8102e"); g.fillStyle = "#fff"; g.fillRect(w / 2 - 25, 0, 50, h); g.fillRect(0, h / 2 - 25, w, 50); g.fillStyle = "#c8102e"; g.fillRect(w / 2 - 15, 0, 30, h); g.fillRect(0, h / 2 - 15, w, 30); });
    const metal = cv(64, 64, (g, w, h) => { g.fillStyle = "#c4cace"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(90,100,110,.5)"; for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h); });
    const cloud = cv(256, 64, (g) => { g.scale(1, .25); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(238,241,245,.95)"); gr.addColorStop(.5, "rgba(228,232,238,.55)"); gr.addColorStop(1, "rgba(228,232,238,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });

    // ---- track, wide tarmac run-off, kerbs, tyre wall, fence, grass
    plane(L, 13.2, std({ map: tex(asphalt, L / 20, 1.3), roughness: .86 }), XC, 0, 0);
    plane(L, 27, std({ map: tex(runoff, L / 8, 3.4), roughness: .95 }), XC, -.006, 0);
    plane(L, 6, MapFX.rubberMat(), XC, .004, .4);
    [-1, 1].forEach(s => { plane(L, .2, std({ color: 0xf4f4f1, roughness: .7 }), XC, .005, s * 6.35); plane(L, 1, std({ map: tex(kerb, L / 1.6, 1), roughness: .6 }), XC, .012, s * 6.95); });
    const tw = std({ map: tex(tyres, L / 4.5, 1), roughness: .9 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(L, 1.2, .8), tw); b.position.set(XC, .6, s * 13.5); b.receiveShadow = true; track.add(b); });
    const FL = 400, ft = tex(fenceT, FL / .55, 5 / .55); ft.encoding = THREE.LinearEncoding;
    const fence = new THREE.Mesh(new THREE.PlaneGeometry(FL, 5), std({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, metalness: .55, roughness: .45 })); fence.position.set(-225, 3.5, -14.2); track.add(fence);
    const fp = []; for (let x = -10; x > -425; x -= 5) fp.push([x, 3, -14.2]);
    track.add(instanced(new THREE.BoxGeometry(.1, 6, .1), std({ color: 0x8f949c, metalness: .7, roughness: .4 }), fp));
    MapFX.patch(grass, { dark: "30,58,22", light: "160,186,104" });
    const lawn = (w, d) => std({ map: tex(grass, w / 16, d / 16), roughness: 1 });
    plane(L, 300, lawn(L, 300), XC, -.012, -164); plane(L, 70, lawn(L, 70), XC, -.012, 48);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), std({ color: 0x6a964a, roughness: 1 })); ground.rotation.x = -PI / 2; ground.position.y = -.9; world.add(ground);
    [["#d8c83c", -60, -150, 130, 60], ["#7ea84e", -190, -170, 140, 70], ["#b8a85a", -320, -150, 110, 60], ["#d8c83c", -120, -240, 160, 70], ["#8fb35a", -260, -250, 150, 70], ["#a89a64", 10, -210, 100, 60]].forEach(([c, x, z, w, d]) => plane(w, d, std({ color: c, roughness: 1 }), x, -.008, z));   // patchwork fields (rapeseed yellow, crops)

    // ---- The Wing (long curved-roof pit complex) + banner
    const wing = new THREE.Group(), white = std({ color: 0xf4f6f8, roughness: .45 }), glass = std({ color: 0x35536f, metalness: .7, roughness: .15 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(96, 9, 18), white), gl = new THREE.Mesh(new THREE.BoxGeometry(96.1, 3.4, 16), glass); body.position.y = 4.5; gl.position.set(0, 5.2, 1); body.castShadow = true;
    const sh = new THREE.Shape(); sh.moveTo(-50, 0); sh.lineTo(50, 0); sh.lineTo(58, 24); sh.lineTo(-58, 24); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: false }); rg.rotateX(PI / 2); const roof = new THREE.Mesh(rg, white); roof.position.set(0, 10, -14); roof.rotation.x = .08; roof.castShadow = true;
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(50, 50 * 96 / 1024), new THREE.MeshBasicMaterial({ map: ctex(banner) })); bn.position.set(0, 7.6, 9.1);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(8, 16, 8), white); tower.position.set(38, 17, -2); tower.castShadow = true;
    const le = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 116, 14), white); le.rotation.z = PI / 2; le.position.set(0, 7.65, 9.9);
    const fins = []; for (let x = -46; x <= 46; x += 4) fins.push([x, 5.2, 8.6, 1, 1, 1, 0]);
    wing.add(body, gl, roof, bn, tower, le, MapFX.inst(new THREE.BoxGeometry(.3, 3.8, .9), std({ color: 0xdfe4e8, metalness: .4, roughness: .35 }), fins)); wing.position.set(-150, 0, -42); track.add(wing);

    // ---- grandstand (Becketts-style, navy/white/red fans)
    const gs = new THREE.Group(), sm = std({ map: tex(seats, 6, 1), roughness: .9 }), steel = std({ color: 0xd8dade, metalness: .5, roughness: .4 });
    for (let i = 0; i < 6; i++) { const h = 1.1 * (i + 1), b = new THREE.Mesh(sbox(34, h, 2, 6), sm); b.position.set(0, h / 2, -19 - i * 2 - 1); gs.add(b); }
    const gr = new THREE.Mesh(new THREE.BoxGeometry(36, .5, 14), white); gr.position.set(0, 9, -26); gr.rotation.x = .06; gs.add(gr);
    [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.BoxGeometry(.5, 9, .5), steel); c.position.set(s * 17, 4.5, -19.5); gs.add(c); });
    gs.position.x = -66; track.add(gs);

    // ---- airfield hangars (barrel roofs), hedgerow oaks, flags
    const hang = (x, z) => { const g = new THREE.Group(), hm = std({ map: tex(metal, 12, 3), roughness: .6, metalness: .3, side: THREE.DoubleSide });
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 70, 20, 1, true, 0, PI), hm); arch.rotation.z = PI / 2; arch.rotation.y = PI; arch.position.y = 0; arch.castShadow = true;
      const end = new THREE.Mesh(new THREE.CircleGeometry(15, 20, 0, PI), std({ color: 0xb4babe, side: THREE.DoubleSide })); end.position.set(35, 0, 0); end.rotation.y = PI / 2; const end2 = end.clone(); end2.position.x = -35;
      g.add(arch, end, end2); g.position.set(x, 0, z); track.add(g); };
    hang(-40, -105); hang(-92, -112);
    const oaks = [], trunks = [], leaf = ["#3f6d36", "#35602f", "#4a7a3e", "#2f5a2c"];
    for (let x = -6; x > -380; x -= 6 + rnd() * 9) { if (x > -100 && x < -34) continue; const z = -24 - rnd() * 6, h = 4 + rnd() * 2.5, rr = 3 + rnd() * 2; trunks.push([x, h / 2, z, 1, h, 1]); oaks.push([x, h + rr * .6, z, rr, rr * .85, rr]); }
    for (let i = 0; i < 90; i++) { const x = -rnd() * 380, z = -120 - rnd() * 140, rr = 3.5 + rnd() * 3; trunks.push([x, 2.5, z, 1, 5, 1]); oaks.push([x, 5 + rr * .6, z, rr, rr * .85, rr]); }
    track.add(instanced(new THREE.CylinderGeometry(.2, .35, 1, 6), std({ color: 0x5a4636, roughness: 1 }), trunks));
    track.add(instanced(new THREE.SphereGeometry(1, 8, 6), std({ roughness: .95 }), oaks, leaf));
    const flags = [], n = new THREE.Vector3(Math.SQRT1_2, 0, Math.SQRT1_2), fm = std({ map: ctex(jack), color: 0xcfcfcf, side: THREE.DoubleSide, roughness: .8 });
    for (let i = 0; i < 1 /* one flag per type */; i++) { const x = -8 - i * 6.5, z = -15, gg = new THREE.PlaneGeometry(2.8, 1.4, 18, 6); gg.translate(1.4, 0, 0); gg.rotateY(PI / 4);
      const fl = new THREE.Mesh(gg, fm); fl.position.set(x, 7.6, z); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .08, 8.6, 8), std({ color: 0xe6e8ea, metalness: .6, roughness: .3 })); pole.position.set(x, 4.3, z); track.add(fl, pole);
      flags.push({ gg, base: gg.attributes.position.array.slice(), ph: i * .9 }); }

    // ---- distant tree line + heavy British clouds
    const far = []; for (let i = 0; i < 260; i++) { const rr = 8 + rnd() * 8; far.push([-1100 + rnd() * 2200, rr * .5, -420 - rnd() * 80, rr, rr, rr]); }
    world.add(instanced(new THREE.SphereGeometry(1, 7, 5), std({ roughness: 1 }), far, ["#4a7a3e", "#3f6d36", "#587f45", "#35602f"]));
    const cmat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cloud), transparent: true, opacity: .95, depthWrite: false, fog: false, toneMapped: false });
    const clouds = [[-700, 190, -1500, 1000], [-350, 300, -1600, 1100], [-60, 220, -1500, 900], [250, 330, -1650, 1100], [560, 210, -1500, 950], [880, 300, -1600, 1000], [-900, 330, -1700, 1000], [100, 140, -1400, 800]].map(([x, y, z, s]) => { const sp = new THREE.Sprite(cmat); sp.position.set(x, y, z); sp.scale.set(s, s * .22, 1); world.add(sp); return sp; });

    // ---- light polish (js/mapfx.js): light balance, horizon glow, cloud layers, barrier detail, crowd, props
    const fx = MapFX.enhance({ id: "silverstone", sc, track, world, sun,
      barrier: { z: -13.5, zn: 13.5, d: .8, h: 1.2, tyres: false },
      crowd: { stands: [{ x: -66, w: 34, n: 6, z0: -19, dz: 2, dh: 1.1 }], cols: ["#1d3a7c", "#f4f4f2", "#c8102e", "#2a2e38", "#6a8fb4"] },
      props: [{ kind: "bush", n: 40, x: [-100, -420], z: [-16.2, -19], s: [.6, 1.4], cols: ["#3f6d36", "#35602f", "#4a7a3e"] }],
      light: { warm: .08, hemi: .95 }, clouds: { tint: "236,239,244", a: .7 } });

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
  return { create, bg: "#d6dde3" };
})();
