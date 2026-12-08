# LMI BETA1 — public beta candidate: test results

Date: 2026-12-08. Built and tested by Claude Code in a cloud container (automation only).
Branch: `claude/little-mischief-beta-dec8` (from `claude/planned-from-gpt-20261205` at `1a01360`). Not merged, not deployed.
Environment: Linux container, Node v22.23.5. No browser was available: the container blocks Playwright's browser download on purpose, and no Chromium is installed. All saves used were synthetic fixtures.

## What was tested

| Test | Kind | Result |
|---|---|---|
| `node tests/logic.cjs` | Node, fixtures | PASS 6/6 |
| `node tests/regression.cjs` | Node, fixtures | PASS 4/4 |
| `node tests/backup.cjs` | Node, fixtures | PASS 16/16 |
| `node tests/ink.cjs` | Node, fixtures | PASS 5/5 |
| `node tests/wayfinding.cjs` | Node, fixtures | PASS 7/7 |
| `node tests/chant.cjs` | Node, fixtures | PASS 8/8 |
| `node tests/town.cjs` | Node, fixtures | PASS 7/7 |
| `node tests/tapwalk.cjs` | Node, fixtures | PASS 5/5 |
| `node tests/campaign.cjs` (new) | Node, fixtures | PASS 10/10 |
| `node tests/beta.cjs` (new) | Node, fixtures | PASS 7/7 |

The eight existing Node tests gave the same counts before and after this change (checked on the unchanged branch first).

`tests/campaign.cjs` plays the full development build from a fresh story to step 14 (both chapters), including wrong rehearsal answers, the unsafe finale choice, a wrong ride match, the two unfair council points and the two joke answers; then autosave, backup download (format 2), restore into a fresh profile, reload, start over and replay. It runs twice: with `dist/content.js` and with no content file at all (must match the old behavior). It also reloads a synthetic save at every step 0 to 14 and checks that Escape closes a panel.

`tests/beta.cjs` runs the beta content file (`tools/beta-content.js`): Chapter 1 end to end with the FOUNDATIONv11 rehearsal, original lines and billboard; the end-of-test-version panel; Chapter 2 and its three places absent, and a forged "chapter-two" action refused; a stored Chapter 2 story held untouched (no write at all), downloadable whole as a backup; a Chapter 2 backup refused with its reason; a Chapter 1 backup restored over the held story only on confirm; starting over warned first; the full build unchanged.

## Not run (no browser here)

`tests/journey.cjs`, `backup-journey.cjs`, `ink-journey.cjs`, `wayfinding-journey.cjs`, `chant-journey.cjs`, `town-journey.cjs`, `tapwalk-journey.cjs`, `chapter2-journey.cjs` and `smoke.cjs` all need a real browser. They were not run for this candidate. Before public release, run them on a machine with Chromium, against both `dist/` and `build/little-mischief-beta/`.

Also not done: physical phone play, Safari, screen reader, Jason's playtest. How it looks, sounds and feels is untested here.
