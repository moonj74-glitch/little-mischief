// Real-browser check that the story shows in the town (improvement plan steps 3 and 5).
//
// One profile starts a new story, talks to Jax and walks onto each painted mural stop.
// Another restores the complete backup downloaded during LMI CLOUDv26 (slogan OUR TOWN, OUR RIDE, mint ink,
// safe ending) through the file picker, walks to the bus stop and talks to the neighbors gathered there.
// Nothing here writes save data. Canvas text and its colour are read by recording what the game draws.
//
// Usage: node tests/town-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/town-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','town-journey'));
fs.mkdirSync(out,{recursive:true});
const complete=path.join(root,'test-evidence','LMI-CLOUDv26','downloaded-complete-backup.json');
const story=JSON.parse(fs.readFileSync(complete,'utf8')).story;
const SHADOW='#1e3439',MINT='#b4dac0';
const pass=msg=>console.log('PASS: '+msg);

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profiles=[],open=[];
  async function launch(){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-town-profile-'));profiles.push(dir);const ctx=await openBrowser(dir);open.push(ctx);const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);await p.load();return p}
  async function quit(p){p.noErrors('in a profile');await p.ctx.close();open.splice(open.indexOf(p.ctx),1)}
  const toast=p=>p.page.evaluate(()=>{const t=document.getElementById('toast');return t.classList.contains('show')?t.textContent:''});
  async function talk(p,name){await p.interact();assert.equal(await p.panelTitle(),name);const line=await p.text('.dialogue-line');await p.act('close');return line}

  try{
    // ---------------------------------------------------------------- A new story: the mural in the plaza
    const a=await launch();
    await a.start();
    await a.walkTo(-4,3,'Talk to Jax');await a.interact();await a.act('join');
    assert.equal(await a.quest(),'Investigate the history mural');
    const CARDS=[['1947 · Journey of Reconciliation.',-12.7,7.5],['May 1961 · Freedom Rides begin.',-9,8],['1961 · Nonviolence and change.',-5.5,9]];
    for(const [title,x,z] of CARDS){
      await a.walkToSpot(x,z);
      // The card appears on stepping on; walkToSpot may wait for an autosave, so step off and on again to see it fresh.
      await a.leg(x,z+2.4);await a.page.waitForTimeout(200);await a.leg(x,z);await a.page.waitForTimeout(250);
      const shown=await toast(a);
      assert.ok(shown.startsWith(title),`walking onto the ${title} stop shows its card: "${shown}"`);
    }
    await a.shot('01-mural-stop-card');
    await a.walkTo(-8,6,'Freedom Riders history');await a.interact();
    assert.match(await a.text('#panelContent'),/The same three stops are painted on the plaza\. Walk onto one to read it in town\./);
    await a.click(a.page.locator('#closePanel'));
    await quit(a);
    pass('walking onto each of the three painted mural stops shows that stop’s history card in town');

    // ---------------------------------------------------------------- The finished story: the crowd at the bus stop
    const b=await launch();
    await b.start();
    await b.openLedger();await b.pickFile(()=>b.button('backup-restore').click(),complete);
    await b.click(b.page.locator('[data-act^="backup-confirm:"]'));await b.act('close');
    assert.equal(await b.quest(),'Explore Mischiefville freely');
    b.pos={x:story.x,z:story.z};
    await b.walkToSpot(8,12.5);
    await b.page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
    const seen=await b.drawnText();
    for(const t of ['UNAUTHORIZED FUN!','LAST BUS','CANCELLED','OUR TOWN, OUR RIDE'])assert.ok(seen.has(t),`the bus stop shows "${t}"`);
    assert.deepEqual((await b.drawnColours('OUR TOWN, OUR RIDE')).sort(),[SHADOW,MINT].sort(),'the slogan in town is lettered in the chosen mint ink');
    await b.shot('02-bus-stop-after-the-ending');
    await b.walkToSpot(6.3,8.9);
    assert.equal(await b.prompt(),'Pip','Pip is at the bus stop');
    assert.match(await talk(b,'Pip'),/take the bus to the library/);
    await b.walkToSpot(9.7,9.3);
    assert.equal(await b.prompt(),'Ari','Ari is at the bus stop');
    assert.equal(await talk(b,'Ari'),'“I made a group chat. Don’t look at me.”');
    await b.shot('03-talking-at-the-bus-stop');
    await b.walkToSpot(-1.5,4);await b.walkToSpot(-5,4);
    assert.equal(await b.prompt(),'Talk to Jax');
    // At the end of chapter 1 Jax has news: talking to Jax opens Chapter 2 (closing it changes nothing).
    await b.interact();assert.equal(await b.panelTitle(),'Next stop: City Hall');
    assert.match(await b.text('.dialogue-line'),/public comment is open to anyone/);await b.click(b.page.locator('#closePanel'));
    assert.equal(await b.quest(),'Explore Mischiefville freely');
    await quit(b);
    pass('after the ending the crowd, banner, signs and cancelled timetable are at the bus stop, and Pip, Ari and Jax say their after-the-ending lines');
    pass('zero uncaught page errors in any profile');
  }finally{
    for(const ctx of open)await ctx.close().catch(()=>{});
    server.close();
    for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
