// Dependency-free checks for finding your way around town (step 1 of the improvement plan).
// No browser is needed. tests/wayfinding-journey.cjs covers the same ground with real controls.
// Everything here is a FIXTURE: saves are written directly and the page is simulated.
//
// The main check is a simulated player who presses only the keys the pointer suggests.
// If the pointer ever pointed the wrong way, that player would not arrive.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist');
const {makeAudio}=require('./lib/fake-audio.cjs');
const SAVE='little-mischief-foundation-v11';
const FRESH={step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:true};
// Each stop in story order: goal id, the name shown on the pointer, and where it is.
const STOPS=[['jax','Jax',-5,2],['history','Freedom Riders history',-9,7],['rehearsal','Nonviolence Academy',16,-8],['chant','Chant Forge',-2,15],['poster','Poster Press',-17,-7],['rally','The Last Bus',8,4]];
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function boot(save,options={}){
  const store={value:save?JSON.stringify(save):null};
  const elements=new Map(),drawn=[],fonts=new Set(),listeners={};
  const canvas={createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]}),fillText(text){drawn.push(String(text))},measureText:text=>({width:String(text).length*8})};
  const context2d=new Proxy(canvas,{get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){if(p==='font')fonts.add(String(v));t[p]=v;return true}});
  const makeElement=id=>{const classes=new Set(id==='goalPointer'?['goal-pointer','hidden']:[]),attrs={};
    return {id,style:{},dataset:{},attrs,classes,value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:id==='interactKey'?'E':'',listeners:{},files:[],
      classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},addEventListener(name,fn){this.listeners[name]=fn},focus(){},setAttribute(k,v){attrs[k]=String(v)},click(){},
      getBoundingClientRect(){return{width:options.width||1280,height:options.height||800}},getContext(){return context2d},closest(){return null}}};
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const window={addEventListener(name,fn){(listeners[name]=listeners[name]||[]).push(fn)},devicePixelRatio:1};
  const audio=makeAudio();if(!options.noAudio)window.AudioContext=audio.AudioContext; // a silent stand-in for the browser's audio
  if(options.touch)window.matchMedia=query=>({matches:query==='(pointer:coarse)'});
  const ctx=vm.createContext({window,document:{getElementById:$,querySelectorAll:()=>[]},localStorage:{getItem:k=>k===SAVE?store.value:null,setItem(k,v){store.value=String(v)}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const world=ctx.world;
  return {world,$,drawn,fonts,store,listeners,audio:audio.log,
    start(){$('startButton').listeners.click()},
    frame(){world.anim(world.last+16)},                              // one repaint, as the browser would do
    pointer(){world.camera();return world.goalPointer()},
    at(){const p=world.getPlayer();return [p.x,p.z]}};
}
// The keys a player would press for a pointer at this screen angle (0 = right, up is negative).
function keysFor(angle){const dx=Math.cos(angle),dy=Math.sin(angle),keys=[];if(dx>.38)keys.push('d');if(dx<-.38)keys.push('a');if(dy<-.38)keys.push('w');if(dy>.38)keys.push('s');return keys}
// Walks by pressing only what the screen suggests: the pointer while it is shown, and otherwise the
// marked stop itself, which is in view whenever the pointer is hidden. Returns how far they walked.
function followPointer(g,index){
  const [id,name,gx,gz]=STOPS[index];
  let keys=[],walked=0,shown=0;
  for(let i=0;i<1200;i++){
    const near=g.world.getNearby();
    if(near&&near.id===id)return {walked,shown};
    const p=g.pointer();
    if(p){assert.equal(p.id,id);assert.equal(p.name,name);keys=keysFor(p.angle);shown++}
    else{
      const [px,pz]=g.at(),me=g.world.project(px,1.2,pz),there=g.world.project(gx,1.2,gz),mark=g.world.project(gx,5.1,gz),a=g.world.clearArea();
      assert.ok(mark&&mark.x>a.left&&mark.x<g.world.w-a.right&&mark.y>a.top&&mark.y<g.world.h-a.bottom,`${name}: no pointer, so its marker must be in view`);
      keys=keysFor(Math.atan2(there.y-me.y,there.x-me.x));          // walk toward where the stop appears
    }
    assert.ok(keys.length,`${name}: nothing on screen says which way to go`);
    g.world.keys.clear();for(const k of keys)g.world.keys.add(k);
    const [x0,z0]=g.at();g.world.walk(.05);const [x1,z1]=g.at();walked+=Math.hypot(x1-x0,z1-z0);
  }
  const [x,z]=g.at();
  assert.fail(`following the pointer never reached ${name}; ended ${Math.hypot(x-gx,z-gz).toFixed(1)} units away`);
}
const leg=i=>({...FRESH,step:i,x:STOPS[i-1][2],z:STOPS[i-1][3]});     // standing at the previous stop with stop i next

// 1. The first stop is already in view, so there is a marker and no pointer.
{
  const g=boot({...FRESH});g.start();
  assert.equal(g.pointer(),null,'Jax’s marker is on screen at the start, so no pointer is needed');
  const m=g.world.project(-5,5.1,2),a=g.world.clearArea();
  assert.ok(m.x>a.left&&m.x<g.world.w-a.right&&m.y>a.top&&m.y<g.world.h-a.bottom,'the marker over Jax is inside the clear part of the screen');
  pass('at the start the marker over Jax is in view, so no pointer is shown');
}

// 2. From every stop, the next one is off screen and the pointer leads there.
for(let i=2;i<STOPS.length;i++){
  const g=boot(leg(i));g.start();
  const p=g.pointer();
  assert.ok(p,`${STOPS[i][1]} is out of view from ${STOPS[i-1][1]}, so a pointer is shown`);
  const a=g.world.clearArea();
  assert.ok(p.x>=a.left&&p.x<=g.world.w-a.right&&p.y>=a.top&&p.y<=g.world.h-a.bottom,'the pointer sits inside the clear area');
  assert.equal(p.x<a.card.w&&p.y<a.card.h,false,'the pointer is not under the quest card');
  const direct=Math.hypot(STOPS[i][2]-STOPS[i-1][2],STOPS[i][3]-STOPS[i-1][3]);
  const trip=followPointer(g,i);
  assert.ok(trip.walked<direct*1.35,`${STOPS[i][1]}: the pointer's route (${trip.walked.toFixed(1)}) should be close to the direct distance (${direct.toFixed(1)})`);
}
pass('from each stop the next one is off screen, a pointer appears, and a player pressing only what it suggests arrives by a near-direct route');

// 2b. Wherever the player stands, the pointer stays clear of the quest card in the top-left corner.
{
  let shown=0,corner=0;
  for(let step=1;step<STOPS.length;step++)for(let x=-40;x<=40;x+=8)for(let z=-28;z<=36;z+=8){
    const g=boot({...FRESH,step,x,z});
    if(!g.world.canStand(x,z))continue;
    g.start();const p=g.pointer();if(!p)continue;
    shown++;const a=g.world.clearArea();
    if(p.x<a.card.w+90)corner++;
    assert.equal(p.x<a.card.w+80&&p.y<a.card.h+18,false,`pointer to ${p.name} from ${x},${z} sits over the quest card at ${Math.round(p.x)},${Math.round(p.y)}`);
  }
  assert.ok(shown>300&&corner>20,`the sweep must include pointers on the left side of the screen: ${shown} shown, ${corner} near the card`);
  pass(`from ${shown} standing positions across town the pointer never covers the quest card`);
}

// 3. It still works with the camera turned, zoomed, tilted, and on a phone-sized screen.
{
  let trips=0,needed=0;
  for(const [yaw,pitch,distance,size] of [[.9,.63,22,{}],[2.4,.4,37,{}],[-2,1,11,{}],[3.6,.63,22,{}],[-.42,.63,22,{width:390,height:844,touch:true}],[1.7,.8,30,{width:390,height:844,touch:true}]]){
    for(let i=1;i<STOPS.length;i++){
      const g=boot(leg(i),size);g.start();Object.assign(g.world,{yaw,pitch,distance});
      const p=g.pointer();
      if(p){const a=g.world.clearArea();assert.ok(p.x>=a.left&&p.x<=g.world.w-a.right&&p.y>=a.top&&p.y<=g.world.h-a.bottom,'pointer inside the clear area with the camera moved');needed++}
      const direct=Math.hypot(STOPS[i][2]-STOPS[i-1][2],STOPS[i][3]-STOPS[i-1][3]);
      const trip=followPointer(g,i);trips++;
      assert.ok(trip.walked<direct*1.5+3,`${STOPS[i][1]} with the camera at ${yaw}: walked ${trip.walked.toFixed(1)} for a direct ${direct.toFixed(1)}`);
    }
  }
  assert.ok(needed>=18,'most legs needed the pointer in these camera positions: '+needed);
  pass(`with the camera turned, tilted and zoomed, and on a 390×844 touch screen, a player following the screen arrived on all ${trips} legs (${needed} of them started with the pointer)`);
}

// 4. The pointer on the page follows the game, and hides when it should.
{
  const g=boot(leg(2));g.start();g.frame();
  const el=g.$('goalPointer');
  assert.equal(el.classes.has('hidden'),false);assert.equal(g.$('goalPointerLabel').textContent,'Nonviolence Academy');
  assert.equal(el.dataset.goal,'rehearsal');assert.ok(Number.isFinite(+el.dataset.angle));
  assert.match(el.style.left,/^\d+(\.\d+)?px$/);assert.match(el.style.top,/^\d+(\.\d+)?px$/);
  assert.match(g.$('goalArrow').style.transform,/^rotate\(-?\d+\.\d+rad\)$/);
  g.$('journalButton').listeners.click();g.frame();              // a panel is open
  assert.equal(el.classes.has('hidden'),true,'no pointer while a panel is open');
  g.$('closePanel').listeners.click();g.frame();
  assert.equal(el.classes.has('hidden'),false);
  const done=boot({...FRESH,step:21,poster:true,rally:true});done.start();done.frame();
  assert.equal(done.$('goalPointer').classes.has('hidden'),true,'no pointer once all three chapters are finished');
  assert.equal(done.pointer(),null);
  const title=boot(leg(2));title.frame();
  assert.equal(title.$('goalPointer').classes.has('hidden'),true,'no pointer on the title screen');
  pass('the page pointer shows the stop name and direction, hides behind panels, on the title screen and when the story is finished');
}

// 5. The places the story sends you to exist in the town.
{
  const g=boot({...FRESH});g.start();
  const seen=new Set();
  for(const [, ,x,z] of STOPS){Object.assign(g.world.getPlayer(),{x,z:z+3});g.world.focus={x,z:z+3};g.world.camera();g.drawn.length=0;g.world.ground();g.world.scenery();g.world.markers();for(const t of g.drawn)seen.add(t)}
  for(const label of ['HISTORY MURAL','1947','MAY 1961','1961','POSTER PRESS','♫ CHANT FORGE ♫','NONVIOLENCE','ACADEMY','BUS','COMMUNITY','NOTICE BOARD'])assert.ok(seen.has(label),`the town shows "${label}"`);
  assert.ok(g.fonts.size>0);
  for(const font of g.fonts)assert.match(font,/^900 [\d.]+px "Trebuchet MS",system-ui,-apple-system,"Segoe UI",sans-serif$/,'canvas lettering always has a sans-serif fallback: '+font);
  for(const [x,z] of [[-19.9,-7.4],[-4.8,15.3],[-.3,16.4],[12.7,-9.4],[-9,8],[-15.9,9.3]])assert.equal(g.world.canStand(x,z),true,'the new objects do not block walking or change which saved positions are valid');
  const old=boot({...FRESH,step:4,x:-19.9,z:-7.4});
  assert.equal(old.$('questText').textContent,'Design the bus poster','an older save standing where the print table now is still loads');
  assert.deepEqual([old.world.getPlayer().x,old.world.getPlayer().z],[-19.9,-7.4]);
  pass('the mural, print yard, chant corner and academy sign are drawn; lettering has a sans-serif fallback; the new objects change no saved position');
}

// 6. Prompts say what you will do, and the sound button shows its real state.
{
  const g=boot({...FRESH});
  const jax={id:'jax',name:'Jax'},stop={id:'rally',name:'The Last Bus',icon:'☀'},sign={id:'billboard',name:'Mayor Blustermore',icon:'!'};
  assert.equal(g.world.promptText(jax),'E  •  TALK');assert.equal(g.world.promptText(stop),'E  •  LOOK');assert.equal(g.world.promptText(sign),'E  •  READ');
  assert.equal(g.$('interactKey').textContent,'E');
  const t=boot({...FRESH},{touch:true});
  assert.equal(t.world.promptText(jax),'TAP  •  TALK');assert.equal(t.world.promptText(stop),'TAP  •  LOOK');
  assert.equal(t.$('interactKey').textContent,'TAP');assert.equal(t.$('interactSub').textContent,'Tap here, or press ACT');
  const b=g.$('soundToggle');
  assert.equal(g.world.mute,true);assert.equal(b.textContent,'♪');assert.equal(b.attrs['aria-pressed'],'false');assert.equal(b.attrs['aria-label'],'Enable sound');assert.equal(b.classes.has('is-muted'),true);
  assert.equal(g.audio.contexts,0,'nothing is prepared for sound before the player asks for it');
  b.listeners.click();
  assert.equal(g.audio.contexts,1);
  assert.equal(g.world.mute,false);assert.equal(b.textContent,'♫');assert.equal(b.attrs['aria-pressed'],'true');assert.equal(b.attrs['aria-label'],'Mute sound');assert.equal(b.classes.has('is-muted'),false);
  b.listeners.click();
  assert.equal(b.attrs['aria-pressed'],'false');assert.equal(b.classes.has('is-muted'),true);
  const silent=boot({...FRESH},{noAudio:true}),sb=silent.$('soundToggle');   // a browser with no audio at all
  sb.listeners.click();
  assert.equal(silent.world.mute,true);assert.equal(sb.attrs['aria-pressed'],'false');assert.equal(sb.classes.has('is-muted'),true);
  assert.equal(silent.$('toast').textContent,'This browser cannot play sound.','where sound is unavailable the button stays off and says why');
  // The welcome message matches where the story is.
  const first=boot({...FRESH,started:false});first.start();
  assert.equal(first.$('toast').textContent,'Welcome to Mischiefville. Walk to Jax, then press E or ACT.');
  const touchFirst=boot({...FRESH,started:false},{touch:true});touchFirst.start();
  assert.equal(touchFirst.$('toast').textContent,'Welcome to Mischiefville. Tap the ground near Jax to walk there, then tap Jax.','touch screens are told to tap, not to press E');
  const back=boot({...FRESH,step:3});back.start();
  assert.equal(back.$('toast').textContent,'Welcome back to Mischiefville. Next: Make a chant with Jo.');
  // After clicking a top-bar button, focus stays on it. Walking keys must still work; Space and Enter belong to the button.
  const k=boot({...FRESH});k.start();
  const keydown=(key,target)=>{let prevented=false;for(const fn of k.listeners.keydown)fn({key,target,repeat:false,preventDefault(){prevented=true}});return prevented};
  const on=selectors=>({closest:sel=>sel.split(',').some(s=>selectors.includes(s))?{}:null});
  const topBarButton=on(['button']),canvas=on([]),field=on(['input','select','textarea','button']),inPanel=on(['.modal','button']);
  for(const key of ['w','a','s','d','ArrowUp','q','r']){k.world.keys.clear();keydown(key,topBarButton);assert.equal(k.world.keys.has(key.toLowerCase()),true,key+' walks with a top-bar button focused')}
  for(const key of [' ','Enter']){k.world.keys.clear();assert.equal(keydown(key,topBarButton),false,'the focused button keeps '+JSON.stringify(key));assert.equal(k.world.keys.size,0)}
  k.world.keys.clear();assert.equal(keydown(' ',canvas),true);keydown('w',canvas);assert.equal(k.world.keys.has('w'),true);
  for(const target of [field,inPanel]){k.world.keys.clear();keydown('w',target);assert.equal(k.world.keys.size,0,'typing in a field or a panel never walks')}
  k.world.paused=true;k.world.keys.clear();keydown('w',canvas);assert.equal(k.world.keys.size,0,'no walking while a panel is open');
  pass('prompts say TALK, LOOK or READ, touch screens say TAP, the sound button shows its state, the welcome matches the story, and walking keys still work after clicking a top-bar button');
}

console.log(`\n${checks} wayfinding checks passed`);
