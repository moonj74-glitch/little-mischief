# Improvement plan steps 3, 5, 6 and 7 test evidence

Built on 2026-11-15 at Jason's request to use the remaining usage while ChatGPT was unavailable. Branch `repair/lmi-cloudv22-mural-noticeboard`.

- **Tested source, final:** commit `d3a6a989c338e48f308f5476a0627426feb30977` (steps 6 and 7 on top of everything earlier).
- **Earlier commits in this round:**
  - `7b2d1f0a54db2835e5f704abe2b8489c162c2047`: steps 3 and 5.
  - `0a1858e2b41f8281a4142f3c7aeddf3f3f9f0d20`: README, documentation only.
  - `09dd8eb78d8df8abb7407ff2492b9ba52eb55ace`: chant timing check, test only.
- **Build entry:** `dist/index.html`.
- **Environment:** Linux cloud container, Node 22.23.4, Playwright 1.63.0, headless Chrome for Testing 153.0.8010.12, 1280×800 desktop and a 390×844 touch-emulated screen, a new disposable profile each time.
- **Kind of evidence:** browser automation and Node checks only. No human play. No physical phone, tablet or Safari.

## What changed

**Step 3: the story shows in the town**
- Walking onto a painted mural stop shows that stop's existing history card.
- Pip, Ari and Em stay home until the chant, gather with Jo after it, and wait at the bus stop from the poster on.
- Four more neighbors join them there: seven in all, matching the ending's "+7 new allies". After the ending they cheer.
- After printing, the poster goes up on three walls and posts, two neighbors carry signs, and the crew's banner carries the slogan, all in the chosen ink.
- The shelter's timetable says LAST BUS / CANCELLED and stays cancelled after the ending. No bus arrives, because the ending says the bus is not saved yet.

**Step 5: lines change by chapter**
- Jax, Jo, Ms. Dot, Pip, Ari and Em have new lines for later chapters.
- The mayor's billboard escalates: ORDER IS GREAT!, then BUSES ARE A FAD!, CHANTING IS NOISE!, POSTERS ARE CLUTTER!, UNAUTHORIZED FUN!
- **The new lines are drafts for Jason's review.** They are listed in `PROJECT-COORDINATION.md`. Each character's original line is kept for the start of the story.

**Step 6, first pass: a fuller-looking town**
- Street lamps with flower baskets, planters, four more trees, and soft ground shadows under buildings.
- All scenery: nothing blocks walking.

**Step 7: tap or click to walk**
- Tap or click the ground and the player walks there. Tapping a person in reach still talks.
- Dragging only turns the view. Keys and the on-screen arrows take over at once.
- The help panel, the footer and the touch-screen welcome say how.

**Step 8, documentation:** `README.md` describes the current candidate and every test.

No history text, story panel, save field, save key or backup format changed in any of these.

## Results

On `d3a6a98` (`checks-d3a6a98.log`), all 20 commands passed, 140 checks in all:

| Check | Kind | Result |
|---|---|---|
| syntax, `logic`, `regression`, `backup`, `ink`, `wayfinding`, `chant` | Node, fixtures | all pass |
| `town.cjs` (new) | Node, fixtures | 6 of 6 |
| `tapwalk.cjs` (new) | Node, fixtures | 5 of 5 |
| `tapwalk-journey.cjs` (new) | real browser: touch-emulated phone and desktop mouse | 3 of 3 |
| `town-journey.cjs` (new) | real browser, real controls | 3 of 3 |
| `chant-journey`, `wayfinding-journey` | real browser | pass |
| `journey.cjs` with slogans 2, 1 and 0 | real browser, real controls, whole story | 12 of 12 each |
| `ink-journey`, `backup-journey` | real browser | pass |
| `smoke.cjs` (original, unchanged) | real browser, injects saves | 8 of 8; same standing as before |

On `7b2d1f0` (`checks-7b2d1f0.log`), everything passed except one check in `chant-journey.cjs`. It measured 536 ms between two pads lighting, against 625 expected, while other work was running on the same machine. The game lights the pads from the clock, so that measures the test's watcher missing frames, not the game. The check was rewritten to test each light against the beat clock and then passed twice against the same commit (`chant-timing-recheck-*.log`). The fix is its own commit.

Deliberate breaks of the game code: the town and tap-to-walk tests caught 14 of 14, after one tightening (posters appearing before printing went unnoticed at first).

## Screenshots

- `01`: a mural stop's card in town.
- `02`, `03`: the bus stop after the ending, with real controls.
- `04`, `05`: tap-to-walk and click-to-walk reaching Jax.
- `06`, `07`: look-around captures, made by jumping to a moment with a fixture save, not by playing. They show the lamps and planters, and the neighbors gathered with Jo.

## Limits

- No human has played any of this. Fun, tone, the draft lines and how it looks are Jason's judgment.
- Touch was tested only in desktop Chromium emulation. Tap-to-walk on a real iPhone is untested.
- Tap-to-walk heads straight for the spot; it does not route around buildings. It stops at a wall.
- Step 4 (the rehearsal as a scene) was not started: it is safety teaching and needs Jason's content review first.
