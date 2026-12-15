// Map registry + generic Home background. A map module exposes create(r, scene) -> { track, update(now, car), dress(car) } and optional bg colour.
// Intro (Car3D.play) and the Home page background both build their scene through MapScenes.current().
const MapScenes = {
  reg: {},
  register(id, mod) { this.reg[id] = mod; },
  get(id) { return this.reg[id] || null; },
  current() { return this.get(typeof Store !== "undefined" ? Store.get("map") : null); },
  mountHome(mod, team) { // full-screen WebGL canvas fixed behind the Home content
    let r; try { r = Car3D.makeRenderer(); } catch (e) { return null; }
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const host = document.createElement("div"); host.id = "mapBg"; host.style.background = mod.bg || "#9fc2e8"; host.appendChild(r.domElement); document.body.prepend(host);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .1, 3000), B = mod.create(r, sc);
    let car = B.dress(Car3D.build(team)); car.position.set(1.6, 0, 1.2); B.track.add(car);
    let on = false, dead = false; const st = { mx: 0, my: 0 };
    const mv = e => { st.mx = e.clientX / innerWidth - .5; st.my = e.clientY / innerHeight - .5; };
    const size = () => { const w = innerWidth, h = innerHeight, a = w / h; r.setSize(w, h); cam.aspect = a;
      cam.fov = a < 1.78 ? Math.min(75, 2 * Math.atan(.5487 / a) * 180 / Math.PI) : 34;   // keep >=57deg horizontal view on narrow screens
      if (a > 1.25) cam.setViewOffset(w, h, -w * .09, 0, w, h); else cam.setViewOffset(w, h, 0, -h * .1, w, h); // car right of the hero text (landscape) / below it (portrait)
      cam.updateProjectionMatrix(); };
    addEventListener("pointermove", mv); addEventListener("resize", size); size();
    (function loop(now) { if (dead) return; requestAnimationFrame(loop); if (!on || document.hidden) return;
      car.rotation.y = Math.sin(now * .00035) * .07; car.position.y = Math.sin(now * .0021) * .004;
      cam.position.set(st.mx * 1.5, 1.3 - st.my * .25 + Math.sin(now * .0002) * .05, 11.4);
      cam.lookAt(.28 + st.mx * .25, 1.05, 1.98);
      B.update(now, car); r.render(sc, cam); })(0);
    return {
      setActive(v) { on = v; if (v) size(); },
      setTeam(t) { B.track.remove(car); Car3D.dispose && Car3D.dispose(car); car = B.dress(Car3D.build(t)); car.position.set(1.6, 0, 1.2); B.track.add(car); },
      destroy() { dead = true; removeEventListener("pointermove", mv); removeEventListener("resize", size); host.remove(); r.dispose(); }
    };
  }
};
MapScenes.register("baku", Baku);
if (typeof Albert !== "undefined") MapScenes.register("albert", Albert);
if (typeof Shanghai !== "undefined") MapScenes.register("shanghai", Shanghai);
if (typeof Suzuka !== "undefined") MapScenes.register("suzuka", Suzuka);
if (typeof Miami !== "undefined") MapScenes.register("miami", Miami);
if (typeof Montreal !== "undefined") MapScenes.register("montreal", Montreal);
if (typeof Monaco !== "undefined") MapScenes.register("monaco", Monaco);
if (typeof Barcelona !== "undefined") MapScenes.register("barcelona", Barcelona);
if (typeof RedBullRing !== "undefined") MapScenes.register("redbullring", RedBullRing);
if (typeof Silverstone !== "undefined") MapScenes.register("silverstone", Silverstone);
if (typeof Spa !== "undefined") MapScenes.register("spa", Spa);
if (typeof Hungaroring !== "undefined") MapScenes.register("hungaroring", Hungaroring);
if (typeof Zandvoort !== "undefined") MapScenes.register("zandvoort", Zandvoort);
if (typeof Monza !== "undefined") MapScenes.register("monza", Monza);
if (typeof Istanbul !== "undefined") MapScenes.register("turkiye", Istanbul);
if (typeof MoreMaps !== "undefined") Object.keys(MoreMaps).forEach(k => MapScenes.register(k, MoreMaps[k]));
