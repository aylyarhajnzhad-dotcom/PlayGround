import * as THREE from 'three';

const canvas = document.querySelector('#game');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9cdd0);
scene.fog = new THREE.Fog(0xb9cdd0, 100, 255);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 420);
camera.position.set(0, 7.2, 17);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

scene.add(new THREE.HemisphereLight(0xd8e8ed, 0x665946, 2.0));
const sun = new THREE.DirectionalLight(0xffe6c6, 3.0);
sun.position.set(-42, 75, 35); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024); sun.shadow.camera.left=-55; sun.shadow.camera.right=55; sun.shadow.camera.top=75; sun.shadow.camera.bottom=-75;
scene.add(sun);

const mats = {};
const mat = (name,color,roughness=.85,metalness=0) => mats[name] ||= new THREE.MeshStandardMaterial({color,roughness,metalness});
const boxGeo = new THREE.BoxGeometry(1,1,1);
function box(parent, name, x,y,z, sx,sy,sz, material, cast=true) {
  const mesh = new THREE.Mesh(boxGeo, material); mesh.name=name; mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=12){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}

// Road and pavement
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700,700),mat('ground',0xb7b39d)); ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(26,700),mat('asphalt',0x44494a));road.rotation.x=-Math.PI/2;road.position.y=-.05;road.receiveShadow=true;scene.add(road);
for(const side of [-1,1]){
  const sidewalk=new THREE.Mesh(new THREE.PlaneGeometry(5,700),mat('pavement',0xaaa99d));sidewalk.rotation.x=-Math.PI/2;sidewalk.position.set(side*15.3,-.035,0);scene.add(sidewalk);
  box(scene,'curb',side*12.7,.1,0,.24,.2,700,mat('curb',0xc8c1ad),false);
}
// Dashed center and lane guides use recyclable tiles.
const dashes=[];
for(let i=0;i<32;i++){
  const z=-210+i*8;
  for(const x of [-1.85,1.85]){const d=box(scene,'lane-dash',x,.012,z,.09,.018,3.8,mat('paint',0xc8c1a8),false);dashes.push({mesh:d,base:z});}
}
const roadside=[];
const facadeColors=[0xc9bca1,0xb6b8ad,0xd3c6aa,0xaab8b5,0xc3b19d,0xc7c8b7,0xb9aa97,0xd4cbb8];
const windowMat=mat('windows',0x536d70,.36,.15), litWindow=mat('litWindows',0xb7a678,.5), brick=mat('brick',0x984f3e), roofMat=mat('roof',0x454947), awning=mat('awning',0xe8dfce);
function makeBuilding(x,z,side,seed){
  const g=new THREE.Group(); scene.add(g);
  const rng=(n)=>{const a=Math.sin(seed*127.1+n*311.7)*43758.5453;return a-Math.floor(a);};
  const w=9+rng(1)*7, h=12+rng(2)*20, depth=20+rng(3)*10;
  const facade=mat('facade'+seed,facadeColors[seed%facadeColors.length]);
  box(g,'building',0,h/2,0,w,h,depth,facade);
  box(g,'roof',0,h+.1,0,w+.25,.32,depth+.2,roofMat,false);
  const frontX=-side*(w/2+.025);
  for(let floor=1;floor<h/3;floor++) for(let col=0;col<Math.max(2,Math.floor(depth/3));col++){
    const zz=-depth/2+2+col*3.1;
    if(rng(floor*19+col)>.23){
      const wm=new THREE.Mesh(boxGeo,rng(floor+col)>0.88?litWindow:windowMat);wm.position.set(frontX,floor*2.7+1,zz);wm.scale.set(.07,1.5,1.06);g.add(wm);
      if(floor===1){const sill=box(g,'sill',frontX-.08,floor*2.7+.17,zz,.12,.12,1.35,mat('stone',0xd1c4ab),false);}
    }
  }
  // Hamburg roofline details and shopfronts
  if(h>20){box(g,'roof-ridge',0,h+.35,0,w*.72,.28,depth+.3,mat('ridge',0x8e5142),false);}
  box(g,'shopfront',frontX-.06,1.25,0,.08,2.4,depth*.67,mat('shop'+seed,seed%2?0x71817e:0x9b7459,.52),false);
  box(g,'shop-canopy',frontX-.34,2.55,0,.48,.12,depth*.74,seed%3===0?brick:awning,false);
  g.position.set(x,0,z); roadside.push({group:g,base:z});
}
let seed=1;
for(let z=-220;z<80;z+=30){for(const side of [-1,1])makeBuilding(side*(21+((seed*13)%6)),z,side,seed++);}
// Wharf cranes in the distant harbor skyline.
function makeCrane(x,z){const g=new THREE.Group();scene.add(g);const yellow=mat('cranePaint',0xd3a554);box(g,'mast',0,14,0,.45,28,.55,yellow);box(g,'boom',-9,27,0,20,.48,.55,yellow);box(g,'brace',-4,23,0,.35,8,.35,yellow);box(g,'brace',-8,20,0,.3,14,.3,yellow);box(g,'leg',0,1,0,4,2,4,mat('craneBase',0x66716c));g.position.set(x,0,z);roadside.push({group:g,base:z});}
for(let i=0;i<4;i++)makeCrane((i%2?1:-1)*65,-70-i*55);
// Repeating city furniture: lamps, trees, benches, bollards.
const lampGroups=[];
function makeLamp(x,z){const g=new THREE.Group();g.position.z=z;scene.add(g);cylinder(g,x,3.2,0,.09,.12,6.4,mat('lampPole',0x444a47));box(g,'lamp-arm',x-.75,6.25,0,1.55,.09,.11,mat('lampPole',0x444a47));const light=box(g,'lamp-head',x-1.42,6.18,0,.5,.18,.34,mat('lampGlow',0xe5ca8e));light.material.emissive=new THREE.Color(0x5c4320);lampGroups.push({group:g,base:z});}
for(let z=-200;z<30;z+=28)for(const side of [-1,1])makeLamp(side*12.3,z);
const trees=[];
function makeTree(x,z){const g=new THREE.Group();g.position.z=z;scene.add(g);cylinder(g,x,1.5,0,.15,.28,3,mat('treeTrunk',0x735b42));const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7,1),mat('foliage'+(trees.length%3),[0x71866c,0x899277,0x657e69][trees.length%3]));crown.position.set(x,3.7,0);crown.scale.set(1,1.2,.95);crown.castShadow=true;g.add(crown);trees.push({group:g,base:z});}
for(let z=-200;z<30;z+=18)for(const side of [-1,1])if((z+200)%36!==0)makeTree(side*18.2,z);

// Player tractor and container trailer, all geometry authored for a readable road silhouette.
const truck=new THREE.Group();scene.add(truck);truck.position.set(0,0,2.2);
const cab=new THREE.Group();truck.add(cab);
const blue=mat('truckBlue',0x315e67,.48), dark=mat('truckDark',0x26373a), rubber=mat('rubber',0x202426), chrome=mat('chrome',0xaeb5ae,.28,.7), glassMat=new THREE.MeshStandardMaterial({color:0x354c50,roughness:.22,metalness:.2}), trailerMat=mat('trailer',0xc1bba8,.65);
// Trailer sits ahead of the cab as viewed from behind.
box(truck,'container',0,3,-8.6,6.5,5.6,13.4,trailerMat);
for(let x=-3.1;x<=3.1;x+=.42)box(truck,'container-rib',x,3,-8.6,.045,5.3,13.1,mat('rib'+x,0xa9a594),false);
box(truck,'trailer-top',0,5.83,-8.6,6.65,.18,13.55,mat('trailerTop',0xd0cbb9),false);
box(truck,'chassis',0,1.23,-4.5,2.6,.65,9.3,dark);
// Cab's front points toward -Z
box(cab,'cab-body',0,2.1,0,3.5,3.7,3.8,blue);
box(cab,'cab-roof',0,4.1,.12,3.65,.35,3.6,mat('cabRoof',0x376b72));
box(cab,'windshield',0,3.03,-1.94,2.95,1.55,.065,glassMat,false);
box(cab,'window-left',-1.77,3.1,-.05,.06,1.5,1.45,glassMat,false);box(cab,'window-right',1.77,3.1,-.05,.06,1.5,1.45,glassMat,false);
box(cab,'bumper',0,.66,-2.05,3.7,.4,.5,chrome);box(cab,'grille',0,1.48,-1.97,1.55,.85,.08,dark,false);
for(const x of [-1.35,1.35]){box(cab,'headlight',x,1.12,-2.01,.55,.42,.12,mat('headlamp',0xe9d8a8));box(cab,'mirror-arm',x*1.35,2.8,-1.1,.6,.1,.1,dark);box(cab,'mirror',x*1.55,2.86,-1.14,.28,.46,.17,blue);}
// Wheels with hubs
const wheels=[];
function wheel(parent,x,y,z,r=.64,width=.42){const w=new THREE.Mesh(new THREE.CylinderGeometry(r,r,width,16),rubber);w.rotation.z=Math.PI/2;w.position.set(x,y,z);w.castShadow=true;parent.add(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*.55,r*.55,width*1.05,12),chrome);hub.rotation.z=Math.PI/2;hub.position.copy(w.position);parent.add(hub);wheels.push(w);}
for(const side of [-1,1]){wheel(truck,side*1.78,.65,-1.35,.61);wheel(truck,side*1.78,.65,-3.15,.61);wheel(truck,side*1.78,.65,-9.6,.67);wheel(truck,side*1.78,.65,-11.15,.67);}
const exhaust=cylinder(truck,1.35,2.7,-4.25,.11,.11,3,chrome);exhaust.rotation.x=Math.PI/2;

// Procedural traffic models
const traffic=[];
const carColors=[0xb95342,0xd3d0be,0x5a747a,0xc39956,0x59645f,0x719081];
function makeCar(color,z,lane,type='car'){
 const g=new THREE.Group();
 const bodymat=mat('vehicle'+color,color,.48);
 const length=type==='van'?5.4:4.2,width=type==='van'?2.15:1.9,height=type==='van'?2.35:1.25;
 box(g,'car-body',0,.68,0,width,height,length,bodymat);
 box(g,'car-roof',0,1.36,.15,width*.78,type==='van'?1.1:.7,length*.46,bodymat);
 box(g,'car-windshield',0,1.35,-length*.24,width*.72,.63,.055,glassMat,false);
 box(g,'car-rear-glass',0,1.35,length*.38,width*.7,.57,.055,glassMat,false);
 for(const x of [-width*.53,width*.53])for(const zz of [-length*.31,length*.31]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.22,12),rubber);wh.rotation.z=Math.PI/2;wh.position.set(x,.43,zz);g.add(wh);}
 for(const x of [-.65,.65]){box(g,'tail-light',x,.64,length/2+.025,.25,.3,.06,mat('tail'+x,0xa64032));box(g,'front-light',x,.7,-length/2-.025,.28,.22,.06,mat('head'+x,0xe7d5a5));}
 scene.add(g);g.position.set(lane,0,z);traffic.push({group:g,z,lane,speed:Math.random()*12+8,length,type});return g;
}
// Cars in both directions. Forward traffic occupies the inner lanes; oncoming traffic stays to the right.
for(let i=0;i<13;i++)makeCar(carColors[i%carColors.length],-28-i*19,[-5.7,5.7][i%2],i%5===0?'van':'car');
for(let i=0;i<5;i++){const c=makeCar(carColors[(i+2)%carColors.length],-55-i*42,-5.7,'car');c.rotation.y=Math.PI;traffic[traffic.length-1].oncoming=true;}

// Driving state and tactile feedback
const keys=new Set();
const state={started:false,paused:false,finished:false,speed:0,x:0,steer:0,progress:0,damage:0,clock:0,collisionCooldown:0};
const $=s=>document.querySelector(s);
const speedEl=$('#speed'),speedFill=$('#speed-fill'),gearEl=$('#gear'),rpmEl=$('#rpm'),conditionFill=$('#condition-fill'),conditionEl=$('#condition'),turnDistance=$('#turn-distance'),turnLabel=$('#turn-label'),mapDistance=$('#map-distance');
let audio=null,engineOsc=null,engineGain=null, soundOn=true,toastTimer;
function initAudio(){if(audio)return;audio=new (window.AudioContext||window.webkitAudioContext)();engineOsc=audio.createOscillator();engineOsc.type='sawtooth';const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=230;engineGain=audio.createGain();engineGain.gain.value=.0001;engineOsc.connect(filter);filter.connect(engineGain);engineGain.connect(audio.destination);engineOsc.start();}
function beep(freq=520,duration=.12){if(!audio||!soundOn)return;const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.07,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}
function toast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100);}
function startGame(){initAudio();audio.resume();state.started=true;state.paused=false;document.body.classList.remove('intro');$('#intro').classList.add('hidden');$('#pause-indicator').classList.remove('show');toast('Shift started · follow the route to Speicherstadt');}
$('#start-button').addEventListener('click',startGame);
$('#again-button').addEventListener('click',()=>{state.finished=false;state.progress=0;state.damage=0;state.speed=0;state.x=0;state.steer=0;state.clock=0;$('#delivery-overlay').classList.remove('show');truck.position.x=0;for(let i=0;i<traffic.length;i++){traffic[i].z=-28-(i%13)*19-(i>=13?(i-13)*42:0);traffic[i].group.position.z=traffic[i].z;traffic[i].group.position.x=traffic[i].lane;}startGame();});
$('#sound-toggle').addEventListener('click',()=>{soundOn=!soundOn;$('#sound-toggle').innerHTML=`${soundOn?'♫':'♩'} <span>SOUND ${soundOn?'ON':'OFF'}</span>`;if(engineGain)engineGain.gain.setTargetAtTime(soundOn?.035:.0001,audio.currentTime,.12);});
window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();keys.add(key);if(key==='p'&&state.started&&!state.finished){state.paused=!state.paused;$('#pause-indicator').classList.toggle('show',state.paused);}if(key==='r'&&state.started&&!state.finished){state.x=0;state.speed=0;truck.position.x=0;toast('Truck repositioned');}if(key==='h'&&state.started)beep(190,.32);});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
const touchButtons=document.querySelectorAll('.touch-controls button');
touchButtons.forEach(btn=>{const k={left:'arrowleft',right:'arrowright',gas:'arrowup',brake:'arrowdown'}[btn.dataset.control];btn.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);btn.setPointerCapture(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(ev,()=>keys.delete(k));});
$('#sound-toggle').setAttribute('aria-pressed','true');

function drawMap(){const c=$('#minimap'),ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#283b3c';ctx.fillRect(0,0,w,h);ctx.strokeStyle='rgba(190,190,166,.14)';ctx.lineWidth=1;
 for(let x=10;x<w;x+=23){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=10;y<h;y+=22){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
 // Route swings through the street grid and finishes in the warehouse quarter.
 const pts=[[18,132],[55,132],[55,100],[103,100],[103,64],[154,64],[154,34],[202,34]];
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(213,176,120,.28)';ctx.lineWidth=7;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.strokeStyle='#d5ad76';ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='#dfb87f';ctx.fillRect(pts[0][0]-3,pts[0][1]-3,6,6);ctx.fillStyle='#eee8d8';ctx.fillRect(pts.at(-1)[0]-3,pts.at(-1)[1]-3,6,6);
 const t=Math.min(1,state.progress/2400),seg=Math.min(pts.length-2,Math.floor(t*(pts.length-1))),f=t*(pts.length-1)-seg;
 const px=pts[seg][0]+(pts[seg+1][0]-pts[seg][0])*f,py=pts[seg][1]+(pts[seg+1][1]-pts[seg][1])*f;
 ctx.fillStyle='#f7f1df';ctx.beginPath();ctx.arc(px,py,4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e2b474';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px,py,7,0,Math.PI*2);ctx.stroke();
}
function updateHud(){const speed=Math.round(state.speed);speedEl.textContent=speed;speedFill.style.width=Math.min(100,speed/1.05)+'%';gearEl.textContent=speed<1?'N':String(Math.min(12,Math.max(1,Math.floor(speed/9)+1)));rpmEl.textContent=Math.round(760+speed*37+Math.sin(state.clock*8)*120);const health=Math.max(0,100-state.damage);conditionEl.textContent=Math.round(health)+'%';conditionFill.style.width=health+'%';conditionFill.style.background=health<35?'#c86d5f':health<65?'#d1a76f':'#95b996';const left=Math.max(0,2400-state.progress);mapDistance.textContent=(left>=1000?(left/1000).toFixed(1)+' KM TO GO':Math.ceil(left)+' M TO GO');turnDistance.innerHTML=`${Math.max(0,Math.ceil(180-state.progress%520))}<span>m</span>`;turnLabel.textContent=state.progress<520?'Head north on Hafenstraße':state.progress<1040?'Keep right toward the canals':state.progress<1620?'Follow the warehouse district':'Speicherstadt depot ahead';drawMap();}
function finishRun(){state.finished=true;state.speed=0;$('#final-damage').textContent=Math.round(state.damage)+'%';$('#final-bonus').textContent='€ '+Math.max(0,Math.round((2400/Math.max(1,state.clock)-10)*18));$('#delivery-overlay').classList.add('show');beep(740,.2);setTimeout(()=>beep(940,.3),170);}
function updateTraffic(dt,worldDelta){
 for(const car of traffic){
   car.z+=worldDelta;
   if(car.oncoming)car.z+=dt*(car.speed*.12+1.5);
   else car.z-=dt*(car.speed*.045);
   if(car.z>17){car.z=-190-Math.random()*100;car.lane=car.oncoming?-5.7:(Math.random()>.5?5.7:2.2);car.group.position.x=car.lane;}
   if(car.z<-250)car.z=-170-Math.random()*90;
   car.group.position.z=car.z;
   const dx=Math.abs(state.x-car.lane);
   if(state.started&&!state.paused&&!state.finished&&state.collisionCooldown<=0&&Math.abs(car.z-truck.position.z)<(car.length/2+2.4)&&dx<2.1&&state.speed>13){state.damage=Math.min(100,state.damage+14);state.speed*=.46;state.collisionCooldown=1.35;toast('Collision · cargo secured, drive carefully');beep(130,.2);}
 }
}
function animateBuildings(worldDelta){
 const wrap=(base,span=300)=>{let z=(base+state.progress*.15+250)%span;if(z<0)z+=span;return z-250;};
 for(const item of roadside)item.group.position.z=wrap(item.base,300);
 for(const item of lampGroups)item.group.position.z=wrap(item.base,240);
 for(const item of trees)item.group.position.z=wrap(item.base,240);
 for(const d of dashes)d.mesh.position.z=wrap(d.base,256);
}
let last=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.04,(now-last)/1000);last=now;
 if(state.started&&!state.paused&&!state.finished){
   const accel=keys.has('w')||keys.has('arrowup'), brake=keys.has('s')||keys.has('arrowdown')||keys.has(' '), steerL=keys.has('a')||keys.has('arrowleft'),steerR=keys.has('d')||keys.has('arrowright');
   if(accel)state.speed=Math.min(94,state.speed+20*dt);else state.speed=Math.max(0,state.speed-(brake?39:5.2)*dt);if(brake&&state.speed>0)state.speed=Math.max(0,state.speed-18*dt);
   const input=(steerR?1:0)-(steerL?1:0);state.steer=THREE.MathUtils.damp(state.steer,input,5.3,dt);state.x+=state.steer*(2.1+state.speed*.032)*dt;state.x=THREE.MathUtils.clamp(state.x,-9.6,9.6);
   if(Math.abs(state.x)>7.8&&state.speed>28){state.speed=Math.max(0,state.speed-8*dt);state.damage=Math.min(100,state.damage+dt*.8);}
   const worldDelta=state.speed*.15*dt;state.progress+=state.speed/3.6*dt;state.clock+=dt;state.collisionCooldown=Math.max(0,state.collisionCooldown-dt);
   animateBuildings(worldDelta);updateTraffic(dt,worldDelta);
   truck.position.x=THREE.MathUtils.damp(truck.position.x,state.x,8,dt);truck.rotation.y=THREE.MathUtils.damp(truck.rotation.y,-state.steer*.075,5,dt);cab.rotation.z=THREE.MathUtils.damp(cab.rotation.z,-state.steer*.025,5,dt);
   for(const w of wheels)w.rotation.x-=worldDelta*.7;
   const target=new THREE.Vector3(truck.position.x*.55,4.1,14.4);camera.position.lerp(target,1-Math.exp(-dt*2.7));camera.lookAt(truck.position.x*.28,1.15,-9.5);
   if(engineGain&&audio){engineGain.gain.setTargetAtTime(soundOn?.018+state.speed*.00023:.0001,audio.currentTime,.08);engineOsc.frequency.setTargetAtTime(38+state.speed*1.65,audio.currentTime,.06);}
   updateHud();if(state.progress>=2400)finishRun();
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(frame);
drawMap();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));});
setTimeout(()=>loading.classList.add('done'),500);
