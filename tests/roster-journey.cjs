// Real-browser check of the volunteer roster in The Nest (P2.4 organizing, DRAFT lines), by keyboard and mouse: fill four
// meeting jobs from what each neighbor said, get a reason for a wrong pick; nothing is saved.
//
// Usage: node tests/roster-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/roster-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','roster-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// Chapter 1 over, standing at The Nest's door. Synthetic.
const END2={step:6,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:20,z:-9.6,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-roster-'));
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
    assert.equal(await p.prompt(),'The Nest');
    await p.interact();
    await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='The Nest · crew headquarters',null,{timeout:5000});p.pos={x:0,z:2.6};
    await p.leg(4.1,1.5);for(const [k,n] of [['d',12],['w',40],['s',40]])for(let i=0;i<n&&await p.prompt()!=='Volunteer roster';i++)await p.hold(k,140);
    if(await p.prompt()!=='Volunteer roster')await p.shot('fail-roster');
    assert.equal(await p.prompt(),'Volunteer roster');
    await p.interact();
    assert.equal(await p.panelTitle(),'Who does what?');
    await p.act('helper:3');assert.match(await p.text('#panelContent'),/can’t lift the big chairs/);
    await p.shot('01-reason');
    for(const i of [0,2,1,3])await p.act('helper:'+i);
    assert.equal(await p.panelTitle(),'The roster is up');
    await p.shot('02-roster');
    await p.act('close');
    assert.equal(await p.readRaw(),before,'nothing is saved');
    assert.deepEqual(p.errors,[]);
    pass('the volunteer roster fills four jobs with a reason for a wrong pick; nothing saved; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
