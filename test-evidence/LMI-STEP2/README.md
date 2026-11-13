# Improvement plan step 2 test evidence: the tap-along chant and the town's tune

Evidence for step 2 of the plan Jason approved on 2026-11-13, on branch `repair/lmi-cloudv22-mural-noticeboard`.

- **Tested source:** commit `3b4641354bf128da274dc268214fdd223360ab76`. It differs from the main step 2 commit, `2f4c388077f047eeedf5a110c853c4630be9a1b0`, in one line of `dist/game.js` (the focus fix described below).
- **Build entry:** `dist/index.html`.
- **Environment:** Linux cloud container, Node 22.23.4, Playwright 1.63.0, headless Chrome for Testing 153.0.8010.12, 1280×800 desktop and a 390×844 touch-emulated screen, a new disposable profile each time. Tested 2026-11-13.
- **Kind of evidence:** browser automation and Node checks only. No human play. No physical phone, tablet or Safari. **Nobody has listened to the music.**

## What was there before

The chant was four numbered buttons pressed in order with no timing. The only sound in the game was four beeps, off by default.

## What changed

**The chant.** After choosing two lines, Jo keeps a steady pulse at 96 beats a minute and the four pads light in turn. TAP ALONG, the Space key or a touch lands whichever beat is lit. Each landed beat brings a neighbor in (Pip, Ari, Em, Ms. Dot). When all four are landed, the chant is sung back as call and answer: Jo, the neighbors, Jo, the neighbors.

**No way to fail.** A tap off the beat, or on a beat already landed, changes nothing. The pulse runs for as long as the player likes. The numbered pads still work pressed in order at any pace, exactly as before.

**Sound.** Off until the player turns it on, from the top bar or a button in the chant; no audio system is created before that. An original four-bar tune in C, made in code with no audio files. One more part joins with each chapter: bass, chords, bells, drums, the chant tune, the neighbors' answer, everyone. The town's tune sits lower than the chant, drops back behind panels, and stops when muted or when the tab is hidden.

No story text, history content, save field, save key or backup format changed. The chant's result title, pad buttons and saved chant text are unchanged, so every earlier test still drives it the old way.

## Results

Full suite on `2f4c388` (`checks-2f4c388.log`), all passed:

| Check | Kind | Result |
|---|---|---|
| `node --check dist/world.js`, `node --check dist/game.js` | syntax | pass |
| `logic.cjs`, `regression.cjs`, `backup.cjs`, `ink.cjs` (unchanged) | Node, fixtures | 6, 4, 16, 5 |
| `wayfinding.cjs` (now with simulated audio) | Node, fixtures | 7 of 7 |
| `chant.cjs` (new) | Node, fixtures, simulated clock and audio | 8 of 8 |
| `chant-journey.cjs` (new) | real browser, real presses, sound measured | 5 of 5 |
| `wayfinding-journey.cjs`, `SLOGAN=2 journey.cjs`, `ink-journey.cjs`, `backup-journey.cjs` (unchanged) | real browser, real controls | 5, 12, 6, 17 |
| `smoke.cjs` (original, unchanged) | real browser, injects saves | 8 of 8; same standing as in LMI CLOUDv26 |

After the focus fix, on `3b46413` (`checks-3b46413.log`): all Node checks, `chant-journey.cjs` 5 of 5 and `wayfinding-journey.cjs` 5 of 5 pass. The other three journeys and the smoke script were not rerun; their results on `2f4c388` are inherited, since the fix touches only the chant's sound button.

**Not rerun at all in this step:** `journey.cjs` with slogans 0 and 1 (inherited from `ca77484`).

### The focus fix

Playing from the packaged ZIP showed that after clicking TURN SOUND ON FOR JO'S BEAT, pressing Space did nothing, because keyboard focus stayed on that button. The browser test had been refocusing the tap button itself, which hid the problem. Focus now returns to TAP ALONG, the workaround is gone from the test, and both chant tests cover it.

## What the chant checks cover

`chant-journey.cjs`, each profile restoring the LMI CLOUDv26 part-way backup through the file picker and walking to Jo:

- **Mouse, sound off.** The pads lit in order, each 625 ms after the last (within 70 ms). Six and a half seconds of waiting changed nothing. Three presses made between beats changed nothing. Presses made as a pad lit landed that beat, in the order 3, 1, 4, then a repeat on 3 (no change), then 2. The sing-along moved call, answer, call, answer. The chant was saved and the story moved on. No audio system was ever created.
- **Space key, then sound on.** Space landed two beats in silence. After the in-panel button: one audio system, running. Measured level sent to the speakers (0 is silence): pulse 0.158, sing-along 0.159, town 0.102, muted 0.00000, back on 0.099. The highest single sample was 0.43, so nothing clips. Muting put the audio system to sleep; unmuting reused it.
- **Touch, 390×844.** Controls fit and are at least 44 px tall; "or press Space" is not shown; tapping as each pad lit finished the chant.

`chant.cjs` (fixtures): the beat window (a tap counts from 0.16 s before a beat to 0.30 s after); 300 off-beat taps and forty simulated minutes change nothing; a press counts once, on the way down; Space is left to other buttons; every sound is scheduled ahead and on the beat grid; the master volume never exceeds 0.3; each chapter adds to what is heard; every pitched note is in C major; a browser with no audio still plays the whole chant. Twelve of thirteen deliberate breaks of the game code were caught; the thirteenth removed a check that is redundant with another.

`zip-launch-check.log`: the game opened from the extracted ZIP, by file and by http, restored a backup, followed the pointer to Jo, turned sound on and completed the chant with Space.

Screenshots: `01` tap-along, `02` three beats landed, `03` sing-along, `04` and `05` phone-sized.

## Limits

- **How it sounds is unverified.** The checks show that sound plays, in time, on key and at a sensible level. They cannot show that the tune is pleasant, that the parts balance, or that a ten-second loop stays welcome. That is Jason's judgment.
- **How it feels is unverified.** The timing window is generous by design. Whether tapping along is satisfying, too easy or too fiddly needs a person.
- Sound timing was measured in headless Chromium. Real speakers, Bluetooth audio and phones add delay that was not measured.
- No physical device. iPhone Safari audio (which needs a tap to start, as here) is untested.
- `README.md` and `SOURCE-CHECKPOINT.json` still describe the FOUNDATIONv11 archive.
