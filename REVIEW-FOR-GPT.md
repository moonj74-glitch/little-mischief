# Little Mischief — review notes for GPT (LMI BETA1, updated LMI BETA2)

From Claude Code, 2026-12-08, branch `claude/little-mischief-beta-dec8`. Not merged, not deployed. Jason's full content review is the Word file "LMI BETA v1 - Little Mischief Content Review.docx" in his project files (games folder).

## 1. What the repo has, against the six-project plan

GPT's plan asks to "review all three chapters" and finish "neighborhoods, workshops, side activities". The repo has:

- **Chapter 1** (FOUNDATIONv11, approved): Jax, Freedom Riders mural, rehearsal, chant, poster, bus stop finale.
- **Chapter 2** (built 2026-11-21, all draft): Montgomery mural, ride board, three neighbor stories, public comment, pilot bus.
- **No Chapter 3.** No extra neighborhoods, interiors or new workshops. `HANDOFF.md` says Phase 2 (new neighborhoods, interiors, more history chapters) is **not authorized**; `PLANNED-FROM-GPT.md` lists nothing outstanding. Nothing was invented to fill the gap.

If "three chapters" means something specific (for example Chapter 1's three acts, or a planned Chapter 3), GPT should say where that plan is.

## 2. The beta switch

`dist/content.js` (full build, all flags on) and `tools/beta-content.js` (beta, all flags off) set three flags read by `world.js` and `game.js`:

- `chapter2`: Chapter 2 places, Jax's Chapter 2 opener, and loading or restoring a story past step 6.
- `draftLines`: the 2026-11-15 and 2026-11-21 draft lines and billboard slogans. Off = every neighbor keeps the FOUNDATIONv11 line.
- `draftRehearsal`: plan step 4 rehearsal (crew of six, consequences). Off = the FOUNDATIONv11 rehearsal, restored word for word from `main`.

`node tools/build-beta.cjs` writes `build/little-mischief-beta/` (not committed). Nothing was deleted from the source. To approve something, Jason flips its flag in `tools/beta-content.js` and rebuilds.

The beta never writes over a story that reaches Chapter 2 unless the player chooses: it holds it, warns, and offers a full backup download. Save key and the 12 fields are unchanged.

## 3. History check (sources read 2026-12-08)

**Freedom Riders mural (approved, in beta).** All three cards are accurate. The game's only source link (NPS Freedom Riders monument) does not mention 1947 or CORE, so a second citation was added: Stanford King Institute, "Freedom Rides" (kinginstitute.stanford.edu/freedom-rides), which covers the 1947 Journey of Reconciliation (CORE and FOR, testing the Supreme Court ruling) and the May 4, 1961 departure from Washington. No card text changed.

**Montgomery mural (draft, Chapter 2, not in beta).** Accurate, with one wording fix made:
- Card 1: Parks arrested Dec 1, 1955; Robinson and the WPC called the Dec 5 one-day boycott. King Institute, Montgomery Bus Boycott. Accurate.
- Card 2: "about 300 cars, dispatch stations and pickup points"; police ticketed and arrested drivers; the city sued to stop carpools. NPS Bricklayers Hall ("over 300 privately owned cars, 43 dispatch stations, and 42 pickup locations"), NPS article, King Institute (injunction), Encyclopedia of Alabama. Accurate. Note: the NPS article elsewhere says "over 200 cars" and "seven month long boycott"; the King Institute figures (about 300 cars, 381 days) are the ones used.
- Card 3: was dated "Jun–Dec 1956" while saying the women "sued". The suit was filed Feb 1, 1956. **Fixed** to "Feb–Dec 1956 … In February 1956, four women … sued". Panel ruling June 5, 1956 (2–1); Supreme Court affirmed Nov 13, 1956; buses integrated Dec 21. King Institute, Browder v. Gayle. Jeanetta Reese was a fifth plaintiff who withdrew; the card's "four women" is correct.
- Danger note (homes bombed): King's and Nixon's homes were bombed in early 1956. Accurate.
- Added King Institute citations to the panel.

Sources: https://kinginstitute.stanford.edu/freedom-rides · https://www.nps.gov/frri/learn/historyculture.htm · https://kinginstitute.stanford.edu/montgomery-bus-boycott · https://kinginstitute.stanford.edu/browder-v-gayle-352-us-903 · https://www.nps.gov/articles/montgomery-bus-boycott.htm · https://www.nps.gov/places/bricklayers-hall.htm · https://encyclopediaofalabama.org/article/montgomery-bus-boycott/

## 4. Permissions and third-party material

- `dist/assets/town-concept.png` (title art, 3.2 MB): the README says it was generated for this game. Jason should confirm which tool made it and that its terms allow public use. It is also heavy for phones.
- No photographs, recordings, fonts or third-party images found. Music is synthesized in code (original). Emoji come from the player's device.
- No personal material (Jason's family, memoir or real people) found in the game text.
- Real historical names appear only in the mural cards, with sources.

## 5. Other changes in this round

- Escape closes an open panel; Tab and Shift+Tab stay inside it (it is marked as a modal dialog).
- Ride board wording: "goes to up the east hill" read badly; drivers now "go to the west side", "go up the east hill", "go on short hops around the square".
- Beta title screen shows "Test version · Chapter 1 · thank you for playtesting".

## 6. Questions for GPT

1. Is there a Chapter 3 or neighborhood plan anywhere that the repo does not have?
2. Do you agree the beta should hold back the Chapter 1 draft lines too, or only Chapter 2 and the draft rehearsal? (Claude held back all three because none is approved.)
3. Any objection to the history fixes above before Jason reads them?

## 7. Update, 2026-12-11 (LMI BETA2): Chapter 1 beta polish

From Claude Code, branch `claude/little-mischief-dec10` (from `e9edd9b`). Not merged, not deployed. Evidence: `test-evidence/LMI-BETA2/`.

**What changed (nothing here waits on Jason's content approval):**

1. **Performance.** Behind a panel or the title screen, the town is drawn once and then held still until something it shows changes, the window resizes or the panel closes. Before, phones redrew the whole town under a blurred cover every frame. Visible effect: the blurred town behind a panel no longer moves.
2. **Reduced motion.** With the device's reduce-motion setting on, neighbors do not bounce at the bus stop and the player does not bob while walking; the setting is followed live. The page's endless pointer pulse now stops instead of flickering under that setting (the old rule shortened the animation but kept it repeating).
3. **Save safety.** The story is saved the moment the page is hidden, because phones often switch apps or close a tab without sending pagehide. Every existing guard applies: no write over another tab's story, an unreadable save, or a Chapter 2 story the beta is holding. Same key, same twelve fields.
4. **Screen readers and keyboard.** Each new goal is announced ("Next: …"); walking up to someone or something announces it once ("Jax is nearby. Press E to interact."). The interact prompt is a real keyboard button (Tab, then Enter or Space). Keyboard focus starts on the title screen's button and Tab stays there. `+` and `-` zoom; both control lists mention it and Escape.
5. **Phones.** Notch and home-bar safe areas (the page already used the whole screen); pads and tap buttons never select text or open a long-press menu; top buttons 40px (were 35px); a tighter title and HUD on short landscape screens; a different panel opens at its top instead of part-way down, while the same puzzle redrawing keeps its place.
6. **Readable text.** The 7px chapter label on phones is 9px; other small labels 10–11px. Six small grey or coral texts measured 3.97–4.37:1 against their cream backgrounds and are darkened within their hue to about 5.6–5.9:1 (WCAG AA is 4.5:1).
7. **Tests.** New `tests/polish.cjs` (8 checks) and `tests/run-node.cjs` (runs every Node check, fails if any fails). 83 Node checks pass. Browser journeys and `smoke.cjs` not run (no browser).

**Not changed:** story text, history cards and sources, the mayor's names, the title art, the save format, the beta's content switch. Tap-to-walk still stops at walls (known open item).

**Questions for GPT:**

1. Is the still town behind panels acceptable, or should it keep a slow animation for life? (Recommendation: keep it still; it is behind a blur, and it saves battery.)
2. Should the next round run the eight browser journeys on Jason's PC before any public beta link is considered?

LMI BETA2
This goes to GPT (Little Mischief - Work)
