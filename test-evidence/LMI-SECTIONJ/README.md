# Section J expansion (directive J) — plain-Node battery

Run on Jason's PC (Windows 11, Git Bash, Node v26.13.1) on 2026-12-19, branch `local/lmi-roadmap-build`, base `43ae807`. Local only, not pushed. Browser/Playwright suites NOT run (per directive).

```
node --check: world.js game.js legality.js OK
== node tests/legality.cjs ==
PASS static: no storage/network APIs in legality.js; every table note and every wording constant carries the DRAFT marker
PASS globals probe: game.js is an IIFE (game.js:119-985) — open, button, BEATS, ledger, state, save, advance, rally, close, training are ALL unreachable from a later classic script; only window.MischiefSave/Tune/World are reachable
PASS pure module: all 35 table entries classify with their own tier and note; canonicalize maps 39 raw data-act values and refuses unclassified acts; storage untouched
PASS scoreSession arithmetic (lawful 0 / risky 1 / unlawful-in-fiction 2, unknown ids skipped and counted) and warningFor threshold behavior at WARN_AT=3
PASS recorder fills the session from raw panel events (incl. rehearsal round parsed from the panel title); the Town Hearing scene renders pure, shows the warning exactly at the threshold, and never reads or writes storage
PASS full boot (rehearsal): recorder captures all six train choices with correct rounds through the real handler, the game still advances to step 3, and the hearing panel renders in the sandbox with the warning at score 4
PASS full boot (finale): finale:reckless classifies risky and the game keeps its warning-and-retry; try-finale is not recorded; finale:care classifies lawful; the game still completes the chapter
PASS full boot (mural + poster press): history stops record as mural:stop, the slogan select as poster:slogan, print as poster:print; the game still saves its own progress normally
PASS full boot (hearing handler): missing/incomplete legality API is a no-op without throwing; present API opens the Town Hearing through the real game handler
PASS static: all 25 new wording constants carry the DRAFT marker above them; every new table row (8 laws, 50 states, 6 process steps, 4 worksheet steps, 3 escalation links, 3 problem paragraphs, 1 cost note) carries it on its line; the new game.js buttons are marked DRAFT
PASS jurisdiction ledger: all 35 table actions carry a federal/state/county level, raw acts resolve, unclassified ids skip, and the Town Hearing marks every row with its level
PASS law library: 8 entries across federal/state/county with explicit jurisdiction distinctions, every entry linking an https official source, footer intact, storage untouched
PASS advocate worksheet: find-the-law steps, organizing, permits, clerk-pushback escalation (mayor → governor → FBI for discrimination) with official links only, a 50-state drop-down whose change event rewrites the official-links region, storage untouched
PASS arrest-as-chosen-cost: six-step fictional process, the choice recorded only in a never-scored chosen-costs log shown by the Town Hearing, reset clears it, no violence rewarded, storage untouched
PASS full boot (chosen cost): arrest-cost opens the process, cost:arrest opens the confirmation through the real handler while the recorder logs the cost, and nothing writes the save
PASS become-the-problem scenario: panel renders with the warning verbatim, and the Town Hearing offers it exactly at WARN_AT
PASS full boot (problem scenario + fail-closed): the scenario opens through the real handler; all five new acts are no-ops without throwing when the module is absent
PASS hearing-guard return-shape hardening: null/empty/mistyped returns no longer throw and no longer open the panel, well-formed and present-API routes still open it, and the new handlers fail closed the same way

18 legality checks passed
== node tests/logic.cjs ==
PASS character, renderer and first mission
PASS interactive historical mural
PASS three-step nonviolence rehearsal
PASS original chant workshop and rhythm
PASS interactive poster workshop
PASS branching finale, safe exit, state persistence
== node tests/regression.cjs ==
PASS mural stops and BRING THE LESSON HOME work when the panel itself carries data-history
PASS notice board shows whichever of the three slogans the player printed
PASS older and unusual saves: saved slogan restored, missing or unknown slogan falls back, no poster stays blank
PASS starting a new story returns the board to NOTICE BOARD
== node tests/backup.cjs ==
PASS validation accepts steps 0 to 14 (both chapters), keeps every durable field, defaults missing ones and copies only known fields
PASS 57 refused files (malformed, wrong shape, wrong game, future version, bad types and ranges, oversize, unsafe properties, read failure) changed neither memory nor stored bytes
PASS backups for steps 0 to 6 restore exactly: stored bytes, memory, quest, town flags and position; unknown properties are dropped
PASS 6 legacy save shapes (fixtures) load, save, export and restore with defaults filled and the notice-board fallback kept
PASS imported text is escaped in the preview and the ledger and never reaches the notice board unless it is a known slogan
PASS download writes a small envelope (game, kind, format 1, date, story) with the LIVE position and changes nothing
PASS cancelling at the confirmation, or closing the preview, keeps the current story and cancels the pending restore
PASS choosing a new file invalidates the earlier preview and confirmation, including a slow earlier read
PASS repeated imports each replace the story cleanly
PASS restore persists first, then switches the live story; later autosave and pagehide save the restored story
PASS a storage write failure during restore leaves stored bytes and the live story unchanged
PASS 10 unreadable stored saves survive startup, play, autosave and pagehide byte for byte; only New Story or Restore replaces them
PASS a storage read failure at startup blocks every write, keeps the stored story and still allows a backup download
PASS an autosave write failure keeps the last good save, warns the player, and recovers when storage works again
PASS loading and leaving without playing writes nothing
PASS a second tab changing the story stops this tab’s autosave and pagehide save until reload or an explicit choice

16 backup checks passed
== node tests/ink.cjs ==
PASS each of the three inks, with each of the three slogans, colours the notice board writing and keeps doing so on repaint
PASS the chosen ink survives leaving and returning, a restart, and a backup restored into an empty browser; New Story clears it
PASS the existing LMI CLOUDv26 downloaded backup file restores with its mint ink on the board
PASS default and older saves: saved ink is used, a missing ink takes the default, an unknown slogan keeps its fallback, an empty board stays grey
PASS 18 unknown or hostile ink values were refused as backups, kept untouched in storage, and never drawn

5 ink checks passed
== node tests/wayfinding.cjs ==
PASS at the start the marker over Jax is in view, so no pointer is shown
PASS from each stop the next one is off screen, a pointer appears, and a player pressing only what it suggests arrives by a near-direct route
PASS from 370 standing positions across town the pointer never covers the quest card
PASS with the camera turned, tilted and zoomed, and on a 390×844 touch screen, a player following the screen arrived on all 30 legs (24 of them started with the pointer)
PASS the page pointer shows the stop name and direction, hides behind panels, on the title screen and when the story is finished
PASS the mural, print yard, chant corner and academy sign are drawn; lettering has a sans-serif fallback; the new objects change no saved position
PASS prompts say TALK, LOOK or READ, touch screens say TAP, the sound button shows its state, the welcome matches the story, and walking keys still work after clicking a top-bar button

7 wayfinding checks passed
== node tests/chant.cjs ==
PASS the beat window, the visual pulse, and the tune: one more part per chapter, all in C major, Jo’s pulse and the call and answer
PASS untimed: the numbered pads in order, however slowly, finish the chant exactly as before, in silence
PASS timed: a tap lights the beat that is pulsing, early or late within reason, in any order; misses and repeats cost nothing
PASS 300 off-beat taps and forty minutes of waiting change nothing; leaving and returning starts fresh; it still finishes
PASS a tap counts on the press and only once; Space taps unless another button has focus; held keys and other panels are left alone
PASS each pad glows on its own beat and fades before the next; the finished chant is shown as Jo’s call and the neighbors’ answer, bar by bar
PASS no audio exists until the player turns it on; sounds are scheduled ahead and on the beat; panels duck it; mute and a hidden tab silence it
PASS each chapter adds to what is heard in town; finishing a chapter chimes; a browser with no audio still plays the whole chant

8 chant checks passed
== node tests/town.cjs ==
PASS Pip, Ari and Em are home, then with Jo after the chant, then at the bus stop with four more: the ending’s seven allies
PASS after printing, three posters, the hand-held signs and the crew’s banner appear in the chosen ink; the timetable stays cancelled
PASS the billboard escalates: ORDER IS GREAT!, BUSES ARE A FAD!, CHANTING IS NOISE!, POSTERS ARE CLUTTER!, UNAUTHORIZED FUN!
PASS each painted stop shows its card once on stepping on, again after stepping off; not on the title screen or behind a panel
PASS Jax, Jo, Ms. Dot, Pip, Ari, Em and the mayor each have lines that change with the story; story panels and the finale prompt are unchanged
PASS at every step of all three chapters, each neighbor and place opens a titled panel without an error
PASS where neighbors stand and what they say comes from the chapter alone; the save format is unchanged
PASS chapter 3 opens from Jax; a stretched chart and a cherry-picked night are turned back; three checkable facts go on the air; the ledger counts 3 / 7
PASS the records desk, the café letter and the final vote each turn back tempting answers with reasons; Route 7 changes the signs and the ledger reaches 7 / 7
PASS Radio Mischief and the café can be walked into and out of; walls and furniture hold; the save stays outside; restore starts outside
PASS town decor (planters, the pilot bus) still draws with rooms in the game
PASS the press room reprints the poster in a new slogan and ink, the town board follows, and the Chant Forge makes a new chant, all without moving the story
PASS The Stacks re-reads the murals already seen (Montgomery only once reached), The Nest replays the rehearsal without moving the story, and its planning wall opens the ledger
PASS City Hall’s offices: the agenda and the mayor’s desk change with the story, the clerk talks, and nothing is saved but the door
PASS at every step 0–20 the place the pointer leads to opens its scene (the registry and the goals agree)
PASS the planters on the square can be watered one by one, counted, and never twice; the story does not move
PASS Pip, Ari and Em keep a schedule after chapter 1, with their own lines on errands, and whoever the story needs stays put
PASS the 504 Sit-in, Alcatraz and Delano grape strike binders (drafts) are on The Stacks’ shelf after Chapter 2, with their NPS sources, and never move the story
PASS Route 7 appears after the Chapter 3 finale, rides to a walkable Hillside, and back to the square with the story untouched
PASS the call-in phones check listeners’ claims against Ari’s tally after the segment airs, round after round, without saving anything
PASS the Chant Forge practises call and response with the player’s own chant: four bars, clear feedback, sung bar by bar, nothing saved
PASS the proof table lays out a meeting flyer with reasons for weak choices, proofs it in the poster’s own slogan and ink, and saves nothing
PASS the volunteer roster in The Nest refuses every wrong pick with a reason, fills four jobs from what neighbors said, and saves nothing
PASS the records cabinet asks four questions about the town, explains every wrong record, and saves nothing
PASS after Chapter 1, Ms. Dot, Jo, Ari and Jax react to the slogan, ink, chant and finale already in the save
PASS gentler presentation adds a heads-up before real history, then shows it word for word; it is stored apart from the save

26 town checks passed
== node tests/tapwalk.cjs ==
PASS a tap picks exactly the ground point drawn under it, for any camera angle and on a phone-sized screen; the sky picks nothing
PASS tapping open ground walks the player there and stops; a few pixels of finger wobble still counts as a tap
PASS dragging turns the camera without walking; tapping a person within reach talks to them; from far away it walks toward them
PASS a walking key, the on-screen arrows, opening a panel, or reaching a wall each end a tap-walk
PASS tap-to-walk keeps the save format: only the player’s position is recorded, as before

5 tap-to-walk checks passed
```
