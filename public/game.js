import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {WDEF,WORDER,SLOTS,ATT,options,defAtt,computeStats,ratings,M as GM,buildGun,GRIPS,loadGunModels} from './weapons.js';
await loadGunModels();await loadCharModels();
import {buildEnemyModel,ik,poseEnemy,deadPose,buildPlayerBody,setBodyVisible,disposeBody} from './enemy-model.js';
import {loadCharModels,makeArm} from './charmesh.js';

const $=id=>document.getElementById(id);
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
if(touch)document.body.classList.add('touch');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rr=(a,b)=>a+Math.random()*(b-a);
const V3=THREE.Vector3;
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ================= renderer =================
const canvas=$('c');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}
catch(e){try{renderer=new THREE.WebGLRenderer({canvas,antialias:false})}catch(e2){throw new Error('WebGL could not start: '+(e2.message||e2))}}
const gl0=renderer.getContext(),dbgI=gl0.getExtension('WEBGL_debug_renderer_info');
const SOFT=/swiftshader|llvmpipe|software|basic render/i.test(dbgI?String(gl0.getParameter(dbgI.UNMASKED_RENDERER_WEBGL)):'');
const HALF=!!(gl0.getExtension('EXT_color_buffer_float')||gl0.getExtension('EXT_color_buffer_half_float'));
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();window.__fatal&&window.__fatal('The graphics context was lost.\nReload the page to continue.')});
renderer.setPixelRatio(SOFT?1:Math.min(devicePixelRatio,touch?1.5:2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),gunScene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(75,1,.05,400),gunCam=new THREE.PerspectiveCamera(60,1,.01,10);
camera.rotation.order='YXZ';scene.add(camera);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:HALF?THREE.HalfFloatType:THREE.UnsignedByteType,samples:(touch||SOFT)?0:4}));
const rp1=new RenderPass(scene,camera),rp2=new RenderPass(gunScene,gunCam);rp2.clear=false;rp2.clearDepth=true;
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.55,.82);bloom.enabled=!touch&&!SOFT;
const FX=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},hurt:{value:0},ab:{value:0},rb:{value:0},mb:{value:new THREE.Vector2()}},
vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform sampler2D tDiffuse;uniform float time,hurt,ab,rb;uniform vec2 mb;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*ab*(.004+r*.014);
vec3 c=vec3(0.);
float wt=0.;for(int i=0;i<5;i++){float t=float(i)/4.-.5;float w=1.-abs(t)*1.4;c+=w*texture2D(tDiffuse,vUv+mb*t-d*rb*t).rgb;wt+=w;}
c/=wt;
if(ab>.01){c.r=texture2D(tDiffuse,vUv+o).r;c.b=texture2D(tDiffuse,vUv-o).b;}
float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.84);c*=mix(vec3(.93,1.0,1.06),vec3(1.08,1.02,.9),smoothstep(.0,.9,l));
c=(c-.5*.0)*1.04;
c*=1.-smoothstep(.1,.62,r)*.62;c+=(h(vUv*vec2(1100.,700.))-.5)*.045*(1.-l*.6);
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
function nmap(src,S,rx,ry){const s=src.width,c=document.createElement('canvas');c.width=c.height=s;const d=src.getContext('2d').getImageData(0,0,s,s).data,o=new ImageData(s,s),od=o.data;
  const H=(x,y)=>d[(((y+s)%s)*s+((x+s)%s))*4];
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const dx=(H(x+1,y)-H(x-1,y))/255*S,dy=(H(x,y+1)-H(x,y-1))/255*S,l=Math.hypot(dx,dy,1),i=(y*s+x)*4;od[i]=(-dx/l*.5+.5)*255;od[i+1]=(dy/l*.5+.5)*255;od[i+2]=(.5/l+.5)*255;od[i+3]=255}
  c.getContext('2d').putImageData(o,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}
function texSet(kind){
  if(TEX[kind])return TEX[kind];let map,bump,norm;
  const mk=(f,rx,ry)=>{map=ctex(512,(g,s)=>f(g,s,false),rx,ry);bump=ctex(512,(g,s)=>f(g,s,true),rx,ry,false);norm=nmap(bump.image,3.2,rx,ry)};
  if(kind==='concrete')mk((g,s,b)=>{g.fillStyle=b?'#888':'#b8b8b4';g.fillRect(0,0,s,s);speckle(g,s,9000,.35);if(!b)stains(g,s,14,'rgba(40,38,34,.35)');g.strokeStyle=b?'#222':'rgba(30,30,30,.7)';g.lineWidth=3;g.strokeRect(1,1,s-2,s-2);g.lineWidth=1;for(let i=0;i<6;i++){g.beginPath();let x=Math.random()*s,y=Math.random()*s;g.moveTo(x,y);for(let k=0;k<8;k++){x+=rr(-30,30);y+=rr(-30,30);g.lineTo(x,y)}g.stroke()}},12,12);
  else if(kind==='asphalt')mk((g,s,b)=>{g.fillStyle=b?'#777':'#56595f';g.fillRect(0,0,s,s);speckle(g,s,22000,.5);if(!b){stains(g,s,12,'rgba(0,0,0,.4)');g.fillStyle='rgba(230,200,60,.8)';g.fillRect(s/2-6,0,12,s*.45)}},14,14);
  else if(kind==='tile')mk((g,s,b)=>{g.fillStyle=b?'#999':'#4a5058';g.fillRect(0,0,s,s);const n=4,t=s/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=rr(60,95)|0;g.fillStyle=b?`rgb(${v+80},${v+80},${v+80})`:`rgb(${v},${v+6},${v+14})`;g.fillRect(i*t+3,j*t+3,t-6,t-6)}speckle(g,s,6000,.25);if(!b)stains(g,s,10,'rgba(0,0,0,.35)')},14,14);
  else if(kind==='sand')mk((g,s,b)=>{g.fillStyle=b?'#8a8a8a':'#c9ab78';g.fillRect(0,0,s,s);for(let i=0;i<260;i++){g.strokeStyle=b?`rgba(${rr(60,200)|0},0,0,.2)`:`rgba(${rr(150,230)|0},${rr(120,190)|0},${rr(70,130)|0},.15)`;g.lineWidth=rr(1,4);g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.bezierCurveTo(s*.3,y+rr(-15,15),s*.6,y+rr(-15,15),s,y+rr(-10,10));g.stroke()}speckle(g,s,9000,.4)},10,10);
  else if(kind==='grid')mk((g,s,b)=>{g.fillStyle=b?'#555':'#07070d';g.fillRect(0,0,s,s);g.strokeStyle=b?'#aaa':'#ff2fd0';g.lineWidth=b?6:3;g.strokeRect(2,2,s-4,s-4);g.strokeStyle=b?'#777':'#2fd0ff';g.lineWidth=2;g.beginPath();g.moveTo(s/2,0);g.lineTo(s/2,s);g.moveTo(0,s/2);g.lineTo(s,s/2);g.stroke();speckle(g,s,5000,.2,0,90)},14,14);
  else if(kind==='crate')mk((g,s,b)=>{g.fillStyle=b?'#777':'#8a6a45';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=64){g.fillStyle=b?`rgb(${rr(100,160)|0},0,0)`:`rgb(${rr(120,150)|0},${rr(90,115)|0},${rr(55,75)|0})`;g.fillRect(0,y+2,s,60)}for(let i=0;i<500;i++){g.strokeStyle=`rgba(40,25,10,${Math.random()*.25})`;g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.lineTo(s,y+rr(-3,3));g.stroke()}g.strokeStyle=b?'#000':'#3d2a15';g.lineWidth=14;g.strokeRect(7,7,s-14,s-14);g.beginPath();g.moveTo(10,10);g.lineTo(s-10,s-10);g.moveTo(s-10,10);g.lineTo(10,s-10);g.stroke();g.fillStyle=b?'#fff':'#2a2a2a';for(const [x,y] of [[22,22],[s-22,22],[22,s-22],[s-22,s-22]]){g.beginPath();g.arc(x,y,5,0,7);g.fill()}},1,1);
  else if(kind==='container')mk((g,s,b)=>{g.fillStyle=b?'#888':'#fff';g.fillRect(0,0,s,s);for(let x=0;x<s;x+=26){g.fillStyle=b?(x%52?'#444':'#ccc'):'rgba(0,0,0,.28)';g.fillRect(x,0,12,s)}if(!b){speckle(g,s,6000,.3,0,120);stains(g,s,10,'rgba(90,40,10,.4)');g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,s-30,s,30);g.fillRect(0,0,s,22)}},3,1);
  else if(kind==='brick')mk((g,s,b)=>{g.fillStyle=b?'#222':'#2a2220';g.fillRect(0,0,s,s);const bh=32,bw=64;for(let y=0;y<s;y+=bh)for(let x=-(y/bh%2)*bw/2;x<s;x+=bw){const v=rr(0,1);g.fillStyle=b?`rgb(${160+v*60|0},${160+v*60|0},${160+v*60|0})`:`rgb(${130+v*50|0},${60+v*30|0},${45+v*20|0})`;g.fillRect(x+2,y+2,bw-4,bh-4)}speckle(g,s,6000,.3);if(!b)stains(g,s,12,'rgba(0,0,0,.35)')},8,2);
  else if(kind==='wall')mk((g,s,b)=>{g.fillStyle=b?'#777':'#7d838c';g.fillRect(0,0,s,s);const p=s/4;for(let i=0;i<4;i++){g.fillStyle=b?'#aaa':`rgb(${rr(110,135)|0},${rr(116,140)|0},${rr(124,148)|0})`;g.fillRect(i*p+3,3,p-6,s-6)}speckle(g,s,9000,.3);if(!b){stains(g,s,12,'rgba(20,18,14,.45)');g.fillStyle='rgba(255,176,32,.9)';for(let x=0;x<s;x+=64){g.save();g.translate(x,s-40);g.rotate(-.5);g.fillRect(0,0,26,40);g.restore()}}},10,1);
  else if(kind==='metal')mk((g,s,b)=>{g.fillStyle=b?'#888':'#777c82';g.fillRect(0,0,s,s);speckle(g,s,9000,.4);g.strokeStyle=b?'#000':'#222';g.lineWidth=4;for(let i=1;i<3;i++){g.beginPath();g.moveTo(i*s/3,0);g.lineTo(i*s/3,s);g.stroke()}g.fillStyle=b?'#fff':'#444';for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.beginPath();g.arc(i*s/8+s/16,j*s/8+s/16,3,0,7);g.fill()}for(let i=0;i<700;i++){g.fillStyle=b?`rgba(255,255,255,${Math.random()*.18})`:`rgba(255,255,255,${Math.random()*.07})`;g.fillRect(Math.random()*s*.4,Math.random()*s,s*rr(.3,.9),1)}},1,1);
  TEX[kind]={map,bump,norm};return TEX[kind];
}
const MC={},TC={};
function pbr(kind,tint,rough=.85,metal=0,bs=.6,rep){
  const key=[kind,tint,rough,metal,bs,rep].join('|');if(MC[key])return MC[key];
  const t=texSet(kind);let m=t.map,n=t.norm;
  if(rep){const k=kind+rep;if(!TC[k]){const a=m.clone(),c=n.clone();a.repeat.set(...rep);c.repeat.set(...rep);a.needsUpdate=c.needsUpdate=true;TC[k]=[a,c]}[m,n]=TC[k]}
  return MC[key]=new THREE.MeshStandardMaterial({map:m,normalMap:n,normalScale:new THREE.Vector2(bs*1.5,bs*1.5),color:tint,roughness:rough,metalness:metal});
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
const hitTick=()=>sfx({f:1500,fd:.6,d:.035,n:0,v:.13,type:'square'});
const headDing=()=>{sfx({f:2400,fd:.98,d:.4,n:0,v:.2,type:'sine'});sfx({f:3600,fd:.98,d:.3,n:0,v:.1,type:'sine',delay:.02});sfx({f:900,fd:.5,d:.08,n:.4,lp:3000,v:.12,type:'triangle'})};
const crack=(pan,v)=>{sfx({f:0,d:.14,n:.9,lp:9000,hp:3500,v,pan});sfx({f:2200,fd:.3,d:.16,n:0,v:v*.4,type:'sawtooth',pan})};
function resumeAudio(){try{ac();if(AC&&AC.state==='suspended')AC.resume()}catch(e){}}
function music(){if(music.on||!ac())return;music.on=1;let st=0;const bass=[55,55,65.41,49,55,55,73.42,65.41];
  setInterval(()=>{try{if(!AC||G.mode!=='play'||document.hidden)return;
    const eng=enemies.filter(e=>e.state==='engage'||e.state==='cover'||e.state==='flank').length,I=clamp(eng/5,0,1)*.7+(G.slowT>0?.2:0)+clamp(((G.combo&&G.combo.n)||0)/6,0,.3),f=bass[(st>>1)%8];
    if(st%2===0)sfx({f,fd:.97,d:.5,n:0,v:.05+I*.08,type:'triangle'});
    if(I>.25&&st%4===0)sfx({f:95,fd:.3,d:.14,n:0,v:.09*I+.03,type:'sine'});
    if(I>.5&&st%2===1)sfx({f:0,d:.03,n:.5,lp:9000,hp:6500,v:.05*I});
    if(st%16===0)sfx({f:f*8,fd:.99,d:1.8,n:0,v:.014+I*.02,type:'sine'});
    st++}catch(e){}},260)}

// ================= weapons / save =================
let SAVE={credits:300,own:['m9'],load:['m9'],att:{},attOwn:{},level:1,best:0};
try{const s=JSON.parse(localStorage.getItem('supershot4'));if(s&&s.own)SAVE=s}catch(e){}
SAVE.gad=SAVE.gad||{frag:2,flash:2};SAVE.stars=SAVE.stars||{};
const save=()=>{try{localStorage.setItem('supershot4',JSON.stringify(SAVE))}catch(e){}};
const attOf=id=>SAVE.att[id]||(SAVE.att[id]=defAtt(id));
const ST={};const recalc=id=>{ST[id]=computeStats(id,attOf(id))};WORDER.forEach(recalc);
const loadout=()=>{const l=SAVE.load.filter(id=>SAVE.own.includes(id));return l.length?l:['m9']};

// ================= game state =================
const LEVELS=[
 {name:'WAREHOUSE YARD',sub:'Dusk sweep',obj:'elim',sky:[0x10183a,0xff6b4a],sun:[0xff9a62,2.1,[-40,13,30]],fog:[0x40284a,.016],floor:'asphalt',ft:0xcfd2e0,wt:0x7d84a2,ex:1.05,max:6,rate:2.6,hp:1,acc:1,mix:{grunt:1},lamps:4,seed:11,dens:34,wall:'wall',fx:'rain',wet:.8,nests:0,ac:[0x2de2ff,0xff3d8b],signs:5},
 {name:'HARBOR LOCKDOWN',sub:'Take down the warlord',obj:'hvt',night:1,sky:[0x040813,0x1b3a6e],sun:[0x93b4ff,1.3,[-30,40,-20]],fog:[0x0b1830,.02],floor:'asphalt',ft:0xbfc6dc,wt:0x6f7b99,ex:1.25,max:7,rate:2.4,hp:1.1,acc:1,mix:{grunt:3,rusher:2,shield:1},lamps:5,seed:23,dens:36,wall:'brick',fx:'rain',wet:1,nests:1,ac:[0xffb23d,0x2de2ff],signs:6},
 {name:'NIGHT FACILITY',sub:'Hack the mainframe',obj:'hack',night:1,sky:[0x02050d,0x132240],sun:[0x7a9aff,.9,[10,40,-10]],fog:[0x0a1424,.022],floor:'tile',ft:0xc8ccd2,wt:0x8d96a2,ex:1.35,max:8,rate:2.2,hp:1.15,acc:1.0,mix:{grunt:3,rusher:2,marksman:1,shield:1},lamps:5,seed:37,dens:38,wall:'wall',fx:'dust',wet:.5,nests:2,ac:[0x2de2ff,0x46e08a],signs:4},
 {name:'SKYLINE ROOFTOP',sub:'Hold the helipad',obj:'hold',hold:75,sky:[0x1b0a3a,0xff4f8a],sun:[0xff7ab0,1.6,[-20,16,40]],fog:[0x3a1440,.015],floor:'concrete',ft:0xb8b4c8,wt:0x8a7aa8,ex:1.0,max:8,rate:1.9,hp:1.2,acc:1.05,mix:{grunt:3,rusher:2,marksman:2,heavy:1,shield:1},lamps:4,seed:51,dens:32,wall:'wall',fx:'ember',wet:.3,nests:2,heli:1,roof:1,ac:[0xff3d8b,0xffb23d],signs:3},
 {name:'NEON ARENA',sub:'Final trial',obj:'elim',night:1,sky:[0x04000b,0x2b0a45],sun:[0xff3fcc,.7,[-20,30,20]],fog:[0x14052a,.02],floor:'grid',ft:0xffffff,wt:0x7a6aa0,ex:1.5,max:9,rate:1.8,hp:1.3,acc:1.1,mix:{grunt:3,rusher:3,marksman:2,heavy:2,shield:2},lamps:6,seed:77,dens:34,wall:'metal',neon:true,fx:'dust',wet:1,nests:3,ac:[0xff2fd0,0x2fd0ff],signs:6}
];
const AR=44; // half arena
const P={x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,eye:1.7,crouch:0,ground:true,lastHit:-9,slide:0,hitR:.38,sprint:0,rp:0,ry:0,shake:0,fovK:0,coyote:0,step:0,ldx:0,ldy:0};
const G={mode:'menu',level:1,L:LEVELS[0],kills:0,t:0,run:null,kb:{},fireHeld:false,ads:false,adsT:0,cur:'m9',last:'m9',relT:0,fireT:0,spread:0,tot:{shots:0,hits:0,hs:0,k:0},cr:0,targetKills:10,pumpT:0,shotsF:0,obj:'elim',hack:0,holdT:0,holdMax:1,runT:0,style:0,combo:{n:0,t:-9},slowT:0,ts:1,gadT:0,hudT:0};
let ammo={},reserve={};
const nests=[],flick=[],nades=[];let rim,rainL,dustP;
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
  if(opt.kind)detail(opt.kind,x,z,w,d,h,opt.y||0);if(!opt.y&&h<6&&!opt.nocol)cshadow(x,z,w,d);
  if(!opt.nocol){obs.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h:h+(opt.y||0),mesh:m});obsMeshes.push(m)}return m;
}
const darkM=new THREE.MeshStandardMaterial({color:0x2a2d32,metalness:.7,roughness:.5}),woodDark=new THREE.MeshStandardMaterial({color:0x4b351f,roughness:.9}),capM=new THREE.MeshStandardMaterial({color:0x8d8d88,roughness:.9}),rubM=new THREE.MeshStandardMaterial({color:0x111214,roughness:.95});
const hazTex=ctex(128,(g,s)=>{g.fillStyle='#d8b020';g.fillRect(0,0,s,s);g.fillStyle='#16140c';for(let i=-s;i<s*2;i+=32){g.beginPath();g.moveTo(i,s);g.lineTo(i+16,s);g.lineTo(i+s+16,0);g.lineTo(i+s,0);g.fill()}speckle(g,s,1500,.3)});
const shTex=ctex(64,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,s*.12,s/2,s/2,s/2);r.addColorStop(0,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const shMat=new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,opacity:.85,polygonOffset:true,polygonOffsetFactor:-2});
function cshadow(x,z,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w+1.4,d+1.4),shMat);m.rotation.x=-Math.PI/2;m.position.set(x,.02,z);levelGroup.add(m)}
const gb=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=true;levelGroup.add(b);return b};
function detail(kind,x,z,w,d,h,y){
  if(kind==='cont'){const lx=w>d,t=.14;
    for(const sx of[-1,1])for(const sz of[-1,1])gb(t,h+.02,t,darkM,x+sx*(w/2-.02),y+h/2,z+sz*(d/2-.02));
    for(const yy of[.04,h-.04])for(const sz of[-1,1]){if(lx)gb(w+.02,.1,.1,darkM,x,y+yy,z+sz*(d/2-.02));else gb(.1,.1,d+.02,darkM,x+sz*(w/2-.02),y+yy,z)}
    for(const e of[-1,1]){const ex=lx?x+e*(w/2+.015):x,ez=lx?z:z+e*(d/2+.015);gb(lx?.03:w*.9,h*.92,lx?d*.9:.03,darkM,ex,y+h/2,ez).material=new THREE.MeshStandardMaterial({color:0x3a3c40,metalness:.6,roughness:.6});
      for(const o of[-.28,.28]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,h*.86,6),new THREE.MeshStandardMaterial({color:0x8a8d92,metalness:.9,roughness:.4}));r.position.set(lx?ex+e*.03:ex+o*(d>w?1:0)*d,y+h/2,lx?ez+o*d:ez+e*.03);if(!lx)r.position.x=x+o*w;levelGroup.add(r);
        const hd=gb(lx?.05:.12,.1,lx?.12:.05,darkM,r.position.x,y+h*.45,r.position.z)}}}
  else if(kind==='crate'){const t=.1;for(const sx of[-1,1])for(const sz of[-1,1])gb(t,h+.02,t,woodDark,x+sx*(w/2-.01),y+h/2,z+sz*(d/2-.01));
    for(const yy of[.05,h-.05]){gb(w+.02,.1,.1,woodDark,x,y+yy,z+d/2-.01);gb(w+.02,.1,.1,woodDark,x,y+yy,z-d/2+.01);gb(.1,.1,d+.02,woodDark,x+w/2-.01,y+yy,z);gb(.1,.1,d+.02,woodDark,x-w/2+.01,y+yy,z)}}
  else if(kind==='pillar'){const hm=new THREE.MeshStandardMaterial({map:hazTex,roughness:.7});hm.map.wrapS=hm.map.wrapT=THREE.RepeatWrapping;gb(w+.03,1.2,d+.03,hm,x,.6,z);gb(w+.25,.25,d+.25,capM,x,.125,z);gb(w+.2,.22,d+.2,capM,x,h-.11,z)}
  else if(kind==='barrier'){gb(w+.14,.2,d+.14,capM,x,.1,z);gb(w+.04,.08,d+.04,capM,x,h+.04,z);const lx=w>d,n=Math.floor((lx?w:d)/1.4);for(let i=1;i<n;i++){const o=-(lx?w:d)/2+i*(lx?w:d)/n;gb(lx?.04:d+.05,h*.8,lx?d+.05:.04,rubM,lx?x+o:x,h*.5,lx?z:z+o)}}
}
function decorate(L,placed,free){
  // perimeter pilasters, hazard band, wall lamps
  const wm=pbr(L.wall,L.wt,.8,0,.6,[2,2]);
  for(let i=-AR+6;i<=AR-6;i+=11)for(const [a,b,rz] of [[i,-AR+.45,0],[i,AR-.45,0],[-AR+.45,i,1],[AR-.45,i,1]]){gb(rz?.9:1.4,7,rz?1.4:.9,wm,a,3.5,b).receiveShadow=true;gb(rz?1.1:1.6,.3,rz?1.6:1.1,capM,a,7.1,b);
    if(i%22===0||L.neon){const lm=new THREE.Mesh(new THREE.BoxGeometry(rz?.1:.6,.12,rz?.6:.1),new THREE.MeshBasicMaterial({color:L.neon?(i%2?0xff2fd0:0x2fd0ff):L.night?0xffe2a8:0xcccccc}));lm.position.set(a+(rz?(a<0?.5:-.5):0),4.4,b+(rz?0:(b<0?.5:-.5)));levelGroup.add(lm)}}
  const hz=hazTex.clone();hz.needsUpdate=true;hz.repeat.set(AR*2/.8,1);const hmat=new THREE.MeshStandardMaterial({map:hz,roughness:.8});
  for(const [x,z,ry] of [[0,-AR+.02,0],[0,AR-.02,Math.PI],[-AR+.02,0,Math.PI/2],[AR-.02,0,-Math.PI/2]]){const b=new THREE.Mesh(new THREE.PlaneGeometry(AR*2,.5),hmat);b.position.set(x,.3,z);b.rotation.y=ry;levelGroup.add(b)}
  // floor decals
  const lineM=new THREE.MeshStandardMaterial({color:L.floor==='tile'?0xd9c040:0xe6d34a,roughness:.9,transparent:true,opacity:.8,polygonOffset:true,polygonOffsetFactor:-3});
  if(L.floor!=='sand'&&L.floor!=='grid')for(let k=0;k<2;k++)for(let i=-AR+4;i<AR-4;i+=3){const m=new THREE.Mesh(new THREE.PlaneGeometry(k?.18:1.6,k?1.6:.18),lineM);m.rotation.x=-Math.PI/2;m.position.set(k?-12:i,.012,k?i:14);levelGroup.add(m)}
  if(L.floor!=='sand'){const pm=new THREE.MeshStandardMaterial({color:0x1a2029,roughness:.02,metalness:.1,transparent:true,opacity:.5,envMapIntensity:2,polygonOffset:true,polygonOffsetFactor:-4});
    for(let i=0;i<14;i++){const x=(rnd()-.5)*(AR*2-6),z=(rnd()-.5)*(AR*2-6),m=new THREE.Mesh(new THREE.CircleGeometry(.6+rnd()*1.4,18),pm);m.rotation.x=-Math.PI/2;m.scale.y=.5+rnd()*.5;m.rotation.z=rnd()*3;m.position.set(x,.014,z);levelGroup.add(m)}}
  // props: tires, cones, pallets, rocks
  for(let i=0,t=0;i<8&&t<80;t++){const x=(rnd()-.5)*(AR*2-10),z=(rnd()-.5)*(AR*2-10);if(!free(x,z,1.2,1.2))continue;placed.push({x,z,w:1.2,d:1.2});i++;
    if(L.floor==='sand'){const r=.5+rnd()*1.1,m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),new THREE.MeshStandardMaterial({color:0xb09670,roughness:1,flatShading:true}));m.position.set(x,r*.6,z);m.scale.y=.7;m.rotation.set(rnd()*3,rnd()*3,0);m.castShadow=true;levelGroup.add(m);obs.push({x0:x-r*.8,x1:x+r*.8,z0:z-r*.8,z1:z+r*.8,h:r*1.1,mesh:m});obsMeshes.push(m)}
    else{const n=2+(rnd()*2|0);for(let j=0;j<n;j++){const m=new THREE.Mesh(new THREE.TorusGeometry(.36,.17,10,18),rubM);m.rotation.x=Math.PI/2;m.position.set(x+rr(-.04,.04),.17+j*.34,z+rr(-.04,.04));m.castShadow=true;levelGroup.add(m)}
      const m=new THREE.Mesh(new THREE.BoxGeometry(1.05,n*.34,1.05),rubM);m.visible=false;m.position.set(x,n*.17,z);levelGroup.add(m);obs.push({x0:x-.52,x1:x+.52,z0:z-.52,z1:z+.52,h:n*.34,mesh:m});obsMeshes.push(m);cshadow(x,z,1,1)}}
  for(let i=0;i<9;i++){const x=(rnd()-.5)*(AR*2-6),z=(rnd()-.5)*(AR*2-6);if(Math.hypot(x,z)<5)continue;
    if(i<5){const c=new THREE.Mesh(new THREE.ConeGeometry(.17,.55,10),new THREE.MeshStandardMaterial({color:0xff6a1a,roughness:.6}));c.position.set(x,.275,z);c.castShadow=true;levelGroup.add(c);gb(.4,.03,.4,rubM,x,.015,z)}
    else{const pm=new THREE.MeshStandardMaterial({color:0x7a5a38,roughness:.95});for(let j=0;j<5;j++)gb(1.2,.04,.16,pm,x,.15,z-.4+j*.2);for(const o of[-.5,0,.5])gb(.12,.12,1,pm,x+o,.06,z)}}
}
let wetT;
function wetMap(){return wetT||(wetT=ctex(512,(g,s)=>{g.fillStyle='#bcbcbc';g.fillRect(0,0,s,s);speckle(g,s,9000,.4,110,210);for(let i=0;i<26;i++){const x=Math.random()*s,y=Math.random()*s,r=rr(s*.04,s*.17),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(44,44,44,.96)');gr.addColorStop(.65,'rgba(44,44,44,.7)');gr.addColorStop(1,'rgba(44,44,44,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}},4,4,false))}
function buildLevel(n){
  const L=G.L=LEVELS[(n-1)%LEVELS.length];
  if(levelGroup){scene.remove(levelGroup);disposeGroup(levelGroup)}
  for(const e of [...enemies])removeEnemy(e,true);for(const c of corpses)scene.remove(c.root);corpses.length=0;
  for(const p of projs)scene.remove(p.m);projs.length=0;for(const p of pickups)scene.remove(p.m);pickups.length=0;
  decals.forEach(d=>d.position.y=-50);
  obs.length=0;obsMeshes.length=0;barrels.length=0;nests.length=0;flick.length=0;G.term=null;lampLights.forEach(l=>scene.remove(l));lampLights=[];
  levelGroup=new THREE.Group();scene.add(levelGroup);seed=L.seed+n*3;
  // lights
  if(!sun){sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;const s=sun.shadow;s.mapSize.set((touch||SOFT)?1024:2048,(touch||SOFT)?1024:2048);Object.assign(s.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:140});s.bias=-.0004;s.normalBias=.04;scene.add(sun,sun.target);hemi=new THREE.HemisphereLight(0xffffff,0x444444,.6);scene.add(hemi)}
  if(!rim){rim=new THREE.DirectionalLight(0xffffff,.9);scene.add(rim,rim.target)}rim.color.set(L.ac[0]);rim.intensity=L.night?1.1:.8;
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
    c+=hor*exp(-abs(vP.y)*8.)*.4;c=mix(c,hor*.85,smoothstep(.0,-.2,vP.y));gl_FragColor=vec4(c,1.);}`});}
  skyMat.uniforms.top.value.set(L.sky[0]);skyMat.uniforms.hor.value.set(L.sky[1]);skyMat.uniforms.sunC.value.set(L.sun[0]);skyMat.uniforms.sunD.value.copy(sun.userData.dir);skyMat.uniforms.stars.value=L.night?1:0;
  if(!scene.userData.sky){const m=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),skyMat);m.renderOrder=-10;m.frustumCulled=false;scene.add(m);scene.userData.sky=m}
  // environment map from sky
  {const es=new THREE.Scene(),em=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMat);es.add(em);
   const fl=new THREE.Mesh(new THREE.CircleGeometry(60,16).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(L.ft).multiplyScalar(.35)}));fl.position.y=-.5;es.add(fl);
   pmrem=pmrem||new THREE.PMREMGenerator(renderer);if(envTex)envTex.dispose();envTex=pmrem.fromScene(es,0,.1,100).texture;scene.environment=envTex;scene.environmentIntensity=L.neon?1.2:(L.night?.7:.55);gunScene.environmentIntensity=1}
  // floor
  const fm=pbr(L.floor,L.ft,.9,0,.5,[AR/4,AR/4]).clone();if(L.wet>=.5){fm.roughnessMap=wetMap();fm.roughness=1;fm.envMapIntensity=.9}else fm.roughness=.75;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(AR*2,AR*2),fm);fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;levelGroup.add(fl);
  const out=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:new THREE.Color(L.ft).multiplyScalar(.4),roughness:1}));out.rotation.x=-Math.PI/2;out.position.y=-.05;levelGroup.add(out);
  // arena walls
  const wallMat=pbr(L.wall,L.wt,.8,L.wall==='metal'?.6:0,.7,[AR/4,1.5]);const WH=7;
  for(const [x,z,w,d] of [[0,-AR-.5,AR*2+2,1],[0,AR+.5,AR*2+2,1],[-AR-.5,0,1,AR*2+2],[AR+.5,0,1,AR*2+2]]){const wm=wallMat.clone();addBox(x,z,w,d,WH,wm);}
  // skyline
  const winTex=ctex(128,(g,s)=>{g.fillStyle='#1b2028';g.fillRect(0,0,s,s);for(let i=0;i<8;i++)for(let j=0;j<16;j++){const lit=Math.random()<(L.night?.45:.3);g.fillStyle=lit?(L.neon?`hsl(${Math.random()<.5?310:190},100%,60%)`:'#ffd890'):'#38414d';g.fillRect(i*16+3,j*8+2,10,4)}},2,3);
  for(let i=0;i<46;i++){const a=i/46*Math.PI*2,r=AR+14+rnd()*50,h=10+rnd()*42,w=7+rnd()*12;
    const wm=new THREE.MeshStandardMaterial({color:new THREE.Color(L.wt).multiplyScalar(.45+rnd()*.25),map:winTex,roughness:.8,emissive:0xffffff,emissiveMap:winTex,emissiveIntensity:L.night?1.4:.9});
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),wm);b.position.set(Math.cos(a)*r,h/2,Math.sin(a)*r);b.rotation.y=rnd();levelGroup.add(b)}
  // props
  const placed=[];const free=(x,z,w,d)=>!placed.some(p=>Math.abs(p.x-x)<(p.w+w)/2+2&&Math.abs(p.z-z)<(p.d+d)/2+2)&&Math.hypot(x,z)>8&&Math.abs(x)<AR-4&&Math.abs(z)<AR-4;
  const ccols=[0xc0392b,0x2e6da4,0x3f8f4f,0xd68a1a,0x6b6f76,0x8e44ad];
  reserveSpecial(L,placed);
  let cnt=0,tries=0;
  while(cnt<L.dens&&tries++<400){const k=rnd(),x=(rnd()-.5)*(AR*2-8),z=(rnd()-.5)*(AR*2-8);
    if(k<.2){const w=rnd()<.5?12:6,d=2.6,rot=rnd()<.5;const W=rot?d:w,D=rot?w:d;if(!free(x,z,W,D))continue;placed.push({x,z,w:W,d:D});
      const mt=pbr('container',ccols[(rnd()*6)|0],.55,.4,.5,[w/6,1]);addBox(x,z,W,D,2.6,mt,{kind:'cont'});
      if(rnd()<.35){const m2=pbr('container',ccols[(rnd()*6)|0],.55,.4,.5,[w/6,1]);addBox(x,z,W*.98,D*.98,2.6,m2,{y:2.6,kind:'cont'})}cnt++}
    else if(k<.55){if(!free(x,z,2,2))continue;placed.push({x,z,w:2,d:2});const mt=pbr('crate',0xffffff,.8,0,.8);addBox(x,z,1.6,1.6,1.1,mt,{kind:'crate'});if(rnd()<.5)addBox(x+rr(-.2,.2),z+rr(-.2,.2),1.3,1.3,1.1,mt,{y:1.1,kind:'crate'});cnt++}
    else if(k<.7){if(!free(x,z,1.4,1.4))continue;placed.push({x,z,w:1.4,d:1.4});addBox(x,z,1.1,1.1,5.5,pbr('concrete',0xaaaaaa,.9,0,.5,[1,3]),{kind:'pillar'});cnt++}
    else if(k<.9){const rot=rnd()<.5,w=5+rnd()*3;const W=rot?.5:w,D=rot?w:.5;if(!free(x,z,W,D))continue;placed.push({x,z,w:W,d:D});addBox(x,z,W,D,1.15,pbr('concrete',0xb4b4b0,.9,0,.5,[w/3,.5]),{kind:'barrier'});cnt++}
    else{if(!free(x,z,1.6,1.6))continue;placed.push({x,z,w:1.6,d:1.6});makeBarrel(x,z);cnt++}}
  for(let i=0;i<5;i++){const x=(rnd()-.5)*(AR*2-10),z=(rnd()-.5)*(AR*2-10);if(free(x,z,1.6,1.6)){placed.push({x,z,w:1.6,d:1.6});makeBarrel(x,z)}}
  // lamps
  for(let i=0;i<L.lamps;i++){const a=i/L.lamps*6.28+.4,r=22,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,7,8),new THREE.MeshStandardMaterial({color:0x2b2f36,metalness:.7,roughness:.5}));pole.position.set(x,3.5,z);pole.castShadow=true;levelGroup.add(pole);
    const col=L.ac[i%2];const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),new THREE.MeshBasicMaterial({color:col}));head.scale.y=.6;head.position.set(x,7.1,z);levelGroup.add(head);
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}));gl.scale.set(5,5,1);gl.position.copy(head.position);levelGroup.add(gl);
    obs.push({x0:x-.15,x1:x+.15,z0:z-.15,z1:z+.15,h:7,mesh:pole});
    const pl=new THREE.PointLight(col,L.neon?70:85,34,1.6);pl.position.set(x,6.6,z);pl.userData.base=pl.intensity;pl.userData.fl=i%3===0;pl.userData.spr=gl;scene.add(pl);lampLights.push(pl)}
  if(L.neon)for(let i=0;i<4;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(AR*2,.15,.15),new THREE.MeshBasicMaterial({color:i%2?0xff2fd0:0x2fd0ff}));s.position.set(0,5.4,[-1,1][i%2]*(AR-.1)+0);if(i>1){s.rotation.y=Math.PI/2;s.position.set([-1,1][i%2]*(AR-.1),5.4,0)}levelGroup.add(s)}
  decorate(L,placed,free);extras(L,placed,free);setupFx(L);
  buildGrid();dyn.dirty=true;
}

function reserveSpecial(L,placed){
  const R=(x,z,w,d)=>placed.push({x,z,w,d});
  if(L.heli){R(-16,-18,15,15)}
  const cand=[[-30,-30],[30,-30],[-30,30],[30,30],[0,-34],[0,34]].sort(()=>rnd()-.5);
  for(let i=0;i<(L.nests||0);i++){const [x,z]=cand[i],dx=x<0?1:x>0?-1:(rnd()<.5?1:-1);buildNest(x,z,dx);R(x+dx*3,z,13,5)}
  if(L.obj==='hack'){const tc=[[26,-24],[-26,22],[24,26],[-24,-26]];const [x,z]=tc[(rnd()*4)|0];buildTerminal(x,z);R(x,z,7,7)}
}
function buildNest(x,z,dx){
  const cm=pbr('concrete',0x8a90a0,.9,0,.5,[2,2]),mm=pbr('metal',0x7a8294,.5,.6,.5,[1,1]);
  addBox(x,z,4,4,3.2,cm,{});
  for(const [px,pz] of [[-2,-2],[2,-2],[-2,2],[2,2]])gb(.1,1.1,.1,darkM,x+px*.97,3.75,z+pz*.97);
  for(const sd of [[0,-1.94,4,.06],[0,1.94,4,.06],[-1.94*(dx<0?-1:1),0,.06,4]])gb(sd[2],.06,sd[3],darkM,x+sd[0],4.25,z+sd[1]);
  for(let j=0;j<7;j++)addBox(x+dx*(2.35+j*.7),z,.7,1.8,2.8-.4*j,mm,{});
  const L=G.L,lm=new THREE.Mesh(new THREE.BoxGeometry(3.6,.08,.08),new THREE.MeshBasicMaterial({color:new THREE.Color(L.ac[1]).multiplyScalar(2)}));lm.position.set(x,3.12,z-2.02);levelGroup.add(lm);
  nests.push({x,z,h:3.2,taken:false});
}
function buildTerminal(x,z){
  const dk=pbr('metal',0x556070,.4,.7,.5,[1,1]);addBox(x,z,1.1,1.1,1.1,dk,{});
  const cy=new THREE.Color(0x2de2ff).multiplyScalar(2.2);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.4,.45,.9,12),darkM);col.position.set(x,1.55,z);levelGroup.add(col);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.46,.04,8,24),new THREE.MeshBasicMaterial({color:cy}));ring.rotation.x=Math.PI/2;ring.position.set(x,1.8,z);levelGroup.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,60,8,1,true),new THREE.MeshBasicMaterial({color:0x2de2ff,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.set(x,30,z);levelGroup.add(beam);
  const zone=new THREE.Mesh(new THREE.RingGeometry(3.3,3.6,40),new THREE.MeshBasicMaterial({color:cy,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));zone.rotation.x=-Math.PI/2;zone.position.set(x,.04,z);levelGroup.add(zone);
  flick.push({m:zone.material,mode:'pulse',base:.7,ph:0},{m:beam.material,mode:'pulse',base:.28,ph:1});
  G.term={x,z,ring,zone};
}
function neonSign(txt,col,x,y,z,ry,w=3.2){
  const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d'),hex='#'+new THREE.Color(col).getHexString();
  g.font='700 66px Rajdhani,Impact,"Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor=hex;g.shadowBlur=16;g.strokeStyle=hex;g.lineWidth=5;g.strokeRect(10,10,236,76);g.fillStyle='#fff';g.fillText(txt,128,52);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.MeshBasicMaterial({map:t,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,color:new THREE.Color(col).lerp(new THREE.Color(1,1,1),.35).multiplyScalar(1.7)});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,w*96/256),m);mesh.position.set(x,y,z);mesh.rotation.y=ry;levelGroup.add(mesh);
  flick.push({m,mode:rnd()<.45?'flick':'steady',base:1,ph:rnd()*20,c0:m.color.clone()});
}
function extras(L,placed,free){
  const words=['OPEN','BAR','HOTEL','24H','NOODLE','ARMS','CLUB','EXIT','SUPERSHOT','TAXI'];
  for(let i=0;i<(L.signs||0);i++){const s=i%4,t=(rnd()-.5)*56,y=3.6+rnd()*1.6,col=L.ac[i%2],w=words[(rnd()*words.length)|0];
    if(s===0)neonSign(w,col,t,y,-AR+1,0);else if(s===1)neonSign(w,col,t,y,AR-1,Math.PI);else if(s===2)neonSign(w,col,-AR+1,y,t,Math.PI/2);else neonSign(w,col,AR-1,y,t,-Math.PI/2)}
  if(L.heli){const hx=-16,hz=-18;
    const c=ctex(256,(g,s)=>{g.fillStyle='#161a26';g.fillRect(0,0,s,s);g.strokeStyle='#ffb23d';g.lineWidth=10;g.beginPath();g.arc(s/2,s/2,s/2-14,0,7);g.stroke();g.fillStyle='#ffb23d';g.font='700 150px Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',s/2,s/2+8)});
    const m=new THREE.Mesh(new THREE.CircleGeometry(6,40),new THREE.MeshStandardMaterial({map:c,roughness:.55,metalness:.1,polygonOffset:true,polygonOffsetFactor:-5}));m.rotation.x=-Math.PI/2;m.position.set(hx,.025,hz);m.receiveShadow=true;levelGroup.add(m);
    for(let i=0;i<8;i++){const a=i/8*6.283,b=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.15,.1).multiplyScalar(3)}));b.position.set(hx+Math.cos(a)*6.3,.2,hz+Math.sin(a)*6.3);levelGroup.add(b);
      const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff2a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9}));gs.scale.set(1.6,1.6,1);gs.position.copy(b.position);levelGroup.add(gs);
      flick.push({m:gs.material,mode:'chase',i,n:8,base:.95},{m:b.material,mode:'chasec',i,n:8,c0:b.material.color.clone()})}}
  // rooftop clutter: AC units, vents
  const acm=pbr('metal',0x8a93a6,.5,.5,.6,[1,1]),vm=pbr('metal',0x5c6574,.45,.7,.6,[1,1]),grill=new THREE.MeshStandardMaterial({color:0x14161a,roughness:.6,metalness:.5});
  let na=0;for(let t=0;na<(L.roof?7:4)&&t<120;t++){const x=(rnd()-.5)*(AR*2-12),z=(rnd()-.5)*(AR*2-12),rot=rnd()<.5;const W=rot?1.5:2.6,D=rot?2.6:1.5;if(!free(x,z,W,D))continue;placed.push({x,z,w:W,d:D});na++;
    addBox(x,z,W,D,1.5,acm,{});const fx=rot?0:-1,fz=rot?-1:0;
    for(const sg of [-1,1]){const f=new THREE.Mesh(new THREE.CircleGeometry(.5,16),grill);f.position.set(x+(rot?-(D/2)*0:0),1.52,z);f.rotation.x=-Math.PI/2;const off=(rot?D:W)/4*sg;if(rot)f.position.z+=off;else f.position.x+=off;levelGroup.add(f)}
    gb(W*.96,.07,D*.96,darkM,x,1.54,z)}
  let nv=0;for(let t=0;nv<5&&t<80;t++){const x=(rnd()-.5)*(AR*2-12),z=(rnd()-.5)*(AR*2-12);if(!free(x,z,1.4,1.4))continue;placed.push({x,z,w:1.4,d:1.4});nv++;
    const c=new THREE.Mesh(new THREE.CylinderGeometry(.34,.42,1.6,14),vm);c.position.set(x,.8,z);c.castShadow=c.receiveShadow=true;levelGroup.add(c);
    const cap=new THREE.Mesh(new THREE.ConeGeometry(.55,.3,14),darkM);cap.position.set(x,1.75,z);levelGroup.add(cap);
    obs.push({x0:x-.42,x1:x+.42,z0:z-.42,z1:z+.42,h:1.6,mesh:c});obsMeshes.push(c)}
}
function setupFx(L){
  for(const o of [rainL,dustP])if(o){scene.remove(o);o.geometry.dispose()}rainL=dustP=null;
  if(L.fx==='rain'){const N=SOFT?260:650,a=new Float32Array(N*6),meta=[];for(let i=0;i<N;i++)meta.push([rr(-24,24),rr(0,26),rr(-24,24),rr(24,34)]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));rainL=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xa9c4ff,transparent:true,opacity:.3,depthWrite:false}));rainL.frustumCulled=false;rainL.userData.meta=meta;scene.add(rainL)}
  else{const N=SOFT?60:130,a=new Float32Array(N*3),meta=[];for(let i=0;i<N;i++)meta.push([rr(-22,22),rr(.3,9),rr(-22,22),rr(-.4,.4),rr(.1,.5)]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const em=L.fx==='ember';
    dustP=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex,color:em?0xff9a40:0xbfeaff,size:em?.28:.16,transparent:true,opacity:em?.9:.45,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));dustP.frustumCulled=false;dustP.userData={meta,em};scene.add(dustP)}
}
function updFx(dt){
  const c=G.mode==='menu'?camera.position:P,cx=c.x,cz=c.z;
  if(rainL){const a=rainL.geometry.attributes.position.array,m=rainL.userData.meta;for(let i=0;i<m.length;i++){const d=m[i];d[1]-=d[3]*dt;d[0]+=3*dt;if(d[1]<0){d[1]=rr(18,26);d[0]=rr(-24,24);d[2]=rr(-24,24)}
    const x=cx+d[0],z=cz+d[2],j=i*6;a[j]=x;a[j+1]=d[1];a[j+2]=z;a[j+3]=x+.12;a[j+4]=d[1]+.8;a[j+5]=z+.03}rainL.geometry.attributes.position.needsUpdate=true}
  if(dustP){const a=dustP.geometry.attributes.position.array,m=dustP.userData.meta,em=dustP.userData.em,t=G.t;for(let i=0;i<m.length;i++){const d=m[i];
    d[0]+=(Math.sin(t*.4+i)*.3+d[3])*dt;d[2]+=Math.cos(t*.3+i*1.3)*.3*dt;d[1]+=(em?d[4]*1.6:Math.sin(t*.5+i)*.08)*dt;if(d[1]>10){d[1]=.2}if(d[0]>22)d[0]=-22;if(d[0]<-22)d[0]=22;if(d[2]>22)d[2]=-22;if(d[2]<-22)d[2]=22;
    a[i*3]=cx+d[0];a[i*3+1]=d[1];a[i*3+2]=cz+d[2]}dustP.geometry.attributes.position.needsUpdate=true}
  const t=G.t;for(const f of flick){let k=1;
    if(f.mode==='flick'){const n=Math.sin(t*37+f.ph)*Math.sin(t*11.3+f.ph*2);k=n>.82?.15:n>.6?.55:1}
    else if(f.mode==='pulse'){k=.65+.35*Math.sin(t*3+f.ph*3)}
    else if(f.mode==='chase'||f.mode==='chasec'){k=((Math.floor(t*6)%f.n)===f.i)?1:.12}
    if(f.mode==='chasec'){f.m.color.copy(f.c0).multiplyScalar(k)}else if(f.c0){f.m.color.copy(f.c0).multiplyScalar(k)}else f.m.opacity=(f.base||1)*k;}
  for(const l of lampLights){if(l.userData.fl){const n=Math.sin(t*23+l.position.x)*Math.sin(t*7.1+l.position.z);const k=n>.8?.2:n>.55?.6:1;l.intensity=l.userData.base*k;if(l.userData.spr)l.userData.spr.material.opacity=.8*k}}
}
const barrelGeo=new THREE.CylinderGeometry(.42,.42,1.1,16);let barrelMat;
function makeBarrel(x,z){
  barrelMat=barrelMat||new THREE.MeshStandardMaterial({color:0xb02a1c,metalness:.6,roughness:.4,emissive:0x330500,emissiveIntensity:.4});
  const m=new THREE.Mesh(barrelGeo,barrelMat);m.position.set(x,.55,z);m.castShadow=m.receiveShadow=true;levelGroup.add(m);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.435,.435,.12,16),new THREE.MeshStandardMaterial({color:0xffcc22,roughness:.5}));band.position.y=.25;m.add(band);const band2=band.clone();band2.position.y=-.25;m.add(band2);
  const o={x0:x-.42,x1:x+.42,z0:z-.42,z1:z+.42,h:1.1,mesh:m,barrel:true,hp:30};obs.push(o);obsMeshes.push(m);m.userData.barrel=o;barrels.push(o);
}

// ================= casings / mags / bullets =================
const CAL={'9':[.019,.0049,0xd9a441],'50':[.058,.0105,0xd9a441],'57':[.028,.0038,0xd9a441],'556':[.045,.0047,0xd9a441],'762':[.039,.006,0xd9a441],'12':[.07,.0102,0xb3221a]};
const casGeos={};
function casGeo(cal){
  if(casGeos[cal])return casGeos[cal];const [L,r]=CAL[cal];
  if(cal==='12'){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L*.8,10),new THREE.MeshStandardMaterial({color:0xb3221a,roughness:.5}));a.position.y=L*.1;const b=new THREE.Mesh(new THREE.CylinderGeometry(r*1.04,r*1.04,L*.22,10),GM.brass);b.position.y=-L*.4;g.add(a,b);g.userData.shell=1;return casGeos[cal]=g}
  const pts=[[0,0],[r,0],[r*1.03,L*.04],[r*.97,L*.62],[r*.7,L*.78],[r*.62,L*.94],[r*.58,L],[0,L]].map(([x,y])=>new THREE.Vector2(x,y-L/2));
  const g=new THREE.Mesh(new THREE.LatheGeometry(pts,10),GM.brass);return casGeos[cal]=g;
}
const casings=[];let lastTink=0;
function spawnCasing(cal,pos,vel){
  const base=casGeo(cal),m=base.userData.shell?base.clone():new THREE.Mesh(base.geometry,base.material);
  m.scale.setScalar(1.7);m.position.copy(pos);m.rotation.set(rr(0,6),rr(0,6),rr(0,6));scene.add(m);
  casings.push({m,vel,spin:new V3(rr(-30,30),rr(-30,30),rr(-30,30)),rest:false,t:0,r:CAL[cal][1]*1.7,kind:'c'});
  while(casings.length>170){const c=casings.shift();scene.remove(c.m)}
}
function dropMag(mesh){
  if(!mesh)return;const mw=camera.matrixWorld.clone().multiply(mesh.matrixWorld);const m=new THREE.Mesh(mesh.geometry,mesh.userData.realMat||mesh.material);
  mw.decompose(m.position,m.quaternion,m.scale);scene.add(m);const d=new V3(.6,-.4,.3).applyQuaternion(camera.quaternion);
  casings.push({m,vel:d,spin:new V3(rr(-4,4),rr(-3,3),rr(-4,4)),rest:false,t:0,r:.05,kind:'m'});
}
function tink(p,v){const now=performance.now();if(now-lastTink<35)return;lastTink=now;const d=Math.hypot(p.x-P.x,p.z-P.z);sfx({f:0,d:.09,n:.6,lp:9000,hp:3500+Math.random()*2500,v:Math.min(.18,v*.05),dist:d*1.5,pan:0})}
function updCasings(dt){
  for(let i=casings.length-1;i>=0;i--){const c=casings[i];c.t+=dt;if(c.t>(c.kind==='m'?30:45)){scene.remove(c.m);casings.splice(i,1);continue}
    if(c.rest)continue;
    c.vel.y-=9.8*dt;c.m.position.addScaledVector(c.vel,dt);c.m.rotation.x+=c.spin.x*dt;c.m.rotation.y+=c.spin.y*dt;c.m.rotation.z+=c.spin.z*dt;
    const gh=groundAt(c.m.position.x,c.m.position.z,5);const fl=Math.max(0,gh<=1.2?gh:0)+c.r;
    if(c.m.position.y<fl){c.m.position.y=fl;if(Math.abs(c.vel.y)>.9){tink(c.m.position,Math.abs(c.vel.y))}
      c.vel.y*=-.34;c.vel.x*=.55;c.vel.z*=.55;c.spin.multiplyScalar(.5);
      if(Math.abs(c.vel.y)<.7){c.vel.y=0;c.rest=true;if(c.kind==='c'){c.m.rotation.set(Math.PI/2,0,rr(0,6.28));c.m.position.y=c.r}else{c.m.rotation.x=0;c.m.rotation.z=0}}}}
}
// ---- player bullets (ballistic) ----
const pbul=[];const bulMat=new THREE.MeshBasicMaterial({color:0xffe8a8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9});
const bulGeo=new THREE.CylinderGeometry(.01,.004,1,5);bulGeo.rotateX(Math.PI/2);bulGeo.translate(0,0,-.5);
function spawnBullet(o,v,dmg,w,maxd,big){
  const m=new THREE.Mesh(bulGeo,bulMat);m.position.copy(o);scene.add(m);
  pbul.push({m,pos:o.clone(),vel:v.clone(),dmg,w,dist:0,maxd,big,life:3});
}
let bulTargets=[];
function updBullets(dt){
  if(!pbul.length)return;updDyn();bulTargets=[...obsMeshes,...dyn.hit];
  for(let i=pbul.length-1;i>=0;i--){
    const b=pbul[i];b.life-=dt;const prev=b.pos.clone();b.vel.y-=9.8*dt;const step=b.vel.clone().multiplyScalar(dt),len=step.length();b.pos.add(step);b.dist+=len;
    let done=b.life<=0||b.dist>b.maxd;
    if(!done){ray.set(prev,step.clone().normalize());ray.far=len;const hits=ray.intersectObjects(bulTargets,false);
      if(hits[0]){applyHit(hits[0],b);done=true}
      else if(b.pos.y<0){const t=prev.y/(prev.y-b.pos.y);impact(prev.clone().lerp(b.pos,t).setY(.01),new V3(0,1,0),'wall');done=true}}
    if(done){scene.remove(b.m);pbul.splice(i,1);continue}
    const L=Math.min(len*.9,b.big?3.2:2.2);b.m.position.copy(b.pos);b.m.lookAt(b.pos.clone().add(b.vel));b.m.scale.set(b.big?2:1,b.big?2:1,L);
  }
  ray.far=200;
}
function applyHit(h,b){
  const id=b.w;const w=WDEF[id],n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):new V3(0,1,0);
  const e=h.object.userData.enemy,bar=h.object.userData.barrel||(h.object.parent&&h.object.parent.userData.barrel);
  const dir=b.vel.clone().normalize();
  if(e&&h.object.userData.part==='shield'){impact(h.point,n,'wall');for(let i=0;i<6;i++)spawnSprite(h.point,new V3(rr(-2,2),rr(0,2),rr(-2,2)),rr(.1,.25),.06,.01,0x9fe0ff,1,8);sfx({f:2600,fd:.4,d:.12,n:.3,lp:8000,v:.22,type:'triangle'});sfx({f:0,d:.05,n:.7,lp:9000,hp:4000,v:.15});return}
  if(e){const head=h.object.userData.part==='h',falloff=clamp(1.12-b.dist/(ST[id].rng*1.1)*.65,.35,1.12);
    const dm=b.dmg*(head?w.hs:h.object.userData.part==='l'?.75:1)*falloff;
    dnum(h.point,dm,head);impact(h.point,n,'blood');G.hitAny=true;G.hsAny=G.hsAny||head;if(!e.dead)G.tot.hits++;e.hd=dir;e.hdp=h.point.clone();
    damageEnemy(e,dm,head,id==='kr50'?'sniped':'');head?headDing():hitTick();
    if(G.hitAny){const hm=$('hm');hm.className=G.hsAny?'hs on':'on';setTimeout(()=>hm.classList.remove('on'),90);G.hitAny=false;G.hsAny=false}}
  else if(bar){bar.hp-=b.dmg*.5;impact(h.point,n,'wall');if(bar.hp<=0)explode(bar)}
  else{impact(h.point,n,'wall');sfx({f:0,d:.08,n:.5,lp:5000,hp:2000,v:.12,dist:b.dist*.3})}
}

// ================= weapon view model =================
const gunRoot=new THREE.Group();gunScene.add(gunRoot);
gunScene.add(new THREE.HemisphereLight(0xffffff,0x666666,1.2));const gl1=new THREE.DirectionalLight(0xfff0dd,2.8);gl1.position.set(1,2,1.5);gunScene.add(gl1);
const rimL=new THREE.DirectionalLight(0x8aa0ff,.8);rimL.position.set(-2,1,-1);gunScene.add(rimL);
const flashSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));flashSpr.scale.set(.5,.5,1);gunScene.add(flashSpr);
const muzzleLight=new THREE.PointLight(0xffaa44,0,16,2);scene.add(muzzleLight);
const GV={kick:0,kickT:0,bob:0,rel:0,flash:0,cyc:0,draw:1,swx:0,swy:0,svx:0,svy:0,lean:0,lt:0,breath:0,exp:0,roll:0,tilt:0};
let vm=null;
const sleeveG=new THREE.CapsuleGeometry(.037,.27,4,10),foreG=new THREE.CapsuleGeometry(.031,.25,4,10);
const gloveM=new THREE.MeshStandardMaterial({color:0x1b1c1f,roughness:.8,metalness:.05}),padM=new THREE.MeshStandardMaterial({color:0x26282c,roughness:.6,metalness:.3}),cuffM=new THREE.MeshStandardMaterial({color:0x111214,roughness:.9});
const fingG=new THREE.CapsuleGeometry(.0085,.045,2,6),palmG=new THREE.BoxGeometry(.06,.028,.075),knuG=new THREE.BoxGeometry(.062,.016,.02),cuffG=new THREE.CylinderGeometry(.034,.038,.04,10),padG=new THREE.BoxGeometry(.05,.03,.05);
const armMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.1});armMat.userData.sleeveMat=new THREE.MeshStandardMaterial({color:0x2f3d27,roughness:.9});
function mkArm(sx){
  const sk=makeArm(sx,armMat);if(sk)return sk;
  const up=new THREE.Group(),lo=new THREE.Group();lo.position.y=-.3;up.add(lo);
  const M=(g,m,p,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  M(sleeveG,GM.sleeve,up,0,-.15,0);M(foreG,GM.sleeve,lo,0,-.13,0);M(padG,padM,up,0,.0,-.03);
  M(cuffG,cuffM,lo,0,-.235,0);
  const hand=new THREE.Group();hand.position.y=-.29;lo.add(hand);
  M(palmG,gloveM,hand,0,0,.02);M(knuG,padM,hand,0,.012,.062);
  for(let i=0;i<4;i++){const f=M(fingG,gloveM,hand,(i-1.5)*.0155,-.004,.065);f.rotation.x=1.2;f.position.y=-.012;f.position.z=.07}
  const th=M(fingG,gloveM,hand,-sx*.036,-.004,.02);th.rotation.z=sx*.9;th.rotation.x=.5;
  return {up,lo};
}
function buildVM(id){
  if(vm){gunRoot.remove(vm.g);for(const a of [vm.aR,vm.aL])a.mesh?.skeleton.dispose()}
  const gun=buildGun(id,attOf(id)),g=new THREE.Group();g.add(gun);
  const aR=mkArm(1),aL=mkArm(-1);aR.up.position.set(.2,-.34,.46);aL.up.position.set(-.24,-.36,.4);g.add(aR.up,aL.up);if(aR.mesh)g.add(aR.mesh,aL.mesh);
  const d=WDEF[id];g.scale.setScalar(d.vs);gunRoot.add(g);
  vm={g,gun,U:gun.userData,aR,aL,id,vs:d.vs,magRest:gun.userData.mag?gun.userData.mag.position.clone():null,gR:new V3(...GRIPS[id][0]),gL:new V3(...GRIPS[id][1]),poleR:new V3(.7,-1,.2),poleL:new V3(-.7,-1,.1),tgt:new V3(),dropped:false,att:attOf(id),scoped:ST[id].zoom>=2.5};
  const ss=vm.U.sight||vm.U.rail||.06;vm.sightY=ss;
  const eyeZ=attOf(id).optic==='irons'?vm.U.sightZ:.09;vm.eyeZ=eyeZ;
}
function setModel(id){buildVM(id)}
const hipPosBase=new V3(.15,-.17,-.52);
function updateVM(dt,P_,a,sprintK,bx,by){
  const id=G.cur,v=vm,U=v.U,vs=v.vs,rel=G.relT>0?GV.rel:0;
  // hip / ads position
  const adsPos=new V3(0,-v.sightY*vs-.002,-.4-v.eyeZ*vs);
  const hip=hipPosBase.clone();if(WDEF[id].cls==='pistol'){hip.x-=.03;hip.y+=.06;hip.z-=.06}
  const pos=hip.lerp(adsPos,a);
  // sway
  pos.x+=GV.swx*(1-a*.7)+bx*(1-a*.7)*1.6-.09*sprintK;pos.y+=GV.swy*(1-a*.7)-by*(1-a*.7)*1.1-.06*sprintK-.5*GV.draw;pos.z+=GV.kick*.06+(rel>0?.05*Math.sin(rel*Math.PI):0);
  const rk=Math.sin(Math.min(1,rel)*Math.PI);
  gunRoot.position.copy(pos);
  gunRoot.rotation.set(GV.kick*.07+GV.swy*1.5-rk*.35+sprintK*.2,sprintK*.7-bx*.5-GV.swx*1.6,-rk*.5+bx*.5+sprintK*.2+GV.swx*1.2-GV.lean*.4);
  // moving parts
  if(U.slide){const empty=ammo[id]===0&&G.relT<=0;U.slide.position.z=(U.slideBase??(U.slideBase=U.slide.position.z))+(empty?U.slideBack:GV.kick>.15?U.slideBack*Math.min(1,GV.kick):0)}
  if(U.pump){const t=GV.cyc;U.pump.position.z=-Math.sin(t*Math.PI)*.1}
  if(U.bolt){const t=GV.cyc;U.bolt.position.z=-.1-Math.sin(t*Math.PI)*.07;U.bolt.rotation.z=-Math.min(1,Math.sin(t*Math.PI)*3)*1.3}
  // reload: mag path
  if(U.mag&&v.magRest){
    if(rel<=0){U.mag.visible=true;U.mag.position.copy(v.magRest);v.dropped=false}
    else if(rel<.22){U.mag.visible=true;U.mag.position.copy(v.magRest)}
    else if(rel<.4){if(!v.dropped){v.dropped=true;dropMag(U.mag)}U.mag.visible=false}
    else{U.mag.visible=true;const t=Math.min(1,(rel-.4)/.3),e=1-(1-t)*(1-t);U.mag.position.copy(v.magRest);U.mag.position.y-=.16*(1-e);U.mag.position.x+=.03*(1-e)}
  }
  // arm IK targets (gun-local)
  const fl=v.tgt.copy(v.gL);
  if(rel>0){const well=_mw.set(0,(U.mag?U.mag.position.y:-.08)-.02,(U.mag?U.mag.position.z:0));
    if(rel<.2){fl.lerp(well,rel/.2)}else if(rel<.4){fl.copy(well);fl.y-=.16*Math.sin((rel-.2)/.2*Math.PI*.5);fl.x+=.05}else if(rel<.7){const t=(rel-.4)/.3;fl.copy(well);fl.y-=.16*(1-t);fl.x+=.05*(1-t)}else if(rel<.9){fl.lerp(v.gL,(rel-.7)/.2).addScaledVector(well,0)}
    if(rel>=.7&&rel<.9){const t=(rel-.7)/.2;fl.copy(well).lerp(v.gL,t)}}
  const pis=WDEF[v.id].cls==='pistol',hk=pis?.8:1;if(v.aR.fm){v.aR.fm.scale.set(hk,hk,hk);v.aL.fm.scale.set(-hk,hk,hk)}
  _tr.copy(v.gR).add(pis?HPIS_R:HOFF_R);fl.add(pis?HPIS_L:HOFF_L);
  ik(v.aR.up,v.aR.lo,_tr,.3,.27,v.poleR);ik(v.aL.up,v.aL.lo,fl,.3,.27,v.poleL);
  const sc=v.scoped&&a>.75;U.hide=sc;v.gun.visible=!sc;v.aR.up.visible=v.aL.up.visible=!sc;
}
const _mw=new V3(),_tr=new V3(),HOFF_R=new V3(.01,0,0),HOFF_L=new V3(-.045,.0,0),HPIS_R=new V3(.012,.01,-.01),HPIS_L=new V3(-.03,-.02,.012);

// ================= enemies (new model/anim) =================
const ET={
 grunt:{hp:70,spd:3.3,sc:1,burst:[3,5],int:.11,gap:[1.1,2.4],dmg:6,spread:.045,bs:90,rng:50,react:[.35,.8],pref:[12,22],pel:1,pts:1,mag:30,rel:2.4,gun:'ar76'},
 rusher:{hp:55,spd:5.4,sc:.97,burst:[1,1],int:1.1,gap:[.8,1.4],dmg:4.5,spread:.1,bs:60,rng:16,react:[.25,.5],pref:[3,7],pel:6,pts:1,mag:7,rel:2.8,gun:'m870',glow:[.5,.03,.03]},
 marksman:{hp:55,spd:2.7,sc:1,burst:[1,1],int:1,gap:[2.6,4],dmg:24,spread:.008,bs:160,rng:80,react:[.5,.9],pref:[28,45],pel:1,pts:1,laser:1,mag:5,rel:3,gun:'kr50'},
 heavy:{hp:230,spd:2.1,sc:1.22,burst:[8,12],int:.09,gap:[2,3.4],dmg:4,spread:.07,bs:80,rng:45,react:[.6,1],pref:[10,18],pel:1,pts:1,armor:.7,mag:80,rel:4.2,gun:'mg60'},
 shield:{hp:170,spd:2.4,sc:1.05,burst:[3,4],int:.13,gap:[1.2,2.2],dmg:5,spread:.06,bs:85,rng:34,react:[.4,.8],pref:[6,12],pel:1,pts:1,armor:.25,mag:30,rel:3,gun:'ar76'}
};
function buildEnemy(type){const m=buildEnemyModel(type,(G.level-1)%5);m.root.rotation.order='YXZ';return m}
function initAn(e){e.an={ph:Math.random()*6,lvx:0,lvz:0,sp:0,amp:0,crouch:0,aim:0,pitch:0,headYaw:0,flinch:0,flinchDir:1,reload:0,t:Math.random()*10,fireKick:0,hitHead:0};e.px=e.x;e.pz=e.z;e.ammo=e.T.mag;e.rl=0;e.vx=e.vz=0;e.fd=1}
function bark(e,txt){if(G.t-(G.barkT||-9)<2.2||Math.hypot(e.x-P.x,e.z-P.z)>48)return;G.barkT=G.t;feed(`<i class="bk">${e.type.toUpperCase()}:</i> “${txt}”`)}
const _mz=new V3();
function enemyFire(e){
  const T=e.T,m=e.m,U=m.gun.userData;let pos;
  m.gun.localToWorld(_mz.copy(U.muzzle));pos=_mz.clone();
  if(pos.distanceTo(new V3(e.x,(e.y||0)+1.2,e.z))>2.5)pos.set(e.x+Math.sin(e.yaw)*.7*T.sc,eyeH(e)-.12,e.z+Math.cos(e.yaw)*.7*T.sc);
  const tgt=new V3(P.x,P.y+P.eye*.62*(1-P.crouch*.3),P.z),d=pos.distanceTo(tgt),fl=d/T.bs;
  tgt.x+=P.vx*fl*clamp(e.skill,.2,1)*.9;tgt.z+=P.vz*fl*clamp(e.skill,.2,1)*.9;tgt.y+=4.9*fl*fl*.5*0;
  const moving=Math.hypot(P.vx,P.vz)/6;
  const err=(T.spread/clamp(e.skill,.3,1.5))*(1+d/22)*(1+moving*.9)*(e.flinch>0?2.4:1)*e.aimErr*(P.crouch>.5?.85:1)*(G.ads?.8:1)*(P.slide>0?1.8:1);
  for(let p=0;p<T.pel;p++){
    const dir=tgt.clone().sub(pos).normalize();dir.x+=rr(-1,1)*err;dir.y+=rr(-1,1)*err*.8;dir.z+=rr(-1,1)*err;dir.normalize();
    const col=type2col(e.type);
    const m2=new THREE.Mesh(bulGeo,new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));const bs=e.type==='marksman'?1.6:.9;m2.scale.set(bs,bs,e.type==='marksman'?2.4:1.5);m2.position.copy(pos);m2.lookAt(pos.clone().add(dir));scene.add(m2);
    projs.push({m:m2,pos:pos.clone(),vel:dir.multiplyScalar(T.bs*rr(.97,1.03)),dmg:T.dmg*(1+.02*G.level),life:2.2,from:{x:e.x,z:e.z}});
  }
  e.aimErr=Math.max(.45,e.aimErr*.93);e.an.fireKick=1;
  const dx=e.x-P.x,dz=e.z-P.z,dd=Math.hypot(dx,dz),right=Math.sin(P.yaw+Math.PI/2)*dx+Math.cos(P.yaw+Math.PI/2)*dz;
  sfx({...(e.type==='marksman'?{f:90,fd:.3,d:.4,n:1,lp:2500,v:.8}:e.type==='rusher'?{f:100,fd:.3,d:.25,n:1,lp:2400,v:.6}:{f:150,fd:.35,d:.12,n:.9,lp:3800,v:.35}),pan:-right/(dd||1),dist:dd});
  sfx({f:0,d:.4,n:.15,lp:700,v:.14,pan:-right/(dd||1),dist:dd,delay:.06});
  spawnSprite(pos,new V3(),.06,.5,.9,0xffcc66,1);
  if(dd<30&&Math.random()<.6){const ep=m.gun.localToWorld(U.eject.clone());const gcal=WDEF[T.gun].cal;if(e.type!=='marksman'&&e.type!=='rusher')spawnCasing(gcal,ep,new V3(Math.cos(e.yaw)*rr(1.2,2.2),rr(1.2,2.2),-Math.sin(e.yaw)*rr(1.2,2.2)));else e.pend=1}
  e.ammo--;if(e.ammo<=0){e.rl=T.rel;e.burst=0;e.cool=.4;e.aimT=0;if(e.laser)e.laser.material.opacity=0;bark(e,'Reloading!')}
}
function animEnemy(e,dt,d){
  const a=e.an,m=e.m;if(dt<=0)dt=1/60;
  const vx=(e.x-e.px)/dt,vz=(e.z-e.pz)/dt;e.px=e.x;e.pz=e.z;const k=Math.min(1,dt*9);e.vx=lerp(e.vx,vx,k);e.vz=lerp(e.vz,vz,k);
  const sp=Math.hypot(e.vx,e.vz);a.sp=sp;const c=Math.cos(e.yaw),s=Math.sin(e.yaw);a.lvx=e.vx*c-e.vz*s;a.lvz=e.vx*s+e.vz*c;
  a.amp=sp>.15?Math.min(.5,.05+sp*.11):0;if(sp>.2)a.ph+=dt*sp*6.283/(4*Math.max(.1,a.amp));
  a.crouch=e.crouch;a.aim=e.aim;a.t+=dt;a.flinch=Math.max(0,e.flinch);a.flinchDir=e.fd;a.hitHead=Math.max(0,a.hitHead-dt);a.fireKick=Math.max(0,a.fireKick-dt*9);
  a.reload=e.rl>0?1-e.rl/e.T.rel:0;
  const ty=P.y+P.eye*.7,want=e.aim>.4?clamp(Math.atan2(eyeH(e)-ty,Math.max(2,d)),-.5,.5):0;a.pitch=lerp(a.pitch,want,Math.min(1,dt*6));
  const ang=Math.atan2(P.x-e.x,P.z-e.z),df=((ang-e.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;a.headYaw=lerp(a.headYaw,e.state==='patrol'?Math.sin(a.t*.6+e.ph)*.35:clamp(df,-1,1),Math.min(1,dt*7));
  e.root.position.set(e.x,e.y||0,e.z);e.root.rotation.set(0,e.yaw,0);
  poseEnemy(m,a,dt);
  const hf=e.hitF>0?1:0,gw=e.glow||[0,0,0];for(const x of m.mats)if(x.emissive){const k=x.userData.gk??1;x.emissive.setRGB(Math.max(hf*.8,gw[0]*k),Math.max(hf*.1,gw[1]*k),gw[2]*k)}
  if(e.pend&&a.fireKick<.4){e.pend=0;if(d<40){const ep=m.gun.localToWorld(m.gun.userData.eject.clone());spawnCasing(WDEF[e.T.gun].cal,ep,new V3(Math.cos(e.yaw)*rr(1,2),rr(1.4,2.2),-Math.sin(e.yaw)*rr(1,2)))}}
}
function killEnemy(e,headshot,by){
  if(e.dead)return;e.dead=true;removeEnemy(e);
  const hd=e.hd||new V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),fx=Math.sin(e.yaw),fz=Math.cos(e.yaw),dotF=hd.x*fx+hd.z*fz,side=hd.x*fz-hd.z*fx;
  let variant=dotF<-.45?0:dotF>.45?1:2;if(by==='exploded')variant=(Math.random()*3)|0;else if(headshot&&Math.random()<.4)variant=3;else if(Math.random()<.15)variant=3;
  const sl=by==='exploded'?3.5:headshot?1.2:2.2;
  if(e.marker)e.root.remove(e.marker);corpses.push({root:e.root,t:0,e,var:variant,seed:Math.random(),vx:hd.x*sl,vz:hd.z*sl,side,y0:e.y||0});
  while(corpses.length>12){const c=corpses.shift();scene.remove(c.root)}
  if(e.laser)e.laser.material.opacity=0;
  const cb=G.combo,now=G.t;cb.n=now-cb.t<4?cb.n+1:1;cb.t=now;const mult=Math.min(4,1+.25*(cb.n-1));
  const base=10+(e.type==='heavy'?20:e.type==='marksman'||e.type==='shield'?15:0)+(e.hvt?150:0),sty=[];
  if(headshot)sty.push(['HEADSHOT',25]);if(G.t-(P.slideT||-9)<.9)sty.push(['SLIDE KILL',25]);if(!P.ground&&P.y>.3)sty.push(['MID-AIR',20]);if(by==='exploded')sty.push(['BLAST',15]);if(Math.hypot(e.x-P.x,e.z-P.z)>38)sty.push(['LONG SHOT',15]);
  const cr=Math.round((base+sty.reduce((q,x)=>q+x[1],0))*mult);G.cr+=cr;G.style+=sty.length+(cb.n>=3?1:0);
  G.kills++;G.tot.k++;if(headshot)G.tot.hs++;
  const pp=e.hdp||new V3(e.x,1.6,e.z);popup('+$'+Math.round(base*mult),'',pp);sty.forEach(([nm,v],i)=>setTimeout(()=>popup('+$'+Math.round(v*mult)+' '+nm,nm==='HEADSHOT'?'hs':'',pp),110*(i+1)));
  if(cb.n>=2){toast(['','','DOUBLE KILL','TRIPLE KILL','QUAD KILL'][Math.min(cb.n,4)]||'RAMPAGE','COMBO x'+mult.toFixed(2));P.hp=Math.min(100,P.hp+6)}
  if(cb.n>=3&&cb.n%2===1){G.slowT=.9;sfx({f:70,fd:.5,d:.5,n:0,v:.3,type:'sine'})}
  if(e.hvt)G.hvtDown=true;
  feed(`<b>${e.type.toUpperCase()}</b> ${by||'down'}${headshot?' · HEADSHOT':''} <b>+$${cr}</b>`);
  const bp=e.hdp||new V3(e.x,1.2,e.z);
  for(let i=0;i<9;i++)spawnSprite(bp,new V3(rr(-2,2),rr(0,3),rr(-2,2)).addScaledVector(hd,rr(1,3)),rr(.4,.9),.14,.4,0x7a0808,.9,9,smokeTex,false);
  {const ac1=G.L.ac[(Math.random()*2)|0];for(let i=0;i<(headshot?16:9);i++)spawnSprite(bp,new V3(rr(-4,4),rr(0,5),rr(-4,4)),rr(.4,.8),.13,.02,headshot?0xffc040:ac1,1,9)}
  const al=enemies[(Math.random()*enemies.length)|0];if(al&&Math.random()<.4)bark(al,'Man down!');
  dropPickup(e.x,e.z);sfx({f:600,fd:1.8,d:.15,n:0,v:.18,type:'sine'});setTimeout(()=>sfx({f:900,fd:1.5,d:.18,n:0,v:.14}),70);
  updHUD();if(G.obj==='elim'&&G.kills>=G.targetKills)levelClear();
}
function updCorpses(dt){for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];c.t+=dt;const dur=c.var===3?1.4:.8,k=Math.min(1,c.t/dur);
  deadPose(c.e.m,k,c.var,c.seed);const sl=Math.max(0,1-c.t*2);c.root.position.x+=c.vx*dt*sl;c.root.position.z+=c.vz*dt*sl;
  const ek=1-Math.pow(1-k,3);c.root.position.y=(c.y0||0)+(c.var===3?.1*Math.max(0,k*2-1):.1*ek);
  for(const x of c.e.m.mats)if(x.emissive)x.emissive.setRGB(0,0,0);
  if(c.t>28){c.root.position.y-=(c.t-28)*.4;if(c.t>31){scene.remove(c.root);corpses.splice(i,1)}}}}
function killSilently(e){removeEnemy(e,false);corpses.push({root:e.root,t:0,e,var:0,seed:.5,vx:0,vz:0});e.dead=true}

function pickType(){const mix=G.L.mix;let tot=0;for(const k in mix)tot+=mix[k];let r=Math.random()*tot;for(const k in mix){r-=mix[k];if(r<=0)return k}return'grunt'}
function makeEnemy(type,x,z,opts={}){
  const T=ET[type],m=buildEnemy(type),lv=G.level,sk=clamp(.2+lv*.08,0,1.6);
  const e={type,T,m,root:m.root,x,z,y:opts.nest?opts.nest.h:0,nest:opts.nest||null,glow:T.glow||null,stun:0,stepT:0,yaw:Math.atan2(P.x-x,P.z-z),hp:T.hp*G.L.hp*(1+.04*Math.floor((G.level-1)/5)*5),maxhp:0,state:'patrol',st:rr(0,2),path:[],pi:0,goal:null,rep:0,aw:0,mem:0,ls:{x:P.x,z:P.z},
    react:rr(...T.react)/(.7+sk*.3),skill:clamp((.3+rnd()*.3+.03*G.level)*G.L.acc,.25,.95),aggr:Math.random(),brave:Math.random(),cool:rr(.5,1.5),burst:0,fireT:0,strafe:Math.random()<.5?1:-1,sT:0,crouch:0,crouchT:0,
    ph:Math.random()*6,spd:0,aim:0,hitF:0,peek:0,bark:0,coverT:0,ai:'hold',aiT:0,lastDmgT:0,dmgRecent:0,dead:false,aimErr:1,flinch:0,aimT:0,laser:null,aimYaw:0};
  e.maxhp=e.hp;initAn(e);m.hit.forEach(h=>h.userData.enemy=e);scene.add(e.root);e.root.position.set(x,e.y,z);enemies.push(e);dyn.dirty=true;
  if(T.laser){e.laser=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3(0,0,1)]),new THREE.LineBasicMaterial({color:0xff2020,transparent:true,opacity:.0,blending:THREE.AdditiveBlending}));e.laser.frustumCulled=false;scene.add(e.laser)}
  if(opts.nest){opts.nest.taken=true}else{e.state='investigate';e.ls={x:P.x+rr(-10,10),z:P.z+rr(-10,10)};e.mem=8}
  if(opts.hvt){e.hvt=true;e.hp=e.maxhp=e.hp*2.4;e.glow=[.55,.4,0];e.root.scale.multiplyScalar(1.1);
    const mk=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffb23d,transparent:true,depthTest:false,opacity:.95}));mk.scale.set(1.3,1.3,1);mk.position.y=2.5;mk.renderOrder=10;e.root.add(mk);e.marker=mk;G.hvt=e}
  return e}
function spawnEnemy(typeOverride,opts={}){
  const type=typeOverride||pickType();
  if(type==='marksman'&&!opts.hvt){const nt=nests.find(n=>!n.taken);if(nt)return makeEnemy(type,nt.x,nt.z,{nest:nt})}
  for(let k=0;k<30;k++){const side=(Math.random()*4)|0,t=rr(-AR+6,AR-6),x=side<2?t:(side===2?-AR+4:AR-4),z=side<2?(side?AR-4:-AR+4):t;
    if(Math.hypot(x-P.x,z-P.z)<(opts.hvt?32:26)||grid[gi(x,z)])continue;
    return makeEnemy(type,x,z,opts)}
}
function removeEnemy(e,quiet){const i=enemies.indexOf(e);if(i>=0)enemies.splice(i,1);if(e.nest)e.nest.taken=false;if(e.laser)scene.remove(e.laser);dyn.dirty=true;if(quiet){scene.remove(e.root)}}
const box=(w,h,d,m,x=0,y=0,z=0,par)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);par&&par.add(o);return o};
const eyeH=e=>(e.y||0)+1.5*e.T.sc*(1-.45*e.crouch);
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
const type2col=t=>t==='shield'?0x6ac8ff:t==='marksman'?0xff5050:t==='rusher'?0xff4030:t==='heavy'?0xff7733:0xffd36a;
function nearAllies(e,r){let n=0;for(const o of enemies)if(o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<r)n++;return n}
function updEnemy(e,dt){
  const T=e.T,dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz);
  if(e.stun>0){e.stun-=dt;e.aim=lerp(e.aim,0,dt*5);e.flinch=Math.max(e.flinch,.25);e.burst=0;e.aimT=0;if(e.laser)e.laser.material.opacity=0;e.hitF=Math.max(0,e.hitF-dt);animEnemy(e,dt,d);return}
  if(e.type==='heavy'&&e.spd>.5){e.stepT+=e.spd*dt;if(e.stepT>1.7){e.stepT=0;sfx({f:55,fd:.5,d:.22,n:.6,lp:320,v:.35,dist:d})}}
  e.flinch=Math.max(0,e.flinch-dt);e.hitF=Math.max(0,e.hitF-dt);e.dmgRecent=Math.max(0,e.dmgRecent-dt*8);e.spd=0;e.faceMove=null;e.rep-=dt;
  e.aimErr=Math.min(1.6,e.aimErr+dt*.35);
  const ty=P.y+P.eye*.7,ang=Math.atan2(dx,dz);let da=Math.abs(((ang-e.yaw+Math.PI*3)%(Math.PI*2))-Math.PI);
  const cone=e.state==='engage'||e.state==='cover'||e.state==='flank'?2.6:1.2;
  const vis=d<T.rng+20&&(da<cone||d<5)&&canSee(e,P.x,ty,P.z)&&(!G.ads||true);
  const noticeMul=P.crouch>.5?1.5:1;
  if(vis){e.aw+=dt*(d<10?1.6:1)/noticeMul;e.mem=8;e.ls.x=P.x;e.ls.z=P.z}else{e.aw=Math.max(0,e.aw-dt*.6);e.mem=Math.max(0,e.mem-dt)}
  const seen=vis&&e.aw>e.react;
  if(seen&&e.state!=='engage'&&e.state!=='cover'&&e.state!=='flank'){e.state='engage';e.aiT=0;e.ai='hold';e.cool=rr(.3,.9);alertNearby(e);bark(e,['Contact!','Got eyes on him!','There he is!','Enemy spotted!'][(Math.random()*4)|0]);if(e.type==='rusher'){sfx({f:140,fd:.4,d:.6,n:.7,lp:1000,v:.5,type:'sawtooth',dist:d});bark(e,'RUSHING!')}}
  let face=null,aiming=false;
  switch(e.nest?'nest':e.state){
   case'nest':{if(e.state==='engage'){aiming=true;face=ang;fire(e,dt,vis,d);if(!vis&&e.mem<3)e.state='patrol'}else face=e.yaw+Math.sin(G.t*.5+e.ph)*.4;break}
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
       if(e.aggr>.55&&nearAllies(e,30)>=1&&Math.random()<.12){const f=findFlank(e);if(f){e.state='flank';bark(e,'Flanking!');e.fl=f;setGoal(e,f.x,f.z);e.st=7}}
       if((e.hp<e.maxhp*.45||e.dmgRecent>14)&&e.brave<.7&&Math.random()<.5||(e.type==='marksman'&&Math.random()<.25)){const c=findCover(e);if(c){e.state='cover';bark(e,'Taking cover!');e.cv=c;setGoal(e,c.x,c.z);e.st=rr(4,8);e.peek=0;e.coverT=0}}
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
  if(!e.nest){for(const o of enemies){if(o===e)continue;const ox=e.x-o.x,oz=e.z-o.z,od=Math.hypot(ox,oz);if(od<1&&od>.01){e.x+=ox/od*(1-od)*.5;e.z+=oz/od*(1-od)*.5}}
  const p={x:e.x,z:e.z};pushOut(p,.38,0);e.x=clamp(p.x,-AR+1,AR-1);e.z=clamp(p.z,-AR+1,AR-1)}
  // facing
  let ft=face!==null?face:(e.faceMove!==null?e.faceMove:e.yaw);
  const df=((ft-e.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;e.yaw+=df*Math.min(1,dt*(aiming?10:6));
  e.aim=lerp(e.aim,aiming?1:0,dt*5);
  animEnemy(e,dt,d);
}
function fire(e,dt,vis,d){
  const T=e.T;if(e.rl>0){e.rl-=dt;if(e.rl<=0)e.ammo=T.mag;return}
  if(T.laser){ // marksman: telegraph laser then shoot
    if(e.burst<=0&&e.aimT<=0){e.cool-=dt;if(e.cool<=0&&vis&&d<T.rng){e.aimT=.9+rr(0,.5);sfx({f:420,fd:3.4,d:e.aimT,n:0,v:.24,type:'sawtooth',dist:d*.4});bark(e,'Target locked.')}}
    if(e.aimT>0){e.aimT-=dt;const ok=vis;e.laser.material.opacity=ok?1:0;
      if(ok){const a=new V3(e.x+Math.sin(e.yaw)*.7,eyeH(e)-.12,e.z+Math.cos(e.yaw)*.7),b=new V3(P.x,P.y+P.eye*.6,P.z);const ps=e.laser.geometry.attributes.position;ps.setXYZ(0,a.x,a.y,a.z);ps.setXYZ(1,b.x,b.y,b.z);ps.needsUpdate=true}
      if(e.aimT<=0){e.laser.material.opacity=0;if(vis){e.aimErr=.6;enemyFire(e)}e.cool=rr(...T.gap)}}
    else e.laser.material.opacity=0;return}
  if(e.burst>0){e.fireT-=dt;if(e.fireT<=0){if(vis)enemyFire(e);e.burst--;e.fireT=T.int*rr(.9,1.15);if(e.burst<=0)e.cool=rr(...T.gap)*(1.2-e.aggr*.4)}}
  else{e.cool-=dt;if(e.cool<=0&&vis&&d<T.rng){e.burst=Math.round(rr(...T.burst));e.aimErr=1.3;e.fireT=.05}}
}
function dropPickup(x,z){
  const r=Math.random();if(r>.3)return;const hp=r<.14;
  const mesh=new THREE.Mesh(hp?new THREE.BoxGeometry(.5,.35,.3):new THREE.BoxGeometry(.5,.28,.34),new THREE.MeshStandardMaterial({color:hp?0xffffff:0x4a5a32,emissive:hp?0x22ff66:0xffaa22,emissiveIntensity:.8,roughness:.5}));
  if(hp){const c1=box(.36,.1,.31,new THREE.MeshBasicMaterial({color:0x20e060}),0,0,0,mesh);const c2=box(.1,.36,.31,new THREE.MeshBasicMaterial({color:0x20e060}),0,0,0,mesh)}
  mesh.position.set(x,.6,z);scene.add(mesh);const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:hp?0x30ff80:0xffb030,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.7}));gl.scale.set(1.6,1.6,1);mesh.add(gl);
  pickups.push({m:mesh,hp,x,z,t:0,life:25});
}
// ================= barrels =================
const scorchTex=ctex(128,(g,sz)=>{const r=g.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);r.addColorStop(0,'rgba(0,0,0,.92)');r.addColorStop(.5,'rgba(8,6,5,.7)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,sz,sz);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3;for(let i=0;i<14;i++){const a=Math.random()*6.28,l=sz*(.3+Math.random()*.2);g.beginPath();g.moveTo(sz/2+Math.cos(a)*sz*.18,sz/2+Math.sin(a)*sz*.18);g.lineTo(sz/2+Math.cos(a)*l,sz/2+Math.sin(a)*l);g.stroke()}});
function boom(x,y,z,R=7,D=160){
  const c=new V3(x,Math.max(.5,y),z);
  for(let k=0;k<14;k++)spawnSprite(c,new V3(rr(-5,5),rr(1,7),rr(-5,5)),rr(.6,1.2),.8,3.4,k<7?0xff8a2a:0xffd070,1,-1,glowTex,true,1.2);
  for(let k=0;k<10;k++)spawnSprite(c,new V3(rr(-3,3),rr(1,5),rr(-3,3)),rr(1.5,3),1,5,0x2a2623,.7,-.5,smokeTex,false,1);
  for(let k=0;k<20;k++)spawnSprite(c,new V3(rr(-9,9),rr(2,10),rr(-9,9)),rr(.4,.9),.12,.04,0xffcc66,1,14);
  for(let k=0;k<6;k++)spawnSprite(c.clone().add(new V3(rr(-1,1),-.3,rr(-1,1))),new V3(0,rr(.5,1.6),0),rr(2,3.2),.6,1.3,0xff7a1a,.6,-.2,glowTex,true,.2);
  muzzleLight.position.copy(c);muzzleLight.intensity=500;muzzleLight.color.set(0xff7722);GV.exp=.25;
  const dp=Math.hypot(P.x-x,P.z-z);P.shake=Math.max(P.shake,clamp(2.4-dp/10,0,2.4));sfx({f:60,fd:.4,d:1,n:1,lp:1400,v:1.1,pan:0,dist:dp*.4});sfx({f:0,d:1.4,n:.5,lp:500,v:.5,delay:.1,dist:dp*.4});
  if(dp<R&&segObs(x,z,P.x,P.z,Math.max(.8,y),P.y+1)<0)hurt(60*(1-dp/R),{x,z});
  for(const e of [...enemies]){const d=Math.hypot(e.x-x,e.z-z);if(d<R)damageEnemy(e,D*(1-d/R),false,'exploded')}
  for(const b of [...barrels])if(Math.hypot((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)<5)setTimeout(()=>explode(b),120);
  const cr=new THREE.Mesh(new THREE.PlaneGeometry(R*.75,R*.75).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:scorchTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6}));cr.rotation.y=Math.random()*6;cr.position.set(x,.025,z);levelGroup.add(cr);
}
function explode(o){
  if(o.dead)return;o.dead=true;const x=(o.x0+o.x1)/2,z=(o.z0+o.z1)/2;
  const i=obs.indexOf(o);if(i>=0)obs.splice(i,1);const j=obsMeshes.indexOf(o.mesh);if(j>=0)obsMeshes.splice(j,1);barrels.splice(barrels.indexOf(o),1);levelGroup.remove(o.mesh);buildGrid();dyn.dirty=true;
  boom(x,.8,z,7,160);
}
// ================= gadgets / popups / objectives =================
let popI=0;
function popup(txt,cls,p){let x=innerWidth*.5,y=innerHeight*.4;if(p){const q=p.clone().project(camera);if(q.z<1){x=(q.x*.5+.5)*innerWidth;y=(-q.y*.5+.5)*innerHeight}}
  const d=document.createElement('div');d.className='pop '+(cls||'');d.textContent=txt;d.style.left=clamp(x,60,innerWidth-60)+'px';d.style.top=(clamp(y,80,innerHeight-120)-(popI++%4)*24)+'px';$('hud').appendChild(d);setTimeout(()=>d.remove(),1100)}
const nadeGeo=new THREE.CylinderGeometry(.045,.045,.12,10),nadeM={frag:new THREE.MeshStandardMaterial({color:0x3d4a2f,roughness:.6,metalness:.4}),flash:new THREE.MeshStandardMaterial({color:0xa0a8b4,roughness:.4,metalness:.7})};
function throwGadget(kind){
  if(G.mode!=='play'||G.gadT>0)return;if(!SAVE.gad||!SAVE.gad[kind]){click(.2,500);return}SAVE.gad[kind]--;G.gadT=.7;save();
  const m=new THREE.Mesh(nadeGeo,nadeM[kind]);camera.getWorldDirection(_fw);m.position.copy(camera.position).addScaledVector(_fw,.5);m.position.y-=.12;scene.add(m);
  nades.push({m,kind,v:_fw.clone().multiplyScalar(16).add(new V3(P.vx,3.4,P.vz)),t:kind==='frag'?1.9:1.5});
  sfx({f:0,d:.18,n:.6,lp:2500,hp:600,v:.2});click(.2,700);GV.kick=Math.min(1.5,GV.kick+.5);updHUD();
}
function updNades(dt){
  for(let i=nades.length-1;i>=0;i--){const n=nades[i],p=n.m.position,a=p.clone();n.t-=dt;n.v.y-=18*dt;p.addScaledVector(n.v,dt);n.m.rotation.x+=dt*9;n.m.rotation.z+=dt*5;
    const tw=segObs(a.x,a.z,p.x,p.z,a.y,p.y);if(tw>=0){p.copy(a);n.v.x*=-.35;n.v.z*=-.35;tink(p,3)}
    const gh=groundAt(p.x,p.z,p.y)+.06;if(p.y<gh){p.y=gh;if(n.v.y<-1.8)tink(p,Math.abs(n.v.y));n.v.y*=-.4;n.v.x*=.62;n.v.z*=.62}
    if(n.t<=0){scene.remove(n.m);nades.splice(i,1);if(n.kind==='frag')boom(p.x,p.y,p.z,7.5,190);else flashBang(p)}}
}
function flashBang(p){
  spawnSprite(p,new V3(),.35,.6,8,0xffffff,1);spawnSprite(p,new V3(),.8,.4,4,0xbfe4ff,.8);sfx({f:0,d:.5,n:1,lp:9000,hp:1500,v:.7});
  const dx=p.x-P.x,dz=p.z-P.z,d=Math.hypot(dx,dz);
  if(d<14&&segObs(p.x,p.z,P.x,P.z,p.y,P.y+1.5)<0){camera.getWorldDirection(_fw);const fc=(_fw.x*dx+_fw.z*dz)/(d||1),k=clamp(1-d/14,.25,1)*(fc>-.2?1:.45),f=$('flashb');f.style.transition='none';f.style.opacity=k;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity '+(1+k*2.5)+'s ease-out';f.style.opacity=0}));sfx({f:3200,fd:.98,d:2,n:0,v:.07*k,type:'sine',delay:.05})}
  for(const e of enemies){const ed=Math.hypot(e.x-p.x,e.z-p.z);if(ed<18&&segObs(p.x,p.z,e.x,e.z,Math.max(.5,p.y),eyeH(e))<0){e.stun=Math.max(e.stun,4.2*(1-ed/22));e.state=e.nest?e.state:'investigate'}}
}
function objUpdate(dt){
  const o=G.obj,pr=$('prog');
  if(o==='hack'&&G.term){const d=Math.hypot(P.x-G.term.x,P.z-G.term.z),near=d<3.6&&P.y<1;G.hackNear=near;
    if(near&&(G.kb.KeyE||G.useT)){G.hack=Math.min(1,G.hack+dt/9);if(G.t-(G.hackSnd||0)>.25){G.hackSnd=G.t;sfx({f:900+G.hack*1800,fd:1,d:.07,n:0,v:.06,type:'square'})}}
    pr.classList.toggle('hide',!(near||G.hack>0&&G.hack<1));$('progt').textContent=near?(G.kb.KeyE||G.useT?'UPLOADING…':'HOLD E TO HACK'):'RETURN TO TERMINAL';$('progf').style.width=G.hack*100+'%';
    if(G.hack>=1)levelClear()}
  else if(o==='hold'){G.holdT-=dt;if(G.holdT<=0)levelClear()}
  else if(o==='hvt'){if(G.hvtDown)levelClear()}
}
function updCombo(dt){
  const cb=G.combo,el=$('cmb'),a=G.t-cb.t;
  if(cb.n>=2&&a<4){const m=Math.min(4,1+.25*(cb.n-1));$('cmbx').innerHTML=`x${m.toFixed(2)}<small>COMBO · ${cb.n}</small>`;$('cmbf').style.transform=`scaleX(${1-a/4})`;el.classList.add('on')}
  else{el.classList.remove('on');if(a>=4)cb.n=0}
  $('focus').style.opacity=G.slowT>0?1:0;
  const lk=enemies.some(e=>e.aimT>0&&e.laser&&e.laser.material.opacity>.5);if(lk&&G.t-P.lastHit>.7)$('dmg').style.opacity=.22+.18*Math.sin(G.t*18);else if(G.lockWas&&!lk&&G.t-P.lastHit>.7)$('dmg').style.opacity=0;G.lockWas=lk;
}
const fmtT=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0');
function calcStars(){
  const acc=G.tot.shots?G.tot.hits/G.tot.shots*100:0,o=G.obj,par=o==='elim'?25+6*G.targetKills:o==='hvt'?110:o==='hack'?120:0,t=G.runT,thr=o==='elim'?Math.max(3,Math.ceil(G.targetKills*.35)):8;
  return [o==='hold'?{k:'VITALS',v:Math.round(P.hp)+'%',t:'goal 50%',ok:P.hp>=50}:{k:'TIME',v:fmtT(t),t:'par '+fmtT(par),ok:t<=par},{k:'ACCURACY',v:Math.round(acc)+'%',t:'goal 35%',ok:G.tot.shots>2&&acc>=35},{k:'STYLE',v:String(G.style),t:'goal '+thr,ok:G.style>=thr}];
}
function damageEnemy(e,dmg,head,by){
  if(e.dead)return;if(e.T.armor&&!head)dmg*=1-e.T.armor*.55;e.hp-=dmg;e.hitF=.1;e.flinch=.35;e.fd=Math.random()<.5?-1:1;if(head)e.an.hitHead=.3;e.dmgRecent+=dmg*.4;e.lastDmgT=G.t;
  if(e.state==='patrol'||e.state==='investigate'){e.state='engage';e.aw=e.react;e.mem=8;e.ls={x:P.x,z:P.z};alertNearby(e)}
  if(e.hp<=0)killEnemy(e,head,by);
}
function hurt(d,from){
  if(G.mode!=='play')return;P.hp-=d;P.lastHit=G.t;P.shake=Math.max(P.shake,Math.min(1.2,d/12));
  const dm=$('dmg');dm.style.transition='none';dm.style.opacity=Math.min(1,.4+d/25);requestAnimationFrame(()=>{dm.style.transition='opacity .6s';dm.style.opacity=0});
  FX.uniforms.ab.value=Math.min(3,d/8);
  if(from){const a=Math.atan2(from.x-P.x,from.z-P.z),rel=-(a-(P.yaw+Math.PI));const el=$('dir').children[Math.round((((rel%6.2832)+6.2832)%6.2832)/.7854)%8];
    if(el){el.style.opacity=1;setTimeout(()=>el.style.opacity=0,500)}}
  sfx({f:110,fd:.4,d:.25,n:.6,lp:1200,v:.5});
  if(P.hp<=0){P.hp=0;die()}updHUD();
}
function die(){G.mode='dead';document.exitPointerLock?.();setTimeout(()=>showMenu('dead'),900)}
function levelClear(){
  if(G.mode!=='play')return;G.mode='clear';document.exitPointerLock?.();$('prog').classList.add('hide');
  const st=calcStars(),ns=st.filter(x=>x.ok).length;G.stars=st;G.starN=ns;
  const bonus=100+50*G.level+ns*40;G.cr+=bonus;G.bonus=bonus;SAVE.credits+=G.cr;SAVE.level=Math.max(SAVE.level,G.level+1);SAVE.best=Math.max(SAVE.best,G.level);SAVE.stars[G.level]=Math.max(SAVE.stars[G.level]||0,ns);save();
  for(const e of [...enemies])killSilently(e);
  toast('OPERATION COMPLETE',ns+'/3 STARS');sfx({f:440,fd:2,d:.5,n:0,v:.2,type:'triangle'});setTimeout(()=>showMenu('clear'),1800);
}
function dnum(p,v,head){const q=p.clone().project(camera);if(q.z>1)return;const d=document.createElement('div');d.className='dn'+(head?' hs':'');d.textContent=Math.round(v);d.style.left=(q.x*.5+.5)*innerWidth+'px';d.style.top=(-q.y*.5+.5)*innerHeight+'px';$('hud').appendChild(d);setTimeout(()=>d.remove(),700)}
function feed(h){const f=$('feed'),d=document.createElement('div');d.innerHTML=h;f.appendChild(d);setTimeout(()=>d.remove(),3500);while(f.children.length>5)f.firstChild.remove()}
function toast(t,s=''){const e=$('toast');e.innerHTML=t+(s?`<small>${s}</small>`:'');e.style.opacity=1;clearTimeout(toast.h);toast.h=setTimeout(()=>e.style.opacity=0,2400)}
// ================= weapon actions =================
function swapTo(id,force){
  if(!SAVE.own.includes(id)||(id===G.cur&&!force&&vm))return;if(id!==G.cur)G.last=G.cur;G.cur=id;G.relT=0;GV.rel=0;GV.draw=1;GV.cyc=0;GV.cycArm=0;buildVM(id);G.fireT=.35;G.ads=false;G.adsT=0;click(.15,900);sfx({f:0,d:.08,n:.4,lp:3000,hp:900,v:.15,delay:.12});updHUD();
}
function cycle(dir){const own=loadout();if(own.length<2)return;const i=own.indexOf(G.cur);swapTo(own[(i+dir+own.length)%own.length])}
function reload(){
  const id=G.cur;if(G.relT>0||ammo[id]>=ST[id].mag||reserve[id]<=0||G.mode!=='play')return;
  G.relT=ST[id].rel;GV.rel=0;G.ads=false;vm.dropped=false;
  const T=G.relT;sfx({f:0,d:.05,n:.5,lp:5000,hp:1200,v:.2});
  setTimeout(()=>{if(G.relT>0)click(.25,600)},T*220);setTimeout(()=>{if(G.relT>0){sfx({f:140,fd:.5,d:.08,n:.6,lp:1800,v:.3})}},T*660);setTimeout(()=>{if(G.relT>0)click(.3,1100)},T*850);updHUD();
}
const _fw=new V3(),_rt=new V3(),_up=new V3();
function fireWeapon(){
  if(G.mode!=='play')return;const id=G.cur,w=WDEF[id],s=ST[id];
  if(G.relT>0||G.fireT>0)return;
  if(ammo[id]<=0){if(reserve[id]>0)reload();else click(.2,500);G.fireT=.25;return}
  ammo[id]--;G.fireT=60/s.rpm;G.tot.shots++;
  ac();const q=s.quiet?.3:1;
  sfx({...w.snd,v:w.snd.v*q,lp:s.quiet?1300:w.snd.lp});sfx({f:0,d:.5,n:.22*q,lp:900,v:.22*q,delay:.05});
  if(!s.quiet)sfx({f:0,d:.7,n:.12,lp:600,v:.18,delay:.12+Math.random()*.05});
  const k=s.kick*(G.ads?.6:1)*(P.crouch>.5?.8:1)*(P.ground?1:1.5);
  P.rp+=k*.0085*(.8+Math.random()*.5);P.ry+=rr(-.6,.6)*k*.0045;GV.kick=Math.min(1.5,GV.kick+.55+w.kick*.12);GV.flash=s.quiet?0:s.flashLess?.55:1;
  P.shake=Math.max(P.shake,k*.08);GV.mbk=Math.min(1,(GV.mbk||0)+k*.1);G.spread=Math.min(.05,G.spread+k*.002);
  // muzzle (main-world)
  const U=vm.U,mp=vm.gun.localToWorld(U.muzzle.clone());flashSpr.position.copy(mp);
  const mw=mp.clone().applyMatrix4(camera.matrixWorld);
  if(!s.quiet){flashSpr.material.opacity=1;flashSpr.scale.setScalar((.28+Math.random()*.22+(w.cls==='shotgun'||id==='kr50'?.35:0))*(s.flashLess?.6:1));flashSpr.material.rotation=Math.random()*6;
    camera.getWorldDirection(_fw);muzzleLight.color.set(0xffaa44);muzzleLight.intensity=w.cls==='shotgun'||id==='kr50'?260:110;muzzleLight.position.copy(camera.position).addScaledVector(_fw,.9)}
  spawnSprite(mw,_fw.clone().multiplyScalar(2).add(new V3(rr(-.3,.3),rr(.2,.7),rr(-.3,.3))),rr(.8,1.4),.08,.55,0xcfcfcf,.25,-.4,smokeTex,false,1.4);
  // cycling / casings
  const cyc=id==='m870'||id==='kr50';
  if(cyc){GV.cycArm=G.t+(id==='kr50'?.45:.28);GV.cyc=0;GV.cycEj=false}
  else{const ep=vm.gun.localToWorld(U.eject.clone()).applyMatrix4(camera.matrixWorld);_rt.setFromMatrixColumn(camera.matrixWorld,0);_up.setFromMatrixColumn(camera.matrixWorld,1);
    spawnCasing(w.cal,ep,_rt.clone().multiplyScalar(rr(1.6,2.6)).addScaledVector(_up,rr(1.2,2.2)).addScaledVector(_fw,rr(-.6,.4)).add(new V3(P.vx*.5,0,P.vz*.5)));}
  // bullets
  updDyn();bulTargets=[...obsMeshes,...dyn.hit];
  const sp=(s.spr+G.spread*.5)*(G.ads?.3:1)*(P.crouch>.5?.8:1)*(1+Math.min(1,Math.hypot(P.vx,P.vz)/6)*(w.cls==='sniper'||w.cls==='dmr'?9:1.4))*(P.ground?1:2.4)*(P.slide>0?.5:1);
  camera.getWorldDirection(_fw);_rt.setFromMatrixColumn(camera.matrixWorld,0);_up.setFromMatrixColumn(camera.matrixWorld,1);
  for(let p=0;p<w.pel;p++){
    const a=rr(0,6.283),r=Math.sqrt(Math.random())*sp;
    const dir=_fw.clone().addScaledVector(_rt,Math.cos(a)*r).addScaledVector(_up,Math.sin(a)*r).normalize();
    ray.set(camera.position,dir);ray.far=70;const h=ray.intersectObjects(bulTargets,false)[0];const dh=h?h.distance:60;
    let o=mw.clone(),aim=camera.position.clone().addScaledVector(dir,Math.max(dh,1));if(dh<2.2)o=camera.position.clone().addScaledVector(dir,.3);
    const bd=aim.sub(o);const dist=Math.max(1,bd.length());bd.normalize();const sp2=s.vel*(w.cls==='shotgun'?rr(.9,1.05):1);const vel=bd.multiplyScalar(sp2);vel.y+=4.9*dist/sp2;
    spawnBullet(o,vel,s.dmg,id,s.rng*1.5,id==='kr50'||id==='de50'||id==='dmr14');
  }
  ray.far=200;
  // noise alert
  const rad=s.quiet?12:42;for(const e of enemies){if((e.state==='patrol')&&Math.hypot(e.x-P.x,e.z-P.z)<rad){e.state='investigate';e.ls={x:P.x,z:P.z};e.mem=6;e.rep=0}}
  if(ammo[id]===0&&reserve[id]>0)setTimeout(()=>{if(G.mode==='play')reload()},300);updHUD();
}
// ================= camera =================
function updateCamera(dt){
  const id=G.cur,wd=WDEF[id],s=ST[id];
  GV.kick=Math.max(0,GV.kick-dt*8);GV.flash=Math.max(0,GV.flash-dt*16);GV.draw=Math.max(0,GV.draw-dt*2.6);GV.mbk=Math.max(0,(GV.mbk||0)-dt*6);
  if(G.relT>0)GV.rel=clamp(1-G.relT/s.rel,0,1);else GV.rel=0;
  if(GV.cycArm&&G.t>GV.cycArm){GV.cyc+=dt/(id==='kr50'?.55:.4);
    if(!GV.cycEj&&GV.cyc>.45){GV.cycEj=true;const ep=vm.gun.localToWorld(vm.U.eject.clone()).applyMatrix4(camera.matrixWorld);_rt.setFromMatrixColumn(camera.matrixWorld,0);_up.setFromMatrixColumn(camera.matrixWorld,1);
      spawnCasing(wd.cal,ep,_rt.clone().multiplyScalar(rr(1.6,2.4)).addScaledVector(_up,rr(1.4,2.2)));sfx({f:0,d:.07,n:.7,lp:4000,hp:900,v:.25});click(.25,500)}
    if(GV.cyc>=1){GV.cyc=0;GV.cycArm=0}}
  // sway from look
  GV.swx=lerp(GV.swx,clamp(-P.ldx*1.4,-.045,.045),Math.min(1,dt*9));GV.swy=lerp(GV.swy,clamp(P.ldy*1.4,-.04,.04),Math.min(1,dt*9));
  const sp=Math.hypot(P.vx,P.vz),mvk=P.ground?clamp(sp/6,0,1.3):0;
  GV.bob+=dt*(P.ground?(2.2+sp*1.05)*(P.slide>0?0:1):1.2);
  const adsK=G.adsT;
  const bobx=Math.sin(GV.bob)*.02*mvk*(1-adsK*.85),boby=-Math.abs(Math.sin(GV.bob))*.034*mvk*(1-adsK*.85)+Math.sin(G.t*1.1)*.0015;
  // lean
  const lt=(G.kb.KeyE?1:0)-(G.kb.KeyQ?1:0)||G.leanT||0;GV.lean=lerp(GV.lean,lt,Math.min(1,dt*9));
  const eyeNow=P.eye*(1-P.crouch*.38)-(P.landDip||0)-(P.slide>0?.12:0)+boby;
  // breathing sway when scoped
  const zoomed=adsK>.5&&s.zoom>=1.6;
  if(G.kb.ShiftLeft&&G.ads&&GV.holdT>0){GV.holdT-=dt;GV.breath=lerp(GV.breath,.12,dt*5)}else{GV.breath=lerp(GV.breath,1,dt*3);if(!(G.kb.ShiftLeft&&G.ads))GV.holdT=Math.min(4,(GV.holdT??4)+dt*.7)}
  if(GV.holdT===undefined)GV.holdT=4;
  const bam=zoomed?GV.breath*.0014*s.zoom/2:GV.breath*.0003;
  const swx=Math.sin(G.t*1.3)*bam+Math.sin(G.t*2.9)*bam*.4,swy=Math.sin(G.t*1.7+1)*bam*1.2;
  const shk=P.shake*.012;
  // camera position with lean offset (collision aware)
  _rt.setFromMatrixColumn(camera.matrixWorld,0);_rt.y=0;if(_rt.lengthSq()>.001)_rt.normalize();
  const lp={x:P.x+_rt.x*GV.lean*.55,z:P.z+_rt.z*GV.lean*.55};if(Math.abs(GV.lean)>.05)pushOut(lp,.2,P.y);
  camera.position.set(lp.x,P.y+eyeNow,lp.z);
  const lateral=(G.kb.KeyD?1:0)-(G.kb.KeyA?1:0)+mv.x;
  GV.roll=lerp(GV.roll,-lateral*.012*clamp(sp/5,0,1)+(P.slide>0?.06:0)-GV.lean*.2+(P.wkick||0)+(P.wslide?.03:0),Math.min(1,dt*8));
  camera.rotation.set(P.pitch+swy+rr(-shk,shk)+(P.rpv||0),P.yaw+P.ry+swx+rr(-shk,shk),GV.roll+bobx*.3+rr(-shk,shk)*.5);
  const pf=camera.aspect<1.2?clamp(1+(1.2-camera.aspect)*.55,1,1.4):1;
  const baseFov=(78+P.sprint*8+(P.slide>0?8:0)+clamp(sp-5.5,0,5)*.6)*pf,zoom=lerp(1,s.zoom,adsK);
  camera.fov=lerp(camera.fov,baseFov/zoom+GV.kick*1.1,.35);camera.updateProjectionMatrix();
  const ax=Math.min(1,camera.aspect/1.5);gunCam.fov=lerp(62+(1-ax)*22,48,adsK);gunCam.updateProjectionMatrix();
  sun.position.copy(camera.position).addScaledVector(sun.userData.dir,90);sun.target.position.copy(camera.position);sun.target.updateMatrixWorld();
  camera.updateMatrixWorld(true);
  updateVM(dt,P,adsK,P.sprint,bobx,boby);
  // gun position tweak for portrait
  gunRoot.position.x=gunRoot.position.x*ax+.06*(1-ax)*(1-adsK);gunRoot.scale.setScalar(.7+.3*ax);
  gunRoot.updateMatrixWorld(true);
  if(GV.flash>0&&vm.U.muzzle){flashSpr.position.copy(vm.gun.localToWorld(vm.U.muzzle.clone()))}
  flashSpr.material.opacity=GV.flash;muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*(GV.exp>0?3000:3600));GV.exp=Math.max(0,(GV.exp||0)-dt);
  $('scope').style.opacity=vm.scoped&&adsK>.8?1:0;$('xh').style.opacity=adsK>.5?0:1;
  const spr=(s.spr+G.spread*.5)*(innerHeight/2)/Math.tan(camera.fov*Math.PI/360)*(1+Math.min(1,sp/6))*(1-adsK*.6)+GV.kick*7;const xi=$('xh').children;
  xi[0].style.transform=`translateY(${-6-spr}px)`;xi[1].style.transform=`translateY(${6+spr}px)`;xi[2].style.transform=`translateX(${-6-spr}px) rotate(90deg)`;xi[3].style.transform=`translateX(${6+spr}px) rotate(90deg)`;
  // motion blur from camera rotation
  const vf=camera.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*camera.aspect);
  let dy=P.yaw-(GV.pyaw??P.yaw),dp=P.pitch-(GV.ppitch??P.pitch);GV.pyaw=P.yaw;GV.ppitch=P.pitch;
  dy=clamp(dy,-.6,.6);dp=clamp(dp,-.6,.6);
  const dz=(v,t)=>Math.sign(v)*Math.max(0,Math.abs(v)-t);
  GV.mbx=lerp(GV.mbx||0,dz(-dy/hf,.004)*.45,.3);GV.mby=lerp(GV.mby||0,dz(dp/vf,.004)*.45,.3);
  FX.uniforms.mb.value.set(clamp(GV.mbx,-.014,.014),clamp(GV.mby,-.014,.014));
  FX.uniforms.rb.value=lerp(FX.uniforms.rb.value,P.sprint*.006+(P.slide>0?.01:0)+GV.mbk*.006+(GV.exp>0?.02:0),.2);
}

function updDyn(){if(!dyn.dirty)return;dyn.hit=[];for(const e of enemies)dyn.hit.push(...e.m.hit);dyn.dirty=false}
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
      else if(!p.whz&&Math.hypot(cx-P.x,cz-P.z)<1.7){p.whz=1;const rx=Math.cos(P.yaw)*(cx-P.x)-Math.sin(P.yaw)*(cz-P.z);crack(clamp(rx,-1,1),.32)} // whiz
    }
    if(dead){scene.remove(p.m);p.m.material.dispose();projs.splice(i,1)}
    else{p.m.position.copy(p.pos);p.m.lookAt(p.pos.clone().add(p.vel))}}
}
function updPickups(dt){for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];k.t+=dt;k.life-=dt;k.m.position.y=.6+Math.sin(k.t*3)*.1;k.m.rotation.y+=dt*2;
  if(k.life<=0){scene.remove(k.m);pickups.splice(i,1);continue}
  if(Math.hypot(P.x-k.x,P.z-k.z)<1.4&&Math.abs(P.y+.5-.6)<2.2){
    if(k.hp){if(P.hp>=100)continue;P.hp=Math.min(100,P.hp+35);feed('<b>+35</b> HEALTH')}
    else{for(const id of loadout()){if(reserve[id]===Infinity)continue;reserve[id]=Math.min(reserve[id]+Math.ceil(ST[id].mag),Math.round(WDEF[id].res*ST[id].mag/WDEF[id].mag*1.5))}feed('<b>+AMMO</b> resupplied')}
    sfx({f:500,fd:2,d:.2,n:0,v:.2});scene.remove(k.m);pickups.splice(i,1);updHUD()}}}

// ===== traversal: mantle / climb, wall slide, wall jump =====
function findLedge(){
  const R=P.hitR,fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),reach=P.ground?1.6:2.1,qx=P.x+fx*(R+.3),qz=P.z+fz*(R+.3);let best=null;
  for(const o of obs){
    if(o.h<P.y+.5||o.h>P.y+reach)continue;
    if(qx<o.x0-.05||qx>o.x1+.05||qz<o.z0-.05||qz>o.z1+.05)continue;
    const tx=(o.x1-o.x0>.7)?clamp(P.x+fx*(R+.85),o.x0+.35,o.x1-.35):(o.x0+o.x1)/2,tz=(o.z1-o.z0>.7)?clamp(P.z+fz*(R+.85),o.z0+.35,o.z1-.35):(o.z0+o.z1)/2;
    let blocked=false;for(const o2 of obs){if(o2!==o&&o2.h>o.h+.1&&tx>o2.x0-.3&&tx<o2.x1+.3&&tz>o2.z0-.3&&tz<o2.z1+.3&&o2.h<o.h+2.2){blocked=true;break}}
    if(!blocked&&(!best||o.h<best.h))best={h:o.h,tx,tz}
  }
  return best;
}
function startMantle(L){const rise=L.h-P.y;P.mant={t:0,dur:rise<1.0?.3:.5,x0:P.x,y0:P.y,z0:P.z,x1:L.tx,y1:L.h,z1:L.tz};P.vx=P.vz=P.vy=0;sfx({f:0,d:.2,n:.5,lp:1400,hp:300,v:.2})}
function findWall(){
  const R=P.hitR;let best=null,bd=R+.22;
  for(const o of obs){if(o.h<P.y+1.1)continue;const cx=clamp(P.x,o.x0,o.x1),cz=clamp(P.z,o.z0,o.z1);let dx=P.x-cx,dz=P.z-cz;const d=Math.hypot(dx,dz);
    if(d<bd&&d>1e-4){bd=d;best={nx:dx/d,nz:dz/d}}}
  if(P.x>AR-.62)best={nx:-1,nz:0};else if(P.x<-AR+.62)best={nx:1,nz:0};else if(P.z>AR-.62)best={nx:0,nz:-1};else if(P.z<-AR+.62)best={nx:0,nz:1};
  return best;
}

// ===== player full-body model (shadow caster, mirror-ready) =====
let PB=null;const PBs={ph:0,lvx:0,lvz:0,sp:0,amp:0,crouch:0,aim:1,pitch:0,headYaw:0,flinch:0,flinchDir:1,reload:0,t:0,fireKick:0,hitHead:0};
function setPlayerBodyVisible(v){if(PB)setBodyVisible(PB,v);PB&&(PB.want=v)}
function updPlayerBody(dt){
  if(!PB||PB.gunId!==G.cur){const w=PB&&PB.want;if(PB)disposeBody(PB);try{PB=buildPlayerBody(G.cur)}catch(err){console.warn('player body',err);PB=null;return}scene.add(PB.root);if(w)setBodyVisible(PB,true)}
  const sp=Math.hypot(P.vx,P.vz),a=PBs;a.t+=dt;a.sp=sp;a.amp=sp>.15?Math.min(.5,.05+sp*.11):0;if(sp>.2&&P.ground)a.ph+=dt*sp*6.283/(4*Math.max(.1,a.amp));
  const c=Math.cos(P.yaw),s=Math.sin(P.yaw),yaw=P.yaw+Math.PI;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);a.lvx=P.vx*fz-P.vz*fx;a.lvz=P.vx*fx+P.vz*fz;
  a.crouch=Math.max(P.crouch,P.slide>0?1:0);a.aim=G.ads?1:.85;a.pitch=clamp(-P.pitch,-.5,.5);a.reload=G.relT>0?1-G.relT/ST[G.cur].rel:0;a.fireKick=Math.max(0,GV.kick);
  PB.root.position.set(P.x,P.y-(P.mant?0:0),P.z);PB.root.rotation.set(0,yaw,0);
  poseEnemy(PB,a,dt);
}

function update(dt){
  G.t+=dt;G.fireT=Math.max(0,G.fireT-dt);
  const id=G.cur,wd=WDEF[id];
  // look
  P.ldx=look.dx;P.ldy=look.dy;P.yaw-=look.dx;P.pitch=clamp(P.pitch-look.dy,-1.5,1.5);look.dx=look.dy=0;
  // recoil recovery
  const rec=Math.min(1,dt*8);const rp=P.rp*rec;P.rp-=rp;P.pitch=clamp(P.pitch+rp*.55,-1.5,1.5);P.ry-=P.ry*rec;
  // crouch / slide
  const wantC=(G.kb.KeyC||G.kb.ControlLeft||G.crouchT)?1:0;
  let ix=(G.kb.KeyD?1:0)-(G.kb.KeyA?1:0)+mv.x,iz=(G.kb.KeyS?1:0)-(G.kb.KeyW?1:0)+mv.z;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const spdNow=Math.hypot(P.vx,P.vz);
  const sprinting=(G.kb.ShiftLeft||(touch&&il>.92))&&iz<-.3&&!G.ads&&!wantC&&G.relT<=0&&P.crouch<.5;
  if(wantC&&!P.wasC&&P.ground&&spdNow>6&&!P.slide){P.slide=.75;sfx({f:0,d:.5,n:.35,lp:1200,v:.3})}P.wasC=wantC;
  if(P.slide>0){P.slide-=dt;P.slideT=G.t;if(!wantC||spdNow<2.5)P.slide=0}
  P.crouch=lerp(P.crouch,wantC?1:0,Math.min(1,dt*10));
  P.sprint=lerp(P.sprint,sprinting?1:0,Math.min(1,dt*6));
  let tgt=5.0*ST[id].spd*(1+.55*P.sprint)*(1-.45*P.crouch)*(G.ads?.55:1)*(G.relT>0?.9:1);
  const c=Math.cos(P.yaw),s=Math.sin(P.yaw);
  const wx=ix*c+iz*s,wz=-ix*s+iz*c;
  const accel=P.ground?(P.slide>0?2:55):9,fr=P.ground?(P.slide>0?1.6:10):.4;
  if(il>.01&&P.slide<=0){P.vx+=(wx*tgt-P.vx)*Math.min(1,accel*dt/Math.max(tgt,1)*1.2);P.vz+=(wz*tgt-P.vz)*Math.min(1,accel*dt/Math.max(tgt,1)*1.2)}
  else{const k=Math.max(0,1-fr*dt);P.vx*=k;P.vz*=k}
  // jump
  P.coyote=P.ground?.12:P.coyote-dt;
  const spDown=!!(G.kb.Space||G.jumpT),spEdge=spDown&&!P.spPrev;P.spPrev=spDown;
  if(P.ground)P.wj=0;P.wjCd=Math.max(0,(P.wjCd||0)-dt);P.mantCd=Math.max(0,(P.mantCd||0)-dt);P.wkick=(P.wkick||0)*Math.max(0,1-dt*4);P.wslide=0;
  if(!P.mant&&spDown&&P.mantCd<=0){const L=findLedge();if(L){startMantle(L);P.jumped=true;G.jumpT=false}}
  if(!P.mant&&!P.ground&&P.coyote<=0){
    const W=findWall();
    if(W){
      const into=wx*-W.nx+wz*-W.nz;
      if(P.vy<-1.2&&(into>.3||il<.01)){P.vy=Math.max(P.vy,-3.0);P.wslide=1;if(G.t-(P.scrapeT||-9)>.14){P.scrapeT=G.t;sfx({f:0,d:.12,n:.5,lp:2600,hp:900,v:.12})}}
      if(spEdge&&P.wj<3&&P.wjCd<=0){
        {const lx=-Math.sin(P.yaw),lz=-Math.cos(P.yaw),dn=lx*W.nx+lz*W.nz;P.vx=W.nx*6+(lx-W.nx*dn)*3;P.vz=W.nz*6+(lz-W.nz*dn)*3}P.vy=7.4;P.wj++;P.wjCd=.22;P.jumped=true;G.jumpT=false;
        P.wkick=clamp((W.nx*c-W.nz*s)*.09,-.09,.09)*-1;P.landDip=-.05;sfx({f:0,d:.14,n:.4,lp:1500,v:.2});sfx({f:220,fd:1.8,d:.12,n:0,v:.1,type:'triangle'});
        if(!G.wjHint){G.wjHint=1;toast('WALL JUMP','kick off walls — up to 3 in a row')}
      }
    }
  }
  if(!P.mant&&(G.kb.Space||G.jumpT)&&P.coyote>0&&!P.jumped){P.vy=7.6;P.ground=false;P.coyote=0;P.jumped=true;G.jumpT=false;sfx({f:0,d:.1,n:.3,lp:900,v:.15})}if(!G.kb.Space)P.jumped=false;
  P.vy-=22*dt;P.x+=P.vx*dt;P.z+=P.vz*dt;P.y+=P.vy*dt;
  pushOut(P,P.hitR,P.y);P.x=clamp(P.x,-AR+.6,AR-.6);P.z=clamp(P.z,-AR+.6,AR-.6);
  const gh=groundAt(P.x,P.z,P.y);
  if(P.y<=gh){if(!P.ground&&P.vy<-5){P.landDip=Math.min(.25,-P.vy*.025);sfx({f:80,fd:.5,d:.12,n:.4,lp:600,v:.25})}P.y=gh;P.vy=0;P.ground=true}else if(P.y>gh+.05)P.ground=false;
  if(P.mant){const m=P.mant;m.t+=dt;const k=Math.min(1,m.t/m.dur),ez=x=>x*x*(3-2*x),ky=ez(Math.min(1,k/.7)),kx=ez(Math.max(0,(k-.4)/.6));
    P.x=lerp(m.x0,m.x1,kx);P.z=lerp(m.z0,m.z1,kx);P.y=lerp(m.y0,m.y1,ky);P.vx=P.vz=P.vy=0;P.ground=false;P.landDip=Math.sin(k*Math.PI)*.12;
    if(k>=1){P.mant=null;P.ground=true;P.y=m.y1;P.mantCd=.35;P.wj=0;sfx({f:70,fd:.5,d:.12,n:.4,lp:700,v:.22})}}
  P.landDip=(P.landDip||0)*Math.max(0,1-dt*9);
  // footsteps/bob
  const sp2=Math.hypot(P.vx,P.vz);if(P.ground&&sp2>1.5){P.step+=dt*sp2;const sl=sp2>7?2.4:sp2>4?2:1.5;if(P.step>sl){P.step=0;sfx({f:70+rr(0,20),fd:.5,d:.07,n:.5,lp:700,v:.1})}}
  // ads
  G.ads=G.adsHeld&&G.relT<=0&&G.mode==='play';G.adsT=lerp(G.adsT,G.ads?1:0,Math.min(1,dt*1.2/Math.max(.08,ST[id].ads)));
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
  const alive=enemies.length,want=Math.min(G.L.max+Math.floor(G.kills/20),G.L.max+2)+(G.obj==='hold'?3:0);
  G.spT=(G.spT||0)-dt;if(G.spT<=0&&alive<want&&G.kills+alive<G.targetKills+4){spawnEnemy();G.spT=G.L.rate*rr(.6,1.2)*(G.obj==='hold'?.7:1)}
  updProjs(dt);updPickups(dt);updCorpses(dt);updBullets(dt);updNades(dt);G.runT+=dt;G.gadT=Math.max(0,G.gadT-dt);objUpdate(dt);updCombo(dt);G.hudT-=dt;if(G.hudT<=0){G.hudT=.25;updHUD()}
  P.shake=Math.max(0,P.shake-dt*4);FX.uniforms.ab.value=Math.max(0,FX.uniforms.ab.value-dt*6);
  if(P.hp<35)FX.uniforms.hurt.value=lerp(FX.uniforms.hurt.value,1-P.hp/35,dt*5);else FX.uniforms.hurt.value=lerp(FX.uniforms.hurt.value,0,dt*5);
}
// ================= HUD =================
const stat=(id,k)=>ST[id][k];
const fmt=n=>String(Math.round(n));
let pipKey='';
function updHUD(){
  const id=G.cur,w=WDEF[id],s=ST[id],cur=ammo[id]??0;
  $('amw').textContent=w.full;
  $('amn').innerHTML=`${cur}<small> / ${reserve[id]===Infinity?'∞':reserve[id]}</small>`;
  $('amr').textContent=G.relT>0?'RELOADING':cur===0?(reserve[id]>0?'PRESS R':'NO AMMO'):cur<=s.mag*.25?'LOW AMMO':'';
  const at=attOf(id),names=SLOTS.map(([k])=>ATT[k].find(o=>o.id===at[k])).filter((o,i)=>o&&o.cost>0||(o&&SLOTS[i][0]==='optic'&&o.id!=='irons')).map(o=>o.n);
  $('amm').textContent=(w.auto?'AUTO':w.cls==='shotgun'||id==='kr50'?'MANUAL':'SEMI')+(names.length?' · '+names.join(' · '):'');
  // bullet pips
  const n=Math.min(s.mag,w.cls==='lmg'?30:s.mag>40?40:s.mag),on=Math.round(cur/s.mag*n),key=id+n+':'+on;
  if(key!==pipKey){pipKey=key;const cls=w.cal==='12'?'sh':w.cls==='sniper'||w.cal==='50'?'bg':'';$('pips').innerHTML=Array.from({length:n},(_,i)=>`<i class="${cls}${i<on?' on':''}"></i>`).join('')}
  $('hpn').textContent=fmt(P.hp);$('hpf').style.width=P.hp+'%';$('hpf').className=P.hp<30?'lo':P.hp<60?'mid':'';
  {const o=G.obj;let big=G.kills,sm='/'+G.targetKills,fr=G.kills/G.targetKills,ot='ELIMINATION';
    if(o==='hvt'){const h=G.hvt,hp=h&&!h.dead?h.hp/h.maxhp:0;big=Math.ceil(hp*100)+'%';sm='';fr=1-hp;ot='HVT TAKEDOWN · '+G.kills+' KIA'}
    else if(o==='hack'){big=Math.round(G.hack*100)+'%';sm='';fr=G.hack;ot=G.term?'HACK TERMINAL · '+(G.hackNear?'HOLD E':Math.round(Math.hypot(P.x-G.term.x,P.z-G.term.z))+'m'):'HACK TERMINAL'}
    else if(o==='hold'){big=Math.max(0,Math.ceil(G.holdT))+'s';sm='';fr=1-G.holdT/G.holdMax;ot='HOLDOUT · '+G.kills+' KIA'}
    $('sc').innerHTML=`${big}<small>${sm}</small>`;$('obj').textContent=ot;$('barf').style.width=clamp(fr,0,1)*100+'%'}
  $('crn').textContent=SAVE.credits+G.cr;$('gd').innerHTML=`<span>G FRAG <b>${SAVE.gad.frag}</b></span><span>F FLASH <b>${SAVE.gad.flash}</b></span>`;
  $('lvn').textContent=`OP ${String(G.level).padStart(2,'0')} · ${G.L.name}`;
  [...$('wl').children].forEach((el,i)=>{el.classList.toggle('a',loadout()[i]===G.cur)});
}
let hpT=0;function updHUDhp(){hpT-=1;if(hpT<=0){hpT=6;$('hpn').textContent=fmt(P.hp);$('hpf').style.width=P.hp+'%';$('hpf').className=P.hp<30?'lo':P.hp<60?'mid':''}}
// compass
const cc=$('compass').getContext('2d');
function drawCompass(){const w=480,h=40;cc.clearRect(0,0,w,h);const brg=((-P.yaw*180/Math.PI)%360+360)%360,ppd=w/110;
  cc.font='700 15px Rajdhani,"Arial Narrow",sans-serif';cc.textAlign='center';
  for(let a=-60;a<=60;a+=5){const d=Math.round((brg+a)/5)*5,off=(d-brg)*ppd+w/2;const dn=((d%360)+360)%360;if(off<8||off>w-8)continue;
    const maj=dn%90===0,mid=dn%45===0,ten=dn%15===0;
    const al=1-Math.abs(off-w/2)/(w/2);cc.fillStyle=`rgba(226,214,176,${.25+al*.75})`;
    cc.fillRect(off-.5,maj?6:ten?12:16,1.2,maj?10:ten?6:3);
    if(maj||mid){cc.fillStyle=maj?`rgba(255,${dn===0?120:225},${dn===0?90:176},${.4+al*.6})`:`rgba(226,214,176,${.3+al*.5})`;cc.fillText(({0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'})[dn],off,maj?35:33)}}
  const mk=[];if(G.hvt&&!G.hvt.dead)mk.push([G.hvt.x,G.hvt.z,'#ffb23d']);if(G.term&&G.obj==='hack')mk.push([G.term.x,G.term.z,'#2de2ff']);
  for(const [x,z,col] of mk){const bb=Math.atan2(x-P.x,-(z-P.z))*180/Math.PI,off=(((bb-brg+540)%360)-180)*ppd+w/2;if(off<10||off>w-10)continue;cc.fillStyle=col;cc.beginPath();cc.moveTo(off,14);cc.lineTo(off+6,22);cc.lineTo(off,30);cc.lineTo(off-6,22);cc.fill()}
  cc.fillStyle='#2de2ff';cc.beginPath();cc.moveTo(w/2-5,0);cc.lineTo(w/2+5,0);cc.lineTo(w/2,8);cc.fill()}
// radar (CRT)
const rc=$('radar').getContext('2d');let sweep=0;
function drawRadar(){const s=224,c=s/2,R=26;rc.clearRect(0,0,s,s);rc.fillStyle='rgba(5,12,20,.82)';rc.fillRect(0,0,s,s);
  rc.strokeStyle='rgba(45,226,255,.22)';rc.lineWidth=1.5;for(const r of [c*.33,c*.66,c-2]){rc.beginPath();rc.arc(c,c,r,0,7);rc.stroke()}rc.beginPath();rc.moveTo(c,0);rc.lineTo(c,s);rc.moveTo(0,c);rc.lineTo(s,c);rc.stroke();
  sweep=(sweep+.045)%6.283;const g=rc.createConicGradient?rc.createConicGradient(sweep-1.6,c,c):null;if(g){g.addColorStop(0,'rgba(45,226,255,0)');g.addColorStop(.25,'rgba(45,226,255,.35)');g.addColorStop(.26,'rgba(45,226,255,0)');g.addColorStop(1,'rgba(45,226,255,0)');rc.fillStyle=g;rc.beginPath();rc.arc(c,c,c-2,0,7);rc.fill()}
  for(const e of enemies){const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz);if(d>R*1.2)continue;
    const a=Math.atan2(dx,dz)-P.yaw+Math.PI,rx=-Math.sin(a)*Math.min(d,R)/R*c,ry=Math.cos(a)*Math.min(d,R)/R*c;
    const aware=e.state==='engage'||e.state==='cover'||e.state==='flank';rc.fillStyle=e.hvt?'#ffb23d':aware?'#ff3d8b':'#46e08a';rc.shadowColor=rc.fillStyle;rc.shadowBlur=8;rc.beginPath();rc.arc(c+rx,c-ry,aware?6:4.5,0,7);rc.fill();rc.shadowBlur=0}
  for(const [x,z,col] of [...(G.term&&G.obj==='hack'?[[G.term.x,G.term.z,'#2de2ff']]:[])]){const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-P.yaw+Math.PI,k=Math.min(d,R)/R*(c-8);rc.fillStyle=col;rc.shadowColor=col;rc.shadowBlur=8;rc.beginPath();const px=c-Math.sin(a)*k,py=c-Math.cos(a)*k;rc.moveTo(px,py-7);rc.lineTo(px+6,py);rc.lineTo(px,py+7);rc.lineTo(px-6,py);rc.fill();rc.shadowBlur=0}
  rc.fillStyle='#e8ffff';rc.beginPath();rc.moveTo(c,c-9);rc.lineTo(c+6,c+7);rc.lineTo(c,c+3);rc.lineTo(c-6,c+7);rc.fill();
  rc.strokeStyle='rgba(0,0,0,.25)';rc.lineWidth=1;for(let y=0;y<s;y+=4){rc.beginPath();rc.moveTo(0,y);rc.lineTo(s,y);rc.stroke()}}

// ================= flow =================
function startLevel(n){
  const L=LEVELS[(n-1)%LEVELS.length];
  G.level=n;G.obj=L.obj;G.targetKills=L.obj==='elim'?10+5*(n-1):9999;G.kills=0;G.cr=0;G.tot={shots:0,hits:0,hs:0,k:0};G.hack=0;G.hvtDown=false;G.hvt=null;G.holdMax=G.holdT=L.hold?L.hold+5*Math.floor((n-1)/5):0;G.runT=0;G.style=0;G.combo={n:0,t:-9};G.slowT=0;G.ts=1;G.gadT=0;
  SAVE.gad=SAVE.gad||{frag:2,flash:2};buildLevel(n);camera.clearViewOffset();
  Object.assign(P,{mant:null,wj:0,wkick:0,x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,crouch:0,slide:0,rp:0,ry:0,shake:0,ground:true});
  for(const id of WORDER){recalc(id);ammo[id]=ST[id].mag;reserve[id]=id==='m9'?Infinity:Math.round(WDEF[id].res*ST[id].mag/WDEF[id].mag)}
  G.relT=0;G.spT=1.5;G.adsT=0;const lo=loadout();if(!lo.includes(G.cur))G.cur=lo[0];
  for(const k of ['sprint'])P[k]=0;GV.lean=0;GV.holdT=4;
  swapTo(G.cur,true);
  $('wl').innerHTML=lo.map((id,i)=>`<div class="ws" data-i="${i}"><b>${i+1}</b>${WDEF[id].n}</div>`).join('');
  [...$('wl').children].forEach((el,i)=>el.onpointerdown=e=>{e.stopPropagation();swapTo(lo[i])});
  G.mode='play';$('ov').classList.add('hide');$('ov').classList.remove('armory');$('hud').classList.remove('hide');if(touch)$('tc').classList.remove('hide');
  $('prog').classList.add('hide');$('cmb').classList.remove('on');$('focus').style.opacity=0;$('flashb').style.opacity=0;
  setView(false);updHUD();toast(`OPERATION ${String(n).padStart(2,'0')}`,L.name+' — '+objShort(L,n));lock();resumeAudio();music();
  for(let i=0;i<3;i++)spawnEnemy();if(L.obj==='hvt')spawnEnemy('heavy',{hvt:true});
}
const objShort=(L,n)=>({elim:`ELIMINATE ${10+5*(n-1)} HOSTILES`,hvt:'TAKE DOWN THE WARLORD',hack:'HACK THE TERMINAL — HOLD E',hold:`HOLD FOR ${L.hold+5*Math.floor((n-1)/5)}s`})[L.obj];
const objDesc=(L,n)=>({elim:`ELIMINATION — neutralise ${10+5*(n-1)} hostiles.`,hvt:'HVT TAKEDOWN — kill the gold-marked warlord. Heavily armoured: flank him, use explosives or aim high.',hack:'HACK — hold <em>E</em> at the cyan-beam terminal until the upload completes. Defend it.',hold:`HOLDOUT — survive ${L.hold+5*Math.floor((n-1)/5)} seconds. Snipers hold the high towers.`})[L.obj];
function lock(){if(!touch)try{const p=canvas.requestPointerLock?.();p&&p.catch&&p.catch(()=>{})}catch(e){}}
function pause(){if(G.mode!=='play')return;G.mode='pause';showMenu('pause')}
const rank=l=>['PRIVATE','CORPORAL','SERGEANT','LIEUTENANT','CAPTAIN','MAJOR','COLONEL'][Math.min(6,Math.floor((l-1)/2))];
const stamp=(t,c='')=>`<div class="stamp ${c}">${t}</div>`;
const starsHtml=(n,big)=>`<div class="starsr"${big?' style="font-size:34px"':''}>${[0,1,2].map(i=>`<i class="${i<n?'on':''}">★</i>`).join('')}</div>`;
const thumbC={};
function gunThumb(id){
  const key=id+JSON.stringify(attOf(id));if(thumbC[key])return thumbC[key];
  try{const W=300,H=120,rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.UnsignedByteType}),sc=new THREE.Scene(),g=buildGun(id,attOf(id));
    sc.add(g);g.rotation.y=-Math.PI/2;sc.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new V3()),c=bb.getCenter(new V3());g.position.sub(c);sc.updateMatrixWorld(true);
    sc.environment=studioTex;sc.environmentIntensity=1.2;const dl=new THREE.DirectionalLight(0xffffff,2.2);dl.position.set(1,2,3);sc.add(dl);
    const asp=W/H,w=Math.max(sz.x*1.12,sz.y*1.12*asp),cam=new THREE.OrthographicCamera(-w/2,w/2,w/2/asp,-w/2/asp,.1,20);cam.position.set(0,0,5);
    const pr=renderer.getRenderTarget(),pc=renderer.getClearColor(new THREE.Color()),pa=renderer.getClearAlpha();
    renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(sc,cam);
    const buf=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,buf);renderer.setRenderTarget(pr);renderer.setClearColor(pc,pa);rt.dispose();
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d'),im=cx.createImageData(W,H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const si=((H-1-y)*W+x)*4,di=(y*W+x)*4;for(let k=0;k<3;k++)im.data[di+k]=255*Math.pow(buf[si+k]/255,1/2.2);im.data[di+3]=buf[si+3]}
    cx.putImageData(im,0,0);return thumbC[key]=cv}catch(e){return null}
}
function showMenu(kind){
  const ov=$('ov'),card=$('card');ov.classList.remove('hide','armory');$('hud').classList.toggle('hide',kind==='main');if(kind==='main'||kind==='shop')$('tc').classList.add('hide');
  card.className='card paper';if(kind!=='shop')setView(false);
  const cr=SAVE.credits,K=(k,t)=>`<div><b>${k}</b><span>${t}</span></div>`;
  const helpPC=`<div class="help">${[['WASD','move'],['MOUSE','aim'],['L-CLICK','fire'],['R-CLICK','iron sights'],['SHIFT','sprint · hold breath'],['C','crouch / slide'],['Q / E','lean · E hacks'],['SPACE','jump · climb · wall jump'],['R','reload'],['1-4 / WHEEL','weapons'],['G','frag grenade'],['F','flashbang'],['X','last weapon'],['ESC','pause']].map(a=>K(...a)).join('')}</div>`;
  const helpT=`<div class="help">${[['STICK','move (far = sprint)'],['DRAG','aim'],['FIRE / AIM','buttons'],['FRAG','grenade'],['USE','hack terminal'],['DUCK','crouch / slide']].map(a=>K(...a)).join('')}</div>`;
  const help=touch?helpT:helpPC,nn=n=>String(n).padStart(2,'0');
  if(kind==='main'){
    const L=LEVELS[(SAVE.level-1)%LEVELS.length],lo=loadout(),pw=WDEF[lo[0]];
    card.innerHTML=`<div class="fold-tab">TACTICAL FIELD OPERATIONS</div><div class="logo">SUPERSHOT</div><div class="sub">${rank(SAVE.level)} · FUNDS $${cr} · ARMS ${SAVE.own.length}/${WORDER.length}</div>
    <div class="brief"><b>OP ${nn(SAVE.level)} · ${L.name}</b><span>${objDesc(L,SAVE.level)}</span>${starsHtml(SAVE.stars[SAVE.level]||0)}</div>
    <div class="thumb" id="th"><canvas width="300" height="120"></canvas><div><b>${pw.full}</b><span>LOADOUT · ${lo.map(k=>WDEF[k].n).join(' · ')}</span><br><span>OPEN ARMORY ▸</span></div></div>
    <div class="btns"><button class="btn big" id="b1">${SAVE.level>1?'DEPLOY · OP '+nn(SAVE.level):'DEPLOY'}</button><button class="btn g" id="b2">ARMORY</button>${SAVE.level>1?'<button class="btn g" id="b3">NEW SERVICE FILE</button>':''}</div>
    <details class="drawer"><summary>CONTROLS</summary>${help}</details>`;
    {const t=gunThumb(lo[0]),cv=card.querySelector('.thumb canvas');if(t)cv.getContext('2d').drawImage(t,0,0);else cv.style.display='none'}
    $('b1').onclick=()=>{resumeAudio();startLevel(SAVE.level)};$('b2').onclick=$('th').onclick=()=>{resumeAudio();openArmory('main')};if($('b3'))$('b3').onclick=()=>{SAVE={credits:300,own:['m9'],load:['m9'],att:{},attOwn:{},level:1,best:0,gad:{frag:2,flash:2},stars:{}};WORDER.forEach(recalc);G.cur='m9';save();showMenu('main')};
  }else if(kind==='pause'){
    card.innerHTML=`<div class="fold-tab">HOLD</div><h2>PAUSED</h2><div class="sub">OP ${nn(G.level)} · ${G.L.name}</div><div class="brief" style="text-align:left"><b>${objShort(G.L,G.level)}</b><span>${G.kills} hostiles down · $${SAVE.credits+G.cr} funds</span></div><div class="btns" style="justify-content:center"><button class="btn big" id="b1">RESUME</button><button class="btn g" id="br">RETRY</button><button class="btn g" id="b2">ARMORY</button><button class="btn g" id="b4">QUIT</button></div><details class="drawer" style="text-align:left"><summary>CONTROLS</summary>${help}</details>`;
    $('b1').onclick=resume;$('br').onclick=()=>startLevel(G.level);$('b2').onclick=()=>openArmory('pause');$('b4').onclick=()=>{G.mode='menu';showMenu('main')};
  }else if(kind==='dead'){
    const acc=G.tot.shots?Math.round(G.tot.hits/G.tot.shots*100):0;
    card.innerHTML=`<div class="stamp">K.I.A.</div><h2 class="red">KILLED IN ACTION</h2><div class="sub">OP ${nn(G.level)} · ${G.L.name}</div><div class="stats"><div><b>${G.kills}</b>KILLS</div><div><b>${acc}%</b>ACCURACY</div><div><b>${G.tot.hs}</b>HEADSHOTS</div><div><b>$${G.cr}</b>SALVAGED</div></div>
    <div class="btns" style="justify-content:center"><button class="btn big" id="b1">RETRY</button><button class="btn g" id="b2">ARMORY</button><button class="btn g" id="b4">MENU</button></div><div class="sub" style="margin:8px 0 0">ENTER — RETRY</div>`;
    SAVE.credits+=G.cr;G.cr=0;save();
    $('b1').onclick=()=>startLevel(G.level);$('b2').onclick=()=>openArmory('dead');$('b4').onclick=()=>{G.mode='menu';showMenu('main')};
  }else if(kind==='clear'){
    card.innerHTML=`<div class="stamp grn">MISSION COMPLETE</div><h2>OPERATION ${nn(G.level)} CLEAR</h2><div class="sub">${G.L.name}</div>${starsHtml(G.starN,1)}
    <div class="rate">${G.stars.map(r=>`<div class="${r.ok?'ok':''}">${r.ok?'★ ':''}${r.k}<b>${r.v}</b>${r.t}</div>`).join('')}</div>
    <div class="stats"><div><b>${G.kills}</b>KILLS</div><div><b>${G.tot.hs}</b>HEADSHOTS</div><div><b>+$${G.cr}</b>EARNED</div><div><b>$${SAVE.credits}</b>FUNDS</div></div>
    <div class="btns" style="justify-content:center"><button class="btn big" id="b1">NEXT OPERATION · ${nn(G.level+1)}</button><button class="btn g" id="br">RETRY</button><button class="btn g" id="b2">ARMORY</button><button class="btn g" id="b4">MENU</button></div><div class="sub" style="margin:8px 0 0">ENTER — NEXT · R — RETRY</div>`;
    $('b1').onclick=()=>startLevel(G.level+1);$('br').onclick=()=>startLevel(G.level);$('b2').onclick=()=>openArmory('clear');$('b4').onclick=()=>{G.mode='menu';showMenu('main')};
  }
}
function resume(){if(G.mode!=='pause')return;
  for(const id of WORDER)if(SAVE.own.includes(id)){recalc(id);ammo[id]=Math.min(ammo[id]??0,ST[id].mag);if(reserve[id]===undefined)reserve[id]=id==='m9'?Infinity:WDEF[id].res}
  const lo=loadout();if(!lo.includes(G.cur))G.cur=lo[0];
  $('wl').innerHTML=lo.map((id,i)=>`<div class="ws" data-i="${i}"><b>${i+1}</b>${WDEF[id].n}</div>`).join('');[...$('wl').children].forEach((el,i)=>el.onpointerdown=e=>{e.stopPropagation();swapTo(lo[i])});
  swapTo(G.cur,true);G.mode='play';camera.clearViewOffset();$('ov').classList.add('hide');$('hud').classList.remove('hide');if(touch)$('tc').classList.remove('hide');lock();resumeAudio();updHUD()}

// ================= studio env (guns + armory) =================
function studioEnv(){
  const s=new THREE.Scene();s.background=new THREE.Color(0x060605);
  const panel=(w,h,c,i,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  panel(9,4,0xfff1dc,7,-6,6,5);panel(12,1.4,0xffffff,5,0,3.5,-8);panel(2.5,7,0xaec8ff,3.5,8,2,2);panel(10,2,0xffd9a0,2.5,3,-1,8);panel(16,16,0x4a3a28,.5,0,-6,0);
  pmrem=pmrem||new THREE.PMREMGenerator(renderer);return pmrem.fromScene(s,.03).texture;
}
const studioTex=studioEnv();gunScene.environment=studioTex;gunScene.environmentIntensity=1;
// ================= 3D armory =================
const arScene=new THREE.Scene(),arCam=new THREE.PerspectiveCamera(32,1,.05,50);
arScene.background=new THREE.Color(0x14160e);arScene.fog=new THREE.Fog(0x14160e,5,12);
{const tbl=new THREE.Mesh(new THREE.BoxGeometry(6,.12,3),new THREE.MeshStandardMaterial({map:ctex(256,(g,s)=>{g.fillStyle='#4a3a28';g.fillRect(0,0,s,s);for(let i=0;i<260;i++){g.strokeStyle=`rgba(${20+Math.random()*40|0},${12+Math.random()*25|0},5,${.15+Math.random()*.3})`;g.lineWidth=1+Math.random()*2.5;g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.bezierCurveTo(s*.3,y+rr(-6,6),s*.7,y+rr(-6,6),s,y+rr(-4,4));g.stroke()}},3,1.5),roughness:.7}));tbl.position.y=-.6;tbl.receiveShadow=true;arScene.add(tbl);
 const wall=new THREE.Mesh(new THREE.PlaneGeometry(14,6),new THREE.MeshStandardMaterial({map:ctex(256,(g,s)=>{g.fillStyle='#2c3320';g.fillRect(0,0,s,s);for(let x=0;x<s;x+=32){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,0,3,s)}speckle(g,s,6000,.3,20,90);stains(g,s,10,'rgba(0,0,0,.4)')},4,2),roughness:.9}));wall.position.set(0,1.2,-2.2);arScene.add(wall);
 const sp=new THREE.SpotLight(0xfff0d0,260,14,.55,.6,1.5);sp.position.set(-1.6,3.2,2.2);sp.target.position.set(0,0,0);sp.castShadow=true;sp.shadow.mapSize.set(1024,1024);arScene.add(sp,sp.target);
 const rim=new THREE.PointLight(0xff3d8b,28,10,1.6);rim.position.set(2,1.2,-1.4);const rim2=new THREE.PointLight(0x2de2ff,22,10,1.6);rim2.position.set(-2.2,1,-1.4);arScene.add(rim,rim2);arScene.add(new THREE.AmbientLight(0x34406a,.5),new THREE.DirectionalLight(0xffe8c8,1.1));
 const lamp=new THREE.Mesh(new THREE.ConeGeometry(.5,.35,20,1,true),new THREE.MeshStandardMaterial({color:0x2d3a22,side:THREE.DoubleSide,metalness:.5,roughness:.5}));lamp.position.set(-1.6,3.3,2.2);arScene.add(lamp)}
const AM={id:'m9',slot:'optic',rot:0,drag:false,gun:null,pivot:new THREE.Group(),focus:new V3(),tf:new V3(),zk:1,len:1.3,fz:1};
arScene.add(AM.pivot);
function arBuild(){
  if(AM.gun)AM.pivot.remove(AM.gun);const att=attOf(AM.id);AM.gun=buildGun(AM.id,att);AM.gun.traverse(o=>{if(o.isMesh)o.castShadow=true});
  AM.pivot.add(AM.gun);AM.gun.position.set(0,0,0);AM.gun.scale.setScalar(1);AM.pivot.rotation.set(0,0,0);AM.pivot.updateMatrixWorld(true);
  let bb=new THREE.Box3().setFromObject(AM.gun),sz=bb.getSize(new V3());const k=1.3/Math.max(sz.x,sz.z);AM.gun.scale.setScalar(k);
  AM.pivot.updateMatrixWorld(true);bb=new THREE.Box3().setFromObject(AM.gun);const c=bb.getCenter(new V3());AM.gun.position.sub(c);
  AM.pivot.updateMatrixWorld(true);arFocus();
}
function arFocus(){
  const U=AM.gun.userData,s=AM.slot;AM.pivot.updateMatrixWorld(true);const lp=k=>U.pts&&U.pts[k]?AM.pivot.worldToLocal(AM.gun.localToWorld(U.pts[k].clone())):null;
  let f=null,z=1;
  if(s==='optic'){f=lp('optic');z=.62}else if(s==='muzzle'||s==='barrel'){f=lp('muzzle');z=.62}else if(s==='under'){f=lp('under')||lp('muzzle');z=.62}else if(s==='mag'){f=new V3(0,-.12,0);z=.7}else if(s==='stock'){f=new V3(-.4,0,0);z=.7}
  AM.tf.copy(f||new V3());AM.zk=z;
}
function setView(arm){rp1.scene=arm?arScene:scene;rp1.camera=arm?arCam:camera;rp2.enabled=!arm}
function openArmory(from){
  G.prevMode=G.mode;G.armFrom=from;G.mode='armory';arScene.environment=studioTex;arScene.environmentIntensity=1.1;setView(true);
  if(!SAVE.own.includes(AM.id))AM.id=SAVE.own[0];AM.focus.set(0,0,0);arBuild();armoryUI();$('ov').classList.remove('hide');$('ov').classList.add('armory');$('hud').classList.add('hide');$('tc').classList.add('hide');
}
function closeArmory(){
  setView(false);$('ov').classList.remove('armory');const f=G.armFrom;G.mode=f==='main'?'menu':f==='pause'?'pause':f;showMenu(f==='shop'?'main':f);
}
function updArmory(dt){
  G.t+=dt;const auto=AM.drag?0:Math.sin(G.t*.45)*.5;
  AM.pivot.rotation.y=-Math.PI/2+AM.rot+auto;AM.focus.lerp(AM.tf,Math.min(1,dt*4));AM.fz=lerp(AM.fz,AM.zk,Math.min(1,dt*4));
  const w=innerWidth,h=innerHeight,wide=w>900;arCam.aspect=w/h;
  const hf=2*Math.atan(Math.tan(arCam.fov*Math.PI/360)*arCam.aspect),frac=wide?.42:.9;
  const dist=clamp(1.3*AM.fz/(2*Math.tan(hf/2)*frac),1.2,9);
  AM.pivot.updateMatrixWorld(true);const fw=AM.pivot.localToWorld(AM.focus.clone());
  arCam.position.set(fw.x,fw.y+dist*.06,fw.z+dist);arCam.lookAt(fw.x,fw.y,fw.z);
  const L=$('card').querySelector('.ar-l'),R=$('card').querySelector('.ar-r');let ox=0,oy=0;
  if(L&&R){if(wide){ox=(R.offsetWidth-L.offsetWidth)/2}else{oy=-(L.offsetHeight-R.offsetHeight)/2}}
  arCam.setViewOffset(w,h,ox,oy,w,h);arCam.updateProjectionMatrix();
}
const BARCOL={DAMAGE:'#b9452c',RANGE:'#c9a24a',ACCURACY:'#8a9a58','FIRE RATE':'#c9a24a',MOBILITY:'#8a9a58',CONTROL:'#b9452c'};
const wepCost=id=>WDEF[id].price;
const attKey=(id,slot,a)=>id+'.'+slot+'.'+a;
const attOwned=(id,slot,o)=>o.cost===0||SAVE.attOwn[attKey(id,slot,o.id)];
function armoryUI(){
  const card=$('card');card.className='card ar';const id=AM.id,own=SAVE.own.includes(id),w=WDEF[id],at=attOf(id);
  const s=ST[id],base=computeStats(id,defAtt(id)),R=ratings(id,at),R0=ratings(id,defAtt(id));
  const inLoad=SAVE.load.includes(id);
  const list=WORDER.map(k=>{const o=SAVE.own.includes(k);return `<div class="gc ${k===id?'sel':''}" data-id="${k}"><div class="gn"><b>${WDEF[k].n}</b><span>${WDEF[k].full}</span></div><div class="gt ${o?(SAVE.load.includes(k)?'ld':'ow'):'pr'}">${o?(SAVE.load.includes(k)?'★ LOADOUT':'OWNED'):'$'+WDEF[k].price}</div></div>`}).join('');
  const slotTabs=SLOTS.map(([k,n],i)=>`<button class="tab ${k===AM.slot?'on':''}" data-slot="${k}">${n}<small>${ATT[k].find(o=>o.id===at[k])?.n||''}</small></button>`).join('');
  const opts=options(id,AM.slot).map(o=>{const eq=at[AM.slot]===o.id,ow=attOwned(id,AM.slot,o);const mods=Object.entries(o.mods).map(([k,v])=>{if(k==='zoom')return `${v}x ZOOM`;if(k==='quiet')return 'SILENT';if(k==='flashLess')return 'NO FLASH';const pct=Math.round((v-1)*100);const good=(k==='kick'||k==='spr'||k==='rel'||k==='ads')?pct<0:pct>0;return `<i class="${good?'mg':'mb'}">${pct>0?'+':''}${pct}% ${({dmg:'DMG',rng:'RANGE',kick:'RECOIL',spr:'SPREAD',spd:'MOBILITY',rel:'RELOAD',ads:'ADS TIME',mag:'MAG',vel:'VELOCITY'})[k]||k}</i>`}).join('');
    return `<div class="op ${eq?'eq':''}" data-op="${o.id}"><div><b>${o.n}</b><span>${o.desc||''}</span><div class="mods">${mods}</div></div><div class="ob">${eq?'EQUIPPED':ow?'EQUIP':'$'+o.cost}</div></div>`}).join('');
  const bars=Object.keys(R).map(k=>`<div class="bar"><span>${k}</span><div><u style="width:${R0[k]}%"></u><b style="width:${R[k]}%;background:${BARCOL[k]}"></b></div></div>`).join('');
  card.innerHTML=`<div class="ar-l paper"><div class="ar-h">ARMORY<small>$${SAVE.credits}</small></div><div class="gl">${list}</div><div class="gad"><h4>GADGETS</h4><div class="gl"><div class="gc gk" data-gad="frag"><div class="gn"><b>FRAG GRENADE</b><span>owned ${SAVE.gad.frag}/6 · key G</span></div><div class="gt pr">$75</div></div><div class="gc gk" data-gad="flash"><div class="gn"><b>FLASHBANG</b><span>owned ${SAVE.gad.flash}/6 · key F</span></div><div class="gt pr">$50</div></div></div></div></div>
  <div class="ar-c"><div class="ar-title"><b>${w.full}</b><span>${w.cls.toUpperCase()} · ${w.cal==='12'?'12 GA':w.cal==='556'?'5.56mm':w.cal==='762'?'7.62mm':w.cal==='57'?'5.7mm':w.cal==='50'?'.50 AE':'9mm'}</span></div><div class="ar-hint">DRAG TO ROTATE</div></div>
  <div class="ar-r paper"><div class="wd">${w.desc}</div>
  ${own?`<div class="tabs">${slotTabs}</div><div class="ops">${opts}</div>`:`<div class="locked">${stamp('LOCKED','red')}<button class="btn" data-buy="1" ${SAVE.credits<w.price?'disabled':''}>REQUISITION · $${w.price}</button></div>`}
  <div class="bars">${bars}</div>
  <div class="foot">${own?`<button class="btn ${inLoad?'':'g'}" data-load="1">${inLoad?'★ IN LOADOUT':'ADD TO LOADOUT'}</button>`:''}<button class="btn g" id="bb">BACK</button></div></div>`;
  card.querySelectorAll('[data-gad]').forEach(el=>el.onclick=()=>{const k=el.dataset.gad,c=k==='frag'?75:50;if((SAVE.gad[k]||0)>=6){toastAr('MAX 6');return}if(SAVE.credits<c){toastAr('INSUFFICIENT FUNDS');return}SAVE.credits-=c;SAVE.gad[k]=(SAVE.gad[k]||0)+1;save();click(.3,1200);armoryUI()});
  card.querySelectorAll('.gc:not(.gk)').forEach(el=>el.onclick=()=>{AM.id=el.dataset.id;AM.slot='optic';click(.2,1000);arBuild();armoryUI()});
  card.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>{AM.slot=el.dataset.slot;click(.15,800);arFocus();armoryUI()});
  card.querySelectorAll('[data-op]').forEach(el=>el.onclick=()=>{const o=ATT[AM.slot].find(x=>x.id===el.dataset.op);if(!o)return;
    if(!attOwned(id,AM.slot,o)){if(SAVE.credits<o.cost){toastAr('INSUFFICIENT FUNDS');return}SAVE.credits-=o.cost;SAVE.attOwn[attKey(id,AM.slot,o.id)]=1;sfx({f:0,d:.08,n:.7,lp:5000,hp:1500,v:.25})}
    attOf(id)[AM.slot]=o.id;recalc(id);save();click(.3,1300);sfx({f:0,d:.1,n:.5,lp:3000,hp:800,v:.2,delay:.05});arBuild();armoryUI()});
  const bu=card.querySelector('[data-buy]');if(bu)bu.onclick=()=>{if(SAVE.credits>=w.price){SAVE.credits-=w.price;SAVE.own.push(id);if(SAVE.load.length<4)SAVE.load.push(id);save();click(.3,900);armoryUI()}};
  const ld=card.querySelector('[data-load]');if(ld)ld.onclick=()=>{if(inLoad){if(SAVE.load.length<=1){toastAr('NEED AT LEAST ONE WEAPON');return}SAVE.load=SAVE.load.filter(k=>k!==id)}else{if(SAVE.load.length>=4){toastAr('LOADOUT FULL (4)');return}SAVE.load.push(id)}save();click(.25,1000);armoryUI()};
  $('bb').onclick=closeArmory;
}
function toastAr(t){const e=document.createElement('div');e.className='artoast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),1400)}
{let lx=0;const c=$('c');
 addEventListener('pointerdown',e=>{if(G.mode!=='armory')return;if(e.target.closest('.paper,.btn'))return;AM.drag=true;lx=e.clientX});
 addEventListener('pointermove',e=>{if(G.mode==='armory'&&AM.drag){AM.rot+=(e.clientX-lx)*.012;lx=e.clientX}});
 addEventListener('pointerup',()=>AM.drag=false)}

// ================= input =================
addEventListener('keydown',e=>{G.kb[e.code]=true;resumeAudio();
  if(G.mode==='dead'||G.mode==='clear'){if(e.code==='Enter'||e.code==='Space'){const b=$('b1');b&&b.click();e.preventDefault()}else if(e.code==='KeyR'){const b=$('br')||$('b1');b&&b.click()}return}
  if(G.mode!=='play')return;if(e.code==='KeyG')throwGadget('frag');if(e.code==='KeyF')throwGadget('flash');
  if(e.code==='KeyR')reload();if(/^Digit[1-4]$/.test(e.code)){const w=loadout()[+e.code[5]-1];if(w)swapTo(w)}if(e.code==='KeyX')swapTo(G.last);if(e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>G.kb[e.code]=false);
addEventListener('wheel',e=>{if(G.mode==='play')cycle(e.deltaY>0?1:-1)},{passive:true});
addEventListener('pointerdown',resumeAudio);
document.addEventListener('pointerlockerror',()=>{G.nolock=true;if(G.mode==='play')toast('CLICK + DRAG TO LOOK','mouse capture unavailable')});
addEventListener('mousedown',e=>{if(G.mode!=='play')return;if(!document.pointerLockElement){if(!G.nolock)return;G.mdown=true;lock()}if(e.button===0){G.fireHeld=true}if(e.button===2)G.adsHeld=true});
addEventListener('mouseup',e=>{G.mdown=false;if(e.button===0)G.fireHeld=false;if(e.button===2)G.adsHeld=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(document.pointerLockElement||(G.nolock&&G.mdown&&G.mode==='play')){const k=.0022*(camera.fov/78);look.dx+=e.movementX*k;look.dy+=e.movementY*k}});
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
  hold('rel',reload,()=>{});hold('jmp',()=>G.jumpT=true,()=>{});hold('crh',()=>G.crouchT=!G.crouchT,()=>{});hold('nxt',()=>cycle(1),()=>{});hold('pz',pause,()=>{});hold('gfr',()=>throwGadget('frag'),()=>{});hold('use',()=>G.useT=true,()=>G.useT=false);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&!NP)pause()});


// ================= loop =================
let last=performance.now(),errN=0;
buildVM('m9');
const NOMB=()=>{FX.uniforms.mb.value.set(0,0);FX.uniforms.rb.value=0};
function frame(now){
  requestAnimationFrame(frame);
  try{
  const raw=Math.min(.033,(now-last)/1000);let dt=raw;last=now;
  FX.uniforms.time.value=(now/1000)%100;
  if(G.mode==='play'){G.slowT=Math.max(0,G.slowT-raw);G.ts=lerp(G.ts,G.slowT>0?.42:1,.15);dt*=G.ts}else G.ts=1;
  if(G.mode!=='menu'&&camera.view&&camera.view.enabled){camera.clearViewOffset();camera.updateProjectionMatrix()}
  if(G.mode==='play'){update(dt);updPlayerBody(dt);updateCamera(dt);drawRadar();drawCompass()}
  else if(G.mode==='armory'){updArmory(dt);NOMB()}
  else{G.t+=dt;NOMB();
    if(G.mode==='menu'){const a=G.t*.07,r=25+Math.sin(G.t*.13)*4;camera.position.set(Math.cos(a)*r,4.5+Math.sin(G.t*.21)*2.2,Math.sin(a)*r);camera.lookAt(Math.cos(a+.7)*5,2+Math.sin(G.t*.3),Math.sin(a+.7)*5);camera.fov=62;
      const w=innerWidth,h=innerHeight;camera.setViewOffset(w,h,w>900?-w*.17:0,0,w,h);camera.updateProjectionMatrix();sun.position.copy(camera.position).addScaledVector(sun.userData.dir,90);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld()}
    updCorpses(dt)}
  gunRoot.visible=G.mode==='play'||G.mode==='pause'||G.mode==='clear'||G.mode==='dead';
  if(rim){camera.getWorldDirection(_fw);_fw.y=0;if(_fw.lengthSq()>.01)_fw.normalize();rim.position.copy(camera.position).addScaledVector(_fw,70);rim.position.y+=22;rim.target.position.copy(camera.position)}
  if(G.mode!=='pause')updFx(raw);
  updSprites(dt);updCasings(dt);
  composer.render();
  }catch(e){if(errN++<6)console.error(e);if(errN===6){try{toast('RENDER ERROR','reload the page if the screen freezes')}catch(_){}}}
}
buildLevel(1);G.mode='menu';
showMenu('main');requestAnimationFrame(frame);window.__booted=true;
window.__G={setPlayerBodyVisible,get PB(){return PB},throwGadget,boom,spawnEnemy,nests,flick,calcStars,killEnemy,update,updateCamera,updProjs,updBullets,gunRoot,gunCam,gunScene,GV,G,P,enemies,obs,SAVE,ST,AM,startLevel,fireWeapon,swapTo,levelClear,scene,camera,renderer,openArmory,armoryUI,casings,pbul,dyn,ray,obsMeshes,ammo,reserve,loadout,buildVM,vm:()=>vm};
