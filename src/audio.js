// User-selected sample effects, with the original recordings and music preserved.
import { SampleFX } from './sample-fx.js';
let A, out, duck, noiseBuf, bank, worldAcoustics, master, fallback, fallbackLast, fallbackLive=new Set(), vol = .8; export const volume = v => { vol = v; if (master) master.gain.value = v; }; const V = v => Math.max(.0001, v);
// touch: this call comes from a real tap or key. Some browsers never wake an engine that was made before the first tap, so one that stays silent is replaced from inside a tap
let asleep = 0; export function start(touch) { if (A) { if (A.state === 'running') { asleep = 0; if (touch) for (const k in tracks) if (tracks[k].want && !tracks[k].buf) music(k, tracks[k].want); return; } const n = performance.now(); asleep ||= n; if (!touch || n - asleep < 1200) { A.resume().catch(() => { }); return; } drop(); } asleep = 0; A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createDynamicsCompressor(); const g = A.createGain(); g.gain.value = vol; master = g; duck = A.createGain(); out.connect(duck).connect(g).connect(A.destination); noiseBuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Only legacy synthetic effects pass through this softer fallback bus.
  const soften=A.createBiquadFilter(); soften.type='lowpass'; soften.frequency.value=2700; soften.Q.value=-3;
  fallback=A.createGain(); fallback.gain.value=.26; fallbackLast=new Map();
  fallback.connect(soften).connect(out);
  bank = new SampleFX(A, out); bank.setOcclusion(worldAcoustics); load(); for (const k in LOOPS) music(k, tracks[k].want); }
// Lets go of the engine. Everything already loaded is kept for the next one
export function drop() { if (!A) return; const old = A; bank?.close(); fallbackLive.clear(); bank = null; A = song = burst = null; live.clear(); for (const k in mouth) delete mouth[k]; for (const k in tracks) tracks[k].s = null; old.close().catch(() => { }); }
export function listener(x, z, yaw) { if (!A) return; bank?.setListener(x,z); const l = A.listener; if (l.positionX) { l.positionX.value = x; l.positionY.value = 1.6; l.positionZ.value = z; l.forwardX.value = -Math.sin(yaw); l.forwardZ.value = -Math.cos(yaw); l.forwardY.value = 0; l.upY.value = 1; l.upX.value = l.upZ.value = 0; } else { l.setPosition(x, 1.6, z); l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0); } }
export function mood(fear, dark, outside = false) { bank?.mood(fear,dark,true,outside); }
export function acousticWorld(fn) { worldAcoustics=fn; bank?.setOcclusion(fn); }
export function fireAt(at) { bank?.fireAt(at); }
export function sampleStatus() { return {...(bank?.diagnostic() || { total:0, loaded:0, failures:[], active:0 }),fallbackActive:fallbackLive.size}; }
export function samplesReady() { return bank?.ready || Promise.resolve(0); }
function dest(at, target=out) { if (!at) return target; const p = A.createPanner(); p.panningModel = 'equalpower'; p.refDistance = 2; p.rolloffFactor = 1.5; p.positionX ? (p.positionX.value = at.x, p.positionY.value = 1.2, p.positionZ.value = at.z) : p.setPosition(at.x, 1.2, at.z); p.connect(target); return p; }
// Keep even emergency synth tails from surviving a pause or scene change.
function trackFallback(source,g,p,nodes,T,t,v){
  const voice={source,g,T,t,v};fallbackLive.add(voice);
  source.onended=()=>{fallbackLive.delete(voice);for(const n of [...nodes,g,p===fallback?null:p])try{n?.disconnect()}catch{}};
}
function stopFallback(){
  if(!A||!fallback)return;
  const now=A.currentTime;
  for(const a of fallbackLive){
    if(a.stopping)continue;a.stopping=true;
    try{
      const g=a.g.gain,start=a.T,span=a.t,attack=Math.min(.018,span*.2);
      if(now<start){a.source.stop(now);continue;}
      if(g.cancelAndHoldAtTime){try{g.cancelAndHoldAtTime(now);}catch{g.cancelScheduledValues(now);g.setValueAtTime(Math.max(.0001,g.value),now);}}
      else {const elapsed=now-start;const level=elapsed<attack?.0001+(V(a.v)-.0001)*elapsed/attack:V(a.v)*(.0001/V(a.v))**Math.min(1,(elapsed-attack)/(span-attack));g.cancelScheduledValues(now);g.setValueAtTime(level,now);}
      g.linearRampToValueAtTime(.0001,now+.06);a.source.stop(now+.065);
    }catch{}
  }
  fallbackLast.clear();
}
function tone(type, f0, f1, t, v, at, d = 0) { const T = A.currentTime + d, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(V(f1), T + t); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(V(v), T+Math.min(.018,t*.2)); g.gain.exponentialRampToValueAtTime(.0001, T + t); const p=dest(at,fallback); o.connect(g).connect(p); trackFallback(o,g,p,[o],T,t,v); o.start(T); o.stop(T + t); }
function hiss(kind, f0, f1, t, v, at, d = 0, q = 1) { const T = A.currentTime + d, n = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); n.buffer = noiseBuf; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(V(f1), T + t); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(V(v), T+Math.min(.018,t*.2)); g.gain.exponentialRampToValueAtTime(.0001, T + t); const p=dest(at,fallback); n.connect(f).connect(g).connect(p); trackFallback(n,g,p,[n,f],T,t,v); n.start(T, Math.random()); n.stop(T + t); }
const FX = {
  step: a => { hiss('lowpass', 420, 120, .09, .22, a); tone('sine', 90, 50, .07, .14, a); }, door: a => { hiss('bandpass', 1800, 500, .35, .14, a); tone('sine', 120, 60, .2, .12, a, .25); }, click: () => tone('square', 900, 700, .04, .05), ok: () => { tone('sine', 520, 520, .1, .09); tone('sine', 780, 780, .18, .09, null, .09); }, bad: () => tone('square', 160, 110, .22, .07),
  radio: () => { hiss('bandpass', 2400, 1800, .12, .08); tone('square', 1500, 1500, .03, .03, null, .1); }, shutter: a => { hiss('highpass', 3000, 5000, .05, .3, a); hiss('highpass', 2500, 4000, .05, .25, a, .09); }, flash: a => { hiss('highpass', 5000, 900, .3, .35, a); tone('sine', 2600, 7000, .9, .03, a, .1); },
  jingle: a => { for (let i = 0; i < 4; i++) tone('triangle', 2100 + Math.random() * 2600, 1900, .14, .09, a, i * .06 + Math.random() * .04); }, screech: a => { tone('triangle', 760, 260, .55, .12, a); hiss('bandpass', 1500, 450, .58, .12, a, 0, .8); sfx('jingle',a); }, bite: a => { hiss('lowpass', 900, 200, .15, .5, a); tone('sawtooth', 200, 60, .2, .3, a); }, stun: a => tone('triangle', 3200, 500, .4, .2, a), kill: a => { for (let i = 0; i < 7; i++) tone('triangle', 3000 - i * 330, 700, .3, .13, a, i * .05); },
  gun: a => { hiss('lowpass', 2600, 300, .06, .2, a); tone('square', 130, 45, .06, .14, a); }, winch: a => { tone('sawtooth', 120, 420, .5, .14, a); hiss('bandpass', 900, 2600, .5, .14, a); }, bash: a => { hiss('lowpass', 700, 150, .13, .4, a); }, vent: a => { for (let i = 0; i < 3; i++) hiss('lowpass', 500, 120, .16, .5, a, i * .19); }, bang: a => { tone('sine', 85, 38, .4, .7, a); hiss('lowpass', 700, 90, .28, .5, a); }, heart: () => { tone('sine', 62, 38, .13, .5); tone('sine', 54, 34, .16, .38, null, .2); },
  // the bay alarm is damaged: its second note stutters
  static: () => { for (const d of [0, .12, .3]) hiss('bandpass', 1800 + Math.random() * 2500, 700, .09 + Math.random() * .1, .16, null, d, 3); tone('sawtooth', 140, 90, .4, .04); }, fire: a => { hiss('lowpass', 300, 1400, 1.4, .5, a); hiss('bandpass', 2600, 900, 1.6, .2, a, .2, 2); },
  stutter: () => { tone('square', 620, 620, .28, .04); for (const d of [.3, .4, .5]) tone('square', 480, 480, d === .5 ? .18 : .05, .04, null, d); }, hum: a => { const n=Math.max(0,Math.min(1,a?.n||0)); tone('sine', 176, 176, .5, .05 + n * .12); tone('sine', 264, 262, .4, .02 + n * .05); },
  alarm: () => { tone('square', 620, 620, .28, .035); tone('square', 480, 480, .28, .035, null, .3); }, boom: () => { tone('sine', 70, 22, 2.6, .8); hiss('lowpass', 900, 40, 2.6, .7); }, sting: () => { for (const f of [196, 207, 233, 311]) tone('sawtooth', f * 2, f * 1.96, 1.7, .08); tone('sine', 50, 28, 1.5, .5); }, launch: () => { hiss('lowpass', 90, 1500, 5, .9); hiss('lowpass', 1500, 60, 5, .7, null, 5); }, knock: a => { for (const d of [0, .3, .6, 1.4]) { tone('sine', 150, 70, .12, .6, a, d); hiss('lowpass', 500, 200, .08, .35, a, d); } }, power: () => { tone('sawtooth', 220, 22, 2.2, .3); hiss('lowpass', 1200, 60, 1.6, .3); }, warm: () => { for (const [f, d] of [[220, 0], [277, .5], [330, 1], [440, 1.7], [330, 3], [277, 4], [220, 5]]) tone('sine', f, f, 3.4, .07, null, d); }, decoy: a => { tone('square', 1200, 1200, .1, .12, a); tone('square', 900, 900, .1, .12, a, .15); },
};
export const sfx = (k, at) => {
  if (!A || A.state!=='running' || bank?.play(k,at) || !FX[k]) return;
  const now=A.currentTime, key=k+':'+(at?.emitter??(Number.isFinite(at?.x)?Math.round(at.x/3)+','+Math.round(at.z/3):'local'));
  if(now-(fallbackLast.get(key)??-Infinity)<(k==='screech'?1.0:.18))return;
  fallback.gain.setTargetAtTime(.26,now,.035);fallbackLast.set(key,now);if(fallbackLast.size>100)for(const [id,t] of fallbackLast)if(now-t>5)fallbackLast.delete(id);
  FX[k](at);
};

// ---- recordings ---------------------------------------------------------------
const clips = {}, live = new Set(); let hall, curve; const CUT = { kis: [[.06, .5], [.5, .96], [.95, 1.82]], algo: [[2.14, 3.3], [3.4, 4.5]], all: [[.05, 1.82], [2.14, 4.5], [.05, 4.6]] };
function load() {
  for (const [k, f] of [['help', 'case-help'], ['keys', 'keys'], ['gun', 'case-gun'], ['reload', 'case-reload'], ['scream1', 'speed-1'], ['scream2', 'speed-2'], ['die', 'speed-die']]) if (!clips[k]) fetch(`assets/audio/${f}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((y, n) => A.decodeAudioData(b, y, n))).then(b => clips[k] = b).catch(() => { });
  curve = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 7) * .8 + Math.sin(x * 19) * .16; }
  hall = A.createConvolver(); const n = A.sampleRate * 1.3 | 0, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 * (1 + .6 * Math.sin(i * .031)); } hall.buffer = b; const g = A.createGain(); g.gain.value = .5; hall.connect(g).connect(out);
}
// far 0 to 1 dulls the voice and adds hall, harsh 0 to 1 brings in the broken version
function voice(clip, [a, b], pos, { rate = 1, gain = 1, slide = 0, radio = false } = {}) {
  let pan; const T = A.currentTime, len = (b - a) / rate, s = A.createBufferSource(), env = A.createGain(), clean = A.createGain(), dirty = A.createGain(), shape = A.createWaveShaper(), ring = A.createGain(), osc = A.createOscillator(), lp = A.createBiquadFilter(), wet = A.createGain(); s.buffer = clips[clip]; s.playbackRate.setValueAtTime(rate, T); if (slide) s.playbackRate.linearRampToValueAtTime(rate * (1 + slide), T + len);
  env.gain.setValueAtTime(.0001, T); env.gain.linearRampToValueAtTime(gain, T + .015); env.gain.setValueAtTime(gain, T + Math.max(.02, len - .06)); env.gain.linearRampToValueAtTime(.0001, T + len); lp.type = 'lowpass'; lp.frequency.value = 9000; dirty.gain.value = 0; wet.gain.value = .15; shape.curve = curve; ring.gain.value = .55; osc.frequency.value = 47; const mod = A.createGain(); mod.gain.value = .45; osc.connect(mod).connect(ring.gain); s.connect(env); env.connect(clean).connect(lp); env.connect(shape).connect(ring).connect(dirty).connect(lp);
  if (radio) { const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 520; lp.frequency.value = 2900; lp.connect(hp).connect(out); } else { pan = dest(pos); lp.connect(pan); lp.connect(wet).connect(hall); } s.start(T, a, b - a); osc.start(T); osc.stop(T + len + .1);
  const v = { end: T + len, start: T, radio, move(x, z) { if (pan?.positionX) { pan.positionX.value = x; pan.positionZ.value = z; } }, stop(t = .12) { const n = A.currentTime; env.gain.cancelScheduledValues(n); env.gain.setTargetAtTime(.0001, n, t / 3); try { s.stop(n + t); } catch { /* already over */ } v.end = n; }, set(far, harsh) { const t = A.currentTime; lp.frequency.setTargetAtTime(9000 * (.07 ** far), t, .12); wet.gain.setTargetAtTime((.1 + far * .5) * (1 - far * .3), t, .15); clean.gain.setTargetAtTime(1 - harsh * .75, t, .08); dirty.gain.setTargetAtTime(harsh * .62, t, .08); } }; live.add(v); s.onended = () => { live.delete(v); for (const n of [s, env, clean, dirty, shape, ring, osc, mod, lp, wet, pan===out?null:pan]) try { n?.disconnect(); } catch {} }; return v;
}
const any = a => a[Math.random() * a.length | 0], ready = k => A && A.state === 'running' && clips[k];
// Music files. Decoding does not need the sound engine, so it also works before the first tap and while an engine is being replaced. What fails is fetched again
const files = {}, wait = t => new Promise(r => setTimeout(r, t)), file = f => files[f] ||= fetch(`assets/audio/${f}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status));
const opened = f => file(f).then(b => new Promise((y, n) => { setTimeout(n, 20000); new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100).decodeAudioData(b.slice(0), y, n)?.catch?.(n); })).catch(e => { delete files[f]; throw e; });
// The closing song. Everything else in the mix fades away under it. The film asks for it on every frame, so it also comes back after a slow download, a pause or a new engine
const FILM = { lyrics: 'song-lyrics', music: 'song-music' }; let song = null, film = null, reel = {};
export const songs = () => { for (const k in FILM) file(FILM[k]).catch(() => { delete files[FILM[k]]; }); };
// Resolves when the song can play. from: not tied to a film, loops from this second
export function songWant(k, from) {
  songStop(.3); const f = film = { k, from, still: 0 };
  return (async () => { for (let n = 1; film === f; n++) try { if (reel.k !== k) reel = { k, b: await opened(FILM[k]) }; return f.buf = reel.b; } catch { await wait(Math.min(5000, n * 800)); } })();
}
function cut(t) { if (!song) return; const { s, g } = song; song = null; g.gain.setTargetAtTime(0, A.currentTime, t / 4); s.stop(A.currentTime + t); }
function roll(at) { cut(.1); const n = A.currentTime, s = A.createBufferSource(), g = A.createGain(); s.buffer = film.buf; s.loop = film.from != null; g.gain.value = at ? 0 : .85; if (at) g.gain.setTargetAtTime(.85, n, .12); s.connect(g).connect(master); s.start(0, at); song = { s, g, t: n - at }; duck.gain.setTargetAtTime(0, n, .25); }
// t: where the film is. Returns where the song is, or null when the film has to keep its own time
export function songAt(t) {
  const f = film, n = performance.now(); if (!f || !A) return null; const gap = Math.min(100, n - (f.n || n)); f.n = n;
  if (A.state !== 'running') { f.cold = 1; f.still = 0; if (n - (f.poke || 0) > 1000) { f.poke = n; A.resume().catch(() => { }); } return null; }
  f.still = A.currentTime === f.c ? f.still + gap : 0; f.c = A.currentTime; if (f.still > 500) { f.cold = 1; if (f.still > 1500 && !f.fixed) { f.fixed = 1; f.still = 0; drop(); start(); } return null; } // an engine that says it runs and does not
  const loop = f.from != null, pos = () => Math.max(0, A.currentTime - song.t - (A.outputLatency || 0)); if (!f.buf) return null; if (!song) { if (!loop && t >= f.buf.duration) return null; roll(loop ? f.from : t); } else if (f.cold && !loop && Math.abs(pos() - t) > .4) roll(t); f.cold = 0; return loop ? null : pos();
}
export function songStop(t = .8) { film = null; if (!A) return; duck.gain.setTargetAtTime(1, A.currentTime, .4); cut(t); }
// Music. The opening plays once, then 20 bars at 142 bpm repeat; the join is mixed into the files a quarter second before each loop point
const LOOPS = { lobby: [8.8563, 42.6563, .6], tension: [15.02429, 48.82431, .62] }, tracks = { lobby: { want: 0 }, tension: { want: 0 } };
export function music(k, want, t = .4) { // want 0 to 1; below 1 the track also gets duller
  const m = tracks[k], [a, b, top] = LOOPS[k]; m.want = want; if (k === 'lobby' && want) bank?.mood(0,0,false);
  if (!m.buf) { const go = () => { m.dec = null; if (m.want) music(k, m.want, t); }; m.dec ||= opened(k).then(b => { m.buf = b; go(); }, () => wait(3000).then(go)); return; } if (!A) return;
  const n = A.currentTime; if (want && !m.s) { const s = m.s = A.createBufferSource(); m.g = A.createGain(); m.f = A.createBiquadFilter(); m.f.type = 'lowpass'; m.f.frequency.value = 500 * 36 ** want; m.g.gain.value = 0; s.buffer = m.buf; s.loop = true; s.loopStart = a; s.loopEnd = b; s.connect(m.f).connect(m.g).connect(duck); s.start(); m.last = -1; }
  if (!m.s || want === m.last || (want && Math.abs(want - m.last) < .02)) return; m.last = want; m.g.gain.setTargetAtTime(want * top, n, t); if (want) m.f.frequency.setTargetAtTime(500 * 36 ** want, n, t); else { m.s.stop(n + t * 6); m.s = null; }
}
export const playing = () => Object.fromEntries(Object.entries(tracks).map(([k, m]) => [k, m.s ? +m.last.toFixed(2) : 0]));
export const sleep = on => { asleep = 0; if (A) (on ? A.suspend() : A.resume()).catch(() => { }); };
export const awake = () => A?.state === 'running';
export const time = () => A ? A.currentTime : 0;
export const talking = () => live.size;
// A crewmate's recording. One voice per person: a new line cuts the old one off
const mouth = {}, LOUD = { help: 1.8, gun: 1.7, reload: 1.9, scream1: 2, scream2: 2, die: 2 };
export function speak(r, clip, pos, { mine, near, from = 0 } = {}) { if (!ready(clip)) return null; mouth[r]?.stop(); const v = mouth[r] = voice(clip, [from, clips[clip].duration - .02], mine ? null : pos, { gain: mine ? .8 : near ? LOUD[clip] : .4, rate: /gun|die/.test(clip) ? 1 : .97 + Math.random() * .06, radio: !near && !mine }); v.clip = clip; v.r = r; v.mine = mine; if (near) v.set(near.far, 0); return v; }
export function hush() { for (const v of live) v.stop(); firing(false); bank?.hush(); stopFallback(); }
// Sustained fire loops eleven beats of the recording
let burst; export function firing(on, pos, far = 0) { if (!A) return; if (on && !burst && ready('gun')) { const s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(), p = pos ? dest(pos) : out; s.buffer = clips.gun; s.loop = true; s.loopStart = 1.5; s.loopEnd = 3.15; f.type = 'lowpass'; g.gain.value = 0; g.gain.setTargetAtTime(pos ? 1 : .42, A.currentTime, .012); s.connect(f).connect(g).connect(p); s.start(0, 1.5 + Math.floor(Math.random() * 11) * .15); burst = { s, g, f, p }; s.onended = () => { for(const n of [s,g,f,p===out?null:p]) try { n?.disconnect(); } catch {} }; } if (!burst) return; if (!on) { burst.g.gain.setTargetAtTime(0, A.currentTime, .03); burst.s.stop(A.currentTime + .2); burst = null; return; } burst.f.frequency.value = 9000 * (.07 ** far); if (pos && burst.p.positionX) { burst.p.positionX.value = pos.x; burst.p.positionZ.value = pos.z; } }
export function keyVoice(kind, pos, big, soft = 1) { if (!ready('keys')) return null; const close = Math.random(); return voice('keys', any(CUT[kind]), pos, { rate: (big ? .8 : .97) + close * .2, gain: (big ? 1.5 : 1.2) * soft * (.8 + Math.random() * .3), slide: Math.random() < .3 ? -.22 : Math.random() < .2 ? .16 : 0 }); }
