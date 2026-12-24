// LMI BETA1: the public beta candidate content switch (tools/beta-content.js), headless with SYNTHETIC saves.
// The beta candidate must: play Chapter 1 exactly as approved in FOUNDATIONv11, end at the close of Chapter 1
// with a plain "end of this test version" note, leave out every draft line and the Chapter 2 places, and never
// change or overwrite a story that reaches Chapter 2 (made in the full build) unless the player chooses to.
const assert=require('node:assert/strict');
const {boot,backupOf}=require('./lib/headless.cjs');
let checks=0;const pass=m=>{checks++;console.log('PASS '+m)};
const FIELDS=['step','poster','rally','chant','slogan','palette','training','history','crowd','x','z','started'];
const CH2={step:9,poster:true,rally:true,chant:'A bus for everybody! / Keep our neighbors moving!',slogan:'NEIGHBORS OVER NONSENSE',palette:'coral',training:3,history:1,crowd:'regroup',x:-4,z:3.5,started:true};
const END1={...CH2,step:6};
const where=(g,id)=>{g.world.placePeople();const t=g.world.targets().find(t=>t.id===id);return t&&[t.x,t.z]};

// ---- Chapter 1, as approved, from a fresh story
{
  const g=boot(undefined,{content:'beta'});g.start();const step=()=>g.saved().step;
  assert.match(g.$('buildLabel').textContent,/Test version · Chapter 1/);
  assert.equal(g.world.billboardText(),'ORDER IS GREAT!');
  g.at(-5,2);g.act('join');
  g.at(-9,7);for(const i of [0,1,2])g.history(i);
  assert.match(g.content(),/kinginstitute\.stanford\.edu\/freedom-rides/,'the Freedom Riders mural also cites the King Institute');
  g.act('history-done');assert.equal(step(),2);
  g.at(16,-8);
  assert.match(g.content(),/Run at the heckler to make them stop\./,'the FOUNDATIONv11 rehearsal options are used');
  assert.doesNotMatch(g.content(),/crew-row/,'the draft crew counter is left out');
  const wrong=g.act('train:1');
  assert.equal(step(),2);assert.equal(wrong.disabled,true);
  assert.equal(wrong.notes[0]&&wrong.notes[0].textContent,'Try another response. Our crew wants a plan that keeps people safe without escalating.');
  for(const i of [0,1,2])g.act('train:'+i);assert.equal(step(),3);
  g.at(-2,15);g.act('lyric:1');g.act('lyric:2');for(const i of [1,2,3,4])g.act('beat:'+i);
  const jo=where(g,'jo');g.act('close');g.at(...jo);assert.match(g.content(),/I brought a ukulele/,'Jo keeps the FOUNDATIONv11 line at step 4');g.act('close');
  g.at(-17,-7);g.act('print');
  g.at(8,4);g.act('finale:reckless');g.act('try-finale');g.act('finale:care');assert.equal(step(),6);g.act('close');
  assert.equal(g.world.billboardText(),'UNAUTHORIZED FUN!');
  pass('beta: Chapter 1 plays end to end with the FOUNDATIONv11 rehearsal, original lines, billboard and the added King Institute citation');
  assert.match(g.quest(),/Explore Mischiefville freely/);assert.match(g.$('questHint').textContent+g.$('questText').textContent+g.$('questDetail').textContent,/test version/i);
  g.at(-4,3.5);
  assert.equal(g.title(),'That’s the end of this test version');assert.doesNotMatch(g.content(),/chapter-two/);
  g.act('chapter-two');assert.equal(step(),6,'Chapter 2 cannot be started in the beta');g.act('close');
  for(const id of ['history2','rides','council'])assert.equal(g.world.targets().some(t=>t.id===id),false,id+' is not a place in the beta');
  assert.notEqual(g.nearby(-22,20.8),'history2');assert.notEqual(g.nearby(0,-29),'council');
  for(const id of ['jo','kid','elder','neighbor','shopkeeper']){const p=where(g,id);g.at(...p);assert.doesNotMatch(g.content(),/council|group chat\. Ari swore|second verse|bus on the back/i,id+' uses no draft line at step 6');g.act('close')}
  assert.deepEqual(Object.keys(g.saved()),FIELDS,'the beta saves exactly the same 12 fields');
  pass('beta: the end of Chapter 1 says the test version ends here, Chapter 2 and its places are absent, and nobody uses a draft line');
}
// ---- A story from the full build that reaches Chapter 2 is kept exactly as stored
{
  const raw=JSON.stringify(CH2);const g=boot(raw,{content:'beta'});g.start();
  assert.match(g.title(),/longer version of Little Mischief/,'the player is told at once');assert.match(g.content(),/has not been changed/);
  assert.equal(g.quest(),'Explore Mischiefville freely','the visit shows the end of Chapter 1');
  g.act('close');g.at(-9,7);g.act('close');g.autosave();g.pagehide();
  assert.equal(g.raw(),raw,'autosave and leaving the page do not touch the Chapter 2 story');assert.equal(g.store.writes,0);
  g.ledger();assert.match(g.content(),/longer version of Little Mischief/,'the ledger keeps the warning');g.act('save-help');g.act('save-raw-download');
  const file=JSON.parse(g.downloads[g.downloads.length-1].text);
  assert.equal(file.format,2);assert.deepEqual(file.story,CH2,'the download is a normal backup of the whole Chapter 2 story');
  assert.equal(g.raw(),raw);
  pass('beta: a stored Chapter 2 story is held, never saved over, and can be downloaded whole as a backup');
  g.chooseFile(backupOf(CH2));assert.match(g.content()+g.status(),/reaches Chapter 2/);assert.equal(g.raw(),raw);
  g.chooseFile(backupOf(END1));assert.equal(g.title(),'Replace your current story?');g.act('backup-confirm:'+g.confirmToken());
  assert.equal(g.saved().step,6);g.autosave();assert.equal(g.saved().step,6,'after the player restores a Chapter 1 story, saving resumes');
  pass('beta: restoring a Chapter 2 backup is refused with the reason; restoring a Chapter 1 backup replaces the held story only on confirm');
  const h=boot(raw,{content:'beta'});h.start();h.act('reset-confirm');assert.match(h.content(),/longer version will be replaced/);h.act('reset');
  assert.equal(h.saved().step,0);
  pass('beta: starting a new story over a held Chapter 2 story warns first and then starts at step 0');
}
// ---- A fresh beta profile refuses a Chapter 2 backup and keeps its own story
{
  const mid=JSON.stringify({...END1,step:3});const g=boot(mid,{content:'beta'});g.start();
  g.chooseFile(backupOf({...CH2,step:14}));assert.match(g.content()+g.status(),/not in this test version/);assert.equal(g.raw(),mid);
  pass('beta: a step 14 backup is refused and the current story stays byte-for-byte the same');
}
// ---- What the roadmap line added (November 23 to December 19) is not approved either: none of it can be reached in the beta
{
  const g=boot(JSON.stringify(END1),{content:'beta'});g.start();
  for(const id of ['radio','records','cafe','printshop','stacks','nest','cityhall','route7'])assert.equal(g.world.targets().some(t=>t.id===id),false,id+' is not a place in the beta');
  assert.equal(g.world.targets().some(t=>t.id.startsWith('planter')),false,'no planters to water');
  g.world.clock=400;assert.equal(g.world.errands(),false,'nobody leaves on an errand');
  const chant=g.saved().chant;g.at(-2,15);assert.doesNotMatch(g.content(),/data-act="lyric/,'a finished chant is not made again');assert.equal(g.saved().chant,chant);
  g.ledger();assert.doesNotMatch(g.content(),/LAW LIBRARY|ADVOCATE|CHOSEN COST|TOWN HEARING|NINETY DAYS/,'the ledger offers no held wording');g.act('close');
  for(const act of ['laws','hearing','advocate','arrest-cost','problem']){const before=g.content();g.act(act);assert.equal(g.content(),before,act+' opens nothing')}
  g.act('guide');assert.doesNotMatch(g.content(),/Gentler presentation/);
  for(const id of ['kid','elder','neighbor','shopkeeper','jo','jax']){const q=where(g,id);if(!q)continue;g.at(...q);assert.doesNotMatch(g.content(),/taps your poster|humming|wearing a pin|regroup spot|Errand|Homework club/i,id+' uses no roadmap line');g.act('close')}
  g.chooseFile(backupOf({...CH2,step:21},4));assert.doesNotMatch(g.title(),/Replace your current story/,'a Chapter 3 story is refused');assert.equal(g.saved().step,6);
  pass('beta: the rooms, Chapter 3, errands, planters, workshops, law wording and gentler presentation cannot be reached');
  const f=boot(JSON.stringify(END1),{content:'full'});f.start();for(const id of ['radio','stacks','nest'])assert.equal(f.world.targets().some(t=>t.id===id),true,id+' is in the full build');f.ledger();assert.match(f.content(),/LAW LIBRARY/);
  pass('full build: the same places and the law library are there');
}
// ---- The full build is unchanged by the switch
{
  const g=boot(JSON.stringify(CH2),{content:'full'});g.start();g.autosave();
  assert.equal(g.saved().step,9);assert.equal(g.$('buildLabel').textContent,'');
  assert.equal(g.world.targets().some(t=>t.id==='council'),true);
  pass('full build: Chapter 2 saves load normally, Chapter 2 places exist and no test label shows');
}
console.log(`${checks} beta checks passed`);
