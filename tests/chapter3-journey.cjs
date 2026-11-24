// Real-browser check of Chapter 3 · Ninety Days (DRAFT), from Jax's news to Route 7, the end of the story.
//
// Every panel is opened with the E key and answered by clicking its real buttons, including the wrong answers,
// to see each reason. Like tests/chapter2-journey.cjs, it restores a backup standing at the far stops instead of
// walking across town (walking is covered by the chapter 1 journeys).
//
// Usage: node tests/chapter3-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/chapter3-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','chapter3-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// The end of chapter 2, as the game saves it, standing next to Jax.
const END2={step:14,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'NEIGHBORS OVER NONSENSE',palette:'coral',training:3,history:1,crowd:'regroup',x:-4,z:3.6,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-ch3-'));
  let ctx;
  try{
    ctx=await openBrowser(path.join(tmp,'profile'));
    const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);
    await p.load();await p.start();
    let n=0;
    async function restore(story,format){
      const file=path.join(tmp,`backup-${n++}.json`);
      fs.writeFileSync(file,JSON.stringify({game:'little-mischief',kind:'story-backup',format,exportedAt:new Date().toISOString(),story}));
      await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file);
      await p.page.waitForFunction(()=>document.getElementById('panelTitle').textContent!=='The things you changed',null,{timeout:5000}).catch(()=>{});
      assert.equal(await p.panelTitle(),'Replace your current story?',`backup at ${story.x},${story.z} is accepted: ${await p.text('#panelContent').catch(()=>'')}`.slice(0,600));
      await p.click(p.page.locator('[data-act^="backup-confirm:"]'));await p.act('close');
      p.pos={x:story.x,z:story.z};await p.page.waitForTimeout(300);
    }
    async function jump(x,z){const s=await p.readSave();await restore({...s,x,z},s.step>14?3:2)}
    const hint=()=>p.text('#panelContent .training-note');
    // Rooms: E at the door goes in; inside, walk to a spot by keyboard; E at the door mat goes back out.
    // The save holds the door outside, so walkTo cannot correct itself in a room. Instead, nudge on in the same
    // direction until the prompt names the spot; the desk, counter or wall stops any overshoot.
    async function approach(x,z,label,key){await p.leg(x,z);for(let i=0;i<12&&await p.prompt()!==label;i++)await p.hold(key,140);assert.equal(await p.prompt(),label,'could not reach '+label);p.pos={x,z}}
    async function goIn(caption){await p.interact();await p.page.waitForFunction(c=>document.getElementById('worldCaption').textContent===c,caption,{timeout:5000});p.pos={x:0,z:2.6}}
    async function goOut(door){await approach(0,3.4,'Back outside','s');await p.interact();await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='Mischiefville · Civic Square',null,{timeout:5000});p.pos={...door}}
    const spoken=re=>p.page.waitForFunction(src=>new RegExp(src).test(document.getElementById('hintLive').textContent),re.source,{timeout:3000});

    await restore(END2,2);
    assert.equal(await p.quest(),'Ride into the evening');
    // ---- Jax opens chapter 3
    await p.interact();
    assert.equal(await p.panelTitle(),'Ninety days to prove it');
    await p.act('chapter-three');
    assert.equal(await p.quest(),'Count the riders with Ari');
    assert.equal(await p.text('#phaseLabel'),'CHAPTER 3 · NINETY DAYS');
    pass('at the end of chapter 2, Jax opens Chapter 3 and the quest moves to Ari’s tally');

    // ---- The honest chart at the ride-share board
    await jump(15.5,5.4);
    assert.equal(await p.prompt(),'Ride-share board');
    await p.interact();
    assert.equal(await p.panelTitle(),'Count the riders honestly');
    assert.equal(await p.page.locator('.chart-pick .mini-chart').count(),3,'each chart choice shows its little chart');
    await p.act('chart:0');assert.match(await hint(),/Start the bars at zero\. Pick another chart\./);await spoken(/Start the bars at zero/);
    assert.match(await p.page.evaluate(()=>document.activeElement.dataset.act||''),/^chart:/,'focus stays on the chart choices');
    await p.act('chart:2');assert.match(await hint(),/Show every week\./);
    await p.shot('01-chart');
    await p.act('chart:1');
    assert.equal(await p.panelTitle(),'Honest numbers are louder');
    await p.act('close');
    assert.equal(await p.quest(),'Tell the town on Radio Mischief');
    pass('a stretched chart and a cherry-picked night are turned back with reasons; the honest chart goes up');

    // ---- Radio Mischief, on the west side
    await jump(-33,-10);
    assert.equal(await p.prompt(),'Radio Mischief');
    await goIn('Radio Mischief · 96.1 FM');
    await p.shot('02a-inside-radio');
    await approach(-.4,-.5,'Microphone','w');
    await p.interact();
    assert.equal(await p.panelTitle(),'Three facts, on the air');
    await p.act('fact:1');assert.match(await hint(),/Say what you counted\./);
    await p.act('fact:3');assert.match(await hint(),/never quite goes away/);await spoken(/never quite goes away/);
    for(const i of [0,2])await p.act('fact:'+i);
    assert.match(await p.text('#panelContent .count-pill'),/2\/3 facts/);
    await p.shot('02-radio');
    await p.act('fact:4');
    assert.equal(await p.panelTitle(),'The phone lines light up');
    await p.act('close');
    await goOut({x:-34.5,z:-10});
    assert.equal(await p.quest(),'Find the money in the public records');
    pass('inside Radio Mischief, by keyboard, the script refuses an exaggeration and a rumor with reasons; three checkable facts go on the air; back out through the door');

    // ---- The records desk at City Hall
    await jump(-7,-29);
    assert.equal(await p.prompt(),'Records desk');
    await p.interact();
    assert.equal(await p.panelTitle(),'Can the town afford it?');
    await p.act('record:1');assert.match(await hint(),/one specific thing/);
    await p.act('record:2');
    assert.equal(await p.panelTitle(),'A line nobody reads');
    await p.act('close');
    assert.equal(await p.quest(),'Gather co-signers at the café');
    pass('the records desk turns back a fishing trip and finds the evening service reserve in the transit budget');

    // ---- The café letter
    await jump(31.5,9);
    assert.equal(await p.prompt(),'Sunny Side Café');
    await goIn('Sunny Side Café · inside');
    await approach(-.8,-.9,'Café counter','w');
    await p.interact();
    assert.equal(await p.panelTitle(),'One letter, many names');
    await p.act('ask:0');assert.match(await hint(),/fight about one person/);
    await p.act('ask:1');
    assert.equal(await p.panelTitle(),'Five names, one ask');
    assert.equal(await p.page.locator('.cosigners li').count(),5);
    await p.act('close');
    await goOut({x:33.5,z:9});
    assert.equal(await p.quest(),'Make the case at the final vote');
    pass('the café letter turns back a personal attack and asks for one fundable thing; five partners sign');

    // ---- The final vote
    await jump(0,-29);
    assert.equal(await p.prompt(),'Council chamber');
    await p.interact();
    assert.equal(await p.panelTitle(),'Ninety days, four minutes');
    await p.act('report:3');assert.match(await hint(),/Start with the people\./);await spoken(/Start with the people/);
    for(const i of [0,1,2,3])await p.act('report:'+i);
    assert.equal(await p.panelTitle(),'The mayor has one more question');
    await p.act('winter:0');assert.match(await hint(),/not an answer/);
    await p.shot('03-final-vote');
    await p.act('winter:1');
    assert.equal(await p.panelTitle(),'Five to nothing');
    await p.act('close');
    assert.equal(await p.quest(),'Celebrate Route 7');
    pass('the report goes in order (the ask cannot come first), the winter question gets a real answer, and the vote is five to nothing');

    // ---- Route 7, the finale
    await jump(8,5.6);
    assert.equal(await p.prompt(),'The Last Bus');
    await p.interact();
    assert.equal(await p.panelTitle(),'Mischiefville keeps moving');
    await p.act('close');
    const seen=await p.drawnText();
    for(const t of ['ROUTE 7 · NIGHTLY','ROUTE 7 WAS MY IDEA!'])assert.ok(seen.has(t),`the town shows "${t}"`);
    await p.shot('04-route-7');
    const ledger=await p.ledgerText();
    assert.match(ledger,/CHAPTER 2 · PUBLIC COMMENT\s*8 \/ 8/);
    assert.match(ledger,/CHAPTER 3 · NINETY DAYS\s*7 \/ 7/);
    assert.match(ledger,/✓ Rode Route 7/);
    assert.equal(await p.page.locator('#goalPointer:not(.hidden)').count(),0,'no pointer once the story is finished');
    pass('Route 7 runs: the timetable and billboard change, the ledger shows Chapter 3 at 7 / 7, and the pointer rests');

    // ---- It survives a reload; a backup made now is format 3 with the same twelve fields
    await p.load();await p.start();
    assert.equal((await p.readSave()).step,21,'reload keeps the finished story');
    await p.openLedger();
    const file=await p.download(()=>p.button('backup-download').click(),path.join(tmp,'download.json'));
    const backup=JSON.parse(file.text);
    assert.equal(backup.format,3);assert.equal(backup.story.step,21);
    assert.deepEqual(Object.keys(backup.story),Object.keys(END2),'same twelve fields');
    await p.act('close');
    p.noErrors('during chapter 3');
    pass('reload keeps the finished story; the downloaded backup is format 3 with the same twelve fields; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close().catch(()=>{});
    server.close();
    try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){} // Windows can hold the closed browser profile for a moment
  }
})().catch(e=>{console.error(e);process.exitCode=1});
