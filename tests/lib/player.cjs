// Shared real-browser helpers for tests that drive Little Mischief the way a player does.
// Used by backup-journey.cjs. journey.cjs keeps its own copy so it stays identical to the version
// whose results were recorded in test-evidence/LMI-CLOUDv22.
//
// Nothing here writes save data. Walking uses W/A/S/D, interaction uses E, and panels are clicked,
// tapped or driven from the keyboard. Canvas text is observed by recording what the game passes to
// fillText, and position is corrected by reading the game's own autosave.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');

const SAVE='little-mischief-foundation-v11';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};

function serveDist(dist){
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(new URL(req.url,'http://x').pathname).replace(/^\/+/,'')||'index.html';
    const file=path.resolve(dist,rel);
    if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('not found');return}
    res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server)));
}

// The camera is never rotated by these helpers, so walking directions stay fixed.
const YAW=-0.42;
const FORWARD={x:-Math.sin(YAW),z:-Math.cos(YAW)},RIGHT={x:Math.cos(YAW),z:-Math.sin(YAW)};

// Opens the game in a browser profile stored at `profile`. A new empty folder is a brand-new browser.
async function openBrowser(profile,options={}){
  const phone=!!options.phone;
  const ctx=await chromium.launchPersistentContext(profile,{headless:true,acceptDownloads:true,deviceScaleFactor:1,
    viewport:phone?{width:390,height:844}:{width:1280,height:800},hasTouch:phone,isMobile:phone,
    executablePath:process.env.CHROMIUM_PATH||undefined});
  await ctx.addInitScript(()=>{
    window.__lmiText=[];window.__lmiInk=[];
    const fillText=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(text,...rest){
      const seen=window.__lmiText;seen.push(String(text));if(seen.length>4000)seen.splice(0,2000);
      const inks=window.__lmiInk;inks.push([String(text),String(this.fillStyle)]);if(inks.length>4000)inks.splice(0,2000);
      return fillText.call(this,text,...rest);
    };
  });
  return ctx;
}

// Wraps one tab. `out` is where screenshots go.
function player(ctx,page,base,out){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const p={
    ctx,page,errors,pos:{x:1,z:5},
    async load(){await page.goto(base,{waitUntil:'networkidle'})},
    shot:name=>page.screenshot({path:path.join(out,name+'.png')}),
    text:sel=>page.locator(sel).innerText(),
    quest:()=>p.text('#questText'),
    panelTitle:()=>p.text('#panelTitle'),
    panelOpen:()=>page.locator('#panelModal').isVisible(),
    readRaw:()=>page.evaluate(k=>localStorage.getItem(k),SAVE),
    async readSave(){return JSON.parse(await p.readRaw()||'null')},
    noErrors(where){assert.deepEqual(errors,[],'Uncaught page errors '+where)},
    // Strings the game drew on the canvas during the next few frames.
    async drawnText(){await page.evaluate(()=>{window.__lmiText.length=0});await page.waitForTimeout(350);return new Set(await page.evaluate(()=>window.__lmiText))},
    // The fill colours the game used for one piece of canvas text during the next few frames (shadow and lettering).
    async drawnColours(text){
      await page.evaluate(()=>{window.__lmiInk.length=0});await page.waitForTimeout(350);
      return [...new Set((await page.evaluate(()=>window.__lmiInk)).filter(e=>e[0]===text).map(e=>e[1]))];
    },
    async hold(key,ms){if(ms<1)return;await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);await page.waitForTimeout(60)},
    async leg(x,z){
      const dx=x-p.pos.x,dz=z-p.pos.z,ahead=dx*FORWARD.x+dz*FORWARD.z,side=dx*RIGHT.x+dz*RIGHT.z;
      await p.hold(ahead>=0?'w':'s',Math.abs(ahead)*100); // walking speed is 10 units per second
      await p.hold(side>=0?'d':'a',Math.abs(side)*100);
      p.pos={x,z};
    },
    async prompt(){return await page.locator('#interact').isVisible()?p.text('#interactLabel'):''},
    // Let the game's own 8-second autosave report where the player really is.
    async actualPosition(){await page.waitForTimeout(8600);const save=await p.readSave();if(save)p.pos={x:save.x,z:save.z};return p.pos},
    async walkTo(x,z,label){
      await p.leg(x,z);
      for(let attempt=0;attempt<6;attempt++){ // slow frames on a busy PC cover less ground per key press
        if(await p.prompt()===label)return;
        await p.actualPosition();
        await p.leg(x,z);
      }
      assert.equal(await p.prompt(),label,'Could not walk to '+label);
    },
    async walkToSpot(x,z){
      await p.leg(x,z);
      for(let attempt=0;attempt<6;attempt++){ // slow frames on a busy PC cover less ground per key press
        const at=await p.actualPosition();
        if(Math.hypot(at.x-x,at.z-z)<0.8)return;
        await p.leg(x,z);
      }
      const at=await p.actualPosition();
      assert.ok(Math.hypot(at.x-x,at.z-z)<0.8,`Could not walk to ${x},${z}; ended at ${at.x.toFixed(1)},${at.z.toFixed(1)}`);
    },
    async interact(){await page.keyboard.press('e');await page.waitForTimeout(150)},
    async click(locator){await locator.click();await page.waitForTimeout(120)},
    button:name=>page.locator(`[data-act="${name}"]`),
    act:name=>p.click(p.button(name)),
    async start(){await p.click(page.getByRole('button',{name:/LET'S MAKE TROUBLE/}));await page.waitForTimeout(300)},
    openLedger:()=>p.click(page.locator('#journalButton')),
    async ledgerText(){await p.openLedger();const t=await p.text('#panelContent');await p.act('close');return t},
    async zoomIn(){await page.mouse.move(640,400);for(let i=0;i<3;i++){await page.mouse.wheel(0,-100);await page.waitForTimeout(40)}},
    // Keyboard only: press Tab until the wanted control has focus.
    async tabTo(selector){
      for(let i=0;i<60;i++){
        await page.keyboard.press('Tab');
        if(await page.evaluate(s=>!!document.activeElement&&document.activeElement.matches(s),selector))return;
      }
      assert.fail('Tab never reached '+selector);
    },
    // Runs `trigger` (a click, tap or key press) and saves the file the browser downloads.
    async download(trigger,saveAs){
      const [download]=await Promise.all([page.waitForEvent('download'),trigger()]);
      await download.saveAs(saveAs);
      return {name:download.suggestedFilename(),path:saveAs,text:fs.readFileSync(saveAs,'utf8')};
    },
    // Runs `trigger`, waits for the browser's own file picker, and gives it `file` (or nothing, to leave it empty).
    async pickFile(trigger,file){
      // Start watching first and give the browser a moment to arm its file-picker hook. Without the pause a
      // fast key press can open the picker before the hook is ready, and the test then waits for nothing.
      const waiting=page.waitForEvent('filechooser');waiting.catch(()=>{});
      await page.waitForTimeout(300);
      await trigger();
      const chooser=await waiting;
      if(file)await chooser.setFiles(file);
      await page.waitForTimeout(250);
      return chooser;
    }
  };
  return p;
}

module.exports={SAVE,serveDist,openBrowser,player};
