// Dependency-free checks that the notice board writing uses the ink the player chose (LMI CLOUDv29).
// No browser is needed. tests/ink-journey.cjs proves the same thing with real controls.
// Everything here is a FIXTURE: saves, backup files and the page are simulated.
//
// The colour is never taken from saved text. The save only names one of the three existing inks,
// and the colour comes from the game's own table of those inks.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const INKS={sunshine:'#ffce76',mint:'#b4dac0',coral:'#e78f80'};   // the first colour of each existing ink in game.js
const OLD_RED='#bc594f',EMPTY_GREY='#7b7771',HEADING='#5b6d6b',SHADOW='#1e3439';
const SLOGANS=['LET THE BUS ROLL','OUR TOWN, OUR RIDE','NEIGHBORS OVER NONSENSE'];
const FRESH={step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:false};
const envelope=s=>JSON.stringify({game:'little-mischief',kind:'story-backup',format:1,exportedAt:'2026-11-11T12:00:00.000Z',story:s});
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function node(props,parent){
  return {dataset:{},classes:[],disabled:false,parent,after(){},classList:{add(){}},...props,
    closest(selector){
      if(selector!=='[data-act]'&&selector!=='.history-stop[data-history]')throw new Error('ink.cjs does not know selector '+selector);
      for(let el=this;el;el=el.parent)if(selector==='[data-act]'&&'act' in el.dataset)return el;return null}};
}
// Boots the real world.js and game.js against a fake page. Every canvas text is recorded with its fill colour.
function boot(raw){
  const store={value:raw===undefined?null:raw,writes:0};
  const listeners={},downloads=[],elements=new Map(),drawn=[];
  const canvas={fillStyle:'',createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]}),fillText(text){drawn.push([String(text),String(this.fillStyle)])}};
  const context2d=new Proxy(canvas,{get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});
  const makeElement=id=>({id,style:{},dataset:{},value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:'',listeners:{},files:[],
    classList:{add(){},remove(){}},addEventListener(name,fn){this.listeners[name]=fn},focus(){},setAttribute(){},
    click(){if(id==='backupLink')downloads[downloads.length-1].name=this.download},
    getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const localStorage={getItem:k=>k===SAVE?store.value:null,setItem(k,v){store.writes++;store.value=String(v)}};
  class FileReader{readAsText(file){this.result=file.text;this.onload()}}
  class Blob{constructor(parts){this.text=parts.join('')}}
  const URL={createObjectURL(blob){downloads.push({text:blob.text});return 'blob:fixture'},revokeObjectURL(){}};
  const window={addEventListener(name,fn){(listeners[name]=listeners[name]||[]).push(fn)},devicePixelRatio:1};
  const ctx=vm.createContext({window,document:{getElementById:$,querySelectorAll:()=>[]},localStorage,FileReader,Blob,URL,location:{reload(){}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const panel=$('panelContent');
  const g={
    store,$,world:ctx.world,
    raw:()=>store.value,saved:()=>JSON.parse(store.value),
    title:()=>$('panelTitle').textContent,content:()=>panel.innerHTML,
    act:name=>panel.listeners.click({target:node({dataset:{act:name}},node({},panel))}),
    start(){$('startButton').listeners.click()},
    interact(){ctx.world.tryInteract()},
    pagehide(){for(const fn of listeners.pagehide||[])fn()},
    // One repaint of the notice board: every text it draws, with the colours used, in order.
    board(){ctx.world.camera();drawn.length=0;ctx.world.noticeBoard();return drawn.map(d=>d.slice())},
    exportBackup(){this.act('backup-download');return downloads[downloads.length-1].text},
    chooseFile(text){$('backupFile').files=[{name:'backup.json',size:Buffer.byteLength(text),text}];$('backupFile').listeners.change()},
    restore(text){this.chooseFile(text);assert.equal(this.title(),'Replace your current story?',this.content());this.act(/data-act="(backup-confirm:\d+)"/.exec(panel.innerHTML)[1])},
    print(slogan,ink){this.interact();assert.equal(this.title(),'Design a tiny revolution');$('slogan').value=String(SLOGANS.indexOf(slogan));$('ink').value=ink;this.act('print');assert.equal(this.title(),'That is some fine ink');this.act('close')}
  };
  return g;
}
// The board draws a heading and one line of writing, each as a dark shadow followed by the lettering.
function boardShows(g,text,colour,label){
  const painted=g.board();
  assert.deepEqual(painted,[['COMMUNITY',SHADOW],['COMMUNITY',HEADING],[text,SHADOW],[text,colour]],label);
}
const atPress=()=>{const g=boot(JSON.stringify({...FRESH,step:4,training:3,history:1,chant:'A bus for everybody! / No more last-bus blues!',x:-17,z:-7,started:true}));g.start();return g};

// 1. Each existing ink, chosen in the poster panel, colours the writing on the board.
for(const [ink,colour] of Object.entries(INKS)){
  for(const slogan of SLOGANS){
    const g=atPress();
    boardShows(g,'NOTICE BOARD',EMPTY_GREY,'before printing');
    g.print(slogan,ink);
    assert.equal(g.saved().palette,ink);assert.equal(g.saved().slogan,slogan);assert.equal(g.saved().poster,true);
    assert.deepEqual(Object.keys(g.saved()),Object.keys(FRESH),'the save still has exactly the twelve fields');
    boardShows(g,slogan,colour,`${ink} / ${slogan}`);
    boardShows(g,slogan,colour,`${ink} / ${slogan} on a second repaint`);
  }
}
pass('each of the three inks, with each of the three slogans, colours the notice board writing and keeps doing so on repaint');

// 2. The choice comes back after leaving, after a restart, and from a backup file.
for(const [ink,colour] of Object.entries(INKS)){
  const g=atPress();g.print('NEIGHBORS OVER NONSENSE',ink);
  g.act('journal');g.act('close');g.pagehide();                    // open and close a panel, then leave the page
  boardShows(g,'NEIGHBORS OVER NONSENSE',colour,ink+' after returning from a panel');
  const again=boot(g.raw());                                       // the browser is opened again on the same save
  boardShows(again,'NEIGHBORS OVER NONSENSE',colour,ink+' after restart, before Play');
  again.start();boardShows(again,'NEIGHBORS OVER NONSENSE',colour,ink+' after restart and Play');
  assert.equal(again.store.writes,0,'restarting does not rewrite the save');
  g.act('journal');const file=g.exportBackup();
  assert.equal(JSON.parse(file).story.palette,ink);
  const other=boot();other.start();                                // a different, empty browser
  boardShows(other,'NOTICE BOARD',EMPTY_GREY,'empty browser');
  other.act('journal');other.restore(file);
  boardShows(other,'NEIGHBORS OVER NONSENSE',colour,ink+' restored from its backup file');
  other.act('reset');boardShows(other,'NOTICE BOARD',EMPTY_GREY,'new story clears the board');
}
pass('the chosen ink survives leaving and returning, a restart, and a backup restored into an empty browser; New Story clears it');

// 3. The backup file the browser actually downloaded during LMI CLOUDv26 (mint ink) restores in mint.
{
  const file=path.resolve(__dirname,'../test-evidence/LMI-CLOUDv26/downloaded-complete-backup.json');
  const text=fs.readFileSync(file,'utf8');
  assert.equal(JSON.parse(text).story.palette,'mint');
  const g=boot();g.start();g.act('journal');g.restore(text);
  boardShows(g,'OUR TOWN, OUR RIDE',INKS.mint,'LMI CLOUDv26 downloaded backup');
  pass('the existing LMI CLOUDv26 downloaded backup file restores with its mint ink on the board');
}

// 4. Default and older saves.
{
  const full=boot(JSON.stringify({step:6,poster:true,rally:true,chant:'A bus for everybody! / No more last-bus blues!',slogan:'LET THE BUS ROLL',palette:'sunshine',training:3,history:1,crowd:'care',x:8.2,z:4.1,started:false}));
  boardShows(full,'LET THE BUS ROLL',INKS.sunshine,'full FOUNDATIONv11 save with the default poster');
  const coral=boot(JSON.stringify({step:6,poster:true,rally:true,slogan:'OUR TOWN, OUR RIDE',palette:'coral',x:1,z:5}));
  boardShows(coral,'OUR TOWN, OUR RIDE',INKS.coral,'older save that recorded coral');
  const bare=boot(JSON.stringify({step:5,poster:true,x:1,z:5}));    // poster flag only, as in the old test fixtures
  boardShows(bare,'LET THE BUS ROLL',INKS.sunshine,'poster with no slogan or ink recorded takes the default poster: default slogan, default ink');
  assert.equal(bare.store.writes,1);assert.equal(bare.saved().palette,'sunshine','the missing field is filled with the FOUNDATIONv11 default');
  const odd=boot(JSON.stringify({step:5,poster:true,slogan:'<b>not a real slogan</b>',palette:'mint',x:1,z:5}));
  boardShows(odd,'LET THE BUS ROLL',INKS.mint,'unknown slogan falls back to the default words, in the saved ink');
  const none=boot(JSON.stringify({step:3,palette:'coral',x:1,z:5}));
  boardShows(none,'NOTICE BOARD',EMPTY_GREY,'no poster: the empty board ignores any saved ink');
  boardShows(boot(),'NOTICE BOARD',EMPTY_GREY,'no save at all');
  pass('default and older saves: saved ink is used, a missing ink takes the default, an unknown slogan keeps its fallback, an empty board stays grey');
}

// 5. Unknown or hostile ink values never reach the canvas.
{
  const HOSTILE=['neon','constructor','__proto__','toString','hasOwnProperty','#ff0000','red','javascript:alert(1)','url(https://example.invalid/x)','sunshine ','SUNSHINE',''];
  const NOT_TEXT=[0,1,null,true,['coral'],{sunshine:1}];
  const good=JSON.stringify({...FRESH,step:6,poster:true,rally:true,slogan:'OUR TOWN, OUR RIDE',palette:'coral',started:true});
  for(const bad of [...HOSTILE,...NOT_TEXT]){
    const label=JSON.stringify(bad);
    // (a) as a backup file: refused, and the story and its colour stay as they were
    const g=boot(good);g.start();g.act('journal');
    g.chooseFile(envelope({...FRESH,step:6,poster:true,slogan:'NEIGHBORS OVER NONSENSE',palette:bad}));
    assert.equal(g.title(),'That file can’t be restored',label);
    assert.equal(g.raw(),good,label+': stored bytes changed');
    boardShows(g,'OUR TOWN, OUR RIDE',INKS.coral,label+' refused as a backup');
    // (b) already in storage: kept as an unreadable save, never drawn
    const bytes=JSON.stringify({step:6,poster:true,slogan:'OUR TOWN, OUR RIDE',palette:bad,x:1,z:5});
    const s=boot(bytes);
    assert.equal(s.raw(),bytes,label+': unreadable save must be kept');assert.equal(s.store.writes,0);
    boardShows(s,'NOTICE BOARD',EMPTY_GREY,label+' in storage');
    assert.equal(s.world.ink,INKS.sunshine,label+': the unsaved default story keeps the default ink, not the bad value');
  }
  // (c) the board's own guard: if no ink were resolved, it would use its original colour
  const w=atPress();w.print('OUR TOWN, OUR RIDE','mint');
  w.world.ink='';boardShows(w,'OUR TOWN, OUR RIDE',OLD_RED,'with no resolved ink the board falls back to its original colour');
  const colours=new Set();
  for(const ink of Object.keys(INKS)){const g=atPress();g.print('LET THE BUS ROLL',ink);for(const [,c] of g.board())colours.add(c)}
  assert.deepEqual([...colours].sort(),[SHADOW,HEADING,...Object.values(INKS)].sort(),'only the existing colours are ever used');
  pass(`${HOSTILE.length+NOT_TEXT.length} unknown or hostile ink values were refused as backups, kept untouched in storage, and never drawn`);
}

console.log(`\n${checks} ink checks passed`);
