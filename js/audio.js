// ===== Sound: the app's single audio module (Web Audio API, no libraries) =====
// Used in three places: the intro (ignition + 3D fly-in), the Reaction Test and the F1 Race; Settings → Sound sets the master volume.
//
// Graph:  sources → bus (engine | sfx) → master (volume² × mute) → compressor/limiter → speakers
// Files:  a sound listed in assets/sounds/sounds.json is decoded once and used; anything else is synthesised.
//         (A manifest instead of probing: a missing file would put a 404 in the console.) Not fetched under file://.
// Policy: the AudioContext is created/resumed only from a user gesture (Sound.unlock()); nothing autoplays.
//         Every method is a safe no-op when Web Audio is unavailable or the context does not exist yet.
const Sound = (() => {
  // ---------------- tuning ----------------
  const T = {
    // levels (linear gain)
    DEF_VOLUME: .7, MASTER_TRIM: .9, BUS_ENGINE: .5, BUS_SFX: .75,
    // engine: a turbo-hybrid V6 fires 3 times per crank revolution → fundamental Hz = rpm / 60 × 3
    RPM_IDLE: 4000, RPM_LAUNCH: 8200, RPM_SHIFT_LOW: 7400, RPM_MAX: 12400, RPM_REVERSE: 6000,
    PITCH_SMOOTH: .045,          // s, time constant of rpm changes (upshift "snap" ≈ 3×)
    TONE_LIFT: 650, TONE_OPEN: 5200,  // low-pass Hz off throttle → full throttle at max rpm
    POP_RATE: 9,                 // crackles per second just after lifting off at high rpm
    POP_RPM: 8300,               // no crackle below this rpm
    LIMITER_AT: .985, LIMITER_HZ: 24,  // game rpm (0.55–1) where the limiter flutters, flutter rate
    // tyres
    SLIP_MIN: 70, SLIP_MAX: 330,       // F1 Race car.slip (px/s): squeal starts / full
    SQUEAL_HZ: [1500, 2300],           // squeal band centre, light → heavy slide
    SQUEAL_GAIN: .42, SCRUB_GAIN: .55, HISS_GAIN: .16,
    // intro fly-in
    INTRO_TOP_RPM: 11800, INTRO_LIFT: 1.05, INTRO_DOWN_RPM: 8300, INTRO_CLUTCH_RPM: 5400,
    DOPPLER: 3,                  // world units → metres for the Doppler shift (exaggerates the pitch drop)
    SOUND_SPEED: 343, DIST_REF: 7, PAN_WIDTH: .95,
    // start lights / UI tones
    BEEP_HZ: 880, BEEP_LEN: .11, BEEP_RISE: 1 / 48,  // per light: +¼ semitone
    GO_HZ: [660, 1320]
  };
  const FILES = ["intro-engine.mp3", "race-start.mp3", "lights-beep.mp3", "engine-loop.mp3", "skid.mp3", "shift.mp3", "backfire.mp3"];
  const MANIFEST = "assets/sounds/sounds.json", ENGINE_LOOP_HZ = 300;   // engine-loop.mp3 recorded at ≈ 6000 rpm (300 Hz firing)
  const NOOP = {stop() {}}, NOSEQ = {cancel() {}};

  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, bus = {}, noiseBuf = null, buf = {}, loading = false, unlocked = false;
  let vol = T.DEF_VOLUME, muted = false, paused = false, pauseT = 0, listeners = [], hintEl = null, want = false;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hz = rpm => rpm / 20;                                   // rpm / 60 × 3
  const now = () => ctx.currentTime;
  const gain = (v = 1, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const off = n => { try { n.disconnect(); } catch (e) {} };
  const halt = s => { try { s.stop(); } catch (e) {} };
  const activated = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;

  // ---------------- context, master chain, preferences ----------------
  function readPrefs() {
    const S = typeof Store !== "undefined" ? Store : null, v = S && S.get("volume");
    vol = typeof v === "number" && isFinite(v) ? clamp(v) : T.DEF_VOLUME; muted = !!(S && S.get("muted") === true);
  }
  const level = () => muted ? 0 : vol * vol * T.MASTER_TRIM;     // perceptual curve: gain = volume²
  function ensure() {
    if (ctx) return ctx;
    if (!AC || !activated()) return null;
    try { ctx = new AC({latencyHint: "interactive"}); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    readPrefs();
    const comp = ctx.createDynamicsCompressor();                 // gentle limiter: nothing clips, nothing jumps out
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 10; comp.attack.value = .003; comp.release.value = .22;
    master = gain(level()); master.connect(comp); comp.connect(ctx.destination);
    bus.engine = gain(T.BUS_ENGINE, master); bus.sfx = gain(T.BUS_SFX, master);
    const n = ctx.sampleRate * 2 | 0; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ctx.onstatechange = hint;
    load();
    return ctx;
  }
  // Call from a click / tap / key handler. Creates or resumes the context (plus the old iOS silent-buffer unlock).
  function unlock() {
    if (!ensure()) return false;
    if (ctx.state !== "running" && !document.hidden) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    if (!unlocked) { unlocked = true; try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) {} }
    return true;
  }
  // For sounds requested outside a handler: uses the context if it exists (wakes it if suspended), never autoplays.
  function live() {
    if (!ctx && !ensure()) { want = true; return false; }
    if (ctx.state === "suspended" && !document.hidden) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); want = true; setTimeout(hint, 700); }
    return true;
  }
  function apply() { if (master) master.gain.setTargetAtTime(level(), now(), .03); }
  function emit() { const s = {volume: vol, muted}; listeners.forEach(f => { try { f(s); } catch (e) {} }); }
  function setVolume(v, save = true) {                            // save = false while dragging (persist on release)
    vol = clamp(+v || 0); if (muted && vol > 0) muted = false;     // moving the slider up unmutes
    apply(); if (save && typeof Store !== "undefined") { Store.set("volume", Math.round(vol * 100) / 100); Store.set("muted", muted); } emit();
  }
  function setMuted(b) { muted = !!b; apply(); if (typeof Store !== "undefined") Store.set("muted", muted); emit(); hint(); }
  function sync() { readPrefs(); apply(); emit(); }               // after Store.reset()

  // pause: engine/loops fade out, then the context is suspended (one-shots still wake it); resume restores them
  function pause() {
    if (!ctx || paused) return; paused = true;
    bus.engine.gain.setTargetAtTime(0, now(), .04);
    clearTimeout(pauseT); pauseT = setTimeout(() => { if (paused && ctx.state === "running") ctx.suspend().catch(() => {}); }, 180);
  }
  function resume() {
    if (!ctx) return; paused = false; clearTimeout(pauseT);
    if (!document.hidden) ctx.resume().catch(() => {});
    bus.engine.gain.setTargetAtTime(T.BUS_ENGINE, now(), .06);
  }
  readPrefs();
  document.addEventListener("visibilitychange", () => { if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else if (!paused) ctx.resume().catch(() => {}); });
  // any later gesture resumes a context the browser left suspended (iOS, background tabs); never creates one
  // (on touch, the first pointerdown does not count as activation yet: a start sequence asked for then is replayed here)
  ["pointerdown", "pointerup", "keydown", "touchend", "click"].forEach(ev => addEventListener(ev, () => {
    if (ctx ? ctx.state !== "running" && !paused && !document.hidden : want && activated()) unlock();
    if (ctx && deferred) { const d = deferred, el = (performance.now() - d.t) / 1000; deferred = null;
      d.h.inner = lights({...d.seq, beeps: (d.seq.beeps || []).map(b => ({...b, at: b.at - el})).filter(b => b.at > -.03), out: d.seq.out == null || d.seq.out - el < -.03 ? null : d.seq.out - el}); }
  }, {capture: true, passive: true}));

  // tiny "tap to enable sound" pill, only while a sound was wanted and the browser still blocks the context
  function hint() {
    const show = want && ctx && ctx.state !== "running" && !document.hidden && !paused && !muted;
    if (!show) { if (ctx && ctx.state === "running") want = false; if (hintEl) { hintEl.remove(); hintEl = null; } return; }
    if (hintEl) return;
    hintEl = document.createElement("button"); hintEl.type = "button"; hintEl.className = "snd-hint"; hintEl.textContent = "🔈 Tap to enable sound";
    hintEl.onclick = () => { unlock(); hint(); }; document.body.appendChild(hintEl);
  }

  // ---------------- optional files (assets/sounds/sounds.json → {"files": [...]}) ----------------
  function load() {
    if (loading || location.protocol === "file:" || !window.fetch) return; loading = true;
    const decode = ab => new Promise(res => { try { const p = ctx.decodeAudioData(ab, res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); } });
    fetch(MANIFEST, {cache: "no-cache"}).then(r => r.ok ? r.json() : {}).then(m => Promise.all((Array.isArray(m.files) ? m.files : []).filter(f => FILES.includes(f)).map(f =>
      fetch("assets/sounds/" + f).then(r => r.ok ? r.arrayBuffer() : null).then(ab => ab && decode(ab)).then(b => { if (b) buf[f] = b; }).catch(() => {})))).catch(() => {});
  }
  function playBuf(name, o = {}) {                               // one-shot from a decoded file
    const b = buf[name]; if (!b || !live()) return null;
    const t = now() + (o.at || 0), s = ctx.createBufferSource(), g = gain(o.g == null ? 1 : o.g, o.bus || bus.sfx);
    s.buffer = b; s.playbackRate.value = o.rate || 1; s.connect(g); s.start(t); s.onended = () => off(g);
    return {stop() { off(g); halt(s); }};
  }

  // ---------------- synth building blocks ----------------
  let WAVES = null;
  function waves() {                                             // engine timbres as periodic waves (one oscillator each)
    if (WAVES) return WAVES; const N = 40, re = new Float32Array(N), a = new Float32Array(N), b = new Float32Array(N);
    for (let n = 1; n < N; n++) {
      a[n] = Math.pow(n, -.85) * (n % 3 === 0 ? 1.3 : n % 2 ? 1 : .78) * (n > 12 ? .7 : 1);   // firing order: buzzy, 3rd-order emphasis
      b[n] = (n % 2 ? 1 : .35) * Math.pow(n, -1.3); }                                            // half order: round rumble
    return WAVES = {v6: ctx.createPeriodicWave(re, a), sub: ctx.createPeriodicWave(re, b)};
  }
  let CURVE = null;
  const curve = () => CURVE || (CURVE = (() => { const n = 1024, c = new Float32Array(n), k = 2.2;
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; })());

  // One engine voice (≈ 14 nodes). fc (ConstantSource, Hz) drives both oscillators and the exhaust band-pass, so pitch is one parameter.
  //   oscA (firing order) + oscB (half order) + exhaust noise → drive → soft clip → tone (low-pass) → level → cut (shift dips) → lim → out
  //   noise → pbp → pop (crackles, bypass the low-pass)          optional: limiter flutter LFO → lim.gain, wobble LFO → fc (idle lope)
  function makeEngine(dest, o = {}) {
    const v = {nodes: [], srcs: [], popFree: 0}, k = n => (v.nodes.push(n), n), W = waves();
    v.fc = k(ctx.createConstantSource()); v.fc.offset.value = o.hz || hz(T.RPM_IDLE);
    v.drive = k(gain(.8)); const sh = k(ctx.createWaveShaper()); sh.curve = curve(); sh.oversample = "2x";
    v.tone = k(filter("lowpass", 1200, .9)); v.level = k(gain(0)); v.cut = k(gain(1)); v.lim = k(gain(1)); v.out = k(gain(1));
    v.drive.connect(sh); sh.connect(v.tone); v.tone.connect(v.level); v.level.connect(v.cut); v.cut.connect(v.lim); v.lim.connect(v.out); v.out.connect(dest);
    const loop = o.loop && buf["engine-loop.mp3"];
    if (loop) {                                                  // recorded loop: playbackRate follows fc
      const s = k(ctx.createBufferSource()), r = k(gain(1 / ENGINE_LOOP_HZ)); s.buffer = loop; s.loop = true; s.playbackRate.value = 0;
      v.fc.connect(r); r.connect(s.playbackRate); s.connect(v.drive); v.pitched = [s];
    } else {
      const a = k(ctx.createOscillator()), b = k(ctx.createOscillator()), half = k(gain(.5)), bg = k(gain(.42));
      a.setPeriodicWave(W.v6); b.setPeriodicWave(W.sub); a.frequency.value = 0; b.frequency.value = 0;
      v.fc.connect(a.frequency); v.fc.connect(half); half.connect(b.frequency); a.connect(v.drive); b.connect(bg); bg.connect(v.drive); v.pitched = [a, b];
    }
    const ns = k(ctx.createBufferSource()); ns.buffer = noiseBuf; ns.loop = true;
    v.nbp = k(filter("bandpass", 0, 1.4)); v.nRatio = k(gain(2.6)); v.fc.connect(v.nRatio); v.nRatio.connect(v.nbp.frequency);
    v.nGain = k(gain(.04)); ns.connect(v.nbp); v.nbp.connect(v.nGain); v.nGain.connect(v.drive);
    v.pbp = k(filter("bandpass", 900, .8)); v.pop = k(gain(0)); ns.connect(v.pbp); v.pbp.connect(v.pop); v.pop.connect(v.out);
    v.srcs.push(v.fc, ...v.pitched, ns);
    if (o.limiter) { const l = k(ctx.createOscillator()); l.type = "square"; l.frequency.value = T.LIMITER_HZ; v.limDepth = k(gain(0)); l.connect(v.limDepth); v.limDepth.connect(v.lim.gain); v.srcs.push(l); }
    if (o.wobble) { const l = k(ctx.createOscillator()); l.frequency.value = 2.7; v.wob = k(gain(2.2)); l.connect(v.wob); v.wob.connect(v.fc.offset); v.srcs.push(l); }
    v.detune = (c, t, tau) => v.pitched.forEach(p => p.detune && (tau ? p.detune.setTargetAtTime(c, t, tau) : p.detune.setValueAtTime(c, t)));
    v.popAt = (t, amp, f, d = .05) => {                            // one crackle: an envelope on the shared pop gain (no new nodes)
      if (buf["backfire.mp3"] && Math.random() < .25) { playBuf("backfire.mp3", {at: Math.max(0, t - now()), g: amp * .6, rate: .9 + Math.random() * .25, bus: dest}); return; }
      t = Math.max(t, v.popFree); v.popFree = t + d + .012; const g = v.pop.gain;
      v.pbp.frequency.setValueAtTime(f, t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(amp, t + .003);
      g.exponentialRampToValueAtTime(.0004, t + d); g.setValueAtTime(0, t + d + .004); };
    v.start = t => v.srcs.forEach(s => s.start(t));
    v.kill = () => { v.srcs.forEach(halt); v.nodes.forEach(off); };
    return v;
  }
  // flat-envelope or plucked tone; returns {stop()} that silences it even if it is still scheduled
  function tone(f, len, o = {}) {
    if (!live()) return NOOP;
    const t = now() + Math.max(0, o.at || 0), osc = ctx.createOscillator(), env = gain(0), A = o.g == null ? .25 : o.g, atk = o.atk || .004, rel = o.rel || .04;
    osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || len));
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(A, t + atk);
    if (o.pluck) env.gain.exponentialRampToValueAtTime(.0004, t + len); else { env.gain.setValueAtTime(A, t + len); env.gain.linearRampToValueAtTime(0, t + len + rel); }
    let src = osc; if (o.lp) { const lp = filter("lowpass", o.lp); osc.connect(lp); src = lp; }
    src.connect(env); env.connect(o.bus || bus.sfx);
    osc.start(t); osc.stop(t + len + rel + .05); osc.onended = () => { off(env); if (src !== osc) off(src); };
    return {stop() { off(env); halt(osc); }};
  }
  function noiseHit(o = {}) {                                     // filtered noise burst (tyre chirp)
    if (!live()) return NOOP;
    const t = now() + (o.at || 0), s = ctx.createBufferSource(), bp = filter("bandpass", o.f || 2300, o.q || 5), env = gain(0, o.bus || bus.engine);
    s.buffer = noiseBuf; s.connect(bp); bp.connect(env);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(o.g || .3, t + (o.atk || .008)); env.gain.exponentialRampToValueAtTime(.0004, t + (o.len || .16));
    s.start(t, Math.random() * 1.5); s.stop(t + (o.len || .16) + .05); s.onended = () => { off(bp); off(env); };
    return {stop() { off(env); halt(s); }};
  }

  // ---------------- start lights, cues, jingles ----------------
  const beep = (freq = T.BEEP_HZ, dur = T.BEEP_LEN, type = "triangle") => tone(freq, dur, {type, lp: 3200, g: .26});
  function countdownTick(n = 1, at = 0, soft = false) {          // light n (1–5) switches on
    return playBuf("lights-beep.mp3", {at, g: soft ? .45 : .9}) ||
      tone(T.BEEP_HZ * Math.pow(2, (n - 1) * T.BEEP_RISE), T.BEEP_LEN, {type: "triangle", lp: 3200, g: soft ? .11 : .26, at});
  }
  function lightsOut(at = 0, soft = false) {                     // lights out: low → high blip (or race-start.mp3)
    const f = playBuf("race-start.mp3", {at, g: soft ? .5 : 1}); if (f) return f;
    const a = tone(T.GO_HZ[0], .17, {type: "sawtooth", to: T.GO_HZ[1], lp: 3800, g: soft ? .09 : .2, at, rel: .06}),
      b = tone(T.GO_HZ[1], .2, {type: "sine", to: T.GO_HZ[1] * 1.33, g: soft ? .07 : .16, at: at + .06, rel: .08});
    return {stop() { a.stop(); b.stop(); }};
  }
  // schedules a whole start sequence on the audio clock: {beeps: [{n, at}], out: at | null, soft} (at = s from now)
  let deferred = null;
  function lights(seq = {}) {
    if (!live()) { const h = {inner: null, cancel() { if (deferred && deferred.h === h) deferred = null; if (h.inner) h.inner.cancel(); }}; deferred = {seq, t: performance.now(), h}; return h; }
    const lat = Math.min(.08, ctx.outputLatency || ctx.baseLatency || 0), hs = [];   // play early by the output latency so sound and light coincide
    (seq.beeps || []).forEach(b => hs.push(countdownTick(b.n, Math.max(0, b.at - lat), seq.soft)));
    if (seq.out != null) hs.push(lightsOut(Math.max(0, seq.out - lat), seq.soft));
    return {cancel() { hs.forEach(h => h.stop()); hs.length = 0; }};
  }
  let buzz = null;
  function buzzer() {                                             // false / jump start (only one at a time)
    if (buzz) buzz.stop();
    const a = tone(116, .4, {type: "square", lp: 1500, g: .13, rel: .03}), b = tone(123, .4, {type: "sawtooth", lp: 1700, g: .12, rel: .03});
    return buzz = {stop() { a.stop(); b.stop(); }};
  }
  function jumpStart() { buzzer(); tone(494, .14, {type: "triangle", g: .14, at: .5}); tone(370, .24, {type: "triangle", g: .14, at: .68}); }
  function chime() { tone(1318.5, .55, {pluck: true, g: .1}); tone(1975.5, .7, {pluck: true, g: .08, at: .075}); }
  function jingle() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, i === 3 ? .5 : .22, {type: "triangle", pluck: true, lp: 5000, g: .13, at: i * .085})); }
  function tick() { tone(1500, .03, {g: .09, rel: .02}); tone(3000, .02, {g: .035, rel: .02}); }

  // ---------------- ignition (START ENGINE) and test blip ----------------
  let ign = null;
  function stopIgn(fade = .3) {
    if (!ign || !ctx) return; const x = ign, t = now(); ign = null;
    x.out.gain.cancelScheduledValues(t); x.out.gain.setValueAtTime(x.out.gain.value, t); x.out.gain.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => x.kill(), (fade + .1) * 1000);
  }
  function rev(dest, t, pts, o = {}) {                            // one-shot engine voice following [time, rpm, throttle] points
    const v = makeEngine(dest, {hz: hz(pts[0][1])}), P = (p, i) => p[i];
    v.fc.offset.setValueAtTime(hz(pts[0][1]), t); v.drive.gain.setValueAtTime(.6, t); v.tone.frequency.setValueAtTime(T.TONE_LIFT, t); v.level.gain.setValueAtTime(0, t);
    pts.forEach(p => { const rn = clamp((P(p, 1) - T.RPM_IDLE) / (T.RPM_MAX - T.RPM_IDLE)), th = P(p, 2);
      v.fc.offset.linearRampToValueAtTime(hz(P(p, 1)), t + P(p, 0));
      v.tone.frequency.linearRampToValueAtTime(T.TONE_LIFT + (T.TONE_OPEN * (.35 + .65 * rn) - T.TONE_LIFT) * th, t + P(p, 0));
      v.drive.gain.linearRampToValueAtTime(.55 + .9 * th, t + P(p, 0));
      v.level.gain.linearRampToValueAtTime(P(p, 3) == null ? (.38 + .42 * rn) * (.62 + .38 * th) : P(p, 3), t + P(p, 0)); });
    (o.pops || []).forEach(d => v.popAt(t + d, .5 + Math.random() * .3, 600 + Math.random() * 900, .045));
    v.start(t); return v;
  }
  function ignition() {                                           // starter motor → catch → one rev → idle that fades under the lights
    if (!live()) return; stopIgn(.05); stopIntro(.05);
    const t = now() + .02, out = gain(1, bus.sfx), st = ctx.createOscillator(), am = ctx.createOscillator(), amG = gain(.35), chop = gain(.65), env = gain(0), lp = filter("lowpass", 650);
    st.type = "sawtooth"; st.frequency.setValueAtTime(30, t); st.frequency.linearRampToValueAtTime(46, t + .5);
    am.type = "square"; am.frequency.value = 12; am.connect(amG); amG.connect(chop.gain);
    st.connect(env); env.connect(chop); chop.connect(lp); lp.connect(out);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(.5, t + .05); env.gain.setValueAtTime(.5, t + .48); env.gain.linearRampToValueAtTime(0, t + .6);
    st.start(t); am.start(t); st.stop(t + .65); am.stop(t + .65);
    const v = rev(out, t + .42, [[0, 2600, .3, 0], [.08, 3600, .6], [.22, 5600, .5], [.5, 9800, 1], [.95, 4400, 0], [1.3, T.RPM_IDLE, 0], [2.6, T.RPM_IDLE, 0, 0]], {pops: [.58, .66, .8]});
    ign = {out, kill() { v.kill(); [st, am].forEach(halt); [amG, chop, env, lp, out].forEach(off); }};
    setTimeout(() => { if (ign && ign.out === out) { ign.kill(); ign = null; } }, 3400);
  }
  function testBlip() {                                           // Settings → Test sound: one short rev at the current volume
    if (!unlock()) return; const t = now() + .03, out = gain(1, bus.sfx);
    const v = rev(out, t, [[0, T.RPM_IDLE, 0, .05], [.06, 4600, .6], [.34, 11200, 1], [.5, 9000, 0], [.85, T.RPM_IDLE, 0], [1.05, T.RPM_IDLE, 0, 0]], {pops: [.42, .5, .6]});
    setTimeout(() => { v.kill(); off(out); }, 1400);
  }

  // ---------------- intro fly-in (synced to Car3D.play: x = X0 → X1 over D s, p = 1 − (1 − t)^ease) ----------------
  // Approach on full throttle, lift + crackle, seven downshifts with blips while braking, clutch in, idle until stopIntro().
  // Distance, pan and Doppler come from the real car and camera via introFrame(); without WebGL a canonical path is scheduled.
  let I = null;
  function canon(el, o) {                                         // studio geometry of Car3D.play (track rotated −45°, car at z = 1.2)
    const D = o.D, u = Math.min(el / D, 1), x = o.X0 + (o.X1 - o.X0) * (1 - Math.pow(1 - u, o.ease)), sm = s => s * s * (3 - 2 * s);
    const d = sm(clamp((el - 2.5) / 4));
    return {car: [.7071 * x - .8485, .45, .7071 * x + .8485], cam: [Math.sin(el * .45) * (.3 + 1.6 * d), 1.25 + .35 * d, 11 - 3.6 * d]};
  }
  // listener faces the final framing (−z): pan = sideways share of the direction to the car
  const spatial = (car, cam) => { const dx = car[0] - cam[0], d = Math.hypot(dx, car[1] - cam[1], car[2] - cam[2]) || 1; return {d, pan: clamp(dx / d * T.PAN_WIDTH, -1, 1)}; };
  const dopplerCents = vr => 1200 * Math.log2(clamp(T.SOUND_SPEED / (T.SOUND_SPEED + vr * T.DOPPLER), .75, 1.45));
  const distGain = d => clamp(T.DIST_REF / d), airHz = d => 1500 + 15000 * Math.pow(distGain(d), 1.3);
  function setSpatial(x, d, pan, vr, t, tau) {
    const S = (p, v) => tau ? p.setTargetAtTime(v, t, tau) : p.setValueAtTime(v, t);
    S(x.dist.gain, distGain(d)); S(x.air.frequency, airHz(d)); if (x.pan) S(x.pan.pan, pan); if (x.v) x.v.detune(dopplerCents(vr), t, tau);
  }
  function playIntro(opt = {}) {
    if (!live()) return; stopIntro(.08);
    const o = {D: 5.6, X0: -70, X1: 1.6, ease: 2.2, ...opt}, D = o.D, t0 = now() + .03;
    const x = I = {o, t0, frames: 0, vr: 0, live: !!o.live, extra: []};
    const file = buf["intro-engine.mp3"];
    if (file) {                                                   // recorded pass: fade in, keep playing until stopIntro()
      const s = ctx.createBufferSource(), g = gain(0, bus.sfx); s.buffer = file; s.connect(g);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.9, t0 + .25); s.start(t0);
      x.out = g; x.kill = () => { halt(s); off(g); }; return;
    }
    x.air = filter("lowpass", 3000, .5); x.dist = gain(0); x.pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    x.air.connect(x.dist); if (x.pan) { x.dist.connect(x.pan); x.pan.connect(bus.sfx); } else x.dist.connect(bus.sfx);
    const v = x.v = makeEngine(x.air, {hz: hz(T.INTRO_TOP_RPM), wobble: true}); x.out = v.out;
    // drive timeline, sampled at 50 Hz → one value curve per parameter
    const N = Math.max(2, Math.ceil(D * 50) + 1), F = new Float32Array(N), TN = new Float32Array(N), DR = new Float32Array(N), LV = new Float32Array(N), NG = new Float32Array(N);
    const GMAX = [0, .34, .45, .55, .64, .73, .82, .91, 1], sL = Math.pow(1 - T.INTRO_LIFT / D, o.ease - 1), pops = [T.INTRO_LIFT + .03, T.INTRO_LIFT + .11, T.INTRO_LIFT + .2];
    let g = 8, blip = 0, clutchT = -1, clutchR = 0;
    for (let i = 0; i < N; i++) {
      const t = i * D / (N - 1), u = Math.min(1, t / D); let r, th;
      if (t < T.INTRO_LIFT) { r = T.INTRO_TOP_RPM + 260 * t / T.INTRO_LIFT; th = 1; }
      else {
        const s = Math.pow(1 - u, o.ease - 1) / sL;              // speed relative to the lift point
        r = T.INTRO_TOP_RPM * s / GMAX[g];
        while (clutchT < 0 && g > 1 && r < T.INTRO_DOWN_RPM) { g--; r = T.INTRO_TOP_RPM * s / GMAX[g]; blip = .11; pops.push(t + .02, t + .1 + Math.random() * .05); }
        if (clutchT < 0 && g === 1 && r < T.INTRO_CLUTCH_RPM) { clutchT = t; clutchR = r; }
        if (clutchT >= 0) r = T.RPM_IDLE + (clutchR - T.RPM_IDLE) * Math.exp(-(t - clutchT) / .28);
        th = 0; if (blip > 0) { th = .75; r *= 1.05; blip -= D / (N - 1); }
        if (clutchT < 0 && !th && r > T.POP_RPM && Math.random() < T.POP_RATE * .5 * D / (N - 1)) pops.push(t + Math.random() * .02);
      }
      const rn = clamp((r - T.RPM_IDLE) / (T.RPM_MAX - T.RPM_IDLE));
      F[i] = hz(r); TN[i] = T.TONE_LIFT + (T.TONE_OPEN * (.35 + .65 * rn) - T.TONE_LIFT) * th; DR[i] = .55 + .9 * th;
      LV[i] = (.4 + .45 * rn) * (.6 + .4 * th); NG[i] = .03 + .07 * th * rn;
    }
    [[v.fc.offset, F], [v.tone.frequency, TN], [v.drive.gain, DR], [v.level.gain, LV], [v.nGain.gain, NG]].forEach(([p, c]) => p.setValueCurveAtTime(c, t0, D));
    pops.sort((a, b) => a - b).forEach(p => v.popAt(t0 + p, .45 + Math.random() * .4, 500 + Math.random() * 1100, .035 + Math.random() * .04));
    // faint brake squeal while the car slows down
    const sq = ctx.createOscillator(), sqG = gain(0, x.air); sq.frequency.setValueAtTime(3300, t0 + 2.4); sq.frequency.linearRampToValueAtTime(2850, t0 + 5); sq.connect(sqG);
    sqG.gain.setValueAtTime(0, t0 + 2.6); sqG.gain.linearRampToValueAtTime(.006, t0 + 3.3); sqG.gain.linearRampToValueAtTime(.009, t0 + 4.3); sqG.gain.linearRampToValueAtTime(0, t0 + 5);
    sq.start(t0 + 2.5); sq.stop(t0 + 5.1); x.extra.push(sq, sqG);
    // space: start values now; live frames take over, or the canonical path is scheduled (no WebGL)
    const c0 = canon(0, o), s0 = spatial(c0.car, c0.cam); setSpatial(x, s0.d, s0.pan, 0, t0, 0);
    if (!x.live) {
      const M = Math.ceil(D * 30) + 1, G = new Float32Array(M), A = new Float32Array(M), Pn = new Float32Array(M), C = new Float32Array(M); let pd = s0.d;
      for (let i = 0; i < M; i++) { const el = i * D / (M - 1), c = canon(el, o), s = spatial(c.car, c.cam), vr = i ? (s.d - pd) / (D / (M - 1)) : 0; pd = s.d;
        G[i] = distGain(s.d); A[i] = airHz(s.d); Pn[i] = s.pan; C[i] = dopplerCents(vr); }
      x.dist.gain.setValueCurveAtTime(G, t0, D); x.air.frequency.setValueCurveAtTime(A, t0, D); if (x.pan) x.pan.pan.setValueCurveAtTime(Pn, t0, D);
      v.pitched.forEach(p => p.detune && p.detune.setValueCurveAtTime(C, t0, D));
    }
    v.start(t0);
    x.kill = () => { v.kill(); x.extra.forEach(n => { halt(n); off(n); }); [x.air, x.dist, x.pan].forEach(n => n && off(n)); };
  }
  // called by Car3D.play every frame: el = s since start, car / cam = world positions (THREE.Vector3)
  function introFrame(el, car, cam) {
    const x = I; if (!x || !x.v || !x.live || !ctx) return;
    const s = spatial([car.x, car.y, car.z], [cam.x, cam.y, cam.z]);
    if (x.lastEl != null && el > x.lastEl + 1e-3) x.vr += ((s.d - x.lastD) / (el - x.lastEl) - x.vr) * .35;
    x.lastEl = el; x.lastD = s.d;
    setSpatial(x, s.d, s.pan, x.vr, now(), x.frames++ ? .04 : 0);
  }
  function stopIntro(fade = .6) {                                 // "Go to Main Page": fade out (default 0.6 s) and free the nodes
    stopIgn(Math.min(fade, .3));
    if (!I || !ctx) { I = null; return; }
    const x = I, t = now(), g = x.out.gain; I = null;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
    setTimeout(() => x.kill(), (fade + .12) * 1000);
  }

  // ---------------- F1 Race: engine + tyres (built once per race, then only parameters change) ----------------
  const E = {v: null, ty: null, s: null};
  function makeTyres(dest) {
    const y = {nodes: []}, k = n => (y.nodes.push(n), n), ns = k(ctx.createBufferSource()); ns.buffer = noiseBuf; ns.loop = true;
    const sk = buf["skid.mp3"]; y.sqG = k(gain(0, dest));
    if (sk) { y.sqSrc = k(ctx.createBufferSource()); y.sqSrc.buffer = sk; y.sqSrc.loop = true; y.sqSrc.connect(y.sqG); }
    else { y.b1 = k(filter("bandpass", T.SQUEAL_HZ[0], 9)); y.b2 = k(filter("bandpass", T.SQUEAL_HZ[0] * 1.01, 6)); ns.connect(y.b1); y.b1.connect(y.b2); y.b2.connect(y.sqG); }
    y.lp = k(filter("lowpass", 600, .5)); y.scG = k(gain(0, dest)); ns.connect(y.lp); y.lp.connect(y.scG);        // gravel / grass scrub
    y.hp = k(filter("bandpass", 4200, .6)); y.hiG = k(gain(0, dest)); ns.connect(y.hp); y.hp.connect(y.hiG);      // brake / wet hiss
    y.srcs = [ns, y.sqSrc].filter(Boolean); y.sq = 0;
    return y;
  }
  const engine = {
    get running() { return !!E.v; },
    start() {
      if (!live()) return; if (paused) resume(); if (E.v) return;
      const t = now() + .02;
      E.v = makeEngine(bus.engine, {loop: true, limiter: true, hz: hz(T.RPM_IDLE)}); E.ty = makeTyres(bus.engine);
      E.v.level.gain.setValueAtTime(0, t); E.v.level.gain.setTargetAtTime(.25, t, .12);
      E.v.start(t); E.ty.srcs.forEach(s => s.start(t, Math.random()));
      E.s = {gear: 1, thrS: 0, thr: 0, liftT: 9, blip: 0, peak: 0, thumped: true, hand: false};
    },
    // per frame: rpm = game rpm (0.55–1 within a gear), throttle 0–1, speed 0–1 (of top speed), gear 1–8 | "R"; optional brake, hand, wet, dt
    update({rpm = .55, throttle = 0, speed = 0, gear = 1, brake = false, hand = false, wet = false, dt = 1 / 60} = {}) {
      if (!E.v || !ctx || ctx.state !== "running") return;
      const v = E.v, s = E.s, t = now(), fr = clamp((rpm - .55) / .45);
      if (gear !== s.gear) {                                    // gear change → upshift cut + crack, downshift blip + pops
        if (typeof gear === "number" && typeof s.gear === "number") {
          if (gear > s.gear) shift();
          else if (speed > .08) { s.blip = .13; v.popAt(t + .05, .45, 700 + Math.random() * 500, .05); if (Math.random() < .6) v.popAt(t + .13, .35, 600 + Math.random() * 600, .05); }
        }
        s.gear = gear;
      }
      if (throttle < .5 && s.thr >= .5) s.liftT = 0;              // lift-off moment
      s.thr = throttle; s.liftT += dt; s.thrS += (throttle - s.thrS) * Math.min(1, dt * 14);
      let r;
      if (gear === "R") r = lerp(T.RPM_IDLE, T.RPM_REVERSE, clamp(speed * 6));
      else if (gear === 1) r = Math.max(lerp(T.RPM_IDLE, T.RPM_MAX, fr), throttle > .5 && speed < .12 ? T.RPM_LAUNCH : 0);   // clutch slip at launch
      else r = lerp(T.RPM_SHIFT_LOW, T.RPM_MAX, fr);
      let te = s.thrS; if (s.blip > 0) { s.blip -= dt; te = Math.max(te, .75); r *= 1.04; }
      const rn = clamp((r - T.RPM_IDLE) / (T.RPM_MAX - T.RPM_IDLE));
      v.fc.offset.setTargetAtTime(hz(r) * (1 + (Math.random() - .5) * .006), t, T.PITCH_SMOOTH);
      v.tone.frequency.setTargetAtTime(T.TONE_LIFT + (T.TONE_OPEN * (.35 + .65 * rn) - T.TONE_LIFT) * te * (gear === "R" ? .5 : 1), t, .06);
      v.drive.gain.setTargetAtTime(.55 + .9 * te, t, .05);
      v.nGain.gain.setTargetAtTime(gear === "R" ? .09 : .03 + .07 * te * rn, t, .05);
      v.nRatio.gain.setTargetAtTime(gear === "R" ? 5.5 : 2.6, t, .1); v.nbp.Q.setTargetAtTime(gear === "R" ? 9 : 1.4, t, .1);   // reverse: gear whine
      v.level.gain.setTargetAtTime((.38 + .42 * rn) * (.62 + .38 * te) * (brake ? .82 : 1) * (gear === "R" ? .8 : 1), t, .05);
      const lim = throttle >= .5 && rpm >= T.LIMITER_AT && typeof gear === "number";
      v.lim.gain.setTargetAtTime(lim ? .62 : 1, t, .01); v.limDepth.gain.setTargetAtTime(lim ? .38 : 0, t, .01);
      // engine-braking burble on lift-off at high rpm (more when braking)
      if (throttle < .5 && r > T.POP_RPM && s.liftT < 1.4 && speed > .12 && Math.random() < T.POP_RATE * (brake ? 1.4 : 1) * (1 - s.liftT / 1.4) * dt)
        v.popAt(t + Math.random() * .02, .3 + Math.random() * .4, 500 + Math.random() * 1100, .03 + Math.random() * .04);
      // brakes: disc/tyre hiss, wet-road hiss; a low thump when a hard stop ends; handbrake chirp
      const y = E.ty; y.hiG.gain.setTargetAtTime(T.HISS_GAIN * ((brake ? clamp(speed * 1.6) : 0) + (wet ? .45 * clamp(speed * 1.3) : 0)), t, .07);
      s.peak = Math.max(speed, s.peak - dt * .5);
      if (brake && speed < .02 && s.peak > .25 && !s.thumped) { s.thumped = true; tone(72, .24, {to: 38, glide: .2, pluck: true, g: .45, bus: bus.engine}); }
      if (speed > .1) s.thumped = false;
      if (hand && !s.hand && speed > .12) noiseHit({f: 2300, q: 5, g: .28, len: .17});
      s.hand = hand;
    },
    stop(fade = .35) {
      if (!E.v || !ctx) { E.v = E.ty = null; return; }
      const v = E.v, y = E.ty, t = now(); E.v = E.ty = null;
      v.out.gain.setTargetAtTime(0, t, fade / 4); [y.sqG, y.scG, y.hiG].forEach(g => g.gain.setTargetAtTime(0, t, fade / 4));
      setTimeout(() => { v.kill(); y.srcs.forEach(halt); y.nodes.forEach(off); }, (fade + .1) * 1000);
    }
  };
  function shift() {                                            // upshift: ~60 ms ignition cut + a dry crack (or shift.mp3)
    const v = E.v; if (!v || !ctx) return; const t = now(), c = v.cut.gain;
    c.cancelScheduledValues(t); c.setValueAtTime(1, t); c.linearRampToValueAtTime(.3, t + .012); c.linearRampToValueAtTime(1, t + .07);
    if (!playBuf("shift.mp3", {g: .5, bus: bus.engine})) v.popAt(t + .006, .55, 2600, .022);
  }
  const skid = {
    // squeal amount 0–1 from the F1 Race lateral slip (px/s), speed 0–1 and the handbrake
    amount(slip, speed, hand) { let a = clamp((slip - T.SLIP_MIN) / (T.SLIP_MAX - T.SLIP_MIN)); if (hand && speed > .15) a = Math.max(a, .45); return a * clamp(speed * 4); },
    update(a = 0) {
      const y = E.ty; if (!y || !ctx || ctx.state !== "running") return;
      const t = now(); a = clamp(a);
      y.sqG.gain.setTargetAtTime(T.SQUEAL_GAIN * Math.pow(a, 1.4) * (.85 + Math.random() * .15), t, a > y.sq ? .05 : .09); y.sq = a;
      if (y.sqSrc) y.sqSrc.playbackRate.setTargetAtTime(.9 + .3 * a, t, .05);
      else { const f = lerp(T.SQUEAL_HZ[0], T.SQUEAL_HZ[1], a) * (1 + (Math.random() - .5) * .05); y.b1.frequency.setTargetAtTime(f, t, .03); y.b2.frequency.setTargetAtTime(f * 1.01, t, .03); }
    }
  };
  function offTrack(a = 0) {                                     // gravel / grass scrub, 0–1 (louder with speed)
    const y = E.ty; if (!y || !ctx || ctx.state !== "running") return;
    const t = now(); a = clamp(a);
    y.scG.gain.setTargetAtTime(T.SCRUB_GAIN * a * (.7 + Math.random() * .3), t, .05); y.lp.frequency.setTargetAtTime(420 + 650 * a, t, .08);
  }

  return {
    T, supported: !!AC,
    unlock, setVolume, getVolume: () => vol, setMuted, isMuted: () => muted, sync, onChange(f) { listeners.push(f); },
    pause, resume, state: () => ctx ? ctx.state : "none",
    beep, countdownTick, lightsOut, lights, buzzer, jumpStart, chime, jingle, tick,
    ignition, testBlip, playIntro, introFrame, stopIntro,
    engine, skid, offTrack, shift
  };
})();
