import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {SAMPLE_BANK} from '../src/sample-bank.js';
import {SampleFX} from '../src/sample-fx.js';
import {SAMPLE_MIX} from '../src/sample-mix.js';
class Param {constructor(v=0){this.value=v;this.calls=[]}setTargetAtTime(v,t,d){this.value=v;this.calls.push(['target',v,t,d])}setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t])}linearRampToValueAtTime(v,t){this.value=v;this.calls.push(['ramp',v,t])}cancelScheduledValues(){}}
class N {constructor(){this.gain=new Param;this.frequency=new Param;this.Q=new Param;this.threshold=new Param;this.knee=new Param;this.ratio=new Param;this.attack=new Param;this.release=new Param;this.positionX=new Param;this.positionY=new Param;this.positionZ=new Param;this.playbackRate=new Param(1);this.started=false;this.ended=false;}connect(n){return n}disconnect(){this.disconnected=true}start(t){this.started=true;this.startAt=t}stop(t){this.stopAt=t}}
const all=Object.values(SAMPLE_BANK).flat(),known=new Map(all.map(x=>[x.file,x]));
// Every one-shot has its own measured playback calibration. The ambience
// retains its dedicated mood envelope instead of being normalized as a hit.
assert.equal(Object.keys(SAMPLE_MIX).length,all.length-1);
for(const v of all){
 if(v.file.endsWith('.wav'))continue;
 const profile=SAMPLE_MIX[v.file];assert(profile,v.file);
 const [trim,cut,f,dip]=profile;assert(trim>0&&trim<=.83&&cut>=850&&cut<=7500&&f>=1600&&f<=5500&&dip>=0&&dip<=7,v.file);
}
const requests=[];const originals=new Set(all.map(x=>x.source));
globalThis.fetch=async url=>{let file=String(url).split('/').at(-1);requests.push(file);return {ok:true,arrayBuffer:async()=>new TextEncoder().encode(file).buffer}};
const ctx={state:'running',currentTime:0,created:[],createGain(){return new N},createDynamicsCompressor(){return new N},createBiquadFilter(){return new N},createPanner(){return new N},createBufferSource(){let n=new N;this.created.push(n);return n},async decodeAudioData(buf){let file=new TextDecoder().decode(buf);return {duration:known.get(file).duration}}};
const bank=new SampleFX(ctx,new N);assert.equal(await bank.ready,all.length);assert.equal(bank.diagnostic().failures.length,0);assert.equal(originals.size,64);assert.equal(Object.keys(SAMPLE_BANK).length,30);assert.equal(new Set(requests).size,all.length);assert.equal(bank.diagnostic().ambience,true);
const drain=()=>{for(const v of [...bank.active])v.s.onended?.()};
const advance=x=>{ctx.currentTime+=x;for(const v of [...bank.active])if(v.end<=ctx.currentTime||v.s.stopAt<=ctx.currentTime)v.s.onended?.()};
for(const [k,list] of Object.entries(SAMPLE_BANK)){
 if(k==='drone')continue;let chosen=[];
 for(let i=0;i<list.length;i++){assert.equal(bank.play(k,{x:1,z:0,mine:true,emitter:'test'}),true);let v=[...bank.active].find(x=>x.k===k&&!x.stopping);assert(v);chosen.push(v.file);advance(20)}
 assert.equal(new Set(chosen).size,list.length,'every variant in '+k);
}
assert.equal(bank.play('screech'),false);
bank.setListener(0,0);bank.setOcclusion(()=>1);bank.play('step',{x:5,z:0,emitter:'crew',run:true});let v=[...bank.active].find(v=>v.k==='step');assert(v.pan);assert(v.filter.frequency.value<5000);assert.equal(v.pan.positionX.value,5);const n=bank.active.size;bank.play('step',{x:5,z:0,emitter:'crew'});assert.equal(bank.active.size,n,'debounce');drain();advance(2);
bank.play('door',{x:2,z:0,moving:'close',emitter:'5'});v=[...bank.active].find(v=>v.k==='door');assert(/heavy_close|airlock/.test(v.file));
assert(v.top<=3300&&v.filter.frequency.value<=3300&&v.eq.gain.value<=-7);
assert(v.end-v.start<=1.30&&v.release>=.1);
bank.setOcclusion(()=>0);bank.setListener(2,0);assert(v.filter.frequency.value<=3300,'listener movement must not remove anti-squeal filter');
const firstDoor=v;advance(.3);bank.play('door',{x:2,z:0,moving:'open',emitter:'5'});
assert(firstDoor.stopping,'same-emitter door reversal fades previous sound');
assert(firstDoor.g.gain.calls.at(-1)[0]==='ramp','smooth reversal envelope');
drain();advance(2);
bank.play('power',{kind:'surge'});v=[...bank.active].find(v=>v.k==='power');assert(v.file.includes('spark'));drain();advance(2);
bank.play('alarm',{alarm:true});advance(1);bank.play('stutter',{alarm:true});assert([...bank.active].find(v=>v.k==='alarm').stopping);drain();
bank.mood(.2,0,true,false);const calm=bank.ambienceTarget;bank.mood(1,1,true,false);assert(bank.ambienceTarget>calm);bank.mood(1,1,true,true);assert(bank.ambienceTarget<calm);bank.mood(0,0,false);assert.equal(bank.ambienceTarget,0);
bank.fireAt({x:4,z:0});let fire=[...bank.active].find(v=>v.k==='fire');assert(fire);bank.fireAt({x:4,z:0});assert.equal([...bank.active].filter(v=>v.k==='fire').length,1);bank.fireAt(null);assert(fire.stopping);drain();
for(let i=0;i<100;i++){ctx.currentTime+=.02;bank.play('gun',{x:1,z:1,emitter:'test'+i,mine:true})}
assert(bank.active.size<=48);assert([...bank.active].filter(v=>!v.stopping&&v.k==='gun').length<=6);
drain();advance(1);bank.setOcclusion(()=>0);
for(const k of ['boom','bang','bite','kill','launch','power','sting','winch'])bank.play(k,{mine:true,emitter:'crowd-'+k});
assert(bank.busLevel<.82,'crowded sound effects leave headroom');drain();assert.equal(bank.busLevel,.82,'headroom recovers after tails end');
bank.play('door',{mine:true,emitter:'hush-test'});
bank.hush();assert([...bank.active].every(v=>v.stopping));drain();assert.equal(bank.active.size,0);bank.close();assert(bank.closed);
const manifest=JSON.parse(await fs.readFile(new URL('../assets/audio/sfx/sample-manifest.json',import.meta.url)));assert.equal(manifest.sources.length,64);
for(const v of all){const p=new URL('../assets/audio/sfx/'+v.file,import.meta.url);assert((await fs.stat(p)).size>500);}
console.log('PASS: 64 source recordings / 30 banks / '+all.length+' decoded variants; all variants selected, 3D muffle, cadence, caps, alarm switching, fire, ambience, cleanup and asset paths.');
