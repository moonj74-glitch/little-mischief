// Real-browser check of call-and-response practice at the Chant Forge (P2.4, DRAFT lines), with sound on: build four bars
// from the player's chant, get feedback on a wrong bar, tap through it to hear it, and the chant and save do not move.
//
// Usage: node tests/arrange-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/arrange-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','arrange-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// Chapter 1 over, standing at the Chant Forge. Synthetic.
const END2={step:6,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'OUR TOWN, OUR RIDE',palette:'mint',training:3,history:1,crowd:'care',x:-2,z:16.5,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-arrange-'));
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
    await p.click(p.page.locator('#soundToggle'));
    assert.equal(await p.prompt(),'Chant Forge');
    await p.interact();
    await p.act('arrange');
    assert.equal(await p.panelTitle(),'Call and response');
    await p.act('arr:a0');assert.match(await p.text('#panelContent'),/Start with Jo/);
    for(const b of ['c0','a0','c1','a1'])await p.act('arr:'+b);
    for(let i=0;i<4;i++)await p.act('arr-sing');
    assert.match(await p.text('#panelContent'),/The classic/);
    await p.shot('01-arranged');
    await p.act('close');
    await p.click(p.page.locator('#soundToggle'));
    assert.equal(await p.readRaw(),before,'nothing is saved');
    assert.deepEqual(p.errors,[]);
    pass('call-and-response practice builds four bars with feedback and sings them with sound on; nothing saved; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
