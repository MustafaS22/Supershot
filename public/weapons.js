import * as THREE from 'three';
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
const woodTex=cv(256,(g,s)=>{g.fillStyle='#6b4326';g.fillRect(0,0,s,s);for(let i=0;i<120;i++){g.strokeStyle=`rgba(${30+Math.random()*50|0},${15+Math.random()*25|0},5,${.15+Math.random()*.3})`;g.lineWidth=1+Math.random()*2;g.beginPath();const y=Math.random()*s;g.moveTo(0,y);g.bezierCurveTo(s*.3,y+Math.random()*12-6,s*.7,y+Math.random()*12-6,s,y+Math.random()*8-4);g.stroke()}});
export const M={
 steel:new THREE.MeshStandardMaterial({color:0x4b5058,metalness:.95,roughness:.3,bumpMap:noiseBump,bumpScale:.4}),
 blue:new THREE.MeshStandardMaterial({color:0x23272d,metalness:.9,roughness:.38,bumpMap:noiseBump,bumpScale:.6}),
 chrome:new THREE.MeshStandardMaterial({color:0xb5bac2,metalness:1,roughness:.18}),
 poly:new THREE.MeshStandardMaterial({color:0x17181a,metalness:.1,roughness:.62,bumpMap:noiseBump,bumpScale:1}),
 wood:new THREE.MeshStandardMaterial({map:woodTex,color:0xc9a27a,roughness:.55,metalness:0}),
 od:new THREE.MeshStandardMaterial({color:0x4a5238,roughness:.7,metalness:.2}),
 brass:new THREE.MeshStandardMaterial({color:0xd9a441,metalness:1,roughness:.25}),
 glass:new THREE.MeshStandardMaterial({color:0x6fa0ff,metalness:.2,roughness:.05,transparent:true,opacity:.5}),
 glove:new THREE.MeshStandardMaterial({color:0x4a3f2c,roughness:.85}),
 sleeve:new THREE.MeshStandardMaterial({color:0x3b4430,roughness:.95}),
 skin:new THREE.MeshStandardMaterial({color:0xc58c5f,roughness:.7}),
 red:new THREE.MeshBasicMaterial({color:0xff2a1a}),
 grn:new THREE.MeshBasicMaterial({color:0x40ff60}),
 tint:new THREE.MeshStandardMaterial({color:0x223355,transparent:true,opacity:.55,roughness:.2})
};

// ---------------- helpers ----------------
function ext(pts,w,mat,x=0,y=0,z=0,bevel=.0012){
  const sh=new THREE.Shape();pts.forEach(([u,v],i)=>i?sh.lineTo(u,v):sh.moveTo(u,v));
  const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1});
  g.translate(0,0,-w/2);g.rotateY(Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);return m;
}
// profile u (forward) -> model -z ; so ext points use u forward positive
const bx=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m};
const cy=(r,l,mat,x,y,z,seg=14,r2)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r2??r,r,l,seg),mat);m.rotation.x=Math.PI/2;m.position.set(x,y,z);return m};
const add=(p,...ms)=>{ms.forEach(m=>p.add(m));return p};
const fwd=u=>-u; // helper for z from u

function railRow(p,mat,y,u0,u1,w=.022,n){n=n||Math.round((u1-u0)/.012);for(let i=0;i<n;i++){const u=u0+(u1-u0)*i/(n-1);p.add(bx(w,.005,.006,mat,0,y,fwd(u)))}}

// ---------------- gun builders: barrel along -Z, origin near receiver ----------------
function pistol(big){
  const g=new THREE.Group(),U=g.userData,sm=big?M.chrome:M.blue,sw=big?.034:.026;
  const bp=bx(.026,.012,.02,M.poly,0,-.128,fwd(-.07));
  const slide=ext([[-.1,0],[.118,0],[.118,.034],[.104,.043],[-.098,.043],[-.108,.032],[-.108,.01]],sw,sm,0,.002,0);g.add(slide);
  add(g,ext([[-.095,-.002],[.1,-.002],[.1,-.012],[.035,-.016],[.0,-.03],[-.012,-.034],[-.042,-.122],[-.098,-.122],[-.106,-.05]],.024,M.poly,0,0,0),
    ext([[-.005,-.019],[.062,-.019],[.058,-.038],[.0,-.046]],.007,M.poly),
    bx(.007,.02,.007,M.steel,0,-.03,fwd(.012)),bp,
    bx(.014,.007,.007,M.steel,0,.047,fwd(-.09)),bx(.006,.008,.006,M.steel,0,.047,fwd(.108)),bx(.003,.004,.003,M.grn,0,.0475,fwd(-.09)),
    bx(.002,.012,.04,M.blue,sw/2+.001,.028,fwd(.01)));
  if(big)add(g,cy(.01,.13,M.chrome,0,.0,fwd(.14)),bx(.012,.008,.12,M.chrome,0,.044,fwd(.05)));
  else add(g,cy(.0065,.03,M.steel,0,.02,fwd(.128)));
  U.muzzle=new V3(0,.022,fwd(big?.205:.133));U.eject=new V3(sw/2,.034,fwd(.0));U.slide=slide;U.mag=bp;U.pts={optic:new V3(0,.044,fwd(-.01)),muzzle:U.muzzle.clone(),under:new V3(0,-.018,fwd(.07)),rail:.046};U.sightZ=.09;U.rail=.047;U.magOpen=false;U.slidePos=0;U.slideBack=.03;
  U.grip=new V3(0,-.07,.0);U.fore=new V3(0,-.0,fwd(.05));U.cal='9';return g;
}
function mp5(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.17,0],[.16,0],[.16,.052],[-.17,.052]],.04,M.blue,0,0,0),
    cy(.032,.17,M.blue,0,.025,fwd(.24)),cy(.007,.1,M.steel,0,.025,fwd(.35)),cy(.011,.03,M.steel,0,.025,fwd(.405)),
    bx(.006,.03,.006,M.steel,0,.06,fwd(.395)),cy(.012,.012,M.steel,0,.07,fwd(.395)),
    bx(.012,.012,.012,M.steel,0,.058,fwd(-.1)),bx(.02,.012,.012,M.steel,0,.06,fwd(-.12)),
    ext([[-.12,.0],[.06,0],[.06,-.035],[-.12,-.035]],.034,M.poly,0,0,0),
    ext([[-.1,-.035],[-.065,-.035],[-.095,-.13],[-.135,-.13]],.03,M.poly),
    ext([[-.03,-.035],[.03,-.035],[.035,-.05],[-.03,-.05]],.03,M.poly),
    ext([[.06,-.032],[.17,-.032],[.17,-.056],[.06,-.056]],.036,M.poly),
    bx(.012,.018,.008,M.steel,0,-.04,fwd(-.01)));
  const mag=ext([[.0,-.035],[.04,-.035],[.06,-.14],[.095,-.2],[.045,-.2],[.03,-.14]],.022,M.blue);g.add(mag);
  // wire stock
  add(g,cy(.004,.2,M.steel,.022,.012,fwd(-.27)),cy(.004,.2,M.steel,-.022,.012,fwd(-.27)),bx(.05,.1,.015,M.poly,0,-.03,fwd(-.37)));
  U.muzzle=new V3(0,.025,fwd(.42));U.eject=new V3(.022,.03,fwd(-.01));U.mag=mag;U.bolt=null;
  U.pts={optic:new V3(0,.053,fwd(0)),muzzle:U.muzzle.clone(),under:new V3(0,-.056,fwd(.2))};U.sightZ=.12;U.rail=.053;U.cal='9';return g;
}
function p90(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.2,-.02],[-.2,.04],[-.12,.062],[.14,.062],[.2,.04],[.205,-.01],[.12,-.03],[.07,-.035],[.05,-.095],[.02,-.1],[-.0,-.03],[-.14,-.03]],.046,M.poly),
    ext([[-.22,-.04],[-.22,.0],[-.205,.0],[-.205,-.04]],.05,M.poly),
    ext([[-.08,-.03],[-.0,-.03],[-.01,-.11],[-.075,-.11]],.034,M.poly),
    cy(.012,.1,M.blue,0,.01,fwd(.255)),cy(.014,.03,M.steel,0,.01,fwd(.31)),
    bx(.03,.06,.2,M.poly,0,.092,fwd(-.0)),railRowBox());
  function railRowBox(){const r=new THREE.Group();railRow(r,M.steel,.072,-.15,.12,.026,14);return r}
  const mag=bx(.04,.025,.28,M.tint,0,.082,fwd(-.01));g.add(mag);
  add(g,bx(.01,.012,.008,M.red,0,.1,fwd(-.12)));
  U.muzzle=new V3(0,.01,fwd(.325));U.eject=new V3(0,-.03,fwd(.05));U.mag=mag;
  U.pts={optic:new V3(0,.075,fwd(0)),muzzle:U.muzzle.clone(),under:new V3(0,-.0,fwd(.15))};U.sightZ=.15;U.rail=.075;U.cal='57';return g;
}
function ar15(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.13,0],[.13,0],[.13,.055],[-.13,.055]],.04,M.blue),
    ext([[-.13,0],[.13,0],[.13,-.042],[.05,-.042],[.05,-.06],[-.03,-.06],[-.03,-.042],[-.13,-.042]],.036,M.blue),
    ext([[-.1,-.042],[-.07,-.042],[-.1,-.135],[-.135,-.135]],.032,M.poly),
    ext([[.005,-.042],[.05,-.042],[.05,-.06],[.005,-.06]],.03,M.poly),
    cy(.022,.12,M.poly,0,-.002,fwd(-.2)),
    ext([[-.38,.035],[-.28,.03],[-.28,-.08],[-.38,-.095],[-.4,-.06]],.044,M.poly),
    cy(.032,.27,M.poly,0,.02,fwd(.27)),cy(.0075,.27,M.steel,0,.026,fwd(.54)),cy(.012,.07,M.steel,0,.026,fwd(.72)),
    bx(.004,.06,.012,M.steel,0,.07,fwd(.5)),bx(.012,.03,.016,M.steel,0,.06,fwd(.46)),
    bx(.016,.012,.04,M.steel,.023,.03,fwd(0)),bx(.012,.012,.04,M.steel,-.02,.025,fwd(-.12)));
  const top=new THREE.Group();railRow(top,M.blue,.058,-.12,.35,.02,24);g.add(top);
  const mag=ext([[.01,-.06],[.05,-.06],[.066,-.14],[.1,-.2],[.052,-.2],[.036,-.14]],.022,M.blue);g.add(mag);
  U.muzzle=new V3(0,.026,fwd(.77));U.eject=new V3(.02,.03,fwd(.01));U.mag=mag;
  U.pts={optic:new V3(0,.06,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.03,fwd(.35))};U.sightZ=.1;U.rail=.06;U.cal='556';U.bolt=null;return g;
}
function ak(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.16,-.038],[.16,-.038],[.16,.042],[-.16,.042]],.038,M.blue),
    ext([[-.16,.042],[.16,.042],[.14,.056],[-.14,.058]],.034,M.blue),
    ext([[.14,-.032],[.4,-.032],[.4,.014],[.14,.014]],.044,M.wood),
    ext([[.16,.016],[.38,.016],[.38,.03],[.16,.03]],.03,M.wood),
    cy(.011,.3,M.steel,0,.03,fwd(.3)),cy(.0075,.34,M.steel,0,.0,fwd(.57)),
    bx(.018,.03,.03,M.steel,0,.02,fwd(.48)),bx(.004,.045,.012,M.steel,0,.055,fwd(.62)),cy(.016,.05,M.steel,0,.0,fwd(.76)),
    ext([[-.16,.028],[-.5,.02],[-.5,-.075],[-.4,-.09],[-.16,-.05]],.04,M.wood),
    ext([[-.1,-.038],[-.06,-.038],[-.095,-.14],[-.13,-.14]],.03,M.poly),
    bx(.01,.01,.04,M.steel,.021,.0,fwd(.0)),bx(.016,.016,.06,M.steel,.02,.04,fwd(-.07)),bx(.014,.02,.012,M.steel,0,.06,fwd(-.12)),bx(.008,.014,.01,M.steel,0,.062,fwd(.15)));
  const mag=ext([[.02,-.038],[.07,-.038],[.1,-.13],[.095,-.2],[.045,-.215],[.04,-.14]],.03,M.blue);g.add(mag);
  U.muzzle=new V3(0,0,fwd(.79));U.eject=new V3(.022,.02,fwd(0));U.mag=mag;
  U.pts={optic:new V3(0,.064,fwd(.05)),muzzle:U.muzzle.clone(),under:new V3(0,-.034,fwd(.28))};U.sightZ=.11;U.rail=.064;U.cal='762';return g;
}
function lmg(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.2,-.05],[.2,-.05],[.2,.05],[-.2,.05]],.05,M.blue),
    ext([[-.2,.05],[.1,.05],[.08,.07],[-.2,.07]],.04,M.blue),
    cy(.032,.42,M.blue,0,.01,fwd(.4)),cy(.014,.18,M.steel,0,.01,fwd(.7)),cy(.02,.06,M.steel,0,.01,fwd(.8)),
    ext([[-.2,.04],[-.52,.02],[-.52,-.09],[-.4,-.1],[-.2,-.06]],.045,M.wood),
    ext([[-.13,-.05],[-.09,-.05],[-.12,-.145],[-.16,-.145]],.036,M.poly),
    ext([[.2,-.05],[.45,-.05],[.45,-.065],[.2,-.065]],.03,M.poly),
    bx(.014,.05,.014,M.steel,0,.095,fwd(-.1)),bx(.1,.014,.02,M.steel,0,.11,fwd(-.1)),bx(.006,.04,.01,M.steel,0,.06,fwd(.78)));
  for(let i=0;i<12;i++)add(g,bx(.006,.018,.008,M.steel,0,.01+(i%2)*.0,fwd(.28+i*.025)),bx(.034,.004,.008,M.blue,0,.034,fwd(.25+i*.03)));
  const box=bx(.14,.11,.15,M.od,.0,-.12,fwd(.0));g.add(box);
  for(let i=0;i<8;i++)add(g,bx(.014,.008,.022,M.brass,.04,-.07+i*.0,fwd(-.1+i*.03)));
  add(g,cy(.004,.2,M.steel,.035,-.02,fwd(.38)),cy(.004,.2,M.steel,-.035,-.02,fwd(.38)));
  U.mag=box;U.muzzle=new V3(0,.01,fwd(.83));U.eject=new V3(.03,.0,fwd(.0));
  U.pts={optic:new V3(0,.072,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.04,fwd(.4))};U.sightZ=.1;U.rail=.072;U.cal='762';return g;
}
function pump(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.14,-.03],[.12,-.03],[.12,.045],[-.14,.045]],.04,M.blue),
    ext([[-.14,.03],[-.3,.03],[-.5,-.03],[-.5,-.09],[-.4,-.1],[-.14,-.05]],.044,M.wood),
    cy(.0145,.58,M.blue,0,.02,fwd(.4)),cy(.013,.52,M.blue,0,-.012,fwd(.37)),
    bx(.008,.014,.008,M.steel,0,.044,fwd(.68)),cy(.016,.014,M.steel,0,.02,fwd(.69)),
    bx(.012,.01,.06,M.poly,.021,.01,fwd(.0)),
    ext([[-.09,-.03],[-.05,-.03],[-.08,-.12],[-.12,-.12]],.032,M.wood));
  const pumpm=new THREE.Group();pumpm.add(bx(.04,.045,.17,M.wood,0,-.012,fwd(.3)));g.add(pumpm);
  U.pump=pumpm;U.muzzle=new V3(0,.02,fwd(.7));U.eject=new V3(.021,.015,fwd(.0));U.mag=null;
  U.pts={optic:new V3(0,.046,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.03,fwd(.3))};U.sightZ=.08;U.rail=.046;U.cal='12';return g;
}
function aa12(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.18,-.04],[.22,-.04],[.22,.06],[-.18,.06]],.05,M.poly),
    ext([[-.18,.0],[-.45,.02],[-.45,-.09],[-.35,-.1],[-.18,-.06]],.05,M.poly),
    cy(.02,.36,M.blue,0,.015,fwd(.42)),cy(.032,.28,M.blue,0,.015,fwd(.35)),
    ext([[-.1,-.04],[-.06,-.04],[-.09,-.13],[-.13,-.13]],.034,M.poly),
    ext([[.14,-.04],[.34,-.04],[.34,-.08],[.14,-.08]],.036,M.poly),
    bx(.008,.04,.01,M.steel,0,.08,fwd(.55)),bx(.016,.01,.1,M.steel,0,.066,fwd(-.05)));
  const mag=cy(.07,.06,M.blue,0,-.11,fwd(.0),20);mag.rotation.set(0,0,Math.PI/2);mag.position.set(0,-.1,fwd(0.02));g.add(mag);
  add(g,bx(.045,.03,.3,M.blue,0,.062,fwd(.28)));
  U.mag=mag;U.muzzle=new V3(0,.015,fwd(.62));U.eject=new V3(.026,.02,fwd(.0));
  U.pts={optic:new V3(0,.066,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.05,fwd(.3))};U.sightZ=.1;U.rail=.066;U.cal='12';return g;
}
function bolt(heavy){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.17,-.03],[.14,-.03],[.14,.03],[-.17,.03]],.04,M.blue),
    cy(.02,.3,M.blue,0,.0,fwd(.0)),
    ext([[-.17,.03],[-.38,.045],[-.56,.01],[-.56,-.11],[-.4,-.12],[-.3,-.07],[-.17,-.04]],.05,heavy?M.od:M.poly),
    cy(.0125,.7,M.blue,0,.01,fwd(.5)),cy(.021,.07,M.steel,0,.01,fwd(.88)),cy(.024,.05,M.steel,0,.01,fwd(.93)),
    ext([[-.1,-.03],[-.06,-.03],[-.09,-.11],[-.13,-.11]],.032,M.poly),
    cy(.004,.1,M.steel,.032,.01,fwd(-.05)),
    bx(.035,.07,.1,M.poly,0,-.05,fwd(.0)));
  const bh=new THREE.Group();bh.add(cy(.004,.06,M.steel,.04,.02,0));const kn=new THREE.Mesh(new THREE.SphereGeometry(.011,10,8),M.steel);kn.position.set(.07,.02,0);bh.add(kn);bh.position.set(0,0,fwd(-.1));g.add(bh);
  add(g,bx(.02,.012,.3,M.steel,0,.034,fwd(.05)));
  const mag=bx(.03,.09,.07,M.blue,0,-.075,fwd(0.0));g.add(mag);
  U.bolt=bh;U.mag=mag;U.muzzle=new V3(0,.01,fwd(.96));U.eject=new V3(.03,.02,fwd(-.05));
  U.pts={optic:new V3(0,.036,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.02,fwd(.5))};U.sightZ=.1;U.rail=.036;U.cal='50';return g;
}
function dmr(){
  const g=new THREE.Group(),U=g.userData;
  add(g,ext([[-.17,-.035],[.15,-.035],[.15,.04],[-.17,.04]],.038,M.blue),
    ext([[-.17,.04],[.15,.04],[.13,.055],[-.15,.055]],.032,M.blue),
    ext([[.14,-.03],[.46,-.03],[.46,.015],[.14,.015]],.04,M.wood),
    cy(.0085,.5,M.steel,0,.0,fwd(.62)),cy(.018,.06,M.steel,0,.0,fwd(.92)),cy(.012,.3,M.steel,0,.035,fwd(.35)),
    ext([[-.17,.03],[-.42,.04],[-.5,.03],[-.5,-.02],[-.42,-.02],[-.4,-.1],[-.17,-.06]],.036,M.wood),
    ext([[-.1,-.035],[-.065,-.035],[-.095,-.13],[-.13,-.13]],.03,M.poly),
    bx(.012,.012,.03,M.steel,.021,.0,fwd(0)));
  railRowAdd();function railRowAdd(){const r=new THREE.Group();railRow(r,M.blue,.058,-.1,.2,.022,14);g.add(r)}
  const mag=ext([[.02,-.035],[.07,-.035],[.085,-.1],[.075,-.14],[.03,-.14]],.026,M.blue);g.add(mag);
  U.mag=mag;U.muzzle=new V3(0,0,fwd(.95));U.eject=new V3(.02,.02,fwd(0));
  U.pts={optic:new V3(0,.06,fwd(.0)),muzzle:U.muzzle.clone(),under:new V3(0,-.03,fwd(.3))};U.sightZ=.12;U.rail=.06;U.cal='762';return g;
}
const BUILD={m9:()=>pistol(false),de50:()=>pistol(true),vx9:mp5,pdw57:p90,ar76:ar15,ka47:ak,mg60:lmg,m870:pump,sg12:aa12,kr50:()=>bolt(false),dmr14:dmr};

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
  att=att||defAtt(id);const g=BUILD[id]();const U=g.userData;U.id=id;U.sight=U.rail;U.sightZ=U.sightZ??.1;
  U.pts.muzzle=U.muzzle.clone();
  addBarrel(g,att.barrel);addOptic(g,att.optic);addMuzzle(g,att.muzzle);addUnder(g,att.under);addMag(g,att.mag);
  g.traverse(o=>{o.castShadow=false});
  // gun is built hanging with receiver origin; no hands here
  return g;
}
export const GUN_FAMILIES=BUILD;

export const GRIPS={m9:[[0,-.078,.07],[-.012,-.095,.075]],de50:[[0,-.078,.07],[-.014,-.095,.075]],vx9:[[0,-.09,.1],[0,-.05,-.22]],pdw57:[[0,-.06,.03],[0,-.03,-.17]],ar76:[[0,-.09,.115],[0,-.05,-.27]],ka47:[[0,-.09,.11],[0,-.04,-.3]],mg60:[[0,-.09,.14],[0,-.07,-.42]],m870:[[0,-.075,.1],[0,-.03,-.3]],sg12:[[0,-.08,.11],[0,-.05,-.28]],dmr14:[[0,-.08,.11],[0,-.03,-.32]],kr50:[[0,-.07,.11],[0,-.04,-.34]]};
