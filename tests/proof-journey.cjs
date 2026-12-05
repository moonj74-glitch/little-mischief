// Real-browser check of the proof table in the press room (P2.4 printmaking, DRAFT lines), by keyboard and mouse: lay out
// a meeting flyer, get a reason for a weak choice, see the proof in the poster's own slogan and ink; nothing is saved.
//
// Usage: node tests/proof-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/proof-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','proof-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// Chapter 1 over, standing at Ink & Trouble's door. Synthetic.
const END2={step:6,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:-12.6,z:-8.8,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-proof-'));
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
    assert.equal(await p.prompt(),'Ink & Trouble');
    await p.interact();
    await p.page.waitForFunction(()=>document.getElementById('worldCaption').textContent==='Ink & Trouble · the press room',null,{timeout:5000});p.pos={x:0,z:2.6};
    await p.leg(3.6,-.3);for(const [k,n] of [['d',12],['w',40],['s',40]])for(let i=0;i<n&&await p.prompt()!=='Proof table';i++)await p.hold(k,140);
    if(await p.prompt()!=='Proof table')await p.shot('fail-proofs');
    assert.equal(await p.prompt(),'Proof table');
    await p.interact();
    assert.equal(await p.panelTitle(),'Lay out a meeting flyer');
    await p.act('flyer:2');assert.match(await p.text('#panelContent'),/Nobody crosses the street/);
    for(const i of [1,2,0])await p.act('flyer:'+i);
    assert.equal(await p.panelTitle(),'A clean proof');
    assert.match(await p.text('#panelContent'),/OUR TOWN, OUR RIDE/);
    await p.shot('01-proof');
    await p.act('close');
    assert.equal(await p.readRaw(),before,'nothing is saved');
    assert.deepEqual(p.errors,[]);
    pass('the proof table lays out a flyer with a reason for a weak choice and proofs it in the poster’s slogan; nothing saved; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
