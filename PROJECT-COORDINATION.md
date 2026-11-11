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

## Current work — updated 2026-11-11 (LMI CLOUDv29)

Candidate branch: `repair/lmi-cloudv22-mural-noticeboard`. Private, not merged, not deployed. Playable entry: `dist/index.html` on that branch. `main` stays at `303dc91a9bd49dcddd58d489586d932b7900c77e`.

| Work | Commit | Status |
|---|---|---|
| Mural finish crash and notice-board slogan repairs (LMI CLOUDv22) | `bb1cb19b9aa026419b6ebe4812ab0faa2ba00a2b` | Done. Claude Code: real-controls browser journey 12/12 for each of the three slogans, with reload and restart (automation). Vibe: independent review of the code and Node tests, no browser. Evidence: `test-evidence/LMI-CLOUDv22/`. |
| Portable backup and restore, with save guards (LMI CLOUDv26) | `ca77484cc42bc5b8e6f1f61311508404d482f224` | Done. Built and tested by Claude Code (automation only) and passed independent review. Evidence: `test-evidence/LMI-CLOUDv26/`. |
| Notice board writing uses the chosen ink (LMI CLOUDv29) | The commit that updates this section. Its full SHA and results are in `test-evidence/LMI-CLOUDv29/README.md`. | Built and tested by Claude Code (automation only). No save field, format or key changed. Awaiting review and Jason's playtest. |

Save contract: one story per browser in `localStorage` key `little-mischief-foundation-v11`, with the same twelve fields as FOUNDATIONv11 (`step`, `poster`, `rally`, `chant`, `slogan`, `palette`, `training`, `history`, `crowd`, `x`, `z`, `started`). Older saves that leave optional fields out still load. A backup file is that story inside a small envelope: `game: "little-mischief"`, `kind: "story-backup"`, `format: 1`. The backup format number is separate from source and handoff versions.

Tests on the branch:

- `node tests/logic.cjs` and `node tests/regression.cjs`: Node, fixtures.
- `node tests/backup.cjs`: Node, fixtures. Validation, refused files, legacy save shapes, storage failures, second-tab conflict.
- `node tests/ink.cjs`: Node, fixtures. Each ink on the board, restart, backup, older saves, unknown ink values.
- `node tests/journey.cjs` (`SLOGAN=0|1|2`): real browser, real controls, no save injection.
- `node tests/backup-journey.cjs`: real browser, real controls, real downloaded file restored through the file picker in a fresh profile.
- `node tests/ink-journey.cjs`: real browser, real controls. Each ink chosen in the poster panel and checked on the board in town, after returning, reload, restart and backup restore.
- `node tests/smoke.cjs`: original script, unchanged. It injects saves and hardcodes `/usr/bin/chromium`. See the LMI CLOUDv26 and LMI CLOUDv29 evidence for its current result and why it differs from the result recorded on the pin.

Open items and holds:

- No merge, deployment, publication, purchases or paid overflow are authorized.
- No human playtest yet. No physical phone or Safari test yet. Touch results so far are desktop Chromium emulation only.
- `README.md` and `SOURCE-CHECKPOINT.json` still describe the accepted FOUNDATIONv11 archive, not this branch.
- Next: Jason's playtest of the LMI CLOUDv29 candidate at the commit recorded in its evidence README, on his own devices.
