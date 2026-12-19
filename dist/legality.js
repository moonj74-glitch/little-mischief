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
  function record(act,round){
    const id=canonicalize(act,round);
    if(id===null)return null;
    log.push(id);
    return id;
  }
  const session=()=>log.slice();
  const resetSession=()=>{log.length=0};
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
      ?entries.map(e=>`<div class="ledger-entry"><strong>${esc(TIER_LABEL[e.tier])}</strong> <small>${esc(e.id)}</small><div>${esc(e.note)}</div></div>`).join('')
      :`<p class="small-note">${esc(EMPTY)}</p>`;
    const warning=warningFor(score);
    const html=`<div class="story-art" aria-hidden="true">⚖️</div><p>${esc(INTRO)}</p>${rows}<p class="small-note">${esc(scoreLine(score,counts))}</p>${warning?`<p class="training-note">${esc(warning)}</p>`:''}<p class="small-note">${esc(FOOTER)}</p><div class="choices">${button('close',BACK,'primary')}</div>`;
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
      const id=e&&e.target&&e.target.id;
      if(id==='slogan')record('poster:slogan');
      else if(id==='ink')record('poster:ink');
    });
    return true;
  }
  // Auto-attach when a page is present (classic script loaded after game.js, per the parent's
  // index.html edit). In a bare Node context there is no document and this is skipped.
  let autoAttached=false;
  if(typeof document!=='undefined'&&document.getElementById){
    try{autoAttached=attach(document)}catch(e){}
  }
  return {LAWFUL,RISKY,UNLAWFUL,TIERS,POINTS,WARN_AT,TABLE,TIER_LABEL,WARNING,EYEBROW,TITLE,INTRO,EMPTY,FOOTER,BACK,
    canonicalize,classify,scoreSession,warningFor,record,session,resetSession,hearingPanel,attach,autoAttached};
})();
