# Chapter 3 · Ninety Days (draft)

Run on Jason's PC (Windows 11, Node 26.13.1, Playwright 1.65.1) on 2026-11-23, branch `local/lmi-roadmap-build`. Slice 1 is `f2fcd9d`, slice 2 is `1708713`. Local only, not pushed.

**Why it exists:** the roadmap (`ROADMAP-INVENTORY.md`) names no chapter after Public Comment and no ending, and Chapter 2 ends on a 90-day *pilot*. Chapter 3 finishes the bus story with a finale. **All of it is a draft for Jason.** It contains no new history content, and its budget figures are fictional.

## What the player does (steps 14–21)

| Step | Where | What | The tempting wrong answers |
|---|---|---|---|
| 14→15 | Jax | "Ninety days to prove it" | — |
| 15→16 | ride-share board | pick the chart to pin up | bars starting at 35 (a cut-off axis); only the busiest night |
| 16→17 | Radio Mischief (new place, west side) | pick three checkable facts for the radio | "everybody rides it now"; a rumor about the mayor |
| 17→18 | records desk at City Hall (new place) | ask for the record that answers "can we afford it?" | the stationery receipts; every email the mayor ever sent |
| 18→19 | Sunny Side Café (new place) | write the one ask that five partners co-sign | "fire the mayor"; "free buses forever" |
| 19→20 | council chamber | put the report in order, then answer the winter question | the ask first; "we'll all ride it twice" |
| 20→21 | bus stop | Route 7 every evening: the finale | — |

Each wrong answer explains itself and costs nothing. The note is scrolled into view, read out through the page-wide live region, and keyboard focus stays on the choices.

**Town changes:** the timetable reads ROUTE 7 · NIGHTLY, the City Hall sign reads ROUTE 7 / APPROVED, and the billboard reads ROUTE 7 WAS MY IDEA!. The corner badge reads CHAPTER 3 · NINETY DAYS. The ledger counts Chapter 3 out of 7, and the pointer rests at the end.

**Save:** the same twelve fields and the same key. The step range is now 0–21. A backup past step 14 is written as format 3, so the build before this one says "made by a newer version" instead of "damaged". Format 1 and 2 backups still restore. The Chapter 2 ledger count is now capped at 8 / 8.

## Results

| Check | Result |
|---|---|
| 8 Node check files (`logic regression backup ink wayfinding chant town tapwalk`) | all pass. `town.cjs` has 9 checks, including steps 14–17 and 17–21 with every wrong answer, and every place at every step 0–21. `backup.cjs` has 16, including a format 3 restore. |
| `chapter3-journey.cjs` | 8/8 pass on `1708713` (`chapter3-journey.log`, screenshots `01`–`04`) |
| `chapter2-journey.cjs` | 7/7 pass after slice 1 |
| `backup-journey.cjs` | fixed for format 3: its "future version" file now uses format 4, and each refused file waits for the file to be read. Result recorded in the next evidence update. |

## Not tested

A human playtest, a physical phone, a real screen reader. The whole-story `journey.cjs` was not rerun: Chapter 3 changes nothing before step 14 except a quest hint at step 14.
