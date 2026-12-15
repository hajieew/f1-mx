# F1 Multimedia Experience
© 2026 Salim Hajiyev

Run: `python -m http.server` then open http://localhost:8000 (internet needed for map tiles, flags, Leaflet).
- js/data.js – ALL content (teams, drivers, circuits, maps, pages)
- js/store.js – localStorage preferences (`team`, `map`, `skipIntro`, `carbon`, `volume`, `muted`, `reaction`, `race`…). Old saves are cleaned on load: unknown team/map ids fall back to the defaults, an old `volume` of 0–100 or a string becomes 0–1, and the old `sfx` switch becomes `muted`.
- js/audio.js – `Sound`, the single audio module (intro engine, start lights, F1 Race engine and tyres, master volume)
- js/car.js – 2D SVG fallback car (used when WebGL is unavailable)
- js/car3d.js – Three.js 3D F1 car, intro fly-in, hero turntable
- js/mapfx.js – shared polish helpers + quality switch for the 3D maps
- js/views.js – renderers (drivers, teams, circuits, Leaflet map, settings)
- js/app.js – router, theming, mobile nav, Home ribbon / countdown, scroll reveal, landing screen + intro
- css/style.css – the whole design system (tokens at the top)
Add photos to assets/drivers|circuits then set `photo:`/`image:` in data.js. Verify driver line-up/wins before submitting.
To add a section: new <section class="page"> (with a `.page-head` kicker + h2) in index.html + PAGES entry `[id, label, icon, tile text]` + render function in views.js.

## Team liveries
A team in data.js with `livery:"key"` gets the painted 3D car; teams without it show the silver wireframe.
Add one: put the texture at assets/liveries/<key>.jpg and add `livery:"<key>"` to the team (serve with `python -m http.server`).
For double-click (file://) use, also embed it as js/livery-<key>.js (see livery-ferrari.js).
The atlas is unwrapped per part in `skin()` (js/car3d.js): the body and airbox by arc length around each section (no stretching on the sides), and each sidepod from its own island (not mirrored). Per-team layout overrides go in `TEAMS[k].skin` (keys in `DEFAULT_SKIN`). `body` and `trim` set the wing and endplate colours. Open `index.html?debug=skin` to see the atlas with the UV regions and a wireframe overlay.

## Team logos
`TEAMS[k].logo` (full colour, shown on a light plate) and `logoLight` (white, for dark backgrounds) are image URLs. Load order: `assets/logos/<key>.png` (or `<key>-light.png`), then `.svg`, then the URL, then an initials badge in the team colours. Logos appear in Settings → Favourite team, the Home hero, the Teams cards and the F1 Race team picker. Team names and logos are trademarks of their respective owners; they are used for educational purposes.

## Teams page
Teams are rendered from `TEAMS` in js/data.js (car photos hotlinked from media.formula1.com via `img:`; `url:` links to formula1.com; `titles:` = constructors' championships). Falls back to the team name if an image fails.

## Map tiles
Default: keyless OpenFreeMap vector tiles via MapLibre GL (dark via CSS filter). Optional: set `CARTO_KEY` in js/data.js (free key: https://carto.com/basemaps/apikey/) for CARTO dark raster tiles. OpenStreetMap's own tile servers block this kind of use (403).

## Red track layouts
Track lines come from bacinger/f1-circuits (`TRACKS_URL` in js/data.js), matched to each circuit by position and drawn in F1 red on the Grand Prix cards and the World Map (visible when zoomed in). Circuits missing from that dataset fall back to OpenStreetMap raceways via Overpass; if nothing is found only the pin is shown.

## Games
js/games.js – Reaction Test (F1 start lights). Best time / history are saved in localStorage via Store (`reaction`). Controls: tap/click the pad or press Space/Enter.

## F1 Race (Games → F1 Race)
js/race.js – 2D top-down racing game. Pick a team (car skin is cut from that team's livery atlas), a circuit (real layout from `Views.loadTracks()`, generated fallback when offline) and a lap count. Controls: W A S D / arrow keys, Space = handbrake, R = back to track, Esc/P = pause; on-screen buttons on touch devices. Step 4 picks the weather (Sunny / Rain / Snow): tuning lives in the `WEATHER` object at the top of race.js (grip, top speed, acceleration, braking, off-track cap, tint, particle count); effects fade in over 1.5 s and `prefers-reduced-motion` cuts particles by 70% and drops vignette/shimmer. Best lap is saved per circuit and weather in localStorage (`race`; sunny uses the plain circuit name, so older times still count, others use e.g. `Istanbul Park · rain`). Physics/tuning constants are at the top of race.js (`MAXV`, `ACC`, `STEER`, `TRACK_W` …).

Track layouts in the game: each circuit in `CIRCUITS` (js/data.js) has `trackId` (feature id in bacinger/f1-circuits, matched before the old nearest-by-distance rule), `dir` (`cw` / `ccw`; the loop is reversed if the data runs the other way, e.g. Singapore), `km` (official length) and optional `startOff` (metres to move the start line). race.js then chains multi-segment lines, splines sparse data through every vertex, keeps the start/finish on a straight, and pushes apart separate sections that run closer than the drawn track (Baku's castle section). `TRACK_FALLBACKS` in data.js holds hand-made offline layouts (Baku) used before the generated oval; generated layouts are not cached, so the real one is retried. Debug: open `index.html?debug=tracks` or run `Views.debugTracks()` in the console for a thumbnail grid of every final race loop with length, direction and an OK / SUSPECT / WRONG verdict (also printed as `console.table`).

## More maps (js/more3d.js)
Madrid, Singapore, Austin, Mexico City, Interlagos, Las Vegas, Qatar, Abu Dhabi, Bahrain and Jeddah share one scene factory (`CFG` entries + a `L.<name>` landmarks function). Each is listed in `MAPS` (js/data.js), so it appears in Settings → Map and is used by both the intro and the Home background.

## Next-season previews (Türkiye 2027)
`SEASON` in js/data.js is the calendar year (2026). A CIRCUITS entry with a different `season` (the Türkiye Grand Prix at Istanbul Park, 1–3 Oct 2027) is shown with a "NEW 2027" badge, a countdown and circuit facts, but is left out of the 2026 stats (23 Grands Prix). It still appears on the World Map, in the F1 Race game and as a 3D map. Keep such entries at the END of CIRCUITS: the race game saves the selected circuit by index.

## 3D maps
Baku (js/baku3d.js) is the detailed reference scene: limestone Old City wall with round towers and the Double Gates, Maiden Tower, Flame Towers with an animated LED skin, Baku Bay with moving water, golden-hour light; its helpers (`Baku.util`) are shared by the other map files. Istanbul Park (js/istanbul3d.js, Settings → Map → "Istanbul Park (Türkiye)", search "turkey", "türkiye", "istanbul" or "tuzla") has the Tuzla hills, a red grandstand, Turkish flags and the Istanbul skyline. Map search ignores accents.

## Sound (js/audio.js)
Sound plays in three places, all under one master volume: the intro, the Reaction Test and the F1 Race. Everything is synthesised with the Web Audio API, so no files are needed.
- **Graph:** sources → `engine` / `sfx` bus → master gain (volume², or 0 when muted) → compressor/limiter → speakers. There is one shared AudioContext.
- **Autoplay:** the context is created or resumed only from a user gesture (`Sound.unlock()` in START ENGINE, Replay intro, the Reaction pad, START RACE and the Settings controls). If the browser still blocks it, a small "Tap to enable sound" pill appears.
- **Pausing:** the context is suspended while the tab is hidden and when the race is paused. Leaving the Games page stops all race audio.
- **No Web Audio:** every call is a safe no-op.
- **Intro:**
  - START ENGINE plays a starter motor, the engine catching, one rev, then idle, plus soft beeps with the five lights.
  - The fly-in engine follows `Car3D.INTRO` (D = 5.6 s, same ease): a full-throttle V6 howl, lift-off crackle, seven downshifts with blips, the clutch, and a quiet brake squeal.
  - It then idles under the landing UI. "Go to Main Page" fades it out over 0.6 s.
  - Distance, air absorption, stereo pan and Doppler follow the real car and camera through `Car3D.play(…, {onFrame})`. Without WebGL the same path is precomputed.
- **Reaction Test:**
  - The five beeps and the "go" are scheduled on the AudioContext clock when the sequence starts, compensated for output latency.
  - A false start gets a buzzer; a new best gets a chime.
  - Restarting cancels anything still scheduled.
- **F1 Race:**
  - The countdown uses the same beeps, the lights-out sound, and a jump-start buzzer with a penalty cue.
  - The engine is built once per race; each frame only changes parameters:
    - Pitch follows rpm; throttle opens the filter, adds drive and makes it louder.
    - Lift-off at high rpm crackles; an upshift cuts the ignition with a crack; a downshift blips and pops.
    - The rev limiter flutters; reverse whines.
  - Tyres: squeal follows `car.slip` and the handbrake (which also chirps); the off-track scrub gets louder with speed; braking hisses (so does a wet track); a hard stop thumps.
  - A new best lap plays a jingle; "BACK ON TRACK" ticks.
- **Volume:** Settings → Sound has a 0–100 slider (live while dragging, saved on release, arrow keys and touch supported), mute, and *Test sound* (a short rev). The 🔊 button in the top bar mutes and stays in sync with the slider. Values are saved in Store as `volume` (0–1, default 0.7) and `muted`.
- **Tuning:** the constants are in `T` at the top of js/audio.js (idle/max rpm, pitch smoothing, filter range, crackle rate, limiter, slip thresholds, squeal band, gains, Doppler scale, beep pitch).
- **Real recordings (optional):** put the files in assets/sounds/ and list them in assets/sounds/sounds.json. Only listed files are fetched, so a missing file never shows a 404, and nothing is fetched under file://. Names: `intro-engine.mp3`, `race-start.mp3`, `lights-beep.mp3`, `engine-loop.mp3`, `skid.mp3`, `shift.mp3`, `backfire.mp3`. assets/sounds/README.txt lists the specs.

## Map polish (js/mapfx.js)
`MapFX` is loaded after baku3d.js and used by every 3D map except the studio, including the shared factory in more3d.js. It provides worn asphalt, kerbs and rubber lines; a gradient sky with a warm horizon, sun glow and drifting clouds; barrier contact shadows; fictional sponsor boards; tyre walls; marshal posts; an instanced crowd with a Mexican wave; and instanced bushes, rocks and lamps. Each map has one signature landmark.
Quality: `const MAPFX_QUALITY = "MEDIUM"` at the top of mapfx.js (`LOW` | `MEDIUM` | `HIGH`), or set `window.MAPFX_QUALITY` before the script loads. It scales the shadow map, prop counts, clouds, crowd density and glow. The scene API (`<Name>.create(renderer, scene) → {track, update, dress}`) and `Baku.util` are unchanged.

## 3D car (js/car3d.js)
`Car3D.build(team)` builds a procedural car in the 2026-regulation style (front = +X):
- **Body:** lofted body and nose; undercut sidepods; engine cover with shark fin and airbox.
- **Underbody and rear:** floor with edge wings, diffuser and strakes; beam wing; crash structure; rain light.
- **Wings:** multi-element front and rear wings with endplates, a DRS gap and swan-neck pylons.
- **Cockpit:** halo, helmet (team colours with visor), steering wheel, mirrors, camera pods.
- **Wheels:** compound-coloured sidewalls, carbon wheel covers, brake glow and full suspension.

Materials: clearcoat paint, carbon weave, environment map. Livery textures are upscaled to 2048 px with mipmaps and maximum anisotropy and mapped through `skin()`. Teams without a livery get the wireframe. Meshes are merged per material (about 40 draw calls, about 20k triangles). `Car3D.dispose(car)` frees GPU memory when the team changes. Without WebGL, the hero and the intro show the SVG car.

## Design system (css/style.css)
Broadcast look: carbon/graphite base, F1 red `--f1` plus team colours `--c1`/`--c2`, parallelogram buttons, and italic uppercase Titillium Web headings (falling back to Barlow Condensed and system fonts when offline).
- **Text tones:** `--c1t` and `--c1d` are derived tones that keep team-coloured text and buttons readable (WCAG AA).
- **Layout:** top bar with an active underline that becomes a drawer at ≤ 860 px; page headers with kickers.
- **Cards:** team-coloured edges, flag chips, skeletons while photos load, and a staggered reveal on scroll (`App.reveal`, IntersectionObserver).
- **Home:** stats ribbon and a next-race countdown computed from `CIRCUITS` dates. When the season is over it shows the next preview race or "Season complete".
- **Settings and Games:** settings in grouped panels; the Games tab bar is styled like a timing screen.
- **Reduced motion:** `prefers-reduced-motion` turns off parallax, tilt, reveal and looping effects.

## Landing screen and intro
`#intro` starts as a landing screen: animated grid and speed lines, pointer parallax, a faint wireframe car and track outline, headline and feature chips. The call to action is a five-light start gantry.
- **Start:** **Start engine** (click, tap, Enter or Space) lights the five lights one by one, holds for a random time, then the lights go out and the existing 3D fly-in plays. **Go to Main Page →** (or Esc) then opens Home.
- **Skip:** **Skip intro** (or Esc) skips straight to the page.
- **Settings:** with *Skip intro on startup* on, no overlay is shown. *Replay intro* plays the fly-in.

While the overlay is up the page behind it is `inert`. The landing footer shows the author credit (`.site-credit` in index.html; the year is plain text there).
