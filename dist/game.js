/* LITTLE MISCHIEF — story save format, validation and backup files.
 * Pure helpers: no DOM and no storage access, so tests can call them directly.
 * The save format is unchanged from FOUNDATIONv11. The backup file wraps one save in a small envelope.
 */
window.MischiefSave=(()=>{
  'use strict';
  // Chapter 2 widened step from 0-6 to 0-14 and Chapter 3 to 0-21; the twelve fields and the key are unchanged.
  // A backup is written with the lowest format that can hold it (1 to step 6, 2 to step 14, then 3), so an
  // older build says "newer version" instead of "damaged", and older backups still load here.
  const GAME='little-mischief',KIND='story-backup',FORMAT=3,MAX_BYTES=65536,LAST_STEP=21;
  const fresh=()=>({step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:false});
  const FIELDS=Object.keys(fresh());
  const UNSAFE=['__proto__','constructor','prototype'];
  const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const fail=(reason,field)=>({ok:false,reason,field:field||''});
  const whole=(lo,hi)=>v=>Number.isInteger(v)&&v>=lo&&v<=hi;
  const flag=v=>typeof v==='boolean';
  const text=max=>v=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
  const oneOf=list=>v=>typeof v==='string'&&list.includes(v);
  const coordinate=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1000;
  const RULES={step:whole(0,LAST_STEP),poster:flag,rally:flag,chant:text(200),slogan:text(80),palette:oneOf(['sunshine','mint','coral']),
    training:whole(0,3),history:whole(0,1),crowd:oneOf(['','care','regroup']),x:coordinate,z:coordinate,started:flag};
  // Checks one saved story and copies only the known fields. Older saves may leave optional fields out.
  // canStand(x,z) is optional and lets the town reject a position outside the map or inside a building.
  function readStory(raw,canStand){
    if(!isObject(raw))return fail('shape');
    for(const k of UNSAFE)if(own(raw,k))return fail('unsafe');
    if(!own(raw,'step'))return fail('shape');
    const story=fresh();
    for(const k of FIELDS){
      if(!own(raw,k))continue;
      if(!RULES[k](raw[k]))return fail('field',k);
      story[k]=raw[k];
    }
    if(canStand&&!canStand(story.x,story.z))return fail('field','position');
    return {ok:true,story};
  }
  // Reads the whole text of a chosen file. Accepts a backup envelope, or a raw save copied from an older build.
  function parseBackup(fileText,canStand){
    if(typeof fileText!=='string')return fail('read');
    if(fileText.length>MAX_BYTES)return fail('size');
    let data;try{data=JSON.parse(fileText.replace(/^﻿/,''))}catch(e){return fail('json')}
    if(!isObject(data))return fail('shape');
    for(const k of UNSAFE)if(own(data,k))return fail('unsafe');
    if(!['game','kind','format','story'].some(k=>own(data,k))){
      const legacy=readStory(data,canStand);
      return legacy.ok?{ok:true,story:legacy.story,exportedAt:'',legacy:true}:legacy;
    }
    if(data.game!==GAME||data.kind!==KIND)return fail('game');
    if(!Number.isInteger(data.format)||data.format<1)return fail('format');
    if(data.format>FORMAT)return fail('newer');
    const result=readStory(data.story,canStand);if(!result.ok)return result;
    const stamp=data.exportedAt;
    const exportedAt=typeof stamp==='string'&&stamp.length<=40&&Number.isFinite(Date.parse(stamp))?stamp:'';
    return {ok:true,story:result.story,exportedAt,legacy:false};
  }
  const ordered=story=>{const copy={};for(const k of FIELDS)copy[k]=story[k];return copy};
  const serialize=story=>JSON.stringify(ordered(story));
  const makeBackup=(story,when)=>JSON.stringify({game:GAME,kind:KIND,format:story.step>14?3:story.step>6?2:1,exportedAt:when.toISOString(),story:ordered(story)},null,2)+'\n';
  return {GAME,KIND,FORMAT,MAX_BYTES,LAST_STEP,FIELDS,fresh,readStory,parseBackup,serialize,makeBackup};
})();

/* LITTLE MISCHIEF — the town's tune and its beat. Pure data and arithmetic: no audio and no DOM.
 * An original four-bar tune in C at 96 beats a minute. Everything that pulses or plays in the game
 * follows one shared beat, counted from when the page opened, so the music never jumps between scenes.
 */
window.MischiefTune=(()=>{
  'use strict';
  const BEAT=.625,EARLY=.16,LATE=.3; // seconds
  const mod=(n,m)=>((n%m)+m)%m;
  // Which beat a moment belongs to. A tap counts from a little before the beat to a little after it,
  // because someone tapping along to a light is always slightly late.
  function beatAt(seconds){const number=Math.floor((seconds+EARLY)/BEAT),offset=seconds-number*BEAT;return {number,inBar:mod(number,4),bar:mod(Math.floor(number/4),4),offset,onBeat:offset<=LATE}}
  // Which pad is lit right now, for the visual pulse. Not shifted early: the light comes on exactly on the beat.
  function pulseAt(seconds){const number=Math.floor(seconds/BEAT);return {number,inBar:mod(number,4),bar:mod(Math.floor(number/4),4),part:seconds/BEAT-number}}
  // Each part, bar by bar: [beats into the bar, note (MIDI number), length in beats].
  const BASS=[[[0,36,1.5],[2,43,1.5]],[[0,41,1.5],[2,48,1.5]],[[0,36,1.5],[2,43,1.5]],[[0,43,1.5],[2,50,1]]];
  const CHORDS=[[60,64,67],[60,65,69],[60,64,67],[59,62,67]];
  const BELLS=[[[1.5,79,1],[3.5,84,1]],[[1.5,81,1],[3.5,84,1]],[[1.5,79,1],[3.5,76,1]],[[1.5,74,1],[3.5,79,1]]];
  const TUNE=[[[0,67,.5],[.5,67,.5],[1,69,1],[2,72,1],[3,69,1]],[[0,69,1],[1,72,1],[2,69,1],[3,67,1]],[[0,67,.5],[.5,67,.5],[1,69,1],[2,72,1],[3,76,1]],[[0,74,1],[1,72,.5],[1.5,74,.5],[2,71,1],[3,67,1]]];
  const CALL=[67,69,72,69]; // the note each landed beat adds while the player taps along
  // One more part joins the town's tune with every chapter.
  const PARTS=['bass','chords','bells','drums','tune','crowd','everyone'];
  const partsFor=step=>PARTS.slice(0,Math.max(1,Math.min(PARTS.length,(step|0)+1)));
  // Every sound that starts on one beat, as plain data: {voice, at (beats after the beat), note, beats}.
  //   mode 'town'   the layered tune for the current chapter
  //   mode 'groove' Jo's pulse while the player taps along; landed is the four pads
  //   mode 'show'   Jo and the neighbors singing the finished chant back and forth
  function beatEvents(number,mode,step,landed){
    const inBar=mod(number,4),bar=mod(Math.floor(number/4),4),events=[];
    const add=(voice,at,note,beats)=>events.push({voice,at,note:note||0,beats:beats||1});
    const from=(part,voice,shift=0)=>{for(const [at,note,beats] of part[bar])if(Math.floor(at)===inBar)add(voice,at-inBar,note+shift,beats)};
    const drums=()=>add(inBar%2?'clap':'kick',0);
    if(mode==='groove'){
      add('tick',0,inBar===0?84:79,.2);drums();
      for(const [at,note,beats] of BASS[0])if(at===inBar)add('bass',0,note,beats);
      if(landed&&landed[inBar])add('lead',0,CALL[inBar],.9);
    }else if(mode==='show'){
      from(BASS,'bass');if(inBar===0)for(const note of CHORDS[bar])add('chords',0,note,4);drums();
      if(bar%2===0)from(TUNE,'lead');else{from(TUNE,'crowd',-12);from(TUNE,'lead');if(inBar%2===0)add('clap',0)}
    }else if(mode==='town'){
      const parts=partsFor(step),has=name=>parts.includes(name),singing=has('everyone')||mod(Math.floor(number/16),2)===0;
      from(BASS,'bass');
      if(has('chords')&&inBar===0)for(const note of CHORDS[bar])add('chords',0,note,4);
      if(has('bells'))from(BELLS,'bell');
      if(has('drums'))drums();
      if(has('tune')&&singing)from(TUNE,'lead');
      if(has('crowd')){add('shaker',0);add('shaker',.5);if(singing&&bar%2===1)from(TUNE,'crowd',-12)}
      if(has('everyone')){if(inBar%2===0)add('clap',0);if(bar%2===0)from(TUNE,'bell',12)}
    }
    return events;
  }
  return {BEAT,EARLY,LATE,PARTS,CALL,partsFor,beatAt,pulseAt,beatEvents};
})();

/* LITTLE MISCHIEF — Phase 1 playable vertical slice. All names and audio original.
 * This is a fictional town; the Freedom Riders history is nonfiction and sourced.
 */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const world=new window.MischiefWorld($('world'));
  const SAVE='little-mischief-foundation-v11';
  // P2.6 gentler presentation. Its own key, not part of the save: it changes how things are shown, never what history says.
  const COMFORT='little-mischief-gentle';
  let gentle=(()=>{try{return localStorage.getItem(COMFORT)==='on'}catch(e){return false}})();
  const setGentle=on=>{gentle=on;try{localStorage.setItem(COMFORT,on?'on':'off')}catch(e){}if(document.body)document.body.classList.toggle('gentle',on)};
  const Save=window.MischiefSave;
  const initial=Save.fresh;
  const canStand=(x,z)=>world.canStand(x,z);
  // Which story content this build includes (dist/content.js). With no file, everything is included, as before.
  const CONTENT=window.MischiefContent||{build:'',chapter2:true,draftLines:true,draftRehearsal:true,roadmap:true};
  let state=initial(),toastTimer=null,sceneMode='',beatCount=0,historyCards=new Set(),trainingRound=0,trainingResponses=[],songPieces=[],hasStarted=false;
  // Save safety. lastRaw is the exact text this tab last read from or wrote to storage.
  // saveHold stops every automatic save: 'unreadable' (stored story could not be understood), 'unavailable'
  // (storage could not be read) or 'conflict' (another tab changed the story). Only a player decision clears it.
  let lastRaw=null,saveHold='',heldRaw=null,saveTrouble=false,pendingImport=null,importToken=0;
  // The chant. landed is the four beat pads; a pad stays lit once the player has landed it.
  const Tune=window.MischiefTune,NEIGHBORS=['Pip','Ari','Em','Ms. Dot'];
  let landed=[false,false,false,false],tapGuard=-1e9,stageLoop=false,pulseKey='';
  const quests=[
    ['Meet Jax at the square','Follow the glowing marker to the blue-jacketed neighbor.'],
    ['Investigate the history mural','See how the Freedom Riders confronted segregation in 1961.'],
    ['Train for nonviolent action','Visit the Nonviolence Academy at The Nest.'],
    ['Make a chant with Jo','Find the yellow music marker by the plaza.'],
    ['Design the bus poster','Visit the Poster Press near Ink & Trouble.'],
    ['Gather at the last bus stop','Choose how your neighbors respond under pressure.'],
    CONTENT.chapter2?['Explore Mischiefville freely','The town has changed. Jax has news about the council meeting.']:['Explore Mischiefville freely','The town has changed. Open the ledger to see the story. This test version ends here.'],
    // Chapter 2 · Public Comment
    ['Read the new mural at The Stacks','Learn how Montgomery kept moving during the 1955–56 bus boycott.'],
    ['Set up the ride-share board with Ari','Nobody should be stranded while the bus is gone. The board is by the bus stop.'],
    ['Hear Em’s story','Public comment needs real stories. Em is at the bus stop.'],
    ['Hear Pip’s story','Pip has something to say. Pip always has something to say.'],
    ['Hear Ms. Dot’s story','Ms. Dot is at the print yard.'],
    ['Speak at the council meeting','City Hall, north of the square. Public comment is open to everyone.'],
    ['Meet the first pilot bus','Everyone is already waiting at the bus stop.'],
    ['Ride into the evening','The pilot route runs. Jax wants a word about the next ninety days.'],
    // Chapter 3 · Ninety Days (DRAFT for Jason's review)
    ['Count the riders with Ari','Ninety days to prove the bus is needed. Ari has the tally at the ride-share board.'],
    ['Tell the town on Radio Mischief','The radio station is on the west side of town, past the print shop. Go in and find the microphone.'],
    ['Find the money in the public records','The records desk is at City Hall, beside the council chamber.'],
    ['Gather co-signers at the café','Sunny Side Café, on the east side of town. Rosa is at the counter.'],
    ['Make the case at the final vote','The council chamber at City Hall.'],
    ['Celebrate Route 7','Everyone is at the bus stop. Bring the chant.'],
    ['Mischiefville keeps moving','Route 7 runs every evening. Open the ledger to see everything you changed.']
  ];
  const source='https://www.nps.gov/frri/learn/historyculture.htm';
  const safeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const setNotice=(s,time=3000)=>{clearTimeout(toastTimer);$('toast').textContent=s;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),time)};
  const snapshot=()=>{const p=world.savedSpot();return {...state,x:p.x,z:p.z,started:hasStarted||state.started}};
  const readRaw=()=>{try{return {ok:true,raw:localStorage.getItem(SAVE)}}catch(e){return {ok:false,raw:null}}};
  // Writes only while storage still holds what this tab last saw, unless the player chose to replace it.
  // Returns '' on success, or 'read', 'write' or 'conflict'. A failed write leaves the stored story as it was.
  function persist(raw,replace){
    const now=readRaw();if(!now.ok)return 'read';
    if(!replace&&now.raw!==lastRaw)return 'conflict';
    if(now.raw!==raw){
      try{localStorage.setItem(SAVE,raw)}catch(e){return 'write'}
      const check=readRaw();if(!check.ok||check.raw!==raw)return 'write';
    }
    lastRaw=raw;return '';
  }
  function holdSaves(kind){saveHold=kind;if(kind==='conflict'){setNotice('This story changed in another tab. This tab has stopped saving.',7000);if(hasStarted&&!world.paused)saveHelp()}}
  function save(){
    if(saveHold)return;
    const problem=persist(Save.serialize(snapshot()));
    if(problem==='conflict'){holdSaves('conflict');return}
    if(problem){if(!saveTrouble){saveTrouble=true;setNotice('This browser could not save your progress. Open the Town Ledger to download a backup.',7000)}return}
    saveTrouble=false;
  }
  // A screen reader hears the new goal when it changes (the quest card itself is not a live region).
  let spokenQuest=-1;
  const update=()=>{const q=quests[state.step];if(hasStarted&&spokenQuest!==state.step){if(spokenQuest>=0)announce(`Next: ${q[0]}. ${q[1]}`);spokenQuest=state.step}else if(!hasStarted)spokenQuest=-1;$('questText').textContent=q[0];$('questHint').textContent=q[1];world.step=state.step;world.poster=state.poster;world.slogan=slogans.includes(state.slogan)?state.slogan:'';world.ink=Object.prototype.hasOwnProperty.call(inks,state.palette)?inks[state.palette][0]:'';world.rally=state.rally;$('worldCaption').textContent=world.room?world.room.caption:'Mischiefville · Civic Square';$('phaseLabel').textContent=state.step>14?'CHAPTER 3 · NINETY DAYS':state.step>6?'CHAPTER 2 · PUBLIC COMMENT':'PHASE 1 · THE LAST BUS';save()};
  const advance=(from,to)=>{if(state.step===from){state.step=to;update();chime();setNotice(to===6?'Mischiefville noticed. The story continues.':to===14?'The pilot bus runs. Mischiefville changed for real.':to===Save.LAST_STEP?'Route 7 is here to stay. Mischiefville keeps moving.':'New chapter unlocked. Follow the golden pointer.')}};
  // A different panel starts at its top, so on a phone its title is not left scrolled out of view. The same
  // puzzle redrawing keeps its place, so the next choice stays under the player's thumb.
  const open=(eyebrow,title,html,mode)=>{const card=$('panelModal').querySelector?.('.modal-card');if(card&&(!$('panelModal').classList.contains?.('visible')||(mode||'')!==sceneMode))card.scrollTop=0;sceneMode=mode||'';if(sceneMode!=='restore-preview')pendingImport=null;world.paused=true;world.walkTarget=null;world.keys.clear();world.mobileMove=null;world.mobileRotate=0;$('panelEyebrow').textContent=eyebrow;$('panelTitle').textContent=title;$('panelContent').innerHTML=html;$('panelModal').classList.remove('hidden');$('panelModal').classList.add('visible');$('closePanel').focus();tuneVolume()};
  // After a puzzle panel redraws: keyboard focus goes to the next choice, and a retry note (which can land below
  // the fold on a phone) is scrolled into view. The Node test DOM has no querySelector or scrollIntoView.
  const settle=()=>{const c=$('panelContent');c.querySelector?.('button:not(:disabled)')?.focus({preventScroll:true});const n=c.querySelector?.('.training-note:not([hidden])');if(n){n.scrollIntoView?.({block:'nearest'});announce(n.textContent)}};
  // Panels redraw their notes, and screen readers often skip a live region inserted with its text already in it,
  // so the hint is spoken through one live region that stays in the page. Cleared first so a repeat is re-read.
  const announce=s=>{const l=$('hintLive');if(!l)return;l.textContent='';setTimeout(()=>{l.textContent=s},60)};
  const close=()=>{pendingImport=null;$('panelModal').classList.remove('visible');$('panelModal').classList.add('hidden');world.paused=false;sceneMode='';$('world').focus();tuneVolume()};
  const button=(action,label,cls='choice')=>`<button class="${cls}" data-act="${action}">${label}</button>`;
  const art=(icon,css='')=>`<div class="story-art ${css}" aria-hidden="true">${icon}</div>`;
  const finish=(what,copy)=>`<div class="result"><div class="result-check" aria-hidden="true">✳</div><h3>${what}</h3><p>${copy}</p>${button('close','BACK TO THE TOWN','primary')}</div>`;
  function jax(){open('THE NEST · YOUR CREW','Meet Jax',
    `${art('🚌','bus')}<div class="dialogue-line">“Mayor Blustermore just cancelled the evening bus. Apparently getting home is now a ‘luxury lifestyle choice.’”</div><p>Jax wants the neighbors to save their route. But first: learn the history, practice keeping people safe, and make some joyful, very stubborn noise.</p><p class="small-note">This is an original fictional story about community organizing, inspired by real nonviolent movements. There are no punches, weapons, or arrest trophies.</p><div class="choices">${button('join','“I’m in. Let’s make a plan.”')}</div>`, 'jax')}
  // The three history cards. The same text is shown on the painted stops in the plaza.
  const HISTORY_CARDS=[
    ['1947','Journey of Reconciliation','An earlier interracial bus journey tested a Supreme Court ruling against segregation on interstate buses.','🚌'],
    ['May 1961','Freedom Rides begin','An interracial group organized by CORE departed Washington, D.C. to challenge segregation in interstate bus facilities.','✊'],
    ['1961','Nonviolence and change','Riders faced racist attacks and arrests. Their courage helped bring federal action requiring interstate bus and terminal integration.','📣']
  ];
  // Chapter 2's mural. DRAFT history content for Jason's approval, researched against the NPS pages linked in the panel.
  const BOYCOTT_CARDS=[
    ['Dec 1955','A seat, and a call','Rosa Parks was arrested on December 1 for refusing to give up her bus seat. Jo Ann Robinson and the Women’s Political Council called a boycott for December 5.','🚌'],
    ['1956','Keeping people moving','The Montgomery Improvement Association ran volunteer carpools of about 300 cars, with dispatch stations and pickup points, so people could still get to work. Police ticketed and arrested drivers, and the city went to court to stop the carpools.','🚗'],
    ['Feb–Dec 1956','381 days','In February 1956, four women, Aurelia Browder, Susie McDonald, Claudette Colvin and Mary Louise Smith, sued in Browder v. Gayle. A federal court ruled bus segregation unconstitutional in June 1956, and the Supreme Court upheld it in November. Integrated buses began on December 21, after 381 days of boycott.','⚖️']
  ];
  const nps=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  let historyAct='history-done';
  let pendingMural=null;
  function mural(...args){if(gentle){pendingMural=args;open(args[0],'Real history ahead',
    `${art('🕯')}<p>The next part is true, and some of it is hard: real people were hurt for standing up for fairness. Nothing is left out or softened.</p><p>You can read it now, read it with a grown-up, or come back to it later. It will wait for you.</p><div class="choices">${button('mural-go','READ IT NOW','primary')}${button('close','COME BACK LATER','secondary')}</div>`,'history');return}
    showMural(...args)}
  function showMural(eyebrow,title,intro,cards,notes,act){historyCards=new Set();historyAct=act;
    open(eyebrow,title,
    `${art('🚌','bus')}<p>${intro}</p><div class="history-track">${cards.map((c,i)=>`<button class="history-stop" data-history="${i}"><strong>${c[0]}</strong><span>${c[3]}</span><small>${c[1]}</small></button>`).join('')}</div><div id="historyReveal" class="history-reveal" aria-live="polite">Choose a stop to begin the journey.</div>${notes}<div id="historyNext" class="choices"></div>`, 'history');
    $('panelContent').dataset.history=JSON.stringify(cards);
  }
  const history=()=>mural('THE STACKS · LIVING HISTORY','Three stops, one courageous road','You’re at the community history mural. Tap the three stops on the map to uncover a real story of nonviolent resistance.',HISTORY_CARDS,
    `<p class="small-note">The same three stops are painted on the plaza. Walk onto one to read it in town.</p><p class="small-note">Historical sources: ${nps(source,'National Park Service, Freedom Riders National Monument')} and ${nps('https://kinginstitute.stanford.edu/freedom-rides','Stanford King Institute, Freedom Rides')}. The game does not equate our fictional bus campaign with the danger faced by civil-rights activists.</p>`,'history-done');
  const boycott=()=>mural('THE STACKS · LIVING HISTORY','A city that kept moving','The librarians painted a second mural. It tells how people in Montgomery, Alabama refused to ride segregated buses, and how they got around without them.',BOYCOTT_CARDS,
    `<p class="small-note"><strong>It was not safe.</strong> Boycotters faced threats, arrests and racist violence, including the bombing of homes. Their courage was real, and so was the danger.</p><p class="small-note">Historical sources: ${nps('https://www.nps.gov/articles/montgomery-bus-boycott.htm','National Park Service, The Montgomery Bus Boycott')}, ${nps('https://www.nps.gov/places/bricklayers-hall.htm','NPS, Bricklayers Hall')}, ${nps('https://kinginstitute.stanford.edu/montgomery-bus-boycott','Stanford King Institute, Montgomery Bus Boycott')} and ${nps('https://kinginstitute.stanford.edu/browder-v-gayle-352-us-903','King Institute, Browder v. Gayle')}. Our fictional bus campaign is not the same as what Montgomery’s boycotters faced.</p>`,'boycott-done');
  // DRAFT history content for Jason's approval (P2.5): the 504 Sit-in. A binder in The Stacks only, not a story step.
  // Checked against the two NPS pages linked in the panel. They disagree on the length, so it says "more than three weeks".
  const SITIN_CARDS=[
    ['1973–77','A law on paper','Section 504 said that programs paid for with federal money could not shut out people with disabilities. Four years later, the rules to enforce it still had not been signed.','📜'],
    ['Apr 1977','Staying put','On April 5, disabled activists began sit-ins in ten cities. In San Francisco, around 100 people went into the federal offices at 50 UN Plaza and stayed. Judy Heumann and Kitty Cone helped lead them.','🏛'],
    ['Apr 28, 1977','Signed, unchanged','Allies kept them going: the Black Panther Party brought hot meals, and Glide Memorial Church and a machinists’ union helped too. After more than three weeks, the rules were signed, unchanged. The ADA followed in 1990.','✍']];
  const sitIn=()=>mural('THE STACKS · LIVING HISTORY','Nobody leaves until it is signed','A new binder on the shelf, marked DRAFT. It tells how disabled activists occupied a federal building in San Francisco until the government signed the rules it had promised.',SITIN_CARDS,
    `<p class="small-note"><strong>It was hard.</strong> Some protesters gave up medical equipment and personal aides to stay, and slept on the floor. After a few days the police shut off the hot water and cut the phone lines, so people signed messages out of a window.</p><p class="small-note">Historical sources: ${nps('https://www.nps.gov/articles/000/504-protest-disability-community-and-civil-rights.htm','National Park Service, 504 Protest: Disability, Community, and Civil Rights')} and ${nps('https://www.nps.gov/articles/disabilityhistoryrightsmovement.htm','NPS, The Disability Rights Movement')}. Our fictional bus campaign is not the same as what the 504 protesters faced.</p>`,'portal-done');
  // DRAFT history content for Jason's approval (P2.5): the occupation of Alcatraz. A binder in The Stacks only.
  // Checked against the NPS pages linked in the panel. They never call it nonviolent, and neither does this; the end
  // date differs between pages (June 10 or 11), so it says June 1971.
  const ALCATRAZ_CARDS=[
    ['Nov 1969','Indians of All Tribes','On November 20, 1969, about 100 Native Americans landed on Alcatraz Island in San Francisco Bay, many of them college students. Richard Oakes, an Akwesasne Mohawk, was one of the leaders.','🏝'],
    ['1969–71','What they asked for','They asked for the deed to the island, to build an Indian university, a cultural center and a museum. They chose the name Indians of All Tribes because so many different tribes were there together.','📜'],
    ['Jun 1971','Nineteen months','The government cut off the power and took away the water barge. In June 1971, armed federal officers removed the last fifteen people. In the years after, the government ended its policy of terminating tribes.','⚖']];
  const alcatraz=()=>mural('THE STACKS · LIVING HISTORY','We hold the Rock','Another binder marked DRAFT. It tells how Native Americans from many tribes occupied Alcatraz Island for nineteen months to demand land and recognition.',ALCATRAZ_CARDS,
    `<p class="small-note"><strong>It was hard, and not all of it was peaceful.</strong> A fire destroyed several historic buildings; the government blamed the occupiers, and the occupiers blamed government infiltrators. Richard Oakes’s stepdaughter Yvonne died in a fall on the island in January 1970.</p><p class="small-note">Historical sources: ${nps('https://www.nps.gov/alca/learn/historyculture/we-hold-the-rock.htm','National Park Service, We Hold the Rock')} and ${nps('https://www.nps.gov/goga/learn/historyculture/alcatraz-occupation.htm','NPS, Alcatraz Occupation')}. This was a struggle over land and treaties. Our fictional bus campaign is not the same as what the occupiers faced.</p>`,'portal-done');
  // DRAFT history content for Jason's approval (P2.5, labor): the Delano grape strike, 1965–66. A binder in The Stacks only.
  // Every fact is from the two NPS pages linked in the panel. They never call the strike nonviolent and do not cover its
  // 1970 end, so the binder does neither and stops at the 1966 march.
  const DELANO_CARDS=[
    ['Sep 1965','The vineyards go quiet','On September 8, 1965, more than 800 Filipino farmworkers in the Agricultural Workers Organizing Committee went on strike at ten grape vineyards around Delano, California. Larry Itliong and Ben Gines led them. They asked for $1.40 an hour instead of $1.25.','🍇'],
    ['Sep–Dec 1965','Two unions, one strike','On September 16, Mexican Independence Day, the National Farm Workers Association voted to join them, even though its leaders, Cesar Chavez among them, did not feel ready. In December they called their first boycott, and organizers in cities across the country picketed stores that sold Schenley products.','🤝'],
    ['Mar–Apr 1966','Three hundred miles on foot','On March 17, 1966, nearly a hundred striking farmworkers set out walking from Delano to Sacramento, about 300 miles north. Students, union organizers, civil rights workers and clergy joined them. By the time they arrived on April 10, the union had won its first contract, with Schenley.','🚶']];
  const delano=()=>mural('THE STACKS · LIVING HISTORY','Workers united','A binder marked DRAFT, with a bunch of grapes drawn on the cover. It tells how farmworkers in California walked off the job together, and walked a long way to be heard.',DELANO_CARDS,
    `<p class="small-note"><strong>It cost them.</strong> Strikers could be fired and put out of company housing with little or no notice, and growers brought in replacement workers. The first harvest ended without the strikers winning what they asked for, and the fight to organize farmworkers went on for years.</p><p class="small-note">Historical sources: ${nps('https://www.nps.gov/articles/000/workers-united-the-delano-grape-strike-and-boycott.htm','National Park Service, Workers United: The Delano Grape Strike and Boycott')} and ${nps('https://www.nps.gov/subjects/labor/the-road-to-sacramento-marching-for-justice-in-the-fields.htm','NPS, The Road to Sacramento')}. Our fictional bus campaign is not the same as what the farmworkers faced.</p>`,'portal-done');
  // The Stacks' reading room: read again any mural you have already seen, and (drafts) the 504 Sit-in, Alcatraz and Delano once Chapter 2 is over.
  function readingRoom(){const two=state.step>=8,three=state.step>=14;open('THE STACKS · READING ROOM','The history shelf',
    `${art('📚')}<div class="dialogue-line">Ines, the librarian: “Every mural in town has a binder here, with its sources. Read as often as you like. Return nothing; it is all yours.”</div><div class="choices">${button('read:frri','The Freedom Riders, 1961')}${two?button('read:mgm','The Montgomery bus boycott, 1955–56'):''}${three?button('read:504','The 504 Sit-in, 1977 (draft)')+button('read:alca','The occupation of Alcatraz, 1969–71 (draft)')+button('read:delano','The Delano grape strike, 1965–66 (draft)'):''}</div>${three?'':'<p class="small-note">More binders arrive as the story goes on.</p>'}`,'reading')}
  // The end of a build without Chapter 2. Says plainly that more story is coming, and keeps the town open.
  function testEnd(){open('THE NEST · THANK YOU FOR PLAYING','That’s the end of this test version',
    `${art('🚌','bus')}<p>This is as far as the story goes in this test version. Thank you for playing! The town stays open: walk around, talk to the neighbors, or start a new story from the Town Ledger.</p><div class="choices">${button('journal','SEE YOUR TOWN LEDGER','primary')}${button('close','KEEP EXPLORING','secondary')}</div>`,'test-end')}
  // ---- Chapter 2 · Public Comment ----------------------------------------------------------------
  function chapterTwo(){open('THE NEST · WHAT COMES NEXT','Next stop: City Hall',
    `${art('🏛️')}<div class="dialogue-line">Jax: “The council meets this week, and public comment is open to anyone. Anyone! Even us!”</div><p>Before you speak: learn how another town kept moving without its buses, make sure neighbors can still get home, and gather real stories from the people who need the bus.</p><div class="choices">${button('chapter-two','“Let’s get ready.”')}</div>`,'chapter-two')}
  // Ride-share board: match each rider to the driver going their way. A wrong match explains itself; nothing is lost.
  const DRIVERS=[['Ms. Dot’s van','to the west side: the Mercado and the gardens'],['Jo’s hatchback','up the east hill'],['The café’s cargo trike','on short hops around the square']];
  const RIDERS=[['Em','the evening clinic, up the east hill',1],['Pip and a grown-up','homework club at The Stacks, by the square',2],['Two printers from Ink & Trouble','the late shift at the Mercado, on the west side',0],['Ari','the community garden plots, west of the square',0]];
  let ridesMatched=[];
  function rides(){ridesMatched=RIDERS.map(()=>false);ridePanel('')}
  function ridePanel(hint){const left=ridesMatched.filter(m=>!m).length;
    open('BY THE BUS STOP · RIDE-SHARE BOARD','Nobody gets stranded',
    `<p>Ari pinned up the board: “Volunteers can cover a few trips while we fight for the bus. Match each rider to the driver going their way.”</p>${RIDERS.map((r,i)=>`<div class="ride-row${ridesMatched[i]?' matched':''}"><div><strong>${ridesMatched[i]?'✓ ':''}${r[0]}</strong><small>to ${r[1]}</small></div><div class="ride-picks">${ridesMatched[i]?`<span>${DRIVERS[r[2]][0]}</span>`:DRIVERS.map((d,k)=>button(`ride:${i}:${k}`,d[0],'secondary')).join('')}</div></div>`).join('')}<p class="training-note"${hint?'':' hidden'}>${hint}</p><p class="small-note">Drivers: ${DRIVERS.map(d=>`${d[0]} goes ${d[1]}`).join('; ')}. ${left} rider${left===1?'':'s'} still need a ride.</p>`,'rides')}
  const STORIES=[['elder','Em','“I volunteer at the evening clinic on the hill. Last week I walked home in the dark with a flashlight and a very judgmental owl. I would rather take the bus.”'],
    ['kid','Pip','“My grown-up works till six. Homework club ends at seven. Without the bus, I do homework at the laundromat. The dryers are loud. And warm. Mostly loud.”'],
    ['shopkeeper','Ms. Dot','“Two of my printers work the late shift. One bikes, one walks forty minutes. They are excellent printers. They deserve a ride home.”']];
  function story(i){const s=STORIES[i];open('PUBLIC COMMENT · NEIGHBOR STORIES',`${s[1]}’s story`,
    `${art('📝')}<div class="dialogue-line">${s[2]}</div><p>You ask, “Can I tell the council this, in your words?” ${s[1]} says yes. You write it down, word for word. Real stories are what a council remembers.</p><div class="choices">${button('story:'+i,'ADD IT TO THE SPEECH','primary')}</div>`,'story')}
  // Public comment: pick three true, specific points, then answer the mayor's interruptions calmly. DRAFT content.
  const POINTS=[['Em walks home from the clinic in the dark.'],['Pip does homework at the laundromat because the library bus is gone.'],
    ['Call him “Mayor Blusterbore” for a big laugh.','It would get a laugh. It would also make the council defend him instead of listening to you. Keep it about the bus.'],
    ['Ms. Dot’s printers walk forty minutes after the late shift.'],
    ['Say this is exactly like Montgomery in 1955.','Montgomery’s boycotters faced segregation, arrests and bombings. A cancelled bus is a real problem, but it is not the same, and saying so would be unfair to that history.'],
    ['The ride board covers some trips, but volunteers cannot run a bus.']];
  const INTERRUPTS=[{mayor:'“Buses are a fad. In my day we walked everywhere and we liked it.”',options:[['Some neighbors cannot walk that far at night. That is who this is for.'],['In your day there were dinosaurs.','Big laugh in the back row. The council chair bangs the gavel and stops listening.']]},
    {mayor:'“And who, exactly, is going to pay for this?”',options:[['Take it out of your stationery budget!','Ms. Dot snorts. The council does not. A joke is not a plan.'],['We are asking for a 90-day pilot. We will count every rider and report back.']]}];
  let councilPicks=[],councilRound=-1;
  function council(){councilPicks=[];councilRound=-1;councilPanel('')}
  function councilPanel(hint){const note=`<p class="training-note"${hint?'':' hidden'}>${hint}</p>`;
    if(councilRound<0){open('CITY HALL · COUNCIL CHAMBER','Three minutes at the microphone',
      `<div class="chamber" aria-hidden="true"><div class="dais">🧑‍⚖️ 👩‍💼 🧔 👵 <b>🤵</b></div><div class="podium">🎤</div><div class="seats">🙂 🙂 🙂 🙂 🙂 🙂 🙂</div></div><p>The council chair nods: “Public comment. Three minutes.” Your crew fills the back rows. Pick <strong>three</strong> points to make.</p><div class="choices">${POINTS.map((p,i)=>councilPicks.includes(i)?`<button class="choice picked" disabled>✓ ${p[0]}</button>`:button('point:'+i,p[0])).join('')}</div>${note}<div class="count-pill">${councilPicks.length}/3 points</div>`,'council');return}
    const t=INTERRUPTS[councilRound];
    open('CITY HALL · COUNCIL CHAMBER',`The mayor interrupts (${councilRound+1} of ${INTERRUPTS.length})`,
      `${art('🤵')}<div class="dialogue-line">Mayor Blustermore: ${t.mayor}</div><p>The room goes quiet. How do you answer?</p><div class="choices">${t.options.map((o,i)=>button('reply:'+i,o[0])).join('')}</div>${note}`,'council')}
  function pilotBus(){advance(13,14);
    open('THE BUS STOP · 7:15 PM','The first pilot bus',
    `${art('🚌','bus')}<p>Headlights turn the corner. The 7:15 pulls in right on time, and the whole stop cheers. The driver honks twice, which is not in the rules.</p>${state.chant?`<div class="chant-preview">“${state.chant.split(' / ').map(safeText).join('”<br>“')}”</div>`:''}<div class="dialogue-line">Jax: “It is a pilot. Ninety days. So now we ride it, count it, and prove the town needs it.”</div><p class="small-note">Nothing here was won by a single speech. It took history, a plan for keeping people safe, ride-shares, real stories, and a lot of neighbors.</p><div class="choices">${button('journal','SEE YOUR TOWN LEDGER','primary')}${button('close','RIDE INTO THE EVENING','secondary')}</div>`,'pilot')}
  // ---- Chapter 3 · Ninety Days (DRAFT content for Jason's review; no new history) -----------------
  function chapterThree(){open('THE BUS STOP · DAY ONE OF NINETY','Ninety days to prove it',
    `${art('📅')}<div class="dialogue-line">Jax: “The council gave us ninety days. Then they vote again, and this time they want numbers, not feelings. Well. Numbers and feelings.”</div><p>Count the riders honestly, tell the town what you found, and find out whether Mischiefville can afford to keep its bus.</p><div class="choices">${button('chapter-three','“Let’s count.”')}</div>`,'chapter-three')}
  // Ari's tally. Pick the chart to pin up: two tempting charts bend the same true numbers.
  const RIDES=[38,49,57,68];
  const CHARTS=[['The same four weeks, with the bars starting at 35, so week 4 towers over week 1.',[3,14,22,33],'The numbers are true, but the bars start at 35, so week 4 looks eleven times taller than week 1. The first council member who reads the axis stops trusting the whole chart. Start the bars at zero.'],
    ['A bar for each week, starting from zero: 38, 49, 57 and 68 rides.',RIDES],
    ['Just the street-fair Friday, when 31 people rode in one night.',[31],'That night was real, but it was the busiest of the month. Showing it alone makes the bus look busier than it is. Show every week.']];
  // Each chart fills its own box, the way a chart tool draws it: that is what makes a cut-off axis look dramatic.
  const miniChart=bars=>`<span class="mini-chart" aria-hidden="true">${bars.map(v=>`<i style="height:${Math.round(v/Math.max(...bars)*100)}%"></i>`).join('')}</span>`;
  function chart(hint){open('BY THE BUS STOP · ARI’S TALLY','Count the riders honestly',
    `<p>Ari has counted every ride for four weeks: <strong>${RIDES.join(', ')}</strong>. That is ${RIDES.reduce((a,b)=>a+b)} rides. “Which chart goes on the board?”</p><div class="choices">${CHARTS.map((c,i)=>`<button class="choice chart-pick" data-act="chart:${i}">${miniChart(c[1])}<span>${c[0]}</span></button>`).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint||''}</p>`,'chart')}
  // Radio Mischief: pick three checkable facts for the script. DRAFT content.
  const FACTS=[['The pilot bus gave 212 rides in its first four weeks.'],
    ['Everybody in Mischiefville rides the bus now.','Not everybody does, and listeners know it. One stretched claim makes people doubt the true ones. Say what you counted.'],
    ['Rides went up every week: 38, 49, 57, 68.'],
    ['I heard the mayor secretly takes a limousine to work.','You heard it, but you cannot check it, and it is about the mayor, not the bus. A rumor said on the radio never quite goes away.'],
    ['Em and two printers from Ink & Trouble said we can tell you they ride it most evenings.'],
    ['Homework club at The Stacks went from 6 kids to 11 since the bus came back.']];
  let radioPicks=[];
  function radio(){radioPicks=[];radioPanel('')}
  function radioPanel(hint){open('RADIO MISCHIEF · 96.1 FM','Three facts, on the air',
    `<div class="dialogue-line">Lou, the host: “You get ninety seconds after the weather. Three facts. Make them ones anybody could check.”</div><div class="choices">${FACTS.map((f,i)=>radioPicks.includes(i)?`<button class="choice picked" disabled>✓ ${f[0]}</button>`:button('fact:'+i,f[0])).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint}</p><div class="count-pill">${radioPicks.length}/3 facts</div>`,'radio')}
  // P2.4 (draft): the call-in phones at Radio Mischief, after the segment. Check listeners' claims against Ari's tally and the
  // same source rules as the script: counted rides, and riders who said they could be quoted. Replayable; no save field.
  const CALLS=[
    ['“The bus gave 212 rides in its first four weeks.”','yes','38 + 49 + 57 + 68 is 212. It checks out.'],
    ['“Week 4 had twice as many riders as week 1.”','no','Twice 38 would be 76, and week 4 had 68. Close, but not twice. Say the two numbers instead.'],
    ['“Em told the station she rides it most evenings, and said we could share that.”','yes','Em said it herself, and said it could be shared. A named person, with permission: it checks out.'],
    ['“The busiest week was the third one.”','no','Week 3 had 57 rides. Week 4 had 68, so week 4 was the busiest.'],
    ['“My neighbor says the bus will be free forever.”','unknown','Nothing in the tally says that. It might be a hope, but you cannot check it, so it stays off the air.'],
    ['“Rides went up every single week.”','yes','38, then 49, then 57, then 68: up every week. It checks out.'],
    ['“Nobody rides it after eight o’clock.”','unknown','Ari’s tally counts rides by the week, not by the hour. It cannot tell you that either way.']];
  const VERDICTS=[['yes','IT CHECKS OUT'],['no','THE TALLY SAYS OTHERWISE'],['unknown','WE CAN’T CHECK THAT']];
  let callRound=0,callAt=0,callRight=0,callMiss=false;
  const callNow=()=>CALLS[(callRound*3+callAt)%CALLS.length];
  function phones(){callAt=0;callRight=0;callMiss=false;callPanel('','')}
  function callPanel(hint,checked){open('RADIO MISCHIEF · CALL-IN HOUR',`Caller ${callAt+1} of 3`,
    `${checked?`<p class="small-note">✓ ${checked}</p>`:''}<div class="dialogue-line">${callNow()[0]}</div><div class="ledger-entry"><strong>What you can check it against</strong><div>Ari’s tally: ${RIDES.join(', ')} rides, week by week (${RIDES.reduce((a,b)=>a+b)} in all). Riders who said the station could quote them.</div></div><div class="choices">${VERDICTS.map(([k,l])=>button('verdict:'+k,l)).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint}</p>`,'callin')}
  // Public records: ask for the one record that answers the question. DRAFT content; the budget is fictional.
  const RECORDS=[['The mayor’s stationery receipts','They are public, and they are funny: four hundred dollars of gold-edged envelopes. But they do not tell you whether the town can afford a bus.'],
    ['Every email the mayor has ever sent','That is thousands of pages and a fishing trip. A records request works best when it asks for one specific thing.'],
    ['This year’s transit budget, line by line']];
  function records(hint){open('CITY HALL · RECORDS DESK','Can the town afford it?',
    `${art('🗂️')}<div class="dialogue-line">The clerk: “Public records are public. That’s the whole idea. What would you like to see?”</div><p>Your question: <strong>can Mischiefville afford to keep the evening bus?</strong></p><div class="choices">${RECORDS.map((r,i)=>button('record:'+i,r[0])).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint||''}</p>`,'records')}
  // P2.4 (draft): the records cabinet in City Hall's offices, after the records desk scene. Four questions about the
  // fictional town; pick the one record that answers each. Replayable; saves nothing.
  const QUESTIONS=[['How many people rode the pilot bus?',[
      ['The pilot bus ridership report',''],
      ['The mayor’s stationery receipts','Gold-edged envelopes, again. Funny, but they say nothing about who rode the bus.'],
      ['Every email about buses, ever','Thousands of pages to find one number. Ask for the one record that has it.']]],
    ['Who voted to cancel the evening bus in the first place?',[
      ['The bus timetable','It shows when the buses run, not who voted to stop them.'],
      ['The minutes of the meeting where the cut was voted',''],
      ['What someone said at the café','That is a rumor, not a record. You cannot check it.']]],
    ['When does the council take up the fountain again?',[
      ['The fountain’s repair invoice','That tells you what it cost, not when they vote.'],
      ['The mayor’s calendar for the whole decade','Far too much, and the council sets its own agenda.'],
      ['The council’s next meeting agenda','']]],
    ['Is the regional transit grant still open?',[
      ['The grant notice, with its deadline',''],
      ['Last year’s parade budget','A different year, and a different thing.'],
      ['Every email the mayor has ever sent','That is thousands of pages and a fishing trip. Ask for one specific thing.']]]];
  let asked=0;
  function cabinet(){asked=0;cabinetPanel('','')}
  function cabinetPanel(hint,found){
    if(asked===QUESTIONS.length){open('CITY HALL · RECORDS CABINET','Four questions, four records',`${art('🗂️')}${found?`<p class="small-note">✓ ${found}</p>`:''}<div class="dialogue-line">The clerk: “You asked for exactly what you needed, every time. Do you know how rare that is?”</div><div class="choices">${button('cabinet','ASK FOUR MORE','secondary')}${button('close','BACK TO THE OFFICES','primary')}</div>`,'cabinet');return}
    const [q,recs]=QUESTIONS[asked];
    open('CITY HALL · RECORDS CABINET',`Question ${asked+1} of ${QUESTIONS.length}`,
      `${found?`<p class="small-note">✓ ${found}</p>`:''}<div class="dialogue-line">The clerk: “Which record do you want to see?”</div><p>Your question: <strong>${q}</strong></p><div class="choices">${recs.map((r,i)=>button('cabinet:'+i,r[0])).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint}</p>`,'cabinet')}
  // The café: write the one ask that partners can sign. DRAFT content.
  const ASKS=[['Fire the mayor.','The council cannot vote on that tonight, and it turns a letter about a bus into a fight about one person. Half your co-signers would leave.'],
    ['Keep Route 7 running every evening, paid from the evening service reserve, and apply for the regional transit grant.'],
    ['Free buses everywhere, for everyone, forever.','A lovely dream. But a council cannot say yes to a letter with no plan and no price. Ask for what it can do now.']];
  const COSIGNERS=['Sunny Side Café','The evening clinic','Homework club at The Stacks','The Mercado','Ink & Trouble'];
  function cafe(hint){open('SUNNY SIDE CAFÉ · CO-SIGNERS','One letter, many names',
    `${art('☕')}<div class="dialogue-line">Rosa, who runs the café: “Half the town eats breakfast here. If the letter is clear, they’ll sign it. What exactly are we asking for?”</div><div class="choices">${ASKS.map((a,i)=>button('ask:'+i,a[0])).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint||''}</p>`,'cafe')}
  // The final vote: put the report in order, then answer the mayor once more. DRAFT content.
  const REPORT=[['Who needs the bus','Em, Pip and the late-shift printers, in their own words.'],['What we counted','212 rides in four weeks, more every week.'],['How to pay for it','The evening service reserve, and the regional grant.'],['What we ask','Keep Route 7 running every evening.']];
  const REPORT_WHY=['Start with the people. A council listens to numbers better once it knows who the numbers are.','Next, show what you counted, so the stories are not just stories.','Then the money. A good plan answers “who pays?” before anyone asks.','End with the ask, so the last thing the council hears is what to vote for.'];
  let reportDone=0,finalRound=-1;
  function finalVote(){reportDone=0;finalRound=-1;finalPanel('')}
  function finalPanel(hint){const note=`<p class="training-note"${hint?'':' hidden'}>${hint}</p>`;
    if(finalRound<0){open('CITY HALL · THE FINAL VOTE','Ninety days, four minutes',
      `<div class="chamber" aria-hidden="true"><div class="dais">🧑‍⚖️ 👩‍💼 🧔 👵 <b>🤵</b></div><div class="podium">🎤</div><div class="seats">🙂 🙂 🙂 🙂 🙂 🙂 🙂 🙂 🙂 🙂</div></div><p>The chamber is full this time. Put your report in order: pick the part that comes <strong>next</strong>.</p><ol class="report-done">${REPORT.slice(0,reportDone).map(r=>`<li>✓ ${r[0]}</li>`).join('')}</ol><div class="choices">${REPORT.map((r,i)=>i<reportDone?'':button('report:'+i,`${r[0]} <small>${r[1]}</small>`)).join('')}</div>${note}<div class="count-pill">${reportDone}/4 in order</div>`,'final');return}
    open('CITY HALL · THE FINAL VOTE','The mayor has one more question',
      `${art('🤵')}<div class="dialogue-line">Mayor Blustermore: “Lovely report. But what happens in winter, when nobody wants to wait at a bus stop?”</div><p>How do you answer?</p><div class="choices">${button('winter:0','Then we will all ride it twice, to make up for it.')}${button('winter:1','We will keep counting and report every season. If riders drop, you will hear it from us first.')}</div>${note}`,'final')}
  function routeSeven(){advance(20,21);
    open('THE BUS STOP · ROUTE 7','Mischiefville keeps moving',
    `${art('🚌','bus')}<p>The new sign goes up at 7:14. At 7:15 the bus pulls in, and this time the board on its front says <strong>ROUTE 7 · EVERY EVENING</strong>. The whole stop sings.</p>${state.chant?`<div class="chant-preview">“${state.chant.split(' / ').map(safeText).join('”<br>“')}”</div>`:''}<div class="dialogue-line">Em: “That’s how it starts. And sometimes, that’s how it ends up staying.”</div><div class="dialogue-line">Jax: “We did it with a chart, a radio show, a records request, a letter and a lot of breakfast. Nobody threw anything. Incredible concept.”</div><p class="small-note">This is the end of the bus story. The town remembers every choice you made. Thank you for playing Little Mischief.</p><div class="choices">${button('journal','SEE YOUR TOWN LEDGER','primary')}${button('close','RIDE ROUTE 7','secondary')}</div>`,'route-seven')}
  // Improvement-plan step 4 (DRAFT content for Jason's review): each wrong option is tempting, and choosing it
  // shows what happens to your crew of six before you try again. No fail state. Options are [letter, text, crew left, what happens].
  const CREW=6;
  // The FOUNDATIONv11 rehearsal, used when this build leaves out the step 4 draft (dist/content.js).
  const trainingOriginal=[
    {title:'An insult from across the street',prompt:'Someone shouts at your crew and tries to pull you into a shouting match. Your job is to keep people together.',options:[['A','Take a breath, check in with the crew, and keep the agreed message.'],['B','Run at the heckler to make them stop.'],['C','Shout personal insults back until they leave.']],best:0,reply:'Good. You cannot control the heckler, but you can control your own group’s response.'},
    {title:'An invitation to make it violent',prompt:'A stranger says throwing bricks will finally get attention. You know nothing about their motives.',options:[['A','Accuse the stranger of being an undercover officer.'],['B','Do not join, tell your crew to move away, and prioritize an exit route.'],['C','Throw something smaller to show you mean business.']],best:1,reply:'Right. Respond to observable dangerous behavior; do not guess people’s identity or affiliation.'},
    {title:'The crowd changes',prompt:'You see projectiles flying and people running. The group no longer feels safe.',options:[['A','Stay to prove that you are fearless.'],['B','Push toward the people throwing things.'],['C','Use the planned route to leave, help anyone who needs assistance, and regroup somewhere safe.']],best:2,reply:'Exactly. Leaving a dangerous scene can protect people and preserve the movement.'}
  ];
  const trainingDraft=[
    {title:'An insult from across the street',prompt:'Someone shouts at your crew and tries to pull you into a shouting match. Your job is to keep people together.',options:[['A','Take a breath, check in with the crew, and keep the agreed message.'],['B','Grab the megaphone and drown them out with a really good comeback.',4,'Now everyone is watching a shouting match instead of reading your message. Two neighbors who came for the bus quietly head home. The heckler got exactly what they wanted: your attention.'],['C','Walk across the street to calmly explain why they are wrong.',5,'You meant well, but now you are across the street in a one-on-one argument, and your crew has lost its organizer. People start to drift.']],best:0,reply:'Good. You cannot control the heckler, but you can control your own group’s response.'},
    {title:'An invitation to make it violent',prompt:'A stranger says throwing bricks will finally get attention. You know nothing about their motives.',options:[['A','Loudly tell everyone the stranger must be a plant.',4,'Now the crowd is arguing about who is secretly who. Nobody can prove anything, the stranger is still there, and the dangerous idea is still in the air. Watch what people do, not who you guess they are.'],['B','Do not join, tell your crew to move away, and prioritize an exit route.'],['C','Grab the brick from them so nobody can use it.',3,'Now you are the one holding a brick in a tense crowd, and everyone nearby sees a scuffle. Some of your crew back away from you. Stay out of reach and move your people away instead.']],best:1,reply:'Right. Respond to observable dangerous behavior; do not guess people’s identity or affiliation.'},
    {title:'The crowd changes',prompt:'You see projectiles flying and people running. The group no longer feels safe.',options:[['A','Stay put. If we leave now, it looks like we gave up.',3,'Two neighbors freeze, scared, and nobody knows where to go. Staying proves nothing. Leaving with a plan keeps everyone able to come back another day.'],['B','Move in closer to film everything so people know what happened.',4,'You get some shaky footage and lose track of your crew. Pip’s grown-up cannot find Pip. People first; a record can come from a safe distance.'],['C','Use the planned route to leave, help anyone who needs assistance, and regroup somewhere safe.']],best:2,reply:'Exactly. Leaving a dangerous scene can protect people and preserve the movement.'}
  ];
  const training=CONTENT.draftRehearsal?trainingDraft:trainingOriginal;
  // The crew of six as a row of faces; the ones who left are faded.
  const crewRow=left=>`<div class="crew-row" id="crewRow" role="img" aria-label="${left} of ${CREW} crew members still together">${Array.from({length:CREW},(_,i)=>`<i class="${i<left?'':'gone'}"></i>`).join('')}<span>${left} / ${CREW} TOGETHER</span></div>`;
  function rehearsal(){trainingRound=0;trainingResponses=[];trainingPanel()}
  function trainingPanel(){const t=training[trainingRound];open('THE NEST · NONVIOLENCE ACADEMY',`Rehearsal ${trainingRound+1} of ${training.length}`,
    `${art(trainingRound===0?'🫶':trainingRound===1?'⚠️':'🧭')}<p><strong>${t.title}</strong></p><p>${t.prompt}</p>${CONTENT.draftRehearsal?crewRow(CREW):''}<div class="choices">${t.options.map((o,i)=>button(`train:${i}`,`${String.fromCharCode(65+i)}. ${o[1]}`)).join('')}</div><p class="small-note">Practice is voluntary. In real life, laws vary by place and circumstances; learn local rules and seek qualified legal help when needed.</p>`, 'train')}
  const chantSets=[
    ['A bus for everybody!','The streets belong to all!','Keep the wheels of justice rolling!'],
    ['Keep our neighbors moving!','No more last-bus blues!','Show up, speak out, stay kind!']
  ];
  function chant(){songPieces=[];beatCount=0;landed=[false,false,false,false];chantPage()}
  function chantPage(){let step=songPieces.length;const piece=step<2?`<p>Build your own chant. Choose <strong>line ${step+1}</strong>; then perform it by tapping the four beat pads.</p><div class="mini-grid">${chantSets[step].map((s,i)=>`<button class="tile" data-act="lyric:${i}">${safeText(s)}</button>`).join('')}</div>`:`<div class="chant-preview">“${safeText(songPieces[0])}”<br>“${safeText(songPieces[1])}”</div><p>Jo keeps a steady pulse going. Tap along with it. Every beat you land brings another neighbor in.</p><div class="rhythm-row">${[1,2,3,4].map(i=>`<button class="beat" id="beatPad${i}" data-act="beat:${i}" aria-label="Beat ${i}">${i}</button>`).join('')}</div><button class="primary tap-along" id="tapAlong" data-act="tap">TAP ALONG${world.touch?'':' <small>or press Space</small>'}</button><div class="count-pill" id="beatCount">${beatCount}/4 beats</div><p class="beat-hint" id="beatHint" role="status" aria-live="polite">The pulse keeps going for as long as you like. Nothing can go wrong.</p>${world.mute?`<div class="choices">${button('sound-on','TURN SOUND ON FOR JO’S BEAT','secondary')}</div>`:''}<p class="small-note">Prefer no timing? Press the numbered pads 1 to 4 in order instead. Sound is optional.</p>`;
    open('JO’S CHANT FORGE · ORIGINAL MUSIC','Make some useful noise',
      `${step<2?art('🎶'):''}${piece}<div class="choices">${step===0&&state.step>=4&&state.chant?button('arrange','PRACTICE CALL AND RESPONSE','secondary'):''}${button('chant-reset','START AGAIN','secondary')}</div>`, 'chant');if(step===2){$('tapAlong').focus();runStage()}}
  // A timed tap: it lights whichever pad is pulsing. Off the beat, or on a pad already lit, nothing is lost.
  function tapAlong(){
    const beat=Tune.beatAt(performance.now()/1000),k=beat.inBar;
    if(!beat.onBeat){$('beatHint').textContent='Almost. Tap as a pad lights up. The pulse will come round again.';return}
    if(landed[k]){$('beatHint').textContent=`Beat ${k+1} is already singing. Listen for the quiet ones.`;return}
    landBeat(k);
  }
  function landBeat(k){
    landed[k]=true;beatCount=landed.filter(Boolean).length;
    $('beatPad'+(k+1)).classList.add('hit');$('beatCount').textContent=beatCount+'/4 beats';
    $('beatHint').textContent=beatCount<4?`${NEIGHBORS[beatCount-1]} joins in. ${4-beatCount} to go.`:'';
    playNow('lead',Tune.CALL[k],.5);
    if(beatCount===4)chantDone();
  }
  function chantDone(){
    state.chant=songPieces.join(' / ');if(state.step!==3)save();advance(3,4);
    const row=(i,who,line)=>`<div class="sing-row" id="singRow${i}"><small>${who}</small><strong>${safeText(line)}</strong></div>`;
    open('CHANT FORGE · ORIGINAL MUSIC','The town can sing it!',`${art('🎵')}<div class="singalong">${row(0,'JO CALLS',songPieces[0])}${row(1,'THE NEIGHBORS ANSWER',songPieces[0])}${row(2,'JO CALLS',songPieces[1])}${row(3,'THE NEIGHBORS ANSWER',songPieces[1])}<div class="sing-crowd" id="singCrowd" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><p>You made an original two-line chant. Jo starts teaching it to the neighbors. Their little feet find the beat.</p><div class="choices">${button('close',state.step>=4?'BACK TO THE TOWN':'TAKE THE WORDS TO THE PRINT SHOP','primary')}</div>`,'chant-finished');
    runStage();
  }
  // Keeps the pads pulsing while the player taps along, and the sing-along moving once the chant is done.
  // It follows the same shared beat as the music, and stops by itself when the panel changes.
  function runStage(){if(stageLoop)return;stageLoop=true;pulseKey='';requestAnimationFrame(stageFrame)}
  function stageFrame(){
    const tapping=sceneMode==='chant'&&songPieces.length===2,singing=sceneMode==='chant-finished';
    if(!tapping&&!singing){stageLoop=false;return}
    const p=Tune.pulseAt(performance.now()/1000),key=tapping?`t${p.inBar}${p.part<.45?1:0}`:`s${p.bar}${p.part<.5?1:0}`;
    if(key!==pulseKey){pulseKey=key;
      if(tapping)for(let i=0;i<4;i++)$('beatPad'+(i+1)).classList[i===p.inBar&&p.part<.45?'add':'remove']('now');
      else{for(let i=0;i<4;i++)$('singRow'+i).classList[i===p.bar?'add':'remove']('singing');$('singCrowd').classList[p.part<.5?'add':'remove']('up')}
    }
    requestAnimationFrame(stageFrame);
  }
  // P2.4 (draft): call-and-response practice at the Chant Forge, with the player's own chant. Build four bars, then tap
  // through them to hear Jo call and the neighbors answer. Replayable; it never changes the chant or the save.
  let bars=[],sung=0;
  const chantLines=()=>(state.chant||'').split(' / ');
  // Why the next bar can't go there, or '' if it can. A bar is [who, line]: 'c' Jo calls, 'a' the neighbors answer.
  const arrangeWhy=(list,[who,line])=>{const last=list[list.length-1];
    if(who==='a'&&!last)return 'Start with Jo. The neighbors can’t answer a call they haven’t heard.';
    if(who==='a'&&last[0]==='a')return 'The neighbors already answered. Jo calls next.';
    if(who==='a'&&last[1]!==line)return 'The neighbors answer with the line Jo just called. That echo is what makes it call and response.';
    if(who==='c'&&last&&last[0]==='c')return 'Jo called twice and nobody answered. A call needs its answer next.';
    return ''};
  const barRow=([who,line],i)=>`<div class="sing-row${i<sung?' singing':''}" id="arrRow${i}"><small>${who==='c'?'JO CALLS':'THE NEIGHBORS ANSWER'}</small><strong>${safeText(chantLines()[line])}</strong></div>`;
  function arrange(){bars=[];sung=0;arrangePanel('')}
  function arrangePanel(hint){const lines=chantLines(),done=bars.length===4;
    open('JO’S CHANT FORGE · ARRANGING','Call and response',
      `<p>${done?'Your arrangement. Tap through it, one bar at a time, and listen to Jo call and the neighbors answer.':`Build four bars from your chant. Jo calls a line; the neighbors answer it. <strong>Bar ${bars.length+1} of 4.</strong>`}</p><div class="singalong">${bars.map(barRow).join('')}</div>`+
      (done?`<button class="primary tap-along" data-act="arr-sing">${sung<4?`SING BAR ${sung+1}`:'SING IT AGAIN'}</button><p class="beat-hint" role="status" aria-live="polite">${sung<4?`${sung}/4 bars sung`:arrangeVerdict()}</p><div class="choices">${button('arrange','ARRANGE IT ANOTHER WAY','secondary')}${button('close','BACK TO THE TOWN','secondary')}</div>`
      :`<div class="choices">${[0,1].flatMap(l=>[['c',l],['a',l]]).map(([w,l])=>button(`arr:${w}${l}`,`${w==='c'?'JO CALLS':'NEIGHBORS ANSWER'}: “${safeText(lines[l])}”`)).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint}</p><div class="choices">${bars.length?button('arrange','CLEAR THE BARS','secondary'):''}</div>`),'arrange')}
  function arrangeVerdict(){const order=bars.filter(b=>b[0]==='c').map(b=>b[1]).join('');
    return order==='01'?'Jo: “The classic. That’s how I taught it.”':order==='10'?'Jo: “Second line first. Same words, a whole new shape.”':'Jo: “One line, twice. Easy to learn and impossible to forget.”'}
  const slogans=['LET THE BUS ROLL','OUR TOWN, OUR RIDE','NEIGHBORS OVER NONSENSE'];
  // P2.4 (draft): the volunteer roster in The Nest, from Chapter 2 on. Fill four jobs for a meeting from what each
  // neighbor said they can do; each job's need fits exactly one of them. Replayable; saves nothing.
  const HELPERS=[['Jax','“I can be there from six and lift anything. I am terrible with names.”'],
    ['Em','“I’ll come on the quarter-to-seven bus, and I’m happy to sit all evening. I never forget a name.”'],
    ['Ari','“I’ve got the ride-share van until the meeting starts.”'],
    ['Pip','“Everybody from homework club knows me. I can’t lift the big chairs, though.”']];
  const JOBS=[['Set out the chairs at six','someone there by six who can lift the big chairs',0],
    ['Bring neighbors who can’t walk there','someone with the ride-share van',2],
    ['Sign people in at the door','someone who knows everyone’s name',1],
    ['Run the kids’ corner','someone the kids already know from homework club',3]];
  let roster=[];
  function rosterStart(){roster=[];rosterPanel('')}
  function rosterPanel(hint){const job=JOBS[roster.length],people=HELPERS.map((h,i)=>`<div class="ledger-entry"><strong>${h[0]}${roster.includes(i)?` · ${JOBS[roster.indexOf(i)][0]}`:''}</strong><div>${h[1]}</div></div>`).join('');
    if(!job){open('THE NEST · VOLUNTEER ROSTER','The roster is up',`${art('☑')}${people}<div class="dialogue-line">Jax: “Four jobs, four people, nobody stuck doing the one thing they said they can’t. That is organizing.”</div><div class="choices">${button('roster','START A FRESH ROSTER','secondary')}${button('close','BACK TO THE NEST','primary')}</div>`,'roster');return}
    open('THE NEST · VOLUNTEER ROSTER','Who does what?',
      `<p>Tuesday’s meeting needs four jobs done. Read what each neighbor said, then pick who fits. <strong>${job[0]}</strong> needs ${job[1]}.</p>${people}<div class="choices">${HELPERS.map((h,i)=>roster.includes(i)?'':button(`helper:${i}`,h[0])).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint}</p><div class="count-pill">${roster.length}/${JOBS.length} jobs</div>`,'roster')}
  // P2.4 (draft): the proof table in the press room, once the first poster is up. Lay out a meeting flyer, one part at a
  // time; each weak choice says why. Sol then pulls a proof in the poster's own slogan and ink. Replayable; saves nothing.
  const FLYER=[['The headline','what people read from across the street',[
      ['PLEASE READ THIS ENTIRE FLYER VERY CAREFULLY','That is instructions, not a message. The headline is the part people read from across the street: lead with what you want.'],
      [null,''],
      ['bus stuff (details inside)','Small and vague. Nobody crosses the street for “stuff.” Lead with the message.']]],
    ['The details','what someone needs to show up',[
      ['Soon! Somewhere downtown!','Nobody can show up to “soon.” Say the day, the time and the place.'],
      ['Everyone must attend!','Nobody has to come, and saying so puts people off. Give the day, the time and the place, and let them choose.'],
      ['Council meeting · Tuesday, 7 pm · City Hall','']]],
    ['Who made it','how people know who to ask',[
      ['From your neighbors at The Nest',''],
      ['From the Office of the Mayor','The mayor did not make this. A flyer says honestly who made it, so people know who to ask.'],
      ['(leave it blank)','A flyer with no name on it looks like it has something to hide. Say who made it.']]]];
  let flyer=[];
  const flyerText=(part,i)=>FLYER[part][2][i][0]??(state.slogan||slogans[0]);
  function proofs(){flyer=[];proofPanel('')}
  function proofPanel(hint){const part=flyer.length;
    if(part===FLYER.length){const ink=inks[state.palette]||inks.sunshine;
      open('INK & TROUBLE · THE PROOF TABLE','A clean proof',`<div class="poster-preview" style="background:${ink[0]};color:${ink[1]}"><strong>${safeText(flyerText(0,flyer[0]))}</strong><div>${flyerText(1,flyer[1])}</div><div>${flyerText(2,flyer[2])}</div></div><div class="dialogue-line">Sol: “Readable from the bus stop, says when and where, and says who made it. That is the whole job.”</div><div class="choices">${button('proofs','PULL ANOTHER PROOF','secondary')}${button('close','BACK TO THE PRESS ROOM','primary')}</div>`,'proofs');return}
    const [name,what,opts]=FLYER[part];
    open('INK & TROUBLE · THE PROOF TABLE','Lay out a meeting flyer',
      `<p>Sol: “Tuesday’s council meeting needs a flyer. One part at a time.” <strong>${name}</strong>: ${what}.</p><div class="choices">${opts.map((o,i)=>button(`flyer:${i}`,safeText(flyerText(part,i)))).join('')}</div><p class="training-note"${hint?'':' hidden'}>${hint}</p><div class="count-pill">${part}/${FLYER.length} parts</div>`,'proofs')}
  const inks={sunshine:['#ffce76','#193e49'],mint:['#b4dac0','#244b53'],coral:['#e78f80','#fffbe4']};
  // again: the replayable workshop in the press room, which starts from the poster already up.
  function poster(again){open(again?'INK & TROUBLE · THE PRESS ROOM':'INK & TROUBLE · PRINT SHOP',again?'Print a fresh run':'Design a tiny revolution',
    `<p>Ms. Dot has exactly one rule: “If the mayor hates the poster, spell-check it twice.” Make something the whole neighborhood can stand behind.</p><div class="poster-workbench"><div class="poster-preview" id="posterPreview"><div class="poster-symbol">🚌</div><strong id="posterWords">${slogans[0]}</strong><div>✳ LITTLE MISCHIEF ✳</div></div><div class="poster-controls"><label for="slogan">THE MESSAGE</label><select id="slogan">${slogans.map((s,i)=>`<option value="${i}"${again&&s===state.slogan?' selected':''}>${s}</option>`).join('')}</select><label for="ink">THE INK</label><select id="ink">${[['sunshine','Sunshine yellow'],['mint','Garden mint'],['coral','Maximum coral']].map(([v,n])=>`<option value="${v}"${again&&v===state.palette?' selected':''}>${n}</option>`).join('')}</select>${again?button('reprint','REPRINT & REPOST','primary'):button('print','PRINT & POST','primary')}<small>Fictional advocacy art. No real names or political targets.</small></div></div>`, 'poster');updatePoster()}
  function updatePoster(){const p=$('posterPreview');if(!p)return;const ink=$('ink').value,idx=+$('slogan').value;p.style.background=inks[ink][0];p.style.color=inks[ink][1];$('posterWords').textContent=slogans[idx]}
  function rally(){open('THE LAST BUS · FINALE','A crowd at the bus stop',
    `${art('🚌','bus')}<p>Your crew arrives with posters and a chant. The mayor’s spokesman is already calling the gathering “an unauthorized festival of feelings.”</p><p>Several neighbors want to speak at the next council meeting. Then someone across the street begins throwing objects. You cannot tell who they are or why they’re doing it.</p>${gentle?'<p class="small-note">Take your time. Your crew is safe for now, and Jax will talk through whatever you choose.</p>':''}<p><strong>What does your crew do?</strong></p><div class="choices">${button('finale:care','Move away from the violence, help neighbors exit, and keep organizing through safer channels.')}${button('finale:regroup','Pause the action, regroup in a safe location, and plan the next lawful meeting.')}${button('finale:reckless','Stay close to the danger because retreat feels like defeat.')}</div>`, 'rally')}
  function ending(outcome){state.rally=true;state.crowd=outcome;advance(5,6);const care=outcome==='care';open('CHAPTER COMPLETE · YOUR TOWN CHANGES',care?'The bus route has a future':'Good trouble knows when to regroup',
    `${art('🌇','bus')}<p>The bus has not magically been saved overnight. But your neighbors have an organized group, a plan for public comment, a shared message, and a safer way forward.</p><div class="ledger-grid"><div class="ledger-stat"><small>NEW ALLIES</small><strong>+7</strong></div><div class="ledger-stat"><small>COMMUNITY VOICE</small><strong>Growing</strong></div></div><p class="dialogue-line">Jax: “It turns out we can be loud without being reckless. Incredible concept.”</p><p class="small-note">Your actions influence relationships and future chapters. The town remembers that you chose safety.</p><div class="choices">${button('journal','SEE YOUR TOWN LEDGER','primary')}${button('close','EXPLORE THE TOWN','secondary')}</div>`, 'ending')}
  function ledger(){const lines=[
    ['Met Jax',state.step>0,'You joined a neighborhood effort to defend the evening bus.'],
    ['Learned from the Freedom Riders',state.history>0,'Organized, courageous nonviolent direct action can force institutions to answer.'],
    ['Practiced nonviolence',state.training>0,'Choose observable safety cues, de-escalate, and leave when danger grows.'],
    ['Made an original chant',!!state.chant,state.chant||'Your voice is still waiting in the workshop.'],
    ['Posted a community message',state.poster,state.slogan||'The print shop has ink waiting.'],
    ['Regrouped safely at the bus',state.rally,state.rally?'A movement is bigger than a single gathering.':'The neighborhood waits.']
  ];
  // Chapter 2 appears in the ledger once Jax has started it.
  if(state.step>6)lines.push(
    ['Learned from the Montgomery bus boycott',state.step>7,'Ordinary people kept a city moving with carpools for 381 days, at real risk to themselves.'],
    ['Set up the ride-share board',state.step>8,'Volunteers can cover a few trips. They cannot replace a bus.'],
    ['Gathered three neighbor stories',state.step>11,'Em, Pip and Ms. Dot told you why the evening bus matters.'],
    ['Spoke at public comment',state.step>12,'Calm, true and specific. The council voted for a 90-day pilot bus.'],
    ['Met the first pilot bus',state.step>13,'The 7:15 runs. Now the town rides it and proves it is needed.']);
  // Chapter 3 appears once Jax has started the ninety days.
  if(state.step>14)lines.push(
    ['Started the ninety days',state.step>14,'The council will vote again. This time it wants numbers.'],
    ['Counted the riders honestly',state.step>15,'212 rides in four weeks, drawn from zero. Honest numbers are louder.'],
    ['Told the town on Radio Mischief',state.step>16,'Three facts anyone could check. No rumors.'],
    ['Found the money in the public records',state.step>17,'The evening service reserve: set aside for three years, never spent.'],
    ['Gathered co-signers',state.step>18,'One clear ask, five names.'],
    ['Won the final vote',state.step>19,'Five to nothing. The mayor says it was his idea.'],
    ['Rode Route 7',state.step>20,'Every evening, for everyone. Mischiefville keeps moving.']);
  const two=state.step>6?`<div class="ledger-stat"><small>CHAPTER 2 · PUBLIC COMMENT</small><strong>${Math.min(state.step-6,8)} / 8</strong></div>`:'';
  const three=state.step>14?`<div class="ledger-stat"><small>CHAPTER 3 · NINETY DAYS</small><strong>${state.step-14} / 7</strong></div>`:'';
  // DRAFT WORDING — awaiting Jason's audio review: the LAW LIBRARY, ADVOCATE WORKSHEET, THE CHOSEN COST and TOWN HEARING entry buttons below (section J legality scoring)
  open('THE TOWN LEDGER · PROGRESS','The things you changed',
    `<div class="ledger-grid"><div class="ledger-stat"><small>STORY CHAPTER</small><strong>${Math.min(state.step+1,6)} / 6</strong></div><div class="ledger-stat"><small>NONVIOLENT SKILLS</small><strong>${state.training?3:0} / 3</strong></div>${two}${three}</div>${lines.map(l=>`<div class="ledger-entry"><strong>${l[1]?'✓':'○'} ${l[0]}</strong><div>${safeText(l[2])}</div></div>`).join('')}${saveAlert()}${backupBox()}<p class="small-note">Save is stored locally on this device. The game does not collect information about you.</p><div class="choices">${CONTENT.roadmap?button('laws','LAW LIBRARY','secondary')+button('advocate','ADVOCATE WORKSHEET','secondary')+button('arrest-cost','THE CHOSEN COST','secondary')+button('hearing','TOWN HEARING','secondary'):''}${button('close','BACK TO MISCHIEFVILLE','primary')}${button('reset-confirm','START A NEW STORY','secondary')}</div>`, 'ledger')}
  // ---- Backup and restore -------------------------------------------------------------------
  const panelStatus=msg=>{const el=$('panelStatus');if(el)el.textContent=msg};
  const statusLine=()=>'<p id="panelStatus" class="panel-status" role="status" aria-live="polite"></p>';
  const chapterOf=story=>story.step>14?`Chapter 3 · ${story.step-14} / 7`:story.step>6?`Chapter 2 · ${story.step-6} / 8`:`${Math.min(story.step+1,6)} / 6`;
  const ALERTS={
    unreadable:['This browser’s saved story could not be read','It has not been changed or deleted, and this visit is not being saved over it.'],
    unavailable:['This browser is not letting Little Mischief save','You can keep playing, but progress will be lost when you leave unless you download a backup.'],
    conflict:['This story changed in another tab','This tab has stopped saving so it cannot overwrite the other one.'],
    write:['Your latest progress could not be saved','The last successful save is still stored. Download a backup to keep what you have done since.'],
    'later-chapter':['This story is from a longer version of Little Mischief','It reaches Chapter 2, which is not in this test version. It has not been changed, and this visit is not being saved over it.']
  };
  const saveAlert=()=>{const a=ALERTS[saveHold||(saveTrouble?'write':'')];return a?`<div class="save-alert" role="alert"><strong>${a[0]}</strong><div>${a[1]}</div><div class="choices">${button('save-help','WHAT CAN I DO?','secondary')}</div></div>`:''};
  const backupBox=()=>`<div class="backup-box"><strong>Keep your story safe</strong><p>Your progress is saved only in this browser on this device. A backup file lets you move your story to another browser or device, or keep a spare copy.</p><div class="choices">${button('backup-download','DOWNLOAD BACKUP','secondary')}${button('backup-restore','RESTORE BACKUP','secondary')}</div>${statusLine()}</div>`;
  function saveHelp(){
    const kind=saveHold||(saveTrouble?'write':'');
    if(!kind){ledger();return}
    const a=ALERTS[kind],download=button('backup-download',kind==='conflict'?'DOWNLOAD THIS TAB’S STORY AS A BACKUP':'DOWNLOAD A BACKUP OF THIS VISIT','secondary');
    const choices={
      unreadable:button('save-raw-download','DOWNLOAD THE UNREADABLE SAVE','secondary')+button('backup-restore','RESTORE A BACKUP','secondary')+button('reset-confirm','START A NEW STORY','secondary')+button('close','LOOK AROUND WITHOUT SAVING','primary'),
      unavailable:download+button('close','KEEP PLAYING WITHOUT SAVING','primary'),
      conflict:button('save-reload','RELOAD AND USE THE SAVED STORY','primary')+download+button('save-keep','KEEP THIS TAB’S STORY INSTEAD','danger secondary'),
      write:download+button('close','BACK TO MISCHIEFVILLE','primary'),
      'later-chapter':button('save-raw-download','DOWNLOAD THAT STORY AS A BACKUP','secondary')+button('reset-confirm','START A NEW STORY','secondary')+button('close','LOOK AROUND WITHOUT SAVING','primary')
    }[kind];
    const more={
      unreadable:'Nothing is lost yet. You can download the unreadable save to keep it, restore a backup file, or start a new story. Until you choose, nothing you do on this visit is saved.',
      unavailable:'This can happen in private browsing or when site storage is turned off. A backup file is the only way to keep this visit.',
      conflict:'Little Mischief keeps one story per browser. Reload to carry on from the story the other tab saved, or choose to keep this tab’s story instead, which replaces the other one.',
      write:'The browser may be out of storage space. The game will keep trying. A backup file keeps your story safe in the meantime.',
      'later-chapter':'You can download that story as a backup file and keep it for the full version, or start a new story here. Until you choose, nothing you do on this visit is saved.'
    }[kind];
    open('SAVING · YOUR STORY',a[0],`<p>${a[1]}</p><p>${more}</p><div class="choices">${choices}</div>${statusLine()}`,'save-help');
  }
  function downloadFile(name,content,type){
    try{const url=URL.createObjectURL(new Blob([content],{type})),link=$('backupLink');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);return true}catch(e){return false}
  }
  function downloadBackup(){
    const now=new Date(),name=`little-mischief-backup-${now.toISOString().slice(0,10)}.json`;
    panelStatus(downloadFile(name,Save.makeBackup(snapshot(),now),'application/json')?`Backup file created: ${name}. Keep it somewhere safe.`:'This browser could not create the backup file.');
  }
  // The file chooser is opened by the player's own click or key press. Nothing changes until they confirm.
  function chooseBackup(){const input=$('backupFile');input.value='';input.click()}
  const IMPORT_PROBLEMS={
    size:'That file is too big to be a Little Mischief backup.',
    read:'The browser could not read that file.',
    json:'That file is not a Little Mischief backup, or it has been damaged.',
    shape:'That file is not a Little Mischief story backup.',
    game:'That file is not a Little Mischief story backup.',
    format:'That file is not a Little Mischief story backup.',
    newer:'That backup was made by a newer version of Little Mischief. Update the game, then try again.',
    unsafe:'That file contains something a backup should never contain, so it was refused.',
    field:'Part of that backup is damaged or not allowed',
    chapter:'That backup reaches Chapter 2, which is not in this test version of Little Mischief.'
  };
  function importProblem(result){
    pendingImport=null;
    const why=IMPORT_PROBLEMS[result.reason]||IMPORT_PROBLEMS.shape;
    open('TOWN LEDGER · RESTORE A BACKUP','That file can’t be restored',`<p id="importProblem">${why}${result.reason==='field'&&result.field?` (${safeText(result.field)}).`:''}</p><p>Your current story has not been changed.</p><div class="choices">${button('backup-restore','CHOOSE A DIFFERENT FILE','secondary')}${button('journal','BACK TO THE TOWN LEDGER','primary')}</div>`,'restore-problem');
  }
  function importPreview(){
    const p=pendingImport,s=p.story,when=p.exportedAt?new Date(p.exportedAt).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'';
    const row=(label,value)=>`<div class="ledger-entry"><strong>${label}</strong><div>${safeText(value)}</div></div>`;
    open('TOWN LEDGER · RESTORE A BACKUP','Replace your current story?',
      `<p>This backup file was read and checked. Nothing has changed yet.</p><div class="ledger-grid"><div class="ledger-stat"><small>BACKUP CHAPTER</small><strong id="backupChapter">${chapterOf(s)}</strong></div><div class="ledger-stat"><small>YOUR CURRENT CHAPTER</small><strong id="currentChapter">${chapterOf(state)}</strong></div></div>${row('Next in the backup',quests[s.step][0])}${row('Chant in the backup',s.chant||'None yet')}${row('Poster in the backup',s.poster?(s.slogan||'Printed'):'None yet')}${when?row('Backup made',when):''}${p.legacy?row('File type','A save copied from an earlier build'):''}<p><strong>Restoring replaces the story saved in this browser, and it cannot be undone.</strong> To keep your current story, download a backup of it first.</p><div class="choices">${button('backup-confirm:'+p.token,'REPLACE MY STORY WITH THIS BACKUP','danger secondary')}${button('backup-download','DOWNLOAD MY CURRENT STORY FIRST','secondary')}${button('backup-restore','CHOOSE A DIFFERENT FILE','secondary')}${button('journal','KEEP MY CURRENT STORY','primary')}</div>${statusLine()}`,'restore-preview');
  }
  $('backupFile').addEventListener('change',()=>{
    const input=$('backupFile'),file=input.files&&input.files[0];if(!file)return;
    const token=++importToken;pendingImport=null; // a newly chosen file cancels any earlier preview
    if(file.size>Save.MAX_BYTES){importProblem({reason:'size'});return}
    let reader;try{reader=new FileReader()}catch(e){importProblem({reason:'read'});return}
    reader.onload=()=>{
      if(token!==importToken)return;
      const result=Save.parseBackup(typeof reader.result==='string'?reader.result:null,canStand);
      if(!result.ok){importProblem(result);return}
      if(result.story.step>6&&!CONTENT.chapter2){importProblem({reason:'chapter'});return}
      pendingImport={token,story:result.story,exportedAt:result.exportedAt,legacy:result.legacy};importPreview();
    };
    reader.onerror=()=>{if(token===importToken)importProblem({reason:'read'})};
    try{reader.readAsText(file)}catch(e){importProblem({reason:'read'})}
  });
  // The restored story is saved first. The live game only switches over once that save has succeeded.
  function restoreConfirmed(token){
    const p=pendingImport;pendingImport=null;
    if(!p||p.token!==token){ledger();panelStatus('Choose the backup file again.');return}
    const problem=persist(Save.serialize(p.story),true);
    if(problem){open('TOWN LEDGER · RESTORE A BACKUP','The backup could not be saved here',`<p>${problem==='read'?'This browser is not letting Little Mischief read its saved story, so the backup cannot be restored here.':'This browser could not save the restored story. It may be out of storage space.'}</p><p>Your current story has not been changed.</p><div class="choices">${button('journal','BACK TO THE TOWN LEDGER','primary')}</div>`,'restore-problem');return}
    saveHold='';heldRaw=null;saveTrouble=false;
    state=p.story;world.setState(state);update();
    open('TOWN LEDGER · STORY RESTORED','Your story is back',`${art('🗂️')}<p>The backup is now the story saved in this browser. You are at chapter ${chapterOf(state)}.</p><div class="dialogue-line">Next: ${safeText(quests[state.step][0])}</div><div class="choices">${button('journal','SEE YOUR TOWN LEDGER','primary')}${button('close','BACK TO MISCHIEFVILLE','secondary')}</div>`,'restored');
  }
  function guide(){open('HOW TO PLAY · ACCESSIBILITY','Your town, your pace',
    `${art('🧭')}<p>Explore anywhere. Follow the yellow marker for the main story. Workshops teach before the finale asks you to act.</p><div class="ledger-entry"><strong>Keyboard and mouse</strong><div>WASD or arrow keys: walk · Click the ground: walk there · Drag: rotate view · Q / R: rotate · Scroll or + / −: zoom · E: interact · Esc: close a panel</div></div><div class="ledger-entry"><strong>Phone / tablet</strong><div>Tap the ground to walk there, or use the arrows. Curved arrows turn the view, and so does dragging. Tap a person or sign nearby, or press ACT, to talk or look.</div></div><div class="ledger-entry"><strong>Comfort</strong><div>No countdowns, combat, punishment for mistakes, or required sound. You can close any panel and come back. If your device is set to reduce motion, the neighbors stand still instead of bouncing.</div></div>${CONTENT.roadmap?`<div class="ledger-entry"><strong>Gentler presentation: ${gentle?'on':'off'}</strong><div>A heads-up before real history, softer music, and calmer motion. The history itself is never changed.</div></div>`:''}<div class="choices">${CONTENT.roadmap?button('gentle',gentle?'TURN GENTLER PRESENTATION OFF':'TURN GENTLER PRESENTATION ON'):''}${button('close','GOT IT','primary')}</div>`, 'guide')}
  // What people and places say as the story moves on. Each entry starts at a chapter and lasts until the next.
  // DRAFT lines added in improvement-plan step 5 are marked in PROJECT-COORDINATION.md for Jason's review.
  const TALK={
    jax:[[0,'“Our crew is small. Which is fine. So are most really good kitchens.”','Jax coordinates volunteers, rides, and emergency cookies.'],
      [3,'“Jo says a good chant needs four beats. I say a good bus needs four wheels. We’re both right, which is rare for me.”','Jax is counting the days to the council meeting on a sticky note.'],
      [5,'“Everybody’s at the bus stop. Even Ari, who doesn’t do crowds, is currently doing a crowd.”','Jax has a clipboard now. Nobody gave Jax a clipboard.'],
      [6,'“Seven new neighbors on the sign-up sheet. Ari made a group chat. Ari swore never to make another group chat.”','The crew is planning what to say at public comment.'],
      [7,'“The Stacks has a second mural. The librarians painted it overnight. Librarians are terrifying.”','Jax is drafting a speech on the back of a bus timetable.'],
      [12,'“Public comment is three minutes each. I have timed my breathing.”','Jax keeps checking the City Hall clock.'],
      [14,'“A real bus. With real wheels. I may cry on it.”','Jax got the first ticket. It was free. Jax framed it anyway.'],
      [15,'“Ari has the tally. Ari always has the tally.”','Jax is counting buses that go past. It is one bus. Jax keeps counting it.'],
      [17,'“The radio played us between a polka and the weather. We have arrived.”','Jax is humming the polka.'],
      [19,'“Five names on one page. That’s a choir.”','Jax is practicing the report in the mirror of a parked car.'],
      [21,'“Route 7. Every evening. I may cry on it again.”','Jax has a season pass. Jax framed that too.']],
    jo:[[0,'“I brought a ukulele, three stubborn rhymes, and absolutely no permission slip.”','Jo turns community ideas into original songs and chants.'],
      [4,'“Pip has been singing our chant in the café line. Loudly. The barista is now part of the movement.”','Jo is teaching the chant to anyone who stands still long enough.'],
      [5,'“Take the posters to the bus stop. A chant with no posters is just a very confident choir.”','Jo is tuning up for the bus stop.'],
      [6,'“Loud, kind, and home before dark. My mother would be thrilled.”','Jo is already writing a second verse. The Chant Forge is open if you want to make another.'],
      [8,'“I wrote a ride-share jingle. It goes ‘beep beep, neighbor.’ That is the whole jingle.”','Jo is humming in the key of carpool.'],
      [14,'“Everybody sing for the driver! Not too loud. Okay, a bit loud.”','Jo is leading the bus stop in song.'],
      [21,'“I wrote a verse for Route 7. It rhymes ‘seven’ with ‘seven.’ It’s a choice.”','Jo is leading the stop in the new verse.']],
    shopkeeper:[[0,'“The mayor buys expensive stationery to write letters complaining about posters.”','Ms. Dot runs the print shop and refuses to make boring flyers.'],
      [5,'“Your poster is up on three walls and one very patient post.”','Ms. Dot is cleaning ink off everything, including the cat.'],
      [6,'“The mayor’s office called to order a poster. I told them we were sold out. We were not sold out.”','Ms. Dot has framed the first print.'],
      [12,'“I printed the council agenda. I fixed three typos. On their copy.”','Ms. Dot is wearing her good apron.'],
      [14,'“The mayor ordered a poster. I said yes this time. It says I ♥ BUSES. He picked the font.”','Ms. Dot is printing pilot route timetables.'],
      [20,'“IT WAS MY IDEA, in 72-point type. He ordered two hundred.”','Ms. Dot is laughing too hard to print straight.']],
    kid:[[0,'“Is cancelling the bus the same as cancelling my math homework? Asking for a friend.”','Pip is too young for the campaign but knows exactly who needs a ride.'],
      [4,'“I learned the chant in one try. My big brother has heard it forty times since. He’s very supportive.”','Pip is humming. Pip is always humming now.'],
      [5,'“I’m too young to speak at council, so I’m in charge of holding the sign straight. It’s a big job.”','Pip is holding the sign very straight.'],
      [6,'“Does this mean I can take the bus to the library by myself? …With a grown-up. I know. I know.”','Pip has drawn a bus on the back of the sign.'],
      [11,'“Did you write down the laundromat part? Make sure they know about the dryers.”','Pip is practicing a serious face for the council.'],
      [14,'“I rode the bus to the library. With a grown-up. It was the best four minutes of my life.”','Pip has a library card and a bus pass, side by side.'],
      [18,'“Homework club has eleven kids now. I counted. Twice. Ari taught me.”','Pip is carrying a very small clipboard.'],
      [21,'“Route 7 forever. Or at least till I’m old. Like twelve.”','Pip is waving at the bus with both arms.']],
    neighbor:[[0,'“I can make tea, fix bikes, and run the signup sheet. I will not make another group chat.”','Ari maintains the neighborhood garden and ride-share board.'],
      [4,'“Jo taught us the chant. I can confirm it is stuck in my head forever.”','Ari has started tapping the beat on the garden fence.'],
      [5,'“I don’t do crowds. This is fine. This is a small crowd. A crowd-ette.”','Ari brought tea for everyone, as promised.'],
      [6,'“I made a group chat. Don’t look at me.”','The group chat already has a rule about bus puns. Nobody follows it.'],
      [9,'“Nine trips covered. It works! It is also exhausting. That is why we need a bus.”','Ari is color-coding the ride board.'],
      [14,'“I muted the ride-share group chat. Out of joy.”','Ari is waving at the bus driver.'],
      [16,'“The chart is up. People keep stopping to look at it. One man saluted it.”','Ari has started a second tally, of people looking at the first one.'],
      [21,'“I’m keeping the tally going. Every season. I promised the council. Also I like it.”','Ari has a new clipboard. It is laminated.']],
    elder:[[0,'“When I was your age, we saved a park with folding chairs and an extremely loud brass band.”','Em remembers how small neighborhood actions add up.'],
      [4,'“That chant has a good bounce. Ours had a tuba. You’ve got heart instead, which is lighter to carry.”','Em is keeping time with one foot.'],
      [5,'“Bring water, know your way home, and look after the person next to you. That’s most of organizing.”','Em has done this before.'],
      [6,'“The bus isn’t saved yet. But look at everybody. That’s how it starts.”','Em is smiling like someone who saw this coming.'],
      [10,'“Speak slowly, look at the council, and bring water. Same rules as always.”','Em has saved seats in the front row.'],
      [14,'“That’s how it starts. I told you.”','Em is first in line for the 7:15.'],
      [17,'“Records requests. We used to do those on paper, with a lot of waiting. Bring a sandwich.”','Em has done this before, too.'],
      [21,'“I don’t need a flashlight on the way home anymore. The owl is furious.”','Em rides Route 7 to the clinic every evening.']],
    billboard:[[0,'“Only I can make the buses late on time!” — Mayor Blustermore','You can critique a silly sign without needing to throw anything at it.'],
      [2,'“Walking is free, and so is my opinion!” — Mayor Blustermore','The sign has been repainted. Somebody at City Hall is nervous.'],
      [4,'“Music should be enjoyed quietly, alone, in a soundproof room.” — Mayor Blustermore','The mayor has heard the chant.'],
      [5,'“This billboard is not a poster. It is a civic monument.” — Mayor Blustermore','The mayor has seen the posters.'],
      [6,'“I have scheduled a meeting about all these meetings.” — Mayor Blustermore','The mayor has noticed the crowd.'],
      [7,'“Public comment is a wonderful tradition that I am considering cancelling.” — Mayor Blustermore','The billboard looks a little sweaty.'],
      [13,'“I have always supported buses. Always.” — Mayor Blustermore','Freshly repainted. The paint is still wet.'],
      [16,'“Numbers are just opinions with a calculator.” — Mayor Blustermore','Someone has drawn a tiny honest chart in the corner.'],
      [20,'“Route 7 was my idea.” — Mayor Blustermore','Nobody has corrected the billboard. Everybody knows.']],
    history:[[0,'A mural records the Freedom Rides of 1961.','Its three stops are painted on the plaza. Walk onto one to read it.']],
    rehearsal:[[0,'The Nest has a training space.','Being prepared is a skill, not a personality.']],
    chant:[[0,'Jo has an original music workshop.','The mayor has already complained about the rhyme scheme.']], // from step 3 on, the forge opens the chant workshop itself
    poster:[[0,'Ms. Dot is keeping the print shop open.','Nonviolent mischief looks especially good in coral ink.']],
    rally:[[0,'The bus stop is waiting.','One well-organized crew can make a difference.'],
      [6,'The crew’s banner is still up.','Next stop: public comment at the council meeting.'],
      [14,'The 7:15 pilot bus is running.','Ninety days to show the town needs it.'],
      [21,'Route 7 runs every evening.','The timetable says so, in Ms. Dot’s best ink.']],
    history2:[[0,'The Stacks has a second mural.','It tells how Montgomery, Alabama kept moving during the 1955–56 bus boycott.']],
    rides:[[0,'The ride-share board is still blank.','Ari is looking for thumbtacks.'],[9,'The ride-share board is full of names and arrows.','A few trips covered for now. A bus would cover everyone.'],
      [15,'Ari’s tally sheet is clipped to the board.','Four weeks of rides, counted one at a time.'],[16,'The honest chart is pinned to the board.','Bars from zero. More riders every week.']],
    radio:[[0,'Radio Mischief. The ON AIR light is off.','The station plays mostly polka and weather.'],[17,'Radio Mischief is playing your segment again.','Someone requested it twice. It was Jax.']],
    lou:[[0,'“Radio Mischief, 96.1. Polka, weather, and whatever the town needs to hear. Mostly polka.”','Lou has run the station for thirty years, mostly alone, mostly cheerfully.'],
      [17,'“Your segment got more calls than the polka hour. Do not tell the polka hour.”','Lou is filing your three facts under KEEP.'],
      [21,'“I play the Route 7 chant every evening at 7:14. One minute before the bus. Tradition.”','Lou has a new jingle, and it is yours.']],
    roster:[[0,'A blank roster on a clipboard.','The crew has not planned a meeting yet.']],
    cabinet:[[0,'The public records cabinet. Every drawer is labeled.','The clerk can help you ask for the right one.']],
    proofs:[[0,'The proof table. Test prints are pinned up to dry.','Sol checks every flyer here before a big run.']],
    phones:[[0,'The call-in phones are quiet.','Lou only opens the lines after a segment airs.']],
    mic:[[0,'The microphone is off. A sticky note says: “Check your facts. Then check them again. — Lou”','The ON AIR sign is dark.'],[17,'The microphone is off. Your segment is still on the playlist.','The ON AIR sign is dark, for now.']],
    rosa:[[0,'“Toast? Coffee? Gossip? Only two of those are free.”','Rosa runs Sunny Side Café and knows everyone’s order.'],
      [19,'“The letter is framed by the till. Customers read it while they wait. Some of them sign the frame.”','Rosa is buttering toast with great purpose.'],
      [21,'“The 7:15 crowd comes in at 7:05 for toast now. Route 7 is good for business.”','Rosa has added a Route 7 special. It is toast.']],
    counter:[[0,'The café counter. There is a jar labeled TIPS and a jar labeled BUS FUND.','The bus fund jar has four dollars and a button in it.'],[19,'The counter. The letter is framed by the till.','Five names, one ask, and a toast crumb.']],
    printer:[[0,'“I run the late shift. The press is loud, the ink is everywhere, and I love it.”','Sol is one of Ms. Dot’s two late-shift printers.'],
      [12,'“Ms. Dot told the council about my walk home. I’ve never been in a speech before.”','Sol is pretending not to be pleased.'],
      [14,'“I take the 7:15 now. I get home before my soup goes cold. Life-changing soup.”','Sol rides the bus home after every shift.'],
      [21,'“Route 7 every evening. I printed the timetable myself. No typos. Ms. Dot checked twice.”','Sol has ink on one ear and doesn’t know it.']],
    press:[[0,'The big press is Ms. Dot’s pride and joy.','Design your first poster with her in the print yard, and the press room is yours.']],
    printshop:[[0,'Ink & Trouble’s door.','The press room is inside.']],
    librarian:[[0,'“Shh. Kidding. This is a loud library. Homework club is on Tuesdays and Thursdays.”','Ines runs The Stacks and painted both murals with the homework club.'],
      [8,'“The boycott mural took three nights and one very brave ladder.”','Ines has paint on both sleeves.'],
      [14,'“Homework club has a waiting list now. The bus brings them. I am buying more chairs.”','Ines is counting chairs.'],
      [21,'“Eleven kids on Tuesdays. Pip keeps the tally. Pip learned from Ari.”','Ines has framed Pip’s tally sheet.']],
    shelf:[[0,'The history shelf is mostly empty.','Start with the mural in the square; its binder will be here after.']],
    mats:[[0,'Practice mats.','The Nonviolence Academy rehearsal happens outside first. After that, practice here as often as you like.']],
    stacks:[[0,'The Stacks’ door.','The reading room is inside.']],
    cityhall:[[0,'City Hall’s side door.','The council offices are inside.']],
    clerk:[[0,'“Public records are public. People forget that. I do not.”','The clerk keeps the records desk out front and the files in here.'],
      [18,'“Nobody had asked to see the transit binder in three years. I may have cried a little. Professionally.”','The clerk has started a sign-up sheet for records requests. It has two names.'],
      [21,'“Three more records requests this month. Democracy is very good for my filing.”','The clerk is alphabetizing with joy.']],
    agenda:[[0,'COUNCIL AGENDA. Item 1: approve the minutes. Item 2: cancel the evening bus. Item 3: a fountain shaped like the mayor.','Public comment is open at every meeting. Hardly anyone knows.'],
      [7,'NEXT MEETING: public comment on the evening bus. Three minutes per speaker. All welcome.','Someone has written “EVEN US!” underneath, in Jax’s handwriting.'],
      [13,'PASSED, 4 to 1: a 90-day pilot evening bus. TABLED: the fountain.','The mayor’s “no” is marked “procedural.”'],
      [19,'TONIGHT: the final vote on the evening bus. Public comment first.','The ninety days are up.'],
      [20,'PASSED, 5 to 0: Route 7, every evening. TABLED, again: the fountain.','The fountain has been tabled eleven times. It is a record.']],
    mayordesk:[[0,'A stack of gold-edged envelopes and a draft letter: “Dear Citizens, buses are a fad.”','It is a very large desk for a very small letter.'],
      [7,'A draft letter: “Dear Citizens, public comment is a wonderful tradition that I am reviewing.”','Several words are crossed out. One of them was “cancel.”'],
      [13,'A new draft letter: “Dear Citizens, I have always supported buses.” The word “always” is underlined three times.','The gold envelopes are running low.'],
      [20,'A draft speech, with a title page: “Route 7: My Idea.”','Ms. Dot has already been asked to print two hundred copies.']],
    nest:[[0,'The Nest’s door.','Crew headquarters is inside.']],
    records:[[0,'The records desk at City Hall.','Anyone can ask to see the town’s public records.'],[18,'The transit binder is back on its shelf.','The clerk has put a bookmark at the evening service reserve.']],
    cafe:[[0,'Sunny Side Café. It smells like toast.','Rosa, who runs it, knows everyone, and everyone’s order.'],[19,'Sunny Side Café. The letter is framed by the till.','Five names, one ask, and a toast crumb.']],
    council:[[0,'City Hall. The chamber doors are closed.','Public comment happens at council meetings.'],[13,'The council chamber is empty now.','Somebody left a note on the podium: “Good speech.”'],
      [19,'The council chamber. Tonight is the final vote.','The ninety days are up.'],[20,'The council chamber is empty again.','Five to nothing. The note on the podium now says “Good report.”']],
    // Hillside (P2.1, draft lines): what Route 7 changed at the other end of the line.
    route7:[[0,'Route 7, every evening.','It goes up to Hillside and back.']],
    nurse:[[0,'“Our evening shift used to be me, a kettle and a very long wait. Now the bus brings the patients and the volunteers.”','Nurse Bea runs the evening clinic.']],
    clinic:[[0,'The evening clinic. The lights are on and the waiting room is full of people who did not have to walk.','A sign on the door: “Open until the last bus. The last bus is late now.”']],
    owl:[[0,'The owl looks at the bus. The owl looks at you. The owl does not approve of any of this.','Em’s owl. It used to have the whole road to itself.']],
    lookout:[[0,'From the bench you can see the whole square, the lit-up bus stop and City Hall’s one bright window.','Somebody has carved “R7 ♥” into the armrest. Probably Jax.']]
  };
  // Where the neighbors are on their errands (P2.3, draft lines).
  const ERRANDS={kid:[0,'“Homework club! Ines lets me use the good markers if I finish my fractions first.”','Pip is on the way into The Stacks.'],
    neighbor:[0,'“Coffee first. Then the ride board. Then, honestly, more coffee.”','Ari is on the way to the café.'],
    elder:[0,'“Lou lets me read the weather on the afternoon show. I make it very dramatic.”','Em is waiting outside Radio Mischief.']};
  world.onErrands=away=>setNotice(away?'Errand time. Pip heads to The Stacks, Ari to the café, Em to Radio Mischief.':'The neighbors wander back to the square.',3200);
  // Without the draft lines, everyone keeps their first (FOUNDATIONv11) line.
  const talkFor=id=>{if(world.away(id)&&ERRANDS[id])return ERRANDS[id];const list=TALK[id];if(!list)return null;let line=list[0];if(CONTENT.draftLines)for(const l of list)if(state.step>=l[0])line=l;return line};
  // P3.5 (draft lines): after Chapter 1, a few neighbors notice the choices the save already holds. Nothing new is saved.
  const INK_TALK={sunshine:'Sunshine yellow. The bees keep landing on it.',mint:'Garden mint. Calm, classy, faintly refreshing.',coral:'Maximum coral. The mayor’s office asked if it could be “less coral.” It cannot.'};
  const reaction=id=>{if(!CONTENT.draftLines||state.step<6||world.away(id))return '';const first=(state.chant||'').split(' / ')[0];
    if(id==='shopkeeper'&&state.poster)return `Ms. Dot taps your poster: “${safeText(state.slogan)}.” ${INK_TALK[state.palette]||''}`;
    if(id==='jo'&&first)return `Jo is humming “${safeText(first)}” and swears it is a coincidence.`;
    if(id==='neighbor'&&state.slogan)return `Ari is wearing a pin with your slogan on it: ${safeText(state.slogan)}.`;
    if(id==='jax'&&state.crowd)return state.crowd==='care'?'Jax still tells people how the crew helped neighbors get clear at the bus stop.':'Jax has stuck a “regroup spot” sign on the planning wall. Just in case.';
    return ''};
  function ambient(id,p){
    const l=talkFor(id)||[0,'“Hello from Mischiefville!”','Every place has a story.'],r=reaction(id);
    open('MISCHIEFVILLE · EXPLORATION',p.name||'Around town',`<div class="dialogue-line">${l[1]}</div><p>${l[2]}</p>${r?`<p class="small-note">${r}</p>`:''}<div class="choices">${button('close','KEEP WALKING','primary')}</div>`, 'ambient')}
  // A small side activity (P2.3, draft): water the square's planters. Session only; it adds no save field.
  const watered=new Set();
  function water(id){const all=world.targets().filter(t=>t.name==='Planter').length;
    if(watered.has(id)){setNotice('Already watered. The petunias look smug.',2200);return}
    watered.add(id);setNotice(watered.size<all?`Watered. ${watered.size} of ${all} planters on the square.`:'Every planter on the square is watered. The bees have filed a thank-you note.',3200)}
  function interact(id,p){const s=state.step;
    if(p&&p.name==='Planter'){water(id);return}
    if(p&&p.door&&world.enterRoom(id)){update();setNotice(world.room.open?`Route 7 drops you at ${world.room.name}. ${world.touch?'Tap':'Walk to'} the bus shelter to ride back.`:`Inside ${world.room.name}.${world.touch?' Tap the door':' Walk to the door'} to go back out.`,3500);return}
    if(id==='shelf'){if(s>=2)readingRoom();else ambient(id,p);return}
    if(id==='mats'){if(s>=3)rehearsal();else ambient(id,p);return}
    if(id==='wall'){ledger();return}
    if(id==='press'){if(s>=5)poster(true);else ambient(id,p);return}
    if(id==='proofs'){if(s>=5)proofs();else ambient(id,p);return}
    if(id==='cabinet'){if(s>=18)cabinet();else ambient(id,p);return}
    if(id==='roster'){if(s>=6)rosterStart();else ambient(id,p);return}
    if(id==='phones'){if(s>=17)phones();else ambient(id,p);return}
    if(id==='exit'){const was=world.room;world.leaveRoom();update();if(was)setNotice(was.open?'Route 7 brings you back to the square.':`Back outside ${was.name}.`,2500);return}
    const beat=BEATS.find(b=>b[1]===s&&b[0].includes(id));if(beat){beat[2]();return}
    if(id==='chant'&&(s===3||s>3&&CONTENT.roadmap)){chant();return} // after the first chant, the forge is a workshop you can come back to
    ambient(id,id==='jax'?{name:'Jax'}:p)}
  // The scene registry (P3.6): [the places, the story step, the scene that moves the story on from that step].
  // A new chapter adds rows here and goals in world.js townGoal(); tests/town.cjs checks the two agree.
  const BEATS=[
    [['jax'],0,jax],[['history'],1,history],[['rehearsal'],2,rehearsal],[['jo'],3,chant],[['shopkeeper','poster'],4,()=>poster()],[['rally'],5,rally],
    [['jax'],6,()=>CONTENT.chapter2?chapterTwo():testEnd()],[['history2'],7,boycott],[['rides','neighbor'],8,rides],
    ...STORIES.map((t,k)=>[[t[0]],9+k,()=>story(k)]),[['council'],12,council],[['rally'],13,pilotBus],
    [['jax'],14,chapterThree],[['rides','neighbor'],15,()=>chart('')],[['mic'],16,radio],[['records'],17,()=>records('')],
    [['counter'],18,()=>cafe('')],[['council'],19,finalVote],[['rally'],20,routeSeven]];
  world.onInteract=interact;
  let lastNearby='';world.onNearby=p=>{let el=$('interact');if(p){const name=p.name||p.id;el.classList.remove('hidden');$('interactLabel').textContent=p.id==='jax'?'Talk to Jax':name;if(lastNearby!==p.id){lastNearby=p.id;el.setAttribute('aria-label','Interact with '+name);announce(`${name} is nearby. ${world.touch?'Press ACT':'Press E'} to interact.`)}}else{lastNearby='';el.classList.add('hidden')}};
  // The pointer at the screen edge shows which way the next stop is whenever its marker is out of view.
  let goalKey='';
  world.onGoal=g=>{
    const el=$('goalPointer'),key=g?`${g.id}|${Math.round(g.x)}|${Math.round(g.y)}|${Math.round(g.angle*40)}`:'';
    if(key===goalKey)return;goalKey=key;
    if(!g){el.classList.add('hidden');return}
    $('goalPointerLabel').textContent=g.name;el.classList.remove('hidden');
    const half=(el.offsetWidth||170)/2;
    el.style.left=Math.max(half+8,Math.min(world.w-half-8,g.x))+'px';el.style.top=g.y+'px';
    $('goalArrow').style.transform=`rotate(${g.angle.toFixed(3)}rad)`;el.dataset.goal=g.id;el.dataset.angle=g.angle.toFixed(3);
  };
  // Walking onto a painted mural stop shows that stop's history card, once each time you step on.
  let onStop=-1;
  world.onFrame=()=>{const k=world.muralStopAt();if(k===onStop)return;onStop=k;if(k<0)return;const c=HISTORY_CARDS[k];setNotice(`${c[0]} · ${c[1]}. ${c[2]}`,7000)};
  if(world.touch){$('interactKey').textContent='TAP';$('interactSub').textContent='Tap here, or press ACT'}
  $('interact').addEventListener('click',()=>world.tryInteract());
  // The interact prompt is also a keyboard button: Tab to it, then Enter or Space.
  $('interact').addEventListener('keydown',e=>{if(e.repeat||(e.key!=='Enter'&&e.key!==' '&&e.key!=='Spacebar'))return;e.preventDefault();e.stopPropagation?.();world.tryInteract()});$('mobileAction').addEventListener('click',()=>world.tryInteract());
  $('startButton').addEventListener('click',()=>{hasStarted=true;world.started=true;world.paused=false;$('introModal').classList.remove('visible');$('introModal').classList.add('hidden');$('world').focus();update();setNotice(state.step===0?(world.touch?'Welcome to Mischiefville. Tap the ground near Jax to walk there, then tap Jax.':'Welcome to Mischiefville. Walk to Jax, then press E or ACT.'):`Welcome back to Mischiefville. Next: ${quests[state.step][0]}.`,4600);if(saveHold)saveHelp()});
  $('closePanel').addEventListener('click',close);
  if(document.body)document.body.classList.toggle('gentle',gentle);
  // The title screen is a dialog: keyboard focus starts on its one button and Tab stays there, because the
  // top-bar buttons behind it cannot be clicked until the game starts either.
  $('introModal').addEventListener('keydown',e=>{if(e.key==='Tab'&&$('introModal').classList.contains?.('visible')){e.preventDefault();$('startButton').focus()}});
  if($('introModal').classList.contains?.('visible'))$('startButton').focus({preventScroll:true});
  // Escape closes an open panel, like the × button. Tab and Shift+Tab stay inside the open panel.
  $('panelModal').addEventListener('keydown',e=>{
    if(e.key==='Escape'||e.key==='Esc'){e.preventDefault();close();return}
    if(e.key!=='Tab')return;
    const all=[...$('panelModal').querySelectorAll('button:not(:disabled),a[href],select,input:not([tabindex="-1"])')].filter(el=>el.offsetParent!==null||el===document.activeElement);
    if(!all.length)return;const first=all[0],last=all[all.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  });
  if(CONTENT.build&&$('buildLabel'))$('buildLabel').textContent=CONTENT.build==='beta candidate'?'Test version · Chapter 1 · thank you for playtesting':'';
  $('helpButton').addEventListener('click',guide);$('journalButton').addEventListener('click',ledger);
  // The button always shows whether sound is on. Sound starts off.
  const syncSound=()=>{const b=$('soundToggle');b.textContent=world.mute?'♪':'♫';b.setAttribute('aria-label',world.mute?'Enable sound':'Mute sound');b.setAttribute('title',world.mute?'Sound is off':'Sound is on');b.setAttribute('aria-pressed',String(!world.mute));b.classList[world.mute?'add':'remove']('is-muted')};
  syncSound();
  $('soundToggle').addEventListener('click',()=>{const on=world.mute;setSound(on);if(world.mute!==on)setNotice(on?'Sound on':'Sound off')});
  // ---- Sound -----------------------------------------------------------------------------------
  // Nothing here makes or prepares any sound until the player turns sound on. After that one shared
  // AudioContext plays everything, a beat at a time, a fraction of a second ahead.
  const band={ctx:null,out:null,warm:null,noise:null,timer:null,next:0};
  const hz=note=>440*Math.pow(2,(note-69)/12);
  const bandMode=()=>!hasStarted?'quiet':sceneMode==='chant'&&songPieces.length===2?'groove':sceneMode==='chant-finished'?'show':'town';
  // Jo's pulse and the sing-along are the main event; the town's tune sits lower, and lower still behind a panel.
  const volume=()=>(gentle?.6:1)*(bandMode()!=='town'?.3:world.paused?.1:.2);
  function soundReady(){
    if(band.ctx)return true;
    const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return false;
    try{
      const ctx=new AudioCtx(),squash=ctx.createDynamicsCompressor(),out=ctx.createGain(),warm=ctx.createBiquadFilter();
      out.gain.value=0;out.connect(squash);squash.connect(ctx.destination);warm.type='lowpass';warm.frequency.value=1400;warm.connect(out);
      const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.4),ctx.sampleRate),data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      Object.assign(band,{ctx,out,warm,noise});return true;
    }catch(e){return false}
  }
  function tone(type,freq,when,seconds,peak,attack,to){
    const o=band.ctx.createOscillator(),g=band.ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,when);
    g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(peak,when+attack);g.gain.exponentialRampToValueAtTime(.0001,when+seconds);
    o.connect(g);g.connect(to||band.out);o.start(when);o.stop(when+seconds+.05);return o;
  }
  function hiss(when,seconds,peak,kind,freq){
    const src=band.ctx.createBufferSource(),f=band.ctx.createBiquadFilter(),g=band.ctx.createGain();src.buffer=band.noise;f.type=kind;f.frequency.value=freq;
    g.gain.setValueAtTime(peak,when);g.gain.exponentialRampToValueAtTime(.0001,when+seconds);src.connect(f);f.connect(g);g.connect(band.out);src.start(when);src.stop(when+seconds+.02);
  }
  const VOICES={
    bass:(t,n,s)=>{tone('sine',hz(n),t,s,.5,.012);tone('triangle',hz(n),t,s*.7,.1,.012)},
    chords:(t,n,s)=>{tone('triangle',hz(n),t,s,.06,.35);tone('sine',hz(n)*1.004,t,s,.05,.4)},
    bell:(t,n)=>{tone('sine',hz(n),t,.9,.11,.004);tone('sine',hz(n)*2.01,t,.35,.03,.004)},
    kick:t=>{tone('sine',120,t,.22,.7,.004).frequency.exponentialRampToValueAtTime(46,t+.14)},
    clap:t=>{hiss(t,.11,.3,'bandpass',1500);hiss(t+.012,.09,.18,'bandpass',1900)},
    shaker:t=>hiss(t,.045,.05,'highpass',6000),
    tick:(t,n)=>tone('sine',hz(n),t,.07,.2,.002),
    lead:(t,n,s)=>{tone('triangle',hz(n),t,Math.max(.2,s*.92),.24,.015);tone('sine',hz(n)*2,t,Math.max(.15,s*.6),.045,.015)},
    crowd:(t,n,s)=>{for(const detune of [-.008,0,.009])tone('sawtooth',hz(n)*(1+detune),t,Math.max(.25,s*.95),.06,.05,band.warm)}
  };
  function scheduleBeats(){
    if(world.mute||!band.ctx)return;
    const now=performance.now()/1000,shift=band.ctx.currentTime-now;
    if(band.next*Tune.BEAT<now)band.next=Math.ceil(now/Tune.BEAT);
    while(band.next*Tune.BEAT-now<.3){
      const start=band.next*Tune.BEAT+shift;
      for(const e of Tune.beatEvents(band.next,bandMode(),state.step,landed))if(!(gentle&&e.voice==='shaker'))VOICES[e.voice](start+e.at*Tune.BEAT,e.note,e.beats*Tune.BEAT);
      band.next++;
    }
  }
  const playNow=(voice,note,seconds)=>{if(!world.mute&&band.ctx)VOICES[voice](band.ctx.currentTime+.005,note,seconds)};
  const chime=()=>{if(!world.mute&&band.ctx)[72,76,79].forEach((note,i)=>VOICES.bell(band.ctx.currentTime+.03+i*.09,note))};
  const tuneVolume=()=>{if(!world.mute&&band.ctx)band.out.gain.setTargetAtTime(volume(),band.ctx.currentTime,.08)};
  function setSound(on){
    if(on&&!soundReady()){setNotice('This browser cannot play sound.');on=false}
    world.mute=!on;syncSound();
    if(on){if(band.ctx.resume)band.ctx.resume();band.out.gain.setTargetAtTime(volume(),band.ctx.currentTime,.05);band.next=0;if(!band.timer)band.timer=setInterval(scheduleBeats,50);scheduleBeats()}
    else if(band.ctx){band.out.gain.setTargetAtTime(0,band.ctx.currentTime,.03);clearInterval(band.timer);band.timer=null;setTimeout(()=>{if(world.mute&&band.ctx.suspend)band.ctx.suspend()},400)}
  }
  // A hidden tab makes no sound. It is also saved the moment it is hidden, because phones often switch apps or
  // close a tab without ever sending pagehide. The usual save guards apply (a held or conflicting story is not written).
  if(document.addEventListener)document.addEventListener('visibilitychange',()=>{if(document.hidden)save();if(!band.ctx||world.mute)return;if(document.hidden){if(band.ctx.suspend)band.ctx.suspend()}else if(band.ctx.resume)band.ctx.resume()});
  $('panelContent').addEventListener('change',e=>{if(e.target.matches('#slogan,#ink'))updatePoster()});
  // Tapping along feels right only if it counts the moment the finger or key goes down, not when it lifts.
  const tapping=()=>sceneMode==='chant'&&songPieces.length===2;
  $('panelContent').addEventListener('pointerdown',e=>{if(tapping()&&e.target.closest('[data-act="tap"]')){tapGuard=performance.now();tapAlong()}});
  $('panelModal').addEventListener('keydown',e=>{if(!tapping()||e.repeat||(e.key!==' '&&e.key!=='Spacebar'))return;const on=e.target.closest('button,a,select,input');if(on&&on.id!=='tapAlong'&&on.id!=='closePanel')return;e.preventDefault();tapGuard=performance.now();tapAlong()});
  $('panelContent').addEventListener('click',e=>{
    const h=e.target.closest('.history-stop[data-history]');if(h&&sceneMode==='history'){
      const i=+h.dataset.history,cards=JSON.parse($('panelContent').dataset.history);historyCards.add(i);h.classList.add('visited');$('historyReveal').innerHTML=`<strong>${cards[i][0]} · ${cards[i][1]}</strong><p>${cards[i][2]}</p>`;if(historyCards.size===3)$('historyNext').innerHTML=button(historyAct,'BRING THE LESSON HOME','primary');return;
    }
    const b=e.target.closest('[data-act]');if(!b)return;
    const act=b.dataset.act;
    if(act==='close'){close();return}
    if(act==='mural-go'){if(pendingMural)showMural(...pendingMural);pendingMural=null;return}
    if(act==='gentle'){setGentle(!gentle);tuneVolume();guide();setNotice(gentle?'Gentler presentation on':'Gentler presentation off');return}
    if(act==='join'){advance(0,1);close();return}
    if(act==='read:frri'){history();return}
    if(act==='read:mgm'){if(state.step>=8)boycott();return}
    if(act==='read:504'){if(state.step>=14)sitIn();return}
    if(act==='read:alca'){if(state.step>=14)alcatraz();return}
    if(act==='read:delano'){if(state.step>=14)delano();return}
    if(act==='portal-done'){close();return}
    if(act==='history-done'){state.history=1;advance(1,2);close();return}
    if(act==='chapter-two'){if(CONTENT.chapter2)advance(6,7);close();return}
    if(act==='boycott-done'){advance(7,8);close();return}
    if(act==='chapter-three'){advance(14,15);close();return}
    if(act.startsWith('chart:')){const c=CHARTS[+act.split(':')[1]];if(!c)return;if(c[2]){chart(c[2]+' Pick another chart.');settle();return}
      advance(15,16);open('RIDE-SHARE BOARD · THE HONEST CHART','Honest numbers are louder',`${art('📊')}<p>The chart goes up on the board, bars starting from zero. Four weeks, 212 rides, more every week.</p><div class="dialogue-line">Ari: “No tricks needed. It just goes up. I love it when numbers behave.”</div><div class="choices">${button('close','TAKE THE NUMBERS TO RADIO MISCHIEF','primary')}</div>`,'charted');return}
    if(act.startsWith('verdict:')){const c=callNow();if(act.slice(8)!==c[1]){callMiss=true;callPanel('Not quite. '+c[2]+' Pick again.','');settle();return}
      if(!callMiss)callRight++;callMiss=false;callAt++;if(callAt<3){callPanel('',c[2]);settle();return}
      open('RADIO MISCHIEF · CALL-IN HOUR','Every call checked',`${art('☎')}<p class="small-note">✓ ${c[2]}</p><p>${callRight} of 3 called right the first time.</p><div class="dialogue-line">Lou: “Not one rumor got past this desk. Same time next week?”</div><div class="choices">${button('callin-again','TAKE THE NEXT THREE CALLS','primary')}${button('close','HANG UP','secondary')}</div>`,'callin');return}
    if(act==='callin-again'){callRound++;phones();return}
    if(act.startsWith('fact:')){const i=+act.split(':')[1],f=FACTS[i];if(!f||radioPicks.includes(i))return;if(f[1]){radioPanel(f[1]+' Pick a different fact.');settle();return}
      radioPicks.push(i);if(radioPicks.length<3){radioPanel('');settle();return}
      advance(16,17);open('RADIO MISCHIEF · ON THE AIR','The phone lines light up',`${art('📻')}<p>Lou reads your three facts right after the weather, which was “cloudy, with a chance of buses.” Then the phones start ringing.</p><div class="dialogue-line">A caller: “I didn’t know there was an evening bus. I’m riding it tomorrow.”</div><div class="dialogue-line">Another caller: “This is the mayor’s office. The mayor would like everyone to know he has always supported buses. Always.”</div><p>Then the question everyone asks: can the town afford to keep it? That answer is in the public records.</p><div class="choices">${button('close','GO TO THE RECORDS DESK AT CITY HALL','primary')}</div>`,'on-air');return}
    if(act.startsWith('ride:')){const [,r,d]=act.split(':').map(Number),rider=RIDERS[r];if(!rider||ridesMatched[r])return;
      if(rider[2]!==d){ridePanel(`${DRIVERS[d][0]} goes ${DRIVERS[d][1]}. ${rider[0]} needs a ride to ${rider[1]}. Try another driver.`);settle();return}
      ridesMatched[r]=true;if(ridesMatched.every(Boolean)){advance(8,9);open('RIDE-SHARE BOARD · EVERYONE COVERED','Nobody gets stranded',`${art('🚗')}<p>Every rider has a driver, for now. Ari steps back and squints at the board.</p><div class="dialogue-line">Ari: “It works. It also takes four volunteers, a van, a hatchback and a tricycle to do what one bus did. That is our speech.”</div><div class="choices">${button('close','GO HEAR THE NEIGHBORS’ STORIES','primary')}</div>`,'rides-done');return}
      ridePanel('');settle();return}
    if(act.startsWith('story:')){const i=+act.split(':')[1];advance(9+i,10+i);close();setNotice(`Story ${i+1} of 3 written down.${i<2?' Follow the golden pointer to the next one.':' Time for City Hall.'}`,4000);return}
    if(act.startsWith('point:')){const i=+act.split(':')[1],p=POINTS[i];if(!p||councilPicks.includes(i))return;if(p[1]){councilPanel(p[1]+' Pick a different point.');settle();return}
      councilPicks.push(i);if(councilPicks.length===3)councilRound=0;councilPanel('');settle();return}
    if(act.startsWith('reply:')){const o=INTERRUPTS[councilRound]?.options[+act.split(':')[1]];if(!o)return;if(o[1]){councilPanel(o[1]+' Try a calmer answer.');settle();return}
      if(councilRound<INTERRUPTS.length-1){councilRound++;councilPanel('');settle();return}
      advance(12,13);open('CITY HALL · THE VOTE','A 90-day pilot bus',`${art('🗳️')}<p>The council talks for a long time. Then it votes, four to one, for a 90-day pilot evening bus. The one “no” is the mayor, who says he is “voting no in favor of yes, procedurally.”</p><div class="dialogue-line">Em, from the front row: “Speak slowly, look at the council, bring water. Told you.”</div><div class="choices">${button('close','MEET THE FIRST BUS','primary')}</div>`,'voted');return}
    if(act.startsWith('record:')){const r=RECORDS[+act.split(':')[1]];if(!r)return;if(r[1]){records(r[1]+' Ask for the record that answers your question.');settle();return}
      advance(17,18);open('CITY HALL · THE TRANSIT BUDGET','A line nobody reads',`${art('📑')}<p>The clerk brings a thick binder. Halfway through, under “Transit,” there is a line called <strong>Evening service reserve</strong>. It has been set aside for evening buses for three years, and nobody has spent it.</p><div class="dialogue-line">The clerk: “It covers most of a year. A regional transit grant could cover the rest, if the council applies. Nobody ever asks to see this binder.”</div><p>Now the town needs to ask for it, together, in writing.</p><div class="choices">${button('close','WRITE THE LETTER AT THE CAFÉ','primary')}</div>`,'records-found');return}
    if(act.startsWith('ask:')){const a=ASKS[+act.split(':')[1]];if(!a)return;if(a[1]){cafe(a[1]+' Write a different ask.');settle();return}
      advance(18,19);open('SUNNY SIDE CAFÉ · THE LETTER','Five names, one ask',`${art('✍️')}<p>One clear ask, one page. By lunch it has five names on it:</p><ul class="cosigners">${COSIGNERS.map(c=>`<li>✓ ${c}</li>`).join('')}</ul><div class="dialogue-line">Rosa: “I signed it twice. Once for the café, once for the toast.”</div><div class="choices">${button('close','TAKE IT TO THE FINAL VOTE','primary')}</div>`,'letter');return}
    if(act.startsWith('report:')){const i=+act.split(':')[1];if(!REPORT[i]||i<reportDone)return;if(i!==reportDone){finalPanel(`Not yet. ${REPORT_WHY[reportDone]}`);settle();return}
      reportDone++;if(reportDone===REPORT.length)finalRound=0;finalPanel('');settle();return}
    if(act.startsWith('winter:')){if(act==='winter:0'){finalPanel('Ari would honestly try. But it is not an answer to the question. Give a real answer.');settle();return}
      advance(19,20);open('CITY HALL · THE FINAL VOTE','Five to nothing',`${art('🗳️')}<p>The council votes five to nothing to keep Route 7 running every evening, paid from the evening service reserve, and to apply for the regional grant.</p><p>The fifth “yes” is the mayor. He says he is voting yes “because, as everyone knows, it was my idea.”</p><div class="dialogue-line">Ms. Dot, under her breath: “I’ll print that on a poster.”</div><div class="choices">${button('close','TO THE BUS STOP','primary')}</div>`,'final-voted');return}
    if(act.startsWith('train:')){const i=+act.split(':')[1],t=training[trainingRound];if(i!==t.best&&!CONTENT.draftRehearsal){document.querySelector?.('.training-note')?.remove();const note=document.createElement('p');note.className='training-note';note.textContent='Try another response. Our crew wants a plan that keeps people safe without escalating.';b.after(note);announce(note.textContent);b.disabled=true;b.closest?.('.choices')?.querySelector('button:not(:disabled)')?.focus();return}if(i!==t.best){const o=t.options[i];document.querySelector('.training-note')?.remove();$('crewRow').outerHTML=crewRow(o[2]);const note=document.createElement('p');note.className='training-note';note.textContent=`${o[3]} Try another response.`;b.closest('.choices').after(note);note.scrollIntoView?.({block:'nearest'});announce(note.textContent);b.disabled=true;b.closest('.choices').querySelector('button:not(:disabled)')?.focus();return}trainingResponses.push(i);if(trainingRound<2){trainingRound++;trainingPanel();setNotice(t.reply,3000)}else{state.training=3;advance(2,3);open('NONVIOLENCE ACADEMY · SKILL EARNED','Keep your crew safe',`${art('🛡️')}<p>Three rehearsals completed. You practiced staying grounded, refusing invitations to violence, and choosing a safe exit when necessary.</p><p><strong>Remember:</strong> recognize actions and risk, not supposed “infiltrator” identities.</p><div class="choices">${button('close',state.step>3?'BACK TO THE NEST':'FIND JO AT THE CHANT FORGE','primary')}</div>`,'trained')}return}
    if(act.startsWith('lyric:')){songPieces.push(chantSets[songPieces.length][+act.split(':')[1]]);chantPage();return}
    if(act==='chant-reset'){chant();return}
    if(act==='proofs'){if(state.step>=5)proofs();return}
    if(act==='cabinet'){if(state.step>=18)cabinet();return}
    if(act.startsWith('cabinet:')){const q=QUESTIONS[asked],r=q&&q[1][+act.split(':')[1]];if(!r)return;if(r[1]){cabinetPanel(r[1]+' Pick another record.','');settle();return}
      asked++;cabinetPanel('',`${r[0]}: that answers it.`);settle();return}
    if(act==='roster'){if(state.step>=6)rosterStart();return}
    if(act.startsWith('helper:')){const i=+act.split(':')[1],job=JOBS[roster.length];if(!job||!HELPERS[i]||roster.includes(i))return;
      if(i!==job[2]){rosterPanel(`${HELPERS[i][0]} said: ${HELPERS[i][1]} “${job[0]}” needs ${job[1]}. Pick someone else.`);settle();return}
      roster.push(i);rosterPanel('');settle();return}
    if(act.startsWith('flyer:')){const part=FLYER[flyer.length],o=part&&part[2][+act.split(':')[1]];if(!o)return;if(o[1]){proofPanel(o[1]+' Pick another.');settle();return}
      flyer.push(+act.split(':')[1]);proofPanel('');settle();return}
    if(act==='arrange'){if(state.step>=4&&state.chant)arrange();return}
    if(act.startsWith('arr:')){const bar=[act[4],+act[5]];if(bars.length>=4||!chantLines()[bar[1]])return;const why=arrangeWhy(bars,bar);if(why){arrangePanel(why);settle();return}
      bars.push(bar);playNow(bar[0]==='c'?'lead':'crowd',Tune.CALL[bars.length-1]-(bar[0]==='c'?0:12),.5);arrangePanel('');settle();return}
    if(act==='arr-sing'){if(bars.length<4)return;if(sung>=4)sung=0;const [who]=bars[sung];playNow(who==='c'?'lead':'crowd',Tune.CALL[sung]-(who==='c'?0:12),.6);sung++;arrangePanel('');settle();return}
    if(act.startsWith('beat:')){const i=+act.split(':')[1];if(i!==landed.indexOf(false)+1){setNotice('Follow the beat: 1, 2, 3, 4.');return}landBeat(i-1);return} // untimed: the pads in order, at any pace
    if(act==='tap'){if(performance.now()-tapGuard>350)tapAlong();return} // a click that follows a press already counted is ignored
    if(act==='sound-on'){setSound(true);b.disabled=true;b.textContent=world.mute?'SOUND IS NOT AVAILABLE HERE':'SOUND IS ON';if(tapping())$('tapAlong').focus();return} // focus goes back so Space taps straight away
    if(act==='reprint'){const i=+$('slogan').value;state.slogan=slogans[i];state.palette=$('ink').value;update();open('THE PRESS ROOM · FRESH INK','A fresh run',`${art('🪧')}<p>Sol hangs the new prints to dry, and Pip runs one out to the notice board. It now says <strong>${safeText(state.slogan)}</strong>.</p><div class="dialogue-line">Sol: “Same message, new coat. Posters get tired too.”</div><div class="choices">${button('close','BACK TO THE PRESS ROOM','primary')}</div>`,'reprinted');return}
    if(act==='print'){const i=+$('slogan').value;state.slogan=slogans[i];state.palette=$('ink').value;state.poster=true;advance(4,5);open('POSTER PRESS · MESSAGE POSTED','That is some fine ink',`${art('🪧')}<p>Your message — <strong>${safeText(state.slogan)}</strong> — now hangs on the town notice board.</p><div class="dialogue-line">Ms. Dot: “The mayor will hate it. More importantly, the neighbors can read it.”</div><div class="choices">${button('close','MEET EVERYONE AT THE BUS STOP','primary')}</div>`,'printed');return}
    if(act.startsWith('finale:')){const c=act.split(':')[1];if(c==='reckless'){open('THE LAST BUS · REHEARSAL','The situation is getting dangerous',`${art('⚠️')}<p>Staying near thrown objects risks injury and unwanted involvement. There is no bonus for danger, and no shame in leaving.</p><p>The game pauses here so your crew can choose how to protect people.</p><div class="choices">${button('try-finale','CHOOSE A SAFER RESPONSE','primary')}</div>`,'warning');return}ending(c);return}
    if(act==='try-finale'){rally();return}
    if(act==='journal'){ledger();return}
    if(act==='hearing'){const L=window.MischiefLegality;if(!L||typeof L.hearingPanel!=='function')return;const h=L.hearingPanel();if(!h||typeof h.eyebrow!=='string'||typeof h.title!=='string'||typeof h.html!=='string')return;open(h.eyebrow,h.title,h.html,h.sceneId);return}
    if(act==='laws'){const L=window.MischiefLegality;if(!L||typeof L.lawsPanel!=='function')return;const h=L.lawsPanel();if(!h||typeof h.eyebrow!=='string'||typeof h.title!=='string'||typeof h.html!=='string')return;open(h.eyebrow,h.title,h.html,h.sceneId);return}
    if(act==='advocate'){const L=window.MischiefLegality;if(!L||typeof L.advocatePanel!=='function')return;const h=L.advocatePanel();if(!h||typeof h.eyebrow!=='string'||typeof h.title!=='string'||typeof h.html!=='string')return;open(h.eyebrow,h.title,h.html,h.sceneId);return}
    if(act==='arrest-cost'){const L=window.MischiefLegality;if(!L||typeof L.arrestPanel!=='function')return;const h=L.arrestPanel(0);if(!h||typeof h.eyebrow!=='string'||typeof h.title!=='string'||typeof h.html!=='string')return;open(h.eyebrow,h.title,h.html,h.sceneId);return}
    if(act==='cost:arrest'){const L=window.MischiefLegality;if(!L||typeof L.arrestPanel!=='function')return;const h=L.arrestPanel(1);if(!h||typeof h.eyebrow!=='string'||typeof h.title!=='string'||typeof h.html!=='string')return;open(h.eyebrow,h.title,h.html,h.sceneId);return}
    if(act==='problem'){const L=window.MischiefLegality;if(!L||typeof L.problemPanel!=='function')return;const h=L.problemPanel();if(!h||typeof h.eyebrow!=='string'||typeof h.title!=='string'||typeof h.html!=='string')return;open(h.eyebrow,h.title,h.html,h.sceneId);return}
    if(act==='reset-confirm'){open('TOWN LEDGER · NEW STORY','Start from the beginning?',`<p>This clears only this game’s local progress. It does not change any other files.</p>${heldRaw!==null?(saveHold==='later-chapter'?'<p>The saved story from the longer version will be replaced. Download it as a backup first if you might want it.</p>':'<p>The saved story this browser could not read will be replaced. Download it first if you might want it.</p>'):''}<div class="choices">${button('reset','YES, START OVER','danger')}${button('journal','KEEP MY CURRENT STORY','secondary')}</div>`,'reset-confirm');return}
    if(act==='reset'){const problem=persist(Save.serialize({...initial(),started:true}),true);if(!problem){saveHold='';heldRaw=null;saveTrouble=false}state=initial();world.setState(state);hasStarted=true;world.started=true;update();close();setNotice(problem?'A fresh start, but this browser could not save it.':'A fresh start. Jax is waiting.',problem?7000:3000);return}
    if(act==='backup-download'){downloadBackup();return}
    if(act==='backup-restore'){chooseBackup();return}
    if(act.startsWith('backup-confirm:')){restoreConfirmed(+act.split(':')[1]);return}
    if(act==='save-help'){saveHelp();return}
    if(act==='save-raw-download'){if(saveHold==='later-chapter'){let held=null;try{held=Save.readStory(JSON.parse(heldRaw),null)}catch(e){}const now=new Date(),name=`little-mischief-backup-${now.toISOString().slice(0,10)}.json`;panelStatus(held&&held.ok&&downloadFile(name,Save.makeBackup(held.story,now),'application/json')?`Backup file created: ${name}. It keeps the whole story, Chapter 2 included.`:'This browser could not create the file.');return}panelStatus(downloadFile('little-mischief-unreadable-save.txt',heldRaw||'','text/plain')?'The unreadable save was downloaded exactly as stored.':'This browser could not create the file.');return}
    if(act==='save-reload'){location.reload();return}
    if(act==='save-keep'){const problem=persist(Save.serialize(snapshot()),true);if(problem){panelStatus('This browser could not save this tab’s story. Nothing was changed.');return}saveHold='';saveTrouble=false;ledger();panelStatus('This tab’s story is now the saved one.');return}
  });
  // Virtual controls: pointer release works even if pointer leaves a button.
  const release=()=>{world.mobileMove=null;world.mobileRotate=0};
  document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);world.mobileMove=b.dataset.move});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release)});
  document.querySelectorAll('[data-rotate]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);world.mobileRotate=+b.dataset.rotate});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release)});
  window.addEventListener('pointerup',release);
  // Don't interrupt a page refresh with a forced start: the visitor chooses Play.
  // A stored story that cannot be read or understood is left exactly as it is. The player decides what happens to it.
  const stored=readRaw();
  if(!stored.ok)saveHold='unavailable';
  else if(stored.raw!==null){
    lastRaw=stored.raw;
    let data;try{data=JSON.parse(stored.raw)}catch(e){data=undefined}
    const result=Save.readStory(data,canStand);
    // A story from a longer build (it reaches Chapter 2) is kept exactly as stored. This build shows the end of
    // Chapter 1 and saves nothing over it until the player decides.
    if(result.ok&&result.story.step>6&&!CONTENT.chapter2){saveHold='later-chapter';heldRaw=stored.raw;state={...result.story,step:6}}
    else if(result.ok)state=result.story;else{saveHold='unreadable';heldRaw=stored.raw}
  }
  world.setState(state);update();
  window.addEventListener('pagehide',save);
  // Another tab or window saved a different story: stop saving here so this tab cannot overwrite it.
  window.addEventListener('storage',e=>{if(e.key!==null&&e.key!==SAVE)return;const now=readRaw();if(saveHold||!now.ok||now.raw===lastRaw)return;holdSaves('conflict')});
  setInterval(()=>{if(hasStarted&&!world.paused)save()},8000);
})();
/* Offline play: after one visit the game opens without a connection (sw.js; the story and its backups are not touched). Only on a
   website; on this computer's own address only when a test asks, so files being worked on never come from a kept copy. */
try{if(typeof navigator!=='undefined'&&'serviceWorker' in navigator&&(location.protocol==='https:'||(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]offline-test/.test(location.search))))navigator.serviceWorker.register('./sw.js').catch(()=>{})}catch(e){/* offline play is an extra */}
