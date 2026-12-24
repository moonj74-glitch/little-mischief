// LMI BETA1: the whole campaign, steps 0 to 14, played headlessly with SYNTHETIC saves only (no browser).
// Runs twice: with dist/content.js (the full development build) and with no content file at all, which must
// behave exactly as before the content switch existed. tests/chapter2-journey.cjs proves Chapter 2 in a real
// browser; this file proves the same story logic where no browser is available.
const assert=require('node:assert/strict');
const {boot,backupOf}=require('./lib/headless.cjs');
let checks=0;const pass=m=>{checks++;console.log('PASS '+m)};

for(const content of ['full','none']){
  const g=boot(undefined,{content});g.start();
  const step=()=>g.saved().step;
  // ---- Chapter 1
  g.at(-5,2);assert.equal(g.title(),'Meet Jax');g.act('join');assert.equal(step(),1);
  g.at(-9,7);for(const i of [0,1,2])g.history(i);g.act('history-done');assert.equal(step(),2);
  g.at(16,-8);g.act('train:1');assert.equal(step(),2,'a wrong rehearsal answer does not advance');
  for(const i of [0,1,2])g.act('train:'+i);
  assert.equal(step(),3);assert.equal(g.saved().training,3);
  g.at(-2,15);g.act('lyric:1');g.act('lyric:2');for(const i of [1,2,3,4])g.act('beat:'+i);assert.equal(step(),4);
  g.at(-17,-7);g.act('print');assert.equal(step(),5);assert.equal(g.saved().poster,true);
  g.at(8,4);g.act('finale:reckless');assert.match(g.title(),/dangerous/);g.act('try-finale');g.act('finale:care');
  assert.equal(step(),6);assert.equal(g.saved().rally,true);g.act('close');
  pass(`${content}: Chapter 1 plays from a fresh story to its end, with a wrong rehearsal answer and the unsafe finale choice turned back`);
  // ---- Chapter 2
  g.at(-4,3.5);assert.equal(g.title(),'Next stop: City Hall');g.act('chapter-two');
  assert.equal(g.quest(),'Read the new mural at The Stacks');
  g.at(-22,20.8);assert.equal(g.title(),'A city that kept moving');
  assert.match(g.content(),/kinginstitute\.stanford\.edu\/browder-v-gayle/,'the Montgomery mural cites the King Institute');
  for(const i of [0,1,2])g.history(i);
  assert.match(g.$('historyReveal').innerHTML+g.$('historyReveal').textContent,/In February 1956, four women/);g.act('boycott-done');assert.equal(step(),8);
  g.at(15.5,5.4);assert.equal(g.title(),'Nobody gets stranded');g.act('ride:0:0');assert.equal(step(),8,'a wrong ride match does not advance');
  for(const [r,d] of [[0,1],[1,2],[2,0],[3,0]])g.act(`ride:${r}:${d}`);g.act('close');assert.equal(step(),9);
  g.at(11.8,7.3);assert.equal(g.title(),'Em’s story');g.act('story:0');
  g.at(6.2,8.9);assert.equal(g.title(),'Pip’s story');g.act('story:1');
  g.at(-17,-5.2);assert.equal(g.title(),'Ms. Dot’s story');g.act('story:2');assert.equal(step(),12);
  g.at(0,-29);assert.equal(g.title(),'Three minutes at the microphone');
  g.act('point:2');g.act('point:4');assert.equal(g.title(),'Three minutes at the microphone','unfair points are turned back');
  for(const i of [0,1,3])g.act('point:'+i);assert.equal(g.title(),'The mayor interrupts (1 of 2)');
  g.act('reply:1');assert.equal(g.title(),'The mayor interrupts (1 of 2)');g.act('reply:0');
  g.act('reply:0');assert.equal(g.title(),'The mayor interrupts (2 of 2)');g.act('reply:1');
  assert.equal(g.title(),'A 90-day pilot bus');g.act('close');assert.equal(step(),13);
  g.at(8,5.6);assert.equal(g.title(),'The first pilot bus');g.act('close');assert.equal(step(),14);
  assert.equal(g.world.billboardText(),'I ♥ BUSES (ALWAYS)!');
  pass(`${content}: Chapter 2 plays to step 14 (mural, ride board, three stories, public comment with wrong answers turned back, pilot bus)`);
  // ---- Finished story: autosave, backup, restore into a fresh browser, replay
  g.autosave();g.pagehide();const done=g.saved();
  assert.equal(done.step,14);assert.deepEqual(Object.keys(done),['step','poster','rally','chant','slogan','palette','training','history','crowd','x','z','started'],'still exactly the 12 saved fields');
  g.ledger();assert.match(g.content(),/8 \/ 8/);g.act('backup-download');
  const file=g.downloads[g.downloads.length-1].text,parsed=JSON.parse(file);
  assert.equal(parsed.format,2);assert.equal(parsed.story.step,14);
  const fresh=boot(undefined,{content});fresh.start();fresh.chooseFile(file);
  assert.equal(fresh.title(),'Replace your current story?');fresh.act('backup-confirm:'+fresh.confirmToken());
  assert.equal(fresh.saved().step,14);assert.deepEqual(fresh.saved(),{...done,x:fresh.saved().x,z:fresh.saved().z});
  pass(`${content}: the finished story autosaves, backs up as format 2 and restores into a fresh profile`);
  const again=boot(JSON.stringify(done),{content});again.start();assert.equal(again.saved().step,14,'reload keeps the finished story');
  again.ledger();again.act('reset-confirm');again.act('reset');assert.equal(again.saved().step,0);
  again.at(-5,2);assert.equal(again.title(),'Meet Jax');again.act('join');assert.equal(again.saved().step,1);
  pass(`${content}: a finished story reloads unchanged, and starting over replays from Meet Jax`);
}
// ---- Synthetic saves at every step reload into the same step, and Escape closes panels
{
  for(let s=0;s<=14;s++){const raw=JSON.stringify({step:s,poster:s>4,rally:s>5,chant:'',slogan:'',palette:'mint',training:s>2?3:0,history:s>1?1:0,crowd:s>5?'care':'',x:1,z:5,started:true});
    const g=boot(raw);g.start();g.autosave();assert.equal(g.saved().step,s,'step '+s+' reloads');}
  pass('a synthetic save at each of steps 0 to 14 reloads at the same step');
  const g=boot();g.start();g.at(-5,2);assert.equal(g.panelOpen(),true);
  assert.equal(g.key('Tab'),false,'Tab with no focusable list leaves the browser alone');
  assert.equal(g.key('Escape'),true);assert.equal(g.panelOpen(),false,'Escape closes the panel');
  pass('Escape closes an open panel like the × button');
}
console.log(`${checks} campaign checks passed`);
