# LMI BETA2 — Chapter 1 beta polish: test results

Date: 2026-12-11. Built and tested by Claude Code in a cloud container (automation only).
Branch: `claude/little-mischief-dec10` (from `claude/little-mischief-beta-dec8` at `e9edd9b`). Not merged, not deployed.
Tested game code: commit `d5c4d2e` (the documentation commit after it changes no game code).
Environment: Linux container, Node v22.23.5. No browser was available, so every result here is Node with a simulated page. All saves used were synthetic fixtures.

Logs: `node-run.log` (`node tests/run-node.cjs`) and `node-detail.log` (every check by name).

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
| `node tests/campaign.cjs` | Node, fixtures | PASS 10/10 |
| `node tests/beta.cjs` | Node, fixtures | PASS 7/7 |
| `node tests/polish.cjs` (new) | Node, fixtures | PASS 8/8 |
| **Total** | | **83 checks, all pass** |

The ten existing test files are unchanged and give the same counts as on `e9edd9b` (75 checks). `node tests/run-node.cjs` (new) runs all eleven plus a syntax check of the four script files and exits with an error if anything fails.

`tests/polish.cjs` covers: the town drawn once and held still behind the title screen and panels, and redrawn on resize, on a change it shows, or when the panel closes; reduced motion (neighbors and player still, followed live; page animations run once instead of flickering); + and - zoom inside the wheel's limits; saving when the page is hidden, never over another tab's story, an unreadable save, or a Chapter 2 story the beta holds; screen-reader announcements of a new goal and of what is nearby, once each; Enter and Space on the interact prompt; keyboard focus held on the title screen's button; a new panel opening at its top while a redrawn puzzle keeps its place; and static checks of the style sheet (safe areas, no text selection on pads, no new text under 9px, 4.5:1 contrast for the small print, short landscape layout, title art untouched).

Run against the unchanged game files of `e9edd9b`, `tests/polish.cjs` fails at its first check (it stops there), so it does test the new behavior; the later checks were not run one by one against the old files.

## A mistake on the way, recorded

Commit `4dd842b` was pushed with four older test files failing (`logic`, `regression`, `backup`, `ink`): their simulated pages have no `classList.contains`, which a new title-screen line called. The game itself was not affected in a browser. It was fixed in the next commit, `8e95880`, and `tests/run-node.cjs` was added so each push is gated on one command. No history was rewritten.

## Not run (no browser here)

`tests/journey.cjs`, `backup-journey.cjs`, `ink-journey.cjs`, `wayfinding-journey.cjs`, `chant-journey.cjs`, `town-journey.cjs`, `tapwalk-journey.cjs`, `chapter2-journey.cjs` and `smoke.cjs` need Playwright and Chromium. They were not run. Before a public beta, run them on a machine with Chromium against both `dist/` and `build/little-mischief-beta/`.

Also not done: a physical phone (the safe-area and short-landscape layout is untested on a real notch), Safari, a real screen reader (VoiceOver, TalkBack or NVDA), and Jason's playtest. The still town behind panels is a visual change Jason should look at: the blurred town behind a panel no longer moves.
