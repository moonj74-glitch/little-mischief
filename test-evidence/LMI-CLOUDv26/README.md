# LMI CLOUDv26 test evidence: portable backup and restore

Evidence for the backup and restore milestone on branch `repair/lmi-cloudv22-mural-noticeboard`.

- **Tested source:** commit `ca77484cc42bc5b8e6f1f61311508404d482f224`. The commit that adds this folder changes nothing under `dist/` or `tests/`.
- **Build entry:** `dist/index.html`.
- **Parents:** `fc1b821b7e94094706d14cc9a925138d07d764a8` (LMI CLOUDv22 evidence) and `bb1cb19b9aa026419b6ebe4812ab0faa2ba00a2b` (mural and slogan repairs). `main` is unchanged at `303dc91a9bd49dcddd58d489586d932b7900c77e`; the FOUNDATIONv11 pin is `17bcbd87cdea9e040eebc6bb6987e1a122c36527`.
- **Environment:** Linux cloud container, Node 22.23.4, Playwright 1.63.0, headless Chrome for Testing 153.0.8010.12. Desktop runs use a 1280×800 viewport. Every profile is new and disposable. Tested 2026-11-11.
- **Kind of evidence:** browser automation and Node checks only. No human play. No physical phone, tablet or Safari. The touch result is desktop Chromium emulating a 390×844 touch screen.

## Results on `ca77484`

| Check | Kind | Result |
|---|---|---|
| `node --check dist/world.js`, `node --check dist/game.js` | syntax | pass |
| `node tests/logic.cjs` (existing, unchanged) | Node, fixtures | 6 of 6 |
| `node tests/regression.cjs` (existing, unchanged) | Node, fixtures | 4 of 4 |
| `node tests/backup.cjs` (new) | Node, fixtures | 16 of 16 |
| `SLOGAN=2`, `1`, `0` `node tests/journey.cjs` (existing, unchanged) | real browser, real controls, no save injection | 12 of 12, three times |
| `node tests/backup-journey.cjs` (new) | real browser, real controls, real downloaded files; fixtures where labelled | 17 of 17 |
| `node tests/smoke.cjs` (original, unchanged) | real browser, injects saves | 8 of 8; see the note below |

Full output is in `checks.log`.

## The downloaded-file round trip

All of this used player controls and the browser's own download and file picker. No save data was written by the test.

1. **Profile A** played the whole story: slogan OUR TOWN, OUR RIDE, mint ink, chant "A bus for everybody! / No more last-bus blues!", safe ending. It downloaded a part-way backup at the chant chapter (mouse) and the complete backup at the end (keyboard only).
2. The complete backup is `downloaded-complete-backup.json`, 447 bytes, SHA-256 `d81971ea0444dbb180903ab686f9676fd39d8fd11c341fbdfea4778f5a79323c`. The part-way backup is `downloaded-partial-backup.json`, 386 bytes, SHA-256 `cd3dc74f4f441ae7e9987850d1ad5fa6e3573598454339af8191005b31c0ade9`. Both are the files the browser actually downloaded.
3. **Live position:** the stored save still had the player at (-11.93, 6.43). The backup has (-12.68, 8.10), 1.83 units away, which is where the player was standing when the button was pressed.
4. **Profile B**, a brand-new browser profile, restored that same file through the file picker using only the keyboard. All 12 saved fields matched the file. The quest, the Town Ledger text, the poster on the notice board and the after-rally billboard matched profile A.
5. The same comparison passed again after a reload, and again after closing the browser completely and reopening the same profile. Play then continued and saved from the restored story.
6. **Profile C** restored the part-way backup, walked from the restored position to the Chant Forge and finished the chant.
7. **Profile D**, the phone-size touch emulation, restored and downloaded by tapping.

Screenshots: `01` original browser, `02` restore preview in the fresh browser, `04` restored town, `06` after full restart, `08` second-tab warning, `10` and `11` phone-size.

## What cannot destroy a story

Checked in `backup.cjs` (fixtures) and again in the browser where marked:

- 57 refused files left memory and the exact stored bytes unchanged: malformed JSON, null, array, wrong shape, wrong game, future version, wrong types, out-of-range values, position inside a building, oversize, unsafe properties, file read failure. Eight of these were also refused in the browser.
- Cancelling at the confirmation, closing the preview, and leaving the file picker empty (browser).
- Choosing a different file kills the earlier preview and its confirmation, including a slow earlier read (browser for the changed preview).
- Repeated imports (browser).
- A storage write failure during restore: nothing switches (browser, forced failure).
- A stored save the game cannot read: ten kinds, each left byte for byte through startup, play, autosave and leaving the page. Only New Story or Restore replaces it.
- Storage that cannot be read at startup: nothing is written.
- A second tab changing the story: the first tab stops saving until the player reloads or chooses to keep its story (browser, with a real second tab).
- Eight deliberate breaks of the game code were each caught by `backup.cjs`.

## Legacy boundary

- Storage key `little-mischief-foundation-v11` and its twelve fields are unchanged. New saves are readable by the FOUNDATIONv11 build.
- A save needs a whole-number `step` from 0 to 6. Every other field may be missing and takes its FOUNDATIONv11 default. Six legacy shapes were tested as fixtures, including the shapes used by `logic.cjs` and `smoke.cjs`.
- Fields that are present must have a valid type and value. A stored save that fails this is treated as unreadable and kept, not reset. The old build silently reset it.
- Unknown slogan text is kept in the save and shown escaped in the ledger. The notice board falls back to LET THE BUS ROLL.
- Properties the game does not know are no longer carried forward when the save is rewritten.
- A raw FOUNDATIONv11 save chosen as a file restores too. No real player saves were available, so legacy coverage is fixtures only.

## `smoke.cjs` note

On the pin and on `bb1cb19` this script failed at its first staged step, because the game overwrote the script's injected save when the page unloaded. That failure is recorded in `test-evidence/LMI-CLOUDv22/` and stands for those commits.

On `ca77484` the unchanged script passes 8 of 8. Nothing was done to the script. The new save guard refuses to overwrite a stored story that changed underneath the page, so the injected save now survives the script's reload. This is injected-save evidence, not real-controls evidence. The script still hardcodes `/usr/bin/chromium`; it was run through a temporary link that was removed afterwards.

## Not done

- Human playtest.
- Physical phone, tablet or Safari. Saving the download to Files on iOS is untested.
- Restoring a real player's FOUNDATIONv11 save.
- The notice board still ignores ink colour. `README.md` and `SOURCE-CHECKPOINT.json` still describe the FOUNDATIONv11 archive.
