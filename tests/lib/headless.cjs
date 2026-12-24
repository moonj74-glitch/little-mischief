// Boots the real dist/world.js and dist/game.js inside Node with a fake page (no browser), for
// tests/beta.cjs and tests/campaign.cjs (LMI BETA1). Storage, files, downloads and timers are FIXTURES
// the test controls. `content` picks which content file runs first: 'full' (dist/content.js),
// 'beta' (tools/beta-content.js) or 'none' (no file, which must behave like the full build).
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const SAVE='little-mischief-foundation-v11';
const CONTENT_FILES={full:path.join(root,'dist/content.js'),beta:path.join(root,'tools/beta-content.js')};

function matches(el,selector){
  const cls=el.classes instanceof Set?[...el.classes]:(el.classes||[]);
  const has=k=>el.dataset&&k in el.dataset;
  if(selector==='[data-act]')return has('act');
  if(selector==='[data-history]')return has('history');
  if(selector==='.history-stop[data-history]')return cls.includes('history-stop')&&has('history');
  if(selector==='.choices')return cls.includes('choices');
  return false;
}
function node(props,parent){
  return {dataset:{},classes:[],disabled:false,parent,notes:[],
    after(n){this.notes.push(n)},classList:{add(){},remove(){}},focus(){},querySelector(){return null},
    closest(selector){for(let el=this;el;el=el.parent)if(matches(el,selector))return el;return null},...props};
}

function boot(raw,{content='full'}={}){
  const store={value:raw===undefined?null:raw,writes:0,failWrite:false};
  const listeners={},intervals=[],downloads=[],elements=new Map(),notes=[];
  const context2d=new Proxy({createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]})},{get(t,p){return p in t?t[p]:()=>{}}});
  const makeElement=id=>({id,style:{},dataset:{},value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:'',listeners:{},files:[],classes:new Set(),
    classList:{add(c){this.owner.classes.add(c)},remove(c){this.owner.classes.delete(c)},contains(c){return this.owner.classes.has(c)}},
    addEventListener(name,fn){const all=this.all||(this.all={});(all[name]=all[name]||[]).push(fn);this.listeners[name]=e=>{for(const f of all[name])f(e)}},focus(){},setAttribute(){},click(){if(id==='backupLink'&&downloads.length)downloads[downloads.length-1].name=this.download},
    querySelectorAll(){return []},querySelector(){return null},
    getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id)){const el=makeElement(id);el.classList.owner=el;elements.set(id,el)}return elements.get(id)};
  const localStorage={getItem:k=>k===SAVE?store.value:null,setItem(k,v){if(store.failWrite)throw new Error('quota exceeded');store.writes++;store.value=String(v)}};
  class FileReader{readAsText(file){this.result=file.text;this.onload()}}
  class Blob{constructor(parts,opts){this.text=parts.join('');this.type=opts&&opts.type}}
  const URL={createObjectURL(blob){downloads.push({text:blob.text,type:blob.type});return 'blob:fixture'},revokeObjectURL(){}};
  const document={getElementById:$,querySelectorAll:()=>[],querySelector:()=>null,activeElement:null,
    createElement(tag){const n={tag,className:'',textContent:'',remove(){}};notes.push(n);return n}};
  const window={addEventListener(name,fn){(listeners[name]=listeners[name]||[]).push(fn)},devicePixelRatio:1};
  const ctx=vm.createContext({window,document,localStorage,FileReader,Blob,URL,location:{reload(){}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(fn){if(typeof fn==='function')fn()},clearTimeout(){},setInterval(fn){intervals.push(fn)},console});
  if(content!=='none')vm.runInContext(fs.readFileSync(CONTENT_FILES[content],'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(root,'dist/world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(canvas){super(canvas);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(root,'dist/game.js'),'utf8'),ctx);
  const panel=$('panelContent');
  const choices=node({classes:['choices']},node({},panel));
  const g={
    store,notes,downloads,world:ctx.world,Save:window.MischiefSave,$,
    raw:()=>store.value,
    saved:()=>JSON.parse(store.value),
    title:()=>$('panelTitle').textContent,
    content:()=>panel.innerHTML,
    status:()=>$('panelStatus').textContent,
    quest:()=>$('questText').textContent,
    panelOpen:()=>$('panelModal').classes.has('visible'),
    act(name){const b=node({dataset:{act:name}},choices);panel.listeners.click({target:b});return b},
    history(i){panel.listeners.click({target:node({dataset:{history:''+i},classes:['history-stop']},choices)})},
    start(){$('startButton').listeners.click()},
    ledger(){$('journalButton').listeners.click()},
    key(k,shift=false){let prevented=false;$('panelModal').listeners.keydown({key:k,shiftKey:shift,repeat:false,target:node({},null),preventDefault(){prevented=true}});return prevented},
    pagehide(){for(const fn of listeners.pagehide||[])fn()},
    autosave(){for(const fn of intervals)fn()},
    // Stand at x,z and press ACT, the way a player walks up to someone.
    at(x,z){const p=ctx.world.getPlayer();p.x=x;p.z=z;ctx.world.tryInteract()},
    nearby(x,z){const p=ctx.world.getPlayer();p.x=x;p.z=z;const n=ctx.world.getNearby();return n&&n.id},
    chooseFile(text){$('backupFile').files=[{name:'backup.json',size:Buffer.byteLength(text),text}];$('backupFile').listeners.change()},
    confirmToken(){const m=/data-act="backup-confirm:(\d+)"/.exec(panel.innerHTML);return m?m[1]:null}
  };
  return g;
}
const backupOf=(story,format)=>JSON.stringify({game:'little-mischief',kind:'story-backup',format:format||(story.step>6?2:1),exportedAt:'2026-12-08T12:00:00.000Z',story});
module.exports={boot,backupOf,SAVE};
