// Dependency-free regression checks for the two LMI CLOUDv18 defects (added by the LMI CLOUDv22 repair).
// No browser is needed. tests/journey.cjs covers the same behaviour with real controls in a real browser.
//
// logic.cjs fakes closest() so that only [data-act] ever matches, which hid the mural crash.
// Here closest() walks a real parent chain and matches the selectors the game actually uses,
// including the data-history attribute the game itself puts on the panel container.
// Saves passed to scenario() are test fixtures; they stand in for saves made by older builds.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const SLOGANS=['LET THE BUS ROLL','OUR TOWN, OUR RIDE','NEIGHBORS OVER NONSENSE'];

function matches(el,selector){
  const has=k=>el.dataset&&k in el.dataset;
  if(selector==='[data-act]')return has('act');
  if(selector==='[data-history]')return has('history');
  if(selector==='.history-stop[data-history]')return (el.classes||[]).includes('history-stop')&&has('history');
  throw new Error('regression.cjs does not know selector '+selector+'; teach matches() about it');
}
function node(props,parent){
  return {dataset:{},classes:[],disabled:false,parent,after(){},classList:{add(){}},...props,
    closest(selector){for(let el=this;el;el=el.parent)if(matches(el,selector))return el;return null}};
}

function scenario(save){
  const elements=new Map(),store=new Map(),drawn=[];
  if(save)store.set(SAVE,JSON.stringify(save));
  const context2d=new Proxy({
    createLinearGradient:()=>({addColorStop:()=>{}}),
    getImageData:()=>({data:[255,0,0,255]}),
    fillText:text=>{drawn.push(String(text))}
  },{get(t,p){return p in t?t[p]:()=>{}}});
  const makeElement=id=>({id,style:{},dataset:{},value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:'',listeners:{},classList:{add(){},remove(){}},addEventListener(name,fn){this.listeners[name]=fn},focus(){},setAttribute(){},getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const document={getElementById:$,querySelectorAll:()=>[]};
  const window={addEventListener(){},devicePixelRatio:1};
  const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  const ctx=vm.createContext({window,document,localStorage,performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(canvas){super(canvas);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  ctx.world.started=true;
  const panel=$('panelContent');
  const click=target=>panel.listeners.click({target});
  return {
    world:ctx.world,$,
    getSave:()=>JSON.parse(store.get(SAVE)),
    // Elements are built the way the game's own markup nests them inside #panelContent.
    clickStop:i=>click(node({classes:['history-stop'],dataset:{history:String(i)}},panel)),
    clickAction:name=>click(node({dataset:{act:name}},node({id:'wrapper'},panel))),
    boardText(){ctx.world.camera();drawn.length=0;ctx.world.noticeBoard();return [...drawn]}
  };
}
const boardShows=(s,expected)=>{
  const text=s.boardText();
  assert.ok(text.includes(expected),`notice board should show "${expected}" but drew: ${text.join(' | ')}`);
  for(const other of [...SLOGANS,'NOTICE BOARD'])if(other!==expected)assert.equal(text.includes(other),false,`notice board should not show "${other}"`);
};

// 1. Mural: three stops, then the finish button, through real selector matching.
const m=scenario({step:1,x:-9,z:7});
m.world.tryInteract();
assert.equal(m.$('panelTitle').textContent,'Three stops, one courageous road');
assert.ok('history' in m.$('panelContent').dataset,'the panel container still carries data-history, as in the real page');
for(const i of [0,1,2]){
  m.clickStop(i);
  assert.match(m.$('historyReveal').innerHTML,[/Journey of Reconciliation/,/Freedom Rides begin/,/Nonviolence and change/][i]);
}
assert.match(m.$('historyNext').innerHTML,/history-done/,'finish button appears after the third stop');
m.clickAction('history-done'); // threw "Cannot read properties of undefined (reading '0')" before the repair
assert.equal(m.getSave().step,2);assert.equal(m.getSave().history,1);
assert.equal(m.$('questText').textContent,'Train for nonviolent action');
console.log('PASS mural stops and BRING THE LESSON HOME work when the panel itself carries data-history');

// 2. Each selectable slogan appears on the town notice board once printed.
for(const [i,slogan] of SLOGANS.entries()){
  const p=scenario({step:4,x:-17,z:-7});
  boardShows(p,'NOTICE BOARD');
  p.world.tryInteract();p.$('slogan').value=String(i);p.clickAction('print');
  assert.equal(p.getSave().slogan,slogan);assert.equal(p.getSave().poster,true);
  boardShows(p,slogan);
}
console.log('PASS notice board shows whichever of the three slogans the player printed');

// 3. Existing saves keep working (fixtures standing in for saves from the unrepaired build).
boardShows(scenario({step:6,poster:true,rally:true,slogan:'OUR TOWN, OUR RIDE',x:1,z:5}),'OUR TOWN, OUR RIDE');
boardShows(scenario({step:5,poster:true,x:1,z:5}),'LET THE BUS ROLL');            // poster flag without a recorded slogan
boardShows(scenario({step:5,poster:true,slogan:'<b>not a real slogan</b>',x:1,z:5}),'LET THE BUS ROLL'); // unknown text is never drawn
boardShows(scenario({step:2,x:1,z:5}),'NOTICE BOARD');
boardShows(scenario(null),'NOTICE BOARD');
console.log('PASS older and unusual saves: saved slogan restored, missing or unknown slogan falls back, no poster stays blank');

// 4. Starting a new story clears the board again.
const r=scenario({step:6,poster:true,rally:true,slogan:'NEIGHBORS OVER NONSENSE',x:1,z:5});
boardShows(r,'NEIGHBORS OVER NONSENSE');
r.clickAction('reset');
assert.equal(r.getSave().step,0);
boardShows(r,'NOTICE BOARD');
console.log('PASS starting a new story returns the board to NOTICE BOARD');
