/* Little Mischief — dependency-free, original 2.5D town renderer.
 * Data and geometry are deliberately separate from story content so a later
 * Claude Code pass can replace this foundation with an asset-backed renderer.
 */
(function(){
  'use strict';
  const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Which story content this build includes (dist/content.js). With no file, everything is included, as before.
  const CONTENT=window.MischiefContent||{chapter2:true,draftLines:true,draftRehearsal:true,roadmap:true};
  const CHAPTER2_PLACES=['history2','rides','council'];
  const ROADMAP_PLACES=['radio','records','cafe','printshop','stacks','nest','cityhall','route7'];
  // Canvas lettering uses the same font list as the page, so it never falls back to a serif face.
  const FONT='"Trebuchet MS",system-ui,-apple-system,"Segoe UI",sans-serif';
  // The history mural is painted on the plaza as one road with three stops, matching the three history cards.
  const MURAL={road:[[-15.4,8.7],[-12.7,7.5],[-9,8],[-5.5,9],[-3.2,8.3]],
    stops:[{x:-12.7,z:7.5,label:'1947',color:'#f1b36e'},{x:-9,z:8,label:'MAY 1961',color:'#e78f80'},{x:-5.5,z:9,label:'1961',color:'#b4dac0'}]};
  const scene={
    buildings:[
      {id:'print',name:'INK & TROUBLE',x:-18,z:-15,w:13,d:10,h:10,wall:'#c97861',trim:'#f9e3b5',roof:'#55757b',front:'south',type:'shop'},
      {id:'nest',name:'THE NEST',x:16,z:-16,w:15,d:10,h:11,wall:'#9fbcaa',trim:'#f6e7bf',roof:'#cc7866',front:'south',type:'home'},
      {id:'civic',name:'CITY HALL',x:0,z:-39,w:19,d:12,h:15,wall:'#e6cf9d',trim:'#fff0cf',roof:'#53727f',front:'south',type:'civic'},
      {id:'library',name:'THE STACKS',x:-22,z:30,w:16,d:11,h:12,wall:'#ca9c85',trim:'#f7ddb8',roof:'#5a7984',front:'north',type:'library'},
      {id:'lantern',name:'THE LANTERN',x:19,z:31,w:14,d:11,h:11,wall:'#83a8a4',trim:'#f9d7a8',roof:'#b56e69',front:'north',type:'shop'},
      {id:'radio',name:'RADIO MISCHIEF',x:-43,z:-10,w:13,d:13,h:13,wall:'#dfb78f',trim:'#eaf4eb',roof:'#ab6d66',front:'east',type:'home'},
      {id:'cafe',name:'SUNNY SIDE CAFÉ',x:43,z:9,w:15,d:14,h:10,wall:'#e4a77e',trim:'#fdf1d3',roof:'#6c8991',front:'west',type:'shop'},
      {id:'foundry',name:'THE FOUNDRY',x:-45,z:41,w:16,d:13,h:11,wall:'#b5a79e',trim:'#e1d2b8',roof:'#7a6967',front:'south',type:'factory'},
      {id:'house1',name:'',x:45,z:42,w:13,d:10,h:9,wall:'#cfaca2',trim:'#faecd4',roof:'#617c8d',front:'south',type:'home'},
      {id:'house2',name:'',x:65,z:40,w:12,d:10,h:9,wall:'#edc987',trim:'#fbf1da',roof:'#985e54',front:'south',type:'home'},
      {id:'market',name:'MERCADO',x:-65,z:-15,w:14,d:12,h:10,wall:'#c9b6ab',trim:'#f8eac6',roof:'#4f847f',front:'east',type:'shop'}
    ],
    trees:[[-32,13,1.2],[-35,25,1.1],[-7,34,1.3],[6,32,1.1],[36,-10,1.2],[33,31,1.2],[52,26,1.4],[-55,15,1.1],[-61,30,1.4],[58,-21,1.3],[-27,-31,1.1],[30,-34,1.1]],
    benches:[[-13,18,0],[11,19,0],[-32,9,Math.PI/2],[31,10,Math.PI/2]],
    // Street furniture around the plaza, to bring the town closer to the title art. All scenery: none of it blocks walking.
    lamps:[[-7,-4],[7,-4.5],[-14,13.5],[4.5,12.5],[-21,0],[21,1.5],[3,25],[-11,26],[-26,-14],[27,-12]],
    planters:[[-25,4],[25,-3],[-6.5,-12.5],[6,-12.5],[-13,22.5],[13,22],[-27,30],[27,30]],
    moreTrees:[[-27,-24,1],[26,24,1.1],[-28,22,.9],[29,-25,1]],
    people:[
      {id:'player',name:'You',x:1,z:5,color:'#f2b74e',hair:'#4c3e3a',skin:'#bf815e',player:true},
      {id:'jax',name:'Jax',x:-5,z:2,color:'#61a7b1',hair:'#2c323d',skin:'#9b5c46'},
      {id:'jo',name:'Jo',x:-2,z:14,color:'#c77e90',hair:'#342b35',skin:'#d6a580'},
      {id:'shopkeeper',name:'Ms. Dot',x:-17,z:-7,color:'#b5b877',hair:'#b3a3a4',skin:'#b67958'},
      {id:'kid',name:'Pip',x:20,z:6,color:'#d68c5a',hair:'#5b392d',skin:'#b77a58',wander:true,places:[[20,6],[-4.5,18],[6.2,7.4]],errand:[-20,22],sign:true},
      {id:'neighbor',name:'Ari',x:34,z:22,color:'#7e9b79',hair:'#3c363d',skin:'#dbab78',wander:true,places:[[34,22],[1.8,18.2],[9.6,7.8]],errand:[30,14.5]},
      {id:'elder',name:'Em',x:-34,z:12,color:'#9184ad',hair:'#e6d9c1',skin:'#ad7e63',wander:true,places:[[-34,12],[-1.5,19.5],[11.8,5.8]],errand:[-31,-7]}
    ],
    // Four more neighbors who join at the bus stop. With Pip, Ari and Em they are the ending's seven new allies.
    // They are scenery: they cannot be talked to and do not block walking.
    crowd:[
      {id:'crowd1',name:'',x:4.4,z:6.4,color:'#e3a64e',hair:'#2d2a2e',skin:'#8f5a45',sign:true},
      {id:'crowd2',name:'',x:7.9,z:9,color:'#5f8fb1',hair:'#6b4a35',skin:'#e0b38f'},
      {id:'crowd3',name:'',x:11,z:8.8,color:'#b06d8f',hair:'#1f2428',skin:'#6e4433',sign:true},
      {id:'crowd4',name:'',x:13.2,z:7.2,color:'#8aa35f',hair:'#c9b7a4',skin:'#c99272'}
    ],
    spots:[
      {id:'history',name:'Freedom Riders history',x:-9,z:7,icon:'✷'},
      {id:'rehearsal',name:'Nonviolence Academy',x:16,z:-8,icon:'✦'},
      {id:'chant',name:'Chant Forge',x:-2,z:15,icon:'♫'},
      {id:'poster',name:'Poster Press',x:-17,z:-7,icon:'✎'},
      {id:'rally',name:'The Last Bus',x:8,z:4,icon:'☀'},
      {id:'billboard',name:'Mayor Blustermore',x:16,z:-26,icon:'!'},
      // Chapter 2 places: the boycott mural at The Stacks, Ari's ride-share board, and the council chamber at City Hall.
      {id:'history2',name:'Montgomery boycott mural',x:-22,z:22.5,icon:'✷'},
      {id:'rides',name:'Ride-share board',x:15.5,z:3.6,icon:'⇄'},
      {id:'council',name:'Council chamber',x:0,z:-31,icon:'⚖'},
      // Chapter 3 places: outside Radio Mischief's door, City Hall's records desk, and the café's door.
      {id:'radio',name:'Radio Mischief',x:-34.5,z:-10,icon:'📻',door:true},
      {id:'records',name:'Records desk',x:-7,z:-31,icon:'🗂'},
      {id:'cafe',name:'Sunny Side Café',x:33.5,z:9,icon:'☕',door:true},
      // Phase 2: the print shop's own door, beside the print yard.
      {id:'printshop',name:'Ink & Trouble',x:-12.6,z:-8.8,icon:'✎',door:true},
      {id:'stacks',name:'The Stacks',x:-17,z:23.2,icon:'✷',door:true},
      {id:'nest',name:'The Nest',x:20,z:-9.6,icon:'✦',door:true},
      {id:'cityhall',name:'City Hall offices',x:7.5,z:-31.4,icon:'⚖',door:true},
      // P2.1: Route 7 to Hillside, once it runs every evening.
      {id:'route7',name:'Route 7 to Hillside',x:11,z:1.6,icon:'🚌',door:true,from:21}
    ]
  };
  // Interiors (Phase 2). A room is drawn on its own, like a dollhouse with the near walls cut low, in its own
  // coordinates around 0,0. The save never stores a position inside a room: savedSpot() gives the door outside.
  const ROOMS={
    radio:{name:'Radio Mischief',caption:'Radio Mischief · 96.1 FM',door:'radio',goal:'mic',w:12,d:9,h:2.8,floor:'#d8c3a0',wall:'#dfb78f',trim:'#eaf4eb',
      entry:{x:0,z:2.6},outside:{x:-34.5,z:-10},
      props:[{x:0,z:-2.6,w:4.2,d:1.4,h:1.05,top:'#5b4a3c',side:'#45382e',label:'ON AIR',labelColor:'#e2574c'},
        {x:-4.6,z:-3.4,w:2.2,d:.9,h:2.2,top:'#8a6b52',side:'#6d5240',label:'POLKA',labelColor:'#f6f1e2'},
        {x:4.2,z:2.4,w:2.6,d:1.1,h:.75,top:'#cc7866',side:'#a85d50'},
        {x:4.2,z:-3.3,w:1.4,d:.8,h:1,top:'#45656e',side:'#36525a',label:'CALL-IN',labelColor:'#ffce76'}],
      people:[{id:'lou',name:'Lou',x:1.9,z:-1.5,color:'#d1a54a',hair:'#3b2f2a',skin:'#8f5a45'}],
      stands:[{x:-.4,z:-1.75}],
      spots:[{id:'mic',name:'Microphone',x:-.4,z:-1.3,icon:'🎙'},{id:'phones',name:'Call-in phones',x:4.2,z:-1.8,icon:'☎'},{id:'exit',name:'Back outside',x:0,z:3.8,icon:'🚪'}]},
    cafe:{name:'Sunny Side Café',caption:'Sunny Side Café · inside',door:'cafe',goal:'counter',w:12,d:9,h:2.8,floor:'#efd9b8',wall:'#e4a77e',trim:'#fdf1d3',
      entry:{x:0,z:2.6},outside:{x:33.5,z:9},
      props:[{x:0,z:-3,w:6,d:1.2,h:1.1,top:'#8a5a44',side:'#6e4636',label:'TOAST',labelColor:'#f6f1e2'},
        {x:-3.8,z:.8,w:1.4,d:1.4,h:.8,top:'#fdf1d3',side:'#c9a27e'},{x:3.8,z:.8,w:1.4,d:1.4,h:.8,top:'#fdf1d3',side:'#c9a27e'}],
      people:[{id:'rosa',name:'Rosa',x:1.2,z:-4,color:'#6c8991',hair:'#2d2a2e',skin:'#b67958'}],
      spots:[{id:'counter',name:'Café counter',x:-.8,z:-1.7,icon:'☕'},{id:'exit',name:'Back outside',x:0,z:3.8,icon:'🚪'}]},
    printshop:{name:'Ink & Trouble',caption:'Ink & Trouble · the press room',door:'printshop',goal:'press',w:12,d:9,h:2.8,floor:'#e3d6c0',wall:'#c97861',trim:'#f9e3b5',
      entry:{x:0,z:2.6},outside:{x:-12.6,z:-8.8},
      props:[{x:-2.8,z:-2.6,w:3.2,d:1.6,h:1.6,top:'#3f6b74',side:'#2f5560',label:'THE BIG PRESS',labelColor:'#ffce76'},
        {x:4.2,z:-3.4,w:2.4,d:.9,h:2,top:'#f3e7cc',side:'#c9b79a',label:'PAPER',labelColor:'#f6f1e2'},
        {x:3.6,z:1.4,w:2.6,d:1.2,h:.9,top:'#c99161',side:'#a9774f'}],
      people:[{id:'printer',name:'Sol',x:.9,z:-2.5,color:'#8aa35f',hair:'#1f2428',skin:'#6e4433'}],
      spots:[{id:'press',name:'The big press',x:-2.8,z:-1.2,icon:'✎'},{id:'proofs',name:'Proof table',x:3.6,z:-.3,icon:'▦'},{id:'exit',name:'Back outside',x:0,z:3.8,icon:'🚪'}]},
    stacks:{name:'The Stacks',caption:'The Stacks · reading room',door:'stacks',goal:'shelf',w:12,d:9,h:2.8,floor:'#e6d3b5',wall:'#ca9c85',trim:'#f7ddb8',
      entry:{x:0,z:2.6},outside:{x:-17,z:23.2},
      props:[{x:-3.4,z:-3.5,w:3.6,d:.8,h:2.3,top:'#7a5a44',side:'#5f4535',label:'HISTORY',labelColor:'#ffce76'},
        {x:3.4,z:-3.5,w:3.6,d:.8,h:2.3,top:'#7a5a44',side:'#5f4535',label:'HOMEWORK CLUB',labelColor:'#b4dac0'},
        {x:3.4,z:1.2,w:2.2,d:1.2,h:.8,top:'#c99161',side:'#a9774f'}],
      people:[{id:'librarian',name:'Ines',x:2.4,z:-1.8,color:'#5f8fb1',hair:'#c9b7a4',skin:'#c99272'}],
      spots:[{id:'shelf',name:'History shelf',x:-3.4,z:-2.2,icon:'✷'},{id:'exit',name:'Back outside',x:0,z:3.8,icon:'🚪'}]},
    nest:{name:'The Nest',caption:'The Nest · crew headquarters',door:'nest',goal:'mats',w:12,d:9,h:2.8,floor:'#d9e3cf',wall:'#9fbcaa',trim:'#f6e7bf',
      entry:{x:0,z:2.6},outside:{x:20,z:-9.6},
      props:[{x:-3,z:-3.7,w:4.4,d:.5,h:2.2,top:'#f6f1e2',side:'#d9cdb0',label:'PLANNING WALL',labelColor:'#e78f80'},
        {x:3.6,z:-3,w:2.4,d:1.2,h:.9,top:'#cc7866',side:'#a85d50',label:'TEA',labelColor:'#f6f1e2'},
        {x:5.2,z:1.5,w:.4,d:1.6,h:1.8,top:'#f6f1e2',side:'#d9cdb0',label:'ROSTER',labelColor:'#2e7d57'}],
      people:[],
      spots:[{id:'wall',name:'Planning wall',x:-3,z:-2.6,icon:'▤'},{id:'mats',name:'Practice mats',x:1.2,z:.4,icon:'✦'},{id:'roster',name:'Volunteer roster',x:4.1,z:1.5,icon:'☑'},{id:'exit',name:'Back outside',x:0,z:3.8,icon:'🚪'}]},
    cityhall:{name:'City Hall',caption:'City Hall · council offices',door:'cityhall',goal:'agenda',w:12,d:9,h:3.2,floor:'#efe2c4',wall:'#e6cf9d',trim:'#fff0cf',
      entry:{x:0,z:2.6},outside:{x:7.5,z:-31.4},
      props:[{x:3,z:-2.9,w:3.4,d:1.4,h:1,top:'#6d4b3a',side:'#563a2d',label:'THE MAYOR’S DESK',labelColor:'#ffce76'},
        {x:-4.2,z:-3.4,w:2.4,d:.9,h:2,top:'#8c9ba0',side:'#6f7d82',label:'PUBLIC RECORDS',labelColor:'#f6f1e2'}],
      people:[{id:'clerk',name:'The clerk',x:-2,z:-1.9,color:'#45656e',hair:'#6b4a35',skin:'#e0b38f'}],
      spots:[{id:'agenda',name:'Council agenda',x:-.2,z:-2.4,icon:'▤'},{id:'cabinet',name:'Records cabinet',x:-4.2,z:-2.2,icon:'🗂'},{id:'mayordesk',name:'The mayor’s desk',x:3,z:-1.5,icon:'!'},{id:'exit',name:'Back outside',x:0,z:3.8,icon:'🚪'}]},
    // P2.1 (draft): the first neighborhood past the square, at the end of Route 7. Open air: low fences, no roof.
    // Keyed by its door, like every room: enterRoom() looks rooms up by the door spot's id.
    route7:{name:'Hillside',caption:'Hillside · end of Route 7',door:'route7',goal:'clinic',open:true,sky:'#e7b08c',w:22,d:16,h:.35,floor:'#a9c98f',wall:'#b98f62',trim:'#caa173',
      entry:{x:0,z:5.6},outside:{x:11,z:1.6},
      props:[{x:-6,z:-5,w:6,d:3,h:2.6,top:'#e8e2d4',side:'#c9c0ad',label:'EVENING CLINIC',labelColor:'#2e7d57'},
        {x:5.5,z:-5.5,w:3.4,d:2.6,h:2,top:'#d98e6f',side:'#b8735a'},
        {x:7.5,z:1,w:.9,d:.9,h:3.2,top:'#5f8a55',side:'#4b6e43'},
        {x:3.5,z:-2.2,w:2,d:.6,h:.5,top:'#8a6b52',side:'#6d5240'},
        {x:-4,z:6.4,w:3,d:.8,h:1.6,top:'#2e7d57',side:'#256447',label:'ROUTE 7',labelColor:'#ffce76'}],
      people:[{id:'nurse',name:'Nurse Bea',x:-2.6,z:-2.2,color:'#7fb2c9',hair:'#2f2622',skin:'#a86f52'}],
      spots:[{id:'clinic',name:'Evening clinic',x:-6,z:-2.6,icon:'✚'},{id:'owl',name:'The owl',x:7.5,z:2.4,icon:'🦉'},{id:'lookout',name:'Lookout bench',x:3.5,z:-1.2,icon:'☀'},
        {id:'exit',name:'Route 7 back to the square',x:0,z:7,icon:'🚌'}]}
  };
  class TownWorld{
    constructor(canvas){
      this.canvas=canvas;this.ctx=canvas.getContext('2d');this.w=1024;this.h=720;this.dpr=1;
      this.yaw=-.42;this.pitch=.63;this.distance=22;this.focus={x:1,z:5};
      this.keys=new Set();this.pointer={down:false,x:0,y:0,moved:false};this.mobileMove=null;this.mobileRotate=0;
      this.step=0;this.room=null;this.poster=false;this.slogan='';this.ink='';this.rally=false;this.started=false;this.paused=false;this.mute=true;
      this.onInteract=()=>{};this.onNearby=()=>{};this.onGoal=()=>{};this.onFrame=()=>{};
      this.touch=typeof window.matchMedia==='function'&&!!window.matchMedia('(pointer:coarse)').matches;
      // A player who asks their device for less motion gets still neighbors: no walking bob, no cheering bounce.
      // The setting is followed live if it changes while the game is open.
      this.reduceMotion=false;if(typeof window.matchMedia==='function'){const rm=window.matchMedia('(prefers-reduced-motion: reduce)');if(rm){this.reduceMotion=!!rm.matches;const follow=e=>{this.reduceMotion=!!e.matches;this.redraw=true};if(rm.addEventListener)rm.addEventListener('change',follow);else if(rm.addListener)rm.addListener(follow)}}
      // While a panel or the title screen covers the town, it is drawn once and then left still (see anim).
      this.redraw=true;this.stillKey='';
      this.last=performance.now();this.clock=0;
      this.initEvents();this.resize();this.anim=this.anim.bind(this);requestAnimationFrame(this.anim);
    }
    resize(){const r=this.canvas.getBoundingClientRect();this.w=r.width||1024;this.h=r.height||720;this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);this.redraw=true}
    initEvents(){
      window.addEventListener('resize',()=>this.resize());
      // Walking keys work even when a top-bar button still has focus from a click. Space and Enter are left
      // alone there so they press the button, and nothing is handled inside panels or form fields.
      window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(this.paused||!this.started||e.target.closest?.('input,select,textarea,.modal'))return;if(e.target.closest?.('button')&&(key===' '||key==='enter'))return;if(['arrowup','arrowdown','arrowleft','arrowright',' ','q','r','e'].includes(e.key.toLowerCase()))e.preventDefault();this.keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e'&&!e.repeat)this.tryInteract();if(e.key==='+'||e.key==='=')this.zoom(-1);if(e.key==='-'||e.key==='_')this.zoom(1)});
      window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
      window.addEventListener('blur',()=>{this.keys.clear();this.mobileMove=null;this.mobileRotate=0;this.walkTarget=null});
      this.canvas.addEventListener('pointerdown',e=>{this.pointer={down:true,x:e.clientX,y:e.clientY,moved:false,travel:0,id:e.pointerId};this.canvas.setPointerCapture(e.pointerId)});
      this.canvas.addEventListener('pointermove',e=>{if(!this.pointer.down)return;const dx=e.clientX-this.pointer.x,dy=e.clientY-this.pointer.y;this.pointer.travel+=Math.abs(dx)+Math.abs(dy);if(this.pointer.travel>9)this.pointer.moved=true;this.yaw-=dx*.006;this.pitch=clamp(this.pitch+dy*.004,.26,1.14);this.pointer.x=e.clientX;this.pointer.y=e.clientY});
      this.canvas.addEventListener('pointerup',e=>{if(this.pointer.down&&!this.pointer.moved&&this.started&&!this.paused)this.tapAt(e.clientX,e.clientY);this.pointer.down=false});
      this.canvas.addEventListener('pointercancel',()=>{this.pointer.down=false});
      this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.sign(e.deltaY))},{passive:false});
    }
    // Zoom in (-1) or out (+1) one notch: the mouse wheel, or + and - on the keyboard.
    zoom(dir){this.distance=clamp(this.distance+dir*2,11,37)
    }
    setState(data){this.redraw=true;this.walkTarget=null;this.room=null;this.step=data.step||0;this.poster=!!data.poster;this.rally=!!data.rally;const p=scene.people[0];p.x=Number.isFinite(data.x)?data.x:1;p.z=Number.isFinite(data.z)?data.z:5;this.focus={x:p.x,z:p.z}}
    setStep(step){this.step=step}
    getPlayer(){return scene.people[0]}
    // Rooms: step inside through a door spot, and back out to the same door.
    enterRoom(id){const r=ROOMS[id];if(!r)return false;const p=scene.people[0];this.room=r;this.walkTarget=null;this.keys.clear();p.x=r.entry.x;p.z=r.entry.z;this.focus={x:p.x,z:p.z};this.outsideZoom=this.distance;this.distance=Math.min(this.distance,17);return true}
    leaveRoom(){const r=this.room;if(!r)return;const p=scene.people[0];this.room=null;this.walkTarget=null;this.keys.clear();p.x=r.outside.x;p.z=r.outside.z;this.focus={x:p.x,z:p.z};this.distance=this.outsideZoom||this.distance}
    // Where the story is saved: the player, or the door of the room they are in.
    savedSpot(){return this.room?{...this.room.outside}:{x:scene.people[0].x,z:scene.people[0].z}}
    // Pip, Ari and Em are at home until the chant is made, then with Jo, then at the bus stop from the poster on.
    placePeople(){const stage=this.step>=5?2:this.step>=4?1:0;for(const p of scene.people)if(p.places){[p.x,p.z]=this.away(p.id)?p.errand:p.places[stage]}}
    // Neighbors' schedules (P2.3): after chapter 1, a nine-minute loop of play: six on the square, then three out on errands.
    // Whoever the story needs right now stays put. shortcut: they step to the errand spot instead of walking there; animate if it shows.
    errands(){return CONTENT.roadmap&&this.step>=6&&this.clock%540>=360}
    away(id){const p=scene.people.find(q=>q.id===id);return !!(p&&p.errand&&this.errands()&&id!==this.goalId())}
    crowd(){return this.step>=5?scene.crowd:[]}
    // Which painted mural stop the player is standing on, or -1.
    muralStopAt(){if(this.room)return -1;const pl=scene.people[0];return MURAL.stops.findIndex(s=>Math.hypot(pl.x-s.x,pl.z-s.z)<1.25)}
    canStand(x,z){const r=this.room;if(r)return Math.abs(x)<r.w/2-.6&&Math.abs(z)<r.d/2-.6&&!r.props.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5);if(x< -78||x>78||z< -70||z>68)return false;for(const b of scene.buildings)if(Math.abs(x-b.x)<b.w/2+.8&&Math.abs(z-b.z)<b.d/2+.8)return false;return true}
    camera(){
      const t={x:this.focus.x,y:2.3,z:this.focus.z};const d=this.distance,cp=Math.cos(this.pitch);const c={x:t.x+Math.sin(this.yaw)*cp*d,y:t.y+Math.sin(this.pitch)*d,z:t.z+Math.cos(this.yaw)*cp*d};
      const fx=t.x-c.x,fy=t.y-c.y,fz=t.z-c.z,len=Math.hypot(fx,fy,fz),f={x:fx/len,y:fy/len,z:fz/len};const r={x:-f.z/Math.hypot(f.x,f.z),y:0,z:f.x/Math.hypot(f.x,f.z)},up={x:-f.y*r.z,y:f.x*r.z-f.z*r.x,z:f.y*r.x};
      this.cam={c,f,r,up,focal:Math.min(this.w*1.3,this.h*1.9)};
    }
    depth(x,y,z){const {c,f}=this.cam;return(x-c.x)*f.x+(y-c.y)*f.y+(z-c.z)*f.z}
    project(x,y,z){const {c,r,up,focal}=this.cam,dx=x-c.x,dy=y-c.y,dz=z-c.z,depth=this.depth(x,y,z);if(depth<.3)return null;return{x:this.w*.5+(dx*r.x+dy*r.y+dz*r.z)*focal/depth,y:this.h*.54-(dx*up.x+dy*up.y+dz*up.z)*focal/depth,depth,scale:focal/depth}}
    poly(points,fill,stroke,width=1){const c=this.ctx;const ps=points.map(p=>this.project(...p));if(ps.some(p=>!p))return; c.beginPath();c.moveTo(ps[0].x,ps[0].y);for(const p of ps.slice(1))c.lineTo(p.x,p.y);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
    line(points,color,width=2){const ps=points.map(p=>this.project(...p));if(ps.some(p=>!p))return;const c=this.ctx;c.beginPath();c.moveTo(ps[0].x,ps[0].y);for(const p of ps.slice(1))c.lineTo(p.x,p.y);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
    rect(x1,z1,x2,z2,fill,y=0){this.poly([[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],fill)}
    // The sky moves toward evening through chapter 2, and it is dusk when the pilot bus runs.
    skyTop(){return this.step>=14?'#e9a27f':this.step>=7?'#b9d3cf':'#9ed5d4'}
    ground(){
      if(this.room){const c=this.ctx;c.fillStyle=this.room.sky||'#3b4f52';c.fillRect(0,0,this.w,this.h);return}
      const c=this.ctx,g=c.createLinearGradient(0,0,0,this.h);g.addColorStop(0,this.skyTop());g.addColorStop(.5,this.step>=14?'#ecd3b4':'#d8e2c2');g.addColorStop(1,'#d0c5a0');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);
      this.rect(-150,-150,150,150,'#a3bc91');
      // Roads, civic plaza, walkable market street, and quiet residential blocks.
      this.rect(-85,-6,85,6,'#9aaca9',.012);this.rect(-6,-85,6,85,'#9aaca9',.013);
      this.rect(-32,-33,32,40,'#e9d7b4',.024);this.rect(-70,29,72,37,'#a7aeaa',.013);
      this.rect(-68,-23,-37,-3,'#d7c19f',.025);this.rect(36,-24,69,-4,'#d5c1a1',.025);
      this.rect(-12,-14,12,27,'#d3b995',.027);
      // Subtle walkable cobble pattern at human scale, not giant repeated fish-scale paving.
      for(let x=-30;x<=30;x+=3.1)for(let z=-31;z<=38;z+=2.6){
        const n=Math.sin(x*9.7+z*6.3);const col=n>.45?'#ead2aa':n<-.45?'#e2c9a6':'#f0dbb8';
        this.poly([[x+.15,.032,z+.12],[x+2.9,.032,z+.12],[x+2.9,.032,z+2.3],[x+.15,.032,z+2.3]],col,'#d3bd9c65',.5);
      }
      for(let x=-85;x<85;x+=10){this.line([[x,.045,-6],[x+3,.045,-6]],'#f6e6c250',2);this.line([[x,.045,6],[x+3,.045,6]],'#f6e6c250',2)}
      // Garden path and park border.
      this.rect(-38,20,-8,52,'#a1c497',.03);this.rect(-34,25,-12,49,'#8faf7f',.04);
      this.rect(-24,25,-21,49,'#e6d9ba',.05);
      this.rect(-32,36,-12,39,'#e6d9ba',.05);
      for(const b of scene.buildings)this.rect(b.x-b.w/2-.6,b.z-b.d/2-.2,b.x+b.w/2+1.2,b.z+b.d/2+1.1,'#3a463e1c',.04);
      this.muralRoad();
    }
    muralRoad(){
      const pts=MURAL.road,half=.85,y=.05;
      for(let i=0;i<pts.length-1;i++){
        const [ax,az]=pts[i],[bx,bz]=pts[i+1],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l*half,nz=(bx-ax)/l*half;
        this.poly([[ax+nx,y,az+nz],[bx+nx,y,bz+nz],[bx-nx,y,bz-nz],[ax-nx,y,az-nz]],'#3f6b74');
        this.line([[ax+(bx-ax)*.3,y+.01,az+(bz-az)*.3],[ax+(bx-ax)*.7,y+.01,az+(bz-az)*.7]],'#f6e6c2',2);
      }
      for(const s of MURAL.stops){const ring=[];for(let k=0;k<14;k++){const a=k/14*TAU;ring.push([s.x+Math.cos(a)*1.25,y+.012,s.z+Math.sin(a)*1.25])}this.poly(ring,s.color,'#253f44',2)}
    }
    // An upright box, drawn from the sides the camera can see and then its top.
    box(x1,z1,x2,z2,y1,y2,side,top,stroke='#33474a66'){
      const c=this.cam.c;
      if(c.z<z1)this.poly([[x2,y1,z1],[x1,y1,z1],[x1,y2,z1],[x2,y2,z1]],side,stroke);
      if(c.z>z2)this.poly([[x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2]],side,stroke);
      if(c.x<x1)this.poly([[x1,y1,z1],[x1,y1,z2],[x1,y2,z2],[x1,y2,z1]],side,stroke);
      if(c.x>x2)this.poly([[x2,y1,z2],[x2,y1,z1],[x2,y2,z1],[x2,y2,z2]],side,stroke);
      this.poly([[x1,y2,z1],[x2,y2,z1],[x2,y2,z2],[x1,y2,z2]],top,stroke);
    }
    muralStop(s){
      const z=s.z+1.5;this.line([[s.x,0,z],[s.x,2.5,z]],'#536267',4);
      const p=this.project(s.x,2.75,z);if(!p)return;const c=this.ctx,r=clamp(p.scale*.42,5,22);
      c.fillStyle=s.color;c.strokeStyle='#253f44';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.fill();c.stroke();
      this.drawScreenText(p.x,p.y-r-clamp(p.scale*.3,9,16),s.label,clamp(p.scale*.3,10,17),'#fdf4d7');
    }
    muralSign(){
      const z=9.3;for(const x of [-17.2,-14.6])this.line([[x,0,z],[x,1.3,z]],'#6d5d4b',4);
      this.poly([[-17.5,1,z],[-14.3,1,z],[-14.3,1.95,z],[-17.5,1.95,z]],'#183f46','#f0dba7',2);
      const p=this.project(-15.9,1.48,z+.02);if(p)this.drawScreenText(p.x,p.y,'HISTORY MURAL',clamp(p.scale*.27,9,15),'#fff2d0');
    }
    // Ms. Dot's print yard: a drying line with one sheet in each ink, and a work table with the press.
    pressLine(){
      const z=-8.9;for(const x of [-21.6,-14.4])this.line([[x,0,z],[x,3.4,z]],'#6d5d4b',5);
      this.line([[-21.6,3.3,z],[-14.4,3.3,z]],'#536267',2);
      for(const [col,x] of [['#ffce76',-20.3],['#b4dac0',-18],['#e78f80',-15.7]])this.poly([[x-.7,2.15,z+.02],[x+.7,2.15,z+.02],[x+.7,3.25,z+.02],[x-.7,3.25,z+.02]],col,'#253f44',1.5);
      const p=this.project(-18,3.85,z);if(p)this.drawScreenText(p.x,p.y,'POSTER PRESS',clamp(p.scale*.3,10,18),'#fdf4d7');
    }
    pressTable(){
      this.box(-21,-7.9,-18.7,-6.8,0,1.2,'#a9774f','#c99161');
      this.box(-20.6,-7.7,-19.7,-7.1,1.2,1.85,'#2f5560','#3f6b74');
      this.line([[-19.7,1.7,-7.4],[-19.1,2.2,-7.4]],'#253f44',3);
      this.box(-19.4,-7.6,-18.9,-7,1.2,1.32,'#f3e7cc','#fff8e6');
    }
    // Jo's corner: a banner, a soapbox, a microphone stand and two bucket drums.
    chantBanner(){
      const z=12.6;for(const x of [-4.8,.8])this.line([[x,0,z],[x,3.6,z]],'#6d5d4b',5);
      this.poly([[-4.8,2.6,z],[.8,2.6,z],[.8,3.5,z],[-4.8,3.5,z]],'#183f46','#f0dba7',2);
      const p=this.project(-2,3.05,z+.02);if(p)this.drawScreenText(p.x,p.y,'♫ CHANT FORGE ♫',clamp(p.scale*.3,9,17),'#fff2d0');
    }
    chantKit(){
      this.box(-5.7,14.7,-4,15.9,0,.6,'#a9774f','#c99161');
      this.line([[-3.3,0,16.1],[-3.3,1.9,16.1]],'#344650',3);
      const m=this.project(-3.3,2,16.1);if(m){const c=this.ctx;c.fillStyle='#344650';c.beginPath();c.arc(m.x,m.y,clamp(m.scale*.13,2,7),0,TAU);c.fill()}
      this.box(-.7,16,.1,16.8,0,.75,'#cf7450','#e78458');
      this.box(.4,15.5,1.1,16.2,0,.55,'#5aa88a','#70bd9e');
    }
    academySign(){
      const z=-9.4;for(const x of [11.5,13.9])this.line([[x,0,z],[x,1.9,z]],'#6d5d4b',4);
      this.poly([[11.3,.75,z],[14.1,.75,z],[14.1,2,z],[11.3,2,z]],'#fff5d9','#305057',2);
      const p=this.project(12.7,1.38,z+.02);if(p){const s=clamp(p.scale*.24,8,14);this.drawScreenText(p.x,p.y-s*.62,'NONVIOLENCE',s,'#bc594f');this.drawScreenText(p.x,p.y+s*.62,'ACADEMY',s,'#bc594f')}
    }
    wallCoords(b,side,u,y){const x=b.x,z=b.z;if(side==='south')return[x+(u-.5)*b.w,y,z+b.d/2+.03];if(side==='north')return[x+(u-.5)*b.w,y,z-b.d/2-.03];if(side==='east')return[x+b.w/2+.03,y,z+(u-.5)*b.d];return[x-b.w/2-.03,y,z+(u-.5)*b.d]}
    wallRect(b,side,u1,u2,y1,y2,fill,stroke){this.poly([this.wallCoords(b,side,u1,y1),this.wallCoords(b,side,u2,y1),this.wallCoords(b,side,u2,y2),this.wallCoords(b,side,u1,y2)],fill,stroke,stroke?1:0)}
    window(b,side,u,y){
      const p=()=>{};this.wallRect(b,side,u-.095,u+.095,y,y+1.9,b.trim,'#856e6080');this.wallRect(b,side,u-.075,u+.075,y+.2,y+1.7,'#638e9e','#284c55');
      this.line([this.wallCoords(b,side,u,y+.3),this.wallCoords(b,side,u,y+1.7)],'#e7e2c3',1.6);
      this.line([this.wallCoords(b,side,u-.075,y+1),this.wallCoords(b,side,u+.075,y+1)],'#e7e2c3',1.5);
      this.wallRect(b,side,u-.11,u+.11,y-.05,y+.14,'#dcb99b');
    }
    building(b){
      const x1=b.x-b.w/2,x2=b.x+b.w/2,z1=b.z-b.d/2,z2=b.z+b.d/2,h=b.h,c=this.cam.c;
      const faces=[
        {side:'north',normal:c.z<z1,pts:[[x2,0,z1],[x1,0,z1],[x1,h,z1],[x2,h,z1]],tone:'#00000022'},
        {side:'south',normal:c.z>z2,pts:[[x1,0,z2],[x2,0,z2],[x2,h,z2],[x1,h,z2]],tone:'#ffffff18'},
        {side:'west',normal:c.x<x1,pts:[[x1,0,z1],[x1,0,z2],[x1,h,z2],[x1,h,z1]],tone:'#00000018'},
        {side:'east',normal:c.x>x2,pts:[[x2,0,z2],[x2,0,z1],[x2,h,z1],[x2,h,z2]],tone:'#ffffff0a'}
      ];
      faces.filter(f=>f.normal).sort((a,b)=>this.depth(...b.pts[0])-this.depth(...a.pts[0])).forEach(f=>{
        this.poly(f.pts,b.wall,'#635a4a88');this.poly([[...f.pts[2]],[...f.pts[3]], [...f.pts[3].slice(0,1),h-.28,...f.pts[3].slice(2)], [...f.pts[2].slice(0,1),h-.28,...f.pts[2].slice(2)]],f.tone);
        for(let k=.2;k<1;k+=.2)this.line([this.wallCoords(b,f.side,k,.2),this.wallCoords(b,f.side,k,h-.45)],'#8d746625',1);
        this.window(b,f.side,.2,3.1);this.window(b,f.side,.8,3.1);
        if(b.h>=11){this.window(b,f.side,.2,7);this.window(b,f.side,.8,7)}
        if(f.side===b.front){
          this.wallRect(b,f.side,.41,.59,0,2.9,'#315a60','#f5e6c3');this.wallRect(b,f.side,.445,.555,.95,2.25,'#6e989d');
          const door=this.project(...this.wallCoords(b,f.side,.49,2.02));if(door){const rad=clamp(door.scale*.08,2,7);this.ctx.fillStyle='#efd58e';this.ctx.beginPath();this.ctx.arc(door.x+rad*3,door.y+rad,rad,0,TAU);this.ctx.fill()}
          const sign=this.project(...this.wallCoords(b,f.side,.5,4.9));if(sign){const sw=Math.min(this.w*.23,Math.max(78,sign.scale*(b.w*.32)));this.ctx.fillStyle='#183f46';this.ctx.strokeStyle='#f0dba7';this.ctx.lineWidth=2;this.ctx.beginPath();this.ctx.roundRect(sign.x-sw/2,sign.y-16,sw,32,5);this.ctx.fill();this.ctx.stroke();this.ctx.font=`900 ${clamp(sw/(b.name.length*.68),10,20)}px ${FONT}`;this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.fillStyle='#fff2d0';this.ctx.fillText(b.name,sign.x,sign.y,sw-8)}
          this.wallRect(b,f.side,.37,.63,2.8,3.25,b.trim);
        }
      });
      // Slight overhanging pitched roof, ridge parallel to Z.
      const over=.58,rise=b.type==='civic'?3.4:2.4;
      this.poly([[x1-over,h,z1-over],[x1-over,h,z2+over],[b.x,h+rise,z2+over],[b.x,h+rise,z1-over]],b.roof,'#3c4d5350');
      this.poly([[b.x,h+rise,z1-over],[b.x,h+rise,z2+over],[x2+over,h,z2+over],[x2+over,h,z1-over]],b.roof,'#3c4d5350');
      this.line([[b.x,h+rise,z1-over],[b.x,h+rise,z2+over]],'#f3e0c681',2);
      const portal=this.project(b.x,h+rise+.18,b.z);if(portal&&b.type==='civic')this.drawScreenText(portal.x,portal.y,'✷',clamp(portal.scale*1.9,13,34),'#f1d386');
      if(b.type==='shop'||b.type==='civic')this.drawAwning(b);
      // Layered flower boxes outside window bases.
      if(b.type!=='factory')for(const side of [b.front])for(const u of [.2,.8]){const p=this.project(...this.wallCoords(b,side,u,3));if(p&&p.depth>0){const r=clamp(p.scale*.1,2,9);this.ctx.fillStyle='#466b50';this.ctx.beginPath();this.ctx.ellipse(p.x,p.y,r*2,r*.6,0,0,TAU);this.ctx.fill();for(let j=-1;j<=1;j++){this.ctx.fillStyle=j===0?'#f7b98b':'#e6d7ed';this.ctx.beginPath();this.ctx.arc(p.x+j*r*.8,p.y-r*.6,r*.48,0,TAU);this.ctx.fill()}}}
    }
    drawAwning(b){
      const side=b.front,y=2.8;const t1=this.wallCoords(b,side,.32,y),t2=this.wallCoords(b,side,.68,y);const to=(a)=>{const q=[...a];if(side==='south')q[2]+=1.15;else if(side==='north')q[2]-=1.15;else if(side==='east')q[0]+=1.15;else q[0]-=1.15;q[1]-=.5;return q};
      this.poly([t1,t2,to(t2),to(t1)],'#eed8ad','#f4e6d6');for(let i=0;i<6;i++){const u=.32+i*.06,p1=this.wallCoords(b,side,u,y),p2=this.wallCoords(b,side,u+.03,y);this.poly([p1,p2,to(p2),to(p1)],i%2?'#c6776b':'#f6e6b6')}
    }
    drawScreenText(x,y,txt,size,color){const c=this.ctx;c.font=`900 ${size}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1e3439';c.fillText(txt,x+1,y+2);c.fillStyle=color;c.fillText(txt,x,y)}
    tree(x,z,f=1){const base=this.project(x,0,z),top=this.project(x,5*f,z);if(!base||!top)return;const r=clamp(base.scale*.55*f,5,78),c=this.ctx;
      this.line([[x,0,z],[x,5*f,z]],'#73574a',clamp(base.scale*.22*f,2,12));
      for(const [dx,dy,scale,col] of [[-.65,.4,.85,'#5e9b76'],[.7,-.1,.88,'#77af7b'],[0,-.48,1.03,'#8ac291'],[.08,.38,.78,'#a0c998']]){c.beginPath();c.fillStyle=col;c.arc(top.x+dx*r,top.y+dy*r,r*scale,0,TAU);c.fill()}
      for(let i=0;i<7;i++){const a=i*2.4;const xx=top.x+Math.cos(a)*r*.9,yy=top.y+Math.sin(a)*r*.8;c.fillStyle=i%2?'#e4ce80':'#f6db9c';c.beginPath();c.arc(xx,yy,clamp(r*.10,1,7),0,TAU);c.fill()}
    }
    // A street lamp with a warm lantern and a hanging basket of flowers.
    lamp(x,z){const c=this.ctx;this.line([[x,0,z],[x,4.3,z]],'#2f4a50',4);this.line([[x,4.15,z],[x+.75,4.15,z]],'#2f4a50',3);
      const head=this.project(x,4.45,z);if(!head)return;const r=clamp(head.scale*.2,2.5,11);
      c.save();c.globalAlpha=this.step>=14?.6:.35;c.fillStyle='#fff1c4';c.beginPath();c.arc(head.x,head.y,r*(this.step>=14?2.8:2.1),0,TAU);c.fill();c.restore();
      c.fillStyle='#ffe9a8';c.strokeStyle='#2f4a50';c.lineWidth=Math.max(1,r*.25);c.beginPath();c.roundRect(head.x-r*.7,head.y-r,r*1.4,r*1.9,r*.3);c.fill();c.stroke();
      const bask=this.project(x+.75,3.55,z);if(!bask)return;const b=clamp(bask.scale*.18,2,9);
      this.line([[x+.75,4.15,z],[x+.75,3.7,z]],'#2f4a50',1.5);
      c.fillStyle='#5f8a5a';c.beginPath();c.ellipse(bask.x,bask.y,b*1.3,b*.8,0,0,TAU);c.fill();
      for(const [dx,dy,col] of [[-1,-.4,'#e88aa6'],[0,-.8,'#f4f0f6'],[1,-.4,'#c9a3df'],[-.5,.3,'#e88aa6'],[.6,.35,'#f7c1d0']]){c.fillStyle=col;c.beginPath();c.arc(bask.x+dx*b,bask.y+dy*b,b*.45,0,TAU);c.fill()}
    }
    // A raised planter of flowers, like the beds on the title screen.
    planter(x,z){const c=this.ctx;this.box(x-.85,z-.85,x+.85,z+.85,0,.65,'#b8a58b','#8faf7f','#6d5d4b66');
      const top=this.project(x,.75,z);if(!top)return;const f=clamp(top.scale*.12,1.5,7);
      const cols=['#e88aa6','#c9a3df','#f4f0f6','#9fc4e8','#e88aa6','#f7c1d0','#c9a3df'];
      for(let i=0;i<7;i++){const a=i*2.2+x,rr=f*(1.2+(i%3)*.8);c.fillStyle=cols[i];c.beginPath();c.arc(top.x+Math.cos(a)*rr*1.6,top.y+Math.sin(a)*rr*.7-f*.6,f*.75,0,TAU);c.fill()}
      c.fillStyle='#5f8a5a';c.beginPath();c.arc(top.x,top.y-f*.2,f*.6,0,TAU);c.fill();
    }
    bench(x,z,rot=0){const c=this.ctx,base=this.project(x,0,z);if(!base)return;this.rect(x-1.5,z-.45,x+1.5,z+.45,'#5d7171',.42);this.line([[x-1.4,.46,z-.3],[x+1.4,.46,z-.3]],'#e6b678',4);this.line([[x-1.4,.85,z+.25],[x+1.4,.85,z+.25]],'#c99161',7);for(const k of [-1,1])this.line([[x+k,.43,z],[x+k,0,z]],'#536267',4)}
    busStop(){const x=8,z=4;this.rect(x-2.2,z-1.4,x+2.2,z+1.35,'#b7c3bc',.02);for(const dx of [-2,2])for(const dz of [-1,1])this.line([[x+dx,0,z+dz],[x+dx,3.4,z+dz]],'#45656e',5);
      this.poly([[x-2.3,3.4,z-1.6],[x+2.3,3.4,z-1.6],[x+2.3,3.4,z+1.6],[x-2.3,3.4,z+1.6]],'#467c83','#f3dfaa');this.bench(x,z+.1);
      const p=this.project(x,3.45,z);if(p)this.drawScreenText(p.x,p.y,'BUS',clamp(p.scale*.29,11,20),'#fdf4d7')}
    noticeBoard(){const x=-10,z=2;this.line([[x-2,0,z],[x-2,3.7,z]],'#6d5d4b',6);this.line([[x+2,0,z],[x+2,3.7,z]],'#6d5d4b',6);this.poly([[x-2.4,2.2,z],[x+2.4,2.2,z],[x+2.4,4.4,z],[x-2.4,4.4,z]],'#8d624f','#efdbb1');this.poly([[x-2.08,2.4,z+.01],[x+2.08,2.4,z+.01],[x+2.08,4.2,z+.01],[x-2.08,4.2,z+.01]],'#efd5a0');
      const p=this.project(x,3.3,z+.04);if(p){const s=clamp(p.scale*.6,8,24);this.drawScreenText(p.x,p.y-12,'COMMUNITY',s*.65,'#5b6d6b');this.drawScreenText(p.x,p.y+10,this.poster?(this.slogan||'LET THE BUS ROLL'):'NOTICE BOARD',s*.6,this.poster?(this.ink||'#bc594f'):'#7b7771')}}
    billboard(){const x=16,z=-26;this.line([[x-3,0,z],[x-3,8,z]],'#515c60',9);this.line([[x+3,0,z],[x+3,8,z]],'#515c60',9);this.poly([[x-5,7,z],[x+5,7,z],[x+5,13,z],[x-5,13,z]],'#e9c777','#374e50');const p=this.project(x,10.5,z);if(!p)return;const c=this.ctx,r=clamp(p.scale*2.1,10,75);
      c.save();c.fillStyle='#e78458';c.beginPath();c.ellipse(p.x,p.y-r*.06,r*.95,r*.9,0,0,TAU);c.fill();c.fillStyle='#eec26d';c.beginPath();c.ellipse(p.x,p.y-r*.75,r*1.05,r*.32,-.18,0,TAU);c.fill();c.fillStyle='#21353c';for(const dx of [-.35,.35]){c.beginPath();c.arc(p.x+dx*r,p.y-r*.07,r*.075,0,TAU);c.fill()}c.lineWidth=Math.max(2,r*.09);c.strokeStyle='#8b4739';c.beginPath();c.arc(p.x,p.y+r*.12,r*.36,.05,3.05);c.stroke();c.restore();
      const s=this.project(x,6.4,z);if(s)this.drawScreenText(s.x,s.y,this.billboardText(),clamp(s.scale*.29,10,19),'#f5db91')}
    // Without the draft lines the billboard keeps its FOUNDATIONv11 slogans.
    billboardText(){if(!CONTENT.draftLines)return this.rally?'UNAUTHORIZED FUN!':'ORDER IS GREAT!';return this.step>=20?'ROUTE 7 WAS MY IDEA!':this.step>=13?'I ♥ BUSES (ALWAYS)!':this.step>=7?'MEETINGS ARE OVERRATED!':this.rally?'UNAUTHORIZED FUN!':['ORDER IS GREAT!','ORDER IS GREAT!','BUSES ARE A FAD!','BUSES ARE A FAD!','CHANTING IS NOISE!','POSTERS ARE CLUTTER!'][Math.min(this.step,5)]}
    // A printed poster: a sheet in the chosen ink with a bus and lines of lettering. Drawn flat on a wall or post.
    posterSheet(x1,x2,y1,y2,z){const ink=this.ink||'#ffce76';this.poly([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],ink,'#253f44',1.5);
      const w=x2-x1,h=y2-y1;this.poly([[x1+w*.3,y1+h*.62,z+.005],[x2-w*.3,y1+h*.62,z+.005],[x2-w*.3,y1+h*.85,z+.005],[x1+w*.3,y1+h*.85,z+.005]],'#2f5560');
      for(const f of [.42,.3,.18])this.line([[x1+w*.18,y1+h*f,z+.005],[x2-w*.18,y1+h*f,z+.005]],'#253f44',1.6)}
    postersUp(){if(!this.poster)return;this.posterSheet(-23.6,-22.4,1.2,2.6,-9.96);this.posterSheet(19.4,20.6,1.3,2.7,-10.96);this.posterSheet(.35,1.25,1,2.1,12.65)}
    // The official timetable at the shelter. The bus is still cancelled; the ending says so.
    timetable(){const x=12.4,z=3.1;this.line([[x,0,z],[x,2.6,z]],'#45656e',4);this.poly([[x-.75,1.7,z],[x+.75,1.7,z],[x+.75,2.6,z],[x-.75,2.6,z]],'#f6f1e2','#45656e',1.5);
      const p=this.project(x,2.32,z+.02),q=this.project(x,1.95,z+.02),run=this.step>=13;if(p&&q){this.drawScreenText(p.x,p.y,run?'EVENING BUS':'LAST BUS',clamp(p.scale*.2,7,13),'#2f5560');this.drawScreenText(q.x,q.y,!run?'CANCELLED':this.step>=21?'ROUTE 7 · NIGHTLY':'PILOT 7:15',clamp(q.scale*.2,7,13),run?'#2e7d57':'#bc594f')}}
    // A painted sign at The Stacks for the second mural, from chapter 2 on.
    boycottSign(){if(this.step<7)return;const z=23.3;for(const x of [-24.4,-19.6])this.line([[x,0,z],[x,1.5,z]],'#6d5d4b',4);
      this.poly([[-24.7,1.1,z],[-19.3,1.1,z],[-19.3,2.2,z],[-24.7,2.2,z]],'#183f46','#f0dba7',2);
      const p=this.project(-22,1.65,z+.02);if(p)this.drawScreenText(p.x,p.y,'BUS BOYCOTT 1955–56',clamp(p.scale*.24,8,14),'#fff2d0')}
    // Ari's ride-share board: a cork board that fills up with ride cards once the riders are matched.
    rideBoard(){if(this.step<7)return;const x=15.5,z=3;for(const dx of [-1.3,1.3])this.line([[x+dx,0,z],[x+dx,2.6,z]],'#6d5d4b',4);
      this.poly([[x-1.5,1.3,z],[x+1.5,1.3,z],[x+1.5,2.6,z],[x-1.5,2.6,z]],'#c89a63','#6d5d4b',2);
      const cards=this.step>=9?8:2,cols=['#ffce76','#b4dac0','#e78f80','#f6f1e2'];
      for(let i=0;i<cards;i++){const cx=x-1.15+(i%4)*.72,cy=i<4?2.05:1.5;this.poly([[cx,cy,z+.01],[cx+.5,cy,z+.01],[cx+.5,cy+.4,z+.01],[cx,cy+.4,z+.01]],cols[i%4])}
      const p=this.project(x,2.95,z);if(p)this.drawScreenText(p.x,p.y,'RIDE BOARD',clamp(p.scale*.24,8,14),'#fdf4d7')}
    // A standing sign outside City Hall for the council meeting, and the result after the vote.
    councilSign(){if(this.step<6||!CONTENT.chapter2)return;const x=5,z=-31.6;for(const dx of [-1.3,1.3])this.line([[x+dx,0,z],[x+dx,1.9,z]],'#6d5d4b',4);
      this.poly([[x-1.5,.75,z],[x+1.5,.75,z],[x+1.5,2,z],[x-1.5,2,z]],'#fff5d9','#305057',2);
      const p=this.project(x,1.38,z+.02);if(p){const s=clamp(p.scale*.22,8,13),done=this.step>=13;this.drawScreenText(p.x,p.y-s*.62,this.step>=20?'ROUTE 7':done?'PILOT BUS':'PUBLIC',s,done?'#2e7d57':'#bc594f');this.drawScreenText(p.x,p.y+s*.62,done?'APPROVED':'COMMENT',s,done?'#2e7d57':'#bc594f')}}
    // The pilot evening bus waiting at the stop once it runs.
    // shortcut: the bus is scenery and does not block walking; make it solid only if canStand learns about chapters without breaking saved positions.
    pilotBus(){if(this.step<14)return;const x1=2.6,x2=13.4,z1=-1.6,z2=.9,c=this.cam.c;
      this.rect(x1-.2,z1-.2,x2+.4,z2+.5,'#3a463e30',.04);
      this.box(x1,z1,x2,z2,.5,3.3,'#f2b74e','#f6e6c2','#253f44aa');
      if(c.z>z2)for(let x=x1+1;x<x2-1;x+=1.6)this.poly([[x,1.8,z2+.02],[x+1.2,1.8,z2+.02],[x+1.2,2.9,z2+.02],[x,2.9,z2+.02]],'#638e9e','#284c55',1);
      for(const x of [x1+1.8,x2-1.8])for(const z of [z1,z2]){const w=this.project(x,.5,z);if(w){const r=clamp(w.scale*.5,3,24);this.ctx.fillStyle='#2b3438';this.ctx.beginPath();this.ctx.arc(w.x,w.y,r,0,TAU);this.ctx.fill()}}
      const p=this.project((x1+x2)/2,1.2,z2+.05);if(p&&c.z>z2)this.drawScreenText(p.x,p.y,'PILOT ROUTE · 7:15',clamp(p.scale*.3,9,18),'#183f46')}
    // The crew's banner at the bus stop carries the printed slogan, in the chosen ink.
    banner(){if(!this.poster)return;const z=6.1;for(const x of [4.6,11.6])this.line([[x,0,z],[x,3.3,z]],'#6d5d4b',5);
      this.poly([[4.6,2.35,z],[11.6,2.35,z],[11.6,3.25,z],[4.6,3.25,z]],'#183f46','#f0dba7',2);
      const p=this.project(8.1,2.8,z+.02);if(p)this.drawScreenText(p.x,p.y,this.slogan||'LET THE BUS ROLL',clamp(p.scale*.3,9,18),this.ink||'#bc594f')}
    // A small hand-held sign in the chosen ink, for the neighbors who carry one.
    handSign(p){if(!this.poster||!p.sign)return;const x=p.x+.5,z=p.z+.05;this.line([[x,.9,z],[x,2.95,z]],'#6d5d4b',3);this.posterSheet(x-.45,x+.45,2.35,3.15,z)}
    person(p,dt){const foot=this.project(p.x,0,p.z);if(!foot)return;const c=this.ctx,s=clamp(foot.scale,7,60),bob=this.reduceMotion?0:p.player?Math.sin(this.clock*7+(p.id.length||0))*s*.022*(this.moving?1:0):(this.rally&&(p.places||p.id.startsWith('crowd')))?-Math.abs(Math.sin(this.clock*4.8+p.x))*s*.09:0,fx=foot.x,fy=foot.y+bob;
      // Character shadow anchors model to the world.
      c.fillStyle='#304a4741';c.beginPath();c.ellipse(fx,fy,s*.45,s*.15,0,0,TAU);c.fill();
      c.strokeStyle='#344650';c.lineWidth=Math.max(2,s*.11);c.lineCap='round';c.beginPath();c.moveTo(fx-s*.15,fy-s*.55);c.lineTo(fx-s*.22,fy-s*.12);c.moveTo(fx+s*.15,fy-s*.55);c.lineTo(fx+s*.22,fy-s*.12);c.stroke();
      c.fillStyle=p.color;c.strokeStyle='#243c42';c.lineWidth=Math.max(1.3,s*.045);c.beginPath();c.moveTo(fx-s*.42,fy-s*1.35);c.lineTo(fx+s*.42,fy-s*1.35);c.lineTo(fx+s*.3,fy-s*.5);c.lineTo(fx-s*.3,fy-s*.5);c.closePath();c.fill();c.stroke();
      c.strokeStyle=p.skin;c.lineWidth=Math.max(3,s*.13);c.beginPath();c.moveTo(fx-s*.41,fy-s*1.18);c.lineTo(fx-s*.52,fy-s*.72);c.moveTo(fx+s*.4,fy-s*1.18);c.lineTo(fx+s*.49,fy-s*.7);c.stroke();
      c.fillStyle=p.skin;c.beginPath();c.ellipse(fx,fy-s*1.63,s*.39,s*.47,0,0,TAU);c.fill();
      c.fillStyle=p.hair;c.beginPath();c.arc(fx,fy-s*1.86,s*.4,Math.PI,0);c.lineTo(fx+s*.37,fy-s*1.62);c.quadraticCurveTo(fx,fy-s*1.97,fx-s*.37,fy-s*1.59);c.fill();
      c.fillStyle='#283b41';for(const dx of [-.13,.13]){c.beginPath();c.arc(fx+dx*s,fy-s*1.61,s*.038,0,TAU);c.fill()}c.strokeStyle='#80554d';c.lineWidth=Math.max(1,s*.028);c.beginPath();c.arc(fx,fy-s*1.48,s*.12,.2,Math.PI-.2);c.stroke();
      if(p.player){c.fillStyle='#e7ae64';c.fillRect(fx-s*.37,fy-s*1.3,s*.12,s*.56);c.fillStyle='#e4ecbc';c.beginPath();c.arc(fx+s*.21,fy-s*.95,s*.105,0,TAU);c.fill()}
      if(p.id==='jax'||p.id==='jo'){const name=this.project(p.x,2.7,p.z);if(name&&name.scale>15){c.textAlign='center';c.font=`900 ${clamp(s*.32,10,19)}px ${FONT}`;c.fillStyle='#16363eee';c.fillText(p.name,name.x+1,name.y+2);c.fillStyle='#fff7e1';c.fillText(p.name,name.x,name.y)}}
    }
    scenery(){
      if(this.room){this.roomScene();return}
      const objects=[];for(const b of scene.buildings)objects.push({d:this.depth(b.x,b.h/2,b.z),draw:()=>this.building(b)});
      for(const t of [...scene.trees,...scene.moreTrees])objects.push({d:this.depth(t[0],2,t[1]),draw:()=>this.tree(...t)});
      for(const l of scene.lamps)objects.push({d:this.depth(l[0],2,l[1]),draw:()=>this.lamp(...l)});
      for(const p of scene.planters)objects.push({d:this.depth(p[0],.4,p[1]),draw:()=>this.planter(...p)});
      for(const b of scene.benches)objects.push({d:this.depth(b[0],.5,b[1]),draw:()=>this.bench(...b)});
      objects.push({d:this.depth(8,2,4),draw:()=>this.busStop()},{d:this.depth(-10,3,2),draw:()=>this.noticeBoard()},{d:this.depth(16,7,-26),draw:()=>this.billboard()});
      for(const s of MURAL.stops)objects.push({d:this.depth(s.x,1.4,s.z+1.5),draw:()=>this.muralStop(s)});
      objects.push({d:this.depth(-15.9,1,9.3),draw:()=>this.muralSign()},{d:this.depth(-18,2,-8.9),draw:()=>this.pressLine()},{d:this.depth(-19.9,.6,-7.4),draw:()=>this.pressTable()},
        {d:this.depth(-2,2,12.6),draw:()=>this.chantBanner()},{d:this.depth(-2.4,.4,15.9),draw:()=>this.chantKit()},{d:this.depth(12.7,1,-9.4),draw:()=>this.academySign()});
      for(const p of [...scene.people,...this.crowd()])objects.push({d:this.depth(p.x,1,p.z),draw:()=>{this.person(p);this.handSign(p)}});
      objects.push({d:this.depth(-22,1.5,23.3),draw:()=>this.boycottSign()},{d:this.depth(15.5,1.5,3),draw:()=>this.rideBoard()},{d:this.depth(5,1,-31.6),draw:()=>this.councilSign()},{d:this.depth(8,1.8,-.3),draw:()=>this.pilotBus()});
      objects.push({d:this.depth(8.1,2.8,6.1),draw:()=>this.banner()},{d:this.depth(12.4,1.5,3.1),draw:()=>this.timetable()},{d:this.depth(-2,1.5,-12),draw:()=>this.postersUp()});
      objects.sort((a,b)=>b.d-a.d);for(const o of objects)o.draw();
    }
    // A room: the floor, the walls (the ones between the camera and the room are cut low), furniture and people.
    roomScene(){const r=this.room,hw=r.w/2,hd=r.d/2,c=this.cam.c,objects=[];
      this.rect(-hw,-hd,hw,hd,r.floor);for(let x=-hw+1.5;x<hw;x+=1.5)this.line([[x,.01,-hd],[x,.01,hd]],'#00000014',1);
      this.rect(-1.1,hd-1.1,1.1,hd,'#b56e69',.02);
      if(r.door==='nest')this.rect(-.6,-.8,3,1.6,'#7e9b79',.02); // the practice mats
      for(const [x1,z1,x2,z2,nx,nz] of [[-hw,-hd,hw,-hd,0,-1],[hw,-hd,hw,hd,1,0],[hw,hd,-hw,hd,0,1],[-hw,hd,-hw,-hd,-1,0]]){
        const mx=(x1+x2)/2,mz=(z1+z2)/2,near=(c.x-mx)*nx+(c.z-mz)*nz>0,h=near||r.open?.35:r.h;
        objects.push({d:this.depth(mx,h/2,mz)+(near?-50:50),draw:()=>{this.poly([[x1,0,z1],[x2,0,z2],[x2,h,z2],[x1,h,z1]],near?r.trim:r.wall,'#305057',1.5);if(!near)this.line([[x1,h*.62,z1],[x2,h*.62,z2]],'#ffffff55',3)}});
      }
      for(const b of r.props)objects.push({d:this.depth(b.x,b.h/2,b.z),draw:()=>this.furniture(b)});
      for(const m of r.stands||[])objects.push({d:this.depth(m.x,.8,m.z),draw:()=>{this.line([[m.x,0,m.z],[m.x,1.45,m.z]],'#2f3b3d',3);const h=this.project(m.x,1.55,m.z);if(h){const c=this.ctx;c.fillStyle='#2f3b3d';c.beginPath();c.arc(h.x,h.y,clamp(h.scale*.12,3,9),0,TAU);c.fill()}}}); // a microphone stand
      for(const p of [scene.people[0],...r.people])objects.push({d:this.depth(p.x,1,p.z),draw:()=>this.person(p)});
      objects.sort((a,b)=>b.d-a.d);for(const o of objects)o.draw();
    }
    // A piece of furniture: the sides that face the camera, then the top, then its sign if it has one.
    furniture(b){const c=this.cam.c,x1=b.x-b.w/2,x2=b.x+b.w/2,z1=b.z-b.d/2,z2=b.z+b.d/2;
      for(const [ax,az,bx,bz,nx,nz] of [[x1,z1,x2,z1,0,-1],[x2,z1,x2,z2,1,0],[x2,z2,x1,z2,0,1],[x1,z2,x1,z1,-1,0]])
        if((c.x-(ax+bx)/2)*nx+(c.z-(az+bz)/2)*nz>0)this.poly([[ax,0,az],[bx,0,bz],[bx,b.h,bz],[ax,b.h,az]],b.side,'#305057',1.2);
      this.poly([[x1,b.h,z1],[x2,b.h,z1],[x2,b.h,z2],[x1,b.h,z2]],b.top,'#305057',1.2);
      if(b.label){const p=this.project(b.x,b.h+.7,b.z);if(p)this.drawScreenText(p.x,p.y,b.label,clamp(p.scale*.3,9,18),b.labelColor)}}
    markers(){const c=this.ctx;if(this.walkTarget){const t=this.walkTarget,ring=[];for(let k=0;k<16;k++){const a=k/16*TAU;ring.push([t.x+Math.cos(a)*.55,.06,t.z+Math.sin(a)*.55])}this.poly(ring,'#fff5d966','#305057',2)}const markers=this.targets();const nearby=this.getNearby();for(const p of markers){if(p.id!==this.goalId())continue;const proj=this.project(p.x,5.1,p.z);if(!proj)continue;const sz=clamp(proj.scale*.75,15,44);c.save();c.globalAlpha=.92;c.fillStyle='#ffce5c';c.strokeStyle='#253f44';c.lineWidth=2;c.beginPath();c.moveTo(proj.x,proj.y+sz/2);c.lineTo(proj.x-sz*.3,proj.y);c.lineTo(proj.x,proj.y-sz*.55);c.lineTo(proj.x+sz*.3,proj.y);c.closePath();c.fill();c.stroke();c.restore()}
      if(nearby){const proj=this.project(nearby.x,3.6,nearby.z);if(proj){c.fillStyle='#fff5d9';c.strokeStyle='#305057';c.lineWidth=2;c.beginPath();c.font=`900 14px ${FONT}`;const label=this.promptText(nearby),wide=Math.max(76,((c.measureText(label)||{}).width||50)+26);c.beginPath();c.roundRect(proj.x-wide/2,proj.y-17,wide,31,14);c.fill();c.stroke();c.fillStyle='#234349';c.textAlign='center';c.fillText(label,proj.x,proj.y+3)}}
    }
    // People are talked to; places and signs are looked at or read. Touch screens tap instead of pressing E.
    promptText(p){return `${this.touch?'TAP':'E'}  •  ${p.icon==='🚌'?'RIDE':p.door?'GO IN':p.id==='exit'?'GO OUT':p.name==='Planter'?'WATER':p.icon?(p.id==='billboard'?'READ':'LOOK'):'TALK'}`}
    // Screen area kept clear of the title, quest card, buttons, interaction prompt and touch pad, so the pointer never hides under them.
    clearArea(){const narrow=this.w<720;return {left:46,right:46,top:narrow?172:92,bottom:this.touch||narrow?246:162,card:narrow?null:{w:404,h:208}}}
    // Where the next stop is, for the pointer at the screen edge. Null when there is no next stop,
    // or when its bouncing marker is already in view.
    goalPointer(){
      const id=this.goalId();if(!id||!this.cam)return null;
      const goal=this.targets().find(s=>s.id===id),pl=scene.people[0],a=this.clearArea();
      const inView=(x,y)=>x>a.left&&x<this.w-a.right&&y>a.top&&y<this.h-a.bottom&&!(a.card&&x<a.card.w&&y<a.card.h);
      const mark=this.project(goal.x,5.1,goal.z);
      if(mark&&inView(mark.x,mark.y))return null;
      const me=this.project(pl.x,1.2,pl.z)||{x:this.w/2,y:this.h/2},there=this.project(goal.x,1.2,goal.z);
      let dx,dy;
      if(there){dx=there.x-me.x;dy=there.y-me.y}
      else{const {r,f}=this.cam,gx=goal.x-pl.x,gz=goal.z-pl.z;dx=gx*r.x+gz*r.z;dy=-(gx*f.x+gz*f.z)} // behind the camera: use the ground direction
      const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
      const ox=clamp(me.x,a.left+1,this.w-a.right-1),oy=clamp(me.y,a.top+1,this.h-a.bottom-1);
      const kx=dx>0?(this.w-a.right-ox)/dx:dx<0?(a.left-ox)/dx:Infinity,ky=dy>0?(this.h-a.bottom-oy)/dy:dy<0?(a.top-oy)/dy:Infinity,k=Math.min(kx,ky);
      let x=ox+dx*k,y=oy+dy*k;
      if(a.card&&x<a.card.w+96&&y<a.card.h+24)y=a.card.h+24; // slide out from under the quest card
      return {id,name:goal.name,x,y,angle:Math.atan2(dy,dx),distance:Math.hypot(goal.x-pl.x,goal.z-pl.z)};
    }
    // The next stop for each step. Chapter 2 sends you back to Jax, then to the new places and three neighbors in turn.
    goalId(){const t=this.townGoal();return !this.room||!t?t:t===this.room.door?this.room.goal:'exit'}
    townGoal(){return ['jax','history','rehearsal','chant','poster','rally','jax','history2','rides','elder','kid','shopkeeper','council','rally','jax','rides','radio','records','cafe','council','rally',null][this.step]??null}
    targets(){return this.room?[...this.room.people,...this.room.spots]:[...scene.people.slice(1),...this.places(),...(CONTENT.roadmap?scene.planters:[]).map(([x,z],i)=>({id:'planter'+i,name:'Planter',x,z,icon:'✿'}))]}
    getNearby(){this.placePeople();const pl=scene.people[0],reach=this.room?2.2:5.5;const nearby=this.targets().map(s=>({...s,dist:Math.hypot(pl.x-s.x,pl.z-s.z)})).filter(s=>s.dist<reach).sort((a,b)=>a.dist-b.dist);return nearby.find(s=>s.id===this.goalId())||nearby[0]||null}
    // Chapter 2's places exist only in a build that includes Chapter 2; the doors, Chapter 3's places and Route 7's ride only in one that includes the roadmap.
    places(){return scene.spots.filter(s=>(!s.from||this.step>=s.from)&&(CONTENT.chapter2||!CHAPTER2_PLACES.includes(s.id))&&(CONTENT.roadmap||!ROADMAP_PLACES.includes(s.id)))}
    tryInteract(canvasClick=false,sx=0,sy=0){const p=this.getNearby();if(!p)return false;if(canvasClick){const proj=this.project(p.x,2,p.z);if(!proj||Math.hypot(sx-proj.x,sy-proj.y)>140)return false}this.onInteract(p.id,p);return true}
    // Tap or click: talk to whoever is nearby and under the finger; otherwise walk to the spot on the ground.
    tapAt(sx,sy){if(this.tryInteract(true,sx,sy))return;const g=this.groundAt(sx,sy);this.walkTarget=g?{x:g.x,z:g.z,stuck:0}:null}
    // The point on the ground under a screen position, or null for the sky. The exact inverse of project().
    groundAt(sx,sy){this.camera();const {c,f,r,up,focal}=this.cam,u=(sx-this.w*.5)/focal,v=(this.h*.54-sy)/focal;
      const d={x:f.x+r.x*u+up.x*v,y:f.y+r.y*u+up.y*v,z:f.z+r.z*u+up.z*v};if(d.y>-1e-4)return null;const t=-c.y/d.y;if(t>400)return null;
      return {x:clamp(c.x+d.x*t,-78,78),z:clamp(c.z+d.z*t,-70,68)}}
    walk(dt){const p=scene.people[0];let fx=0,fz=0;const steering=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>this.keys.has(k))||this.mobileMove;if(steering)this.walkTarget=null;if(this.keys.has('w')||this.keys.has('arrowup')||this.mobileMove==='up'){fx-=Math.sin(this.yaw);fz-=Math.cos(this.yaw)}if(this.keys.has('s')||this.keys.has('arrowdown')||this.mobileMove==='down'){fx+=Math.sin(this.yaw);fz+=Math.cos(this.yaw)}if(this.keys.has('a')||this.keys.has('arrowleft')||this.mobileMove==='left'){fx-=Math.cos(this.yaw);fz+=Math.sin(this.yaw)}if(this.keys.has('d')||this.keys.has('arrowright')||this.mobileMove==='right'){fx+=Math.cos(this.yaw);fz-=Math.sin(this.yaw)}const goal=this.walkTarget;if(goal&&!steering){const gx=goal.x-p.x,gz=goal.z-p.z,left=Math.hypot(gx,gz);if(left<.3)this.walkTarget=null;else{fx=gx;fz=gz}}const before={x:p.x,z:p.z};const l=Math.hypot(fx,fz);this.moving=l>.01;if(l){fx/=l;fz/=l;const speed=dt*10,tryMove=(x,z)=>this.canStand(x,z);const x=p.x+fx*speed,z=p.z+fz*speed;if(tryMove(x,z)){p.x=x;p.z=z}else if(tryMove(x,p.z))p.x=x;else if(tryMove(p.x,z))p.z=z}if(goal&&this.walkTarget===goal){goal.stuck=Math.hypot(p.x-before.x,p.z-before.z)<dt*2?goal.stuck+dt:0;if(goal.stuck>.35)this.walkTarget=null}if(this.keys.has('q'))this.yaw-=dt*1.8;if(this.keys.has('r'))this.yaw+=dt*1.8;if(this.mobileRotate)this.yaw+=this.mobileRotate*dt*1.8;
      this.focus.x+=(p.x-this.focus.x)*Math.min(1,dt*5);this.focus.z+=(p.z-this.focus.z)*Math.min(1,dt*5)}
    anim(now){const dt=Math.min((now-this.last)/1000,.06);this.last=now;this.clock+=dt;
      // Behind a panel or the title screen the town cannot be played, and redrawing it under the blurred cover
      // every frame only costs battery on phones. So it is drawn once and left still until something it shows
      // changes, the window is resized, or the panel closes.
      const covered=!this.started||this.paused,key=covered?[this.started,this.step,this.poster,this.slogan,this.ink,this.rally,this.reduceMotion,this.room&&this.room.name].join('|'):'';
      if(covered&&!this.redraw&&key===this.stillKey){requestAnimationFrame(this.anim);return}
      this.redraw=false;this.stillKey=key;this.frames=(this.frames||0)+1;
      if(this.started){const e=this.errands();if(e!==this.wasAway){if(this.wasAway!==undefined&&this.onErrands)this.onErrands(e);this.wasAway=e}this.placePeople();if(!this.paused)this.walk(dt);this.camera();this.ground();this.scenery();this.markers();if(!this.paused)this.onNearby(this.getNearby());this.onGoal(this.paused?null:this.goalPointer());if(!this.paused)this.onFrame()}else{const c=this.ctx;c.fillStyle='#b7d4c7';c.fillRect(0,0,this.w,this.h)}requestAnimationFrame(this.anim)}
  }
  window.MischiefWorld=TownWorld;
})();
