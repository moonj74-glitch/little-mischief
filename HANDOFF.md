# Little Mischief — handoff to a new programming chat

LMI CLOUDv34
This goes to Claude Code (Jason's new programming chat on his computer).

Received by: [write the actual AI or tool name here in your first reply]

This document is the complete starting point. It was written on 2026-11-16 by the Claude Code cloud session that built the current candidate (`https://claude.ai/code/session_01HCfh3v3GaJMSLmWBkc9mmW`). That session is being retired in favor of a programming chat on Jason's own computer. Read this whole file, then the files it points to, before changing anything.

### Latest update — 2026-12-24 (one version again, Claude, claude-opus-5-6)

- **Newest branch:** `claude/20261224-little-mischief-one-version`. It joins the roadmap line and the beta line below, plus offline play. Build on it, not on the older ones. Not merged, not deployed.
- **The public beta still holds only what Jason approved:** a fourth switch, `roadmap`, keeps the roadmap line's content out of it (`dist/content.js`, `tools/beta-content.js`). Details: `GPT-CLAUDE-LOG.md`, 2026-12-24.

### Update — 2026-12-11 (LMI BETA2, Claude Code cloud session)

- **Newest branch:** `claude/little-mischief-dec10`, from `claude/little-mischief-beta-dec8` (`e9edd9b`, LMI BETA1, 2026-12-08). Not merged, not deployed. Work continues on the newest branch.
- **Built (Chapter 1 beta polish; no story, history, title-art or save-format change):** the town is drawn once and held still behind panels and the title screen (battery on phones); the device's reduce-motion setting keeps neighbors still; the story is saved when the page is hidden (phones often never send pagehide), with the usual save guards; screen readers hear each new goal and what is nearby; the interact prompt is a keyboard button; keyboard focus starts and stays on the title screen's button; + and - zoom; a new panel opens at its top on phones; notch and home-bar safe areas; touch pads never select text; small print raised to at least 9px and darkened to 4.5:1 contrast; a tighter layout on short landscape phones.
- **Tests:** `node tests/run-node.cjs` runs every Node check: 83 pass (75 before, plus 8 in the new `tests/polish.cjs`). Browser journeys not run (no browser in the container). Evidence: `test-evidence/LMI-BETA2/`.
- **Still held, untouched:** Chapter 2, the newer draft neighbor lines and the redesigned rehearsal stay switched off in the beta (`tools/beta-content.js`). No Chapter 3 or new neighborhoods (Phase 2 not authorized).
- **Waiting on Jason:** the same list as in section 5, plus a look at the still town behind panels and a try on his own phone.

---

## 1. What we are building

**Little Mischief** is an original browser game by Jason Moon (project code **LMI**).

- **Genre and tone:** a small 2.5D town (Mischiefville) that you walk around. It is irreverent, funny and warm, and never a combat game.
- **The story:** the mayor (Mayor Blustermore, fictional and satirical) cancels the last evening bus. The player's crew organizes nonviolently to save the route.
- **Phase 1, the current vertical slice, takes about 10 minutes.** In order, the player:
  1. meets Jax;
  2. explores a three-stop history mural about the 1961 Freedom Riders (real history, sourced from the U.S. National Park Service);
  3. practices de-escalation and safety in a three-scenario rehearsal;
  4. builds a two-line original chant with Jo and taps it out to a beat;
  5. designs and prints a poster with Ms. Dot;
  6. faces the Last Bus finale, where the safe choice is the way forward;
  7. sees the town change.

**Chapter 2 · Public Comment (draft, 2026-11-21)** follows when the player talks to Jax again: a second mural about the 1955–56 Montgomery Bus Boycott (NPS-sourced), a ride-share matching board with Ari, three neighbor stories shared with permission, public comment at City Hall (three fair points, two calm answers to the mayor), a council vote for a 90-day pilot bus, and the first evening bus. Saves keep the same twelve fields and key; the step range is 0–14; backups past chapter 1 are format 2.

**Chapter 3 · Ninety Days (draft, 2026-11-23)** finishes the bus story on the local branch `local/lmi-roadmap-build`: an honest chart of the rides, three checkable facts on Radio Mischief, a public-records request at City Hall, a co-signed letter at the café, a final 5–0 vote, and Route 7 every evening as the finale. It adds no history content. The step range is 0–21, and backups past step 14 are format 3. See `ROADMAP-INVENTORY.md` for the whole roadmap and what is built.

**Interiors and workshops (draft, 2026-11-23 to 25):** six walk-in rooms (Radio Mischief, Sunny Side Café, Ink & Trouble's press room, The Stacks, The Nest, City Hall's offices), replayable workshops (reprint, new chant, practice, re-read a mural), and a scene registry (`BEATS`). Save unchanged. Lines are drafts. Evidence: `test-evidence/LMI-ROOMS/`.

**Hard content rules:**
- No player violence, weapons or arrest trophies.
- Story and history are kept clearly separate. The fictional bus campaign is never presented as equal to what civil-rights activists faced.
- The Phase 2 plan requires that Wounded Knee's armed conflict must not be portrayed as nonviolent.
- Any new history content needs sourced research and Jason's approval before it goes in.

**Phases:**
- **Phase 1:** working foundation (this build).
- **Phase 2:** the living town (more neighborhoods, interiors, more history chapters).
- **Phase 3:** a full campaign.

Phase 2 is **not authorized**. Do not start it.

**Update, 2026-11-21:** Jason directly instructed the programming chat on his computer to build the planned levels, features and options, using GPT to plan and Vibe to review, and to keep improving the game. Under that instruction, **Chapter 2 · Public Comment** (steps 7–14) and plan step 4 were built as **drafts awaiting Jason's approval** (see section 5). Nothing else from Phase 2 (new neighborhoods, interiors you walk into) has been started.

---

## 2. Where everything is

**Repository:** `https://github.com/moonj74-glitch/little-mischief` (private, Jason's account).

| Ref | Commit | Meaning |
|---|---|---|
| `main` | `303dc91a9bd49dcddd58d489586d932b7900c77e` | Accepted FOUNDATIONv11 source plus coordination notes. **Do not change `main`.** |
| FOUNDATIONv11 pin | `17bcbd87cdea9e040eebc6bb6987e1a122c36527` | The accepted original package (ZIP SHA-256 `24d66bd81fd2aab8449c74d46209944f14ddfd319afff5e83d0ca6ead89dbc26`). `SOURCE-CHECKPOINT.json` records its file hashes and is deliberately left unchanged. |
| `repair/lmi-cloudv22-mural-noticeboard` | Chapter 2 is `3e229c7`; the polish round after it is the commit that updates this table | **The current private candidate. Work continues here.** Local commits on Jason's PC; not pushed. |
| Last fully tested game code | the polish-round commit after `3e229c7` | See `test-evidence/LMI-CH2/README.md`. |
| `claude/little-mischief-beta-dec8` | `e9edd9b` | LMI BETA1 (2026-12-08): the beta content switch. Evidence: `test-evidence/LMI-BETA1/`. |
| `claude/little-mischief-dec10` | see `git log` (game code tested at `d5c4d2e`) | **Newest.** LMI BETA2 (2026-12-11): Chapter 1 beta polish. Evidence: `test-evidence/LMI-BETA2/`. |

**To get it on Jason's computer:**

```bash
git clone https://github.com/moonj74-glitch/little-mischief.git
cd little-mischief
git checkout repair/lmi-cloudv22-mural-noticeboard
```

Jason's own GitHub sign-in is needed because the repository is private. If the clone fails with "not found", that is an access problem, not a missing repository. Tell Jason ACTION REQUIRED with the exact sign-in step.

**Most recent playable package** (a ZIP Jason was given; not stored in the repo):
- File: `LMI-Little-Mischief-runtime-d3a6a98.zip`.
- ZIP SHA-256: `cc25dfab51f1d25d57c2b292789e0bd694285689979f1e5be4a94cf9aa380a34`.
- Contents: `little-mischief/dist/` plus `READ-ME-FIRST.txt`, built from commit `d3a6a98`.
- Runtime SHA-256 (hash of the sorted `sha256sum` listing of the five `dist` files): `36423e27aadab768e47b873669c3a6a0cd895e96eb4deb6b89314bb7c3b7dc33`.

**Rosebud prototype:** a separate visual experiment in another tool. Its source was never provided. It is **not** in this repository. Never import it, overwrite it, or claim this build is it.

**Deployment:** none. No site, preview or release exists. Nothing has been published.

---

## 3. How the code is laid out

Plain HTML, CSS and JavaScript. No build step, no dependencies, no network calls, no audio files.

```
dist/index.html      page shell, HUD, panels, touch pad
dist/style.css       all styling
dist/world.js        the 2.5D renderer: camera, projection, buildings, people, scenery, walking,
                     tap-to-walk, the pointer to the next stop. Exposes window.MischiefWorld.
dist/game.js         three parts, top to bottom:
                       window.MischiefTune  the tune and beat arithmetic (pure, no DOM)
                       window.MischiefSave  save format, validation, backup file (pure, no DOM)
                       the game itself: quests, panels, chant, poster, finale, ledger,
                       backup/restore UI, save guards, sound engine
dist/assets/town-concept.png   title art made for this game (not from Rosebud)
tests/               Node checks (*.cjs without "-journey") and real-browser checks (*-journey.cjs)
tests/lib/player.cjs      shared Playwright helpers that drive the game like a player
tests/lib/fake-audio.cjs  a silent stand-in for Web Audio, for the Node checks
test-evidence/       logs and screenshots for each milestone, each with its own README
PROJECT-COORDINATION.md   the running record: current work, plan status, draft lines, open items
README.md            how to run, what changed since FOUNDATIONv11, every test command
```

**Where to change things:**
- **Lines and places:** characters' and places' lines are in the `TALK` table in `game.js`. Each entry starts at a chapter (`step`).
- **History:** the three history cards are in `HISTORY_CARDS`.
- **Story progress:** a single `step` from 0 to 6 drives it:
  0 meet Jax, 1 mural, 2 rehearsal, 3 chant, 4 poster, 5 bus stop, 6 finished.

**Save contract (protect it):**
- One story per browser, in `localStorage` key `little-mischief-foundation-v11`.
- Exactly twelve fields: `step, poster, rally, chant, slogan, palette, training, history, crowd, x, z, started`.
- Older saves may omit optional fields and still load.
- A backup file is that story inside `{game:"little-mischief", kind:"story-backup", format:1, exportedAt, story}`.
- Do not add fields or change the key without Jason's approval and a migration plan.
- Unreadable saves are kept, never reset. A second tab changing the story stops the first from saving.

---

## 4. Running and testing

**Play it:** open `dist/index.html` in a browser. If saving fails from a file, run `python3 -m http.server 8080 -d dist` and open `http://localhost:8080/`.

**Tests:**
- Node checks need only Node (version 22 was used):

  ```bash
  for t in logic regression backup ink wayfinding chant town tapwalk; do node tests/$t.cjs; done
  ```

  Since 2026-12-11, one command runs every Node check (including `campaign`, `beta` and `polish`) and fails if any fails: `node tests/run-node.cjs`.

- Browser checks need Playwright with Chromium (Playwright 1.63.0 and Chrome for Testing 153 were used):

  ```bash
  npm install playwright
  npx playwright install chromium
  ```

  Each journey starts its own local server and a fresh, disposable browser profile:

  ```bash
  node tests/journey.cjs
  ```

  ```bash
  node tests/backup-journey.cjs
  ```

  The other journeys are `ink-journey`, `wayfinding-journey`, `chant-journey`, `town-journey`, `tapwalk-journey` and `chapter2-journey` (plays Chapter 2 · Public Comment; it restores a backup at the three far stops instead of walking there). `SLOGAN=0|1|2` picks the slogan for `journey.cjs`. `ARTIFACTS=dir` puts screenshots somewhere other than `test-artifacts/` (which is not committed). `CHROMIUM_PATH` points to a specific browser.
- `tests/smoke.cjs` is Jason's **original FOUNDATIONv11 script and stays unchanged**. It expects a server already running on port 8715 and Chromium at `/usr/bin/chromium`. It injects saves.
  - It fails on FOUNDATIONv11 itself, which is recorded.
  - It passes on the candidate only because the newer save guard keeps its injected save. That is injected-save evidence, not real-controls evidence; report it that way.
- **Timing-sensitive journeys:** walking and chant tests are timing-sensitive. Run browser journeys one at a time on a quiet machine. On 2026-11-21 the chant test's between-beat presses were re-aimed by the game's own beat clock, because a fixed delay left only about 90 ms of room and failed on a busy PC.

**Last full result** (Chapter 2 polish round, 2026-11-21, on Jason's PC): see `test-evidence/LMI-CH2/README.md`. Before that, on `d3a6a98`: all 20 commands passed, 140 checks. See `test-evidence/LMI-STEP3/README.md`.

**What has never been tested:**
- a human playtest;
- a physical phone, tablet or Safari;
- anyone listening to the music.

Fun, tone, look, feel and how the music sounds are Jason's judgment, not the tests'.

---

## 5. Where we are in the process

**Done on the candidate branch,** each with evidence in `test-evidence/`:

| Work | Commit | Evidence |
|---|---|---|
| Mural finish crash fixed; notice board shows the printed slogan | `bb1cb19` | `LMI-CLOUDv22/` (also independently reviewed by Vibe) |
| Backup and restore with save guards | `ca77484` | `LMI-CLOUDv26/` (passed independent REVIEWv6) |
| Notice-board writing in the chosen ink | `cfd5f5d` | `LMI-CLOUDv29/` |
| Plan step 1: pointer to the next stop; mural, print yard, chant corner and academy sign in town; small fixes | `568fb4a` | `LMI-STEP1/` |
| Plan step 2: tap-along chant with no fail state; original tune that grows by chapter; sound off until turned on | `2f4c388`, `3b46413` | `LMI-STEP2/` |
| Plan step 3: neighbors gather as the story goes; crowd, banner and posters at the bus stop; mural stops readable in town | `7b2d1f0` | `LMI-STEP3/` |
| Plan step 5: lines and billboard change by chapter. **The new lines are drafts awaiting Jason's review.** | `7b2d1f0` | `LMI-STEP3/` |
| Plan step 6, first pass: lamps, flower baskets, planters, trees, ground shadows | `d3a6a98` | `LMI-STEP3/` |
| Plan step 7: tap or click to walk | `d3a6a98` | `LMI-STEP3/` |
| Plan step 8, partly: README up to date | `0a1858e` | — |
| Plan step 4 (rehearsal with tempting options and visible consequences) and **Chapter 2 · Public Comment**. **All new text is a draft awaiting Jason's review.** | `3e229c7` | `LMI-CH2/` |
| Chapter 2 polish: retry notes scroll into view on phones, keyboard focus stays on the choices, timetable sign moved clear of the shelter roof, chant test re-aimed | the commit after `3e229c7` | `LMI-CH2/` |

**The improvement plan** (approved by Jason on 2026-11-13; full table in `PROJECT-COORDINATION.md`):

- Built: steps 1, 2, 3, 4 (draft), 5, 6 (first pass), 7 and part of 8.
- **Step 4, built as a draft on 2026-11-21** under Jason's instruction to build the planned features. It is safety teaching, so **Jason must still review and approve the content.** Each situation has one right answer and two tempting wrong ones; a wrong one shows the crew of six shrinking, explains why, and lets the player retry.
- **Step 8, remaining:** moving all story text out of `game.js` into its own file. Optional, and not started.

**Waiting on Jason, in this order:**
1. Playtest the current branch, including Chapter 2 (start it from `test-evidence/LMI-CLOUDv26/downloaded-complete-backup.json` to skip chapter 1), with sound on for the chant.
1a. Approve or change the Chapter 2 drafts: the three Montgomery mural cards, the rehearsal options, and all new dialogue.
2. Read the draft lines (listed in `PROJECT-COORDINATION.md` under "Draft lines for Jason's review").
3. Try tap-to-walk on his own phone.
4. Approve or write the step 4 rehearsal content.

**Recommended next action for the new chat:**
1. Clone, check out the branch, and confirm the head matches.
2. Run the Node checks, plus one journey (for example `node tests/journey.cjs`) to prove the setup works on Jason's machine. Report the results exactly.
3. Then wait for Jason's playtest notes, and fix what he finds as small, tested changes.

---

## 6. Authority and boundaries

Current authority:
- Bounded improvements and repairs on the existing private branch.
- Ordinary (non-force) pushes of finished, tested work to that branch.

Not authorized:
- merging into `main`;
- deploying, publishing, a preview site or a public release;
- purchases or paid API use;
- creating new chats or workers;
- importing Rosebud;
- starting Phase 2;
- changing the save format;
- adding new history content.

**STOP or WAIT from Jason halts new work immediately.**

Working rules Jason uses for every game (his "VG WORKFLOWv2"):
- **Protect the build.** Preserve originals, accepted design, existing saves and credited test results.
- **Small steps.** One player outcome at a time, with a test that would fail without the change, run against the exact commit. Report pass, fail and skipped honestly. Code review, browser automation, phone emulation, physical devices and Jason's playtest are different kinds of evidence; never blur them.
- **Commits.** Commit with clear messages that say why, not just what. Checkpoint before usage limits can strand work.
- **Blockers.** If a sign-in, approval or file choice blocks you, say ACTION REQUIRED with the exact control, then carry on with what you can.
- **Delivery.** Save an approved file straight to the exact approved folder when you can. Otherwise give a real download with a Save As folder choice. A preview that silently saves to Downloads is not delivery. Verify what was actually saved.
- **Retries.** Retry an ordinary failure once; then change method or report the real blocker.

**Communication conventions** (Jason expects these):
- **Openers and footers.** Begin your first reply to a handoff with `Received by: [actual AI or tool name]`. End every handoff, receipt or prompt with two short lines: the project code and revision, then `This goes to [exact recipient].`
- **Version numbers.** The current number is **LMI CLOUDv34** (this document). Your first return advances it to **v35**, and each new handoff advances it by one. An unchanged resend keeps its number. Handoff numbers are separate from commits and builds. If Jason prefers a new code for this chat (for example `LMI LOCALvN`), follow him.
- **Bottom of the message.** Put any one thing Jason must copy or download at the very bottom, before the two-line footer. If there is nothing, say "Nothing to copy or download" and give the next action.
- **Plain language.** Write it for Jason, briefly. He is not a programmer. Tell him what works, where to find it, and what needs him.

**Other chats in this project** (do not contact them yourself; Jason or GPT routes messages):
- GPT Work owner and scope chat: `https://chatgpt.com/c/6af323f9-d3d0-83e8-b6bb-f292014d815b`
- Vibe Code independent reviewer: `https://chat.mistral.ai/code/01a1b2d2-6274-7558-92ea-ff2017b9c6c0/01a1cade-768a-756c-8f95-dcd4e604b437`
- AAA - Master Video Games: Jason's portfolio coordinator. It has received earlier receipts.

---

## 7. Known open items and limits

- **Tap-to-walk** heads straight for the spot. It stops at walls rather than routing around them.
- **Sunshine ink** on the tan notice board is the lowest-contrast of the three inks; it reads because of the dark text shadow.
- **Placeholder look:** the town is drawn in code with simple shapes. The plan says to replace it with approved original 3D assets when Jason provides them; none exist yet.
- **Help text:** the title screen says "about 10 minutes", which is roughly right.
- **Repo hook:** the repository's cloud setup had a hook that asked for every commit to be pushed. On Jason's computer, push only finished, tested work, as above.

---

## 8. Files to read next, in order

1. `PROJECT-COORDINATION.md`: current work, the plan table, and the draft lines.
2. `README.md`: what changed and every test command.
3. `test-evidence/LMI-STEP3/README.md`: the latest results.
4. `dist/game.js` (`TALK`, `HISTORY_CARDS`, `MischiefSave`, `MischiefTune`) and `dist/world.js`.

LMI CLOUDv34
This goes to Claude Code (Jason's new programming chat on his computer).
