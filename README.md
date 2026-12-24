# LITTLE MISCHIEF

Original, independent Phase 1 playable game, based on Jason's approved Mischiefville design: irreverent, funny, visually exploratory, never a combat game. It is a **vertical slice of the game**, not the full promised content. The Rosebud experiment was **not** imported or overwritten, because its source has not been provided.

This README describes the current private candidate on branch `claude/little-mischief-dec10` (earlier: `claude/little-mischief-beta-dec8`, `repair/lmi-cloudv22-mural-noticeboard`). The accepted foundation it grew from is FOUNDATIONv11 (`main` at `17bcbd87cdea9e040eebc6bb6987e1a122c36527`); `SOURCE-CHECKPOINT.json` records that accepted archive's file hashes and is deliberately left unchanged. Nothing has been merged into `main`, deployed or published. `PROJECT-COORDINATION.md` is the record of current work, the improvement plan and its status.

## Run locally

Open `dist/index.html` in a desktop browser. If local-file restrictions interfere with saving progress, serve `dist/` from any static HTTP server, for example `python3 -m http.server 8080 -d dist` from this directory, then open the printed address. No dependencies, login, analytics, or network requests are required by the game itself.

After one visit to the website the game opens without a connection, on a very slow one (after 3 seconds) and while the website is busy (`dist/sw.js`; publish it beside `index.html`, without it the game runs as before). The website is always asked first, so a new version shows at the first visit; a half-published one never replaces the whole copy kept before. The story and its backups are not touched. On this computer's own address it starts only with `?offline-test`. Test: `node tests/offline-journey.cjs` (11 checks; December 24, 2026, Claude, claude-opus-5-6). Not checked: Safari, a real phone, the real website.

Progress is stored locally in the browser, under the `localStorage` key `little-mischief-foundation-v11`, with the same twelve fields as FOUNDATIONv11. The Town Ledger can download a backup file and restore one, which is how a story moves between browsers or devices. A browser treats the opened file and a served address as different places, so each has its own saved story.

Sound is off until the player turns it on, from the note button at the top right or from Jo's chant. All music is generated in code; there are no audio files.

## What has changed since FOUNDATIONv11

- The history mural can be finished (it crashed before), and its three stops are painted on the plaza: walking onto one shows its card.
- The notice board shows the slogan the player printed, in the ink they chose.
- Town Ledger backup and restore, with guards so a story is never silently overwritten: unreadable saves are kept, storage failures are reported, and a second tab changing the story stops the first from saving over it.
- A pointer at the screen edge leads to the next stop. The Poster Press, Jo's chant corner and the Nonviolence Academy exist in the town.
- The chant is a tap-along to Jo's pulse, with no fail state and no time limit; the numbered pads still work in order. An original tune gains a part with each chapter.
- Neighbors gather as the story moves on and wait at the bus stop with banner and signs; the timetable shows the last bus is still cancelled. Neighbors' lines and the mayor's billboard change by chapter (the new lines are drafts for Jason's review).

## Public beta candidate (LMI BETA1, 2026-12-08)

`dist/` is the full development build, Chapter 2 and all drafts included. `node tools/build-beta.cjs` writes `build/little-mischief-beta/`, the same files with `tools/beta-content.js` as `content.js`: Chapter 1 as approved in FOUNDATIONv11, plus the town, wayfinding, chant, tap-to-walk, backup and accessibility work, and none of the unapproved Chapter 2, draft lines or draft rehearsal. Nothing is removed from the source; each part is switched on by one flag after Jason approves it. The beta never saves over a story that reaches Chapter 2. Escape now closes panels. See `REVIEW-FOR-GPT.md` and `test-evidence/LMI-BETA1/`.

## Chapter 1 beta polish (LMI BETA2, 2026-12-11)

On branch `claude/little-mischief-dec10`. No story, history, title-art or save-format change; nothing waits on approval here.

- Behind a panel or the title screen the town is drawn once and held still, so phones are not redrawing a blurred scene every frame.
- The device's reduce-motion setting keeps the neighbors and the player still (followed live). Page animations stop instead of flickering under that setting.
- The story is saved the moment the page is hidden, with the usual save guards.
- Screen readers hear each new goal and what is nearby. The interact prompt is a keyboard button (Tab, then Enter or Space). Keyboard focus starts and stays on the title screen's button.
- `+` and `-` zoom the camera.
- On phones: notch and home-bar safe areas, pads that never select text, 40px top buttons, a tighter layout on short landscape screens, and a new panel opens at its top.
- Small print is at least 9px on phones and darkened to at least 4.5:1 contrast.

See `test-evidence/LMI-BETA2/`.

Each change and its test evidence is listed in `PROJECT-COORDINATION.md` and `test-evidence/`.

## Scope

- Walkable, bigger 2.5D Mischiefville square with buildings, signs, gardens, bus shelter, residents, 360° rotatable follow camera, zoom, and original illustrated town art on the title screen.
- Interactive characters and stations: meet Jax; explore an interactive three-stop history mural about the 1961 Freedom Riders; practice de-escalation and safety in a three-scenario rehearsal; build a two-line original chant and tap its beat; design and print a poster; navigate the fictional Last Bus finale with a safe exit choice.
- A community poster appearing in the town, NPC banter, progress ledger, local save and reset, desktop keyboard and touch buttons, visual rhythm cues, and no required audio or countdown.
- Story and history are explicitly distinguished. The fictional bus-campaign characters and satirical mayor are not real people. No player violence, weapons, or arrest trophies. This is not legal advice.
- A fictional, educational law library (federal, state, county) and advocate worksheet link to official pages only; the game never contacts any office, sends nothing, and none of it is legal advice. Arrest appears only as a chosen cost that is never scored or rewarded. All of this wording is DRAFT, held for Jason's audio review.

## Three-phase development plan

**Phase 1 — working foundation (this build):** prove town exploration, camera, character-scale visuals, conversations, a first historical lesson, three tactile workshops, a safety-first decision, and a persistent town ledger. The current storyline is a short approximately 10-minute sample.

**Phase 2 — the living town:** expand walkable neighborhoods without rebuilding the basic interface; enter the Print Shop, Nest, café, library, newsroom, and council offices; add social characters with schedules and small daily side activities. Deepen gameplay in songwriting, printmaking, public records/journalism, organizing, and rehearsal. Add documented historical experiences from multiple movements (e.g. Alcatraz occupation, Wounded Knee, Freedom Riders, 504 Sit-in, labor and global nonviolent movements), each researched and reviewed for distinct context and truthfulness. Wounded Knee's armed conflict must not be falsely portrayed as nonviolent. Build an optional reduced-intensity presentation for younger players that never sanitizes history.

**Phase 3 — complete campaign and expansions:** long-term multi-district story arcs and community consequences, seasonal chapters, replayable workshops, more protest-history portals with properly licensed/public-domain materials and source notes, and deeper humor, NPC relationships, music and town reactions. Keep a modular scene registry so new modules are added without rewriting or breaking existing ones.

## Historical research and content notes

- U.S. National Park Service, *Freedom Riders National Monument: History & Culture*: https://www.nps.gov/frri/learn/historyculture.htm
- U.S. National Park Service, *Freedom Riders National Monument: Presidential Proclamation*: https://home.nps.gov/frri/learn/proclamation.htm

The 1961 story states that CORE-organized interracial Freedom Riders challenged segregation on interstate travel and its facilities. They endured racist violence and arrest and helped prompt federal enforcement. The history card gives context; the player's fictional bus route dispute is **not** presented as an equivalent experience. Later history chapters require their own research and rights review.

## Tests

The Node checks need only Node. The browser checks use Playwright with Chromium; each starts its own local server and a fresh, disposable browser profile, and none of them writes save data directly except where marked.

| Command | What it covers |
|---|---|
| `node --check dist/world.js`, `node --check dist/game.js` and `node --check dist/legality.js` | Syntax. |
| `node tests/logic.cjs` | The original six mission checks (fixtures). |
| `node tests/regression.cjs` | The mural crash and notice-board slogan (fixtures). |
| `node tests/backup.cjs` | Backup validation, restore, storage failures, second-tab conflict (fixtures). |
| `node tests/ink.cjs` | The chosen ink on the notice board (fixtures). |
| `node tests/wayfinding.cjs` | The pointer, town objects, prompts, sound button (fixtures). |
| `node tests/chant.cjs` | The tap-along chant and the tune, with a simulated clock and audio (fixtures). |
| `node tests/campaign.cjs` | Both chapters from a fresh story to step 14, wrong answers, backup round trip, replay; with and without the content file (fixtures). |
| `node tests/polish.cjs` | Beta polish: the still town behind panels, reduced motion, save on hide, screen-reader cues, keyboard prompt and zoom, phone CSS and contrast (fixtures). |
| `node tests/run-node.cjs` | Every Node check above, plus a syntax check; exits with an error if any fails. |
| `node tests/beta.cjs` | The beta content switch, the end-of-test panel, and Chapter 2 stories kept safe (fixtures). |
| `node tests/town.cjs` | Neighbors by chapter, posters, banner, billboard, mural cards, chapter lines (fixtures). |
| `node tests/legality.cjs` | Section J legality scoring: classification table, session score, warning threshold, Town Hearing scene, session-only guarantee (fixtures). All wording DRAFT, held for Jason's audio review. Expanded under directive J: federal/state/county law library with official sources, advocate worksheet with a 50-state drop-down, per-action jurisdiction ledger, arrest-as-chosen-cost process, become-the-problem scenario, and hearing-guard return-shape hardening (fixtures). |
| `SLOGAN=0\|1\|2 node tests/journey.cjs` | The whole story with real controls, then reload and restart. |
| `node tests/backup-journey.cjs` | A real downloaded backup restored through the file picker in a fresh profile. |
| `node tests/ink-journey.cjs` | Each ink, chosen in the poster panel, on the board. |
| `node tests/wayfinding-journey.cjs` | A player who steers only by what is on screen finds every stop. |
| `node tests/chant-journey.cjs` | The chant by mouse, Space and touch; sound measured. |
| `node tests/town-journey.cjs` | The mural stops and the crowd at the bus stop, with real controls. |
| `node tests/chapter2-journey.cjs` | Chapter 2 · Public Comment, from Jax's news to the first pilot bus, with real panels and one wrong answer per puzzle. |
| `node tests/chapter3-journey.cjs` | Chapter 3 · Ninety Days (draft), from Jax's news to Route 7, with real panels and the wrong answers; a format 3 backup. |
| `node tests/cabinet-journey.cjs` | The records cabinet in City Hall's offices: four questions, a reason for a wrong record; nothing saved. |
| `node tests/roster-journey.cjs` | The volunteer roster in The Nest: four meeting jobs filled from what neighbors said, with a reason for a wrong pick; nothing saved. |
| `node tests/proof-journey.cjs` | The proof table in the press room: a meeting flyer laid out with a reason for a weak choice, proofed in the poster's slogan and ink; nothing saved. |
| `node tests/arrange-journey.cjs` | Call-and-response practice at the Chant Forge with sound on: four bars, feedback on a wrong bar, sung bar by bar; nothing saved. |
| `node tests/callin-journey.cjs` | The call-in phones at Radio Mischief: three listener claims checked against Ari's tally, another round offered; nothing saved. |
| `node tests/hillside-journey.cjs` | After the Chapter 3 finale: ride Route 7 to Hillside, talk to the owl, ride back; the story and a reload are unchanged. |
| `node tests/gentle-journey.cjs` | Gentler presentation: the switch, the heads-up before a history binder, the binder word for word, the music, and a reload; the save is untouched. |
| `node tests/rooms-journey.cjs` | The press room, The Stacks, The Nest and City Hall by keyboard (a reprint, a re-read mural, a practice run, the agenda), then a planter watered; none moves the story. |
| `node tests/smoke.cjs` | The original FOUNDATIONv11 script, unchanged. It injects saves and expects a server on port 8715 and Chromium at `/usr/bin/chromium`. |

Results for each commit are in `test-evidence/`. All of it is automation: there has been no human playtest yet, no physical phone or Safari test, and nobody has listened to the music. Fun, feel, tone and how the music sounds are Jason's judgment.

### FOUNDATIONv11 test status, as originally recorded

- `node --check dist/world.js` and `node --check dist/game.js`: passed.
- `node tests/logic.cjs`: passed six non-browser mission/renderer checks, including all workshops, save-state transitions and safe final outcome.
- `node tests/smoke.cjs`: real Chromium test script written but **not executed successfully** here. Browser launch failed because this execution sandbox denies local Unix sockets; the remote desktop browser also could not connect to the locally served game. Desktop and phone visual QA, performance, collisions, and input feel are **unverified**. Jason's playtest and a developer's real-browser pass are required before any release.
- No GitHub link, merge, deployment, or publication was attempted.

Later runs found that `smoke.cjs` fails on FOUNDATIONv11 itself, at its first staged step, because the game overwrote the script's injected save on reload. On the current candidate the unchanged script passes, because the new save guard keeps the injected save. That is injected-save evidence, not real-controls evidence.

## For continuing development

`world.js` is a dependency-free projection and world-render layer; `game.js` is quest and mini-game orchestration; `style.css` is the presentation layer. At the top of `game.js`, `MischiefTune` holds the tune and beat arithmetic and `MischiefSave` the save format, validation and backup file; neither touches the page, so tests call them directly. Characters' and places' lines are in the `TALK` table in `game.js`, and the three history cards in `HISTORY_CARDS`. Keep history content and dialogue editable. Preserve the approved town scale, orbit camera, and irreverent tone during future revisions. Replace procedural geometry with approved original 3D assets when available. Never claim this local build is the Rosebud source. The title art in `dist/assets` was generated specifically for this game, not copied from the Rosebud prototype.
