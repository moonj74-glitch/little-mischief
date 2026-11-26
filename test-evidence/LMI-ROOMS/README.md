# Interiors, workshops and the scene registry (draft)

Run on Jason's PC (Windows 11, Node 26.13.1, Playwright 1.65.1) on 2026-11-24 and 25, branch `local/lmi-roadmap-build`. Local only, not pushed.

**What it is:** Phase 2's walk-in interiors (P2.2), Phase 3's replayable workshops (P3.3) and the scene registry (P3.6) from `ROADMAP-INVENTORY.md`. Every new line is a **draft for Jason**. No history text was added: The Stacks re-opens the murals the player has already reached.

| Room | Door | What is inside |
|---|---|---|
| Radio Mischief | west side | Lou; the microphone (Chapter 3, step 16) |
| Sunny Side Café | east side | Rosa; the counter (Chapter 3, step 18) |
| Ink & Trouble · the press room | the print shop | Sol; the big press reprints the poster in a new slogan and ink |
| The Stacks · reading room | the library | Ines; the history shelf re-reads the Freedom Riders, and Montgomery once reached |
| The Nest · crew headquarters | the crew's hideout | the practice mats replay the rehearsal; the planning wall is the ledger |
| City Hall · council offices | City Hall's side door | the clerk; the agenda and the mayor's draft letters change with the story |

**Side activity (P2.3):** the eight planters on the square can be watered and counted. It is session only.

**Schedules (P2.3, `dec0b7f`):** after chapter 1, Pip, Ari and Em run errands for three minutes of every nine (The Stacks, the café, Radio Mischief), except whoever the story needs. `town.cjs` check 17 covers it. The browser journeys cannot fast-forward the clock, so they only confirm nothing else moved.

**History portal drafts (P2.5):** the 504 Sit-in and Alcatraz binders on The Stacks' shelf after Chapter 2. Each is checked against two NPS pages. The 504 binder avoids a day count, because the pages disagree on it. The Alcatraz binder never calls the occupation nonviolent. `town.cjs` check 18 covers both; `rooms-journey` reads the 504 binder in a browser.

**Town journey on this busy PC:** it failed twice on a Chapter 1 walking leg (a painted mural stop) after the schedules commit. It failed the same way on `78313b0`, from before the planters and schedules, so the cause is the PC load, not the change. On 2026-11-25, rerun alone in the coordinator's quiet browser slot on `4ec3544`: **3/3 pass**, exit 0, no rerun needed.

The Chant Forge also becomes a workshop after the first chant. None of the workshops moves the story or adds a save field. While inside, the save records the spot outside the door.

**Scene registry:** `BEATS` in `dist/game.js` lists every story scene as places, step and scene. `tests/town.cjs` checks that, at every step 0–20, the place the pointer leads to opens its scene.

## Results

| Check | Result |
|---|---|
| 8 Node check files (`logic regression backup ink wayfinding chant town tapwalk`) | all pass on `114f4ed`. `town.cjs` has 16 checks, including the press room, the Chant Forge, The Stacks, The Nest, City Hall, the registry-agrees-with-the-pointer check, and the planters. |
| `rooms-journey.cjs` (new) | 4/4 pass on `f8dfe14`; 5/5 with the planter leg on `114f4ed` (screenshots `01`–`04` in `test-artifacts/rooms-journey/`, not committed) |
| `chapter3-journey.cjs` | 8/8 pass on `b537872`, and again on `78313b0` (the registry) |
| `chapter2-journey.cjs` | 7/7 pass on `78313b0` (the registry) |
| `town-journey.cjs` | 3/3 pass on `4ec3544`, run alone on a quiet PC (fails a Chapter 1 walking leg when the PC is busy, old code too) |

**Walking in rooms on a busy PC:** inside a room the walk helper cannot correct itself, because the save holds the door outside. Over three runs, a different leg missed each time. `rooms-journey` now nudges straight toward the spot, then sweeps along the wall or furniture both ways until the prompt names it. That run passed 4/4.

`tests/smoke.cjs` still expects Linux Chromium at `/usr/bin/chromium` and does not run on this PC. This is unchanged and known.

**Gentler presentation (P2.6, 2026-11-26):** `town.cjs` check 19 and the new `gentle-journey.cjs` (4/4 on a quiet PC, screenshots in `test-artifacts/gentle-journey/`, not committed). All 8 Node check files pass. The first try put the shaker switch inside the standalone tune module, where the setting is out of reach. `chant.cjs` caught it, and the switch moved to the game's beat scheduler.

**Delano grape strike binder (P2.5 labor, draft, 2026-11-26):** covered by `town.cjs` check 18. `rooms-journey` reads it in a browser: 6/6 on the second run. The first run missed the press-room walk, before any changed code ran; that is the busy-PC flake.

## Not tested

A human playtest, a physical phone, a real screen reader.
