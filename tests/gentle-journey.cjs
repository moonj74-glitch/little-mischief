// Real-browser check of the gentler presentation setting (P2.6, DRAFT wording), by keyboard and mouse:
// the switch in the controls panel, the heads-up before a real-history binder, the binder itself afterwards,
// the town music with the crowd part playing, and that the setting survives a reload without touching the save.
//
// Usage: node tests/gentle-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/gentle-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','gentle-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// Chapter 2 just finished, standing at The Stacks' door. Synthetic.
const END2={step:14,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:-17,z:21.8,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-gentle-'));
  let ctx;
  try{
    ctx=await openBrowser(path.join(tmp,'profile'));
    const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);
    await p.load();await p.start();
    const file=path.join(tmp,'backup.json');
    fs.writeFileSync(file,JSON.stringify({game:'little-mischief',kind:'story-backup',format:2,exportedAt:new Date().toISOString(),story:END2}));
    await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file);
    await p.page.waitForFunction(()=>document.getElementById('panelTitle').textContent==='Replace your current story?',null,{timeout:5000});
    await p.click(p.page.locator('[data-act^="backup-confirm:"]'));await p.act('close');p.pos={x:END2.x,z:END2.z};
    const saveBefore=await p.readRaw();

    // ---- the switch
    await p.click(p.page.locator('#helpButton'));
    assert.match(await p.text('#panelContent'),/Gentler presentation: off/);
    await p.act('gentle');
    assert.match(await p.text('#panelContent'),/Gentler presentation: on/);
    assert.ok(await p.page.evaluate(()=>document.body.classList.contains('gentle')));
    assert.equal(await p.page.evaluate(()=>localStorage.getItem('little-mischief-gentle')),'on');
    await p.shot('01-switch-on');
    await p.act('close');
    assert.equal(await p.readRaw(),saveBefore,'the setting is not part of the save');
    pass('the controls panel turns gentler presentation on, and the save is untouched');

    // ---- the music, with the crowd part, plays without errors
    await p.click(p.page.locator('#soundToggle'));await p.page.waitForTimeout(2500);
    assert.deepEqual(p.errors,[],'no page errors with the town music playing');
    await p.click(p.page.locator('#soundToggle'));
    pass('the town music plays in gentler presentation without page errors');

    // ---- the heads-up, then the binder
    assert.equal(await p.prompt(),'The Stacks');
    await p.interact();await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='The Stacks · reading room',null,{timeout:5000});p.pos={x:0,z:2.6};
    await p.leg(-3.4,-1.4);for(const [k,n] of [['w',12],['a',40],['d',40]])for(let i=0;i<n&&await p.prompt()!=='History shelf';i++)await p.hold(k,140);
    if(await p.prompt()!=='History shelf')await p.shot('fail-shelf');
    assert.equal(await p.prompt(),'History shelf');
    await p.interact();await p.act('read:alca');
    assert.equal(await p.panelTitle(),'Real history ahead');
    await p.shot('02-heads-up');
    await p.act('mural-go');
    assert.equal(await p.panelTitle(),'We hold the Rock');
    assert.match(await p.text('#panelContent'),/not all of it was peaceful/);
    for(let i=0;i<3;i++)await p.click(p.page.locator(`[data-history="${i}"]`));
    await p.act('portal-done');
    assert.equal((await p.readSave()).step,14);
    pass('a real-history binder opens with a heads-up, then the binder itself, and the story does not move');

    // ---- it survives a reload
    await p.load();
    assert.ok(await p.page.evaluate(()=>document.body.classList.contains('gentle')),'still on after a reload');
    assert.deepEqual(p.errors,[]);
    pass('the setting survives a reload; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
