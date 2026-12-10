import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const V3=THREE.Vector3;

// ---------------- data ----------------
// vel m/s, kick, spr rad, spd mobility, ads seconds, cal = casing type
export const WDEF={
 m9:{n:'M9',full:'BERETTA M9',cls:'pistol',price:0,dmg:28,rpm:360,mag:15,res:105,rel:1.3,spr:.0035,kick:.5,pel:1,auto:false,zoom:1.15,spd:1.05,ads:.12,hs:2.2,rng:55,vel:380,cal:'9',vs:1,snd:{f:200,d:.16,n:.8,lp:4200,v:.55},desc:'Standard 9mm sidearm. Light and accurate.'},
 de50:{n:'DE-50',full:'DESERT EAGLE .50',cls:'pistol',price:450,dmg:62,rpm:150,mag:7,res:49,rel:1.7,spr:.004,kick:1.8,pel:1,auto:false,zoom:1.15,spd:1,ads:.14,hs:2.2,rng:60,vel:450,cal:'50',vs:1,snd:{f:120,d:.35,n:1,lp:3000,v:.9},desc:'Hand cannon. Two shots drop most targets.'},
 vx9:{n:'VX-9',full:'MP5 SMG',cls:'smg',price:600,dmg:21,rpm:800,mag:30,res:210,rel:1.7,spr:.0075,kick:.4,pel:1,auto:true,zoom:1.25,spd:1.08,ads:.14,hs:1.8,rng:40,vel:400,cal:'9',vs:.78,snd:{f:170,d:.12,n:.9,lp:5200,v:.5},desc:'Controllable submachine gun. Great in tight spaces.'},
 pdw57:{n:'PDW-57',full:'P90 PDW',cls:'smg',price:1000,dmg:17,rpm:960,mag:50,res:250,rel:2.0,spr:.0085,kick:.3,pel:1,auto:true,zoom:1.3,spd:1.06,ads:.15,hs:1.8,rng:45,vel:720,cal:'57',vs:.78,snd:{f:150,d:.12,n:.9,lp:5600,v:.45},desc:'Bullpup personal defence weapon. 50 rounds.'},
 ar76:{n:'AR-76',full:'M4A1 CARBINE',cls:'rifle',price:1200,dmg:30,rpm:640,mag:30,res:180,rel:1.9,spr:.005,kick:.65,pel:1,auto:true,zoom:1.5,spd:.95,ads:.18,hs:2.2,rng:90,vel:880,cal:'556',vs:.72,snd:{f:120,d:.2,n:1,lp:3500,v:.7},desc:'Balanced assault carbine. Versatile.'},
 ka47:{n:'KA-47',full:'AK-47 RIFLE',cls:'rifle',price:1500,dmg:41,rpm:600,mag:30,res:150,rel:2.1,spr:.0065,kick:1.05,pel:1,auto:true,zoom:1.5,spd:.92,ads:.2,hs:2.1,rng:85,vel:715,cal:'762',vs:.72,snd:{f:105,d:.24,n:1,lp:3100,v:.8},desc:'Hard-hitting, rugged, hard to control.'},
 mg60:{n:'MG-60',full:'M60 LMG',cls:'lmg',price:2200,dmg:34,rpm:560,mag:100,res:300,rel:4.2,spr:.0085,kick:.9,pel:1,auto:true,zoom:1.4,spd:.78,ads:.3,hs:2,rng:95,vel:850,cal:'762',vs:.68,snd:{f:90,d:.28,n:1,lp:2800,v:.9},desc:'Belt-fed suppression. Slow, devastating.'},
 m870:{n:'M870',full:'REMINGTON 870',cls:'shotgun',price:700,dmg:15,rpm:75,mag:7,res:42,rel:2.8,spr:.05,kick:2.2,pel:10,auto:false,zoom:1.15,spd:.97,ads:.16,hs:1.6,rng:28,vel:420,cal:'12',vs:.72,snd:{f:90,d:.35,n:1,lp:2600,v:.9},desc:'Pump-action. Devastating at close range.'},
 sg12:{n:'SG-12',full:'AA-12 AUTO SHOTGUN',cls:'shotgun',price:1800,dmg:12,rpm:300,mag:20,res:100,rel:3.2,spr:.055,kick:1.4,pel:8,auto:true,zoom:1.15,spd:.9,ads:.2,hs:1.5,rng:25,vel:420,cal:'12',vs:.72,snd:{f:95,d:.3,n:1,lp:2700,v:.85},desc:'Full-auto shotgun. Room clearer.'},
 dmr14:{n:'DMR-14',full:'SVD MARKSMAN',cls:'dmr',price:1700,dmg:75,rpm:200,mag:10,res:60,rel:2.4,spr:.0012,kick:1.5,pel:1,auto:false,zoom:1.8,spd:.88,ads:.26,hs:2.4,rng:150,vel:830,cal:'762',vs:.7,snd:{f:80,d:.45,n:1,lp:2400,v:.95},desc:'Semi-auto marksman rifle. Punchy and fast.',defOptic:'acog'},
 kr50:{n:'KR-50',full:'BARRETT .50 SNIPER',cls:'sniper',price:2500,dmg:160,rpm:48,mag:5,res:30,rel:3.0,spr:.0004,kick:3,pel:1,auto:false,zoom:1.4,spd:.82,ads:.35,hs:2.5,rng:250,vel:1050,cal:'50',vs:.66,snd:{f:70,d:.6,n:1,lp:2200,v:1},desc:'Bolt-action anti-materiel rifle. One shot, one kill.',defOptic:'scope8'}
};
export const WORDER=Object.keys(WDEF);
export const SLOTS=[['optic','OPTIC'],['muzzle','MUZZLE'],['barrel','BARREL'],['under','UNDERBARREL'],['mag','MAGAZINE'],['stock','STOCK']];
const A=(id,n,cost,mods={},desc='')=>({id,n,cost,mods,desc});
export const ATT={
 optic:[A('irons','IRON SIGHTS',0,{},'Standard issue.'),A('reddot','RED DOT',150,{zoom:1.35,ads:1.05},'Clear, fast sight picture.'),A('holo','HOLOGRAPHIC',250,{zoom:1.45,ads:1.07},'Wide window, crisp reticle.'),A('acog','ACOG 4x',400,{zoom:3,ads:1.15},'Mid-range magnified optic.'),A('scope8','8x SCOPE',550,{zoom:6,ads:1.3},'Long-range scope.'),A('scope12','12x SCOPE',750,{zoom:9,ads:1.45},'Extreme-range scope.')],
 muzzle:[A('none','NONE',0),A('supp','SUPPRESSOR',300,{dmg:.92,rng:.9,kick:.9,quiet:1},'Silent shots, hidden flash.'),A('comp','COMPENSATOR',200,{kick:.72,spr:1.05},'Tames recoil.'),A('flash','FLASH HIDER',150,{kick:.9,flashLess:1},'Reduces muzzle flash.'),A('brake','MUZZLE BRAKE',250,{kick:.62,spr:1.1},'Heavy recoil reduction.')],
 barrel:[A('stock','FACTORY BARREL',0),A('long','LONG BARREL',300,{rng:1.22,dmg:1.06,spd:.95,ads:1.1,vel:1.1},'More range and velocity.'),A('short','SHORT BARREL',250,{rng:.85,spd:1.07,ads:.88,spr:1.15},'Handling over range.')],
 under:[A('none','NONE',0),A('grip','VERTICAL GRIP',150,{kick:.8,spr:.95},'Reduces recoil.'),A('angled','ANGLED GRIP',150,{ads:.88,kick:.92},'Faster aim.'),A('laser','LASER SIGHT',200,{spr:.82,ads:.95},'Tighter hip fire.'),A('bipod','BIPOD',250,{kick:.7,spd:.95},'Stable platform.')],
 mag:[A('stock','STANDARD MAG',0),A('ext','EXTENDED MAG',200,{mag:1.5,rel:1.12,spd:.98},'+50% rounds.'),A('fast','FAST MAG',200,{rel:.72},'Quicker reloads.'),A('drum','DRUM MAG',450,{mag:2.2,rel:1.35,spd:.93},'Double+ capacity.')],
 stock:[A('std','STANDARD',0),A('heavy','HEAVY STOCK',150,{kick:.85,spd:.95},'Steadier shots.'),A('light','LIGHT STOCK',150,{spd:1.07,kick:1.1,ads:.92},'Fast and nimble.')]
};
const ALLOW={
 pistol:{optic:['irons','reddot','holo'],muzzle:['none','supp','comp','flash'],barrel:['stock','long','short'],under:['none','laser'],mag:['stock','ext','fast'],stock:['std']},
 smg:{optic:['irons','reddot','holo','acog'],muzzle:['none','supp','comp','flash','brake'],barrel:['stock','long','short'],under:['none','grip','angled','laser'],mag:['stock','ext','fast','drum'],stock:['std','heavy','light']},
 rifle:{optic:['irons','reddot','holo','acog','scope8'],muzzle:['none','supp','comp','flash','brake'],barrel:['stock','long','short'],under:['none','grip','angled','laser','bipod'],mag:['stock','ext','fast','drum'],stock:['std','heavy','light']},
 lmg:{optic:['irons','reddot','holo','acog'],muzzle:['none','comp','flash','brake'],barrel:['stock','long','short'],under:['none','grip','bipod'],mag:['stock','fast'],stock:['std','heavy','light']},
 shotgun:{optic:['irons','reddot','holo'],muzzle:['none','comp','brake'],barrel:['stock','long','short'],under:['none','grip','laser'],mag:['stock','ext'],stock:['std','heavy','light']},
 dmr:{optic:['irons','reddot','acog','scope8','scope12'],muzzle:['none','supp','comp','flash','brake'],barrel:['stock','long'],under:['none','grip','bipod','laser'],mag:['stock','ext','fast'],stock:['std','heavy','light']},
 sniper:{optic:['irons','scope8','scope12'],muzzle:['none','supp','brake'],barrel:['stock','long'],under:['none','bipod'],mag:['stock','ext','fast'],stock:['std','heavy','light']}
};
export const options=(id,slot)=>ATT[slot].filter(o=>ALLOW[WDEF[id].cls][slot].includes(o.id));
export const defAtt=id=>({optic:WDEF[id].defOptic||'irons',muzzle:'none',barrel:'stock',under:'none',mag:'stock',stock:'std'});
export function computeStats(id,att){
  const d=WDEF[id],o={dmg:d.dmg,rng:d.rng,spr:d.spr,kick:d.kick,spd:d.spd,rel:d.rel,rpm:d.rpm,mag:d.mag,ads:d.ads,zoom:d.zoom,vel:d.vel,quiet:0,flashLess:0};
  att=att||defAtt(id);
  for(const [slot] of SLOTS){const op=ATT[slot].find(x=>x.id===att[slot]);if(!op)continue;const m=op.mods;
    for(const k in m){if(k==='zoom')o.zoom=m[k];else if(k==='quiet'||k==='flashLess')o[k]=1;else o[k]*=m[k]}}
  o.mag=Math.round(o.mag);return o;
}
// ratings 0-100 for armory bars
export function ratings(id,att){const s=computeStats(id,att),d=WDEF[id];
  return {DAMAGE:Math.min(100,s.dmg*d.pel*(d.cls==='shotgun'?.55:1)/1.6),RANGE:Math.min(100,s.rng/2.6),ACCURACY:Math.min(100,100-s.spr*5200+10),'FIRE RATE':Math.min(100,s.rpm/10),MOBILITY:Math.min(100,(s.spd-.7)*250),CONTROL:Math.min(100,100-s.kick*28)};}

// ---------------- materials ----------------
function cv(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t}
const noiseBump=cv(128,(g,s)=>{g.fillStyle='#888';g.fillRect(0,0,s,s);for(let i=0;i<3000;i++){const v=Math.random()*255|0;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.fillRect(Math.random()*s,Math.random()*s,1.5,1.5)}for(let i=0;i<20;i++){g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();const x=Math.random()*s,y=Math.random()*s;g.moveTo(x,y);g.lineTo(x+Math.random()*30-15,y+Math.random()*30-15);g.stroke()}});noiseBump.colorSpace=THREE.NoColorSpace;noiseBump.repeat.set(2,2);
const knurl=cv(64,(g,s)=>{g.fillStyle='#808080';g.fillRect(0,0,s,s);g.strokeStyle='#202020';g.lineWidth=2.4;for(let i=-s;i<s*2;i+=8){g.beginPath();g.moveTo(i,0);g.lineTo(i+s,s);g.stroke();g.beginPath();g.moveTo(i+s,0);g.lineTo(i,s);g.stroke()}});knurl.colorSpace=THREE.NoColorSpace;knurl.repeat.set(55,55);
const woodTex=cv(256,(g,s)=>{g.fillStyle='#6b4326';g.fillRect(0,0,s,s);for(let i=0;i<120;i++){g.strokeStyle=`rgba(${30+Math.random()*50|0},${15+Math.random()*25|0},5,${.15+Math.random()*.3})`;g.lineWidth=1+Math.random()*2;g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.bezierCurveTo(s*.3,y+Math.random()*12-6,s*.7,y+Math.random()*12-6,s,y+Math.random()*8-4);g.stroke()}});
woodTex.repeat.set(3,3);
export const M={
 steel:new THREE.MeshStandardMaterial({color:0x5f646c,metalness:.9,roughness:.36,bumpMap:noiseBump,bumpScale:.4}),
 blue:new THREE.MeshStandardMaterial({color:0x3c4048,metalness:.9,roughness:.34,bumpMap:noiseBump,bumpScale:.6}),
 chrome:new THREE.MeshStandardMaterial({color:0xb5bac2,metalness:1,roughness:.18}),
 poly:new THREE.MeshStandardMaterial({color:0x1d1e20,metalness:.05,roughness:.5,bumpMap:noiseBump,bumpScale:1}),
 wood:new THREE.MeshStandardMaterial({map:woodTex,color:0xd2a77a,roughness:.42,metalness:0}),
 od:new THREE.MeshStandardMaterial({color:0x4a5238,roughness:.7,metalness:.2}),
 brass:new THREE.MeshStandardMaterial({color:0xd9a441,metalness:1,roughness:.25}),
 glass:new THREE.MeshStandardMaterial({color:0x6fa0ff,metalness:.2,roughness:.05,transparent:true,opacity:.5}),
 grip:new THREE.MeshStandardMaterial({color:0x1b1c1e,metalness:.05,roughness:.78,bumpMap:knurl,bumpScale:2.5}),
 rubber:new THREE.MeshStandardMaterial({color:0x111112,roughness:.95,bumpMap:noiseBump,bumpScale:1.5}),
 dark:new THREE.MeshStandardMaterial({color:0x070708,roughness:.9,metalness:.3}),
 white:new THREE.MeshBasicMaterial({color:0xe8e8e0}),
 glove:new THREE.MeshStandardMaterial({color:0x4a3f2c,roughness:.85}),
 sleeve:new THREE.MeshStandardMaterial({color:0x3b4430,roughness:.95}),
 skin:new THREE.MeshStandardMaterial({color:0xc58c5f,roughness:.7}),
 red:new THREE.MeshBasicMaterial({color:0xff2a1a}),
 grn:new THREE.MeshBasicMaterial({color:0x40ff60}),
 tint:new THREE.MeshStandardMaterial({color:0x223355,transparent:true,opacity:.55,roughness:.2})
};

// ---------------- helpers ----------------
function ext(pts,w,mat,x=0,y=0,z=0,bevel=.0016,holes){
  const sh=new THREE.Shape();pts.forEach(([u,v],i)=>i?sh.lineTo(u,v):sh.moveTo(u,v));
  if(holes)for(const h of holes){const p=new THREE.Path();h.forEach(([u,v],i)=>i?p.lineTo(u,v):p.moveTo(u,v));sh.holes.push(p)}
  const bv=Math.min(bevel,w*.35),dp=Math.max(.0004,w-bv*2);
  const g=new THREE.ExtrudeGeometry(sh,{depth:dp,bevelEnabled:bv>0,bevelThickness:bv,bevelSize:bv*.8,bevelSegments:3,steps:1,curveSegments:10});
  g.translate(0,0,-dp/2);g.rotateY(Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);return m;
}
// rounded rect profile (u fwd, v up), CCW
function rp(u0,v0,u1,v1,r=.004,n=3){r=Math.min(r,(u1-u0)/2-1e-4,(v1-v0)/2-1e-4);const p=[];
  [[u1-r,v1-r,0],[u0+r,v1-r,1],[u0+r,v0+r,2],[u1-r,v0+r,3]].forEach(([cu,cv,q])=>{for(let i=0;i<=n;i++){const a=(q+i/n)*Math.PI/2;p.push([cu+Math.cos(a)*r,cv+Math.sin(a)*r])}});return p}
const bx=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m};
const rbx=(w,h,d,r,mat,x,y,z)=>ext(rp(-d/2,-h/2,d/2,h/2,r,3),w,mat,x,y,z,Math.min(.0012,r*.4));
const cy=(r,l,mat,x,y,z,seg=16,r2)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r2??r,r,l,seg),mat);m.rotation.x=Math.PI/2;m.position.set(x,y,z);return m};
const cyx=(r,l,mat,x,y,z,seg=14)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg),mat);m.rotation.z=Math.PI/2;m.position.set(x,y,z);return m};
const cyv=(r,l,mat,x,y,z,seg=14,r2)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r2??r,r,l,seg),mat);m.position.set(x,y,z);return m};
const tor=(R,r,mat,x,y,z,seg=18)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(R,r,6,seg),mat);m.position.set(x,y,z);return m};
const add=(p,...ms)=>{ms.forEach(m=>p.add(m));return p};
const fwd=u=>-u;
const guard=(u0,u1,vt,vb,w,mat)=>ext(rp(u0,vb,u1,vt,.012,4),w,mat,0,0,0,.0008,[rp(u0+.005,vb+.005,u1-.005,vt-.001,.008,4)]);
// picatinny: base + teeth along u0..u1 at top height y
function picatinny(u0,u1,y,mat,w=.022){const g=new THREE.Group();g.add(bx(w*.8,.005,u1-u0,mat,0,y-.0035,fwd((u0+u1)/2)));const n=Math.round((u1-u0)/.0105);for(let i=0;i<n;i++)g.add(bx(w,.004,.0058,mat,0,y-.001,fwd(u0+(i+.5)*(u1-u0)/n)));return g}
function slots(g,u0,u1,v,n,hw,h=.006,l=.012,mat=M.dark){for(let i=0;i<n;i++)g.add(bx(hw*2+.0014,h,l,mat,0,v,fwd(u0+(u1-u0)*(n>1?i/(n-1):0))))}
function ribs(g,u0,u1,v,n,w,h,mat){for(let i=0;i<n;i++)g.add(bx(w,h,.0022,mat,0,v,fwd(u0+(u1-u0)*i/(n-1))))}
const meta=(g,o)=>Object.assign(g.userData,o);

// ---------------- gun builders: barrel along -Z, origin near receiver ----------------
function pistol(big){
  const g=new THREE.Group(),U=g.userData,sm=big?M.chrome:M.blue,sw=big?.034:.026,fm=big?M.steel:M.poly;
  const slide=new THREE.Group();
  slide.add(ext(rp(-.1,0,.118,.043,.007,4),sw,sm,0,.002,0,.0018));
  slide.add(bx(sw*.42,.0022,.19,M.steel,0,.0465,fwd(.01)));
  if(big){for(let i=0;i<6;i++)slide.add(bx(sw+.0014,.028,.0024,M.dark,0,.028,fwd(-.092+i*.0058)));slide.add(bx(sw+.001,.02,.05,M.dark,0,.03,fwd(.063)).translateZ(0))}
  else{for(let i=0;i<7;i++)slide.add(bx(sw+.0014,.03,.0022,M.dark,0,.026,fwd(-.088+i*.0055)));for(let i=0;i<3;i++)slide.add(bx(sw+.0014,.03,.0022,M.dark,0,.026,fwd(.085+i*.0055)))}
  slide.add(bx(.0016,.013,.05,M.dark,sw/2+.001,.031,fwd(big?.0:-.005)));
  slide.add(bx(.0065,.012,.009,M.steel,0,.0505,fwd(.108)),bx(.0026,.0026,.002,M.white,0,.0525,fwd(.1135)));
  for(const sx of[-1,1])slide.add(bx(.0065,.009,.008,M.steel,sx*.0085,.0485,fwd(-.088)),bx(.0024,.0024,.002,M.white,sx*.0085,.0498,fwd(-.0925)));
  g.add(slide);
  add(g,ext([[-.095,-.002],[.1,-.002],[.1,-.012],[.035,-.016],[0,-.03],[-.012,-.034],[-.042,-.122],[-.098,-.122],[-.106,-.05]],.024,fm,0,0,0,.0016),
    ext([[-.012,-.036],[-.043,-.119],[-.095,-.119],[-.103,-.05],[-.093,-.037]],.031,M.grip,0,0,0,.0022),
    guard(-.001,.062,-.014,-.05,.007,fm),
    ext([[-.1,-.119],[-.041,-.119],[-.041,-.13],[-.101,-.13]],.029,M.poly),
    bx(.005,.02,.007,M.steel,0,-.03,fwd(.013)),bx(.007,.012,.008,M.steel,0,.006,fwd(-.108)),
    cyx(.0055,.004,M.steel,sw/2+.003,.03,fwd(-.074)),bx(.004,.008,.016,M.steel,.0125,-.02,fwd(-.008)),
    bx(.0014,.003,.05,M.steel,-.0127,.004,fwd(.03)));
  if(big){add(g,cy(.0125,.14,M.chrome,0,.0,fwd(.15)),bx(.014,.007,.16,M.chrome,0,.0125,fwd(.15)),cy(.006,.004,M.dark,0,.0,fwd(.222)),bx(.012,.007,.12,M.chrome,0,.044,fwd(.07)));for(let i=0;i<9;i++)add(g,bx(.014,.003,.003,M.dark,0,.0475,fwd(.03+i*.011)))}
  else add(g,cy(.0066,.03,M.steel,0,.02,fwd(.131)),cy(.009,.003,M.dark,0,.02,fwd(.1155)));
  const mag=ext([[-.1,-.118],[-.043,-.118],[-.043,-.133],[-.101,-.133]],.027,M.poly);g.add(mag);
  U.muzzle=new V3(0,.022,fwd(big?.225:.133));U.eject=new V3(sw/2,.034,fwd(.0));U.slide=slide;U.mag=mag;U.pts={optic:new V3(0,.0465,fwd(-.01)),muzzle:U.muzzle.clone(),under:new V3(0,-.018,fwd(.07))};
  U.sightZ=.09;U.rail=.0525;U.slideBack=.03;U.grip=new V3(0,-.07,.0);U.fore=new V3(0,0,fwd(.05));U.cal='9';return g;
}
function mp5(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.17,-.002,.17,.054,.013,4),.04,M.blue,0,0,0,.002),
    bx(.0016,.02,.075,M.dark,.0206,.032,fwd(-.03)),bx(.044,.006,.3,M.steel,0,.0545,fwd(0)),
    ext(rp(.09,-.062,.275,.014,.012,4),.046,M.poly,0,0,0,.002),
    cy(.0072,.2,M.steel,0,.025,fwd(.37)),cy(.013,.03,M.steel,0,.025,fwd(.405)),tor(.0155,.0025,M.steel,0,.043,fwd(.402)),
    bx(.0035,.02,.0035,M.steel,0,.041,fwd(.402)),
    cyx(.0105,.034,M.steel,0,.066,fwd(-.11),16),bx(.014,.008,.006,M.dark,0,.07,fwd(-.122)),
    bx(.012,.01,.04,M.steel,-.028,.032,fwd(.1)),cy(.006,.06,M.steel,-.018,.047,fwd(.06)),
    ext([[-.1,-.03],[-.07,-.03],[-.1,-.135],[-.14,-.135]],.031,M.grip,0,0,0,.002),
    ext([[-.075,-.06],[-.065,-.052]],.001,M.dark),
    guard(-.065,.03,-.03,-.063,.006,M.poly),bx(.006,.02,.006,M.steel,0,-.043,fwd(.0)),
    ext([[-.14,-.135],[-.1,-.135],[-.1,-.142],[-.14,-.142]],.032,M.poly));
  slots(g,.115,.25,-.02,6,.023,.007,.011);
  const mag=ext([[.0,-.035],[.042,-.035],[.052,-.1],[.082,-.17],[.092,-.205],[.04,-.205],[.026,-.16],[.012,-.1]],.022,M.blue);g.add(mag);
  ribs(g,.05,.1,-.14,0,0,0,M.dark);
  for(let i=0;i<6;i++)g.add(bx(.0234,.0025,.0018,M.dark,0,-.07-i*.022,fwd(.034+i*.012)));
  add(g,cy(.0042,.2,M.steel,.022,.012,fwd(-.27)),cy(.0042,.2,M.steel,-.022,.012,fwd(-.27)),cy(.0042,.1,M.steel,0,-.07,fwd(-.31)),
    ext(rp(-.382,-.095,-.37,.03,.004),.052,M.poly),bx(.052,.02,.012,M.steel,0,.042,fwd(-.372)).translateZ(0));
  U.muzzle=new V3(0,.025,fwd(.42));U.eject=new V3(.022,.03,fwd(-.01));U.mag=mag;
  U.pts={optic:new V3(0,.0575,fwd(0)),muzzle:U.muzzle.clone(),under:new V3(0,-.062,fwd(.2))};U.sightZ=.12;U.rail=.078;U.cal='9';return g;
}
function p90(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.215,-.025],[-.215,.045],[-.16,.064],[.15,.064],[.215,.042],[.225,-.012],[.15,-.034],[.08,-.036],[-.15,-.034]],.046,M.poly,0,0,0,.003),
    ext(rp(-.135,-.125,.045,-.022,.022,4),.032,M.poly,0,0,0,.002,[rp(-.1,-.1,.012,-.05,.015,4)]),
    ext([[-.225,-.045],[-.225,.05],[-.215,.045],[-.215,-.025]],.05,M.rubber,0,0,0,.002),
    cy(.0125,.1,M.blue,0,.012,fwd(.27)),cy(.0148,.032,M.steel,0,.012,fwd(.335)),
    bx(.0016,.016,.06,M.dark,.0232,.015,fwd(.0)),bx(.05,.01,.04,M.dark,0,-.03,fwd(.1)).translateZ(0),
    bx(.007,.009,.03,M.steel,.026,.05,fwd(.16)),bx(.007,.009,.03,M.steel,-.026,.05,fwd(.16)),
    bx(.0072,.012,.007,M.steel,0,-.04,fwd(-.003)),guard(-.012,.042,-.03,-.058,.006,M.poly).translateY(0));
  slots(g,-.08,.1,.045,0,0);
  const mag=ext(rp(-.14,.066,.17,.092,.01,4),.037,M.tint,0,0,0,.002);g.add(mag);
  for(let i=0;i<14;i++)add(g,bx(.02,.012,.008,M.brass,0,.079,fwd(-.12+i*.019)));
  add(g,picatinny(-.15,.15,.1,M.poly,.026),bx(.003,.022,.003,M.steel,0,.109,fwd(.12)),tor(.0075,.0015,M.steel,0,.114,fwd(-.1)));
  U.muzzle=new V3(0,.012,fwd(.352));U.eject=new V3(0,-.03,fwd(.05));U.mag=mag;
  U.pts={optic:new V3(0,.1,fwd(0)),muzzle:U.muzzle.clone(),under:new V3(0,-.02,fwd(.15))};U.sightZ=.15;U.rail=.114;U.cal='57';return g;
}
function ar15(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.13,.0,.13,.058,.007,3),.038,M.blue,0,0,0,.002),
    bx(.0016,.02,.05,M.dark,.0198,.034,fwd(-.03)),bx(.0016,.022,.05,M.steel,.0205,.034,fwd(-.025)).translateZ(0),
    rbx(.014,.014,.02,.004,M.blue,.0235,.022,fwd(-.108)),
    ext(rp(-.13,-.047,.13,.004,.005,3),.036,M.blue,0,0,0,.002),
    ext([[.01,-.045],[.058,-.045],[.058,-.062],[.01,-.062]],.03,M.blue),
    ext([[-.1,-.04],[-.063,-.04],[-.083,-.132],[-.125,-.132]],.03,M.grip,0,0,0,.002),
    guard(-.063,.008,-.038,-.074,.006,M.blue),bx(.005,.02,.006,M.steel,0,-.052,fwd(-.024)),
    bx(.02,.01,.026,M.steel,.0,.059,fwd(-.155)),bx(.01,.009,.032,M.steel,0,.052,fwd(-.17)),
    cy(.0215,.15,M.blue,0,.0,fwd(-.205)),
    ext([[-.28,.034],[-.372,.034],[-.4,.016],[-.405,-.075],[-.375,-.098],[-.28,-.07]],.04,M.poly,0,0,0,.003),
    ext([[-.4,.018],[-.405,-.077],[-.412,-.07],[-.412,.012]],.042,M.rubber,0,0,0,.002),
    rbx(.054,.052,.28,.008,M.blue,0,.021,fwd(.27)),
    cy(.0075,.3,M.steel,0,.024,fwd(.56)),rbx(.022,.032,.045,.005,M.blue,0,.03,fwd(.50)),
    cy(.0125,.075,M.steel,0,.024,fwd(.745),12),bx(.0026,.014,.026,M.dark,.0128,.024,fwd(.76)),bx(.0026,.014,.026,M.dark,-.0128,.024,fwd(.76)));
  // quad rail handguard detail
  const hg=new THREE.Group();hg.add(picatinny(.13,.405,.063,M.blue,.02));
  for(const sx of[-1,1])for(let i=0;i<5;i++)hg.add(bx(.003,.012,.02,M.dark,sx*.0275,.021,fwd(.17+i*.05)));
  for(let i=0;i<5;i++)hg.add(bx(.016,.004,.012,M.dark,0,-.005,fwd(.17+i*.05)));
  g.add(hg);
  add(g,picatinny(-.12,.13,.0625,M.blue,.02),
    rbx(.0052,.04,.007,.002,M.steel,0,.078,fwd(.502)),bx(.003,.026,.014,M.steel,.0085,.04,fwd(.502)).translateZ(0),
    bx(.0035,.03,.009,M.steel,.0085,.073,fwd(-.115)),bx(.0035,.03,.009,M.steel,-.0085,.073,fwd(-.115)),bx(.022,.01,.016,M.blue,0,.066,fwd(-.115)));
  const mag=ext([[.012,-.06],[.054,-.06],[.066,-.13],[.092,-.195],[.052,-.2],[.036,-.14]],.0235,M.blue,0,0,0,.002);g.add(mag);
  for(let i=0;i<5;i++)g.add(bx(.025,.0018,.0016,M.dark,0,-.09-i*.02,fwd(.05+i*.004)).translateZ(0));
  U.muzzle=new V3(0,.026,fwd(.78));U.eject=new V3(.02,.03,fwd(.01));U.mag=mag;
  U.pts={optic:new V3(0,.0625,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.0,fwd(.36))};U.sightZ=.12;U.rail=.0765;U.cal='556';return g;
}
function ak(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.16,-.038,.16,.042,.009,3),.037,M.steel,0,0,0,.0016),
    ext([[-.16,.04],[.155,.04],[.14,.06],[.0,.066],[-.15,.062]],.034,M.steel,0,0,0,.0016),
    ext(rp(.14,-.034,.4,.014,.006,3),.045,M.wood,0,0,0,.002),
    ext([[.17,.012],[.4,.012],[.38,.034],[.17,.034]],.034,M.wood,0,0,0,.0015),
    cy(.0105,.34,M.steel,0,.036,fwd(.34)),cy(.0078,.41,M.steel,0,.0,fwd(.57)),
    rbx(.018,.03,.032,.004,M.steel,0,.012,fwd(.5)),bx(.004,.035,.006,M.steel,0,.054,fwd(.6)).translateZ(0),
    rbx(.014,.02,.014,.003,M.steel,0,.04,fwd(.6)),cy(.015,.06,M.steel,0,.0,fwd(.78)),
    bx(.012,.004,.07,M.steel,0,.0715,fwd(-.115)).translateZ(0),bx(.01,.012,.01,M.steel,0,.064,fwd(-.05)),
    ext([[-.16,.032],[-.22,.036],[-.4,.03],[-.5,.024],[-.51,-.07],[-.4,-.098],[-.3,-.07],[-.16,-.045]],.04,M.wood,0,0,0,.003),
    ext([[-.51,.024],[-.516,-.07],[-.51,-.07],[-.5,.024]],.042,M.rubber),
    ext([[-.1,-.038],[-.058,-.038],[-.085,-.14],[-.13,-.14]],.03,M.wood,0,0,0,.002),
    guard(-.06,.02,-.036,-.07,.005,M.steel),bx(.005,.018,.006,M.steel,0,-.05,fwd(-.01)),
    rbx(.012,.012,.07,.003,M.steel,.0245,.01,fwd(-.01)),bx(.003,.02,.06,M.steel,.0205,-.02,fwd(-.01)),
    bx(.007,.014,.008,M.steel,.026,.034,fwd(-.1)));
  for(let i=0;i<10;i++)g.add(bx(.001,.005,.012,M.dark,.0195,.01,fwd(-.1+i*.0165)).translateZ(0));
  for(let i=0;i<10;i++)g.add(bx(.0016,.014,.0045,M.dark,.0178,.01,fwd(-.12+i*.0166)));
  for(let i=0;i<4;i++)g.add(bx(.04,.0045,.014,M.dark,0,-.012,fwd(.19+i*.05)).translateZ(0));
  const mag=ext([[.018,-.038],[.07,-.038],[.1,-.12],[.108,-.185],[.088,-.218],[.044,-.218],[.04,-.14]],.03,M.steel,0,0,0,.002);g.add(mag);
  for(let i=0;i<4;i++)g.add(bx(.0316,.0022,.034,M.dark,0,-.07-i*.035,fwd(.065+i*.01)));
  U.muzzle=new V3(0,0,fwd(.81));U.eject=new V3(.022,.02,fwd(0));U.mag=mag;
  U.pts={optic:new V3(0,.072,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.034,fwd(.28))};U.sightZ=.11;U.rail=.074;U.cal='762';return g;
}
function lmg(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.2,-.052,.2,.05,.01,3),.052,M.blue,0,0,0,.002),
    ext([[-.2,.05],[.14,.05],[.12,.072],[-.2,.075]],.042,M.blue,0,0,0,.002),
    ext([[-.1,.07],[.12,.07],[.12,.092],[.1,.1],[-.08,.1],[-.1,.085]],.046,M.steel,0,0,0,.002),
    rbx(.04,.012,.22,.004,M.dark,0,.101,fwd(.0)),
    cy(.034,.42,M.blue,0,.01,fwd(.4),20),cy(.014,.2,M.steel,0,.01,fwd(.7)),cy(.02,.06,M.steel,0,.01,fwd(.81)),
    cy(.012,.4,M.steel,0,-.045,fwd(.38)),
    ext([[-.2,.045],[-.38,.052],[-.54,.02],[-.54,-.1],[-.42,-.108],[-.3,-.08],[-.2,-.06]],.048,M.od,0,0,0,.003),
    ext([[-.13,-.052],[-.088,-.052],[-.115,-.15],[-.16,-.15]],.036,M.grip,0,0,0,.002),
    guard(-.088,.02,-.05,-.092,.006,M.blue),bx(.006,.02,.006,M.steel,0,-.07,fwd(-.03)),
    ext([[.2,-.05],[.46,-.05],[.46,-.064],[.2,-.064]],.03,M.poly),
    rbx(.014,.05,.014,.003,M.steel,0,.108,fwd(-.12)).translateZ(0),bx(.1,.014,.02,M.steel,0,.125,fwd(-.12)).translateZ(0),
    bx(.006,.04,.01,M.steel,0,.06,fwd(.78)),
    ext(rp(.05,.1,.22,.116,.006),.012,M.steel,.0,0,0));
  for(let i=0;i<12;i++)add(g,tor(.0355,.0016,M.steel,0,.01,fwd(.2+i*.032),20).rotateY(0));
  for(let i=0;i<6;i++)add(g,bx(.0064,.018,.012,M.dark,.0,.045,fwd(.26+i*.05)));
  for(const sx of[-1,1]){const l=bx(.006,.2,.008,M.steel,sx*.035,-.07,fwd(.52));l.rotation.set(-1.3,0,sx*.15);g.add(l)}
  add(g,bx(.06,.02,.02,M.blue,0,-.035,fwd(.52)));
  const box=rbx(.14,.115,.15,.01,M.od,.0,-.124,fwd(.0));g.add(box);
  for(let i=0;i<8;i++){const l=bx(.012,.02,.014,M.brass,.075,-.06-i*.0,fwd(-.05+i*.024));l.rotation.z=-.3-i*.05;g.add(l)}
  U.mag=box;U.muzzle=new V3(0,.01,fwd(.84));U.eject=new V3(.03,.0,fwd(.0));
  U.pts={optic:new V3(0,.1,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.06,fwd(.4))};U.sightZ=.1;U.rail=.125;U.cal='762';return g;
}
function pump(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.14,-.034,.13,.047,.01,3),.04,M.blue,0,0,0,.002),
    bx(.0016,.016,.07,M.dark,.0208,.022,fwd(-.03)),bx(.0016,.018,.06,M.dark,.0208,-.012,fwd(.02)),
    ext([[-.14,.032],[-.28,.036],[-.5,.01],[-.52,-.09],[-.42,-.108],[-.3,-.085],[-.14,-.05]],.046,M.wood,0,0,0,.003),
    ext([[-.52,.01],[-.526,-.09],[-.52,-.09],[-.5,.01]],.048,M.rubber),
    cy(.0145,.6,M.blue,0,.022,fwd(.42),18),cy(.012,.5,M.blue,0,-.012,fwd(.38),16),cy(.0145,.014,M.steel,0,-.012,fwd(.64)),
    bx(.012,.006,.5,M.steel,0,.0365,fwd(.4)),bx(.0048,.008,.0048,M.steel,0,.043,fwd(.7)),cy(.0065,.006,M.brass,0,.0425,fwd(.715)),
    guard(-.09,.0,-.032,-.082,.006,M.blue),bx(.005,.02,.006,M.steel,0,-.05,fwd(-.05)),
    ext([[-.09,-.034],[-.05,-.034],[-.083,-.125],[-.12,-.125]],.034,M.wood,0,0,0,.002),
    rbx(.014,.018,.025,.003,M.steel,.0245,.025,fwd(-.01)),
    cyv(.0045,.02,M.steel,.0,.044,fwd(-.12)));
  for(let i=0;i<10;i++)add(g,bx(.0425,.0022,.0045,M.dark,0,-.05+(i%2)*0,fwd(-.4+i*.02)).translateZ(0));
  for(let i=0;i<10;i++){const c=bx(.0488,.0016,.0488,M.dark,0,-.045-i*.0,fwd(-.12-i*.012)).translateZ(0);}
  const pumpm=new THREE.Group();pumpm.add(rbx(.044,.044,.2,.012,M.wood,0,-.014,fwd(.3)));
  for(let i=0;i<9;i++)pumpm.add(bx(.0462,.0024,.0044,M.dark,0,-.014,fwd(.215+i*.021)).translateZ(0));
  for(let i=0;i<9;i++)pumpm.add(bx(.0464,.045,.0024,M.dark,0,-.014,fwd(.215+i*.021)));
  g.add(pumpm);
  U.pump=pumpm;U.muzzle=new V3(0,.02,fwd(.72));U.eject=new V3(.021,.015,fwd(.0));U.mag=null;
  U.pts={optic:new V3(0,.0385,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.03,fwd(.3))};U.sightZ=.08;U.rail=.0585;U.cal='12';return g;
}
function aa12(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.18,-.042,.22,.062,.012,3),.05,M.poly,0,0,0,.003),
    ext([[-.18,.01],[-.3,.04],[-.46,.025],[-.46,-.09],[-.36,-.108],[-.18,-.065]],.05,M.poly,0,0,0,.003),
    ext([[-.46,.025],[-.466,-.09],[-.46,-.09],[-.45,.025]],.052,M.rubber),
    cy(.0215,.34,M.blue,0,.015,fwd(.42),20),rbx(.07,.06,.3,.014,M.poly,0,.015,fwd(.32)),
    cy(.027,.05,M.steel,0,.015,fwd(.6),16),
    ext([[-.1,-.042],[-.058,-.042],[-.085,-.14],[-.13,-.14]],.034,M.grip,0,0,0,.002),
    guard(-.056,.04,-.04,-.082,.006,M.poly),bx(.006,.02,.006,M.steel,0,-.058,fwd(.0)),
    ext(rp(.14,-.08,.34,-.04,.01),.04,M.poly,0,0,0,.002),
    bx(.0072,.04,.01,M.steel,0,.08,fwd(.57)),rbx(.026,.016,.12,.005,M.steel,0,.07,fwd(-.05)),
    ext(rp(-.12,.062,.26,.1,.012,3),.036,M.poly,0,0,0,.002),bx(.002,.01,.17,M.dark,.0182,.08,fwd(.07)));
  slots(g,.34,.5,.015,6,.035,.014,.012);
  const mag=cyx(.07,.08,M.blue,0,-.1,fwd(.02),28);g.add(mag);
  for(let i=0;i<16;i++){const a=i/16*6.283;g.add(bx(.082,.012,.006,M.dark,0,-.1+Math.sin(a)*.071,fwd(.02+Math.cos(a)*.071)).rotateX(a))}
  g.add(cyx(.025,.086,M.steel,0,-.1,fwd(.02),16));
  U.mag=mag;U.muzzle=new V3(0,.015,fwd(.63));U.eject=new V3(.026,.02,fwd(.0));
  U.pts={optic:new V3(0,.1,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.05,fwd(.3))};U.sightZ=.1;U.rail=.11;U.cal='12';return g;
}
function bolt(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.17,-.034,.16,.034,.01,3),.044,M.blue,0,0,0,.002),
    cy(.0235,.34,M.blue,0,.0,fwd(.0),18),
    ext([[-.17,.03],[-.3,.05],[-.56,.03],[-.58,-.09],[-.4,-.12],[-.28,-.08],[-.17,-.045]],.052,M.od,0,0,0,.003),
    ext([[-.58,.03],[-.586,-.09],[-.58,-.09],[-.56,.03]],.054,M.rubber),
    cy(.0135,.76,M.blue,0,.01,fwd(.52),18),cy(.0185,.1,M.steel,0,.01,fwd(.9)),
    ext([[-.1,-.034],[-.062,-.034],[-.09,-.12],[-.13,-.12]],.034,M.grip,0,0,0,.002),
    guard(-.062,.03,-.032,-.07,.006,M.blue),bx(.006,.02,.006,M.steel,0,-.05,fwd(-.01)),
    cyx(.004,.016,M.steel,.026,.03,fwd(-.05)),bx(.04,.06,.14,M.od,0,-.01,fwd(.0)).translateZ(0));
  // muzzle brake with ports
  const mb=cy(.027,.14,M.steel,0,.01,fwd(.99),16);g.add(mb);
  for(let i=0;i<3;i++)for(const sx of[-1,1])g.add(bx(.003,.026,.018,M.dark,sx*.027,.01,fwd(.945+i*.032)));
  for(const sx of[-1,1]){const l=bx(.007,.2,.009,M.steel,sx*.03,-.07,fwd(.6));l.rotation.set(-1.3,0,sx*.2);g.add(l)}
  add(g,bx(.06,.02,.025,M.blue,0,-.034,fwd(.6)),bx(.04,.1,.14,M.blue,0,-.001,fwd(.0)).translateZ(0));
  add(g,picatinny(-.12,.28,.0355,M.blue,.022));
  const bh=new THREE.Group();bh.add(cyx(.0045,.075,M.steel,.05,.022,0),new THREE.Mesh(new THREE.SphereGeometry(.012,12,10),M.steel).translateX(.095).translateY(.022));bh.add(bx(.022,.03,.05,M.steel,.0,.02,0));bh.position.set(0,0,fwd(-.1));g.add(bh);
  const mag=rbx(.036,.09,.14,.006,M.blue,0,-.082,fwd(.0));g.add(mag);
  U.bolt=bh;U.mag=mag;U.muzzle=new V3(0,.01,fwd(1.07));U.eject=new V3(.03,.02,fwd(-.05));
  U.pts={optic:new V3(0,.0355,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.02,fwd(.5))};U.sightZ=.1;U.rail=.0355;U.cal='50';return g;
}
function dmr(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext(rp(-.17,-.036,.15,.041,.01,3),.038,M.steel,0,0,0,.0016),
    ext([[-.17,.04],[.14,.04],[.12,.06],[-.15,.058]],.032,M.steel,0,0,0,.0016),
    ext(rp(.14,-.034,.47,.016,.006,3),.04,M.wood,0,0,0,.002),ext(rp(.2,.012,.46,.036,.006,3),.032,M.wood,0,0,0,.002),
    cy(.0088,.5,M.steel,0,.0,fwd(.65)),cy(.0185,.1,M.steel,0,.0,fwd(.92)),cy(.0115,.32,M.steel,0,.036,fwd(.34)),
    ext([[-.17,.032],[-.34,.045],[-.5,.035],[-.5,-.03],[-.44,-.03],[-.4,-.11],[-.3,-.12],[-.17,-.07]],.036,M.wood,0,0,0,.003,[rp(-.3,-.085,-.205,-.02,.02,4)]),
    ext([[-.5,.035],[-.506,-.03],[-.5,-.03]],.038,M.rubber),
    ext([[-.1,-.036],[-.062,-.036],[-.09,-.13],[-.13,-.13]],.03,M.wood,0,0,0,.002),
    guard(-.062,.02,-.034,-.07,.005,M.steel),bx(.005,.018,.006,M.steel,0,-.05,fwd(-.01)),
    rbx(.01,.012,.05,.003,M.steel,.0225,.012,fwd(-.01)),
    cy(.0125,.04,M.steel,0,.0,fwd(1.0),12));
  slots(g,.2,.44,.0,0,0);
  for(let i=0;i<7;i++)add(g,bx(.0332,.0045,.012,M.dark,0,.036,fwd(.2+i*.032)).translateZ(0));
  for(let i=0;i<3;i++)for(const sx of[-1,1])add(g,bx(.0016,.014,.026,M.dark,sx*.0185,-.012,fwd(.23+i*.04)));
  add(g,picatinny(-.1,.18,.0605,M.steel,.022),bx(.003,.026,.003,M.steel,0,.052,fwd(.99)),bx(.012,.01,.008,M.steel,0,.036,fwd(.99)));
  const mag=ext([[.018,-.036],[.074,-.036],[.09,-.1],[.098,-.145],[.034,-.145],[.03,-.09]],.028,M.steel,0,0,0,.002);g.add(mag);
  U.mag=mag;U.muzzle=new V3(0,0,fwd(1.02));U.eject=new V3(.02,.02,fwd(0));
  U.pts={optic:new V3(0,.0605,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.03,fwd(.3))};U.sightZ=.12;U.rail=.0605;U.cal='762';return g;
}
const BUILD={m9:()=>pistol(false),de50:()=>pistol(true),vx9:mp5,pdw57:p90,ar76:ar15,ka47:ak,mg60:lmg,m870:pump,sg12:aa12,kr50:bolt,dmr14:dmr};

// ---------------- attachments (visual) ----------------
function addOptic(g,id){
  const U=g.userData,p=U.pts.optic.clone(),y=p.y;let sight=U.rail;
  if(id==='irons')return;
  const o=new THREE.Group();o.position.set(0,y,p.z);
  if(id==='reddot'){o.add(bx(.03,.004,.07,M.blue,0,.002,0),bx(.034,.036,.04,M.blue,0,.022,0),bx(.026,.026,.002,M.glass,0,.026,-.0215));o.add(bx(.004,.004,.002,M.red,0,.027,-.0225));sight=y+.027}
  else if(id==='holo'){o.add(bx(.03,.004,.08,M.blue,0,.002,0),bx(.04,.04,.05,M.blue,0,.024,0),bx(.03,.026,.002,M.glass,0,.028,-.0255),bx(.003,.003,.002,M.red,0,.029,-.0265));sight=y+.028}
  else if(id==='acog'){o.add(bx(.03,.01,.1,M.blue,0,.005,0),cy(.022,.14,M.blue,0,.034,0,16),cy(.027,.03,M.blue,0,.034,-.08,16,.03),cy(.021,.004,M.glass,0,.034,-.071,16),cy(.015,.02,M.blue,0,.034,.08,16));sight=y+.034}
  else if(id==='scope8'||id==='scope12'){const L=id==='scope12'?.34:.28;o.add(bx(.03,.018,.12,M.blue,0,.009,0),cy(.017,L,M.blue,0,.045,0,16),cy(.027,.07,M.blue,0,.045,-L/2-.02,16,.032),cy(.022,.004,M.glass,0,.045,-L/2-.05,16),cy(.02,.04,M.blue,0,.045,L/2+.01,16),cy(.012,.02,M.blue,0,.075,0,10).rotateX(0));
    o.add(bx(.006,.02,.02,M.steel,0,.07,0));sight=y+.045}
  g.add(o);U.sight=sight;U.opticId=id;
}
function addMuzzle(g,id){
  const U=g.userData,p=U.pts.muzzle.clone();if(id==='none')return;
  let m;
  if(id==='supp'){m=cy(.021,.22,M.blue,p.x,p.y,p.z-.09,16);U.muzzle.z-=.2}
  else if(id==='comp'){m=new THREE.Group();m.add(cy(.014,.05,M.blue,0,0,0,12));for(let i=0;i<3;i++)m.add(bx(.03,.004,.005,M.poly,0,0,-.01+i*.012));m.position.set(p.x,p.y,p.z-.015);U.muzzle.z-=.04}
  else if(id==='flash'){m=new THREE.Group();m.add(cy(.014,.055,M.blue,0,0,0,12,.011));m.position.set(p.x,p.y,p.z-.015);U.muzzle.z-=.04}
  else if(id==='brake'){m=new THREE.Group();m.add(bx(.04,.022,.06,M.steel,0,0,0));m.add(bx(.042,.008,.006,M.poly,0,0,-.02),bx(.042,.008,.006,M.poly,0,0,.0));m.position.set(p.x,p.y,p.z-.02);U.muzzle.z-=.045}
  if(m)g.add(m);
}
function addBarrel(g,id){const U=g.userData;if(id==='long'){const p=U.pts.muzzle;g.add(cy(.0105,.14,M.steel,p.x,p.y,p.z-.06));U.pts.muzzle.z-=.12;U.muzzle.z-=.12}}
function addUnder(g,id){
  const U=g.userData,p=U.pts.under;if(id==='none')return;
  const o=new THREE.Group();o.position.copy(p);
  if(id==='grip'){o.add(cy(.014,.1,M.poly,0,-.05,0,10).rotateX(Math.PI/2),bx(.026,.012,.026,M.poly,0,-.105,0))}
  else if(id==='angled'){const a=bx(.024,.06,.03,M.poly,0,-.025,.012);a.rotation.x=.9;o.add(a)}
  else if(id==='laser'){o.add(bx(.03,.03,.07,M.blue,0,-.012,0),cy(.008,.004,M.red,0,-.012,-.037,8))}
  else if(id==='bipod'){const l=bx(.006,.1,.006,M.steel,.02,-.05,0);l.rotation.z=.3;const r=bx(.006,.1,.006,M.steel,-.02,-.05,0);r.rotation.z=-.3;o.add(l,r,bx(.05,.012,.02,M.blue,0,-.005,0))}
  g.add(o);
}
function addMag(g,id){
  const m=g.userData.mag;if(!m||id==='stock')return;
  if(id==='ext'){m.scale.set(1,1.4,1.15);m.position.y-=.0}
  else if(id==='fast'){const t=bx(.03,.025,.026,new THREE.MeshStandardMaterial({color:0xf08a1c,roughness:.6}),0,-.02,0);t.position.copy(m.position);t.position.y-=.05;t.scale.copy(m.scale);g.add(t);g.userData.magTape=t}
  else if(id==='drum'){m.visible=false;const d=cy(.07,.07,M.blue,m.position.x,m.position.y-.08,m.position.z,20);d.rotation.set(0,0,Math.PI/2);g.add(d);g.userData.drum=d;g.userData.mag=d}
}

export function buildGun(id,att){
  att=att||defAtt(id);const g=BUILD[id]();const U=g.userData;useModel(id,g);U.id=id;U.sight=U.rail;U.sightZ=U.sightZ??.1;
  U.pts.muzzle=U.muzzle.clone();
  addBarrel(g,att.barrel);addOptic(g,att.optic);addMuzzle(g,att.muzzle);addUnder(g,att.under);addMag(g,att.mag);
  g.traverse(o=>{o.castShadow=false});
  // gun is built hanging with receiver origin; no hands here
  return g;
}
export const GUN_FAMILIES=BUILD;

// ---------------- Meshy GLB models (untextured geometry, in-game materials) ----------------
// rot: Y rotation (rad) that points the muzzle to -Z; fit: length scale tweak; dy/dz: offsets (m, before scale)
const woodAk=(t,y)=>t>.69||(t>.58&&t<.7&&y<.5)||(t>.2&&t<.43&&y<.78);
export const GLB_CFG={m9:{file:'m9.glb',rot:-Math.PI/2,mat:'blue'},ar76:{file:'m4.glb',rot:-Math.PI/2,mat:'blue',dz:-.04},ka47:{file:'ak47.glb',rot:-Math.PI/2,mat:'blue',wood:woodAk,dz:-.03}};
const MODELS={};
const MESHY_MAT={
 blue:new THREE.MeshStandardMaterial({color:0x2c3036,metalness:.85,roughness:.38,bumpMap:noiseBump,bumpScale:.5}),
 paint:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.5,bumpMap:noiseBump,bumpScale:.5}),
 wood:new THREE.MeshStandardMaterial({color:0x6a4a2e,metalness:.05,roughness:.55,bumpMap:noiseBump,bumpScale:.5})
};
export async function loadGunModels(){
  const ld=new GLTFLoader();
  await Promise.race([new Promise(r=>setTimeout(r,7000)),Promise.all(Object.entries(GLB_CFG).map(([id,c])=>new Promise(res=>ld.load('./models/'+c.file,g=>{
    g.scene.traverse(o=>{if(!o.isMesh)return;o.geometry.computeVertexNormals();o.material=MESHY_MAT[c.mat||'blue'];
      if(c.wood){const ps=o.geometry.attributes.position;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,col=new Float32Array(ps.count*3),m=new THREE.Color().setHex(0x2a2d32,THREE.SRGBColorSpace),w=new THREE.Color().setHex(0x7a5230,THREE.SRGBColorSpace),mc=null;
        for(let i=0;i<ps.count;i++){const t=(ps.getX(i)-b.min.x)/(b.max.x-b.min.x),y=(ps.getY(i)-b.min.y)/(b.max.y-b.min.y),k=c.wood(t,y)?w:m;col[i*3]=k.r;col[i*3+1]=k.g;col[i*3+2]=k.b}
        o.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));o.material=MESHY_MAT.paint}});MODELS[id]=g.scene;res()},undefined,()=>res()))))]);
}
function useModel(id,g){
  const src=MODELS[id];if(!src)return;const c=GLB_CFG[id];
  g.updateMatrixWorld(true);const pb=new THREE.Box3().setFromObject(g),ps=pb.getSize(new V3()),pc=pb.getCenter(new V3());
  const inner=src.clone(true),rot=new THREE.Group();rot.add(inner);rot.rotation.y=c.rot||0;rot.updateMatrixWorld(true);
  const mb=new THREE.Box3().setFromObject(rot),ms=mb.getSize(new V3()),mc=mb.getCenter(new V3());
  const k=ps.z/ms.z*(c.fit||1),w=new THREE.Group();w.add(rot);w.scale.setScalar(k);
  w.position.set(pc.x-mc.x*k,(g.userData.rail||pb.max.y)+.004-mb.max.y*k+(c.dy||0),pc.z-mc.z*k+(c.dz||0));
  g.traverse(o=>{if(o.isMesh){o.userData.realMat=o.material;o.material=HIDE}});
  w.traverse(o=>{if(o.isMesh)o.userData.glb=1});g.add(w);
}
const HIDE=new THREE.MeshBasicMaterial({visible:false});

export const GRIPS={m9:[[0,-.078,.07],[-.012,-.095,.075]],de50:[[0,-.078,.07],[-.014,-.095,.075]],vx9:[[0,-.09,.1],[0,-.05,-.22]],pdw57:[[0,-.06,.03],[0,-.03,-.17]],ar76:[[0,-.09,.115],[0,-.05,-.27]],ka47:[[0,-.09,.11],[0,-.04,-.3]],mg60:[[0,-.09,.14],[0,-.07,-.42]],m870:[[0,-.075,.1],[0,-.03,-.3]],sg12:[[0,-.08,.11],[0,-.05,-.28]],dmr14:[[0,-.08,.11],[0,-.03,-.32]],kr50:[[0,-.07,.11],[0,-.04,-.34]]};
