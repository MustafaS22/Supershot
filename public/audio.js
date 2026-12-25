import {url,progress} from './assets.js';
// Recorded one-shots (CC0). WAV so nothing is added in front of the attack.
const GUNS=['m9','de50','vx9','pdw57','ar76','ka47','mg60','m870','sg12','dmr14','kr50'];
const NAMES=[...GUNS,'boom','explo','magout','magin','bolt','boltf','dry','shell','draw','step1','step2','step3','hitm1','hitm2','hitw','body','land'];
const raw={},buf={},last={};
let ctx=null,out=null;
export function loadAudio(){return Promise.all(NAMES.map(async n=>{if(raw[n]||buf[n])return;try{const r=await fetch(url('snd/'+n+'.wav'));if(r.ok)raw[n]=await r.arrayBuffer()}catch(e){console.warn('sound',n,e)}}))}
export function attachAudio(ac,dest){ctx=ac;out=dest;for(const n of NAMES)decode(n)}
function decode(n){if(!ctx||buf[n]||!raw[n])return;const r=raw[n];delete raw[n];ctx.decodeAudioData(r).then(b=>{buf[n]=b}).catch(e=>console.warn('sound',n,e))}
// v volume, rate pitch, dist metres, lp low-pass Hz, voice: a new shot on the same voice fades the previous tail
export function playS(n,{v=1,rate=1,pan=0,dist=0,delay=0,lp=0,voice=null}={}){
  if(!ctx)return false;const b=buf[n];if(!b){decode(n);return false}
  const vol=v/(1+dist/16);if(vol<.008)return true;const t=ctx.currentTime+delay+dist/343,s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;
  let node=s;const cut=lp||(dist>6?Math.max(900,16000/(1+dist/9)):0);if(cut){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;node.connect(f);node=f}
  node.connect(g);let o=g;if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);o=p}o.connect(out);
  if(voice!=null){const q=last[voice];if(q&&t>q.t){q.g.gain.setValueAtTime(q.v,t);q.g.gain.exponentialRampToValueAtTime(.001,t+.16);try{q.s.stop(t+.2)}catch(e){}}last[voice]={g,s,t,v:vol}}
  s.start(t);return true;
}
