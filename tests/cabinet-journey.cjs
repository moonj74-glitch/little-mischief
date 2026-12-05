// Real-browser check of the records cabinet in City Hall's offices (P2.4 public records, DRAFT lines), by keyboard and mouse:
// four questions, a reason for a wrong record, the right record for each; nothing is saved.
//
// Usage: node tests/cabinet-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/cabinet-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','cabinet-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// The records desk scene is done; standing at City Hall's side door. Synthetic.
const END2={step:18,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:7.5,z:-31.4,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-cabinet-'));
  let ctx;
  try{
    ctx=await openBrowser(path.join(tmp,'profile'));
    const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);
    await p.load();await p.start();
    const file=path.join(tmp,'backup.json');
    fs.writeFileSync(file,JSON.stringify({game:'little-mischief',kind:'story-backup',format:3,exportedAt:new Date().toISOString(),story:END2}));
    await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file);
    await p.page.waitForFunction(()=>document.getElementById('panelTitle').textContent==='Replace your current story?',null,{timeout:5000});
    await p.click(p.page.locator('[data-act^="backup-confirm:"]'));await p.act('close');p.pos={x:END2.x,z:END2.z};
    const before=await p.readRaw();
    assert.equal(await p.prompt(),'City Hall offices');
    await p.interact();
    await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='City Hall · council offices',null,{timeout:5000});p.pos={x:0,z:2.6};
    await p.leg(-4.2,-2.2);for(const [k,n] of [['a',12],['w',40],['s',40]])for(let i=0;i<n&&await p.prompt()!=='Records cabinet';i++)await p.hold(k,140);
    if(await p.prompt()!=='Records cabinet')await p.shot('fail-cabinet');
    assert.equal(await p.prompt(),'Records cabinet');
    await p.interact();
    assert.equal(await p.panelTitle(),'Question 1 of 4');
    await p.act('cabinet:2');assert.match(await p.text('#panelContent'),/Thousands of pages/);
    await p.shot('01-reason');
    for(const i of [0,1,2,0])await p.act('cabinet:'+i);
    assert.equal(await p.panelTitle(),'Four questions, four records');
    await p.act('close');
    assert.equal(await p.readRaw(),before,'nothing is saved');
    assert.deepEqual(p.errors,[]);
    pass('the records cabinet asks four questions with a reason for a wrong record; nothing saved; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
