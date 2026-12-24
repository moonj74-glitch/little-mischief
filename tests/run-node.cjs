// Runs every Node check (no browser needed) and stops with an error if any fails.
// Usage: node tests/run-node.cjs
// The browser journeys (*-journey.cjs) and smoke.cjs need Playwright and Chromium and are not run here.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const TESTS=['logic','regression','backup','ink','wayfinding','chant','town','tapwalk','campaign','beta','polish','legality'];
let total=0,failed=[];
for(const f of ['dist/world.js','dist/game.js','dist/content.js','dist/legality.js','dist/sw.js','tools/beta-content.js']){
  const r=spawnSync(process.execPath,['--check',path.resolve(__dirname,'..',f)],{encoding:'utf8'});
  if(r.status!==0){failed.push('syntax '+f);console.log(`FAIL syntax ${f}\n${r.stderr}`)}
}
for(const t of TESTS){
  const r=spawnSync(process.execPath,[path.join(__dirname,t+'.cjs')],{encoding:'utf8'});
  const passes=(r.stdout.match(/^PASS /gm)||[]).length;
  if(r.status===0){total+=passes;console.log(`ok   ${t.padEnd(11)} ${passes}`)}
  else{failed.push(t);console.log(`FAIL ${t.padEnd(11)} after ${passes} passing\n${(r.stderr||'').split('\n').filter(l=>!/^\s+at /.test(l)).slice(0,12).join('\n')}`)}
}
console.log(failed.length?`\n${failed.length} failed: ${failed.join(', ')}`:`\nAll ${TESTS.length} Node test files passed: ${total} checks.`);
process.exit(failed.length?1:0);
