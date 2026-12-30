import * as THREE from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {glb,tex,url} from './assets.js';
const V3=THREE.Vector3,M4=THREE.Matrix4,PI=Math.PI,AR=44;
// ---------------- look of each map (one table) ----------------
export const LOOK=[
 {sky:'freight_station',skyK:1.05,rot:0,env:.5,gunEnv:.8,sun:[0xffc07a,7.5,[.86,.42,-.3]],hemi:[0x9fbce4,0x5a4a3a,.3],fog:[0xb59a80,.0052],ex:.9,floor:['asphalt_02',4,0xffffff,.22],out:['gravel_floor',5,0x9a9080],wet:0},
 {sky:'small_harbour_sunset',skyK:.8,rot:0,env:.5,gunEnv:.75,sun:[0xffa055,7.5,[.74,.33,-.25]],hemi:[0x8facdc,0x4a3a30,.35],fog:[0xc99872,.0058],ex:.84,floor:['concrete_pavement',4,0xe8e4dc,.3],out:['concrete_pavement',5,0x8a8478],wet:0},
 {sky:'rooftop_night',skyK:.4,skyT:0x90b8d8,rot:1.2,env:.35,gunEnv:.85,sun:[0xa9bfe8,1.5,[-.5,.62,.4]],hemi:[0x7d92b4,0x2c2e32,1],fog:[0x1c2230,.0095],ex:1.15,floor:['asphalt_02',4,0x8f8f92,.8],out:['asphalt_02',5,0x50545c],wet:1},
 {sky:'sunset_jhbcentral',skyK:.95,rot:0,low:1,env:.62,gunEnv:.8,sun:[0xffb48a,4.2,[.76,.3,.63]],hemi:[0x93a4c8,0x5a5048,.35],fog:[0x9a93a4,.0022],ex:.95,floor:['gravel_floor',4,0xd8d4d0,.25],out:0,wet:0},
 {sky:'rooftop_night',skyK:.42,skyT:0xb0bcc8,rot:2.6,env:.35,gunEnv:.85,sun:[0xb4bcd8,1.1,[.3,.8,.35]],hemi:[0x7c8298,0x3a342e,1],fog:[0x15171f,.0085],ex:1.15,floor:['asphalt_02',4,0xe0e2ea,.9],out:['asphalt_02',5,0x30323a],wet:1}
];
const PROPS=[
 ['modular_factory_facade','steel_frame_shelves_03','modular_chainlink_fence','modular_electricity_poles','covered_car','wooden_crate_01','wooden_crate_02','old_military_crate','wooden_military_crate','concrete_road_barrier_02','concrete_road_barrier','old_tyre','cement_bag','industrial_storage_cart','hand_truck','caged_hanging_light','shrub_02','weed_plant_02','propane_tank','cardboard_box_01','plastic_crate_02','utility_box_01','Barrel_01','Barrel_02','old_military_compressor','metal_trash_can'],
 ['modular_factory_facade','concrete_road_barrier_02','concrete_road_barrier','wooden_crate_01','wooden_crate_02','covered_car','old_tyre','modular_chainlink_fence','street_lamp_02','Barrel_01','Barrel_02','barrel_03','industrial_pastic_container','plastic_crate_02','portable_generator','utility_box_02','cement_bag','hand_truck','old_military_crate','modular_industrial_pipes_01','propane_tank','weed_plant_02'],
 ['modular_factory_facade','propane_tank','industrial_pastic_container','exterior_aircon_unit','industrial_storage_cart','street_lamp_02','weed_plant_02','wooden_crate_01','wooden_crate_02','modular_industrial_pipes_01','concrete_road_barrier_02','concrete_road_barrier','flood_lights','portable_generator','power_box_01','utility_box_01','utility_box_02','wooden_military_crate','old_military_crate','ammo_box','modular_chainlink_fence','security_light','industrial_wall_lamp','covered_car','old_military_compressor','metal_jerrycan_green','Barrel_02','barrel_03','exterior_aircon_unit','rollershutter_door','caged_hanging_light','steel_frame_shelves_03','cement_bag'],
 ['wooden_crate_01','exterior_aircon_unit','modular_airduct_rectangular_01','modular_urban_apartments_facade','modular_fire_escape','modular_industrial_pipes_01','utility_box_01','utility_box_02','power_box_01','industrial_wall_lamp','caged_hanging_light','wooden_crate_02','old_military_crate','portable_generator','flood_lights','plastic_crate_02','Barrel_02','cement_bag','concrete_road_barrier_02'],
 ['modular_urban_apartments_facade','modular_fire_escape','street_lamp_01','covered_car','metal_trash_can','trashbag','concrete_road_barrier_02','concrete_road_barrier','cardboard_box_01','plastic_crate_02','wooden_crate_01','wooden_crate_02','exterior_aircon_unit','rollershutter_door','utility_box_01','old_tyre','Barrel_01','modular_chainlink_fence','industrial_wall_lamp']
];
const SETS=[
 ['corrugated_iron_02','concrete_floor_worn_001','concrete_wall_008','metal_plate','blue_metal_plate','metal_grate_rusty','weathered_planks'],
 ['corrugated_iron_02','concrete_wall_008','metal_plate','blue_metal_plate','metal_grate_rusty','weathered_planks'],
 ['concrete_wall_008','precast_concrete_wall','garage_floor','metal_plate','blue_metal_plate','metal_grate_rusty','green_metal_rust','corrugated_iron_02'],
 ['concrete_wall_008','brick_wall_006','metal_plate','blue_metal_plate','metal_grate_rusty','corrugated_iron_02'],
 ['concrete_pavement','brick_wall_006','metal_plate','blue_metal_plate','metal_grate_rusty','painted_metal_shutter','long_white_tiles','concrete_wall_008']
];
const T={},HDR={};
async function set(n){if(T[n])return;const [c,m,r]=await Promise.all([tex('tex/'+n+'_c',{srgb:true}),tex('tex/'+n+'_n'),tex('tex/'+n+'_r')]);T[n]={c,n:m,r}}
const PG={};
export function loadLevel(n){ // downloads for one map; safe to call again
  const i=(n-1)%5,L=LOOK[i];
  return Promise.all([...SETS[i],L.floor[0],...(L.out?[L.out[0]]:[])].map(set).concat(PROPS[i].map(async p=>{PG[p]=(await glb('prop/'+p)).scene}),[
    tex('tex/container_grey_c',{srgb:true}).then(t=>T.cont=t),tex('tex/container_side_r').then(t=>T.contR=t),
    tex('sky/'+L.sky,{srgb:true,repeat:false,flip:true,aniso:4}).then(t=>{t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;T['s_'+L.sky]=t}),
    HDR[L.sky]?0:new RGBELoader().loadAsync(url('sky/'+L.sky+'.hdr')).then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;HDR[L.sky]=t})]));
}
// ---------------- sky ----------------
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{map:{value:null},k:{value:1},tint:{value:new THREE.Color(1,1,1)},fogC:{value:new THREE.Color()},rot:{value:0},low:{value:0}},
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 vD;uniform sampler2D map;uniform float k,rot,low;uniform vec3 tint,fogC;
 void main(){vec3 d=normalize(vD);float c=cos(rot),s=sin(rot);vec3 q=vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);
 vec2 uv=vec2(atan(q.z,q.x)*.15915494+.5,asin(clamp(q.y,-1.,1.))*.31830989+.5);
 vec3 t=textureLod(map,uv,0.).rgb;t=t*tint*k*(1.+.5*dot(t,t)*.33);
 t=mix(t,fogC,smoothstep(.045,-.03,d.y+low*.75)*.85);gl_FragColor=vec4(t,1.);}`});
let skyMesh=null,pm=null,envT=null;
export function applySky(n,scene,gunScene,renderer){
  const L=LOOK[(n-1)%5];if(!skyMesh){skyMesh=new THREE.Mesh(new THREE.SphereGeometry(340,48,24),skyM);skyMesh.renderOrder=-10;skyMesh.frustumCulled=false;scene.add(skyMesh)}
  const u=skyM.uniforms;u.map.value=T['s_'+L.sky];u.k.value=L.skyK;u.rot.value=L.rot;u.low.value=L.low||0;u.tint.value.set(L.skyT||0xffffff);u.fogC.value.set(L.fog[0]);
  pm=pm||new THREE.PMREMGenerator(renderer);if(envT)envT.dispose();envT=pm.fromEquirectangular(HDR[L.sky]);scene.environment=gunScene.environment=envT.texture;scene.environmentIntensity=L.env;gunScene.environmentIntensity=L.gunEnv;
  scene.environmentRotation.set(0,L.rot,0);return skyMesh;
}
// ---------------- materials ----------------
const GL_NOISE=`varying vec3 vWP;uniform float uTile,uWet,uMac;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+3.1)*.27+vn(p*4.1+7.7)*.15+vn(p*8.3)*.08;}`;
// Wet streets mirror the real scene: it is drawn once more from below the ground, at low resolution, and read back in the puddles.
const MR={on:false,rt:null,cam:new THREE.PerspectiveCamera(),mx:{value:new M4()},tx:{value:null},k:{value:0},hide:[]};
export function renderMirror(renderer,scene,camera,allow){
  MR.k.value=MR.on&&allow?1:0;if(!MR.k.value)return;
  const W=Math.max(2,renderer.domElement.width>>1),H=Math.max(2,renderer.domElement.height>>1);
  if(!MR.rt){MR.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});MR.tx.value=MR.rt.texture}else if(MR.rt.width!==W||MR.rt.height!==H)MR.rt.setSize(W,H);
  const p=new V3().setFromMatrixPosition(camera.matrixWorld),f=new V3(0,0,-1).transformDirection(camera.matrixWorld),u=new V3(0,1,0).transformDirection(camera.matrixWorld),c=MR.cam;
  p.y*=-1;f.y*=-1;u.y*=-1;c.position.copy(p);c.up.copy(u);c.lookAt(p.add(f));c.updateMatrixWorld();c.projectionMatrix.copy(camera.projectionMatrix);c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  MR.mx.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const a=renderer.shadowMap.autoUpdate,t=renderer.getRenderTarget();renderer.shadowMap.autoUpdate=false;for(const m of MR.hide)m.visible=false;
  MR.tx.value=null;renderer.setRenderTarget(MR.rt);renderer.clear();renderer.render(scene,c);renderer.setRenderTarget(t);
  MR.tx.value=MR.rt.texture;for(const m of MR.hide)m.visible=true;renderer.shadowMap.autoUpdate=a;
}
function ground(name,tile,tint,wet){
  const t=T[name],m=new THREE.MeshStandardMaterial({map:t.c,normalMap:t.n,roughnessMap:t.r,color:tint,roughness:1,metalness:0,normalScale:new THREE.Vector2(.9,.9)});
  m.onBeforeCompile=s=>{s.uniforms.uTile={value:tile};s.uniforms.uWet={value:wet};s.uniforms.uMac={value:.32};s.uniforms.uMx=MR.mx;s.uniforms.uMir=MR.tx;s.uniforms.uMk=MR.k;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <fog_vertex>','#include <fog_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL_NOISE+'float gP;uniform mat4 uMx;uniform sampler2D uMir;uniform float uMk;')
     .replace('#include <map_fragment>',`vec2 g0=vMapUv,g1=mat2(.8,.6,-.6,.8)*vMapUv*.43+.37;float gn=smoothstep(.36,.62,fb(vWP.xz*.09));
      vec3 gt=mix(texture2D(map,g0).rgb,texture2D(map,g1).rgb,gn);gt*=1.-uMac+uMac*2.*fb(vWP.xz*.21+11.);
      gP=smoothstep(.56,.63,fb(vWP.xz*.085+31.))*step(.5,uWet)+smoothstep(.68,.74,fb(vWP.xz*.085+31.))*(1.-step(.5,uWet));gP*=smoothstep(0.,.3,uWet);
      gt*=mix(1.,.5,gP);gt*=mix(1.,.72,uWet*.8);diffuseColor.rgb*=gt;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*mix(texture2D(roughnessMap,g0).g,texture2D(roughnessMap,g1).g,gn);roughnessFactor=mix(roughnessFactor,.42,uWet*.6);roughnessFactor=mix(roughnessFactor,.05,gP);')
     .replace('#include <normal_fragment_maps>','vec3 gN0=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,gN0,gP*.96));')
     .replace('#include <opaque_fragment>',`if(uWet>.6){float wF=.02+.98*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
      outgoingLight-=reflectedLight.indirectSpecular*(uMk>.5?1.:.8);
      if(uMk>.5){vec4 q=uMx*vec4(vWP,1.);vec2 w=(normal-gN0).xy*.06;vec2 uv=q.xy/q.w+w;
       outgoingLight+=min(textureLod(uMir,uv,mix(3.6,.6,gP)).rgb,vec3(6.))*wF*mix(.5,1.,gP);}}
      #include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'ground';return m;
}
const matC={};
export function mat(name,o={}){const k=name+JSON.stringify(o);if(matC[k])return matC[k];const t=T[name];const m=new THREE.MeshStandardMaterial({map:t.c,normalMap:t.n,roughnessMap:t.r,aoMap:t.r,color:o.c??0xffffff,roughness:o.r??1,metalness:o.m??0,side:o.ds?THREE.DoubleSide:THREE.FrontSide});if(o.m)m.metalnessMap=t.r;m.userData.keep=1;m.userData.tile=o.t||2.5;return matC[k]=m}
const steel=new THREE.MeshStandardMaterial({color:0x2c2f33,roughness:.58,metalness:.35}),dark=new THREE.MeshStandardMaterial({color:0x101114,roughness:.8}),proxyM=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
steel.userData.keep=dark.userData.keep=proxyM.userData.keep=1;
// box with UVs in metres
function wbox(w,h,d,t){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<u.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));u.setXY(i,(nx>.5?p.getZ(i):p.getX(i))/t,(ny>.5?p.getZ(i):p.getY(i)+h/2)/t)}return g}
// ---------------- shipping container: pressed steel sides, posts, doors ----------------
const contG={};
function container(len){
  if(contG[len])return contG[len];const H=2.6,W=2.44,shell=[],fr=[],T0=2.4;
  const strip=(n,len,h,put)=>{const pts=[];for(let x=0;x<len-1e-3;x+=.28)for(const [a,z] of [[0,0],[.09,0],[.14,-.036],[.23,-.036]])if(x+a<len)pts.push([x+a,z]);pts.push([len,0]);
    const P=[],U=[],I=[];for(let i=0;i<pts.length-1;i++){const [a,za]=pts[i],[b,zb]=pts[i+1],k=P.length/3;for(const [x,z,y] of [[a,za,0],[b,zb,0],[b,zb,h],[a,za,h]]){P.push(x-len/2,y,z);U.push(x/T0,y/T0)}I.push(k,k+1,k+2,k,k+2,k+3)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();put(g);shell.push(g.toNonIndexed())};
  strip(0,len-.24,H-.28,g=>g.translate(0,.16,W/2-.03));strip(0,len-.24,H-.28,g=>g.rotateY(PI).translate(0,.16,-W/2+.03));
  strip(0,W-.24,H-.28,g=>g.rotateY(-PI/2).translate(-len/2+.03,.16,0));strip(0,len-.24,W-.2,g=>g.rotateX(-PI/2).translate(0,H-.05,W/2-.1));
  const bx=(w,h,d,x,y,z,a=shell)=>a.push(wbox(w,h,d,T0).translate(x,y,z).toNonIndexed());
  for(const sx of [-1,1])for(const sz of [-1,1]){bx(.16,H,.16,sx*(len/2-.08),H/2,sz*(W/2-.08));for(const y of [.06,H-.06])bx(.19,.13,.19,sx*(len/2-.085),y,sz*(W/2-.085),fr)}
  for(const sz of [-1,1])for(const y of [.08,H-.06])bx(len-.3,y<1?.16:.1,.08,0,y,sz*(W/2-.05));for(const sx of [-1,1])for(const y of [.08,H-.06])bx(.08,.14,W-.3,sx*(len/2-.05),y,0);
  for(const s of [-1,1]){bx(.05,H-.34,W/2-.14,len/2-.06,H/2,s*(W/4-.03));for(const o of [.28,.8]){fr.push(new THREE.CylinderGeometry(.019,.019,H-.2,8).translate(len/2+.005,H/2,s*o).toNonIndexed());bx(.03,.05,.3,len/2+.02,1.05,s*(o-.12),fr);for(const y of [.35,1.6,2.2])bx(.04,.07,.09,len/2-.01,y,s*o,fr)}}
  return contG[len]=[mergeGeometries(shell),mergeGeometries(fr)];
}
const COLS=[0x8c3a2a,0x2a4d6e,0x38614c,0xa87a2c,0x7d8286,0x8a8983,0x5b2f2a,0x1f3547];
// ---------------- prop parts ----------------
const pc={};
function parts(name,node){
  const k=name+'|'+(node||'');if(pc[k])return pc[k];const s=PG[name];s.updateMatrixWorld(true);
  const src=node?[].concat(node).map(n=>s.children.find(c=>c.name.endsWith(n))).filter(Boolean):[s],bb=new THREE.Box3(),ls=[];
  for(const r of src)r.traverse(o=>{if(o.isMesh){ls.push(o);bb.expandByObject(o,true)}});
  if(!ls.length)console.warn('level: missing part',k);
  const c=bb.getCenter(new V3()),off=new M4().makeTranslation(-c.x,-bb.min.y,-c.z);
  return pc[k]={p:ls.map(o=>({g:o.geometry,m:o.material,x:off.clone().multiply(o.matrixWorld)})),s:bb.getSize(new V3())};
}
const mc={},tintC={};
function modul(kit,wall){ // facade wall plus the window or door that sits in it
  const k=kit+wall;if(mc[k])return mc[k];const s=PG[kit];s.updateMatrixWorld(true);const w=s.children.find(c=>c.name===wall);if(!w){console.warn('level: no wall',k);return mc[k]=[]}
  const b=new THREE.Box3().setFromObject(w,true),off=new M4().makeTranslation(-(b.min.x+b.max.x)/2,-b.min.y,-b.max.z),out=[],bb=new THREE.Box3(),c=new V3();
  for(const o of s.children){if(o!==w){if(!/^(window|door)_/.test(o.name))continue;bb.setFromObject(o,true).getCenter(c);if(!(c.x>b.min.x&&c.x<b.max.x&&c.y>b.min.y&&c.y<b.max.y&&Math.abs(c.z-(b.min.z+b.max.z)/2)<.7))continue}
    o.traverse(q=>{if(q.isMesh)out.push({g:q.geometry,m:q.material,x:off.clone().multiply(q.matrixWorld)})})}
  return mc[k]=out;
}
// ---------------- builder ----------------
const FAC=[];
export function cullFacades(c){const p=c.position;for(const f of FAC)f.q.visible=(p.x-f.x)*f.nx+(p.z-f.z)*f.nz>-.6}
function bake(l){ // merge placed copies into one plain geometry
  let nv=0,ni=0;for(const [g] of l){nv+=g.attributes.position.count;ni+=g.index.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni),v=new V3(),nm=new THREE.Matrix3();let a=0,b=0;
  for(const [g,x] of l){const A=g.attributes,c=A.position.count;nm.getNormalMatrix(x);
    for(let i=0;i<c;i++){v.fromBufferAttribute(A.position,i).applyMatrix4(x).toArray(P,(a+i)*3);v.fromBufferAttribute(A.normal,i).applyMatrix3(nm).normalize().toArray(N,(a+i)*3);U[(a+i)*2]=A.uv.getX(i);U[(a+i)*2+1]=A.uv.getY(i)}
    for(let i=0;i<g.index.count;i++)I[b+i]=g.index.getX(i)+a;a+=c;b+=g.index.count}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setAttribute('uv',new THREE.BufferAttribute(U,2));o.setIndex(new THREE.BufferAttribute(I,1));return o}
class Kit{
  constructor(c,n){Object.assign(this,c);this.n=n;this.L=LOOK[(n-1)%5];this.night=n>2;this.inst=new Map();this.mrg=new Map();this.cont=[];this.lit=new THREE.MeshBasicMaterial({color:new THREE.Color(n===5?0xffb36a:0xffc988).multiplyScalar(1.15)})}
  r(a,b){return a+this.rnd()*(b-a)}
  pick(a){return a[(this.rnd()*a.length)|0]}
  ob(x,z,w,d,h,y=0,ray=1){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h-y,d));m.visible=false;m.position.set(x,(h+y)/2,z);this.group.add(m);m.updateMatrixWorld();if(ray!=='ray')this.obs.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,mesh:m});if(ray)this.obsMeshes.push(m);return m}
  add(g,m){let a=this.mrg.get(m);if(!a)this.mrg.set(m,a=[]);a.push(g.index?g.toNonIndexed():g)}
  box(x,z,w,d,h,m,o={}){const y=o.y||0,g=wbox(w,h,d,m.userData.tile||2);if(o.rx||o.rz||o.ry)g.applyMatrix4(new M4().makeRotationFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0)));g.translate(x,y+h/2,z);this.add(g,m);if(o.col!==0)this.ob(x,z,w,d,y+h,o.col==='ray'?y:0,o.col||1)}
  one(g,m,x,cast=1){const k=g.uuid+m.uuid;let e=this.inst.get(k);if(!e)this.inst.set(k,e={g,m,x:[],cast});e.x.push(x)}
  put(name,x,z,ry=0,o={}){const P=parts(name,o.node),s=o.s||1,y=(o.y||0)+(o.flat?P.s.z*s/2:0),t=new M4().makeRotationFromEuler(new THREE.Euler(o.rx||0,ry,o.rz||0,'YXZ')).multiply(new M4().makeRotationX(o.flat?PI/2:0)).scale(new V3(s,s,s)).setPosition(x,y,z);if(o.flat)t.multiply(new M4().makeTranslation(0,-P.s.y/2,0));
    for(const p of P.p)this.one(p.g,p.m,t.clone().multiply(p.x),o.cast??1);
    if(o.col!==0){const c=Math.abs(Math.cos(ry)),q=Math.abs(Math.sin(ry)),f=o.fit||.94,w=P.s.x*s*f,d=(o.flat?P.s.y:P.s.z)*s*f;this.ob(x,z,w*c+d*q,w*q+d*c,y+(o.flat?P.s.z:P.s.y)*s,o.col==='ray'?y:0,o.col||1)}return P.s}
  line(name,x,z,ry,n,o={}){const w=parts(name,o.node).s.x*(o.s||1)*(o.gap||1.01);for(let i=0;i<n;i++){const k=(i-(n-1)/2)*w;this.put(name,x+Math.cos(ry)*k,z-Math.sin(ry)*k,ry+(o.flip&&i%2?PI:0),o)}}
  box20(x,z,rot,ci,o={}){const len=o.long?12.19:6.06,y=o.y||0,[a,b]=container(len),t=new M4().makeRotationY(rot).setPosition(x,y,z);this.cont.push({a,b,t,c:COLS[ci%8]});const c=Math.abs(Math.cos(rot))>.7;this.ob(x,z,c?len:2.44,c?2.44:len,y+2.6)}
  tm(m,c){if(!c||/glass/.test(m.name))return m;const k=m.uuid+c;let q=tintC[k];if(!q){q=tintC[k]=m.clone();q.color.multiply(new THREE.Color(c));q.userData.keep=1}return q}
  facade(kit,x,z,ry,n,rows,o={}){ // rows: list of module names (or arrays to pick from), bottom to top; o.y lifts it, o.c tints it
    const B=new M4().makeRotationY(ry).setPosition(x,0,z),h0=o.y||0,put=(i,g,m,t)=>{const q=(i/6)|0;(F[q]||(F[q]=new Map()));if(!F[q].get(m))F[q].set(m,[]);F[q].get(m).push([g,t])},F=[];(this.fac||(this.fac=[])).push({F,x,z,nx:Math.sin(ry),nz:Math.cos(ry)});
    for(let i=0;i<n;i++){let k=(i-(n-1)/2)*3;rows.forEach((r,j)=>{let nm=typeof r==='function'?r(i):Array.isArray(r)?this.pick(r):r;if(!nm)return;const lit=this.night&&this.rnd()<(o.lit??.4);
      for(const p of modul(kit,nm))put(i,p.g,/glass/.test(p.m.name)&&lit?this.lit:this.tm(p.m,o.c),B.clone().multiply(new M4().makeTranslation(k,h0+j*3,0)).multiply(p.x))});
      if(o.top)for(const p of parts(kit,o.top).p)put(i,p.g,this.tm(p.m,o.c),B.clone().multiply(new M4().makeTranslation(k,h0+rows.length*3-.15,.12)).multiply(p.x))}
    const w=n*3,h=h0+rows.length*3+.4,c=Math.cos(ry),s=Math.sin(ry),px=x-s*.9,pz=z-c*.9,sx=Math.abs(c)>.5,g=new THREE.Mesh(new THREE.BoxGeometry(sx?w:1,h-h0,sx?1:w),dark);g.position.set(x-s*1.1,(h+h0)/2-.3,z-c*1.1);g.castShadow=true;this.group.add(g);
    this.ob(px,pz,sx?w:1.8,sx?1.8:w,o.h||h,h0,h0?'ray':1)}
  // tenement block: four facades round a square plan. With o.y it sits on top of a ground floor built separately
  block(x,z,w,n,c,o={}){const y=o.y||0,g=i=>i%6===2?AP.door:i%6===5?AP.sd:this.pick(AP.w1),rows=[...(y?[]:[g]),...Array(n-2).fill(AP.w2),AP.w3];
    for(const [a,b,r] of [[0,w/2,0],[w/2,0,PI/2],[0,-w/2,PI],[-w/2,0,-PI/2]])this.facade('modular_urban_apartments_facade',x+a,z+b,r,w/3,rows,{top:'crown_standard_standard_01',lit:.3,c,y});
    const h=y+rows.length*3;this.box(x,z,w-.3,w-.3,.3,dark,{y:h-.2,col:0});if(!y)this.ob(x,z,w,w,h)}
  fence(x,z,ry,n){for(let i=0;i<n;i++){const k=(i-(n-1)/2)*1.96,X=x+Math.cos(ry)*k,Z=z-Math.sin(ry)*k;this.put('modular_chainlink_fence',X,Z,ry,{node:'chainlink_fence_double',col:0,y:.08});this.put('modular_chainlink_fence',X-Math.cos(ry)*.98,Z+Math.sin(ry)*.98,ry,{node:'chainlink_fence_post',col:0})}
    const w=n*1.96,c=Math.abs(Math.cos(ry))>.7,m=this.ob(x,z,c?w:.12,c?.12:w,2.5);const i=this.obsMeshes.indexOf(m);if(i>=0)this.obsMeshes.splice(i,1)}
  stairs(x,z,dx,h,n,m,w=1.8){for(let j=0;j<n;j++)this.box(x+dx*(j*.6),z,.6,w,h-(h/n)*(j+1)+.02,m)}
  nest(x,z,dx){const c=mat('concrete_wall_008',{t:3}),g=mat('metal_grate_rusty',{t:1.2,c:0x8a8f96});this.box(x,z,4,4,3.2,c);this.box(x,z,4.2,4.2,.12,mat('metal_plate',{t:1.5,c:0xb0b4ba}),{y:3.12,col:0});
    for(const [a,b,w,d] of [[0,-2,4,.05],[0,2,4,.05],[-2*dx,0,.05,4]])for(const y of [3.75,4.2])this.box(x+a,z+b,w,d,.05,steel,{y,col:0});for(const [a,b] of [[-2,-2],[2,-2],[-2,2],[2,2],[-2*dx,0],[0,2],[0,-2]])this.box(x+a,z+b,.06,.06,1.05,steel,{y:3.2,col:0});
    for(let j=0;j<7;j++)this.box(x+dx*(2.35+j*.7),z,.7,1.8,2.8-.4*j,g);this.nests.push({x,z,h:3.2,taken:false})}
  crates(x,z,k=0){const a=this.pick(['wooden_crate_01','wooden_crate_02'].filter(q=>PG[q])),s=parts(a).s,f=1.05/Math.max(s.x,.6);for(const [i,j,y] of [[0,0,0],[1,0,0],[0,1,0],[.4,.2,1]].slice(0,2+((this.rnd()*3)|0)))if(PG[a])this.put(a,x+i*s.x*f*1.06,z+j*s.z*f*1.06,this.r(-.08,.08),{s:f,y:y*s.y*f});}
  lamp(x,y,z,col,I,D,o={}){const l=new THREE.PointLight(col,I,D,1.7);l.position.set(x,y,z);l.userData={base:I,fl:o.fl};this.addLight(l);if(o.glow!==0)this.glow(x,y,z,col,o.glow||2.6)}
  glow(x,y,z,col,s){const g=new THREE.Sprite(new THREE.SpriteMaterial({map:this.glowTex,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.55}));g.scale.set(s,s,1);g.position.set(x,y,z);this.group.add(g);return g}
  // haze lit by a lamp: an open cone that fades toward the ground and at its edges
  haze(x,y,z,R,col,k=.16){const g=new THREE.CylinderGeometry(.12,R,y,28,1,true),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(col)},k:{value:k}},
    vertexShader:'varying vec3 n,v;varying float h;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 n,v;varying float h;uniform vec3 c;uniform float k;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*k*f*f*h*h*smoothstep(.3,3.,length(v)),1.);}'});
    const q=new THREE.Mesh(g,m);q.position.set(x,y/2,z);q.renderOrder=5;this.group.add(q)}
  bulb(x,y,z,w,h,d,col,k=4){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k)}));m.position.set(x,y,z);this.group.add(m)}
  paint(x,z,w,d,col=0xd8d4c4,op=.55,ry=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-PI/2),this.pm||(this.pm={})[col+op]||(this.pm[col+op]=new THREE.MeshStandardMaterial({color:col,roughness:.85,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,alphaMap:this.wearTex})));if(!m.material.isMaterial)m.material=this.pm[col+op]||(this.pm[col+op]=new THREE.MeshStandardMaterial({color:col,roughness:.85,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,alphaMap:this.wearTex}));m.rotation.y=ry;m.position.set(x,.012,z);m.receiveShadow=true;this.group.add(m)}
  // walled building with door gaps. doors: [side n|s|e|w, offset, width]
  house(x,z,w,d,h,m,doors,o={}){(this.roofs||(this.roofs=[])).push([x-w/2,x+w/2,z-d/2,z+d/2,h]);const t=.3,dh=o.dh||3;const wall=(ax,cx,cz,len,list)=>{let a=-len/2;const seg=(p,q)=>{if(q-p<.05)return;const c=(p+q)/2,l=q-p;ax?this.box(cx+c,cz,l,t,h,m):this.box(cx,cz+c,t,l,h,m)};
      for(const [,off,dw] of list.sort((p,q)=>p[1]-q[1])){seg(a,off-dw/2);const v=h-dh;ax?this.box(cx+off,cz,dw,t,v,m,{y:dh,col:'ray'}):this.box(cx,cz+off,t,dw,v,m,{y:dh,col:'ray'});
        for(const s of [-1,1])ax?this.box(cx+off+s*dw/2,cz,.14,t+.14,dh,steel,{col:0}):this.box(cx,cz+off+s*dw/2,t+.14,.14,dh,steel,{col:0});ax?this.box(cx+off,cz,dw+.14,t+.14,.14,steel,{y:dh,col:0}):this.box(cx,cz+off,t+.14,dw+.14,.14,steel,{y:dh,col:0});a=off+dw/2}seg(a,len/2)};
    const f=s=>doors.filter(q=>q[0]===s);wall(1,x,z-d/2,w,f('n'));wall(1,x,z+d/2,w,f('s'));wall(0,x-w/2,z,d,f('w'));wall(0,x+w/2,z,d,f('e'));
    const rm=o.roof||m,n=o.sky||0;if(n){const st=w/(n*2+1);for(let i=0;i<=n;i++)this.box(x-w/2+st*(i*2+.5),z,st+.02,d+.7,.16,rm,{y:h,col:'ray'})}else this.box(x,z,w+.7,d+.7,.2,rm,{y:h,col:'ray'});
    for(let i=1;i<Math.round(d/4);i++){const q=z-d/2+i*d/Math.round(d/4);this.box(x,q,w,.14,.26,steel,{y:h-.27,col:0});this.box(x,q,w,.1,.1,steel,{y:h-1,col:0});for(let j=0;j<w/1.6;j++)this.box(x-w/2+.8+j*1.6,q,.06,.06,.95,steel,{y:h-1,rz:j%2?.7:-.7,col:0})}
    if(o.floor){const g=new THREE.Mesh(new THREE.PlaneGeometry(w-.2,d-.2).rotateX(-PI/2),ground(o.floor,4,0xd8d8d8,0));const u=g.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/4,u.getY(i)*d/4);g.position.set(x,.015,z);g.receiveShadow=true;this.group.add(g)}}
  finish(){
    const kc={};for(const c of this.cont)for(const q of ['a','b'])(kc[q+c[q].uuid]||(kc[q+c[q].uuid]={g:c[q],q,l:[]})).l.push(c);
    const cm=this.cm=new THREE.MeshStandardMaterial({map:T.cont,roughnessMap:T.contR,roughness:.95,metalness:.05});
    for(const k in kc){const e=kc[k],m=new THREE.InstancedMesh(e.g,e.q==='a'?cm:steel,e.l.length),c=new THREE.Color();e.l.forEach((o,i)=>{m.setMatrixAt(i,o.t);if(e.q==='a')m.setColorAt(i,c.set(o.c))});m.castShadow=m.receiveShadow=true;m.userData.shared=1;this.group.add(m)}
    for(const e of this.inst.values()){const m=new THREE.InstancedMesh(e.g,e.m,e.x.length);e.x.forEach((x,i)=>m.setMatrixAt(i,x));m.castShadow=!!e.cast;m.receiveShadow=true;m.userData.shared=1;m.computeBoundingSphere();this.group.add(m)}
    // each run of six bays becomes one mesh per material, so far and hidden walls can be sorted, culled or skipped
    FAC.length=0;for(const f of this.fac||[])for(const c of f.F)if(c)for(const [m,l] of c){const q=new THREE.Mesh(bake(l),m);q.receiveShadow=true;this.group.add(q);FAC.push({q,x:f.x,z:f.z,nx:f.nx,nz:f.nz})}
    for(const [mt,l] of this.mrg){const g=mergeGeometries(l.map(q=>{for(const a in q.attributes)if(!/^(position|normal|uv)$/.test(a))q.deleteAttribute(a);return q}));const m=new THREE.Mesh(g,mt);m.castShadow=m.receiveShadow=true;this.group.add(m)}
  }
}
// ---------------- the five maps ----------------
const BR={plain:'wall_standard_standard_01',big:'wall_window_centered_large_01',big2:'wall_window_centered_large_02',med:'wall_window_centered_medium_01',med2:'wall_window_centered_medium_02',dbl:'wall_window_centered_double_01',door:'wall_door_centered_large_01',sd:'wall_door_recessed_small_01'};
const AP={plain:'wall_standard_standard_01',w1:['wall_window_centered_large_01','wall_window_centered_small_01'],w2:['wall_window_centered_large_02','wall_window_centered_small_02','wall_door_window_small_05'],w3:['wall_window_centered_large_03','wall_window_centered_small_03'],door:'wall_door_centered_large_01',sd:'wall_door_centered_small_01'};
const brick=[i=>i%6===2?BR.door:i%6===5?BR.sd:i%2?BR.plain:BR.med,i=>i%6===2?BR.big2:i%2?BR.med2:BR.dbl,i=>i%6===2?BR.big:i%2?BR.med:BR.dbl];
const MAPS=[
 k=>{ // 1 warehouse yard
  k.facade('modular_factory_facade',0,-AR,0,30,brick,{top:'crown_standard_standard_01'});k.facade('modular_factory_facade',AR,0,-PI/2,30,brick,{top:'crown_standard_standard_01'});
  k.fence(0,AR,0,45);k.fence(-AR,0,PI/2,45);k.line('concrete_road_barrier_02',-20,AR-.8,0,12,{flip:1});k.line('concrete_road_barrier_02',-AR+.8,14,PI/2,14,{flip:1});
  for(let i=0;i<6;i++){k.put('modular_electricity_poles',-50+i*22,AR+9,0,{node:'preset_01_pole',s:1.5,col:0});}
  for(let i=0;i<70;i++){const s=i%2,a=k.r(-46,60),b=k.r(AR+1,AR+22);k.put(k.rnd()<.6?'shrub_02':'weed_plant_02',s?a:-b,s?b:a,k.r(0,6),{s:k.r(.8,1.7),col:0,cast:0})}
  const cor=mat('corrugated_iron_02',{t:2.4,ds:1});
  k.house(-4,-16,30,18,6.6,cor,[['s',-8,5],['s',8,5],['e',2,4],['w',-3,4],['n',0,3]],{dh:3.8,floor:'concrete_floor_worn_001',sky:3});
  for(const x of [-14,-9,1,6])k.put('steel_frame_shelves_03',x,-21.5,0,{s:1.15});for(const x of [-12,4])k.put('steel_frame_shelves_03',x,-15,0,{s:1.15});
  k.crates(-3,-18);k.crates(8,-12);k.put('industrial_storage_cart',-6,-12,.3);k.put('hand_truck',-1,-23.8,.2);for(const [x,z] of [[-10,-16],[2,-16]]){k.put('caged_hanging_light',x,z,0,{y:4.9,col:0,cast:0});k.bulb(x,5,z,.8,.06,.12,0xffdca8,5);k.lamp(x,4.8,z,0xffd3a0,34,15,{glow:1.6})}
  k.box20(24,-30,0,0,{long:1});k.box20(24,-27.2,0,1,{long:1});k.box20(24,-30,0,4,{long:1,y:2.6});k.box20(34,-20,PI/2,2);k.box20(34,-20,PI/2,3,{y:2.6});k.box20(22,-14,PI/2,5);
  k.box20(-32,-30,0,2,{long:1});k.box20(-35,-22,PI/2,0);k.box20(-28,-4,PI/2,1,{long:1});k.box20(-31,-4,PI/2,4,{long:1});k.box20(-28,-4,PI/2,6,{y:2.6,long:1});
  k.box20(-20,14,0,3);k.box20(-12,14,0,0);k.box20(-12,14,0,7,{y:2.6});k.box20(16,8,PI/2,1,{long:1});k.box20(19,8,PI/2,5);k.box20(30,22,0,0,{long:1});k.box20(30,25,0,2,{long:1});k.box20(30,22,0,4,{y:2.6});
  k.box20(-30,30,PI/2,4,{long:1});k.box20(-6,32,0,1,{long:1});
  k.nest(33,3,-1);
  for(const [x,z,r] of [[6,-2,.1],[-18,24,1.5],[38,34,1.65],[8,24,-.2]])k.put('covered_car',x,z,r);
  for(const [x,z,r,n] of [[-4,4,0,4],[4,14,PI/2,3],[-20,3,PI/2,3],[24,14,0,3],[14,32,0,4],[-22,-16+22,0,2],[14,-24,PI/2,3]])k.line('concrete_road_barrier_02',x,z,r,n,{flip:1});
  for(const [x,z] of [[10,2],[-10,8],[24,2],[-34,12],[0,20],[20,20],[-16,36],[36,-32],[-38,-12],[16,-32],[36,14]])k.crates(x,z);
  for(const [x,z] of [[-24,18],[12,18],[28,-8],[-34,22]]){k.put('old_military_crate',x,z,k.r(0,.2));k.put('cement_bag',x+1.3,z+.3,.4)}for(const [x,z] of [[2,8],[-26,10],[26,30]])for(let i=0;i<3;i++)k.put('old_tyre',x,z,i,{flat:1,y:i*.21,col:i===2?1:0});
  k.put('old_military_compressor',11,-6.6,1.2,{s:.9});k.put('propane_tank',-20.4,-8,0);k.put('utility_box_01',42,-10,-PI/2);
  for(let i=0;i<9;i++)k.paint(-36+i*9,6.4,4,.16,0xd8c060,.5);for(let i=0;i<5;i++)k.paint(36+0*i,-10+i*5,5,.14,0xd8d4c4,.45);
  k.bar=[[13,12],[-24,-10],[4,-5],[27,-23],[-14,18],[22,32],[-36,34]];
 },
 k=>{ // 2 harbour: container canyons, open quay to the south
  const R=[[ -36,0],[-23.5,0],[-11,0],[1.5,0],[14,0],[26.5,0],[39,0]];R.forEach(([x],i)=>{for(let y=0;y<3;y++)k.box20(x,-AR+1,0,i*3+y*5,{long:1,y:y*2.6})});
  for(const s of [-1,1])for(let i=0;i<6;i++)for(let y=0;y<(i<5?3:1);y++)k.box20(s*(AR-1),-34+i*12.4,PI/2,i*5+y*3+s+1,{long:1,y:y*2.6});k.ob(-AR-.5,0,1,90,14);k.ob(AR+.5,0,1,90,14);k.ob(0,-AR-.5,90,1,14);
  const cw=mat('concrete_wall_008',{t:3,c:0xb8b4ac});k.box(0,AR+.2,92,1.6,.32,cw);k.ob(0,AR+.6,92,.6,30,0,0);k.box(0,AR+1.2,92,.4,3,cw,{y:-2.9,col:0});for(let i=0;i<9;i++){k.box(-40+i*10,AR,.55,.55,.5,steel,{y:.3,col:0});k.box(-40+i*10,AR,.8,.7,.16,steel,{y:.75,col:0})}
  const w=new THREE.Mesh(new THREE.PlaneGeometry(700,320).rotateX(-PI/2),new THREE.MeshStandardMaterial({color:0x14222a,roughness:.16,metalness:.1,normalMap:T.asphalt_n||null}));w.position.set(0,-1.6,AR+161);k.group.add(w);k.water=w;
  const C=[[-28,-26,0,1],[-28,-23.4,0,1],[-12,-28,PI/2,1],[2,-24,0,1],[2,-21.4,0,0],[18,-28,PI/2,1],[30,-24,0,1],[30,-13,PI/2,1],[-34,-8,PI/2,1],[-20,-12,0,1],[-8,-9,PI/2,1],[10,-10,0,1],[20,-3,PI/2,1],[-20,2,0,1],[-34,12,0,1],[-14,14,PI/2,1],[0,5,0,1],[10,14,PI/2,1],[27,10,0,1],[34,24,PI/2,1],[20,26,0,1],[-26,25,0,1],[0,28,0,1]];
  C.forEach(([x,z,r,l],i)=>{if(z===5)return;k.box20(x,z,r,i*3,{long:l});if(i%3!==1)k.box20(x+(r?0:(i%2?1:-1)*(l&&i%4===0?3:0)),z,r,i*5+2,{long:l&&i%4!==0,y:2.6});if(i%5===0)k.box20(x,z,r,i+3,{long:0,y:5.2})});
  k.nest(-34,33,1);k.nest(34,-34,-1);
  // gantry crane over the lanes
  const yl=mat('blue_metal_plate',{t:3,c:0xffb060}),Y=13;for(const x of [-18,14])for(const z of [18,36]){k.box(x,z,.8,.8,Y,yl);k.box(x,z,1.6,1.4,.7,steel)}for(const z of [18,36])k.box(-2,z,42,.9,1.2,yl,{y:Y,col:0});for(const x of [-18,14])k.box(x,27,.7,18,.8,yl,{y:Y-1,col:0});k.box(3,27,3,19,1,yl,{y:Y+1.2,col:0});k.box(3,27,2.4,3,2,steel,{y:Y-1,col:0});for(const s of [-.8,.8])k.box(3+s,27,.05,.05,4.2,steel,{y:Y-5,col:0});k.box20(3,27,0,3,{y:6.2});k.obs.pop();
  for(const [x,z,r,n] of [[-20,-18,0,3],[24,-18,PI/2,2],[-4,-2,0,3],[4,20,PI/2,2],[-8,34,0,4],[28,34,0,4],[-28,6,PI/2,2],[16,4,0,2]])k.line('concrete_road_barrier_02',x,z,r,n,{flip:1});
  for(const [x,z] of [[-5,-17],[14,-18],[26,3],[-27,18],[6,34],[-18,33],[36,4],[-4,20],[-38,-22]])k.crates(x,z);
  for(const [x,z] of [[-12,4],[20,18],[-30,-15],[8,-30]]){k.put('industrial_pastic_container',x,z,.1,{s:1.4});k.put('plastic_crate_02',x+1,z+.2,.5,{s:1.4})}k.put('covered_car',24,33,1.4);k.put('portable_generator',-22,36,.3,{s:1.2});
  for(const [x,z] of [[-24,38],[8,40],[36,38]]){k.put('street_lamp_02',x,z,PI,{col:0});k.ob(x,z,.3,.3,5)}
  for(let i=0;i<30;i++)k.paint(-42+i*3,AR-1.6,1.6,.5,0xd8b030,.55,.6);
  k.bar=[[-2,-14],[22,8],[-24,14],[12,24],[-36,-2],[36,14],[-10,-20]];
 },
 k=>{ // 3 night facility: bunkers, floodlit yards
  const cw=mat('concrete_wall_008',{t:3.4,c:0xb4b8c0}),pw=mat('precast_concrete_wall',{t:3,c:0xaeb4bc}),gm=mat('green_metal_rust',{t:3,c:0xb0b8b0});
  for(const [x,z,r] of [[0,-AR,0],[0,AR,0],[-AR,0,1],[AR,0,1]]){r?k.box(x,z,.6,89,5.4,pw):k.box(x,z,89,.6,5.4,pw);r?k.box(x,z,.9,89,.25,cw,{y:5.4,col:0}):k.box(x,z,89,.9,.25,cw,{y:5.4,col:0});k.ob(x,z,r?.6:89,r?89:.6,20,0,0);
   for(let i=-40;i<=40;i+=8)r?k.box(x-Math.sign(x)*.45,i,.4,.7,5.6,cw):k.box(i,z-Math.sign(z)*.45,.7,.4,5.6,cw)}
  k.house(0,-24,26,14,4.6,cw,[['s',-7,3.4],['s',7,3.4],['w',0,3],['e',0,3]],{floor:'garage_floor',roof:gm});k.house(-27,10,14,18,4.6,cw,[['e',-4,3.4],['e',5,3],['n',0,3],['s',2,3]],{floor:'garage_floor',roof:gm});k.house(27,16,16,14,4.6,cw,[['w',0,3.4],['n',3,3],['s',-3,3]],{floor:'garage_floor',roof:gm});
  for(const [x,z] of [[-6,-24],[7,-24],[-27,10],[27,16]]){k.put('caged_hanging_light',x,z,0,{y:3.55,col:0,cast:0});k.bulb(x,3.65,z,.8,.06,.12,0xd8ecff,6)}
  k.lamp(0,3.6,-24,0xcfe4ff,60,18,{glow:0});k.lamp(-27,3.6,10,0xffd8a0,45,15,{glow:0});k.lamp(27,3.6,16,0xffd8a0,45,15,{glow:0});
  for(const x of [-10,-3,3,10])k.put('steel_frame_shelves_03',x,-29.8,0,{s:1});k.put('power_box_01',12.4,-28,-PI/2);k.crates(-3,-21);k.crates(-29,14);k.crates(30,19);k.put('old_military_crate',-24,4,.2);k.put('old_military_crate',22,12,1.5);
  // the plant beyond the wall: brick blocks with lit windows, stacks and a gantry, so the yard sits inside something
  for(const [x,z,r,n,h] of [[-20,-AR-6,0,12,3],[22,-AR-9,0,11,4],[AR+7,-14,-PI/2,12,3],[AR+10,24,-PI/2,9,4],[14,AR+7,PI,14,3],[-24,AR+10,PI,9,4],[-AR-7,18,PI/2,12,4],[-AR-9,-20,PI/2,10,3]])k.facade('modular_factory_facade',x,z,r,n,h>3?[...brick,brick[1]]:brick,{top:'crown_standard_standard_01',lit:.28,c:0xa89a90});
  for(const [x,z,h] of [[-34,-58,24],[-28,-58,19],[60,-30,26],[58,38,21],[-60,30,23]]){k.add(new THREE.CylinderGeometry(1.1,1.7,h,20).toNonIndexed().translate(x,h/2,z),pw);k.bulb(x,h+.1,z,.5,.3,.5,0xff2a1a,5);k.glow(x,h+.4,z,0xff3a24,3)}
  // yard markings: lanes, bays and hazard edges
  for(let i=0;i<9;i++)k.paint(-32+i*8,-13.4,4.2,.16,0xd8b440,.7);for(let i=0;i<8;i++)k.paint(12,-2+i*5.2,.16,3,0xd8b440,.7);for(let i=0;i<6;i++)k.paint(-20+i*3.2,38,.14,5,0xd8d8d0,.6);
  for(const z of [-16.4,-15.9])k.paint(0,z,24,.18,0xd8b440,.75);for(const x of [-19.2,-18.7])k.paint(x,10,.18,17,0xd8b440,.75);
  for(const [x,z,r] of [[22,-28,.2],[-26,-24,.1],[38,-2,1.5]])k.put('industrial_pastic_container',x,z,r);for(const [x,z] of [[13.8,-20],[13.8,-18.8],[-19.4,2.4]])k.put('propane_tank',x,z,0);
  for(const [x,z,r] of [[-12,-16.6,0],[-5,-16.6,0],[19.6,8.7,PI]])k.put('exterior_aircon_unit',x,z,r,{y:3,col:0});k.put('industrial_storage_cart',-14,-20.5,1.4);k.put('industrial_storage_cart',20,30,.4);
  // pipe run and tanks
  for(let i=0;i<9;i++){k.box(-12+i*3.2,2.4,.16,.16,3.4,steel,{col:i%2?0:1});k.box(-12+i*3.2,2.4,.16,1.9,.14,steel,{y:3.4,col:0})}for(const [z,r] of [[1.9,.24],[2.5,.16],[2.9,.1]]){const g=new THREE.CylinderGeometry(r,r,28,18).rotateZ(PI/2).translate(.5,3.55+r,z);k.add(g,gm)}
  for(const [x,z] of [[14,34],[19.5,34]]){const g=new THREE.CylinderGeometry(2.3,2.3,6,36).translate(x,3.3,z);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*5,u.getY(i)*2);k.add(g,gm);k.add(new THREE.SphereGeometry(2.3,32,8,0,PI*2,0,PI/2).scale(1,.35,1).translate(x,6.3,z),gm);k.box(x,z,4.2,4.2,.3,cw,{col:0});k.ob(x,z,4,4,6.4)}
  k.nest(-34,-33,1);k.nest(35,-8,-1);
  k.box20(14,-8,0,2,{long:1});k.box20(-14,-8,PI/2,4);k.box20(-36,-14,PI/2,2,{long:1});k.box20(8,14,PI/2,7);k.box20(-8,28,0,2,{long:1});k.box20(-8,28,0,4,{y:2.6});k.box20(34,32,0,1);k.box20(33,-26,PI/2,2,{long:1});
  for(const [x,z,r,n] of [[0,9,0,4],[-14,18,PI/2,3],[14,24,0,3],[-22,-14,0,3],[22,-2,PI/2,3],[-26,30,0,4],[2,-12,0,3],[0,20,PI/2,3],[24,-16,0,3]])k.line('concrete_road_barrier_02',x,z,r,n,{flip:1});
  for(const [x,z] of [[-20,-26],[20,-30],[-38,30],[4,36],[38,6],[-4,14],[17,4],[-38,2]])k.crates(x,z);for(const [x,z] of [[-18,-2],[26,-20],[-16,36],[12,20]]){k.put('wooden_military_crate',x,z,k.r(0,.3));k.put('ammo_box',x+.9,z+.4,.5,{col:0})}
  k.put('covered_car',26,2,.2);k.put('covered_car',-28,24.8,1.6);k.put('portable_generator',3,4.6,.3,{s:1.2});k.put('old_military_compressor',-18,8,.8,{s:.9});
  for(const [x,z,r,C] of [[-16,-14,.8,0xffa04a],[16,10,-2.4,0xffa04a],[-12,24,2.6,0xcfe2ff],[30,-14,-1,0xffa04a]]){const S=5.4;k.box(x,z,.12,.12,S,steel);for(const s of [-.35,.35]){k.box(x+s*Math.cos(r),z-s*Math.sin(r),.5,.24,.42,steel,{y:S,ry:r,rx:.4,col:0});}k.bulb(x+Math.sin(r)*.14,S+.2,z+Math.cos(r)*.14,.9*Math.abs(Math.cos(r))+.1,.26,.9*Math.abs(Math.sin(r))+.1,C,7);k.lamp(x+Math.sin(r)*1.2,S,z+Math.cos(r)*1.2,C,170,32,{glow:2,fl:x===30});k.haze(x+Math.sin(r)*1.4,S,z+Math.cos(r)*1.4,3.6,C,.24)}
  k.term=k.pick([[36,-34],[-34,36],[36,38]]);k.bar=[[10,2],[-10,-16],[20,24],[-22,34],[34,-18],[-34,-4],[4,28]];
 },
 k=>{ // 4 skyline rooftop
  const cw=mat('concrete_wall_008',{t:3.2,c:0x9c9cac}),bw=mat('brick_wall_006',{t:2.6,c:0xa89aa4}),mt=mat('metal_plate',{t:1.6,c:0xa8acb8}),ir=mat('corrugated_iron_02',{t:2.4,ds:1});
  for(const [x,z,r] of [[0,-AR,0],[0,AR,0],[-AR,0,1],[AR,0,1]]){r?k.box(x,z,.5,89,1.15,cw):k.box(x,z,89,.5,1.15,cw);r?k.box(x,z,.7,89.4,.12,steel,{y:1.15,col:0}):k.box(x,z,89.4,.7,.12,steel,{y:1.15,col:0});k.ob(x+Math.sign(x)*.5,z+Math.sign(z)*.5,r?.6:90,r?90:.6,30,0,0)}
  k.house(14,-20,14,10,3.6,bw,[['s',0,2.2],['w',1,2.2]],{dh:2.5,roof:cw,floor:0});k.house(-24,20,10,12,3.6,bw,[['e',2,2.2],['n',0,2.2]],{dh:2.5,roof:cw});
  k.lamp(14,3,-20,0xffc070,26,12,{glow:0});k.lamp(-24,3,20,0xffc070,26,12,{glow:0});for(const [x,z] of [[14,-14.7],[-18.7,24]]){k.bulb(x,2.95,z,.34,.14,.2,0xffd090,6);k.glow(x,2.9,z+.2,0xffb060,2.4)}
  // plant decks, ducts, tanks
  const dk=(x,z,w,d,h)=>{k.box(x,z,w,d,h,cw);k.box(x,z,w+.14,d+.14,.08,mt,{y:h-.02,col:0})};dk(22,12,12,8,.9);dk(-6,24,10,6,.9);dk(-34,-2,8,14,.9);
  for(const [x,z,y] of [[19,10,.9],[19,13.6,.9],[24,10,.9],[24,13.6,.9],[-9,24,.9],[-4,24,.9],[-34,2,.9],[-34,-2,.9],[-34,-6,.9],[2,-34,0],[8,-34,0],[34,-12,0],[34,-7,0]]){const h=1.35;k.box(x,z,2.6,1.7,h,ir,{y});k.box(x,z,2.7,1.8,.07,steel,{y:y+h,col:0});for(const s of [-.65,.65]){k.add(new THREE.CylinderGeometry(.5,.5,.16,24,1,true).translate(x+s,y+h+.1,z),steel);for(let q=0;q<3;q++)k.box(x+s,z,.96,.1,.03,steel,{y:y+h+.08,ry:q*1.05,col:0})}k.put('exterior_aircon_unit',x,z+1.02,0,{node:'exterior_aircon_unit',y:y+.2,col:0})}
  for(let i=0;i<8;i++)k.put('modular_airduct_rectangular_01',-12+i*1.98,-6,PI/2,{node:'tripple_01',y:.35,s:1.1});
  for(const [x,z] of [[-30,-30],[32,28]]){for(const [a,b] of [[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]])k.box(x+a,z+b,.18,.18,3.2,steel);k.box(x,z,3.6,3.6,.18,steel,{y:3.2,col:'ray'});const g=new THREE.CylinderGeometry(1.9,1.9,3.4,28).translate(x,5.1,z),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*5,u.getY(i)*1.4);k.add(g,T.weathered_planks?mat('weathered_planks'):ir);k.add(new THREE.ConeGeometry(2.1,1,28).translate(x,7.3,z),steel);k.ob(x,z,3.6,3.6,7,3.2,'ray')}
  k.nest(34,-34,-1);k.nest(-34,34,1);
  for(const [x,z,r,n] of [[0,8,0,3],[-20,4,PI/2,3],[10,28,0,3],[24,-2,0,3],[-6,-22,PI/2,3],[-26,-14,0,3],[6,-10,PI/2,2]])k.line('concrete_road_barrier_02',x,z,r,n,{flip:1});
  for(const [x,z] of [[4,16],[-14,12],[26,-28],[-38,14],[14,36],[-14,34],[38,8],[8,2],[-28,-22]])k.crates(x,z);
  for(const [x,z,r] of [[-24,-8,.6],[20,22,-2.2]]){k.box(x,z,.12,.12,4.2,steel);k.bulb(x,4.3,z,.7,.24,.2,0xe8f2ff,7);k.lamp(x,4.2,z+.4,0xcfe0ff,95,26,{glow:4})}k.lamp(-16,1.2,-18,0xff5a3a,30,18,{glow:0});
  k.heli=[-16,-18];k.bar=[[18,2],[-10,-32],[30,18],[-30,8],[2,30]];
 },
 k=>{ // 5 neon arena: a closed-off city block at night
  const g0=i=>i%6===2?AP.door:i%6===5?AP.sd:k.pick(AP.w1),TI=[0xffffff,0xb8b4b0,0xd8c0a0,0x9aa0a8,0xc8a898,0xe0dcd0];
  for(const [x,z,r] of [[0,-AR,0],[AR,0,-PI/2],[0,AR,PI],[-AR,0,PI/2]])for(let i=0;i<5;i++){const o=(i-2)*18,n=k.pick([3,4,5,6]);k.facade('modular_urban_apartments_facade',x+Math.cos(r)*o,z-Math.sin(r)*o,r,6,[g0,...Array(n-2).fill(AP.w2),AP.w3],{top:'crown_standard_standard_01',lit:.3,c:k.pick(TI)})}
  const pv=mat('concrete_pavement',{t:3,c:0x9c9c9e}),bw=mat('brick_wall_006',{t:2.6,c:0x8c8280}),wt=mat('long_white_tiles',{t:2,c:0xa8aaa8}),sh=mat('painted_metal_shutter',{t:2.4,c:0x9098a0});
  for(const [x,z,w,d] of [[0,-41.5,88,5],[0,41.5,88,5],[-41.5,0,5,78],[41.5,0,5,78]])k.box(x,z,w,d,.14,pv);for(const a of [-21,21])for(const b of [-21,21])k.box(a,b,22,22,.14,pv);
  // four tenements make a crossroads; two have a gutted shop on the ground floor to fight through
  k.block(21,-21,18,5,0xc8c0b8);k.block(-21,21,18,4,0xd8b8a0);
  k.house(-21,-21,18,18,4.2,bw,[['s',-4,3],['e',1,3],['n',4,2.4]],{roof:pv});k.block(-21,-21,18,4,0xb0aca8,{y:4.4});k.house(21,21,18,18,4.2,wt,[['n',3,3],['w',-1,3],['s',-4,2.4]],{roof:pv});k.block(21,21,18,5,0xe0d0b8,{y:4.4});
  k.lamp(-21,3.4,-21,0xffc890,130,20,{glow:0});k.lamp(21,3.4,21,0xe4f4ea,110,20,{glow:0});for(const [x,z,c] of [[-21,-21,0xffd8a8],[21,21,0xe8fff0]]){k.bulb(x-3,3.9,z,2.2,.06,.1,c,4);k.bulb(x+3,3.9,z,2.2,.06,.1,c,4)}
  for(const [x,z,w,d] of [[-24,-18,3,.8],[-15,-22,.8,4],[17,22,4,.8],[25,18,.8,3]])k.box(x,z,w,d,1.1,steel);for(const [x,z] of [[-27,-27],[27,26]])k.crates(x,z);
  for(const [x,z,r] of [[-26,-11.9,0],[-11.9,-26,PI/2],[26,11.9,PI],[11.9,26,-PI/2]]){const c=Math.abs(Math.cos(r))>.5;k.box(x,z,c?3:.08,c?.08:3,3,sh,{col:0})}
  k.box20(0,-31,PI/2,6);k.box20(2,33,0,5);k.box20(36,0,PI/2,1,{long:1});
  k.nest(38,-37,-1);k.nest(-38,37,1);k.nest(-37,-4,1);
  for(const [x,z,r] of [[-12,-AR+.9,0],[24,-AR+.9,0],[12,AR-.9,PI],[-24,AR-.9,PI],[21,-11.1,0],[-21,11.1,PI],[11.1,-21,-PI/2],[-11.1,21,PI/2]])for(const y of [3.2,6.2,9.2])k.put('modular_fire_escape',x,z,r,{node:['platform_middle','railing_middle'],y,col:0,cast:0});
  for(const [x,z] of [[-10.6,-10.6],[10.6,10.6],[-AR+6,-22],[AR-6,22],[-12,-38],[12,38],[10.6,-28],[-10.6,28]]){const q=parts('street_lamp_01').s;k.put('street_lamp_01',x,z,Math.atan2(-x,-z),{col:0,s:6/q.y});k.ob(x,z,.3,.3,6);Math.abs(z)===28?k.glow(x*.97,5.4,z*.97,0xffa858,1.4):k.lamp(x*.97,5.4,z*.97,0xffa858,140,28,{glow:1.4,fl:x===12});k.haze(x,5.3,z,3.4,0xffa858)}
  for(const [x,z,r] of [[-8.5,-20,.04],[8.6,14,-.05],[33.5,-22,0],[-33.5,24,.05],[-8.4,27,.03],[24,-8.6,1.55],[-24,8.5,1.6],[8.5,-36,1.57]])k.put('covered_car',x,z,r);
  for(const [x,z,r,n] of [[0,-6,0,3],[-7,3,PI/2,3],[7,-1,PI/2,2],[3,17,0,3],[-25,3,0,3],[25,2,0,3],[-3,-20,0,2],[14,36,PI/2,2]])k.line('concrete_road_barrier_02',x,z,r,n,{flip:1});
  for(const [x,z] of [[3,5],[-16,-5],[17,6],[-7,13],[34,12],[-36,-28],[24,35],[6,-25]])k.crates(x,z);
  for(const [x,z] of [[-39,-14],[39,-24],[-26,-40.5],[18,40.5],[30,40],[13,-31],[-13,31]]){k.put('metal_trash_can',x,z,k.r(0,6),{y:.14});k.put('trashbag',x+.8,z+.2,k.r(0,6),{y:.14,col:0});k.put('trashbag',x-.7,z+.1,k.r(0,6),{y:.14,col:0});k.put('cardboard_box_01',x+1.5,z,.6,{y:.14,col:0})}
  for(let i=0;i<10;i++){k.paint(-36+i*8,0,3.4,.16,0xe0c860,.6);k.paint(0,-36+i*8,.16,3.4,0xe0c860,.6)}for(let i=0;i<9;i++)for(const q of [-1,1]){k.paint(q*13,-6+i*1.5,3,.6,0xe0e0dc,.6);k.paint(-6+i*1.5,q*13,.6,3,0xe0e0dc,.6)}
  k.bar=[[4,-14],[-5,24],[30,-3],[-33,-12],[4,22],[-4,36]];
 }
];
let disposeL=[];
export function buildMap(n,c){ // c: {group,obs,obsMeshes,nests,rnd,addLight,glowTex,wearTex}
  for(const d of disposeL)d.dispose();disposeL=[];
  const L=LOOK[(n-1)%5],k=new Kit(c,(n-1)%5+1);
  const pl=(size,y,[name,t,tint,wet])=>{const m=ground(name,t,tint,wet||0),g=new THREE.Mesh(new THREE.PlaneGeometry(size,size).rotateX(-PI/2),m),u=g.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*size/t,u.getY(i)*size/t);g.position.y=y;g.receiveShadow=true;c.group.add(g);disposeL.push(m);return g};
  MR.on=L.wet>0;MR.hide.length=0;MR.hide.push(pl(AR*2+1.6,0,L.floor));if(L.out){const o=pl(660,-.06,L.out);MR.hide.push(o);if((n-1)%5===1)o.position.z=-330+AR+.6}
  MAPS[(n-1)%5](k);k.finish();disposeL.push(k.cm,k.lit);return k;
}
