// Real-browser smoke test for the independent Little Mischief Phase 1 foundation.
// Start a static server in dist first. PORT defaults to 8715.
//   CHROMIUM_PATH  optional browser binary; otherwise Playwright's own Chromium is used
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'test-artifacts');
fs.mkdirSync(out,{recursive:true});
const base=`http://127.0.0.1:${process.env.PORT||8715}/`;
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(base,{waitUntil:'networkidle'});
    assert.match(await page.title(),/Little Mischief/);
    await page.screenshot({path:path.join(out,'01-intro-desktop.png')});
    await page.getByRole('button',{name:/LET'S MAKE TROUBLE/}).click();
    await page.waitForTimeout(300);
    await page.screenshot({path:path.join(out,'02-world-desktop.png')});
    assert.equal(await page.locator('#world').isVisible(),true);
    let canvasData=await page.locator('#world').evaluate(el=>el.getContext('2d').getImageData(320,350,1,1).data.toString());
    assert.notEqual(canvasData,'0,0,0,0');
    console.log('PASS: title, art, start, and rendered town');
    async function stage(step,x,z){
      await page.evaluate(({step,x,z})=>localStorage.setItem('little-mischief-foundation-v11',JSON.stringify({step,x,z,training:step>=3?3:0,history:step>=2?1:0,poster:step>=5,chant:step>=4?'test chant':''})),{step,x,z});
      await page.reload({waitUntil:'networkidle'});
      await page.getByRole('button',{name:/LET'S MAKE TROUBLE/}).click();
      await page.waitForTimeout(60);
      await page.keyboard.press('e');
    }
    await stage(0,-5,2);assert.equal(await page.locator('#panelTitle').innerText(),'Meet Jax');
    await page.locator('[data-act="join"]').click();
    assert.match(await page.locator('#questText').innerText(),/history mural/);
    console.log('PASS: Jax introduction advances chapter');
    await stage(1,-9,7);assert.match(await page.locator('#panelTitle').innerText(),/Three stops/);
    for(const i of [0,1,2])await page.locator(`[data-history="${i}"]`).click();
    await page.locator('[data-act="history-done"]').click();
    assert.match(await page.locator('#questText').innerText(),/Train/);
    console.log('PASS: historical archive reveal and progression');
    await stage(2,16,-8);assert.match(await page.locator('#panelTitle').innerText(),/Rehearsal 1/);
    await page.locator('[data-act="train:1"]').click();
    assert.equal(await page.locator('.training-note').count(),1);
    for(const i of [0,1,2])await page.locator(`[data-act="train:${i}"]`).click();
    assert.match(await page.locator('#panelTitle').innerText(),/Keep your crew safe/);
    await page.locator('[data-act="close"]').click();
    console.log('PASS: nonviolence rehearsal, retry, three safe choices');
    await stage(3,-2,15);
    await page.locator('[data-act="lyric:1"]').click();
    await page.locator('[data-act="lyric:2"]').click();
    for(const i of [1,2,3,4])await page.locator(`[data-act="beat:${i}"]`).click();
    assert.match(await page.locator('#panelTitle').innerText(),/town can sing/);
    console.log('PASS: chant composer and four physical beat taps');
    await stage(4,-17,-7);
    await page.locator('#slogan').selectOption('2');await page.locator('#ink').selectOption('coral');
    assert.match(await page.locator('#posterPreview').innerText(),/NEIGHBORS OVER NONSENSE/);
    await page.locator('[data-act="print"]').click();
    assert.match(await page.locator('#panelTitle').innerText(),/fine ink/);
    console.log('PASS: poster editor, live preview, placement state');
    await stage(5,8,4);
    await page.locator('[data-act="finale:reckless"]').click();
    assert.match(await page.locator('#panelTitle').innerText(),/getting dangerous/);
    await page.locator('[data-act="try-finale"]').click();
    await page.locator('[data-act="finale:care"]').click();
    assert.match(await page.locator('#panelTitle').innerText(),/bus route has a future/);
    await page.locator('[data-act="journal"]').click();
    assert.match(await page.locator('#panelTitle').innerText(),/things you changed/);
    console.log('PASS: finale safe path, warning, replay, progress ledger');
    assert.deepEqual(errors,[],'No uncaught page exceptions');
    const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    phone.on('pageerror',e=>errors.push('mobile: '+e.message));
    await phone.goto(base,{waitUntil:'networkidle'});await phone.screenshot({path:path.join(out,'03-intro-mobile.png')});
    await phone.getByRole('button',{name:/LET'S MAKE TROUBLE/}).click();await phone.waitForTimeout(250);await phone.screenshot({path:path.join(out,'04-world-mobile.png')});
    assert.equal(await phone.locator('[data-move="up"]').isVisible(),true);
    assert.deepEqual(errors,[],'No uncaught mobile exceptions');
    console.log('PASS: phone viewport, touch controls, zero uncaught errors');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
