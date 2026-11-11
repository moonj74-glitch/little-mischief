/* LITTLE MISCHIEF — Phase 1 playable vertical slice. All names and audio original.
 * This is a fictional town; the Freedom Riders history is nonfiction and sourced.
 */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const world=new window.MischiefWorld($('world'));
  const SAVE='little-mischief-foundation-v11';
  const initial=()=>({step:0,poster:false,rally:false,chant:'',slogan:'',palette:'sunshine',training:0,history:0,crowd:'',x:1,z:5,started:false});
  let state=initial(),toastTimer=null,sceneMode='',beatCount=0,historyCards=new Set(),trainingRound=0,trainingResponses=[],songPieces=[],hasStarted=false;
  const quests=[
    ['Meet Jax at the square','Follow the glowing marker to the blue-jacketed neighbor.'],
    ['Investigate the history mural','See how the Freedom Riders confronted segregation in 1961.'],
    ['Train for nonviolent action','Visit the Nonviolence Academy at The Nest.'],
    ['Make a chant with Jo','Find the yellow music marker by the plaza.'],
    ['Design the bus poster','Visit the Poster Press near Ink & Trouble.'],
    ['Gather at the last bus stop','Choose how your neighbors respond under pressure.'],
    ['Explore Mischiefville freely','The town has changed. Open the ledger to see the story.']
  ];
  const source='https://www.nps.gov/frri/learn/historyculture.htm';
  const safeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const setNotice=(s,time=3000)=>{clearTimeout(toastTimer);$('toast').textContent=s;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),time)};
  const save=()=>{try{const p=world.getPlayer();localStorage.setItem(SAVE,JSON.stringify({...state,x:p.x,z:p.z,started:hasStarted}))}catch(e){/* private browsing */}};
  const update=()=>{const q=quests[Math.min(state.step,6)];$('questText').textContent=q[0];$('questHint').textContent=q[1];world.step=state.step;world.poster=state.poster;world.slogan=slogans.includes(state.slogan)?state.slogan:'';world.rally=state.rally;save()};
  const advance=(from,to)=>{if(state.step===from){state.step=to;update();setNotice(to===6?'Mischiefville noticed. The story continues.':'New chapter unlocked. Follow the golden marker.')}};
  const open=(eyebrow,title,html,mode)=>{sceneMode=mode||'';world.paused=true;world.keys.clear();world.mobileMove=null;world.mobileRotate=0;$('panelEyebrow').textContent=eyebrow;$('panelTitle').textContent=title;$('panelContent').innerHTML=html;$('panelModal').classList.remove('hidden');$('panelModal').classList.add('visible');$('closePanel').focus()};
  const close=()=>{$('panelModal').classList.remove('visible');$('panelModal').classList.add('hidden');world.paused=false;sceneMode='';$('world').focus()};
  const button=(action,label,cls='choice')=>`<button class="${cls}" data-act="${action}">${label}</button>`;
  const art=(icon,css='')=>`<div class="story-art ${css}" aria-hidden="true">${icon}</div>`;
  const finish=(what,copy)=>`<div class="result"><div class="result-check" aria-hidden="true">✳</div><h3>${what}</h3><p>${copy}</p>${button('close','BACK TO THE TOWN','primary')}</div>`;
  function jax(){open('THE NEST · YOUR CREW','Meet Jax',
    `${art('🚌','bus')}<div class="dialogue-line">“Mayor Blustermore just cancelled the evening bus. Apparently getting home is now a ‘luxury lifestyle choice.’”</div><p>Jax wants the neighbors to save their route. But first: learn the history, practice keeping people safe, and make some joyful, very stubborn noise.</p><p class="small-note">This is an original fictional story about community organizing, inspired by real nonviolent movements. There are no punches, weapons, or arrest trophies.</p><div class="choices">${button('join','“I’m in. Let’s make a plan.”')}</div>`, 'jax')}
  function history(){historyCards=new Set();const cards=[
    ['1947','Journey of Reconciliation','An earlier interracial bus journey tested a Supreme Court ruling against segregation on interstate buses.','🚌'],
    ['May 1961','Freedom Rides begin','An interracial group organized by CORE departed Washington, D.C. to challenge segregation in interstate bus facilities.','✊'],
    ['1961','Nonviolence and change','Riders faced racist attacks and arrests. Their courage helped bring federal action requiring interstate bus and terminal integration.','📣']
  ];
  open('THE STACKS · LIVING HISTORY','Three stops, one courageous road',
    `${art('🚌','bus')}<p>You’re at the community history mural. Tap the three stops on the map to uncover a real story of nonviolent resistance.</p><div class="history-track">${cards.map((c,i)=>`<button class="history-stop" data-history="${i}"><strong>${c[0]}</strong><span>${c[3]}</span><small>${c[1]}</small></button>`).join('')}</div><div id="historyReveal" class="history-reveal" aria-live="polite">Choose a stop to begin the journey.</div><p class="small-note">Historical source: <a href="${source}" target="_blank" rel="noopener noreferrer">National Park Service, Freedom Riders National Monument</a>. The game does not equate our fictional bus campaign with the danger faced by civil-rights activists.</p><div id="historyNext" class="choices"></div>`, 'history');
    $('panelContent').dataset.history=JSON.stringify(cards);
  }
  const training=[
    {title:'An insult from across the street',prompt:'Someone shouts at your crew and tries to pull you into a shouting match. Your job is to keep people together.',options:[['A','Take a breath, check in with the crew, and keep the agreed message.'],['B','Run at the heckler to make them stop.'],['C','Shout personal insults back until they leave.']],best:0,reply:'Good. You cannot control the heckler, but you can control your own group’s response.'},
    {title:'An invitation to make it violent',prompt:'A stranger says throwing bricks will finally get attention. You know nothing about their motives.',options:[['A','Accuse the stranger of being an undercover officer.'],['B','Do not join, tell your crew to move away, and prioritize an exit route.'],['C','Throw something smaller to show you mean business.']],best:1,reply:'Right. Respond to observable dangerous behavior; do not guess people’s identity or affiliation.'},
    {title:'The crowd changes',prompt:'You see projectiles flying and people running. The group no longer feels safe.',options:[['A','Stay to prove that you are fearless.'],['B','Push toward the people throwing things.'],['C','Use the planned route to leave, help anyone who needs assistance, and regroup somewhere safe.']],best:2,reply:'Exactly. Leaving a dangerous scene can protect people and preserve the movement.'}
  ];
  function rehearsal(){trainingRound=0;trainingResponses=[];trainingPanel()}
  function trainingPanel(){const t=training[trainingRound];open('THE NEST · NONVIOLENCE ACADEMY',`Rehearsal ${trainingRound+1} of ${training.length}`,
    `${art(trainingRound===0?'🫶':trainingRound===1?'⚠️':'🧭')}<p><strong>${t.title}</strong></p><p>${t.prompt}</p><div class="choices">${t.options.map((o,i)=>button(`train:${i}`,`${String.fromCharCode(65+i)}. ${o[1]}`)).join('')}</div><p class="small-note">Practice is voluntary. In real life, laws vary by place and circumstances; learn local rules and seek qualified legal help when needed.</p>`, 'train')}
  const chantSets=[
    ['A bus for everybody!','The streets belong to all!','Keep the wheels of justice rolling!'],
    ['Keep our neighbors moving!','No more last-bus blues!','Show up, speak out, stay kind!']
  ];
  function chant(){songPieces=[];beatCount=0;chantPage()}
  function chantPage(){let step=songPieces.length;const piece=step<2?`<p>Build your own chant. Choose <strong>line ${step+1}</strong>; then perform it by tapping the four beat pads.</p><div class="mini-grid">${chantSets[step].map((s,i)=>`<button class="tile" data-act="lyric:${i}">${safeText(s)}</button>`).join('')}</div>`:`<div class="chant-preview">“${safeText(songPieces[0])}”<br>“${safeText(songPieces[1])}”</div><p>Keep time for four beats. Rhythm is visual as well as audible; sound is optional.</p><div class="rhythm-row">${[1,2,3,4].map(i=>`<button class="beat" data-act="beat:${i}" aria-label="Beat ${i}">${i}</button>`).join('')}</div><div class="count-pill" id="beatCount">${beatCount}/4 beats</div><p class="small-note">Tap each beat in order. Try different words if you like.</p>`;
    open('JO’S CHANT FORGE · ORIGINAL MUSIC','Make some useful noise',
      `${art('🎶')}${piece}<div class="choices">${button('chant-reset','START AGAIN','secondary')}</div>`, 'chant')}
  const slogans=['LET THE BUS ROLL','OUR TOWN, OUR RIDE','NEIGHBORS OVER NONSENSE'];
  const inks={sunshine:['#ffce76','#193e49'],mint:['#b4dac0','#244b53'],coral:['#e78f80','#fffbe4']};
  function poster(){open('INK & TROUBLE · PRINT SHOP','Design a tiny revolution',
    `<p>Ms. Dot has exactly one rule: “If the mayor hates the poster, spell-check it twice.” Make something the whole neighborhood can stand behind.</p><div class="poster-workbench"><div class="poster-preview" id="posterPreview"><div class="poster-symbol">🚌</div><strong id="posterWords">${slogans[0]}</strong><div>✳ LITTLE MISCHIEF ✳</div></div><div class="poster-controls"><label for="slogan">THE MESSAGE</label><select id="slogan">${slogans.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select><label for="ink">THE INK</label><select id="ink"><option value="sunshine">Sunshine yellow</option><option value="mint">Garden mint</option><option value="coral">Maximum coral</option></select>${button('print','PRINT & POST','primary')}<small>Fictional advocacy art. No real names or political targets.</small></div></div>`, 'poster');updatePoster()}
  function updatePoster(){const p=$('posterPreview');if(!p)return;const ink=$('ink').value,idx=+$('slogan').value;p.style.background=inks[ink][0];p.style.color=inks[ink][1];$('posterWords').textContent=slogans[idx]}
  function rally(){open('THE LAST BUS · FINALE','A crowd at the bus stop',
    `${art('🚌','bus')}<p>Your crew arrives with posters and a chant. The mayor’s spokesman is already calling the gathering “an unauthorized festival of feelings.”</p><p>Several neighbors want to speak at the next council meeting. Then someone across the street begins throwing objects. You cannot tell who they are or why they’re doing it.</p><p><strong>What does your crew do?</strong></p><div class="choices">${button('finale:care','Move away from the violence, help neighbors exit, and keep organizing through safer channels.')}${button('finale:regroup','Pause the action, regroup in a safe location, and plan the next lawful meeting.')}${button('finale:reckless','Stay close to the danger because retreat feels like defeat.')}</div>`, 'rally')}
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
  open('THE TOWN LEDGER · PROGRESS','The things you changed',
    `<div class="ledger-grid"><div class="ledger-stat"><small>STORY CHAPTER</small><strong>${Math.min(state.step+1,6)} / 6</strong></div><div class="ledger-stat"><small>NONVIOLENT SKILLS</small><strong>${state.training?3:0} / 3</strong></div></div>${lines.map(l=>`<div class="ledger-entry"><strong>${l[1]?'✓':'○'} ${l[0]}</strong><div>${safeText(l[2])}</div></div>`).join('')}<p class="small-note">Save is stored locally on this device. The game does not collect information about you.</p><div class="choices">${button('close','BACK TO MISCHIEFVILLE','primary')}${button('reset-confirm','START A NEW STORY','secondary')}</div>`, 'ledger')}
  function guide(){open('HOW TO PLAY · ACCESSIBILITY','Your town, your pace',
    `${art('🧭')}<p>Explore anywhere. Follow the yellow marker for the main story. Workshops teach before the finale asks you to act.</p><div class="ledger-entry"><strong>Keyboard</strong><div>WASD or arrow keys: walk · Drag: rotate view · Q / R: rotate · Scroll: zoom · E: interact</div></div><div class="ledger-entry"><strong>Phone / tablet</strong><div>Use the arrows to walk, curved arrows to turn, and ACT near a person or sign. Drag the view to look around.</div></div><div class="ledger-entry"><strong>Comfort</strong><div>No countdowns, combat, punishment for mistakes, or required sound. You can close any panel and come back.</div></div><div class="choices">${button('close','GOT IT','primary')}</div>`, 'guide')}
  function ambient(id,p){const lines={
    jax:['“Our crew is small. Which is fine. So are most really good kitchens.”','Jax coordinates volunteers, rides, and emergency cookies.'],
    jo:['“I brought a ukulele, three stubborn rhymes, and absolutely no permission slip.”','Jo turns community ideas into original songs and chants.'],
    shopkeeper:['“The mayor buys expensive stationery to write letters complaining about posters.”','Ms. Dot runs the print shop and refuses to make boring flyers.'],
    kid:['“Is cancelling the bus the same as cancelling my math homework? Asking for a friend.”','Pip is too young for the campaign but knows exactly who needs a ride.'],
    neighbor:['“I can make tea, fix bikes, and run the signup sheet. I will not make another group chat.”','Ari maintains the neighborhood garden and ride-share board.'],
    elder:['“When I was your age, we saved a park with folding chairs and an extremely loud brass band.”','Em remembers how small neighborhood actions add up.'],
    billboard:['“Only I can make the buses late on time!” — Mayor Blustermore','You can critique a silly sign without needing to throw anything at it.'],
    history:['A mural records the Freedom Rides of 1961.','The archive is open when you want to explore.'],
    rehearsal:['The Nest has a training space.','Being prepared is a skill, not a personality.'],
    chant:['Jo has an original music workshop.','The mayor has already complained about the rhyme scheme.'],
    poster:['Ms. Dot is keeping the print shop open.','Nonviolent mischief looks especially good in coral ink.'],
    rally:['The bus stop is waiting.','One well-organized crew can make a difference.']};
    const l=lines[id]||['“Hello from Mischiefville!”','Every place has a story.'];
    open('MISCHIEFVILLE · EXPLORATION',p.name||'Around town',`<div class="dialogue-line">${l[0]}</div><p>${l[1]}</p><div class="choices">${button('close','KEEP WALKING','primary')}</div>`, 'ambient')}
  function interact(id,p){if(id==='jax'){if(state.step===0)jax();else ambient(id,{name:'Jax'})}
    else if(id==='jo'&&state.step===3)chant();
    else if(id==='shopkeeper'&&state.step===4)poster();
    else if(id==='billboard')ambient(id,p);
    else if(id==='history'&&state.step===1)history();
    else if(id==='rehearsal'&&state.step===2)rehearsal();
    else if(id==='chant'&&state.step===3)chant();
    else if(id==='poster'&&state.step===4)poster();
    else if(id==='rally'&&state.step===5)rally();
    else ambient(id,p)}
  world.onInteract=interact;
  let lastNearby='';world.onNearby=p=>{let el=$('interact');if(p){const name=p.name||p.id;el.classList.remove('hidden');$('interactLabel').textContent=p.id==='jax'?'Talk to Jax':name;if(lastNearby!==p.id){lastNearby=p.id;el.setAttribute('aria-label','Interact with '+name)}}else{lastNearby='';el.classList.add('hidden')}};
  $('interact').addEventListener('click',()=>world.tryInteract());$('mobileAction').addEventListener('click',()=>world.tryInteract());
  $('startButton').addEventListener('click',()=>{hasStarted=true;world.started=true;world.paused=false;$('introModal').classList.remove('visible');$('introModal').classList.add('hidden');$('world').focus();update();setNotice('Welcome to Mischiefville. Walk to Jax, then press E or ACT.',4600)});
  $('closePanel').addEventListener('click',close);
  $('helpButton').addEventListener('click',guide);$('journalButton').addEventListener('click',ledger);
  $('soundToggle').addEventListener('click',()=>{world.mute=!world.mute;$('soundToggle').textContent=world.mute?'♪':'♫';$('soundToggle').setAttribute('aria-label',world.mute?'Enable sound':'Mute sound');setNotice(world.mute?'Sound off':'Sound on for original beat taps')});
  function pulse(freq=180){if(world.mute)return;try{const context=new (window.AudioContext||window.webkitAudioContext)(),osc=context.createOscillator(),gain=context.createGain();osc.type='triangle';osc.frequency.setValueAtTime(freq,context.currentTime);osc.frequency.exponentialRampToValueAtTime(82,context.currentTime+.14);gain.gain.setValueAtTime(.07,context.currentTime);gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.16);osc.connect(gain);gain.connect(context.destination);osc.start();osc.stop(context.currentTime+.18);osc.onended=()=>context.close()}catch(e){/* sound is optional */}}
  $('panelContent').addEventListener('change',e=>{if(e.target.matches('#slogan,#ink'))updatePoster()});
  $('panelContent').addEventListener('click',e=>{
    const h=e.target.closest('.history-stop[data-history]');if(h&&sceneMode==='history'){
      const i=+h.dataset.history,cards=JSON.parse($('panelContent').dataset.history);historyCards.add(i);h.classList.add('visited');$('historyReveal').innerHTML=`<strong>${cards[i][0]} · ${cards[i][1]}</strong><p>${cards[i][2]}</p>`;if(historyCards.size===3)$('historyNext').innerHTML=button('history-done','BRING THE LESSON HOME','primary');return;
    }
    const b=e.target.closest('[data-act]');if(!b)return;
    const act=b.dataset.act;
    if(act==='close'){close();return}
    if(act==='join'){advance(0,1);close();return}
    if(act==='history-done'){state.history=1;advance(1,2);close();return}
    if(act.startsWith('train:')){const i=+act.split(':')[1],t=training[trainingRound];if(i!==t.best){const note=document.createElement('p');note.className='training-note';note.textContent='Try another response. Our crew wants a plan that keeps people safe without escalating.';b.after(note);b.disabled=true;return}trainingResponses.push(i);if(trainingRound<2){trainingRound++;trainingPanel();setNotice(t.reply,3000)}else{state.training=3;advance(2,3);open('NONVIOLENCE ACADEMY · SKILL EARNED','Keep your crew safe',`${art('🛡️')}<p>Three rehearsals completed. You practiced staying grounded, refusing invitations to violence, and choosing a safe exit when necessary.</p><p><strong>Remember:</strong> recognize actions and risk, not supposed “infiltrator” identities.</p><div class="choices">${button('close','FIND JO AT THE CHANT FORGE','primary')}</div>`,'trained')}return}
    if(act.startsWith('lyric:')){songPieces.push(chantSets[songPieces.length][+act.split(':')[1]]);chantPage();return}
    if(act==='chant-reset'){chant();return}
    if(act.startsWith('beat:')){const i=+act.split(':')[1];if(i!==beatCount+1){setNotice('Follow the beat: 1, 2, 3, 4.');return}pulse(150+i*20);beatCount++;b.classList.add('hit');$('beatCount').textContent=beatCount+'/4 beats';if(beatCount===4){state.chant=songPieces.join(' / ');advance(3,4);open('CHANT FORGE · ORIGINAL MUSIC','The town can sing it!',`${art('🎵')}<div class="chant-preview">${safeText(songPieces[0])}<br>${safeText(songPieces[1])}</div><p>You made an original two-line chant. Jo starts teaching it to the neighbors. Their little feet find the beat.</p><div class="choices">${button('close','TAKE THE WORDS TO THE PRINT SHOP','primary')}</div>`,'chant-finished')}return}
    if(act==='print'){const i=+$('slogan').value;state.slogan=slogans[i];state.palette=$('ink').value;state.poster=true;advance(4,5);open('POSTER PRESS · MESSAGE POSTED','That is some fine ink',`${art('🪧')}<p>Your message — <strong>${safeText(state.slogan)}</strong> — now hangs on the town notice board.</p><div class="dialogue-line">Ms. Dot: “The mayor will hate it. More importantly, the neighbors can read it.”</div><div class="choices">${button('close','MEET EVERYONE AT THE BUS STOP','primary')}</div>`,'printed');return}
    if(act.startsWith('finale:')){const c=act.split(':')[1];if(c==='reckless'){open('THE LAST BUS · REHEARSAL','The situation is getting dangerous',`${art('⚠️')}<p>Staying near thrown objects risks injury and unwanted involvement. There is no bonus for danger, and no shame in leaving.</p><p>The game pauses here so your crew can choose how to protect people.</p><div class="choices">${button('try-finale','CHOOSE A SAFER RESPONSE','primary')}</div>`,'warning');return}ending(c);return}
    if(act==='try-finale'){rally();return}
    if(act==='journal'){ledger();return}
    if(act==='reset-confirm'){open('TOWN LEDGER · NEW STORY','Start from the beginning?',`<p>This clears only this game’s local progress. It does not change any other files.</p><div class="choices">${button('reset','YES, START OVER','danger')}${button('journal','KEEP MY CURRENT STORY','secondary')}</div>`,'reset-confirm');return}
    if(act==='reset'){state=initial();world.setState(state);hasStarted=true;world.started=true;update();close();setNotice('A fresh start. Jax is waiting.');return}
  });
  // Virtual controls: pointer release works even if pointer leaves a button.
  const release=()=>{world.mobileMove=null;world.mobileRotate=0};
  document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);world.mobileMove=b.dataset.move});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release)});
  document.querySelectorAll('[data-rotate]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);world.mobileRotate=+b.dataset.rotate});b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release)});
  window.addEventListener('pointerup',release);
  // Don't interrupt a page refresh with a forced start: the visitor chooses Play.
  try{const data=JSON.parse(localStorage.getItem(SAVE)||'null');if(data&&Number.isInteger(data.step)&&data.step>=0&&data.step<=6)state={...initial(),...data}}catch(e){/* corrupt saves are ignored */}
  world.setState(state);update();
  window.addEventListener('pagehide',save);
  setInterval(()=>{if(hasStarted&&!world.paused)save()},8000);
})();
