// Real-browser check of Chapter 2 · Public Comment, from Jax's news to the first pilot bus.
//
// Every panel is opened with the E key and answered by clicking its real buttons, including one wrong
// answer in each puzzle to see the hint. Short walks (around the bus stop) use the keyboard.
// shortcut: for the three far stops (The Stacks, the print yard, City Hall) the test restores a backup
// standing there, at the step already reached, instead of walking across town; walking is covered by the
// chapter 1 journeys. Write a route-walker if Chapter 2 ever moves those places.
//
// Usage: node tests/chapter2-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/chapter2-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','chapter2-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// The end of chapter 1 (safe ending, coral poster), as the game saves it.
const END1={step:6,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'NEIGHBORS OVER NONSENSE',palette:'coral',training:3,history:1,crowd:'regroup',x:-4,z:3.5,started:true};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-ch2-'));
  let ctx;
  try{
    ctx=await openBrowser(path.join(tmp,'profile'));
    const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);
    await p.load();await p.start();
    let n=0;
    // Restores a backup of `story` through the real file picker and confirm button.
    async function restore(story,format){
      const file=path.join(tmp,`backup-${n++}.json`);
      fs.writeFileSync(file,JSON.stringify({game:'little-mischief',kind:'story-backup',format,exportedAt:new Date().toISOString(),story}));
      await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file);
      await p.page.waitForFunction(()=>document.getElementById('panelTitle').textContent!=='The things you changed',null,{timeout:5000}).catch(()=>{}); // reading the file is asynchronous
      assert.equal(await p.panelTitle(),'Replace your current story?',`backup at ${story.x},${story.z} is accepted: ${await p.text('#panelContent').catch(()=>'')}`.slice(0,600));
      await p.click(p.page.locator('[data-act^="backup-confirm:"]'));await p.act('close');
      p.pos={x:story.x,z:story.z};await p.page.waitForTimeout(300); // let the town redraw its prompt at the new spot
    }
    // Jumps to a far stop with the progress the player has really made so far.
    async function jump(x,z){const s=await p.readSave();await restore({...s,x,z},s.step>6?2:1)}
    async function hint(){return p.text('#panelContent .training-note')}

    await restore(END1,1);
    assert.equal(await p.quest(),'Explore Mischiefville freely');
    // ---- Jax opens chapter 2
    await p.interact();
    assert.equal(await p.panelTitle(),'Next stop: City Hall');
    await p.act('chapter-two');
    assert.equal(await p.quest(),'Read the new mural at The Stacks');
    assert.equal(await p.text('#phaseLabel'),'CHAPTER 2 · PUBLIC COMMENT','the corner badge names the new chapter');
    pass('at the end of chapter 1, Jax opens Chapter 2 and the quest moves to The Stacks');

    // ---- The Montgomery mural
    await jump(-22,20.8);
    assert.equal(await p.prompt(),'Montgomery boycott mural');
    await p.interact();
    assert.equal(await p.panelTitle(),'A city that kept moving');
    assert.match(await p.text('#panelContent'),/It was not safe\./);
    assert.equal(await p.page.locator('a[href="https://www.nps.gov/articles/montgomery-bus-boycott.htm"]').count(),1,'the NPS source is linked');
    for(const stop of await p.page.locator('.history-stop').all())await p.click(stop);
    assert.match(await p.text('#historyReveal'),/Supreme Court upheld it in November/);
    await p.shot('01-boycott-mural');
    await p.act('boycott-done');
    assert.equal(await p.quest(),'Set up the ride-share board with Ari');
    pass('the boycott mural shows its three stops, the danger note and the NPS source, then advances');

    // ---- Ride-share board, by the bus stop
    await jump(15.5,5.4);
    assert.equal(await p.prompt(),'Ride-share board');
    await p.interact();
    assert.equal(await p.panelTitle(),'Nobody gets stranded');
    await p.act('ride:0:0');
    assert.match(await p.page.evaluate(()=>document.activeElement.dataset.act||''),/^ride:0:/,'after a wrong match, keyboard focus stays on that rider’s choices');
    assert.match(await p.text('#panelContent'),/Em needs a ride to the evening clinic.*Try another driver\./s,'a wrong match explains itself');
    await p.page.waitForFunction(()=>/Try another driver\./.test(document.getElementById('hintLive').textContent),null,{timeout:3000});
    assert.equal(await p.page.locator('#panelContent [role=status]').count(),0,'the reason is spoken once, through the page-wide live region');
    for(const [r,d] of [[0,1],[1,2],[2,0],[3,0]])await p.act(`ride:${r}:${d}`);
    assert.match(await p.text('#panelContent'),/That is our speech\./);
    await p.act('close');
    assert.equal(await p.quest(),'Hear Em’s story');
    pass('the ride board refuses a wrong match with a reason, accepts the right four, and advances');

    // ---- Three neighbor stories: Em and Pip are a short walk away, Ms. Dot is at the print yard
    for(const [x,z,who,i,next] of [[11.8,7.3,'Em',0,'Hear Pip’s story'],[6.2,8.9,'Pip',1,'Hear Ms. Dot’s story']]){
      await p.walkTo(x,z,who);await p.interact();
      assert.equal(await p.panelTitle(),`${who}’s story`);assert.match(await p.text('#panelContent'),new RegExp(who+' says yes'),'the story is shared with permission');await p.act('story:'+i);
      assert.equal(await p.quest(),next);
    }
    await jump(-17,-5.2);
    assert.equal(await p.prompt(),'Ms. Dot');await p.interact();
    assert.equal(await p.panelTitle(),'Ms. Dot’s story');await p.act('story:2');
    assert.equal(await p.quest(),'Speak at the council meeting');
    pass('Em, Pip and Ms. Dot each tell their story in turn');

    // ---- Public comment at City Hall
    await jump(0,-29);
    assert.equal(await p.prompt(),'Council chamber');
    await p.interact();
    assert.equal(await p.panelTitle(),'Three minutes at the microphone');
    // On a phone-size screen the reason for a refused point must scroll into view, not land below the fold.
    await p.page.setViewportSize({width:390,height:844});
    await p.act('point:2');assert.match(await hint(),/Keep it about the bus\. Pick a different point\./);
    {const box=await p.page.locator('#panelContent .training-note').boundingBox();assert.ok(box&&box.y>=0&&box.y+box.height<=844,`the note is on screen at 390×844 (top ${box&&box.y}, bottom ${box&&box.y+box.height})`)}
    await p.page.setViewportSize({width:1280,height:800});
    await p.act('point:4');assert.match(await hint(),/it is not the same/);
    for(const i of [0,1,3])await p.act('point:'+i);
    assert.equal(await p.panelTitle(),'The mayor interrupts (1 of 2)');
    await p.act('reply:1');assert.match(await hint(),/Try a calmer answer\./);
    await p.page.waitForFunction(()=>/Try a calmer answer\./.test(document.getElementById('hintLive').textContent),null,{timeout:3000});
    await p.act('reply:0');
    assert.equal(await p.panelTitle(),'The mayor interrupts (2 of 2)');
    await p.act('reply:0');assert.match(await hint(),/A joke is not a plan\./);
    await p.shot('02-council');
    await p.act('reply:1');
    assert.equal(await p.panelTitle(),'A 90-day pilot bus');
    await p.act('close');
    assert.equal(await p.quest(),'Meet the first pilot bus');
    pass('public comment: two unfair points and two jokes are turned back with reasons; three true points and two calm answers win the pilot vote');

    // ---- The first pilot bus
    await jump(8,5.6);
    assert.equal(await p.prompt(),'The Last Bus');
    await p.interact();
    assert.equal(await p.panelTitle(),'The first pilot bus');
    await p.act('close');
    const seen=await p.drawnText();
    for(const t of ['EVENING BUS','PILOT 7:15','I ♥ BUSES (ALWAYS)!'])assert.ok(seen.has(t),`the town shows "${t}"`);
    await p.shot('03-pilot-bus');
    const ledger=await p.ledgerText();
    assert.match(ledger,/CHAPTER 2 · PUBLIC COMMENT\s*8 \/ 8/);
    assert.match(ledger,/✓ Met the first pilot bus/);
    assert.equal((await p.readSave()).step,14);
    pass('the pilot bus arrives, the town signs change, and the ledger shows Chapter 2 at 8 / 8');

    // ---- It all survives a reload, and a backup made now is format 2 with the same twelve fields
    await p.load();await p.start();
    assert.equal((await p.readSave()).step,14,'reload keeps chapter 2 progress');
    await p.openLedger();
    const file=await p.download(()=>p.button('backup-download').click(),path.join(tmp,'download.json'));
    const backup=JSON.parse(file.text);
    assert.equal(backup.format,2);assert.equal(backup.story.step,14);
    assert.deepEqual(Object.keys(backup.story),Object.keys(END1),'same twelve fields');
    await p.act('close');
    p.noErrors('during chapter 2');
    pass('reload keeps the finished chapter; the downloaded backup is format 2 with the same twelve fields; zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close().catch(()=>{});
    server.close();
    fs.rmSync(tmp,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
