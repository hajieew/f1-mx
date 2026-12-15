// Procedural 3D F1 car (Three.js). Front = +X. Used by the intro fly-in and the Home hero.
const Car3D = (() => {
  const TAU = Math.PI;
  // Teams with a `livery` key in data.js get the painted car; all others get the silver wireframe.
  const texCache = {}, DEBUG_SKIN = /[?&]debug=skin\b/.test(location.search), dbgParts = [];
  let maxAniso = 8;                                                    // raised to the GPU's limit by makeRenderer()
  // ---------- livery atlas pipeline ----------
  // The 768/1024 px sheet is sharpened once (light unsharp mask at source size, so painted lines stay crisp), then
  // upscaled to a 2048 canvas with high-quality smoothing; mipmaps + trilinear + max anisotropy keep it sharp at grazing angles.
  // A matching roughness map makes dark carbon areas satin and painted areas glossy. Both are cached per team and shared.
  function sharpen(src) {
    const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.drawImage(src, 0, 0);
    try { const im = g.getImageData(0, 0, w, h), a = im.data, o = new Uint8ClampedArray(a), A = .55;       // unsharp: o = a + A·(a − blur3x3)
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = (y * w + x) * 4;
        for (let ch = 0; ch < 3; ch++) { const q = i + ch, b = (a[q - 4] + a[q + 4] + a[q - w * 4] + a[q + w * 4] + 4 * a[q] + a[q - w * 4 - 4] + a[q - w * 4 + 4] + a[q + w * 4 - 4] + a[q + w * 4 + 4]) / 12;
          o[q] = a[q] + A * (a[q] - b); } }
      im.data.set(o); g.putImageData(im, 0, 0); } catch (e) {}                                           // tainted (file:// without the embedded js) → unsharpened
    return c;
  }
  function texture(key) {
    if (texCache[key]) return texCache[key];
    const S = 2048, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"); g.fillStyle = "#16171b"; g.fillRect(0, 0, S, S);
    const rc = document.createElement("canvas"); rc.width = rc.height = 512; const rg = rc.getContext("2d"); rg.fillStyle = "#555"; rg.fillRect(0, 0, 512, 512);
    const map = new THREE.CanvasTexture(c), rough = new THREE.CanvasTexture(rc);
    [map, rough].forEach(t => { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = true; t.anisotropy = maxAniso; });
    map.encoding = THREE.sRGBEncoding;                                                                   // colour map: sRGB; roughness stays linear
    const img = new Image();
    img.onload = () => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(sharpen(img), 0, 0, S, S); map.needsUpdate = true;
      rg.drawImage(c, 0, 0, 512, 512);
      try { const d = rg.getImageData(0, 0, 512, 512), a = d.data;                                       // luminance → roughness (G channel is read)
        for (let i = 0; i < a.length; i += 4) { const l = (.2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]) / 255, sat = Math.max(a[i], a[i + 1], a[i + 2]) - Math.min(a[i], a[i + 1], a[i + 2]);
          const r = l < .14 && sat < 30 ? 150 : 72; a[i] = a[i + 1] = a[i + 2] = r; }                      // dark & grey = carbon/satin (~.6), paint = gloss (~.28)
        rg.putImageData(d, 0, 0); } catch (e) { rg.fillStyle = "#5a5a5a"; rg.fillRect(0, 0, 512, 512); }
      rough.needsUpdate = true; };
    img.onerror = () => console.warn(`[livery] could not load "${key}" – check assets/liveries/${key}.jpg or js/livery-${key}.js`);
    img.src = (window.LIVERIES && LIVERIES[key]) || `assets/liveries/${key}.jpg`;
    return texCache[key] = {map, rough, img};
  }

  // ---------- livery UV mapping (data-driven, override per team with TEAMS[k].skin in data.js) ----------
  // The atlases are game-style unwraps: the body is unrolled around its girth in a centre column (engine-cover halves at the
  // top, cockpit, nose tip at the bottom) and each sidepod is an island left / right of it. So the body is NOT projected from
  // above: each loft ring is unrolled by arc length from the spine, which keeps the side graphics unstretched.
  //   cx   centre column (U) · ys  [[carX, atlasV], …] rear→nose stations · hw [[atlasV, halfWidthU], …] island half-width
  //   gap  [[atlasV, U], …] dark spine gap between the engine-cover halves · air  share of the island used by the airbox
  //   podR / podL  car right (+Z) / left (−Z) sidepod island: [U at the inner edge (pod meets body), U at the outer bottom, V at rear, V at front]
  //   podIn / podOut  share of the pod girth hidden against the body / under the pod (collapsed onto the island edges)
  //   wings  optional rects {rw:[u0,v0,u1,v1], ep:[…], fw:[…]} for the rear-wing flap, rear endplates, front-wing flap
  const DEFAULT_SKIN = {cx:.5, ys:[[-2.34,.012],[-1.6,.1],[-.6,.2],[.12,.29],[.25,.34],[.9,.5],[1.3,.6],[2.2,.82],[2.97,.99]],
    hw:[[0,.165],[.31,.165],[.335,.1],[.6,.1],[.8,.07],[.92,.05],[1,.03]], gap:[[0,.022],[.3,.022],[.33,0]], air:.45,
    podR:[.33,.17,.2,.55], podL:[.67,.83,.2,.55], podIn:.28, podOut:.14};
  const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, b] = [T[i - 1], T[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return T[T.length - 1][1]; };
  // kind: "body" | "air" | "pod" (loft geometries) · "rect" (planar, for wing parts: rect = [u0,v0,u1,v1], axes = which two local axes)
  function skin(o, kind, k, rect, axes = "xy") {
    const g = o.geometry, pos = g.attributes.position, uv = new Float32Array(pos.count * 2), L = g.userData.loft;
    if (kind === "rect") { g.computeBoundingBox(); const b = g.boundingBox, A = axes[0], B = axes[1];
      for (let i = 0; i < pos.count; i++) { const a = (pos.getComponent(i, "xyz".indexOf(A)) - b.min[A]) / (b.max[A] - b.min[A] || 1), c = (pos.getComponent(i, "xyz".indexOf(B)) - b.min[B]) / (b.max[B] - b.min[B] || 1);
        uv[i * 2] = rect[0] + a * (rect[2] - rect[0]); uv[i * 2 + 1] = 1 - (rect[3] + c * (rect[1] - rect[3])); } }
    else { const {nU, nV} = L, row = nV + 1, jt = nV / 2, cum = new Float32Array(row);
      for (let i = 0; i <= nU; i++) { cum[0] = 0;
        for (let j = 1; j <= nV; j++) { const a = (i * row + j - 1), b = a + 1; cum[j] = cum[j - 1] + Math.hypot(pos.getY(b) - pos.getY(a), pos.getZ(b) - pos.getZ(a)); }
        const x = pos.getX(i * row), Gp = cum[jt] || 1, Gm = (cum[nV] - cum[jt]) || 1;
        for (let j = 0; j <= nV; j++) { const plus = j < jt, f = plus ? (cum[jt] - cum[j]) / Gp : (cum[j] - cum[jt]) / Gm;  // 0 at the spine/top → 1 at the bottom seam
          let U, Vv;
          if (kind === "pod") { const right = pos.getZ(i * row + jt) > 0, P = right ? k.podR : k.podL, gIn = k.podIn;
            // unroll the visible girth: where the pod meets the body (inner, hidden share gIn) → over the top → down the outer flank
            const gg = right ? (cum[nV] - cum[j]) / cum[nV] : cum[j] / cum[nV], t = Math.max(0, Math.min(1, (gg - gIn) / (1 - gIn - k.podOut)));
            U = P[0] + t * (P[1] - P[0]); Vv = P[2] + (x - L.x0) / (L.x1 - L.x0) * (P[3] - P[2]); }
          else { Vv = lerpT(k.ys, x); const hw = lerpT(k.hw, Vv) * (kind === "air" ? k.air : 1), gp = kind === "air" ? 0 : lerpT(k.gap, Vv);
            U = k.cx + (plus ? -1 : 1) * (gp + f * (hw - gp)); }
          uv[(i * row + j) * 2] = U; uv[(i * row + j) * 2 + 1] = 1 - Vv; } }
      for (let i = (nU + 1) * row; i < pos.count; i++) { const Vv = kind === "pod" ? (pos.getX(i) < 0 ? k.podR[2] : k.podR[3]) : lerpT(k.ys, pos.getX(i));   // cap centres
        uv[i * 2] = kind === "pod" ? (pos.getZ(i) > 0 ? k.podR[0] : k.podL[0]) : k.cx; uv[i * 2 + 1] = 1 - Vv; } }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if (DEBUG_SKIN) dbgParts.push({kind: kind === "rect" ? "wing" : kind, uv: uv.slice(), index: g.index ? g.index.array.slice() : null, pos: pos.array.slice(), L});
    return o;
  }
  function envTexture(r) { // studio-style environment so the clearcoat paint has real reflections
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
    const gr = g.createLinearGradient(0,0,0,512);
    gr.addColorStop(0,"#1b1d26"); gr.addColorStop(.5,"#8d93a6"); gr.addColorStop(.52,"#2a2c35"); gr.addColorStop(1,"#08080a");
    g.fillStyle = gr; g.fillRect(0,0,1024,512); g.fillStyle = "#fff";
    [[100,50],[420,30],[760,60]].forEach(([x,y]) => g.fillRect(x,y,170,55));
    const tex = new THREE.CanvasTexture(c); tex.mapping = THREE.EquirectangularReflectionMapping; tex.encoding = THREE.sRGBEncoding;
    return new THREE.PMREMGenerator(r).fromEquirectangular(tex).texture;
  }
  let glOK;   // probe once, so a machine without WebGL takes the SVG fallback without Three.js logging context errors
  const hasGL = () => { if (glOK === undefined) { try { const c = document.createElement("canvas"), g = c.getContext("webgl2") || c.getContext("webgl");
    glOK = !!g; if (g && g.getExtension("WEBGL_lose_context")) g.getExtension("WEBGL_lose_context").loseContext(); } catch (e) { glOK = false; } } return glOK; };
  function makeRenderer(opts) {
    if (typeof THREE === "undefined" || !hasGL()) throw new Error("WebGL unavailable");
    const r = new THREE.WebGLRenderer({antialias:true, ...opts});
    const ma = r.capabilities.getMaxAnisotropy(); if (ma > maxAniso) { maxAniso = ma; Object.values(texCache).forEach(t => [t, t.map, t.rough].forEach(x => { if (x && x.isTexture && x.anisotropy < ma) { x.anisotropy = ma; x.needsUpdate = true; } })); }
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; return r;
  }
  function stage(r) {
    const sc = new THREE.Scene(); sc.environment = envTexture(r);
    sc.add(new THREE.HemisphereLight(0xaab4ff, 0x111118, .45));
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(6,9,5); sc.add(key); return sc;
  }
  function rbox(w,h,d,r=.05,b=.02) { // rounded, beveled box (x=w, y=h, z=d)
    const s = new THREE.Shape(), x = -w/2, y = -h/2;
    s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r); s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r); s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y);
    const g = new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:6,steps:Math.max(1,Math.round(d*8))});
    g.translate(0,0,-(d-2*b)/2); return g;
  }
  function glowFloor(c1) { // coloured floor glow, like the red studio floor in the reference
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const gr = g.createRadialGradient(128,128,0,128,128,128); gr.addColorStop(0,"#fff"); gr.addColorStop(.5,"#777"); gr.addColorStop(1,"#000");
    g.fillStyle = gr; g.fillRect(0,0,256,256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(13,13),new THREE.MeshBasicMaterial({color:c1,alphaMap:new THREE.CanvasTexture(c),transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));
    m.rotation.x = -TAU/2; m.position.y = .015; return m;
  }
  // ---------- shared procedural textures (painted once, shared by every car / renderer) ----------
  function canvasTex(key, w, h, fn, srgb = true, rep = 0) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
    return texCache[key] = t;
  }
  const carbonTex = () => canvasTex("carbon", 64, 64, (g, w, h) => {            // 2x2 twill weave: alternating diagonal tows
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const k = ((x + y) / 8 | 0) % 2, gr = g.createLinearGradient(x, y, x + (k ? 8 : 0), y + (k ? 0 : 8));
      gr.addColorStop(0, k ? "#2b2d33" : "#121316"); gr.addColorStop(.5, k ? "#1c1d21" : "#26282d"); gr.addColorStop(1, k ? "#2b2d33" : "#121316"); g.fillStyle = gr; g.fillRect(x, y, 8, 8); } }, true, 10);
  const tyreBump = () => canvasTex("tyreBump", 512, 32, (g, w, h) => {          // slick: fine grain + faint circumferential wear lines
    g.fillStyle = "#808080"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = 100 + Math.random() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1); }
    for (let y = 2; y < h; y += 5) { g.fillStyle = "rgba(60,60,60,.5)"; g.fillRect(0, y, w, 1); } }, false);
  const COMPOUND = {soft:"#e8262b", medium:"#f5c518", hard:"#f2f2f2", inter:"#2fa84f", wet:"#1f6fd1"};
  const sidewallTex = col => canvasTex("side" + col, 256, 256, (g, w, h) => {   // RingGeometry UVs are planar: draw the decal as a circle
    const c = w / 2; g.translate(c, c);
    g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 104, 0, TAU * 2); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 118, 0, TAU * 2); g.stroke();
    g.fillStyle = "#e9e9e9"; g.font = "bold 15px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    ["F1MX", "RACE SLICK", "F1MX", "RACE SLICK"].forEach((txt, k) => { const a0 = k * TAU / 2, n = txt.length; for (let i = 0; i < n; i++) { const a = a0 + (i - n / 2) * .085;
      g.save(); g.rotate(a); g.translate(0, -90); g.fillText(txt[i], 0, 0); g.restore(); } });
    g.globalCompositeOperation = "destination-over"; g.fillStyle = "rgba(0,0,0,0)"; g.fillRect(-c, -c, w, h); });
  const helmetTex = (c1, c2) => canvasTex("helmet" + c1 + c2, 256, 128, (g, w, h) => { // u=.5 faces +X (forward)
    g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, h * .2, w, h * .07); g.fillRect(w * .47, 0, w * .06, h * .5);
    g.fillStyle = "#08090c"; g.fillRect(w * .36, h * .36, w * .28, h * .15);                              // visor
    g.fillStyle = "rgba(140,170,255,.35)"; g.fillRect(w * .38, h * .37, w * .24, h * .03);                  // visor sheen
    g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, h * .62, w, h * .38); });
  const shadowTex = () => canvasTex("contactShadow", 256, 128, (g) => { g.scale(1, .5);
    const gr = g.createRadialGradient(128, 128, 5, 128, 128, 120); gr.addColorStop(0, "rgba(0,0,0,.9)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }, false);

  function mats(c1, c2, style, tex, compound) {
    if (style === "wire") { const W = o => new THREE.MeshBasicMaterial({color:0xd9e2ee,wireframe:true,transparent:true,opacity:o,depthWrite:false});
      return {paint:W(.85),accent:W(.95),carbon:W(.55),rubber:W(.6),metal:W(.9),ti:W(.9),glass:W(.4),livery:W(.85),dark:W(.4),light:W(.9),brake:W(.5),side:W(.5),helmet:W(.9)}; }
    const P = (c, m, r) => new THREE.MeshPhysicalMaterial({color:new THREE.Color(c).convertSRGBToLinear(), metalness:m, roughness:r, clearcoat:.12, clearcoatRoughness:.3, envMapIntensity:.22});   // hex is sRGB; r128 stores it as linear, so convert (else navy renders lavender, red pink)
    return {paint:P(c1,0,.5), accent:P(c2,0,.5),
      // livery: white base colour (no tint on the map), non-metallic so whites stay white and blacks black; roughness from the atlas; thin clearcoat
      livery:tex ? new THREE.MeshPhysicalMaterial({color:0xffffff,map:tex.map,roughnessMap:tex.rough,roughness:1,metalness:0,clearcoat:.55,clearcoatRoughness:.12,envMapIntensity:.55}) : P(c1,.45,.3),
      carbon:new THREE.MeshPhysicalMaterial({map:carbonTex(),metalness:.35,roughness:.36,clearcoat:.8,clearcoatRoughness:.12,envMapIntensity:1}),
      rubber:new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:.9,envMapIntensity:.35,bumpMap:tyreBump(),bumpScale:.0025,side:THREE.DoubleSide}),
      metal:new THREE.MeshStandardMaterial({color:0xc9ccd1,metalness:1,roughness:.22}),
      ti:new THREE.MeshPhysicalMaterial({color:0x8d9198,metalness:1,roughness:.32,clearcoat:.4,clearcoatRoughness:.2}),
      glass:new THREE.MeshPhysicalMaterial({color:0x04060a,metalness:.2,roughness:.05,clearcoat:1}),
      dark:new THREE.MeshStandardMaterial({color:0x050506,roughness:.75}),
      light:new THREE.MeshBasicMaterial({color:0xff2414,toneMapped:false}),
      brake:new THREE.MeshStandardMaterial({color:0x2a1208,emissive:0xff5a14,emissiveIntensity:.8,roughness:.6}),
      side:new THREE.MeshStandardMaterial({map:sidewallTex(COMPOUND[compound] || COMPOUND.soft),transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1}),
      helmet:new THREE.MeshPhysicalMaterial({map:helmetTex(c1,c2),roughness:.3,clearcoat:1,clearcoatRoughness:.05})};
  }

  // ---------- geometry helpers ----------
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); // Catmull-Rom
  function keyAt(K, x) { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (x - K[i][0]) / (K[i + 1][0] - K[i][0]))), out = [];
    for (let f = 1; f < K[i].length; f++) out.push(cr((K[i - 1] || K[i])[f], K[i][f], K[i + 1][f], (K[i + 2] || K[i + 1])[f], t));
    return out; }
  // Lofted body: superellipse cross-sections along X. K = [[x, halfWidth, yBottom, yTop, zCentre?], …] (x ascending).
  // n = squareness (2 = ellipse), under = bottom width factor (sidepod undercut). Ring j = 0 / nV is the bottom seam, nV/2 the top; capped ends.
  function loft(K, nU = 48, nV = 26, n = 3, under = 1) {
    const x0 = K[0][0], x1 = K[K.length - 1][0], P = [], U = [], I = [], row = nV + 1;
    for (let i = 0; i <= nU; i++) { const x = x0 + (x1 - x0) * i / nU, [hw, yb, yt, zc = 0] = keyAt(K, x), yc = (yb + yt) / 2, hh = (yt - yb) / 2;
      for (let j = 0; j <= nV; j++) { const th = -TAU / 2 + j / nV * 2 * TAU,   /* TAU is π here: −π/2 = bottom seam */ c = Math.cos(th), s = Math.sin(th);
        const pz = Math.sign(c) * Math.pow(Math.abs(c), 2 / n), py = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
        P.push(x, yc + hh * py, zc + hw * pz * (s < 0 ? 1 + (under - 1) * -s : 1)); U.push(i / nU, j / nV); } }
    for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const a = i * row + j, b = a + row; I.push(a, b, a + 1, b, b + 1, a + 1); }
    [[0, 1], [nU, -1]].forEach(([i, dir]) => { const [, yb, yt, zc = 0] = keyAt(K, i ? x1 : x0), c0 = P.length / 3; P.push(i ? x1 : x0, (yb + yt) / 2, zc); U.push(0, 0);
      for (let j = 0; j < nV; j++) { const a = i * row + j; if (dir > 0) I.push(c0, a, a + 1); else I.push(c0, a + 1, a); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); g.computeVertexNormals(); g.userData.loft = {nU, nV, x0, x1}; return g;
  }
  function foil(ch, th, span, cam = -.05, N = 14) { // aerofoil (leading edge at x = 0, trailing edge at x = -ch), extruded across Z
    const yt = u => 5 * th * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u * u * u - .1015 * u * u * u * u), yc = u => cam * 4 * u * (1 - u), pts = [];
    for (let i = 0; i <= N; i++) { const u = 1 - i / N; pts.push(new THREE.Vector2(-u * ch, (yc(u) + yt(u)) * ch)); }
    for (let i = 1; i < N; i++) { const u = i / N; pts.push(new THREE.Vector2(-u * ch, (yc(u) - yt(u)) * ch)); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth:span, bevelEnabled:false}); g.translate(0, 0, -span / 2); return g;
  }
  function plate(pts, d, holes = []) { // flat profile in the X/Y plane, thickness d across Z (endplates, fins, pylons)
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
    holes.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))));
    const g = new THREE.ExtrudeGeometry(s, {depth:d, bevelEnabled:false, curveSegments:6}); g.translate(0, 0, -d / 2); return g;
  }
  // Merges every mesh under `root` that shares a material into one geometry (fewer draw calls; ~130 → ~45 per car).
  // deep = false: only direct children (keeps the spinning wheel groups separate); transforms are baked relative to root.
  function mergeByMaterial(root, deep) {
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mtx = new THREE.Matrix4(), groups = new Map(), list = [];
    root.traverse(o => { if (o.isMesh && (deep || o.parent === root)) list.push(o); });
    list.forEach(o => { mtx.multiplyMatrices(inv, o.matrixWorld); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(mtx);
      if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      const e = groups.get(o.material) || {gs:[], cast:o.castShadow}; e.gs.push(g); groups.set(o.material, e); o.geometry.dispose(); o.parent.remove(o); });
    groups.forEach(({gs}, mat) => { const n = gs.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let off = 0;
      gs.forEach(g => { P.set(g.attributes.position.array, off * 3); N.set(g.attributes.normal.array, off * 3); U.set(g.attributes.uv.array, off * 2); off += g.attributes.position.count; g.dispose(); });
      const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(P, 3)); bg.setAttribute("normal", new THREE.BufferAttribute(N, 3)); bg.setAttribute("uv", new THREE.BufferAttribute(U, 2));
      root.add(new THREE.Mesh(bg, mat)); });
  }
  // Frees a car's geometries and materials (shared cached textures are kept). Safe to call twice.
  function dispose(car) { if (!car) return; car.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); }

  // ---------- the car: 2026-style, front = +X, ground at y = 0 ----------
  function build(team) {
    if (DEBUG_SKIN) dbgParts.length = 0;
    const c1 = team.c1, c2 = team.c2, style = team.livery ? "solid" : "wire", m = mats(team.body || c1, team.trim || c2, style, style === "solid" ? texture(team.livery) : null, team.tyre),
      k = {...DEFAULT_SKIN, ...(team.skin || {})}, car = new THREE.Group(), wheels = [], V = THREE.Vector3, up = new V(0, 1, 0);
    const add = (g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = car) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const ell = (sx, sy, sz, seg = 16) => new THREE.SphereGeometry(1, seg, Math.max(6, seg / 2 | 0)).scale(sx, sy, sz);
    const rod = (a, b, t, mat) => { a = new V(...a); b = new V(...b); const d = b.clone().sub(a);
      const o = new THREE.Mesh(new THREE.CylinderGeometry(t, t, d.length(), 6), mat); o.position.copy(a).addScaledVector(d, .5);
      o.quaternion.setFromUnitVectors(up, d.normalize()); car.add(o); return o; };
    const mirror = (sg, fn) => [1, -1].forEach(s => fn(s * sg));

    // --- survival cell + nose + engine cover: one lofted body (livery: top projection)
    skin(add(loft([[-2.34,.07,.25,.36],[-2.1,.1,.2,.44],[-1.7,.14,.16,.52],[-1.2,.2,.13,.62],[-.6,.27,.12,.74],[-.1,.3,.12,.75],[.3,.31,.12,.66],
      [.8,.29,.12,.62],[1.2,.24,.12,.56],[1.7,.17,.12,.46],[2.2,.12,.12,.36],[2.6,.09,.13,.27],[2.97,.05,.15,.2]], 96, 40, 3.2), m.livery), "body", k);
    add(ell(.36, .035, .2, 24), m.glass, .5, .645, 0);                                    // cockpit opening
    // --- airbox / roll hoop + intake, shark fin, T-cam
    skin(add(loft([[-1.05,.08,.6,.72],[-.6,.13,.62,.86],[-.25,.15,.64,.96],[.02,.13,.68,.99],[.12,.07,.78,.95]], 32, 24, 2.8), m.livery), "air", k);
    add(ell(.03, .065, .085), m.dark, .1, .88, 0);
    add(plate([[-.5,.92],[-1.95,.8],[-2.05,.62],[-1.1,.66]], .016), m.paint);                 // shark fin (body colour: a top projection would streak on a vertical plate)
    add(box(.14, .035, .1), m.accent, -.12, 1.0, 0);
    // --- sidepods with undercut + dark inlets
    mirror(1, s => { skin(add(loft([[-1.15,.08,.16,.3,.3*s],[-.7,.18,.14,.42,.42*s],[-.1,.25,.14,.52,.5*s],[.5,.26,.15,.55,.54*s],[.86,.23,.17,.54,.55*s]], 48, 28, 3.2, .62), m.livery), "pod", k);
      add(ell(.02, .15, .19), m.dark, .86, .37, .55 * s); });
    // --- floor, edge wings, bargeboards, diffuser with strakes, gearbox
    const fl = [[1.35,.3],[1,.62],[.85,.8],[-1.15,.8],[-1.3,.55],[-1.95,.52],[-2.05,.45]], floor = plate(fl.concat(fl.slice().reverse().map(([x, z]) => [x, -z])), .03);
    floor.rotateX(TAU / 2); add(floor, m.carbon, 0, .11, 0);
    mirror(1, s => { add(box(2, .06, .015), m.carbon, -.15, .14, .8 * s); add(box(.42, .15, .012), m.carbon, 1.12, .18, .64 * s, 0, s * .14, 0);
      add(box(.3, .1, .012), m.carbon, 1.3, .17, .5 * s, 0, s * .1, 0); });
    add(box(.8, .02, 1.02), m.carbon, -1.92, .2, 0, 0, 0, -.3);
    for (let i = -2; i <= 2; i++) add(box(.72, .15, .012), m.carbon, -1.95, .25, i * .2, 0, 0, -.3);
    add(rbox(.7, .2, .24, .05), m.carbon, -1.8, .3, 0);
    // --- front wing: main plane + two flaps, endplates with cut-out + footplates, nose pylons
    add(foil(.34, .1, 1.92), m.carbon, 3.02, .085, 0, 0, 0, -.04);
    const W = k.wings || {}, wl = (rect, axes, g, ...a) => rect ? skin(add(g, m.livery, ...a), "rect", k, rect, axes) : null;   // optional livery rects for wing parts
    wl(W.fw, "zx", foil(.24, .09, 1.86), 2.76, .14, 0, 0, 0, -.3) || add(foil(.24, .09, 1.86), m.paint, 2.76, .14, 0, 0, 0, -.3);
    add(foil(.18, .09, 1.8), m.accent, 2.6, .2, 0, 0, 0, -.55);
    mirror(1, s => { add(plate([[3.06,.06],[3.06,.19],[2.78,.36],[2.44,.36],[2.4,.06]], .02, [[[2.56,.22],[2.7,.22],[2.66,.29],[2.54,.29]]]), m.paint, 0, 0, .965 * s);
      add(box(.6, .012, .09), m.carbon, 2.76, .065, .925 * s); add(box(.26, .12, .018), m.carbon, 2.6, .21, .11 * s, 0, 0, .12); });
    // --- rear wing: main plane + DRS flap (visible gap), louvred endplates, swan-neck pylon, beam wing, crash structure, rain light
    add(foil(.36, .11, 1.1), m.carbon, -2.3, .87, 0, 0, 0, -.12);
    wl(W.rw, "zx", foil(.25, .1, 1.1), -2.6, .99, 0, 0, 0, -.5) || add(foil(.25, .1, 1.1), m.paint, -2.6, .99, 0, 0, 0, -.5);
    add(foil(.2, .1, .9), m.carbon, -2.3, .44, 0, 0, 0, -.2);
    mirror(1, s => { add(plate([[-2.22,.38],[-2.22,1.13],[-2.88,1.13],[-2.88,.56],[-2.6,.38]], .025, [[[-2.3,1.0],[-2.5,1.0],[-2.5,1.04],[-2.3,1.04]], [[-2.3,.92],[-2.5,.92],[-2.5,.96],[-2.3,.96]]]), W.ep ? m.livery : m.paint, 0, 0, .565 * s);
      if (W.ep) skin(car.children[car.children.length - 1], "rect", k, s > 0 ? W.ep : [W.ep[2], W.ep[1], W.ep[0], W.ep[3]], "xy");   // left endplate mirrored so its text reads correctly
      add(box(.012, .26, .012), m.light, -2.885, .86, .565 * s); });
    add(plate([[-2.12,.4],[-2.3,.4],[-2.44,.86],[-2.32,.9]], .02), m.carbon);
    add(new THREE.CylinderGeometry(.05, .09, .42, 12).rotateZ(TAU / 2), m.carbon, -2.42, .36, 0);
    add(box(.02, .07, .12), m.light, -2.64, .36, 0);
    // --- cockpit: halo (titanium), helmet with visor, headrest, steering wheel, mirrors, camera pods
    const halo = new THREE.CatmullRomCurve3([[.02,.66,.25],[.32,.86,.265],[.7,.93,.15],[.82,.935,0],[.7,.93,-.15],[.32,.86,-.265],[.02,.66,-.25]].map(p => new V(...p)));
    add(new THREE.TubeGeometry(halo, 48, .026, 8, false), m.ti);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(.8, .935, 0), new V(.95, .8, 0), new V(1.08, .62, 0)]), 12, .024, 8, false), m.ti);
    add(new THREE.SphereGeometry(.12, 28, 18), m.helmet, .4, .79, 0);
    add(rbox(.2, .1, .46, .04), m.carbon, .15, .69, 0);
    add(box(.03, .09, .2), m.carbon, .66, .7, 0); add(box(.006, .04, .07), new THREE.MeshBasicMaterial({color:0x6ad1ff, toneMapped:false}), .644, .71, 0);
    mirror(1, s => { rod([.84, .6, .3 * s], [.79, .71, .4 * s], .012, m.carbon); add(ell(.07, .045, .12, 14), m.paint, .8, .72, .44 * s); add(box(.006, .06, .17), m.metal, .735, .72, .44 * s);
      add(new THREE.CylinderGeometry(.025, .025, .12, 10).rotateZ(TAU / 2), m.carbon, 1.02, .58, .21 * s); });
    if (style !== "solid") add(box(1.4, .012, .1), m.accent, -1.2, .75, 0, 0, 0, .12);
    // --- wheels: rounded tyre (lathe) with compound-coloured sidewall decal, carbon covers, rim lip, brake glow; suspension
    const wheel = (x, z, r, w, front) => { const sgn = Math.sign(z), g = new THREE.Group(), sp = new THREE.Group(); g.position.set(x, r, z);
      const prof = [[.62,-w/2],[.93,-w/2],[.985,-w/2+.035],[1,-w/2+.09],[1,w/2-.09],[.985,w/2-.035],[.93,w/2],[.62,w/2]].map(([a, b]) => new THREE.Vector2(a * r, b));
      add(new THREE.LatheGeometry(prof, 56).rotateX(TAU / 2), m.rubber, 0, 0, 0, 0, 0, 0, sp);
      add(new THREE.RingGeometry(r * .64, r * .97, 56), m.side, 0, 0, sgn * (w / 2 + .003), 0, sgn > 0 ? 0 : TAU, 0, sp);
      [1, -1].forEach(f => { add(new THREE.CircleGeometry(r * .63, 40), m.carbon, 0, 0, f * sgn * (w / 2 - .03), 0, f * sgn > 0 ? 0 : TAU, 0, sp);
        add(new THREE.RingGeometry(r * .58, r * .63, 40), m.metal, 0, 0, f * sgn * (w / 2 - .027), 0, f * sgn > 0 ? 0 : TAU, 0, sp); });
      for (let i = 0; i < 3; i++) { const pv = new THREE.Group(); pv.rotation.z = i * TAU * 2 / 3; add(box(r * .18, .03, .006), m.accent, r * .38, 0, sgn * (w / 2 - .025), 0, 0, 0, pv); sp.add(pv); }
      add(new THREE.CylinderGeometry(r * .44, r * .44, .03, 28).rotateX(TAU / 2), m.brake, 0, 0, -sgn * (w / 2 + .03), 0, 0, 0, g);
      add(box(.09, .24, .06), m.carbon, 0, 0, -sgn * (w / 2 + .06), 0, 0, 0, g);
      sp.userData.r = r; g.add(sp); car.add(g); wheels.push(sp);
      const zi = sgn * (Math.abs(z) - w / 2 - .07), cz = sgn * (front ? .15 : .13), t = .013;
      rod([x, r + .11, zi], [x + .3, .47, cz], t, m.carbon); rod([x, r + .11, zi], [x - .28, .45, cz], t, m.carbon);
      rod([x, r - .12, zi], [x + .33, .2, cz], t, m.carbon); rod([x, r - .12, zi], [x - .3, .2, cz], t, m.carbon);
      rod([x, r - .1, zi], [x - .16, .54, cz * .9], t * .9, m.metal);                       // pushrod
      if (front) rod([x + .1, r + .02, zi], [x + .12, .3, cz], t * .8, m.carbon);            // steering track rod
      else rod([x, r, zi], [x, .3, cz], .022, m.metal); };                                   // driveshaft
    [1, -1].forEach(s => { wheel(1.75, s * .83, .34, .36, true); wheel(-1.6, s * .84, .36, .44, false); });
    wheels.forEach(sp => mergeByMaterial(sp, true)); mergeByMaterial(car, false);       // batch draw calls (wheel parts stay inside their spinning group)
    // --- soft contact shadow (studio), coloured floor glow for the wireframe style, studio rim light
    const sh = add(new THREE.PlaneGeometry(7, 3.2), new THREE.MeshBasicMaterial({map:shadowTex(), transparent:true, depthWrite:false}), -.1, .012, 0, -TAU / 2);
    if (style === "wire") { sh.visible = false; car.userData.glow = glowFloor(c1); car.add(car.userData.glow); }
    const rim = new THREE.PointLight(c1, style === "wire" ? 1.4 : .45, 14);   /* a strong coloured rim tints a painted livery (red→pink) */ rim.position.set(-1, 2, 2.5); car.add(rim);
    Object.assign(car.userData, {m, wheels, rim, wire:style === "wire"}); return car;
  }
  function recolor(car,c1,c2) { const u = car.userData; u.rim.color.set(c1); if (u.glow) u.glow.material.color.set(c1);
    if (!u.wire) { u.m.paint.color.set(c1).convertSRGBToLinear(); u.m.accent.color.set(c2).convertSRGBToLinear(); } }

  // ---- Intro: car races in along a 45° diagonal, brakes to a stop centre-screen, then holds until the user continues ----
  // intro fly-in timing (shared with Sound.playIntro): x goes X0 → X1 over D s, eased p = 1 − (1 − t)^ease
  const INTRO = {D: 5.6, X0: -70, X1: 1.6, ease: 2.2};
  // cb.onReady(): the car has stopped · cb.onFrame(el, carWorldPos, cameraPos): every frame (el = s since start; for the intro sound)
  function play(container, team, cb) {
    let r; try { r = makeRenderer(); } catch(e) { cb.onReady(); return {stop(){}}; }
    r.setSize(innerWidth,innerHeight); container.insertBefore(r.domElement,container.firstChild);
    const MS = typeof MapScenes !== "undefined" && MapScenes.current(), baku = !!MS, sc = baku ? new THREE.Scene() : stage(r), cam = new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.1,baku ? 3000 : 400);
    let track, B = null;
    if (baku) { B = MS.create(r,sc); track = B.track; }   // Settings → Map (js/baku3d.js, js/albert3d.js via js/maps.js)
    else {
    r.toneMapping = THREE.LinearToneMapping; r.toneMappingExposure = 1;
    sc.background = new THREE.Color(0x050507); sc.fog = new THREE.Fog(0x050507,30,150);
    track = new THREE.Group(); track.rotation.y = -TAU/4; sc.add(track);
    const bx = (w,h,d) => new THREE.BoxGeometry(w,h,d);
    const mk = (w,h,d,col,x,y,z,rough=.6) => { const o = new THREE.Mesh(bx(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:rough,metalness:.1})); o.position.set(x,y,z); track.add(o); };
    mk(500,.01,500,0x070a07,0,-.03,0,1); mk(400,.02,16,0x16161a,0,-.01,0,.5);
    [1,-1].forEach(sg => { mk(400,.022,.22,0xffffff,0,0,sg*7.4); for (let i = 0; i < 70; i++) mk(1.2,.03,.7,i%2 ? 0xffffff : team.c1,-30+i*1.2,0,sg*8.1); });
    for (let i = -80; i < 40; i++) mk(2,.022,.15,0xdddddd,i*5,0,-1.5);
    }
    const car = build(team); car.position.z = 1.2; track.add(car);
    if (B) B.dress(car);   // intro: only the selected team's car (no rival)
    const {D, X0, X1, ease} = INTRO, t0 = performance.now(), wp = new THREE.Vector3(), tg = new THREE.Vector3();
    const sm = t => t*t*(3-2*t), cl = t => Math.max(0,Math.min(1,t));
    const fz = f => cam.aspect >= 1.5 ? f : 2*Math.atan(Math.tan(f*Math.PI/360)*1.5/cam.aspect)*180/Math.PI;   // portrait: keep the landscape horizontal view
    let raf, ready = false, alive = true;
    const onResize = () => { r.setSize(innerWidth,innerHeight); cam.aspect = innerWidth/innerHeight; cam.updateProjectionMatrix(); };
    addEventListener("resize",onResize);
    (function frame(now) {
      if (!alive) return;
      const el = (now-t0)/1000, t = Math.min(el/D,1), p = 1-Math.pow(1-t,ease), x = X0+(X1-X0)*p;
      car.position.x = x; car.position.y = Math.sin(now*.05)*.003;
      car.userData.wheels.forEach(w => w.rotation.z = -(x-X0)/w.userData.r);
      const d = sm(cl((el-2.5)/4)), f = .55+.45*sm(t);           // camera dolly-in + lock onto the car
      car.getWorldPosition(wp);
      if (B) { B.update(now,car);
        cam.position.set(Math.sin(el*.45)*(.3+1.0*d),.95+.35*d,11-.2*d);                     // low trackside camera, horizon at ~45% like the reference
        cam.lookAt(tg.set(wp.x*f+2.44*(1-f),1.0,wp.z*f+3.55*(1-f))); cam.fov = fz(38-4*d); cam.updateProjectionMatrix(); }
      else {
      cam.position.set(Math.sin(el*.45)*(.3+1.6*d),1.25+.35*d,11-3.6*d);
      cam.lookAt(tg.set(wp.x*f+2.44*(1-f),.6,wp.z*f+3.55*(1-f))); cam.fov = fz(38-4*d); cam.updateProjectionMatrix(); }
      r.render(sc,cam);
      if (cb.onFrame) cb.onFrame(el, wp, cam.position);
      if (t >= 1 && !ready) { ready = true; cb.onReady(); }
      raf = requestAnimationFrame(frame);
    })(performance.now());
    return {stop() { alive = false; cancelAnimationFrame(raf); removeEventListener("resize",onResize); setTimeout(() => r.dispose(),1200); }};
  }

  // ---- Hero: slow turntable with pointer parallax ----
  function mount(el, team) {
    let r; try { r = makeRenderer({alpha:true}); } catch(e) { return null; }
    r.toneMapping = THREE.LinearToneMapping; r.toneMappingExposure = 1;   // studio hero: no filmic hue shift on the livery (papaya stays papaya)
    el.innerHTML = ""; el.appendChild(r.domElement);
    const sc = stage(r), cam = new THREE.PerspectiveCamera(32,1,.1,100); let car = build(team); sc.add(car); debugWire(car); debugPanel(team);
    const st = {mx:0,my:0};
    el.addEventListener("pointermove", e => { const b = el.getBoundingClientRect(); st.mx = (e.clientX-b.left)/b.width-.5; st.my = (e.clientY-b.top)/b.height-.5; });
    const size = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w,h,false); cam.aspect = w/h; cam.updateProjectionMatrix(); };
    new ResizeObserver(size).observe(el); size();
    (function loop(now) { requestAnimationFrame(loop); if (!el.offsetParent) return;
      car.rotation.y = -.65+Math.sin(now*.0004)*.35+st.mx*.5; car.position.y = Math.sin(now*.002)*.01;
      const k = Math.max(1, 1.45/cam.aspect); cam.position.set(.5*k,(2.3+st.my*-.8)*k,9.8*k); cam.lookAt(0,.55,0); r.render(sc,cam); })(0);   // k: pull back on portrait screens so the car fits
    return {setTeam:t => { sc.remove(car); dispose(car); car = build(t); sc.add(car); debugWire(car); debugPanel(t); }};
  }
  // ---- ?debug=skin: atlas with every livery part's UV wireframe (yellow body, magenta airbox, cyan sidepods, green wings) ----
  function debugPanel(team) {
    if (!DEBUG_SKIN) return;
    let el = document.getElementById("skinDbg");
    if (!el) { el = document.createElement("div"); el.id = "skinDbg"; el.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:3000;background:#000e;border:1px solid #fff4;padding:8px;font:11px/1.4 monospace;color:#ddd;max-width:540px"; document.body.appendChild(el); }
    const N = 520, c = document.createElement("canvas"); c.width = c.height = N; c.style.cssText = "display:block;width:" + N + "px;height:" + N + "px"; const g = c.getContext("2d"), t = team.livery && texCache[team.livery];
    const col = {body:"rgba(255,230,0,.55)", air:"rgba(255,0,255,.6)", pod:"rgba(0,230,255,.6)", wing:"rgba(60,255,90,.7)"};
    const draw = () => { g.fillStyle = "#222"; g.fillRect(0, 0, N, N); if (t && t.img.complete && t.img.naturalWidth) g.drawImage(t.img, 0, 0, N, N);
      g.lineWidth = .6; dbgParts.forEach(({kind, uv, index}) => { g.strokeStyle = col[kind]; g.beginPath(); const n = index ? index.length : uv.length / 2;
        for (let f = 0; f < n; f += 3) { const id = q => index ? index[f + q] : f + q, P = q => [uv[id(q) * 2] * N, (1 - uv[id(q) * 2 + 1]) * N];
          const [a, b, d] = [P(0), P(1), P(2)]; g.moveTo(...a); g.lineTo(...b); g.lineTo(...d); g.closePath(); } g.stroke(); }); };
    draw(); if (t && !t.img.complete) t.img.addEventListener("load", draw, {once: true});
    el.innerHTML = `<b>debug=skin</b> · ${team.name} · livery: ${team.livery || "— (wireframe style)"}<br><span style="color:#ff0">■ body</span> <span style="color:#f0f">■ airbox</span> <span style="color:#0ef">■ sidepods</span> <span style="color:#3f5">■ wings</span> · skin override: <code>${JSON.stringify(team.skin || {})}</code>`;
    el.prepend(c);
  }
  function debugWire(car) { if (!DEBUG_SKIN || !car.userData.m || car.userData.wire) return; const wm = new THREE.MeshBasicMaterial({color:0x00ffff, wireframe:true, transparent:true, opacity:.25, depthTest:false});
    car.children.filter(o => o.isMesh && o.material === car.userData.m.livery).forEach(o => o.add(new THREE.Mesh(o.geometry, wm))); }
  return {build,recolor,play,mount,makeRenderer,dispose,debugPanel,DEBUG_SKIN,dbgParts,INTRO};
})();
