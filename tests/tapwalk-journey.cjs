// Real-browser check of tap or click to walk (improvement plan step 7).
//
// On a phone-sized, touch-emulated screen, a new story is started and the player taps where the yellow marker
// shows Jax, walks there, then taps Jax to talk. On a desktop screen the same is done with mouse clicks.
// Nothing here writes save data. The marker is found in the picture, as a person would find it.
// This is browser emulation, not a physical phone.
//
// Usage: node tests/tapwalk-journey.cjs
//   ARTIFACTS=dir  where screenshots go (default test-artifacts/tapwalk-journey)
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {serveDist,openBrowser,player}=require('./lib/player.cjs');

const root=path.resolve(__dirname,'..');
const out=path.resolve(process.env.ARTIFACTS||path.join(root,'test-artifacts','tapwalk-journey'));
fs.mkdirSync(out,{recursive:true});
const pass=msg=>console.log('PASS: '+msg);
// The yellow diamond marker over the next stop, found by its colour.
const marker=page=>page.evaluate(()=>{
  const c=document.getElementById('world'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,k=c.width/c.clientWidth;
  let n=0,sx=0,sy=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(d[i]>=249&&d[i+1]>=198&&d[i+1]<=214&&d[i+2]>=80&&d[i+2]<=112){n++;sx+=x;sy+=y}}
  return n<20?null:{x:sx/n/k,y:sy/n/k};
});

(async()=>{
  const server=await serveDist(path.join(root,'dist'));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const profiles=[],open=[];
  async function launch(options){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lmi-tap-profile-'));profiles.push(dir);const ctx=await openBrowser(dir,options);open.push(ctx);const p=player(ctx,ctx.pages()[0]||await ctx.newPage(),base,out);await p.load();return p}
  async function quit(p){p.noErrors('in a profile');await p.ctx.close();open.splice(open.indexOf(p.ctx),1)}

  try{
    for(const [label,options] of [['phone',{phone:true}],['desktop',{}]]){
      const p=await launch(options);
      const press=async(x,y)=>{if(options.phone)await p.page.touchscreen.tap(x,y);else await p.page.mouse.click(x,y);await p.page.waitForTimeout(120)};
      if(options.phone)await p.page.getByRole('button',{name:/LET'S MAKE TROUBLE/}).tap();else await p.start();
      await p.page.waitForTimeout(400);
      const before=await p.readSave();
      assert.equal(await p.prompt(),'','not yet in reach of Jax');
      const m=await marker(p.page);assert.ok(m,'the marker over Jax is on screen');
      // Jax stands below the marker. Tap the ground just in front of Jax.
      await press(m.x,m.y+(options.phone?75:150));
      await p.page.waitForTimeout(1600);
      assert.equal(await p.prompt(),'Talk to Jax',`${label}: tapping near Jax walked the player into reach`);
      await p.shot(`${label}-1-walked-to-jax`);
      const m2=await marker(p.page);assert.ok(m2);
      await press(m2.x,m2.y+(options.phone?45:90));                    // now tap Jax himself
      assert.equal(await p.panelTitle(),'Meet Jax',`${label}: tapping Jax when in reach talks to Jax`);
      await p.act('join');
      await p.page.waitForTimeout(8700);                              // let the game's own autosave record where the player is
      const after=await p.readSave();
      assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>2,`${label}: the player really moved (${before.x.toFixed(1)},${before.z.toFixed(1)} to ${after.x.toFixed(1)},${after.z.toFixed(1)})`);
      assert.ok(Math.hypot(after.x+5,after.z-2)<5.5,`${label}: and ended beside Jax`);
      // A drag turns the view and does not walk.
      const at=await p.readSave();
      if(options.phone){
        // A real one-finger drag, sent through the browser's own touch input.
        const cdp=await p.ctx.newCDPSession(p.page),touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:420}]});
        await touch('touchStart',120);for(let x=130;x<=300;x+=10)await touch('touchMove',x);await touch('touchEnd',300);await cdp.detach();
      }else{await p.page.mouse.move(400,420);await p.page.mouse.down();for(let x=410;x<=600;x+=10)await p.page.mouse.move(x,420);await p.page.mouse.up()}
      await p.page.waitForTimeout(8700);
      const still=await p.readSave();
      assert.ok(Math.hypot(still.x-at.x,still.z-at.z)<.05,`${label}: dragging the view did not walk`);
      if(options.phone){
        // Chromium quirk, not the game: after a drag sent as raw CDP touch events, the next tap's click is dropped,
        // even on a blank page. One raw tap on the quest card (which does nothing when tapped) clears it.
        const q=await p.page.locator('#questWrap').boundingBox(),cdp=await p.ctx.newCDPSession(p.page),pt=[{x:q.x+q.width/2,y:q.y+q.height/2}];
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
        await p.page.waitForTimeout(200);assert.equal(await p.panelOpen(),false,'tapping the quest card opens nothing');
      }
      const help=p.page.locator('#helpButton');if(options.phone)await help.tap();else await help.click();
      assert.match(await p.text('#panelContent'),options.phone?/Tap the ground to walk there/:/Click the ground: walk there/);
      await quit(p);
      pass(`${label}: ${options.phone?'tapping':'clicking'} the ground walked to Jax, ${options.phone?'tapping':'clicking'} Jax opened the story, dragging only turned the view, and the help says how`);
    }
    pass('zero uncaught page errors');
  }finally{
    for(const ctx of open)await ctx.close().catch(()=>{});
    server.close();
    for(const dir of profiles)fs.rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
