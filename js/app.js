const REDUCED = matchMedia("(prefers-reduced-motion: reduce)");
const App = {
  hero: null,
  init() {
    $("#navLinks").innerHTML = PAGES.map(([id,l,i]) => `<a href="#${id}" data-p="${id}"><span class="ni" aria-hidden="true">${i}</span><span>${l}</span></a>`).join("");
    $("#quickNav").innerHTML = PAGES.slice(1).map(([id,l,i,d], n) => `<a class="card quick-card" href="#${id}"><span class="qn">${String(n + 1).padStart(2, "0")}</span><span class="qi" aria-hidden="true">${i}</span><h3>${l}</h3><small>${d || ""}</small><span class="qa" aria-hidden="true">→</span></a>`).join("");
    Games.init(); Race.init(); Views.drivers(); Views.teams(); Views.circuits(); Views.settings();
    this.navDrawer(); this.renderStats(); this.renderNext();
    this.applyTheme(); this.renderHome();
    addEventListener("hashchange", () => this.route()); this.route();
    this.reveal();
    if (Store.get("skipIntro")) $("#intro").remove(); else { this.lock(true); this.landing(); }
  },
  route() {
    let id = location.hash.slice(1) || "home";
    if (!document.getElementById(id) || !document.getElementById(id).classList.contains("page")) id = "home"; // unknown / removed pages (e.g. old #sounds links)
    document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
    document.querySelectorAll("#navLinks a").forEach(a => { const on = a.dataset.p === id; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
    if (id === "map") setTimeout(() => Views.initMap(), 50);
    this.navOpen(false);
    this.syncBg();
    scrollTo(0,0); requestAnimationFrame(() => scrollTo(0,0));   // after the browser's own jump to the #fragment
    this.rescan(id);
  },
  // a page that was display:none gets no IntersectionObserver entry in some engines: re-observe it, and reveal what is on screen as a fallback
  rescan(id) {
    if (!this.ro) return; const els = document.querySelectorAll(`#${id} .rv:not(.in)`);
    els.forEach(el => { this.ro.unobserve(el); this.ro.observe(el); });
    clearTimeout(this.rsT); this.rsT = setTimeout(() => { let k = 0;
      document.querySelectorAll(`#${id} .rv:not(.in)`).forEach(el => { const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight && r.width) { el.style.setProperty("--rd", Math.min(k++, 10) * 55 + "ms"); el.classList.add("in"); this.ro.unobserve(el); if (el.dataset.n) this.countUp(el.querySelector("b"), +el.dataset.n); } }); }, 400);
  },
  // ---- Mobile nav drawer ----
  navOpen(on) { document.body.classList.toggle("nav-open", on); const b = $("#navToggle"); if (b) { b.setAttribute("aria-expanded", on); b.setAttribute("aria-label", on ? "Close menu" : "Open menu"); } },
  navDrawer() {
    $("#navToggle").onclick = () => this.navOpen(!document.body.classList.contains("nav-open"));
    $("#navScrim").onclick = () => this.navOpen(false);
    addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("nav-open")) { this.navOpen(false); $("#navToggle").focus(); } });
  },
  // ---- Staggered reveal of cards / rows as they scroll into view (skipped with reduced motion) ----
  reveal() {
    if (!("IntersectionObserver" in window) || REDUCED.matches) return;
    let batch = 0, tick = 0;
    this.ro = this.ro || new IntersectionObserver(es => {
      const now = performance.now(); if (now - tick > 120) batch = 0; tick = now;                           // items arriving together share one stagger
      es.forEach(e => { if (!e.isIntersecting) return; const el = e.target;
        el.style.setProperty("--rd", Math.min(batch++, 10) * 55 + "ms"); el.classList.add("in"); this.ro.unobserve(el);
        if (el.dataset.n) this.countUp(el.querySelector("b"), +el.dataset.n); });
    }, {rootMargin: "0px 0px -6% 0px"});
    document.querySelectorAll(".card:not(.rv),.cal-row:not(.cal-head):not(.rv),.ribbon>div:not(.rv),.set-grid>.panel:not(.rv)").forEach(el => { el.classList.add("rv"); this.ro.observe(el); });
  },
  countUp(b, n) { if (!b) return; const t0 = performance.now(), D = 900;
    (function f(t) { const k = Math.max(0, Math.min(1, (t - t0) / D)); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); },
  // ---- Home: stats ribbon (rounds · teams · drivers · countries) ----
  renderStats() {
    const real = CIRCUITS.filter(c => !c.cancelled && !preview(c)), cc = new Set(real.map(c => c.cc));
    const it = [[real.length, "Rounds"], [Object.keys(TEAMS).length, "Teams"], [DRIVERS.length, "Drivers"], [cc.size, "Countries"]];
    $("#statsRibbon").innerHTML = it.map(([n, l]) => `<div data-n="${n}"><b>${n}</b><span>${l}</span></div>`).join("");
    const t = $("#ldTeams"); if (t) t.textContent = Object.keys(TEAMS).length;
    document.querySelectorAll(".ld-year").forEach(e => e.textContent = new Date().getFullYear());
  },
  // ---- Home: next-race countdown (race day = CIRCUITS `to`, 14:00 local) ----
  renderNext() {
    const el = $("#nextRace"), now = Date.now(), at = c => new Date(c.to + "T14:00:00").getTime();
    const idx = CIRCUITS.findIndex(c => !c.cancelled && !preview(c) && at(c) + 2 * 36e5 > now);
    const pidx = idx < 0 ? CIRCUITS.findIndex(c => !c.cancelled && preview(c) && at(c) > now) : -1, i = idx >= 0 ? idx : pidx;
    if (i < 0) { el.innerHTML = `<p class="kicker">Season ${SEASON}</p><h3>Season complete</h3><p class="muted">All ${CIRCUITS.filter(c => !c.cancelled && !preview(c)).length} rounds are done. See the full calendar for results.</p><a class="tlink" href="#circuits">Grand Prix calendar →</a>`; return; }
    const c = CIRCUITS[i], live = now >= new Date(c.from + "T00:00:00").getTime() && now < at(c) + 2 * 36e5;
    const kick = live ? "Race weekend · live" : idx >= 0 ? `Next race · Round ${c.round}` : `Season ${SEASON} complete · next up ${c.season}`;
    el.style.setProperty("--c1", "var(--f1)");
    el.innerHTML = `<p class="kicker">${kick}</p><h3><span class="fchip">${flag(c.cc)}</span> ${c.gp}${c.sprint ? ' <em class="sp">Sprint</em>' : ""}</h3>
      <p class="muted">${c.circuit} · ${c.city} · ${calDate(c)}</p>
      <div class="cd" role="timer" aria-label="Time to race start"><span><b data-u="d">–</b>Days</span><span><b data-u="h">–</b>Hrs</span><span><b data-u="m">–</b>Min</span><span><b data-u="s">–</b>Sec</span></div>
      <button class="ghost" type="button">View circuit on map →</button>`;
    el.querySelector("button").onclick = () => { location.hash = "map"; setTimeout(() => Views.focus(i), 450); };
    const b = {}; el.querySelectorAll("[data-u]").forEach(x => b[x.dataset.u] = x);
    const pad = n => String(n).padStart(2, "0");
    const upd = () => { let s = Math.max(0, Math.floor((at(c) - Date.now()) / 1000));
      b.d.textContent = Math.floor(s / 86400); s %= 86400; b.h.textContent = pad(Math.floor(s / 3600)); s %= 3600; b.m.textContent = pad(Math.floor(s / 60)); b.s.textContent = pad(s % 60); };
    upd(); clearInterval(this.cdT);
    this.cdT = setInterval(() => { if (!document.hidden && $("#home").classList.contains("active")) upd(); }, 1000);
  },
  applyTheme() {
    const t = TEAMS[Store.get("team")], r = document.documentElement.style;
    r.setProperty("--c1", t.c1); r.setProperty("--c2", t.c2);
    document.body.classList.toggle("carbon", Store.get("carbon"));
    document.querySelectorAll(".team-btn[data-k]").forEach(b => { const on = b.dataset.k === Store.get("team"); b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on); });
    document.querySelectorAll(".map-btn").forEach(b => { const on = b.dataset.m === Store.get("map"); b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on); });
    this.syncBg();
  },
  // Home background scene (Settings → Map). Mounted lazily on Home; remounted when the map changes.
  bg: null, bgId: null,
  syncBg() {
    const home = (location.hash.slice(1) || "home") === "home", id = Store.get("map"), mod = typeof MapScenes !== "undefined" ? MapScenes.get(id) : null;
    if (this.bg && this.bgId !== id) { this.bg.destroy(); this.bg = null; }
    if (mod && home && !this.bg) { this.bg = MapScenes.mountHome(mod, TEAMS[Store.get("team")]) || null; this.bgId = id; }
    const on = !!(mod && home && this.bg);
    if (this.bg) this.bg.setActive(on);
    document.body.classList.toggle("map-home", on);
  },
  setMap(id) { Store.set("map", id); this.applyTheme(); },
  setTeam(k) { Store.set("team", k); this.applyTheme(); this.renderHome(); },
  renderHome() {
    const k = Store.get("team"), t = TEAMS[k], el = $("#heroCar");
    if (this.bg) this.bg.setTeam(t);
    $("#heroTeam").textContent = t.name; $("#heroInfo").textContent = t.info; $("#heroLogo").innerHTML = teamLogo(k, {light:true, size:64});
    if (!this.hero) this.hero = Car3D.mount(el, t); else this.hero.setTeam(t);
    if (!this.hero) el.innerHTML = carSVG(); // fallback if WebGL is unavailable
    $("#heroDrivers").innerHTML = DRIVERS.filter(d => d.team === k).map(d => `<div class="hd"><b>#${d.no}</b> ${d.n}<small>${flag(d.cc)} ${d.wins} wins</small></div>`).join("");
  },
  // while the intro overlay is up, the page behind it is inert (no Tab focus, no screen-reader reading)
  lock(on) { document.querySelectorAll("nav.nav,main,.skip-link").forEach(e => { e.inert = on; on ? e.setAttribute("aria-hidden", "true") : e.removeAttribute("aria-hidden"); }); },
  // ---- Landing screen (in #intro, before the fly-in): five red lights are the call to action ----
  landing() {
    const o = $("#intro"), start = $("#startBtn"), skip = $("#skipLanding"), lights = o.querySelectorAll(".ld-lights i"), txt = o.querySelector(".ld-cta");
    let busy = false, raf = 0, timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const move = e => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0;                       // pointer parallax (CSS vars)
      o.style.setProperty("--px", (e.clientX / innerWidth - .5).toFixed(3)); o.style.setProperty("--py", (e.clientY / innerHeight - .5).toFixed(3)); }); };
    const key = e => { if (e.key === "Escape") { e.preventDefault(); leave(); }
      else if ((e.key === "Enter" || e.key === " ") && document.activeElement !== skip && document.activeElement !== start) { e.preventDefault(); go(); } };
    const done = () => { removeEventListener("keydown", key); o.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
    const go = () => { if (busy) return; busy = true; done();
      const fast = REDUCED.matches, step = fast ? 90 : 420, hold = step * 5 + (fast ? 120 : 450 + Math.random() * 700);   // random hold, like a real start
      Sound.unlock(); Sound.ignition();                                                       // this click is the gesture that allows audio
      Sound.lights({beeps: [1, 2, 3, 4, 5].map(n => ({n, at: step * n / 1000})), soft: true}); // soft beeps, one per light
      o.classList.add("arming"); start.setAttribute("aria-disabled", "true"); txt.textContent = "Lights on…";
      lights.forEach((l, i) => later(() => l.classList.add("on"), step * (i + 1)));
      later(() => { lights.forEach(l => l.classList.remove("on")); o.classList.add("lights-out"); txt.textContent = "Lights out"; }, hold);
      later(() => this.intro(), hold + (fast ? 150 : 650)); };
    const leave = () => { if (busy) return; busy = true; done(); o.classList.add("out"); this.lock(false); later(() => o.remove(), 900); };
    if (!REDUCED.matches) o.addEventListener("pointermove", move);
    addEventListener("keydown", key);
    start.onclick = go; skip.onclick = leave;
    setTimeout(() => start.focus({preventScroll: true}), 60);
  },
  // ---- 3D fly-in (also Settings → Replay intro) ----
  intro() {
    let o = $("#intro");
    if (!o) { o = document.createElement("div"); o.id = "intro"; o.className = "intro"; document.body.appendChild(o); }
    o.style.display = ""; o.classList.remove("out", "ready", "landing", "arming", "lights-out"); o.querySelectorAll("canvas,.skip-btn,.intro-cap,.intro-svg,.ld").forEach(e => e.remove());
    this.lock(true); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Intro");
    const team = TEAMS[Store.get("team")];
    const cap = document.createElement("div"); cap.className = "intro-cap";
    cap.innerHTML = `<small>Interactive Formula 1 Multimedia Experience</small><h1>${team.name}</h1>`; o.appendChild(cap);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "skip-btn"; btn.innerHTML = "<span>Go to Main Page →</span>"; o.appendChild(btn);
    Sound.unlock();                                                                            // Replay intro: the click is the gesture
    const ctl = Car3D.play(o, team, {onReady: () => o.classList.add("ready"), onFrame: Sound.introFrame});
    const gl = !!o.querySelector("canvas");
    if (!gl) { const f = document.createElement("div"); f.className = "intro-svg"; f.innerHTML = carSVG(); o.appendChild(f); } // no WebGL: SVG car
    Sound.playIntro({...Car3D.INTRO, live: gl});    // engine synced to the fly-in; with WebGL, distance / pan / Doppler follow the real camera
    const leave = () => { if (btn.disabled) return; btn.disabled = true; removeEventListener("keydown", esc); o.classList.add("out"); Sound.stopIntro(.6);
      setTimeout(() => { ctl.stop(); o.remove(); this.lock(false); location.hash = "home"; }, 900); };
    const esc = e => { if (e.key === "Escape") leave(); };
    addEventListener("keydown", esc); btn.onclick = leave;
    setTimeout(() => btn.focus({preventScroll: true}), 50);
  }
};
App.init();
