// Real-browser check that a player can find every stop from what is on screen (step 1 of the improvement plan).
//
// The player here never uses known coordinates. On each leg it looks at the page the way a person would:
// if the pointer at the screen edge is showing, it presses the keys in that direction; if not, it finds the
// yellow marker in the picture and walks toward it. It stops when the game offers the stop's own prompt.
// A phone-sized, touch-emulated leg does the same with the on-screen direction buttons.
//
// Nothing here writes save data. The phone leg starts from the backup file downloaded during LMI CLOUDv26,
// restored through the file picker.
//
// Usage: node tests/wayfinding-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/wayfinding-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','wayfinding-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);

// What the pointer shows right now, or null when it is hidden.
const pointer=page=>page.evaluate(()=>{const el=document.getElementById('goalPointer');return el.classList.contains('hidden')?null:{angle:+el.dataset.angle,name:document.getElementById('goalPointerLabel').textContent}});
// Finds the yellow diamond marker in the picture: the middle of all pixels of its colour.
const marker=page=>page.evaluate(()=>{
  const c=document.getElementById('world'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,k=c.width/c.clientWidth;
  let n=0,sx=0,sy=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(d[i]>=249&&d[i+1]>=198&&d[i+1]<=214&&d[i+2]>=80&&d[i+2]<=112){n++;sx+=x;sy+=y}}
  return n<20?null:{x:sx/n/k,y:sy/n/k,pixels:n};
});
// Anything on the page that the pointer is sitting on top of.
const covered=page=>page.evaluate(()=>{
  const box=e=>e.getBoundingClientRect(),hit=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,p=box(document.getElementById('goalPointer')),names=[];
  for(const sel of ['.brand','.hud-actions','#questWrap','#interact','.move-pad','.look-pad','.desktop-controls','#worldCaption'])for(const el of document.querySelectorAll(sel)){
    const b=box(el);if(b.width&&b.height&&getComputedStyle(el).display!=='none'&&!el.classList.contains('hidden')&&hit(p,b))names.push(sel)}
  return {names,inside:p.left>=0&&p.top>=0&&p.right<=innerWidth&&p.bottom<=innerHeight,box:[Math.round(p.left),Math.round(p.top),Math.round(p.right),Math.round(p.bottom)]};
});
function keysFor(angle){const dx=Math.cos(angle),dy=Math.sin(angle),keys=[];if(dx>.38)keys.push('d');if(dx<-.38)keys.push('a');if(dy<-.38)keys.push('w');if(dy>.38)keys.push('s');return keys}

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profiles=[],open=[];
  const newProfile=()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-way-profile-'));profiles.push(dir);return dir};
  async function launch(options){const ctx=await openBrowser(newProfile(),options);open.push(ctx);const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);await p.load();return p}

  // Desktop: steer with the keyboard from what is on screen until the game offers one of the stop's prompts.
  async function follow(p,prompts,name){
    const page=p.page,held=new Set(),began=Date.now();let want=[],depth=[],usedPointer=false,usedMarker=false;
    const press=async keys=>{for(const k of [...held])if(!keys.includes(k)){await page.keyboard.up(k);held.delete(k)}for(const k of keys)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}};
    try{
      while(Date.now()-began<45000){
        if(prompts.includes(await p.prompt())){await press([]);return {seconds:(Date.now()-began)/1000,usedPointer,usedMarker}}
        const ptr=await pointer(page);
        if(ptr){assert.equal(ptr.name,name,'the pointer names the next stop');want=keysFor(ptr.angle);depth=want.filter(k=>k==='w'||k==='s');usedPointer=true}
        else{
          // The marker floats above its stop. Left or right is read straight off the picture; nearer or farther
          // keeps the pointer's last advice, or is judged from how high the marker sits. If a speech bubble or
          // a neighbour briefly covers the marker, the player simply keeps walking the way they were going.
          const eye=await marker(page);
          if(eye){usedMarker=true;const side=eye.x>700?['d']:eye.x<580?['a']:[],far=depth.length?depth:eye.y<215?['w']:eye.y>295?['s']:[];if(side.length||far.length)want=[...far,...side]}
          else assert.ok(want.length,`${name}: neither a pointer nor a marker is on screen, and no heading yet`);
        }
        await press(want);await page.waitForTimeout(110);
      }
    }finally{await press([])}
    assert.fail(`following the screen did not reach ${name} within 45 seconds`);
  }
  // Every leg must begin with something to follow already on screen, and the pointer must sit on nothing else.
  async function legStart(p,name,file){
    await p.page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
    const ptr=await pointer(p.page),eye=ptr?null:await marker(p.page);
    await p.shot(file);
    assert.ok(ptr||eye,`${name}: nothing on screen shows the way`);
    if(ptr){assert.equal(ptr.name,name);const c=await covered(p.page);assert.deepEqual(c.names,[],`the pointer to ${name} covers ${c.names.join(', ')} at ${c.box}`);assert.ok(c.inside,'the pointer is fully on screen')}
    return ptr?'pointer':'marker';
  }

  try{
    const a=await launch();
    // The sound button says what state sound is in.
    const sound=a.page.locator('#soundToggle');
    assert.equal(await sound.getAttribute('aria-pressed'),'false');assert.equal(await sound.getAttribute('aria-label'),'Enable sound');
    await a.start();
    assert.equal(await sound.evaluate(el=>el.classList.contains('is-muted')),true);
    await a.click(sound);assert.equal(await sound.getAttribute('aria-pressed'),'true');assert.equal(await sound.evaluate(el=>el.classList.contains('is-muted')),false);
    await a.click(sound);assert.equal(await sound.getAttribute('aria-pressed'),'false');
    assert.equal(await a.text('#interactKey'),'E');
    pass('the sound button shows off at the start, on after a click, and off again');

    const legs=[];
    const go=async(prompts,name,file)=>{const cue=await legStart(a,name,file);const trip=await follow(a,prompts,name);legs.push({name,cue,...trip});await a.interact()};

    await go(['Talk to Jax'],'Jax','01-to-jax');
    assert.equal(await a.panelTitle(),'Meet Jax');await a.act('join');
    await go(['Freedom Riders history'],'Freedom Riders history','02-to-mural');
    assert.equal(await a.panelTitle(),'Three stops, one courageous road');
    for(const i of [0,1,2])await a.click(a.page.locator('.history-stop[data-history]').nth(i));
    await a.click(a.page.getByRole('button',{name:'BRING THE LESSON HOME'}));
    await go(['Nonviolence Academy'],'Nonviolence Academy','03-to-academy');
    assert.equal(await a.panelTitle(),'Rehearsal 1 of 3');
    await a.act('train:0');await a.act('train:1');await a.act('train:2');await a.act('close');
    await go(['Chant Forge','Jo'],'Chant Forge','04-to-chant-forge');            // talking to Jo opens the chant too
    assert.equal(await a.panelTitle(),'Make some useful noise');
    await a.act('lyric:0');await a.act('lyric:1');for(const beat of [1,2,3,4])await a.act('beat:'+beat);await a.act('close');
    await go(['Poster Press','Ms. Dot'],'Poster Press','05-to-poster-press');     // so does Ms. Dot for the poster
    assert.equal(await a.panelTitle(),'Design a tiny revolution');
    await a.act('print');await a.act('close');
    await go(['The Last Bus'],'The Last Bus','06-to-last-bus');
    assert.equal(await a.panelTitle(),'A crowd at the bus stop');
    await a.act('finale:care');assert.equal(await a.panelTitle(),'The bus route has a future');await a.act('close');
    assert.equal(await a.quest(),'Explore Mischiefville freely');
    await a.page.waitForTimeout(400);
    assert.equal(await pointer(a.page),null,'no pointer once the story is finished');
    assert.equal(await marker(a.page),null,'no marker once the story is finished');
    for(const l of legs)console.log(`  ${l.name}: started with the ${l.cue}, arrived in ${l.seconds.toFixed(1)}s`);
    assert.ok(legs.filter(l=>l.cue==='pointer').length>=4,'at least four legs start with the next stop off screen and need the pointer');
    a.noErrors('on desktop');await a.ctx.close();open.splice(open.indexOf(a.ctx),1);
    pass('a player steering only by the pointer and the yellow marker found all six stops in order and finished the story');
    pass('on every leg something to follow was on screen from the first moment, and the pointer covered no other control');

    // Phone-sized touch screen: restore a part-way story, then follow the pointer with the on-screen buttons.
    const d=await launch({phone:true});
    const tap=async locator=>{await locator.scrollIntoViewIfNeeded();await locator.tap();await d.page.waitForTimeout(200)};
    await tap(d.page.getByRole('button',{name:/LET'S MAKE TROUBLE/}));
    assert.equal(await d.text('#interactKey'),'TAP');
    await tap(d.page.locator('#journalButton'));
    await d.button('backup-restore').scrollIntoViewIfNeeded();
    await d.pickFile(()=>d.button('backup-restore').tap(),path.join(root,'test-evidence','LMI-CLOUDv26','downloaded-partial-backup.json'));
    await tap(d.page.locator('[data-act^="backup-confirm:"]'));await tap(d.button('close'));
    assert.equal(await d.quest(),'Make a chant with Jo');
    await d.page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
    const first=await pointer(d.page);
    assert.ok(first,'on the phone-sized screen the Chant Forge is out of view, so the pointer shows');assert.equal(first.name,'Chant Forge');
    const c=await covered(d.page);
    await d.shot('07-phone-pointer');
    assert.deepEqual(c.names,[],`on the phone-sized screen the pointer covers ${c.names.join(', ')} at ${c.box}`);assert.ok(c.inside);
    // Hold one direction button at a time, as a thumb would.
    const hold=async(dir,ms)=>{const b=await d.page.locator(`[data-move="${dir}"]`).boundingBox();await d.page.mouse.move(b.x+b.width/2,b.y+b.height/2);await d.page.mouse.down();await d.page.waitForTimeout(ms);await d.page.mouse.up();await d.page.waitForTimeout(40)};
    const began=Date.now();let arrived=false,last=['down'],turn=0;
    while(Date.now()-began<60000){
      if(['Chant Forge','Jo'].includes(await d.prompt())){arrived=true;break}
      const ptr=await pointer(d.page);
      if(ptr){const dx=Math.cos(ptr.angle),dy=Math.sin(ptr.angle);last=[];if(dy>.38)last.push('down');if(dy<-.38)last.push('up');if(dx>.38)last.push('right');if(dx<-.38)last.push('left')}
      else{const eye=await marker(d.page);if(eye){const side=eye.x>225?'right':eye.x<165?'left':null;last=[...last.filter(k=>k==='up'||k==='down'),...(side?[side]:[])]}}
      await hold(last[turn++%last.length],260);
    }
    assert.ok(arrived,'following the pointer with the touch buttons reached the Chant Forge');
    await d.shot('08-phone-arrived');
    await tap(d.page.locator('#interact'));
    assert.equal(await d.panelTitle(),'Make some useful noise');
    d.noErrors('on the phone-sized screen');await d.ctx.close();open.splice(open.indexOf(d.ctx),1);
    pass('on a 390×844 touch-emulated screen the pointer covered nothing, and the direction buttons followed it to the Chant Forge');
    pass('zero uncaught page errors');
  }finally{
    for(const ctx of open)await ctx.close().catch(()=>{});
    server.close();
    for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
