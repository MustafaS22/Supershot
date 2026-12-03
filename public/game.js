import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $=id=>document.getElementById(id);
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
if(touch)document.body.classList.add('touch');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rr=(a,b)=>a+Math.random()*(b-a);
const V3=THREE.Vector3;
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ================= renderer =================
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.5:2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),gunScene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(75,1,.05,400),gunCam=new THREE.PerspectiveCamera(60,1,.01,10);
camera.rotation.order='YXZ';scene.add(camera);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:touch?0:4}));
const rp1=new RenderPass(scene,camera),rp2=new RenderPass(gunScene,gunCam);rp2.clear=false;rp2.clearDepth=true;
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.45,.7,.82);bloom.enabled=!touch;
const FX=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},hurt:{value:0},ab:{value:0}},
vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform sampler2D tDiffuse;uniform float time,hurt,ab;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*ab*(.003+r*.012);
vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
c*=1.-smoothstep(.12,.7,r)*.5;c+=(h(vUv*900.)-.5)*.03;
c=mix(c,c*vec3(1.,.3,.3),hurt*smoothstep(.04,.45,r));gl_FragColor=vec4(c,1.);}`});
composer.addPass(rp1);composer.addPass(rp2);composer.addPass(bloom);composer.addPass(FX);composer.addPass(new OutputPass());
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=gunCam.aspect=w/h;camera.updateProjectionMatrix();gunCam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// ================= procedural textures =================
function ctex(size,draw,rx=1,ry=1,srgb=true){
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');draw(g,size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;
}
function speckle(g,s,n,a,l=0,u=255){for(let i=0;i<n;i++){const v=l+Math.random()*(u-l)|0;g.fillStyle=`rgba(${v},${v},${v},${Math.random()*a})`;const z=Math.random()*3+.5;g.fillRect(Math.random()*s,Math.random()*s,z,z)}}
function stains(g,s,n,col){for(let i=0;i<n;i++){const x=Math.random()*s,y=Math.random()*s,r=Math.random()*s*.18+s*.03,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}}
const TEX={};
function texSet(kind){
  if(TEX[kind])return TEX[kind];let map,bump;
  const mk=(f,rx,ry)=>{map=ctex(512,(g,s)=>f(g,s,false),rx,ry);bump=ctex(512,(g,s)=>f(g,s,true),rx,ry,false)};
  if(kind==='concrete')mk((g,s,b)=>{g.fillStyle=b?'#888':'#b8b8b4';g.fillRect(0,0,s,s);speckle(g,s,9000,.35);if(!b)stains(g,s,14,'rgba(40,38,34,.35)');g.strokeStyle=b?'#222':'rgba(30,30,30,.7)';g.lineWidth=3;g.strokeRect(1,1,s-2,s-2);g.lineWidth=1;for(let i=0;i<6;i++){g.beginPath();let x=Math.random()*s,y=Math.random()*s;g.moveTo(x,y);for(let k=0;k<8;k++){x+=rr(-30,30);y+=rr(-30,30);g.lineTo(x,y)}g.stroke()}},12,12);
  else if(kind==='asphalt')mk((g,s,b)=>{g.fillStyle=b?'#777':'#56595f';g.fillRect(0,0,s,s);speckle(g,s,22000,.5);if(!b){stains(g,s,12,'rgba(0,0,0,.4)');g.fillStyle='rgba(230,200,60,.8)';g.fillRect(s/2-6,0,12,s*.45)}},14,14);
  else if(kind==='tile')mk((g,s,b)=>{g.fillStyle=b?'#999':'#4a5058';g.fillRect(0,0,s,s);const n=4,t=s/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=rr(60,95)|0;g.fillStyle=b?`rgb(${v+80},${v+80},${v+80})`:`rgb(${v},${v+6},${v+14})`;g.fillRect(i*t+3,j*t+3,t-6,t-6)}speckle(g,s,6000,.25);if(!b)stains(g,s,10,'rgba(0,0,0,.35)')},14,14);
  else if(kind==='sand')mk((g,s,b)=>{g.fillStyle=b?'#8a8a8a':'#c9ab78';g.fillRect(0,0,s,s);for(let i=0;i<260;i++){g.strokeStyle=b?`rgba(${rr(60,200)|0},0,0,.2)`:`rgba(${rr(150,230)|0},${rr(120,190)|0},${rr(70,130)|0},.15)`;g.lineWidth=rr(1,4);g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.bezierCurveTo(s*.3,y+rr(-15,15),s*.6,y+rr(-15,15),s,y+rr(-10,10));g.stroke()}speckle(g,s,9000,.4)},10,10);
  else if(kind==='grid')mk((g,s,b)=>{g.fillStyle=b?'#555':'#07070d';g.fillRect(0,0,s,s);g.strokeStyle=b?'#aaa':'#ff2fd0';g.lineWidth=b?6:3;g.strokeRect(2,2,s-4,s-4);g.strokeStyle=b?'#777':'#2fd0ff';g.lineWidth=2;g.beginPath();g.moveTo(s/2,0);g.lineTo(s/2,s);g.moveTo(0,s/2);g.lineTo(s,s/2);g.stroke();speckle(g,s,5000,.2,0,90)},14,14);
  else if(kind==='crate')mk((g,s,b)=>{g.fillStyle=b?'#777':'#8a6a45';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=64){g.fillStyle=b?`rgb(${rr(100,160)|0},0,0)`:`rgb(${rr(120,150)|0},${rr(90,115)|0},${rr(55,75)|0})`;g.fillRect(0,y+2,s,60)}for(let i=0;i<500;i++){g.strokeStyle=`rgba(40,25,10,${Math.random()*.25})`;g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.lineTo(s,y+rr(-3,3));g.stroke()}g.strokeStyle=b?'#000':'#3d2a15';g.lineWidth=14;g.strokeRect(7,7,s-14,s-14);g.beginPath();g.moveTo(10,10);g.lineTo(s-10,s-10);g.moveTo(s-10,10);g.lineTo(10,s-10);g.stroke();g.fillStyle=b?'#fff':'#2a2a2a';for(const [x,y] of [[22,22],[s-22,22],[22,s-22],[s-22,s-22]]){g.beginPath();g.arc(x,y,5,0,7);g.fill()}},1,1);
  else if(kind==='container')mk((g,s,b)=>{g.fillStyle=b?'#888':'#fff';g.fillRect(0,0,s,s);for(let x=0;x<s;x+=26){g.fillStyle=b?(x%52?'#444':'#ccc'):'rgba(0,0,0,.28)';g.fillRect(x,0,12,s)}if(!b){speckle(g,s,6000,.3,0,120);stains(g,s,10,'rgba(90,40,10,.4)');g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,s-30,s,30);g.fillRect(0,0,s,22)}},3,1);
  else if(kind==='brick')mk((g,s,b)=>{g.fillStyle=b?'#222':'#2a2220';g.fillRect(0,0,s,s);const bh=32,bw=64;for(let y=0;y<s;y+=bh)for(let x=-(y/bh%2)*bw/2;x<s;x+=bw){const v=rr(0,1);g.fillStyle=b?`rgb(${160+v*60|0},${160+v*60|0},${160+v*60|0})`:`rgb(${130+v*50|0},${60+v*30|0},${45+v*20|0})`;g.fillRect(x+2,y+2,bw-4,bh-4)}speckle(g,s,6000,.3);if(!b)stains(g,s,12,'rgba(0,0,0,.35)')},8,2);
  else if(kind==='wall')mk((g,s,b)=>{g.fillStyle=b?'#777':'#7d838c';g.fillRect(0,0,s,s);const p=s/4;for(let i=0;i<4;i++){g.fillStyle=b?'#aaa':`rgb(${rr(110,135)|0},${rr(116,140)|0},${rr(124,148)|0})`;g.fillRect(i*p+3,3,p-6,s-6)}speckle(g,s,9000,.3);if(!b){stains(g,s,12,'rgba(20,18,14,.45)');g.fillStyle='rgba(255,176,32,.9)';for(let x=0;x<s;x+=64){g.save();g.translate(x,s-40);g.rotate(-.5);g.fillRect(0,0,26,40);g.restore()}}},10,1);
  else if(kind==='metal')mk((g,s,b)=>{g.fillStyle=b?'#888':'#777c82';g.fillRect(0,0,s,s);speckle(g,s,9000,.4);g.strokeStyle=b?'#000':'#222';g.lineWidth=4;for(let i=1;i<3;i++){g.beginPath();g.moveTo(i*s/3,0);g.lineTo(i*s/3,s);g.stroke()}g.fillStyle=b?'#fff':'#444';for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.beginPath();g.arc(i*s/8+s/16,j*s/8+s/16,3,0,7);g.fill()}},1,1);
  TEX[kind]={map,bump};return TEX[kind];
}
const MC={},TC={};
function pbr(kind,tint,rough=.85,metal=0,bs=.6,rep){
  const key=[kind,tint,rough,metal,bs,rep].join('|');if(MC[key])return MC[key];
  const t=texSet(kind);let m=t.map,b=t.bump;
  if(rep){const k=kind+rep;if(!TC[k]){const a=m.clone(),c=b.clone();a.repeat.set(...rep);c.repeat.set(...rep);a.needsUpdate=c.needsUpdate=true;TC[k]=[a,c]}[m,b]=TC[k]}
  return MC[key]=new THREE.MeshStandardMaterial({map:m,bumpMap:b,bumpScale:bs,color:tint,roughness:rough,metalness:metal});
}
const clamp01=v=>clamp(v,0,1);
// soft sprite textures
const glowTex=ctex(64,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const smokeTex=ctex(64,(g,s)=>{for(let i=0;i<14;i++){const x=s/2+rr(-12,12),y=s/2+rr(-12,12),r=rr(8,20),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,s,s)}});
const holeTex=ctex(64,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(0,0,0,.95)');r.addColorStop(.3,'rgba(0,0,0,.8)');r.addColorStop(.6,'rgba(30,25,20,.35)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const flashTex=ctex(128,(g,s)=>{const c=s/2;const r=g.createRadialGradient(c,c,0,c,c,c);r.addColorStop(0,'#fff');r.addColorStop(.25,'rgba(255,220,120,.9)');r.addColorStop(1,'rgba(255,120,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s);g.translate(c,c);g.fillStyle='rgba(255,230,150,.9)';for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,-3);g.lineTo(c*.98,0);g.lineTo(0,3);g.fill()}});

// ================= audio =================
let AC,master,noiseBuf;
function ac(){if(AC)return AC;try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.6;
  const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const n=AC.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=380;const g=AC.createGain();g.gain.value=.05;n.connect(f).connect(g).connect(master);n.start();
  }catch(e){}return AC}
function sfx({f=150,fd=.5,d=.15,n=.5,lp=3000,hp=0,v=.5,type='sine',pan=0,dist=0,delay=0}){
  if(!ac())return;const t=AC.currentTime+delay,vol=v/(1+dist/14);if(vol<.01)return;
  const out=AC.createGain();out.gain.value=vol;let node=out;
  if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=clamp(pan,-1,1);out.connect(p);node=p}node.connect(master);
  if(n>0){const s=AC.createBufferSource();s.buffer=noiseBuf;const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(lp,t);fl.frequency.exponentialRampToValueAtTime(Math.max(80,lp*.15),t+d);
    const g=AC.createGain();g.gain.setValueAtTime(n,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl);let c=fl;if(hp){const h=AC.createBiquadFilter();h.type='highpass';h.frequency.value=hp;fl.connect(h);c=h}c.connect(g).connect(out);s.start(t,Math.random(),d+.05)}
  if(f>0){const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(25,f*fd),t+d);const g=AC.createGain();g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
}
const click=(v=.2,f=1800)=>sfx({f,fd:.5,d:.04,n:.6,lp:6000,hp:1500,v,type:'square'});

// ================= weapons data =================
const WDEF={
 pistol:{n:'M9 PISTOL',slot:1,price:0,dmg:30,rpm:330,mag:15,res:90,rel:1.25,spr:.0035,kick:.55,pel:1,auto:false,zoom:1.25,spd:1,hs:2.2,rng:60,snd:{f:200,fd:.3,d:.16,n:.8,lp:4200,v:.6},desc:'Reliable sidearm. Accurate, steady.'},
 smg:{n:'VX-9 SMG',slot:2,price:400,dmg:19,rpm:850,mag:32,res:192,rel:1.6,spr:.0075,kick:.4,pel:1,auto:true,zoom:1.3,spd:1.05,hs:1.8,rng:45,snd:{f:170,fd:.35,d:.12,n:.9,lp:5200,v:.5},desc:'Blistering fire rate. Close range.'},
 rifle:{n:'AR-76 RIFLE',slot:3,price:900,dmg:30,rpm:620,mag:30,res:180,rel:1.9,spr:.005,kick:.7,pel:1,auto:true,zoom:1.6,spd:.95,hs:2.2,rng:90,snd:{f:120,fd:.35,d:.2,n:1,lp:3500,v:.7},desc:'Balanced assault rifle.'},
 shotgun:{n:'M870 SHOTGUN',slot:4,price:700,dmg:15,rpm:75,mag:7,res:42,rel:2.6,spr:.05,kick:2.2,pel:10,auto:false,zoom:1.15,spd:.95,hs:1.6,rng:28,snd:{f:90,fd:.3,d:.35,n:1,lp:2600,v:.9},desc:'Devastating at close range.'},
 sniper:{n:'KR-50 SNIPER',slot:5,price:1300,dmg:140,rpm:48,mag:5,res:30,rel:2.9,spr:.0004,kick:3,pel:1,auto:false,zoom:4,spd:.85,hs:2.5,rng:200,snd:{f:70,fd:.3,d:.55,n:1,lp:2200,v:1},desc:'One-shot kills at long range.'}
};
const WORDER=['pistol','smg','rifle','shotgun','sniper'];
const UPG=[['dmg','DAMAGE','+12% per level'],['mag','MAGAZINE','+18% capacity'],['rpm','FIRE RATE','+8% per level'],['rel','RELOAD','−10% time'],['spr','ACCURACY','−12% spread']];
const UMAX=5;
// ---- save ----
let SAVE={credits:200,own:['pistol'],up:{},level:1,best:0};
try{const s=JSON.parse(localStorage.getItem('supershot3'));if(s&&s.own)SAVE=s}catch(e){}
const save=()=>{try{localStorage.setItem('supershot3',JSON.stringify(SAVE))}catch(e){}};
const upOf=id=>SAVE.up[id]||(SAVE.up[id]=[0,0,0,0,0]);
function stat(id,k){const d=WDEF[id],u=upOf(id);
  switch(k){case'dmg':return d.dmg*(1+.12*u[0]);case'mag':return Math.round(d.mag*(1+.18*u[1]));case'rpm':return d.rpm*(1+.08*u[2]);case'rel':return d.rel*(1-.1*u[3]);case'spr':return d.spr*(1-.12*u[4])}}
const upCost=(id,lvl)=>Math.round((WDEF[id].price*.12+80)*(lvl+1)*1.15);

// ================= game state =================
const LEVELS=[
 {name:'WAREHOUSE YARD',sub:'Secure the perimeter',sky:[0x4f86d6,0xcfe0f2],sun:[0xfff0d0,3.2,[30,45,22]],fog:[0xb9cbe0,.012],floor:'concrete',ft:0xbdbdb8,wt:0x9aa0a8,ex:.95,max:6,rate:2.6,hp:1,acc:1,mix:{grunt:1},lamps:0,seed:11,dens:34,wall:'wall'},
 {name:'DUSK DOCKS',sub:'They come with the tide',sky:[0x2a3a72,0xff9658],sun:[0xff9a55,2.6,[-40,10,30]],fog:[0xc98a63,.016],floor:'asphalt',ft:0xe2e2e6,wt:0xb8b2a8,ex:1.35,max:7,rate:2.5,hp:1.1,acc:1.0,mix:{grunt:3,rusher:1},lamps:0,seed:23,dens:36,wall:'brick'},
 {name:'NIGHT FACILITY',sub:'Lights out. Stay sharp',sky:[0x02050d,0x132240],sun:[0x7a9aff,.5,[10,40,-10]],fog:[0x0a1424,.022],floor:'tile',ft:0xc8ccd2,wt:0x8d96a2,ex:1.35,max:8,rate:2.2,hp:1.15,acc:1.0,mix:{grunt:3,rusher:2,marksman:1},lamps:5,seed:37,dens:38,wall:'wall'},
 {name:'DESERT RUINS',sub:'No shade. No mercy',sky:[0x3f86d8,0xf2dcae],sun:[0xffe6b0,3.6,[-20,60,40]],fog:[0xe6cd9d,.013],floor:'sand',ft:0xe0cfa8,wt:0xcab38a,ex:.9,max:8,rate:2.0,hp:1.2,acc:1.05,mix:{grunt:3,rusher:2,marksman:2,heavy:1},lamps:0,seed:51,dens:32,wall:'brick'},
 {name:'NEON ARENA',sub:'Final trial',sky:[0x04000b,0x2b0a45],sun:[0xff3fcc,.7,[-20,30,20]],fog:[0x14052a,.02],floor:'grid',ft:0xffffff,wt:0x7a6aa0,ex:1.5,max:9,rate:1.8,hp:1.3,acc:1.1,mix:{grunt:3,rusher:3,marksman:2,heavy:2},lamps:6,seed:77,dens:34,wall:'metal',neon:true}
];
const AR=44; // half arena
const P={x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,eye:1.7,crouch:0,ground:true,lastHit:-9,slide:0,hitR:.38,sprint:0,rp:0,ry:0,shake:0,fovK:0,coyote:0,step:0};
const G={mode:'menu',level:1,L:LEVELS[0],kills:0,t:0,run:null,kb:{},fireHeld:false,ads:false,adsT:0,cur:'pistol',last:'pistol',relT:0,fireT:0,spread:0,tot:{shots:0,hits:0,hs:0,k:0},cr:0,targetKills:50,pumpT:0,shotsF:0};
let ammo={},reserve={};
const obs=[],obsMeshes=[],barrels=[],enemies=[],corpses=[],projs=[],pickups=[],dyn={hit:[],dirty:true};
let levelGroup=null,skyMat=null,sun,hemi,lampLights=[],pmrem,envTex;
const ray=new THREE.Raycaster();ray.far=200;
const mv={x:0,z:0},look={dx:0,dy:0};
for(let i=0;i<8;i++){const d=document.createElement('i');d.style.transform=`rotate(${i*45}deg)`;$('dir').appendChild(d)}

// ================= particles / decals / tracers / casings =================
const sprites=[];const spritePool=[];
function spawnSprite(pos,vel,life,s0,s1,col,op,grav=0,tex=glowTex,add=true,drag=0){
  let s=spritePool.pop();
  if(!s){s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));scene.add(s)}
  s.material.map=tex;s.material.color.set(col);s.material.opacity=op;s.material.blending=add?THREE.AdditiveBlending:THREE.NormalBlending;s.material.rotation=Math.random()*6.28;
  s.position.copy(pos);s.scale.set(s0,s0,1);s.visible=true;s.userData={vel,life,max:life,s0,s1,op,grav,drag};sprites.push(s);
}
function updSprites(dt){
  for(let i=sprites.length-1;i>=0;i--){const s=sprites[i],u=s.userData;u.life-=dt;
    if(u.life<=0){s.visible=false;spritePool.push(s);sprites.splice(i,1);continue}
    u.vel.y-=u.grav*dt;if(u.drag)u.vel.multiplyScalar(1-u.drag*dt);s.position.addScaledVector(u.vel,dt);
    if(s.position.y<.04&&u.grav){s.position.y=.04;u.vel.y*=-.3;u.vel.x*=.6;u.vel.z*=.6}
    const k=1-u.life/u.max;const sz=lerp(u.s0,u.s1,k);s.scale.set(sz,sz,1);s.material.opacity=u.op*(1-k)*(1-k*.3);}
}
const decals=[];let decalI=0;const decalGeo=new THREE.PlaneGeometry(.16,.16);
function decal(p,n){
  if(decals.length<70){const m=new THREE.Mesh(decalGeo,new THREE.MeshBasicMaterial({map:holeTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));scene.add(m);decals.push(m)}
  const m=decals[decalI++%decals.length];m.position.copy(p).addScaledVector(n,.012);m.quaternion.setFromUnitVectors(new V3(0,0,1),n);m.rotateZ(Math.random()*6.28);const sc=rr(.7,1.3);m.scale.set(sc,sc,1);
}
function impact(p,n,kind){
  if(kind==='blood'){for(let i=0;i<7;i++)spawnSprite(p,new V3(rr(-2,2),rr(0,3),rr(-2,2)).addScaledVector(n,2),rr(.3,.7),.12,.3,0x8a0a0a,.9,10,smokeTex,false);return}
  decal(p,n);
  for(let i=0;i<5;i++)spawnSprite(p,new V3(rr(-1,1),rr(0,1.5),rr(-1,1)).addScaledVector(n,rr(1,4)),rr(.15,.35),.07,.02,0xffd27a,1,12);
  spawnSprite(p,n.clone().multiplyScalar(.4).add(new V3(0,.4,0)),rr(.5,.9),.2,.9,0xb8b2a6,.35,-.2,smokeTex,false,1.5);
}
const casings=[];const casGeo=new THREE.CylinderGeometry(.007,.007,.03,6),casMat=new THREE.MeshStandardMaterial({color:0xd9a441,metalness:1,roughness:.3});
function casing(pos,vel){const m=new THREE.Mesh(casGeo,casMat);m.position.copy(pos);scene.add(m);casings.push({m,vel,life:2.5,rv:new V3(rr(-20,20),rr(-20,20),rr(-20,20))});if(casings.length>40){scene.remove(casings.shift().m)}}
function updCasings(dt){for(let i=casings.length-1;i>=0;i--){const c=casings[i];c.life-=dt;if(c.life<=0){scene.remove(c.m);casings.splice(i,1);continue}
  c.vel.y-=14*dt;c.m.position.addScaledVector(c.vel,dt);c.m.rotation.x+=c.rv.x*dt;c.m.rotation.z+=c.rv.z*dt;
  if(c.m.position.y<.02){c.m.position.y=.02;c.vel.y*=-.35;c.vel.x*=.5;c.vel.z*=.5;c.rv.multiplyScalar(.5)}}}
const trMat=new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),trGeo=new THREE.CylinderGeometry(.006,.006,1,4);trGeo.rotateX(Math.PI/2);
const tracers=[];
function tracer(a,b,col=0xffe9a0,w=1){const len=a.distanceTo(b);if(len<1)return;const m=new THREE.Mesh(trGeo,trMat.clone());m.material.color.set(col);m.position.copy(a).lerp(b,.5);m.lookAt(b);m.scale.set(w,w,len);scene.add(m);tracers.push({m,life:.08})}
function updTracers(dt){for(let i=tracers.length-1;i>=0;i--){const t=tracers[i];t.life-=dt;t.m.material.opacity=Math.max(0,t.life/.08);if(t.life<=0){scene.remove(t.m);t.m.material.dispose();tracers.splice(i,1)}}}

// ================= collision & LOS =================
function pushOut(p,r,feet){for(const o of obs){if(o.h<=feet+.45)continue;
  const cx=clamp(p.x,o.x0,o.x1),cz=clamp(p.z,o.z0,o.z1);let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
  if(d<r){if(d<1e-4){dx=p.x-(o.x0+o.x1)/2;dz=p.z-(o.z0+o.z1)/2;d=Math.hypot(dx,dz)||1}p.x=cx+dx/d*r;p.z=cz+dz/d*r}}}
function groundAt(x,z,feet){let g=0;for(const o of obs){if(o.h>feet+.45)continue;
  if(x>o.x0-.2&&x<o.x1+.2&&z>o.z0-.2&&z<o.z1+.2)g=Math.max(g,o.h)}return g}
function segObs(ax,az,bx,bz,ay,by){ // returns hit t or -1 (height aware)
  let best=-1;const dx=bx-ax,dz=bz-az;
  for(const o of obs){let t0=0,t1=1;
    for(const [a,d,lo,hi] of [[ax,dx,o.x0,o.x1],[az,dz,o.z0,o.z1]]){
      if(Math.abs(d)<1e-9){if(a<lo||a>hi){t0=2;break}}else{let u=(lo-a)/d,v=(hi-a)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)break}}
    if(t0<=t1&&t0<=1){const y=ay+(by-ay)*Math.max(0,t0);if(y<o.h&&y>-.5&&(best<0||t0<best))best=Math.max(0,t0)}}
  return best;
}
// nav grid
const NG=AR*2,grid=new Uint8Array(NG*NG);
const gi=(x,z)=>(clamp(Math.floor(z+AR),0,NG-1))*NG+clamp(Math.floor(x+AR),0,NG-1);
function buildGrid(){grid.fill(0);
  for(let i=0;i<NG;i++)for(let j=0;j<NG;j++)if(i<2||j<2||i>NG-3||j>NG-3)grid[j*NG+i]=1;
  for(const o of obs){if(o.h<=.6)continue;const m=.6;
    for(let i=Math.floor(o.x0-m+AR);i<=Math.floor(o.x1+m+AR);i++)for(let j=Math.floor(o.z0-m+AR);j<=Math.floor(o.z1+m+AR);j++){
      const cx=i-AR+.5,cz=j-AR+.5;if(cx>=o.x0-m&&cx<=o.x1+m&&cz>=o.z0-m&&cz<=o.z1+m&&i>=0&&j>=0&&i<NG&&j<NG)grid[j*NG+i]=1}}}
function clearLine(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.5);for(let i=1;i<n;i++){const t=i/n;if(grid[gi(ax+(bx-ax)*t,az+(bz-az)*t)])return false}return true}
const gS=new Float32Array(NG*NG),gP=new Int32Array(NG*NG),gC=new Uint8Array(NG*NG);
function findPath(sx,sz,tx,tz){
  let s=gi(sx,sz),g=gi(tx,tz);
  if(grid[g]){let f=false;for(let r=1;r<8&&!f;r++)for(let a=0;a<16;a++){const x=tx+Math.cos(a/16*6.28)*r,z=tz+Math.sin(a/16*6.28)*r,k=gi(x,z);if(!grid[k]){g=k;f=true;break}}if(!f)return null}
  gS.fill(1e9);gC.fill(0);const open=[[0,s]];gS[s]=0;gP[s]=-1;let it=0,gx=g%NG,gz=(g/NG)|0;
  const push=(f,i)=>{open.push([f,i]);let k=open.length-1;while(k>0){const p=(k-1)>>1;if(open[p][0]<=open[k][0])break;[open[p],open[k]]=[open[k],open[p]];k=p}};
  const pop=()=>{const t=open[0],l=open.pop();if(open.length){open[0]=l;let k=0;for(;;){let a=k*2+1,b=a+1,m=k;if(a<open.length&&open[a][0]<open[m][0])m=a;if(b<open.length&&open[b][0]<open[m][0])m=b;if(m===k)break;[open[m],open[k]]=[open[k],open[m]];k=m}}return t};
  while(open.length&&it++<6000){const [,c]=pop();if(gC[c])continue;gC[c]=1;if(c===g)break;const cx=c%NG,cz=(c/NG)|0;
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const nx=cx+dx,nz=cz+dz;if(nx<0||nz<0||nx>=NG||nz>=NG)continue;const n=nz*NG+nx;if(grid[n]||gC[n])continue;
      if(dx&&dz&&(grid[cz*NG+nx]||grid[nz*NG+cx]))continue;const ng=gS[c]+(dx&&dz?1.414:1);
      if(ng<gS[n]){gS[n]=ng;gP[n]=c;const hx=Math.abs(nx-gx),hz=Math.abs(nz-gz);push(ng+hx+hz-.586*Math.min(hx,hz),n)}}}
  if(!gC[g])return null;const pts=[];for(let c=g;c!==-1&&c!==s;c=gP[c])pts.push({x:c%NG-AR+.5,z:((c/NG)|0)-AR+.5});pts.reverse();
  // string pull
  const out=[];let ax=sx,az=sz,i=0;while(i<pts.length){let j=pts.length-1;while(j>i&&!clearLine(ax,az,pts[j].x,pts[j].z))j--;out.push(pts[j]);ax=pts[j].x;az=pts[j].z;i=j+1}
  return out;
}

// ================= level build =================
function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose?.()})}
function addBox(x,z,w,d,h,mat,opt={}){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,h/2+(opt.y||0),z);m.castShadow=m.receiveShadow=true;levelGroup.add(m);
  if(!opt.nocol){obs.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h:h+(opt.y||0),mesh:m});obsMeshes.push(m)}return m;
}
function buildLevel(n){
  const L=G.L=LEVELS[(n-1)%LEVELS.length];
  if(levelGroup){scene.remove(levelGroup);disposeGroup(levelGroup)}
  for(const e of [...enemies])removeEnemy(e,true);for(const c of corpses)scene.remove(c.root);corpses.length=0;
  for(const p of projs)scene.remove(p.m);projs.length=0;for(const p of pickups)scene.remove(p.m);pickups.length=0;
  decals.forEach(d=>d.position.y=-50);
  obs.length=0;obsMeshes.length=0;barrels.length=0;lampLights.forEach(l=>scene.remove(l));lampLights=[];
  levelGroup=new THREE.Group();scene.add(levelGroup);seed=L.seed+n*3;
  // lights
  if(!sun){sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;const s=sun.shadow;s.mapSize.set(touch?1024:2048,touch?1024:2048);Object.assign(s.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:140});s.bias=-.0004;s.normalBias=.04;scene.add(sun,sun.target);hemi=new THREE.HemisphereLight(0xffffff,0x444444,.6);scene.add(hemi)}
  sun.color.set(L.sun[0]);sun.intensity=L.sun[1];sun.userData.dir=new V3(...L.sun[2]).normalize();
  hemi.color.set(L.sky[0]);hemi.groundColor.set(L.ft).multiplyScalar(.4);hemi.intensity=L.neon?.5:.55;
  renderer.toneMappingExposure=L.ex;scene.fog=new THREE.FogExp2(L.fog[0],L.fog[1]*.7);
  // sky
  if(!skyMat){skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunC:{value:new THREE.Color()},sunD:{value:new V3()},stars:{value:0}},
    vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vP;uniform vec3 top,hor,sunC,sunD;uniform float stars;
    float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){float y=clamp(vP.y,-.2,1.);vec3 c=mix(hor,top,pow(max(y,0.),.55));
    float s=max(dot(normalize(vP),sunD),0.);c+=sunC*(pow(s,600.)*3.+pow(s,18.)*.35+pow(s,3.)*.12);
    vec3 q=floor(vP*220.);float st=step(.9972,h(q))*stars*smoothstep(.1,.5,vP.y);c+=vec3(st);
    c=mix(c,hor*.85,smoothstep(.0,-.2,vP.y));gl_FragColor=vec4(c,1.);}`});}
  skyMat.uniforms.top.value.set(L.sky[0]);skyMat.uniforms.hor.value.set(L.sky[1]);skyMat.uniforms.sunC.value.set(L.sun[0]);skyMat.uniforms.sunD.value.copy(sun.userData.dir);skyMat.uniforms.stars.value=L.sun[1]<1?1:0;
  if(!scene.userData.sky){const m=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),skyMat);m.renderOrder=-10;m.frustumCulled=false;scene.add(m);scene.userData.sky=m}
  // environment map from sky
  {const es=new THREE.Scene(),em=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMat);es.add(em);
   const fl=new THREE.Mesh(new THREE.CircleGeometry(60,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(L.ft).multiplyScalar(.35)}));fl.position.y=-.5;es.add(fl);
   pmrem=pmrem||new THREE.PMREMGenerator(renderer);if(envTex)envTex.dispose();envTex=pmrem.fromScene(es,0,.1,100).texture;scene.environment=gunScene.environment=envTex;scene.environmentIntensity=L.neon?1.2:(L.sun[1]<1?.7:.55);gunScene.environmentIntensity=1.4}
  // floor
  const fm=pbr(L.floor,L.ft,.9,0,.5,[AR/4,AR/4]);const fl=new THREE.Mesh(new THREE.PlaneGeometry(AR*2,AR*2),fm);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;levelGroup.add(fl);
  const out=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:new THREE.Color(L.ft).multiplyScalar(.4),roughness:1}));out.rotation.x=-Math.PI/2;out.position.y=-.05;levelGroup.add(out);
  // arena walls
  const wallMat=pbr(L.wall,L.wt,.8,L.wall==='metal'?.6:0,.7,[AR/4,1.5]);const WH=7;
  for(const [x,z,w,d] of [[0,-AR-.5,AR*2+2,1],[0,AR+.5,AR*2+2,1],[-AR-.5,0,1,AR*2+2],[AR+.5,0,1,AR*2+2]]){const wm=wallMat.clone();addBox(x,z,w,d,WH,wm);}
  // skyline
  const winTex=ctex(128,(g,s)=>{g.fillStyle='#1b2028';g.fillRect(0,0,s,s);for(let i=0;i<8;i++)for(let j=0;j<16;j++){const lit=Math.random()<(L.sun[1]<1?.45:.15);g.fillStyle=lit?(L.neon?`hsl(${Math.random()<.5?310:190},100%,60%)`:'#ffd890'):'#38414d';g.fillRect(i*16+3,j*8+2,10,4)}},2,3);
  for(let i=0;i<46;i++){const a=i/46*Math.PI*2,r=AR+14+rnd()*50,h=10+rnd()*42,w=7+rnd()*12;
    const wm=new THREE.MeshStandardMaterial({color:new THREE.Color(L.wt).multiplyScalar(.45+rnd()*.25),map:winTex,roughness:.8,emissive:0xffffff,emissiveMap:winTex,emissiveIntensity:L.sun[1]<1?1.1:.05});
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),wm);b.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);b.rotation.y=rnd();levelGroup.add(b)}
  // props
  const placed=[];const free=(x,z,w,d)=>!placed.some(p=>Math.abs(p.x-x)<(p.w+w)/2+2&&Math.abs(p.z-z)<(p.d+d)/2+2)&&Math.hypot(x,z)>8&&Math.abs(x)<AR-4&&Math.abs(z)<AR-4;
  const ccols=[0xc0392b,0x2e6da4,0x3f8f4f,0xd68a1a,0x6b6f76,0x8e44ad];
  let cnt=0,tries=0;
  while(cnt<L.dens&&tries++<400){const k=rnd(),x=(rnd()-.5)*(AR*2-8),z=(rnd()-.5)*(AR*2-8);
    if(k<.2){const w=rnd()<.5?12:6,d=2.6,rot=rnd()<.5;const W=rot?d:w,D=rot?w:d;if(!free(x,z,W,D))continue;placed.push({x,z,w:W,d:D});
      const mt=pbr('container',ccols[(rnd()*6)|0],.55,.4,.5,[w/6,1]);addBox(x,z,W,D,2.6,mt);
      if(rnd()<.35){const m2=pbr('container',ccols[(rnd()*6)|0],.55,.4,.5,[w/6,1]);addBox(x,z,W*.98,D*.98,2.6,m2,{y:2.6})}cnt++}
    else if(k<.55){if(!free(x,z,2,2))continue;placed.push({x,z,w:2,d:2});const mt=pbr('crate',0xffffff,.8,0,.8);addBox(x,z,1.6,1.6,1.1,mt);if(rnd()<.5)addBox(x+rr(-.2,.2),z+rr(-.2,.2),1.3,1.3,1.1,mt,{y:1.1});cnt++}
    else if(k<.7){if(!free(x,z,1.4,1.4))continue;placed.push({x,z,w:1.4,d:1.4});addBox(x,z,1.1,1.1,5.5,pbr('concrete',0xaaaaaa,.9,0,.5,[1,3]));cnt++}
    else if(k<.9){const rot=rnd()<.5,w=5+rnd()*3;const W=rot?.5:w,D=rot?w:.5;if(!free(x,z,W,D))continue;placed.push({x,z,w:W,d:D});addBox(x,z,W,D,1.15,pbr('concrete',0xb4b4b0,.9,0,.5,[w/3,.5]));cnt++}
    else{if(!free(x,z,1.6,1.6))continue;placed.push({x,z,w:1.6,d:1.6});makeBarrel(x,z);cnt++}}
  for(let i=0;i<5;i++){const x=(rnd()-.5)*(AR*2-10),z=(rnd()-.5)*(AR*2-10);if(free(x,z,1.6,1.6)){placed.push({x,z,w:1.6,d:1.6});makeBarrel(x,z)}}
  // lamps
  for(let i=0;i<L.lamps;i++){const a=i/L.lamps*6.28+.4,r=22,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,7,8),new THREE.MeshStandardMaterial({color:0x2b2f36,metalness:.7,roughness:.5}));pole.position.set(x,3.5,z);pole.castShadow=true;levelGroup.add(pole);
    const col=L.neon?(i%2?0xff2fd0:0x2fd0ff):0xffe2a8;const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),new THREE.MeshBasicMaterial({color:col}));head.scale.y=.6;head.position.set(x,7.1,z);levelGroup.add(head);
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}));gl.scale.set(5,5,1);gl.position.copy(head.position);levelGroup.add(gl);
    obs.push({x0:x-.15,x1:x+.15,z0:z-.15,z1:z+.15,h:7,mesh:pole});
    const pl=new THREE.PointLight(col,L.neon?90:130,34,1.6);pl.position.set(x,6.6,z);scene.add(pl);lampLights.push(pl)}
  if(L.neon)for(let i=0;i<4;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(AR*2,.15,.15),new THREE.MeshBasicMaterial({color:i%2?0xff2fd0:0x2fd0ff}));s.position.set(0,5.4,[-1,1][i%2]*(AR-.1)+0);if(i>1){s.rotation.y=Math.PI/2;s.position.set([-1,1][i%2]*(AR-.1),5.4,0)}levelGroup.add(s)}
  buildGrid();dyn.dirty=true;
}
const barrelGeo=new THREE.CylinderGeometry(.42,.42,1.1,16);let barrelMat;
function makeBarrel(x,z){
  barrelMat=barrelMat||new THREE.MeshStandardMaterial({color:0xb02a1c,metalness:.6,roughness:.4,emissive:0x330500,emissiveIntensity:.4});
  const m=new THREE.Mesh(barrelGeo,barrelMat);m.position.set(x,.55,z);m.castShadow=m.receiveShadow=true;levelGroup.add(m);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.435,.435,.12,16),new THREE.MeshStandardMaterial({color:0xffcc22,roughness:.5}));band.position.y=.25;m.add(band);const band2=band.clone();band2.position.y=-.25;m.add(band2);
  const o={x0:x-.42,x1:x+.42,z0:z-.42,z1:z+.42,h:1.1,mesh:m,barrel:true,hp:30};obs.push(o);obsMeshes.push(m);m.userData.barrel=o;barrels.push(o);
}

// ================= weapon view models =================
const gunRoot=new THREE.Group();gunScene.add(gunRoot);
gunScene.add(new THREE.HemisphereLight(0xffffff,0x555555,.9));const gl1=new THREE.DirectionalLight(0xffffff,2.5);gl1.position.set(1,2,1);gunScene.add(gl1);
const GM={metal:new THREE.MeshStandardMaterial({color:0x5b626b,metalness:.9,roughness:.32}),dark:new THREE.MeshStandardMaterial({color:0x2a2d33,metalness:.3,roughness:.6}),
 glove:new THREE.MeshStandardMaterial({color:0x1c1d20,roughness:.85}),sleeve:new THREE.MeshStandardMaterial({color:0x23282b,roughness:.9}),wood:new THREE.MeshStandardMaterial({color:0x6b4528,roughness:.55}),
 acc:new THREE.MeshStandardMaterial({color:0xb2761c,metalness:.8,roughness:.35}),lens:new THREE.MeshStandardMaterial({color:0x2a60ff,metalness:1,roughness:.05,emissive:0x0a1a66,emissiveIntensity:.6}),red:new THREE.MeshBasicMaterial({color:0xff2020})};
const box=(w,h,d,m,x=0,y=0,z=0,par)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);par&&par.add(o);return o};
const cyl=(r,l,m,x=0,y=0,z=0,par,seg=12)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);par&&par.add(o);return o};
const models={};
function buildModel(id){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.userData.parts={};const U=g.userData;
  const hands=(rz,lz,ly=-.07)=>{ // right hand (grip) & left hand
    const rh=new THREE.Group();box(.05,.06,.08,GM.glove,0,0,0,rh);box(.055,.055,.16,GM.sleeve,0,-.02,.1,rh).rotation.x=-.2;rh.position.set(.005,-.075,rz);b.add(rh);
    const lh=new THREE.Group();box(.055,.05,.1,GM.glove,0,0,0,lh);box(.06,.06,.16,GM.sleeve,-.02,-.03,.1,lh).rotation.set(-.1,-.15,0);lh.position.set(-.03,ly,lz);b.add(lh)};
  if(id==='pistol'){box(.04,.045,.2,GM.metal,0,.02,-.03,b);box(.036,.03,.2,GM.dark,0,-.015,-.03,b);box(.035,.1,.05,GM.dark,0,-.075,.06,b).rotation.x=.25;cyl(.011,.04,GM.metal,0,.025,-.14,b);box(.01,.012,.01,GM.red,0,.05,.05,b);box(.008,.012,.008,GM.dark,0,.05,-.12,b);U.muzzle=new V3(0,.025,-.17);U.eject=new V3(.03,.04,-.02);U.slide=b.children[0];hands(.075,-.04)}
  if(id==='smg'){box(.055,.075,.3,GM.metal,0,0,-.02,b);box(.045,.05,.14,GM.dark,0,.055,-.02,b);box(.03,.13,.045,GM.dark,0,-.09,-.02,b).rotation.x=.08;box(.04,.1,.045,GM.dark,0,-.07,.1,b).rotation.x=.3;cyl(.016,.2,GM.metal,0,.0,-.28,b);cyl(.024,.15,GM.dark,0,.0,-.38,b);box(.012,.025,.012,GM.red,0,.085,.04,b);cyl(.007,.3,GM.dark,0,.02,.2,b);box(.04,.08,.08,GM.dark,0,0,.26,b);U.muzzle=new V3(0,0,-.46);U.eject=new V3(.03,.03,-.05);U.mag=b.children[2];hands(.1,-.2)}
  if(id==='rifle'){box(.06,.095,.4,GM.metal,0,0,0,b);box(.058,.07,.3,GM.dark,0,.0,-.32,b);cyl(.013,.35,GM.metal,0,.01,-.62,b);cyl(.02,.07,GM.metal,0,.01,-.8,b);box(.05,.12,.06,GM.dark,0,-.1,-.02,b).rotation.x=.2;box(.05,.1,.05,GM.dark,0,-.085,.12,b).rotation.x=.3;box(.05,.1,.28,GM.dark,0,-.015,.34,b);box(.05,.04,.07,GM.dark,0,.07,.2,b);
    box(.035,.05,.12,GM.dark,0,.095,-.05,b);box(.03,.012,.04,GM.red,0,.125,-.07,b);box(.04,.03,.2,GM.metal,0,.065,-.02,b);U.muzzle=new V3(0,.01,-.85);U.eject=new V3(.035,.03,-.03);U.mag=b.children[4];hands(.14,-.32)}
  if(id==='shotgun'){cyl(.016,.7,GM.metal,0,.015,-.4,b);cyl(.013,.55,GM.metal,0,-.025,-.35,b);box(.055,.085,.28,GM.metal,0,0,0,b);box(.045,.1,.3,GM.wood,0,-.025,.34,b).rotation.x=-.05;box(.045,.1,.05,GM.wood,0,-.085,.15,b).rotation.x=.3;
    const pump=box(.05,.05,.2,GM.wood,0,-.03,-.38,b);U.pump=pump;U.muzzle=new V3(0,.015,-.75);U.eject=new V3(.04,.03,0);box(.01,.012,.01,GM.red,0,.04,-.7,b);hands(.1,-.38)}
  if(id==='sniper'){box(.06,.09,.45,GM.dark,0,0,.05,b);cyl(.014,.8,GM.metal,0,.005,-.6,b);cyl(.022,.12,GM.metal,0,.005,-1.05,b);box(.055,.13,.4,GM.dark,0,-.02,.4,b).rotation.x=-.04;box(.05,.1,.05,GM.dark,0,-.09,.12,b).rotation.x=.25;
    cyl(.028,.3,GM.metal,0,.1,-.05,b,16);cyl(.036,.06,GM.metal,0,.1,-.2,b,16);cyl(.034,.06,GM.metal,0,.1,.1,b,16);const lens=cyl(.03,.01,GM.lens,0,.1,.13,b,16);box(.01,.03,.03,GM.metal,0,.065,-.05,b);const bolt=box(.012,.012,.08,GM.metal,.045,.03,.1,b);U.bolt=bolt;
    cyl(.004,.2,GM.metal,.06,-.1,-.7,b).rotation.set(1.2,.2,0);U.muzzle=new V3(0,.005,-1.1);U.eject=new V3(.04,.03,.1);hands(.13,-.35)}
  b.traverse(o=>{o.castShadow=false});g.userData.base=b;return g;
}
const flashSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));flashSpr.scale.set(.5,.5,1);gunScene.add(flashSpr);
const muzzleLight=new THREE.PointLight(0xffaa44,0,16,2);scene.add(muzzleLight);
const GV={kick:0,kickR:0,bob:0,swayX:0,swayY:0,draw:1,rel:0,flash:0,pump:0};
function setModel(id){for(const k in models)models[k].visible=false;if(!models[id]){models[id]=buildModel(id);gunRoot.add(models[id])}models[id].visible=true}

// ================= enemies =================
const ET={
 grunt:{hp:70,spd:3.3,sc:1,burst:[3,5],int:.13,gap:[1.1,2.4],dmg:6,spread:.045,bs:70,rng:50,react:[.35,.8],col:0x3d4a36,pref:[12,22],pel:1,pts:1},
 rusher:{hp:55,spd:5.4,sc:.97,burst:[1,1],int:1.1,gap:[.8,1.4],dmg:4.5,spread:.1,bs:55,rng:16,react:[.25,.5],col:0x6b2a24,pref:[3,7],pel:6,pts:1},
 marksman:{hp:55,spd:2.7,sc:1,burst:[1,1],int:1,gap:[2.6,4],dmg:24,spread:.008,bs:140,rng:80,react:[.5,.9],col:0x2c3138,pref:[28,45],pel:1,pts:1,laser:1},
 heavy:{hp:230,spd:2.1,sc:1.22,burst:[8,12],int:.09,gap:[2,3.4],dmg:4,spread:.07,bs:65,rng:45,react:[.6,1],col:0x23262b,pref:[10,18],pel:1,pts:1,armor:.7}
};
const EG={torso:new THREE.BoxGeometry(.5,.54,.28),pelvis:new THREE.BoxGeometry(.4,.2,.25),vest:new THREE.BoxGeometry(.54,.4,.33),head:new THREE.SphereGeometry(.118,16,12),helmet:new THREE.SphereGeometry(.14,16,10,0,Math.PI*2,0,Math.PI*.55),
 thigh:new THREE.CapsuleGeometry(.08,.3,3,8),shin:new THREE.CapsuleGeometry(.065,.32,3,8),uarm:new THREE.CapsuleGeometry(.055,.2,3,8),farm:new THREE.CapsuleGeometry(.05,.2,3,8),boot:new THREE.BoxGeometry(.12,.09,.24),visor:new THREE.BoxGeometry(.2,.05,.06),
 rifle:new THREE.BoxGeometry(.06,.08,.7),pack:new THREE.BoxGeometry(.4,.4,.16),neck:new THREE.CylinderGeometry(.05,.06,.1,8)};
const skins=[0xe3b48f,0xc58c5f,0x8d5a3a,0xf1c9a5,0x6b4328];
function eMesh(geo,mat,par,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m}
function buildEnemy(type){
  const T=ET[type],root=new THREE.Group(),hit=[];
  const cloth=new THREE.MeshStandardMaterial({color:new THREE.Color(T.col).offsetHSL(rr(-.03,.03),0,rr(-.03,.04)),roughness:.85}),
    armor=new THREE.MeshStandardMaterial({color:type==='heavy'?0x4b4f57:new THREE.Color(T.col).multiplyScalar(.65),roughness:.55,metalness:type==='heavy'?.6:.2}),
    skin=new THREE.MeshStandardMaterial({color:skins[(Math.random()*skins.length)|0],roughness:.7}),
    dark=new THREE.MeshStandardMaterial({color:0x15171a,roughness:.5,metalness:.4}),
    vis=new THREE.MeshStandardMaterial({color:0x111111,emissive:type==='marksman'?0xff2020:type==='rusher'?0xff7a00:0x35e0ff,emissiveIntensity:1.6});
  const pelvis=new THREE.Group();pelvis.position.y=.98;root.add(pelvis);eMesh(EG.pelvis,dark,pelvis);
  const spine=new THREE.Group();spine.position.y=.08;pelvis.add(spine);
  const torso=eMesh(EG.torso,cloth,spine,0,.3,0);eMesh(EG.vest,armor,spine,0,.33,.01);const pack=eMesh(EG.pack,armor,spine,0,.34,-.2);
  eMesh(EG.neck,skin,spine,0,.62,0);const head=eMesh(EG.head,skin,spine,0,.74,0);const helmet=eMesh(EG.helmet,armor,spine,0,.76,0);eMesh(EG.visor,vis,spine,0,.755,.09);eMesh(new THREE.BoxGeometry(.36,.04,.02),vis,spine,0,.46,.17);eMesh(new THREE.BoxGeometry(.3,.04,.02),vis,spine,0,.5,-.29);
  const mkArm=sx=>{const sh=new THREE.Group();sh.position.set(sx*.33,.52,0);spine.add(sh);const ua=eMesh(EG.uarm,cloth,sh,0,-.15,0);const el=new THREE.Group();el.position.y=-.3;sh.add(el);const fa=eMesh(EG.farm,cloth,el,0,-.15,0);eMesh(new THREE.BoxGeometry(.07,.07,.07),dark,el,0,-.31,0);return {sh,el,ua,fa}};
  const aL=mkArm(-1),aR=mkArm(1);
  const rifle=new THREE.Group();rifle.position.set(0,.34,.2);spine.add(rifle);eMesh(EG.rifle,dark,rifle,0,0,.12);
  const mkLeg=sx=>{const hp=new THREE.Group();hp.position.set(sx*.12,-.06,0);pelvis.add(hp);const th=eMesh(EG.thigh,cloth,hp,0,-.22,0);const kn=new THREE.Group();kn.position.y=-.44;hp.add(kn);const sn=eMesh(EG.shin,armor,kn,0,-.22,0);eMesh(EG.boot,dark,kn,0,-.46,.04);return {hp,kn,th,sn}};
  const lL=mkLeg(-1),lR=mkLeg(1);
  hit.push(head,helmet);torso.userData.part='t';head.userData.part='h';helmet.userData.part='h';
  [torso,pack,aL.ua,aL.fa,aR.ua,aR.fa].forEach(m=>{m.userData.part='t';hit.push(m)});[lL.th,lL.sn,lR.th,lR.sn].forEach(m=>{m.userData.part='l';hit.push(m)});
  root.scale.setScalar(T.sc);
  const mats=[cloth,armor,skin];
  return {root,pelvis,spine,aL,aR,rifle,lL,lR,hit,mats,vis};
}
function pickType(){const mix=G.L.mix;let tot=0;for(const k in mix)tot+=mix[k];let r=Math.random()*tot;for(const k in mix){r-=mix[k];if(r<=0)return k}return'grunt'}
function spawnEnemy(){
  const type=pickType();
  for(let k=0;k<30;k++){const side=(Math.random()*4)|0,t=rr(-AR+6,AR-6),x=side<2?t:(side===2?-AR+4:AR-4),z=side<2?(side?AR-4:-AR+4):t;
    if(Math.hypot(x-P.x,z-P.z)<26||grid[gi(x,z)])continue;
    const T=ET[type],m=buildEnemy(type),lv=G.level,sk=clamp(.2+lv*.08,0,1.6);
    const e={type,T,m,root:m.root,x,z,yaw:Math.atan2(P.x-x,P.z-z),hp:T.hp*G.L.hp*(1+.04*Math.floor((G.level-1)/5)*5),maxhp:0,state:'patrol',st:rr(0,2),path:[],pi:0,goal:null,rep:0,aw:0,mem:0,ls:{x:P.x,z:P.z},
      react:rr(...T.react)/(.7+sk*.3),skill:clamp((.3+rnd()*.3+.03*G.level)*G.L.acc,.25,.95),aggr:Math.random(),brave:Math.random(),cool:rr(.5,1.5),burst:0,fireT:0,strafe:Math.random()<.5?1:-1,sT:0,crouch:0,crouchT:0,
      ph:Math.random()*6,spd:0,aim:0,hitF:0,peek:0,bark:0,coverT:0,ai:'hold',aiT:0,lastDmgT:0,dmgRecent:0,dead:false,aimErr:1,flinch:0,aimT:0,laser:null,aimYaw:0};
    e.maxhp=e.hp;m.hit.forEach(h=>h.userData.enemy=e);scene.add(e.root);e.root.position.set(x,0,z);enemies.push(e);dyn.dirty=true;
    if(T.laser){e.laser=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3(0,0,1)]),new THREE.LineBasicMaterial({color:0xff2020,transparent:true,opacity:.0,blending:THREE.AdditiveBlending}));e.laser.frustumCulled=false;scene.add(e.laser)}
    // spawn awareness: start heading toward player area
    e.state='investigate';e.ls={x:P.x+rr(-10,10),z:P.z+rr(-10,10)};e.mem=8;return}
}
function removeEnemy(e,quiet){const i=enemies.indexOf(e);if(i>=0)enemies.splice(i,1);if(e.laser)scene.remove(e.laser);dyn.dirty=true;if(quiet){scene.remove(e.root)}}
const eyeH=e=>1.5*e.T.sc*(1-.45*e.crouch);
function setGoal(e,x,z){const p=findPath(e.x,e.z,x,z);e.path=p||[];e.goal={x,z};e.rep=rr(.6,1.2)}
function follow(e,sp,dt){
  if(!e.path.length)return true;const w=e.path[0],dx=w.x-e.x,dz=w.z-e.z,d=Math.hypot(dx,dz);
  if(d<.45){e.path.shift();return !e.path.length}
  e.x+=dx/d*sp*dt;e.z+=dz/d*sp*dt;e.spd=sp;e.faceMove=Math.atan2(dx,dz);return false;
}
function canSee(e,tx,ty,tz){return segObs(e.x,e.z,tx,tz,eyeH(e),ty)<0}
function findCover(e){
  let best=null,bs=1e9;
  for(const o of obs){if(o.h<1||o.barrel)continue;const cx=(o.x0+o.x1)/2,cz=(o.z0+o.z1)/2;if(Math.hypot(cx-e.x,cz-e.z)>24)continue;
    const dx=cx-P.x,dz=cz-P.z,d=Math.hypot(dx,dz)||1,ext=Math.max(o.x1-o.x0,o.z1-o.z0)/2+1.1;
    const x=cx+dx/d*ext,z=cz+dz/d*ext;if(grid[gi(x,z)]||Math.abs(x)>AR-3||Math.abs(z)>AR-3)continue;
    if(segObs(x,z,P.x,P.z,e.T.sc*.9,P.y+1.1)<0)continue; // must be hidden when crouched
    const sc=Math.hypot(x-e.x,z-e.z)+Math.abs(Math.hypot(x-P.x,z-P.z)-e.T.pref[1])*.4;if(sc<bs){bs=sc;best={x,z}}}
  return best;
}
function findFlank(e){
  const a0=Math.atan2(e.z-P.z,e.x-P.x);
  for(let i=0;i<12;i++){const a=a0+(Math.random()<.5?1:-1)*rr(1,2.2),d=rr(12,22),x=P.x+Math.cos(a)*d,z=P.z+Math.sin(a)*d;
    if(Math.abs(x)>AR-3||Math.abs(z)>AR-3||grid[gi(x,z)])continue;if(segObs(x,z,P.x,P.z,1.4,P.y+1.2)<0)return {x,z}}
  return null;
}
function alertNearby(e){for(const o of enemies){if(o===e||o.state==='engage'||o.state==='cover')continue;if(Math.hypot(o.x-e.x,o.z-e.z)<35){o.mem=8;o.ls={x:P.x,z:P.z};if(o.state==='patrol'||o.state==='investigate'){o.state='investigate';o.aw=Math.max(o.aw,o.react*.6)}o.rep=0}}}
function enemyFire(e){
  const T=e.T,pos=new V3(e.x+Math.sin(e.yaw)*.7*T.sc,eyeH(e)-.12,e.z+Math.cos(e.yaw)*.7*T.sc);
  const tgt=new V3(P.x,P.y+P.eye*.62*(1-.0),P.z),d=pos.distanceTo(tgt),fl=d/T.bs;
  // predictive lead (skill-scaled)
  tgt.x+=P.vx*fl*clamp(e.skill,.2,1)*.9;tgt.z+=P.vz*fl*clamp(e.skill,.2,1)*.9;
  const moving=Math.hypot(P.vx,P.vz)/6;
  const err=(T.spread/clamp(e.skill,.3,1.5))*(1+d/22)*(1+moving*.9)*(e.flinch>0?2.4:1)*e.aimErr*(P.crouch>.5?.85:1)*(G.ads?.8:1);
  for(let p=0;p<T.pel;p++){
    const dir=tgt.clone().sub(pos).normalize();dir.x+=rr(-1,1)*err;dir.y+=rr(-1,1)*err*.8;dir.z+=rr(-1,1)*err;dir.normalize();
    const col=type2col(e.type);
    const m=new THREE.Mesh(trGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.scale.set(e.type==='marksman'?2.5:1.6,e.type==='marksman'?2.5:1.6,e.type==='marksman'?3:1.1);m.position.copy(pos);m.lookAt(pos.clone().add(dir));scene.add(m);
    projs.push({m,pos:pos.clone(),vel:dir.multiplyScalar(T.bs*rr(.97,1.03)),dmg:T.dmg*(e.type==='rusher'?1:1)*(1+.02*G.level),life:2.2,from:{x:e.x,z:e.z}});
  }
  e.aimErr=Math.max(.45,e.aimErr*.93);
  const dx=e.x-P.x,dz=e.z-P.z,dd=Math.hypot(dx,dz),right=Math.sin(P.yaw+Math.PI/2)*dx+Math.cos(P.yaw+Math.PI/2)*dz;
  sfx({...(e.type==='marksman'?{f:90,fd:.3,d:.4,n:1,lp:2500,v:.8}:e.type==='rusher'?{f:100,fd:.3,d:.25,n:1,lp:2400,v:.6}:{f:150,fd:.35,d:.12,n:.9,lp:3800,v:.35}),pan:-right/(dd||1),dist:dd});
  spawnSprite(pos,new V3(),.06,.5,.9,0xffcc66,1);
}
const type2col=t=>t==='marksman'?0xff5050:t==='rusher'?0xffa040:t==='heavy'?0xff7733:0xffd36a;
function nearAllies(e,r){let n=0;for(const o of enemies)if(o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<r)n++;return n}
function updEnemy(e,dt){
  const T=e.T,dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz);
  e.flinch=Math.max(0,e.flinch-dt);e.hitF=Math.max(0,e.hitF-dt);e.dmgRecent=Math.max(0,e.dmgRecent-dt*8);e.spd=0;e.faceMove=null;e.rep-=dt;
  e.aimErr=Math.min(1.6,e.aimErr+dt*.35);
  const ty=P.y+P.eye*.7,ang=Math.atan2(dx,dz);let da=Math.abs(((ang-e.yaw+Math.PI*3)%(Math.PI*2))-Math.PI);
  const cone=e.state==='engage'||e.state==='cover'||e.state==='flank'?2.6:1.2;
  const vis=d<T.rng+20&&(da<cone||d<5)&&canSee(e,P.x,ty,P.z)&&(!G.ads||true);
  const noticeMul=P.crouch>.5?1.5:1;
  if(vis){e.aw+=dt*(d<10?1.6:1)/noticeMul;e.mem=8;e.ls.x=P.x;e.ls.z=P.z}else{e.aw=Math.max(0,e.aw-dt*.6);e.mem=Math.max(0,e.mem-dt)}
  const seen=vis&&e.aw>e.react;
  if(seen&&e.state!=='engage'&&e.state!=='cover'&&e.state!=='flank'){e.state='engage';e.aiT=0;e.ai='hold';e.cool=rr(.3,.9);alertNearby(e)}
  let face=null,aiming=false;
  switch(e.state){
   case'patrol':e.st-=dt;if(e.st<=0||!e.goal){e.st=rr(3,6);setGoal(e,clamp(e.x+rr(-22,22),-AR+4,AR-4),clamp(e.z+rr(-22,22),-AR+4,AR-4))}
     follow(e,T.spd*.55,dt);if(e.mem>0)e.state='investigate';break;
   case'investigate':
     if(e.rep<=0||!e.goal||Math.hypot(e.goal.x-e.ls.x,e.goal.z-e.ls.z)>4){setGoal(e,e.ls.x,e.ls.z)}
     if(follow(e,T.spd*.9,dt)){e.st-=dt;face=e.yaw+Math.sin(G.t*1.5+e.ph)*.04+(Math.sin(G.t*.8+e.ph)>0?.02:-.02);e.yaw+=Math.sin(G.t*1.3+e.ph)*dt*1.4;if(e.mem<=0||e.st<-3){e.state='patrol';e.st=0}}else e.st=0;break;
   case'engage':{
     if(!vis&&e.mem<6){e.state='investigate';e.rep=0;break}
     aiming=true;face=ang;e.aiT-=dt;
     if(e.aiT<=0){ // pick a human-ish action
       const r=Math.random(),pm=T.pref;e.aiT=rr(.8,2.2);
       if(e.type==='rusher'){e.ai=d>pm[1]?'advance':(r<.55?'strafe':'advance')}
       else if(d<pm[0]-3)e.ai=r<.6?'back':'strafe';else if(d>pm[1]+4)e.ai=r<.7?'advance':'strafe';
       else e.ai=r<.55?'strafe':r<.75?'hold':r<.9?'advance':'back';
       if(e.strafe&&Math.random()<.5)e.strafe*=-1;
       if(e.aggr>.55&&nearAllies(e,30)>=1&&Math.random()<.12){const f=findFlank(e);if(f){e.state='flank';e.fl=f;setGoal(e,f.x,f.z);e.st=7}}
       if((e.hp<e.maxhp*.45||e.dmgRecent>14)&&e.brave<.7&&Math.random()<.5||(e.type==='marksman'&&Math.random()<.25)){const c=findCover(e);if(c){e.state='cover';e.cv=c;setGoal(e,c.x,c.z);e.st=rr(4,8);e.peek=0;e.coverT=0}}
     }
     const nx=dx/(d||1),nz=dz/(d||1);let mx=0,mz=0,sp=T.spd;
     if(e.ai==='advance'){mx=nx;mz=nz}else if(e.ai==='back'){mx=-nx;mz=-nz;sp*=.75}else if(e.ai==='strafe'){mx=-nz*e.strafe;mz=nx*e.strafe;sp*=.8;if(Math.random()<.01)e.strafe*=-1}
     if(e.ai!=='hold'){const L=Math.hypot(mx,mz)||1;mx/=L;mz/=L;
       if(segObs(e.x,e.z,e.x+mx*1.3,e.z+mz*1.3,.5,.5)<0&&!grid[gi(e.x+mx*1.2,e.z+mz*1.2)]){e.x+=mx*sp*dt;e.z+=mz*sp*dt;e.spd=sp*.9;e.faceMove=Math.atan2(mx,mz)}else{e.strafe*=-1;e.aiT=0}}
     e.crouch=lerp(e.crouch,e.ai==='hold'&&e.type==='marksman'?1:0,dt*6);
     fire(e,dt,vis,d);break}
   case'cover':{
     e.st-=dt;e.coverT+=dt;
     if(e.cv&&Math.hypot(e.x-e.cv.x,e.z-e.cv.z)>.8&&e.path.length){follow(e,T.spd*1.45,dt);e.crouch=lerp(e.crouch,0,dt*8);if(vis&&d<5){e.state='engage'}}
     else{ // at cover: crouch, then peek and shoot
       face=ang;e.peek-=dt;aiming=e.crouch<.4;
       if(e.peek<=0){e.peek=rr(1.4,2.8);e.up=!e.up}
       e.crouch=lerp(e.crouch,e.up?0:1,dt*7);
       if(e.crouch<.35&&vis)fire(e,dt,vis,d);
       if(d<7&&vis)e.state='engage';
     }
     if(e.st<=0){e.state='engage';e.aiT=0;e.aw=e.react}break}
   case'flank':
     e.st-=dt;aiming=vis;if(vis){face=ang;fire(e,dt,vis,d)}
     if(follow(e,T.spd*1.3,dt)||e.st<=0){e.state='engage';e.aiT=0}break;
  }
  // separation
  for(const o of enemies){if(o===e)continue;const ox=e.x-o.x,oz=e.z-o.z,od=Math.hypot(ox,oz);if(od<1&&od>.01){e.x+=ox/od*(1-od)*.5;e.z+=oz/od*(1-od)*.5}}
  const p={x:e.x,z:e.z};pushOut(p,.38,0);e.x=clamp(p.x,-AR+1,AR-1);e.z=clamp(p.z,-AR+1,AR-1);
  // facing
  let ft=face!==null?face:(e.faceMove!==null?e.faceMove:e.yaw);
  const df=((ft-e.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;e.yaw+=df*Math.min(1,dt*(aiming?10:6));
  e.aim=lerp(e.aim,aiming?1:0,dt*5);
  animEnemy(e,dt,d);
}
function fire(e,dt,vis,d){
  const T=e.T;
  if(T.laser){ // marksman: telegraph laser then shoot
    if(e.burst<=0&&e.aimT<=0){e.cool-=dt;if(e.cool<=0&&vis&&d<T.rng){e.aimT=.9+rr(0,.5)}}
    if(e.aimT>0){e.aimT-=dt;const ok=vis;e.laser.material.opacity=ok?.9:0;
      if(ok){const a=new V3(e.x+Math.sin(e.yaw)*.7,eyeH(e)-.12,e.z+Math.cos(e.yaw)*.7),b=new V3(P.x,P.y+P.eye*.6,P.z);const ps=e.laser.geometry.attributes.position;ps.setXYZ(0,a.x,a.y,a.z);ps.setXYZ(1,b.x,b.y,b.z);ps.needsUpdate=true}
      if(e.aimT<=0){e.laser.material.opacity=0;if(vis){e.aimErr=.6;enemyFire(e)}e.cool=rr(...T.gap)}}
    else e.laser.material.opacity=0;return}
  if(e.burst>0){e.fireT-=dt;if(e.fireT<=0){if(vis)enemyFire(e);e.burst--;e.fireT=T.int*rr(.9,1.15);if(e.burst<=0)e.cool=rr(...T.gap)*(1.2-e.aggr*.4)}}
  else{e.cool-=dt;if(e.cool<=0&&vis&&d<T.rng){e.burst=Math.round(rr(...T.burst));e.aimErr=1.3;e.fireT=.05}}
}
function animEnemy(e,dt,d){
  const m=e.m,sp=e.spd;e.ph+=sp*dt*2.6;const w=Math.min(1,sp/4),c=e.crouch,ph=e.ph,a=e.aim;
  e.root.position.set(e.x,0,e.z);e.root.rotation.y=e.yaw;
  m.pelvis.position.y=lerp(.98,.62,c)+Math.abs(Math.sin(ph))*.03*w;
  const swing=Math.sin(ph)*.7*w;
  m.lL.hp.rotation.x=lerp(swing,-1.25,c);m.lR.hp.rotation.x=lerp(-swing,-.9,c);
  m.lL.kn.rotation.x=lerp(Math.max(0,-Math.sin(ph))*.9*w,2.2,c);m.lR.kn.rotation.x=lerp(Math.max(0,Math.sin(ph))*.9*w,1.9,c);
  m.spine.rotation.x=lerp(.0,.2,c)+(e.flinch>0?-.25*Math.min(1,e.flinch*4):0)+Math.sin(ph*2)*.03*w;
  // arms: relaxed vs aiming rifle
  m.aR.sh.rotation.x=lerp(-.25+Math.sin(ph)*.4*w,-1.25,a);m.aR.el.rotation.x=lerp(-.35,-1.05,a);m.aR.sh.rotation.z=lerp(-.1,-.1,a);
  m.aL.sh.rotation.x=lerp(-.25-Math.sin(ph)*.4*w,-1.45,a);m.aL.el.rotation.x=lerp(-.35,-.25,a);m.aL.sh.rotation.z=lerp(.1,.35,a);
  m.rifle.rotation.x=lerp(.8,0,a);m.rifle.position.set(0,lerp(.28,.4,a),lerp(.22,.25,a));
  e.root.rotation.z=0;
  m.mats.forEach(x=>x.emissive.setRGB(e.hitF>0?1:0,e.hitF>0?.15:0,0));
}
function dropPickup(x,z){
  const r=Math.random();if(r>.3)return;const hp=r<.14;
  const mesh=new THREE.Mesh(hp?new THREE.BoxGeometry(.5,.35,.3):new THREE.BoxGeometry(.5,.28,.34),new THREE.MeshStandardMaterial({color:hp?0xffffff:0x4a5a32,emissive:hp?0x22ff66:0xffaa22,emissiveIntensity:.8,roughness:.5}));
  if(hp){const c1=box(.36,.1,.31,new THREE.MeshBasicMaterial({color:0x20e060}),0,0,0,mesh);const c2=box(.1,.36,.31,new THREE.MeshBasicMaterial({color:0x20e060}),0,0,0,mesh)}
  mesh.position.set(x,.6,z);scene.add(mesh);const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:hp?0x30ff80:0xffb030,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7}));gl.scale.set(1.6,1.6,1);mesh.add(gl);
  pickups.push({m:mesh,hp,x,z,t:0,life:25});
}
function killEnemy(e,headshot,by){
  if(e.dead)return;e.dead=true;removeEnemy(e);
  e.root.userData.dead=0;corpses.push({root:e.root,t:0,e,vx:Math.sin(P.yaw)*-1.2,hs:headshot});
  if(e.laser)e.laser.material.opacity=0;
  const now=G.t;G.streak=now-(G.lastK||-9)<3.5?(G.streak||1)+1:1;G.lastK=now;if(G.streak>1&&G.kills+1<G.targetKills)toast(['','','DOUBLE KILL','TRIPLE KILL','MEGA KILL','RAMPAGE'][Math.min(G.streak,5)]||'RAMPAGE','+'+G.streak*5+' CREDITS'),G.cr+=G.streak*5;
  G.kills++;G.tot.k++;if(headshot)G.tot.hs++;const cr=10+(headshot?10:0)+(e.type==='heavy'?20:e.type==='marksman'?10:0);G.cr+=cr;
  feed(`<b>${e.type.toUpperCase()}</b> ${by||'down'}${headshot?' · HEADSHOT':''} <b>+${cr}</b>`);
  for(let i=0;i<8;i++)spawnSprite(new V3(e.x,1.2,e.z),new V3(rr(-2,2),rr(0,3),rr(-2,2)),rr(.4,.9),.14,.4,0x7a0808,.9,9,smokeTex,false);
  dropPickup(e.x,e.z);sfx({f:600,fd:1.8,d:.15,n:0,v:.18,type:'sine'});setTimeout(()=>sfx({f:900,fd:1.5,d:.18,n:0,v:.14}),70);
  updHUD();if(G.kills>=G.targetKills)levelClear();
}
function updCorpses(dt){for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];c.t+=dt;const k=Math.min(1,c.t/.7),ek=1-Math.pow(1-k,3);
  c.root.rotation.x=-ek*Math.PI/2*.95;c.root.position.y=ek*.18;c.root.position.x+=c.vx*dt*(1-k);
  const m=c.e.m;m.lL.hp.rotation.x=-ek*.4;m.aR.sh.rotation.x=lerp(m.aR.sh.rotation.x,-.2,k);m.aL.sh.rotation.x=lerp(m.aL.sh.rotation.x,-.2,k);m.mats.forEach(x=>x.emissive.setRGB(0,0,0));
  if(c.t>6){c.root.position.y-=(c.t-6)*.4;if(c.t>9){scene.remove(c.root);corpses.splice(i,1)}}}}

// ================= barrels =================
function explode(o){
  if(o.dead)return;o.dead=true;const x=(o.x0+o.x1)/2,z=(o.z0+o.z1)/2;
  const i=obs.indexOf(o);if(i>=0)obs.splice(i,1);const j=obsMeshes.indexOf(o.mesh);if(j>=0)obsMeshes.splice(j,1);barrels.splice(barrels.indexOf(o),1);levelGroup.remove(o.mesh);buildGrid();dyn.dirty=true;
  const c=new V3(x,.8,z);
  for(let k=0;k<14;k++)spawnSprite(c,new V3(rr(-5,5),rr(1,7),rr(-5,5)),rr(.6,1.2),.8,3.4,k<7?0xff8a2a:0xffd070,1,-1,glowTex,true,1.2);
  for(let k=0;k<10;k++)spawnSprite(c,new V3(rr(-3,3),rr(1,5),rr(-3,3)),rr(1.5,3),1,5,0x2a2623,.7,-.5,smokeTex,false,1);
  for(let k=0;k<20;k++)spawnSprite(c,new V3(rr(-9,9),rr(2,10),rr(-9,9)),rr(.4,.9),.12,.04,0xffcc66,1,14);
  muzzleLight.position.copy(c);muzzleLight.intensity=500;muzzleLight.color.set(0xff7722);GV.exp=.25;
  const dp=Math.hypot(P.x-x,P.z-z);P.shake=Math.max(P.shake,clamp(2.2-dp/10,0,2));sfx({f:60,fd:.4,d:1,n:1,lp:1400,v:1.1,pan:0,dist:dp*.4});
  if(dp<7&&segObs(x,z,P.x,P.z,.8,P.y+1)<0)hurt(60*(1-dp/7),{x,z});
  for(const e of [...enemies]){const d=Math.hypot(e.x-x,e.z-z);if(d<7){damageEnemy(e,160*(1-d/7),false,'exploded');}}
  for(const b of [...barrels])if(Math.hypot((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)<5)setTimeout(()=>explode(b),120);
  const cr=new THREE.Mesh(new THREE.CircleGeometry(1.8,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.5,depthWrite:false}));cr.position.set(x,.02,z);levelGroup.add(cr);
}
function damageEnemy(e,dmg,head,by){
  if(e.dead)return;if(e.T.armor&&!head)dmg*=1-e.T.armor*.55;e.hp-=dmg;e.hitF=.1;e.flinch=.35;e.dmgRecent+=dmg*.4;e.lastDmgT=G.t;
  if(e.state==='patrol'||e.state==='investigate'){e.state='engage';e.aw=e.react;e.mem=8;e.ls={x:P.x,z:P.z};alertNearby(e)}
  if(e.hp<=0)killEnemy(e,head,by);
}

// ================= player =================
function hurt(d,from){
  if(G.mode!=='play')return;P.hp-=d;P.lastHit=G.t;P.shake=Math.max(P.shake,Math.min(1.2,d/12));
  const dm=$('dmg');dm.style.transition='none';dm.style.opacity=Math.min(1,.4+d/25);requestAnimationFrame(()=>{dm.style.transition='opacity .6s';dm.style.opacity=0});
  FX.uniforms.ab.value=Math.min(3,d/8);
  if(from){const a=Math.atan2(from.x-P.x,from.z-P.z),rel=-(a-(P.yaw+Math.PI));const el=$('dir').children[Math.round((((rel%6.2832)+6.2832)%6.2832)/.7854)%8];
    if(el){el.style.opacity=1;setTimeout(()=>el.style.opacity=0,500)}}
  sfx({f:110,fd:.4,d:.25,n:.6,lp:1200,v:.5});
  if(P.hp<=0){P.hp=0;die()}updHUD();
}
const fmt=n=>String(Math.round(n));
function updHUD(){
  const w=WDEF[G.cur];$('amw').textContent=w.n;
  $('amn').innerHTML=`${ammo[G.cur]}<small> / ${reserve[G.cur]===Infinity?'∞':reserve[G.cur]}</small>`;
  $('amr').textContent=G.relT>0?'RELOADING':ammo[G.cur]===0?(reserve[G.cur]>0?'PRESS R':'NO AMMO'):'';
  $('hpn').textContent=fmt(P.hp);$('hpf').style.width=P.hp+'%';$('hpf').style.background=P.hp<30?'var(--ac2)':P.hp<60?'var(--ac)':'var(--ok)';
  $('sc').innerHTML=`${G.kills}<small> / ${G.targetKills}</small>`;$('barf').style.width=(G.kills/G.targetKills*100)+'%';$('crn').textContent=SAVE.credits+G.cr;
  $('lvn').textContent=`LEVEL ${G.level} · ${G.L.name}`;
  [...$('wl').children].forEach((el,i)=>{const id=WORDER[i];el.classList.toggle('a',id===G.cur);el.classList.toggle('lock',!SAVE.own.includes(id))});
}
function dnum(p,v,head){const q=p.clone().project(camera);if(q.z>1)return;const d=document.createElement('div');d.className='dn'+(head?' hs':'');d.textContent=Math.round(v);d.style.left=(q.x*.5+.5)*innerWidth+'px';d.style.top=(-q.y*.5+.5)*innerHeight+'px';$('hud').appendChild(d);setTimeout(()=>d.remove(),700)}
function feed(h){const f=$('feed'),d=document.createElement('div');d.innerHTML=h;f.appendChild(d);setTimeout(()=>d.remove(),3500);while(f.children.length>5)f.firstChild.remove()}
function toast(t,s=''){const e=$('toast');e.innerHTML=t+(s?`<small>${s}</small>`:'');e.style.opacity=1;clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.opacity=0,2400)}
function swapTo(id,force){
  if(!SAVE.own.includes(id)||(id===G.cur&&!force))return;if(id!==G.cur)G.last=G.cur;G.cur=id;G.relT=0;GV.draw=1;GV.rel=0;setModel(id);G.fireT=.25;G.ads=false;click(.15,900);updHUD();
}
function cycle(dir){const own=WORDER.filter(w=>SAVE.own.includes(w));if(own.length<2)return;let i=own.indexOf(G.cur);swapTo(own[(i+dir+own.length)%own.length])}
function reload(){const id=G.cur;if(G.relT>0||ammo[id]>=stat(id,'mag')||reserve[id]<=0)return;G.relT=stat(id,'rel');GV.rel=0;G.ads=false;sfx({f:600,fd:.5,d:.05,n:.5,lp:5000,hp:1200,v:.2});setTimeout(()=>click(.2,700),G.relT*350);updHUD()}
function die(){G.mode='dead';document.exitPointerLock?.();setTimeout(()=>showMenu('dead'),900)}
function levelClear(){
  if(G.mode!=='play')return;G.mode='clear';document.exitPointerLock?.();const bonus=100+50*G.level;G.cr+=bonus;SAVE.credits+=G.cr;SAVE.level=G.level+1;SAVE.best=Math.max(SAVE.best,G.level);save();
  for(const e of [...enemies])killSilently(e);
  toast('LEVEL CLEAR','50 hostiles eliminated');setTimeout(()=>showMenu('clear'),1800);
}
function killSilently(e){removeEnemy(e,false);corpses.push({root:e.root,t:0,e,vx:0});e.dead=true}

// ================= shooting =================
function updDyn(){if(!dyn.dirty)return;dyn.hit=[];for(const e of enemies)dyn.hit.push(...e.m.hit);dyn.dirty=false}
function fireWeapon(){
  if(G.mode!=='play')return;const id=G.cur,w=WDEF[id];
  if(G.relT>0||G.fireT>0)return;
  if(ammo[id]<=0){if(reserve[id]>0)reload();else click(.2,500);G.fireT=.2;return}
  ammo[id]--;const iv=60/stat(id,'rpm');G.fireT=iv;G.tot.shots++;G.shotsF++;
  ac();sfx({...w.snd,pan:0,dist:0});sfx({f:0,d:.5,n:.25,lp:900,v:.25,delay:.04});
  const k=w.kick*(G.ads?.55:1)*(P.crouch>.5?.8:1);
  P.rp+=k*.0085*(1+Math.random()*.4);P.ry+=rr(-.5,.5)*k*.004;GV.kick=Math.min(1.4,GV.kick+.7+w.kick*.1);GV.flash=1;GV.pump=1;
  G.spread=Math.min(.06,G.spread+w.kick*.003);P.shake=Math.max(P.shake,w.kick*.08);FX.uniforms.ab.value=Math.max(FX.uniforms.ab.value,w.kick*.4);
  // muzzle effects
  const mdl=models[id],mp=mdl.userData.muzzle.clone();  flashSpr.position.copy(gunRoot.localToWorld(mp.clone().add(new V3(0,0,-.03))));
  flashSpr.material.opacity=1;flashSpr.scale.setScalar(.35+Math.random()*.25+(id==='shotgun'?.3:0));flashSpr.material.rotation=Math.random()*6;
  muzzleLight.color.set(0xffaa44);muzzleLight.intensity=id==='shotgun'?200:90;
  camera.getWorldDirection(fwd);muzzleLight.position.copy(camera.position).addScaledVector(fwd,.8);
  // casing
  if(id!=='shotgun'||true){const ep=mdl.userData.eject.clone();const wp=gunRoot.localToWorld(ep).applyMatrix4(camera.matrixWorld);const gv=new V3(1,.8,.2).applyQuaternion(camera.quaternion);
    if(id!=='shotgun')casing(wp,gv.multiplyScalar(rr(1.6,2.6)).add(new V3(0,rr(1,2),0)))}
  // rays
  updDyn();const targets=[...obsMeshes,...dyn.hit];
  const mo=gunRoot.localToWorld(mp.clone()).applyMatrix4(camera.matrixWorld);let hitAny=false,hsAny=false;
  const sp=(stat(id,'spr')+G.spread*.5)*(G.ads?.35:1)*(P.crouch>.5?.8:1)*(1+Math.min(1,Math.hypot(P.vx,P.vz)/6)*(id==='sniper'?10:1.3))*(P.ground?1:2.2);
  for(let p=0;p<w.pel;p++){
    const a=rr(0,6.283),r=Math.sqrt(Math.random())*sp,tf=Math.tan(camera.fov*Math.PI/360);
    ray.setFromCamera(new THREE.Vector2(Math.cos(a)*r/(tf*camera.aspect),Math.sin(a)*r/tf),camera);
    const hits=ray.intersectObjects(targets,false);const h=hits[0];
    const endp=h?h.point:ray.ray.at(120,new V3());
    if(p<4||w.pel===1)tracer(mo.clone(),endp,0xfff0b0,id==='sniper'?2.2:1);
    if(!h)continue;
    const n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):new V3(0,1,0);
    const e=h.object.userData.enemy,b=h.object.userData.barrel||(h.object.parent&&h.object.parent.userData.barrel);
    if(e){const head=h.object.userData.part==='h',falloff=clamp(1.15-h.distance/w.rng*.55,.4,1.15);const dm=stat(id,'dmg')*(head?w.hs:h.object.userData.part==='l'?.75:1)*falloff;
      dnum(h.point,dm,head);impact(h.point,n,'blood');hitAny=true;hsAny=hsAny||head;if(!e.dead){G.tot.hits++}damageEnemy(e,dm,head,id==='sniper'?'sniped':'');
      sfx({f:head?2200:900,fd:.5,d:.05,n:0,v:.15,type:'triangle'});}
    else if(b){b.hp-=stat(id,'dmg')*.5;impact(h.point,n,'wall');if(b.hp<=0)explode(b);else hitAny=false}
    else impact(h.point,n,'wall');
  }
  if(hitAny){const hm=$('hm');hm.classList.remove('on');void hm.offsetWidth;hm.className=hsAny?'hs on':'on';setTimeout(()=>hm.classList.remove('on'),90)}
  // noise alert
  for(const e of enemies){if(e.state==='patrol'&&Math.hypot(e.x-P.x,e.z-P.z)<40){e.state='investigate';e.ls={x:P.x,z:P.z};e.mem=6;e.rep=0}}
  if(ammo[id]===0&&reserve[id]>0)setTimeout(reload,250);updHUD();
}
const fwd=new V3();

// ================= projectiles / pickups =================
function updProjs(dt){
  for(let i=projs.length-1;i>=0;i--){const p=projs[i];p.life-=dt;const a=p.pos.clone();p.pos.addScaledVector(p.vel,dt);let dead=p.life<=0;
    const t=segObs(a.x,a.z,p.pos.x,p.pos.z,a.y,p.pos.y);
    if(t>=0){dead=true;const hp=a.clone().lerp(p.pos,t);impact(hp,p.vel.clone().normalize().negate(),'wall')}
    else if(p.pos.y<0){dead=true;impact(new V3(p.pos.x,.01,p.pos.z),new V3(0,1,0),'wall')}
    if(!dead&&G.mode==='play'){ // capsule test
      const ph=P.eye*(1-P.crouch*.35),dx=p.pos.x-a.x,dz=p.pos.z-a.z,l2=dx*dx+dz*dz||1e-6;let u=clamp(((P.x-a.x)*dx+(P.z-a.z)*dz)/l2,0,1);
      const cx=a.x+dx*u,cz=a.z+dz*u,cy=a.y+(p.pos.y-a.y)*u;
      if(Math.hypot(cx-P.x,cz-P.z)<P.hitR+.1&&cy>P.y&&cy<P.y+ph+.1){dead=true;hurt(p.dmg*(cy>P.y+ph-.25?1.5:1),p.from)}
      else if(Math.hypot(cx-P.x,cz-P.z)<1.1&&Math.random()<.3){sfx({f:0,d:.12,n:.3,lp:6000,hp:2500,v:.25,pan:0})} // whiz
    }
    if(dead){scene.remove(p.m);p.m.material.dispose();projs.splice(i,1)}
    else{p.m.position.copy(p.pos);p.m.lookAt(p.pos.clone().add(p.vel))}}
}
function updPickups(dt){for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];k.t+=dt;k.life-=dt;k.m.position.y=.6+Math.sin(k.t*3)*.1;k.m.rotation.y+=dt*2;
  if(k.life<=0){scene.remove(k.m);pickups.splice(i,1);continue}
  if(Math.hypot(P.x-k.x,P.z-k.z)<1.4&&Math.abs(P.y+.5-.6)<2.2){
    if(k.hp){if(P.hp>=100)continue;P.hp=Math.min(100,P.hp+35);feed('<b>+35</b> HEALTH')}
    else{for(const id of WORDER){if(!SAVE.own.includes(id)||reserve[id]===Infinity)continue;reserve[id]=Math.min(reserve[id]+Math.ceil(stat(id,'mag')*1.0),Math.round(WDEF[id].res*(1+.18*upOf(id)[1])*1.5))}feed('<b>+AMMO</b> resupplied')}
    sfx({f:500,fd:2,d:.2,n:0,v:.2});scene.remove(k.m);pickups.splice(i,1);updHUD()}}}

// ================= radar =================
const rc=$('radar').getContext('2d');
function drawRadar(){const s=224,c=s/2,R=24;rc.clearRect(0,0,s,s);rc.fillStyle='rgba(8,12,16,.55)';rc.fillRect(0,0,s,s);
  rc.strokeStyle='rgba(255,255,255,.15)';rc.lineWidth=1;for(const r of [c*.33,c*.66,c-1]){rc.beginPath();rc.arc(c,c,r,0,7);rc.stroke()}rc.beginPath();rc.moveTo(c,0);rc.lineTo(c,s);rc.moveTo(0,c);rc.lineTo(s,c);rc.stroke();
  rc.fillStyle='rgba(255,176,32,.12)';rc.beginPath();rc.moveTo(c,c);rc.arc(c,c,c,-Math.PI/2-.7,-Math.PI/2+.7);rc.fill();
  for(const e of enemies){const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz);if(d>R*1.2)continue;
    const a=Math.atan2(dx,dz)-P.yaw+Math.PI,rx=-Math.sin(a)*Math.min(d,R)/R*c,ry=Math.cos(a)*Math.min(d,R)/R*c;
    const aware=e.state==='engage'||e.state==='cover'||e.state==='flank';rc.fillStyle=aware?'#ff4d3d':'#ff9a3d';rc.beginPath();rc.arc(c+rx,c-ry,aware?5:4,0,7);rc.fill()}
  rc.fillStyle='#fff';rc.beginPath();rc.moveTo(c,c-8);rc.lineTo(c+6,c+6);rc.lineTo(c-6,c+6);rc.fill()}

// ================= main update =================
let footT=0;
function update(dt){
  G.t+=dt;G.fireT=Math.max(0,G.fireT-dt);
  const id=G.cur,wd=WDEF[id];
  // look
  P.yaw-=look.dx;P.pitch=clamp(P.pitch-look.dy,-1.5,1.5);look.dx=look.dy=0;
  // recoil recovery
  const rec=Math.min(1,dt*8);const rp=P.rp*rec;P.rp-=rp;P.pitch=clamp(P.pitch+rp*.55,-1.5,1.5);P.ry-=P.ry*rec;
  // crouch / slide
  const wantC=(G.kb.KeyC||G.kb.ControlLeft||G.crouchT)?1:0;
  let ix=(G.kb.KeyD?1:0)-(G.kb.KeyA?1:0)+mv.x,iz=(G.kb.KeyS?1:0)-(G.kb.KeyW?1:0)+mv.z;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const spdNow=Math.hypot(P.vx,P.vz);
  const sprinting=(G.kb.ShiftLeft||(touch&&il>.92))&&iz<-.3&&!G.ads&&!wantC&&G.relT<=0&&P.crouch<.5;
  if(wantC&&!P.wasC&&P.ground&&spdNow>6&&!P.slide){P.slide=.75;sfx({f:0,d:.5,n:.35,lp:1200,v:.3})}P.wasC=wantC;
  if(P.slide>0){P.slide-=dt;if(!wantC||spdNow<2.5)P.slide=0}
  P.crouch=lerp(P.crouch,wantC?1:0,Math.min(1,dt*10));
  P.sprint=lerp(P.sprint,sprinting?1:0,Math.min(1,dt*6));
  let tgt=5.2*(wd.spd)*(1+.55*P.sprint)*(1-.45*P.crouch)*(G.ads?.55:1)*(G.relT>0?.9:1);
  const c=Math.cos(P.yaw),s=Math.sin(P.yaw);
  const wx=ix*c+iz*s,wz=-ix*s+iz*c;
  const accel=P.ground?(P.slide>0?2:55):9,fr=P.ground?(P.slide>0?1.6:10):.4;
  if(il>.01&&P.slide<=0){P.vx+=(wx*tgt-P.vx)*Math.min(1,accel*dt/Math.max(tgt,1)*1.2);P.vz+=(wz*tgt-P.vz)*Math.min(1,accel*dt/Math.max(tgt,1)*1.2)}
  else{const k=Math.max(0,1-fr*dt);P.vx*=k;P.vz*=k}
  // jump
  P.coyote=P.ground?.12:P.coyote-dt;
  if((G.kb.Space||G.jumpT)&&P.coyote>0&&!P.jumped){P.vy=7.6;P.ground=false;P.coyote=0;P.jumped=true;G.jumpT=false;sfx({f:0,d:.1,n:.3,lp:900,v:.15})}if(!G.kb.Space)P.jumped=false;
  P.vy-=22*dt;P.x+=P.vx*dt;P.z+=P.vz*dt;P.y+=P.vy*dt;
  pushOut(P,P.hitR,P.y);P.x=clamp(P.x,-AR+.6,AR-.6);P.z=clamp(P.z,-AR+.6,AR-.6);
  const gh=groundAt(P.x,P.z,P.y);
  if(P.y<=gh){if(!P.ground&&P.vy<-5){P.landDip=Math.min(.25,-P.vy*.025);sfx({f:80,fd:.5,d:.12,n:.4,lp:600,v:.25})}P.y=gh;P.vy=0;P.ground=true}else if(P.y>gh+.05)P.ground=false;
  P.landDip=(P.landDip||0)*Math.max(0,1-dt*9);
  // footsteps/bob
  const sp2=Math.hypot(P.vx,P.vz);if(P.ground&&sp2>1.5){GV.bob+=dt*sp2*1.9;P.step+=dt*sp2;const sl=sp2>7?2.4:sp2>4?2:1.5;if(P.step>sl){P.step=0;sfx({f:70+rr(0,20),fd:.5,d:.07,n:.5,lp:700,v:.1})}}else GV.bob+=dt*.8;
  // ads
  G.ads=G.adsHeld&&G.relT<=0&&G.mode==='play';G.adsT=lerp(G.adsT,G.ads?1:0,Math.min(1,dt*(id==='sniper'?9:12)));
  // reload
  if(G.relT>0){G.relT-=dt;GV.rel=1-G.relT/stat(id,'rel');if(G.relT<=0){G.relT=0;GV.rel=0;const n=Math.min(stat(id,'mag')-ammo[id],reserve[id]);ammo[id]+=n;if(reserve[id]!==Infinity)reserve[id]-=n;updHUD();click(.25,1100)}}
  // fire
  G.spread=Math.max(0,G.spread-dt*.12);
  if(G.fireHeld&&(wd.auto||!G.fireLatch)){fireWeapon();G.fireLatch=true}if(!G.fireHeld)G.fireLatch=false;
  // regen
  if(G.t-P.lastHit>6&&P.hp<100){P.hp=Math.min(100,P.hp+10*dt);updHUDhp()}
  // enemies
  for(const e of [...enemies])updEnemy(e,dt);
  for(const e of enemies)if(e.rep<=0&&e.goal&&e.state==='patrol')e.rep=1;
  const alive=enemies.length,want=Math.min(G.L.max+Math.floor(G.kills/20),G.L.max+2);
  G.spT=(G.spT||0)-dt;if(G.spT<=0&&alive<want&&G.kills+alive<G.targetKills+4){spawnEnemy();G.spT=G.L.rate*rr(.6,1.2)}
  updProjs(dt);updPickups(dt);updCorpses(dt);
  P.shake=Math.max(0,P.shake-dt*4);FX.uniforms.ab.value=Math.max(0,FX.uniforms.ab.value-dt*6);
  if(P.hp<35)FX.uniforms.hurt.value=lerp(FX.uniforms.hurt.value,1-P.hp/35,dt*5);else FX.uniforms.hurt.value=lerp(FX.uniforms.hurt.value,0,dt*5);
}
let hpT=0;function updHUDhp(){hpT-=1;if(hpT<=0){hpT=6;$('hpn').textContent=fmt(P.hp);$('hpf').style.width=P.hp+'%';$('hpf').style.background=P.hp<30?'var(--ac2)':P.hp<60?'var(--ac)':'var(--ok)'}}

function updateCamera(dt){
  const id=G.cur,wd=WDEF[id];
  const eyeNow=P.eye*(1-P.crouch*.38)-(P.landDip||0)-(P.slide>0?.1:0);
  const bobA=P.ground?clamp(Math.hypot(P.vx,P.vz)/6,0,1.2):0,bx=Math.sin(GV.bob)*.025*bobA*(1-G.adsT*.7),by=Math.abs(Math.cos(GV.bob))*.03*bobA*(1-G.adsT*.7);
  const sh=P.shake*.012;
  camera.position.set(P.x,P.y+eyeNow+by,P.z);
  camera.rotation.set(P.pitch+rr(-sh,sh)+Math.sin(GV.bob*.5)*.002*bobA,P.yaw+P.ry+rr(-sh,sh),(P.slide>0?.05:0)-(G.kb.KeyD?1:0)*.008+(G.kb.KeyA?1:0)*.008+rr(-sh,sh)*.5);
  const pf=camera.aspect<1.2?clamp(1+(1.2-camera.aspect)*.55,1,1.4):1,baseFov=(78+P.sprint*7)*pf,zoom=lerp(1,wd.zoom,G.adsT);
  const fov=baseFov/zoom+GV.kick*.8;camera.fov=lerp(camera.fov,fov,.4);camera.updateProjectionMatrix();
  const ax=Math.min(1,camera.aspect/1.5);gunCam.fov=lerp(62+(1-ax)*22,id==='sniper'?20:48,G.adsT);gunCam.updateProjectionMatrix();
  sun.position.copy(camera.position).addScaledVector(sun.userData.dir,90);sun.target.position.copy(camera.position);sun.target.updateMatrixWorld();
  // gun transform
  GV.kick=Math.max(0,GV.kick-dt*9);GV.flash=Math.max(0,GV.flash-dt*14);GV.pump=Math.max(0,GV.pump-dt*3);GV.draw=Math.max(0,GV.draw-dt*3.2);
  const a=G.adsT,mdl=models[id],ud=mdl.userData;
  GV.swayX=lerp(GV.swayX,clamp(look.dx*0,0,0),.1);
  const rel=G.relT>0?Math.sin(GV.rel*Math.PI):0;
  const sp=Math.hypot(P.vx,P.vz),sprintK=P.sprint;
  gunRoot.scale.setScalar(.68);const hipPos=new V3(.17,-.15,-.4),adsPos=id==='sniper'?new V3(0,-.095,-.5):new V3(0,-.075+(id==='shotgun'||id==='pistol'?-.012:0),-.38);
  const pos=hipPos.clone().lerp(adsPos,a);
  pos.x=pos.x*ax+.07*(1-ax)*(1-a);gunRoot.scale.setScalar(.68*(.6+.4*ax));pos.x+=bx*(1-a)*1.5+(-.08*sprintK);pos.y+=-by*(1-a)*1.2-.12*rel-.4*GV.draw-.05*sprintK;pos.z+=GV.kick*.05+.08*rel;
  gunRoot.position.copy(pos);
  gunRoot.rotation.set(GV.kick*.05-rel*.5+sprintK*.15,sprintK*.5-bx*.3,-rel*.3+bx*.4+sprintK*.2);
  if(ud.slide)ud.slide.position.z=-.03+GV.kick*.035*(GV.flash>.3?1:0);if(ud.pump)ud.pump.position.z=-.38+Math.sin(GV.pump*Math.PI)*.12*(id==='shotgun'&&GV.pump>.01?1:0);
  if(ud.mag)ud.mag.position.y=(id==='smg'?-.09:-.1)-rel*.1;
  if(ud.bolt)ud.bolt.position.z=.1+Math.sin(GV.pump*Math.PI)*.08;
  mdl.visible=!(id==='sniper'&&a>.75);
  gunRoot.updateMatrixWorld(true);
  flashSpr.material.opacity=GV.flash;muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*(GV.exp>0?3000:3500));GV.exp=Math.max(0,(GV.exp||0)-dt);
  $('scope').style.opacity=id==='sniper'&&a>.8?1:0;$('xh').style.opacity=a>.6?0:1;
  const sprd=(stat(id,'spr')+G.spread*.5)*(innerHeight/2)/Math.tan(camera.fov*Math.PI/360)*(1+Math.min(1,sp/6))*(1-a*.6);const xi=$('xh').children;
  xi[0].style.transform=`translateY(${-6-sprd}px)`;xi[1].style.transform=`translateY(${6+sprd}px)`;xi[2].style.transform=`translateX(${-6-sprd}px) rotate(90deg)`;xi[3].style.transform=`translateX(${6+sprd}px) rotate(90deg)`;
}

// ================= flow / menus =================
function startLevel(n){
  G.level=n;G.kills=0;G.cr=0;G.tot={shots:0,hits:0,hs:0,k:0};buildLevel(n);
  Object.assign(P,{x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,crouch:0,slide:0,rp:0,ry:0,shake:0,ground:true});
  for(const id of WORDER){ammo[id]=stat(id,'mag');reserve[id]=id==='pistol'?Infinity:Math.round(WDEF[id].res*(1+.18*upOf(id)[1]))}
  G.relT=0;G.spT=1.5;G.adsT=0;if(!SAVE.own.includes(G.cur))G.cur='pistol';swapTo(G.cur,true);
  $('wl').innerHTML=WORDER.map((id,i)=>`<div class="ws" data-i="${i}"><b>${i+1}</b>${WDEF[id].n.split(' ')[0]}</div>`).join('');
  [...$('wl').children].forEach((el,i)=>el.onpointerdown=e=>{e.stopPropagation();swapTo(WORDER[i])});
  G.mode='play';$('ov').classList.add('hide');$('hud').classList.remove('hide');if(touch)$('tc').classList.remove('hide');
  updHUD();toast(`LEVEL ${n}`,G.L.name+' — '+G.L.sub);lock();
  for(let i=0;i<3;i++)spawnEnemy();
}
function lock(){if(!touch)try{const p=canvas.requestPointerLock?.();p&&p.catch&&p.catch(()=>{})}catch(e){}}
function pause(){if(G.mode!=='play')return;G.mode='pause';showMenu('pause')}
function showMenu(kind){
  const ov=$('ov'),card=$('card');ov.classList.remove('hide');$('hud').classList.toggle('hide',kind==='main');if(kind==='main'||kind==='shop')$('tc').classList.add('hide');
  const cr=SAVE.credits;
  const helpPC=`<div class="help"><div><b>WASD</b> move</div><div><b>MOUSE</b> aim</div><div><b>L-CLICK</b> fire</div><div><b>R-CLICK</b> aim down sights</div><div><b>SHIFT</b> sprint</div><div><b>C</b> crouch / slide</div><div><b>SPACE</b> jump</div><div><b>R</b> reload</div><div><b>1-5 / WHEEL</b> weapons</div><div><b>ESC</b> pause</div></div>`;
  const helpT=`<div class="help"><div><b>LEFT STICK</b> move (push far to sprint)</div><div><b>DRAG RIGHT</b> aim</div><div><b>FIRE / AIM</b> buttons</div><div><b>DUCK / JUMP</b> buttons</div></div>`;
  if(kind==='main'){
    card.innerHTML=`<div class="logo">SUPERSHOT</div><div class="sub">TACTICAL ARENA SHOOTER</div>
    <div class="stats"><div><b>${SAVE.level}</b>LEVEL</div><div><b>${cr}</b>CREDITS</div><div><b>${SAVE.own.length}/5</b>WEAPONS</div></div>
    <button class="btn" id="b1">${SAVE.level>1?'CONTINUE · LEVEL '+SAVE.level:'DEPLOY'}</button>
    <button class="btn g" id="b2">ARMORY</button>${SAVE.level>1?'<button class="btn g" id="b3">NEW GAME</button>':''}
    ${touch?helpT:helpPC}`;
    $('b1').onclick=()=>{ac();startLevel(SAVE.level)};$('b2').onclick=()=>showMenu('shop');if($('b3'))$('b3').onclick=()=>{SAVE={credits:200,own:['pistol'],up:{},level:1,best:0};G.cur='pistol';save();showMenu('main')};
  }else if(kind==='pause'){
    card.innerHTML=`<h2>PAUSED</h2><div class="sub">LEVEL ${G.level} · ${G.kills}/${G.targetKills}</div><button class="btn" id="b1">RESUME</button><button class="btn g" id="b4">QUIT TO MENU</button>${touch?'':helpPC}`;
    $('b1').onclick=resume;$('b4').onclick=()=>{G.mode='menu';showMenu('main')};
  }else if(kind==='dead'){
    const acc=G.tot.shots?Math.round(G.tot.hits/G.tot.shots*100):0;
    card.innerHTML=`<h2 style="color:var(--ac2)">YOU DIED</h2><div class="sub">LEVEL ${G.level} · ${G.L.name}</div><div class="stats"><div><b>${G.kills}</b>KILLS</div><div><b>${acc}%</b>ACCURACY</div><div><b>${G.tot.hs}</b>HEADSHOTS</div></div>
    <div class="sub" style="margin:0">+${G.cr} CREDITS BANKED</div><button class="btn" id="b1">RETRY</button><button class="btn g" id="b2">ARMORY</button><button class="btn g" id="b4">MENU</button>`;
    SAVE.credits+=G.cr;G.cr=0;save();
    $('b1').onclick=()=>startLevel(G.level);$('b2').onclick=()=>showMenu('shop');$('b4').onclick=()=>{G.mode='menu';showMenu('main')};
  }else if(kind==='clear'){
    const acc=G.tot.shots?Math.round(G.tot.hits/G.tot.shots*100):0;
    card.innerHTML=`<h2>LEVEL ${G.level} CLEAR</h2><div class="sub">${G.L.name}</div><div class="stats"><div><b>${G.kills}</b>KILLS</div><div><b>${acc}%</b>ACCURACY</div><div><b>${G.tot.hs}</b>HEADSHOTS</div><div><b>${SAVE.credits}</b>CREDITS</div></div>
    <button class="btn" id="b1">NEXT · LEVEL ${G.level+1}</button><button class="btn g" id="b2">ARMORY</button><button class="btn g" id="b4">MENU</button>`;
    $('b1').onclick=()=>startLevel(G.level+1);$('b2').onclick=()=>showMenu('shop');$('b4').onclick=()=>{G.mode='menu';showMenu('main')};
  }else if(kind==='shop'){shop()}
}
let shopSel='pistol';
function shop(){
  const card=$('card');
  const owned=SAVE.own.includes(shopSel),w=WDEF[shopSel],u=upOf(shopSel);
  card.innerHTML=`<h2>ARMORY</h2><div class="cred">${SAVE.credits} CR</div><div class="shop"><div class="gl">${WORDER.map(id=>`<div class="gc ${id===shopSel?'sel':''}" data-id="${id}"><div><div class="n">${WDEF[id].n}</div><div class="s">${SAVE.own.includes(id)?'Lv '+upOf(id).reduce((a,b)=>a+b,0)+' upgrades':WDEF[id].price+' CR'}</div></div><div class="tag ${SAVE.own.includes(id)?'':'p'}">${SAVE.own.includes(id)?(G.cur===id?'EQUIPPED':'OWNED'):'LOCKED'}</div></div>`).join('')}</div>
  <div><div class="wd">${w.desc}</div>
  <div class="stats" style="margin:6px 0 10px;justify-content:flex-start"><div><b>${Math.round(stat(shopSel,'dmg'))}</b>DMG</div><div><b>${stat(shopSel,'mag')}</b>MAG</div><div><b>${Math.round(stat(shopSel,'rpm'))}</b>RPM</div><div><b>${stat(shopSel,'rel').toFixed(1)}s</b>RELOAD</div></div>
  ${owned?UPG.map(([k,n,d],i)=>{const lv=u[i],max=lv>=UMAX,cost=upCost(shopSel,lv);return `<div class="up"><div><b>${n}</b><div style="font-size:12px;color:var(--mut)">${d}</div></div><div class="pips">${Array.from({length:UMAX},(_,j)=>`<i class="${j<lv?'on':''}"></i>`).join('')}</div><button class="btn" data-up="${i}" ${max||SAVE.credits<cost?'disabled':''}>${max?'MAX':cost+' CR'}</button></div>`}).join('')+`<div style="margin-top:12px"><button class="btn g" data-eq="1" ${G.cur===shopSel?'disabled':''}>EQUIP</button></div>`
  :`<button class="btn" data-buy="1" ${SAVE.credits<w.price?'disabled':''}>UNLOCK · ${w.price} CR</button>`}</div></div>
  <div style="margin-top:14px"><button class="btn g" id="bb">BACK</button></div>`;
  card.querySelectorAll('.gc').forEach(el=>el.onclick=()=>{shopSel=el.dataset.id;shop()});
  card.querySelectorAll('[data-up]').forEach(el=>el.onclick=()=>{const i=+el.dataset.up,lv=u[i],cost=upCost(shopSel,lv);if(SAVE.credits>=cost&&lv<UMAX){SAVE.credits-=cost;u[i]++;save();click(.3,1400);shop()}});
  const bu=card.querySelector('[data-buy]');if(bu)bu.onclick=()=>{if(SAVE.credits>=w.price){SAVE.credits-=w.price;SAVE.own.push(shopSel);G.cur=shopSel;save();click(.3,900);shop()}};
  const eq=card.querySelector('[data-eq]');if(eq)eq.onclick=()=>{G.cur=shopSel;shop()};
  $('bb').onclick=()=>{if(G.mode==='pause'||G.mode==='play')showMenu('pause');else showMenu(G.mode==='clear'?'clear':(G.mode==='dead'?'dead':'main'))};
}
function resume(){if(G.mode!=='pause')return;
  // apply upgrades to current weapon mid-level
  for(const id of WORDER)if(SAVE.own.includes(id)){ammo[id]=Math.min(ammo[id]??0,stat(id,'mag'));if(reserve[id]===undefined)reserve[id]=WDEF[id].res}
  swapTo(G.cur,true);G.mode='play';$('ov').classList.add('hide');$('hud').classList.remove('hide');if(touch)$('tc').classList.remove('hide');lock();updHUD()}

// ================= input =================
addEventListener('keydown',e=>{G.kb[e.code]=true;if(G.mode!=='play')return;
  if(e.code==='KeyR')reload();if(/^Digit[1-5]$/.test(e.code))swapTo(WORDER[+e.code[5]-1]);if(e.code==='KeyQ')swapTo(G.last);if(e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>G.kb[e.code]=false);
addEventListener('wheel',e=>{if(G.mode==='play')cycle(e.deltaY>0?1:-1)},{passive:true});
addEventListener('mousedown',e=>{if(!document.pointerLockElement||G.mode!=='play')return;if(e.button===0){G.fireHeld=true}if(e.button===2)G.adsHeld=true});
addEventListener('mouseup',e=>{if(e.button===0)G.fireHeld=false;if(e.button===2)G.adsHeld=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(document.pointerLockElement){const k=.0022*(camera.fov/78);look.dx+=e.movementX*k;look.dy+=e.movementY*k}});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!touch&&G.mode==='play'&&!NP){G.fireHeld=G.adsHeld=false;pause()}});
const NP=location.search.includes('np');
addEventListener('blur',()=>{if(G.mode==='play'&&!touch&&!NP)pause()});
if(touch){
  let jid=null,jc={x:0,y:0},lid=null,lp={x:0,y:0};const joy=$('joy'),knob=$('knob');
  const jm=e=>{if(e.pointerId!==jid)return;let dx=(e.clientX-jc.x)/52,dy=(e.clientY-jc.y)/52;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}mv.x=dx;mv.z=dy;knob.style.left=dx*38+'px';knob.style.top=dy*38+'px'};
  joy.addEventListener('pointerdown',e=>{jid=e.pointerId;const r=joy.getBoundingClientRect();jc={x:r.left+r.width/2,y:r.top+r.height/2};joy.setPointerCapture(e.pointerId);jm(e)});joy.addEventListener('pointermove',jm);
  const jup=e=>{if(e.pointerId===jid){jid=null;mv.x=mv.z=0;knob.style.left=knob.style.top='0'}};joy.addEventListener('pointerup',jup);joy.addEventListener('pointercancel',jup);
  addEventListener('touchstart',e=>{for(const t of e.changedTouches){if(t.target.closest('.b,.ws,#ov'))continue;if(t.clientX>innerWidth*.3&&lid===null){lid=t.identifier;lp={x:t.clientX,y:t.clientY}}}},{passive:false});
  addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===lid){const k=.0048*(camera.fov/78);look.dx+=(t.clientX-lp.x)*k;look.dy+=(t.clientY-lp.y)*k;lp={x:t.clientX,y:t.clientY}}if(G.mode==='play')e.preventDefault()},{passive:false});
  const te=e=>{for(const t of e.changedTouches)if(t.identifier===lid)lid=null};addEventListener('touchend',te);addEventListener('touchcancel',te);
  const hold=(id,on,off)=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();on()});['pointerup','pointercancel','pointerleave'].forEach(n=>el.addEventListener(n,off))};
  hold('fire',()=>G.fireHeld=true,()=>G.fireHeld=false);hold('ads',()=>G.adsHeld=!G.adsHeld,()=>{});
  hold('rel',reload,()=>{});hold('jmp',()=>G.jumpT=true,()=>{});hold('crh',()=>G.crouchT=!G.crouchT,()=>{});hold('nxt',()=>cycle(1),()=>{});hold('pz',pause,()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&!NP)pause()});

// ================= loop =================
let last=performance.now();
setModel('pistol');
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.033,(now-last)/1000);last=now;
  FX.uniforms.time.value=(now/1000)%100;
  if(G.mode==='play'){update(dt);updateCamera(dt);drawRadar()}
  else if(G.mode==='menu'||G.mode==='pause'||G.mode==='clear'||G.mode==='dead'){ // idle camera orbit behind menu
    G.t+=dt;if(G.mode==='menu'){const a=G.t*.12;camera.position.set(Math.cos(a)*20,7,Math.sin(a)*20);camera.lookAt(0,1.5,0);camera.fov=70;camera.updateProjectionMatrix();gunRoot.visible=false;sun.position.copy(camera.position).addScaledVector(sun.userData.dir,90);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld();
}
    updCorpses(dt)}
  gunRoot.visible=G.mode!=='menu';
  updSprites(dt);updCasings(dt);updTracers(dt);
  composer.render();
}
// boot
buildLevel(1);G.mode='menu';
showMenu('main');requestAnimationFrame(frame);
window.__G={update,updateCamera,updProjs,gunRoot,gunCam,gunScene,models,GV,G,P,enemies,obs,SAVE,startLevel,fireWeapon,swapTo,levelClear,scene,camera,renderer};
