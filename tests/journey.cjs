// Real-browser, real-controls Phase 1 journey and regression test (added by the LMI CLOUDv22 repair).
//
// Unlike smoke.cjs, this script never writes save data. It walks with W/A/S/D, presses E and
// clicks the same buttons a player would, in a brand-new disposable browser profile.
// It covers two regressions found in LMI CLOUDv18:
//   1. Finishing the history mural ("BRING THE LESSON HOME") must advance the quest without a page error.
//   2. The town notice board must show the slogan the player actually printed.
//
// Usage: node tests/journey.cjs
//   SLOGAN=0|1|2   which existing poster slogan to print (default 2)
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
//
// Canvas text is observed by recording what the game passes to fillText. That is read-only
// instrumentation of rendering. Position is corrected, when needed, by reading the game's own autosave.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');

const root=path.resolve(__dirname,'..');
const dist=path.join(root,'dist');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','journey'));
fs.mkdirSync(out,{recursive:true});
const SAVE='little-mischief-foundation-v11';
const sloganIndex=String(process.env.SLOGAN||'2');
const DEFAULT_BOARD_TEXT='LET THE BUS ROLL';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};

function serve(){
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/^\/+/,'')||'index.html';
    const file=path.resolve(dist,rel);
    if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('not found');return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}

// The camera is never rotated in this test, so walking directions stay fixed.
const YAW=-0.42;
const FORWARD={x:-Math.sin(YAW),z:-Math.cos(YAW)},RIGHT={x:Math.cos(YAW),z:-Math.sin(YAW)};

(async()=>{
  const server=await serve();
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-journey-profile-'));
  const errors=[];
  let ctx,page,pos={x:1,z:5};
  const pass=msg=>console.log('PASS: '+msg);

  async function launch(){
    ctx=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:1280,height:800},deviceScaleFactor:1,
      executablePath:process.env.CHROMIUM_PATH||undefined});
    await ctx.addInitScript(()=>{
      window.__lmiText=[];
      const fillText=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
        const seen=window.__lmiText;seen.push(String(text));if(seen.length>4000)seen.splice(0,2000);
        return fillText.call(this,text,...rest);
      };
    });
    page=ctx.pages()[0]||await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base,{waitUntil:'networkidle'});
  }
  const shot=name=>page.screenshot({path:path.join(out,name+'.png')});
  const text=sel=>page.locator(sel).innerText();
  const quest=()=>text('#questText');
  const panelTitle=()=>text('#panelTitle');
  const readSave=async()=>JSON.parse(await page.evaluate(k=>localStorage.getItem(k),SAVE)||'null');
  const noErrors=where=>assert.deepEqual(errors,[],'Uncaught page errors '+where);
  // Strings the game drew on the canvas during the next few frames.
  async function drawnText(){await page.evaluate(()=>{window.__lmiText.length=0});await page.waitForTimeout(350);return new Set(await page.evaluate(()=>window.__lmiText))}
  async function hold(key,ms){if(ms<1)return;await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);await page.waitForTimeout(60)}
  async function leg(x,z){
    const dx=x-pos.x,dz=z-pos.z,ahead=dx*FORWARD.x+dz*FORWARD.z,side=dx*RIGHT.x+dz*RIGHT.z;
    await hold(ahead>=0?'w':'s',Math.abs(ahead)*100); // walking speed is 10 units per second
    await hold(side>=0?'d':'a',Math.abs(side)*100);
    pos={x,z};
  }
  async function prompt(){return await page.locator('#interact').isVisible()?text('#interactLabel'):''}
  // Let the game's own 8-second autosave report where the player really is.
  async function actualPosition(){await page.waitForTimeout(8600);const save=await readSave();if(save)pos={x:save.x,z:save.z};return pos}
  async function walkTo(x,z,label){
    await leg(x,z);
    for(let attempt=0;attempt<3;attempt++){
      if(await prompt()===label)return;
      await actualPosition();
      await leg(x,z);
    }
    assert.equal(await prompt(),label,'Could not walk to '+label);
  }
  // For places with no interaction prompt: walk, then correct against the autosave until close enough.
  async function walkToSpot(x,z){
    await leg(x,z);
    for(let attempt=0;attempt<3;attempt++){
      const at=await actualPosition();
      if(Math.hypot(at.x-x,at.z-z)<0.8)return;
      await leg(x,z);
    }
    const at=await actualPosition();
    assert.ok(Math.hypot(at.x-x,at.z-z)<0.8,`Could not walk to ${x},${z}; ended at ${at.x.toFixed(1)},${at.z.toFixed(1)}`);
  }
  async function interact(){await page.keyboard.press('e');await page.waitForTimeout(150)}
  async function click(locator){await locator.click();await page.waitForTimeout(120)}
  const act=name=>click(page.locator(`[data-act="${name}"]`));
  async function start(){await click(page.getByRole('button',{name:/LET'S MAKE TROUBLE/}));await page.waitForTimeout(300)}
  async function ledgerText(){await click(page.locator('#journalButton'));const t=await text('#panelContent');await act('close');return t}
  async function zoomIn(){await page.mouse.move(640,400);for(let i=0;i<3;i++){await page.mouse.wheel(0,-100);await page.waitForTimeout(40)}}

  try{
    await launch();
    assert.match(await page.title(),/Little Mischief/);
    assert.equal((await readSave()).step,0,'A fresh profile must start at the beginning');
    await shot('01-title');
    await start();
    assert.equal(await quest(),'Meet Jax at the square');
    pass('fresh profile, title and start');

    await walkTo(-4,3,'Talk to Jax');await interact();
    assert.equal(await panelTitle(),'Meet Jax');
    await act('join');
    assert.equal(await quest(),'Investigate the history mural');
    pass('walked to Jax and joined the crew');

    await walkTo(-8,6,'Freedom Riders history');
    assert.ok((await drawnText()).has('NOTICE BOARD'),'Empty notice board is drawn before any poster is printed');
    await interact();
    assert.equal(await panelTitle(),'Three stops, one courageous road');
    const stops=page.locator('.history-stop[data-history]');
    assert.equal(await stops.count(),3);
    const finish=page.getByRole('button',{name:'BRING THE LESSON HOME'});
    const expected=['1947 · Journey of Reconciliation','May 1961 · Freedom Rides begin','1961 · Nonviolence and change'];
    for(const i of [0,1,2]){
      assert.equal(await finish.count(),0,'Finish button appears only after all three stops');
      await click(stops.nth(i));
      assert.equal(await text('#historyReveal strong'),expected[i]);
    }
    assert.equal(await page.locator('.history-stop.visited').count(),3);
    await shot('02-mural-three-stops');
    await click(finish);
    noErrors('after finishing the mural');
    assert.equal(await page.locator('#panelModal').isVisible(),false,'Mural panel closes when the lesson is finished');
    assert.equal(await quest(),'Train for nonviolent action');
    assert.equal((await readSave()).history,1);
    pass('REGRESSION 1: three mural stops, then BRING THE LESSON HOME advances the quest with no page error');

    await walkTo(15,-7,'Nonviolence Academy');await interact();
    assert.equal(await panelTitle(),'Rehearsal 1 of 3');
    await act('train:1');
    assert.equal(await page.locator('.training-note').count(),1,'An unsafe answer gets a retry note, not a penalty');
    await page.waitForFunction(()=>/Try another response\./.test(document.getElementById('hintLive').textContent),null,{timeout:3000});
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'train:0','after an unsafe answer, keyboard focus moves to a remaining answer, not the page');
    await act('train:0');assert.equal(await panelTitle(),'Rehearsal 2 of 3');
    await act('train:1');assert.equal(await panelTitle(),'Rehearsal 3 of 3');
    await act('train:2');assert.equal(await panelTitle(),'Keep your crew safe');
    await act('close');
    assert.equal(await quest(),'Make a chant with Jo');
    pass('safety rehearsal: one retry, three safe choices');

    await walkTo(-2,16,'Chant Forge');await interact();
    assert.equal(await panelTitle(),'Make some useful noise');
    await act('lyric:1');await act('lyric:2');
    for(const beat of [1,2,3,4])await act('beat:'+beat);
    assert.equal(await panelTitle(),'The town can sing it!');
    const chant=(await readSave()).chant;
    assert.equal(chant,'The streets belong to all! / Show up, speak out, stay kind!');
    await act('close');
    assert.equal(await quest(),'Design the bus poster');
    pass('chant built and four beats tapped');

    await walkTo(-16,-6,'Poster Press');await interact();
    assert.equal(await panelTitle(),'Design a tiny revolution');
    await page.locator('#slogan').selectOption(sloganIndex);
    await page.locator('#ink').selectOption('coral');
    const slogan=await text('#slogan option:checked');
    assert.equal(await text('#posterWords'),slogan,'Live preview shows the selected slogan');
    await shot('03-poster-design');
    await act('print');
    assert.equal(await panelTitle(),'That is some fine ink');
    assert.equal(await text('#panelContent strong'),slogan);
    await act('close');
    assert.equal(await quest(),'Gather at the last bus stop');
    pass(`poster printed with slogan "${slogan}"`);

    await walkTo(8,5,'The Last Bus');await interact();
    assert.equal(await panelTitle(),'A crowd at the bus stop');
    await act('finale:care');
    assert.equal(await panelTitle(),'The bus route has a future');
    await shot('04-safe-ending');
    await act('journal');
    assert.equal(await panelTitle(),'The things you changed');
    await shot('05-town-ledger');
    await act('close');
    assert.equal(await quest(),'Explore Mischiefville freely');
    pass('Last Bus finale reached the safe ending');

    const ledger=await ledgerText();
    assert.match(ledger,/6 \/ 6/);assert.match(ledger,/3 \/ 3/);
    assert.equal((ledger.match(/✓/g)||[]).length,6,'All six ledger entries are checked');
    assert.equal(ledger.includes('○'),false);
    assert.ok(ledger.includes(slogan)&&ledger.includes(chant),'Ledger records the printed slogan and the chant');
    pass('Town Ledger shows 6/6 chapters, 3/3 skills, six checked entries, the slogan and the chant');

    async function boardShowsSlogan(when,file){
      await page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show')); // let any notice fade first
      const drawn=await drawnText();
      await shot(file);
      assert.ok(drawn.has(slogan),`Notice board shows the printed slogan "${slogan}" ${when}; canvas drew: ${[...drawn].filter(t=>/^[A-Z ,]+$/.test(t)).join(' | ')}`);
      if(slogan!==DEFAULT_BOARD_TEXT)assert.equal(drawn.has(DEFAULT_BOARD_TEXT),false,`Notice board no longer shows the default "${DEFAULT_BOARD_TEXT}" ${when}`);
      assert.equal(drawn.has('NOTICE BOARD'),false);
    }
    await walkToSpot(-12,6.5); // the board at (-10,2) is straight ahead of the camera from here
    await zoomIn();
    await boardShowsSlogan('in town','06-town-notice-board');
    pass('REGRESSION 2: the town notice board shows the slogan the player printed');

    async function persisted(when,file){
      assert.equal(await quest(),'Explore Mischiefville freely','Completed quest is shown '+when);
      const save=await readSave();
      assert.equal(save.step,6);assert.equal(save.rally,true);assert.equal(save.poster,true);
      assert.equal(save.slogan,slogan);assert.equal(save.crowd,'care');assert.equal(save.chant,chant);
      await start();
      assert.equal(await ledgerText(),ledger,'Town Ledger is unchanged '+when);
      await zoomIn();
      await boardShowsSlogan(when,file);
    }
    await page.reload({waitUntil:'networkidle'});
    await persisted('after reload','07-notice-board-after-reload');
    pass('reload on the same address and profile keeps completed progress and the printed poster');

    await ctx.close();
    await launch();
    await persisted('after a full browser restart','08-notice-board-after-restart');
    pass('closing and reopening the browser with the same profile keeps completed progress and the printed poster');

    noErrors('during the whole journey');
    pass('zero uncaught page errors');
  }finally{
    if(ctx)await ctx.close().catch(()=>{});
    server.close();
    fs.rmSync(profile,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
