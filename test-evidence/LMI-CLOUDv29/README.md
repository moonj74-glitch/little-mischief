# LMI CLOUDv29 test evidence: chosen ink on the notice board

Evidence for the ink-colour repair on branch `repair/lmi-cloudv22-mural-noticeboard`.

- **Tested source:** commit `cfd5f5dbe2cd3e92c7a6f434b64b79b9378c5917`. The commit that adds this folder changes nothing under `dist/` or `tests/`.
- **Build entry:** `dist/index.html`.
- **Previous milestone, preserved:** backup and restore at `ca77484cc42bc5b8e6f1f61311508404d482f224`, evidence at `b8a51e8c42db105c56aa69116dac879b85b3099a`. `main` is unchanged at `303dc91a9bd49dcddd58d489586d932b7900c77e`; the FOUNDATIONv11 pin is `17bcbd87cdea9e040eebc6bb6987e1a122c36527`.
- **Environment:** Linux cloud container, Node 22.23.4, Playwright 1.63.0, headless Chrome for Testing 153.0.8010.12, 1280×800 desktop, a new disposable profile each time. Tested 2026-11-11.
- **Kind of evidence:** browser automation and Node checks only. No human play. No physical phone, tablet or Safari.

## The defect and the change

The poster panel offers three inks (Sunshine yellow, Garden mint, Maximum coral) and saves the choice in the existing `palette` field. The town notice board ignored it and wrote every poster in one fixed red, `#bc594f`.

The board now writes the slogan in the colour the poster preview already uses for the chosen ink: `#ffce76`, `#b4dac0` or `#e78f80`. No colours were added. The change is three small edits in `dist/game.js` and `dist/world.js`.

The colour never comes from saved text. The save names an ink and the colour is looked up in the game's own table of the three inks. The storage key, the twelve save fields and backup format 1 are unchanged.

## Reproduced before the fix

`before-fix.log`: both new tests run against the unrepaired code at `b8a51e8`.

- In code: Sunshine yellow chosen, board drew `#bc594f`.
- In the real UI with real controls: Sunshine yellow chosen in the poster panel, board drew `#bc594f`. Screenshot: `before-sunshine-chosen-board-red.png`.

## Results on `cfd5f5d`

| Check | Kind | Result |
|---|---|---|
| `node --check dist/world.js`, `node --check dist/game.js` | syntax | pass |
| `node tests/logic.cjs` (unchanged) | Node, fixtures | 6 of 6 |
| `node tests/regression.cjs` (unchanged) | Node, fixtures | 4 of 4 |
| `node tests/backup.cjs` (unchanged) | Node, fixtures | 16 of 16 |
| `node tests/ink.cjs` (new) | Node, fixtures | 5 of 5 |
| `node tests/ink-journey.cjs` (new) | real browser, real controls, real downloaded files | 6 of 6 |
| `node tests/backup-journey.cjs` (unchanged; its helper also records colours now) | real browser, real controls, real downloaded files | 17 of 17 |
| `node tests/smoke.cjs` (original, unchanged) | real browser, injects saves | 8 of 8; same note as LMI CLOUDv26 |

Full output is in `checks.log`.

**Not rerun, by instruction:** the three full slogan journeys (`tests/journey.cjs`). Their 12 of 12 results on `ca77484` are inherited, not repeated on this commit.

## What the ink checks cover

`ink-journey.cjs`, with real controls:

1. One story was played to the poster chapter and a backup was downloaded there.
2. For each ink, a brand-new profile restored that downloaded file through the file picker, walked to the Poster Press, chose the ink in the panel and printed. The panel offered the same three inks and its preview showed the chosen colour.
3. The board writing was the chosen colour in town, after walking away and coming back, after a reload, after closing and reopening the browser, and after that poster's own downloaded backup was restored in another fresh profile.
4. The backup file downloaded during LMI CLOUDv26 (mint) restored with mint writing.

`ink.cjs`, with fixtures: every ink with every slogan; repaint; restart; backup restore; New Story clears the board.

Older saves:

- A save that recorded an ink uses it.
- A poster saved with no ink takes the FOUNDATIONv11 default, sunshine. No real FOUNDATIONv11 save could lack the field; only test fixtures do.
- An unknown slogan keeps its fallback words, in the saved ink.
- With no poster the board stays grey.

Unknown or hostile ink values: 18 were tried, including `constructor`, `__proto__`, a raw colour, a URL and non-text values. As a backup file each is refused and the story is untouched. Already in storage, each is kept as an unreadable save and never drawn. That behaviour is the existing validation from LMI CLOUDv26, unchanged.

Screenshots: `after-ink-sunshine-2`, `after-ink-mint-2` and `after-ink-coral-2` in town; `after-ink-mint-1` poster panel; `after-ink-coral-5` after restart; `after-ink-coral-6` restored elsewhere; `after-existing-backup-board`. The three `downloaded-*-poster-backup.json` files are the ones the browser downloaded.

## Limits

- Colour was checked by recording the fill colour the game used, and by looking at the screenshots. Sunshine yellow on the tan board is the lowest contrast of the three. It reads because of the dark shadow the game already draws under its lettering, but whether it reads well enough is a human judgment.
- A poster saved before this change in sunshine shows yellow where it used to show red. That is the intended change.
- No human playtest. No physical device or Safari.
- `README.md` and `SOURCE-CHECKPOINT.json` still describe the FOUNDATIONv11 archive.
