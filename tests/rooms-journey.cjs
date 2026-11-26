// Real-browser check of the Phase 2 interiors and Phase 3 replayable workshops (DRAFT text), by keyboard:
// Ink & Trouble's press room (a reprint), The Stacks' reading room (both binders), The Nest (a practice run and the
// planning wall) and City Hall's council offices (agenda, mayor's desk, the clerk), then waters a planter outdoors and reads the draft 504 Sit-in binder.
// None of it moves the story.
//
// Like tests/chapter3-journey.cjs, it restores a backup standing at each door instead of walking across town.
//
// Usage: node tests/rooms-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/rooms-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','rooms-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// Mid chapter 2 (Montgomery reached), synthetic.
const MID2={step:10,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'EVEN THE BUS NEEDS A BREAK',palette:'sunshine',training:3,history:1,crowd:'regroup',x:-12.6,z:-7.4,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-rooms-'));
  let ctx;
  try{
    ctx=await openBrowser(path.join(tmp,'profile'));
    const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);
    await p.load();await p.start();
    let n=0;
    async function restore(story){
      const file=path.join(tmp,`backup-${n++}.json`);
      fs.writeFileSync(file,JSON.stringify({game:'little-mischief',kind:'story-backup',format:2,exportedAt:new Date().toISOString(),story}));
      await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file);
      await p.page.waitForFunction(()=>document.getElementById('panelTitle').textContent!=='The things you changed',null,{timeout:5000}).catch(()=>{});
      assert.equal(await p.panelTitle(),'Replace your current story?');
      await p.click(p.page.locator('[data-act^="backup-confirm:"]'));await p.act('close');
      p.pos={x:story.x,z:story.z};await p.page.waitForTimeout(300);
    }
    async function jump(x,z){await restore({...(await p.readSave()),x,z})}
    // As in chapter3-journey, the save holds the door outside, so nudge on until the prompt names the spot.
    // Every spot here is against a wall or furniture, so if the straight nudge misses, sweep along it
    // one way and then the other, far enough to cross the room (it stops as soon as the prompt appears).
    async function approach(x,z,label,key){await p.leg(x,z);for(const [k,n] of [[key,12],...[...('ws'.includes(key)?'ad':'ws')].map(k=>[k,40])])for(let i=0;i<n&&await p.prompt()!==label;i++)await p.hold(k,140);if(await p.prompt()!==label)await p.shot('fail-'+label.replace(/\W+/g,'-'));assert.equal(await p.prompt(),label,'could not reach '+label);p.pos={x,z}}
    async function goIn(caption){await p.interact();await p.page.waitForFunction(c=>document.getElementById('worldCaption').textContent===c,caption,{timeout:5000});p.pos={x:0,z:2.6}}
    async function goOut(door){await approach(0,3.4,'Back outside','s');await p.interact();await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='Mischiefville · Civic Square',null,{timeout:5000});p.pos={...door}}
    const line=()=>p.text('#panelContent .dialogue-line');

    await restore(MID2);
    // ---- Ink & Trouble's press room: reprint in a new slogan and ink
    assert.equal(await p.prompt(),'Ink & Trouble');
    await goIn('Ink & Trouble · the press room');
    await p.shot('01-press-room');
    await approach(-2.8,-.6,'The big press','w');
    await p.interact();
    assert.equal(await p.panelTitle(),'Print a fresh run');
    await p.page.selectOption('#slogan','2');await p.page.selectOption('#ink','coral');
    await p.act('reprint');
    assert.equal(await p.panelTitle(),'A fresh run');
    await p.act('close');
    const s1=await p.readSave();
    assert.equal(s1.slogan,'NEIGHBORS OVER NONSENSE');assert.equal(s1.palette,'coral');assert.equal(s1.step,10);
    await goOut({x:-12.6,z:-8.8});
    pass('inside Ink & Trouble, by keyboard, the press reprints the poster in a new slogan and ink without moving the story');

    // ---- The Stacks' reading room
    await jump(-17,21.8);
    assert.equal(await p.prompt(),'The Stacks');
    await goIn('The Stacks · reading room');
    await approach(-3.4,-1.4,'History shelf','w');
    await p.interact();
    assert.equal(await p.panelTitle(),'The history shelf');
    assert.equal(await p.button('read:mgm').count(),1,'Montgomery is on the shelf once reached');
    await p.shot('02-reading-room');
    await p.act('read:mgm');
    assert.equal(await p.panelTitle(),'A city that kept moving');
    for(const i of [0,1,2])await p.click(p.page.locator(`[data-history="${i}"]`));
    await p.act('boycott-done');
    if(await p.panelOpen())await p.act('close');
    await goOut({x:-17,z:23.2});
    assert.equal((await p.readSave()).step,10);
    pass('in The Stacks, the history shelf re-reads the Montgomery mural without moving the story');

    // ---- The Nest: a practice run, then the planning wall
    await jump(20,-8.2);
    assert.equal(await p.prompt(),'The Nest');
    await goIn('The Nest · crew headquarters');
    await approach(1.2,.9,'Practice mats','w');
    await p.interact();
    assert.equal(await p.panelTitle(),'Rehearsal 1 of 3');
    for(const i of [0,1,2])await p.act('train:'+i);
    assert.equal(await p.panelTitle(),'Keep your crew safe');
    await p.act('close');
    await approach(-3,-2,'Planning wall','a');
    await p.interact();
    assert.equal(await p.panelTitle(),'The things you changed');
    await p.shot('03-nest-wall');
    await p.act('close');
    await goOut({x:20,z:-9.6});
    assert.equal((await p.readSave()).step,10);
    pass('in The Nest, the practice mats replay the rehearsal and the planning wall opens the ledger');

    // ---- City Hall's council offices
    await jump(7.5,-30);
    assert.equal(await p.prompt(),'City Hall offices');
    await goIn('City Hall · council offices');
    await approach(-.2,-1.4,'Council agenda','w');
    await p.interact();
    assert.match(await line(),/public comment on the evening bus/);
    await p.shot('04-city-hall');
    await p.act('close');
    await approach(3,-.4,'The mayor’s desk','w');
    await p.interact();
    assert.match(await line(),/wonderful tradition that I am reviewing/);
    await p.act('close');
    await goOut({x:7.5,z:-31.4});
    assert.equal((await p.readSave()).step,10);
    pass('City Hall’s agenda and the mayor’s desk read the story so far, and back out');

    // ---- A side activity outdoors: water a planter, twice
    await jump(-25,5.2);
    assert.equal(await p.prompt(),'Planter');
    await p.interact();
    assert.equal(await p.text('#toast'),'Watered. 1 of 8 planters on the square.');
    await p.interact();
    assert.match(await p.text('#toast'),/Already watered/);
    assert.equal(await p.panelOpen(),false);

    // ---- A history portal (draft): the 504 Sit-in binder, once Chapter 2 is over
    await restore({...(await p.readSave()),step:14,x:-17,z:21.8});
    await goIn('The Stacks · reading room');
    await approach(-3.4,-1.4,'History shelf','w');
    await p.interact();
    await p.act('read:504');
    assert.equal(await p.panelTitle(),'Nobody leaves until it is signed');
    for(const i of [0,1,2])await p.click(p.page.locator(`[data-history="${i}"]`));
    assert.match(await p.text('#historyReveal'),/more than three weeks/);
    await p.shot('05-504-binder');
    await p.act('portal-done');
    assert.equal((await p.readSave()).step,14);
    await p.interact();await p.act('read:delano');
    assert.equal(await p.panelTitle(),'Workers united');
    for(const i of [0,1,2])await p.click(p.page.locator(`[data-history="${i}"]`));
    assert.match(await p.text('#historyReveal'),/300 miles/);
    await p.shot('06-delano-binder');
    await p.act('portal-done');
    assert.equal((await p.readSave()).step,14);
    pass('the 504 Sit-in and Delano grape strike binders (drafts) read all three stops in The Stacks without moving the story');
    p.noErrors('in the rooms');
    pass('a planter on the square is watered by keyboard, and not twice; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close().catch(()=>{});
    server.close();
    try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){} // Windows can hold the closed browser profile for a moment
  }
})().catch(e=>{console.error(e);process.exitCode=1});
