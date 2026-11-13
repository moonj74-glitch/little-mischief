# Improvement plan step 1 test evidence: find your way around town

Evidence for step 1 of the plan Jason approved on 2026-11-13, on branch `repair/lmi-cloudv22-mural-noticeboard`.

- **Tested source:** commit `568fb4a19e21abc3d748f5a791e0994725eae87e`. The next commit, `a3ec8eca3e4ac5bcacf2216682bc18ec776d9f13`, changes one test helper only; `dist/` is identical.
- **Build entry:** `dist/index.html`.
- **Environment:** Linux cloud container, Node 22.23.4, Playwright 1.63.0, headless Chrome for Testing 153.0.8010.12, 1280×800 desktop and a 390×844 touch-emulated screen, a new disposable profile each time. Tested 2026-11-13.
- **Kind of evidence:** browser automation and Node checks only. No human play. No physical phone, tablet or Safari.

## What was wrong

Measured on the build before this step:

- On four of the five walks between stops, the yellow marker was off screen when the previous stop was finished, and nothing pointed to it. `before-after-mural-nothing-to-follow.png` is a look-around capture (made by jumping to that moment with a fixture save, not by playing).
- The story names a history mural, a Poster Press and a Chant Forge, but none of them existed in the town. The markers floated over empty pavement.
- Town lettering fell back to a serif face where Trebuchet MS is missing.
- The sound button looked "on" while sound was off.
- Every prompt said "E • TALK", including for a bus shelter and on touch screens.

Found while testing this step:

- After clicking a top-bar button such as the sound button, the keyboard stopped walking until the player clicked the town again.
- Returning players were told to "walk to Jax" whatever chapter they were in.

## What changed

- A pointer at the screen edge names the next stop and points to it whenever its marker is out of view. It hides when the marker is in view, behind panels, on the title screen and when the story ends. It stays clear of the quest card, top-bar buttons, the interaction prompt and the touch pad.
- The history mural is painted on the plaza as one road with three stops, labelled 1947, MAY 1961 and 1961 from the three existing history cards. A wall was not used because it would hide the notice board.
- Ms. Dot has a print yard (table, press, drying line with a sheet in each existing ink). Jo has a chant corner (banner, soapbox, microphone stand, bucket drums). A sign for the Nonviolence Academy stands by The Nest.
- The small defects above are fixed.

The new objects are scenery. They do not block walking, so no saved position becomes invalid. No story text, history content, save field, save key or backup format changed.

## Results

On `568fb4a` (`checks-568fb4a.log`):

| Check | Kind | Result |
|---|---|---|
| `node --check dist/world.js`, `node --check dist/game.js` | syntax | pass |
| `logic.cjs`, `regression.cjs`, `backup.cjs`, `ink.cjs` (all unchanged) | Node, fixtures | 6, 4, 16 and 5: all pass |
| `wayfinding.cjs` (new) | Node, fixtures | 7 of 7 |
| `wayfinding-journey.cjs` (new) | real browser, real controls | 5 of 5 |
| `SLOGAN=2 journey.cjs` (unchanged) | real browser, real controls | 12 of 12 |
| `ink-journey.cjs` (unchanged) | real browser, real controls | 6 of 6 |
| `backup-journey.cjs` (unchanged) | real browser, real controls | **timed out** waiting for the file picker; see below |
| `smoke.cjs` (original, unchanged) | real browser, injects saves | 8 of 8; same standing as in LMI CLOUDv26 |

On `a3ec8ec` (`checks-a3ec8ec.log`), after the helper fix: `backup-journey.cjs` 17 of 17, `ink-journey.cjs` 6 of 6, `wayfinding-journey.cjs` 5 of 5.

**Not rerun:** `journey.cjs` with slogans 0 and 1. Their results on `ca77484` are inherited.

### The backup-journey timeout

It was a race in the test helper, not a game defect and not caused by this step. The helper started listening for the browser's file picker and pressed Enter in the same instant; about one time in three the key press won and the picker opened unobserved. Repeating that one step six times gave 2 failures on `568fb4a` and 2 failures on the commit before this step (`567ec4f`). With a 300 ms pause before the key press it gave 0 failures in 6. The helper now pauses, and the full journey passes. Earlier passing runs were lucky.

## What the wayfinding checks cover

`wayfinding-journey.cjs`: a player with no knowledge of where anything is. On each leg it looks at the page: if the pointer is showing it presses the keys in that direction; if not it finds the yellow marker in the picture and walks toward it.

- It found all six stops in order and finished the story.
- Every leg began with a pointer or marker already on screen, and the pointer covered no other control.
- On a 390×844 touch-emulated screen, the pointer covered nothing and the on-screen direction buttons followed it to the Chant Forge. That leg started from the backup file downloaded during LMI CLOUDv26, restored through the file picker.

`wayfinding.cjs` (fixtures): the same follow-the-screen player with the camera turned, tilted, zoomed and on a phone-sized screen (30 legs); a sweep of 370 standing positions for the quest-card clearance; the objects are drawn; lettering has a sans-serif fallback; the objects change no saved position; prompts; the sound button; walking keys after a top-bar click. Seven deliberate breaks of the game code were each caught.

Screenshots `after-02` to `after-06` are leg starts from the real-controls run and show the pointer and the new objects. `after-07` and `after-08` are the phone-sized leg.

## Limits

- No human has played this. Whether the pointer feels helpful or intrusive, and whether the new objects look right, is Jason's judgment.
- No physical device. The touch result is desktop Chromium emulation.
- The pointer aims straight at the stop. It does not route around buildings.
- `README.md` and `SOURCE-CHECKPOINT.json` still describe the FOUNDATIONv11 archive.
