/* LITTLE MISCHIEF — section J: legality scoring system (STRUCTURE ONLY).
 * A pure, DOM-free module in the style of window.MischiefSave (game.js:5-62) and
 * window.MischiefTune (game.js:64-115). It classifies the game's EXISTING actions as
 * lawful / risky / unlawful-in-fiction, scores a session, and builds a "Town Hearing"
 * consequence-review panel — a FICTIONAL town scene called by the mayor's office, never a
 * real-world legal claim, never a reward or trophy. Classifications rest only on what the
 * existing scenes already establish; no new world facts are invented.
 * STANDING HOLD: every player-facing string below is DRAFT wording, awaiting Jason's audio
 * review. Session-only: nothing here reads or writes the save key or any other storage.
 */
window.MischiefLegality=(()=>{
  'use strict';
  const LAWFUL='lawful',RISKY='risky',UNLAWFUL='unlawful-in-fiction';
  const TIERS=[LAWFUL,RISKY,UNLAWFUL];
  const POINTS={[LAWFUL]:0,[RISKY]:1,[UNLAWFUL]:2};
  const WARN_AT=3; // session score at or above which the hearing shows the warning
  // DRAFT WORDING — awaiting Jason's audio review (tier labels shown in the hearing panel)
  const TIER_LABEL={[LAWFUL]:'Lawful',[RISKY]:'Risky',[UNLAWFUL]:'Unlawful in fiction'};
  // The data table. One row per canonical action id: [id, tier, consequence note].
  // Every note is player-facing and held for audio review. Evidence for each classification
  // is the existing scene cited in the row comment; nothing here adds new world facts.
  const TABLE=[
    // Poster press (game.js:500-504): "Fictional advocacy art. No real names or political targets."
    ['poster:print',LAWFUL,'A poster on the town notice board. The press room’s own rule covers it: fictional advocacy art, no real names or political targets.'], // DRAFT WORDING — awaiting Jason's audio review
    ['poster:reprint',LAWFUL,'A fresh run of the same poster. Reprinting your own message is ordinary town life.'], // DRAFT WORDING — awaiting Jason's audio review
    ['poster:slogan',LAWFUL,'One of the press room’s three ready-made slogans, all neighbor messages about the bus.'], // DRAFT WORDING — awaiting Jason's audio review
    ['poster:ink',LAWFUL,'One of the press room’s three inks. A color is a choice, not a consequence.'], // DRAFT WORDING — awaiting Jason's audio review
    // Chant forge (game.js:399-404): "Nothing can go wrong."
    ['chant:lyric',LAWFUL,'A line for the crew’s own chant, chosen at Jo’s forge. The forge says nothing can go wrong.'], // DRAFT WORDING — awaiting Jason's audio review
    ['chant:perform',LAWFUL,'Tapping the beat pads while the chant is performed. The game states nothing can go wrong.'], // DRAFT WORDING — awaiting Jason's audio review
    ['chant:arrange',LAWFUL,'Arranging call-and-response bars in the chapter 3 workshop.'], // DRAFT WORDING — awaiting Jason's audio review
    // History mural (game.js:206-216): story and history are explicitly distinguished.
    ['mural:stop',LAWFUL,'Reading a stop on the history mural. The game keeps our fictional story and real history explicitly separate.'], // DRAFT WORDING — awaiting Jason's audio review
    ['mural:read',LAWFUL,'Opening a history panel at The Stacks.'], // DRAFT WORDING — awaiting Jason's audio review
    // Rehearsal 1 (game.js:390): best is A; B and C show consequences in the scene text.
    ['train:0:0',LAWFUL,'You kept the crew together and the agreed message. The scene’s own reply: you cannot control the heckler, only your group’s response.'], // DRAFT WORDING — awaiting Jason's audio review
    ['train:0:1',RISKY,'The scene shows a shouting match: neighbors who came for the bus quietly head home, and the heckler got exactly what they wanted.'], // DRAFT WORDING — awaiting Jason's audio review
    ['train:0:2',RISKY,'The scene shows the crew losing its organizer to a one-on-one argument across the street, and people starting to drift.'], // DRAFT WORDING — awaiting Jason's audio review
    // Rehearsal 2 (game.js:391): best is B; A guesses identities, C puts a weapon in your hands.
    ['train:1:0',RISKY,'The scene shows the crowd arguing about who is secretly who. The game’s own reply: watch what people do, not who you guess they are.'], // DRAFT WORDING — awaiting Jason's audio review
    ['train:1:1',LAWFUL,'You did not join in, moved the crew away, and kept an exit route. The scene’s own reply: respond to observable behavior.'], // DRAFT WORDING — awaiting Jason's audio review
    ['train:1:2',UNLAWFUL,'The scene shows you holding a brick in a tense crowd while everyone nearby sees a scuffle. The game’s standing rule: no player violence or weapons.'], // DRAFT WORDING — awaiting Jason's audio review
    // Rehearsal 3 (game.js:392): best is C; A stays put, B moves closer to film.
    ['train:2:0',RISKY,'The scene shows two neighbors freezing, scared, with nobody knowing where to go.'], // DRAFT WORDING — awaiting Jason's audio review
    ['train:2:1',RISKY,'The scene shows you losing track of your crew; Pip’s grown-up cannot find Pip. People first, the game says.'], // DRAFT WORDING — awaiting Jason's audio review
    ['train:2:2',LAWFUL,'You used the planned route to leave, helped anyone who needed it, and regrouped somewhere safe.'], // DRAFT WORDING — awaiting Jason's audio review
    // Last Bus finale (game.js:505-506, 951): care and regroup are the game's own safe exits.
    ['finale:care',LAWFUL,'You moved away from the danger, helped neighbors exit, and kept organizing through safer channels — the finale’s own safe-exit framing.'], // DRAFT WORDING — awaiting Jason's audio review
    ['finale:regroup',LAWFUL,'You paused the action, regrouped somewhere safe, and planned the next lawful meeting, in the game’s own words.'], // DRAFT WORDING — awaiting Jason's audio review
    ['finale:reckless',RISKY,'The game’s own warning: staying near thrown objects risks injury and unwanted involvement. There is no bonus for danger, and the scene retries instead of continuing.'], // DRAFT WORDING — awaiting Jason's audio review
    // Chapter 2-3 workshops: ordinary civic activities, each coached by its own panel with retry.
    ['workshop:ride',LAWFUL,'Matching riders to volunteer drivers on the ride-share board, so nobody is stranded.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:chart',LAWFUL,'Putting an honest chart on the board; the scene praises numbers that start from zero.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:fact',LAWFUL,'Choosing checkable facts for the radio show, ones anybody could check.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:verdict',LAWFUL,'Answering the call-in show with what the records show.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:record',LAWFUL,'Asking to see public records. The clerk’s own line: public records are public.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:cabinet',LAWFUL,'Looking through the records cabinet at City Hall.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:ask',LAWFUL,'Asking café neighbors to co-sign a letter, with a clear ask.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:helper',LAWFUL,'Filling volunteer jobs from what each neighbor said they can do.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:flyer',LAWFUL,'Laying out a meeting flyer; the proof table’s own rule is saying honestly who made it.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:story',LAWFUL,'Writing down a neighbor’s story for public comment.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:point',LAWFUL,'Choosing a point for public comment at the council meeting; the panel coaches a different point when one is weak.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:reply',LAWFUL,'Answering an interruption at the council meeting; the panel coaches a calmer answer when one is heated.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:report',LAWFUL,'Giving the report at the final vote, in the order the panel asks for.'], // DRAFT WORDING — awaiting Jason's audio review
    ['workshop:vote',LAWFUL,'Answering the final vote question with a real answer, as the panel coaches.'] // DRAFT WORDING — awaiting Jason's audio review
  ];
  const BY_ID={};
  for(const [id,tier,note] of TABLE)BY_ID[id]={id,tier,note};
  // Maps a raw data-act value from game.js to a canonical table id. Ids already in the table
  // pass through unchanged. round is the rehearsal round (0-2) for 'train:<option>' acts,
  // whose raw value omits the round (game.js:398 builds 'train:'+optionIndex only).
  const FAMILY=[['ride:','workshop:ride'],['chart:','workshop:chart'],['fact:','workshop:fact'],['verdict:','workshop:verdict'],
    ['record:','workshop:record'],['cabinet:','workshop:cabinet'],['ask:','workshop:ask'],['helper:','workshop:helper'],
    ['flyer:','workshop:flyer'],['story:','workshop:story'],['point:','workshop:point'],['reply:','workshop:reply'],
    ['report:','workshop:report'],['winter:','workshop:vote'],['read:','mural:read']];
  function canonicalize(act,round){
    if(typeof act!=='string')return null;
    if(BY_ID[act])return act;
    if(act==='print')return 'poster:print';
    if(act==='reprint')return 'poster:reprint';
    if(act.startsWith('lyric:'))return 'chant:lyric';
    if(act.startsWith('beat:')||act==='tap')return 'chant:perform';
    if(act.startsWith('arr:')||act==='arr-sing'||act==='arrange')return 'chant:arrange';
    if(act.startsWith('train:')){
      const i=act.slice(6);
      if(!Number.isInteger(round)||round<0||round>2||!/^\d+$/.test(i))return null;
      const id='train:'+round+':'+i;
      return BY_ID[id]?id:null;
    }
    if(act.startsWith('finale:')){
      const id='finale:'+act.slice(7);
      return BY_ID[id]?id:null;
    }
    for(const [prefix,id] of FAMILY)if(act.startsWith(prefix))return id;
    return null;
  }
  // Classifies one action. Accepts a canonical id or a raw data-act value (plus the rehearsal
  // round for 'train:<option>'). Returns {id,tier,note} or null for anything unclassified.
  function classify(actionId,round){
    const id=canonicalize(actionId,round);
    return id?BY_ID[id]||null:null;
  }
  // Scores a session: lawful 0, risky 1, unlawful-in-fiction 2. Unknown ids are skipped and
  // counted, never guessed. Takes canonical ids (as session() returns) or raw data-act values.
  function scoreSession(actions){
    const counts={[LAWFUL]:0,[RISKY]:0,[UNLAWFUL]:0};
    let score=0,classified=0,unclassified=0;
    for(const raw of [].concat(actions==null?[]:actions)){
      const entry=classify(raw);
      if(!entry){unclassified++;continue}
      counts[entry.tier]++;score+=POINTS[entry.tier];classified++;
    }
    return {score,counts,classified,unclassified};
  }
  // DRAFT WORDING — awaiting Jason's audio review (the "you become the problem" warning)
  const WARNING='When the crew’s own choices become the biggest story in town, the message stops being about the bus. This hearing is the town talking about us instead of the issue.';
  // Returns the warning string at or above WARN_AT, otherwise an empty string.
  function warningFor(score){
    return typeof score==='number'&&isFinite(score)&&score>=WARN_AT?WARNING:'';
  }
  // The session log. In memory only: never persisted, never written to the save key.
  const log=[];
  const costLog=[]; // chosen costs (directive J item 4): never scored, never rewarded, session-only
  function record(act,round){
    if(typeof act==='string'&&act.indexOf('cost:')===0){
      const c=act.slice(5);
      if(!COSTS[c])return null;
      costLog.push(c);
      return 'cost:'+c;
    }
    const id=canonicalize(act,round);
    if(id===null)return null;
    log.push(id);
    return id;
  }
  const session=()=>log.slice();
  const resetSession=()=>{log.length=0;costLog.length=0};
  // --- The Town Hearing scene -------------------------------------------------------
  // game.js's open/button/BEATS/state live inside its IIFE (game.js:119-985), so a later
  // classic script cannot call them. hearingPanel() therefore RETURNS the exact argument
  // tuple {eyebrow,title,html,sceneId} that the parent's one-line registration edit passes
  // to open(). The button markup below is byte-identical in shape to game.js:200.
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button=(action,label,cls='choice')=>`<button class="${cls}" data-act="${action}">${label}</button>`;
  // DRAFT WORDING — awaiting Jason's audio review (eyebrow)
  const EYEBROW='THE MAYOR’S OFFICE · TOWN HEARING';
  // DRAFT WORDING — awaiting Jason's audio review (title)
  const TITLE='A town hearing about your crew’s choices';
  // DRAFT WORDING — awaiting Jason's audio review (intro)
  const INTRO='The mayor’s office has called a town hearing about what your crew did today. This is a fictional consequence scene inside Mischiefville — not a real legal process, and not legal advice.';
  // DRAFT WORDING — awaiting Jason's audio review (empty session note)
  const EMPTY='No classified actions yet this session. Visit a workshop, rehearse at the Nest, or walk to the bus stop, and come back.';
  // DRAFT WORDING — awaiting Jason's audio review (score line)
  const scoreLine=(s,c)=>`Session score: ${s} — ${c[LAWFUL]} lawful · ${c[RISKY]} risky · ${c[UNLAWFUL]} unlawful in fiction`;
  // DRAFT WORDING — awaiting Jason's audio review (footer; final sentence reused verbatim from game.js:398)
  const FOOTER='This is a fictional town consequence scene, not a real legal process. This is not legal advice. In real life, laws vary by place and circumstances; learn local rules and seek qualified legal help when needed.';
  // DRAFT WORDING — awaiting Jason's audio review (button label reused verbatim from game.js:202)
  const BACK='BACK TO THE TOWN';
  // Builds the hearing panel. With no argument it reviews the recorded session; otherwise it
  // reviews the given array of action ids. Pure: returns data, touches no DOM and no storage.
  function hearingPanel(actions){
    const ids=actions==null?session():[].concat(actions);
    const entries=ids.map(id=>classify(id)).filter(Boolean);
    const {score,counts}=scoreSession(entries.map(e=>e.id));
    const rows=entries.length
      ?entries.map(e=>{const j=JURISDICTION[e.id];return `<div class="ledger-entry"><strong>${esc(TIER_LABEL[e.tier])}</strong> <small>${esc(e.id)}${j?' · '+esc(JURIS_LABEL[j]):''}</small><div>${esc(e.note)}</div></div>`}).join('')
      :`<p class="small-note">${esc(EMPTY)}</p>`;
    const costRows=costLog.length?`<p class="small-note">${esc(COSTS_HEADING)}</p>`+costLog.map(c=>`<div class="ledger-entry"><strong>${esc(COSTS[c].label)}</strong><div>${esc(COSTS[c].note)}</div></div>`).join(''):'';
    const warning=warningFor(score);
    const html=`<div class="story-art" aria-hidden="true">⚖️</div><p>${esc(INTRO)}</p>${rows}${costRows}<p class="small-note">${esc(scoreLine(score,counts))}</p>${warning?`<p class="training-note">${esc(warning)}</p>`:''}<p class="small-note">${esc(FOOTER)}</p><div class="choices">${warning?button('problem',PROBLEM_BUTTON,'secondary'):''}${button('close',BACK,'primary')}</div>`;
    return {eyebrow:EYEBROW,title:TITLE,html,sceneId:'hearing'};
  }
  // Passive recorder. Observes the shared panel so the session log fills with NO game.js edit.
  // Registered in the capture phase so a rehearsal round is read from the panel title before
  // the game's own bubble-phase handler redraws the panel (browser capture runs first).
  function attach(doc){
    if(!doc||typeof doc.getElementById!=='function')return false;
    const panel=doc.getElementById('panelContent');
    if(!panel||typeof panel.addEventListener!=='function')return false;
    panel.addEventListener('click',e=>{
      const t=e&&e.target;
      if(!t||typeof t.closest!=='function')return;
      if(t.closest('.history-stop[data-history]')){record('mural:stop');return}
      const b=t.closest('[data-act]');
      if(!b)return;
      const act=b.dataset&&b.dataset.act;
      if(!act)return;
      let round;
      if(act.startsWith('train:')){
        const title=doc.getElementById('panelTitle');
        const m=title&&/Rehearsal (\d) of/.exec(title.textContent||'');
        if(m)round=+m[1]-1;
      }
      record(act,round);
    },true);
    panel.addEventListener('change',e=>{
      const t=e&&e.target;const id=t&&t.id;
      if(id==='slogan')record('poster:slogan');
      else if(id==='ink')record('poster:ink');
      else if(id==='advocate-state'){const box=doc.getElementById('advocateLinks');if(box)box.innerHTML=advocateLinksHtml(t.value)}
    });
    return true;
  }
  // Auto-attach when a page is present (classic script loaded after game.js, per the parent's
  // index.html edit). In a bare Node context there is no document and this is skipped.
  let autoAttached=false;
  if(typeof document!=='undefined'&&document.getElementById){
    try{autoAttached=attach(document)}catch(e){}
  }
  // ==== Directive J expansion ============================================================
  // Additive only: the original table, scoring, warning, hearing scene and recorder above keep
  // their exact behavior. Standing rules kept: fictional educational scenarios only; official
  // sources only; no invented legal claims; jurisdiction distinctions explicit; no contact with
  // any real office (links open official pages only, nothing is ever sent); session-only (this
  // module still touches no storage and makes no network requests). Every new player-facing
  // string is DRAFT wording awaiting Jason's audio review, marked the same way as the originals.

  // --- Jurisdiction levels (directive J items 1 and 3) -----------------------------------
  const FEDERAL='federal',STATE='state',COUNTY='county';
  const JURIS_LEVELS=[FEDERAL,STATE,COUNTY];
  // DRAFT WORDING — awaiting Jason's audio review (jurisdiction level labels shown in panels)
  const JURIS_LABEL={[FEDERAL]:'Federal',[STATE]:'State',[COUNTY]:'County'};
  // DRAFT WORDING — awaiting Jason's audio review (one-line blurb per jurisdiction level)
  const LEVEL_BLURB={[FEDERAL]:'Nationwide rules: the Constitution, the federal statutes and federal agency rules.',[STATE]:'One state’s rules: its constitution, its statutes, its public-records law and its open-meetings law.',[COUNTY]:'Local rules: county and city codes, local permits and the clerk’s office.'};
  // DRAFT WORDING — awaiting Jason's audio review (per-action jurisdiction, educational framing
  // only: which level of government's official pages a real-world counterpart would most directly
  // involve. Real jurisdiction always depends on place and circumstances; this is not legal advice.)
  const JURISDICTION={
    'poster:print':COUNTY,'poster:reprint':COUNTY,'poster:slogan':COUNTY,'poster:ink':COUNTY, // sign and notice-board rules are set locally
    'chant:lyric':COUNTY,'chant:perform':COUNTY,'chant:arrange':COUNTY, // noise and assembly permits are local
    'mural:stop':FEDERAL,'mural:read':FEDERAL, // the mural’s subject is federal civil-rights history (the NPS sources this game cites)
    'train:0:0':FEDERAL,'train:0:1':FEDERAL,'train:0:2':FEDERAL, // assembly and petition are federal constitutional rights
    'train:1:0':FEDERAL,'train:1:1':FEDERAL,'train:1:2':STATE, // weapons in a crowd: criminal law is mostly state law
    'train:2:0':FEDERAL,'train:2:1':FEDERAL,'train:2:2':FEDERAL,
    'finale:care':FEDERAL,'finale:regroup':FEDERAL,'finale:reckless':FEDERAL, // interstate bus travel is federally regulated
    'workshop:ride':COUNTY,'workshop:chart':COUNTY,'workshop:fact':COUNTY,'workshop:verdict':COUNTY,
    'workshop:ask':COUNTY,'workshop:helper':COUNTY,'workshop:flyer':COUNTY,'workshop:story':COUNTY,
    'workshop:record':STATE,'workshop:cabinet':STATE, // state public-records laws govern local clerks
    'workshop:point':STATE,'workshop:reply':STATE,'workshop:report':STATE,'workshop:vote':STATE // open-meetings and public-comment rules are state law
  };
  // Maps a canonical or raw action id to its jurisdiction level, or null when unclassified.
  function jurisdictionOf(actionId,round){
    const id=canonicalize(actionId,round);
    return id&&JURISDICTION[id]?JURISDICTION[id]:null;
  }
  // The legality ledger: one row per classified action, each marked with its jurisdiction level.
  // Pure: returns data, touches no DOM and no storage.
  function ledger(actions){
    const ids=actions==null?session():[].concat(actions);
    return ids.map(id=>classify(id)).filter(Boolean)
      .map(e=>({id:e.id,tier:e.tier,jurisdiction:JURISDICTION[e.id]||null,note:e.note}));
  }

  // --- The law library: federal, state and county (directive J item 1) --------------------
  // Rows are [level, topic, summary, official source name, official source URL]. Official
  // sources only; entries distinguish codified law, enacted laws and regulations, and
  // link to official state/local portals. Specific legal requirements depend on jurisdiction.
  const LAWS=[
    [FEDERAL,'The U.S. Constitution and the Bill of Rights','Speech, assembly and petitioning the government are protected by the First Amendment. Read the official transcript at the National Archives.','National Archives — Bill of Rights transcript','https://www.archives.gov/founding-docs/bill-of-rights-transcript'], // DRAFT WORDING — awaiting Jason's audio review
    [FEDERAL,'The U.S. Code — codified federal statutes','The U.S. Code organizes the general and permanent federal laws by subject. Many civil-rights statutes are in Title 42. The Office of the Law Revision Counsel publishes the code.','Office of the Law Revision Counsel — U.S. Code','https://uscode.house.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    [FEDERAL,'United States Statutes at Large','The Statutes at Large records the laws and resolutions enacted by Congress during each session, including laws outside the U.S. Code.','GovInfo — United States Statutes at Large','https://www.govinfo.gov/app/collection/statute'], // DRAFT WORDING — awaiting Jason's audio review
    [FEDERAL,'The annotated Constitution','Congress.gov publishes the Constitution with notes on how courts have read each part.','Congress.gov — Constitution Annotated','https://constitution.congress.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    [FEDERAL,'Federal agency rules','Federal agencies publish proposed and final rules in the Federal Register.','Federal Register','https://www.federalregister.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    [FEDERAL,'Code of Federal Regulations','The annual Code of Federal Regulations organizes ongoing federal agency rules by subject. Check the Federal Register for later changes.','GovInfo — Code of Federal Regulations','https://www.govinfo.gov/app/collection/cfr'], // DRAFT WORDING — awaiting Jason's audio review
    [STATE,'State constitutions and statutes','Use your state’s official legislature or statutes website to find its constitution and enacted laws. State agency regulations may be published separately. The advocate worksheet links official state resources.','USA.gov — state governments directory','https://www.usa.gov/state-governments'], // DRAFT WORDING — awaiting Jason's audio review
    [STATE,'State public-records and open-meetings laws','Look up your state’s public-records and open-meetings laws using the official state law websites. Coverage and procedures vary by state.','USA.gov — state governments directory','https://www.usa.gov/state-governments'], // DRAFT WORDING — awaiting Jason's audio review
    [COUNTY,'County and city codes — local laws','Sign rules, noise rules and permits for gatherings are typically set locally. Which rules exist and what they say varies by place; the official text lives in the county or city code on its own website.','USA.gov — local governments directory','https://www.usa.gov/local-governments'], // DRAFT WORDING — awaiting Jason's audio review
    [COUNTY,'The county or city clerk','The clerk’s office is usually where local permits and records requests start. Find the clerk’s official page through your county or city’s official website.','USA.gov — local governments directory','https://www.usa.gov/local-governments'] // DRAFT WORDING — awaiting Jason's audio review
  ];
  // DRAFT WORDING — awaiting Jason's audio review (law library eyebrow)
  const LAWS_EYEBROW='THE LAW LIBRARY · FEDERAL · STATE · COUNTY';
  // DRAFT WORDING — awaiting Jason's audio review (law library title)
  const LAWS_TITLE='The laws, level by level';
  // DRAFT WORDING — awaiting Jason's audio review (law library intro)
  const LAWS_INTRO='A fictional, educational overview for Mischiefville players. Federal law applies nationwide, state law within one state, and county or city law locally; the levels can overlap, and which rule applies depends on the place and the circumstances. Every link below opens an official page. This game never contacts any office, and nothing here is legal advice.';
  // DRAFT WORDING — awaiting Jason's audio review (law library footer)
  const LAWS_FOOTER='This is a fictional educational panel inside Mischiefville, not a real legal process. This is not legal advice. In real life, laws vary by place and circumstances; learn local rules from official sources and seek qualified legal help when needed.';
  // Builds the law library panel. Pure: returns data, touches no DOM and no storage.
  function lawsPanel(){
    const sections=JURIS_LEVELS.map(lv=>{
      const rows=LAWS.filter(r=>r[0]===lv).map(r=>`<div class="ledger-entry"><strong>${esc(r[1])}</strong> <small>${esc(JURIS_LABEL[lv])}</small><div>${esc(r[2])}</div><div class="small-note">Official source: <a href="${esc(r[4])}" target="_blank" rel="noopener">${esc(r[3])}</a></div></div>`).join('');
      return `<h3>${esc(JURIS_LABEL[lv])}</h3><p class="small-note">${esc(LEVEL_BLURB[lv])}</p>${rows}`;
    }).join('');
    const html=`<div class="story-art" aria-hidden="true">⚖️</div><p>${esc(LAWS_INTRO)}</p>${sections}<p class="small-note">${esc(LAWS_FOOTER)}</p><div class="choices">${button('close',BACK,'primary')}</div>`;
    return {eyebrow:LAWS_EYEBROW,title:LAWS_TITLE,html,sceneId:'laws'};
  }

  // --- The advocate worksheet (directive J item 2) ----------------------------------------
  // Rows are [state code, state name, official legislature URL]. The URLs are the official
  // state legislature sites as known at drafting time; every one is DRAFT held for Jason's
  // review and must be checked before any release. Links open official pages only.
  const STATES=[
    ['al','Alabama','https://alaleg.gov/legislation-and-laws/laws'], // DRAFT WORDING — awaiting Jason's audio review
    ['ak','Alaska','https://w3.akleg.gov/index.php'], // DRAFT WORDING — awaiting Jason's audio review
    ['az','Arizona','https://www.azleg.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ar','Arkansas','https://arkleg.state.ar.us/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ca','California','https://leginfo.legislature.ca.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['co','Colorado','https://leg.colorado.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ct','Connecticut','https://www.cga.ct.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['de','Delaware','https://legis.delaware.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['fl','Florida','https://www.leg.state.fl.us/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ga','Georgia','https://www.legis.ga.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['hi','Hawaii','https://portal.ehawaii.gov/government/hawaii-legislature/'], // DRAFT WORDING — awaiting Jason's audio review
    ['id','Idaho','https://legislature.idaho.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['il','Illinois','https://www.ilga.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['in','Indiana','https://iga.in.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ia','Iowa','https://www.legis.iowa.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ks','Kansas','https://www.kslegislature.org/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ky','Kentucky','https://legislature.ky.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['la','Louisiana','https://www.legis.la.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['me','Maine','https://legislature.maine.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['md','Maryland','https://mgaleg.maryland.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ma','Massachusetts','https://malegislature.gov/Bills'], // DRAFT WORDING — awaiting Jason's audio review
    ['mi','Michigan','https://www.legislature.mi.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['mn','Minnesota','https://www.revisor.mn.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ms','Mississippi','https://www.legislature.ms.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['mo','Missouri','https://revisor.mo.gov/main/Home.aspx'], // DRAFT WORDING — awaiting Jason's audio review
    ['mt','Montana','https://leg.mt.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ne','Nebraska','https://nebraskalegislature.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['nv','Nevada','https://www.leg.state.nv.us/'], // DRAFT WORDING — awaiting Jason's audio review
    ['nh','New Hampshire','https://www.gencourt.state.nh.us/'], // DRAFT WORDING — awaiting Jason's audio review
    ['nj','New Jersey','https://www.njleg.state.nj.us/'], // DRAFT WORDING — awaiting Jason's audio review
    ['nm','New Mexico','https://www.nmlegis.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ny','New York','https://www.nysenate.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['nc','North Carolina','https://www.ncleg.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['nd','North Dakota','https://www.ndlegis.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['oh','Ohio','https://www.legislature.ohio.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ok','Oklahoma','https://www.oklegislature.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['or','Oregon','https://www.oregonlegislature.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['pa','Pennsylvania','https://www.legis.state.pa.us/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ri','Rhode Island','https://www.rilegislature.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['sc','South Carolina','https://www.scstatehouse.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['sd','South Dakota','https://sdlegislature.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['tn','Tennessee','https://www.capitol.tn.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['tx','Texas','https://capitol.texas.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['ut','Utah','https://le.utah.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['vt','Vermont','https://legislature.vermont.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['va','Virginia','https://lis.virginia.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['wa','Washington','https://leg.wa.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['wv','West Virginia','https://www.wvlegislature.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['wi','Wisconsin','https://legis.wisconsin.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['wy','Wyoming','https://www.wyoleg.gov/'] // DRAFT WORDING — awaiting Jason's audio review
  ];
  // DRAFT WORDING — awaiting Jason's audio review (worksheet eyebrow)
  const WORKSHEET_EYEBROW='THE ADVOCATE WORKSHEET · FINDING THE LAW';
  // DRAFT WORDING — awaiting Jason's audio review (worksheet title)
  const WORKSHEET_TITLE='How to find the law that applies';
  // DRAFT WORDING — awaiting Jason's audio review (worksheet intro)
  const WORKSHEET_INTRO='A fictional, educational worksheet for Mischiefville players. It points to official pages only. This game never contacts any office, sends nothing, and none of this is legal advice.';
  // DRAFT WORDING — awaiting Jason's audio review (worksheet steps: heading, body)
  const WORKSHEET_STEPS=[
    ['1 · Find the applicable law','Start federal: the Constitution and the U.S. Code (see the Law Library). Then your state: pick it in the drop-down below to reach its legislature’s official law pages. Then your county or city: its code and clerk’s office, found through your state’s official portal. The levels can overlap, so check all three.'], // DRAFT WORDING — awaiting Jason's audio review
    ['2 · Organizing','Hold a meeting, make a flyer that says honestly who made it, gather co-signers with a clear ask, and speak at public comment. These are the same steps this game’s workshops practice; in real life they are ordinary civic activities, and the rules for where and how depend on your state and county.'], // DRAFT WORDING — awaiting Jason's audio review
    ['3 · Getting a permit','Permit rules for signs, sound and gatherings are typically set by your county or city. Before you print or gather in real life, check the clerk’s official page. This game’s workshops are fiction and need no real permit.'], // DRAFT WORDING — awaiting Jason's audio review
    ['4 · When the clerk is against you','Stay calm and keep everything in writing. Escalation, in order: ask again with a neighbor present; go to the mayor; go to the governor. If you believe you experienced discrimination, the U.S. Department of Justice Civil Rights Division has information on reporting possible violations. The FBI investigates possible federal criminal civil-rights violations, including certain hate crimes and law-enforcement misconduct. The official pages below explain where to report. This game never contacts any of these offices; the links open official pages only.'] // DRAFT WORDING — awaiting Jason's audio review
  ];
  // DRAFT WORDING — awaiting Jason's audio review (worksheet drop-down label)
  const WORKSHEET_PICK_LABEL='Choose your state';
  // DRAFT WORDING — awaiting Jason's audio review (worksheet note shown until a state is picked)
  const WORKSHEET_PICK='Pick a state above to see its official legislature link. You can also start from the official directory of state governments:';
  // DRAFT WORDING — awaiting Jason's audio review (worksheet per-state note)
  const WORKSHEET_STATE_NOTE='This link opens an official state legislature or statute resource. Follow the state’s links to its constitution, statutes and agency regulations. Rules vary by state; this is not legal advice.';
  // DRAFT WORDING — awaiting Jason's audio review (worksheet footer)
  const WORKSHEET_FOOTER='This is a fictional educational worksheet inside Mischiefville, not a real legal process. This is not legal advice. In real life, laws vary by place and circumstances; learn local rules from official sources and seek qualified legal help when needed.';
  // DRAFT WORDING — awaiting Jason's audio review (escalation links heading)
  const ESCALATION_HEADING='Escalation links — official pages only, nothing is ever sent';
  // DRAFT WORDING — awaiting Jason's audio review (escalation links: name, URL)
  const ESCALATION_LINKS=[
    ['U.S. Department of Justice — Civil Rights Division','https://www.justice.gov/crt'], // DRAFT WORDING — awaiting Jason's audio review
    ['Department of Justice — civil-rights reporting information','https://civilrights.justice.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['FBI — civil rights information','https://www.fbi.gov/investigate/civil-rights'], // DRAFT WORDING — awaiting Jason's audio review
    ['FBI — tips portal','https://tips.fbi.gov/'], // DRAFT WORDING — awaiting Jason's audio review
    ['USA.gov — state governments directory (find your governor and your legislature)','https://www.usa.gov/state-governments'] // DRAFT WORDING — awaiting Jason's audio review
  ];
  const USA_GOV_STATES='https://www.usa.gov/state-governments';
  // Builds the official-links region for the worksheet drop-down. Pure string in, string out.
  function advocateLinksHtml(code){
    const st=STATES.find(s=>s[0]===code);
    const directory=`<a href="${esc(USA_GOV_STATES)}" target="_blank" rel="noopener">USA.gov — state governments</a>`;
    if(!st)return `<p class="small-note">${esc(WORKSHEET_PICK)}</p><p class="small-note">${directory}</p>`;
    return `<p class="small-note"><strong>${esc(st[1])}</strong> — official legislature and law pages: <a href="${esc(st[2])}" target="_blank" rel="noopener">${esc(st[2])}</a></p><p class="small-note">${esc(WORKSHEET_STATE_NOTE)}</p><p class="small-note">${directory}</p>`;
  }
  // Builds the advocate worksheet panel. With a state code, that state is pre-selected.
  // Pure: returns data, touches no DOM and no storage.
  function advocatePanel(stateCode){
    const picked=STATES.some(s=>s[0]===stateCode)?stateCode:'';
    const options=STATES.map(s=>`<option value="${esc(s[0])}"${s[0]===picked?' selected':''}>${esc(s[1])}</option>`).join('');
    const steps=WORKSHEET_STEPS.map(s=>`<div class="ledger-entry"><strong>${esc(s[0])}</strong><div>${esc(s[1])}</div></div>`).join('');
    const links=ESCALATION_LINKS.map(l=>`<div class="small-note"><a href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a></div>`).join('');
    const html=`<div class="story-art" aria-hidden="true">📋</div><p>${esc(WORKSHEET_INTRO)}</p>${steps}<div class="ledger-entry"><strong>${esc(WORKSHEET_PICK_LABEL)}</strong><div><select id="advocate-state"><option value="">—</option>${options}</select></div><div id="advocateLinks">${advocateLinksHtml(picked)}</div></div><div class="ledger-entry"><strong>${esc(ESCALATION_HEADING)}</strong>${links}</div><p class="small-note">${esc(WORKSHEET_FOOTER)}</p><div class="choices">${button('close',BACK,'primary')}</div>`;
    return {eyebrow:WORKSHEET_EYEBROW,title:WORKSHEET_TITLE,html,sceneId:'advocate'};
  }

  // --- Arrest as a chosen cost (directive J item 4) ----------------------------------------
  // A chosen cost mechanic, never a punishment trophy: the choice is recorded only in the
  // session's chosen-costs log, is never scored, never rewarded and unlocks nothing. No
  // violence is rewarded anywhere in this game.
  // DRAFT WORDING — awaiting Jason's audio review (chosen-cost registry: id, label, note)
  const COSTS={
    arrest:{label:'Chosen cost: arrest',note:'You chose to accept arrest in the fictional town as a cost of the campaign. The game records this only so the Town Hearing can show it. It is never scored, never rewarded, and never a trophy.'} // DRAFT WORDING — awaiting Jason's audio review
  };
  const costs=()=>costLog.slice();
  // DRAFT WORDING — awaiting Jason's audio review (the chosen-cost process steps: title, body)
  const ARREST_STEPS=[
    ['The choice','The crew says out loud, before anything happens, what it is doing and why. The choice is nonviolent. This game never rewards violence, and choosing this cost earns no points, no unlocks and no trophy.'], // DRAFT WORDING — awaiting Jason's audio review
    ['The warning','A fictional officer asks the crew to leave. Leaving is always allowed, always safe and never penalized. Staying is the cost the player may choose.'], // DRAFT WORDING — awaiting Jason's audio review
    ['The arrest','If the crew chooses to stay, the fictional town arrests them. The history mural’s Freedom Riders made a similar documented choice; the National Park Service history this game cites describes their arrests. Here the arrest is a cost, not a reward.'], // DRAFT WORDING — awaiting Jason's audio review
    ['Booking','In the fictional town: names are taken, belongings are held and one phone call is allowed. Real booking processes vary by place; this step describes only the fiction.'], // DRAFT WORDING — awaiting Jason's audio review
    ['The hearing','The crew states its case at a fictional hearing, in its own words, about the bus.'], // DRAFT WORDING — awaiting Jason's audio review
    ['Release and return','The crew is released and the story continues. What the choice cost is time and attention — for a while the town talks about the crew instead of the bus. The game gives nothing back for it.'] // DRAFT WORDING — awaiting Jason's audio review
  ];
  // DRAFT WORDING — awaiting Jason's audio review (arrest panel eyebrow)
  const ARREST_EYEBROW='THE CHOSEN COST · A FICTIONAL PROCESS';
  // DRAFT WORDING — awaiting Jason's audio review (arrest panel title)
  const ARREST_TITLE='Arrest as a chosen cost';
  // DRAFT WORDING — awaiting Jason's audio review (arrest panel intro)
  const ARREST_INTRO='In this fictional town a player may choose to accept arrest as a cost of the campaign — the way the history mural’s Freedom Riders chose arrest over bail. It is a cost, never a reward: no points, no unlocks, no trophy, and no violence is rewarded anywhere in this game. The full fictional process is below.';
  // DRAFT WORDING — awaiting Jason's audio review (arrest panel choice button label)
  const ARREST_CHOOSE='I CHOOSE THIS COST';
  // DRAFT WORDING — awaiting Jason's audio review (arrest confirmation title)
  const ARREST_CONFIRM_TITLE='The cost is recorded';
  // DRAFT WORDING — awaiting Jason's audio review (arrest confirmation body)
  const ARREST_CONFIRM_BODY='Your choice is recorded in this session’s chosen-costs log, where the Town Hearing can show it. It is never scored and never rewarded. The log lives only in this page’s memory and clears when the page is reloaded or the session is reset.';
  // DRAFT WORDING — awaiting Jason's audio review (chosen-costs heading in the Town Hearing)
  const COSTS_HEADING='Chosen costs this session — never scored, never rewarded:';
  // Builds the chosen-cost panel. Step 1 is the confirmation shown after the choice is made;
  // any other step (including none) is the overview with the full process and the choice button.
  // Pure: returns data, touches no DOM and no storage.
  function arrestPanel(step){
    if(step===1){
      const html=`<div class="story-art" aria-hidden="true">⚖️</div><p>${esc(ARREST_CONFIRM_BODY)}</p><p class="small-note">${esc(FOOTER)}</p><div class="choices">${button('close',BACK,'primary')}</div>`;
      return {eyebrow:ARREST_EYEBROW,title:ARREST_CONFIRM_TITLE,html,sceneId:'arrest-cost'};
    }
    const steps=ARREST_STEPS.map((s,i)=>`<div class="ledger-entry"><strong>${i+1} · ${esc(s[0])}</strong><div>${esc(s[1])}</div></div>`).join('');
    const html=`<div class="story-art" aria-hidden="true">⚖️</div><p>${esc(ARREST_INTRO)}</p>${steps}<p class="small-note">${esc(FOOTER)}</p><div class="choices">${button('cost:arrest',ARREST_CHOOSE,'secondary')}${button('close',BACK,'primary')}</div>`;
    return {eyebrow:ARREST_EYEBROW,title:ARREST_TITLE,html,sceneId:'arrest-cost'};
  }

  // --- The become-the-problem scenario (directive J item 5) --------------------------------
  // DRAFT WORDING — awaiting Jason's audio review (problem scenario eyebrow)
  const PROBLEM_EYEBROW='WHEN THE CREW BECOMES THE STORY';
  // DRAFT WORDING — awaiting Jason's audio review (problem scenario title)
  const PROBLEM_TITLE='The become-the-problem scenario';
  // DRAFT WORDING — awaiting Jason's audio review (problem scenario intro)
  const PROBLEM_INTRO='A fictional scenario inside Mischiefville. The Town Hearing offers it when a session’s score crosses the warning threshold.';
  // DRAFT WORDING — awaiting Jason's audio review (problem scenario body paragraphs)
  const PROBLEM_BODY=[
    'Something has shifted: the town meeting is no longer about the bus. It is about the crew — their tactics, their choices, their loudest moment. Neighbors who came for the bus quietly head home, because the story is now us instead of the issue.', // DRAFT WORDING — awaiting Jason's audio review
    'This is the warning the Town Hearing shows: when the crew’s own choices become the biggest story in town, the message stops being about the bus.', // DRAFT WORDING — awaiting Jason's audio review
    'The way back is the same as everywhere else in this game: return to the message. Print an honest poster, practice a rehearsal, ask a clear question at public comment, and let the town talk about the bus again.' // DRAFT WORDING — awaiting Jason's audio review
  ];
  // DRAFT WORDING — awaiting Jason's audio review (problem button label in the Town Hearing)
  const PROBLEM_BUTTON='WHEN THE CREW BECOMES THE STORY';
  // Builds the become-the-problem panel. Pure: returns data, touches no DOM and no storage.
  function problemPanel(){
    const body=PROBLEM_BODY.map(p=>`<p>${esc(p)}</p>`).join('');
    const html=`<div class="story-art" aria-hidden="true">📣</div><p>${esc(PROBLEM_INTRO)}</p>${body}<p class="training-note">${esc(WARNING)}</p><p class="small-note">${esc(FOOTER)}</p><div class="choices">${button('close',BACK,'primary')}</div>`;
    return {eyebrow:PROBLEM_EYEBROW,title:PROBLEM_TITLE,html,sceneId:'problem'};
  }

  return {LAWFUL,RISKY,UNLAWFUL,TIERS,POINTS,WARN_AT,TABLE,TIER_LABEL,WARNING,EYEBROW,TITLE,INTRO,EMPTY,FOOTER,BACK,
    canonicalize,classify,scoreSession,warningFor,record,session,resetSession,hearingPanel,attach,autoAttached,
    FEDERAL,STATE,COUNTY,JURIS_LEVELS,JURIS_LABEL,LEVEL_BLURB,JURISDICTION,jurisdictionOf,ledger,
    LAWS,LAWS_EYEBROW,LAWS_TITLE,LAWS_INTRO,LAWS_FOOTER,lawsPanel,
    STATES,WORKSHEET_EYEBROW,WORKSHEET_TITLE,WORKSHEET_INTRO,WORKSHEET_STEPS,WORKSHEET_PICK_LABEL,WORKSHEET_PICK,WORKSHEET_STATE_NOTE,WORKSHEET_FOOTER,
    ESCALATION_HEADING,ESCALATION_LINKS,advocateLinksHtml,advocatePanel,
    COSTS,COSTS_HEADING,costs,ARREST_STEPS,ARREST_EYEBROW,ARREST_TITLE,ARREST_INTRO,ARREST_CHOOSE,ARREST_CONFIRM_TITLE,ARREST_CONFIRM_BODY,arrestPanel,
    PROBLEM_EYEBROW,PROBLEM_TITLE,PROBLEM_INTRO,PROBLEM_BODY,PROBLEM_BUTTON,problemPanel};
})();
