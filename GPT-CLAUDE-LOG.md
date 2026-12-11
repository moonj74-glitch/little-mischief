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
