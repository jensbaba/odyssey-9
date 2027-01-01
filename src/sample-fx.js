import { SAMPLE_BANK } from './sample-bank.js';
import { SAMPLE_MIX } from './sample-mix.js';

// Perception, timing and level are separate from the recorded source. All
// supplied alternatives use shuffle bags so a single recording cannot dominate.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const spatial = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && !p.mine;
const R = (a,b) => a + Math.random()*(b-a);
const CONFIG = {
  step: {gain:.25, min:.115, cap:7, range:15, rate:[.94,1.08]},
  door: {gain:.24, min:.24, cap:4, range:16, rate:[1.06,1.12]},
  vent: {gain:.27, min:1.9, cap:2, range:19, rate:[.95,1.04]},
  bang: {gain:.52, min:.32, cap:3, range:24, rate:[.95,1.04]},
  knock: {gain:.39, min:1.6, cap:2, range:19, rate:[.97,1.03]},
  fire: {gain:.30, min:.9, cap:2, range:18, rate:[.97,1.03]},
  power: {gain:.36, min:.75, cap:2, rate:[.97,1.03]},
  jingle: {gain:.18, min:.27, cap:4, range:18, rate:[.92,1.09]},
  bite: {gain:.42, min:.22, cap:3, range:15, rate:[.96,1.07]},
  stun: {gain:.33, min:.22, cap:3, range:18, rate:[.98,1.06]},
  kill: {gain:.42, min:.36, cap:2, range:25, rate:[.94,1.04]},
  gun: {gain:.14, min:.065, cap:6, range:42, rate:[.96,1.07]},
  winch: {gain:.28, min:.6, cap:2, range:20, rate:[.96,1.04]},
  bash: {gain:.31, min:.15, cap:3, range:13, rate:[.94,1.06]},
  heart: {gain:.23, min:.34, cap:1, rate:[.97,1.04]},
  hum: {gain:.13, min:.29, cap:1, rate:[.98,1.04]},
  decoy: {gain:.23, min:.33, cap:2, range:23, rate:[.99,1.01]},
  sting: {gain:.40, min:1.1, cap:1, rate:[.98,1.02]},
  click: {gain:.13, min:.065, cap:3, rate:[.98,1.04]},
  ok: {gain:.19, min:.14, cap:2, rate:[.99,1.01]},
  bad: {gain:.18, min:.15, cap:1, rate:[.99,1.01]},
  radio: {gain:.17, min:.14, cap:2, rate:[.97,1.04]},
  static: {gain:.21, min:.34, cap:2, rate:[.97,1.03]},
  shutter: {gain:.24, min:.17, cap:2, range:15, rate:[.97,1.03]},
  flash: {gain:.23, min:.27, cap:2, range:16, rate:[.98,1.02]},
  alarm: {gain:.20, min:1.1, cap:1, rate:[1,1]},
  stutter: {gain:.16, min:.65, cap:1, rate:[.98,1.02]},
  boom: {gain:.52, min:.8, cap:1, range:40, rate:[.97,1.03]},
  launch: {gain:.45, min:2.4, cap:1, rate:[1,1]}
};
const raw = new Map(), pendingRaw = new Map();
const loadBytes = file => {
  if (raw.has(file)) return Promise.resolve(raw.get(file));
  if (pendingRaw.has(file)) return pendingRaw.get(file);
  const p = fetch(new URL('../assets/audio/sfx/'+file,import.meta.url))
    .then(r=>{if(!r.ok)throw Error('SFX '+r.status); return r.arrayBuffer()})
    .then(b=>{raw.set(file,b);return b}).finally(()=>pendingRaw.delete(file));
  pendingRaw.set(file,p); return p;
};
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const poolKey = (k,p) => k+':'+(p?.emitter ?? (spatial(p)?Math.round(p.x/2)+','+Math.round(p.z/2):'local'));
const gainSet = (param,value,at,time=.04) => param.setTargetAtTime(value,at,time);
const cutoff = (p,context,top) => Math.min(context.cut,top,p.surface==='outside'?3800:19000);
// Use the scheduled envelope as a fallback for browsers without cancelAndHoldAtTime.
function holdVoice(v,t){
  const g=v.g.gain;
  if(typeof g.cancelAndHoldAtTime==='function'){try{g.cancelAndHoldAtTime(t);return;}catch{}}
  const elapsed=t-v.start, len=v.end-v.start;
  const fraction=elapsed<v.attack?clamp(elapsed/v.attack,0,1):clamp((len-elapsed)/v.release,0,1);
  g.cancelScheduledValues(t);g.setValueAtTime(.0001+(v.level-.0001)*fraction,t);
}
const posSet = (p,at) => {
  if(p.positionX){p.positionX.value=at.x;p.positionY.value=Number.isFinite(at.y)?at.y:1.2;p.positionZ.value=at.z;}
  else p.setPosition(at.x,Number.isFinite(at.y)?at.y:1.2,at.z);
};
function choose(list, state) {
  if (!list.length) return null;
  if (!state.bag.length || state.signature!==list.map(x=>x.file).join('|')) {
    state.signature=list.map(x=>x.file).join('|');state.bag=[...list];
    for(let i=state.bag.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[state.bag[i],state.bag[j]]=[state.bag[j],state.bag[i]]}
    if(state.bag.length>1&&state.bag.at(-1).file===state.last)[state.bag[0],state.bag[state.bag.length-1]]=[state.bag.at(-1),state.bag[0]];
  }
  const picked=state.bag.pop();state.last=picked.file;return picked;
}
// Keeping hot assets in a bounded decode queue avoids a simultaneous burst of
// decoders when a mobile browser first unlocks its AudioContext.
const PRIORITY=['click','step','door','drone','gun','radio','jingle','heart','ok','bad','alarm','stutter','static','flash','shutter'];
export class SampleFX {
  constructor(ctx,destination){
    this.ctx=ctx;this.closed=false;this.buffers=new Map();this.failed=new Set();this.states=new Map();this.active=new Set();this.last=new Map();this.listener={x:0,z:0};this.occlusion=null;this.ambient=null;this.fire=null;this.fireNext=0;this.ambienceTarget=0;this.ambienceFear=0;this.ambienceOn=false;this.loaded=0;
    this.bus=ctx.createGain();this.bus.gain.value=.82;this.busLevel=.82;
    this.limit=ctx.createDynamicsCompressor();this.limit.threshold.value=-16;this.limit.knee.value=9;this.limit.ratio.value=6;this.limit.attack.value=.003;this.limit.release.value=.20;this.bus.connect(this.limit).connect(destination);
    const order=[...new Set([...PRIORITY,...Object.keys(SAMPLE_BANK)])];
    // Load the first alternative of every important family, then the rest.
    const all=order.flatMap(k=>(SAMPLE_BANK[k]||[]).slice(0,1)).concat(order.flatMap(k=>(SAMPLE_BANK[k]||[]).slice(1)));
    this.ready=this.load(all);
  }
  async load(all){
    let cursor=0;const work=async()=>{while(!this.closed&&cursor<all.length){const v=all[cursor++];try{
       const bytes=await loadBytes(v.file);if(this.closed)return;
       const buf=await this.ctx.decodeAudioData(bytes.slice(0));if(this.closed)return;
       if(buf.duration<.01)throw Error('empty sound');
       this.buffers.set(v.file,buf);this.loaded++;
       if(v.file===SAMPLE_BANK.drone?.[0]?.file)this.ensureAmbience();
     }catch{this.failed.add(v.file)}}};
    await Promise.all(Array.from({length:4},work));return this.loaded;
  }
  setListener(x,z){
    this.listener={x,z};const t=this.ctx.currentTime;
    if(t-(this.lastAcoustics??-1)<.12)return;this.lastAcoustics=t;
    for(const v of this.active)if(v.at&&!v.stopping&&v.end-v.start>.5){
      const a=this.acoustic(v.at,v.cfg),cut=cutoff(v.at,a,v.top);
      if(Math.abs(cut-v.lastCut)>50){v.lastCut=cut;gainSet(v.filter.frequency,cut,t,.08)}
      if(Math.abs(a.gain-v.lastGain)>.02){v.lastGain=a.gain;gainSet(v.atten.gain,a.gain,t,.08)}
    }
    this.settleMix();
  }
  setOcclusion(fn){this.occlusion=fn}
  // Leave headroom for several nearby sounds without making every quiet action
  // compete with an alarm or impact. Slow recovery avoids audible gain pumping.
  settleMix(){
    const load=[...this.active].filter(v=>!v.stopping).reduce((n,v)=>n+Math.min(1.4,v.level*v.lastGain/.16),0);
    const target=.82/Math.sqrt(1+.22*Math.max(0,load-2));
    if(Math.abs(target-this.busLevel)>.008||(target===.82&&this.busLevel!==target)){gainSet(this.bus.gain,target,this.ctx.currentTime,target<this.busLevel?.045:.28);this.busLevel=target;}
  }
  list(k,p){
    let list=(SAMPLE_BANK[k]||[]).filter(v=>this.buffers.has(v.file));
    if(k==='door'&&p?.moving){const subset=list.filter(v=>p.moving==='close'?v.file.includes('heavy_close')||v.file.includes('airlock'):!v.file.includes('heavy_close'));if(subset.length)list=subset}
    if(k==='power'&&p?.kind==='surge'){const subset=list.filter(v=>v.file.includes('spark'));if(subset.length)list=subset}
    if(k==='power'&&p?.kind==='outage'){const subset=list.filter(v=>!v.file.includes('spark'));if(subset.length)list=subset}
    return list;
  }
  pick(k,p){const key=k+':'+(p?.moving||p?.kind||'any'),state=this.states.get(key)||{bag:[],last:null,signature:''};this.states.set(key,state);return choose(this.list(k,p),state)}
  acoustic(p,cfg){
    if(!spatial(p))return {gain:1,cut:18000};
    const d=distance(this.listener,p),far=clamp((d-2)/(cfg.range||18),0,1);
    let muted=0;try{muted=clamp(Number(this.occlusion?.(this.listener,p))||0,0,1)}catch{}
    const gain=(1-.48*far)*(1-.55*muted),cut=clamp(17000*Math.pow(.21,far)*Math.pow(.15,muted),420,18000);
    return {gain,cut};
  }
  play(k,p={}){
    p=p||{};
    if(this.closed||this.ctx.state!=='running'||!SAMPLE_BANK[k]||k==='drone')return false;
    const cfg=CONFIG[k];if(!cfg)return true;
    const t=this.ctx.currentTime;
    if(spatial(p)&&distance(this.listener,p)>(cfg.range||22)+4)return true;
    const bucket=poolKey(k,p),prev=this.last.get(bucket)??-Infinity;
    if(t-prev<cfg.min)return true;
    const v=this.pick(k,p);
    // A missing/unready candidate never accidentally launches the old effect at
    // the same time. A permanent failure may use the historic fallback.
    if(!v)return !SAMPLE_BANK[k].every(x=>this.failed.has(x.file));
    this.last.set(bucket,t);
    if(this.last.size>500)for(const [id,n] of this.last)if(t-n>8)this.last.delete(id);
    if(p.alarm)for(const v of this.active)if(v.alarm&&v.k!==k)this.stopVoice(v,.15);
    const siblings=[...this.active].filter(x=>x.k===k&&!x.stopping);
    const own=siblings.filter(x=>x.bucket===bucket);
    if((k==='door'||k==='alarm'||k==='stutter'||k==='heart')&&own.length)for(const old of own)this.stopVoice(old,k==='door'?.13:.10);
    if(siblings.length>=cfg.cap)this.stopVoice(siblings[0],.025);
    const current=[...this.active].filter(x=>!x.stopping);if(current.length>=30){const oldest=current.find(x=>x.k==='step')||current[0];if(oldest)this.stopVoice(oldest,.025)}if(this.active.size>=48)return true;
    const context=this.acoustic(p,cfg),s=this.ctx.createBufferSource(),g=this.ctx.createGain(),atten=this.ctx.createGain(),filter=this.ctx.createBiquadFilter(),pan=spatial(p)?this.ctx.createPanner():null;
    const [trim,top,freq,dip]=SAMPLE_MIX[v.file]||[.7,6000,2800,4],eq=dip?this.ctx.createBiquadFilter():null;
    s.buffer=this.buffers.get(v.file);let rate=R(...cfg.rate);
    if(k==='step')rate*=p.run?1.08:p.crouch?.88:1;
    if(k==='heart')rate*=1+(p.fear||0)*.10;
    s.playbackRate.value=clamp(rate,.8,1.25);
    let level=cfg.gain*trim*R(.94,1.06);atten.gain.value=context.gain;
    if(k==='step')level*=p.run?1.16:p.crouch?.35:1;
    if(k==='step'&&p.surface==='outside')level*=.65;
    if(k==='heart')level*=.65+clamp(p.fear||0,0,1)*.5;
    if(k==='hum')level*=.40+clamp(p.n||0,0,1)*.95;
    if(k==='fire')level*=p.soft?.65:1;
    if(k==='gun')level*=p.mine?.65:.85;
    if(k==='radio'&&p.distant)level*=.8;
    filter.type='lowpass';filter.frequency.value=cutoff(p,context,top);filter.Q.value=-3;
    if(eq){eq.type='peaking';eq.frequency.value=freq;eq.Q.value=.9;eq.gain.value=-dip;s.connect(filter).connect(eq).connect(g);}
    else s.connect(filter).connect(g);
    g.connect(atten);
    if(pan){pan.panningModel='equalpower';pan.distanceModel='inverse';pan.refDistance=k==='boom'||k==='gun'?4:2.6;pan.rolloffFactor=1.1;pan.maxDistance=cfg.range||22;posSet(pan,p);atten.connect(pan).connect(this.bus)}else atten.connect(this.bus);
    // The long opening sample has an idle lead-in; heavy closing can
    // release early instead of grinding for nearly two seconds after motion.
    const offset=k==='door'&&v.file.includes('sci_fi_open')?.42:0;
    const maxLen=k==='door'?(v.file.includes('heavy_close')?1.25:1.30):Infinity;
    const len=Math.min((s.buffer.duration-offset)/s.playbackRate.value,maxLen);
    const attack=Math.min(k==='door'?.035:k==='alarm'||k==='stutter'?.045:.014,len*.18);
    const release=Math.min(k==='door'?.22:k==='alarm'||k==='stutter'||k==='fire'?.16:.09,len*.26);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.0001,level),t+attack);g.gain.setValueAtTime(Math.max(.0001,level),Math.max(t+attack,t+len-release));g.gain.linearRampToValueAtTime(.0001,t+len);
    const entry={k,bucket,s,g,atten,filter,eq,pan,at:spatial(p)?{...p}:null,cfg,top,level,attack,release,lastCut:filter.frequency.value,lastGain:context.gain,start:t,end:t+len,stopping:false,file:v.file,alarm:!!p.alarm};
    this.active.add(entry);this.settleMix();
    s.onended=()=>{this.active.delete(entry);for(const n of [s,filter,eq,g,atten,pan])try{n?.disconnect()}catch{}this.settleMix();};
    try{s.start(t,offset,len*s.playbackRate.value)}catch{s.onended();}
    return true;
  }
  stopVoice(v,fade=.06){
    if(!v||v.stopping)return;v.stopping=true;
    const t=this.ctx.currentTime;try{holdVoice(v,t);v.g.gain.linearRampToValueAtTime(.0001,t+fade);v.s.stop(t+fade);this.settleMix()}catch{};
  }
  ensureAmbience(){
    if(this.closed||this.ambient)return;
    const v=SAMPLE_BANK.drone?.[0],b=v&&this.buffers.get(v.file);if(!b)return;
    const s=this.ctx.createBufferSource(),lp=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=b;s.loop=true;lp.type='lowpass';lp.frequency.value=450;lp.Q.value=-3;g.gain.value=0;s.connect(lp).connect(g).connect(this.bus);s.start();this.ambient={s,lp,g};
    this.mood(this.ambienceFear,this.ambienceDark,this.ambienceOn,this.ambientOutside);
  }
  mood(fear=0,dark=0,on=true,outside=false){
    this.ambienceFear=clamp(fear,0,1);this.ambienceDark=clamp(Number(dark)||0,0,1);this.ambienceOn=on;this.ambientOutside=outside;
    if(!this.ambient)return;
    const t=this.ctx.currentTime;const g=on?(.053+this.ambienceFear*.077+this.ambienceDark*.025)*(outside?.44:1):0;
    if(Math.abs(g-this.ambienceTarget)>.004||on!==this.lastOn){this.ambienceTarget=g;this.lastOn=on;gainSet(this.ambient.g.gain,g,t,.45)}
    const cut=(outside?350:660)+this.ambienceFear*620;if(Math.abs(cut-(this.lastCut||0))>35){this.lastCut=cut;gainSet(this.ambient.lp.frequency,cut,t,.4)}
  }
  // Fire stays audible while the incident is active and only retriggers when
  // near enough. Each next sample follows the preceding tail rather than piling up.
  fireAt(p){
    const t=this.ctx.currentTime;
    if(!p||distance(this.listener,p)>22){if(this.fire){for(const v of this.active)if(v.k==='fire')this.stopVoice(v,.16)}this.fire=null;this.fireNext=0;return;}
    const id=p.x+':'+p.z;if(this.fire!==id){this.fire=id;this.fireNext=t}
    if(t<this.fireNext)return;
    const active=[...this.active].find(v=>v.k==='fire'&&!v.stopping);
    if(active){this.fireNext=Math.max(t+.2,active.end-.06);return}
    const ok=this.play('fire',{...p,emitter:'fire-'+id,soft:true});
    const v=[...this.active].find(v=>v.k==='fire'&&!v.stopping);
    this.fireNext=v?Math.max(t+1.0,v.end+.05):t+.4;return ok;
  }
  hush(){for(const v of this.active)this.stopVoice(v,.12);this.last.clear();this.states.clear();this.fire=null;this.fireNext=0;this.mood(0,0,false)}
  close(){if(this.closed)return;this.hush();this.closed=true;try{this.ambient?.s.stop();this.ambient?.s.disconnect();this.ambient?.lp.disconnect();this.ambient?.g.disconnect();this.bus.disconnect();this.limit.disconnect()}catch{};this.ambient=null;this.active.clear();this.buffers.clear()}
  diagnostic(){return {total:Object.values(SAMPLE_BANK).flat().length,loaded:this.loaded,failures:[...this.failed],active:this.active.size,ambience:!!this.ambient,keys:Object.keys(SAMPLE_BANK),voices:[...this.active].filter(x=>!x.stopping).map(v=>({key:v.k,file:v.file,bucket:v.bucket,end:v.end}))}}
}
