// Does the story hold together? Whole missions with bots, checked for things that cannot happen. node test/sense.mjs [games] [offset]
import { Sim } from '../src/sim.js'; import { ROLES, CHATS, TAPE, INFO } from '../src/story.js'; import { walk, LOCKERS } from '../src/world.js';
const N = +process.argv[2] || 12, off = +process.argv[3] || 0, c = {}, add = k => c[k] = (c[k] || 0) + 1; let bad = 0; const fail = (...x) => { bad++; console.log(...x); };
const tape = new Set(TAPE.flatMap(l => [...l[2], ...(l[4] || [])])), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let g = 0; g < N; g++) {
  const human = ROLES[g % 5], S = new Sim({ seed: 300 + (g + off) * 53, humans: [human] }); let ph = -1, open = null, notes = 0; const speak = S.speak.bind(S); S.s.p[human].human = true;
  S.speak = (k, m, pri = 1) => { if (pri < 3 && !m.roll && !S.free(pri)) fail('two voices at once', m.from, m.text); add('lines'); speak(k, m, pri); };
  while (!S.s.end && S.s.t < 2600) {
    if (S.s.ph !== ph) { ph = S.s.ph; if (open) fail('chat crosses a chapter', open[0][1]); open = null; if (S.phase.spawn) for (const a of ROLES) { const p = S.s.p[a]; if (!walk(p.x, p.z, .3)) fail('starts in a wall', a, ph); for (const b of ROLES) if (b > a && dist(p, S.s.p[b]) < 1.1) fail('starts on top of somebody', a, b, ph, dist(p, S.s.p[b])); } S.s.p[human].human = false; }
    const before = S.s.ph; if (S.s.ph < 4 && S.s.pt > S.phase.max - .1 && S.chatting) add('chapter waited'); S.tick(.05);
    for (const e of S.ev) {
      if (['line', 'radio'].includes(e.k)) { // one voice at a time, unless it is urgent, and every line is finished text
        if (/[{}]|undefined/.test(e.text)) fail('unfinished line', e.text); if (new RegExp(`(that isn't|That's not|copy of|That one isn't|saw|Step away from) ${INFO[e.from]?.short}\\b`).test(e.text)) fail('talks about himself', e.from, e.text);
      }
      if (e.k === 'line') { const first = CHATS.find(x => x[0][0] === e.from && x[0][1] === e.text), last = open && open.at(-1)[1] === e.text; if (first) { open = first; add('chats'); } else if (last) { open = null; add('chats finished'); } }
      if (before === 5 && S.s.ph === 5 && ['line', 'radio'].includes(e.k) && e.from !== 'signal' && ![...tape].some(t => t === e.text || t.replace('Case', INFO[S.s.who.case].short) === e.text)) fail('not on the recording', e.from, e.text);
      if (e.k === 'note' && /Clamps closed/.test(e.text)) notes++; if (e.k === 'dead') add('deaths'); if (e.k === 'door' && e.on) add('lockers opened'); if (e.k === 'found') { add('bodies found'); if (S.s.p[e.r].st !== 'dead') fail('found somebody alive', e.r); }
    } const pics = S.ev.filter(e => e.k === 'photo'), left = S.ev.some(e => e.k === 'phase'); if (pics.length > 1) fail('photos on top of each other', pics.length); if (left && pics.some(e => !e.quiet || S.s.photos[e.i].shot !== 'group')) fail('a photo nobody took'); if (pics.some(e => S.s.photos[e.i].ph !== before)) fail('photo of the wrong chapter'); if (pics.length) add(pics[0].quiet ? 'photos kept quiet' : 'photos'); S.ev.length = 0; if (S.hot) open = null;
    for (const r of ROLES) if (S.s.know[r].st === 'dead' && S.s.p[r].st !== 'dead' && S.s.p[r].st !== 'down') fail('believed dead', r);
  }
  if (!S.s.end) fail('no ending', g); if (notes > 3) fail('the latch note keeps coming back', notes); add('end ' + S.s.end?.e); if (S.s.end?.e !== 'loss' && !S.s.end?.on.length) fail('an empty pod left');
}
{ // the last one alive repairs the relay instead of waiting for somebody to hold the latch
  for (const r of ROLES) { const S = new Sim({ seed: 77 }); while (S.s.ph < 6) S.next(); for (const q of ROLES) if (q !== r) S.kill(S.s.p[q]); for (const t of S.phase.tasks) if (['x1', 'x2', 'x3', 'x8'].includes(t.id)) S.s.done[t.id] = 1; while (!S.s.end && S.s.t < 900) { S.s.k = []; S.tick(.05); } if (!S.s.end?.on.includes(r)) fail('stuck alone', r, S.s.end?.e); }
}
{ // a death is silent until somebody sees the body, and a copy makes the dead sound alive
  const S = new Sim({ seed: 5, humans: ROLES }), s = S.s, tick = () => { s.k = []; for (let i = 0; i < 4; i++) S.tick(.05); }; while (s.ph < 4) S.next(); ROLES.forEach((r, i) => Object.assign(s.p[r], { x: -1.5 + i * .7, z: -12, yaw: 0 })); S.ev.length = 0;
  Object.assign(s.p.joe, { x: 0, z: -34 }); S.kill(s.p.joe); tick(); if (s.know.joe.st !== 'ok' || S.ev.some(e => e.k === 'found')) fail('death is known at once');
  const t = s.know.joe.t; S.emit('line', { from: 'joe', text: 'x', copy: 1 }); if (!(s.know.joe.t > t) || S.ev.at(-1).copy) fail('a copy is not heard, or gives itself away');
  Object.assign(s.p.joe, { x: 0, z: -14 }); tick(); if (s.know.joe.st !== 'dead' || S.ev.filter(e => e.k === 'found').length !== 1) fail('body in view is not found', s.know.joe);
}
{ // everybody opens the locker with their own name, only that one, and it shuts behind them. Work at Mateo's goes first
  for (const r of ROLES) { const S = new Sim({ seed: 9, humans: ROLES }), s = S.s, p = s.p[r], go = (x, z) => Object.assign(p, { x, z, busy: null }), run = n => { for (let i = 0; i < n; i++) S.tick(.05); };
    for (const o of ROLES) if (o !== r) Object.assign(s.p[o], { x: 0, z: -12 }); go(LOCKERS[r].x + .1, LOCKERS[r].z); const first = S.options(p)[0]; if (!walk(p.x, p.z, .28)) fail('no room in front of a locker', r); if (r === 'mateo' ? first.id !== 'locker' : first.id !== 'own') fail('wrong thing to do at the locker', r, first.id);
    S.act(r, 'use', 'own'); run(8); if (Object.keys(s.lk).join() !== r) fail('locker does not open', r, s.lk); S.act(r, 'use', 'own'); run(8); if (s.lk[r]) fail('locker does not shut', r); S.act(r, 'use', 'own'); run(8); go(-5.6, 6.4); run(2); if (s.lk[r]) fail('locker stays open', r);
    if (r === 'mateo') { go(-8.5, 3.9); S.act(r, 'use', 'locker'); run(4); if (!s.lk.mateo) fail('his locker stays shut while he works in it'); } }
}
console.log(c); if (bad) process.exit(1); console.log('sense ok');
