// Real-browser check of Hillside (P2.1, DRAFT lines), by keyboard: after the Chapter 3 finale, ride Route 7 from the
// bus stop to Hillside, talk to the owl, ride back, and the story is where it was. A reload starts on the square.
//
// Usage: node tests/hillside-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/hillside-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','hillside-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// Chapter 3 finished: Route 7 runs, standing at its stop. Synthetic.
const END2={step:21,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:11,z:1.6,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-hillside-'));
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
    const before=await p.readSave();assert.equal(before.step,21);
    await p.leg(11,2.4);
    assert.equal(await p.prompt(),'Route 7 to Hillside');
    await p.interact();
    await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='Hillside · end of Route 7',null,{timeout:5000});p.pos={x:0,z:5.6};
    await p.shot('01-hillside');
    // As in rooms-journey: the save holds the stop on the square, so nudge, then sweep, until the prompt names the spot.
    await p.leg(7.5,3.2);for(const [k,n] of [['w',12],['a',40],['d',40]])for(let i=0;i<n&&await p.prompt()!=='The owl';i++)await p.hold(k,140);
    if(await p.prompt()!=='The owl')await p.shot('fail-owl');
    assert.equal(await p.prompt(),'The owl');
    await p.interact();assert.match(await p.text('#panelContent .dialogue-line'),/does not approve/);
    await p.shot('02-owl');await p.act('close');
    pass('Route 7 rides to a walkable Hillside, and the owl has opinions');
    await p.leg(0,6.4);for(const [k,n] of [['s',12],['a',40],['d',40]])for(let i=0;i<n&&await p.prompt()!=='Route 7 back to the square';i++)await p.hold(k,140);
    assert.equal(await p.prompt(),'Route 7 back to the square');
    await p.interact();
    await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='Mischiefville · Civic Square',null,{timeout:5000});
    const after=await p.readSave();
    for(const k of Object.keys(before))if(k!=='x'&&k!=='z')assert.deepEqual(after[k],before[k],k);
    assert.deepEqual([after.x,after.z],[11,1.6]);
    await p.load();
    assert.equal(await p.text('#worldCaption'),'Mischiefville · Civic Square');
    assert.equal((await p.readSave()).step,21);
    assert.deepEqual(p.errors,[]);
    pass('Route 7 brings the player back to the square with the story untouched, a reload starts there, and there are zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
