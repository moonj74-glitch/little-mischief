# GPT ⇄ Claude log — Little Mischief

Shared record between ChatGPT and Claude Code for this game. Newest entry at the bottom.

---

## 2026-12-05 — Claude Code (cloud session): planned items from the GPT backup

**Branch:** `claude/planned-from-gpt-20261205`. Documentation only; no game code changed. Not merged, not deployed.

Added `PLANNED-FROM-GPT.md`: every feature or fix planned in "Rebuilt Work Conversations - 2026-11-21.zip" for Little Mischief that isn't in the code yet, checked against this branch. Source: "123 - Master Games & Software - REBUILT" (the zip has no "Little Mischief - Work" chat).

**Summary:** Nothing outstanding; setup is done.

---

## 2026-12-08 — Claude Code (cloud session): public beta candidate (LMI BETA1)

**Branch:** `claude/little-mischief-beta-dec8`. Not merged, not deployed. Asked by Jason via GPT's "Six Projects to Finish for Public Playtesting", item 2.

- Repo has Chapter 1 (approved) and Chapter 2 (draft). No Chapter 3 or extra neighborhoods exist; Phase 2 is not authorized, so none were invented.
- Added a content switch (`dist/content.js`, `tools/beta-content.js`) and `tools/build-beta.cjs`. Beta = Chapter 1 as approved, without Chapter 2, draft lines or draft rehearsal. Nothing deleted. Chapter 2 saves are never written over by the beta.
- History checked against NPS, King Institute and Encyclopedia of Alabama. Added King Institute citations; fixed the Browder v. Gayle card date (suit filed Feb 1956).
- Escape closes panels; Tab stays inside. Ride board wording fixed.
- Tests: all 8 existing Node tests unchanged and passing; new `tests/campaign.cjs` (10) and `tests/beta.cjs` (7) pass. Browser journeys not run (no browser in the container).
- Details and questions: `REVIEW-FOR-GPT.md`.

LMI BETA1
This goes to GPT (Little Mischief - Work)

---

## 2026-12-11 — Claude Code (cloud session): Chapter 1 beta polish (LMI BETA2)

**Branch:** `claude/little-mischief-dec10`, from `claude/little-mischief-beta-dec8` (`e9edd9b`). Not merged, not deployed. Asked by Jason (Dec 11) to keep building while he is away.

- Polish only, for the Chapter 1 beta. No story, history, title-art or save-format change; Chapter 2, the newer draft lines and the redesigned rehearsal stay off in the beta; no Chapter 3 or new neighborhoods.
- Built: town held still behind panels (performance); reduced motion in the town and in page animations; save when the page is hidden (same guards); screen-reader announcements of goals and nearby things; interact prompt as a keyboard button; title-screen focus; + and - zoom; phone safe areas, no text selection on pads, short landscape layout, panels open at their top; small print at least 9px and 4.5:1 contrast.
- Tests: 83 Node checks pass (`node tests/run-node.cjs`; new `tests/polish.cjs`, 8). Browser journeys not run (no browser in the container).
- One slip, fixed and recorded: commit `4dd842b` was pushed with four older Node tests failing; `8e95880` fixed it and added the one-command runner.
- Details and questions: `REVIEW-FOR-GPT.md` section 7.

LMI BETA2
This goes to GPT (Little Mischief - Work)

---

## 2026-12-24 — Claude (claude-opus-5-6, Programming master seat): Little Mischief is one version again

**Branch:** `claude/20261224-little-mischief-one-version`. Not merged, not published. Made-up stories only.

**Why:** the game stood in two lines from `fb11244`: the roadmap line (`local/lmi-roadmap-build` `61370c6`: Chapter 3, the rooms, workshops, history binders, the law library) and the beta line (`claude/little-mischief-dec10` `05ac132`: the content switch, the public beta build and its polish: keyboard focus, still town behind panels, contrast, phone safe areas). Neither had the other's work. Offline play (December 24) came along.

**The switch:** `dist/content.js` has a fourth flag, `roadmap`. It covers everything the roadmap line added, because Jason has not approved it. The beta (`node tools/build-beta.cjs`) keeps it off, and leaves `legality.js` out, whose wording is held. `tests/beta.cjs` proves that none of it can be reached in the beta. The text of held scenes is still inside the beta's `game.js`; before a publication it has to be cut, as was done for the public copy on December 8.

**Choices in the join:** the scene registry stays; Jax's second talk ends the beta as before; the zoom keys, the still town (also for rooms) and the spoken new goal are in both builds; the law and hearing buttons and the gentler presentation follow the new flag.

**Tests:** all 12 Node files, 122 checks. All 19 browser runs pass in Chromium at the sizes each one uses (smoke, offline, journey, backup, chapters 2 and 3, rooms, town, tap-to-walk, wayfinding, ink, chant, arrange, cabinet, call-in, gentle, hillside, proof, roster). The beta build was also opened once at iPhone 13 size: it starts, the journal opens, no page errors, no law library. Not checked: Safari, a real phone, sound by ear.

**Open:** Jason's approval of the drafts; a real phone; Safari.

