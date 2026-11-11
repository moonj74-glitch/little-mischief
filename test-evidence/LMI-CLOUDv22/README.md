# LMI CLOUDv22 test evidence

Evidence for the two Phase 1 repairs on local branch `repair/lmi-cloudv22-mural-noticeboard`.

- **Tested source:** commit `bb1cb19b9aa026419b6ebe4812ab0faa2ba00a2b` (repairs and new tests). The commit that adds this folder changes nothing under `dist/` or `tests/`.
- **Base:** `main` at `303dc91a9bd49dcddd58d489586d932b7900c77e`, which differs from the accepted FOUNDATIONv11 pin `17bcbd87cdea9e040eebc6bb6987e1a122c36527` only in `PROJECT-COORDINATION.md`.
- **Environment:** Linux cloud container, Node 22.23.4, Playwright 1.63.0, headless Chrome for Testing 153.0.8010.12, 1280×800 desktop viewport, a new disposable browser profile per run. Tested 2026-11-11.
- **Kind of evidence:** browser automation and Node checks only. No human play, no physical device, no phone or Safari.

## Results

| Check | Kind | Result |
|---|---|---|
| `node --check dist/world.js`, `node --check dist/game.js` | syntax | pass |
| `node tests/logic.cjs` (existing, unchanged) | Node, fixtures | 6 of 6 pass |
| `node tests/regression.cjs` (new) | Node, fixtures | 4 of 4 pass |
| `SLOGAN=2 node tests/journey.cjs` (new), NEIGHBORS OVER NONSENSE | real browser, real controls, no save injection | 12 of 12 pass |
| `SLOGAN=1 node tests/journey.cjs`, OUR TOWN, OUR RIDE | same | 12 of 12 pass |
| `SLOGAN=0 node tests/journey.cjs`, LET THE BUS ROLL | same | 12 of 12 pass |
| `node tests/smoke.cjs` (existing, unchanged) | real browser, injects saves | **fails** at its first staged step; identical failure on the untouched pin |
| Backup download and restore | not applicable | skipped: the game has no export or import feature |

The journey covers: meet Jax, three mural stops and finish, safety rehearsal with one retry, chant and four beats, selected poster, Last Bus safe ending, Town Ledger, the notice board in town, reload, and a full browser restart on the same profile.

## Before and after

- `before-mural-fix.log`: the new journey test on the unrepaired source stops at the mural with `Cannot read properties of undefined (reading '0')`.
- `before-slogan-fix.log` and `before-notice-board.png`: with only the mural repair, the player prints NEIGHBORS OVER NONSENSE and the board shows LET THE BUS ROLL.
- `after-06-notice-board.png`, `after-07-notice-board-after-reload.png`, `after-08-notice-board-after-restart.png`: the board shows NEIGHBORS OVER NONSENSE in town, after reload and after restart.
- `after-06-notice-board-slogan1.png`: the same check with OUR TOWN, OUR RIDE.
- `checks.log`: full output of the checks run against `bb1cb19`.

## Open items, not changed here

- `tests/smoke.cjs` cannot pass as written. It injects a save and then reloads, but the game saves on `pagehide`, which overwrites the injected save. It also hardcodes `/usr/bin/chromium`. See `smoke-existing-script.log`.
- The board text stays the same red whichever ink the player picks. Only the slogan was in scope.
- `README.md` test status and the `dist/game.js` and `dist/world.js` hashes in `SOURCE-CHECKPOINT.json` still describe the accepted FOUNDATIONv11 archive, not this branch.
- This container has no Trebuchet MS, so canvas text in the screenshots uses a fallback serif font.
