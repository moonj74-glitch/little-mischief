// Real-browser check of the tap-along chant and its sound (step 2 of the improvement plan).
//
// Each profile restores the part-way backup downloaded during LMI CLOUDv26 through the file picker, walks
// to the Chant Forge and plays the chant with real presses: the mouse, the Space key, and touch.
// Taps are timed against what the page shows: the test waits for a pad to light up and presses then,
// or deliberately presses between beats.
//
// Sound is checked two ways without anyone listening. The page is watched for any audio system being
// created, and once sound is on, the level actually being sent to the speakers is measured.
// Nothing here writes save data, and nothing reaches into the game's own audio code.
//
// Usage: node tests/chant-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/chant-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','chant-journey'));
fs.mkdirSync(out,{recursive:true});
const backup=path.join(root,'test-evidence','LMI-CLOUDv26','downloaded-partial-backup.json');
const story=JSON.parse(fs.readFileSync(backup,'utf8')).story;
const pass=msg=>console.log('PASS: '+msg);

// Runs in the page before the game loads. It counts every audio system the page creates and listens in on
// whatever is sent to the speakers, so the test can measure loudness. It changes nothing the game does.
function listenIn(){
  window.__heard={made:0,systems:[]};
  for(const name of ['AudioContext','webkitAudioContext']){
    const Real=window[name];if(!Real)continue;
    window[name]=class extends Real{constructor(...args){super(...args);window.__heard.made++;window.__heard.systems.push(this);this.__meter=this.createAnalyser();this.__meter.fftSize=2048}};
  }
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(to,...rest){if(to&&to===this.context.destination&&this.context.__meter&&this!==this.context.__meter)connect.call(this,this.context.__meter);return connect.call(this,to,...rest)};
}
const made=page=>page.evaluate(()=>window.__heard.made);
const audioState=page=>page.evaluate(()=>window.__heard.systems[0]?window.__heard.systems[0].state:'none');
// The loudest moment over about a second and a half, as a root-mean-square level (0 is silence).
const loudness=page=>page.evaluate(async()=>{
  const sys=window.__heard.systems[0];if(!sys)return 0;
  const buf=new Float32Array(sys.__meter.fftSize);let peak=0;
  for(let i=0;i<30;i++){sys.__meter.getFloatTimeDomainData(buf);let sum=0;for(const v of buf){sum+=v*v;window.__heard.top=Math.max(window.__heard.top||0,Math.abs(v))}peak=Math.max(peak,Math.sqrt(sum/buf.length));await new Promise(r=>setTimeout(r,50))}
  return peak;
});

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profiles=[],open=[];
  async function launch(options){
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-chant-profile-'));profiles.push(dir);
    const ctx=await openBrowser(dir,options);open.push(ctx);await ctx.addInitScript(listenIn);
    const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);await p.load();return p;
  }
  async function quit(p){p.noErrors('in a profile');await p.ctx.close();open.splice(open.indexOf(p.ctx),1)}
  // Restore the real part-way backup and walk to Jo. `touch` taps where a mouse would click.
  async function toChant(p,touch){
    const hit=async locator=>{if(touch){await locator.scrollIntoViewIfNeeded();await locator.tap()}else await locator.click();await p.page.waitForTimeout(150)};
    await hit(p.page.getByRole('button',{name:/LET'S MAKE TROUBLE/}));await p.page.waitForTimeout(300);
    await hit(p.page.locator('#journalButton'));
    await p.button('backup-restore').scrollIntoViewIfNeeded();
    await p.pickFile(()=>touch?p.button('backup-restore').tap():p.button('backup-restore').click(),backup);
    await hit(p.page.locator('[data-act^="backup-confirm:"]'));await hit(p.button('close'));
    assert.equal(await p.quest(),'Make a chant with Jo');
    p.pos={x:story.x,z:story.z};
    await p.walkTo(-2,16,'Chant Forge');
    return hit;
  }
  const lit=p=>p.page.evaluate(()=>[1,2,3,4].map(i=>document.getElementById('beatPad'+i).classList.contains('hit')));
  const glow=(p,k)=>p.page.waitForFunction(k=>document.getElementById('beatPad'+k).classList.contains('now'),k,{polling:'raf'});
// Press when pad k lights, like a player. A press that reaches the page after the beat's window costs nothing
// (the game says "Almost"), so try again on that pad's next pulse, at most four times. Returns the tries used.
async function land(p,k,press){let n=0;
  do{n++;await glow(p,k);await press();await p.page.waitForTimeout(80)}
  while(n<4&&!await p.page.evaluate(k=>{const e=document.getElementById('beatPad'+k);return !e||e.classList.contains('hit')},k)); // no pad: the chant is finished
  return n}
// A press just after beat k's tap window closes, timed by the game's own beat clock and fired inside the page.
// The gap before the next window is only BEAT-LATE-EARLY = 165 ms; on a busy machine a mouse press sent from
// the test arrived more than 115 ms late and landed on the next beat. Real mouse presses are still used below
// for the presses that land. Returns how far into the beat the press was made, in seconds.
const tapBetween=(p,k)=>p.page.evaluate(k=>new Promise(resolve=>{const T=window.MischiefTune;(function wait(){
  const b=T.beatAt(performance.now()/1000);
  if(b.inBar!==k-1||b.offset<=T.LATE+.01||b.offset>=T.LATE+.08){requestAnimationFrame(wait);return}
  const pad=document.getElementById('tapAlong');pad.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));pad.click();
  resolve(T.beatAt(performance.now()/1000).offset)})()}),k);

  try{
    // ---------------------------------------------------------------- Mouse, sound off
    const a=await launch();
    await toChant(a);
    await a.interact();
    assert.equal(await a.panelTitle(),'Make some useful noise');
    await a.act('lyric:2');await a.act('lyric:1');
    assert.equal(await a.page.evaluate(()=>document.activeElement.id),'tapAlong','the tap button is ready for Space as soon as the pads appear');
    assert.equal(await a.text('#beatCount'),'0/4 beats');
    // The pulse: which pad lights, and when, over two and a half bars.
    const pulse=await a.page.evaluate(()=>new Promise(resolve=>{
      const seen=[];let last=0;
      (function watch(){const now=[1,2,3,4].find(i=>document.getElementById('beatPad'+i).classList.contains('now'))||0;
        if(now&&now!==last)seen.push([now,performance.now()]);last=now;if(seen.length>=10)resolve(seen);else requestAnimationFrame(watch)})();
    }));
    // Each light is checked against the beat clock at the moment it was seen, so a dropped frame in the
    // watcher cannot make a correct pulse look wrong: the lit pad must be the beat that is sounding, seen
    // within the first part of that beat.
    for(let i=0;i<pulse.length;i++){
      const [pad,t]=pulse[i],beat=Math.floor(t/625),into=t-beat*625;
      assert.equal(pad,beat%4+1,`pad ${pad} was lit ${into.toFixed(0)} ms into beat ${beat%4+1}`);
      assert.ok(into<0.45*625,`a pad is lit only in the first part of its beat (seen ${into.toFixed(0)} ms in)`);
      // A frozen frame can hide a whole beat on a busy machine, so count the beats that passed rather than assume one.
      if(i){const gone=beat-Math.floor(pulse[i-1][1]/625);assert.ok(gone>=1,'each light is a later beat');assert.equal(pad,(pulse[i-1][0]-1+gone)%4+1,'the pads light in order, 1 2 3 4, round and round')}
    }
    const span=(pulse[pulse.length-1][1]-pulse[0][1])/(Math.floor(pulse[pulse.length-1][1]/625)-Math.floor(pulse[0][1]/625));
    assert.ok(Math.abs(span-625)<40,`on average the pads light every 625 ms (measured ${span.toFixed(0)} ms over ${pulse.length-1} beats)`);
    await a.shot('01-tap-along');
    // No rush: let several bars go by untouched.
    await a.page.waitForTimeout(6500);
    assert.equal(await a.text('#beatCount'),'0/4 beats');assert.equal(await a.panelTitle(),'Make some useful noise');
    // Presses between beats cost nothing. The mouse is parked on the button first so each press is immediate.
    const box=await a.page.locator('#tapAlong').boundingBox();await a.page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    for(const k of [1,3,4]){const at=await tapBetween(a,k);assert.ok(at>.3&&at<.465,`the press was made between beats (${at.toFixed(3)} s in)`);await a.page.waitForTimeout(80);
      assert.equal(await a.text('#beatHint'),'Almost. Tap as a pad lights up. The pulse will come round again.');assert.equal(await a.text('#beatCount'),'0/4 beats')}
    // Presses on the beat land it, in any order.
    const neighbors=['Pip','Ari','Em'];let count=0;
    for(const k of [3,1,4]){
      await glow(a,k);await a.page.mouse.down();await a.page.mouse.up();await a.page.waitForTimeout(80);count++;
      assert.equal((await lit(a))[k-1],true,`pressing as pad ${k} lights up lands beat ${k}`);
      assert.equal(await a.text('#beatCount'),count+'/4 beats');assert.equal(await a.text('#beatHint'),`${neighbors[count-1]} joins in. ${4-count} to go.`);
    }
    await glow(a,3);await a.page.mouse.down();await a.page.mouse.up();await a.page.waitForTimeout(80);
    assert.equal(await a.text('#beatHint'),'Beat 3 is already singing. Listen for the quiet ones.');assert.equal(await a.text('#beatCount'),'3/4 beats');
    await a.shot('02-three-landed');
    await glow(a,2);await a.page.mouse.down();await a.page.mouse.up();await a.page.waitForTimeout(150);
    assert.equal(await a.panelTitle(),'The town can sing it!');
    // The sing-along: Jo calls, the neighbors answer, twice, one bar each.
    const rows=await a.page.evaluate(()=>new Promise(resolve=>{
      const seen=[];let last=-1;const began=performance.now();
      (function watch(){const now=[0,1,2,3].find(i=>document.getElementById('singRow'+i).classList.contains('singing'));
        if(now!==undefined&&now!==last){seen.push(now);last=now}if(seen.length>=5||performance.now()-began>14000)resolve(seen);else requestAnimationFrame(watch)})();
    }));
    assert.ok(rows.length>=5,'the sing-along keeps moving');
    for(let i=1;i<rows.length;i++)assert.equal(rows[i],(rows[i-1]+1)%4,'call, answer, call, answer, in order');
    await a.shot('03-sing-along');
    assert.match(await a.text('#panelContent'),/JO CALLS\s+Keep the wheels of justice rolling!\s+THE NEIGHBORS ANSWER\s+Keep the wheels of justice rolling!\s+JO CALLS\s+No more last-bus blues!\s+THE NEIGHBORS ANSWER\s+No more last-bus blues!/);
    await a.act('close');
    assert.equal(await a.quest(),'Design the bus poster');
    const saved=await a.readSave();
    assert.equal(saved.step,4);assert.equal(saved.chant,'Keep the wheels of justice rolling! / No more last-bus blues!');assert.equal(Object.keys(saved).length,12);
    assert.equal(await made(a.page),0,'with sound off, no audio system was ever created');
    await quit(a);
    pass('the four pads light in order every 625 ms; waiting and off-beat presses cost nothing; presses on a lit pad land it in any order');
    pass('the finished chant is sung back as call and answer, saved, and the story moves on, all without any audio being created');

    // ---------------------------------------------------------------- Keyboard, then sound on
    const b=await launch();
    await toChant(b);
    await b.interact();await b.act('lyric:0');await b.act('lyric:0');
    for(const k of [2,4])await land(b,k,async()=>{await b.page.keyboard.down(' ');await b.page.keyboard.up(' ')});
    assert.deepEqual(await lit(b),[false,true,false,true],'Space lands the beat that is lit');
    assert.equal(await made(b.page),0,'still no audio before the player asks for it');
    await b.act('sound-on');
    assert.equal(await made(b.page),1);assert.equal(await audioState(b.page),'running');
    assert.equal(await b.text('[data-act="sound-on"]'),'SOUND IS ON');assert.equal(await b.page.locator('#soundToggle').getAttribute('aria-pressed'),'true');
    const groove=await loudness(b.page);
    assert.ok(groove>.01,`Jo's pulse can be heard once sound is on (level ${groove.toFixed(3)})`);
    assert.equal(await b.page.evaluate(()=>document.activeElement.id),'tapAlong','after turning sound on, Space still taps: focus is back on the tap button');
    for(const k of [1,3]){await glow(b,k);await b.page.keyboard.down(' ');await b.page.keyboard.up(' ');await b.page.waitForTimeout(80)}
    assert.equal(await b.panelTitle(),'The town can sing it!');
    const singing=await loudness(b.page);
    assert.ok(singing>.01,`the sing-along can be heard (level ${singing.toFixed(3)})`);
    await b.act('close');
    const town=await loudness(b.page);
    assert.ok(town>.005,`the town's tune plays while walking (level ${town.toFixed(3)})`);
    await b.click(b.page.locator('#soundToggle'));                 // sound off from the top bar
    assert.equal(await b.page.locator('#soundToggle').getAttribute('aria-pressed'),'false');
    await b.page.waitForTimeout(900);
    const muted=await loudness(b.page);
    assert.ok(muted<.0005,`muting silences everything (level ${muted.toFixed(5)})`);
    assert.equal(await audioState(b.page),'suspended','and the audio system is put to sleep');
    await b.click(b.page.locator('#soundToggle'));                 // and on again
    await b.page.waitForTimeout(700);
    assert.equal(await made(b.page),1,'the same audio system is reused');assert.equal(await audioState(b.page),'running');
    const again=await loudness(b.page);
    assert.ok(again>.005,`sound comes back (level ${again.toFixed(3)})`);
    for(const level of [groove,singing,town,again])assert.ok(level<.5,'nothing is anywhere near too loud');
    const top=await b.page.evaluate(()=>window.__heard.top);
    assert.ok(top>0&&top<.98,`the loudest single moment stays below full scale, so nothing clips (highest sample ${top.toFixed(2)})`);
    console.log(`  measured levels: pulse ${groove.toFixed(3)}, sing-along ${singing.toFixed(3)}, town ${town.toFixed(3)}, muted ${muted.toFixed(5)}, back on ${again.toFixed(3)}, highest sample ${top.toFixed(2)}`);
    assert.equal((await b.readSave()).step,4);
    await quit(b);
    pass('Space lands beats; sound starts only when the player turns it on, is measurably audible in the pulse, the sing-along and the town, and is silent when muted');

    // ---------------------------------------------------------------- Phone-sized touch screen
    const d=await launch({phone:true});
    const tap=await toChant(d,true);
    await tap(d.page.locator('#mobileAction'));
    assert.equal(await d.panelTitle(),'Make some useful noise');
    await tap(d.button('lyric:1'));await tap(d.button('lyric:0'));
    assert.equal(await d.text('#tapAlong'),'TAP ALONG','no mention of the Space key on a touch screen');
    for(const sel of ['#tapAlong','#beatPad1','#beatPad4','[data-act="sound-on"]']){
      await d.page.locator(sel).scrollIntoViewIfNeeded();const r=await d.page.locator(sel).boundingBox();
      assert.ok(r.x>=0&&r.x+r.width<=390,sel+' fits the 390px screen');assert.ok(r.height>=44,sel+' is at least 44px tall for a thumb');
    }
    await d.page.locator('#tapAlong').scrollIntoViewIfNeeded();
    await d.shot('04-phone-tap-along');
    const spot=await d.page.locator('#tapAlong').boundingBox();
    const tries=[];for(const k of [1,2,3,4])tries.push(await land(d,k,()=>d.page.touchscreen.tap(spot.x+spot.width/2,spot.y+spot.height/2)));
    console.log('  phone taps needed per pad: '+tries.join(', '));
    assert.equal(await d.panelTitle(),'The town can sing it!');
    await d.shot('05-phone-sing-along');
    assert.equal((await d.readSave()).chant,'The streets belong to all! / Keep our neighbors moving!');
    await quit(d);
    pass('on a 390×844 touch-emulated screen the controls fit, and tapping as each pad lights finishes the chant');
    pass('zero uncaught page errors in any profile');
  }finally{
    for(const ctx of open)await ctx.close().catch(()=>{});
    server.close();
    for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
