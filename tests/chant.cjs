// Dependency-free checks for the tap-along chant and the town's tune (step 2 of the improvement plan).
// No browser is needed and nothing here makes a sound. tests/chant-journey.cjs covers the same ground
// in a real browser. Everything here is a FIXTURE: the save, the clock and the audio system are simulated,
// which lets the test put a tap exactly on or off the beat.
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const assert=require('node:assert/strict');
const {makeAudio}=require('./lib/fake-audio.cjs');
const dist=path.resolve(__dirname,'../dist');
const SAVE='little-mischief-foundation-v11';
const BEAT=.625;
const AT_JO={step:3,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:3,history:1,crowd:'',x:-2,z:15,started:true};
const hz=note=>440*Math.pow(2,(note-69)/12);
let checks=0;const pass=msg=>{checks++;console.log('PASS '+msg)};

function node(props,parent){
  return {dataset:{},disabled:false,parent,after(){},classList:{add(){}},...props,
    closest(selector){
      const hit=el=>selector==='[data-act]'?'act' in el.dataset:selector==='[data-act="tap"]'?el.dataset.act==='tap':selector==='button,a,select,input'?!!el.isControl:false;
      if(!['[data-act]','[data-act="tap"]','.history-stop[data-history]','button,a,select,input'].includes(selector))throw new Error('chant.cjs does not know selector '+selector);
      for(let el=this;el;el=el.parent)if(hit(el))return el;return null}};
}
function boot(save,options={}){
  const store={value:save?JSON.stringify(save):null};
  const clock={ms:0},frames=[],intervals=new Map(),timeouts=[],listeners={},docListeners={},elements=new Map();
  const audio=makeAudio();
  const context2d=new Proxy({createLinearGradient:()=>({addColorStop:()=>{}}),getImageData:()=>({data:[255,0,0,255]}),measureText:()=>({width:50})},{get(t,p){return p in t?t[p]:()=>{}}});
  const makeElement=id=>{const classes=new Set(),attrs={};
    return {id,style:{},dataset:{},attrs,classes,isControl:false,value:id==='ink'?'sunshine':id==='slogan'?'0':'',innerHTML:'',textContent:'',listeners:{},files:[],disabled:false,
      classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},addEventListener(name,fn){this.listeners[name]=fn},focus(){elements.focused=id},setAttribute(k,v){attrs[k]=String(v)},click(){},
      getBoundingClientRect(){return{width:1280,height:800}},getContext(){return context2d},closest(){return null}}};
  const $=id=>{if(!elements.has(id))elements.set(id,makeElement(id));return elements.get(id)};
  // When the game redraws the panel, a real page throws away the old buttons and labels and makes new ones.
  // Do the same here: forget every element named in the new markup and give it the text it was drawn with.
  let markup='';
  Object.defineProperty($('panelContent'),'innerHTML',{get:()=>markup,set(html){markup=String(html);
    for(const m of markup.matchAll(/id="([^"]+)"[^>]*>([^<]*)/g)){elements.delete(m[1]);$(m[1]).textContent=m[2]}}});
  const window={addEventListener(name,fn){(listeners[name]=listeners[name]||[]).push(fn)},devicePixelRatio:1};
  if(!options.noAudio)window.AudioContext=audio.AudioContext;
  const document={getElementById:$,querySelectorAll:()=>[],hidden:false,addEventListener(name,fn){docListeners[name]=fn}};
  let nextId=1;
  const ctx=vm.createContext({window,document,localStorage:{getItem:k=>k===SAVE?store.value:null,setItem(k,v){store.value=String(v)}},
    performance:{now:()=>clock.ms},devicePixelRatio:1,requestAnimationFrame(fn){frames.push(fn)},
    setTimeout(fn){timeouts.push(fn)},clearTimeout(){},setInterval(fn){const id=nextId++;intervals.set(id,fn);return id},clearInterval(id){intervals.delete(id)},console});
  vm.runInContext(fs.readFileSync(path.join(dist,'world.js'),'utf8'),ctx);
  const World=window.MischiefWorld;
  window.MischiefWorld=class extends World{constructor(c){super(c);ctx.world=this}};
  vm.runInContext(fs.readFileSync(path.join(dist,'game.js'),'utf8'),ctx);
  const panel=$('panelContent'),world=ctx.world;
  frames.length=0; // the town's own redraw loop is not needed here and would make the long waits slow
  const g={
    world,$,store,clock,Tune:window.MischiefTune,audio:audio.log,document,docListeners,intervals,
    saved:()=>JSON.parse(store.value),
    title:()=>$('panelTitle').textContent,
    hint:()=>$('beatHint').textContent,
    focused:()=>elements.focused,
    clickFocuses(id){elements.focused=id},                          // a real click moves keyboard focus to the button clicked
    count:()=>$('beatCount').textContent,
    lit:()=>[1,2,3,4].map(i=>$('beatPad'+i).classes.has('hit')),
    glowing:()=>[1,2,3,4].filter(i=>$('beatPad'+i).classes.has('now')),
    act:name=>panel.listeners.click({target:node({dataset:{act:name}},node({},panel))}),
    start(){$('startButton').listeners.click()},
    openChant(){world.tryInteract();this.act('lyric:1');this.act('lyric:2');assert.equal(this.title(),'Make some useful noise')},
    // Sets the clock to a moment `offset` seconds after beat `inBar` (0 to 3) of a later bar each time.
    at(inBar,offset=.05){this.bar=(this.bar||10)+1;clock.ms=((this.bar*4+inBar)*BEAT+offset)*1000;if(audio.log.ctx)audio.log.ctx.currentTime=clock.ms/1000+5},
    tapAt(inBar,offset){this.at(inBar,offset);this.act('tap')},
    press(){panel.listeners.pointerdown({target:node({dataset:{act:'tap'}},panel)})},
    key(key,target,repeat=false){let prevented=false;$('panelModal').listeners.keydown({key,repeat,target:target||node({},panel),preventDefault(){prevented=true}});return prevented},
    frame(){const run=frames.splice(0);for(const fn of run)fn(clock.ms)},
    tick(){for(const fn of [...intervals.values()])fn()},
    runTimeouts(){const run=timeouts.splice(0);for(const fn of run)fn()},
    // Lets `beats` beats go by, with the scheduler and the screen both running, as a browser would.
    pass(beats){for(let i=0;i<beats*4;i++){clock.ms+=BEAT*250;if(audio.log.ctx)audio.log.ctx.currentTime=clock.ms/1000+5;this.tick();this.frame()}}
  };
  return g;
}
function atJo(options){const g=boot(AT_JO,options);g.start();return g}

// ---------------------------------------------------------------------------------------------
// 1. The beat arithmetic and the tune itself
// ---------------------------------------------------------------------------------------------
{
  const T=atJo().Tune;
  assert.equal(T.BEAT,BEAT,'96 beats a minute');
  for(let k=0;k<4;k++){
    const t=(40+k)*BEAT;
    for(const [offset,ok] of [[-.159,true],[0,true],[.1,true],[.299,true],[.31,false],[.45,false]]){
      const b=T.beatAt(t+offset);
      assert.equal(b.inBar,k,`a tap ${offset}s from beat ${k+1} belongs to beat ${k+1}`);assert.equal(b.onBeat,ok,`a tap ${offset}s from the beat ${ok?'counts':'does not count'}`);
    }
    assert.equal(T.beatAt(t-.17).inBar,(k+3)%4,'earlier than that belongs to the beat before');assert.equal(T.beatAt(t-.17).onBeat,false);
    assert.equal(T.pulseAt(t+.01).inBar,k);assert.ok(T.pulseAt(t+.3).part>.45,'the light goes out before the next beat');
  }
  const SCALE=[0,2,4,5,7,9,11],VOICES=['bass','chords','bell','kick','clap','shaker','tick','lead','crowd'];
  const span=(mode,step,landed)=>{const all=[];for(let n=0;n<32;n++)for(const e of T.beatEvents(n,mode,step,landed))all.push({...e,n});return all};
  let before=-1;
  for(let step=0;step<=6;step++){
    const events=span('town',step);
    assert.ok(events.length>before,`chapter ${step} adds to the town's tune (${events.length} sounds in two rounds, was ${before})`);before=events.length;
    assert.deepEqual([...T.partsFor(step)],[...T.PARTS].slice(0,step+1));
    for(const e of events){
      assert.ok(VOICES.includes(e.voice),'known voice '+e.voice);assert.ok(e.at===0||e.at===.5,'sounds start on the beat or halfway between');assert.ok(e.beats>0&&e.beats<=4);
      if(e.note){assert.ok(e.note>=36&&e.note<=96,'a sensible pitch');assert.ok(SCALE.includes(e.note%12),'every pitched note is in C major: '+e.note)}
    }
  }
  assert.deepEqual(span('town',0).map(e=>e.voice).filter((v,i,a)=>a.indexOf(v)===i),['bass'],'the town starts with the bass alone');
  assert.equal(span('town',3).some(e=>e.voice==='lead'),false,'the chant tune is not heard in town before the chant is made');
  assert.equal(span('town',4).some(e=>e.voice==='lead'),true,'and is heard once it is');
  const none=span('groove',3,[false,false,false,false]),some=span('groove',3,[false,true,false,false]);
  assert.equal(none.filter(e=>e.voice==='tick').length,32,'Jo’s pulse ticks on every beat');assert.equal(none.some(e=>e.voice==='lead'),false);
  assert.deepEqual(some.filter(e=>e.voice==='lead').map(e=>[e.n%4,e.note]).filter((v,i,a)=>a.findIndex(x=>x[0]===v[0])===i),[[1,T.CALL[1]]],'a landed beat sings its own note, on its own beat');
  const show=span('show',4);
  assert.ok(show.filter(e=>e.voice==='crowd').every(e=>Math.floor(e.n/4)%2===1),'the neighbors answer in the second and fourth bars');
  assert.ok(show.filter(e=>e.voice==='lead').some(e=>Math.floor(e.n/4)%2===0),'Jo calls in the first and third');
  assert.deepEqual(span('quiet',6),[]);
  pass('the beat window, the visual pulse, and the tune: one more part per chapter, all in C major, Jo’s pulse and the call and answer');
}

// ---------------------------------------------------------------------------------------------
// 2. The pads still work in order at any pace, with no sound at all
// ---------------------------------------------------------------------------------------------
{
  const g=atJo();g.openChant();
  assert.equal(g.count(),'0/4 beats');
  g.act('beat:3');
  assert.equal(g.$('toast').textContent,'Follow the beat: 1, 2, 3, 4.');assert.deepEqual(g.lit(),[false,false,false,false]);
  for(const i of [1,2,3]){g.clock.ms+=90000;g.act('beat:'+i);assert.equal(g.count(),i+'/4 beats')}   // a minute and a half between presses
  assert.equal(g.saved().step,3,'nothing is saved until the fourth beat');
  g.act('beat:4');
  assert.equal(g.title(),'The town can sing it!');
  assert.equal(g.saved().step,4);assert.equal(g.saved().chant,'The streets belong to all! / Show up, speak out, stay kind!');
  assert.equal(g.audio.contexts,0,'the whole chant works without any sound being prepared');
  pass('untimed: the numbered pads in order, however slowly, finish the chant exactly as before, in silence');
}

// ---------------------------------------------------------------------------------------------
// 3. Tapping along lands whichever beat is pulsing
// ---------------------------------------------------------------------------------------------
{
  const g=atJo();g.openChant();
  g.tapAt(2);
  assert.deepEqual(g.lit(),[false,false,true,false],'a tap on the third beat lights the third pad');assert.equal(g.count(),'1/4 beats');assert.equal(g.hint(),'Pip joins in. 3 to go.');
  g.tapAt(2);
  assert.equal(g.hint(),'Beat 3 is already singing. Listen for the quiet ones.');assert.equal(g.count(),'1/4 beats');
  g.tapAt(0,.45);
  assert.equal(g.hint(),'Almost. Tap as a pad lights up. The pulse will come round again.');assert.equal(g.count(),'1/4 beats','an off-beat tap costs nothing');
  g.tapAt(0,-.1);assert.deepEqual(g.lit(),[true,false,true,false],'slightly early still counts');assert.equal(g.hint(),'Ari joins in. 2 to go.');
  g.tapAt(3,.29);assert.deepEqual(g.lit(),[true,false,true,true],'so does fairly late');assert.equal(g.hint(),'Em joins in. 1 to go.');
  assert.equal(g.saved().step,3);
  g.tapAt(1);
  assert.equal(g.title(),'The town can sing it!');assert.equal(g.saved().step,4);

  const mixed=atJo();mixed.openChant();
  mixed.tapAt(2);mixed.act('beat:2');
  assert.equal(mixed.$('toast').textContent,'Follow the beat: 1, 2, 3, 4.','a pad press must be the lowest pad still dark');
  mixed.act('beat:1');mixed.act('beat:2');mixed.act('beat:4');
  assert.equal(mixed.title(),'The town can sing it!','tapping and pad presses can be mixed');
  pass('timed: a tap lights the beat that is pulsing, early or late within reason, in any order; misses and repeats cost nothing');
}

// ---------------------------------------------------------------------------------------------
// 4. There is no way to fail and no clock to beat
// ---------------------------------------------------------------------------------------------
{
  const g=atJo();g.openChant();
  const bytes=g.store.value;
  for(let i=0;i<300;i++)g.tapAt(i%4,.4+((i%5)*.01));               // three hundred taps, all off the beat
  g.pass(4000);                                                    // forty minutes of pulse go by
  assert.equal(g.title(),'Make some useful noise');assert.deepEqual(g.lit(),[false,false,false,false]);
  assert.equal(g.store.value,bytes,'nothing was saved, lost or changed');
  g.tapAt(1);assert.equal(g.count(),'1/4 beats');
  g.$('closePanel').listeners.click();                             // walk away part-way through
  assert.equal(g.saved().step,3);
  g.world.tryInteract();g.act('lyric:0');g.act('lyric:0');
  assert.equal(g.count(),'0/4 beats','coming back starts the chant fresh');
  for(const k of [3,2,1,0])g.tapAt(k);
  assert.equal(g.title(),'The town can sing it!');assert.equal(g.saved().chant,'A bus for everybody! / Keep our neighbors moving!');
  g.act('chant-reset');
  pass('300 off-beat taps and forty minutes of waiting change nothing; leaving and returning starts fresh; it still finishes');
}

// ---------------------------------------------------------------------------------------------
// 5. A press counts the moment it goes down, once
// ---------------------------------------------------------------------------------------------
{
  const g=atJo();g.openChant();
  g.at(0);g.press();
  assert.equal(g.count(),'1/4 beats','the tap counts on the press, before the finger lifts');
  g.clock.ms+=120;g.act('tap');
  assert.equal(g.hint(),'Pip joins in. 3 to go.','the click that follows the same press is not a second tap');
  g.at(1);assert.equal(g.key(' '),true);assert.equal(g.count(),'2/4 beats','Space taps');
  g.clock.ms+=60;g.act('tap');assert.equal(g.count(),'2/4 beats');
  g.at(2);assert.equal(g.key(' ',null,true),false,'a held-down key does not repeat-tap');assert.equal(g.count(),'2/4 beats');
  const other=node({id:'somethingElse',isControl:true,dataset:{act:'chant-reset'}},g.$('panelContent'));
  g.at(2);assert.equal(g.key(' ',other),false,'Space on another button belongs to that button');assert.equal(g.count(),'2/4 beats');
  g.at(2);assert.equal(g.key('Enter'),false);assert.equal(g.count(),'2/4 beats');
  g.at(2);g.key(' ',node({id:'tapAlong',isControl:true,dataset:{act:'tap'}},g.$('panelContent')));assert.equal(g.count(),'3/4 beats','Space on the tap button taps');
  g.at(3);g.key(' ');
  assert.equal(g.title(),'The town can sing it!');
  g.at(0);assert.equal(g.key(' '),false,'Space does nothing special once the chant is done');
  const ledger=atJo();ledger.$('journalButton').listeners.click();ledger.at(0);
  assert.equal(ledger.key(' '),false,'and nothing in other panels');
  pass('a tap counts on the press and only once; Space taps unless another button has focus; held keys and other panels are left alone');
}

// ---------------------------------------------------------------------------------------------
// 6. What the player sees: the pulse and the sing-along
// ---------------------------------------------------------------------------------------------
{
  const g=atJo();g.openChant();
  assert.equal(g.$('tapAlong').id,'tapAlong');
  for(let k=0;k<4;k++){
    g.at(k,.02);g.frame();assert.deepEqual(g.glowing(),[k+1],`pad ${k+1} glows on beat ${k+1}`);
    g.at(k,.2);g.frame();assert.deepEqual(g.glowing(),[k+1]);
    g.at(k,.4);g.frame();assert.deepEqual(g.glowing(),[],'the glow fades before the next beat');
  }
  for(const k of [0,1,2,3])g.tapAt(k);
  for(let bar=0;bar<4;bar++){
    g.clock.ms=((40*4+bar)*4*BEAT+.1)*1000;g.frame();
    assert.deepEqual([0,1,2,3].filter(i=>g.$('singRow'+i).classes.has('singing')),[bar],`row ${bar+1} is lit in bar ${bar+1}`);
  }
  assert.match(g.$('panelContent').innerHTML,/JO CALLS[\s\S]*THE NEIGHBORS ANSWER[\s\S]*JO CALLS[\s\S]*THE NEIGHBORS ANSWER/);
  assert.match(g.$('panelContent').innerHTML,/The streets belong to all![\s\S]*The streets belong to all![\s\S]*Show up, speak out, stay kind![\s\S]*Show up, speak out, stay kind!/);
  g.act('close');g.clock.ms+=5000;g.frame();g.frame();
  g.world.tryInteract();g.clock.ms+=5000;g.frame();                 // Jo just chats now; nothing is left running
  pass('each pad glows on its own beat and fades before the next; the finished chant is shown as Jo’s call and the neighbors’ answer, bar by bar');
}

// ---------------------------------------------------------------------------------------------
// 7. Sound only after the player asks, always scheduled ahead, and truly silent when off
// ---------------------------------------------------------------------------------------------
{
  const g=atJo();g.openChant();g.pass(16);
  assert.equal(g.audio.contexts,0,'no audio is prepared while sound is off');
  assert.match(g.$('panelContent').innerHTML,/data-act="sound-on"/,'the chant offers to turn sound on');
  const button=node({dataset:{act:'sound-on'},textContent:''},g.$('panelContent'));
  g.clickFocuses('the sound button');g.$('panelContent').listeners.click({target:button});
  assert.equal(g.audio.contexts,1);assert.equal(g.world.mute,false);assert.equal(button.textContent,'SOUND IS ON');assert.equal(button.disabled,true);
  assert.equal(g.focused(),'tapAlong','focus returns to the tap button, so Space taps straight after turning sound on');
  assert.equal(g.$('soundToggle').attrs['aria-pressed'],'true');
  const master=g.audio.master();
  assert.equal(master.events[master.events.length-1][1],.3,'full volume for Jo’s pulse');
  g.audio.starts.length=0;g.pass(8);
  assert.ok(g.audio.starts.length>=24,'Jo’s pulse is playing: '+g.audio.starts.length+' sounds in eight beats');
  for(const s of g.audio.starts){
    assert.ok(s.at>=s.now-1e-9,'every sound is scheduled for now or later, never the past');
    const grid=(s.at-5)/(BEAT/2);assert.ok(Math.abs(grid-Math.round(grid))<.06,'every sound starts on a beat or half-beat');
  }
  const heard=freq=>g.audio.starts.some(s=>s.kind==='osc'&&Math.abs(s.freq-freq)<.5);
  assert.ok(heard(hz(84))&&heard(hz(79)),'the pulse ticks');assert.equal(heard(hz(72)),false,'no chant note before a beat is landed');
  g.tapAt(2);assert.ok(heard(hz(72)),'landing the third beat sings its note at once');
  for(const k of [0,1,3])g.tapAt(k);
  assert.equal(g.title(),'The town can sing it!');
  g.audio.starts.length=0;g.pass(16);
  assert.ok(g.audio.starts.some(s=>s.type==='sawtooth'),'the neighbors’ voices answer in the sing-along');
  g.act('close');
  assert.equal(master.events[master.events.length-1][1],.2,'the town’s tune sits lower than the chant');
  g.$('journalButton').listeners.click();
  assert.equal(master.events[master.events.length-1][1],.1,'and drops back further behind a panel');
  g.act('close');
  assert.equal(master.events[master.events.length-1][1],.2);
  for(const [,v] of master.events)assert.ok(v<=.3,'the master volume is never set above 0.3');

  g.$('soundToggle').listeners.click();                             // sound off
  assert.equal(g.world.mute,true);assert.equal(master.events[master.events.length-1][1],0,'muting turns the master volume to zero');
  g.audio.starts.length=0;g.pass(16);
  assert.equal(g.audio.starts.length,0,'nothing more is scheduled while sound is off');
  g.runTimeouts();assert.equal(g.audio.suspends,1,'and the audio system is put to sleep');
  g.$('soundToggle').listeners.click();                             // and on again
  assert.equal(g.audio.contexts,1,'the same audio system is reused');assert.ok(g.audio.resumes>=1);
  g.pass(8);assert.ok(g.audio.starts.length>10,'the town’s tune resumes');
  g.document.hidden=true;g.docListeners.visibilitychange();assert.equal(g.audio.suspends,2,'a hidden tab goes quiet');
  g.document.hidden=false;g.docListeners.visibilitychange();assert.ok(g.audio.resumes>=3);
  pass('no audio exists until the player turns it on; sounds are scheduled ahead and on the beat; panels duck it; mute and a hidden tab silence it');
}
{
  // More of the tune is heard with each chapter, and a new chapter rings a chime.
  let before=-1;
  for(let step=0;step<=6;step++){
    const g=boot({...AT_JO,step,poster:step>=5,rally:step>=6,chant:step>=4?'x':'',x:1,z:5});g.start();g.$('soundToggle').listeners.click();
    g.audio.starts.length=0;g.pass(32);
    assert.ok(g.audio.starts.length>before,`chapter ${step} sounds fuller than the one before (${g.audio.starts.length} notes, was ${before})`);before=g.audio.starts.length;
  }
  const g=atJo();g.$('soundToggle').listeners.click();g.openChant();g.audio.starts.length=0;
  for(const k of [0,1,2])g.tapAt(k);const quiet=g.audio.starts.length;g.tapAt(3);
  assert.ok(g.audio.starts.filter(s=>Math.abs(s.freq-hz(76))<.5||Math.abs(s.freq-hz(79))<.5).length>=2,'finishing the chapter rings a short chime');assert.ok(g.audio.starts.length>quiet);
  const silent=atJo({noAudio:true});silent.openChant();
  const b=node({dataset:{act:'sound-on'},textContent:''},silent.$('panelContent'));silent.$('panelContent').listeners.click({target:b});
  assert.equal(b.textContent,'SOUND IS NOT AVAILABLE HERE');assert.equal(silent.world.mute,true);
  for(const k of [0,1,2,3])silent.tapAt(k);
  assert.equal(silent.title(),'The town can sing it!','with no audio at all the chant still works');
  pass('each chapter adds to what is heard in town; finishing a chapter chimes; a browser with no audio still plays the whole chant');
}

console.log(`\n${checks} chant checks passed`);
