#!/usr/bin/env node
// LMI BETA1: builds the public beta candidate from dist/ without changing dist/.
// Output: build/little-mischief-beta/ (a plain static folder, open index.html or host the folder).
// The only difference from dist/ is content.js, which comes from tools/beta-content.js: Chapter 2 and the
// draft lines and draft rehearsal are left out until Jason approves them. Nothing is deleted from the source.
// Usage: node tools/build-beta.cjs
const fs=require('node:fs');
const path=require('node:path');
const {execSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'build','little-mischief-beta');
fs.rmSync(out,{recursive:true,force:true});
fs.cpSync(path.join(root,'dist'),out,{recursive:true});
let commit='unknown';try{commit=execSync('git rev-parse --short HEAD',{cwd:root}).toString().trim();const dirty=execSync('git status --porcelain dist tools',{cwd:root}).toString().trim();if(dirty)commit+='+uncommitted'}catch(e){}
// The law wording is held (Section J): the file stays out of the beta, and the page does not ask for it.
if(!/roadmap:true/.test(fs.readFileSync(path.join(__dirname,'beta-content.js'),'utf8'))){
  fs.rmSync(path.join(out,'legality.js'),{force:true});
  const page=path.join(out,'index.html');fs.writeFileSync(page,fs.readFileSync(page,'utf8').replace(/ *<script src="\.\/legality\.js"><\/script>\r?\n/,''));
}
const beta=fs.readFileSync(path.join(__dirname,'beta-content.js'),'utf8');
fs.writeFileSync(path.join(out,'content.js'),`/* Little Mischief public beta candidate, built from source ${commit} on ${new Date().toISOString().slice(0,10)} by tools/build-beta.cjs. */\n`+beta);
const files=[];(function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);if(fs.statSync(p).isDirectory())walk(p);else files.push([path.relative(out,p),fs.statSync(p).size])}})(out);
console.log(`Beta candidate built at ${path.relative(root,out)} from ${commit}`);
for(const [f,n] of files)console.log(`  ${f}  ${n} bytes`);
