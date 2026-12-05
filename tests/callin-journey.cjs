// Real-browser check of the call-in phones at Radio Mischief (P2.4, DRAFT lines), by keyboard and mouse: after the radio
// segment, check three listener claims against Ari's tally, take a second round, and the story and save do not move.
//
// Usage: node tests/callin-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/callin-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','callin-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// The radio segment has aired; standing at Radio Mischief's door. Synthetic.
const END2={step:17,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:-34.5,z:-10,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-callin-'));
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
    const before=await p.readRaw();
    assert.equal(await p.prompt(),'Radio Mischief');
    await p.interact();
    await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='Radio Mischief · 96.1 FM',null,{timeout:5000});p.pos={x:0,z:2.6};
    await p.leg(4.2,-1.4);for(const [k,n] of [['d',12],['w',40],['s',40]])for(let i=0;i<n&&await p.prompt()!=='Call-in phones';i++)await p.hold(k,140);
    if(await p.prompt()!=='Call-in phones')await p.shot('fail-phones');
    assert.equal(await p.prompt(),'Call-in phones');
    await p.interact();
    assert.equal(await p.panelTitle(),'Caller 1 of 3');
    await p.shot('01-caller');
    await p.act('verdict:no');assert.match(await p.text('#panelContent'),/Not quite/);
    await p.act('verdict:yes');assert.equal(await p.panelTitle(),'Caller 2 of 3');
    await p.act('verdict:no');await p.act('verdict:yes');
    assert.equal(await p.panelTitle(),'Every call checked');
    await p.shot('02-checked');
    await p.act('callin-again');assert.equal(await p.panelTitle(),'Caller 1 of 3');
    await p.click(p.page.locator('#closePanel'));
    assert.equal(await p.readRaw(),before,'nothing is saved');
    assert.deepEqual(p.errors,[]);
    pass('the call-in phones check three claims against the tally, offer another round, and save nothing; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
