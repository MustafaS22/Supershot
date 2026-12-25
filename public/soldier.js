import * as THREE from 'three';
import * as SK from 'three/addons/utils/SkeletonUtils.js';
import {glb} from './assets.js';
import {worldGun,loadStaticGuns,staticGun} from './viewmodel.js';
const V3=THREE.Vector3,Q=THREE.Quaternion;
// Microsoft Rocketbox avatars (MIT) with Quaternius clips (CC0). Forward is +Z, origin at the feet, metres.
const LOOK={
  grunt:{f:['a','b','g'],tint:0xffffff,gun:'m4a1',hands:[[0,-.075,.13],[0,-.035,-.17]]},
  rusher:{f:['d'],tint:0x8c8478,gun:'r870',hands:[[0,-.035,.2],[0,-.055,-.16]]},
  marksman:{f:['e'],tint:0xb9c29a,gun:'svd',hands:[[0,-.05,.36],[0,-.035,-.12]]},
  heavy:{f:['c'],tint:0x6e6c68,gun:'m249',hands:[[0,-.11,.2],[0,-.06,-.12]]},
  shield:{f:['b'],tint:0x7c8288,gun:'mp5',hands:[[0,-.08,.12],[0,-.02,-.1]]},
  player:{f:['a'],tint:0xffffff,gun:'m4a1',hands:[[0,-.075,.13],[0,-.035,-.17]]}
};
let clips=null;const src={},MATS={};
export async function loadSoldiers(){
  const [an]=await Promise.all([glb('char/anims'),...['a','b','c','d','e','g'].map(async k=>{src[k]=(await glb('char/soldier_'+k)).scene}),loadStaticGuns(['m4a1','r870','svd','m249','mp5','akm'])]);
  clips={};for(const c of an.animations){const n=c.name.split('|').pop();c.tracks=c.tracks.filter(t=>(n==='grip')===/Finger/.test(t.name));clips[n]=c}
}
const B=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L_Clavicle','L_UpperArm','L_Forearm','L_Hand','R_Clavicle','R_UpperArm','R_Forearm','R_Hand','L_Thigh','L_Calf','R_Thigh','R_Calf','L_Finger1','L_Finger2','L_Finger4','R_Finger1','R_Finger2','R_Finger4'];
const HIT=new THREE.MeshBasicMaterial({visible:false});
const hg={head:new THREE.SphereGeometry(.135,8,6),body:new THREE.CapsuleGeometry(.19,.34,3,8),leg:new THREE.CapsuleGeometry(.085,.3,2,6)};
const shieldM=new THREE.MeshStandardMaterial({color:0x15171a,roughness:.62,metalness:.1}),shieldG=new THREE.MeshStandardMaterial({color:0x9fc0cc,roughness:.1,metalness:0,transparent:true,opacity:.28,side:THREE.DoubleSide});
export function buildSoldier(type,opts={}){
  const L=LOOK[type]||LOOK.grunt,k=L.f[(Math.random()*L.f.length)|0],root=new THREE.Group(),body=SK.clone(src[k]);root.add(body);
  const mats=[],lod=[[],[]],b={};
  body.traverse(o=>{if(o.isBone||/^Bip01/.test(o.name)){const n=o.name.replace(/^Bip01_?/,'');if(B.includes(n))b[n]=o}
    if(o.isMesh){const lo=/_lod1/.test(o.name)||/_lod1/.test(o.parent.name);lod[lo?1:0].push(o);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;o.visible=!lo}});
  const m0=lod[0][0].material,mat=m0.clone();mat.color.set(L.tint);mat.metalness=0;mat.emissive=new THREE.Color(0);mats.push(mat);for(const l of lod)for(const o of l)o.material=mat;
  if(type==='heavy')root.scale.setScalar(1.1);
  const gun=opts.gun||worldGun(L.gun);root.add(gun);
  const hit=[],add=(bone,g,part,y=0,z=0,s=1)=>{const h=new THREE.Mesh(g,HIT);h.visible=false;h.userData.part=part;h.userData.off=new V3(0,y,z);h.userData.bone=bone;h.scale.setScalar(s);root.add(h);hit.push(h);return h};
  add('Head',hg.head,'h',.06,.02);add('Spine1',hg.body,'t',.02,.02);for(const s of ['L','R']){add(s+'_Thigh',hg.leg,'l');add(s+'_Calf',hg.leg,'l')}
  const m={root,body,b,mats,gun,hit,type,hands:opts.hands||L.hands,lod,mix:new THREE.AnimationMixer(body),act:{},w:{},hitT:9,yawL:0,ready:0};
  if(type==='shield'){const s=new THREE.Group(),c=new THREE.CylinderGeometry(.75,.75,1.15,14,1,true,-.38,.76);c.translate(0,0,-.75);const p=new THREE.Mesh(c,shieldM);p.castShadow=true;p.material.side=THREE.DoubleSide;const g=new THREE.Mesh(new THREE.CylinderGeometry(.755,.755,.2,10,1,true,-.22,.44).translate(0,0,-.75),shieldG);g.position.y=.34;
    const hx=new THREE.Mesh(new THREE.BoxGeometry(.58,1.15,.08),HIT);hx.visible=false;hx.userData.part='shield';s.add(p,g,hx);s.position.set(.16,1.02,.52);root.add(s);hit.push(hx);m.shield=s}
  for(const n in clips){const a=m.act[n]=m.mix.clipAction(clips[n]);if(n==='death'||/^hit/.test(n)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}
  m.act.grip.play();for(const n of ['idle','walk','jog','sprint','crouchIdle','crouchWalk']){m.act[n].play();m.act[n].setEffectiveWeight(n==='idle'?1:0);m.w[n]=n==='idle'?1:0}
  const off=Math.random()*2;for(const n in m.w)m.act[n].time=off%clips[n].duration;
  m.mix.update(0);root.updateMatrixWorld(true);return m;
}
const _a=new V3(),_b=new V3(),_c=new V3(),_d=new V3(),_e=new V3(),_f=new V3(),_g=new V3(),_q=new Q(),_q2=new Q(),_q3=new Q(),_m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),UP=new V3(0,1,0),_eu=new THREE.Euler();
const wp=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
// rotate a bone in world space by q
function turn(o,q){o.parent.getWorldQuaternion(_q3);const pi=_q3.clone().invert();o.quaternion.premultiply(_q3).premultiply(q).premultiply(pi);o.updateMatrixWorld(true)}
function aimBone(o,child,to){wp(o,_a);wp(child,_b).sub(_a).normalize();_c.copy(to).sub(_a).normalize();_q.setFromUnitVectors(_b,_c);turn(o,_q)}
function ik2(up,lo,hand,target,pole){
  wp(up,_d);wp(lo,_e);wp(hand,_f);const l1=_d.distanceTo(_e),l2=_e.distanceTo(_f);_g.copy(target).sub(_d);const D=Math.min(_g.length(),(l1+l2)*.995);_g.normalize();
  const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x)),n=pole.clone().addScaledVector(_g,-pole.dot(_g)).normalize(),el=_d.clone().addScaledVector(_g,x).addScaledVector(n,h),tg=_d.clone().addScaledVector(_g,D);
  aimBone(up,lo,el);aimBone(lo,hand,tg);
}
function orient(hand,f2,f1,f4,fwd,side){ // point fingers along fwd with the index side toward side
  wp(hand,_a);const x=wp(f2,_b).sub(_a).normalize().clone(),y=wp(f1,_b).sub(wp(f4,_c)).clone();y.addScaledVector(x,-y.dot(x)).normalize();_m.makeBasis(x,y,x.clone().cross(y));
  const X=fwd.clone().normalize(),Y=side.clone().addScaledVector(X,-side.dot(X)).normalize();_m2.makeBasis(X,Y,X.clone().cross(Y));turn(hand,_q.setFromRotationMatrix(_m2.multiply(_m.invert())));
}
const D=(x,y,z,q)=>new V3(x,y,z).applyQuaternion(q);
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// a: {sp,lvx,lvz,crouch,aim,pitch,headYaw,flinch,flinchDir,reload,fireKick,hitHead}
export function poseSoldier(m,a,dt,dist=0){
  const lo=dist>17;if(m.lo!==lo){m.lo=lo;m.lod[0].forEach(o=>o.visible=!lo);m.lod[1].forEach(o=>o.visible=lo)}
  const sp=a.sp,cr=clamp(a.crouch,0,1),k=1-Math.exp(-dt*10),W={idle:0,walk:0,jog:0,sprint:0,crouchIdle:0,crouchWalk:0};
  const mv=clamp(sp/.6,0,1),run=clamp((sp-1.7)/1.4,0,1),spr=clamp((sp-4.3)/1.6,0,1);
  W.crouchIdle=cr*(1-mv);W.crouchWalk=cr*mv;W.idle=(1-cr)*(1-mv);W.walk=(1-cr)*mv*(1-run);W.jog=(1-cr)*mv*run*(1-spr);W.sprint=(1-cr)*mv*run*spr;
  let back=1,ty=0;if(sp>.3){ty=Math.atan2(a.lvx,a.lvz);if(Math.abs(ty)>1.75){back=-1;ty=ty>0?ty-Math.PI:ty+Math.PI}ty=clamp(ty,-1.25,1.25)}
  m.yawL+=(ty-m.yawL)*k;const nat={walk:1.35,jog:3.1,sprint:5.6,crouchWalk:1.2};
  for(const n in W){m.w[n]+=(W[n]-m.w[n])*k;m.act[n].setEffectiveWeight(m.w[n]);if(nat[n])m.act[n].setEffectiveTimeScale(back*clamp(sp/nat[n],.6,1.7))}
  if(a.flinch>.3&&m.hitT>.3){m.hitT=0;const h=m.act[a.hitHead>0?'hitHead':'hitChest'];h.reset().play();m.hitA=h}
  m.hitT+=dt;if(m.hitA){const hw=clamp(1-m.hitT/.38,0,1)*1.4;m.hitA.setEffectiveWeight(hw);if(hw<=0){m.hitA.stop();m.hitA=null}}
  m.mix.update(dt);
  const b=m.b;m.body.rotation.y=m.yawL;m.root.updateMatrixWorld(true);
  m.root.getWorldQuaternion(_q2);const RQ=_q2.clone(),S=m.root.scale.x;
  // chest: undo the leg twist, lean into the aim, pitch up or down
  const aim=clamp(a.aim,0,1),pit=(a.pitch||0)*aim,rec=a.fireKick||0;
  for(const [n,w] of [['Spine',.35],['Spine1',.35],['Spine2',.3]]){_q.setFromAxisAngle(UP,(-m.yawL-.32*aim)*w);turn(b[n],_q.clone());_q.setFromAxisAngle(D(1,0,0,RQ),(pit*.55+.12*aim-rec*.05)*w);turn(b[n],_q.clone())}
  _q.setFromAxisAngle(UP,(a.headYaw||0)*.6+.25*aim);turn(b.Head,_q.clone());_q.setFromAxisAngle(D(1,0,0,RQ),pit*.4+.05*aim);turn(b.Head,_q.clone());
  // gun: shouldered when aiming, low ready otherwise
  const rl=a.reload>0&&a.reload<1?Math.sin(Math.PI*clamp(a.reload*1.05,0,1)):0,ready=aim*(1-rl*.55),chest=wp(b.Spine2,new V3()),neck=wp(b.Neck,new V3());
  const L=-m.gun.userData.muzzle.z*2,stock=L/2-.03;
  const hipP=D(-.12*S,-.2*S,.3*S,RQ).add(neck),aimP=D(-.115*S,-.1*S,(.1+stock*.92)*S,RQ).add(neck);
  if(aim>.02){const pv=neck.clone().add(D(-.12*S,-.1*S,0,RQ));aimP.sub(pv).applyQuaternion(_q.setFromAxisAngle(D(1,0,0,RQ),pit)).add(pv)}
  const gp=hipP.lerp(aimP,ready);gp.addScaledVector(D(0,0,-1,RQ),rec*.035);
  const qh=new Q().setFromEuler(_eu.set(-.55+rl*.7,Math.PI+.75,0.15,'YXZ')),qa=new Q().setFromEuler(_eu.set(-pit-rec*.02+rl*.35,Math.PI,rl*.5,'YXZ')),gq=qh.slerp(qa,ready).premultiply(RQ);
  m.root.worldToLocal(_a.copy(gp));m.gun.position.copy(_a);m.gun.quaternion.copy(RQ).invert().multiply(gq);m.gun.updateMatrixWorld(true);
  const gs=(p,o)=>m.gun.localToWorld(o.set(...p)),gF=D(0,0,-1,gq),gU=D(0,1,0,gq),gR=D(1,0,0,gq);
  // right hand on the grip
  const hr=gs(m.hands[0],new V3());hr.addScaledVector(gF,-.075).addScaledVector(gU,.0).addScaledVector(gR,.025);
  ik2(b.R_UpperArm,b.R_Forearm,b.R_Hand,hr,D(-.9,-1,-.35,RQ));orient(b.R_Hand,b.R_Finger2,b.R_Finger1,b.R_Finger4,gF.clone().addScaledVector(gU,-.25).addScaledVector(gR,-.25),gU.clone().addScaledVector(gF,.2));
  // left hand on the handguard, or at the magazine while reloading
  if(m.shield){const s=wp(m.shield,new V3()).add(D(0,0,-.08,RQ));ik2(b.L_UpperArm,b.L_Forearm,b.L_Hand,s,D(.9,-1,-.2,RQ))}
  else{const hl=gs(m.hands[1],new V3());if(rl)hl.lerp(gs([0,-.2-.1*Math.sin(a.reload*12),-.02],new V3()),clamp(rl*1.6,0,1));hl.addScaledVector(gU,-.035).addScaledVector(gR,-.06).addScaledVector(gF,-.03);
    ik2(b.L_UpperArm,b.L_Forearm,b.L_Hand,hl,D(.8,-1,-.1,RQ));orient(b.L_Hand,b.L_Finger2,b.L_Finger1,b.L_Finger4,gR.clone().addScaledVector(gF,.75).addScaledVector(gU,.25),gF.clone().addScaledVector(gU,.4).addScaledVector(gR,-.5))}
  syncHits(m);
}
function syncHits(m){for(const h of m.hit){const u=h.userData;if(!u.bone)continue;const o=m.b[u.bone];wp(o,_a);
  if(u.part==='l'){const c=u.bone[0]+(/Thigh/.test(u.bone)?'_Calf':'_Calf'),n=/Thigh/.test(u.bone)?m.b[c]:o.children.find(x=>/Foot/.test(x.name))||o;wp(n,_b);_c.copy(_b).sub(_a).normalize();_a.add(_b).multiplyScalar(.5);m.root.getWorldQuaternion(_q).invert();h.quaternion.copy(_q.multiply(_q2.setFromUnitVectors(UP,_c.lengthSq()>.1?_c:UP)))}
  else _a.y+=u.off.y;
  m.root.worldToLocal(_a);h.position.copy(_a)}m.root.updateMatrixWorld(true)}
export function startDeath(m,dir=0,speed=1.5){ // dir: extra yaw so bodies do not all fall the same way
  for(const n in m.act)if(n!=='death'&&n!=='grip')m.act[n].fadeOut(.12);const d=m.act.death;d.reset().setEffectiveTimeScale(speed).fadeIn(.1).play();m.dead={t:0,dir,vy:1.2,rx:(Math.random()-.5)*5,rz:(Math.random()-.5)*5,y0:m.yawL};if(m.shield)m.shield.userData.v=0;
}
export function updDeath(m,dt){
  const d=m.dead;if(!d||d.t>3)return;d.t+=dt;m.mix.update(dt);m.body.rotation.y=lerp(m.body.rotation.y,d.dir,1-Math.exp(-dt*6));
  const g=m.gun;if(!d.rest){d.vy-=9.8*dt;g.position.y+=d.vy*dt;g.rotation.x+=d.rx*dt;g.rotation.z+=d.rz*dt;if(g.position.y<.045){g.position.y=.045;d.rest=1;g.rotation.set(0,g.rotation.y,Math.PI/2)}}
  if(m.shield){const s=m.shield,u=s.userData;u.v+=dt*4;s.rotation.x=Math.min(Math.PI/2,s.rotation.x+u.v*dt);s.position.y=Math.max(.06,1.02*Math.cos(s.rotation.x)+.06)}
}
export function buildPlayerBody(id,att){const g=staticGun(id,att),L=-g.userData.muzzle.z*2;const m=buildSoldier('player',{gun:g,hands:[[0,-.08,L*.16],[0,-.04,-L*.2]]});m.gunId=id;m.hit.length=0;setBodyVisible(m,false);return m}
export function setBodyVisible(m,v){const f=o=>{if(!o.isMesh)return;const M=Array.isArray(o.material)?o.material:[o.material];o.material=M.map(x=>{const c=x.userData.pb?x:Object.assign(x.clone(),{userData:{pb:1}});c.colorWrite=c.depthWrite=v;return c});if(o.material.length===1)o.material=o.material[0];o.castShadow=true};m.body.traverse(f);m.gun.traverse(f)}
export function disposeBody(m){m.root.removeFromParent();m.root.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(x=>x.userData.pb&&x.dispose())})}
