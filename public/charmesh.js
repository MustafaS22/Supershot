import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Meshy T-pose character GLBs -> skinned meshes on the game's existing IK rig.
const FILES={grunt:'enemy_rifleman.glb',player:'enemy_rifleman.glb',shield:'enemy_rifleman.glb',rusher:'enemy_rusher.glb',marksman:'enemy_sniper.glb',heavy:'enemy_heavy.glb'};
const RAW={};      // file -> raw THREE.BufferGeometry
const PREP={};     // type -> prepared skinned geometry
const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};

export async function loadCharModels(){
  const ld=new GLTFLoader(),files=[...new Set(Object.values(FILES))];
  const run=Promise.all([...files,'player_arm.glb'].map(f=>new Promise(res=>ld.load('./models/'+f,g=>{let geo=null;g.scene.traverse(o=>{if(o.isMesh&&!geo)geo=o.geometry});if(geo)RAW[f]=geo;else console.warn('[charmesh] no mesh in',f);res()},undefined,()=>{console.warn('[charmesh] missing public/models/'+f+' — using procedural fallback rig');res()}))));
  await Promise.race([run,new Promise(r=>setTimeout(r,7000))]);
}
export const hasChar=type=>!!RAW[FILES[type]];

// skeleton rest-pose landmarks (match enemy-model rig): shoulder x .21 y 1.52, elbow -.31, wrist -.62; hip y .91, knee .47, ankle .03
const PAL={
  grunt:{pants:'#3d4832',sleeve:'#4a5a35',vest:'#20262b',boot:'#15171a',helm:'#2e3a26',glove:'#17191c'},
  player:{pants:'#2f3a2c',sleeve:'#3c4a30',vest:'#1a2024',boot:'#121417',helm:'#252d20',glove:'#141618'},
  shield:{pants:'#33403a',sleeve:'#3e4d42',vest:'#1c2228',boot:'#12151a',helm:'#2a342f',glove:'#14171b'},
  rusher:{noskin:1,pants:'#1d2026',sleeve:'#262a32',vest:'#15181d',boot:'#0d0f12',helm:'#1b1d23',glove:'#0f1114'},
  marksman:{noskin:1,pants:'#4b5233',sleeve:'#586238',vest:'#3b4128',boot:'#26241a',helm:'#4d5a30',glove:'#2a2a20',camo:1},
  heavy:{noskin:1,pants:'#2c3036',sleeve:'#3b4048',vest:'#434850',boot:'#1b1d21',helm:'#3a3f47',glove:'#22252a'}
};
const SKIN=new THREE.Color('#b98a68');
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};

function prep(type){
  if(PREP[type])return PREP[type];
  const src=RAW[FILES[type]];if(!src)return null;
  const g=src.clone(),n=g.attributes.position.count,P=g.attributes.position.array;
  let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
  for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1];mnx=Math.min(mnx,x);mxx=Math.max(mxx,x);mny=Math.min(mny,y);mxy=Math.max(mxy,y)}
  const H=mxy-mny,s=1.8/H,cx=(mnx+mxx)/2;
  // z centre from pelvis band
  let zs=0,zc=0;for(let i=0;i<n;i++){const t=(P[i*3+1]-mny)/H;if(t>.4&&t<.6){zs+=P[i*3+2];zc++}}const cz=zc?zs/zc:0;
  // hand height = arm height: mean y of the extreme-|x| vertices
  const ax=[];for(let i=0;i<n;i++)ax.push([Math.abs(P[i*3]-cx),i]);ax.sort((a,b)=>b[0]-a[0]);
  let ay=0;const na=Math.max(8,(n*.01)|0);for(let k=0;k<na;k++)ay+=(P[ax[k][1]*3+1]-mny)*s;ay/=na;
  // y warp: mesh -> skeleton landmarks
  const mk=[0,.072,.468,.936,ay,1.8],sk=[0,.03,.47,.91,1.52,1.8];
  const warp=y=>{for(let k=0;k<5;k++)if(y<=mk[k+1]||k===4)return sk[k]+(y-mk[k])*(sk[k+1]-sk[k])/(mk[k+1]-mk[k]);return y};
  // arm x scale: fingertip -> shoulder+.72
  const X0=.21;let maxA=0;for(let i=0;i<n;i++)maxA=Math.max(maxA,Math.abs(P[i*3]-cx)*s);
  const ka=.72/Math.max(.3,maxA-X0);
  const rest=new Float32Array(n*3),idx=new Uint16Array(n*4),wt=new Float32Array(n*4),col=new Float32Array(n*3);
  const pal=PAL[type],C=k=>new THREE.Color(pal[k]),cP=C('pants'),cS=C('sleeve'),cV=C('vest'),cB=C('boot'),cH=C('helm'),cG=C('glove');
  const tmp=new THREE.Color(),bw=new Array(14);
  for(let i=0;i<n;i++){
    let x=(P[i*3]-cx)*s,y=warp((P[i*3+1]-mny)*s),z=(P[i*3+2]-cz)*s;
    const sg=x<0?-1:1;let ax_=Math.abs(x);
    if(ax_>X0)ax_=X0+(ax_-X0)*ka;x=sg*ax_;
    const ya=Math.abs(y-1.52);
    let aw=ss(.19,.25,ax_)*(y>1.3&&y<1.75?1:0);
    if(ya>.2)aw=0;
    // rest pose: rotate arm part down
    let rx=x,ry=y;
    if(aw>0){const px=sg*(X0+(y-1.52)),py=1.52-(ax_-X0);rx=x*(1-aw)+px*aw;ry=y*(1-aw)+py*aw}
    rest[i*3]=rx;rest[i*3+1]=ry;rest[i*3+2]=z;
    // weights
    bw.fill(0);
    const wH=ss(1.56,1.66,y),bP=1-ss(.96,1.08,y),bC=ss(1.12,1.28,y)*(1-wH),bA=Math.max(0,1-bP-bC-wH);
    let legW=ss(.97,.88,y)*(y<.75?1:ss(.01,.06,ax_));if(aw>0)legW=0;
    const ftn=ss(.11,.05,y),loW=ss(.52,.42,y);// loW: 1 below knee
    const lo=loW*(1-ftn),ft=loW*ftn,up=1-loW;
    const torso=(1-aw)*(1-legW);
    bw[0]=torso*bP;bw[1]=torso*bA;bw[2]=torso*bC;bw[3]=torso*wH;
    const lb=legW;const base=sg>0?11:8;  // lR=11,12,13  lL=8,9,10
    bw[base]=lb*up;bw[base+1]=lb*lo;bw[base+2]=lb*ft;
    const t=ax_-X0,loA=ss(.25,.37,t);const ab=sg>0?4:6;
    bw[ab]=aw*(1-loA);bw[ab+1]=aw*loA;
    // 4 strongest
    const ord=bw.map((w,k)=>[w,k]).sort((a,b)=>b[0]-a[0]).slice(0,4);let sum=ord.reduce((a,b)=>a+b[0],0)||1;
    for(let k=0;k<4;k++){idx[i*4+k]=ord[k][1];wt[i*4+k]=ord[k][0]/sum}
    // colour (rest space)
    const noise=.85+.3*hash(Math.round(rx*60),Math.round(ry*60),Math.round(z*60));
    let c=cP;
    if(ry<.13)c=cB;
    else if(ry<.95&&aw>.5)c=cG;                       // hands
    else if(aw>.3)c=cS;
    else if(ry>1.0&&ry<1.5&&Math.abs(rx)<.27)c=cV;
    else if(!pal.noskin&&ry>=1.5&&ry<1.6&&Math.abs(rx)<.08)c=SKIN;  // neck
    else if(ry>=1.6)c=(!pal.noskin&&z>.04&&ry<1.7&&Math.abs(rx)<.09)?SKIN:cH;
    tmp.copy(c);if(pal.camo&&ry>.13&&c!==SKIN){const f=hash(Math.floor(rx*9),Math.floor(ry*9),Math.floor(z*9));tmp.lerp(f>.6?new THREE.Color('#2b3320'):f>.3?new THREE.Color('#5d5a3a'):tmp,.55)}
    tmp.multiplyScalar(noise);col[i*3]=tmp.r;col[i*3+1]=tmp.g;col[i*3+2]=tmp.b;
  }
  g.setAttribute('position',new THREE.BufferAttribute(rest,3));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(idx,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(wt,4));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.deleteAttribute('uv');g.deleteAttribute('normal');g.computeVertexNormals();g.computeBoundingSphere();
  return PREP[type]=g;
}

// bones in the game's existing interface; parts {pelvis,abd,chest,head,aR,aL,lL,lR} hold Groups -> swap for Bones
export function makeSkinned(type,mat){
  const g=prep(type);if(!g)return null;
  const B=()=>new THREE.Bone(),root=new THREE.Group();
  const pelvis=B(),abd=B(),chest=B(),head=B();
  pelvis.position.y=.95;root.add(pelvis);abd.position.y=.1;pelvis.add(abd);chest.position.y=.2;abd.add(chest);head.position.set(0,.45,0);chest.add(head);
  const arm=sx=>{const up=B(),lo=B();up.position.set(sx*.21,.27,0);chest.add(up);lo.position.y=-.31;up.add(lo);return {up,lo}};
  const leg=sx=>{const up=B(),lo=B(),ft=B();up.position.set(sx*.1,-.04,0);pelvis.add(up);lo.position.y=-.44;up.add(lo);ft.position.y=-.44;lo.add(ft);return {up,lo,ft}};
  const aR=arm(1),aL=arm(-1),lL=leg(-1),lR=leg(1);
  const bones=[pelvis,abd,chest,head,aR.up,aR.lo,aL.up,aL.lo,lL.up,lL.lo,lL.ft,lR.up,lR.lo,lR.ft];
  root.updateMatrixWorld(true);
  const sk=new THREE.Skeleton(bones),mesh=new THREE.SkinnedMesh(g,mat);
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);mesh.bind(sk,new THREE.Matrix4());
  const neck=new THREE.Group();chest.add(neck);
  return {root,pelvis,abd,chest,head,neck,aR,aL,lL,lR,mesh};
}

// first-person viewmodel arms: skinned sleeves + gloved hands cut from the character mesh. Each arm = 2 bones (up,lo), hangs from shoulder at origin of `up`.
const ARMG={};
function armGeo(side){
  if(ARMG[side])return ARMG[side];
  const g=prep('player');if(!g)return null;
  const b0=side>0?4:6,P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,C=g.attributes.color,N=g.index?g.index.array:null;
  const wOf=i=>{let w=0;for(let k=0;k<4;k++){const b=I.array[i*4+k];if(b===b0||b===b0+1)w+=W.array[i*4+k]}return w};
  const map=new Map(),pos=[],col=[],ski=[],skw=[],idx=[];
  const take=i=>{if(map.has(i))return map.get(i);const n=pos.length/3;map.set(i,n);pos.push(P.getX(i)-side*.21,P.getY(i)-1.52,P.getZ(i));col.push(C.getX(i),C.getY(i),C.getZ(i));
    let a=0,bb=0;for(let k=0;k<4;k++){const b=I.array[i*4+k];if(b===b0)a+=W.array[i*4+k];else if(b===b0+1)bb+=W.array[i*4+k]}const t=a+bb||1;ski.push(0,1,0,0);skw.push(a/t,bb/t,0,0);return n};
  const cnt=N?N.length:P.count;
  for(let t=0;t<cnt;t+=3){const a=N?N[t]:t,b=N?N[t+1]:t+1,c=N?N[t+2]:t+2;if(wOf(a)>.97&&wOf(b)>.97&&wOf(c)>.97)idx.push(take(a),take(b),take(c))}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  out.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ski,4));out.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skw,4));out.setIndex(idx);out.computeVertexNormals();
  return ARMG[side]=out;
}
const ARMAX=new THREE.Vector3(0.43298766,-0.8984469,-0.07290304); // sleeve-ward axis of player_arm.glb
let ARMM=null;
function armGeoRigid(){
  if(ARMM)return ARMM;const src=RAW['player_arm.glb'];if(!src)return null;
  const P=src.attributes.position,n=P.count,c=new THREE.Vector3();
  for(let i=0;i<n;i++)c.add(new THREE.Vector3(P.getX(i),P.getY(i),P.getZ(i)));c.divideScalar(n);
  const q=new THREE.Quaternion().setFromUnitVectors(ARMAX,new THREE.Vector3(0,1,0)),S=.25,pos=new Float32Array(n*3),col=new Float32Array(n*3),v=new THREE.Vector3(),cs=new THREE.Color('#2f3d27'),cg=new THREE.Color('#15171a'),cm=new THREE.Color();
  const keep=new Uint8Array(n);
  for(let i=0;i<n;i++){
    v.set(P.getX(i),P.getY(i),P.getZ(i));const y0=v.y;v.sub(c);const t=v.dot(ARMAX);keep[i]=y0>.52?0:1; // drop the handle rod above the fist
    v.applyQuaternion(q).multiplyScalar(S);v.y+=-.3+.15*S*0-(-.15)*S;
    pos[i*3]=v.x;pos[i*3+1]=v.y;pos[i*3+2]=v.z;
    cm.copy(t>-.12?cs:cg);const sh=.88+.24*hash(Math.round(v.x*80),Math.round(v.y*80),Math.round(v.z*80));cm.multiplyScalar(sh);col[i*3]=cm.r;col[i*3+1]=cm.g;col[i*3+2]=cm.b;
  }
  const idx=[],I=src.index.array;for(let t=0;t<I.length;t+=3)if(keep[I[t]]&&keep[I[t+1]]&&keep[I[t+2]])idx.push(I[t],I[t+1],I[t+2]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  return ARMM=g;
}
export const hasArms=()=>!!armGeoRigid();
// rigid Meshy forearm+glove on the lo bone; procedural sleeve for the upper arm (off-screen mostly)
export function makeArm(side,mat){
  const g=armGeoRigid();if(!g)return null;
  const up=new THREE.Group(),lo=new THREE.Group();lo.position.y=-.3;up.add(lo);
  const fm=new THREE.Mesh(g,mat);fm.scale.x=side;fm.rotation.y=ARMROLL*side;lo.add(fm);
  const ua=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.26,4,10),mat.userData.sleeveMat||mat);ua.position.y=-.15;up.add(ua);
  return {up,lo,fm};
}
export let ARMROLL=-Math.PI/2;export const setArmRoll=r=>{ARMROLL=r};
