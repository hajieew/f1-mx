const $ = s => document.querySelector(s);
const flag = cc => `<img class="flag" src="https://flagcdn.com/w80/${cc}.png" alt="${cc}" loading="lazy">`;
const ini = n => n.split(" ").map(w=>w[0]).slice(0,2).join("");
const age = b => Math.floor((Date.now() - new Date(b)) / 31557600000);
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const calDate = c => { const a = new Date(c.from+"T12:00:00"), b = new Date(c.to+"T12:00:00");
  const yr = b.getFullYear() !== SEASON ? " " + b.getFullYear() : "";                     // other seasons show their year
  return (a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]}` : `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`) + yr; };
const preview = c => !!c.season && c.season !== SEASON;                                     // e.g. the 2027 Türkiye GP
const rdText = c => preview(c) ? c.round || c.season + " · TBA" : c.round ? "Round " + c.round : "—";
const daysTo = c => Math.max(0, Math.ceil((new Date(c.to + "T12:00:00") - Date.now()) / 864e5));
const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"); // "Türkiye"/"İstanbul" → "turkiye"/"istanbul"
// Team logo: <img> that walks a fallback chain (local png → local svg → remote URL from data.js → initials badge in team colours).
// light = white variant (for dark backgrounds). plate = light backdrop behind the full-colour logo. size = px (width/height attrs).
const teamLogo = (k, {light = false, plate = !light, size = 48, cls = ""} = {}) => { const t = TEAMS[k]; if (!t) return "";
  const loc = `assets/logos/${k}${light ? "-light" : ""}`, remote = (light ? t.logoLight : t.logo) || (light ? "" : t.logoLight) || "";
  const chain = [loc + ".svg", remote].filter(Boolean).join("|");
  return `<span class="tlogo${plate ? " plate" : ""}${cls ? " " + cls : ""}" style="--c1:${t.c1};--c2:${t.c2};--ls:${size}px"><img src="${loc}.png" data-next="${chain}" data-ini="${ini(t.name)}" alt="${t.name}" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="logoFail(this)"></span>`; };
function logoFail(img) { const n = (img.dataset.next || "").split("|").filter(Boolean);
  if (n.length) { img.dataset.next = n.slice(1).join("|"); img.src = n[0]; return; }
  const b = document.createElement("b"); b.className = "tbadge"; b.textContent = img.dataset.ini; b.setAttribute("role", "img"); b.setAttribute("aria-label", img.alt);
  img.parentNode.classList.add("badge"); img.replaceWith(b); }
const RED = "#e10600"; // F1 red, used for every track layout
const Views = {
  drivers() {
    $("#driverGrid").innerHTML = DRIVERS.map(d => { const t = TEAMS[d.team];
      const img = d.photo ? `<img src="${d.photo}" alt="${d.n}" loading="lazy" referrerpolicy="no-referrer" onload="this.parentNode.classList.remove('sk')" onerror="this.parentNode.classList.remove('sk');this.outerHTML='<div class=&quot;ph&quot;>${ini(d.n)}</div>'">` : `<div class="ph">${d.n.split(" ").map(w=>w[0]).slice(0,2).join("")}</div>`;
      return `<article class="card driver" style="--c1:${t.c1};--c2:${t.c2}"><div class="num">${d.no}</div><div class="photo${d.photo ? " sk" : ""}">${img}</div>
      <div class="body"><h3>${d.n}</h3><p class="team">${t.name}</p><p class="chip">${flag(d.cc)} ${d.country}</p>
      <div class="stats"><span><b>${age(d.born)}</b>Age</span><span><b>${d.wins}</b>Wins</span></div></div></article>`; }).join("");
    document.querySelectorAll(".driver").forEach(c => {
      c.addEventListener("mousemove", e => { if (REDUCED.matches) return; // 3D tilt
        const r = c.getBoundingClientRect(), x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5;
        c.style.transform = `perspective(700px) rotateY(${x*14}deg) rotateX(${-y*14}deg) translateY(-6px)`; });
      c.addEventListener("mouseleave", () => c.style.transform = ""); });
  },
  teams() {
    $("#teamGrid").innerHTML = Object.entries(TEAMS).map(([k,t]) => {
      const car = `https://media.formula1.com/image/upload/c_lfill,w_900/q_auto/v1740000001/common/f1/2026/${t.img}/2026${t.img}carright.webp`;
      const drv = DRIVERS.filter(d => d.team === k);
      return `<article class="card team" style="--c1:${t.c1};--c2:${t.c2}">
      <div class="tcar sk"><img src="${car}" alt="${t.name}" loading="lazy" referrerpolicy="no-referrer" onload="this.parentNode.classList.remove('sk')" onerror="this.parentNode.classList.remove('sk');this.outerHTML='<div class=&quot;ph tph&quot;>${t.name}</div>'"></div>
      <div class="body"><h3 class="th">${teamLogo(k, {size:40})}<span>${t.name}</span></h3><p class="muted">${t.info}</p>
      <div class="tdrivers">${drv.map(d => `<div><b>#${d.no}</b> ${d.n} ${flag(d.cc)}</div>`).join("")}</div>
      <div class="stats"><span><b>${t.titles}</b>Constructors' titles</span><span><b>${drv.length}</b>Drivers</span></div>
      <a class="tlink" href="https://www.formula1.com/en/teams/${t.url}" target="_blank" rel="noopener">View on formula1.com →</a></div></article>`; }).join("");
    document.querySelectorAll(".team").forEach(c => {
      c.addEventListener("mousemove", e => { if (REDUCED.matches) return;
        const r = c.getBoundingClientRect(), x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5;
        c.style.transform = `perspective(700px) rotateY(${x*10}deg) rotateX(${-y*10}deg) translateY(-6px)`; });
      c.addEventListener("mouseleave", () => c.style.transform = ""); });
  },
  circuits() {
    const now = new Date(), lab = {done:"Completed",live:"This weekend",next:"Next race",up:"Upcoming",cancelled:"Cancelled",future:"NEW"};
    let nxt = false;
    CIRCUITS.forEach(c => { c.st = c.cancelled ? "cancelled" : preview(c) ? "future" : new Date(c.to+"T23:59:59") < now ? "done" : new Date(c.from+"T00:00:00") <= now ? "live" : "up";
      if (c.st === "up" && !nxt) { c.st = "next"; nxt = true; } });
    const real = CIRCUITS.filter(c => !c.cancelled && !preview(c)), done = real.filter(c => c.st === "done").length;
    $("#calStats").innerHTML = `<span><b>${real.length}</b>Grands Prix</span><span><b>${real.filter(c=>c.sprint).length}</b>Sprint weekends</span><span><b>${done}</b>Completed</span><span><b>${real.length-done}</b>Remaining</span>`;
    $("#calList").innerHTML = `<div class="cal-row cal-head"><span>Rd</span><span>Grand Prix</span><span>Circuit</span><span>Date</span><span>Status</span></div>` +
      CIRCUITS.map((c,i) => `<div class="cal-row go ${c.st}" data-i="${i}"><span class="rd">${preview(c)?c.season:c.round||"—"}</span><span class="gpn">${flag(c.cc)} ${c.gp}${c.sprint?' <em class="sp">Sprint</em>':""}</span><span class="muted">${c.circuit}, ${c.city}</span><span>${calDate(c)}</span><span><i class="badge">${preview(c)?`${c.season} · NEW`:lab[c.st]}</i></span></div>`).join("");
    $("#circuitGrid").innerHTML = CIRCUITS.map((c,i) => `<article class="card circuit go ${c.st}" data-i="${i}">
      <div class="cimg" ${c.image?`style="background-image:url(${c.image})"`:""}><div class="cmap" data-i="${i}"></div><span>${c.circuit}</span></div>
      <div class="body"><p class="muted">${rdText(c)} · ${calDate(c)} <i class="badge">${preview(c)?`NEW ${c.season}`:lab[c.st]}</i></p><h3>${flag(c.cc)} ${c.gp}${c.sprint?' <em class="sp">Sprint</em>':""}</h3><p>${c.country} · ${c.city}</p>
      ${preview(c)?`<p class="cdown">Returns in ${c.season} · race day in <b>${daysTo(c)}</b> days</p>`:""}
      ${c.facts?`<div class="cfacts"><span><b>${c.facts.length}</b>Length</span><span><b>${c.facts.turns}</b>Turns</span><span><b>${c.facts.dir}</b>Direction</span></div><p class="muted">${c.facts.note}</p>`:""}
      <p class="muted">Click to view on map →</p></div></article>`).join("");
    document.querySelectorAll("#circuits .go").forEach(el => el.onclick = () => { location.hash = "map"; setTimeout(() => Views.focus(+el.dataset.i), 450); });
    if (window.IntersectionObserver && window.L) {
      this.io = this.io || new IntersectionObserver(es => es.forEach(en => en.isIntersecting ? this.mountMini(en.target, CIRCUITS[+en.target.dataset.i]) : this.unmountMini(en.target)), {rootMargin:"120px"});
      document.querySelectorAll("#circuitGrid .cmap").forEach(el => this.io.observe(el));
    }
    const show = m => { $("#cardCredit").style.display = m === "cards" ? "" : "none"; $("#calList").style.display = m === "list" ? "" : "none"; $("#circuitGrid").style.display = m === "cards" ? "" : "none";
      $("#viewList").classList.toggle("sel", m === "list"); $("#viewCards").classList.toggle("sel", m === "cards"); };
    $("#viewList").onclick = () => show("list"); $("#viewCards").onclick = () => show("cards"); show("list");
  },
  // Red track layouts: exact OpenStreetMap centre-lines from bacinger/f1-circuits (TRACKS_URL in data.js), matched to each circuit by position.
  loadTracks() {
    return this._tp || (this._tp = fetch(TRACKS_URL).then(r => r.json()).then(g => CIRCUITS.map(c => {
      let best = c.trackId ? g.features.find(f => f.properties && f.properties.id === c.trackId) : null, bd = best ? 0 : Infinity; // explicit id wins
      if (!best) g.features.forEach(f => { const co = f.geometry.type === "MultiLineString" ? [].concat(...f.geometry.coordinates) : f.geometry.coordinates;
        let d = Infinity; for (const p of co) { const dx = (p[0]-c.lng)*Math.cos(c.lat*Math.PI/180), dy = p[1]-c.lat, dd = dx*dx + dy*dy; if (dd < d) d = dd; }
        if (d < bd) { bd = d; best = f; } });
      if (!best || bd > .04*.04) return null; // nothing within ~4 km
      const lines = best.geometry.type === "MultiLineString" ? best.geometry.coordinates : [best.geometry.coordinates];
      return lines.map(l => l.map(p => [p[1], p[0]]));
    })).catch(() => CIRCUITS.map(() => null)).then(async tr => { // circuits missing from the dataset (e.g. brand-new Madrid): try OpenStreetMap raceways
      await Promise.all(tr.map(async (t, i) => { if (t) return; const c = CIRCUITS[i];
        try { const r = await fetch("https://overpass-api.de/api/interpreter", {method:"POST", body:"data="+encodeURIComponent(`[out:json][timeout:20];way["highway"="raceway"](around:2500,${c.lat},${c.lng});out geom;`)});
          const w = (await r.json()).elements.filter(x => x.geometry && x.geometry.length > 1).map(x => x.geometry.map(p => [p.lat, p.lon])); if (w.length) tr[i] = w; } catch (e) {} }));
      tr.forEach((t, i) => { if (!t) console.warn(`[tracks] no layout found for ${CIRCUITS[i].circuit} – showing the pin only`); });
      this.drawTracks(tr); return tr; }));
  },
  // Debug: Views.debugTracks() — or open the app with ?debug=tracks — draws every final F1 Race loop (white = start line, arrow = driving
  // direction, orange = sections the de-pinch pass moved apart) with length vs official, source and a verdict. Also logs a console.table.
  async debugTracks() {
    if (typeof Race === "undefined" || !Race.track) return console.warn("[tracks] Race game not loaded");
    let box = document.getElementById("dbgTracks"); if (box) box.remove();
    box = document.createElement("div"); box.id = "dbgTracks";
    box.style.cssText = "position:fixed;inset:0;z-index:99999;overflow:auto;background:#0b0d12;color:#ddd;font:12px/1.35 system-ui,sans-serif;padding:14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;align-content:start";
    const x = document.createElement("button"); x.textContent = "✕ Close"; x.style.cssText = "position:fixed;top:10px;right:14px;z-index:100000";
    document.body.append(box, x); x.onclick = () => { box.remove(); x.remove(); };
    const rows = [], col = {OK:"#3ddc84", SUSPECT:"#ffb020", WRONG:"#ff4d4d"};
    for (let i = 0; i < CIRCUITS.length; i++) {
      const c = CIRCUITS[i], t = await Race.track(i), d = t.dbg || {}, km = t.len / 8 / 1000, off = c.km ? (km - c.km) / c.km * 100 : 0, issues = [];
      const dirOK = !(c.dir === "cw" || c.dir === "ccw") || (c.dir === "cw") === d.cw;
      if (t.src === "generated") issues.push("generated (no data)"); else if (t.src === "fallback") issues.push("offline fallback");
      if (Math.abs(off) > 2) issues.push(`length ${off > 0 ? "+" : ""}${off.toFixed(1)}%`);
      if (!dirOK) issues.push("wrong direction");
      if (d.startTurn > 25) issues.push("start not on a straight");
      if (d.sep != null && d.sep < 18) issues.push(`sections ${d.sep.toFixed(0)} m apart`);
      const verdict = t.src === "generated" || !dirOK || Math.abs(off) > 8 ? "WRONG" : issues.length ? "SUSPECT" : "OK";
      const cv = document.createElement("canvas"), W = 240, H = 170; cv.width = W; cv.height = H; cv.style.cssText = "display:block;width:100%;margin-bottom:6px;border-radius:4px"; const g = cv.getContext("2d");
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; t.P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
      const sc = Math.min((W - 20) / (x1 - x0), (H - 20) / (y1 - y0)), ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H - (y1 - y0) * sc) / 2 - y0 * sc, X = p => p.x * sc + ox, Y = p => p.y * sc + oy;
      g.fillStyle = "#151922"; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = "round";
      g.beginPath(); t.P.forEach((p, k) => k ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.closePath();
      g.strokeStyle = "#5a6070"; g.lineWidth = Math.max(2, 20 * 8 * sc); g.stroke(); g.strokeStyle = "#e10600"; g.lineWidth = 1.2; g.stroke(); // drawn width (asphalt + kerbs) + centre-line
      const p0 = t.P[0], a = Math.atan2(t.ty[0], t.tx[0]); g.save(); g.translate(X(p0), Y(p0)); g.rotate(a); g.fillStyle = "#fff"; g.fillRect(-1.5, -9, 3, 18);
      g.beginPath(); g.moveTo(22, 0); g.lineTo(12, -6); g.lineTo(12, 6); g.closePath(); g.fill(); g.restore();
      const card = document.createElement("div"); card.style.cssText = `background:#11141b;border:1px solid ${col[verdict]}55;border-radius:8px;padding:8px`;
      card.innerHTML = `<b>${i}. ${c.circuit}</b><br>${km.toFixed(3)} km${c.km ? ` (official ${c.km.toFixed(3)}, ${off > 0 ? "+" : ""}${off.toFixed(1)}%)` : ""} · ${d.cw ? "CW" : "CCW"}${c.dir ? ` (${c.dir})` : ""}<br>${t.src}${d.flipped ? " · reversed" : ""}${d.sep0 != null ? ` · pinch ${d.sep0.toFixed(1)}→${d.sep == null ? "ok" : d.sep.toFixed(1)} m` : ""} · <b style="color:${col[verdict]}">${verdict}</b>${issues.length ? `<br><span style="color:#999">${issues.join(", ")}</span>` : ""}`;
      card.prepend(cv); box.appendChild(card);
      rows.push({i, circuit: c.circuit, src: t.src, km: +km.toFixed(3), official: c.km || null, "Δ%": +off.toFixed(1), dir: d.cw ? "cw" : "ccw", want: c.dir || "", reversed: !!d.flipped, pinch: d.sep0 == null ? "" : `${d.sep0.toFixed(1)}→${d.sep == null ? "ok" : d.sep.toFixed(1)} m`, startTurn: +(d.startTurn || 0).toFixed(0), verdict});
    }
    console.table(rows); return rows;
  },
  redLine(polys, w = 3.5) { // glow + solid F1-red line
    return L.featureGroup(polys.flatMap(p => [L.polyline(p, {color:RED, weight:w+5, opacity:.25, interactive:false}), L.polyline(p, {color:RED, weight:w, opacity:1, interactive:false, lineJoin:"round"})]));
  },
  drawTracks(tr) { // world map: all layouts, shown once zoomed in (they are sub-pixel at world zoom)
    if (!this.map || this.trackGroups) return; this.trackGroups = tr.map(p => p && this.redLine(p, 3.5));
    this.map.on("zoomend", () => this.toggleTracks()); this.toggleTracks();
  },
  toggleTracks() { if (!this.trackGroups) return; const on = this.map.getZoom() >= 9;
    this.trackGroups.forEach(g => { if (!g) return; if (on && !this.map.hasLayer(g)) g.addTo(this.map); else if (!on && this.map.hasLayer(g)) this.map.removeLayer(g); }); },
  baseLayer() { // shared by the world map and the mini maps on the cards
    if (CARTO_KEY) return L.tileLayer(`https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${encodeURIComponent(CARTO_KEY)}`, {attribution:"© OpenStreetMap contributors, © CARTO", maxZoom:19});
    if (window.maplibregl && L.maplibreGL) return L.maplibreGL({style:"https://tiles.openfreemap.org/styles/positron", attribution:'<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'});
    return null;
  },
  // Mini maps are created only while their card is on screen (keeps WebGL contexts low) and removed when it scrolls away.
  mountMini(el, c) {
    if (el._map) return;
    const m = L.map(el, {zoomControl:false, attributionControl:false, dragging:false, scrollWheelZoom:false, doubleClickZoom:false, boxZoom:false, keyboard:false, touchZoom:false, zoomSnap:.25}).setView([c.lat,c.lng], c.z || 14);
    const t = this.baseLayer(); if (t) t.addTo(m);
    const pin = L.marker([c.lat,c.lng], {icon:L.divIcon({className:"pin",html:"<i></i>",iconSize:[18,18]}), interactive:false, keyboard:false}).addTo(m);
    el._map = m;
    this.loadTracks().then(tr => { const polys = tr[+el.dataset.i]; if (!polys || el._map !== m) return;
      m.removeLayer(pin); const g = this.redLine(polys, 3).addTo(m); m.fitBounds(g.getBounds(), {padding:[22,22], maxZoom:16, animate:false}); });
  },
  unmountMini(el) { if (el._map) { el._map.remove(); el._map = null; } },
  map: null, markers: [],
  initMap() {
    if (this.map) return this.map.invalidateSize();
    this.map = L.map("worldMap", {worldCopyJump:true, minZoom:2}).setView([30,20],2);
    const tiles = this.baseLayer();
    if (tiles) tiles.addTo(this.map); else $("#mapInfo").innerHTML = "Map engine failed to load (check internet / WebGL), or set CARTO_KEY in js/data.js.";
    CIRCUITS.forEach((c,i) => this.markers[i] = L.marker([c.lat,c.lng], {icon:L.divIcon({className:"pin",html:"<i></i>",iconSize:[18,18]})})
      .addTo(this.map).on("click", () => this.focus(i)));
    this.map.attributionControl.addAttribution("Circuit layouts © OpenStreetMap contributors / bacinger/f1-circuits");
    this.loadTracks().then(tr => this.drawTracks(tr));
  },
  focus(i) {
    this.initMap(); const c = CIRCUITS[i];
    const go = () => { const g = this.trackGroups && this.trackGroups[i];
      if (g) this.map.flyToBounds(g.getBounds(), {padding:[80,80], maxZoom:16, duration:2}); else this.map.flyTo([c.lat,c.lng], 11, {duration:2}); };
    Promise.race([this.loadTracks(), new Promise(r => setTimeout(r, 2500))]).then(go);
    $("#mapInfo").innerHTML = `<h3>${flag(c.cc)} ${c.gp}</h3><p><b>${c.circuit}</b></p><p>${c.city}, ${c.country}</p><p>${c.round?rdText(c)+" · ":""}${calDate(c)}${c.sprint?" · Sprint weekend":""}${c.cancelled?" · Cancelled":""}${preview(c)?" · NEW":""}</p><p class="muted">${c.lat.toFixed(3)}, ${c.lng.toFixed(3)}</p><button onclick="Views.map.flyTo([30,20],2)">Reset view</button>`;
  },
  settings() {
    $("#teamPicker").innerHTML = Object.entries(TEAMS).map(([k,t]) => `<button class="team-btn team-tile" type="button" data-k="${k}" aria-pressed="false" style="--c1:${t.c1};--c2:${t.c2}">${teamLogo(k, {size:64})}<span class="tn">${t.name}</span><i class="sw" aria-hidden="true"></i></button>`).join("");
    document.querySelectorAll(".team-btn").forEach(b => b.onclick = () => App.setTeam(b.dataset.k));
    $("#mapPicker").innerHTML = MAPS.map(m => `<button class="team-btn map-btn" data-m="${m.id}" data-q="${fold(m.name + " " + m.info + " " + (m.q || "") + " " + (m.cc || ""))}"><b>${m.cc ? flag(m.cc) + " " : ""}${m.name}</b><small>${m.info}</small></button>`).join("");
    document.querySelectorAll(".map-btn").forEach(b => b.onclick = () => App.setMap(b.dataset.m));
    $("#mapSearch").oninput = e => { const t = fold(e.target.value).split(/\s+/).filter(Boolean); let n = 0;   // every typed word must match name/country/keywords
      document.querySelectorAll(".map-btn").forEach(b => { const ok = t.every(w => b.dataset.q.includes(w)); b.hidden = !ok; if (ok) n++; }); $("#mapEmpty").hidden = n > 0; };
    [["skipIntro","skipIntro"],["carbon","carbon"]].forEach(([id,k]) => { const el = $("#"+id); el.checked = Store.get(k);
      el.onchange = () => { Store.set(k, el.checked); App.applyTheme(); }; });
    $("#replay").onclick = () => App.intro(true);
    $("#reset").onclick = () => { Store.reset(); Sound.sync(); App.applyTheme(); Views.settings(); App.renderHome(); };
    this.sound();
  },
  // Settings → Sound (slider, mute, test) and the nav mute button; Sound.onChange keeps both in sync
  sound() {
    const r = $("#volRange"), mute = $("#volMute"), nav = $("#navMute"), test = $("#volTest"), note = $("#volNote");
    if (!Sound.supported) { [r, mute, test, nav].forEach(e => e && (e.disabled = true)); note.textContent = "Sound is not supported in this browser."; note.hidden = false; }
    r.oninput = () => { Sound.unlock(); Sound.setVolume(r.value / 100, false); };   // live while dragging (arrow keys, touch too)
    r.onchange = () => Sound.setVolume(r.value / 100);                              // saved when released
    mute.onclick = nav.onclick = () => { Sound.unlock(); Sound.setMuted(!Sound.isMuted()); };
    test.onclick = () => { if (Sound.isMuted()) Sound.setMuted(false); Sound.testBlip(); };
    if (!this._snd) { this._snd = true; Sound.onChange(st => this.syncSound(st)); }
    this.syncSound({volume: Sound.getVolume(), muted: Sound.isMuted()});
  },
  syncSound({volume, muted}) {
    const v = Math.round(volume * 100), r = $("#volRange"), box = r && r.closest(".vol"), ico = muted || !v ? "🔇" : v < 40 ? "🔉" : "🔊";
    if (r) { r.value = v; r.setAttribute("aria-valuetext", v + "%" + (muted ? ", muted" : "")); box.style.setProperty("--v", v); box.classList.toggle("muted", muted);
      $("#volPct").textContent = muted ? "MUTE" : v + "%"; }
    [$("#volMute"), $("#navMute")].forEach(b => { if (!b) return; b.textContent = ico; b.setAttribute("aria-pressed", muted); b.classList.toggle("on", muted);
      const l = muted ? "Unmute sound" : "Mute sound"; b.setAttribute("aria-label", l); b.title = l + " · volume " + v + "%"; });
  }
};
if (/[?&]debug=tracks\b/.test(location.search)) addEventListener("load", () => setTimeout(() => Views.debugTracks(), 300));
