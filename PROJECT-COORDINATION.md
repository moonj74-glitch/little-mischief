# Little Mischief

Private development repository for Little Mischief.

This setup preserves the accepted source snapshot and connects its own GPT Work, Claude Code and Vibe Code chats. Player save files are excluded.

GPT maintains scope and continuity. Claude Code builds one authorized playable outcome at a time. Vibe independently checks the pinned source commit. Preserve the accepted design, tests already credited, original builds and saves, and current project holds. Report source commit, build identity, actual checks, open gaps and one next step separately. Put the complete prompt or working download locator at the bottom, followed by the project code and revision and “This goes to [exact recipient].”

Repository and chat setup does not start game changes, deployment, public release, purchases or paid overflow.

## Linked development chats — verified setup 2026-11-11

- GPT Work: https://chatgpt.com/c/6af323f9-d3d0-83e8-b6bb-f292014d815b
- Claude Code: https://claude.ai/code/session_01HCfh3v3GaJMSLmWBkc9mmW
- Vibe Code: https://chat.mistral.ai/code/01a1b2d2-6274-7558-92ea-ff2017b9c6c0/01a1cade-768a-756c-8f95-dcd4e604b437
- Accepted source pin (FOUNDATIONv11): `main` at `17bcbd87cdea9e040eebc6bb6987e1a122c36527`. Current candidate: see “Current work” below.
- Playable entry: `dist/index.html`.
- Next at setup time (now superseded): GPT scopes the known mural click-handler repair and notice-board slogan correction before another player-control journey. Both repairs have since been authorized, built and reviewed; the mural no longer blocks the journey. See “Current work” below.

Installed VG WORKFLOWv2: GPT owns scope and continuity; Claude builds one authorized player outcome; Vibe reviews an exact pinned commit independently. Preserve source, originals and saves. Separate source hashes, unit/browser/security tests, physical devices and human playtests. Keep playable and deployed versions distinct. At the bottom provide the full transfer or exact download locator, project revision and “This goes to [exact recipient].” If nothing transfers say “Nothing to copy or download” and the next action. This setup starts no game changes, merge, deployment, wider sharing or spending. Individual-game reports stay with the owner and Master Games, not HUB.

## Current work — updated 2026-11-15 (improvement plan, steps 1, 2, 3, 5, 6, 7 and the README)

Candidate branch: `repair/lmi-cloudv22-mural-noticeboard`. Private, not merged, not deployed. Playable entry: `dist/index.html` on that branch. `main` stays at `303dc91a9bd49dcddd58d489586d932b7900c77e`.

| Work | Commit | Status |
|---|---|---|
| Mural finish crash and notice-board slogan repairs (LMI CLOUDv22) | `bb1cb19b9aa026419b6ebe4812ab0faa2ba00a2b` | Done. Claude Code: real-controls browser journey 12/12 for each of the three slogans, with reload and restart (automation). Vibe: independent review of the code and Node tests, no browser. Evidence: `test-evidence/LMI-CLOUDv22/`. |
| Portable backup and restore, with save guards (LMI CLOUDv26) | `ca77484cc42bc5b8e6f1f61311508404d482f224` | Done. Built and tested by Claude Code (automation only) and passed independent review. Evidence: `test-evidence/LMI-CLOUDv26/`. |
| Notice board writing uses the chosen ink (LMI CLOUDv29) | `cfd5f5dbe2cd3e92c7a6f434b64b79b9378c5917` | Done. Built and tested by Claude Code (automation only). Evidence: `test-evidence/LMI-CLOUDv29/`. |
| Improvement plan step 1: find your way around town | `568fb4a19e21abc3d748f5a791e0994725eae87e` | Built and tested by Claude Code (automation only). No save field, format or key changed. Evidence: `test-evidence/LMI-STEP1/`. Awaiting Jason's playtest. |
| Improvement plan step 2: the tap-along chant and the town's tune | `3b4641354bf128da274dc268214fdd223360ab76` (main change in `2f4c388`). Results are in `test-evidence/LMI-STEP2/README.md`. | Built and tested by Claude Code (automation only). Sound stays off until the player turns it on. No save field, format or key changed. How it sounds and feels is Jason's judgment at playtest. |
| Improvement plan steps 3 and 5: the story shows in the town; lines change by chapter | `7b2d1f0a54db2835e5f704abe2b8489c162c2047`. Results are in `test-evidence/LMI-STEP3/README.md`. | Built and tested by Claude Code (automation only). No save field, format or key changed. The new dialogue lines are drafts for Jason's review (see below). |
| Improvement plan steps 6 and 7: a fuller-looking town; tap or click to walk | `d3a6a989c338e48f308f5476a0627426feb30977`. Results are in `test-evidence/LMI-STEP3/README.md`. | Built and tested by Claude Code (automation only). Touch tested only in desktop Chromium emulation; a real iPhone test is still Jason's. |
| Public beta candidate with a content switch; full campaign tests (LMI BETA1, 2026-12-08) | branch `claude/little-mischief-beta-dec8` | Built and tested by Claude Code (automation only, Node; no browser available). Beta = Chapter 1 as approved, without Chapter 2, draft lines or draft rehearsal. Evidence: `test-evidence/LMI-BETA1/`. Review: `REVIEW-FOR-GPT.md`. Awaiting browser journeys, Jason's content review and playtest. |
| Chapter 1 beta polish: still town behind panels, reduced motion, save on hide, screen-reader cues, keyboard prompt and zoom, phone safe areas, contrast (LMI BETA2, 2026-12-11) | branch `claude/little-mischief-dec10`; game code tested at `d5c4d2e` | Built and tested by Claude Code (automation only, Node; no browser available). 83 Node checks pass (`node tests/run-node.cjs`). No story, history, title-art or save-format change. Evidence: `test-evidence/LMI-BETA2/`. Awaiting browser journeys, a real phone and screen reader, and Jason's playtest. |

Save contract: one story per browser in `localStorage` key `little-mischief-foundation-v11`, with the same twelve fields as FOUNDATIONv11 (`step`, `poster`, `rally`, `chant`, `slogan`, `palette`, `training`, `history`, `crowd`, `x`, `z`, `started`). Older saves that leave optional fields out still load. A backup file is that story inside a small envelope: `game: "little-mischief"`, `kind: "story-backup"`, `format: 1` (steps 0–6), `2` (to step 14) or `3` (to step 21). The backup format number is separate from source and handoff versions.

Tests on the branch:

- `node tests/logic.cjs` and `node tests/regression.cjs`: Node, fixtures.
- `node tests/backup.cjs`: Node, fixtures. Validation, refused files, legacy save shapes, storage failures, second-tab conflict.
- `node tests/ink.cjs`: Node, fixtures. Each ink on the board, restart, backup, older saves, unknown ink values.
- `node tests/wayfinding.cjs`: Node, fixtures. The pointer to the next stop, the new town objects, prompts, fonts, the sound button.
- `node tests/chant.cjs`: Node, fixtures. The beat window, timed and untimed play, no fail state, sound only after consent, the tune's parts by chapter.
- `node tests/town.cjs`: Node, fixtures. Where neighbors stand by chapter, posters, banner, timetable, billboard, mural stop cards, chapter lines.
- `node tests/tapwalk.cjs`: Node, fixtures. Tap or click to walk: the picked ground point, walking and stopping, drags, talking, cancelling.
- `node tests/polish.cjs` (2026-12-11): Node, fixtures. Beta polish (see LMI BETA2). `node tests/run-node.cjs` runs every Node check and fails if any fails.
- `node tests/journey.cjs` (`SLOGAN=0|1|2`): real browser, real controls, no save injection.
- `node tests/backup-journey.cjs`: real browser, real controls, real downloaded file restored through the file picker in a fresh profile.
- `node tests/ink-journey.cjs`: real browser, real controls. Each ink chosen in the poster panel and checked on the board in town, after returning, reload, restart and backup restore.
- `node tests/wayfinding-journey.cjs`: real browser. A player who steers only by the on-screen pointer and marker finds all six stops; a phone-sized leg uses the touch buttons.
- `node tests/chant-journey.cjs`: real browser. The chant played by mouse, Space key and touch against the visible pulse; sound measured as silent until turned on, audible after, silent when muted.
- `node tests/town-journey.cjs`: real browser. Walking the painted mural stops; the crowd at the bus stop after the ending, talked to with real controls.
- `node tests/tapwalk-journey.cjs`: real browser. Tapping (touch-emulated phone size) and clicking (desktop) the ground to walk to Jax, then tapping Jax.
- `node tests/smoke.cjs`: original script, unchanged. It injects saves and hardcodes `/usr/bin/chromium`. See the LMI CLOUDv26 and LMI CLOUDv29 evidence for its current result and why it differs from the result recorded on the pin.

Open items and holds:

- No merge, deployment, publication, purchases or paid overflow are authorized.
- No human playtest yet. No physical phone or Safari test yet. Touch results so far are desktop Chromium emulation only.
- `SOURCE-CHECKPOINT.json` still records the accepted FOUNDATIONv11 archive, on purpose. `README.md` was brought up to date on 2026-11-15 (plan step 8, documentation part).
- Handoff: on 2026-11-16 Jason moved development from the Claude Code cloud session to a programming chat on his own computer. `HANDOFF.md` (LMI CLOUDv34) is the starting point for that chat.
- Next: Jason's playtest of everything above, including a read of the draft lines and a try of tap-to-walk on his own phone. Step 4 waits for Jason's content review.

## Improvement plan — approved by Jason on 2026-11-13 ("Go")

Claude Code reviewed the game as a player and proposed this order. Jason approved starting with step 1, then step 2, on the existing private branch with no merge and no deployment. Phase 2 (new neighborhoods, interiors, more history chapters) waits until these land.

| Step | Player outcome | Status |
|---|---|---|
| 1 | You can always see where to go, and the places the story names exist in the town. | Built. See the table above. |
| 2 | The chant is a real rhythm moment with an original tune. No fail state, no countdown, works with sound off. | Built. See the table above. |
| 3 | The story happens in the town: walk the mural's stops, neighbors gather, posters go up, the finale is staged at the bus stop. | Built 2026-11-15 while ChatGPT was unavailable, at Jason's request to use the remaining usage. No bus arrives: the ending says the bus is not saved yet. |
| 4 | The rehearsal is a scene with tempting options and visible consequences. Content needs Jason's review. | Not started. |
| 5 | Neighbors have lines that change by chapter; the mayor's billboard changes too. | Built 2026-11-15. Lines are drafts. |
| 6 | The town looks closer to the title art, in the current renderer. | First pass built 2026-11-15: street lamps with flower baskets, planters, four more trees, soft ground shadows under buildings. All scenery; nothing blocks walking. |
| 7 | Phone controls: thumb-stick or tap-to-walk. Needs a real iPhone test from Jason. | Tap-to-walk built 2026-11-15 (also click-to-walk on desktop). The arrow buttons and keys still work and take over. Real iPhone test outstanding. |
| 8 | Story text separated from code; README brought up to date. | README done 2026-11-15. Lines and history cards are now in two tables in `game.js` (`TALK`, `HISTORY_CARDS`); moving all story text into its own file is not started. |

Limits that apply to every step: fun, tone and how music sounds are Jason's judgment. New history content needs sourced research and Jason's approval before it is added. Results so far are automation only.

## Draft lines for Jason's review (added 2026-11-15)

All new lines live in the `TALK` table in `dist/game.js`. The original first line for every character is kept for the start of the story. New lines are original comedy for the fictional town: no real people, no history claims, no new story events. Jason may rewrite or cut any of them; changing a line needs no other change.

- Jax: three new lines (after the rehearsal, at the bus stop, after the ending).
- Jo, Pip, Ari, Em: three new lines each (after the chant, at the bus stop, after the ending).
- Ms. Dot: two new lines (after the poster, after the ending).
- Mayor's billboard: four new quotes and three new sign slogans (BUSES ARE A FAD!, CHANTING IS NOISE!, POSTERS ARE CLUTTER!). ORDER IS GREAT! and UNAUTHORIZED FUN! are unchanged.
- Places: the history mural now says its stops are painted on the plaza; the bus stop has one line for after the ending.
- New town signs: LAST BUS / CANCELLED at the shelter, which stays cancelled after the ending.

## Chapter 2 drafts for Jason's review (added 2026-11-21)

Built under Jason's 2026-11-21 instruction to build the planned levels and features (plan from GPT, LMI CLOUDv37; review from Vibe, LMI CLOUDv38). Everything below is in `dist/game.js` and is a draft. Jason may rewrite or cut any of it.

- **History (needs approval):** `BOYCOTT_CARDS`, three cards on the 1955–56 Montgomery Bus Boycott, and the panel notes with the NPS sources. Vibe checked the facts as accurate; GPT asked that the Women's Political Council, the carpool harassment and the separate court rulings all appear, and they do.
- **Safety teaching (needs approval):** `training`, plan step 4. Each of the three situations has one right answer and two tempting wrong ones, each with what happens to the crew of six.
- **Story:** `chapterTwo`, `RIDERS`/`DRIVERS` (ride board), `STORIES` (Em, Pip and Ms. Dot, shared with permission), `POINTS` and `INTERRUPTS` (public comment), the vote and the pilot-bus panel, and the Chapter 2 ledger entries.
- **Lines:** new `TALK` entries for steps 7–14 for every neighbor, the bus stop, the ride board, City Hall and the second mural; billboard slogans MEETINGS ARE OVERRATED! and I ♥ BUSES (ALWAYS)!; town signs PUBLIC COMMENT, PILOT BUS APPROVED, EVENING BUS / PILOT 7:15, RIDE BOARD, BUS BOYCOTT 1955–56.
- **Kept on purpose, Jason's call:** the "Mayor Blusterbore" option, which the game turns down as a cheap shot.
- **Not built from GPT's plan:** departure times and access needs on the ride board, drag-and-drop matching, extra saved fields for half-finished puzzles, a fixed-lighting setting.

## Chapter 3 drafts for Jason's review (added 2026-11-23)

Built on the local branch `local/lmi-roadmap-build` (from `fb11244`), under Jason's 2026-11-23 instruction, passed on by his portfolio coordinator, to build the roadmap top to bottom. The roadmap named no chapter after Public Comment and no ending, so **Chapter 3 · Ninety Days** is Claude Code's proposal to finish the bus story. See `ROADMAP-INVENTORY.md` and `test-evidence/LMI-CH3/README.md`. Everything is a draft in `dist/game.js`; Jason may rewrite, cut or replace any of it.

- **Story:** `chapterThree`, `CHARTS` (the honest chart), `FACTS` (Radio Mischief), `RECORDS` (the records desk), `ASKS` and `COSIGNERS` (the café letter), `REPORT` and the winter question (the final vote), and `routeSeven` (the finale).
- **New characters (fictional):** Lou, the radio host; the City Hall clerk; Rosa, who runs Sunny Side Café.
- **No new history content.** The transit budget, the evening service reserve and the regional grant are fictional.
- **Lines:** new `TALK` entries for steps 15–21; places `radio`, `records`, `cafe`; billboard ROUTE 7 WAS MY IDEA!; signs ROUTE 7 · NIGHTLY and ROUTE 7 / APPROVED.
- **Save:** same twelve fields and key; steps 0–21; backups past step 14 are format 3.
- **Not touched:** the "Mayor Blusterbore" option (still Jason's call).

## Interiors (Phase 2, P2.2), added 2026-11-23

Six places can now be walked into: the door goes in, a dollhouse-style room, and the door mat goes back out. Radio Mischief and Sunny Side Café (2026-11-23) hold Chapter 3 scenes. Ink & Trouble's press room, The Stacks' reading room, The Nest and City Hall's council offices (2026-11-24) are workshops and places to explore, and none of them moves the story.

- **Press room:** reprint the poster in another slogan and ink; the notice board follows. Sol runs the press.
- **The Stacks:** Ines the librarian; the history shelf re-reads any mural already reached. It adds no history text.
- **The Nest:** the practice mats replay the rehearsal; the planning wall is the ledger.
- **City Hall:** the clerk; the council agenda and the mayor's draft letters change with the story (the fountain is tabled eleven times).
- **Chant Forge:** after the first chant, it is a workshop for a new one.

**Drafts for Jason:** every `TALK` line for Lou, Rosa, Sol, Ines, the clerk, the agenda, the mayor's desk and the rooms, and the room furnishings. **Save:** unchanged. Inside a room, the save records the spot outside the door.

**Side activity (P2.3):** the eight planters on the square can be watered, one by one (E or tap: WATER). A counter shows in the toast, and watering all eight gets a thank-you from the bees. It is session only and adds no save field. **Draft lines.**

**Schedules (P2.3):** after chapter 1, Pip, Ari and Em spend six minutes of play on the square and then three on errands: Pip at homework club by The Stacks, Ari by the café, Em outside Radio Mischief. Each has an errand line, and the toast announces when they go and come back. Whoever the story needs at that moment stays put. The cycle runs on the session clock, so the save is unchanged. **Draft lines.**

**History portal draft (P2.5): the 504 Sit-in, 1977.** A third binder on The Stacks' shelf, readable once Chapter 2 is over. It has three stops: the law on paper, the occupation at 50 UN Plaza, and the signing on April 28, 1977. A note covers the hardships. It is not a story step and does not change the save. **History content: approval held.**

- Facts are checked against two NPS pages, both linked in the panel: "504 Protest: Disability, Community, and Civil Rights" and "The Disability Rights Movement".
- The NPS pages disagree on the length (26 days, "over 20 days", until April 28), so the card says "more than three weeks".
- Brad Lomax and the mayor's mattresses are left out: neither is in these pages.

**History portal draft (P2.5): the occupation of Alcatraz, 1969–71.** A fourth binder on the same shelf, after Chapter 2. It has three stops: the November 20, 1969 landing, the demands, and the June 1971 removal and its aftermath. **History content: approval held.**

- Checked against two NPS pages, both linked: "We Hold the Rock" (Alcatraz Island) and "Alcatraz Occupation" (Golden Gate NRA).
- The pages never call the occupation nonviolent, so neither does the binder. The note says plainly that not all of it was peaceful: the fire, each side's blame, and the death of Richard Oakes's stepdaughter Yvonne. `town.cjs` asserts the word "nonviolent" never appears in it.
- The removal date differs between pages (June 10 or 11), so the card says June 1971.
- LaNada Means, John Trudell and the "$24 in glass beads" proclamation are left out: none of them is in these pages.

**Scene registry (P3.6):** the story's scenes are one table, `BEATS` in `dist/game.js`: places, step, scene. A new chapter adds rows there and goals in `townGoal()` in `dist/world.js`; `tests/town.cjs` fails if any step's goal does not open a scene.

**History portal draft (P2.5, labor): the Delano grape strike, 1965–66.** A fifth binder on the same shelf, after Chapter 2. It has three stops: the Filipino farmworkers' walkout on September 8, 1965; the second union joining, and the first boycott; the 300-mile march to Sacramento in 1966.

- **Default taken:** Jason had not picked a labor movement, so this one was chosen because two NPS pages cover it.
- **Sources:** checked against two NPS pages, both linked: "Workers United: The Delano Grape Strike and Boycott" and "The Road to Sacramento".
- **Facts kept to the pages:** the pages never call the strike nonviolent, so the binder doesn't. They do not cover the 1970 contracts, so the binder stops at 1966.
- **Left out** because these pages do not state them: Dolores Huerta's and Philip Vera Cruz's roles, the merger of the two unions, and the nationwide grape boycott's size.
- **The hardship note:** firings, evictions from company housing, replacement workers, and a first harvest lost.

## Gentler presentation (P2.6), added 2026-11-26

An optional setting in the controls panel (the **?** button), off by default. It changes how things are shown, never what history says.

- **Before real history:** every mural and binder (Freedom Riders, Montgomery, the 504 Sit-in, Alcatraz) opens with a heads-up. The player can read it now or come back later. After that comes the same panel, word for word. `tests/town.cjs` checks that the panel matches the normal one exactly.
- **Sound and motion:** the music is softer and drops the crowd shaker; panel animations are off.
- **Chapter 1 finale:** a calm note before the choice ("Take your time. Your crew is safe for now…"). This is fiction, not history.
- **Storage:** its own key, `little-mischief-gentle`, apart from the save. The save format is unchanged.
- **Drafts for Jason:** the heads-up text, the finale note and the setting's name and description.
- **Default taken:** the painted history stops on the plaza show their card with no heads-up, because they are short and the player walks onto them on purpose.

## Hillside (P2.1), added 2026-12-04

The first neighborhood past the square, at the other end of Route 7.

- **Getting there:** after the Chapter 3 finale (step 21), a Route 7 stop appears beside the bus at the bus stop (`E • RIDE`).
- **What it is:** an open-air area built from the room system: low fences, an evening sky. It holds the evening clinic, Nurse Bea, Em's owl from her Chapter 2 story, a lookout bench, and the Route 7 shelter, which rides back to the square.
- **Story and save:** it adds no story step and no save field. While there, the save holds the stop on the square, so a reload starts on the square.
- **Drafts for Jason:** the lines for Route 7, Nurse Bea, the clinic, the owl and the bench, and the furnishings.
- **Checks:** `tests/town.cjs` (Hillside check) and `tests/hillside-journey.cjs`.

## Call-in phones at Radio Mischief (P2.4), added 2026-12-04

A replayable evidence check, opened after the radio segment airs (step 17). The phones are a new spot in the studio, so the mic's existing lines stay as they are.

- **How it plays:** Lou takes three listener calls a round. The player checks each claim against Ari's existing tally (38, 49, 57, 68; 212 in all) and the script's source rules: it checks out, the tally says otherwise, or it can't be checked.
- **Mistakes:** a wrong pick explains why and lets the player choose again. The round ends with a first-try count and an offer of the next three calls (seven in all, in rotation).
- **Story and save:** it adds no story step and no save field.
- **Drafts for Jason:** the seven calls and their explanations, Lou's closing line, and the phones' quiet-time line.
- **Checks:** `tests/town.cjs` (call-in check) and `tests/callin-journey.cjs`.

## Call-and-response practice at the Chant Forge (P2.4 songwriting), added 2026-12-04

Once the chant exists (step 4 on), the forge's first page offers **Practice call and response**, beside the existing remake.

- **Building the arrangement:** the player builds four bars from their own two chant lines: Jo calls a line, and the neighbors answer it.
- **Feedback for a bar that breaks call and response:**
  - an answer with no call before it;
  - two calls in a row;
  - an answer that doesn't echo the line Jo called.
- **Hearing it:** the player taps through the bars one at a time, using the existing lead and crowd voices on the tune's call notes. Jo then names the shape: the classic order, second line first, or one line twice.
- **Story and save:** it never changes the chant, the story or the save.
- **Drafts for Jason:** the feedback lines and Jo's three closing lines.
- **Checks:** `tests/town.cjs` (call-and-response check) and `tests/arrange-journey.cjs`.

## The proof table in the press room (P2.4 printmaking), added 2026-12-04

A new spot in Ink & Trouble's press room, open once the first poster is up (step 5 on). Before that it only explains itself.

- **How it plays:** Sol asks for a flyer for Tuesday's council meeting. The player picks its three parts one at a time:
  - the headline, where the poster's own slogan is the right one;
  - the details: the day, the time and the place;
  - who made it.
- **Feedback:** each weak choice says why it is weak: instructions instead of a message, vague words, "soon", "everyone must attend", or pretending to be the mayor or leaving the flyer unsigned.
- **The proof:** it comes out in the poster's ink, and the player can pull another.
- **Story and save:** nothing is saved, and the poster and story are unchanged.
- **Drafts for Jason:** the options, the reasons and Sol's lines.
- **Checks:** `tests/town.cjs` (proof table check) and `tests/proof-journey.cjs`.

## The volunteer roster in The Nest (P2.4 organizing), added 2026-12-04

A new spot in The Nest, beside a roster board. It opens once Chapter 1 is over (step 6 on); before that it is a blank clipboard.

- **How it plays:** four meeting jobs (chairs at six, rides, sign-in, the kids' corner) and four neighbors (Jax, Em, Ari, Pip), each saying what they can and can't do. Each job states its need, and the need fits exactly one of them.
- **Feedback:** a wrong pick quotes the neighbor and names the job's need.
- **Replay:** the finished roster can be started fresh.
- **Story and save:** it saves nothing and moves no story.
- **Drafts for Jason:** the four neighbors' lines, the jobs and Jax's closing line.
- **Checks:** `tests/town.cjs` (roster check) and `tests/roster-journey.cjs`.

## The records cabinet in City Hall's offices (P2.4 public records), added 2026-12-04

A new spot by the PUBLIC RECORDS cabinet in City Hall's offices, open after the records desk scene (step 18 on). Before that, it only explains itself.

- **How it plays:** four questions about the fictional town (riders, who voted for the cut, the fountain, the grant). For each, the player picks the one record that answers it.
- **Feedback:** each wrong record says why: the wrong record, far too broad, or a rumor rather than a record.
- **Replay:** it can be started again with "Ask four more".
- **Story and save:** it saves nothing, adds no history, and leaves the story where it was.
- **Drafts for Jason:** the questions, the records and the clerk's lines.
- **Checks:** `tests/town.cjs` (records cabinet check) and `tests/cabinet-journey.cjs`.
- **Not built:** deeper rehearsal (P2.4), because the rehearsal content is held for Jason.

## Town reactions (P3.5), added 2026-12-05

After Chapter 1 (step 6 on), four neighbors add a short note when you talk to them. Each note reacts to a choice the save already holds:

- **Ms. Dot:** your poster's slogan and ink.
- **Jo:** hums the first line of your chant.
- **Ari:** wears a pin with your slogan.
- **Jax:** remembers how the crew handled the Chapter 1 finale (care or regroup).

**Story and save:** nothing new is saved and the story doesn't move. Saved text is escaped.

**Drafts for Jason:** all six notes.

**Pronouns:** the game never says which pronouns Jo or Ari use, so the notes avoid pronouns for them.

**Not built:** relationships that grow from what you do would need a new save field. That is Jason's decision.

**Check:** `tests/town.cjs` (town reactions check).

## Section J expansion (directive J: laws, worksheet, ledger, chosen cost, problem scenario), added 2026-12-19

Built on branch `local/lmi-roadmap-build` on top of `43ae807` ("Section J: fail closed when legality module is unavailable"). Additive only; the original legality table, scoring, warning, hearing scene and recorder keep their exact behavior. Local only, not pushed.

- **The law library (item 1):** `lawsPanel()` in `dist/legality.js` — eight entries across explicit federal / state / county levels, each linking the official compilation where all of that level's laws are published (National Archives Bill of Rights transcript, uscode.house.gov, constitution.congress.gov, federalregister.gov, state legislatures via USA.gov, county codes and clerks). No legal claims invented; summaries state only well-established general facts or say rules vary.
- **The advocate worksheet (item 2):** `advocatePanel()` — find-the-applicable-law steps, organizing, getting a permit, and clerk pushback escalation (ask again with a neighbor, mayor, governor, then the DOJ Civil Rights Division and FBI tips portal for discrimination). A 50-state drop-down (`#advocate-state`) links each state's official legislature page; changing it rewrites the official-links region through the recorder's change listener. Links open official pages only; the game never contacts any office.
- **The legality ledger per action (item 3):** a `JURISDICTION` map gives every one of the 35 table actions a federal/state/county level (educational framing, DRAFT); `ledger()` and `jurisdictionOf()` expose it, and the Town Hearing now marks every row with its level.
- **Arrest as a chosen cost (item 4):** `arrestPanel()` — a six-step fictional process (choice, warning, arrest, booking, hearing, release). Choosing it records only in a session-only chosen-costs log that the Town Hearing shows under "never scored, never rewarded"; scoring is untouched, nothing unlocks, no violence is rewarded.
- **The become-the-problem scenario (item 5):** `problemPanel()` — offered by the Town Hearing exactly at the warning threshold; carries the existing warning verbatim and the way back to the message.
- **Hearing-guard hardening (included):** `dist/game.js` now also validates the hearing panel's return shape (`eyebrow`/`title`/`html` must be strings) before opening; the five new handlers (`laws`, `advocate`, `arrest-cost`, `cost:arrest`, `problem`) fail closed the same way. Regression tests prove malformed returns no longer throw while the present-API route still opens the panel.
- **Entry points:** four new buttons in the Town Ledger panel (LAW LIBRARY, ADVOCATE WORKSHEET, THE CHOSEN COST, plus the existing TOWN HEARING), all under the DRAFT marker comment.
- **Drafts for Jason:** every new player-facing string (25 wording constants, 8 law rows, 50 state rows, 6 process steps, 4 worksheet steps, 3 escalation links, 3 problem paragraphs, 1 cost note, 3 ledger button labels) carries the DRAFT marker; the 50 state legislature URLs are from memory, unverified, and must be checked before any release.
- **Checks:** `node tests/legality.cjs` — 18 checks (9 baseline + 9 new). Full plain-Node battery green: 95 PASS lines total (86 baseline + 9 new). Browser suites not run (per directive); link click-through in a real browser is unverified.
- **Not built:** per-county official links (no reliable official aggregator exists; the worksheet routes through USA.gov and the state portal), and any real contact with any office (out of scope by directive).
