import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

// Shared loader and cache for every downloaded asset under ./assets.
const ROOT=new URL('./assets/',import.meta.url).href;
const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),tl=new THREE.TextureLoader();
const glbs={},texs={};
export const progress={done:0,total:0,cb:null};
const track=p=>{progress.total++;progress.cb&&progress.cb(progress);return p.finally(()=>{progress.done++;progress.cb&&progress.cb(progress)})};
const retry=async(f,n=2)=>{for(;;){try{return await f()}catch(e){if(n--<=0)throw e;await new Promise(r=>setTimeout(r,500))}}};
export const glb=path=>glbs[path]||(glbs[path]=track(retry(()=>gl.loadAsync(ROOT+path+'.glb'))).catch(e=>{delete glbs[path];throw e}));
export function tex(path,{srgb=false,repeat=true,flip=false,aniso=8}={}){
  const k=path+srgb+repeat+flip;if(texs[k])return texs[k];
  const p=track(retry(()=>tl.loadAsync(ROOT+path+'.webp'))).then(t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=flip;t.anisotropy=aniso;t.needsUpdate=true;return t});
  p.catch(()=>{delete texs[k]});return texs[k]=p;
}
export const url=p=>ROOT+p;
