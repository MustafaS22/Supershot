import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {WDEF,WORDER,SLOTS,ATT,options,defAtt,computeStats,ratings,M as GM} from './weapons.js';
import {progress,glb,tex} from './assets.js';
import {loadWeapons,staticGun,makeVM,vmReady} from './viewmodel.js';
import {loadSoldiers,buildSoldier,poseSoldier,startDeath,updDeath,buildPlayerBody,setBodyVisible,disposeBody} from './soldier.js';
import {LOOK,loadLevel,applySky,buildMap,renderMirror,cullFacades} from './level.js';
import {N8AOPass} from './vendor/N8AO.js';
import {loadAudio,attachAudio,playS} from './audio.js';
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
// Resolution follows the frame time: start sharp enough, drop fast when the GPU is behind, rise slowly.
const PR={max:SOFT?1:Math.min(devicePixelRatio,touch?1.5:2),min:.7,v:1,n:0,t:0,hold:0};PR.v=Math.min(PR.max,touch||SOFT?1:1.4);
renderer.setPixelRatio(PR.v);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),gunScene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(75,1,.05,400),gunCam=new THREE.PerspectiveCamera(60,1,.01,10);
camera.rotation.order='YXZ';scene.add(camera);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:HALF?THREE.HalfFloatType:THREE.UnsignedByteType,samples:(touch||SOFT)?0:4}));
const rp1=new RenderPass(scene,camera),rp2=new RenderPass(gunScene,gunCam);rp2.clear=false;rp2.clearDepth=true;
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.42,.6,1.15);bloom.enabled=!touch&&!SOFT;{const f=bloom.setSize.bind(bloom);bloom.setSize=(w,h)=>f(Math.max(2,w>>1),Math.max(2,h>>1))}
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
c*=1.-smoothstep(.1,.62,r)*.42;c*=1.+(h(vUv*vec2(1100.,700.))-.5)*.085;
c=mix(c,c*vec3(1.,.3,.3),hurt*smoothstep(.04,.45,r));gl_FragColor=vec4(c,1.);}`});
// A light cartoon touch over the realistic image: flat paint patches, soft light steps and thin ink on silhouettes.
const toon=new ShaderPass({uniforms:{tDiffuse:{value:null},dep:{value:null},px:{value:new THREE.Vector2()},w:{value:1},nf:{value:new THREE.Vector2(.05,400)},k:{value:1}},
vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform sampler2D tDiffuse,dep;uniform vec2 px,nf;uniform float w,k;varying vec2 vUv;
const vec3 Y=vec3(.299,.587,.114);
float iz(vec2 u){return (nf.y-texture2D(dep,u).x*(nf.y-nf.x))/(nf.x*nf.y);} // 1/distance: straight across any flat face, so only real edges bend it
void sec(vec2 s,inout vec3 best,inout float mv){vec3 m=vec3(0.);float a=0.,b=0.;
 for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 c=min(texture2D(tDiffuse,vUv+px*w*s*(vec2(i,j)*1.5+.25)).rgb,vec3(8.));float l=sqrt(dot(c,Y));m+=c;a+=l;b+=l*l;}
 float v=b*.25-a*a*.0625;if(v<mv){mv=v;best=m*.25;}}
void main(){vec3 c=texture2D(tDiffuse,vUv).rgb,q=c;float mv=1e9;
 sec(vec2(1.,1.),q,mv);sec(vec2(-1.,1.),q,mv);sec(vec2(1.,-1.),q,mv);sec(vec2(-1.,-1.),q,mv);
 c=mix(c,q,min(1.,.8*k));
 float l=max(dot(c,Y),1e-4),g=log2(l)*1.5,f=floor(g),t=(f+smoothstep(.3,.7,g-f))/1.5;
 c*=mix(1.,exp2(t)/l,.5*min(k,1.)*smoothstep(.004,.03,l));
 l=dot(c,Y);c=max(mix(vec3(l),c,1.+.28*k),0.);
 vec2 e=px*w*.8;float z=iz(vUv),a=iz(vUv+vec2(e.x,0.)),b=iz(vUv-vec2(e.x,0.)),d=iz(vUv+vec2(0.,e.y)),h=iz(vUv-vec2(0.,e.y));
 float n=max(z,max(max(a,b),max(d,h))),ed=(abs(a+b-2.*z)+abs(d+h-2.*z))/n;
 c=mix(c,c*.06,min(1.,.75*k)*smoothstep(.03,.12,ed)*(1.-smoothstep(30.,110.,1./n)));
 gl_FragColor=vec4(c,1.);}`});
// Contact shadows: this pass draws the world itself, then darkens creases and places where things touch.
const ao=new N8AOPass(scene,camera,4,4);Object.assign(ao.configuration,{transparencyAware:false,gammaCorrection:false,halfRes:true,depthAwareUpsampling:true,aoRadius:1.6,distanceFalloff:.8,intensity:3.2,aoSamples:12,denoiseSamples:6,denoiseRadius:8});ao.beautyRenderTarget.samples=(touch||SOFT)?0:4;
rp1.enabled=touch||SOFT;ao.enabled=!rp1.enabled;composer.addPass(ao);composer.addPass(rp1);composer.addPass(toon);composer.addPass(rp2);composer.addPass(bloom);composer.addPass(FX);composer.addPass(new OutputPass());
{const draw=composer.render.bind(composer);composer.render=()=>{if(G.mode!=='armory'){cullFacades(camera);renderMirror(renderer,scene,camera,!touch&&!SOFT)}
  toon.enabled=ao.enabled&&SAVE.set.toon>0;if(toon.enabled){const u=toon.uniforms,c=renderer.domElement;u.dep.value=ao.beautyRenderTarget.depthTexture;u.px.value.set(1/c.width,1/c.height);u.w.value=Math.max(1,c.height/900);u.nf.value.set(camera.near,camera.far);u.k.value=SAVE.set.toon}
  draw()}}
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
const clamp01=v=>clamp(v,0,1);
// soft sprite textures
const glowTex=ctex(64,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const smokeTex=ctex(64,(g,s)=>{for(let i=0;i<14;i++){const x=s/2+rr(-12,12),y=s/2+rr(-12,12),r=rr(8,20),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,s,s)}});
const holeTex=ctex(64,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(0,0,0,.95)');r.addColorStop(.3,'rgba(0,0,0,.8)');r.addColorStop(.6,'rgba(30,25,20,.35)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const flashTex=ctex(128,(g,s)=>{const c=s/2;const r=g.createRadialGradient(c,c,0,c,c,c);r.addColorStop(0,'#fff');r.addColorStop(.25,'rgba(255,220,120,.9)');r.addColorStop(1,'rgba(255,120,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s);g.translate(c,c);g.fillStyle='rgba(255,230,150,.9)';for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,-3);g.lineTo(c*.98,0);g.lineTo(0,3);g.fill()}});

// ================= audio =================
let AC,master,noiseBuf;
function ac(){if(AC)return AC;try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.6*SAVE.set.vol;
  const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const n=AC.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=380;const g=AC.createGain();g.gain.value=.05;n.connect(f).connect(g).connect(master);n.start();
  attachAudio(AC,master);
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
SAVE.gad=SAVE.gad||{frag:2,flash:2};SAVE.stars=SAVE.stars||{};SAVE.set={sens:1,fov:78,vol:1,toon:1,hud:1,dn:1,xc:'#ffffff',...SAVE.set};
const applySet=()=>{const r=document.documentElement.style;r.setProperty('--hs',SAVE.set.hud);r.setProperty('--xc',SAVE.set.xc)};applySet();
const save=()=>{try{localStorage.setItem('supershot4',JSON.stringify(SAVE))}catch(e){}};
const attOf=id=>SAVE.att[id]||(SAVE.att[id]=defAtt(id));
const ST={};const recalc=id=>{ST[id]=computeStats(id,attOf(id))};WORDER.forEach(recalc);
const loadout=()=>{const l=SAVE.load.filter(id=>SAVE.own.includes(id));return l.length?l:['m9']};

// ================= game state =================
const LEVELS=[
 {name:'Warehouse Yard',sub:'Dusk sweep',obj:'elim',sky:[0x10183a,0xff6b4a],sun:[0xff9a62,2.1,[-40,13,30]],fog:[0x40284a,.016],floor:'asphalt',ft:0xcfd2e0,wt:0x7d84a2,ex:1.05,max:6,rate:2.6,hp:1,acc:1,mix:{grunt:1},lamps:4,seed:11,dens:34,wall:'wall',fx:'dust',wet:.8,nests:0,ac:[0x2de2ff,0xff3d8b],signs:5},
 {name:'Harbor Lockdown',sub:'Take down the warlord',obj:'hvt',night:1,sky:[0x040813,0x1b3a6e],sun:[0x93b4ff,1.3,[-30,40,-20]],fog:[0x0b1830,.02],floor:'asphalt',ft:0xbfc6dc,wt:0x6f7b99,ex:1.25,max:7,rate:2.4,hp:1.1,acc:1,mix:{grunt:3,rusher:2,shield:1},lamps:5,seed:23,dens:36,wall:'brick',fx:'dust',wet:1,nests:1,ac:[0xffb23d,0x2de2ff],signs:6},
 {name:'Night Facility',sub:'Hack the mainframe',obj:'hack',night:1,sky:[0x02050d,0x132240],sun:[0x7a9aff,.9,[10,40,-10]],fog:[0x0a1424,.022],floor:'tile',ft:0xc8ccd2,wt:0x8d96a2,ex:1.35,max:8,rate:2.2,hp:1.15,acc:1.0,mix:{grunt:3,rusher:2,marksman:1,shield:1},lamps:5,seed:37,dens:38,wall:'wall',fx:'dust',wet:.5,nests:2,ac:[0x2de2ff,0x46e08a],signs:4},
 {name:'Skyline Rooftop',sub:'Hold the helipad',obj:'hold',hold:75,sky:[0x1b0a3a,0xff4f8a],sun:[0xff7ab0,1.6,[-20,16,40]],fog:[0x3a1440,.015],floor:'concrete',ft:0xb8b4c8,wt:0x8a7aa8,ex:1.0,max:8,rate:1.9,hp:1.2,acc:1.05,mix:{grunt:3,rusher:2,marksman:2,heavy:1,shield:1},lamps:4,seed:51,dens:32,wall:'wall',fx:'dust',wet:.3,nests:2,heli:1,roof:1,ac:[0xff3d8b,0xffb23d],signs:3},
 {name:'Old Quarter',sub:'Final trial',obj:'elim',night:1,sky:[0x04000b,0x2b0a45],sun:[0xff3fcc,.7,[-20,30,20]],fog:[0x14052a,.02],floor:'grid',ft:0xffffff,wt:0x7a6aa0,ex:1.5,max:9,rate:1.8,hp:1.3,acc:1.1,mix:{grunt:3,rusher:3,marksman:2,heavy:2,shield:2},lamps:6,seed:77,dens:34,wall:'metal',neon:true,fx:'rain',wet:1,nests:3,ac:[0xff2fd0,0x2fd0ff],signs:6}
];
const AR=44; // half arena
const P={x:0,z:0,y:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,eye:1.7,crouch:0,ground:true,lastHit:-9,slide:0,hitR:.38,sprint:0,rp:0,ry:0,shake:0,fovK:0,coyote:0,step:0,ldx:0,ldy:0};
const G={mode:'menu',level:1,L:LEVELS[0],kills:0,t:0,run:null,kb:{},fireHeld:false,ads:false,adsT:0,cur:'m9',last:'m9',relT:0,fireT:0,spread:0,tot:{shots:0,hits:0,hs:0,k:0},cr:0,targetKills:10,pumpT:0,shotsF:0,obj:'elim',hack:0,holdT:0,holdMax:1,runT:0,style:0,combo:{n:0,t:-9},slowT:0,ts:1,gadT:0,hudT:0};
let ammo={},reserve={};
const nests=[],flick=[],nades=[];let rainL,dustP;
const obs=[],obsMeshes=[],barrels=[],enemies=[],corpses=[],projs=[],pickups=[],dyn={hit:[],dirty:true};
let levelGroup=null,sun,hemi,lampLights=[],pmrem;
const ray=new THREE.Raycaster();ray.far=200;
const mv={x:0,z:0},look={dx:0,dy:0};
for(let i=0;i<8;i++){const d=document.createElement('i');d.style.transform=`rotate(${i*45}deg)`;$('dir').appendChild(d)}

// ================= particles / decals / tracers / casings =================
const FXT={mz:[],smoke:[],fire:[],spark:[],scorch:null};
async function loadFx(){const g=(k,l)=>Promise.all(l.map(n=>tex('fx/'+n,{srgb:true,repeat:false,flip:true}))).then(t=>{FXT[k]=t});
  await Promise.all([g('mz',['muzzle_01','muzzle_02','muzzle_03','muzzle_04']),g('smoke',['smoke_04','smoke_07','smoke_08']),g('fire',['flame_01','flame_04','fire_01']),g('spark',['spark_05','spark_06']),g('scorch',['scorch_01'])])}
const pickT=(a,d)=>a.length?a[(Math.random()*a.length)|0]:d;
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
  if(kind==='blood'){for(let i=0;i<7;i++)spawnSprite(p,new V3(rr(-2,2),rr(0,3),rr(-2,2)).addScaledVector(n,2),rr(.3,.7),.12,.3,0x8a0a0a,.9,10,pickT(FXT.smoke,smokeTex),false);return}
  decal(p,n);
  for(let i=0;i<5;i++)spawnSprite(p,new V3(rr(-1,1),rr(0,1.5),rr(-1,1)).addScaledVector(n,rr(1,4)),rr(.15,.35),.07,.02,0xffd27a,1,12);
  spawnSprite(p,n.clone().multiplyScalar(.4).add(new V3(0,.4,0)),rr(.5,.9),.2,.9,0xb8b2a6,.35,-.2,pickT(FXT.smoke,smokeTex),false,1.5);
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
function disposeGroup(g){g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.geometry&&!o.userData.shared&&!o.isSprite)o.geometry.dispose()})}
const darkM=new THREE.MeshStandardMaterial({color:0x2a2d32,metalness:.7,roughness:.5});
let KIT=null;
const PROP={};
// Everything a map needs before it can be built.
async function prepLevel(n){
  const m=(n-1)%LEVELS.length;
  await Promise.all([loadLevel(n),glb('prop/Barrel_01').then(g=>PROP.barrel=g.scene),glb('prop/medical_box').then(g=>PROP.med=g.scene),glb('prop/ammo_box').then(g=>PROP.ammo=g.scene),m===2&&glb('prop/utility_box_02').then(g=>PROP.term=g.scene)]);
}
function buildLevel(n){
  const L=G.L=LEVELS[(n-1)%LEVELS.length],K=LOOK[(n-1)%LOOK.length];
  if(levelGroup){scene.remove(levelGroup);disposeGroup(levelGroup)}
  for(const e of [...enemies])removeEnemy(e,true);for(const c of corpses)scene.remove(c.root);corpses.length=0;
  for(const p of projs)scene.remove(p.m);projs.length=0;for(const p of pickups)scene.remove(p.m);pickups.length=0;
  decals.forEach(d=>d.position.y=-50);
  obs.length=0;obsMeshes.length=0;barrels.length=0;nests.length=0;flick.length=0;G.term=null;lampLights.forEach(l=>scene.remove(l));lampLights=[];
  levelGroup=new THREE.Group();scene.add(levelGroup);seed=L.seed+n*3;
  if(!sun){sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;const s=sun.shadow;s.mapSize.set((touch||SOFT)?1024:2048,(touch||SOFT)?1024:2048);Object.assign(s.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:170});s.bias=-.0004;s.normalBias=.04;scene.add(sun,sun.target);hemi=new THREE.HemisphereLight(0xffffff,0x444444,.6);scene.add(hemi)}
  sun.color.set(K.sun[0]);sun.intensity=K.sun[1];sun.userData.dir=new V3(...K.sun[2]).normalize();
  hemi.color.set(K.hemi[0]);hemi.groundColor.set(K.hemi[1]);hemi.intensity=K.hemi[2];
  gunHemi.color.copy(hemi.color);gunHemi.groundColor.copy(hemi.groundColor);gunHemi.intensity=Math.max(.7,K.hemi[2]);gl1.color.copy(sun.color);gl1.intensity=Math.max(1.3,K.sun[1]*.75);
  renderer.toneMappingExposure=K.ex;scene.fog=new THREE.FogExp2(K.fog[0],K.fog[1]);
  applySky(n,scene,gunScene,renderer);
  KIT=buildMap(n,{group:levelGroup,obs,obsMeshes,nests,rnd,glowTex,wearTex:null,addLight:l=>{scene.add(l);lampLights.push(l)}});
  for(const [x,z] of KIT.bar||[])makeBarrel(x,z);
  if(KIT.term&&L.obj==='hack')buildTerminal(...KIT.term);
  if(KIT.heli)helipad(...KIT.heli);
  if(L.neon)signs(L);
  setupFx(L);buildGrid();dyn.dirty=true;
}

function buildTerminal(x,z){
  const tb=PROP.term.clone(true);tb.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.userData.shared=1}});tb.position.set(x,0,z);levelGroup.add(tb);
  const hb=new THREE.Mesh(new THREE.BoxGeometry(1,1.12,.5),new THREE.MeshBasicMaterial());hb.visible=false;hb.position.set(x,.56,z);levelGroup.add(hb);obs.push({x0:x-.5,x1:x+.5,z0:z-.25,z1:z+.25,h:1.12,mesh:hb});obsMeshes.push(hb);
  const cy=new THREE.Color(0x2de2ff).multiplyScalar(2.2);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.9,12),darkM);col.position.set(x,1.55,z);levelGroup.add(col);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.3,.02,8,32),new THREE.MeshBasicMaterial({color:cy}));ring.rotation.x=Math.PI/2;ring.position.set(x,1.8,z);levelGroup.add(ring);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,60,8,1,true),new THREE.MeshBasicMaterial({color:0x2de2ff,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.set(x,30,z);levelGroup.add(beam);
  const zone=new THREE.Mesh(new THREE.RingGeometry(3.3,3.6,40),new THREE.MeshBasicMaterial({color:cy,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));zone.rotation.x=-Math.PI/2;zone.position.set(x,.04,z);levelGroup.add(zone);
  flick.push({m:zone.material,mode:'pulse',base:.7,ph:0},{m:beam.material,mode:'pulse',base:.14,ph:1});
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
function signs(L){
  const words=['OPEN','BAR','HOTEL','24H','NOODLE','ARMS','CLUB','EXIT','SUPERSHOT','TAXI'];
  for(let i=0;i<(L.signs||0)+3;i++){const s=i%4,t=(rnd()-.5)*56,y=3.6+rnd()*1.6,col=L.ac[i%2],w=words[(rnd()*words.length)|0];
    if(s===0)neonSign(w,col,t,y,-AR+1,0);else if(s===1)neonSign(w,col,t,y,AR-1,Math.PI);else if(s===2)neonSign(w,col,-AR+1,y,t,Math.PI/2);else neonSign(w,col,AR-1,y,t,-Math.PI/2)}
}
function helipad(hx,hz){
    const c=ctex(256,(g,s)=>{g.fillStyle='#161a26';g.fillRect(0,0,s,s);g.strokeStyle='#ff4130';g.lineWidth=10;g.beginPath();g.arc(s/2,s/2,s/2-14,0,7);g.stroke();g.fillStyle='#ff4130';g.font='700 150px Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',s/2,s/2+8)});
    const m=new THREE.Mesh(new THREE.CircleGeometry(6,40),new THREE.MeshStandardMaterial({map:c,roughness:.55,metalness:.1,polygonOffset:true,polygonOffsetFactor:-5}));m.rotation.x=-Math.PI/2;m.position.set(hx,.025,hz);m.receiveShadow=true;levelGroup.add(m);
    for(let i=0;i<8;i++){const a=i/8*6.283,b=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.15,.1).multiplyScalar(3)}));b.position.set(hx+Math.cos(a)*6.3,.2,hz+Math.sin(a)*6.3);levelGroup.add(b);
      const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xff2a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.9}));gs.scale.set(1.6,1.6,1);gs.position.copy(b.position);levelGroup.add(gs);
      flick.push({m:gs.material,mode:'chase',i,n:8,base:.95},{m:b.material,mode:'chasec',i,n:8,c0:b.material.color.clone()})}
}
function setupFx(L){
  for(const o of [rainL,dustP])if(o){scene.remove(o);o.geometry.dispose()}rainL=dustP=null;
  if(L.fx==='rain'){const N=SOFT?260:650,a=new Float32Array(N*6),meta=[];for(let i=0;i<N;i++)meta.push([rr(-24,24),rr(0,26),rr(-24,24),rr(24,34)]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));rainL=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xa9c4ff,transparent:true,opacity:.3,depthWrite:false}));rainL.frustumCulled=false;rainL.userData.meta=meta;scene.add(rainL)}
  else{const N=SOFT?60:130,a=new Float32Array(N*3),meta=[];for(let i=0;i<N;i++)meta.push([rr(-22,22),rr(.3,9),rr(-22,22),rr(-.4,.4),rr(.1,.5)]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const em=L.fx==='ember';
    dustP=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex,color:em?0xff9a40:0xfff0dc,size:em?.28:.028,transparent:true,opacity:em?.9:.3,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));dustP.frustumCulled=false;dustP.userData={meta,em};scene.add(dustP)}
}
function updFx(dt){
  const c=G.mode==='menu'?camera.position:P,cx=c.x,cz=c.z;
  if(rainL){const a=rainL.geometry.attributes.position.array,m=rainL.userData.meta;for(let i=0;i<m.length;i++){const d=m[i];d[1]-=d[3]*dt;d[0]+=3*dt;if(d[1]<0){d[1]=rr(18,26);d[0]=rr(-24,24);d[2]=rr(-24,24)}
    const x=cx+d[0],z=cz+d[2],j=i*6;if(KIT&&KIT.roofs&&KIT.roofs.some(q=>x>q[0]&&x<q[1]&&z>q[2]&&z<q[3]&&d[1]<q[4])){a[j+1]=a[j+4]=-60;continue}a[j]=x;a[j+1]=d[1];a[j+2]=z;a[j+3]=x+.12;a[j+4]=d[1]+.8;a[j+5]=z+.03}rainL.geometry.attributes.position.needsUpdate=true}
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
const barrelGeo=new THREE.CylinderGeometry(.32,.32,.96,12),barrelMat=new THREE.MeshBasicMaterial({visible:false});let redM=null;
function makeBarrel(x,z){
  const m=new THREE.Mesh(barrelGeo,barrelMat);m.userData.shared=1;m.position.set(x,.48,z);levelGroup.add(m);
  const v=PROP.barrel.clone(true),bb=new THREE.Box3().setFromObject(v),k=.96/(bb.max.y-bb.min.y);v.scale.setScalar(k);v.position.set(-(bb.min.x+bb.max.x)/2*k,-.48-bb.min.y*k,-(bb.min.z+bb.max.z)/2*k);
  v.traverse(o=>{if(o.isMesh){if(!redM){redM=o.material.clone();redM.color.set(0xff5a3c);redM.emissive=new THREE.Color(0x2a0400)}o.material=redM;o.castShadow=o.receiveShadow=true;o.userData.shared=1}});v.rotation.y=x*3+z;m.add(v);
  const o={x0:x-.32,x1:x+.32,z0:z-.32,z1:z+.32,h:.96,mesh:m,barrel:true,hp:30};obs.push(o);obsMeshes.push(m);m.userData.barrel=o;barrels.push(o);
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
  m.scale.setScalar(1.05);m.position.copy(pos);m.rotation.set(rr(0,6),rr(0,6),rr(0,6));scene.add(m);
  casings.push({m,vel,spin:new V3(rr(-30,30),rr(-30,30),rr(-30,30)),rest:false,t:0,r:CAL[cal][1]*1.05,kind:'c'});
  while(casings.length>170){const c=casings.shift();scene.remove(c.m)}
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
    if(G.hitAny){const hm=$('hm'),kl=G.kills!==G.hmK;G.hmK=G.kills;hm.className='';void hm.offsetWidth;hm.className=kl?'kl on':G.hsAny?'hs on':'on';clearTimeout(G.hmT);G.hmT=setTimeout(()=>hm.classList.remove('on'),kl?240:130);G.hitAny=false;G.hsAny=false}}
  else if(bar){bar.hp-=b.dmg*.5;impact(h.point,n,'wall');if(bar.hp<=0)explode(bar)}
  else{impact(h.point,n,'wall');playS(['hitm1','hitm2','hitw'][(Math.random()*3)|0],{v:.16,rate:rr(.8,1.3),dist:b.dist*.6})}
}

// ================= weapon view model =================
const gunRoot=new THREE.Group();gunScene.add(gunRoot);
const gunHemi=new THREE.HemisphereLight(0xffffff,0x666666,1.2),gl1=new THREE.DirectionalLight(0xfff0dd,2.8);gunScene.add(gunHemi,gl1,gl1.target);
const flashSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex,color:0xffb868,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));flashSpr.scale.set(.5,.5,1);gunScene.add(flashSpr);
const muzzleLight=new THREE.PointLight(0xffaa44,0,16,2);scene.add(muzzleLight);
const GV={kick:0,kickT:0,bob:0,rel:0,flash:0,cyc:0,draw:1,swx:0,swy:0,svx:0,svy:0,lean:0,lt:0,breath:0,exp:0,roll:0,tilt:0};
let vm=null;
function buildVM(id){
  if(vm){gunRoot.remove(vm.g);vm=null}
  vm=makeVM(id,attOf(id));gunRoot.add(vm.g);vm.scoped=ST[id].zoom>=2.5;vm.shotD=Math.min(vm.R.act.shot?vm.R.act.shot.getClip().duration:.3,id==='m870'?.78:9);
  if(vm.has('draw'))vm.play('draw',.6);
}
const ensureW=async ids=>{const l=ids.filter(id=>!vmReady(id));if(l.length)await loadWeapons(l)};
const _iq=new THREE.Quaternion();
function updateVM(dt,P_,a,sprintK,bx,by){
  const v=vm,k=1-a*.86,run=v.has('run')?0:sprintK,dr=v.has('draw')?0:GV.draw*GV.draw,rl=G.relT>0?1:0,sp=P_.ground?clamp(Math.hypot(P_.vx,P_.vz)/4.6,0,1):0;
  gunRoot.position.set((GV.swx*.55+bx*.32)*k-.03*run,(GV.swy*.55-by*.25)*k-.05*run-.34*dr-(P_.landDip||0)*.12,GV.kick*(.03-.012*a));
  gunRoot.rotation.set(GV.kick*(.05-.036*a)+GV.swy*.7*k-run*.24-dr*.75,(-GV.swx*.9-bx*.3)*k+run*.42,(GV.swx*.8+bx*.4)*k-GV.lean*.16*k+run*.08);
  v.update(dt,{ads:a,move:P_.slide>0?0:sp,run:rl?0:sprintK});
  const sc=v.scoped&&a>.75;v.g.visible=!sc;
  _iq.copy(camera.quaternion).invert();gl1.position.copy(sun.userData.dir).applyQuaternion(_iq);if(gl1.position.z<.15)gl1.position.z=.15+(.15-gl1.position.z)*.4;gl1.position.y=Math.max(.35,gl1.position.y);gl1.position.multiplyScalar(5);
}
// ================= enemies (new model/anim) =================
const ET={
 grunt:{hp:70,spd:3.3,sc:1,burst:[3,5],int:.11,gap:[1.1,2.4],dmg:6,spread:.045,bs:90,rng:50,react:[.35,.8],pref:[12,22],pel:1,pts:1,mag:30,rel:2.4,gun:'ar76'},
 rusher:{hp:55,spd:5.4,sc:1,burst:[1,1],int:1.1,gap:[.8,1.4],dmg:4.5,spread:.1,bs:60,rng:16,react:[.25,.5],pref:[3,7],pel:6,pts:1,mag:7,rel:2.8,gun:'m870'},
 marksman:{hp:55,spd:2.7,sc:1,burst:[1,1],int:1,gap:[2.6,4],dmg:24,spread:.008,bs:160,rng:80,react:[.5,.9],pref:[28,45],pel:1,pts:1,laser:1,mag:5,rel:3,gun:'kr50'},
 heavy:{hp:230,spd:2.1,sc:1.1,burst:[8,12],int:.09,gap:[2,3.4],dmg:4,spread:.07,bs:80,rng:45,react:[.6,1],pref:[10,18],pel:1,pts:1,armor:.7,mag:80,rel:4.2,gun:'mg60'},
 shield:{hp:170,spd:2.4,sc:1,burst:[3,4],int:.13,gap:[1.2,2.2],dmg:5,spread:.06,bs:85,rng:34,react:[.4,.8],pref:[6,12],pel:1,pts:1,armor:.25,mag:30,rel:3,gun:'ar76'}
};
function buildEnemy(type){const m=buildSoldier(type);m.root.rotation.order='YXZ';return m}
function initAn(e){e.an={ph:Math.random()*6,lvx:0,lvz:0,sp:0,amp:0,crouch:0,aim:0,pitch:0,headYaw:0,flinch:0,flinchDir:1,reload:0,t:Math.random()*10,fireKick:0,hitHead:0};e.px=e.x;e.pz=e.z;e.ammo=e.T.mag;e.rl=0;e.vx=e.vz=0;e.fd=1}
function bark(e,txt){if(G.t-(G.barkT||-9)<2.2||Math.hypot(e.x-P.x,e.z-P.z)>48)return;G.barkT=G.t;feed(`<i class="bk">${cap(e.type)}:</i> “${txt}”`)}
const _mz=new V3();let vidN=0;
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
  playS({grunt:'ar76',rusher:'m870',marksman:'dmr14',heavy:'mg60',shield:'vx9'}[e.type],{v:e.type==='marksman'||e.type==='rusher'?.85:.62,rate:rr(.95,1.05),pan:-right/(dd||1),dist:dd,voice:e.vid||(e.vid='e'+(vidN++%10))});
  spawnSprite(pos,new V3(),.05,.55,.8,0xffd9a0,1,0,FXT.mz[(Math.random()*FXT.mz.length)|0]||glowTex);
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
  poseSoldier(m,a,dt,d);
  const hf=e.hitF>0?1:0,gw=e.glow||[0,0,0];for(const x of m.mats)if(x.emissive){const k=x.userData.gk??1;x.emissive.setRGB(Math.max(hf*.8,gw[0]*k),Math.max(hf*.1,gw[1]*k),gw[2]*k)}
  if(e.pend&&a.fireKick<.4){e.pend=0;if(d<40){const ep=m.gun.localToWorld(m.gun.userData.eject.clone());spawnCasing(WDEF[e.T.gun].cal,ep,new V3(Math.cos(e.yaw)*rr(1,2),rr(1.4,2.2),-Math.sin(e.yaw)*rr(1,2)))}}
}
function killEnemy(e,headshot,by){
  if(e.dead)return;e.dead=true;removeEnemy(e);
  const hd=e.hd||new V3(-Math.sin(e.yaw),0,-Math.cos(e.yaw)),fx=Math.sin(e.yaw),fz=Math.cos(e.yaw),dotF=hd.x*fx+hd.z*fz,side=hd.x*fz-hd.z*fx;
  let variant=dotF<-.45?0:dotF>.45?1:2;if(by==='exploded')variant=(Math.random()*3)|0;else if(headshot&&Math.random()<.4)variant=3;else if(Math.random()<.15)variant=3;
  const sl=by==='exploded'?3.5:headshot?1.2:2.2;
  if(e.marker)e.root.remove(e.marker);startDeath(e.m,rr(-.7,.7),by==='exploded'?2:rr(1.25,1.7));for(const x of e.m.mats)x.emissive.setRGB(0,0,0);corpses.push({root:e.root,t:0,e,var:variant,seed:Math.random(),vx:hd.x*sl,vz:hd.z*sl,side,y0:e.y||0});
  while(corpses.length>12){const c=corpses.shift();scene.remove(c.root)}
  if(e.laser)e.laser.material.opacity=0;
  const cb=G.combo,now=G.t;cb.n=now-cb.t<4?cb.n+1:1;cb.t=now;const mult=Math.min(4,1+.25*(cb.n-1));
  const base=10+(e.type==='heavy'?20:e.type==='marksman'||e.type==='shield'?15:0)+(e.hvt?150:0),sty=[];
  if(headshot)sty.push(['HEADSHOT',25]);if(G.t-(P.slideT||-9)<.9)sty.push(['SLIDE KILL',25]);if(!P.ground&&P.y>.3)sty.push(['MID-AIR',20]);if(by==='exploded')sty.push(['BLAST',15]);if(Math.hypot(e.x-P.x,e.z-P.z)>38)sty.push(['LONG SHOT',15]);
  const cr=Math.round((base+sty.reduce((q,x)=>q+x[1],0))*mult);G.cr+=cr;G.style+=sty.length+(cb.n>=3?1:0);
  G.kills++;G.tot.k++;if(headshot)G.tot.hs++;
  popup(Math.round(base*mult),e.hvt?'Warlord down':cap(e.type)+' down');sty.forEach(([nm,v],i)=>setTimeout(()=>popup(Math.round(v*mult),cap(nm),nm==='HEADSHOT'?'hs':''),110*(i+1)));
  if(cb.n>=2){P.hp=Math.min(100,P.hp+6)}
  if(cb.n>=4&&cb.n%4===0){G.slowT=.9;sfx({f:70,fd:.5,d:.5,n:0,v:.3,type:'sine'})}
  if(e.hvt)G.hvtDown=true;
  const bp=e.hdp||new V3(e.x,1.2,e.z);
  for(let i=0;i<9;i++)spawnSprite(bp,new V3(rr(-2,2),rr(0,3),rr(-2,2)).addScaledVector(hd,rr(1,3)),rr(.4,.9),.14,.4,0x7a0808,.9,9,pickT(FXT.smoke,smokeTex),false);
  const al=enemies[(Math.random()*enemies.length)|0];if(al&&Math.random()<.4)bark(al,'Man down!');
  dropPickup(e.x,e.z);sfx({f:600,fd:1.8,d:.15,n:0,v:.18,type:'sine'});setTimeout(()=>sfx({f:900,fd:1.5,d:.18,n:0,v:.14}),70);
  updHUD();if(G.obj==='elim'&&G.kills>=G.targetKills)levelClear();
}
function updCorpses(dt){for(let i=corpses.length-1;i>=0;i--){const c=corpses[i];c.t+=dt;updDeath(c.e.m,dt);
  const sl=Math.max(0,1-c.t*2);c.root.position.x+=c.vx*dt*sl;c.root.position.z+=c.vz*dt*sl;if(c.y0>0&&c.t<.9)c.root.position.y=c.y0;
  if(c.t>28){c.root.position.y-=dt*.4;if(c.t>31){scene.remove(c.root);corpses.splice(i,1)}}}}
function killSilently(e){removeEnemy(e,false);startDeath(e.m,0,1.4);corpses.push({root:e.root,t:0,e,var:0,seed:.5,vx:0,vz:0});e.dead=true}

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
  const mesh=new THREE.Group(),src=(hp?PROP.med:PROP.ammo).clone(true);src.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});mesh.add(src);
  mesh.position.set(x,0,z);mesh.rotation.y=rr(0,6);scene.add(mesh);const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:hp?0x9fffc0:0xffd9a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.16}));gl.position.y=.15;gl.scale.set(.9,.9,1);mesh.add(gl);
  pickups.push({m:mesh,hp,x,z,t:0,life:25});
}
// ================= barrels =================
const scorchTex=ctex(128,(g,sz)=>{const r=g.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);r.addColorStop(0,'rgba(0,0,0,.92)');r.addColorStop(.5,'rgba(8,6,5,.7)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,sz,sz);g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3;for(let i=0;i<14;i++){const a=Math.random()*6.28,l=sz*(.3+Math.random()*.2);g.beginPath();g.moveTo(sz/2+Math.cos(a)*sz*.18,sz/2+Math.sin(a)*sz*.18);g.lineTo(sz/2+Math.cos(a)*l,sz/2+Math.sin(a)*l);g.stroke()}});
function boom(x,y,z,R=7,D=160){
  const c=new V3(x,Math.max(.5,y),z);
  for(let k=0;k<14;k++)spawnSprite(c,new V3(rr(-5,5),rr(1,7),rr(-5,5)),rr(.6,1.2),.8,3.4,k<7?0xff8a2a:0xffd070,1,-1,pickT(FXT.fire,glowTex),true,1.2);
  for(let k=0;k<10;k++)spawnSprite(c,new V3(rr(-3,3),rr(1,5),rr(-3,3)),rr(1.5,3),1,5,0x2a2623,.7,-.5,pickT(FXT.smoke,smokeTex),false,1);
  for(let k=0;k<20;k++)spawnSprite(c,new V3(rr(-9,9),rr(2,10),rr(-9,9)),rr(.4,.9),.12,.04,0xffcc66,1,14);
  for(let k=0;k<6;k++)spawnSprite(c.clone().add(new V3(rr(-1,1),-.3,rr(-1,1))),new V3(0,rr(.5,1.6),0),rr(2,3.2),.6,1.3,0xff9a3a,.8,-.2,pickT(FXT.fire,glowTex),true,.2);
  muzzleLight.position.copy(c);muzzleLight.intensity=500;muzzleLight.color.set(0xff7722);GV.exp=.25;
  const dp=Math.hypot(P.x-x,P.z-z);P.shake=Math.max(P.shake,clamp(2.4-dp/10,0,2.4));playS('explo',{v:1,rate:.8,dist:dp*.4});playS('boom',{v:1.1,rate:rr(.9,1.05),dist:dp*.4});sfx({f:58,fd:.4,d:.9,n:.4,lp:900,v:.7,dist:dp*.4});
  if(dp<R&&segObs(x,z,P.x,P.z,Math.max(.8,y),P.y+1)<0)hurt(60*(1-dp/R),{x,z});
  for(const e of [...enemies]){const d=Math.hypot(e.x-x,e.z-z);if(d<R)damageEnemy(e,D*(1-d/R),false,'exploded')}
  for(const b of [...barrels])if(Math.hypot((b.x0+b.x1)/2-x,(b.z0+b.z1)/2-z)<5)setTimeout(()=>explode(b),120);
  const cr=new THREE.Mesh(new THREE.PlaneGeometry(R*.75,R*.75).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:FXT.scorch?FXT.scorch[0]:scorchTex,color:0x0a0806,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6}));cr.rotation.y=Math.random()*6;cr.position.set(x,.025,z);levelGroup.add(cr);
}
function explode(o){
  if(o.dead)return;o.dead=true;const x=(o.x0+o.x1)/2,z=(o.z0+o.z1)/2;
  const i=obs.indexOf(o);if(i>=0)obs.splice(i,1);const j=obsMeshes.indexOf(o.mesh);if(j>=0)obsMeshes.splice(j,1);barrels.splice(barrels.indexOf(o),1);levelGroup.remove(o.mesh);buildGrid();dyn.dirty=true;
  boom(x,.8,z,7,160);
}
// ================= gadgets / popups / objectives =================
function popup(cash,txt,cls){const f=$('kc'),d=document.createElement('div');if(cls)d.className=cls;d.innerHTML=`<b>+$${cash}</b>${txt}`;f.appendChild(d);setTimeout(()=>d.remove(),1500);while(f.children.length>5)f.firstChild.remove()}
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
    pr.classList.toggle('hide',!(near||G.hack>0&&G.hack<1));tx('progt',near?(G.kb.KeyE||G.useT?'Hacking':(touch?'Hold Use to hack':'Hold <kbd>E</kbd> to hack')):'Return to the terminal');$('progf').style.transform=`scaleX(${G.hack})`;
    if(G.hack>=1)levelClear()}
  else if(o==='hold'){G.holdT-=dt;if(G.holdT<=0)levelClear()}
  else if(o==='hvt'){if(G.hvtDown)levelClear()}
}
function updCombo(dt){
  const cb=G.combo,el=$('cmb'),a=G.t-cb.t;
  if(cb.n>=2&&a<4){const m=Math.min(4,1+.25*(cb.n-1));$('cmbx').innerHTML=`${['Double kill','Triple kill','Quad kill'][cb.n-2]||cb.n+' kill streak'}<small>${+m.toFixed(2)}x cash</small>`;$('cmbf').style.transform=`scaleX(${1-a/4})`;el.classList.add('on')}
  else{el.classList.remove('on');if(a>=4)cb.n=0}
  $('focus').style.opacity=G.slowT>0?1:0;
  const lk=enemies.some(e=>e.aimT>0&&e.laser&&e.laser.material.opacity>.5);if(lk&&G.t-P.lastHit>.7)$('dmg').style.opacity=.22+.18*Math.sin(G.t*18);else if(G.lockWas&&!lk&&G.t-P.lastHit>.7)$('dmg').style.opacity=0;G.lockWas=lk;
}
const fmtT=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0');
function calcStars(){
  const acc=G.tot.shots?G.tot.hits/G.tot.shots*100:0,o=G.obj,par=o==='elim'?25+6*G.targetKills:o==='hvt'?110:o==='hack'?120:0,t=G.runT,thr=o==='elim'?Math.max(3,Math.ceil(G.targetKills*.35)):8;
  return [o==='hold'?{k:'HEALTH',v:Math.round(P.hp)+'%',t:'goal 50%',ok:P.hp>=50}:{k:'TIME',v:fmtT(t),t:'par '+fmtT(par),ok:t<=par},{k:'ACCURACY',v:Math.round(acc)+'%',t:'goal 35%',ok:G.tot.shots>2&&acc>=35},{k:'STYLE POINTS',v:String(G.style),t:'goal '+thr,ok:G.style>=thr}];
}
function damageEnemy(e,dmg,head,by){
  if(e.dead)return;if(e.T.armor&&!head)dmg*=1-e.T.armor*.55;e.hp-=dmg;e.hitF=.1;e.flinch=.35;e.fd=Math.random()<.5?-1:1;if(head)e.an.hitHead=.3;e.dmgRecent+=dmg*.4;e.lastDmgT=G.t;
  if(e.state==='patrol'||e.state==='investigate'){e.state='engage';e.aw=e.react;e.mem=8;e.ls={x:P.x,z:P.z};alertNearby(e)}
  if(e.hp<=0)killEnemy(e,head,by);
}
function hurt(d,from){
  if(G.mode!=='play')return;P.hp-=d;P.lastHit=G.t;P.shake=Math.max(P.shake,Math.min(1.2,d/12));
  const dm=$('dmg');dm.style.transition='none';dm.style.opacity=Math.min(1,.4+d/25);requestAnimationFrame(()=>{dm.style.transition='opacity .6s';dm.style.opacity=0});
  FX.uniforms.ab.value=Math.min(.8,d/30);
  if(from){const a=Math.atan2(from.x-P.x,from.z-P.z),rel=-(a-(P.yaw+Math.PI));const el=$('dir').children[Math.round((((rel%6.2832)+6.2832)%6.2832)/.7854)%8];
    if(el){el.style.opacity=1;setTimeout(()=>el.style.opacity=0,500)}}
  sfx({f:110,fd:.4,d:.25,n:.6,lp:1200,v:.5});
  if(P.hp<=0){P.hp=0;die()}updHUD();
}
function die(){G.mode='dead';document.exitPointerLock?.();setTimeout(()=>showMenu('dead'),900)}
function levelClear(){
  if(G.mode!=='play')return;G.mode='clear';G.slowT=1.3;document.exitPointerLock?.();$('prog').classList.add('hide');
  const st=calcStars(),ns=st.filter(x=>x.ok).length;G.stars=st;G.starN=ns;
  const bonus=100+50*G.level+ns*40;G.cr+=bonus;G.bonus=bonus;SAVE.credits+=G.cr;SAVE.level=Math.max(SAVE.level,G.level+1);SAVE.best=Math.max(SAVE.best,G.level);SAVE.stars[G.level]=Math.max(SAVE.stars[G.level]||0,ns);save();
  for(const e of [...enemies])killSilently(e);
  toast('Mission complete',ns+' of 3 stars');sfx({f:440,fd:2,d:.5,n:0,v:.2,type:'triangle'});setTimeout(()=>showMenu('clear'),1800);
}
function dnum(p,v,head){if(!SAVE.set.dn)return;const q=p.clone().project(camera);if(q.z>1)return;const d=document.createElement('div');d.className='dn'+(head?' hs':'');d.textContent=Math.round(v);d.style.left=(q.x*.5+.5)*innerWidth+'px';d.style.top=(-q.y*.5+.5)*innerHeight+'px';$('hud').appendChild(d);setTimeout(()=>d.remove(),700)}
function feed(h){const f=$('feed'),d=document.createElement('div');d.innerHTML=h;f.appendChild(d);setTimeout(()=>d.remove(),3500);while(f.children.length>5)f.firstChild.remove()}
function toast(t,s=''){const e=$('toast');e.innerHTML=`<b>${t}</b>`+(s?`<small>${s}</small>`:'');e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('on'),2400)}
// ================= weapon actions =================
function swapTo(id,force){
  if(SAVE.own.includes(id)&&!vmReady(id)){ensureW([id]).then(()=>swapTo(id,true)).catch(()=>feed('Weapon failed to load'));return}
  if(!SAVE.own.includes(id)||(id===G.cur&&!force&&vm))return;if(id!==G.cur)G.last=G.cur;G.cur=id;G.relT=0;GV.rel=0;GV.draw=1;GV.cyc=0;GV.cycArm=0;buildVM(id);G.fireT=.35;G.ads=false;G.adsT=0;playS('draw',{v:.5});playS('bolt',{v:.28,delay:.22,rate:1.15});updHUD();
}
function cycle(dir){const own=loadout();if(own.length<2)return;const i=own.indexOf(G.cur);swapTo(own[(i+dir+own.length)%own.length])}
function reload(){
  const id=G.cur;if(G.relT>0||ammo[id]>=ST[id].mag||reserve[id]<=0||G.mode!=='play')return;
  const T=G.relT=ST[id].rel,empty=ammo[id]===0&&vm.has('reloadE');GV.rel=0;G.ads=false;
  if(id==='m870'){vm.play('reload',T,0,.55);for(let i=0;i<3;i++)relSnd('shell',T*(.22+i*.24),.55)}
  else{vm.play(empty?'reloadE':'reload',T);relSnd('magout',T*.2,.5);relSnd('magin',T*.55,.55);if(empty)relSnd('bolt',T*.76,.5);else relSnd('boltf',T*.66,.3)}
  updHUD();
}
function relSnd(n,at,v){const k=G.relN=G.relN||0,g=G.cur;setTimeout(()=>{if(G.relT>0&&G.cur===g&&G.mode==='play')playS(n,{v,rate:rr(.96,1.04)})},at*1000)}
const _fw=new V3(),_rt=new V3(),_up=new V3();
function fireWeapon(){
  if(G.mode!=='play')return;const id=G.cur,w=WDEF[id],s=ST[id];
  if(G.relT>0||G.fireT>0)return;
  if(ammo[id]<=0){if(reserve[id]>0)reload();else playS('dry',{v:.5});G.fireT=.25;return}
  ammo[id]--;G.fireT=60/s.rpm;G.tot.shots++;
  ac();const q=s.quiet?.3:1;
  playS(id,{v:s.quiet?.4:1,rate:rr(.97,1.03),lp:s.quiet?1500:0,voice:'me'});if(!s.quiet)sfx({f:w.cls==='pistol'||w.cls==='smg'?95:70,fd:.45,d:.12,n:0,v:.32});
  if(id==='kr50')vm.play('shot',.3);else if(vm.has('shot'))vm.play('shot',id==='m870'?.78:Math.min(vm.shotD,.4));
  const k=s.kick*(G.ads?.6:1)*(P.crouch>.5?.8:1)*(P.ground?1:1.5);
  P.rp+=k*.0085*(.8+Math.random()*.5);P.ry+=rr(-.6,.6)*k*.0045;GV.kick=Math.min(1.5,GV.kick+.55+w.kick*.12);GV.flash=s.quiet?0:s.flashLess?.55:1;
  P.shake=Math.max(P.shake,k*.08);GV.mbk=Math.min(1,(GV.mbk||0)+k*.1);G.spread=Math.min(.05,G.spread+k*.002);
  // muzzle (main-world)
  const U=vm.U,mp=vm.gun.localToWorld(U.muzzle.clone());flashSpr.position.copy(mp);
  const mw=mp.clone().applyMatrix4(camera.matrixWorld);
  if(!s.quiet){flashSpr.material.map=pickT(FXT.mz,flashTex);flashSpr.material.opacity=1;flashSpr.scale.setScalar((.28+Math.random()*.22+(w.cls==='shotgun'||id==='kr50'?.35:0))*(s.flashLess?.6:1));flashSpr.material.rotation=Math.random()*6;
    camera.getWorldDirection(_fw);muzzleLight.color.set(0xffaa44);muzzleLight.intensity=w.cls==='shotgun'||id==='kr50'?46:22;muzzleLight.position.copy(camera.position).addScaledVector(_fw,1.6)}
  spawnSprite(mw,_fw.clone().multiplyScalar(2).add(new V3(rr(-.3,.3),rr(.2,.7),rr(-.3,.3))),rr(.8,1.4),.08,.55,0xcfcfcf,.25,-.4,pickT(FXT.smoke,smokeTex),false,1.4);
  // cycling / casings
  const cyc=id==='m870'||id==='kr50';
  if(cyc){GV.cycArm=G.t+(id==='kr50'?.35:.22);GV.cyc=0;GV.cycEj=false;if(id==='kr50')setTimeout(()=>{if(G.cur==='kr50'&&G.relT<=0&&G.mode==='play')vm.play('reloadE',.85,.74,1)},300)}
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
      spawnCasing(wd.cal,ep,_rt.clone().multiplyScalar(rr(1.6,2.4)).addScaledVector(_up,rr(1.4,2.2)));playS('bolt',{v:.5,rate:id==='kr50'?.9:1.25})}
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
  const baseFov=(SAVE.set.fov+P.sprint*8+(P.slide>0?8:0)+clamp(sp-5.5,0,5)*.6)*pf,zoom=lerp(1,s.zoom,adsK);
  camera.fov=lerp(camera.fov,baseFov/zoom+GV.kick*1.1,.35);camera.updateProjectionMatrix();
  const ax=Math.min(1,camera.aspect/1.5);gunCam.fov=lerp(66+(1-ax)*22,48,adsK);gunCam.updateProjectionMatrix();
  sun.position.copy(camera.position).addScaledVector(sun.userData.dir,90);sun.target.position.copy(camera.position);sun.target.updateMatrixWorld();
  camera.updateMatrixWorld(true);
  updateVM(dt,P,adsK,P.sprint,bobx,boby);
  // gun position tweak for portrait
  gunRoot.position.x=gunRoot.position.x*ax+.06*(1-ax)*(1-adsK);gunRoot.scale.setScalar(.7+.3*ax);
  gunRoot.updateMatrixWorld(true);
  if(GV.flash>0&&vm.U.muzzle){flashSpr.position.copy(vm.gun.localToWorld(vm.U.muzzle.clone()))}
  flashSpr.material.opacity=GV.flash;muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*(GV.exp>0?3000:3600));GV.exp=Math.max(0,(GV.exp||0)-dt);
  $('scope').style.opacity=vm.scoped&&adsK>.8?1:0;$('xh').style.opacity=adsK>.5||G.relT>0?0:1;{const r=$('rr'),on=G.relT>0;r.style.opacity=on?1:0;if(on)r.lastElementChild.style.strokeDashoffset=264*G.relT/s.rel}updWp();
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
      else if(!p.whz&&Math.hypot(cx-P.x,cz-P.z)<1.7){p.whz=1;const rx=Math.cos(P.yaw)*(cx-P.x)-Math.sin(P.yaw)*(cz-P.z);crack(clamp(rx,-1,1),.32);P.shake=Math.max(P.shake,.22)} // whiz
    }
    if(dead){scene.remove(p.m);p.m.material.dispose();projs.splice(i,1)}
    else{p.m.position.copy(p.pos);p.m.lookAt(p.pos.clone().add(p.vel))}}
}
function updPickups(dt){for(let i=pickups.length-1;i>=0;i--){const k=pickups[i];k.t+=dt;k.life-=dt;
  if(k.life<=0){scene.remove(k.m);pickups.splice(i,1);continue}
  if(Math.hypot(P.x-k.x,P.z-k.z)<1.4&&Math.abs(P.y+.5-.6)<2.2){
    if(k.hp){if(P.hp>=100)continue;P.hp=Math.min(100,P.hp+35);feed('<b>+35</b> health')}
    else{for(const id of loadout()){if(reserve[id]===Infinity)continue;reserve[id]=Math.min(reserve[id]+Math.ceil(ST[id].mag),Math.round(WDEF[id].res*ST[id].mag/WDEF[id].mag*1.5))}feed('<b>+</b> ammo')}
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
  const pk=G.cur+JSON.stringify(attOf(G.cur));if(!PB||PB.key!==pk){const w=PB&&PB.want;if(PB)disposeBody(PB);try{PB=buildPlayerBody(G.cur,attOf(G.cur));PB.key=pk}catch(err){console.warn('player body',err);PB=null;return}scene.add(PB.root);if(w)setBodyVisible(PB,true)}
  const sp=Math.hypot(P.vx,P.vz),a=PBs;a.t+=dt;a.sp=sp;a.amp=sp>.15?Math.min(.5,.05+sp*.11):0;if(sp>.2&&P.ground)a.ph+=dt*sp*6.283/(4*Math.max(.1,a.amp));
  const c=Math.cos(P.yaw),s=Math.sin(P.yaw),yaw=P.yaw+Math.PI;
  const fx=Math.sin(yaw),fz=Math.cos(yaw);a.lvx=P.vx*fz-P.vz*fx;a.lvz=P.vx*fx+P.vz*fz;
  a.crouch=Math.max(P.crouch,P.slide>0?1:0);a.aim=G.ads?1:.85;a.pitch=clamp(-P.pitch,-.5,.5);a.reload=G.relT>0?1-G.relT/ST[G.cur].rel:0;a.fireKick=Math.max(0,GV.kick);
  PB.root.position.set(P.x,P.y-(P.mant?0:0),P.z);PB.root.rotation.set(0,yaw,0);
  poseSoldier(PB,a,dt,0);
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
        if(!G.wjHint){G.wjHint=1;toast('Wall jump','Up to 3 in a row')}
      }
    }
  }
  if(!P.mant&&(G.kb.Space||G.jumpT)&&P.coyote>0&&!P.jumped){P.vy=7.6;P.ground=false;P.coyote=0;P.jumped=true;G.jumpT=false;sfx({f:0,d:.1,n:.3,lp:900,v:.15})}if(!G.kb.Space)P.jumped=false;
  P.vy-=22*dt;P.x+=P.vx*dt;P.z+=P.vz*dt;P.y+=P.vy*dt;
  pushOut(P,P.hitR,P.y);P.x=clamp(P.x,-AR+.6,AR-.6);P.z=clamp(P.z,-AR+.6,AR-.6);
  const gh=groundAt(P.x,P.z,P.y);
  if(P.y<=gh){if(!P.ground&&P.vy<-5){P.landDip=Math.min(.25,-P.vy*.025);playS('land',{v:.35,rate:rr(.85,1)})}P.y=gh;P.vy=0;P.ground=true}else if(P.y>gh+.05)P.ground=false;
  if(P.mant){const m=P.mant;m.t+=dt;const k=Math.min(1,m.t/m.dur),ez=x=>x*x*(3-2*x),ky=ez(Math.min(1,k/.7)),kx=ez(Math.max(0,(k-.4)/.6));
    P.x=lerp(m.x0,m.x1,kx);P.z=lerp(m.z0,m.z1,kx);P.y=lerp(m.y0,m.y1,ky);P.vx=P.vz=P.vy=0;P.ground=false;P.landDip=Math.sin(k*Math.PI)*.12;
    if(k>=1){P.mant=null;P.ground=true;P.y=m.y1;P.mantCd=.35;P.wj=0;sfx({f:70,fd:.5,d:.12,n:.4,lp:700,v:.22})}}
  P.landDip=(P.landDip||0)*Math.max(0,1-dt*9);
  // footsteps/bob
  const sp2=Math.hypot(P.vx,P.vz);if(P.ground&&sp2>1.5){P.step+=dt*sp2;const sl=sp2>7?2.4:sp2>4?2:1.5;if(P.step>sl){P.step=0;playS(['step1','step3'][(P.foot=!P.foot)?0:1],{v:sp2>6?.3:.18,rate:rr(.85,1.12)});playS('step2',{v:.07,rate:rr(.9,1.2)})}}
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
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1).toLowerCase();
const gname=id=>WDEF[id].full.split(' ').map(w=>/\d/.test(w)||w.length<4?w:w.split('-').map(cap).join('-')).join(' ');
const tx=(id,v)=>{const e=$(id);if(e._t!==v){e._t=v;e.innerHTML=v}};
const ICO={frag:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 1h6v2h3l1 5-2 .4L14.4 6H13v1.2A6.4 6.4 0 1 1 7 7.2z"/></svg>',flash:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M7 1h7l2 6h-2l-1-3v2H7zM6 7h8v2H6zm0 3h8v6H6zm0 7h8v2H6z"/></svg>',
  lock:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 9h1V6.5a5 5 0 0 1 10 0V9h1v9H4zm3.5 0h5V6.5a2.5 2.5 0 0 0-5 0z"/></svg>',
  check:'<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10.5l3-3 3.5 3.5L15 4l3 3-9.5 10z"/></svg>',star:'M10 1l2.7 6 6.5.6-4.9 4.3 1.5 6.4L10 14.9l-5.8 3.4 1.5-6.4L.8 7.6 7.3 7z'};
function updHUD(){
  const id=G.cur,w=WDEF[id],s=ST[id],cur=ammo[id]??0,low=cur<=s.mag*.25;
  tx('amw',`${gname(id)}, ${w.auto?'auto':w.cls==='shotgun'||id==='kr50'?'manual':'semi-auto'}`);
  tx('amn',`${cur}<small>${reserve[id]===Infinity?'∞':reserve[id]}</small>`);$('amn').classList.toggle('low',low);
  tx('amr',G.relT>0?'Reloading':cur===0?(reserve[id]>0?(touch?'Reload':'<kbd>R</kbd> Reload'):'No ammo'):low?'Low ammo':'');$('amr').className=cur===0?'em':'';
  {const p=$('pips');p.firstChild.style.transform=`scaleX(${cur/s.mag})`;p.style.setProperty('--mg',s.mag);p.classList.toggle('big',s.mag>50)}hpBar();
  const o=G.obj;let big=G.kills,sm=' / '+G.targetKills,fr=G.kills/G.targetKills,ot='Eliminate hostiles';
  if(o==='hvt'){const h=G.hvt,hp=h&&!h.dead?h.hp/h.maxhp:0;big=h?Math.ceil(hp*100)+'%':'Find him';sm=h?' health':'';fr=h?1-hp:0;ot='Kill the warlord'}
  else if(o==='hack'){const near=G.hackNear;big=Math.round(G.hack*100)+'%';sm=G.term&&!near?' '+Math.round(Math.hypot(P.x-G.term.x,P.z-G.term.z))+' m away':'';fr=G.hack;ot='Hack the terminal'}
  else if(o==='hold'){const t=Math.max(0,Math.ceil(G.holdT));big=fmtT(t);sm='';fr=1-G.holdT/G.holdMax;ot='Hold the rooftop'}
  tx('sc',`${big}<small>${sm}</small>`);tx('obj',ot);$('barf').style.transform=`scaleX(${clamp(fr,0,1)})`;
  tx('crn',SAVE.credits+G.cr);
  tx('gd',[['frag','G'],['flash','F']].map(([k,key])=>`<span class="${SAVE.gad[k]?'':'z'}"><kbd>${key}</kbd>${ICO[k]}${SAVE.gad[k]}</span>`).join(''));
  [...$('wl').children].forEach((el,i)=>{el.classList.toggle('a',loadout()[i]===G.cur)});
}
function hpBar(){const v=Math.max(0,P.hp);tx('hpv',fmt(v));$('hpf').style.transform=$('hpg').style.transform=`scaleX(${v/100})`;$('hpf').className=v<30?'lo':v<60?'mid':'';$('hp').classList.toggle('lo',v<30)}
function thumbEl(id){const c=document.createElement('canvas');c.width=300;c.height=120;const t=gunThumb(id);if(t)c.getContext('2d').drawImage(t,0,0);return c}
function buildWl(){const lo=loadout();$('wl').replaceChildren(...lo.map((id,i)=>{const d=document.createElement('div'),n=document.createElement('span');n.textContent=i+1;d.className='ws';d.append(thumbEl(id),n);d.onpointerdown=e=>{e.stopPropagation();swapTo(lo[i])};return d}))}
// marker for the warlord or the terminal: sits on the target, slides along the screen edge when it is out of view
const _wp=new V3();
function updWp(){const e=$('wp'),h=G.hvt&&!G.hvt.dead?G.hvt:null,t=h||(G.obj==='hack'&&!G.hackNear?G.term:null);e.classList.toggle('hide',!t);if(!t)return;
  _wp.set(t.x,(t.y||0)+(h?2.35:2.2),t.z).applyMatrix4(camera.matrixWorldInverse);const w=innerWidth/2,h2=innerHeight/2,f=h2/Math.tan(camera.fov*Math.PI/360),bk=_wp.z>-.1,z=Math.max(.1,Math.abs(_wp.z));
  let x=_wp.x/z*f,y=-_wp.y/z*f;const mx=w*.84,my=h2*.6;if(bk){const l=Math.hypot(x,y)||1;x=x/l*w*4;y=Math.abs(y/l)*h2*4}const k=Math.max(Math.abs(x)/mx,Math.abs(y)/my);if(k>1){x/=k;y/=k}
  e.style.transform=`translate(${(w+x).toFixed(1)}px,${(h2+y).toFixed(1)}px)`;e.style.color=h?'#ff4130':'#4fe0c6';const q=Math.round(Math.hypot(t.x-P.x,t.z-P.z))+' m';if(e._q!==q){e._q=q;e.lastElementChild.textContent=q}}
let hpT=0;function updHUDhp(){hpT-=1;if(hpT<=0){hpT=6;hpBar()}}
// compass
const cc=$('compass').getContext('2d');
function drawCompass(){const w=480,h=40;cc.setTransform(2,0,0,2,0,0);cc.clearRect(0,0,w,h);cc.font='italic 900 17px SX';cc.textAlign='center';const brg=((-P.yaw*180/Math.PI)%360+360)%360,ppd=w/110;
  for(let a=-60;a<=60;a+=5){const d=Math.round((brg+a)/5)*5,off=(d-brg)*ppd+w/2;const dn=((d%360)+360)%360;if(off<8||off>w-8)continue;
    const maj=dn%90===0,mid=dn%45===0,ten=dn%15===0;
    const al=1-Math.abs(off-w/2)/(w/2);cc.fillStyle=`rgba(255,248,232,${.25+al*.75})`;
    {const y=maj?6:ten?12:16,hh=maj?10:ten?6:3,f=cc.fillStyle;cc.fillStyle=`rgba(20,17,13,${.3+al*.7})`;cc.fillRect(off-2.2,y-1.4,4.4,hh+2.8);cc.fillStyle=f;cc.fillRect(off-.9,y,1.8,hh)}
    if(maj||mid){cc.fillStyle=`rgba(255,248,232,${(maj?.6:.35)+al*.4})`;cc.lineWidth=4;cc.lineJoin='round';cc.strokeStyle=`rgba(20,17,13,${.3+al*.7})`;cc.strokeText(({0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'})[dn],off,maj?35:33);cc.fillText(({0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'})[dn],off,maj?35:33)}}
  const mk=[];if(G.hvt&&!G.hvt.dead)mk.push([G.hvt.x,G.hvt.z,'#ff4130']);if(G.term&&G.obj==='hack')mk.push([G.term.x,G.term.z,'#4fe0c6']);
  for(const [x,z,col] of mk){const bb=Math.atan2(x-P.x,-(z-P.z))*180/Math.PI,off=(((bb-brg+540)%360)-180)*ppd+w/2;if(off<10||off>w-10)continue;cc.fillStyle=col;cc.beginPath();cc.moveTo(off,14);cc.lineTo(off+6,22);cc.lineTo(off,30);cc.lineTo(off-6,22);cc.fill()}
  cc.fillStyle='#ffc91f';cc.beginPath();cc.moveTo(w/2-5,0);cc.lineTo(w/2+5,0);cc.lineTo(w/2,8);cc.fill()}
// minimap: real cover drawn around the player, view direction up
const rc=$('radar').getContext('2d');let rdN=0;
function drawRadar(){if(rdN++&1)return;const s=300,c=s/2,R=26,k=c/R,co=Math.cos(P.yaw),si=Math.sin(P.yaw);
  rc.setTransform(1,0,0,1,0,0);rc.clearRect(0,0,s,s);rc.save();rc.beginPath();rc.arc(c,c,c,0,7);rc.clip();rc.fillStyle='rgba(20,17,13,.78)';rc.fillRect(0,0,s,s);
  rc.setTransform(co*k,si*k,-si*k,co*k,c,c);
  for(const o of obs){if(o.barrel||o.x1<P.x-37||o.x0>P.x+37||o.z1<P.z-37||o.z0>P.z+37||(o.y0||0)>2)continue;rc.fillStyle=o.h>1.6?'rgba(255,248,232,.55)':'rgba(255,248,232,.24)';rc.fillRect(o.x0-P.x,o.z0-P.z,o.x1-o.x0,o.z1-o.z0)}
  rc.setTransform(1,0,0,1,0,0);
  const at=(x,z,m)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz)||1,f=Math.min(d*k,c-m)/d;return [c+(dx*co-dz*si)*f,c+(dx*si+dz*co)*f,d]};
  for(const e of enemies){const [x,y,d]=at(e.x,e.z,10);if(d>R*1.2)continue;const aw=e.state==='engage'||e.state==='cover'||e.state==='flank';
    rc.beginPath();rc.arc(x,y,e.hvt?9:7,0,7);if(aw||e.hvt){rc.fillStyle='#ff4130';rc.fill()}else{rc.strokeStyle='#fff8e8';rc.lineWidth=2.5;rc.stroke()}}
  if(G.term&&G.obj==='hack'){const [x,y]=at(G.term.x,G.term.z,14);rc.fillStyle='#4fe0c6';rc.beginPath();rc.moveTo(x,y-11);rc.lineTo(x+9,y);rc.lineTo(x,y+11);rc.lineTo(x-9,y);rc.fill()}
  rc.fillStyle='#ffc91f';rc.beginPath();rc.moveTo(c,c-13);rc.lineTo(c+9,c+10);rc.lineTo(c,c+5);rc.lineTo(c-9,c+10);rc.fill();rc.restore()}

// ================= flow =================
let loadingL=false;
const ldUI=(on,n)=>{const e=$('ld');e.classList.toggle('hide',!on);if(!on)return;const L=LEVELS[(n-1)%5];window.__bm=0;$('ldb').style.transform='scaleX(0)';$('ldp').textContent='0%';$('ldt').textContent=L.name;$('lds').textContent=objShort(L,n);e.style.backgroundImage=`url(assets/ui/op${(n-1)%5+1}.webp)`;const d=progress.done,t=progress.total;progress.cb=p=>window.__beat(p.done-d,p.total-t)};
const twoFrames=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r()}};requestAnimationFrame(()=>requestAnimationFrame(f));setTimeout(f,120)});
async function startLevel(n){
  if(loadingL)return;loadingL=true;const m=G.mode;ldUI(true,n);
  try{await Promise.all([prepLevel(n),ensureW(loadout())]);await twoFrames();beginLevel(n);composer.render()}
  catch(e){console.error(e);if(G.mode!=='play')G.mode=m;toast('Could not load the mission','Check your connection and try again')}
  loadingL=false;progress.cb=null;ldUI(false);last=performance.now();prepLevel(n+1).catch(()=>{});
}
const START=[[6,14,.45],[-5,18,2.5],[-6,14,-.35],[4,12,.6],[2,10,.05]];
function beginLevel(n){
  PR.cap=0;PR.hold=0;PR.t=PR.n=0;
  const L=LEVELS[(n-1)%LEVELS.length];if((n-1)%5===4&&PR.v>1.2){PR.v=1.2;renderer.setPixelRatio(1.2);composer.setPixelRatio(1.2);resize()} // Old Quarter is the heaviest map: start lower, adaptRes raises it when there is room
  G.level=n;G.obj=L.obj;G.targetKills=L.obj==='elim'?10+5*(n-1):9999;G.kills=G.hmK=0;G.cr=G.got=0;G.tot={shots:0,hits:0,hs:0,k:0};G.hack=0;G.hvtDown=false;G.hvt=null;G.holdMax=G.holdT=L.hold?L.hold+5*Math.floor((n-1)/5):0;G.runT=0;G.style=0;G.combo={n:0,t:-9};G.slowT=0;G.ts=1;G.gadT=0;
  SAVE.gad=SAVE.gad||{frag:2,flash:2};buildLevel(n);camera.clearViewOffset();
  const st=START[(n-1)%5];Object.assign(P,{mant:null,wj:0,wkick:0,x:st[0],z:st[1],y:0,vx:0,vz:0,vy:0,yaw:st[2],pitch:0,hp:100,crouch:0,slide:0,rp:0,ry:0,shake:0,ground:true});
  for(const id of WORDER){recalc(id);ammo[id]=ST[id].mag;reserve[id]=id==='m9'?Infinity:Math.round(WDEF[id].res*ST[id].mag/WDEF[id].mag)}
  G.relT=0;G.spT=1.5;G.adsT=0;const lo=loadout();if(!lo.includes(G.cur))G.cur=lo[0];
  for(const k of ['sprint'])P[k]=0;GV.lean=0;GV.holdT=4;
  swapTo(G.cur,true);
  buildWl();
  G.mode='play';$('ov').classList.add('hide');$('ov').classList.remove('armory');$('hud').classList.remove('hide');if(touch)$('tc').classList.remove('hide');
  $('prog').classList.add('hide');$('cmb').classList.remove('on');$('focus').style.opacity=0;$('flashb').style.opacity=0;
  setView(false);updHUD();toast(L.name,objShort(L,n));lock();resumeAudio();music();
  for(let i=0;i<3;i++)spawnEnemy();if(L.obj==='hvt')spawnEnemy('heavy',{hvt:true});
}
const objShort=(L,n)=>({elim:`Eliminate ${10+5*(n-1)} hostiles`,hvt:'Find and kill the warlord',hack:`Reach the terminal and hold ${touch?'Use':'E'} to hack it`,hold:`Hold the rooftop for ${L.hold+5*Math.floor((n-1)/5)} seconds`})[L.obj];
function lock(){if(!touch)try{const p=canvas.requestPointerLock?.();p&&p.catch&&p.catch(()=>{})}catch(e){}}
function pause(){if(G.mode!=='play')return;G.mode='pause';showMenu('pause')}
const rank=l=>['Private','Corporal','Sergeant','Lieutenant','Captain','Major','Colonel'][Math.min(6,Math.floor((l-1)/2))];
const star=on=>`<svg class="i star${on?' on':''}" viewBox="0 0 20 20" aria-hidden="true"><path d="${ICO.star}"/></svg>`;
const stars3=n=>`<span role="img" aria-label="${n} of 3 stars">${[0,1,2].map(i=>star(i<n)).join('')}</span>`;
const KEYS=()=>touch?[[['Stick'],'Move, push far to sprint'],[['Drag'],'Aim']]:
  [[['W','A','S','D'],'Move'],[['Mouse'],'Aim'],[['Left click'],'Fire'],[['Right click'],'Aim down sights'],[['Shift'],'Sprint, steady scope'],[['Space'],'Jump, climb, wall jump'],[['C'],'Crouch, slide'],[['Q','E'],'Lean, E also hacks'],[['R'],'Reload'],[['1','2','3','4'],'Switch weapon'],[['X'],'Last weapon'],[['G','F'],'Frag, flashbang'],[['Esc'],'Pause']];
const thumbC={};
function gunThumb(id){
  const key=id+JSON.stringify(attOf(id));if(thumbC[key])return thumbC[key];if(!vmReady(id))return null;
  try{const W=300,H=120,rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.UnsignedByteType}),sc=new THREE.Scene(),g=staticGun(id,attOf(id));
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
let selOp=0;
function toMain(){MENU_L=G.level;selOp=0;G.mode='menu';showMenu('main')}
const LOGO=$('logo').outerHTML;
const rankSvg=()=>{const i=Math.min(6,Math.floor((SAVE.level-1)/2)),n=i%3+1;return `<svg class="rk" viewBox="0 0 38 44" aria-hidden="true">${[...Array(n)].map((_,k)=>`<path d="M3 ${38-k*11}L19 ${28-k*11}l16 10v-7L19 ${21-k*11}L3 ${31-k*11}z" fill="currentColor"/>`).join('')}${i>2?'<circle cx="19" cy="3" r="4" fill="currentColor"/>':''}</svg>`};
const acct=c=>`<div class="acct"><span class="ol">${rankSvg()}${rank(SAVE.level)}</span><b class="ol">$${c}</b></div>`;
// One bar for every menu screen: tabs from the main menu, a title and Back everywhere else.
function topBar(at,from,title,cash=SAVE.credits+(G.mode==='pause'||from==='pause'?G.cr:0)){
  const tab=(id,k,t)=>`<button class="nv${k===at?' at':''}" id="${id}" data-f="${id}"${k===at?' aria-current="page"':''}>${t}</button>`;
  return `<div class="tb">${from==='main'?`${LOGO.replace('id="logo" ','')}<div class="tabs1">${tab(at==='play'?'bp':'bb','play','Play')}${tab('b2','armory','Armory')}${tab('b3','set','Settings')}</div>`:`<h2>${title}</h2>${title?'<button class="nv" id="bb" data-f="bb">Back <kbd>Esc</kbd></button>':''}`}${acct(cash)}</div>`}
const nav=(items,c='')=>`<nav class="${c}">${items.map(([id,t,go,k])=>`<button class="nv${go?' go':''}" id="${id}">${t}${k&&!touch?` <kbd>${k}</kbd>`:''}</button>`).join('')}</nav>`;
const progTxt=()=>({elim:`${G.kills} of ${G.targetKills} killed`,hvt:G.hvt?Math.ceil(Math.max(0,G.hvt.hp/G.hvt.maxhp)*100)+'% health':'',hack:Math.round(G.hack*100)+'% hacked',hold:fmtT(Math.max(0,Math.ceil(G.holdT)))+' left'})[G.obj];
const progFr=()=>clamp({elim:G.kills/G.targetKills,hvt:G.hvt?1-G.hvt.hp/G.hvt.maxhp:0,hack:G.hack,hold:1-G.holdT/G.holdMax}[G.obj]||0,0,1);
async function drawThumbs(root){for(const c of root.querySelectorAll('canvas[data-id]')){const k=c.dataset.id;try{if(!vmReady(k))await ensureW([k])}catch(e){continue}if(!c.isConnected)return;const had=thumbC[k+JSON.stringify(attOf(k))],t=gunThumb(k);if(t)c.getContext('2d').drawImage(t,0,0);if(!had)await new Promise(r=>setTimeout(r,16))}}
const wire=(id,f)=>{const b=$(id);if(b)b.onclick=()=>{resumeAudio();f()}};
function showMenu(kind,from){
  const ov=$('ov'),card=$('card'),on=wire;ov.className='k-'+kind;card.className='';card.scrollTop=0;$('hud').classList.add('hide');$('tc').classList.add('hide');setView(false);
  if(kind==='main'){
    const base=Math.floor((SAVE.level-1)/5)*5;selOp=clamp(selOp||SAVE.level,base+1,SAVE.level);const lo=loadout();
    card.innerHTML=`${topBar('play','main')}<div class="mm"><div class="msl">${[1,2,3,4,5].map(i=>{const n=base+i,ok=n<=SAVE.level,L=LEVELS[i-1];return `<button class="ms${n===selOp?' sel':''}" data-n="${n}" ${ok?'':'disabled'} aria-label="Mission ${n}, ${L.name}${ok?'':', locked'}"><div class="pic" style="background-image:url(assets/ui/op${i}.webp)"></div><div class="tx ol"><span class="n">${n}</span><span class="t">${L.name}<small>${objShort(L,n)}</small></span><span class="s">${ok?stars3(SAVE.stars[n]||0):ICO.lock}</span></div></button>`}).join('')}</div>
    <div class="pl"><div class="lo">${[0,1,2,3].map(i=>lo[i]?`<button class="ws" data-w="${lo[i]}" aria-label="Change ${gname(lo[i])}"><canvas width="300" height="120" data-id="${lo[i]}"></canvas></button>`:`<button class="ws e" data-w="" aria-label="Empty weapon slot"></button>`).join('')}</div><button class="nv go play" id="b1">Play</button></div></div>`;
    on('b1',()=>startLevel(selOp));on('bp',()=>$('b1').focus());on('b2',()=>openArmory('main'));on('b3',()=>showMenu('set','main'));drawThumbs(card);
    card.querySelectorAll('.ms').forEach(b=>b.onclick=()=>{resumeAudio();if(+b.dataset.n===selOp){startLevel(selOp);return}selOp=+b.dataset.n;click(.2,1000);card.querySelectorAll('.ms').forEach(x=>x.classList.toggle('sel',x===b))});
    card.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{resumeAudio();if(b.dataset.w)AM.id=b.dataset.w;openArmory('main')});
  }else if(kind==='pause'){
    card.innerHTML=`${topBar('','pause','')}<div class="pp"><div><h2>Paused</h2>${nav([['b1','Resume',1],['br','Restart mission'],['b2','Armory'],['b3','Settings'],['b4','Quit to menu']],'col')}</div>
    <div class="mc"><div class="im" style="background-image:url(assets/ui/op${(G.level-1)%5+1}.webp)"><h3 class="ol">${G.L.name}</h3></div><div class="ob"><span>${objShort(G.L,G.level)}</span><b>${progTxt()}</b></div><div class="sb"><i style="transform:scaleX(${progFr()})"></i></div>
    <div class="gls">${calcStars().map(r=>`<div>${star(r.ok)}<span>${cap(r.k)}</span><b>${r.v}</b><em>${r.t}</em></div>`).join('')}</div></div></div>`;
    on('b1',resume);on('br',()=>startLevel(G.level));on('b2',()=>openArmory('pause'));on('b3',()=>showMenu('set','pause'));on('b4',toMain);
  }else if(kind==='dead'){
    const acc=G.tot.shots?Math.round(G.tot.hits/G.tot.shots*100):0,got=G.got=G.cr||G.got;SAVE.credits+=G.cr;G.cr=0;save();
    card.innerHTML=`${topBar('','dead','',SAVE.credits)}<div class="dd"><h2>You died</h2><div class="sub">${G.L.name}: ${progTxt()}</div>
    <div class="st"><div><b>${G.kills}</b>Kills</div><div><b>${G.tot.hs}</b>Headshots</div><div><b>${acc}%</b>Accuracy</div><div class="m"><b>$${got}</b>Earned</div></div>${nav([['b1','Try again',1,'R'],['b2','Armory'],['b4','Quit to menu']])}</div>`;
    on('b1',()=>startLevel(G.level));on('b2',()=>openArmory('dead'));on('b4',toMain);
  }else if(kind==='clear'){
    card.innerHTML=`${topBar('','clear','',SAVE.credits)}<div class="cc"><h2>Mission complete</h2><div class="sub">${G.L.name}</div>
    <div class="trs">${G.stars.map(r=>`<div class="${r.ok?'on':''}">${star(r.ok)}<b>${r.v}</b><span>${cap(r.k)}</span><em>${r.t}</em></div>`).join('')}</div>
    <div class="st"><div><b>${G.kills}</b>Kills</div><div><b>${G.tot.hs}</b>Headshots</div><div class="m"><b>$${G.cr}</b>Earned</div></div>
    ${nav([['b1','Next: '+LEVELS[G.level%5].name,1],['br','Replay',0,'R'],['b2','Armory'],['b4','Quit to menu']])}</div>`;
    if(from!=='armory')G.stars.forEach((r,i)=>r.ok&&setTimeout(()=>sfx({f:520+i*150,fd:1.4,d:.22,n:.15,v:.2,type:'triangle'}),220*i+60));
    on('b1',()=>startLevel(G.level+1));on('br',()=>startLevel(G.level));on('b2',()=>openArmory('clear'));on('b4',toMain);
  }else if(kind==='set'){
    const S=SAVE.set,F={sens:v=>v.toFixed(2),fov:v=>v+'°',vol:v=>Math.round(v*100)+'%'};F.toon=F.hud=F.vol;
    const row=(k,t,a,b,st)=>`<label class="sr"><span>${t}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${S[k]}"><b id="v-${k}">${F[k](S[k])}</b></label>`,pick=(k,t,L)=>`<div class="sr"><span>${t}</span><div class="sw">${L.map(([v,n,c])=>`<button data-p="${k}" data-v="${v}" class="${c?'c':''}${String(S[k])===String(v)?' on':''}" aria-pressed="${String(S[k])===String(v)}" ${c?`style="--c:${v}" aria-label="${n}"`:''}>${c?'':n}</button>`).join('')}</div></div>`;
    card.innerHTML=`${topBar('set',from,'Settings')}<div class="set"><div>${row('sens','Look sensitivity',.2,3,.05)}${row('fov','Field of view',65,100,1)}${row('vol','Volume',0,1.5,.05)}${row('hud','HUD size',.8,1.25,.05)}${touch||SOFT?'':row('toon','Cartoon style',0,1.5,.05)}${pick('xc','Crosshair colour',[['#ffffff','White',1],['#ffc91f','Yellow',1],['#4fe0c6','Teal',1],['#7dff4f','Green',1]])}${pick('dn','Damage numbers',[[1,'On'],[0,'Off']])}${from==='main'&&(SAVE.level>1||SAVE.own.length>1)?nav([['b5','Reset progress']]):''}</div>
    <div><h3>Controls</h3><div class="kb">${KEYS().map(([k,t])=>`<span>${k.map(x=>`<kbd>${x}</kbd>`).join(' ')}</span><span>${t}</span>`).join('')}</div></div></div>`;
    const fill=i=>i.style.setProperty('--f',(i.value-i.min)/(i.max-i.min)*100+'%');
    card.querySelectorAll('input').forEach(i=>{fill(i);i.oninput=()=>{const k=i.dataset.k;S[k]=+i.value;fill(i);$('v-'+k).textContent=F[k](S[k]);if(k==='vol'&&master)master.gain.value=.6*S.vol;applySet();save()}});
    card.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const k=b.dataset.p;S[k]=k==='dn'?+b.dataset.v:b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});click(.2,1000);applySet();save()});
    if(from==='main')on('b2',()=>openArmory('main'));
    on('bb',()=>showMenu(from));let arm=0;on('b5',()=>{if(!arm){arm=1;$('b5').textContent='Erase all progress? Press again';return}
      SAVE={credits:300,own:['m9'],load:['m9'],att:{},attOwn:{},level:1,best:0,gad:{frag:2,flash:2},stars:{},set:S};WORDER.forEach(recalc);G.cur='m9';selOp=0;save();showMenu('main')});
  }
  const f=card.querySelector('.go')||$('bb');f&&f.focus({preventScroll:true});
}
// Menu focus: mouse, arrows and WASD all move one highlight; Enter or Space presses it.
{const ov=$('ov'),items=()=>[...$('card').querySelectorAll('button:not([disabled]),input')],go=(e,scroll)=>{if(e&&e!==document.activeElement){e.focus({preventScroll:!scroll});click(.05,900)}};
 ov.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')go(e.target.closest('button:not([disabled])'))});
 addEventListener('keydown',e=>{if(ov.classList.contains('hide')||loadingL)return;const a=document.activeElement;
  if((e.code==='Enter'||e.code==='Space')&&e.repeat){e.preventDefault();return}
  if(e.code==='Escape'){const b=$('bb');b&&b.click();return}
  if(e.code==='KeyR'&&(G.mode==='dead'||G.mode==='clear')&&ov.className==='k-'+G.mode){$(G.mode==='dead'?'b1':'br').click();return}
  const d={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}[e.code];
  if(!d||(d[0]&&a.type==='range'))return;e.preventDefault();const L=items();if(!L.includes(a)){go(L[0],1);return}
  const r=a.getBoundingClientRect(),gap=(a0,a1,b0,b1)=>Math.max(0,b0-a1,a0-b1);let best=null,bs=1e9;
  for(const b of L){if(b===a)continue;const q=b.getBoundingClientRect(),m=d[0]?(q.left+q.width/2-r.left-r.width/2)*d[0]:(q.top+q.height/2-r.top-r.height/2)*d[1];if(m<4)continue;
   const off=d[0]?gap(r.top,r.bottom,q.top,q.bottom):gap(r.left,r.right,q.left,q.right),sc=m+off*3;if(sc<bs){bs=sc;best=b}}
  go(best,1)});}
function resume(){if(G.mode!=='pause')return;
  for(const id of WORDER)if(SAVE.own.includes(id)){recalc(id);ammo[id]=Math.min(ammo[id]??0,ST[id].mag);if(reserve[id]===undefined)reserve[id]=id==='m9'?Infinity:WDEF[id].res}
  const lo=loadout();if(!lo.includes(G.cur))G.cur=lo[0];
  buildWl();
  swapTo(G.cur,true);G.mode='play';camera.clearViewOffset();$('ov').classList.add('hide');$('hud').classList.remove('hide');if(touch)$('tc').classList.remove('hide');lock();resumeAudio();updHUD()}

// ================= studio env (guns + armory) =================
function studioEnv(){
  const s=new THREE.Scene();s.background=new THREE.Color(0x060605);
  const panel=(w,h,c,i,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  panel(9,4,0xfff1dc,7,-6,6,5);panel(12,1.4,0xffffff,5,0,3.5,-8);panel(2.5,7,0xaec8ff,3.5,8,2,2);panel(10,2,0xffd9a0,2.5,3,-1,8);panel(16,16,0x4a3a28,.5,0,-6,0);
  pmrem=pmrem||new THREE.PMREMGenerator(renderer);return pmrem.fromScene(s,.03).texture;
}
const studioTex=studioEnv();
// ================= 3D armory =================
const arScene=new THREE.Scene(),arCam=new THREE.PerspectiveCamera(32,1,.05,50);
// a flat painted wall with print dots, so every gun reads as a clean dark shape
{const wall=new THREE.Mesh(new THREE.PlaneGeometry(26,13),new THREE.MeshBasicMaterial({toneMapped:false,map:ctex(1024,(g,s)=>{g.fillStyle='#ff9a00';g.fillRect(0,0,s,s);g.fillStyle='#d95f00';const n=96,k=s/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=(x+(y&1)*.5)/n-.5,v=y/n-.5,r=Math.min(.62,Math.max(0,Math.hypot(u*2,v*1.6)*1.9-.3));if(r>.04){g.beginPath();g.ellipse((x+(y&1)*.5+.5)*k,(y+.5)*k,r*k*.5,r*k,0,0,7);g.fill()}}})}));wall.position.z=-3;arScene.add(wall);
 const sp=new THREE.SpotLight(0xfff0d0,120,14,.55,.6,1.5);sp.position.set(-1.6,3.2,2.2);sp.target.position.set(0,0,0);sp.castShadow=true;sp.shadow.mapSize.set(1024,1024);arScene.add(sp,sp.target);
 const rim=new THREE.PointLight(0xffc890,24,10,1.6);rim.position.set(2,1.2,-1.4);const rim2=new THREE.PointLight(0xa8c4ff,20,10,1.6);rim2.position.set(-2.2,1,-1.4);arScene.add(rim,rim2);arScene.add(new THREE.AmbientLight(0x34406a,.5),new THREE.DirectionalLight(0xffe8c8,.7));}
const AM={id:'m9',slot:'optic',rot:0,drag:false,gun:null,pivot:new THREE.Group(),focus:new V3(),tf:new V3(),zk:1,len:1.3,fz:1};
arScene.add(AM.pivot);
function arBuild(){
  if(!vmReady(AM.id)){const w=AM.id;if(AM.gun){AM.pivot.remove(AM.gun);AM.gun=null}ensureW([w]).then(()=>{if(AM.id===w&&G.mode==='armory')arBuild()}).catch(()=>toastAr('MODEL FAILED TO LOAD'));return}
  if(AM.gun)AM.pivot.remove(AM.gun);const att=attOf(AM.id);AM.gun=staticGun(AM.id,att);AM.gun.traverse(o=>{if(o.isMesh)o.castShadow=true});
  AM.pivot.add(AM.gun);AM.gun.position.set(0,0,0);AM.gun.scale.setScalar(1);AM.pivot.rotation.set(0,0,0);AM.pivot.updateMatrixWorld(true);
  let bb=new THREE.Box3().setFromObject(AM.gun),sz=bb.getSize(new V3());const k=1.3/Math.max(sz.x,sz.z,sz.y*2);AM.gun.scale.setScalar(k);
  AM.pivot.updateMatrixWorld(true);bb=new THREE.Box3().setFromObject(AM.gun);const c=bb.getCenter(new V3());AM.gun.position.sub(c);AM.hgt=bb.max.y-bb.min.y;
  AM.pivot.updateMatrixWorld(true);arFocus();
}
function arFocus(){
  if(!AM.gun)return;
  const U=AM.gun.userData,s=AM.slot;AM.pivot.updateMatrixWorld(true);const lp=k=>U.pts&&U.pts[k]?AM.pivot.worldToLocal(AM.gun.localToWorld(U.pts[k].clone())):null;
  let f=null,z=1;
  if(s==='optic'){f=lp('optic');z=.86}else if(s==='muzzle'||s==='barrel'){f=lp('muzzle');z=.86}else if(s==='under'){f=lp('under')||lp('muzzle');z=.86}else if(s==='mag'){f=new V3(0,-.12,0);z=.9}else if(s==='stock'){f=new V3(-.4,0,0);z=.9}
  AM.tf.copy(f||new V3()).multiplyScalar(.3);AM.zk=z;
}
function setView(arm){rp1.scene=arm?arScene:scene;rp1.camera=arm?arCam:camera;rp1.enabled=arm||touch||SOFT;ao.enabled=!rp1.enabled;rp2.enabled=!arm}
function openArmory(from){
  G.prevMode=G.mode;G.armFrom=from;G.mode='armory';arScene.environment=studioTex;arScene.environmentIntensity=.62;setView(true);
  if(!SAVE.own.includes(AM.id))AM.id=SAVE.own[0];AM.focus.set(0,0,0);arBuild();armoryUI();$('ov').className='armory';$('hud').classList.add('hide');$('tc').classList.add('hide');
}
function closeArmory(){
  setView(false);const f=G.armFrom;G.mode=f==='main'?'menu':f;showMenu(f,'armory');
}
function updArmory(dt){
  G.t+=dt;const auto=AM.drag?0:Math.sin(G.t*.45)*.5;
  AM.pivot.rotation.y=-Math.PI/2+AM.rot+auto;AM.focus.lerp(AM.tf,Math.min(1,dt*4));AM.fz=lerp(AM.fz,AM.zk,Math.min(1,dt*4));
  const w=innerWidth,h=innerHeight,wide=w>h,L=$('card').querySelector('.ar-l'),R=$('card').querySelector('.ar-r');arCam.aspect=w/h;
  const hf=2*Math.atan(Math.tan(arCam.fov*Math.PI/360)*arCam.aspect),lr=L&&L.getBoundingClientRect(),rr2=R&&R.getBoundingClientRect(),frac=wide&&L?Math.max(.2,(rr2.left-lr.right)/w*.74):.9;
  // the gun must fit both ways: between the side panels, and above the row of slots
  const sl=$('card').querySelector('.sls')?.getBoundingClientRect(),y0=L?(wide?lr.top:lr.bottom):0,y1=sl?sl.top:wide?h:R?rr2.top:h,fh=Math.max(.12,(y1-y0)/h*.86);
  const dist=clamp(Math.max(1.3/(2*Math.tan(hf/2)*frac),(AM.hgt||.4)/(2*Math.tan(arCam.fov*Math.PI/360)*fh))*AM.fz,1.2,12);
  AM.pivot.updateMatrixWorld(true);const fw=AM.pivot.localToWorld(AM.focus.clone());
  arCam.position.set(fw.x,fw.y+dist*.06,fw.z+dist);arCam.lookAt(fw.x,fw.y,fw.z);
  let ox=0,oy=0;
  if(L&&R){if(wide){ox=w/2-(lr.right+rr2.left)/2}oy=h/2-(y0+y1)/2}
  arCam.setViewOffset(w,h,ox,oy,w,h);arCam.updateProjectionMatrix();
}
const wepCost=id=>WDEF[id].price;
const attKey=(id,slot,a)=>id+'.'+slot+'.'+a;
const attOwned=(id,slot,o)=>o.cost===0||SAVE.attOwn[attKey(id,slot,o.id)];
const gshort=k=>gname(k).replace('Desert Eagle','Deagle').replace('M249 SAW','M249').replace(/ (Service Pistol|SMG|Carbine|Rifle|Shotgun|Marksman|Sniper)$/,'');
const SLI=Object.fromEntries(Object.entries({optic:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M7 12h10"/>',muzzle:'<path d="M2 12h6M8 7h13v10H8zM12 7v10M16 7v10"/>',barrel:'<path d="M2 10h20v4H2zM6 10V7h5v3"/>',under:'<path d="M2 6h20v4H2zM9 10l1 11h5l1-11"/>',mag:'<path d="M7 2h9l-1 9 3 10H9L6 11z"/>',stock:'<path d="M2 7h9l11-2v14l-6-1-4-7H2z"/>'}).map(([k,d])=>[k,`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`]));
function armoryUI(){
  const card=$('card'),keep=['.ar-l','.sc'].map(q=>card.querySelector(q)?.scrollTop||0),fk=document.activeElement?.dataset?.f;
  card.className='ar';const id=AM.id,own=SAVE.own.includes(id),w=WDEF[id],at=attOf(id);
  const R=ratings(id,at),R0=ratings(id,defAtt(id)),inLoad=SAVE.load.includes(id);
  const list=WORDER.map(k=>{const o=SAVE.own.includes(k),l=SAVE.load.includes(k);return `<button class="gc${k===id?' sel':''}${o?'':' lk'}" data-f="g${k}" data-id="${k}" aria-label="${gname(k)}, ${l?'equipped':o?'owned':'$'+WDEF[k].price}"><canvas width="300" height="120" data-id="${k}"></canvas><span>${gshort(k)}</span>${l?`<em class="eq">${ICO.check}</em>`:o?'':`<em>$${WDEF[k].price}</em>`}</button>`}).join('')
   +[['frag','Frags',75],['flash','Flashes',50]].map(([k,n,c])=>`<button class="gc" data-f="x${k}" data-gad="${k}" aria-label="Buy ${n}, $${c}, ${SAVE.gad[k]} of 6 carried">${ICO[k]}<span>${n} ${SAVE.gad[k]}/6</span><em>$${c}</em></button>`).join('');
  const tabs=SLOTS.map(([k,n])=>`<button class="sl${k===AM.slot?' on':''}" data-f="s${k}" data-slot="${k}">${SLI[k]}${cap(n)}<small>${cap(ATT[k].find(o=>o.id===at[k])?.n||'')}</small></button>`).join('');
  const NM={dmg:'damage',rng:'range',kick:'recoil',spr:'spread',spd:'mobility',rel:'reload time',ads:'aim time',mag:'magazine',vel:'velocity'};
  const opts=options(id,AM.slot).map(o=>{const eq=at[AM.slot]===o.id,ow=attOwned(id,AM.slot,o),mods=Object.entries(o.mods).map(([k,v])=>{if(k==='zoom')return `<i class="mg">${v}x zoom</i>`;if(k==='quiet')return '<i class="mg">Silent</i>';if(k==='flashLess')return '<i class="mg">No flash</i>';const pct=Math.round((v-1)*100),good=/^(kick|spr|rel|ads)$/.test(k)?pct<0:pct>0;return `<i class="${good?'mg':''}">${pct>0?'+':''}${pct}% ${NM[k]||k}</i>`}).join('');
    return `<button class="op${eq?' eq':''}" data-f="o${o.id}" data-op="${o.id}"><div><b>${cap(o.n)}</b>${mods?`<div>${mods}</div>`:`<span>${o.desc||''}</span>`}</div><em>${eq?'Equipped':ow?'Equip':'$'+o.cost}</em></button>`}).join('');
  const bars=Object.keys(R).map(k=>{const a=Math.round(R0[k]),b=Math.round(R[k]);return `<div class="bar${b<a?' dn1':''}"><span>${cap(k)}</span><div><u style="width:${Math.max(a,b)}%"></u><b style="width:${Math.min(a,b)}%"></b></div><em>${b}</em></div>`}).join('');
  const main=G.armFrom==='main';
  card.innerHTML=`${topBar('armory',main?'main':G.armFrom,'Armory',SAVE.credits)}<div class="ar-l"><div class="gl">${list}</div></div>${own?`<div class="sls">${tabs}</div>`:''}
  <div class="ar-r"><h2>${gname(id)}</h2><p>${w.desc}</p><div class="bars">${bars}</div>${own?`<h3>${cap(SLOTS.find(x=>x[0]===AM.slot)[1])}</h3>`:''}<div class="sc">${own?opts:''}</div>
  <nav>${own?`<button class="nv${inLoad?'':' go'}" data-f="load" data-load="1">${inLoad?'Unequip':'Equip'}</button>`:`<button class="nv go" data-f="buy" data-buy="1" ${SAVE.credits<w.price?'disabled':''}>${SAVE.credits<w.price?`Need $${w.price-SAVE.credits} more`:`Buy for $${w.price}`}</button>`}</nav></div>`;
  if(main){wire('b3',()=>{closeArmory();showMenu('set','main')})}
  ['.ar-l','.sc'].forEach((q,i)=>card.querySelector(q).scrollTop=keep[i]);
  (card.querySelector(`[data-f="${fk}"]:not([disabled])`)||card.querySelector('.gc.sel')).focus({preventScroll:true});
  // Pictures: draw what is loaded, fetch the rest one at a time.
  drawThumbs(card);
  const buy=(c,f)=>{if(SAVE.credits<c){toastAr('Not enough money');return}SAVE.credits-=c;f();save();click(.3,1200);armoryUI()};
  card.querySelectorAll('[data-gad]').forEach(el=>el.onclick=()=>{const k=el.dataset.gad;if(SAVE.gad[k]>=6){toastAr('You can carry 6');return}buy(k==='frag'?75:50,()=>SAVE.gad[k]++)});
  card.querySelectorAll('.gc[data-id]').forEach(el=>el.onclick=()=>{AM.id=el.dataset.id;AM.slot='optic';click(.2,1000);arBuild();armoryUI()});
  card.querySelectorAll('[data-slot]').forEach(el=>el.onclick=()=>{AM.slot=el.dataset.slot;click(.15,800);arFocus();armoryUI()});
  card.querySelectorAll('[data-op]').forEach(el=>el.onclick=()=>{const o=ATT[AM.slot].find(x=>x.id===el.dataset.op);if(!o)return;
    if(!attOwned(id,AM.slot,o)){if(SAVE.credits<o.cost){toastAr('Not enough money');return}SAVE.credits-=o.cost;SAVE.attOwn[attKey(id,AM.slot,o.id)]=1;sfx({f:0,d:.08,n:.7,lp:5000,hp:1500,v:.25})}
    attOf(id)[AM.slot]=o.id;recalc(id);save();click(.3,1300);sfx({f:0,d:.1,n:.5,lp:3000,hp:800,v:.2,delay:.05});arBuild();armoryUI()});
  const bu=card.querySelector('[data-buy]');if(bu)bu.onclick=()=>buy(w.price,()=>{SAVE.own.push(id);if(SAVE.load.length<4)SAVE.load.push(id)});
  const ld=card.querySelector('[data-load]');if(ld)ld.onclick=()=>{if(inLoad){if(SAVE.load.length<=1){toastAr('Keep at least one weapon');return}SAVE.load=SAVE.load.filter(k=>k!==id)}else{if(SAVE.load.length>=4){toastAr('Loadout is full. Remove one first');return}SAVE.load.push(id)}save();click(.25,1000);armoryUI()};
  $('bb').onclick=closeArmory;
}
function toastAr(t){const e=document.createElement('div');e.className='artoast';e.textContent=t;document.body.appendChild(e);setTimeout(()=>e.remove(),1400)}
{let lx=0;const c=$('c');
 addEventListener('pointerdown',e=>{if(G.mode!=='armory')return;if(e.target.closest('.ar-l,.ar-r,.sls,.tb'))return;AM.drag=true;lx=e.clientX});
 addEventListener('pointermove',e=>{if(G.mode==='armory'&&AM.drag){AM.rot+=(e.clientX-lx)*.012;lx=e.clientX}});
 addEventListener('pointerup',()=>AM.drag=false)}

// ================= input =================
addEventListener('keydown',e=>{G.kb[e.code]=true;resumeAudio();
  if(G.mode!=='play')return;if(e.code==='KeyG')throwGadget('frag');if(e.code==='KeyF')throwGadget('flash');
  if(e.code==='KeyR')reload();if(/^Digit[1-4]$/.test(e.code)){const w=loadout()[+e.code[5]-1];if(w)swapTo(w)}if(e.code==='KeyX')swapTo(G.last);if(e.code==='Space')e.preventDefault();});
addEventListener('keyup',e=>G.kb[e.code]=false);
addEventListener('wheel',e=>{if(G.mode==='play')cycle(e.deltaY>0?1:-1)},{passive:true});
addEventListener('pointerdown',resumeAudio);
document.addEventListener('pointerlockerror',()=>{G.nolock=true;if(G.mode==='play')toast('Click and drag to look','Your browser blocked mouse capture')});
addEventListener('mousedown',e=>{if(G.mode!=='play')return;if(!document.pointerLockElement){if(!G.nolock)return;G.mdown=true;lock()}if(e.button===0){G.fireHeld=true}if(e.button===2)G.adsHeld=true});
addEventListener('mouseup',e=>{G.mdown=false;if(e.button===0)G.fireHeld=false;if(e.button===2)G.adsHeld=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(document.pointerLockElement||(G.nolock&&G.mdown&&G.mode==='play')){const k=.0022*SAVE.set.sens*(camera.fov/78);look.dx+=e.movementX*k;look.dy+=e.movementY*k}});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!touch&&G.mode==='play'&&!NP){G.fireHeld=G.adsHeld=false;pause()}});
const NP=location.search.includes('np');
addEventListener('blur',()=>{if(G.mode==='play'&&!touch&&!NP)pause()});
if(touch){
  let jid=null,jc={x:0,y:0},lid=null,lp={x:0,y:0};const joy=$('joy'),knob=$('knob');
  const jm=e=>{if(e.pointerId!==jid)return;let dx=(e.clientX-jc.x)/52,dy=(e.clientY-jc.y)/52;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}mv.x=dx;mv.z=dy;knob.style.left=dx*38+'px';knob.style.top=dy*38+'px'};
  joy.addEventListener('pointerdown',e=>{jid=e.pointerId;const r=joy.getBoundingClientRect();jc={x:r.left+r.width/2,y:r.top+r.height/2};joy.setPointerCapture(e.pointerId);jm(e)});joy.addEventListener('pointermove',jm);
  const jup=e=>{if(e.pointerId===jid){jid=null;mv.x=mv.z=0;knob.style.left=knob.style.top='0'}};joy.addEventListener('pointerup',jup);joy.addEventListener('pointercancel',jup);
  addEventListener('touchstart',e=>{for(const t of e.changedTouches){if(t.target.closest('.b,.ws,#ov'))continue;if(t.clientX>innerWidth*.3&&lid===null){lid=t.identifier;lp={x:t.clientX,y:t.clientY}}}},{passive:false});
  addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===lid){const k=.0048*SAVE.set.sens*(camera.fov/78);look.dx+=(t.clientX-lp.x)*k;look.dy+=(t.clientY-lp.y)*k;lp={x:t.clientX,y:t.clientY}}if(G.mode==='play')e.preventDefault()},{passive:false});
  const te=e=>{for(const t of e.changedTouches)if(t.identifier===lid)lid=null};addEventListener('touchend',te);addEventListener('touchcancel',te);
  const hold=(id,on,off)=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();on()});['pointerup','pointercancel','pointerleave'].forEach(n=>el.addEventListener(n,off))};
  hold('fire',()=>G.fireHeld=true,()=>G.fireHeld=false);hold('ads',()=>G.adsHeld=!G.adsHeld,()=>{});
  hold('rel',reload,()=>{});hold('jmp',()=>G.jumpT=true,()=>{});hold('crh',()=>G.crouchT=!G.crouchT,()=>{});hold('nxt',()=>cycle(1),()=>{});hold('pz',pause,()=>{});hold('gfr',()=>throwGadget('frag'),()=>{});hold('use',()=>G.useT=true,()=>G.useT=false);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&!NP)pause()});


// ================= loop =================
let last=performance.now(),errN=0;
const MENUCAM=[[6,14,0],[-5,18,0],[-6,14,0],[4,12,.6],[2,10,0]]; // where the player stands on each map, and which way the camera looks
let HERO=null;const HA={ph:0,lvx:0,lvz:0,sp:0,amp:0,crouch:0,aim:0,pitch:0,headYaw:0,flinch:0,flinchDir:1,reload:0,t:0,fireKick:0,hitHead:0};
function menuScene(dt){
  const [hx,hz,yw]=MENUCAM[(MENU_L-1)%5],wide=innerWidth>innerHeight,a=yw+Math.sin(G.t*.13)*.05,fx=-Math.sin(a),fz=-Math.cos(a),d=wide?3.3:4.2,id=loadout()[0],key=id+JSON.stringify(attOf(id));
  if((!HERO||HERO.key!==key)&&vmReady(id)){if(HERO)disposeBody(HERO);HERO=buildPlayerBody(id,attOf(id));HERO.key=key;setBodyVisible(HERO,true);scene.add(HERO.root)}
  if(HERO){HERO.root.visible=true;HERO.root.position.set(hx,0,hz);HERO.root.rotation.set(0,Math.atan2(Math.sin(yw),Math.cos(yw))-.42,0);HA.t+=dt;HA.headYaw=.35+Math.sin(G.t*.31)*.3;poseSoldier(HERO,HA,dt,0)}
  camera.position.set(hx-fx*d,1.42+Math.sin(G.t*.4)*.008,hz-fz*d);camera.rotation.set(-.05,a,0);camera.fov=34;
  const w=innerWidth,h=innerHeight;camera.setViewOffset(w,h,wide?-w*.055:0,wide?0:h*.12,w,h);camera.updateProjectionMatrix();
  muzzleLight.color.set(0xfff0dc);muzzleLight.intensity=9;muzzleLight.position.set(hx-fx*1.6-fz*-1.3,2.3,hz-fz*1.6-fx*1.3);
  sun.position.copy(camera.position).addScaledVector(sun.userData.dir,90);sun.target.position.set(0,0,0);sun.target.updateMatrixWorld()}
let MENU_L=1;
const NOMB=()=>{FX.uniforms.mb.value.set(0,0);FX.uniforms.rb.value=0};
function adaptRes(ms){
  if(SOFT||document.hidden||ms>120)return;PR.t+=ms;PR.n++;if(PR.n<45)return;const a=PR.t/PR.n;PR.t=PR.n=0;let v=PR.v;
  if(a>19.5)v=Math.max(PR.min,PR.v*Math.max(.8,Math.sqrt(16.5/a)));else if(a<17.4&&++PR.hold>7){PR.hold=0;if(!PR.cap||PR.v*1.1<PR.cap)v=Math.min(PR.max,PR.v*1.1)}
  if(a>19.5){PR.cap=PR.v*.99;PR.capT=performance.now();PR.hold=0}else if(PR.cap&&performance.now()-PR.capT>25000)PR.cap=0;
  if(Math.abs(v-PR.v)>.03){PR.v=v;renderer.setPixelRatio(v);composer.setPixelRatio(v);resize()}
}
function frame(now){
  requestAnimationFrame(frame);
  try{
  adaptRes(now-last);const raw=Math.min(.033,(now-last)/1000);let dt=raw;last=now;
  FX.uniforms.time.value=(now/1000)%100;
  if(G.mode==='play'||G.mode==='clear'){G.slowT=Math.max(0,G.slowT-raw);G.ts=lerp(G.ts,G.slowT>0?(G.mode==='clear'?.25:.42):1,.15);dt*=G.ts}else G.ts=1;
  if(G.mode!=='menu'&&camera.view&&camera.view.enabled){camera.clearViewOffset();camera.updateProjectionMatrix()}
  if(HERO&&G.mode!=='menu'&&HERO.root.visible){HERO.root.visible=false;muzzleLight.intensity=0}
  if(G.mode==='play'){update(dt);updPlayerBody(dt);updateCamera(dt);drawRadar();drawCompass()}
  else if(G.mode==='armory'){updArmory(dt);NOMB()}
  else{G.t+=dt;NOMB();
    if(G.mode==='menu')menuScene(dt);
    updCorpses(dt)}
  gunRoot.visible=G.mode==='play'||G.mode==='pause'||G.mode==='clear'||G.mode==='dead';
  if(G.mode!=='pause')updFx(raw);
  updSprites(dt);updCasings(dt);
  composer.render();
  }catch(e){if(errN++<6)console.error(e);if(errN===6){try{toast('Graphics error','Reload the page if the screen freezes')}catch(_){}}}
}
// Boot: fetch what the menu and the first operation need, then the rest in the background.
progress.cb=p=>{window.__beat&&window.__beat(p.done,p.total)};
MENU_L=SAVE.level;G.cur=loadout()[0];$('ld').style.backgroundImage=`url(assets/ui/op${(SAVE.level-1)%5+1}.webp)`;
await Promise.all([loadSoldiers(),ensureW([G.cur]),prepLevel(SAVE.level),loadAudio(),loadFx()]);
progress.cb=null;
buildLevel(SAVE.level);buildVM(G.cur);G.mode='menu';
showMenu('main');requestAnimationFrame(frame);window.__booted=true;ldUI(false);
if(location.hostname==='localhost')window.__G={ao,MENUCAM,setMenuL:n=>MENU_L=n,buildLevel,prepLevel,showMenu,openArmory,die,drawRadar,drawCompass,updHUD,G,P,GV,SAVE,enemies,corpses,obs,barrels,renderer,scene,camera,startLevel,update,updateCamera,updPlayerBody,updCorpses,makeEnemy,fireWeapon,reload,swapTo,ensureW,killEnemy,explode,composer,recalc,attOf,damageEnemy,get vm(){return vm},get KIT(){return KIT},ammo,look,PR,updFx};
setTimeout(async()=>{for(const id of [...loadout(),...WORDER])try{await ensureW([id])}catch(e){}},2500);
