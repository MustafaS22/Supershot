import * as THREE from 'three';
import {buildGun} from './weapons.js';
import {hasChar,makeSkinned} from './charmesh.js';
const V3=THREE.Vector3,Q=THREE.Quaternion;
const DOWN=new V3(0,-1,0);

function cv(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
const THEMES=[['#4a5a35','#2f3c24','#6b5a3a','#1d2616'],['#6b7078','#4a4f57','#2f333a','#8b9097'],['#1c2026','#12151a','#262c34','#0b0d10'],['#b79c6a','#9a8256','#7c6a45','#cdb682'],['#25203a','#181427','#3a2c5a','#0f0b1a']];
const camoCache={};
function camo(theme){
  if(camoCache[theme])return camoCache[theme];const P=THEMES[theme%5];
  return camoCache[theme]=cv(128,(g,s)=>{g.fillStyle=P[0];g.fillRect(0,0,s,s);for(let k=1;k<4;k++){g.fillStyle=P[k];for(let i=0;i<14;i++){g.beginPath();const x=Math.random()*s,y=Math.random()*s;g.ellipse(x,y,6+Math.random()*16,4+Math.random()*10,Math.random()*3,0,7);g.fill()}}
    for(let i=0;i<500;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.15})`;g.fillRect(Math.random()*s,Math.random()*s,1,1)}});
}
const G={
 thigh:new THREE.CapsuleGeometry(.085,.3,3,8),shin:new THREE.CapsuleGeometry(.065,.3,3,8),
 uarm:new THREE.CapsuleGeometry(.055,.2,3,8),farm:new THREE.CapsuleGeometry(.045,.18,3,8),
 abd:new THREE.CapsuleGeometry(.13,.08,3,10),chest:new THREE.CapsuleGeometry(.15,.14,3,12),pelvis:new THREE.CapsuleGeometry(.12,.04,3,10),
 head:new THREE.SphereGeometry(.098,18,14),neck:new THREE.CylinderGeometry(.045,.055,.1,8),
 helm:new THREE.SphereGeometry(.118,18,10,0,Math.PI*2,0,Math.PI*.58),
 boot:new THREE.BoxGeometry(.11,.085,.27),hand:new THREE.BoxGeometry(.07,.05,.09),vest:new THREE.BoxGeometry(.4,.3,.25),plate:new THREE.BoxGeometry(.28,.22,.03),
 pouch:new THREE.BoxGeometry(.07,.09,.05),pack:new THREE.BoxGeometry(.32,.34,.14),gog:new THREE.BoxGeometry(.17,.05,.05),belt:new THREE.BoxGeometry(.36,.05,.24),knee:new THREE.BoxGeometry(.1,.09,.04)
};
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;if(p)p.add(o);return o};
const skinTones=[0xe3b48f,0xc58c5f,0x8d5a3a,0xf1c9a5,0x6b4328];

const GUNFOR={grunt:['ar76',.86],rusher:['m870',.86],marksman:['kr50',.74],heavy:['mg60',.8],shield:['ar76',.7],player:['ar76',.86]};
const GRIPS={ar76:[[0,-.09,.115],[0,-.045,-.27]],m870:[[0,-.075,.1],[0,-.03,-.3]],kr50:[[0,-.07,.11],[0,-.04,-.34]],mg60:[[0,-.09,.13],[0,-.07,-.4]]};

function buildChar(type,theme){
  const body=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.12,envMapIntensity:.9});
  const vis=new THREE.MeshStandardMaterial({color:0x080808,emissive:theme===4?0x00e5ff:type==='marksman'?0xff3010:type==='rusher'?0xff1a1a:0x3a6a50,emissiveIntensity:type==='heavy'||theme===2||theme===4?2.2:1.1});
  body.userData.gk=type==='rusher'?.12:.22;
  const r=makeSkinned(type,body),{root,pelvis,abd,chest,head,neck,aR,aL,lL,lR}=r,hit=[];
  // visor / optic overlay on head bone
  if(type==='marksman'){const o=new THREE.Mesh(new THREE.SphereGeometry(.028,10,8),vis);o.position.set(.03,.015,.12);head.add(o)}
  else if(type==='heavy'){const o=new THREE.Mesh(new THREE.BoxGeometry(.2,.035,.03),vis);o.position.set(0,-.025,.13);head.add(o)}
  else{const o=new THREE.Mesh(new THREE.BoxGeometry(.15,.04,.03),vis);o.position.set(0,.012,.115);head.add(o)}
  // invisible hitboxes synced to bones (fast raycast, fair headshots) — never ray the skinned mesh
  const hm=new THREE.MeshBasicMaterial({visible:false});
  const box=(geo,bone,part,x,y,z)=>{const m=new THREE.Mesh(geo,hm);m.position.set(x,y,z);m.userData.part=part;m.castShadow=false;bone.add(m);hit.push(m);return m};
  box(new THREE.SphereGeometry(.125,10,8),head,'h',0,.02,0).scale.set(.95,1.15,1.05);
  box(new THREE.BoxGeometry(.42,.34,.26),chest,'t',0,.14,0);box(new THREE.BoxGeometry(.34,.2,.22),abd,'t',0,.06,0);box(new THREE.BoxGeometry(.34,.18,.22),pelvis,'t',0,0,0);
  for(const a of [aR,aL]){box(new THREE.CapsuleGeometry(.065,.22,2,6),a.up.parent===chest?a.up:a.up,'t',0,-.16,0);box(new THREE.CapsuleGeometry(.055,.2,2,6),a.lo,'t',0,-.16,0)}
  for(const l of [lL,lR]){box(new THREE.CapsuleGeometry(.09,.3,2,6),l.up,'l',0,-.22,0);box(new THREE.CapsuleGeometry(.07,.3,2,6),l.lo,'l',0,-.22,0)}
  return finish(type,{root,pelvis,abd,chest,head,neck,aR,aL,lL,lR,hit,mats:[body],vis});
}

export function buildEnemyModel(type,theme){
  if(hasChar(type))return buildChar(type,theme);
  const root=new THREE.Group(),hit=[];
  const camoMat=new THREE.MeshStandardMaterial({map:camo(theme),bumpMap:camo(theme),bumpScale:1.5,roughness:.92});
  const dark=new THREE.MeshStandardMaterial({color:type==='heavy'?0x2c3036:0x1d2024,roughness:.7,metalness:.15});
  const armor=new THREE.MeshStandardMaterial({color:type==='heavy'?0x3d424a:0x2a2f33,roughness:.55,metalness:.35});
  const skin=new THREE.MeshStandardMaterial({color:skinTones[(Math.random()*skinTones.length)|0],roughness:.7});
  const vis=new THREE.MeshStandardMaterial({color:0x080808,emissive:theme===4?0x00e5ff:type==='marksman'?0xff3010:type==='rusher'?0xff1a1a:0x3a6a50,emissiveIntensity:type==='heavy'||theme===2||theme===4?1.8:.5});
  const cloth=new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(Math.random(),.25,.22),roughness:.95});
  const mats=[camoMat,skin,armor,dark,cloth];
  // pelvis
  const pelvis=new THREE.Group();pelvis.position.y=.95;root.add(pelvis);
  mesh(G.pelvis,camoMat,pelvis,0,0,0).scale.set(1.4,1,1.0);mesh(G.belt,dark,pelvis,0,.07,0);
  mesh(new THREE.BoxGeometry(.06,.1,.05),dark,pelvis,.2,-.0,.0); // holster
  const abd=new THREE.Group();abd.position.y=.1;pelvis.add(abd);mesh(G.abd,camoMat,abd,0,.08,0).scale.set(1.35,1,.95);
  const chest=new THREE.Group();chest.position.y=.2;abd.add(chest);
  const torso=mesh(G.chest,camoMat,chest,0,.12,0);torso.scale.set(1.45,1,1.0);
  const vest=mesh(G.vest,armor,chest,0,.13,.015);vest.scale.set(1,1,1);
  mesh(G.plate,dark,chest,0,.15,.14);mesh(G.plate,dark,chest,0,.16,-.12);
  for(const x of [-.12,-.04,.04,.12])mesh(G.pouch,dark,chest,x,.02,.15);
  const pack=type==='marksman'?null:mesh(G.pack,type==='heavy'?armor:dark,chest,0,.14,-.2);
  if(type==='marksman'){mesh(new THREE.BoxGeometry(.3,.26,.1),cloth,chest,0,.14,-.16)}
  const neck=mesh(G.neck,skin,chest,0,.34,0);
  const head=new THREE.Group();head.position.set(0,.45,.0);chest.add(head);
  const hm=mesh(G.head,type==='rusher'||type==='marksman'?dark:skin,head,0,0,0);hm.scale.set(.95,1.12,1.0);
  mesh(new THREE.BoxGeometry(.03,.04,.04),skin,head,0,-.01,.1); // nose
  let helm;
  if(type==='rusher'){mesh(new THREE.BoxGeometry(.2,.04,.2),cloth,head,0,.06,0);mesh(G.gog,vis,head,0,.025,.085)}
  else if(type==='marksman'){helm=mesh(new THREE.SphereGeometry(.13,16,12),cloth,head,0,.015,-.01);helm.scale.set(1,1.05,1.05);mesh(G.gog,vis,head,0,.02,.095);for(let i=0;i<6;i++)mesh(new THREE.BoxGeometry(.03,.14,.01),cloth,chest,-.1+i*.04,.28,-.13)}
  else if(type==='heavy'){helm=mesh(new THREE.SphereGeometry(.14,16,12,0,Math.PI*2,0,Math.PI*.62),armor,head,0,.02,0);mesh(new THREE.BoxGeometry(.22,.16,.04),vis,head,0,-.01,.105);mesh(new THREE.BoxGeometry(.26,.04,.05),armor,head,0,.07,.08)}
  else{helm=mesh(G.helm,armor,head,0,.03,0);mesh(G.gog,vis,head,0,.015,.09);mesh(new THREE.BoxGeometry(.02,.04,.02),dark,head,0,.1,.09)}
  {const strap=new THREE.MeshStandardMaterial({color:0x15171a,roughness:.9}),metalM=new THREE.MeshStandardMaterial({color:0x666b72,metalness:.8,roughness:.4}),mag=new THREE.MeshStandardMaterial({color:0x3a3d33,roughness:.6,metalness:.3});
    mesh(new THREE.CylinderGeometry(.064,.074,.07,10),cloth,chest,0,.33,0);
    mesh(new THREE.BoxGeometry(.075,.012,.01),dark,head,0,-.058,.094);
    for(const sx of[-1,1]){mesh(new THREE.BoxGeometry(.012,.1,.012),strap,head,sx*.088,-.03,.02);mesh(new THREE.BoxGeometry(.012,.04,.03),skin,head,sx*.1,-.005,0);
      mesh(new THREE.BoxGeometry(.075,.036,.2),armor,chest,sx*.12,.3,0).rotation.z=-sx*.25;mesh(new THREE.BoxGeometry(.04,.14,.1),dark,chest,sx*.2,.06,0);
      mesh(new THREE.BoxGeometry(.02,.04,.2),strap,chest,sx*.07,.3,-.0)}
    if(helm){mesh(new THREE.BoxGeometry(.045,.035,.03),metalM,head,0,.085,.1);mesh(new THREE.BoxGeometry(.075,.05,.04),strap,head,0,.04,-.125);for(const sx of[-1,1])mesh(new THREE.BoxGeometry(.01,.03,.08),metalM,head,sx*.11,.045,0)}
    mesh(new THREE.BoxGeometry(.42,.08,.27),dark,abd,0,.06,0);
    for(const x of[-.12,-.04,.04,.12])mesh(new THREE.BoxGeometry(.045,.02,.03),mag,chest,x,.08,.168);
    mesh(new THREE.BoxGeometry(.05,.1,.04),dark,chest,.17,.27,-.04);mesh(new THREE.CylinderGeometry(.004,.004,.14,5),dark,chest,.17,.37,-.04);
    mesh(new THREE.BoxGeometry(.1,.12,.06),dark,pelvis,-.19,-.04,-.05);mesh(new THREE.BoxGeometry(.14,.06,.05),strap,pelvis,0,.0,-.14)}
  hit.push(hm);if(helm)hit.push(helm);
  hm.userData.part='h';if(helm)helm.userData.part='h';torso.userData.part='t';vest.userData.part='t';
  // arms (IK groups)
  const mkArm=sx=>{const up=new THREE.Group();up.position.set(sx*.21,.27,0);chest.add(up);const ua=mesh(G.uarm,camoMat,up,0,-.16,0);const lo=new THREE.Group();lo.position.y=-.31;up.add(lo);const fa=mesh(G.farm,camoMat,lo,0,-.14,0);const hd=mesh(G.hand,dark,lo,0,-.3,0);
    mesh(new THREE.SphereGeometry(.06,8,6),armor,up,0,0,0);mesh(new THREE.SphereGeometry(.052,8,6),armor,lo,0,0,-.02);mesh(new THREE.CylinderGeometry(.05,.05,.04,8),dark,lo,0,-.255,0);mesh(new THREE.BoxGeometry(.055,.02,.05),dark,lo,0,-.335,.025);mesh(new THREE.BoxGeometry(.05,.07,.012),armor,up,sx*.055,-.02,0).rotation.z=sx*.3;[ua,fa,hd].forEach(m=>{m.userData.part='t';hit.push(m)});return {up,lo}};
  const aR=mkArm(1),aL=mkArm(-1);
  // legs (IK groups)
  const mkLeg=sx=>{const up=new THREE.Group();up.position.set(sx*.1,-.04,0);pelvis.add(up);const th=mesh(G.thigh,camoMat,up,0,-.22,0);const lo=new THREE.Group();lo.position.y=-.44;up.add(lo);const sh=mesh(G.shin,camoMat,lo,0,-.22,0);mesh(G.knee,armor,lo,0,.0,.065).scale.set(1.15,1.2,1.3);mesh(new THREE.BoxGeometry(.06,.1,.09),dark,up,sx*.085,-.2,0);mesh(new THREE.CylinderGeometry(.056,.062,.12,8),dark,lo,0,-.38,0);
    const ft=new THREE.Group();ft.position.y=-.44;lo.add(ft);mesh(G.boot,dark,ft,0,.0,.05);mesh(new THREE.BoxGeometry(.118,.028,.29),new THREE.MeshStandardMaterial({color:0x0c0d0e,roughness:.95}),ft,0,-.045,.05);mesh(new THREE.BoxGeometry(.09,.012,.1),new THREE.MeshStandardMaterial({color:0x2a2c30,roughness:.8}),ft,0,.044,.1);[th,sh].forEach(m=>{m.userData.part='l';hit.push(m)});return {up,lo,ft}};
  const lL=mkLeg(-1),lR=mkLeg(1);
  [torso,vest].forEach(m=>hit.push(m));if(pack){pack.userData.part='t';hit.push(pack)}
  return finish(type,{root,pelvis,abd,chest,head,neck,aR,aL,lL,lR,hit,mats,vis});
}

let _go=null;
function finish(type,{root,pelvis,abd,chest,head,neck,aR,aL,lL,lR,hit,mats,vis}){
  // weapon
  const [gid0,gs]=GUNFOR[type],gid=_go||gid0,gun=buildGun(gid);gun.scale.setScalar(gs);gun.traverse(o=>{o.castShadow=true});
  const wrap=new THREE.Group();wrap.rotation.y=Math.PI;wrap.add(gun);const holder=new THREE.Group();holder.add(wrap);chest.add(holder);
  const sc=type==='heavy'?1.14:type==='marksman'?1.0:type==='rusher'?.98:1;root.scale.setScalar(sc*(.97+Math.random()*.06));
  if(type==='shield'){const sm=new THREE.Mesh(new THREE.BoxGeometry(.95,1.0,.05),new THREE.MeshStandardMaterial({color:0x5ab4ff,metalness:.2,roughness:.08,transparent:true,opacity:.5,emissive:0x0a5a9a,emissiveIntensity:.9}));sm.position.set(0,.98,.52);sm.userData.part='shield';root.add(sm);hit.push(sm);
    const fm=new THREE.MeshStandardMaterial({color:0x1b1f26,metalness:.6,roughness:.4});for(const [w,h,x,y] of [[1,.07,0,.5],[1,.07,0,1.46],[.07,1,-.5,.98],[.07,1,.5,.98]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,.08),fm);b.position.set(x,y,.52);root.add(b)}}
  return {root,pelvis,abd,chest,head,neck,aR,aL,lL,lR,holder,gun,gripR:new V3(...GRIPS[gid][0]).multiplyScalar(gs).multiply(new V3(-1,1,-1)),gripL:new V3(...GRIPS[gid][1]).multiplyScalar(gs).multiply(new V3(-1,1,-1)),gs,hit,mats,vis,type,
    // muzzle in chest frame for firing (computed in pose)
    muzzleLocal:gun.userData.muzzle.clone().multiplyScalar(gs).multiply(new V3(-1,1,-1))};
}

// 2-bone IK; all in parent frame of `up`
const _a=new V3(),_b=new V3(),_c=new V3(),_q=new Q(),_q2=new Q(),_d=new V3(),_p=new V3();
export function ik(up,lo,target,L1,L2,pole){
  const s=up.position;_d.copy(target).sub(s);let d=_d.length();const maxd=(L1+L2)*.995;if(d>maxd){_d.multiplyScalar(maxd/d);d=maxd}if(d<.05)d=.05;
  const dn=_a.copy(_d).normalize();const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));
  _p.copy(pole).addScaledVector(dn,-pole.dot(dn));if(_p.lengthSq()<1e-6)_p.set(0,0,1);_p.normalize();
  const elbow=_b.copy(s).addScaledVector(dn,a).addScaledVector(_p,h);
  const d1=_c.copy(elbow).sub(s).normalize();up.quaternion.setFromUnitVectors(DOWN,d1);
  const end=_d.add(s);const d2=_p.copy(end).sub(elbow).normalize();
  _q.setFromUnitVectors(DOWN,d2);lo.quaternion.copy(_q2.copy(up.quaternion).invert().multiply(_q));
}
const POLE_ARM_R=new V3(.6,-1,-.25),POLE_ARM_L=new V3(-.6,-1,-.25),POLE_LEG=new V3(0,0,1);
const AX=new V3(1,0,0);const t1=new V3(),t2=new V3(),t3=new V3(),qa=new Q(),qb=new Q();

// st: {ph,lvx,lvz,sp,crouch,aim,pitch,headYaw,flinch,flinchDir,reload,lean,fire,hitHead}
export function poseEnemy(m,st,dt){
  const sp=st.sp,a=st.aim,c=st.crouch,ph=st.ph;
  const pH=.95*(1-.34*c)-Math.abs(Math.sin(ph))*.018*Math.min(1,sp/3);
  m.pelvis.position.y=pH;m.pelvis.position.x=Math.sin(ph)*.012*Math.min(1,sp/2);
  const lean=Math.min(.22,sp*.03);
  m.pelvis.rotation.set(.0,-Math.sin(ph)*.1*Math.min(1,sp/3),Math.sin(ph)*.03*Math.min(1,sp/3));
  m.abd.rotation.set(lean*.5+c*.25+(st.flinch>0?-.18*st.flinch*3:0),Math.sin(ph)*.08*Math.min(1,sp/3)+.12*a,0);
  m.chest.rotation.set(lean*.5+c*.15+st.pitch*.6+Math.sin(st.t*1.7)*.008,Math.sin(ph)*.08*Math.min(1,sp/3)*.5+.08*a,Math.sin(st.t*1.2)*.01+(st.flinch>0?st.flinchDir*st.flinch*.4:0));
  m.head.rotation.set(-st.pitch*.4-(lean+c*.2)*.7+(st.hitHead>0?-.4*st.hitHead*3:0),clampN(st.headYaw-0*0,-1.1,1.1),0);
  {const br=Math.sin(st.t*1.9)*(1-Math.min(1,sp*.5));m.chest.scale.set(1+br*.008,1+br*.014,1+br*.01);m.chest.rotation.x+=br*.006}
  // weapon pose
  const hold=m.holder;const rel=st.reload,rk=rel>0?Math.sin(rel*Math.PI):0;
  const lowPos=t1.set(.1,.0,.17),hiPos=t2.set(.07+.0,.21,.2-.01*(m.gs-.8));
  const gp=hold.position.copy(lowPos).lerp(hiPos,a);gp.y-=rk*.1;gp.z-=rk*.04;
  hold.rotation.set(THREE.MathUtils.lerp(.85,0,a)+rk*.5+st.fireKick*.05,THREE.MathUtils.lerp(-.1,.0,a),rk*.3);
  hold.updateMatrix();
  // hand targets in chest frame
  const gq=hold.quaternion;
  t1.copy(m.gripR).applyQuaternion(gq).add(hold.position);
  const lg=t3.copy(m.gripL);const mag=_a.set(0,-.1*m.gs,0.0).multiply(new V3(-1,1,-1));
  if(rk>0){const k=Math.min(1,rk*1.6);lg.lerp(mag,k)}
  t2.copy(lg).applyQuaternion(gq).add(hold.position);
  ik(m.aR.up,m.aR.lo,t1,.31,.3,POLE_ARM_R);ik(m.aL.up,m.aL.lo,t2,.31,.3,POLE_ARM_L);
  // legs
  const v=Math.hypot(st.lvx,st.lvz);const dirx=v>.05?st.lvx/v:0,dirz=v>.05?st.lvz/v:0;
  const stride=st.amp||0,lift=.04+Math.min(.12,v*.025);
  for(let i=0;i<2;i++){
    const leg=i?m.lR:m.lL,sx=i?1:-1,p=ph+(i?Math.PI:0);
    const sw=Math.sin(p),up=Math.max(0,Math.cos(p));
    const crouchSpread=c*.05;
    t1.set(sx*(.1+crouchSpread),-pH-.04+.085+up*lift*(v>.3?1:0),0);
    t1.x+=dirx*sw*stride;t1.z+=dirz*sw*stride+c*.08;
    // keep legs reaching ground
    t1.y=-pH-.04+.085+(v>.3?up*lift:0);
    // foot target = ankle position (boot sole offset)
    t2.copy(t1);t2.y+=.0;
    ik(leg.up,leg.lo,t2,.44,.44,POLE_LEG);
    // flat foot
    qa.copy(leg.up.quaternion).multiply(leg.lo.quaternion).invert();leg.ft.quaternion.copy(qa);
    if(v>.3){const roll=-.3*up+.4*Math.max(0,-sw)*(1-up);qb.setFromAxisAngle(AX,roll);leg.ft.quaternion.multiply(qb)}
  }
}
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));

// ragdoll-ish final pose. k 0..1, variant 0 back 1 front 2 side 3 knees
export function deadPose(m,k,variant,seedv){
  const ek=1-Math.pow(1-k,3),r=seedv;
  const R=m.root;
  m.holder.visible=true;
  const flop=(g,x,z)=>{g.quaternion.setFromEuler(new THREE.Euler(x,0,z))};
  const lim=ek;
  if(variant===0){R.rotation.x=-ek*1.45;m.pelvis.position.y=THREE.MathUtils.lerp(.9,.28,ek);m.abd.rotation.x=-.2*ek;m.head.rotation.x=-.5*ek;
    flop(m.aR.up,-.2+r*.6,-.8*ek);flop(m.aL.up,-.3-r*.4,.9*ek);m.aR.lo.rotation.set(-.3*ek,0,0);m.aL.lo.rotation.set(-.4*ek,0,0);
    flop(m.lL.up,-.3*ek,-.3*ek);flop(m.lR.up,.2*ek,.35*ek);m.lL.lo.rotation.set(.3*ek,0,0);m.lR.lo.rotation.set(.9*ek*r,0,0);}
  else if(variant===1){R.rotation.x=ek*1.5;m.pelvis.position.y=THREE.MathUtils.lerp(.9,.25,ek);m.abd.rotation.x=.3*ek;m.head.rotation.set(.4*ek,.5*ek,0);
    flop(m.aR.up,-1.2*ek,-.5*ek);flop(m.aL.up,-1.3*ek,.6*ek);m.aR.lo.rotation.set(-.6*ek,0,0);m.aL.lo.rotation.set(-.5*ek,0,0);
    flop(m.lL.up,.4*ek,-.2*ek);flop(m.lR.up,-.2*ek,.3*ek);m.lL.lo.rotation.set(.6*ek,0,0);m.lR.lo.rotation.set(.2*ek,0,0);}
  else if(variant===2){R.rotation.z=(r>.5?1:-1)*ek*1.45;m.pelvis.position.y=THREE.MathUtils.lerp(.9,.3,ek);m.head.rotation.z=.4*ek;
    flop(m.aR.up,-.4*ek,-1*ek);flop(m.aL.up,-.2*ek,1*ek);flop(m.lL.up,-.6*ek,-.2*ek);flop(m.lR.up,.3*ek,.2*ek);m.lL.lo.rotation.set(.9*ek,0,0);m.lR.lo.rotation.set(.5*ek,0,0);}
  else{ // collapse to knees then forward
    const k1=Math.min(1,k*2),k2=Math.max(0,k*2-1);R.rotation.x=k2*1.45;m.pelvis.position.y=THREE.MathUtils.lerp(.95,.5,k1)-k2*.2;
    flop(m.lL.up,-1.3*k1,-.1);flop(m.lR.up,-1.3*k1,.1);m.lL.lo.rotation.set(2.4*k1,0,0);m.lR.lo.rotation.set(2.4*k1,0,0);
    flop(m.aR.up,-.6*k1,-.5*k2);flop(m.aL.up,-.6*k1,.5*k2);m.head.rotation.x=.4*k2;}
}

// Full player body (third-person rig): used for shadows, reflections/mirrors and future multiplayer. Invisible to the FPS camera but still casts shadows.
export function buildPlayerBody(gunId){
  _go=GRIPS[gunId]?gunId:'ar76';let m;try{m=buildEnemyModel('player',0)}finally{_go=null}
  m.root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!o.userData.part)o.material=Array.isArray(o.material)?o.material.map(x=>x.clone()):o.material.clone()}); // own materials: never touch shared gun mats
  m.root.rotation.order='YXZ';m.root.scale.setScalar(1);m.gunId=gunId;setBodyVisible(m,false);return m;
}
// v=true: render normally (mirror pass / cutscene). v=false: hidden from view, shadow only.
export function setBodyVisible(m,v){
  m.root.traverse(o=>{if(!o.isMesh||o.userData.part)return;for(const mat of [].concat(o.material)){mat.colorWrite=v;mat.depthWrite=v}});
  m.shown=v;
}
export function disposeBody(m){m.root.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose()});m.root.parent&&m.root.parent.remove(m.root)}
