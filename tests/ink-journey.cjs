// Real-browser check that the notice board writing uses the ink the player chose (LMI CLOUDv29).
//
// One story is played with real controls up to the poster chapter and a backup is downloaded there.
// Then, for each of the three existing inks, a brand-new browser profile restores that real downloaded
// file through the file picker, walks to the Poster Press, picks the ink in the poster panel and prints.
// The board is then checked in town, after walking away and back, after a reload, after a full browser
// restart, and after that poster's own backup is restored into yet another fresh profile.
//
// Nothing here writes save data. Colours are read by recording the fill colour the game uses for each
// piece of canvas text; the screenshots are for a person to look at.
//
// Usage: node tests/ink-journey.cjs
//   ARTIFACTS=dir  where screenshots and downloaded backups go (default test-artifacts/ink-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','ink-journey'));
fs.mkdirSync(out,{recursive:true});
// The three inks the poster panel has always offered: value, label, and the colour game.js gives each.
const INKS=[['sunshine','Sunshine yellow','#ffce76'],['mint','Garden mint','#b4dac0'],['coral','Maximum coral','#e78f80']];
const SHADOW='#1e3439',HEADING='#5b6d6b',SLOGAN='NEIGHBORS OVER NONSENSE';
const rgb=hex=>`rgb(${[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')})`;
const pass=msg=>console.log('PASS: '+msg);

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profiles=[],open=[];
  const newProfile=()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-ink-profile-'));profiles.push(dir);return dir};
  async function launch(profile){const ctx=await openBrowser(profile);open.push(ctx);const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);await p.load();return p}
  async function quit(p){p.noErrors('in a profile');await p.ctx.close();open.splice(open.indexOf(p.ctx),1)}
  async function restore(p,file){
    await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file);
    assert.equal(await p.panelTitle(),'Replace your current story?');
    await p.click(p.page.locator('[data-act^="backup-confirm:"]'));
    assert.equal(await p.panelTitle(),'Your story is back');await p.act('close');
  }
  // The writing must be drawn as the usual dark shadow plus the chosen ink, and nothing else.
  async function boardInk(p,words,colour,when,file){
    await p.page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
    await p.zoomIn();
    const used=await p.drawnColours(words);
    await p.shot(file);
    assert.deepEqual(used.sort(),[SHADOW,colour].sort(),`"${words}" on the notice board is written in ${colour} ${when}; the game used ${used.join(' and ')||'nothing'}`);
    assert.deepEqual((await p.drawnColours('COMMUNITY')).sort(),[SHADOW,HEADING].sort(),'the board heading is unchanged');
  }

  try{
    // Play once, with real controls, up to the poster chapter.
    const a=await launch(newProfile());
    await a.start();
    await a.walkTo(-4,3,'Talk to Jax');await a.interact();await a.act('join');
    await a.walkTo(-8,6,'Freedom Riders history');await a.interact();
    for(const i of [0,1,2])await a.click(a.page.locator('.history-stop[data-history]').nth(i));
    await a.click(a.page.getByRole('button',{name:'BRING THE LESSON HOME'}));
    await a.walkTo(15,-7,'Nonviolence Academy');await a.interact();
    await a.act('train:0');await a.act('train:1');await a.act('train:2');await a.act('close');
    await a.walkTo(-2,16,'Chant Forge');await a.interact();
    await a.act('lyric:0');await a.act('lyric:1');for(const beat of [1,2,3,4])await a.act('beat:'+beat);await a.act('close');
    assert.equal(await a.quest(),'Design the bus poster');
    await a.openLedger();
    const start=await a.download(()=>a.button('backup-download').click(),path.join(out,'downloaded-before-poster-backup.json'));
    const startStory=JSON.parse(start.text).story;
    assert.equal(startStory.step,4);assert.equal(startStory.poster,false);
    await a.act('close');await quit(a);
    pass('played to the poster chapter with real controls and downloaded a backup there');

    for(const [ink,label,colour] of INKS){
      const profile=newProfile();
      let p=await launch(profile);
      await p.start();await restore(p,start.path);
      assert.equal(await p.quest(),'Design the bus poster');
      p.pos={x:startStory.x,z:startStory.z};
      await p.walkTo(-16,-6,'Poster Press');await p.interact();
      assert.equal(await p.panelTitle(),'Design a tiny revolution');
      // The existing choice, as the player sees it.
      assert.deepEqual(await p.page.locator('#ink option').evaluateAll(o=>o.map(x=>[x.value,x.textContent])),INKS.map(i=>[i[0],i[1]]),'the poster panel offers the same three inks');
      await p.page.locator('#slogan').selectOption({label:SLOGAN});
      await p.page.locator('#ink').selectOption({label});
      assert.equal(await p.page.locator('#posterPreview').evaluate(el=>getComputedStyle(el).backgroundColor),rgb(colour),'the poster preview shows the chosen ink');
      await p.shot(`ink-${ink}-1-poster-panel`);
      await p.act('print');assert.equal(await p.panelTitle(),'That is some fine ink');await p.act('close');
      const printed=await p.readSave();
      assert.equal(printed.palette,ink);assert.equal(printed.slogan,SLOGAN);assert.equal(Object.keys(printed).length,12);

      await p.walkToSpot(-12,6.5);
      await boardInk(p,SLOGAN,colour,'in town',`ink-${ink}-2-board-in-town`);
      await p.walkToSpot(-2,10);await p.walkToSpot(-12,6.5);
      await boardInk(p,SLOGAN,colour,'after walking away and coming back',`ink-${ink}-3-board-after-return`);
      await p.page.reload({waitUntil:'networkidle'});await p.start();
      await boardInk(p,SLOGAN,colour,'after reload',`ink-${ink}-4-board-after-reload`);
      await quit(p);
      p=await launch(profile);await p.start();
      await boardInk(p,SLOGAN,colour,'after closing and reopening the browser',`ink-${ink}-5-board-after-restart`);
      assert.equal((await p.readSave()).palette,ink);
      await p.openLedger();
      const own=await p.download(()=>p.button('backup-download').click(),path.join(out,`downloaded-${ink}-poster-backup.json`));
      assert.equal(JSON.parse(own.text).story.palette,ink);
      await p.act('close');await quit(p);

      const q=await launch(newProfile());                          // a different, empty browser
      await q.start();await restore(q,own.path);
      await boardInk(q,SLOGAN,colour,'restored from its own downloaded backup',`ink-${ink}-6-board-restored-elsewhere`);
      await quit(q);
      pass(`${label}: chosen in the poster panel, written on the board in ${colour} in town, after returning, after reload, after restart, and after its backup was restored in a fresh profile`);
    }

    // The backup file the browser downloaded during LMI CLOUDv26 was printed in mint.
    const existing=path.join(root,'test-evidence','LMI-CLOUDv26','downloaded-complete-backup.json');
    const story=JSON.parse(fs.readFileSync(existing,'utf8')).story;
    assert.equal(story.palette,'mint');
    const e=await launch(newProfile());
    await e.start();await restore(e,existing);
    await boardInk(e,story.slogan,INKS[1][2],'restored from the LMI CLOUDv26 backup','existing-backup-board');
    await quit(e);
    pass(`the existing LMI CLOUDv26 backup (${story.slogan}, mint) restores with mint writing on the board`);
    pass('zero uncaught page errors in any profile');
  }finally{
    for(const ctx of open)await ctx.close().catch(()=>{});
    server.close();
    for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
