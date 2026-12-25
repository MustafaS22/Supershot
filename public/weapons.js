import * as THREE from 'three';
const V3=THREE.Vector3;

// ---------------- data ----------------
// vel m/s, kick, spr rad, spd mobility, ads seconds, cal = casing type
export const WDEF={
 m9:{n:'M9',full:'M9 SERVICE PISTOL',cls:'pistol',price:0,dmg:28,rpm:360,mag:15,res:105,rel:1.3,spr:.0035,kick:.5,pel:1,auto:false,zoom:1.15,spd:1.05,ads:.12,hs:2.2,rng:55,vel:380,cal:'9',vs:1,snd:{f:200,d:.16,n:.8,lp:4200,v:.55},desc:'Standard 9mm sidearm. Light and accurate.'},
 de50:{n:'DE-50',full:'DESERT EAGLE .50',cls:'pistol',price:450,dmg:62,rpm:150,mag:7,res:49,rel:1.7,spr:.004,kick:1.8,pel:1,auto:false,zoom:1.15,spd:1,ads:.14,hs:2.2,rng:60,vel:450,cal:'50',vs:1,snd:{f:120,d:.35,n:1,lp:3000,v:.9},desc:'Hand cannon. Two shots drop most targets.'},
 vx9:{n:'VX-9',full:'MP5 SMG',cls:'smg',price:600,dmg:21,rpm:800,mag:30,res:210,rel:1.7,spr:.0075,kick:.4,pel:1,auto:true,zoom:1.25,spd:1.08,ads:.14,hs:1.8,rng:40,vel:400,cal:'9',vs:.78,snd:{f:170,d:.12,n:.9,lp:5200,v:.5},desc:'Controllable submachine gun. Great in tight spaces.'},
 pdw57:{n:'PDW-57',full:'AKS-74U CARBINE',cls:'smg',price:1000,dmg:17,rpm:960,mag:50,res:250,rel:2.0,spr:.0085,kick:.3,pel:1,auto:true,zoom:1.3,spd:1.06,ads:.15,hs:1.8,rng:45,vel:720,cal:'57',vs:.78,snd:{f:150,d:.12,n:.9,lp:5600,v:.45},desc:'Short-barrelled carbine. Very fast fire rate.'},
 ar76:{n:'AR-76',full:'M4A1 CARBINE',cls:'rifle',price:1200,dmg:30,rpm:640,mag:30,res:180,rel:1.9,spr:.005,kick:.65,pel:1,auto:true,zoom:1.5,spd:.95,ads:.18,hs:2.2,rng:90,vel:880,cal:'556',vs:.72,snd:{f:120,d:.2,n:1,lp:3500,v:.7},desc:'Balanced assault carbine. Versatile.'},
 ka47:{n:'KA-47',full:'AK-47 RIFLE',cls:'rifle',price:1500,dmg:41,rpm:600,mag:30,res:150,rel:2.1,spr:.0065,kick:1.05,pel:1,auto:true,zoom:1.5,spd:.92,ads:.2,hs:2.1,rng:85,vel:715,cal:'762',vs:.72,snd:{f:105,d:.24,n:1,lp:3100,v:.8},desc:'Hard-hitting, rugged, hard to control.'},
 mg60:{n:'MG-60',full:'M249 SAW',cls:'lmg',price:2200,dmg:34,rpm:560,mag:100,res:300,rel:4.2,spr:.0085,kick:.9,pel:1,auto:true,zoom:1.4,spd:.78,ads:.3,hs:2,rng:95,vel:850,cal:'762',vs:.68,snd:{f:90,d:.28,n:1,lp:2800,v:.9},desc:'Belt-fed suppression. Slow, devastating.'},
 m870:{n:'M870',full:'REMINGTON 870',cls:'shotgun',price:700,dmg:15,rpm:75,mag:7,res:42,rel:3.2,spr:.05,kick:2.2,pel:10,auto:false,zoom:1.15,spd:.97,ads:.16,hs:1.6,rng:28,vel:420,cal:'12',vs:.72,snd:{f:90,d:.35,n:1,lp:2600,v:.9},desc:'Pump-action. Devastating at close range.'},
 sg12:{n:'SG-12',full:'Saiga-12 SHOTGUN',cls:'shotgun',price:1800,dmg:12,rpm:300,mag:20,res:100,rel:3.2,spr:.055,kick:1.4,pel:8,auto:true,zoom:1.15,spd:.9,ads:.2,hs:1.5,rng:25,vel:420,cal:'12',vs:.72,snd:{f:95,d:.3,n:1,lp:2700,v:.85},desc:'Full-auto shotgun. Room clearer.'},
 dmr14:{n:'DMR-14',full:'SVD MARKSMAN',cls:'dmr',price:1700,dmg:75,rpm:200,mag:10,res:60,rel:2.4,spr:.0012,kick:1.5,pel:1,auto:false,zoom:1.8,spd:.88,ads:.26,hs:2.4,rng:150,vel:830,cal:'762',vs:.7,snd:{f:80,d:.45,n:1,lp:2400,v:.95},desc:'Semi-auto marksman rifle. Punchy and fast.',defOptic:'acog'},
 kr50:{n:'KR-50',full:'M24 SNIPER',cls:'sniper',price:2500,dmg:160,rpm:48,mag:5,res:30,rel:3.0,spr:.0004,kick:3,pel:1,auto:false,zoom:1.4,spd:.82,ads:.35,hs:2.5,rng:250,vel:1050,cal:'50',vs:.66,snd:{f:70,d:.6,n:1,lp:2200,v:1},desc:'Bolt-action precision rifle. One shot, one kill.',defOptic:'scope8'}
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

export const PARTS={scope:null};
function frame(W,H,D,cy){ // open rounded sight housing, extruded along the bore
  const rr=(w,h,r)=>{const p=new THREE.Path(),x=-w/2,y=cy-h/2;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.absarc(x+w-r,y+r,r,-Math.PI/2,0);p.lineTo(x+w,y+h-r);p.absarc(x+w-r,y+h-r,r,0,Math.PI/2);p.lineTo(x+r,y+h);p.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);p.lineTo(x,y+r);p.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return p};
  const sh=new THREE.Shape(rr(W,H,.008).getPoints(6));sh.holes.push(new THREE.Path(rr(W-.007,H-.006,.006).getPoints(6)));
  const g=new THREE.ExtrudeGeometry(sh,{depth:D,bevelEnabled:true,bevelSize:.0008,bevelThickness:.0008,bevelSegments:2});g.translate(0,0,-D/2);return new THREE.Mesh(g,M.optic);
}
const dotTex=cv(64,(g,s)=>{g.clearRect(0,0,s,s);const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,60,40,1)');r.addColorStop(.6,'rgba(255,20,10,.25)');r.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=r;g.fillRect(0,0,s,s)});
const holoTex=cv(128,(g,s)=>{g.clearRect(0,0,s,s);g.strokeStyle='rgba(255,40,24,1)';g.fillStyle='rgba(255,60,40,1)';g.lineWidth=4;g.beginPath();g.arc(64,64,50,0,7);g.stroke();for(let i=0;i<4;i++){g.save();g.translate(64,64);g.rotate(i*Math.PI/2);g.fillRect(-2,-62,4,16);g.restore()}g.beginPath();g.arc(64,64,4,0,7);g.fill()});
for(const t of [dotTex,holoTex])t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
Object.assign(M,{optic:new THREE.MeshStandardMaterial({color:0x17181a,roughness:.55,metalness:.25}),lens:new THREE.MeshStandardMaterial({color:0x88b4c8,roughness:.08,metalness:0,transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide}),dotRet:new THREE.MeshBasicMaterial({map:dotTex,transparent:true,depthWrite:false,toneMapped:false,color:new THREE.Color(2.2,1.2,1.2)}),holoRet:new THREE.MeshBasicMaterial({map:holoTex,transparent:true,depthWrite:false,toneMapped:false,color:new THREE.Color(1.8,1,1)})});
function addOptic(g,id){
  const U=g.userData,p=U.pts.optic.clone(),y=p.y;let sight=U.rail;
  if(id==='irons')return;
  const o=new THREE.Group();o.position.set(0,y,p.z);
  if(id==='reddot'||id==='holo'){const h=id==='holo',W=h?.044:.034,H=h?.036:.032,D=h?.05:.03,cy0=.012+H/2;
    o.add(rbx(W*.86,.012,D+.02,.002,M.optic,0,.005,0),frame(W,H,D,cy0));
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(W-.007,H-.006),M.lens);gl.position.set(0,cy0,-D*.3);
    const ds=h?.013:.0042,dt=new THREE.Mesh(new THREE.PlaneGeometry(ds,ds),h?M.holoRet:M.dotRet);dt.position.set(0,cy0,-D*.3-.0004);dt.renderOrder=5;o.add(gl,dt);sight=y+cy0}
  else if(PARTS.scope){const k=id==='acog'?.62:id==='scope12'?1.12:1,c=PARTS.scope.clone(true);c.scale.set(k*(id==='acog'?1.25:1),k*(id==='acog'?1.25:1),k);const up=.042*k*(id==='acog'?1.15:1);c.position.y=up;o.add(c);sight=y+up}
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


export function addAttachments(g,id,att){
  att=att||defAtt(id);addBarrel(g,att.barrel);addOptic(g,att.optic);addMuzzle(g,att.muzzle);addUnder(g,att.under);
}
