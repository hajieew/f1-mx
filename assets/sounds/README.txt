F1MX sounds (optional)
======================

The app synthesises every sound with the Web Audio API, so this folder can stay empty.
To use a real recording instead of the synth, put the file here AND list its name in
sounds.json, for example:

  { "files": ["intro-engine.mp3", "skid.mp3"] }

Only listed files are fetched (so missing files never cause 404s in the console).
Files are not loaded when the page is opened via file:// (use python -m http.server).

File name          Used for                                   Notes
-----------------  -----------------------------------------  --------------------------------------------
intro-engine.mp3   Intro fly-in (replaces the whole synth)    ~6-12 s: approach + braking + idle; fades in
                                                              over 0.25 s, fades out 0.6 s on "Go to Main Page"
race-start.mp3     "Lights out / go" (Reaction Test, Race)    short one-shot, < 1 s, sound starts at 0 ms
lights-beep.mp3    One start-light beep (played 5 times)      very short (< 0.2 s), no silence at the start
engine-loop.mp3    F1 Race engine                             seamless loop recorded at a steady ~6000 rpm
                                                              (300 Hz firing); pitch follows rpm
                                                              (ENGINE_LOOP_HZ in js/audio.js)
skid.mp3           F1 Race tyre squeal                        seamless loop, steady squeal
shift.mp3          F1 Race upshift crack                      < 0.2 s one-shot
backfire.mp3       F1 Race / intro crackles on lift-off       < 0.3 s one-shot (used for about 1 pop in 4)

Recommended specs
- MP3 (or OGG/WAV with the same name changed in sounds.json and js/audio.js FILES), 44.1 or 48 kHz.
- Mono for engine-loop, skid, shift, backfire, beeps; stereo is fine for intro-engine and race-start.
- Loops must be seamless (cut at zero crossings, no fade at the ends, no encoder gap: prefer OGG/WAV for loops).
- Loudness around -14 LUFS integrated, peaks below -1 dBTP; the master volume and limiter do the rest.
- Under 300 KB each.
