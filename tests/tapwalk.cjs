// Dependency-free checks for tap or click to walk (improvement plan step 7).
// No browser is needed. tests/tapwalk-journey.cjs covers the same ground with a real touch screen.
// Everything here is a FIXTURE: saves are written directly and the page and pointer are simulated.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const {makeAudio}=require('./lib/fake-audio.cjs');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const BASE={step:1,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:true};
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function boot(save,size={width:1280,height:800}){
  const store={value:JSON.stringify(save)},elements=new Map(),canvasListeners={},windowListeners={};
  const context2d=new Proxy({createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]}),measureText:()=>({width:50})},{get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});
  const makeElement=id=>({id,style:{},dataset:{},value:'',innerHTML:'',textContent:'',listeners:{},files:[],
    classList:{add(){},remove(){},contains:()=>false},addEventListener(name,fn){(id==='world'?canvasListeners:this.listeners)[name]=fn},focus(){},setAttribute(){},click(){},setPointerCapture(){},
    getBoundingClientRect(){return size},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const window={addEventListener(name,fn){windowListeners[name]=fn},devicePixelRatio:1,AudioContext:makeAudio().AudioContext};
  const ctx=vm.createContext({window,document:{getElementById:$,querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>k===SAVE?store.value:null,setItem(k,v){store.value=String(v)}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const world=ctx.world;
  const g={world,$,store,
    start(){$('startButton').listeners.click()},
    at(){const p=world.getPlayer();return {x:p.x,z:p.z}},
    // A tap: press and release with the pointer moving `wobble` pixels in between, as a real finger does.
    tap(x,y,wobble=0){canvasListeners.pointerdown({clientX:x,clientY:y,pointerId:1});if(wobble)canvasListeners.pointermove({clientX:x+wobble,clientY:y});canvasListeners.pointerup({clientX:x+wobble,clientY:y})},
    drag(x,y,dx){canvasListeners.pointerdown({clientX:x,clientY:y,pointerId:1});for(let i=1;i<=5;i++)canvasListeners.pointermove({clientX:x+dx*i/5,clientY:y});canvasListeners.pointerup({clientX:x+dx,clientY:y})},
    // Where a ground point appears on screen right now.
    screen(x,z){world.camera();const p=world.project(x,0,z);return [p.x,p.y]},
    run(seconds){for(let t=0;t<seconds;t+=.05){world.walk(.05);world.camera()}},
    key(k,down=true){windowListeners[down?'keydown':'keyup']({key:k,repeat:false,target:{closest:()=>null},preventDefault(){}})},
    leave(){windowListeners.pagehide()},
    title:()=>$('panelTitle').textContent};
  return g;
}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// 1. The ground under a tap is exactly where that ground point is drawn.
{
  for(const size of [{width:1280,height:800},{width:390,height:844}]){
    const g=boot({...BASE});g.start();
    for(const [yaw,pitch,distance] of [[-.42,.63,22],[1.3,.4,30],[3,1.05,12],[-2.2,.8,37]]){
      Object.assign(g.world,{yaw,pitch,distance});
      for(const [x,z] of [[1,5],[-6,9],[10,-2],[4,14],[-9,-3]]){
        g.world.camera();const p=g.world.project(x,0,z);if(!p||p.x<0||p.y<0||p.x>size.width||p.y>size.height)continue;
        const back=g.world.groundAt(p.x,p.y);
        assert.ok(back&&Math.hypot(back.x-x,back.z-z)<1e-6,`ground point ${x},${z} comes back from its own screen position`);
      }
    }
    g.world.yaw=-.42;g.world.pitch=.26;g.world.distance=37;          // tilted right down, the horizon is on screen
    assert.equal(g.world.groundAt(size.width/2,2),null,'tapping the sky picks no ground');
    const edge=g.world.groundAt(size.width/2,size.height*.45);
    assert.ok(!edge||(Math.abs(edge.x)<=78&&edge.z>=-70&&edge.z<=68),'a far-off tap is kept inside the town');
  }
  pass('a tap picks exactly the ground point drawn under it, for any camera angle and on a phone-sized screen; the sky picks nothing');
}

// 2. Tap the ground and the player walks there, then stops.
{
  const g=boot({...BASE});g.start();
  const goal={x:6,z:10};g.tap(...g.screen(goal.x,goal.z));
  assert.ok(g.world.walkTarget,'a tap on open ground sets where to walk');
  g.run(3);
  assert.ok(dist2(g.at(),goal)<.35,`the player walked to the tapped spot (${dist2(g.at(),goal).toFixed(2)} away)`);
  assert.equal(g.world.walkTarget,null,'and stopped there');
  assert.equal(g.world.moving,false);
  const near=boot({...BASE});near.start();near.tap(...near.screen(-1,10),6); // a finger that wobbles a few pixels still taps
  assert.ok(near.world.walkTarget,'a slightly wobbly tap still counts as a tap');
  pass('tapping open ground walks the player there and stops; a few pixels of finger wobble still counts as a tap');
}

// 3. Dragging only turns the camera; tapping a nearby person talks instead of walking.
{
  const g=boot({...BASE});g.start();const yaw=g.world.yaw;
  g.drag(640,400,120);
  assert.equal(g.world.walkTarget,null,'a drag does not walk');assert.notEqual(g.world.yaw,yaw,'a drag turns the view');
  const j=boot({...BASE,step:0,x:-3,z:4});j.start();
  const [sx,sy]=j.screen(-5,2);j.tap(sx,sy-40);
  assert.equal(j.title(),'Meet Jax','tapping Jax when close talks to Jax');assert.equal(j.world.walkTarget,null,'and does not walk');
  const far=boot({...BASE,step:0,x:20,z:20});far.start();far.tap(...far.screen(-5,2));
  assert.equal(far.title(),'','from far away, tapping Jax walks toward Jax instead');assert.ok(far.world.walkTarget);
  pass('dragging turns the camera without walking; tapping a person within reach talks to them; from far away it walks toward them');
}

// 4. Keys, the touch pad, a panel or a wall end the walk.
{
  const g=boot({...BASE});g.start();g.tap(...g.screen(6,10));g.run(.2);
  g.key('a');g.run(.1);g.key('a',false);
  assert.equal(g.world.walkTarget,null,'pressing a walking key takes over from the tap');
  const pad=boot({...BASE});pad.start();pad.tap(...pad.screen(6,10));pad.world.mobileMove='left';pad.run(.1);pad.world.mobileMove=null;
  assert.equal(pad.world.walkTarget,null,'the on-screen arrows take over too');
  const panel=boot({...BASE});panel.start();panel.tap(...panel.screen(6,10));
  panel.$('journalButton').listeners.click();
  assert.equal(panel.world.walkTarget,null,'opening a panel cancels the walk, so closing it does not set off again');
  const wall=boot({...BASE,x:16,z:-6});wall.start();             // The Nest is just north of here
  wall.tap(...wall.screen(16,-16));
  assert.ok(wall.world.walkTarget);wall.run(4);
  assert.equal(wall.world.walkTarget,null,'walking into a building stops instead of pushing forever');
  assert.ok(wall.world.canStand(wall.at().x,wall.at().z),'and leaves the player somewhere they can stand');
  pass('a walking key, the on-screen arrows, opening a panel, or reaching a wall each end a tap-walk');
}

// 5. Nothing about walking is saved differently.
{
  const g=boot({...BASE});g.start();g.tap(...g.screen(6,10));g.run(3);
  g.leave();                                                     // leaving the page saves, as in the game
  const save=JSON.parse(g.store.value);
  assert.deepEqual(Object.keys(save),Object.keys(BASE),'the save keeps exactly the twelve FOUNDATIONv11 fields');
  assert.ok(Math.hypot(save.x-6,save.z-10)<.35,'and records where the tap-walk ended, like any walk');
  assert.equal(JSON.stringify(save).includes('walkTarget'),false);
  pass('tap-to-walk keeps the save format: only the player’s position is recorded, as before');
}

console.log(`\n${checks} tap-to-walk checks passed`);
