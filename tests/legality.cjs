// Section J — legality scoring system: fixture tests for dist/legality.js.
// Same vm-sandbox pattern as tests/logic.cjs / tests/ink.cjs: the real dist JS boots against a
// fake DOM and fake storage. Everything here is a FIXTURE: the page, saves and storage are simulated.
// Coverage: every table entry classifies; canonicalize maps the game's raw data-act values;
// scoreSession arithmetic; warning threshold behavior; the Town Hearing scene renders in the
// sandbox (pure context and through the real game.js click handler); which game.js globals a
// later classic script can reach (they are IIFE-private); and the session-only guarantee
// (legality.js never touches storage, before or after a session).
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const worldSrc=fs.readFileSync(path.join(dist,'world.js'),'utf8');
const gameSrc=fs.readFileSync(path.join(dist,'game.js'),'utf8');
const legalitySrc=fs.readFileSync(path.join(dist,'legality.js'),'utf8');
const MARKER="DRAFT WORDING — awaiting Jason's audio review";
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

// ---------------------------------------------------------------- static source checks
assert.ok(!/localStorage|sessionStorage|setItem|getItem|indexedDB|XMLHttpRequest|fetch\(/.test(legalitySrc),
  'legality.js must not reference any storage or network API');
{
  const lines=legalitySrc.split('\n');
  const L=loadPure(); // table drive below needs the module; load once here for the static checks
  for(const [id] of L.TABLE){
    const line=lines.find(l=>l.includes("['"+id+"'"));
    assert.ok(line,'table row missing from source: '+id);
    assert.ok(line.includes(MARKER),'table row lacks the DRAFT marker: '+id);
  }
  for(const name of ['TIER_LABEL','WARNING','EYEBROW','TITLE','INTRO','EMPTY','scoreLine','FOOTER','BACK']){
    const i=lines.findIndex(l=>l.includes('const '+name+'=')||l.includes('const '+name+' ='));
    assert.ok(i>0,'wording constant not found: '+name);
    assert.ok(lines[i-1].includes(MARKER),'wording constant lacks the DRAFT marker above it: '+name);
  }
}
pass('static: no storage/network APIs in legality.js; every table note and every wording constant carries the DRAFT marker');

// ---------------------------------------------------------------- fixtures
// Capture-phase listeners fire before bubble-phase ones, mirroring browser order for a listener
// on an ancestor of the click target (game.js listens bubble-phase on #panelContent).
function fire(el,name,event){
  for(const l of el.listeners)if(l.name===name&&l.capture)l.fn(event);
  for(const l of el.listeners)if(l.name===name&&!l.capture)l.fn(event);
}
// Boots ONLY legality.js against a fake page. Storage calls are counted, never served.
function bootPure(){
  const elements=new Map();
  const makeElement=id=>({id,textContent:'',innerHTML:'',dataset:{},listeners:[],
    addEventListener(name,fn,opts){this.listeners.push({name,fn,capture:opts===true||!!(opts&&opts.capture)})}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const window={};
  const storage={reads:0,writes:0};
  const localStorage={getItem(){storage.reads++;return null},setItem(){storage.writes++}};
  const ctx=vm.createContext({window,document:{getElementById:$},localStorage,console});
  vm.runInContext(legalitySrc,ctx);
  const L=window.MischiefLegality;
  const act=(name,titleText)=>{
    if(titleText!==undefined)$('panelTitle').textContent=titleText;
    const el={dataset:{act:name},closest(sel){return sel==='[data-act]'?el:null}};
    fire($('panelContent'),'click',{target:el});
  };
  const historyStop=i=>{
    const el={dataset:{history:String(i)},closest(sel){return sel==='.history-stop[data-history]'?el:null}};
    fire($('panelContent'),'click',{target:el});
  };
  const change=id=>fire($('panelContent'),'change',{target:{id}});
  // vm-realm arrays/objects fail deepStrictEqual on prototype identity, so compare through JSON.
  const session=()=>JSON.parse(JSON.stringify(L.session()));
  return {ctx,window,L,$,storage,act,historyStop,change,session};
}
function loadPure(){return bootPure().L}
// Boots the real world.js + game.js (+ legality.js when asked) like tests/logic.cjs does.
function bootGame(saveObj,withLegality){
  const elements=new Map(),store=new Map();
  if(saveObj)store.set(SAVE,JSON.stringify(saveObj));
  const context2d=new Proxy({
    createLinearGradient:()=>({addColorStop:()=>{}}),
    getImageData:()=>({data:[255,0,0,255]})
  },{get(t,p){return p in t?t[p]:()=>{}}});
  let anon=0;
  const makeElement=id=>({id,style:{},dataset:{},value:id==='ink'?'sunshine':id==='slogan'?'0':'',
    innerHTML:'',textContent:'',outerHTML:'',disabled:false,files:[],listeners:[],
    classList:{add(){},remove(){},toggle(){}},
    addEventListener(name,fn,opts){this.listeners.push({name,fn,capture:opts===true||!!(opts&&opts.capture)})},
    focus(){},setAttribute(){},after(){},remove(){},scrollIntoView(){},querySelector(){return null},
    getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const document={getElementById:$,querySelectorAll:()=>[],querySelector:()=>null,
    createElement:()=>makeElement('anon'+(anon++)),addEventListener(){}};
  const window={addEventListener(){},devicePixelRatio:1};
  const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))};
  const ctx=vm.createContext({window,document,localStorage,performance:{now:()=>0},devicePixelRatio:1,
    requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},console});
  vm.runInContext(worldSrc,ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(gameSrc,ctx);
  const probe=()=>vm.runInContext('[typeof open,typeof button,typeof BEATS,typeof ledger,typeof state,typeof save,typeof advance,typeof rally,typeof close,typeof training].join("|")',ctx);
  const globalsBefore=probe();
  if(withLegality)vm.runInContext(legalitySrc,ctx);
  ctx.world.started=true;
  const act=name=>{
    const panel=$('panelContent');
    const choices={after(){},querySelector(){return null}};
    const el={dataset:{act:name},disabled:false,classList:{add(){}},focus(){},
      closest(sel){if(sel==='[data-act]')return el;if(sel==='.choices')return choices;return null}};
    fire(panel,'click',{target:el});
  };
  const historyStop=i=>{
    const panel=$('panelContent');
    const el={dataset:{history:String(i)},classList:{add(){}},closest(sel){return sel==='.history-stop[data-history]'?el:null}};
    fire(panel,'click',{target:el});
  };
  const change=id=>fire($('panelContent'),'change',{target:{id,matches:sel=>sel==='#slogan,#ink'}});
  return {ctx,$,store,window,act,historyStop,change,globalsBefore,
    L:()=>window.MischiefLegality,
    panel:()=>vm.runInContext('window.MischiefLegality.hearingPanel()',ctx),
    session:()=>JSON.parse(vm.runInContext('JSON.stringify(window.MischiefLegality.session())',ctx)),
    getSave:()=>JSON.parse(store.get(SAVE)),
    writes:()=>store.size};
}

// ---------------------------------------------------------------- 1. globals probe
{
  const g=bootGame({step:0,x:1,z:5},false);
  assert.equal(g.globalsBefore,'undefined|undefined|undefined|undefined|undefined|undefined|undefined|undefined|undefined|undefined',
    'open/button/BEATS/ledger/state/save/advance/rally/close/training must all be unreachable from a later script');
  const reach=vm.runInContext('[typeof window.MischiefSave,typeof window.MischiefTune,typeof window.MischiefWorld].join("|")',g.ctx);
  assert.equal(reach,'object|object|function','only the window.Mischief* modules are reachable (MischiefWorld is a class)');
  pass('globals probe: game.js is an IIFE (game.js:119-985) — open, button, BEATS, ledger, state, save, advance, rally, close, training are ALL unreachable from a later classic script; only window.MischiefSave/Tune/World are reachable');
}

// ---------------------------------------------------------------- 2. pure module: table, canonicalize, classify
{
  const {L,storage}=bootPure();
  assert.equal(typeof L,'object');
  assert.equal(L.autoAttached,true,'auto-attach finds the fake panel');
  const ids=new Set();
  for(const [id,tier,note] of L.TABLE){
    assert.ok(!ids.has(id),'duplicate table id: '+id);ids.add(id);
    assert.ok(L.TIERS.includes(tier),'bad tier for '+id);
    assert.equal(typeof note,'string');assert.ok(note.length>0,'empty note for '+id);
    const c=L.classify(id);
    assert.deepEqual([c.id,c.tier,c.note],[id,tier,note],'classify must return the table row for '+id);
  }
  assert.equal(L.classify('no-such-action'),null);
  assert.equal(L.classify('close'),null);
  assert.equal(L.classify(42),null);
  assert.equal(L.classify(null),null);
  const MAP=[['print','poster:print'],['reprint','poster:reprint'],['lyric:0','chant:lyric'],['lyric:2','chant:lyric'],
    ['beat:3','chant:perform'],['tap','chant:perform'],['arr:c0','chant:arrange'],['arr-sing','chant:arrange'],['arrange','chant:arrange'],
    ['finale:care','finale:care'],['finale:regroup','finale:regroup'],['finale:reckless','finale:reckless'],
    ['ride:0:1','workshop:ride'],['chart:2','workshop:chart'],['fact:1','workshop:fact'],['verdict:a','workshop:verdict'],
    ['record:0','workshop:record'],['cabinet:1','workshop:cabinet'],['ask:2','workshop:ask'],['helper:3','workshop:helper'],
    ['flyer:0','workshop:flyer'],['story:1','workshop:story'],['point:0','workshop:point'],['reply:1','workshop:reply'],
    ['report:2','workshop:report'],['winter:0','workshop:vote'],['read:frri','mural:read'],['read:504','mural:read'],
    ['poster:print','poster:print'],['train:0:1','train:0:1']];
  for(const [raw,want] of MAP)assert.equal(L.canonicalize(raw),want,'canonicalize '+raw);
  assert.equal(L.canonicalize('train:1',0),'train:0:1');
  assert.equal(L.canonicalize('train:1',2),'train:2:1');
  assert.equal(L.canonicalize('train:1'),null,'a bare train act has no round');
  assert.equal(L.canonicalize('train:9',0),null,'no such table row');
  assert.equal(L.canonicalize('finale:bogus'),null);
  for(const raw of ['close','journal','backup-download','try-finale','sound-on','reset','mural-go','join']){
    assert.equal(L.canonicalize(raw),null,'unclassified act: '+raw);
  }
  assert.equal(L.canonicalize(42),null);assert.equal(L.canonicalize(null),null);
  assert.equal(storage.reads,0);assert.equal(storage.writes,0);
  pass(`pure module: all ${L.TABLE.length} table entries classify with their own tier and note; canonicalize maps ${MAP.length+9} raw data-act values and refuses unclassified acts; storage untouched`);
}

// ---------------------------------------------------------------- 3. scoreSession arithmetic + warning threshold
{
  const {L}=bootPure();
  const S=a=>JSON.parse(JSON.stringify(L.scoreSession(a)));
  assert.deepEqual(S([]),{score:0,counts:{lawful:0,risky:0,'unlawful-in-fiction':0},classified:0,unclassified:0});
  assert.deepEqual(S(null),{score:0,counts:{lawful:0,risky:0,'unlawful-in-fiction':0},classified:0,unclassified:0});
  let r=S(['poster:print','chant:lyric','mural:stop']);
  assert.equal(r.score,0);assert.equal(r.counts.lawful,3);assert.equal(r.classified,3);
  r=S(['train:0:1','finale:reckless']);
  assert.equal(r.score,2);assert.equal(r.counts.risky,2);
  r=S(['train:1:2']);
  assert.equal(r.score,2);assert.equal(r.counts['unlawful-in-fiction'],1);
  r=S(['train:0:1','train:1:2','poster:print']);
  assert.equal(r.score,3);assert.equal(r.classified,3);
  r=S(['close','bogus','train:1']);
  assert.equal(r.score,0);assert.equal(r.unclassified,3);assert.equal(r.classified,0);
  r=S(['print','lyric:1']); // raw data-act values are canonicalized on the way in
  assert.equal(r.score,0);assert.equal(r.classified,2);
  assert.equal(L.WARN_AT,3);
  assert.equal(L.warningFor(0),'');
  assert.equal(L.warningFor(L.WARN_AT-1),'');
  assert.equal(L.warningFor(L.WARN_AT),L.WARNING);
  assert.equal(L.warningFor(99),L.WARNING);
  assert.equal(L.warningFor('3'),'');
  assert.equal(L.warningFor(NaN),'');
  assert.ok(L.WARNING.length>0);
  pass('scoreSession arithmetic (lawful 0 / risky 1 / unlawful-in-fiction 2, unknown ids skipped and counted) and warningFor threshold behavior at WARN_AT=3');
}

// ---------------------------------------------------------------- 4. pure context: recorder + scene + session-only guarantee
{
  const g=bootPure();
  const {L,storage}=g;
  g.act('print');                                  // poster:print
  g.act('lyric:2');                                // chant:lyric
  g.act('train:1','Rehearsal 2 of 3');             // round parsed from the panel title -> train:1:1
  g.act('train:1','Rehearsal 1 of 3');             // -> train:0:1
  g.act('close');                                  // unclassified, not recorded
  g.act('finale:reckless');                        // finale:reckless
  g.historyStop(0);                                // mural:stop
  g.change('slogan');                              // poster:slogan
  g.change('ink');                                 // poster:ink
  g.act('backup-download');                        // unclassified, not recorded
  assert.deepEqual(g.session(),['poster:print','chant:lyric','train:1:1','train:0:1','finale:reckless','mural:stop','poster:slogan','poster:ink']);
  const r=L.scoreSession(L.session());
  assert.equal(r.score,2);assert.equal(r.counts.lawful,6);assert.equal(r.counts.risky,2);assert.equal(r.classified,8);assert.equal(r.unclassified,0);
  // The scene renders with no DOM and no storage.
  let panel=L.hearingPanel();
  assert.equal(panel.eyebrow,L.EYEBROW);assert.equal(panel.title,L.TITLE);assert.equal(panel.sceneId,'hearing');
  assert.equal(typeof panel.html,'string');
  assert.ok(panel.html.includes('data-act="close"'),'scene carries a close button in game.js button() shape');
  assert.ok(panel.html.includes('Session score: 2'));
  assert.ok(!panel.html.includes(L.WARNING),'score 2 is below the threshold');
  assert.ok(panel.html.includes('laws vary by place and circumstances'),'keeps the existing footer pattern');
  assert.ok(panel.html.includes('not legal advice'));
  // Cross the threshold through the recorder: one more risky rehearsal choice.
  g.act('train:0','Rehearsal 3 of 3');             // -> train:2:0 (risky)
  assert.equal(L.scoreSession(L.session()).score,3);
  panel=L.hearingPanel();
  assert.ok(panel.html.includes(L.WARNING),'warning appears at the threshold');
  assert.ok(panel.html.includes('train:2:0'));
  // An explicit list reviews without touching the session log.
  const before=L.session().length;
  const empty=L.hearingPanel([]);
  assert.ok(empty.html.includes(L.EMPTY));
  assert.ok(!empty.html.includes(L.WARNING));
  assert.equal(L.session().length,before,'hearingPanel must not mutate the session');
  const two=L.hearingPanel(['train:1:2','poster:print']);
  assert.ok(two.html.includes('Unlawful in fiction'));assert.ok(two.html.includes('train:1:2'));
  assert.ok(two.html.includes('Session score: 2'));
  // Session-only guarantee: nothing above ever reached storage.
  assert.equal(storage.reads,0,'no storage reads');assert.equal(storage.writes,0,'no storage writes');
  L.resetSession();assert.deepEqual(g.session(),[]);
  assert.equal(storage.reads,0);assert.equal(storage.writes,0);
  pass('recorder fills the session from raw panel events (incl. rehearsal round parsed from the panel title); the Town Hearing scene renders pure, shows the warning exactly at the threshold, and never reads or writes storage');
}

// ---------------------------------------------------------------- 5. full boot: legality.js beside the real game
{
  // (a) rehearsal rounds through the real game.js click handler, wrong options included.
  const g=bootGame({step:2,x:16,z:-8},true);
  assert.equal(typeof g.L(),'object');
  assert.equal(g.L().autoAttached,true);
  g.ctx.world.tryInteract();
  assert.equal(g.$('panelTitle').textContent,'Rehearsal 1 of 3');
  g.act('train:1'); // round 0, wrong (megaphone) — recorder must read the round BEFORE the game redraws
  g.act('train:0'); // round 0, best
  g.act('train:2'); // round 1, wrong (brick) — unlawful-in-fiction
  g.act('train:1'); // round 1, best
  g.act('train:0'); // round 2, wrong (stay put)
  g.act('train:2'); // round 2, best — completes the rehearsal
  assert.deepEqual(g.session(),['train:0:1','train:0:0','train:1:2','train:1:1','train:2:0','train:2:2'],
    'recorder composes train:<round>:<option> from the panel title in capture phase');
  assert.equal(g.getSave().step,3,'the game itself still advances normally beside legality.js');
  assert.equal(g.getSave().training,3);
  const writesBefore=g.writes();
  const panel=g.panel();
  assert.equal(g.writes(),writesBefore,'rendering the hearing panel writes nothing');
  for(const id of g.session())assert.ok(panel.html.includes(id),'panel lists '+id);
  assert.ok(panel.html.includes('Unlawful in fiction'));
  assert.ok(panel.html.includes('Session score: 4'));
  assert.ok(panel.html.includes(g.L().WARNING),'score 4 crosses WARN_AT=3');
  pass('full boot (rehearsal): recorder captures all six train choices with correct rounds through the real handler, the game still advances to step 3, and the hearing panel renders in the sandbox with the warning at score 4');
}
{
  // (b) the Last Bus finale, including finale:reckless and the warning-and-retry path.
  const g=bootGame({step:5,x:8,z:4},true);
  g.ctx.world.tryInteract();
  assert.equal(g.$('panelTitle').textContent,'A crowd at the bus stop');
  g.act('finale:reckless');
  assert.match(g.$('panelTitle').textContent,/dangerous/,'the game keeps its own warning-and-retry');
  assert.deepEqual(g.session(),['finale:reckless']);
  let panel=g.panel();
  assert.ok(panel.html.includes('Risky'));assert.ok(!panel.html.includes(g.L().WARNING),'score 1 is below threshold');
  g.act('try-finale'); // retry: unclassified, not recorded
  assert.deepEqual(g.session(),['finale:reckless']);
  g.act('finale:care');
  assert.deepEqual(g.session(),['finale:reckless','finale:care']);
  assert.equal(g.getSave().step,6);assert.equal(g.getSave().crowd,'care');
  panel=g.panel();
  assert.ok(panel.html.includes('finale:care'));
  assert.ok(!panel.html.includes(g.L().WARNING),'score 1 stays below threshold');
  pass('full boot (finale): finale:reckless classifies risky and the game keeps its warning-and-retry; try-finale is not recorded; finale:care classifies lawful; the game still completes the chapter');
}
{
  // (c) mural stops and the poster press (slogan select + print).
  const m=bootGame({step:1,x:-9,z:7},true);
  m.ctx.world.tryInteract();
  for(const i of [0,1,2])m.historyStop(i);
  assert.deepEqual(m.session(),['mural:stop','mural:stop','mural:stop']);
  const p=bootGame({step:4,x:-17,z:-7},true);
  p.ctx.world.tryInteract();
  assert.equal(p.$('panelTitle').textContent,'Design a tiny revolution');
  p.change('slogan');
  p.act('print');
  assert.deepEqual(p.session(),['poster:slogan','poster:print']);
  assert.equal(p.getSave().poster,true);assert.equal(p.getSave().step,5);
  const panel=p.panel();
  assert.ok(panel.html.includes('poster:print'));assert.ok(!panel.html.includes(p.L().WARNING),'score 0');
  pass('full boot (mural + poster press): history stops record as mural:stop, the slogan select as poster:slogan, print as poster:print; the game still saves its own progress normally');
}

{
  // (d) the real hearing handler fails closed when its optional module is absent or incomplete.
  const missing=bootGame({step:0,x:1,z:5},false);
  assert.doesNotThrow(()=>missing.act('hearing'),'missing legality.js must not throw from the real handler');
  missing.window.MischiefLegality={};
  assert.doesNotThrow(()=>missing.act('hearing'),'incomplete legality API must not throw from the real handler');
  const g=bootGame({step:0,x:1,z:5},true);
  g.act('hearing');
  assert.equal(g.$('panelTitle').textContent,g.L().TITLE,'present API still opens the Town Hearing through the real handler');
  pass('full boot (hearing handler): missing/incomplete legality API is a no-op without throwing; present API opens the Town Hearing through the real game handler');
}

// ---------------------------------------------------------------- 6. directive J static: DRAFT markers on every new player-facing string
{
  const lines=legalitySrc.split('\n');
  const L=loadPure();
  const CONSTANTS=['JURIS_LABEL','LEVEL_BLURB','LAWS_EYEBROW','LAWS_TITLE','LAWS_INTRO','LAWS_FOOTER',
    'WORKSHEET_EYEBROW','WORKSHEET_TITLE','WORKSHEET_INTRO','WORKSHEET_PICK_LABEL','WORKSHEET_PICK','WORKSHEET_STATE_NOTE','WORKSHEET_FOOTER','ESCALATION_HEADING',
    'ARREST_EYEBROW','ARREST_TITLE','ARREST_INTRO','ARREST_CHOOSE','ARREST_CONFIRM_TITLE','ARREST_CONFIRM_BODY','COSTS_HEADING',
    'PROBLEM_EYEBROW','PROBLEM_TITLE','PROBLEM_INTRO','PROBLEM_BUTTON'];
  for(const name of CONSTANTS){
    const i=lines.findIndex(l=>l.includes('const '+name+'='));
    assert.ok(i>0,'wording constant not found: '+name);
    assert.ok(lines[i-1].includes(MARKER),'wording constant lacks the DRAFT marker above it: '+name);
  }
  const rowLine=needle=>{const l=lines.find(x=>x.includes(needle));assert.ok(l,'row missing from source: '+needle);assert.ok(l.includes(MARKER),'row lacks the DRAFT marker: '+needle)};
  for(const r of L.LAWS)rowLine(",'"+r[1].slice(0,20));
  for(const s of L.STATES)rowLine("['"+s[0]+"','"+s[1]+"'");
  for(const s of L.ARREST_STEPS)rowLine("['"+s[0]+"'");
  for(const s of L.WORKSHEET_STEPS)rowLine("['"+s[0]+"'");
  for(const l of L.ESCALATION_LINKS)rowLine("['"+l[0].slice(0,20));
  for(const p of L.PROBLEM_BODY)rowLine("'"+p.slice(0,20));
  rowLine("label:'Chosen cost");
  // the new game.js entry buttons sit under a DRAFT marker comment
  assert.ok(gameSrc.split('\n').some(l=>l.includes('DRAFT WORDING')&&l.includes('LAW LIBRARY')&&l.includes('ADVOCATE WORKSHEET')),
    'game.js must mark the new ledger entry buttons as DRAFT wording');
  pass(`static: all ${CONSTANTS.length} new wording constants carry the DRAFT marker above them; every new table row (${L.LAWS.length} laws, ${L.STATES.length} states, ${L.ARREST_STEPS.length} process steps, ${L.WORKSHEET_STEPS.length} worksheet steps, ${L.ESCALATION_LINKS.length} escalation links, ${L.PROBLEM_BODY.length} problem paragraphs, 1 cost note) carries it on its line; the new game.js buttons are marked DRAFT`);
}

// ---------------------------------------------------------------- 7. jurisdiction ledger (directive J item 3)
{
  const {L,storage}=bootPure();
  for(const [id] of L.TABLE){
    const j=L.jurisdictionOf(id);
    assert.ok(L.JURIS_LEVELS.includes(j),'no jurisdiction level for '+id);
  }
  assert.equal(L.jurisdictionOf('no-such-action'),null);
  assert.equal(L.jurisdictionOf('print'),'county','raw data-act values resolve too');
  const rows=JSON.parse(JSON.stringify(L.ledger(['poster:print','workshop:record','finale:care','train:1:2','bogus'])));
  assert.deepEqual(rows.map(r=>r.jurisdiction),['county','state','federal','state']);
  assert.equal(rows.length,4,'unclassified ids are skipped');
  const panel=L.hearingPanel(['poster:print','workshop:record','finale:care']);
  assert.ok(panel.html.includes('poster:print · County'),'hearing rows carry the jurisdiction level');
  assert.ok(panel.html.includes('workshop:record · State'));
  assert.ok(panel.html.includes('finale:care · Federal'));
  assert.equal(storage.reads,0);assert.equal(storage.writes,0);
  pass(`jurisdiction ledger: all ${L.TABLE.length} table actions carry a federal/state/county level, raw acts resolve, unclassified ids skip, and the Town Hearing marks every row with its level`);
}

// ---------------------------------------------------------------- 8. law library (directive J item 1)
{
  const {L,storage}=bootPure();
  const p=L.lawsPanel();
  assert.equal(typeof p.eyebrow,'string');assert.equal(typeof p.title,'string');assert.equal(typeof p.html,'string');
  assert.equal(p.sceneId,'laws');
  for(const lv of L.JURIS_LEVELS)assert.ok(p.html.includes(L.JURIS_LABEL[lv]),'missing jurisdiction level '+lv);
  for(const r of L.LAWS){
    assert.ok(L.JURIS_LEVELS.includes(r[0]),'bad level in law row: '+r[1]);
    assert.ok(/^https:\/\//.test(r[4]),'law source must be an https URL: '+r[4]);
    assert.ok(p.html.includes(r[4]),'panel must link the official source '+r[4]);
  }
  assert.ok(p.html.includes('uscode.house.gov'));
  assert.ok(p.html.includes('govinfo.gov/app/collection/statute'),'enacted laws are separately available');
  assert.ok(p.html.includes('govinfo.gov/app/collection/cfr'),'annual regulations are linked separately');
  assert.ok(p.html.includes('usa.gov/local-governments'),'county and city directory is direct');
  assert.ok(p.html.includes('archives.gov'));
  assert.ok(p.html.includes('never contacts any office'));
  assert.ok(p.html.includes('not legal advice'));
  assert.equal(storage.reads,0);assert.equal(storage.writes,0);
  pass(`law library: ${L.LAWS.length} entries across federal/state/county with explicit jurisdiction distinctions, every entry linking an https official source, footer intact, storage untouched`);
}

// ---------------------------------------------------------------- 9. advocate worksheet (directive J item 2)
{
  const g=bootPure();
  const {L,storage}=g;
  const p=L.advocatePanel();
  assert.equal(typeof p.eyebrow,'string');assert.equal(typeof p.title,'string');assert.equal(typeof p.html,'string');
  assert.equal(p.sceneId,'advocate');
  assert.ok(p.html.includes('<select id="advocate-state"'),'worksheet carries the state drop-down');
  assert.equal(L.STATES.length,50,'the drop-down covers all 50 states');
  assert.equal((p.html.match(/<option /g)||[]).length,L.STATES.length+1,'one option per state plus the empty choice');
  for(const s of L.STATES)assert.ok(/^https:\/\//.test(s[2]),'state link must be https: '+s[2]);
  // find the law, organizing, permits, and the clerk-pushback escalation: mayor, governor, then the FBI
  for(const s of L.WORKSHEET_STEPS)assert.ok(p.html.includes(s[0]),'worksheet step missing: '+s[0]);
  assert.ok(p.html.includes('mayor'));assert.ok(p.html.includes('governor'));assert.ok(p.html.includes('FBI'));
  assert.ok(p.html.includes('justice.gov/crt'));assert.ok(p.html.includes('tips.fbi.gov'));
  assert.ok(p.html.includes('never contacts any office'));
  assert.ok(p.html.includes('not legal advice'));
  // per-state official links and the fallback
  assert.ok(L.advocateLinksHtml('ca').includes('leginfo.legislature.ca.gov'));
  assert.ok(L.advocateLinksHtml('al').includes('alaleg.gov/legislation-and-laws/laws'));
  assert.ok(L.advocateLinksHtml('ar').includes('arkleg.state.ar.us'));
  assert.ok(L.advocateLinksHtml('mo').includes('revisor.mo.gov/main/Home.aspx'));
  assert.ok(p.html.includes('civilrights.justice.gov'));
  assert.ok(p.html.includes('fbi.gov/investigate/civil-rights'));
  assert.ok(L.advocateLinksHtml('tx').includes('capitol.texas.gov'));
  assert.ok(L.advocateLinksHtml('xx').includes('usa.gov/state-governments'),'unknown code falls back to the official directory');
  assert.ok(L.advocatePanel('wy').html.includes('value="wy" selected'),'a given state is pre-selected');
  // the drop-down rewrites the links region through the recorder's change listener
  fire(g.$('panelContent'),'change',{target:{id:'advocate-state',value:'ca'}});
  assert.ok(g.$('advocateLinks').innerHTML.includes('leginfo.legislature.ca.gov'),'changing the drop-down rewrites the official-links region');
  assert.equal(storage.reads,0);assert.equal(storage.writes,0);
  pass('advocate worksheet: find-the-law steps, organizing, permits, clerk-pushback escalation (mayor → governor → FBI for discrimination) with official links only, a 50-state drop-down whose change event rewrites the official-links region, storage untouched');
}

// ---------------------------------------------------------------- 10. arrest as a chosen cost (directive J item 4)
{
  const g=bootPure();
  const {L,storage}=g;
  const overview=L.arrestPanel(0);
  assert.equal(typeof overview.eyebrow,'string');assert.equal(typeof overview.title,'string');assert.equal(typeof overview.html,'string');
  assert.equal(overview.sceneId,'arrest-cost');
  assert.equal(L.ARREST_STEPS.length,6,'the full fictional process has six steps');
  for(const s of L.ARREST_STEPS)assert.ok(overview.html.includes(s[0]),'process step missing: '+s[0]);
  assert.ok(overview.html.includes('data-act="cost:arrest"'),'overview carries the choice button');
  assert.ok(overview.html.includes('never rewards violence'));
  assert.ok(overview.html.includes('not legal advice'));
  const confirm=L.arrestPanel(1);
  assert.equal(confirm.title,L.ARREST_CONFIRM_TITLE);
  assert.ok(confirm.html.includes('never scored'));
  // choosing the cost records it in the chosen-costs log, never in the scored session
  assert.equal(L.record('cost:arrest'),'cost:arrest');
  assert.equal(L.record('cost:bogus'),null);
  assert.deepEqual(JSON.parse(JSON.stringify(L.costs())),['arrest']);
  assert.deepEqual(JSON.parse(JSON.stringify(L.session())),[],'the scored session log is untouched');
  assert.equal(L.scoreSession(['train:1:2']).score,2,'scoring is unchanged by the cost mechanic');
  const panel=L.hearingPanel();
  assert.ok(panel.html.includes(L.COSTS_HEADING),'the Town Hearing shows the chosen-costs section');
  assert.ok(panel.html.includes('Chosen cost: arrest'));
  assert.ok(!panel.html.includes('data-act="problem"'),'score 0 stays below the warning threshold');
  L.resetSession();
  assert.deepEqual(JSON.parse(JSON.stringify(L.costs())),[],'reset clears the chosen-costs log too');
  assert.equal(storage.reads,0);assert.equal(storage.writes,0);
  pass('arrest-as-chosen-cost: six-step fictional process, the choice recorded only in a never-scored chosen-costs log shown by the Town Hearing, reset clears it, no violence rewarded, storage untouched');
}
{
  // full boot: the choice flows through the real game handler and the recorder together
  const g=bootGame({step:0,x:1,z:5},true);
  const writesBefore=g.writes();
  g.act('arrest-cost');
  assert.equal(g.$('panelTitle').textContent,g.L().ARREST_TITLE,'the real handler opens the process overview');
  g.act('cost:arrest');
  assert.equal(g.$('panelTitle').textContent,g.L().ARREST_CONFIRM_TITLE,'the real handler opens the confirmation');
  assert.deepEqual(JSON.parse(JSON.stringify(g.L().costs())),['arrest'],'the recorder captured the chosen cost in capture phase');
  assert.deepEqual(g.session(),[],'the scored session is untouched');
  assert.equal(g.writes(),writesBefore,'none of it writes the save');
  pass('full boot (chosen cost): arrest-cost opens the process, cost:arrest opens the confirmation through the real handler while the recorder logs the cost, and nothing writes the save');
}

// ---------------------------------------------------------------- 11. the become-the-problem scenario (directive J item 5)
{
  const {L}=bootPure();
  const p=L.problemPanel();
  assert.equal(typeof p.eyebrow,'string');assert.equal(typeof p.title,'string');assert.equal(typeof p.html,'string');
  assert.equal(p.sceneId,'problem');
  assert.ok(p.html.includes(L.WARNING),'the scenario carries the hearing warning verbatim');
  assert.ok(p.html.includes('not legal advice'));
  assert.ok(!L.hearingPanel(['poster:print']).html.includes('data-act="problem"'),'below threshold: no scenario button');
  assert.ok(L.hearingPanel(['train:0:1','train:1:2','poster:print']).html.includes('data-act="problem"'),'at the threshold: the scenario button appears');
  pass('become-the-problem scenario: panel renders with the warning verbatim, and the Town Hearing offers it exactly at WARN_AT');
}
{
  // full boot: the scenario opens through the real handler; every new act fails closed without the module
  const g=bootGame({step:0,x:1,z:5},true);
  g.act('problem');
  assert.equal(g.$('panelTitle').textContent,g.L().PROBLEM_TITLE);
  const missing=bootGame({step:0,x:1,z:5},false);
  for(const a of ['problem','laws','advocate','arrest-cost','cost:arrest'])
    assert.doesNotThrow(()=>missing.act(a),'missing legality API must not throw for '+a);
  pass('full boot (problem scenario + fail-closed): the scenario opens through the real handler; all five new acts are no-ops without throwing when the module is absent');
}

// ---------------------------------------------------------------- 12. hearing-guard return-shape hardening (regression)
{
  const g=bootGame({step:0,x:1,z:5},false);
  const malformed=[
    ['null return',{hearingPanel:()=>null}],
    ['empty object',{hearingPanel:()=>({})}],
    ['non-string eyebrow',{hearingPanel:()=>({eyebrow:1,title:'t',html:'h'})}],
    ['non-string title',{hearingPanel:()=>({eyebrow:'e',title:null,html:'h'})}],
    ['non-string html',{hearingPanel:()=>({eyebrow:'e',title:'t',html:42})}]
  ];
  for(const [name,api] of malformed){
    g.window.MischiefLegality=api;
    g.$('panelTitle').textContent='sentinel';
    assert.doesNotThrow(()=>g.act('hearing'),'malformed return must not throw: '+name);
    assert.equal(g.$('panelTitle').textContent,'sentinel','malformed return must not open the panel: '+name);
  }
  g.window.MischiefLegality={hearingPanel:()=>({eyebrow:'e',title:'well-formed',html:'<p>h</p>',sceneId:'hearing'})};
  g.act('hearing');
  assert.equal(g.$('panelTitle').textContent,'well-formed','a well-formed return still opens the panel');
  const real=bootGame({step:0,x:1,z:5},true);
  real.act('hearing');
  assert.equal(real.$('panelTitle').textContent,real.L().TITLE,'the present API still opens the Town Hearing');
  // the same hardening guards the new handlers
  const h=bootGame({step:0,x:1,z:5},false);
  h.window.MischiefLegality={lawsPanel:()=>null,advocatePanel:()=>({}),arrestPanel:()=>({eyebrow:'e'}),problemPanel:()=>'nope'};
  for(const a of ['laws','advocate','arrest-cost','problem'])
    assert.doesNotThrow(()=>h.act(a),'malformed return must not throw for '+a);
  pass('hearing-guard return-shape hardening: null/empty/mistyped returns no longer throw and no longer open the panel, well-formed and present-API routes still open it, and the new handlers fail closed the same way');
}

console.log(`\n${checks} legality checks passed`);
