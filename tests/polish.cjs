// LMI BETA2 (2026-12-11): beta polish checks, headless in Node, no browser.
// Covers: the town drawn once and then left still behind a panel or the title screen; the device's
// reduce-motion setting (also when it changes live); + and - zoom keys; saving when the page is hidden,
// with the usual save guards; screen-reader announcements of a new goal and of what is nearby; the
// interact prompt as a keyboard button; and static checks on the page and style sheet for phones.
// Everything here is a FIXTURE: saves are written directly and the page, pointer and drawing are simulated.
// The real look on a phone, and how a screen reader reads it, still need a person and a device.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const BASE={step:1,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:true};
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function boot(save,{reduce=false,raw,beta=false}={}){
  const store={value:raw!==undefined?raw:save===undefined?null:JSON.stringify(save),writes:0};
  const elements=new Map(),card={scrollTop:0},focus={id:null},canvasListeners={},windowListeners={},docListeners={},drawn=[];
  // Every drawing call is recorded with its arguments, so two frames can be compared.
  const context2d=new Proxy({createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]}),measureText:()=>({width:50})},
    {get(t,p){return p in t?t[p]:(...a)=>{drawn.push(p+'('+a.map(v=>typeof v==='number'?v.toFixed(4):String(v)).join(',')+')')}},set(t,p,v){t[p]=v;return true}});
  const makeElement=id=>{const classes=new Set(id==='panelModal'||id==='interact'?['hidden']:id==='introModal'?['visible']:[]),attrs={};
    const el={id,style:{},dataset:{},value:'',innerHTML:'',textContent:'',listeners:{},files:[],attrs,
      classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},classes,
      addEventListener(name,fn){(id==='world'?canvasListeners:this.listeners)[name]=fn},focus(){focus.id=id},setAttribute(k,v){attrs[k]=String(v)},click(){},setPointerCapture(){},
      querySelector(sel){return id==='panelModal'&&sel==='.modal-card'?card:null},querySelectorAll(){return []},
      getBoundingClientRect(){return {width:1280,height:800}},getContext(){return context2d},closest(){return null}};return el};
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const media={reduce,listeners:[]};
  const matchMedia=q=>q.includes('reduced-motion')?{get matches(){return media.reduce},addEventListener(n,fn){media.listeners.push(fn)}}:{matches:false,addEventListener(){}};
  const window={addEventListener(name,fn){(windowListeners[name]=windowListeners[name]||[]).push(fn)},devicePixelRatio:1,matchMedia};
  const document={getElementById:$,querySelectorAll:()=>[],querySelector:()=>null,createElement:t=>({tag:t,className:'',textContent:'',remove(){}}),hidden:false,addEventListener(name,fn){(docListeners[name]=docListeners[name]||[]).push(fn)}};
  let frame=null;
  const ctx=vm.createContext({window,document,
    localStorage:{getItem:k=>k===SAVE?store.value:null,setItem(k,v){store.writes++;store.value=String(v)}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(fn){frame=fn},setTimeout(fn){if(typeof fn==='function')fn()},clearTimeout(){},setInterval(){},clearInterval(){},console});
  if(beta)vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../tools/beta-content.js'),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const world=ctx.world;let now=0;
  const fire=(list,e)=>{for(const fn of list||[])fn(e)};
  return {world,$,store,media,drawn,document,card,focus,
    start(){$('startButton').listeners.click()},
    frames(n=1){for(let i=0;i<n;i++){now+=16;frame(now)}return world.frames},
    key(k,target={closest:()=>null}){fire(windowListeners.keydown,{key:k,repeat:false,target,preventDefault(){}})},
    hide(){document.hidden=true;fire(docListeners.visibilitychange)},
    show(){document.hidden=false;fire(docListeners.visibilitychange)},
    otherTab(raw){store.value=raw;fire(windowListeners.storage,{key:SAVE})},
    resize(){fire(windowListeners.resize)},
    setReduce(on){media.reduce=on;for(const fn of media.listeners)fn({matches:on})},
    spoken:()=>$('hintLive').textContent,
    title:()=>$('panelTitle').textContent,
    panelOpen:()=>$('panelModal').classes.has('visible')};
}

// 1. Behind the title screen or a panel the town is drawn once and then left still.
{
  const g=boot({...BASE});
  const first=g.frames(1);g.frames(20);
  assert.equal(g.world.frames,first,'the title screen covers the town: it is drawn once, not every frame');
  g.resize();g.frames(5);assert.equal(g.world.frames,first+1,'a resize (which clears the canvas) draws it once more');
  g.start();const atStart=g.world.frames;g.frames(10);
  assert.equal(g.world.frames,atStart+10,'while playing, every frame is drawn');
  g.$('journalButton').listeners.click();assert.ok(g.panelOpen());
  const atPanel=g.world.frames;g.frames(10);
  assert.equal(g.world.frames,atPanel+1,'opening a panel draws one more frame and then holds still');
  g.world.poster=true;g.frames(3);
  assert.equal(g.world.frames,atPanel+2,'something the town shows changes behind the panel: it is drawn again, once');
  g.world.setState({...BASE,step:3});g.frames(3);
  assert.equal(g.world.frames,atPanel+3,'a restored story behind the panel is drawn once');
  g.$('closePanel').listeners.click();const atClose=g.world.frames;g.frames(4);
  assert.equal(g.world.frames,atClose+4,'closing the panel brings back every frame');
  pass('the town is drawn once and then left still behind the title screen and panels, and redrawn when it changes or the window resizes');
}

// 2. The device's reduce-motion setting: no walking bob, no cheering bounce; followed live.
{
  const drawAt=(g,p,clock)=>{g.world.clock=clock;g.drawn.length=0;g.world.person(p,.016);return g.drawn.join(';')};
  const setup=reduce=>{const g=boot({...BASE,step:6,poster:true,rally:true,slogan:'NEIGHBORS OVER NONSENSE'},{reduce});g.start();g.frames(1);g.world.camera();
    const fan=g.world.crowd()[0];const player=g.world.getPlayer();return {g,fan,player}};
  {
    const {g,fan,player}=setup(false);
    assert.equal(g.world.reduceMotion,false);
    assert.notEqual(drawAt(g,fan,0),drawAt(g,fan,.3),'with motion allowed, a neighbor at the bus stop bounces after the ending');
    g.world.moving=true;assert.notEqual(drawAt(g,player,0),drawAt(g,player,.1),'and the player bobs while walking');
    g.setReduce(true);assert.equal(g.world.reduceMotion,true,'the setting is followed when it changes while the game is open');
    assert.equal(drawAt(g,fan,0),drawAt(g,fan,.3),'after the change the neighbor stands still');
  }
  {
    const {g,fan,player}=setup(true);
    assert.equal(g.world.reduceMotion,true);
    assert.equal(drawAt(g,fan,0),drawAt(g,fan,.3),'with reduced motion the neighbor stands still');
    g.world.moving=true;assert.equal(drawAt(g,player,0),drawAt(g,player,.1),'and the player does not bob');
  }
  const css=fs.readFileSync(path.join(dist,'style.css'),'utf8');
  assert.match(css,/prefers-reduced-motion:reduce\)\{[^}]*animation-iteration-count:1!important/,'endless page animations (the pointer pulse) run once, not as a flicker');
  pass('reduced motion: neighbors and the player stay still, the setting is followed live, and page animations stop instead of flickering');
}

// 3. + and - zoom from the keyboard, within the same limits as the mouse wheel.
{
  const g=boot({...BASE});g.start();
  const d=g.world.distance;
  g.key('+');assert.equal(g.world.distance,d-2,'+ zooms in one notch');
  g.key('-');g.key('-');assert.equal(g.world.distance,d+2,'- zooms out');
  for(let i=0;i<30;i++)g.key('-');assert.equal(g.world.distance,37,'zoom out stops where the wheel stops');
  for(let i=0;i<30;i++)g.key('=');assert.equal(g.world.distance,11,'zoom in stops where the wheel stops');
  g.$('journalButton').listeners.click();const held=g.world.distance;g.key('-');
  assert.equal(g.world.distance,held,'the keys do nothing while a panel is open');
  const html=fs.readFileSync(path.join(dist,'index.html'),'utf8'),game=fs.readFileSync(path.join(dist,'game.js'),'utf8');
  assert.match(html,/\+\/−: zoom/,'the controls strip lists the zoom keys');
  assert.match(game,/Scroll or \+ \/ −: zoom/,'and so does How to play');
  pass('+ and - zoom the camera from the keyboard, inside the wheel’s limits, and not behind a panel; both control lists say so');
}

// 4. The story is saved the moment the page is hidden (phones often never send pagehide), with the save guards.
{
  const g=boot({...BASE});g.start();
  const p=g.world.getPlayer();p.x=3.25;p.z=6.5;
  g.hide();
  const saved=JSON.parse(g.store.value);
  assert.equal(saved.x,3.25);assert.equal(saved.z,6.5);
  assert.deepEqual(Object.keys(saved).sort(),Object.keys(BASE).sort(),'the same twelve fields, nothing added');
  g.show();
  // Another tab changes the story: hiding this tab must not write over it.
  const other=JSON.stringify({...BASE,step:4,x:-1,z:-1});
  g.otherTab(other);p.x=9;g.hide();
  assert.equal(g.store.value,other,'a story changed in another tab is not overwritten when this tab is hidden');
  // An unreadable stored story is never replaced by hiding the page.
  const u=boot(undefined,{raw:'{"step": oops'});u.start();u.world.getPlayer().x=4;u.hide();
  assert.equal(u.store.value,'{"step": oops','an unreadable save is kept exactly as stored');
  assert.equal(u.store.writes,0);
  pass('hiding the page saves the story (same twelve fields), but never over another tab’s story or an unreadable save');
}
// 5. Screen readers hear a new goal and what is nearby; the interact prompt works as a keyboard button.
{
  const g=boot({...BASE,step:0,x:1,z:5});
  g.start();
  assert.equal(g.spoken(),'','starting the game does not repeat the goal over the welcome message');
  const p=g.world.getPlayer();p.x=-5;p.z=3.2;g.frames(1);
  assert.match(g.spoken(),/^Jax is nearby\. Press E to interact\.$/,'walking up to Jax is announced');
  g.$('hintLive').textContent='';g.frames(3);
  assert.equal(g.spoken(),'','standing still next to Jax is not announced again');
  g.$('interact').listeners.keydown({key:'Enter',repeat:false,preventDefault(){},stopPropagation(){}});
  assert.ok(g.panelOpen(),'Enter on the interact prompt talks to Jax');
  g.$('panelContent').listeners.click({target:{closest:s=>s==='[data-act]'?{dataset:{act:'join'}}:null}});
  assert.match(g.spoken(),/^Next: Investigate the history mural\./,'the new goal is announced when it changes');
  const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
  assert.match(html,/<div id="interact" class="hidden" role="button" tabindex="0">/,'the interact prompt is a focusable button for keyboards and screen readers');
  const g3=boot({...BASE,step:0,x:-5,z:3.2});g3.start();g3.frames(1);
  g3.$('interact').listeners.keydown({key:'a',repeat:false,preventDefault(){},stopPropagation(){}});
  assert.equal(g3.panelOpen(),false,'other keys on the prompt do nothing');
  g3.$('interact').listeners.keydown({key:' ',repeat:false,preventDefault(){},stopPropagation(){}});
  assert.ok(g3.panelOpen(),'Space on the prompt talks to Jax too');
  pass('a new goal and what is nearby are announced to screen readers, once each; the interact prompt answers Enter and Space');
}

// 6. Phones: safe areas, touch pads that never select text, readable small print, short landscape screens.
{
  const css=fs.readFileSync(path.join(dist,'style.css'),'utf8');
  const tail=css.slice(css.indexOf('LMI BETA2 polish'));
  assert.ok(tail.length>100,'the polish block is present');
  for(const side of ['top','left','right','bottom'])assert.match(tail,new RegExp('env\\(safe-area-inset-'+side+'\\)'),'the '+side+' safe area is respected');
  assert.match(tail,/\.mobile-pad,\.mobile-pad button[^{]*\{[^}]*user-select:none[^}]*-webkit-touch-callout:none/,'pads and tap buttons never select text or open a long-press menu');
  assert.match(tail,/@media\(max-height:500px\) and \(orientation:landscape\)/,'short landscape phones get a tighter layout');
  const sizes=[...tail.matchAll(/font-size:(\d+)px/g)].map(m=>+m[1]);
  assert.ok(sizes.length&&Math.min(...sizes)>=9,'no new text smaller than 9px');
  assert.match(tail,/\.brand small\{font-size:9px\}/,'the 7px chapter label on phones is raised to 9px');
  assert.match(tail,/\.circle-button\{min-width:40px;height:40px\}/,'the top buttons on phones are 40px, up from 35px');
  assert.doesNotMatch(tail,/town-concept|intro-art\{[^}]*background/,'the title art itself is untouched');
  // Small print reaches WCAG AA contrast (4.5:1) on the cream it sits on.
  const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const colorOf=sel=>{const m=new RegExp(sel.replace(/[.#()]/g,'\\$&')+'\\{color:(#[0-9a-f]{6})').exec(tail);assert.ok(m,'a colour is set for '+sel);return m[1]};
  for(const [sel,bg] of [['.quest-wrap #questHint','#fffaf0'],['#interact small','#fff9e7'],['.brand small','#fff9eb'],['.small-note','#fffdf6'],['.quest-label,.panel-eyebrow','#fffdf6'],['.ride-row small','#f6ecd9']])
    assert.ok(ratio(colorOf(sel),bg)>=4.5,`${sel} reaches 4.5:1 (${ratio(colorOf(sel),bg).toFixed(2)})`);
  const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
  assert.match(html,/viewport-fit=cover/,'the page uses the whole screen, so the safe areas matter');
  pass('phone layout: notch and home-bar safe areas, no text selection on pads, readable small print, short landscape layout, title art unchanged');
}

// 7. The title screen holds keyboard focus on its button; a new panel starts at its top.
{
  const g=boot({...BASE,step:0});
  assert.equal(g.focus.id,'startButton','keyboard focus starts on the title screen’s button');
  g.focus.id=null;let stopped=false;
  g.$('introModal').listeners.keydown({key:'Tab',shiftKey:false,preventDefault(){stopped=true}});
  assert.ok(stopped&&g.focus.id==='startButton','Tab stays on the title screen’s button instead of reaching the buttons behind it');
  g.start();stopped=false;
  g.$('introModal').listeners.keydown({key:'Tab',preventDefault(){stopped=true}});
  assert.equal(stopped,false,'after starting, Tab is left alone');
  g.$('journalButton').listeners.click();g.card.scrollTop=420;
  g.$('panelContent').listeners.click({target:{closest:s=>s==='[data-act]'?{dataset:{act:'reset-confirm'}}:null}});
  assert.match(g.title(),/Start from the beginning\?/);
  assert.equal(g.card.scrollTop,0,'a different panel opens at its top');
  g.card.scrollTop=300;g.$('closePanel').listeners.click();
  g.$('helpButton').listeners.click();assert.equal(g.card.scrollTop,0,'and so does a panel opened after one was closed');
  const h=boot({...BASE,step:3,x:-2,z:15.5});h.start();h.frames(1);h.world.tryInteract();
  assert.match(h.$('panelContent').innerHTML,/line 1/,'the chant panel is open at line 1');
  h.card.scrollTop=250;
  h.$('panelContent').listeners.click({target:{closest:s=>s==='[data-act]'?{dataset:{act:'lyric:1'}}:null}});
  assert.match(h.$('panelContent').innerHTML,/line 2/);
  assert.equal(h.card.scrollTop,250,'picking line 1 redraws the same chant panel and keeps its place, so line 2 is where the thumb is');
  pass('keyboard focus starts on the title screen’s button and stays there; each new panel opens at its top, a redrawn puzzle keeps its place');
}

// 8. The beta candidate (Chapter 1 only): the same polish, and a Chapter 2 story it holds is never saved over.
{
  const ch2={...BASE,step:9,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'NEIGHBORS OVER NONSENSE',palette:'coral',training:3,history:1,crowd:'regroup',x:-4,z:3.5};
  const raw=JSON.stringify(ch2);
  const g=boot(undefined,{raw,beta:true});g.start();g.frames(2);
  g.world.getPlayer().x=7;g.hide();g.show();g.hide();
  assert.equal(g.store.value,raw,'hiding the page never writes over a Chapter 2 story the beta is holding');
  assert.equal(g.store.writes,0);
  const b=boot({...BASE,step:1},{beta:true});b.start();b.frames(1);b.world.getPlayer().x=2.5;b.hide();
  assert.equal(JSON.parse(b.store.value).x,2.5,'a Chapter 1 story in the beta is saved when hidden');
  b.$('journalButton').listeners.click();const at=b.world.frames;b.frames(6);
  assert.equal(b.world.frames,at+1,'the beta also holds the town still behind a panel');
  pass('beta candidate: saved on hide, never over a held Chapter 2 story, and the town holds still behind panels');
}

console.log(`\n${checks} polish checks passed`);
