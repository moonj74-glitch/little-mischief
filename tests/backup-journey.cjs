// Real-browser backup and restore journey (added by the LMI CLOUDv26 milestone).
//
// A story is played with real controls, a backup is DOWNLOADED through the Town Ledger, and that
// actual downloaded file is restored through the browser's own file picker in a separate, brand-new
// browser profile. The restored story is then compared after a reload and after a full browser restart.
//
// What is real here: walking, interacting, every click, tap and key press, the downloaded files and
// the file picker. No save data is written by the test.
// What is a FIXTURE here, and labelled as such below: the deliberately bad files, the raw older-build
// save file, and one forced storage write failure.
//
// Usage: node tests/backup-journey.cjs
//   ARTIFACTS=dir  where screenshots and the downloaded backups go (default test-artifacts/backup-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','backup-journey'));
fs.mkdirSync(out,{recursive:true});
const FIELDS=['step','poster','rally','chant','slogan','palette','training','history','crowd','x','z','started'];
const SLOGAN='OUR TOWN, OUR RIDE',INK='mint',CHANT='A bus for everybody! / No more last-bus blues!';
const sha256=text=>crypto.createHash('sha256').update(text).digest('hex');
const pass=msg=>console.log('PASS: '+msg);
const summary={};

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profiles=[],open=[];
  const newProfile=()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-backup-profile-'));profiles.push(dir);return dir};
  async function launch(profile,options){const ctx=await openBrowser(profile,options);open.push(ctx);const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);await p.load();return p}
  async function quit(p){await p.ctx.close();open.splice(open.indexOf(p.ctx),1)}
  const fixture=(name,text)=>{const file=path.join(out,name);fs.writeFileSync(file,text);return file};
  const sameStory=(actual,expected,label)=>{for(const k of FIELDS)assert.deepEqual(actual[k],expected[k],`${label}: ${k} differs`);assert.deepEqual(Object.keys(actual),FIELDS,label+': unexpected fields')};
  const backupOf=file=>{const data=JSON.parse(file.text);assert.equal(data.game,'little-mischief');assert.equal(data.kind,'story-backup');assert.equal(data.format,1);assert.ok(Number.isFinite(Date.parse(data.exportedAt)));return data.story};
  async function boardShows(p,slogan,when,file){
    await p.page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
    const drawn=await p.drawnText();await p.shot(file);
    assert.ok(drawn.has(slogan),`Notice board shows "${slogan}" ${when}`);
    assert.equal(drawn.has('NOTICE BOARD'),false);
  }
  // The mayor's billboard is drawn differently once the rally has happened, so it shows the town's state.
  async function townAfterRally(p,when){const drawn=await p.drawnText();assert.ok(drawn.has('UNAUTHORIZED FUN!')&&!drawn.has('ORDER IS GREAT!'),'the town is drawn in its after-rally state '+when)}
  // Ledger -> RESTORE BACKUP -> the browser's file picker -> the preview panel.
  async function chooseInLedger(p,file){await p.openLedger();await p.pickFile(()=>p.button('backup-restore').click(),file)}
  async function restoreByClick(p,file){
    await chooseInLedger(p,file);
    assert.equal(await p.panelTitle(),'Replace your current story?');
    await p.click(p.page.locator('[data-act^="backup-confirm:"]'));
    assert.equal(await p.panelTitle(),'Your story is back');
  }

  try{
    // ---------------------------------------------------------------- Profile A: play the story
    const a=await launch(newProfile());
    assert.equal((await a.readSave()).step,0);
    await a.start();
    await a.walkTo(-4,3,'Talk to Jax');await a.interact();await a.act('join');
    await a.walkTo(-8,6,'Freedom Riders history');await a.interact();
    for(const i of [0,1,2])await a.click(a.page.locator('.history-stop[data-history]').nth(i));
    await a.click(a.page.getByRole('button',{name:'BRING THE LESSON HOME'}));
    await a.walkTo(15,-7,'Nonviolence Academy');await a.interact();
    await a.act('train:0');await a.act('train:1');await a.act('train:2');await a.act('close');
    assert.equal(await a.quest(),'Make a chant with Jo');

    // A backup taken part-way through the story, with the mouse.
    await a.openLedger();
    const partial=await a.download(()=>a.button('backup-download').click(),path.join(out,'downloaded-partial-backup.json'));
    assert.match(partial.name,/^little-mischief-backup-\d{4}-\d{2}-\d{2}\.json$/);
    assert.match(await a.text('#panelStatus'),/^Backup file created: little-mischief-backup-/);
    const partialStory=backupOf(partial);
    assert.equal(partialStory.step,3);assert.equal(partialStory.training,3);assert.equal(partialStory.history,1);
    await a.act('close');
    pass('played to the chant chapter with real controls and downloaded a part-way backup from the Town Ledger');

    await a.walkTo(-2,16,'Chant Forge');await a.interact();
    await a.act('lyric:0');await a.act('lyric:1');for(const beat of [1,2,3,4])await a.act('beat:'+beat);await a.act('close');
    await a.walkTo(-16,-6,'Poster Press');await a.interact();
    await a.page.locator('#slogan').selectOption({label:SLOGAN});await a.page.locator('#ink').selectOption(INK);
    await a.act('print');await a.act('close');
    await a.walkTo(8,5,'The Last Bus');await a.interact();await a.act('finale:care');
    assert.equal(await a.panelTitle(),'The bus route has a future');
    await a.act('close');
    assert.equal(await a.quest(),'Explore Mischiefville freely');
    await a.walkToSpot(-12,6.5);                                  // facing the notice board

    // Step away without giving the autosave time to run, then download with the KEYBOARD only.
    // The backup must carry where the player is standing now, not where the last autosave left them.
    let stale,done;
    for(let attempt=0;attempt<2&&!done;attempt++){
      stale=await a.readSave();
      await a.hold('s',180);
      await a.page.locator('#journalButton').focus();await a.page.keyboard.press('Enter');await a.page.waitForTimeout(150);
      const stored=await a.readSave();
      if(stored.x===stale.x&&stored.z===stale.z){
        await a.tabTo('[data-act="backup-download"]');
        done=await a.download(()=>a.page.keyboard.press('Enter'),path.join(out,'downloaded-complete-backup.json'));
      }else await a.act('close');                                 // an autosave happened to land in between; go again
    }
    assert.ok(done,'could not download before an autosave');
    const story=backupOf(done);
    const moved=Math.hypot(story.x-stale.x,story.z-stale.z);
    assert.ok(moved>1,`backup position should be the live one (moved ${moved.toFixed(2)} units since the stored save)`);
    assert.equal(await a.readRaw(),JSON.stringify(stale),'downloading does not change the stored save');
    assert.equal(story.step,6);assert.equal(story.rally,true);assert.equal(story.poster,true);assert.equal(story.crowd,'care');
    assert.equal(story.slogan,SLOGAN);assert.equal(story.palette,INK);assert.equal(story.chant,CHANT);assert.equal(story.training,3);assert.equal(story.history,1);
    await a.act('close');
    await a.page.waitForTimeout(8600);                            // the game's own autosave now catches up
    sameStory(await a.readSave(),story,'profile A autosave after the download');
    const ledgerA=await a.ledgerText();
    assert.equal((ledgerA.match(/✓/g)||[]).length,6);assert.ok(ledgerA.includes(SLOGAN)&&ledgerA.includes(CHANT));
    await a.zoomIn();await boardShows(a,SLOGAN,'in the original browser','01-original-browser-town');
    await townAfterRally(a,'in the original browser');
    a.noErrors('in profile A');
    summary.completeBackup={file:path.basename(done.path),downloadName:done.name,bytes:Buffer.byteLength(done.text),sha256:sha256(done.text),content:JSON.parse(done.text)};
    summary.partialBackup={file:path.basename(partial.path),downloadName:partial.name,bytes:Buffer.byteLength(partial.text),sha256:sha256(partial.text),content:JSON.parse(partial.text)};
    summary.livePosition={storedBeforeDownload:{x:stale.x,z:stale.z},inBackup:{x:story.x,z:story.z},unitsApart:moved};
    await quit(a);
    pass(`finished the story (slogan "${SLOGAN}", ${INK} ink, chant, safe ending) and downloaded the complete backup using only the keyboard`);
    pass(`the backup holds the live position, ${moved.toFixed(2)} units from the last autosave, and every durable field`);

    // ---------------------------------------------------------------- Profile B: restore in a brand-new browser
    const profileB=newProfile();
    let b=await launch(profileB);
    assert.deepEqual(await b.readSave(),{step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:false},'profile B starts empty');
    await b.start();
    assert.equal(await b.quest(),'Meet Jax at the square');
    const before=await b.drawnText();
    assert.ok(before.has('ORDER IS GREAT!')&&before.has('NOTICE BOARD')&&!before.has('UNAUTHORIZED FUN!'),'the fresh town is drawn in its starting state');
    const emptyRaw=await b.readRaw();
    // Keyboard only: open the ledger, reach RESTORE BACKUP, pick the downloaded file, confirm.
    await b.page.locator('#journalButton').focus();await b.page.keyboard.press('Enter');await b.page.waitForTimeout(150);
    await b.tabTo('[data-act="backup-restore"]');
    const chooser=await b.pickFile(()=>b.page.keyboard.press('Enter'),done.path);
    assert.equal(chooser.isMultiple(),false);
    assert.equal(await b.panelTitle(),'Replace your current story?');
    assert.equal(await b.text('#backupChapter'),'6 / 6');assert.equal(await b.text('#currentChapter'),'1 / 6');
    const preview=await b.text('#panelContent');
    assert.ok(preview.includes(SLOGAN)&&preview.includes(CHANT)&&preview.includes('Explore Mischiefville freely'));
    assert.equal(await b.readRaw(),emptyRaw,'previewing changes nothing');
    await b.shot('02-fresh-browser-restore-preview');
    await b.tabTo('[data-act^="backup-confirm:"]');await b.page.keyboard.press('Enter');await b.page.waitForTimeout(200);
    assert.equal(await b.panelTitle(),'Your story is back');
    await b.shot('03-fresh-browser-restored');
    sameStory(await b.readSave(),story,'profile B right after restore');
    await b.act('close');
    async function restoredStory(when,file){
      assert.equal(await b.quest(),'Explore Mischiefville freely','quest '+when);
      sameStory(await b.readSave(),story,'profile B '+when);
      assert.equal(await b.ledgerText(),ledgerA,'Town Ledger matches the original browser '+when);
      await b.zoomIn();await boardShows(b,SLOGAN,when,file);
      await townAfterRally(b,when);
    }
    await restoredStory('after restoring the downloaded file','04-fresh-browser-town');
    pass('a brand-new browser profile restored the actual downloaded file through the file picker, using only the keyboard');
    pass('restored story matches the original: all 12 saved fields, position, quest, Town Ledger and the poster on the notice board');

    await b.page.reload({waitUntil:'networkidle'});
    assert.equal(await b.quest(),'Explore Mischiefville freely');
    await b.start();await restoredStory('after reload','05-fresh-browser-after-reload');
    pass('reload keeps the restored story');
    await quit(b);
    b=await launch(profileB);
    assert.equal(await b.quest(),'Explore Mischiefville freely');
    await b.start();await restoredStory('after closing and reopening the browser','06-fresh-browser-after-restart');
    b.pos={x:story.x,z:story.z};await b.walkToSpot(-8,9);
    const walked=await b.readSave();
    assert.ok(Math.hypot(walked.x-story.x,walked.z-story.z)>2,'play continues and saves after the restore');
    b.noErrors('in profile B');await quit(b);
    pass('closing and reopening the browser keeps the restored story, and play carries on from it');

    // ---------------------------------------------------------------- Profile C: a part-way story resumes its next task
    const c=await launch(newProfile());
    await c.start();
    await restoreByClick(c,partial.path);
    sameStory(await c.readSave(),partialStory,'profile C after restoring the part-way backup');
    await c.act('close');
    assert.equal(await c.quest(),'Make a chant with Jo');
    c.pos={x:partialStory.x,z:partialStory.z};
    await c.walkTo(-2,16,'Chant Forge');await c.interact();
    assert.equal(await c.panelTitle(),'Make some useful noise','the next task opens from the restored position');
    await c.act('lyric:2');await c.act('lyric:0');for(const beat of [1,2,3,4])await c.act('beat:'+beat);await c.act('close');
    assert.equal(await c.quest(),'Design the bus poster');
    const progress=await c.readSave();
    assert.equal(progress.step,4);assert.equal(progress.chant,'Keep the wheels of justice rolling! / Keep our neighbors moving!');
    pass('a part-way backup restored in a fresh profile resumes at the chant, which was then completed with real controls');

    // ---------------------------------------------------------------- Things that must not destroy a story (profile C has progress)
    const safeRaw=await c.readRaw();
    const stillSafe=async label=>{assert.equal(await c.readRaw(),safeRaw,label+': stored story changed');assert.equal(await c.quest(),'Design the bus poster',label)};
    await c.openLedger();await c.pickFile(()=>c.button('backup-restore').click(),null); // picker opened, nothing chosen
    assert.equal(await c.panelTitle(),'The things you changed');await stillSafe('file picker left empty');await c.act('close');
    const BAD=[ // FIXTURES: deliberately bad files
      ['bad-malformed.json','{"game":"little-mischief",'],
      ['bad-wrong-game.json',JSON.stringify({game:'another-game',kind:'story-backup',format:1,story})],
      ['bad-future-version.json',JSON.stringify({game:'little-mischief',kind:'story-backup',format:4,story})], // one past the newest format
      ['bad-invalid-type.json',JSON.stringify({game:'little-mischief',kind:'story-backup',format:1,story:{...story,step:'6'}})],
      ['bad-out-of-range.json',JSON.stringify({game:'little-mischief',kind:'story-backup',format:1,story:{...story,x:16,z:-16}})],
      ['bad-unsafe-property.json','{"game":"little-mischief","kind":"story-backup","format":1,"story":{"__proto__":{"polluted":true},"step":6}}'],
      ['bad-oversize.json',JSON.stringify({game:'little-mischief',kind:'story-backup',format:1,padding:'x'.repeat(70000),story})],
      ['bad-not-a-backup.txt','hello, this is not a backup']
    ];
    for(const [name,text] of BAD){
      await chooseInLedger(c,fixture(name,text));
      await c.page.waitForFunction(()=>document.getElementById('panelTitle').textContent!=='The things you changed',null,{timeout:5000}).catch(()=>{}); // reading the file is asynchronous
      assert.equal(await c.panelTitle(),'That file can’t be restored',name);
      assert.equal(await c.page.locator('[data-act^="backup-confirm:"]').count(),0);
      await stillSafe(name);await c.act('journal');await c.act('close');
    }
    await c.shot('07-bad-file-refused');
    pass(`${BAD.length} bad files (fixtures) were refused in the browser and the story in progress was untouched`);

    await chooseInLedger(c,done.path);
    assert.equal(await c.panelTitle(),'Replace your current story?');
    await c.act('journal');await stillSafe('KEEP MY CURRENT STORY');await c.act('close');
    await chooseInLedger(c,done.path);await c.click(c.page.locator('#closePanel'));await stillSafe('preview closed with ×');
    pass('cancelling at the confirmation keeps the current story');

    await chooseInLedger(c,done.path);
    assert.equal(await c.text('#backupChapter'),'6 / 6');
    await c.pickFile(()=>c.button('backup-restore').click(),partial.path); // CHOOSE A DIFFERENT FILE
    assert.equal(await c.text('#backupChapter'),'4 / 6','the preview follows the newly chosen file');
    await c.click(c.page.locator('[data-act^="backup-confirm:"]'));
    sameStory(await c.readSave(),partialStory,'changed file');
    await c.act('close');assert.equal(await c.quest(),'Make a chant with Jo');
    pass('choosing a different file replaces the preview, and the confirmation restores the newly chosen file');

    for(const [file,expected,quest] of [[done,story,'Explore Mischiefville freely'],[partial,partialStory,'Make a chant with Jo'],[done,story,'Explore Mischiefville freely']]){
      await restoreByClick(c,file.path);sameStory(await c.readSave(),expected,'repeated import');await c.act('close');assert.equal(await c.quest(),quest);
    }
    pass('three imports in a row each replaced the story cleanly');

    // FIXTURE: a raw save shaped like one from the unrepaired FOUNDATIONv11 build, chosen as a file.
    const legacy={step:6,poster:true,rally:true,chant:'A bus for everybody! / No more last-bus blues!',slogan:'LET THE BUS ROLL',palette:'sunshine',training:3,history:1,crowd:'care',x:8.2,z:4.1,started:false};
    await chooseInLedger(c,fixture('fixture-foundationv11-raw-save.json',JSON.stringify(legacy)));
    assert.match(await c.text('#panelContent'),/A save copied from an earlier build/);
    await c.click(c.page.locator('[data-act^="backup-confirm:"]'));
    sameStory(await c.readSave(),{...legacy,started:true},'legacy raw save');
    await c.act('journal');
    const reExport=await c.download(()=>c.button('backup-download').click(),path.join(out,'downloaded-from-legacy-fixture.json'));
    sameStory(backupOf(reExport),{...legacy,started:true},'export of the legacy save');
    await c.act('close');
    await restoreByClick(c,done.path);await c.act('close');
    pass('a FOUNDATIONv11-shaped raw save (fixture) restores through the file picker and exports again with every field');

    // FIXTURE: storage is forced to refuse writes while a restore is confirmed.
    const beforeFailure=await c.readRaw();
    await c.page.evaluate(()=>{window.__realSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('The quota has been exceeded.','QuotaExceededError')}});
    await chooseInLedger(c,partial.path);
    await c.click(c.page.locator('[data-act^="backup-confirm:"]'));
    assert.equal(await c.panelTitle(),'The backup could not be saved here');
    assert.equal(await c.readRaw(),beforeFailure);
    await c.page.evaluate(()=>{Storage.prototype.setItem=window.__realSetItem});
    await c.act('journal');await c.act('close');
    assert.equal(await c.quest(),'Explore Mischiefville freely');
    pass('a forced storage write failure (fixture) during restore left the stored and live story unchanged');

    // A real second tab in the same browser restores a different story.
    const tab2=player(c.ctx,await c.ctx.newPage(),base,out);await tab2.load();
    await c.page.waitForTimeout(400);
    assert.equal(await c.panelOpen(),false,'opening a second tab does not disturb the first');
    await tab2.start();await restoreByClick(tab2,partial.path);
    const tab2Raw=await tab2.readRaw();
    await c.page.bringToFront();
    await c.page.waitForFunction(()=>document.getElementById('panelTitle').textContent==='This story changed in another tab');
    await c.shot('08-second-tab-conflict');
    await c.click(c.page.locator('#closePanel'));
    await c.hold('w',300);await c.page.waitForTimeout(8800);       // the first tab walks on, past an autosave
    assert.equal(await tab2.readRaw(),tab2Raw,'the first tab did not overwrite the second tab’s story');
    await c.openLedger();
    assert.match(await c.text('#panelContent'),/This story changed in another tab/);
    await c.act('save-help');
    await Promise.all([c.page.waitForEvent('load'),c.button('save-reload').click()]); // reload also fires pagehide
    await c.page.waitForLoadState('networkidle');
    assert.equal(await tab2.readRaw(),tab2Raw,'leaving the page did not overwrite it either');
    assert.equal(await c.quest(),'Make a chant with Jo','after reload the first tab uses the saved story');
    await tab2.page.close();
    c.noErrors('in profile C');tab2.noErrors('in the second tab');await quit(c);
    pass('a real second tab changed the story: the first tab stopped saving, warned the player, and reload picked up the saved story');

    // ---------------------------------------------------------------- Profile D: narrow touch screen (emulated)
    const d=await launch(newProfile(),{phone:true});
    const tap=async locator=>{await locator.scrollIntoViewIfNeeded();await locator.tap();await d.page.waitForTimeout(200)};
    await tap(d.page.getByRole('button',{name:/LET'S MAKE TROUBLE/}));
    await tap(d.page.locator('#journalButton'));
    for(const name of ['backup-download','backup-restore']){
      await d.button(name).scrollIntoViewIfNeeded();const box=await d.button(name).boundingBox();
      assert.ok(box.x>=0&&box.x+box.width<=390,name+' fits the 390px screen');assert.ok(box.height>=44,name+' is at least 44px tall for touch');
    }
    await d.shot('09-phone-size-ledger');
    await d.button('backup-restore').scrollIntoViewIfNeeded();
    await d.pickFile(()=>d.button('backup-restore').tap(),done.path);
    assert.equal(await d.panelTitle(),'Replace your current story?');
    await d.shot('10-phone-size-restore-preview');
    await tap(d.page.locator('[data-act^="backup-confirm:"]'));
    assert.equal(await d.panelTitle(),'Your story is back');
    sameStory(await d.readSave(),story,'phone-size restore');
    await tap(d.button('journal'));
    await d.button('backup-download').scrollIntoViewIfNeeded();
    const phoneFile=await d.download(()=>d.button('backup-download').tap(),path.join(out,'downloaded-on-phone-size.json'));
    sameStory(backupOf(phoneFile),story,'phone-size download');
    await d.shot('11-phone-size-after-restore');
    d.noErrors('in profile D');await quit(d);
    pass('on a 390×844 touch-emulated screen the backup buttons fit, are tappable, and restore and download both work');

    fs.writeFileSync(path.join(out,'backup-journey-summary.json'),JSON.stringify(summary,null,2)+'\n');
    pass('zero uncaught page errors in any profile');
  }finally{
    for(const ctx of open)await ctx.close().catch(()=>{});
    server.close();
    for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
