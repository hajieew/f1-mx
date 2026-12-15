// Games page. Currently: Reaction Test (F1 start lights).
const Games = (() => {
  const LIGHTS = 5, STEP = 800, MIN_HOLD = 600, MAX_HOLD = 3000, LOCK = 350;
  let state = "idle", timers = [], t0 = 0, lock = 0, built = false, snd = null;   // snd: the scheduled light beeps + "go" (audio clock)
  const $id = id => document.getElementById(id);
  const rec = () => ({best:null, times:[], total:0, jumps:0, ...(Store.get("reaction") || {})});
  const save = r => Store.set("reaction", r);
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; if (snd) { snd.cancel(); snd = null; } };   // also silences beeps still scheduled
  const lights = n => document.querySelectorAll("#gantry .lt").forEach((l, i) => l.classList.toggle("on", i < n));
  const say = (title, sub = "") => { $id("rtTitle").textContent = title; $id("rtSub").textContent = sub; };
  const pad = cls => { $id("rtPad").className = "react-pad " + cls; };
  const verdict = ms => ms < 180 ? "Superhuman reflexes 🔥" : ms < 230 ? "F1 driver level 🏆" : ms < 280 ? "Excellent" : ms < 350 ? "Good" : ms < 450 ? "Average — keep practicing" : "Slow — wake up! ☕";

  function build() {
    if (built) return; built = true;
    $id("gameArea").innerHTML = `<div class="panel game">
      <h3>🚦 Reaction Test</h3>
      <p class="muted">Five red lights come on, one by one, each with a beep. When they all go out — hit the pad as fast as you can. Tap too early and it's a jump start! (Tap/click or press Space.)</p>
      <div id="gantry" class="gantry">${'<div class="lt"><i></i><i></i></div>'.repeat(LIGHTS)}</div>
      <div id="rtPad" class="react-pad idle" role="button" tabindex="0"><div id="rtTitle" class="rt-title"></div><div id="rtSub" class="rt-sub"></div></div>
      <div class="stats rt-stats">
        <span><b id="stBest">—</b>Best</span><span><b id="stLast">—</b>Last</span><span><b id="stAvg">—</b>Avg (last 5)</span><span><b id="stN">0</b>Attempts</span><span><b id="stJ">0</b>Jump starts</span>
      </div>
      <div id="rtHist" class="rt-hist"></div>
      <div class="btns"><button id="rtReset" class="danger">Reset records</button></div></div>`;
    const p = $id("rtPad");
    p.addEventListener("pointerdown", e => { e.preventDefault(); hit(e.timeStamp); });
    $id("rtReset").onclick = () => { abort(); save({best:null, times:[], total:0, jumps:0}); stats(); say("TAP TO START", "Records reset"); };
    addEventListener("keydown", e => {
      if (location.hash !== "#games" || $id("gameArea").hidden || e.repeat || (e.code !== "Space" && e.code !== "Enter")) return;
      if (e.target && e.target.tagName === "BUTTON") return;
      e.preventDefault(); hit(e.timeStamp);
    });
    addEventListener("hashchange", () => { if (location.hash !== "#games") abort(); });
    abort(); stats();
  }

  function stats() {
    const r = rec(), f = n => n == null ? "—" : Math.round(n) + " ms", last5 = r.times.slice(0, 5);
    $id("stBest").textContent = f(r.best); $id("stLast").textContent = f(r.times[0]);
    $id("stAvg").textContent = last5.length ? f(last5.reduce((a, b) => a + b, 0) / last5.length) : "—";
    $id("stN").textContent = r.total; $id("stJ").textContent = r.jumps;
    $id("rtHist").innerHTML = r.times.slice(0, 10).map(t => `<span class="${t === r.best ? "best" : ""}">${Math.round(t)}</span>`).join("");
  }

  function abort() { clear(); state = "idle"; lights(0); pad("idle"); say("TAP TO START", "Click, tap or press Space"); }

  function start() {
    clear(); state = "lights"; lights(0); pad("wait"); say("Get ready…", "Wait for the lights to go out");
    const out = LIGHTS * STEP + MIN_HOLD + Math.random() * (MAX_HOLD - MIN_HOLD);
    for (let i = 1; i <= LIGHTS; i++) later(() => { lights(i); if (i === LIGHTS) state = "hold"; }, i * STEP);
    later(go, out);
    // the whole sequence is scheduled now on the AudioContext clock (sample-accurate; setTimeout only drives the visuals)
    snd = Sound.lights({beeps: Array.from({length: LIGHTS}, (_, i) => ({n: i + 1, at: (i + 1) * STEP / 1000})), out: out / 1000});
  }

  function go() {
    state = "go"; lights(0); pad("go"); say("GO!", "Hit it now!");
    t0 = performance.now();
  }

  function jump() {
    clear(); Sound.buzzer(); state = "done"; lock = performance.now() + LOCK; lights(0); pad("jump"); say("JUMP START!", "You moved before the lights went out — tap to try again");
    const r = rec(); r.jumps++; save(r); stats();
  }

  function finish(ms) {
    state = "done"; lock = performance.now() + LOCK;
    const r = rec(), isBest = r.best == null || ms < r.best;
    r.times.unshift(ms); r.times = r.times.slice(0, 10); r.total++; if (isBest) r.best = ms; save(r);
    if (isBest) Sound.chime();
    pad(isBest ? "best" : "done"); say(Math.round(ms) + " ms", (isBest ? "🏅 New personal best! " : "") + verdict(ms) + " · tap to go again"); stats();
  }

  function hit(ts) {
    const now = performance.now(); Sound.unlock();   // every hit is a user gesture
    if (state === "lights" || state === "hold") return jump();
    if (state === "go") { let ms = (ts || now) - t0; if (!(ms >= 0 && ms < 1e5)) ms = now - t0; return finish(ms); }
    if (now < lock) return; // avoid an accidental instant restart
    start();
  }

  return { init: build, abort, _hit: hit, _state: () => state, _t: () => timers.length };
})();
