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
