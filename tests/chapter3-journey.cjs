// Real-browser check of Chapter 3 · Ninety Days (DRAFT), from Jax's news to the end of the built steps.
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
    assert.equal(await p.quest(),'Find the money in the public records');
    pass('the radio script refuses an exaggeration and a rumor with reasons, and three checkable facts go on the air');

    const ledger=await p.ledgerText();
    assert.match(ledger,/CHAPTER 2 · PUBLIC COMMENT\s*8 \/ 8/);
    assert.match(ledger,/CHAPTER 3 · NINETY DAYS\s*3 \/ 7/);
    assert.match(ledger,/✓ Told the town on Radio Mischief/);

    // ---- It survives a reload; a backup made now is format 3 with the same twelve fields
    await p.load();await p.start();
    assert.equal((await p.readSave()).step,17,'reload keeps chapter 3 progress');
    await p.openLedger();
    const file=await p.download(()=>p.button('backup-download').click(),path.join(tmp,'download.json'));
    const backup=JSON.parse(file.text);
    assert.equal(backup.format,3);assert.equal(backup.story.step,17);
    assert.deepEqual(Object.keys(backup.story),Object.keys(END2),'same twelve fields');
    await p.act('close');
    p.noErrors('during chapter 3');
    pass('the ledger shows Chapter 3 at 3 / 7; reload keeps it; the downloaded backup is format 3 with the same twelve fields; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close().catch(()=>{});
    server.close();
    try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){} // Windows can hold the closed browser profile for a moment
  }
})().catch(e=>{console.error(e);process.exitCode=1});
