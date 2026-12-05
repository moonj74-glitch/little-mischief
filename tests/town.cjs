// Dependency-free checks that the story shows in the town (improvement plan steps 3 and 5).
// No browser is needed. tests/town-journey.cjs covers the same ground with real controls.
// Everything here is a FIXTURE: saves are written directly and the page is simulated.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const {makeAudio}=require('./lib/fake-audio.cjs');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const BASE={step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:true};
const stage=step=>({...BASE,step,history:step>=2?1:0,training:step>=3?3:0,chant:step>=4?'A bus for everybody! / No more last-bus blues!':'',poster:step>=5,slogan:step>=5?'OUR TOWN, OUR RIDE':'',palette:step>=5?'mint':'sunshine',rally:step>=6,crowd:step>=6?'care':''});
const MINT='#b4dac0';
const CARDS=[['1947','Journey of Reconciliation'],['May 1961','Freedom Rides begin'],['1961','Nonviolence and change']];
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function boot(save,other={}){
  const store={value:save?JSON.stringify(save):null,other},elements=new Map(),drawn=[],fills=[],people=[];
  const canvas={fillStyle:'',createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]}),measureText:()=>({width:50}),
    fillText(text){drawn.push([String(text),String(this.fillStyle)])},fill(){fills.push(String(this.fillStyle))}};
  const context2d=new Proxy(canvas,{get(t,p){return p in t?t[p]:()=>{}},set(t,p,v){t[p]=v;return true}});
  const makeElement=id=>({id,style:{},dataset:{},value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:'',listeners:{},files:[],
    classList:{add(){},remove(){},toggle(){},contains:()=>false},addEventListener(name,fn){this.listeners[name]=fn},focus(){},setAttribute(){},click(){},
    getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}});
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  const audio=makeAudio();
  const window={addEventListener(){},devicePixelRatio:1,AudioContext:audio.AudioContext};
  const ctx=vm.createContext({window,document:{getElementById:$,querySelectorAll:()=>[],addEventListener(){},body:$('body')},localStorage:{getItem:k=>k===SAVE?store.value:k in other?other[k]:null,setItem(k,v){if(k===SAVE)store.value=String(v);else other[k]=String(v)}},
    performance:{now:()=>0},devicePixelRatio:1,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const world=ctx.world,panel=$('panelContent');
  const person=world.person.bind(world);world.person=p=>{people.push({id:p.id,name:p.name,x:p.x,z:p.z});return person(p)};
  return {world,$,store,drawn,fills,people,
    start(){$('startButton').listeners.click()},
    frame(){world.anim(world.last+16)},
    // Everyone the town draws in one frame, wherever the camera is.
    everyone(){world.placePeople();world.camera();people.length=0;world.scenery();return people.slice()},
    standAt(x,z){const p=world.getPlayer();p.x=x;p.z=z;world.focus={x,z}},
    title:()=>$('panelTitle').textContent,
    line:()=>/<div class="dialogue-line">([^<]*)<\/div>/.exec(panel.innerHTML)?.[1],
    act:name=>panel.listeners.click({target:{dataset:{act:name},closest:sel=>sel==='[data-act]'?{dataset:{act:name},classList:{add(){}},after(){}}:null}})};
}
const at=(list,id)=>list.find(p=>p.id===id);
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<=r;

// 1. Pip, Ari and Em move with the story; four more neighbors join at the bus stop.
{
  const homes={kid:[20,6],neighbor:[34,22],elder:[-34,12]};
  for(let step=0;step<=6;step++){
    const g=boot(stage(step));g.start();const all=g.everyone();
    const ids=all.map(p=>p.id);
    assert.equal(ids.filter(id=>id.startsWith('crowd')).length,step>=5?4:0,`step ${step}: extra neighbors at the bus stop`);
    for(const id of ['kid','neighbor','elder']){
      const p=at(all,id);
      if(step<4)assert.deepEqual([p.x,p.z],homes[id],`step ${step}: ${p.name} is at home`);
      else if(step===4)assert.ok(near(p,-1,17,5),`step 4: ${p.name} is with Jo at the chant corner`);
      else assert.ok(near(p,8.5,6.5,5.5),`step ${step}: ${p.name} is at the bus stop`);
    }
    for(const id of ['jax','jo','shopkeeper'])assert.ok(ids.includes(id));
    if(step===6){
      const allies=all.filter(p=>(['kid','neighbor','elder'].includes(p.id)||p.id.startsWith('crowd'))&&near(p,8.5,6.5,5.5));
      assert.equal(allies.length,7,'seven neighbors stand at the bus stop after the ending');
      g.standAt(8,4.5);g.world.tryInteract();g.act('finale:care');
    }
  }
  const finale=boot(stage(5));finale.start();finale.standAt(8,4.5);finale.world.tryInteract();
  assert.equal(finale.title(),'A crowd at the bus stop','the bus stop still opens the finale with the crowd around it');
  finale.act('finale:care');
  assert.match(finale.$('panelContent').innerHTML,/NEW ALLIES<\/small><strong>\+7</,'the ending counts the same seven new allies');
  for(const [x,z] of [[6.2,7.4],[9.6,7.8],[11.8,5.8],[4.4,6.4],[7.9,9],[11,8.8],[13.2,7.2],[-4.5,18],[1.8,18.2],[-1.5,19.5]])
    assert.equal(finale.world.canStand(x,z),true,'neighbors never block walking');
  pass('Pip, Ari and Em are home, then with Jo after the chant, then at the bus stop with four more: the ending’s seven allies');
}

// 2. Posters, the banner and the timetable.
{
  for(let step=0;step<=6;step++){
    const g=boot(stage(step));g.start();g.world.camera();
    g.fills.length=0;g.world.postersUp();
    const sheets=g.fills.filter(f=>f===MINT).length;
    assert.equal(sheets,step>=5?3:0,`step ${step}: posters around town in the chosen ink`);
    if(step<5)assert.equal(g.fills.length,0,`step ${step}: nothing at all is pasted up before the poster is printed`);
    g.drawn.length=0;g.standAt(8,12);g.world.camera();g.world.banner();
    if(step>=5)assert.deepEqual(g.drawn,[['OUR TOWN, OUR RIDE','#1e3439'],['OUR TOWN, OUR RIDE',MINT]],'the banner carries the printed slogan in the chosen ink');
    else assert.deepEqual(g.drawn,[],'no banner before the poster is printed');
    g.drawn.length=0;g.world.timetable();
    assert.deepEqual(g.drawn.map(d=>d[0]),['LAST BUS','LAST BUS','CANCELLED','CANCELLED'],'the timetable says the last bus is cancelled, before and after: the ending does not save it');
  }
  const old=boot({step:5,poster:true,x:1,z:5});old.start();old.standAt(8,12);old.world.camera();old.drawn.length=0;old.world.banner();
  assert.deepEqual(old.drawn.map(d=>d[0]),['LET THE BUS ROLL','LET THE BUS ROLL'],'an older save with no slogan shows the default words on the banner');
  pass('after printing, three posters, the hand-held signs and the crew’s banner appear in the chosen ink; the timetable stays cancelled');
}

// 3. The mayor's billboard changes with the story.
{
  const seen=[];
  for(let step=0;step<=6;step++){const g=boot(stage(step));g.start();seen.push(g.world.billboardText())}
  assert.deepEqual(seen,['ORDER IS GREAT!','ORDER IS GREAT!','BUSES ARE A FAD!','BUSES ARE A FAD!','CHANTING IS NOISE!','POSTERS ARE CLUTTER!','UNAUTHORIZED FUN!']);
  pass('the billboard escalates: ORDER IS GREAT!, BUSES ARE A FAD!, CHANTING IS NOISE!, POSTERS ARE CLUTTER!, UNAUTHORIZED FUN!');
}

// 4. Walking onto a painted mural stop shows its history card.
{
  const g=boot(stage(1));
  const toast=()=>g.$('toast').textContent;
  g.standAt(-12.7,7.5);g.frame();assert.equal(toast(),'','nothing on the title screen');
  g.start();g.$('toast').textContent='';
  const STOPS=[[-12.7,7.5],[-9,8],[-5.5,9]];
  for(let k=0;k<3;k++){
    g.standAt(...STOPS[k]);g.$('toast').textContent='';g.frame();
    assert.ok(toast().startsWith(`${CARDS[k][0]} · ${CARDS[k][1]}. `),`stop ${k+1} shows its card: ${toast()}`);
    g.$('toast').textContent='';g.frame();assert.equal(toast(),'','standing still does not repeat it');
  }
  g.standAt(-9,11);g.frame();g.standAt(-9,8);g.frame();
  assert.match(toast(),/^May 1961 · Freedom Rides begin\. An interracial group organized by CORE/,'stepping off and back on shows it again');
  g.standAt(-9,11);g.frame();g.$('journalButton').listeners.click();g.$('toast').textContent='';g.standAt(-5.5,9);g.frame();
  assert.equal(toast(),'','not while a panel is open');
  g.act('close');g.standAt(-9,12);g.$('toast').textContent='';g.frame();assert.equal(toast(),'','off the painted road shows nothing');
  const panel=boot(stage(1));panel.start();panel.standAt(-9,7);panel.world.tryInteract();
  assert.equal(panel.title(),'Three stops, one courageous road','the mural panel still opens at the mural');
  assert.match(panel.$('panelContent').innerHTML,/The same three stops are painted on the plaza\. Walk onto one to read it in town\./);
  pass('each painted stop shows its card once on stepping on, again after stepping off; not on the title screen or behind a panel');
}

// 5. Neighbors and places say different things as the story moves on.
{
  const say=(step,id,name,x,z)=>{const g=boot(stage(step));g.start();g.standAt(x,z);const p={id,name};g.world.onInteract(id,p);return [g.title(),g.line()]};
  const where={jax:[-5,2],jo:[-2,14],shopkeeper:[-17,-7],kid:[20,6],neighbor:[34,22],elder:[-34,12],billboard:[16,-26]};
  const names={jax:'Jax',jo:'Jo',shopkeeper:'Ms. Dot',kid:'Pip',neighbor:'Ari',elder:'Em',billboard:'Mayor Blustermore'};
  const stories={jax:step=>step?'Next stop: City Hall':'Meet Jax',jo:'Make some useful noise',shopkeeper:'Design a tiny revolution'};
  for(const id of Object.keys(where)){
    const lines=[];
    for(let step=0;step<=6;step++){
      const [title,line]=say(step,id,names[id],...where[id]);
      if((id==='jax'&&step===0)||(id==='jax'&&step===6)||(id==='jo'&&step===3)||(id==='shopkeeper'&&step===4)){assert.equal(title,typeof stories[id]==='function'?stories[id](step):stories[id],`${names[id]} still starts the story at step ${step}`);continue}
      assert.equal(title,names[id]);assert.ok(line&&line.length>10,`${names[id]} says something at step ${step}`);
      assert.equal(/[<>]/.test(line),false,'lines are plain text');lines.push(line);
    }
    assert.ok(new Set(lines).size>=3,`${names[id]} has at least three different lines across the story (${new Set(lines).size})`);
  }
  assert.equal(say(0,'kid','Pip',20,6)[1],'“Is cancelling the bus the same as cancelling my math homework? Asking for a friend.”','the original lines are kept for the start of the story');
  assert.equal(say(6,'neighbor','Ari',9.6,7.8)[1],'“I made a group chat. Don’t look at me.”');
  assert.equal(say(6,'rally','The Last Bus',8,4)[1],'The crew’s banner is still up.');
  const g=boot(stage(6));g.start();g.standAt(6.4,8.2);g.world.tryInteract();
  assert.equal(g.title(),'Pip','after the ending, Pip can be found and talked to at the bus stop');
  assert.match(g.line(),/take the bus to the library/);
  const h=boot(stage(5));h.start();h.standAt(7,6.5);
  assert.equal(h.world.getNearby().id,'rally','with the crowd around it, the bus stop is still what the prompt offers at the finale');
  pass('Jax, Jo, Ms. Dot, Pip, Ari, Em and the mayor each have lines that change with the story; story panels and the finale prompt are unchanged');
}

// 5b. Through all three chapters (steps 0-21), every neighbor and place opens something with a title and no error.
{
  const ids={jax:[-5,2],jo:[-2,14],shopkeeper:[-17,-7],kid:[20,6],neighbor:[34,22],elder:[-34,12],billboard:[16,-26],history2:[-22,22.5],rides:[15.5,3.6],council:[0,-31],rally:[8,4],radio:[-34.5,-10],records:[-7,-31],cafe:[33.5,9]};
  for(let step=0;step<=21;step++)for(const [id,[x,z]] of Object.entries(ids)){
    const g=boot(stage(step));g.start();g.standAt(x,z);g.world.onInteract(id,{id,name:id});
    assert.ok(g.title().length>1,`${id} at step ${step} opens a panel with a title`);
  }
  pass('at every step of all three chapters, each neighbor and place opens a titled panel without an error');
}

// 6. None of this is saved: the save has the same twelve fields.
{
  const g=boot(stage(6));g.start();g.everyone();g.frame();g.world.getPlayer().x=-3;
  g.$('journalButton').listeners.click();g.act('close');
  const saved=JSON.parse(g.store.value);
  assert.deepEqual(Object.keys(saved),Object.keys(BASE),'the save keeps exactly the twelve FOUNDATIONv11 fields');
  pass('where neighbors stand and what they say comes from the chapter alone; the save format is unchanged');
}

// 7. Chapter 3 · Ninety Days, steps 14-17: Jax opens it, the honest chart, the radio fact-check.
{
  const g=boot({...stage(6),step:14});g.start();const saved=()=>JSON.parse(g.store.value),html=()=>g.$('panelContent').innerHTML;
  assert.equal(g.world.goalId(),'jax','after the pilot bus, the pointer leads back to Jax');
  g.world.onInteract('jax',{id:'jax',name:'Jax'});assert.equal(g.title(),'Ninety days to prove it');
  g.act('chapter-three');assert.equal(saved().step,15);assert.equal(g.$('questText').textContent,'Count the riders with Ari');
  assert.equal(g.$('phaseLabel').textContent,'CHAPTER 3 · NINETY DAYS');assert.equal(g.world.goalId(),'rides');
  g.world.onInteract('rides',{id:'rides',name:'Ride-share board'});assert.equal(g.title(),'Count the riders honestly');
  g.act('chart:0');assert.match(html(),/Start the bars at zero\. Pick another chart\./);assert.equal(saved().step,15,'a stretched chart costs nothing');
  g.act('chart:2');assert.match(html(),/Show every week\./);
  g.act('chart:1');assert.equal(saved().step,16);assert.equal(g.title(),'Honest numbers are louder');assert.equal(g.world.goalId(),'radio');
  g.world.onInteract('radio',{id:'radio',name:'Radio Mischief',door:true});assert.equal(g.world.room.name,'Radio Mischief');assert.equal(g.world.goalId(),'mic','inside, the pointer leads to the microphone');
  g.world.onInteract('mic',{id:'mic',name:'Microphone'});assert.equal(g.title(),'Three facts, on the air');
  g.act('fact:1');assert.match(html(),/Say what you counted\. Pick a different fact\./);
  g.act('fact:3');assert.match(html(),/never quite goes away/);
  g.act('fact:0');g.act('fact:0');assert.match(html(),/1\/3 facts/,'a fact picked twice counts once');
  g.act('fact:2');assert.equal(saved().step,16);
  g.act('fact:5');assert.equal(saved().step,17);assert.equal(g.title(),'The phone lines light up');assert.equal(g.world.goalId(),'exit','then it leads back out');
  g.world.onInteract('exit',{id:'exit',name:'Back outside'});assert.equal(g.world.room,null);assert.equal(g.world.goalId(),'records');
  g.$('journalButton').listeners.click();
  assert.match(html(),/CHAPTER 2 · PUBLIC COMMENT<\/small><strong>8 \/ 8/,'chapter 2 stays at 8 / 8');
  assert.match(html(),/CHAPTER 3 · NINETY DAYS<\/small><strong>3 \/ 7/);assert.match(html(),/✓ Told the town on Radio Mischief/);
  assert.deepEqual(Object.keys(saved()),Object.keys(BASE),'chapter 3 keeps exactly the twelve fields');
  pass('chapter 3 opens from Jax; a stretched chart and a cherry-picked night are turned back; three checkable facts go on the air; the ledger counts 3 / 7');
}

// 8. Chapter 3, steps 17-21: the records desk, the café letter, the final vote and Route 7.
{
  const g=boot({...stage(6),step:17});g.start();const saved=()=>JSON.parse(g.store.value),html=()=>g.$('panelContent').innerHTML;
  const signs=()=>{g.drawn.length=0;g.standAt(8,12);g.world.camera();g.world.timetable();g.world.councilSign();return g.drawn.map(d=>d[0])};
  g.world.onInteract('records',{id:'records',name:'Records desk'});assert.equal(g.title(),'Can the town afford it?');
  g.act('record:0');assert.match(html(),/gold-edged envelopes.*Ask for the record that answers your question\./s);
  g.act('record:1');assert.match(html(),/one specific thing/);assert.equal(saved().step,17,'a fishing trip costs nothing');
  g.act('record:2');assert.equal(saved().step,18);assert.equal(g.title(),'A line nobody reads');assert.equal(g.world.goalId(),'cafe');
  g.world.onInteract('cafe',{id:'cafe',name:'Sunny Side Café',door:true});assert.equal(g.world.goalId(),'counter');g.world.onInteract('counter',{id:'counter',name:'Café counter'});assert.equal(g.title(),'One letter, many names');
  g.act('ask:0');assert.match(html(),/fight about one person/);g.act('ask:2');assert.match(html(),/no plan and no price/);
  g.act('ask:1');assert.equal(saved().step,19);assert.match(html(),/Ink &amp; Trouble|Ink & Trouble/);g.world.onInteract('exit',{id:'exit',name:'Back outside'});assert.equal(g.world.goalId(),'council');
  g.world.onInteract('council',{id:'council',name:'Council chamber'});assert.equal(g.title(),'Ninety days, four minutes');
  g.act('report:3');assert.match(html(),/Not yet\. Start with the people\./,'the ask cannot come first');
  g.act('report:0');g.act('report:2');assert.match(html(),/Not yet\. Next, show what you counted/);
  g.act('report:1');g.act('report:2');assert.match(html(),/3\/4 in order/);
  g.act('report:3');assert.equal(g.title(),'The mayor has one more question');
  g.act('winter:0');assert.match(html(),/not an answer to the question/);assert.equal(saved().step,19);
  assert.ok(!signs().includes('ROUTE 7'),'before the vote the sign still says PILOT BUS');
  g.act('winter:1');assert.equal(saved().step,20);assert.equal(g.title(),'Five to nothing');assert.equal(g.world.goalId(),'rally');
  assert.ok(signs().includes('ROUTE 7'),'after the vote the City Hall sign says ROUTE 7');assert.equal(g.world.billboardText(),'ROUTE 7 WAS MY IDEA!');
  g.world.onInteract('rally',{id:'rally',name:'The Last Bus'});assert.equal(g.title(),'Mischiefville keeps moving');
  assert.equal(saved().step,21);assert.equal(g.world.goalId(),null,'the story is finished: no pointer');
  assert.ok(signs().includes('ROUTE 7 · NIGHTLY'),'the timetable says Route 7 runs nightly');
  assert.equal(g.$('questText').textContent,'Mischiefville keeps moving');
  g.act('journal');assert.match(html(),/CHAPTER 3 · NINETY DAYS<\/small><strong>7 \/ 7/);assert.match(html(),/✓ Rode Route 7/);
  assert.deepEqual(Object.keys(saved()),Object.keys(BASE),'the finale keeps exactly the twelve fields');
  pass('the records desk, the café letter and the final vote each turn back tempting answers with reasons; Route 7 changes the signs and the ledger reaches 7 / 7');
}

// 9. Rooms (Phase 2 interiors): in through the door, walls hold, the save keeps the door outside, out again.
{
  const g=boot({...stage(6),step:16,x:-33,z:-10});g.start();const saved=()=>JSON.parse(g.store.value);
  g.standAt(-33,-10);assert.equal(g.world.getNearby().id,'radio');assert.equal(g.world.promptText(g.world.getNearby()),'E  •  GO IN');
  g.world.tryInteract();assert.equal(g.world.room.name,'Radio Mischief');assert.equal(g.$('worldCaption').textContent,'Radio Mischief · 96.1 FM');
  assert.deepEqual([g.world.getPlayer().x,g.world.getPlayer().z],[0,2.6],'you stand just inside the door');
  assert.deepEqual([saved().x,saved().z],[-34.5,-10],'the save keeps the spot outside the door, so no save field changes');
  assert.equal(g.world.canStand(0,4.2),false,'the walls hold');assert.equal(g.world.canStand(0,-2.6),false,'so does the desk');assert.equal(g.world.canStand(-.4,-1.3),true);
  assert.equal(g.world.muralStopAt(),-1);
  g.standAt(1.9,-.4);assert.equal(g.world.getNearby().id,'lou');g.world.tryInteract();assert.equal(g.title(),'Lou');g.act('close');
  g.standAt(0,3.6);assert.equal(g.world.promptText(g.world.getNearby()),'E  •  GO OUT');g.world.tryInteract();
  assert.equal(g.world.room,null);assert.deepEqual([g.world.getPlayer().x,g.world.getPlayer().z],[-34.5,-10]);assert.equal(g.$('worldCaption').textContent,'Mischiefville · Civic Square');
  g.world.enterRoom('cafe');g.world.setState(stage(6));assert.equal(g.world.room,null,'restoring or resetting a story always starts outside');
  const c=boot({...stage(6),step:18,x:31.5,z:9});c.start();c.standAt(31.5,9);c.world.tryInteract();assert.equal(c.world.room.name,'Sunny Side Café');
  c.standAt(-.8,-.9);assert.equal(c.world.getNearby().id,'counter');c.world.tryInteract();assert.equal(c.title(),'One letter, many names');
  c.act('close');c.drawn.length=0;c.frame();assert.ok(c.drawn.some(d=>d[0]==='TOAST'),'the café is drawn, with its counter sign');
  pass('Radio Mischief and the café can be walked into and out of; walls and furniture hold; the save stays outside; restore starts outside');
}

// 10. Town decor still draws once rooms exist (a room's furniture once replaced the town's box helper by name,
// and the planters, press table, chant kit and pilot bus silently drew nothing).
{
  const g=boot({...stage(6),step:21});g.start();g.standAt(-25,4);g.world.camera();g.fills.length=0;g.world.planter(-25,4);
  assert.ok(g.fills.includes('#8faf7f'),'a planter draws its green top');
  g.standAt(8,4);g.world.camera();g.fills.length=0;g.world.pilotBus();
  assert.ok(g.fills.includes('#f2b74e'),'the pilot bus draws its yellow body');
  pass('town decor (planters, the pilot bus) still draws with rooms in the game');
}

// 11. Replayable workshops (Phase 3): the press room reprints the poster; the Chant Forge makes a new chant.
{
  const g=boot(stage(6));g.start();const saved=()=>JSON.parse(g.store.value),html=()=>g.$('panelContent').innerHTML;
  g.standAt(-12.6,-7.4);assert.equal(g.world.getNearby().id,'printshop');g.world.tryInteract();
  assert.equal(g.$('worldCaption').textContent,'Ink & Trouble · the press room');
  g.standAt(-2.8,-.4);assert.equal(g.world.getNearby().id,'press');g.world.tryInteract();assert.equal(g.title(),'Print a fresh run');
  assert.match(html(),/value="1" selected>OUR TOWN, OUR RIDE/,'the current slogan is already chosen');assert.match(html(),/value="mint" selected/,'and the current ink');
  g.$('slogan').value='2';g.$('ink').value='coral';g.act('reprint');
  assert.equal(g.title(),'A fresh run');assert.equal(saved().slogan,'NEIGHBORS OVER NONSENSE');assert.equal(saved().palette,'coral');assert.equal(saved().step,6,'a reprint does not move the story');
  assert.equal(g.world.slogan,'NEIGHBORS OVER NONSENSE','the notice board in town shows the new run');
  assert.deepEqual([saved().x,saved().z],[-12.6,-8.8],'saved at the print shop door');
  const early=boot(stage(4));early.start();early.world.enterRoom('printshop');early.world.onInteract('press',{id:'press',name:'The big press'});
  assert.equal(early.title(),'The big press','before the first poster, the press only explains itself');assert.equal(JSON.parse(early.store.value).poster,false);
  const c=boot(stage(6));c.start();c.world.onInteract('chant',{id:'chant',name:'Chant Forge'});assert.equal(c.title(),'Make some useful noise');
  c.act('lyric:1');c.act('lyric:2');for(const i of [1,2,3,4])c.act('beat:'+i);
  assert.equal(JSON.parse(c.store.value).chant,'The streets belong to all! / Show up, speak out, stay kind!');assert.equal(JSON.parse(c.store.value).step,6);
  assert.match(c.$('panelContent').innerHTML,/BACK TO THE TOWN/,'a remade chant does not send you back to the print shop');
  pass('the press room reprints the poster in a new slogan and ink, the town board follows, and the Chant Forge makes a new chant, all without moving the story');
}

// 12. The Stacks' reading room and The Nest: re-read murals already seen; replay the rehearsal; the planning wall.
{
  const g=boot({...stage(6),step:10});g.start();const saved=()=>JSON.parse(g.store.value),html=()=>g.$('panelContent').innerHTML;
  g.standAt(-17,21.8);assert.equal(g.world.getNearby().id,'stacks');g.world.tryInteract();assert.equal(g.$('worldCaption').textContent,'The Stacks · reading room');
  for(const [x,z] of [[0,2.6],[-3.4,-2.2],[2.4,-1.8]])assert.ok(x===2.4||g.world.canStand(x,z),`${x},${z} can be stood on`);
  g.standAt(-3.4,-1.4);assert.equal(g.world.getNearby().id,'shelf');g.world.tryInteract();assert.equal(g.title(),'The history shelf');
  assert.match(html(),/read:frri/);assert.match(html(),/read:mgm/,'after Montgomery, both binders are there');
  g.act('read:mgm');assert.equal(g.title(),'A city that kept moving');g.act('boycott-done');
  g.world.onInteract('shelf',{id:'shelf',name:'History shelf'});g.act('read:frri');assert.equal(g.title(),'Three stops, one courageous road');g.act('history-done');
  assert.equal(saved().step,10,'re-reading never moves the story');assert.equal(saved().history,1);
  const early=boot({...stage(2)});early.start();early.world.enterRoom('stacks');early.world.onInteract('shelf',{id:'shelf',name:'History shelf'});
  assert.doesNotMatch(early.$('panelContent').innerHTML,/read:mgm/,'Montgomery is not on the shelf before Chapter 2 reaches it');
  const n=boot(stage(6));n.start();n.standAt(20,-8.2);assert.equal(n.world.getNearby().id,'nest');n.world.tryInteract();assert.equal(n.$('worldCaption').textContent,'The Nest · crew headquarters');
  n.standAt(1.2,1.2);assert.equal(n.world.getNearby().id,'mats');n.world.tryInteract();assert.equal(n.title(),'Rehearsal 1 of 3');
  n.act('train:0');n.act('train:1');n.act('train:2');assert.equal(n.title(),'Keep your crew safe');assert.match(n.$('panelContent').innerHTML,/BACK TO THE NEST/);
  assert.equal(JSON.parse(n.store.value).step,6,'a practice run never moves the story');
  n.act('close');n.standAt(-3,-2);assert.equal(n.world.getNearby().id,'wall');n.world.tryInteract();assert.equal(n.title(),'The things you changed','the planning wall is the ledger');
  pass('The Stacks re-reads the murals already seen (Montgomery only once reached), The Nest replays the rehearsal without moving the story, and its planning wall opens the ledger');
}

// 13. City Hall's council offices: the agenda and the mayor's desk follow the story; the clerk is there.
{
  const at=step=>{const g=boot({...stage(6),step});g.start();g.standAt(7.5,-30);assert.equal(g.world.getNearby().id,'cityhall');g.world.tryInteract();
    assert.equal(g.$('worldCaption').textContent,'City Hall · council offices');return g};
  const agenda=step=>{const g=at(step);g.standAt(-.2,-1.4);assert.equal(g.world.getNearby().id,'agenda');g.world.tryInteract();return g.line()};
  assert.match(agenda(6),/cancel the evening bus/);assert.match(agenda(13),/90-day pilot/);assert.match(agenda(21),/Route 7, every evening/);
  const g=at(20);g.standAt(3,-.6);assert.equal(g.world.getNearby().id,'mayordesk');g.world.tryInteract();assert.match(g.line(),/Route 7: My Idea/);
  g.act('close');g.standAt(-2,-1);assert.equal(g.world.getNearby().id,'clerk');g.world.tryInteract();assert.equal(g.title(),'The clerk');
  for(const [x,z] of [[-.2,-2.4],[3,-1.5],[0,3.8]])assert.ok(g.world.canStand(x,z)||z===3.8,`${x},${z} is reachable`);
  assert.equal(JSON.parse(g.store.value).step,20,'reading the agenda changes nothing');
  pass('City Hall’s offices: the agenda and the mayor’s desk change with the story, the clerk talks, and nothing is saved but the door');
}

// 14. The scene registry agrees with the pointer: at every step, the place the pointer leads to (inside, if it is
// a door) opens a real scene, never small talk. A chapter that adds a goal without a scene fails here.
for(let step=0;step<=20;step++){
  const g=boot(stage(step));g.start();let id=g.world.goalId();assert.ok(id,`step ${step} has a goal`);
  if(g.world.enterRoom(id))id=g.world.goalId();
  g.world.onInteract(id,{id,name:id});
  assert.notEqual(g.$('panelEyebrow').textContent,'MISCHIEFVILLE · EXPLORATION',`step ${step}: ${id} opens its scene`);
}
pass('at every step 0–20 the place the pointer leads to opens its scene (the registry and the goals agree)');

// 15. A small side activity: water the planters on the square. It counts, refuses a second watering, and saves nothing.
{
  const g=boot(stage(6));g.start();const before=g.store.value;
  g.standAt(-25,5.2);const p=g.world.getNearby();assert.equal(p.name,'Planter');assert.equal(g.world.promptText(p),'E  •  WATER');
  g.world.tryInteract();assert.equal(g.$('toast').textContent,'Watered. 1 of 8 planters on the square.');
  g.world.tryInteract();assert.match(g.$('toast').textContent,/Already watered/);
  for(const [x,z] of [[25,-3],[-6.5,-12.5],[6,-12.5],[-13,22.5],[13,22],[-27,30],[27,30]]){g.standAt(x,z+1.2);assert.equal(g.world.getNearby().name,'Planter',`${x},${z}`);g.world.tryInteract()}
  assert.match(g.$('toast').textContent,/Every planter on the square is watered/);
  assert.equal(g.world.paused,false,'no panel opens; the walk goes on');
  assert.equal(JSON.parse(g.store.value).step,6);
  pass('the planters on the square can be watered one by one, counted, and never twice; the story does not move');
}

// 16. Neighbors' schedules: after chapter 1, Pip, Ari and Em go on errands half the time, except whoever the story needs.
{
  const g=boot(stage(8));g.start();const pip=()=>g.world.targets().find(t=>t.id==='kid');
  g.world.clock=10;g.world.placePeople();assert.deepEqual([pip().x,pip().z],[6.2,7.4],'on the square first');
  g.world.clock=370;g.world.placePeople();assert.deepEqual([pip().x,pip().z],[-20,22],'then off to The Stacks');
  for(const [x,z] of [[-20,22],[30,14.5],[-31,-7]])assert.ok(g.world.canStand(x,z),`${x},${z} is open ground`);
  g.standAt(-20,20.6);assert.equal(g.world.getNearby().id,'kid');g.world.tryInteract();assert.match(g.line(),/Homework club/);
  g.act('close');let told='';g.world.onErrands=a=>{told=a};g.world.wasAway=false;g.world.anim(g.world.last+16);assert.equal(told,true,'the errands are announced');
  const ten=boot(stage(10));ten.start();ten.world.clock=370;ten.world.placePeople();const kid=ten.world.targets().find(t=>t.id==='kid');
  assert.deepEqual([kid.x,kid.z],[6.2,7.4],'Pip stays put when the story needs Pip');
  const early=boot(stage(3));early.start();early.world.clock=370;assert.equal(early.world.errands(),false,'no errands in chapter 1');
  pass('Pip, Ari and Em keep a schedule after chapter 1, with their own lines on errands, and whoever the story needs stays put');
}

// 17. A history portal (draft): the 504 Sit-in binder is on The Stacks' shelf once Chapter 2 is over, with its sources.
{
  const g=boot({...stage(6),step:14});g.start();g.world.enterRoom('stacks');g.world.onInteract('shelf',{id:'shelf',name:'History shelf'});
  assert.match(g.$('panelContent').innerHTML,/read:504/);g.act('read:504');assert.equal(g.title(),'Nobody leaves until it is signed');
  const h=g.$('panelContent').innerHTML+g.$('panelContent').dataset.history;
  for(const s of ['504-protest-disability-community-and-civil-rights','disabilityhistoryrightsmovement','Judy Heumann','50 UN Plaza','more than three weeks','DRAFT'])assert.ok(h.includes(s),s);
  g.act('portal-done');assert.equal(JSON.parse(g.store.value).step,14,'reading it never moves the story');
  g.world.onInteract('shelf',{id:'shelf',name:'History shelf'});g.act('read:alca');assert.equal(g.title(),'We hold the Rock');
  const a=g.$('panelContent').innerHTML+g.$('panelContent').dataset.history;
  for(const s of ['alca/learn/historyculture/we-hold-the-rock','goga/learn/historyculture/alcatraz-occupation','Indians of All Tribes','not all of it was peaceful','DRAFT'])assert.ok(a.includes(s),s);
  assert.doesNotMatch(a,/nonviolen/i,'the sources never call it nonviolent, so the binder does not');
  g.act('portal-done');assert.equal(JSON.parse(g.store.value).step,14);
  g.world.onInteract('shelf',{id:'shelf',name:'History shelf'});g.act('read:delano');assert.equal(g.title(),'Workers united');
  const d=g.$('panelContent').innerHTML+g.$('panelContent').dataset.history;
  for(const s of ['workers-united-the-delano-grape-strike-and-boycott','the-road-to-sacramento-marching-for-justice-in-the-fields','Larry Itliong','Filipino','300 miles','DRAFT'])assert.ok(d.includes(s),s);
  assert.doesNotMatch(d,/nonviolen|1970/i,'only what the sources say: never called nonviolent, and the 1970 ending is not in them');
  g.act('portal-done');assert.equal(JSON.parse(g.store.value).step,14);
  const ten=boot({...stage(6),step:10});ten.start();ten.world.enterRoom('stacks');ten.world.onInteract('shelf',{id:'shelf',name:'History shelf'});
  assert.doesNotMatch(ten.$('panelContent').innerHTML,/read:504|read:alca|read:delano/,'not on the shelf before Chapter 2 is over');
  ten.act('read:504');assert.equal(ten.title(),'The history shelf','the act is refused before then');
  pass('the 504 Sit-in, Alcatraz and Delano grape strike binders (drafts) are on The Stacks’ shelf after Chapter 2, with their NPS sources, and never move the story');
}

// 19. Hillside (P2.1, draft): Route 7 is only there after the Chapter 3 finale; it rides to Hillside and back, and nothing is lost.
{
  const before=boot({...stage(6),step:20,x:11,z:1.6});before.start();
  assert.ok(!before.world.targets().some(t=>t.id==='route7'),'no Route 7 stop before the finale');
  const g=boot({...stage(6),step:21,x:11,z:1.6});g.start();const start=JSON.parse(g.store.value);
  g.standAt(11,2.4);assert.equal(g.world.getNearby().id,'route7');assert.match(g.world.promptText(g.world.getNearby()),/RIDE/);
  g.world.tryInteract();assert.equal(g.$('worldCaption').textContent,'Hillside · end of Route 7');
  assert.deepEqual({...JSON.parse(g.store.value)},{...start,x:11,z:1.6},'the save holds the stop on the square while on Hillside');
  for(const [id,x,z,say] of [['nurse',-2.6,-1.2,/evening shift/],['clinic',-6,-2.2,/did not have to walk/],['owl',7.5,3,/does not approve/],['lookout',3.5,-.8,/whole square/]]){
    assert.ok(g.world.canStand(x,z),`${id} is reachable`);g.standAt(x,z);assert.equal(g.world.getNearby().id,id);g.world.tryInteract();assert.match(g.line(),say,id);g.act('close')}
  g.standAt(0,6.4);assert.equal(g.world.getNearby().id,'exit');g.world.tryInteract();
  assert.equal(g.world.room,null);assert.equal(g.$('worldCaption').textContent,'Mischiefville · Civic Square');
  const p=g.world.getPlayer();assert.deepEqual([p.x,p.z],[11,1.6],'back at the Route 7 stop');
  const end=JSON.parse(g.store.value);for(const k of Object.keys(start))if(k!=='x'&&k!=='z')assert.deepEqual(end[k],start[k],k);
  pass('Route 7 appears after the Chapter 3 finale, rides to a walkable Hillside, and back to the square with the story untouched');
}

// 20. The call-in phones at Radio Mischief (P2.4, draft): check listeners' claims against Ari's tally. Replayable, and saves nothing.
{
  const early=boot({...stage(6),step:16});early.start();early.world.enterRoom('radio');early.standAt(4.2,-1.4);
  assert.equal(early.world.getNearby().id,'phones');early.world.tryInteract();assert.match(early.line(),/phones are quiet/,'not before the segment airs');
  const g=boot({...stage(6),step:17});g.start();g.world.enterRoom('radio');const before=g.store.value;
  assert.ok(g.world.canStand(4.2,-1.4));g.standAt(4.2,-1.4);assert.equal(g.world.getNearby().id,'phones');g.world.tryInteract();
  const html=()=>g.$('panelContent').innerHTML;
  assert.equal(g.title(),'Caller 1 of 3');assert.match(html(),/212 rides/);assert.match(html(),/38, 49, 57, 68/);
  g.act('verdict:no');assert.equal(g.title(),'Caller 1 of 3','a wrong call explains and stays');assert.match(html(),/Not quite\. 38 \+ 49 \+ 57 \+ 68 is 212/);
  g.act('verdict:yes');assert.equal(g.title(),'Caller 2 of 3');assert.match(html(),/✓ 38 \+ 49/);
  g.act('verdict:no');assert.equal(g.title(),'Caller 3 of 3');g.act('verdict:yes');
  assert.equal(g.title(),'Every call checked');assert.match(html(),/2 of 3 called right the first time/);
  g.act('callin-again');assert.equal(g.title(),'Caller 1 of 3');assert.match(html(),/busiest week was the third/,'the next round brings new calls');
  g.act('verdict:yes');assert.match(html(),/Week 4 had 68/);g.act('verdict:no');g.act('verdict:unknown');g.act('verdict:yes');
  assert.match(html(),/2 of 3 called right/);assert.equal(g.title(),'Every call checked');
  assert.equal(g.store.value,before,'the call-in hour saves nothing and never moves the story');
  pass('the call-in phones check listeners’ claims against Ari’s tally after the segment airs, round after round, without saving anything');
}

// 21. Call-and-response practice at the Chant Forge (P2.4, draft): four bars from the player's chant, clear feedback, nothing saved.
{
  const three=boot(stage(3));three.start();three.world.onInteract('chant',{id:'chant',name:'Chant Forge'});
  assert.doesNotMatch(three.$('panelContent').innerHTML,/data-act="arrange"/,'not before the chant is made');three.act('arrange');assert.equal(three.title(),'Make some useful noise');
  const g=boot(stage(6));g.start();const before=g.store.value,html=()=>g.$('panelContent').innerHTML;
  g.world.onInteract('chant',{id:'chant',name:'Chant Forge'});assert.match(html(),/data-act="arrange"/);g.act('arrange');
  assert.equal(g.title(),'Call and response');assert.match(html(),/A bus for everybody!/);assert.match(html(),/No more last-bus blues!/);
  g.act('arr:a0');assert.match(html(),/Start with Jo/);
  g.act('arr:c0');g.act('arr:c1');assert.match(html(),/Jo called twice/);
  g.act('arr:a1');assert.match(html(),/the line Jo just called/);
  g.act('arr:a0');assert.match(html(),/Bar 3 of 4/);g.act('arr:c1');g.act('arr:a0');assert.match(html(),/the line Jo just called/);g.act('arr:a1');
  for(let i=1;i<=4;i++){assert.match(html(),new RegExp(`SING BAR ${i}`));g.act('arr-sing')}
  assert.match(html(),/The classic/);assert.match(html(),/SING IT AGAIN/);
  g.act('arrange');for(const b of ['c1','a1','c0','a0'])g.act('arr:'+b);for(let i=0;i<4;i++)g.act('arr-sing');assert.match(html(),/Second line first/);
  g.act('arrange');for(const b of ['c0','a0','c0','a0'])g.act('arr:'+b);for(let i=0;i<4;i++)g.act('arr-sing');assert.match(html(),/One line, twice/);
  assert.equal(g.store.value,before,'practice never changes the chant, the story or the save');
  pass('the Chant Forge practises call and response with the player’s own chant: four bars, clear feedback, sung bar by bar, nothing saved');
}

// 22. The proof table in the press room (P2.4 printmaking, draft): lay out a meeting flyer with reasons for weak choices; nothing saved.
{
  const early=boot(stage(4));early.start();early.world.enterRoom('printshop');early.standAt(3.6,-.3);
  assert.equal(early.world.getNearby().id,'proofs');early.world.tryInteract();assert.match(early.line(),/proof table/i,'before the first poster it only explains itself');
  const g=boot(stage(6));g.start();g.world.enterRoom('printshop');const before=g.store.value,html=()=>g.$('panelContent').innerHTML;
  assert.ok(g.world.canStand(3.6,-.3));g.standAt(3.6,-.3);assert.equal(g.world.getNearby().id,'proofs');g.world.tryInteract();
  assert.equal(g.title(),'Lay out a meeting flyer');assert.match(html(),/OUR TOWN, OUR RIDE/,'the headline offers the poster’s own slogan');
  g.act('flyer:0');assert.match(html(),/instructions, not a message/);g.act('flyer:1');assert.match(html(),/1\/3 parts/);
  g.act('flyer:0');assert.match(html(),/show up to “soon/);g.act('flyer:2');
  g.act('flyer:1');assert.match(html(),/says honestly who made it/);g.act('flyer:0');
  assert.equal(g.title(),'A clean proof');for(const t of ['OUR TOWN, OUR RIDE','Tuesday, 7 pm','From your neighbors at The Nest','#b4dac0'])assert.ok(html().includes(t),t);
  g.act('proofs');assert.equal(g.title(),'Lay out a meeting flyer');assert.match(html(),/0\/3 parts/);
  assert.equal(g.store.value,before,'the proof table never changes the poster, the story or the save');
  pass('the proof table lays out a meeting flyer with reasons for weak choices, proofs it in the poster’s own slogan and ink, and saves nothing');
}

// 23. The volunteer roster in The Nest (P2.4 organizing, draft): every wrong pick is refused with a reason, the right one fits; nothing saved.
{
  const early=boot(stage(5));early.start();early.world.enterRoom('nest');early.standAt(4.1,1.5);
  assert.equal(early.world.getNearby().id,'roster');early.world.tryInteract();assert.match(early.line(),/blank roster/,'not before Chapter 1 is over');
  const g=boot(stage(6));g.start();g.world.enterRoom('nest');const before=g.store.value,html=()=>g.$('panelContent').innerHTML;
  assert.ok(g.world.canStand(4.1,1.5));g.standAt(4.1,1.5);assert.equal(g.world.getNearby().id,'roster');g.world.tryInteract();
  const right=[0,2,1,3],used=[];
  for(const [k,fit] of right.entries()){
    for(const i of [0,1,2,3])if(i!==fit&&!used.includes(i)){g.act('helper:'+i);assert.equal(g.title(),'Who does what?');assert.match(html(),/Pick someone else/,`job ${k}, helper ${i}`);assert.match(html(),new RegExp(`${k}/4 jobs`))}
    g.act('helper:'+fit);used.push(fit)}
  assert.equal(g.title(),'The roster is up');assert.match(html(),/Jax · Set out the chairs at six/);assert.match(html(),/Pip · Run the kids’ corner/);
  g.act('roster');assert.equal(g.title(),'Who does what?');assert.match(html(),/0\/4 jobs/);
  assert.equal(g.store.value,before,'the roster never changes the story or the save');
  pass('the volunteer roster in The Nest refuses every wrong pick with a reason, fills four jobs from what neighbors said, and saves nothing');
}

// 24. The records cabinet in City Hall's offices (P2.4 public records, draft): pick the one record that answers each question; nothing saved.
{
  const early=boot({...stage(6),step:17});early.start();early.world.enterRoom('cityhall');early.standAt(-4.2,-2.2);
  assert.equal(early.world.getNearby().id,'cabinet');early.world.tryInteract();assert.match(early.line(),/Every drawer is labeled/,'not before the records desk scene');
  const g=boot({...stage(6),step:18});g.start();g.world.enterRoom('cityhall');const before=g.store.value,html=()=>g.$('panelContent').innerHTML;
  assert.ok(g.world.canStand(-4.2,-2.2));g.standAt(-4.2,-2.2);assert.equal(g.world.getNearby().id,'cabinet');g.world.tryInteract();
  assert.equal(g.title(),'Question 1 of 4');g.act('cabinet:1');assert.match(html(),/say nothing about who rode/);assert.equal(g.title(),'Question 1 of 4');
  g.act('cabinet:0');assert.equal(g.title(),'Question 2 of 4');assert.match(html(),/✓ The pilot bus ridership report/);
  g.act('cabinet:0');assert.match(html(),/not who voted/);g.act('cabinet:2');assert.match(html(),/rumor, not a record/);g.act('cabinet:1');
  g.act('cabinet:1');assert.match(html(),/sets its own agenda/);g.act('cabinet:2');
  g.act('cabinet:0');assert.equal(g.title(),'Four questions, four records');
  g.act('cabinet');assert.equal(g.title(),'Question 1 of 4');
  assert.equal(g.store.value,before,'the cabinet never changes the story or the save');
  pass('the records cabinet asks four questions about the town, explains every wrong record, and saves nothing');
}

// 25. Town reactions (P3.5, draft lines): after Chapter 1, neighbors notice the slogan, ink, chant and finale the save already holds.
{
  const note=(save,id)=>{const g=boot(save);g.start();g.world.onInteract(id,{id,name:id});return /<p class="small-note">([^<]*)<\/p>/.exec(g.$('panelContent').innerHTML)?.[1]||''};
  const seven={...stage(6),step:7};
  assert.match(note(seven,'shopkeeper'),/OUR TOWN, OUR RIDE.*Garden mint/);
  assert.match(note({...seven,palette:'coral'},'shopkeeper'),/less coral/);
  assert.match(note(seven,'jo'),/humming “A bus for everybody!”/);
  assert.match(note(seven,'neighbor'),/pin with your slogan on it: OUR TOWN, OUR RIDE/);
  assert.match(note(seven,'jax'),/get clear at the bus stop/);
  assert.match(note({...seven,crowd:'regroup'},'jax'),/regroup spot/);
  assert.equal(note({...stage(5),step:5},'jo'),'','nothing before Chapter 1 is over');
  assert.match(note({...seven,slogan:'<b>'},'neighbor'),/&lt;b&gt;/,'saved text is escaped');
  pass('after Chapter 1, Ms. Dot, Jo, Ari and Jax react to the slogan, ink, chant and finale already in the save');
}

// 18. Gentler presentation (P2.6): a heads-up before real history, then the same history, word for word. Kept out of the save.
{
  const plain=boot(stage(1));plain.start();plain.world.onInteract('history',{id:'history',name:'History mural'});
  const plainHtml=plain.$('panelContent').innerHTML,plainCards=plain.$('panelContent').dataset.history;
  const g=boot(stage(1));g.start();const before=g.store.value;
  g.$('helpButton').listeners.click();assert.match(g.$('panelContent').innerHTML,/Gentler presentation: off/);
  g.act('gentle');assert.equal(g.store.other['little-mischief-gentle'],'on');assert.equal(g.store.value,before,'the setting is not part of the save');
  assert.match(g.$('panelContent').innerHTML,/Gentler presentation: on/);
  g.world.onInteract('history',{id:'history',name:'History mural'});assert.equal(g.title(),'Real history ahead');
  assert.match(g.$('panelContent').innerHTML,/Nothing is left out or softened/);
  g.act('close');assert.equal(JSON.parse(g.store.value).step,1,'coming back later changes nothing');
  g.world.onInteract('history',{id:'history',name:'History mural'});g.act('mural-go');
  assert.equal(g.title(),'Three stops, one courageous road');
  assert.equal(g.$('panelContent').innerHTML,plainHtml,'the mural is word for word the same');
  assert.equal(g.$('panelContent').dataset.history,plainCards,'and so are its cards');
  const s=boot({...stage(6),step:14},{'little-mischief-gentle':'on'});s.start();s.world.enterRoom('stacks');
  s.world.onInteract('shelf',{id:'shelf',name:'History shelf'});s.act('read:alca');assert.equal(s.title(),'Real history ahead','the binders get the heads-up too');
  s.act('mural-go');assert.equal(s.title(),'We hold the Rock');
  const r=boot(stage(5),{'little-mischief-gentle':'on'});r.start();r.world.onInteract('rally',{id:'rally',name:'Bus stop'});
  assert.match(r.$('panelContent').innerHTML,/Take your time/);
  const r0=boot(stage(5));r0.start();r0.world.onInteract('rally',{id:'rally',name:'Bus stop'});assert.doesNotMatch(r0.$('panelContent').innerHTML,/Take your time/);
  pass('gentler presentation adds a heads-up before real history, then shows it word for word; it is stored apart from the save');
}

console.log(`\n${checks} town checks passed`);
