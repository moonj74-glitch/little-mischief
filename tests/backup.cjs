// Dependency-free checks for backup, restore and save safety (added by the LMI CLOUDv26 milestone).
// No browser is needed. tests/backup-journey.cjs proves the same feature with a real downloaded file
// and real player controls. Everything here is a FIXTURE: saves, files, storage failures and the
// "other tab" are simulated so that every refusal and failure path can be checked exactly.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const QUESTS=['Meet Jax at the square','Investigate the history mural','Train for nonviolent action','Make a chant with Jo','Design the bus poster','Gather at the last bus stop','Explore Mischiefville freely'];
const FRESH={step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:false};
const DONE={step:6,poster:true,rally:true,chant:'The streets belong to all! / Show up, speak out, stay kind!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:-12,z:6.5,started:true};
const MID={step:3,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:3,history:1,crowd:'',x:15,z:-7,started:true};
const story=over=>({...FRESH,started:true,...over});
const envelope=(s,over)=>JSON.stringify({game:'little-mischief',kind:'story-backup',format:1,exportedAt:'2026-11-11T12:00:00.000Z',story:s,...over});
// Objects made inside the game's sandbox have a different Object prototype, so compare plain copies.
const plain=o=>JSON.parse(JSON.stringify(o));
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function matches(el,selector){
  const has=k=>el.dataset&&k in el.dataset;
  if(selector==='[data-act]')return has('act');
  if(selector==='[data-history]')return has('history');
  if(selector==='.history-stop[data-history]')return (el.classes||[]).includes('history-stop')&&has('history');
  throw new Error('backup.cjs does not know selector '+selector);
}
function node(props,parent){
  return {dataset:{},classes:[],disabled:false,parent,after(){},classList:{add(){}},...props,
    closest(selector){for(let el=this;el;el=el.parent)if(matches(el,selector))return el;return null}};
}

// Boots the real world.js and game.js against a fake page whose storage, files and timers the test controls.
function boot(raw,options={}){
  const store={value:raw===undefined?null:raw,writes:0,failRead:!!options.failRead,failWrite:false,onWrite:null};
  const listeners={},intervals=[],downloads=[],readers=[],elements=new Map();
  const page={reloads:0,chooserOpened:0,holdReaders:false};
  const context2d=new Proxy({createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]})},{get(t,p){return p in t?t[p]:()=>{}}});
  const makeElement=id=>({id,style:{},dataset:{},value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:'',listeners:{},files:[],
    classList:{add(){},remove(){}},addEventListener(name,fn){this.listeners[name]=fn},focus(){},setAttribute(){},
    click(){if(id==='backupFile')page.chooserOpened++;if(id==='backupLink')downloads[downloads.length-1].name=this.download},
    getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const localStorage={
    getItem(k){if(store.failRead)throw new Error('storage read blocked');return k===SAVE?store.value:null},
    setItem(k,v){if(store.failWrite)throw new Error('quota exceeded');if(store.onWrite)store.onWrite();store.writes++;store.value=String(v)}
  };
  class FileReader{readAsText(file){this.file=file;readers.push(this);if(!page.holdReaders)this.finish()}
    finish(){if(this.file.fail){this.onerror()}else{this.result=this.file.text;this.onload()}}}
  class Blob{constructor(parts,opts){this.text=parts.join('');this.type=opts&&opts.type}}
  const URL={createObjectURL(blob){downloads.push({text:blob.text,type:blob.type});return 'blob:fixture'},revokeObjectURL(){}};
  const window={addEventListener(name,fn){(listeners[name]=listeners[name]||[]).push(fn)},devicePixelRatio:1};
  const ctx=vm.createContext({window,document:{getElementById:$,querySelectorAll:()=>[]},localStorage,FileReader,Blob,URL,location:{reload(){page.reloads++}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(fn){intervals.push(fn)},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(canvas){super(canvas);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const panel=$('panelContent');
  const g={
    store,page,readers,world:ctx.world,Save:window.MischiefSave,$,
    raw:()=>store.value,
    saved:()=>JSON.parse(store.value),
    title:()=>$('panelTitle').textContent,
    content:()=>panel.innerHTML,
    status:()=>$('panelStatus').textContent,
    quest:()=>$('questText').textContent,
    act:name=>panel.listeners.click({target:node({dataset:{act:name}},node({},panel))}),
    start(){$('startButton').listeners.click()},
    ledger(){$('journalButton').listeners.click()},
    closePanel(){$('closePanel').listeners.click()},
    pagehide(){for(const fn of listeners.pagehide||[])fn()},
    autosave(){for(const fn of intervals)fn()},
    storageEvent(key,newValue){for(const fn of listeners.storage||[])fn({key,newValue})},
    moveTo(x,z){const p=ctx.world.getPlayer();p.x=x;p.z=z},
    // What the game holds in memory right now, read through its own export without changing anything.
    live(){this.act('backup-download');const d=downloads[downloads.length-1];return JSON.stringify(JSON.parse(d.text).story)},
    lastDownload:()=>downloads[downloads.length-1],
    chooseFile(file){const text=file.text===undefined?'':file.text;$('backupFile').files=[{name:file.name||'backup.json',size:file.size===undefined?Buffer.byteLength(text):file.size,text,fail:!!file.fail}];$('backupFile').listeners.change()},
    confirmToken(){const m=/data-act="backup-confirm:(\d+)"/.exec(panel.innerHTML);return m?m[1]:null},
    restore(text){this.chooseFile({text});assert.equal(this.title(),'Replace your current story?',this.content());this.act('backup-confirm:'+this.confirmToken())}
  };
  return g;
}
// A started game with real progress already saved in this browser.
function playing(saved=MID){const g=boot(JSON.stringify(saved));g.start();return g}
const serialize=s=>JSON.stringify({...FRESH,...s});

// ---------------------------------------------------------------------------------------------
// 1. Pure validation
// ---------------------------------------------------------------------------------------------
{
  const Save=boot().Save,canStand=boot().world.canStand.bind(boot().world);
  for(let step=0;step<=Save.LAST_STEP;step++){const r=Save.readStory({step});assert.equal(r.ok,true);assert.deepEqual(plain(r.story),{...FRESH,step})}
  for(const bad of [Save.LAST_STEP+1,-1,2.5,'3',null,true,undefined]){assert.equal(Save.readStory({step:bad}).ok,false,'step '+bad)}
  assert.deepEqual(plain(Save.readStory(DONE).story),DONE,'every durable field is kept exactly');
  assert.deepEqual(plain(Object.keys(Save.readStory({z:2,step:1,x:3}).story)),Object.keys(FRESH),'fields come back in the saved order');
  const extra=Save.readStory({...MID,gold:999,admin:true});
  assert.equal(extra.ok,true);assert.equal('gold' in extra.story||'admin' in extra.story,false,'unknown properties are never copied');
  assert.equal(Save.readStory({...MID,x:16,z:-16},canStand).reason,'field','a position inside a building is refused');
  assert.equal(Save.readStory({...MID,x:90,z:0},canStand).field,'position');
  const round=Save.parseBackup(Save.makeBackup(DONE,new Date('2026-11-11T12:00:00Z')));
  assert.equal(round.ok,true);assert.deepEqual(plain(round.story),DONE);assert.equal(round.exportedAt,'2026-11-11T12:00:00.000Z');assert.equal(round.legacy,false);
  assert.equal(Save.parseBackup('﻿'+envelope(DONE)).ok,true,'a byte-order mark is tolerated');
  assert.equal(Save.serialize(DONE),JSON.stringify(DONE));
  pass('validation accepts steps 0 to 14 (both chapters), keeps every durable field, defaults missing ones and copies only known fields');
}

// ---------------------------------------------------------------------------------------------
// 2. Every refused file leaves memory and the exact stored bytes untouched
// ---------------------------------------------------------------------------------------------
const long=n=>'x'.repeat(n);
const Save0=boot().Save;
const REFUSED=[
  ['malformed JSON','{"game":"little-mischief",'],['empty file',''],['JSON null','null'],['JSON array','[]'],['JSON string','"hello"'],['JSON number','42'],['JSON true','true'],
  ['empty object','{}'],['unrelated object','{"hello":1}'],['array of saves','['+JSON.stringify(DONE)+']'],
  ['wrong game',envelope(DONE,{game:'other-game'})],['wrong kind',envelope(DONE,{kind:'settings'})],['missing game',JSON.stringify({kind:'story-backup',format:1,story:DONE})],
  ['future version',envelope(DONE,{format:Save0.FORMAT+1})],['version zero',envelope(DONE,{format:0})],['version as text',envelope(DONE,{format:'1'})],['fractional version',envelope(DONE,{format:1.5})],['missing version',JSON.stringify({game:'little-mischief',kind:'story-backup',story:DONE})],
  ['missing story',JSON.stringify({game:'little-mischief',kind:'story-backup',format:1})],['story null',envelope(null)],['story array',envelope([DONE])],['story without step',envelope({poster:true})],
  ['step as text',envelope({...DONE,step:'6'})],['step too high',envelope({...DONE,step:Save0.LAST_STEP+1})],['step negative',envelope({...DONE,step:-1})],['step fractional',envelope({...DONE,step:2.5})],['step null',envelope({...DONE,step:null})],
  ['poster as text',envelope({...DONE,poster:'yes'})],['rally as number',envelope({...DONE,rally:1})],['started as text',envelope({...DONE,started:'true'})],
  ['chant as number',envelope({...DONE,chant:5})],['chant too long',envelope({...DONE,chant:long(201)})],['chant with control character',envelope({...DONE,chant:'line one\nline two'})],
  ['slogan too long',envelope({...DONE,slogan:long(81)})],['slogan as object',envelope({...DONE,slogan:{}})],
  ['unknown ink',envelope({...DONE,palette:'neon'})],['ink as number',envelope({...DONE,palette:3})],
  ['training too high',envelope({...DONE,training:4})],['training negative',envelope({...DONE,training:-1})],['training fractional',envelope({...DONE,training:1.5})],['history too high',envelope({...DONE,history:2})],
  ['unknown crowd choice',envelope({...DONE,crowd:'reckless'})],
  ['x as text',envelope({...DONE,x:'1'})],['x null',envelope({...DONE,x:null})],['x far outside the map',envelope({...DONE,x:1e6})],['z outside the map',envelope({...DONE,z:500})],['position inside a building',envelope({...DONE,x:16,z:-16})],
  ['unsafe __proto__ in envelope','{"__proto__":{"step":6},"game":"little-mischief","kind":"story-backup","format":1,"story":'+JSON.stringify(DONE)+'}'],
  ['unsafe __proto__ in story','{"game":"little-mischief","kind":"story-backup","format":1,"story":{"__proto__":{"polluted":true},"step":6}}'],
  ['unsafe constructor in story',envelope({...DONE,constructor:{prototype:{polluted:true}}})],['unsafe prototype in story',envelope({...DONE,prototype:{}})],
  ['unsafe __proto__ in raw legacy save','{"__proto__":{"x":1},"step":2}'],['raw legacy save with bad step','{"step":22,"x":1,"z":5}'],
  ['oversize text',envelope({...DONE,chant:''}).replace('{','{"padding":"'+long(70000)+'",')]
];
{
  const g=playing(MID);
  const beforeRaw=g.raw(),beforeLive=g.live(),beforeWrites=g.store.writes;
  assert.equal(beforeRaw,JSON.stringify(MID));
  const stillSafe=label=>{
    assert.equal(g.raw(),beforeRaw,label+': stored bytes changed');
    assert.equal(g.live(),beforeLive,label+': story in memory changed');
    assert.equal(g.store.writes,beforeWrites,label+': something was written to storage');
    assert.equal(g.quest(),QUESTS[3],label+': quest changed');
  };
  for(const [label,text] of REFUSED){
    g.ledger();g.act('backup-restore');g.chooseFile({text});
    assert.equal(g.title(),'That file can’t be restored',label+' should be refused but showed: '+g.title());
    assert.equal(g.confirmToken(),null,label+': no confirm button may be offered');
    assert.match(g.content(),/Your current story has not been changed\./);
    stillSafe(label);
    g.closePanel();g.autosave();g.pagehide();stillSafe(label+' after autosave and leaving the page');
  }
  g.ledger();const readsBefore=g.readers.length;g.chooseFile({text:envelope(DONE),size:70000});
  assert.equal(g.title(),'That file can’t be restored');assert.equal(g.readers.length,readsBefore,'an oversize file is refused before it is read');stillSafe('oversize by file size');
  g.chooseFile({text:REFUSED[REFUSED.length-1][1],size:100});     // a file that misreports its size is still refused after reading
  assert.equal(g.title(),'That file can’t be restored');assert.match(g.content(),/too big/);assert.equal(g.readers.length,readsBefore+1);stillSafe('oversize text with a small reported size');
  g.chooseFile({text:envelope(DONE),fail:true});
  assert.equal(g.title(),'That file can’t be restored');assert.match(g.content(),/could not read that file/);stillSafe('file read failure');
  assert.equal({}.polluted,undefined);assert.equal(Object.prototype.polluted,undefined);
  pass(`${REFUSED.length+3} refused files (malformed, wrong shape, wrong game, future version, bad types and ranges, oversize, unsafe properties, read failure) changed neither memory nor stored bytes`);
}

// ---------------------------------------------------------------------------------------------
// 3. Accepted files: every step, legacy raw saves, and what is and is not copied
// ---------------------------------------------------------------------------------------------
{
  for(let step=0;step<=6;step++){
    const s=story({step,poster:step>=5,rally:step>=6,training:step>=3?3:0,history:step>=2?1:0,chant:step>=4?'A bus for everybody! / Keep our neighbors moving!':'',slogan:step>=5?'NEIGHBORS OVER NONSENSE':'',palette:step>=5?'coral':'sunshine',crowd:step>=6?'regroup':'',x:8,z:5});
    const g=playing(MID);g.ledger();g.restore(envelope(s));
    assert.equal(g.title(),'Your story is back');
    assert.equal(g.raw(),JSON.stringify(s),'step '+step+' stored exactly');assert.equal(g.live(),JSON.stringify(s));assert.equal(g.quest(),QUESTS[step]);
    assert.equal(g.world.step,step);assert.equal(g.world.poster,s.poster);assert.equal(g.world.rally,s.rally);assert.equal(g.world.slogan,s.slogan);
    assert.deepEqual([g.world.getPlayer().x,g.world.getPlayer().z],[8,5]);
  }
  const g=playing(MID);g.ledger();
  g.restore(envelope({...DONE,gold:999,nested:{step:0}},{note:'extra envelope keys are ignored'}));
  assert.equal(g.raw(),JSON.stringify(DONE),'only known fields reach storage');
  {const s=story({...DONE,step:10,x:8,z:5});const c=playing(MID);c.ledger();c.restore(envelope(s,{format:2}));
   assert.equal(c.title(),'Your story is back');assert.equal(c.raw(),JSON.stringify(s),'a chapter 2 backup (format 2) restores exactly');assert.equal(c.world.step,10);
   assert.equal(JSON.parse(c.Save.makeBackup(s,new Date())).format,2,'a chapter 2 backup is written as format 2');assert.equal(JSON.parse(c.Save.makeBackup(DONE,new Date())).format,1,'a chapter 1 backup stays format 1');}
  {const s=story({...DONE,step:21,x:8,z:5});const c=playing(MID);c.ledger();c.restore(envelope(s,{format:3}));
   assert.equal(c.title(),'Your story is back');assert.equal(c.raw(),JSON.stringify(s),'a finished chapter 3 backup (format 3) restores exactly');assert.equal(c.world.step,21);
   assert.equal(JSON.parse(c.Save.makeBackup(s,new Date())).format,3,'a chapter 3 backup is written as format 3');
   assert.equal(JSON.parse(c.Save.makeBackup({...s,step:14},new Date())).format,2,'the end of chapter 2 is still format 2, so the build before Chapter 3 can read it');}
  pass('backups for steps 0 to 6 restore exactly: stored bytes, memory, quest, town flags and position; unknown properties are dropped');
}
{
  // Fixtures shaped like saves from the unrepaired FOUNDATIONv11 build and from its own test scripts.
  const LEGACY=[
    ['full FOUNDATIONv11 save',{step:6,poster:true,rally:true,chant:'A bus for everybody! / No more last-bus blues!',slogan:'LET THE BUS ROLL',palette:'sunshine',training:3,history:1,crowd:'care',x:8.2,z:4.1,started:false}],
    ['step only',{step:2}],['logic.cjs fixture shape',{step:4,x:-17,z:-7}],
    ['smoke.cjs fixture shape',{step:5,x:8,z:4,training:3,history:1,poster:true,chant:'test chant'}],
    ['poster with no slogan',{step:5,poster:true,x:1,z:5}],['unknown slogan text',{step:5,poster:true,slogan:'<b>not a real slogan</b>',x:1,z:5}]
  ];
  for(const [label,legacy] of LEGACY){
    const expected={...FRESH,...legacy};
    const old=boot(JSON.stringify(legacy));                       // starts up from the old save
    assert.equal(old.quest(),QUESTS[legacy.step],label);
    assert.equal(old.live(),JSON.stringify(expected),label+': loads with missing fields defaulted');
    old.start();
    assert.deepEqual(old.saved(),{...expected,started:true},label+': saved again in the same format');
    old.ledger();old.act('backup-download');
    const file=old.lastDownload().text;                           // exports
    const fresh=boot();fresh.start();fresh.ledger();fresh.restore(file); // restores into an empty browser
    assert.equal(fresh.raw(),JSON.stringify({...expected,started:true}),label+': export then restore keeps every field');
    const direct=boot();direct.start();direct.ledger();direct.chooseFile({text:JSON.stringify(legacy)}); // the raw old save chosen as a file
    assert.equal(direct.title(),'Replace your current story?',label);assert.match(direct.content(),/A save copied from an earlier build/);
    direct.act('backup-confirm:'+direct.confirmToken());
    assert.deepEqual(direct.saved(),{...expected,started:true},label+': raw legacy save restores');
  }
  const odd=boot(JSON.stringify({step:5,poster:true,slogan:'<b>not a real slogan</b>',x:1,z:5}));
  assert.equal(odd.world.slogan,'','an unknown slogan is never drawn on the notice board');
  odd.start();odd.ledger();
  assert.match(odd.content(),/&lt;b&gt;not a real slogan&lt;\/b&gt;/);assert.equal(odd.content().includes('<b>not a real slogan'),false,'ledger escapes saved text');
  pass(`${LEGACY.length} legacy save shapes (fixtures) load, save, export and restore with defaults filled and the notice-board fallback kept`);
}
{
  const hostile=story({step:6,poster:true,rally:true,chant:'<img src=x onerror=alert(1)>',slogan:'"><script>alert(2)</script>',x:1,z:5});
  const g=playing(MID);g.ledger();g.chooseFile({text:envelope(hostile,{exportedAt:'<svg onload=alert(3)>'})});
  assert.equal(g.title(),'Replace your current story?');
  for(const view of [g.content(),(g.act('backup-confirm:'+g.confirmToken()),g.act('journal'),g.content())]){
    assert.equal(/<img|<script|<svg/.test(view),false,'imported text must never become markup');
    assert.match(view,/&lt;img src=x onerror=alert\(1\)&gt;/);
  }
  assert.equal(g.world.slogan,'','imported unknown slogan falls back on the notice board');
  pass('imported text is escaped in the preview and the ledger and never reaches the notice board unless it is a known slogan');
}

// ---------------------------------------------------------------------------------------------
// 4. Export
// ---------------------------------------------------------------------------------------------
{
  const g=playing(DONE);g.moveTo(-3.25,9.5);                      // walked since the last save
  assert.equal(g.saved().x,-12,'storage still has the older position');
  g.ledger();const writes=g.store.writes;g.act('backup-download');
  const d=g.lastDownload(),file=JSON.parse(d.text);
  assert.match(d.name,/^little-mischief-backup-\d{4}-\d{2}-\d{2}\.json$/);assert.equal(d.type,'application/json');
  assert.deepEqual(Object.keys(file),['game','kind','format','exportedAt','story']);
  assert.equal(file.game,'little-mischief');assert.equal(file.kind,'story-backup');assert.equal(file.format,1);assert.ok(Number.isFinite(Date.parse(file.exportedAt)));
  assert.deepEqual(file.story,{...DONE,x:-3.25,z:9.5},'the backup carries the live position and every durable field');
  assert.equal(g.store.writes,writes,'downloading a backup does not touch storage');
  assert.match(g.status(),/^Backup file created: little-mischief-backup-/);
  pass('download writes a small envelope (game, kind, format 1, date, story) with the LIVE position and changes nothing');
}

// ---------------------------------------------------------------------------------------------
// 5. Confirmation, cancel, changed file, repeated import
// ---------------------------------------------------------------------------------------------
{
  const g=playing(MID),beforeRaw=g.raw(),beforeLive=g.live();
  g.ledger();g.act('backup-restore');assert.equal(g.page.chooserOpened,1);
  g.chooseFile({text:envelope(DONE)});
  assert.equal(g.title(),'Replace your current story?');assert.match(g.content(),/Nothing has changed yet/);
  assert.equal(g.raw(),beforeRaw,'previewing a backup changes nothing');
  g.act('journal');                                               // KEEP MY CURRENT STORY
  assert.equal(g.title(),'The things you changed');assert.equal(g.raw(),beforeRaw);assert.equal(g.live(),beforeLive);
  g.chooseFile({text:envelope(DONE)});const closedToken=g.confirmToken();g.closePanel(); // closed with the × button
  g.act('backup-confirm:'+closedToken);                           // the stale button is pressed anyway
  assert.equal(g.raw(),beforeRaw,'a confirmation from a closed preview does nothing');assert.equal(g.status(),'Choose the backup file again.');
  pass('cancelling at the confirmation, or closing the preview, keeps the current story and cancels the pending restore');
}
{
  const g=playing(MID),beforeRaw=g.raw();
  const other=story({step:1,x:-4,z:3});
  g.ledger();g.chooseFile({text:envelope(DONE)});const first=g.confirmToken();
  g.act('backup-restore');g.chooseFile({text:envelope(other)});const second=g.confirmToken(); // CHOOSE A DIFFERENT FILE
  assert.notEqual(first,second);assert.match(g.content(),/Investigate the history mural/);
  g.act('backup-confirm:'+first);
  assert.equal(g.raw(),beforeRaw,'the earlier file’s confirmation is dead once another file is chosen');
  g.chooseFile({text:envelope(DONE)});const third=g.confirmToken();
  g.chooseFile({text:'not a backup'});                              // a bad file also cancels the earlier preview
  g.act('backup-confirm:'+third);assert.equal(g.raw(),beforeRaw);
  g.page.holdReaders=true;g.chooseFile({text:envelope(DONE)});const slow=g.readers[g.readers.length-1];
  g.page.holdReaders=false;g.chooseFile({text:envelope(other)});const fourth=g.confirmToken();
  slow.finish();                                                  // the first file finishes reading late
  assert.equal(g.confirmToken(),fourth,'a file that finishes reading late cannot replace the newer preview');
  g.act('backup-confirm:'+fourth);
  assert.equal(g.raw(),JSON.stringify(other),'only the most recently chosen file can be restored');
  pass('choosing a new file invalidates the earlier preview and confirmation, including a slow earlier read');
}
{
  const g=playing(MID),a=story({step:2,x:-8,z:6,history:1}),b=DONE;
  for(const s of [a,b,a,b,b,a]){g.ledger();g.restore(envelope(s));assert.equal(g.raw(),JSON.stringify(s));assert.equal(g.live(),JSON.stringify(s));assert.equal(g.quest(),QUESTS[s.step])}
  pass('repeated imports each replace the story cleanly');
}

// ---------------------------------------------------------------------------------------------
// 6. The restored story is saved before the live game switches, and old autosaves cannot undo it
// ---------------------------------------------------------------------------------------------
{
  const g=playing(MID);g.ledger();g.chooseFile({text:envelope(DONE)});
  let questAtWrite=null;g.store.onWrite=()=>{questAtWrite=g.quest()};
  g.act('backup-confirm:'+g.confirmToken());g.store.onWrite=null;
  assert.equal(questAtWrite,QUESTS[3],'storage is written while the old story is still live');
  assert.equal(g.quest(),QUESTS[6]);
  g.act('close');g.autosave();g.pagehide();
  assert.equal(g.raw(),JSON.stringify(DONE),'autosave and leaving the page keep the restored story');
  g.moveTo(-5,9);g.autosave();
  assert.deepEqual(g.saved(),{...DONE,x:-5,z:9},'play continues and saves from the restored story');
  pass('restore persists first, then switches the live story; later autosave and pagehide save the restored story');
}
{
  const g=playing(MID),beforeRaw=g.raw(),beforeLive=g.live();
  g.ledger();g.chooseFile({text:envelope(DONE)});
  g.store.failWrite=true;g.act('backup-confirm:'+g.confirmToken());
  assert.equal(g.title(),'The backup could not be saved here');assert.match(g.content(),/Your current story has not been changed\./);
  assert.equal(g.raw(),beforeRaw);assert.equal(g.quest(),QUESTS[3]);
  g.store.failWrite=false;assert.equal(g.live(),beforeLive,'memory still holds the original story');
  g.act('journal');g.act('close');g.moveTo(14,-6);g.autosave();
  assert.deepEqual(g.saved(),{...MID,x:14,z:-6},'the original story keeps saving normally afterwards');
  pass('a storage write failure during restore leaves stored bytes and the live story unchanged');
}

// ---------------------------------------------------------------------------------------------
// 7. Startup never replaces a saved story it cannot read
// ---------------------------------------------------------------------------------------------
{
  const UNREADABLE=['{"step":3,"poster":','null','[]','"text"','','{"step":99}','{"step":2,"poster":"yes"}','{"poster":true}','{"__proto__":{},"step":1}','{"step":4,"x":16,"z":-16}'];
  for(const bytes of UNREADABLE){
    const g=boot(bytes);
    assert.equal(g.raw(),bytes);assert.equal(g.store.writes,0,'startup wrote over '+bytes);
    g.pagehide();g.start();
    assert.equal(g.title(),'This browser’s saved story could not be read',bytes);
    g.act('close');g.moveTo(3,6);g.autosave();g.pagehide();
    g.ledger();assert.match(g.content(),/saved story could not be read/);
    assert.equal(g.raw(),bytes,'bytes must survive play, autosave and leaving the page: '+bytes);assert.equal(g.store.writes,0);
    g.act('save-help');g.act('save-raw-download');
    assert.equal(g.lastDownload().text,bytes,'the unreadable save downloads exactly as stored');assert.equal(g.lastDownload().name,'little-mischief-unreadable-save.txt');
    assert.equal(g.raw(),bytes);
  }
  const fresh=boot('{"step":3,"poster":');fresh.start();fresh.act('reset-confirm');
  assert.match(fresh.content(),/could not read will be replaced\. Download it first/);
  assert.equal(fresh.store.writes,0,'asking about a new story changes nothing');
  fresh.act('reset');
  assert.deepEqual(fresh.saved(),{...FRESH,started:true},'New Story is the player’s explicit decision to replace it');
  fresh.moveTo(2,6);fresh.autosave();assert.equal(fresh.saved().x,2,'saving resumes after the decision');
  fresh.ledger();assert.equal(/could not be read/.test(fresh.content()),false);
  const rescued=boot('garbage');rescued.start();rescued.act('backup-restore');rescued.restore(envelope(DONE));
  assert.equal(rescued.raw(),JSON.stringify(DONE));rescued.act('close');rescued.moveTo(-11,7);rescued.autosave();assert.equal(rescued.saved().x,-11);
  pass(`${UNREADABLE.length} unreadable stored saves survive startup, play, autosave and pagehide byte for byte; only New Story or Restore replaces them`);
}
{
  const g=boot(JSON.stringify(MID),{failRead:true});
  g.start();assert.equal(g.title(),'This browser is not letting Little Mischief save');
  g.act('close');g.moveTo(3,6);g.autosave();g.pagehide();
  assert.equal(g.store.writes,0,'nothing is written when storage could not be read at startup');assert.equal(g.raw(),JSON.stringify(MID));
  g.ledger();g.chooseFile({text:envelope(DONE)});g.act('backup-confirm:'+g.confirmToken());
  assert.equal(g.title(),'The backup could not be saved here');assert.equal(g.quest(),QUESTS[0]);assert.equal(g.store.writes,0);
  g.act('journal');g.act('backup-download');assert.equal(JSON.parse(g.lastDownload().text).story.x,3,'a backup can still be downloaded');
  pass('a storage read failure at startup blocks every write, keeps the stored story and still allows a backup download');
}
{
  const g=playing(MID),beforeRaw=g.raw();
  g.store.failWrite=true;g.moveTo(10,-5);g.autosave();g.pagehide();
  assert.equal(g.raw(),beforeRaw,'a failed write leaves the last good save');
  g.ledger();assert.match(g.content(),/Your latest progress could not be saved/);g.act('close');
  g.store.failWrite=false;g.autosave();
  assert.deepEqual(g.saved(),{...MID,x:10,z:-5});
  g.ledger();assert.equal(/could not be saved/.test(g.content()),false,'the warning clears once saving works again');
  pass('an autosave write failure keeps the last good save, warns the player, and recovers when storage works again');
}
{
  const g=boot(JSON.stringify(DONE));
  assert.equal(g.store.writes,0,'opening the game does not rewrite an unchanged save');
  g.start();g.pagehide();assert.equal(g.store.writes,0);assert.equal(g.raw(),JSON.stringify(DONE));
  pass('loading and leaving without playing writes nothing');
}

// ---------------------------------------------------------------------------------------------
// 8. Another tab changes the same story
// ---------------------------------------------------------------------------------------------
{
  const other=JSON.stringify(DONE);
  const g=playing(MID);g.moveTo(14,-6);
  g.store.value=other;g.storageEvent(SAVE,other);                 // the other tab saved
  assert.equal(g.title(),'This story changed in another tab');
  g.act('close');g.moveTo(13,-5);g.autosave();g.pagehide();
  assert.equal(g.raw(),other,'this tab must not overwrite the other tab’s story');
  g.ledger();assert.match(g.content(),/This story changed in another tab/);
  g.act('save-help');g.act('save-reload');assert.equal(g.page.reloads,1);

  const keep=playing(MID);keep.moveTo(14,-6);keep.store.value=other;keep.storageEvent(SAVE,other);
  keep.act('backup-download');assert.equal(JSON.parse(keep.lastDownload().text).story.step,3,'this tab’s story can be downloaded first');
  keep.act('save-keep');                                          // explicit decision
  assert.deepEqual(keep.saved(),{...MID,x:14,z:-6});assert.equal(keep.status(),'This tab’s story is now the saved one.');
  keep.act('close');keep.moveTo(12,-6);keep.autosave();assert.equal(keep.saved().x,12,'saving resumes after the decision');

  const silent=playing(MID);silent.moveTo(14,-6);silent.store.value=other; // no storage event arrives
  silent.autosave();
  assert.equal(silent.raw(),other,'the check before every write catches a change even without an event');
  assert.equal(silent.title(),'This story changed in another tab');
  silent.act('close');silent.pagehide();assert.equal(silent.raw(),other);

  const calm=playing(MID);calm.storageEvent('some-other-key','x');calm.storageEvent(SAVE,calm.raw());
  calm.moveTo(14,-6);calm.autosave();assert.equal(calm.saved().x,14,'unrelated or identical storage events do not stop saving');

  const cleared=playing(MID);cleared.store.value=null;cleared.storageEvent(null,null); // site data cleared elsewhere
  cleared.act('close');cleared.autosave();assert.equal(cleared.raw(),null,'a cleared save is not silently recreated');
  pass('a second tab changing the story stops this tab’s autosave and pagehide save until reload or an explicit choice');
}

console.log(`\n${checks} backup checks passed`);
