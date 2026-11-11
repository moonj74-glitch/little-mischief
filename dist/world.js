/* Little Mischief — dependency-free, original 2.5D town renderer.
 * Data and geometry are deliberately separate from story content so a later
 * Claude Code pass can replace this foundation with an asset-backed renderer.
 */
(function(){
  'use strict';
  const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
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
    people:[
      {id:'player',name:'You',x:1,z:5,color:'#f2b74e',hair:'#4c3e3a',skin:'#bf815e',player:true},
      {id:'jax',name:'Jax',x:-5,z:2,color:'#61a7b1',hair:'#2c323d',skin:'#9b5c46'},
      {id:'jo',name:'Jo',x:-2,z:14,color:'#c77e90',hair:'#342b35',skin:'#d6a580'},
      {id:'shopkeeper',name:'Ms. Dot',x:-17,z:-7,color:'#b5b877',hair:'#b3a3a4',skin:'#b67958'},
      {id:'kid',name:'Pip',x:20,z:6,color:'#d68c5a',hair:'#5b392d',skin:'#b77a58',wander:true},
      {id:'neighbor',name:'Ari',x:34,z:22,color:'#7e9b79',hair:'#3c363d',skin:'#dbab78',wander:true},
      {id:'elder',name:'Em',x:-34,z:12,color:'#9184ad',hair:'#e6d9c1',skin:'#ad7e63',wander:true}
    ],
    spots:[
      {id:'history',name:'Freedom Riders history',x:-9,z:7,icon:'✷'},
      {id:'rehearsal',name:'Nonviolence Academy',x:16,z:-8,icon:'✦'},
      {id:'chant',name:'Chant Forge',x:-2,z:15,icon:'♫'},
      {id:'poster',name:'Poster Press',x:-17,z:-7,icon:'✎'},
      {id:'rally',name:'The Last Bus',x:8,z:4,icon:'☀'},
      {id:'billboard',name:'Mayor Blustermore',x:16,z:-26,icon:'!'}
    ]
  };
  class TownWorld{
    constructor(canvas){
      this.canvas=canvas;this.ctx=canvas.getContext('2d');this.w=1024;this.h=720;this.dpr=1;
      this.yaw=-.42;this.pitch=.63;this.distance=22;this.focus={x:1,z:5};
      this.keys=new Set();this.pointer={down:false,x:0,y:0,moved:false};this.mobileMove=null;this.mobileRotate=0;
      this.step=0;this.poster=false;this.slogan='';this.ink='';this.rally=false;this.started=false;this.paused=false;this.mute=true;
      this.onInteract=()=>{};this.onNearby=()=>{};this.last=performance.now();this.clock=0;
      this.initEvents();this.resize();this.anim=this.anim.bind(this);requestAnimationFrame(this.anim);
    }
    resize(){const r=this.canvas.getBoundingClientRect();this.w=r.width||1024;this.h=r.height||720;this.dpr=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0)}
    initEvents(){
      window.addEventListener('resize',()=>this.resize());
      window.addEventListener('keydown',e=>{if(e.target.closest?.('button,input,select,textarea')||this.paused||!this.started)return;if(['arrowup','arrowdown','arrowleft','arrowright',' ','q','r','e'].includes(e.key.toLowerCase()))e.preventDefault();this.keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e'&&!e.repeat)this.tryInteract()});
      window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));
      window.addEventListener('blur',()=>{this.keys.clear();this.mobileMove=null;this.mobileRotate=0});
      this.canvas.addEventListener('pointerdown',e=>{this.pointer={down:true,x:e.clientX,y:e.clientY,moved:false,id:e.pointerId};this.canvas.setPointerCapture(e.pointerId)});
      this.canvas.addEventListener('pointermove',e=>{if(!this.pointer.down)return;const dx=e.clientX-this.pointer.x,dy=e.clientY-this.pointer.y;if(Math.abs(dx)+Math.abs(dy)>2)this.pointer.moved=true;this.yaw-=dx*.006;this.pitch=clamp(this.pitch+dy*.004,.26,1.14);this.pointer.x=e.clientX;this.pointer.y=e.clientY});
      this.canvas.addEventListener('pointerup',e=>{if(this.pointer.down&&!this.pointer.moved&&this.started&&!this.paused)this.tryInteract(true,e.clientX,e.clientY);this.pointer.down=false});
      this.canvas.addEventListener('pointercancel',()=>{this.pointer.down=false});
      this.canvas.addEventListener('wheel',e=>{e.preventDefault();this.distance=clamp(this.distance+Math.sign(e.deltaY)*2,11,37)},{passive:false});
    }
    setState(data){this.step=data.step||0;this.poster=!!data.poster;this.rally=!!data.rally;const p=scene.people[0];p.x=Number.isFinite(data.x)?data.x:1;p.z=Number.isFinite(data.z)?data.z:5;this.focus={x:p.x,z:p.z}}
    setStep(step){this.step=step}
    getPlayer(){return scene.people[0]}
    canStand(x,z){if(x< -78||x>78||z< -70||z>68)return false;for(const b of scene.buildings)if(Math.abs(x-b.x)<b.w/2+.8&&Math.abs(z-b.z)<b.d/2+.8)return false;return true}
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
    ground(){
      const c=this.ctx,g=c.createLinearGradient(0,0,0,this.h);g.addColorStop(0,'#9ed5d4');g.addColorStop(.5,'#d8e2c2');g.addColorStop(1,'#d0c5a0');c.fillStyle=g;c.fillRect(0,0,this.w,this.h);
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
          const sign=this.project(...this.wallCoords(b,f.side,.5,4.9));if(sign){const sw=Math.min(this.w*.23,Math.max(78,sign.scale*(b.w*.32)));this.ctx.fillStyle='#183f46';this.ctx.strokeStyle='#f0dba7';this.ctx.lineWidth=2;this.ctx.beginPath();this.ctx.roundRect(sign.x-sw/2,sign.y-16,sw,32,5);this.ctx.fill();this.ctx.stroke();this.ctx.font=`900 ${clamp(sw/(b.name.length*.68),10,20)}px Trebuchet MS`;this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.fillStyle='#fff2d0';this.ctx.fillText(b.name,sign.x,sign.y,sw-8)}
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
    drawScreenText(x,y,txt,size,color){const c=this.ctx;c.font=`900 ${size}px Trebuchet MS`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#1e3439';c.fillText(txt,x+1,y+2);c.fillStyle=color;c.fillText(txt,x,y)}
    tree(x,z,f=1){const base=this.project(x,0,z),top=this.project(x,5*f,z);if(!base||!top)return;const r=clamp(base.scale*.55*f,5,78),c=this.ctx;
      this.line([[x,0,z],[x,5*f,z]],'#73574a',clamp(base.scale*.22*f,2,12));
      for(const [dx,dy,scale,col] of [[-.65,.4,.85,'#5e9b76'],[.7,-.1,.88,'#77af7b'],[0,-.48,1.03,'#8ac291'],[.08,.38,.78,'#a0c998']]){c.beginPath();c.fillStyle=col;c.arc(top.x+dx*r,top.y+dy*r,r*scale,0,TAU);c.fill()}
      for(let i=0;i<7;i++){const a=i*2.4;const xx=top.x+Math.cos(a)*r*.9,yy=top.y+Math.sin(a)*r*.8;c.fillStyle=i%2?'#e4ce80':'#f6db9c';c.beginPath();c.arc(xx,yy,clamp(r*.10,1,7),0,TAU);c.fill()}
    }
    bench(x,z,rot=0){const c=this.ctx,base=this.project(x,0,z);if(!base)return;this.rect(x-1.5,z-.45,x+1.5,z+.45,'#5d7171',.42);this.line([[x-1.4,.46,z-.3],[x+1.4,.46,z-.3]],'#e6b678',4);this.line([[x-1.4,.85,z+.25],[x+1.4,.85,z+.25]],'#c99161',7);for(const k of [-1,1])this.line([[x+k,.43,z],[x+k,0,z]],'#536267',4)}
    busStop(){const x=8,z=4;this.rect(x-2.2,z-1.4,x+2.2,z+1.35,'#b7c3bc',.02);for(const dx of [-2,2])for(const dz of [-1,1])this.line([[x+dx,0,z+dz],[x+dx,3.4,z+dz]],'#45656e',5);
      this.poly([[x-2.3,3.4,z-1.6],[x+2.3,3.4,z-1.6],[x+2.3,3.4,z+1.6],[x-2.3,3.4,z+1.6]],'#467c83','#f3dfaa');this.bench(x,z+.1);
      const p=this.project(x,3.45,z);if(p)this.drawScreenText(p.x,p.y,'BUS',clamp(p.scale*.29,11,20),'#fdf4d7')}
    noticeBoard(){const x=-10,z=2;this.line([[x-2,0,z],[x-2,3.7,z]],'#6d5d4b',6);this.line([[x+2,0,z],[x+2,3.7,z]],'#6d5d4b',6);this.poly([[x-2.4,2.2,z],[x+2.4,2.2,z],[x+2.4,4.4,z],[x-2.4,4.4,z]],'#8d624f','#efdbb1');this.poly([[x-2.08,2.4,z+.01],[x+2.08,2.4,z+.01],[x+2.08,4.2,z+.01],[x-2.08,4.2,z+.01]],'#efd5a0');
      const p=this.project(x,3.3,z+.04);if(p){const s=clamp(p.scale*.6,8,24);this.drawScreenText(p.x,p.y-12,'COMMUNITY',s*.65,'#5b6d6b');this.drawScreenText(p.x,p.y+10,this.poster?(this.slogan||'LET THE BUS ROLL'):'NOTICE BOARD',s*.6,this.poster?(this.ink||'#bc594f'):'#7b7771')}}
    billboard(){const x=16,z=-26;this.line([[x-3,0,z],[x-3,8,z]],'#515c60',9);this.line([[x+3,0,z],[x+3,8,z]],'#515c60',9);this.poly([[x-5,7,z],[x+5,7,z],[x+5,13,z],[x-5,13,z]],'#e9c777','#374e50');const p=this.project(x,10.5,z);if(!p)return;const c=this.ctx,r=clamp(p.scale*2.1,10,75);
      c.save();c.fillStyle='#e78458';c.beginPath();c.ellipse(p.x,p.y-r*.06,r*.95,r*.9,0,0,TAU);c.fill();c.fillStyle='#eec26d';c.beginPath();c.ellipse(p.x,p.y-r*.75,r*1.05,r*.32,-.18,0,TAU);c.fill();c.fillStyle='#21353c';for(const dx of [-.35,.35]){c.beginPath();c.arc(p.x+dx*r,p.y-r*.07,r*.075,0,TAU);c.fill()}c.lineWidth=Math.max(2,r*.09);c.strokeStyle='#8b4739';c.beginPath();c.arc(p.x,p.y+r*.12,r*.36,.05,3.05);c.stroke();c.restore();
      const s=this.project(x,6.4,z);if(s)this.drawScreenText(s.x,s.y,this.rally?'UNAUTHORIZED FUN!':'ORDER IS GREAT!',clamp(s.scale*.29,10,19),'#f5db91')}
    person(p,dt){const foot=this.project(p.x,0,p.z);if(!foot)return;const c=this.ctx,s=clamp(foot.scale,7,60),bob=Math.sin(this.clock*7+(p.id.length||0))*s*.022*(p.player&&this.moving?1:0),fx=foot.x,fy=foot.y+bob;
      // Character shadow anchors model to the world.
      c.fillStyle='#304a4741';c.beginPath();c.ellipse(fx,fy,s*.45,s*.15,0,0,TAU);c.fill();
      c.strokeStyle='#344650';c.lineWidth=Math.max(2,s*.11);c.lineCap='round';c.beginPath();c.moveTo(fx-s*.15,fy-s*.55);c.lineTo(fx-s*.22,fy-s*.12);c.moveTo(fx+s*.15,fy-s*.55);c.lineTo(fx+s*.22,fy-s*.12);c.stroke();
      c.fillStyle=p.color;c.strokeStyle='#243c42';c.lineWidth=Math.max(1.3,s*.045);c.beginPath();c.moveTo(fx-s*.42,fy-s*1.35);c.lineTo(fx+s*.42,fy-s*1.35);c.lineTo(fx+s*.3,fy-s*.5);c.lineTo(fx-s*.3,fy-s*.5);c.closePath();c.fill();c.stroke();
      c.strokeStyle=p.skin;c.lineWidth=Math.max(3,s*.13);c.beginPath();c.moveTo(fx-s*.41,fy-s*1.18);c.lineTo(fx-s*.52,fy-s*.72);c.moveTo(fx+s*.4,fy-s*1.18);c.lineTo(fx+s*.49,fy-s*.7);c.stroke();
      c.fillStyle=p.skin;c.beginPath();c.ellipse(fx,fy-s*1.63,s*.39,s*.47,0,0,TAU);c.fill();
      c.fillStyle=p.hair;c.beginPath();c.arc(fx,fy-s*1.86,s*.4,Math.PI,0);c.lineTo(fx+s*.37,fy-s*1.62);c.quadraticCurveTo(fx,fy-s*1.97,fx-s*.37,fy-s*1.59);c.fill();
      c.fillStyle='#283b41';for(const dx of [-.13,.13]){c.beginPath();c.arc(fx+dx*s,fy-s*1.61,s*.038,0,TAU);c.fill()}c.strokeStyle='#80554d';c.lineWidth=Math.max(1,s*.028);c.beginPath();c.arc(fx,fy-s*1.48,s*.12,.2,Math.PI-.2);c.stroke();
      if(p.player){c.fillStyle='#e7ae64';c.fillRect(fx-s*.37,fy-s*1.3,s*.12,s*.56);c.fillStyle='#e4ecbc';c.beginPath();c.arc(fx+s*.21,fy-s*.95,s*.105,0,TAU);c.fill()}
      if(p.id==='jax'||p.id==='jo'){const name=this.project(p.x,2.7,p.z);if(name&&name.scale>15){c.textAlign='center';c.font=`900 ${clamp(s*.32,10,19)}px Trebuchet MS`;c.fillStyle='#16363eee';c.fillText(p.name,name.x+1,name.y+2);c.fillStyle='#fff7e1';c.fillText(p.name,name.x,name.y)}}
    }
    scenery(){
      const objects=[];for(const b of scene.buildings)objects.push({d:this.depth(b.x,b.h/2,b.z),draw:()=>this.building(b)});
      for(const t of scene.trees)objects.push({d:this.depth(t[0],2,t[1]),draw:()=>this.tree(...t)});
      for(const b of scene.benches)objects.push({d:this.depth(b[0],.5,b[1]),draw:()=>this.bench(...b)});
      objects.push({d:this.depth(8,2,4),draw:()=>this.busStop()},{d:this.depth(-10,3,2),draw:()=>this.noticeBoard()},{d:this.depth(16,7,-26),draw:()=>this.billboard()});
      for(const p of scene.people)objects.push({d:this.depth(p.x,1,p.z),draw:()=>this.person(p)});
      objects.sort((a,b)=>b.d-a.d);for(const o of objects)o.draw();
    }
    markers(){const markers=[scene.people[1],...scene.spots];const c=this.ctx;const nearby=this.getNearby();for(const p of markers){if(p.id!==this.goalId())continue;const proj=this.project(p.x,5.1,p.z);if(!proj)continue;const sz=clamp(proj.scale*.75,15,44);c.save();c.globalAlpha=.92;c.fillStyle='#ffce5c';c.strokeStyle='#253f44';c.lineWidth=2;c.beginPath();c.moveTo(proj.x,proj.y+sz/2);c.lineTo(proj.x-sz*.3,proj.y);c.lineTo(proj.x,proj.y-sz*.55);c.lineTo(proj.x+sz*.3,proj.y);c.closePath();c.fill();c.stroke();c.restore()}
      if(nearby){const proj=this.project(nearby.x,3.6,nearby.z);if(proj){c.fillStyle='#fff5d9';c.strokeStyle='#305057';c.lineWidth=2;c.beginPath();c.roundRect(proj.x-38,proj.y-17,76,31,14);c.fill();c.stroke();c.fillStyle='#234349';c.font='900 14px Trebuchet MS';c.textAlign='center';c.fillText('E  •  TALK',proj.x,proj.y+3)}}
    }
    goalId(){return ['jax','history','rehearsal','chant','poster','rally',null][Math.min(this.step,6)]}
    getNearby(){const pl=scene.people[0],spots=[...scene.people.slice(1),...scene.spots];const nearby=spots.map(s=>({...s,dist:Math.hypot(pl.x-s.x,pl.z-s.z)})).filter(s=>s.dist<5.5).sort((a,b)=>a.dist-b.dist);return nearby.find(s=>s.id===this.goalId())||nearby[0]||null}
    tryInteract(canvasClick=false,sx=0,sy=0){const p=this.getNearby();if(!p)return;if(canvasClick){const proj=this.project(p.x,2,p.z);if(!proj||Math.hypot(sx-proj.x,sy-proj.y)>140)return}this.onInteract(p.id,p)}
    walk(dt){const p=scene.people[0];let fx=0,fz=0;if(this.keys.has('w')||this.keys.has('arrowup')||this.mobileMove==='up'){fx-=Math.sin(this.yaw);fz-=Math.cos(this.yaw)}if(this.keys.has('s')||this.keys.has('arrowdown')||this.mobileMove==='down'){fx+=Math.sin(this.yaw);fz+=Math.cos(this.yaw)}if(this.keys.has('a')||this.keys.has('arrowleft')||this.mobileMove==='left'){fx-=Math.cos(this.yaw);fz+=Math.sin(this.yaw)}if(this.keys.has('d')||this.keys.has('arrowright')||this.mobileMove==='right'){fx+=Math.cos(this.yaw);fz-=Math.sin(this.yaw)}const l=Math.hypot(fx,fz);this.moving=l>.01;if(l){fx/=l;fz/=l;const speed=dt*10,tryMove=(x,z)=>this.canStand(x,z);const x=p.x+fx*speed,z=p.z+fz*speed;if(tryMove(x,z)){p.x=x;p.z=z}else if(tryMove(x,p.z))p.x=x;else if(tryMove(p.x,z))p.z=z}if(this.keys.has('q'))this.yaw-=dt*1.8;if(this.keys.has('r'))this.yaw+=dt*1.8;if(this.mobileRotate)this.yaw+=this.mobileRotate*dt*1.8;
      this.focus.x+=(p.x-this.focus.x)*Math.min(1,dt*5);this.focus.z+=(p.z-this.focus.z)*Math.min(1,dt*5)}
    anim(now){const dt=Math.min((now-this.last)/1000,.06);this.last=now;this.clock+=dt;if(this.started){if(!this.paused)this.walk(dt);this.camera();this.ground();this.scenery();this.markers();if(!this.paused)this.onNearby(this.getNearby())}else{const c=this.ctx;c.fillStyle='#b7d4c7';c.fillRect(0,0,this.w,this.h)}requestAnimationFrame(this.anim)}
  }
  window.MischiefWorld=TownWorld;
})();
