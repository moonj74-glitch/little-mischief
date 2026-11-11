// Dependency-free, non-browser smoke checks. For real visual QA use smoke.cjs.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
function scenario(step,x,z){
  const elements=new Map(),store=new Map();
  store.set('little-mischief-foundation-v11',JSON.stringify({step,x,z}));
  const context2d=new Proxy({
    createLinearGradient:()=>({addColorStop:()=>{}}),
    getImageData:()=>({data:[255,0,0,255]})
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
  const action=name=>{
    const element={dataset:{act:name},disabled:false,after(){},classList:{add(){}}};
    $('panelContent').listeners.click({target:{closest(sel){return sel==='[data-act]'?element:null}}});
  };
  const history=i=>{
    const el={dataset:{history:''+i},classList:{add(){}}};
    $('panelContent').listeners.click({target:{closest(sel){return sel==='[data-history]'?el:null}}});
  };
  ctx.world.camera();ctx.world.ground();ctx.world.scenery();ctx.world.markers();
  const foot=ctx.world.project(x,0,z),head=ctx.world.project(x,5,z);
  assert.ok(foot&&head&&head.y<foot.y,'world height must project above ground');
  const previous=ctx.world.yaw;ctx.world.yaw+=Math.PI*2;ctx.world.camera();
  assert.ok(ctx.world.project(x,5,z),'360-degree orbit must remain projectable');
  ctx.world.yaw=previous;ctx.world.camera();
  return {world:ctx.world,$,action,history,getSave:()=>JSON.parse(store.get('little-mischief-foundation-v11'))};
}
const j=scenario(0,-5,2);j.world.tryInteract();assert.equal(j.$('panelTitle').textContent,'Meet Jax');j.action('join');assert.equal(j.getSave().step,1);console.log('PASS character, renderer and first mission');
const h=scenario(1,-9,7);h.world.tryInteract();for(const i of [0,1,2])h.history(i);h.action('history-done');assert.equal(h.getSave().step,2);console.log('PASS interactive historical mural');
const n=scenario(2,16,-8);n.world.tryInteract();for(const i of [0,1,2])n.action('train:'+i);assert.equal(n.getSave().step,3);assert.equal(n.getSave().training,3);console.log('PASS three-step nonviolence rehearsal');
const m=scenario(3,-2,15);m.world.tryInteract();m.action('lyric:1');m.action('lyric:2');for(const i of [1,2,3,4])m.action('beat:'+i);assert.equal(m.getSave().step,4);console.log('PASS original chant workshop and rhythm');
const p=scenario(4,-17,-7);p.world.tryInteract();p.action('print');assert.equal(p.getSave().step,5);assert.equal(p.getSave().poster,true);console.log('PASS interactive poster workshop');
const f=scenario(5,8,4);f.world.tryInteract();f.action('finale:reckless');assert.match(f.$('panelTitle').textContent,/dangerous/);f.action('try-finale');f.action('finale:care');assert.equal(f.getSave().step,6);assert.equal(f.getSave().rally,true);console.log('PASS branching finale, safe exit, state persistence');
