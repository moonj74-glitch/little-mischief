# Chapter 2 · Public Comment, and the Chapter 2 polish round

Run on Jason's PC (Windows 11, Node 26.13.1, Playwright 1.65.1) on 2026-11-21. Chapter 2 is commit `3e229c7`; the polish round is the commit that adds this folder.

## What the polish round changed

- **Phones:** after a wrong pick on the ride board, at public comment, or in the rehearsal, the explanation is scrolled into view. Before, at 375×812 the council's note sat at 836–942 px, below the bottom of the screen.
- **Keyboard:** after a pick, focus moves to the next available choice. Before, a wrong rehearsal answer left focus on the page itself, and the ride board and council sent it back to the × button.
- **Town:** the EVENING BUS / PILOT 7:15 timetable moved from x 11.2 to 12.4 so the shelter roof no longer hides it.
- **Tests:** the chant test's between-beat presses are timed by the game's own beat clock and made inside the page, and its pad-order check counts beats a frozen frame skipped. The Chapter 2 test waits for the backup file to be read instead of a fixed 250 ms, checks the note at 390×844, and checks keyboard focus on the ride board. Older tests now expect the story to continue past chapter 1.

## Results

| Check | Result |
|---|---|
| 8 Node checks (`logic regression backup ink wayfinding chant town tapwalk`) | all pass |
| `chapter2-journey.cjs` | 7/7 pass (`chapter2-journey.log`, screenshots `01`–`03`) |
| `ink-journey`, `tapwalk-journey`, `wayfinding-journey`, `backup-journey`, `town-journey` | passed on the `3e229c7` code earlier today; not rerun after the polish edits, which do not touch them |
| `journey.cjs` (whole story) | passed twice earlier today; **failed in this round on walking**, and so did the unchanged `3e229c7` code in alternating runs (old code 0/2, new 0/2, each stopping short at a different stop) |
| `chant-journey.cjs` | between-beat section now passes; later steps still fail on timing, as the unchanged `f5d50fb` code does |

## Why the walking and chant failures are not from this change

The game caps each frame's step (`dt` at 0.06 s), so when headless Chromium draws slowly the player covers less ground per key press, and real mouse presses reach the page late. During this round the PC had up to 16 headless browsers from other sessions open and a photo app using heavy CPU. The unchanged older code failed the same way in alternating runs. These journeys need a quiet machine; rerun them when other sessions are idle.

## Not tested

A human playtest, a physical phone, and anyone listening to the music.

## Reviews

- **Vibe, LMI CLOUDv38 (Chapter 2):** no high-severity findings; history facts checked as accurate. Acted on: card 3 date label, a check that every neighbor and place responds at every step 0–14.
- **Vibe, LMI CLOUDv41 (polish):** direction correct, nothing blocks. Acted on: the rehearsal now disables the wrong answer before choosing where focus goes, which removes an extra filter. Not done, for Jason's judgment: Vibe suggests that after a wrong pick, focus could go to the explanation itself so screen-reader users hear it first; it asks for a VoiceOver or TalkBack check on a real phone before calling the accessibility work finished.
