import * as THREE from 'three';
import {glb,tex} from './assets.js';
import {addAttachments,defAtt,PARTS} from './weapons.js';
const V3=THREE.Vector3,M4=THREE.Matrix4;

// Animated first-person rigs. Every rig is a licensed artist model; see CREDITS.md.
// fwd: direction the gun points in the bind pose. eye: camera position in rig space.
export const RIGS={
  ak:{file:'vm/ak',arms:1,scale:.5,fwd:1,eye:[0,.45,-.12],body:/^PBody/,gun:/Object_9[79]/,mag:/^Pmag_/,face:1,
    clips:{idle:'Rig|AK_Idle',walk:'Rig|AK_Walk',run:'Rig|AK_Run',draw:'Rig|AK_Draw',shot:'Rig|AK_Shot',reload:'Rig|AK_Reload',reloadE:'Rig|AK_Reload_full'}},
  pistol:{file:'vm/pistol',arms:1,fwd:1,eye:[0,.22,0],body:/^PBody/,gun:/Object_9[135]/,mag:/^Pmag/,face:1,
    clips:{idle:'Armature|FPS_Pistol_Idle',walk:'Armature|FPS_Pistol_Walk',shot:'Armature|FPS_Pistol_Fire',reload:'Armature|FPS_Pistol_Reload_easy',reloadE:'Armature|FPS_Pistol_Reload_full'}},
  smg:{file:'vm/smg',arms:1,scale:.5,fwd:1,eye:[0,.46,-.04],body:/^PBody/,gun:/Object_9[346]/,mag:/^Pmag_061/,face:1,
    clips:{idle:'Rig|KDW_DPose_Idle',walk:'Rig|KDW_Walk',run:'Rig|KDW_Run',draw:'Rig|KDW_Draw',shot:'Rig|KDW_Shot',reload:'Rig|KDW_Reload_fast',reloadE:'Rig|KDW_Reload_full'}},
  saiga:{file:'vm/saiga',arms:1,scale:.46,fwd:1,eye:[0,.47,0],body:/^Saiga/,gun:/Object_93/,mag:/^Pmag/,face:1,
    clips:{idle:'Armature|Saiga_Idle',walk:'Armature|Saiga_Walk',shot:'Armature|Saiga_Fire',reload:'Armature|Saiga_Reload_Fast',reloadE:'Armature|Saiga_Reload_Full'}},
  remington:{file:'vm/remington',fwd:1,eye:[0,.22,0],body:/^Body_/,gun:/Object_9[24]/,face:1,
    clips:{idle:'Armature|SG_FPS_Idle',walk:'Armature|SG_FPS_Walk',shot:'Armature|SG_FPS_Shot',reload:'Armature|SG_FPS_Reload'}},
  m4:{file:'vm/m4',fwd:1,eye:[.01,1.54,-.1],rigid:'Main_M4_D_0',gun:/M4_D|Bullet/,face:1,
    clips:{idle:['Fire',7.53,7.56],draw:['Draw',8.97,10],shot:['Fire',7.53,8.33],reload:['Reload',.03,3.67],reloadE:['Reload_Empty',3.7,7.5]}},
  aks74u:{file:'vm/aks74u',fwd:-1,eye:[-.02,-.01,.13],body:/^wpn_body/,gun:/Object_1[012]/,face:-1,
    clips:{idle:['armature|Fire_single',0,.02],draw:'armature|Put_in',shot:'armature|Fire_single',reload:'armature|Reload_t',reloadE:'armature|Reload_f'}}
};
// Downloaded static guns: axis the muzzle points along, real length in metres.
export const STATIC={
  deagle:{axis:'+z',len:.273,skip:/^Bullet/},m249:{axis:'+z',len:1.04},svd:{axis:'+z',len:1.22},m24:{axis:'+x',len:1.09},akm:{axis:'-z',len:.88},m4a1:{axis:'-x',len:.84},r870:{axis:'-x',len:1.0},mp5:{axis:'-z',len:.68}
};
// Weapon id -> rig, optional replacement gun, and points in gun space (metres, -Z forward, origin on the bore at the gun's middle).
// Points are [y,z] in metres. scope: the model already carries a scope on that axis.
export const WCFG={
  m9:{rig:'pistol',rear:[.035,.082],front:[.035,-.089],optic:[.031,.03],under:[-.03,-.05],hip:[.02,.012,.05]},
  de50:{rig:'pistol',swap:'deagle',off:[0,.01,-.017],rear:[.017,.094],front:[.018,-.13],optic:[.016,.02],under:[-.03,-.07],hip:[.02,.012,.04]},
  vx9:{rig:'smg',muz:-.312,rear:[.045,.122],front:[.045,-.122],optic:[.038,.02],under:[-.045,-.17],hip:[.02,-.02,-.04]},
  pdw57:{rig:'aks74u',rear:[.057,-.035],front:[.06,-.274],optic:[.044,.06],under:[-.03,-.17],hip:[-.02,-.02,-.06]},
  ar76:{rig:'m4',rear:[.066,.148],front:[.066,-.262],optic:[.044,.0],under:[-.028,-.14],hip:[.01,-.03,-.12]},
  ka47:{rig:'ak',rear:[.067,-.112],front:[.068,-.558],optic:[.055,.08],under:[-.04,-.21],hip:[.025,-.03,-.07],relief:.4},
  mg60:{rig:'ak',swap:'m249',off:[0,0,.05],rear:[.07,.262],front:[.07,-.394],optic:[.056,.08],under:[-.06,-.12],hip:[.04,-.05,-.08],relief:.14},
  m870:{rig:'remington',rear:[.02,.15],front:[.017,-.598],optic:[.014,.08],under:[-.06,-.3],hip:[.01,-.03,-.1]},
  sg12:{rig:'saiga',muz:-.478,rear:[.054,-.045],front:[.053,-.246],optic:[.048,.1],under:[-.045,-.2],hip:[.03,-.04,-.07],relief:.34},
  dmr14:{rig:'ak',swap:'svd',off:[0,-.03,-.12],rear:[.042,.058],front:[.054,-.515],optic:[.1,.2],scope:[.068,.368],under:[-.03,-.15],hip:[.03,-.03,-.06]},
  kr50:{rig:'ak',swap:'m24',off:[0,-.04,-.02],rear:[.02,.1],front:[.02,-.5],optic:[.02,.1],scope:[.052,.281],scopeParts:/Object_2[0-3]/,under:[-.045,-.2],hip:[.03,-.03,-.06]}
};
const rigs={},stat={};
let armTex=null;
const eachMat=(o,f)=>o.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(f)});

function clipOf(g,def){
  if(!def)return null;const [n,a,b]=Array.isArray(def)?def:[def];let c=g.animations.find(x=>x.name===n);if(!c)return null;
  if(a!==undefined){c=THREE.AnimationUtils.subclip(c,n+a,Math.round(a*1000),Math.round(b*1000),1000)}
  return c;
}
const ascii=(m,re)=>re.test(m.name)||(m.parent&&re.test(m.parent.name));
// The arms come from different artists. These helpers dress them alike: brown gloves and olive cloth.
const floatPos=g=>{const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){a[i*3]=p.getX(i);a[i*3+1]=p.getY(i);a[i*3+2]=p.getZ(i)}return a};
function outfit(m,k){
  if(k==='m4')return;m.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    {vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.299,.587,.114));${k==='aks74u'?'diffuseColor.rgb=mix(l*vec3(1.08,.98,.78),c,.12)*.42+vec3(.012,.01,.007);':'float skin=smoothstep(.1,.22,(c.r-c.b)/max(c.r,.001)-.18)*smoothstep(.12,.22,c.r);diffuseColor.rgb=mix(c*vec3(1.2,1.02,.78),vec3(.035,.03,.022),skin);'}}`)};m.customProgramCacheKey=()=>'outfit'+k;m.needsUpdate=true;
}
function trimRim(g,rings=2){ // the lip at a sleeve's open top end folds outwards and shows as a stray shard in reloads
  const p=g.attributes.position,id=new Map(),w=[];for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(4)+','+p.getY(i).toFixed(4)+','+p.getZ(i).toFixed(4);if(!id.has(k))id.set(k,i);w[i]=id.get(k)}
  let I=Array.from(g.index.array);for(;rings--;){const E=new Map(),rim=new Set();for(let i=0;i<I.length;i+=3)for(let j=0;j<3;j++){const a=w[I[i+j]],b=w[I[i+(j+1)%3]],k=a<b?a+'_'+b:b+'_'+a;E.set(k,(E.get(k)||0)+1)}
    for(const [k,n] of E)if(n===1)for(const q of k.split('_'))rim.add(+q);const O=[];for(let i=0;i<I.length;i+=3)if(![0,1,2].some(j=>rim.has(w[I[i+j]])))O.push(I[i],I[i+1],I[i+2]);I=O}
  g.setIndex(I);
}
function sleeve(o){ // cloth over a bare forearm, wearing the sleeve area of the shared arm texture
  const src=o.geometry,a=floatPos(src),I=src.index,keep=[];for(let i=0;i<I.count;i+=3){const t=[I.getX(i),I.getX(i+1),I.getX(i+2)];if(t.every(q=>Math.abs(a[q*3])<.765))keep.push(...t)}
  const g=new THREE.BufferGeometry(),n=src.attributes.normal,P=new Float32Array(a.length),U=new Float32Array(a.length/3*2);
  for(let i=0;i<a.length/3;i++){const x=Math.abs(a[i*3]),t=Math.min(1,Math.max(0,(.765-x)/.35)),f=.027+.004*Math.sin(x*70+a[i*3+1]*40);
    P[i*3]=a[i*3];P[i*3+1]=a[i*3+1]+n.getY(i)*f;P[i*3+2]=a[i*3+2]+n.getZ(i)*f;U[i*2]=.09+.5*Math.abs(Math.atan2(a[i*3+1],a[i*3+2]+.027))/Math.PI;U[i*2+1]=.45+t*.42}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',n);g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('skinIndex',src.attributes.skinIndex);g.setAttribute('skinWeight',src.attributes.skinWeight);g.setIndex(keep);
  const m=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({map:armTex[0],normalMap:armTex[1],roughnessMap:armTex[2],metalness:0,side:THREE.DoubleSide}));
  m.name='sleeve';m.frustumCulled=false;m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.bind(o.skeleton,o.bindMatrix);return m;
}
async function loadRig(k){
  if(rigs[k])return rigs[k];const C=RIGS[k],g=await glb(C.file),root=g.scene;let bare=null;const R={k,C,root,gun:[],clips:{}};
  if(!armTex)armTex=await Promise.all([tex('vm/arms_color',{srgb:true}),tex('vm/arms_normal'),tex('vm/arms_orm')]);
  root.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.castShadow=o.receiveShadow=false;
    const m=o.material;if(C.arms&&m.name==='arms'){m.map=armTex[0];m.normalMap=armTex[1];m.roughnessMap=armTex[2];m.metalness=0;m.roughness=1;m.side=THREE.FrontSide;m.needsUpdate=true;trimRim(o.geometry)}
    if(ascii(o,C.gun))R.gun.push(o);else{R.armsMesh=o;if(!C.arms)outfit(m,k);if(m.name==='Hand_D'){bare=o;m.map=null;m.color.set(0x2b2c25);m.roughness=.8;m.metalness=0;m.needsUpdate=true}}}); // the glove is fingerless: its fingers wear leather too
  if(bare)bare.parent.add(sleeve(bare));
  for(const n in C.clips)R.clips[n]=clipOf(g,C.clips[n]);
  R.mix=new THREE.AnimationMixer(root);R.act={};for(const n in R.clips)if(R.clips[n]){const a=R.act[n]=R.mix.clipAction(R.clips[n]);if(!/idle|walk|run/.test(n)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}
  // pose at idle, find the gun frame
  R.act.idle.play();R.mix.setTime(0);root.updateMatrixWorld(true);
  let mesh,bone,L,ji=-1;
  if(C.rigid){mesh=root.getObjectByName(C.rigid);bone=mesh.parent;L=mesh.matrix.clone()}
  else{mesh=R.gun.find(o=>o.isSkinnedMesh&&o.skeleton.bones.some(b=>C.body.test(b.name)));ji=mesh.skeleton.bones.findIndex(b=>C.body.test(b.name));bone=mesh.skeleton.bones[ji];L=mesh.skeleton.boneInverses[ji].clone().multiply(mesh.bindMatrix)}
  const pts=[];for(const m of C.rigid?[mesh]:R.gun){if(!C.rigid&&m.skeleton.bones[ji]!==bone)continue;const p=m.geometry.attributes.position,J=m.geometry.attributes.skinIndex,W=m.geometry.attributes.skinWeight;
    const rel=m===mesh?null:mesh.bindMatrix.clone();
    if(m!==mesh&&!C.rigid)continue; // other primitives use their own quantised space
    for(let i=0;i<p.count;i++){if(J){let b=0,bw=-1;for(let q=0;q<4;q++){const w=W.getComponent(i,q);if(w>bw){bw=w;b=J.getComponent(i,q)}}if(b!==ji)continue}pts.push([p.getX(i),p.getY(i),p.getZ(i)])}}
  const zf=pts.map(p=>p[2]*C.fwd),zmax=Math.max(...zf),zmin=Math.min(...zf),tip=pts.filter((p,i)=>zf[i]>zmax-(zmax-zmin)*.012);
  const mid=i=>(Math.min(...tip.map(p=>p[i]))+Math.max(...tip.map(p=>p[i])))/2;
  const K=C.scale||1,s=new V3().setFromMatrixScale(bone.matrixWorld.clone().multiply(L)).x*K;
  const F=new THREE.Group();F.name='gunSpace';F.matrixAutoUpdate=false;
  F.matrix.copy(L).multiply(new M4().makeTranslation(mid(0),mid(1),(zmax+zmin)/2*C.fwd)).multiply(new M4().makeRotationY(C.fwd>0?Math.PI:0)).multiply(new M4().makeScale(1/s,1/s,1/s));
  bone.add(F);root.updateMatrixWorld(true);R.F=F;R.len=(zmax-zmin)*s;R.muz=-(zmax-zmin)*s/2;
  if(C.mag)root.traverse(o=>{if(o.isBone&&C.mag.test(o.name))R.magBone=o});
  // view transform: puts the rig's camera at the origin looking down -Z
  R.view=new M4().makeRotationY(C.face>0?Math.PI:0).multiply(new M4().makeScale(K,K,K)).multiply(new M4().makeTranslation(-C.eye[0],-C.eye[1],-C.eye[2]));
  R.idleF=new M4().multiplyMatrices(R.view,F.matrixWorld);
  rigs[k]=R;bake(k);return R; // baked now: baking later would stop the animation in the player's hands
}
// Static gun aligned to gun space: -Z forward, bore on the axis, middle at the origin.
async function loadStatic(k){
  if(stat[k])return stat[k];const C=STATIC[k],g=(await glb('gun/'+k)).scene,G=new THREE.Group(),kill=[];
  g.traverse(o=>{if(o.isMesh){if(C.skip&&(C.skip.test(o.name)))kill.push(o);o.castShadow=true}});kill.forEach(o=>o.removeFromParent());
  const rot={'+z':Math.PI,'-z':0,'+x':Math.PI/2,'-x':-Math.PI/2}[C.axis],H=new THREE.Group();H.rotation.y=rot;H.add(g);G.add(H);G.updateMatrixWorld(true);
  const bb=new THREE.Box3().setFromObject(G,true),s=C.len/(bb.max.z-bb.min.z);H.scale.setScalar(s);G.updateMatrixWorld(true);
  const v=new V3(),b2=new THREE.Box3().setFromObject(G,true),tip=new THREE.Box3();
  g.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.z<b2.min.z+C.len*.012)tip.expandByPoint(v)}}});
  const c=tip.getCenter(new V3());H.position.set(-c.x,-c.y,-(b2.min.z+b2.max.z)/2);G.userData.k=k;
  if(k==='m24'){G.updateMatrixWorld(true);const q=new THREE.Group();G.traverse(o=>{if(o.isMesh&&WCFG.kr50.scopeParts.test(o.name)){const m=o.clone();m.matrix.copy(o.matrixWorld).premultiply(new M4().makeTranslation(0,-.052,-.117));m.matrixAutoUpdate=false;q.add(m)}});PARTS.scope=q}
  return stat[k]=G;
}
export async function loadWeapons(ids){await Promise.all([loadStatic('m24'),...[...new Set(ids)].map(async id=>{const C=WCFG[id];await loadRig(C.rig);if(C.swap)await loadStatic(C.swap)})])}
export const loadStaticGuns=ks=>Promise.all(ks.map(loadStatic));
export const vmReady=id=>!!rigs[WCFG[id].rig]&&(!WCFG[id].swap||!!stat[WCFG[id].swap]);
export const _rigs=rigs,_stat=stat;

// Bake a rig's gun out of its idle pose into a static, aligned group.
const baked={};
function bake(k){
  if(baked[k])return baked[k];const R=rigs[k],G=new THREE.Group(),inv=new M4(),v=new V3(),n=new V3(),nm=new THREE.Matrix3();
  R.mix.stopAllAction();R.act.idle.reset().play();R.mix.setTime(0);R.root.updateMatrixWorld(true);inv.copy(R.F.matrixWorld).invert();
  for(const m of R.gun){if(R.C.rigid&&/Bullet|Mag2/.test(m.name)||k==='remington'&&/Object_94/.test(m.name))continue;const src=m.geometry,g=new THREE.BufferGeometry(),p=src.attributes.position,N=src.attributes.normal,c=p.count,P=new Float32Array(c*3),Q=new Float32Array(c*3);
    if(m.isSkinnedMesh)m.skeleton.update();const mw=inv.clone().multiply(m.matrixWorld),bm=new M4(),J=src.attributes.skinIndex,W=src.attributes.skinWeight;let far=0;
    for(let i=0;i<c;i++){v.fromBufferAttribute(p,i);n.fromBufferAttribute(N,i);
      if(m.isSkinnedMesh){let b=0,bw=-1;for(let q=0;q<4;q++){const w=W.getComponent(i,q);if(w>bw){bw=w;b=J.getComponent(i,q)}}
        bm.fromArray(m.skeleton.boneMatrices,b*16);bm.multiplyMatrices(m.bindMatrixInverse,bm).multiply(m.bindMatrix).premultiply(mw)}else bm.copy(mw);
      v.applyMatrix4(bm);nm.setFromMatrix4(bm);n.applyMatrix3(nm).normalize();v.toArray(P,i*3);n.toArray(Q,i*3);if(v.length()>1.2)far++}
    if(far>c*.5)continue; // spare magazine parked out of view
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));for(const a of ['uv','uv1','color'])if(src.attributes[a])g.setAttribute(a,src.attributes[a]);g.setIndex(src.index);
    g.computeBoundingBox();if(g.boundingBox.min.y<-.36&&g.boundingBox.max.y<-.02)continue;
    const o=new THREE.Mesh(g,m.material);o.castShadow=true;G.add(o)}
  return baked[k]=G;
}
export function staticGun(id,att=defAtt(id)){
  const C=WCFG[id],g=new THREE.Group(),b=C.swap?stat[C.swap].clone(true):bake(C.rig).clone(true);g.add(b);
  setPts(g,id,att);return g;
}
export function worldGun(k){const g=stat[k].clone(true),L=STATIC[k].len;g.userData={muzzle:new V3(0,0,-L/2),eject:new V3(.02,.02,-.02)};return g}
function setPts(g,id,att){
  const C=WCFG[id],R=rigs[C.rig],L=C.swap?STATIC[C.swap].len:R.len,mz=C.muz??-L/2,yz=p=>new V3(0,p[0],p[1]),U=g.userData;
  Object.assign(U,{id,muzzle:new V3(0,0,mz),eject:new V3(.018,.012,(C.rear[1]+C.front[1])/4),pts:{muzzle:new V3(0,0,mz),optic:yz(C.optic),under:yz(C.under)},rail:C.rear[0],sight:C.rear[0],opticId:null});
  const own=C.scope&&/acog|scope/.test(att.optic),a={...att,optic:own?'irons':att.optic};
  addAttachments(g,id,a);
  if(own){U.sight=C.scope[0];U.sightZ=C.scope[1];U.opticId=att.optic;U.tilt=0}
  else if(U.opticId){U.sightZ=C.optic[1]+(/scope|acog/.test(U.opticId)?.12:.03);U.tilt=0}
  else{U.sight=C.rear[0];U.sightZ=C.rear[1];U.tilt=-Math.atan2(C.front[0]-C.rear[0],C.rear[1]-C.front[1])}
  if(C.scopeParts&&!own)g.traverse(o=>{if(o.isMesh&&C.scopeParts.test(o.name))o.visible=false});
}

const _a=new M4(),_b=new M4(),_p=new V3(),_q=new THREE.Quaternion(),_s=new V3(),_p2=new V3(),_q2=new THREE.Quaternion(),_e=new THREE.Euler();
export function makeVM(id,att){
  const C=WCFG[id],R=rigs[C.rig],g=new THREE.Group(),hold=new THREE.Group(),gun=new THREE.Group();
  g.add(hold);hold.matrixAutoUpdate=false;hold.add(R.root);
  [...R.F.children].forEach(c=>R.F.remove(c));if(R.magX){R.magX.removeFromParent();R.magX=null}
  R.F.add(gun);R.gun.forEach(m=>m.visible=!C.swap);
  if(C.swap){const s=stat[C.swap].clone(true),o=C.off||[0,0,0];s.position.set(...o);gun.add(s);gun.position.set(0,0,0);s.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.castShadow=false}});
    if(C.off){gun.position.set(...o);s.position.set(0,0,0)}}
  setPts(gun,id,att);gun.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  const U=gun.userData,scoped=/scope8|scope12|acog/.test(att.optic);
  R.mix.stopAllAction();R.act.idle.reset().setEffectiveWeight(1).play();
  // aimed transform: gun space -> eye with the sight line on the camera axis
  const relief=(!U.opticId&&C.relief)||(/pistol/.test(C.rig)?.42:U.opticId?.2:.26),x=0,y=U.sight,z=U.sightZ;
  const target=new M4().makeTranslation(0,0,-relief).multiply(new M4().makeRotationX(U.tilt||0)).multiply(new M4().makeTranslation(-x,-y,-z));
  const gw=R.idleF.clone().multiply(new M4().makeTranslation(...(C.off||[0,0,0])));
  const A=target.multiply(gw.invert()),ap=new V3(),aq=new THREE.Quaternion(),as=new V3();A.decompose(ap,aq,as);
  const hip=C.hip||[0,0,0],S={state:'idle',w:{walk:0,run:0},one:null,oneW:0,shotT:9};
  const play=(n,dur,from=0,to=1)=>{const a=R.act[n];if(!a)return 0;if(S.one&&S.one!==a)S.one.stop();const L=a.getClip().duration;a.reset();a.time=L*from;a.setEffectiveTimeScale(dur?L*(to-from)/dur:1);a.setEffectiveWeight(1);a.play();S.one=a;S.name=n;S.end=L*to;S.t=0;S.out=0;return dur||L*(to-from)};
  const vm={g,gun,U,id,att,scoped,R,C,S,play,has:n=>!!R.act[n],
    stop(){if(S.one){S.out=1e-6}},
    // ads 0..1, sp speed 0..1, run 0..1, kick spring, draw 1..0
    update(dt,o){
      const {ads=0,move=0,run=0}=o,k=x=>1-Math.exp(-dt*x);
      S.w.walk+=((R.act.walk?move*(1-run):0)*(1-ads*.85)-S.w.walk)*k(9);S.w.run+=((R.act.run?run:0)-S.w.run)*k(9);
      let one=0;if(S.one){S.t+=dt;const a=S.one;if(!S.out&&a.time>=S.end-.02)S.out=1e-6;if(S.out)S.out+=dt;const fi=Math.min(1,S.t/(S.name==='shot'?.02:.1)),fo=S.out?Math.max(0,1-S.out/.18):1;one=fi*fo*(S.name==='shot'?1-ads*.55:1);if(S.out&&fo<=0){a.stop();S.one=null}else a.setEffectiveWeight(one)}
      const rest=1-one,W=S.w;for(const n of ['walk','run'])if(R.act[n]){const a=R.act[n];if(W[n]>.002){if(!a.isRunning())a.play();a.setEffectiveWeight(W[n]*rest)}else if(a.isRunning())a.stop()}
      R.act.idle.setEffectiveWeight(Math.max(.0001,(1-W.walk-W.run)*rest));R.act.idle.setEffectiveTimeScale(1-ads*.8);
      R.mix.update(dt);
      const e=ads*ads*(3-2*ads),rl=S.name&&/reload|draw/.test(S.name)?one:0,aim=e*(1-rl);
      _p.set(...hip).multiplyScalar(1-aim);_p2.copy(ap).multiplyScalar(aim);_q.identity().slerp(aq,aim);
      _a.compose(_p2.add(_p),_q,_s.set(1,1,1));hold.matrix.copy(_a).multiply(R.view);hold.matrixWorldNeedsUpdate=true}
  };
  vm.update(0,{});return vm;
}
