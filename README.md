# LITTLE MISCHIEF — LMI FOUNDATIONv11

Original, independent Phase 1 playable game, based on Jason's approved Mischiefville design: irreverent, funny, visually exploratory, never a combat game. It is a **vertical slice of the game**, not the full promised content. The Rosebud experiment was **not** imported or overwritten, because its source has not been provided. No GitHub repository has been linked, merged, or published.

## Run locally

Unzip the package and open `dist/index.html` in a desktop browser. If local-file restrictions interfere with saving progress, serve `dist/` from any static HTTP server, for example `python3 -m http.server 8080 -d dist` from this directory, then open the printed address. No dependencies, login, analytics, or network requests are required by the game itself. Your progress is stored locally in the browser.

## Scope

- Walkable, bigger 2.5D Mischiefville square with buildings, signs, gardens, bus shelter, residents, 360° rotatable follow camera, zoom, and original illustrated town art on the title screen.
- Interactive characters and stations: meet Jax; explore an interactive three-stop history mural about the 1961 Freedom Riders; practice de-escalation and safety in a three-scenario rehearsal; build a two-line original chant and tap its beat; design and print a poster; navigate the fictional Last Bus finale with a safe exit choice.
- A community poster appearing in the town, NPC banter, progress ledger, local save and reset, desktop keyboard and touch buttons, visual rhythm cues, and no required audio or countdown.
- Story and history are explicitly distinguished. The fictional bus-campaign characters and satirical mayor are not real people. No player violence, weapons, or arrest trophies. This is not legal advice.

## Three-phase development plan

**Phase 1 — working foundation (this build):** prove town exploration, camera, character-scale visuals, conversations, a first historical lesson, three tactile workshops, a safety-first decision, and a persistent town ledger. The current storyline is a short approximately 10-minute sample.

**Phase 2 — the living town:** expand walkable neighborhoods without rebuilding the basic interface; enter the Print Shop, Nest, café, library, newsroom, and council offices; add social characters with schedules and small daily side activities. Deepen gameplay in songwriting, printmaking, public records/journalism, organizing, and rehearsal. Add documented historical experiences from multiple movements (e.g. Alcatraz occupation, Wounded Knee, Freedom Riders, 504 Sit-in, labor and global nonviolent movements), each researched and reviewed for distinct context and truthfulness. Wounded Knee's armed conflict must not be falsely portrayed as nonviolent. Build an optional reduced-intensity presentation for younger players that never sanitizes history.

**Phase 3 — complete campaign and expansions:** long-term multi-district story arcs and community consequences, seasonal chapters, replayable workshops, more protest-history portals with properly licensed/public-domain materials and source notes, and deeper humor, NPC relationships, music and town reactions. Keep a modular scene registry so new modules are added without rewriting or breaking existing ones.

## Historical research and content notes

- U.S. National Park Service, *Freedom Riders National Monument: History & Culture*: https://www.nps.gov/frri/learn/historyculture.htm
- U.S. National Park Service, *Freedom Riders National Monument: Presidential Proclamation*: https://home.nps.gov/frri/learn/proclamation.htm

The 1961 story states that CORE-organized interracial Freedom Riders challenged segregation on interstate travel and its facilities. They endured racist violence and arrest and helped prompt federal enforcement. The history card gives context; the player's fictional bus route dispute is **not** presented as an equivalent experience. Later history chapters require their own research and rights review.

## Test status

- `node --check dist/world.js` and `node --check dist/game.js`: passed.
- `node tests/logic.cjs`: passed six non-browser mission/renderer checks, including all workshops, save-state transitions and safe final outcome.
- `node tests/smoke.cjs`: real Chromium test script written but **not executed successfully** here. Browser launch failed because this execution sandbox denies local Unix sockets; the remote desktop browser also could not connect to the locally served game. Desktop and phone visual QA, performance, collisions, and input feel are **unverified**. Jason's playtest and a developer's real-browser pass are required before any release.
- No GitHub link, merge, deployment, or publication was attempted.

## For continuing development

`world.js` is a dependency-free projection and world-render layer; `game.js` is quest and mini-game orchestration; `style.css` is the presentation layer. `tests/logic.cjs` is a Node VM smoke check; `tests/smoke.cjs` is an optional Playwright browser script. Keep history content and dialogue editable. Preserve the approved town scale, orbit camera, and irreverent tone during future revisions. Replace procedural geometry with approved original 3D assets when available. Never claim this local build is the Rosebud source. The title art in `dist/assets` was generated specifically for this game, not copied from the Rosebud prototype.

**LMI FOUNDATIONv11**

**This goes to Claude Code after Jason's playtest and authorization.**
