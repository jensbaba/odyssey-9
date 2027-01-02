// Crew minds. A bot never reads hidden state: it perceives, remembers, doubts, then scores its options and acts.
import { ROLES, LINES, URGENT } from './story.js';
import { accuse } from './drama.js';
import { STATION, LOCKERS, ROOM, ROOMS, DOORS, VENTS, CAMS, roomAt, zoneOf, slide, sight, findPath, walk } from './world.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ang = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
const adiff = (a, b) => { let d = (a - b) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return d; };
//               courage care skill  calm  talk
const MIND = { mateo: [.55, .95, .7, .5, .6], case: [.95, 1, .8, .8, .7], joe: [.7, .35, .9, .95, .4], speed: [.45, .7, .85, .25, 1], kreek: [.6, .75, .95, .75, .7] };
// helper waits for his moment, saboteur breaks things, divider talks, runner only wants out with his prize, ghost stays out of sight, framer points at somebody else
const SCHEMES = ['helper', 'saboteur', 'divider', 'runner', 'ghost', 'framer'];
const traitor = (S, p) => p.j === 'joe' && !S.s.joeTurned, known = (S, r) => S.s.mode !== 'joe' && S.s.p[r].j === 'joe'; // in the classic mode everybody has an eye on one person

function born(S, p) {
  const j = () => (S.rnd() - .5) * .25, m = MIND[p.r];
  p.ai = { courage: m[0] + j(), care: m[1] + j(), skill: Math.min(1, m[2] + j()), calm: m[3] + j(), talk: m[4], trust: {}, saw: {}, keys: {}, known: {}, plan: null, path: null, goal: '', next: S.rnd() * .3, said: 0, fear: 0, inbox: [], look: 0, help: null, scheme: p.j === 'joe' ? S.pick(SCHEMES) : null, rooms: {}, order: null, face: null, react: 0, camT: 0, stuck: 0, caught: false, pace: .92 + S.rnd() * .16, way: S.rnd() * 20, social: S.rnd(), dawdle: S.rnd() * .35, freeze: 0, slow: 0, act: null };
  for (const r of ROLES) p.ai.trust[r] = S.s.mode === 'joe' ? .6 + S.rnd() * .25 : S.s.p[r].j === 'joe' ? .45 + S.rnd() * .2 : .8 + S.rnd() * .2; p.ai.trust[p.r] = 1;
}
const ge = (S, p, k, side) => p.ge = [k, +S.s.t.toFixed(2), side ?? (S.rnd() < .5 ? -1 : 1)];
const talk = (S, p, key, gap = 7, vars) => { const a = p.ai; if (S.s.t - a.said < gap || !S.free(URGENT[key] || 0)) return; a.said = S.s.t; S.say(p.r, key, vars); };

function perceive(S, p, a, shut) {
  const s = S.s, T = s.t, fov = q => dist(p, q) < 3 || Math.abs(adiff(p.yaw, ang(p, q))) < 1.5, sees = (q, R) => dist(p, q) < R && fov(q) && sight(p.x, p.z, q.x, q.z, shut);
  const R = s.dark > .5 ? 10 : 17; a.watch = [];
  for (const r of ROLES) { const q = s.p[r]; if (q === p || q.st === 'dead' || !sees(q, R)) continue; a.saw[r] = { x: q.x, z: q.z, t: T, st: q.st, grab: !!q.grab }; if (q.st === 'ok') a.watch.push(r); }
  for (const r in a.rooms) if ((a.rooms[r] -= .004) <= 0) delete a.rooms[r];
  for (const k of s.k) {
    if (k.st === 'omen') continue; if (!sees(k, k.hidden ? 4 : R)) continue;
    if (k.mimic && !a.known[k.id]) { // a duplicate: does the story add up?
      const real = a.saw[k.mimic], d = dist(p, k); let doubt = k.mimic === p.r ? 1 : 0;
      if (real) { const el = T - real.t, gap = dist(real, k); if (el < .4 && gap > 1.5) doubt = k.calm ? .12 : 1; else if (gap > 4.8 * el + 3) doubt = k.calm ? .06 : .8; }
      doubt = Math.max(doubt, d < 6 ? (k.calm ? .0015 : .05) * a.skill + (a.wary > T ? .004 : 0) : k.calm ? 0 : .01); if (k.st === 'chase' && d < 3) doubt += .15;
      if (k.calm) doubt *= .3; if (S.rnd() < doubt) { a.known[k.id] = 1; talk(S, p, 'mimic', 2, { n: k.mimic }); } else { a.saw[k.mimic] = { x: k.x, z: k.z, t: T, st: 'ok' }; a.lure = k.id; continue; }
    }
    const fresh = !a.keys[k.id] || T - a.keys[k.id].t > 6; a.keys[k.id] = { x: k.x, z: k.z, t: T, st: k.mimic && k.calm ? 'calm' : k.st, live: true }; const where = roomAt(k.x, k.z)?.id; if (where) a.rooms[where] = Math.min(1, (a.rooms[where] || 0) + .12); // that room was bad last time
    if (fresh) { a.react = T + (.15 + (1 - a.calm) * .5) * (.6 + S.rnd()); if (!traitor(S, p)) { talk(S, p, 'sight', 9, { at: k }); if (dist(p, k) < 8 && S.rnd() < .3 * (1.3 - a.calm)) { a.freeze = T + .35 + S.rnd() * .6; ge(S, p, 'startle'); } else if (S.rnd() < .5) ge(S, p, 'point'); } }
    // a Key that walks straight past somebody is evidence
    if (p.j !== 'joe' && !s.joeTurned && !k.mimic && !k.hidden && k.st !== 'chase' && k.st !== 'latched' && k.st !== 'stunned') for (const r of a.watch) if ((s.mode === 'joe' || known(S, r)) && dist(k, s.p[r]) < 3.5 && Math.abs(adiff(k.yaw, ang(k, s.p[r]))) < 1.2) suspect(S, p, r, .025);
  }
  for (const id in a.keys) { const m = a.keys[id]; if (T - m.t > 14) delete a.keys[id]; else if (m.t < T) { m.live = false; if (T - m.t > 1 && sees(m, 8)) delete a.keys[id]; } }
  if (p.j !== 'joe') for (const r of a.watch) { const j = s.p[r]; if (j.busy && S.hot && (j.busy.id === 'airlock' || (j.busy.id === 'breaker' && !s.fault))) suspect(S, p, r, .3); if (j.carry === 'keycase') suspect(S, p, r, .012); if (j.carry === 'case') suspect(S, p, r, .003); }
}
function suspect(S, p, r, n) {
  const a = p.ai, o = a.trust[r]; a.trust[r] = Math.max(0, o - n); if (o <= .3 || a.trust[r] > .3) return;
  a.said = 0; talk(S, p, 'sus', 0, { n: r }); ge(S, p, 'point'); if (S.s.mode === 'joe') accuse(S, p.r, r);
  for (const q of S.alive()) if (q.ai && q !== p && q.r !== r && q.j !== 'joe') { q.ai.trust[r] = Math.max(0, q.ai.trust[r] - .2 * q.ai.trust[p.r]); if (S.s.mode === 'joe' && q.ai.trust[r] < .45) accuse(S, q.r, r); }
}

function listen(S, p, a) {
  const s = S.s;
  for (const m of a.inbox.splice(0)) {
    const seen = a.saw[m.from]; let believe = (a.trust[m.from] ?? .8);
    if (seen && s.t - seen.t < 6 && dist(seen, m) > 14) believe = 0; if (m.fake && a.fakeTold === m.t) believe = 0; if (m.fake && S.rnd() < a.skill * .25) believe *= .3;
    if (['help', 'down'].includes(m.key)) { if (believe > .3) a.help = { r: m.from, x: m.x, z: m.z, t: s.t, w: believe, down: m.key === 'down' }; else if (seen && m.fake && a.talk > .5) S.say(p.r, 'mimic', { n: m.from }); }
    if (m.key === 'sight' && m.room) a.rooms[m.room] = Math.min(1, (a.rooms[m.room] || 0) + .35 * believe);
    if (['follow', 'go', 'split'].includes(m.key) && s.p[m.from]?.human && dist(p, m) < (m.key === 'go' ? 99 : 16)) { // orders from a player: weighed, not obeyed blindly
      const yes = believe > .4 && !(traitor(S, p) && S.hot && S.rnd() < .6) && a.fear < .5; if (yes) a.order = { k: m.key, r: m.from, t: s.t + (m.key === 'follow' ? 45 : 60) }; if (!yes || S.rnd() < .7) S.tell(p.r, S.line(p.r, yes ? 'ack' : 'refuse'), .6 + S.rnd() * 1.4, { max: 3 }); if (yes) ge(S, p, 'nod');
    }
    if (m.key === 'sight' && believe > .3) a.keys['r' + m.from] = { x: m.x, z: m.z, t: s.t - 5, st: 'rumour', live: false };
  }
  if (a.help && s.t - a.help.t > 40) a.help = null; if (a.order && (s.t > a.order.t || (a.order.k === 'follow' && s.p[a.order.r].st !== 'ok'))) a.order = null;
}

// ---- options: every one returns { s: score, id, go, st, run, ... } --------
function options(S, p, a) {
  const s = S.s, T = s.t, o = [], ev = S.phase.id === 'evac', left = 360 - s.pt, joe = p.j === 'joe', hurry = s.hurry && !S.hot, safe = joe && !s.joeTurned && s.ph !== 3, add = (id, sc, x) => o.push({ id, s: sc, ...x });
  const keys = Object.values(a.keys), near = safe ? [] : keys.filter(k => k.live || T - k.t < 3), threat = near.reduce((m, k) => Math.max(m, (k.st === 'stunned' ? .3 : k.st === 'calm' ? .12 : 1) * Math.max(0, 1 - dist(p, k) / 11)), 0);
  a.fear += ((threat * (1.4 - a.calm)) - a.fear) * .2; a.threat = threat;
  if (threat > .1 && T > a.react) add('flee', threat * (1.75 - a.courage * .7) * (p.hp < 45 ? 1.4 : 1) * (p.gun && p.ammo > 20 && !p.rl ? .5 : 1) * (s.pt > 300 && ev ? .6 : 1), { run: true });
  // out of sight is sometimes better than outrunning it
  const hunted = near.some(k => k.live && (k.st === 'chase' || k.st === 'latched')); if (a.hide && T > a.hide.t) { a.hide = null; a.hideNo = T + 22; } if (!safe && S.hot && threat > .12 && !hunted && !p.carry && (a.hide || T > (a.hideNo || 0))) { const R = roomAt(p.x, p.z); if (!a.hide && R && R.id !== 'craft' && S.rnd() < .5 - a.courage * .35) { const c = [[R.x0, R.z0], [R.x0, R.z1], [R.x1, R.z0], [R.x1, R.z1]].map(([x, z]) => ({ x: x + (x === R.x0 ? .7 : -.7), z: z + (z === R.z0 ? .7 : -.7) })).filter(q => walk(q.x, q.z, .3)).sort((x, y) => Math.min(...near.map(k => dist(k, y))) - Math.min(...near.map(k => dist(k, x))))[0]; if (c) a.hide = { ...c, t: T + 4 + S.rnd() * 5 }; } if (a.hide) add('hide', threat * (1.9 - a.courage * .7) + .1, { go: a.hide, crouch: true, dark: true }); }
  if (s.inc?.k === 'fire') { const f = s.inc, d = dist(p, f); if (d < 2) add('burn', 1.5, { go: { x: p.x + (p.x - f.x) / (d || 1) * 2.4, z: p.z + (p.z - f.z) / (d || 1) * 2.4 }, run: true }); else if (d < 9 && !safe && !(ev && left < 70) && !S.alive().some(q => q.busy?.id === 'fire')) add('fire', .86 + a.courage * .2 - threat, { go: { x: f.x + (p.x - f.x) / d * 2.2, z: f.z + (p.z - f.z) / d * 2.2 }, st: 'fire', near: 1 }); }
  if (a.order?.k === 'follow') { const q = s.p[a.order.r]; add('follow', 1.02, { go: { x: q.x + Math.cos(ROLES.indexOf(p.r)) * 1.5, z: q.z + Math.sin(ROLES.indexOf(p.r)) * 1.5 }, loose: 2.2, run: dist(p, q) > 7 }); }
  if (a.order?.k === 'go' && ev) add('obey', 1.05, { go: { x: -14 + ROLES.indexOf(p.r) % 3, z: 38 + ROLES.indexOf(p.r) % 2 }, loose: 2, run: true });
  // people first
  for (const r of ROLES) {
    const q = a.saw[r]; if (r === p.r || !q || s.p[r].st === 'dead' || s.p[r].st === 'gone') continue; const d = dist(p, q), w = a.care * (.35 + .65 * a.trust[r]) * (S.doomed(s.p[r]) && s.pt > s.fate && !s.p[r].human ? .45 : 1);
    if (q.st === 'down' && s.p[r].st === 'down') { const others = S.alive().some(b => b.ai && b !== p && b.ai.plan?.id === 'revive' + r && dist(b, q) < d); if (!others) add('revive' + r, w * (1.25 - d / 70) - threat * (.9 - a.courage * .5) - (ev && left < 50 ? .7 : 0), { go: q, st: 'p:' + r, run: true, say: 'coming' });
      const on = near.filter(k => k.live && k.st !== 'stunned' && dist(k, q) < 4.5).sort((x, y) => dist(p, x) - dist(p, y))[0]; if (on && d < 12 && p.hp > 50) add('clear', a.courage * .95 + w * .25 - (near.length > 2 ? .3 : 0), { go: on, run: true, reach: 1.6, act: () => { p.yaw = ang(p, on); S.act(p.r, 'bash'); } }); } // push it off first, then help
    else if (q.grab && T - q.t < 2) add('free' + r, w * 1.5 - d / 30, { go: q, run: true, bash: r });
  }
  if (a.help && s.p[a.help.r].st !== 'dead' && a.help.r !== p.r) { const h = a.help, d = dist(p, h); if (d < 2.5 && !(a.saw[h.r] && dist(a.saw[h.r], h) < 4 && a.saw[h.r].st === 'down')) { a.help = null; } else add('answer', a.care * h.w * (h.down ? 1.1 : .85) - d / 90 - threat * .5 - (ev && left < 70 ? .6 : 0), { go: h, run: true, say: 'coming' }); }
  if (p.hp < 50 && S.hot && !s.k.some(k => p.grab === k.id)) add('heal', (60 - p.hp) / 75 - threat * .3 - (ev && left < 120 ? .5 : 0), { go: STATION.medcab, st: 'medcab' });
  // a copy that gives itself away gets shoved
  if (!joe || s.joeTurned) for (const k of s.k) if (k.mimic && k.calm && a.known[k.id] && a.keys[k.id]?.live && dist(p, k) < 12) add('unmask', a.courage * .9 + .55, { go: k, run: true, reach: 1.5, act: () => { p.yaw = ang(p, k); S.act(p.r, 'bash'); } });
  // work
  const claims = s.claims ||= {};
  for (const t of S.tasksFor(p.r)) {
    if (t.kind === 'launch' || (t.id === 'fault' && T < t.t0 + (S.alive().some(q => q.human) ? 14 : 3))) continue; const st = STATION[t.st], d = dist(p, st), c = claims[t.id]; if (c && c.r !== p.r && T - c.t < 2.5 && S.alive().some(q => q.r === c.r)) continue;
    if (!c && S.alive().some(q => q.human && q.busy?.id === t.st)) continue; if (t.take && p.carry) continue;
    if (['gather', 'group'].includes(t.kind)) { const R = t.room && ROOM[t.room], h = [...p.r].reduce((n, ch) => n + ch.charCodeAt(0), 0), n = ROLES.indexOf(p.r) / 5 * 6.28; const g = t.kind === 'group' && s.snap?.at[p.r] ? { x: s.snap.at[p.r][0], z: s.snap.at[p.r][1] } : R ? { x: Math.max(R.x0 + .8, Math.min(R.x1 - .8, (R.x0 + R.x1) / 2 + Math.cos(n) * 1.9)), z: (R.z0 + R.z1) / 2 + 1 + Math.sin(n) * 1.6 } : { x: st.x + (st.x > 240 ? -2 : 1) - (h % 3) * .7, z: st.z + (n - 3) * .7 }; add(t.id, .75, { go: g, gather: true, run: true, pose: t.kind === 'group' }); continue; }
    if (t.kind === 'carry' && (p.carry || S.seats() >= S.alive().length || !s.item[t.item])) continue;
    let sc = .8 - d / 130 + (t.id === 'fault' ? .5 : 0); if (t.best) sc += t.best === p.j ? .22 : -.12; if (ev) { sc += .18; if (t.id === 'x4') sc += left > 100 ? .05 : -.6; if (t.kind === 'carry') sc += left > 90 ? .04 : -.6; }
    const rm = roomAt(st.x, st.z)?.id; if (S.hot && !safe && a.rooms[rm]) sc -= a.rooms[rm] * (.5 - a.courage * .3); if (a.order?.k === 'split' && S.alive().some(q => q !== p && dist(q, st) < 4)) sc -= .25;
    if (t.secret && joe) { const eyes = a.watch.length; sc = eyes ? .15 : .95; if (t.id === 'b10' && a.scheme === 'runner') sc -= .1; }
    if (t.id === 'x3' && joe) sc += .1; if (a.plan?.id === t.id) sc += .15; if (s.ph === 4 && s.pt > 230) sc -= .1;
    add(t.id, sc - threat * .35, { go: st, st: t.st, task: t, run: ev || hurry });
  }
  if (p.j === 'case' && !p.gun && S.hot && (ev || s.pt > 105)) add('gun', 1.02, { go: STATION.gun, st: 'gun', run: true });
  // two hands are faster than one, and somebody has to look at the door
  for (const r of a.watch) { const q = s.p[r], d = dist(p, q); if (!q.busy || d > 14 || safe && S.rnd() < .5) continue; const lone = !S.alive().some(o => o !== p && o !== q && dist(o, q) < 3);
    if (!q.busy.mini && q.busy.dur - q.busy.t > 2.5 && !q.busy.id.startsWith('p:')) add('assist' + r, (S.hot ? .58 : hurry ? .6 : .3) * (.6 + a.care * .4) * a.trust[r] + .08, { go: q, loose: 1.5, watch: r });
    if (S.hot && s.k.length && lone && a.trust[r] > .35) add('guard' + r, .42 + a.courage * .22 + (p.gun ? .12 : 0) + (a.plan?.id === 'guard' + r ? .05 : 0), { go: { x: q.x + Math.cos(a.way) * 2, z: q.z + Math.sin(a.way) * 2 }, loose: 1.4, guard: q, say: 'guard' }); }
  if (joe) scheme(S, p, a, add, left);
  if (ev) {
    const ready = s.done.x1 && s.done.x2 && s.done.x3, lifeline = S.alive().filter(q => q.r !== p.r), craft = { x: -20.4 + ROLES.indexOf(p.r) % 2 * .9, z: 37.2 + ROLES.indexOf(p.r) * .4 };
    if (p.carry === 'o2a' || p.carry === 'o2b') add('load', 1.15, { go: STATION.load, st: 'load', run: true });
    const travel = findPathLen(p) / 4 + 14; if (ready || left < travel + 20) add('board', ready ? .84 + (left < 90 ? .4 : 0) : left < 70 ? 1.2 : .5, { go: craft, run: true, board: true, say: 'board' });
    if (inShip(p) && !joe && s.stowed && !a.knock && S.rnd() < .0035 * a.skill * (1.6 - (a.trust[s.who.joe] ?? .5))) a.knock = 1; // something is tapping inside the hatch
    if (!joe && inShip(p) && (a.knock || (s.mode !== 'joe' && a.trust[s.who.joe] < .12)) && T > (a.insp || 0) && left > 20) add('search', 1.3, { go: STATION.stow, st: 'stow', run: true, act: () => { if (!S.options(p).some(o => o.id === 'stow')) a.insp = T + 40; } });
    const ab = S.aboard().length, inCraft = roomAt(p.x, p.z)?.id === 'craft';
    if (inCraft && ab > S.seats() && !s.launch) { const vol = lifeline.filter(q => q.ai && S.aboard().includes(q)).every(q => q.ai.care * (q.j === 'joe' ? .2 : 1) <= a.care); if (vol) { const c = s.item.o2a ? 'x5' : s.item.o2b ? 'x6' : null, t = c && S.phase.tasks.find(t => t.id === c); if (c && left > 75 && !s.done[c]) add('seat', 1.4, { go: STATION[t.st], st: t.st, run: true, task: t }); else if (left < 45) add('stay', 1.5, { go: { x: -14, z: 38 }, run: true, say: 'stay' }); } }
    if (ready && inCraft && !s.launch && ab <= S.seats()) { const missing = lifeline.filter(q => !S.aboard().includes(q) && q.ai?.plan?.id !== 'stay' && (q.st === 'ok' || left > 80)), pilot = p.j === 'kreek' || !S.aboard().some(q => q.j === 'kreek' && q.st === 'ok'), first = S.aboard().filter(q => q.ai && q.st === 'ok')[0] === p || p.j === 'kreek'; s.readyT ??= T; const wait = T - s.readyT, ill = missing.every(q => !q.human), patience = !ill ? 24 : near.some(k => dist(p, k) < 7) && wait > 12 ? 300 : wait > (missing.some(q => q.st === 'ok') ? 42 : 24) ? 300 : 34; /* waiting for everybody can cost everybody */ if (pilot && first && (!missing.length || left < patience)) if (!s.rolled && left > 30) { S.act(p.r, 'roll'); s.countT = T + 8; } else if (T > (s.countT || 0)) add('launch', 1.6, { go: STATION.launch, st: 'launch' }); }
    if (s.launch > 0 && !s.sys.relay && !s.lever && !joe && !(p.j === 'case' && S.J('mateo').human && s.launch > 6)) { const order = S.doomed(p) ? 14 : { mateo: 11, case: 8, kreek: 5, speed: 4 }[p.r] ?? 3; if (s.launch < order || (s.leverNote && a.care > .6)) add('lever', (S.doomed(p) ? 2 : 1.45) + a.care * .2, { go: STATION.lever, st: 'lever', run: true }); }
  }
  if (ev && s.done.x1 && !s.sys.relay && !s.lever && left > 30 && !S.alive().some(q => q !== p && q.st === 'ok')) { const t = S.phase.tasks.find(t => t.id === 'x4'); if (S.open(t)) add('x4', 1.7 - threat * .35, { go: STATION[t.st], st: t.st, task: t, run: true }); } // the last one cannot hold the latch and sit in the craft
  if (p.j === 'mateo' && !S.doomed(p) && ev && s.cam === p.r && s.launch > 0 && a.saw[s.who.case] && dist(p, a.saw[s.who.case]) < 9 && !s.sys.relay) add('give', 1.75, { go: a.saw[s.who.case], act: () => S.act(p.r, 'ab', { i: 1 }) });
  if (S.doomed(p) && ev && !s.film && s.pt > s.fate && !s.launch) add('film', 1.3, { go: STATION.locker, run: true, say: 'film', reach: 1.3, act: () => { if (T > (a.filmT ||= T + 4)) s.film = 1; } }); // he promised his father those pictures
  // off the clock: talk to someone, look outside, check something twice
  if (!S.hot && s.ph !== 3 && s.t > 8 && !hurry) { if (a.act && T > a.act.t) a.act = null; if (!a.act && T > (a.actNo || 0)) { a.actNo = T + 5 + S.rnd() * 12; const v = ROLES.filter(r => r !== p.r && a.saw[r] && !s.p[r].busy && dist(p, s.p[r]) < 16), z = zoneOf(p.x), spots = Object.values(STATION).filter(q => zoneOf(q.x) === z && dist(p, q) < 18 && !['launch', 'stow', 'load', 'lever', 'clamps'].includes(q.id)); if (v.length && S.rnd() < .3 + a.social * .5) { const w = S.pick(v), q = s.p[w], n = S.rnd() * 6.28; a.act = { k: 'chat', with: w, go: { x: q.x + Math.cos(n) * 1.3, z: q.z + Math.sin(n) * 1.3 }, t: T + 6 + S.rnd() * 7 }; } else if (spots.length) a.act = { k: 'look', go: dist(p, LOCKERS[p.r]) < 14 && S.rnd() < .25 ? LOCKERS[p.r] : S.pick(spots), t: T + 5 + S.rnd() * 8 }; if (a.act && S.rnd() < a.dawdle) a.act.first = 1; }
    if (a.act) add('off', a.act.first ? .92 : .33, { go: a.act.go, loose: a.act.go === LOCKERS[p.r] ? .4 : 1.1, chat: a.act.with }); }
  // nothing pressing: stay near someone you trust, look around, investigate if brave
  const buddy = ROLES.filter(r => r !== p.r && a.saw[r]?.st === 'ok' && s.p[r].st === 'ok').sort((x, y) => a.trust[y] - dist(p, a.saw[y]) / 40 - a.trust[x] + dist(p, a.saw[x]) / 40)[0];
  if (S.hot && buddy) add('stick', .3 + a.fear * .5 + (p.r === 'case' && buddy === 'mateo' ? .15 : 0) - (a.order?.k === 'split' ? .25 : 0), { go: { x: a.saw[buddy].x + Math.cos(ROLES.indexOf(p.r)) * 1.6, z: a.saw[buddy].z + Math.sin(ROLES.indexOf(p.r)) * 1.6 }, loose: 2.2 });
  const n = !safe && s.noises.filter(n => n.by !== p.r && dist(n, p) < n.r).at(-1); if (n && S.hot && !buddy) add('inspect', a.courage * .45, { go: n, crouch: true });
  if (!a.roam || T > a.roam.t || dist(p, a.roam) < 1) { const rs = ROOMS.filter(r => r.zone === zoneOf(p.x) && r.id !== 'craft' && !r.id.startsWith('tun') && !(a.rooms[r.id] > .5 && !safe)), R = S.pick(rs.length ? rs : ROOMS.filter(r => r.zone === zoneOf(p.x))); a.roam = { x: R.x0 + 1 + S.rnd() * (R.x1 - R.x0 - 2), z: R.z0 + 1 + S.rnd() * (R.z1 - R.z0 - 2), t: T + 14 + S.rnd() * 14 }; }
  add('roam', .22, { go: a.roam });
  return o;
}
const hurrying = S => S.s.hurry && !S.hot;
const inShip = p => roomAt(p.x, p.z)?.id === 'craft';
const findPathLen = p => zoneOf(p.x) === 'ship' ? Math.abs(p.x + 20) + Math.abs(p.z - 38) : 0;

function scheme(S, p, a, add, left) {
  const s = S.s, T = s.t; if (!S.hot || s.pt < 5) return; const alone = !a.watch.length, ev = S.phase.id === 'evac', k = Object.values(a.keys).filter(k => k.live).sort((x, y) => dist(p, x) - dist(p, y))[0], cd = i => p.cd[i] <= T, act = (i, arg) => S.act(p.r, 'ab', { i, arg });
  if (s.entrance && !p.carry && !s.stowed && !a.caught && (a.scheme !== 'runner' || ev)) add('getcase', alone ? .9 : .5, { go: STATION.sample, st: 'sample', run: ev });
  if (p.carry === 'case') {
    if (k && alone) add('catch', 1.25, { go: k, run: true, reach: 2.2, act: () => { if (cd(3)) act(3); } });
    else if (alone && cd(1) && s.k.length) { const here = roomAt(p.x, p.z); if (here && here.id !== 'craft') { if (cd(0) && a.scheme !== 'saboteur') act(0); act(1, here.id); } }
    if (s.k.length && !k && left > 110) add('ambush', .82, { go: { x: 0, z: 41.5 }, loose: 3 });
  }
  if (a.scheme === 'helper' && s.stowed && s.joeTurned && (a.regret ??= S.rnd() < .5)) add('regret', 1.3, { go: STATION.stow, st: 'stow', run: true });
  if (p.carry === 'keycase') { const free = !S.aboard().some(q => q !== p && a.watch.includes(q.r)); add('stow', free ? 1.35 : .7, { go: STATION.stow, st: 'stow', run: ev }); }
  if (a.scheme === 'saboteur' && !s.joeTurned && s.k.length && !s.fault && T > (s.cutT || 0) && left > 60 && !p.carry) add('cut', alone ? .88 : .2, { go: STATION.breaker, st: 'breaker', run: ev });
  if (a.scheme === 'framer' && s.mode === 'joe' && s.k.length && T > (a.frame ||= T + 15 + S.rnd() * 30)) { a.frame = T + 60; const r = S.pick(a.watch.filter(r => !s.cleared[r])); if (r) { S.say(p.r, 'sus', { n: r }); accuse(S, p.r, r); for (const q of S.alive()) if (q.ai && q !== p && q.r !== r) { q.ai.trust[r] -= .2 * q.ai.trust[p.r]; if (q.ai.trust[r] < .45) accuse(S, q.r, r); } } }
  if (s.k.length && !s.joeTurned && S.rnd() < .06) { // pressure the crew, in the style of tonight's plan
    const mark = ROLES.filter(r => r !== p.r && a.saw[r] && s.p[r].st === 'ok' && T - a.saw[r].t < 25)[0];
    if (a.scheme === 'saboteur' && cd(1) && mark && alone && p.carry !== 'case') { const R = roomAt(a.saw[mark].x, a.saw[mark].z); if (R) act(1, R.id); }
    if (['divider', 'framer'].includes(a.scheme) && cd(2)) act(2, [S.pick(ROLES.filter(r => r !== p.r && s.p[r].st === 'ok')) || p.r, S.pick(['bridge', 'nav', 'med', 'quarters', 'engine'])]);
    if (a.scheme !== 'helper' && cd(0) && (s.ph === 4 || a.scheme === 'ghost')) act(0);
  }
}

// ---- reflexes: abilities that answer what is happening right now ----------
function reflex(S, p, a, shut) {
  const s = S.s, T = s.t, live = s.k.filter(k => a.keys[k.id]?.live && k.st !== 'stunned'), k = live.sort((x, y) => dist(p, x) - dist(p, y))[0], d = k ? dist(p, k) : 99, safe = traitor(S, p); p.fire = false;
  if (T < a.react) return null;
  const prey = ROLES.map(r => s.p[r]).find(q => q !== p && a.saw[q.r] && T - a.saw[q.r].t < 1 && (q.grab || (q.st === 'ok' && live.some(k => k.st === 'chase' && dist(k, q) < 2.6))));
  if (p.j === 'case' && prey && p.cd[0] <= T && dist(p, prey) > 4 && dist(p, prey) < 14 && S.rnd() < .3) { p.yaw = ang(p, prey); S.act(p.r, 'ab', { i: 0, arg: prey.r }); }
  if (p.j === 'case' && p.gun && !k && p.mag < 58 && T > (a.rl || 0)) { a.rl = T + 6; if (S.rnd() < .7) S.act(p.r, 'reload'); }
  if (!k || safe) return null;
  if (d < 1.9 && p.bash < T && S.rnd() < .35 + a.skill * .4) { p.yaw = ang(p, k); S.act(p.r, 'bash'); }
  if (p.j === 'case' && p.gun && p.ammo > 0 && d < 14) { const block = ROLES.some(r => r !== p.r && ['ok', 'down'].includes(s.p[r].st) && a.saw[r] && T - a.saw[r].t < 1 && dist(p, s.p[r]) < d && Math.abs(adiff(ang(p, s.p[r]), ang(p, k))) < .16); if (Math.abs(adiff(p.yaw, ang(p, k))) < .25 && !block) p.fire = true; return k; }
  if (p.j === 'mateo' && s.cam === p.r && p.film > 0 && d < 7.5 && p.cd[0] <= T) { if (Math.abs(adiff(p.yaw, ang(p, k))) < .5) S.act(p.r, 'ab', { i: 0 }); return k; }
  if (p.j === 'kreek' && p.cd[1] <= T && k.st === 'chase' && d < 10 && S.rnd() < .2) S.act(p.r, 'ab', { i: 1 });
  if (p.j === 'speed' && p.cd[2] <= T && k.st === 'chase' && d < 9) { const door = DOORS.find(q => dist(p, q) > 1.1 && dist(p, q) < 4 && dist(k, q) < d && Math.abs(adiff(ang(p, q), ang(p, k))) < .7); if (door) S.act(p.r, 'ab', { i: 2, arg: door.id }); }
  return null;
}
function upkeep(S, p, a) { // slower habits
  const s = S.s, T = s.t; if (!S.hot) return;
  if (p.j === 'speed') {
    if (T > a.camT) { a.camT = T + 7; if (s.loop < T) for (const k of s.k) if (!k.hidden && !k.mimic && CAMS.some(c => { const R = ROOM[c.room]; return k.x > R.x0 && k.x < R.x1 && k.z > R.z0 && k.z < R.z1; }) && S.rnd() < a.skill * .7) a.keys[k.id] = { x: k.x, z: k.z, t: T - 2, live: false, st: 'cam' }; if (s.ph === 4 && s.first && !a.alarm && Object.keys(a.keys).length) { a.alarm = 1; S.say(p.r, 'sight', { at: Object.values(a.keys)[0] }); } }
    if (p.cd[1] <= T && s.k.length && S.rnd() < .08) { const v = VENTS.filter(v => !(s.vents[v.id] > T)).sort((x, y) => Math.min(...S.alive().map(q => dist(q, x))) - Math.min(...S.alive().map(q => dist(q, y))))[0]; if (v) S.act(p.r, 'ab', { i: 1, arg: v.id }); }
  }
  if (p.j === 'kreek' && s.radio && s.radio.key === 'help' && T - s.radio.t < 12 && T - s.radio.t > 2 && p.cd[0] <= T && a.checked !== s.radio.t && S.rnd() < .12 * a.skill) { a.checked = s.radio.t; S.act(p.r, 'ab', { i: 0 }); }
}

export function think(S, p, dt) {
  if (!p.ai) born(S, p); const a = p.ai, s = S.s;
  if (p.grab) { a.mt = (a.mt || 0) + dt; p.mv = 0; if (a.mt > .34 - a.skill * .12) { a.mt = 0; S.act(p.r, 'mash'); } return; }
  if (p.pull || s.lever === p.r) { p.mv = 0; return; }
  const shut = S.shut(); a.next -= dt;
  if (a.next <= 0) {
    a.next = .18 + S.rnd() * .14; perceive(S, p, a, shut); listen(S, p, a); upkeep(S, p, a); a.aim = reflex(S, p, a, shut)?.id;
    const o = options(S, p, a); for (const q of o) if (a.plan?.id === q.id) q.s += .07; o.sort((x, y) => y.s - x.s); const b = o[0];
    if (a.plan?.id !== b.id) { a.path = null; p.busy = null; if (b.say && LINES[b.say][p.r]) talk(S, p, b.say, b.say === 'guard' ? 40 : 10); if (b.id === 'flee' && S.rnd() < .3) talk(S, p, 'flee', 12); }
    a.plan = b; if (b.task) { if (!S.hot && a.last !== b.id) { if (a.last && S.rnd() < .25) ge(S, p, S.pick(['nod', 'stretch', 'clap', 'wrist'])); a.last = b.id; a.way = S.rnd() * 20; a.pause = s.t + (s.hurry ? .2 : .6 + S.rnd() * 2); } s.claims[b.task.id] = { r: p.r, t: s.t }; }
    if (b.id === 'flee') { if (!a.path?.length || s.t > (a.fleeT || 0)) { a.fleeT = s.t + 1.6; const ks = Object.values(a.keys), c = ROOMS.filter(r => r.zone === zoneOf(p.x)).map(r => ({ x: (r.x0 + r.x1) / 2 + (r.id === 'engine' ? 3.5 : 0), z: (r.z0 + r.z1) / 2 })).map(g => ({ g, v: Math.min(20, ...ks.map(k => dist(k, g))) - dist(p, g) * .45 + S.rnd() * 3 + (S.phase.id === 'evac' ? -Math.hypot(g.x + 14, g.z - 38) * .07 : 0) })).sort((x, y) => y.v - x.v)[0]; route(S, p, a, c.g, shut); } }
    else if (b.go) { const key = `${b.id}|${Math.round(b.go.x)}|${Math.round(b.go.z)}`; if (a.goal !== key || !a.path || s.t > (a.reT || 0)) { a.goal = key; a.reT = s.t + 2.5 + S.rnd(); route(S, p, a, b.go, shut); } }
    if (!S.hot && s.ph > 1 && !hurrying(S) && S.rnd() < .003 * a.talk) talk(S, p, 'noise', 60);
  }
  const b = a.plan; if (!b) return; if (a.freeze > s.t) { p.mv = 0; face(S, p, a, dt); return; } p.light = !b.dark; if (p.busy && !p.busy.mini) { p.mv = 0; const st = STATION[p.busy.id] || (p.busy.id === 'fire' ? s.inc : s.p[p.busy.id.slice(2)]); if (st) turn(p, ang(p, st), dt * 5); return; }
  if (!S.hot && s.ph !== 3 && a.pause > s.t && !s.hurry) { p.mv = 0; turn(p, a.ly || 0, dt); return; }
  const D = b.go ? dist(p, b.go) : 99, reach = b.reach || (b.st ? 1.15 : b.loose || .4);
  if (b.go && D < Math.max(reach, b.st ? 1.3 : 0)) {
    p.mv = 0; if (b.st) { turn(p, ang(p, b.go), dt * 6); S.act(p.r, 'use', b.st); } if (b.bash) { p.yaw = ang(p, b.go); S.act(p.r, 'bash'); } if (b.act) b.act();
    if (b.chat && s.p[b.chat].st === 'ok') { const q = s.p[b.chat]; turn(p, ang(p, q), dt * 5); if (S.rnd() < dt * .35) { ge(S, p, S.pick(['talk', 'talk', 'shrug', 'nod', 'no', 'point', 'clap'])); if (q.ai && !q.busy && q.mv === 0) { q.ai.ly = ang(q, p); q.ai.look = 2; if (S.rnd() < .5) ge(S, q, S.pick(['nod', 'talk', 'shrug', 'no'])); } } return; }
    if (b.guard) { const k = Object.values(a.keys).sort((x, y) => dist(p, x) - dist(p, y))[0]; turn(p, k ? ang(p, k) : ang(b.guard, p) + Math.sin(s.t * .7 + a.way) * .9, dt * 4); return; }
    if (b.watch) { turn(p, ang(p, s.p[b.watch]), dt * 4); return; }
    if (b.pose) { turn(p, ang(p, { x: 0, z: -3.2 }), dt * 5); return; }
    if (b.gather && s.radio !== undefined && s.prog.scene) { const sp = s.p[S.phase.tasks.find(t => t.id === b.id)?.scene?.[s.prog.scene - 1]?.[0]]; if (sp && sp !== p) { turn(p, ang(p, sp), dt * 4); return; } } // look at who is talking
    if (a.face && a.face.t > s.t) { turn(p, ang(p, s.p[a.face.r]), dt * 4); return; }
    if (b.dark) p.crouch = true; if (b.loose || b.gather) { a.look -= dt; if (a.look < 0) { a.look = 1.5 + S.rnd() * 3; a.ly = p.yaw + (S.rnd() - .5) * 3; } turn(p, a.ly || 0, dt * 2); } face(S, p, a, dt); return;
  }
  const w = a.path?.[0]; if (!w) { p.mv = 0; face(S, p, a, dt); return; }
  const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz); if (d < .3) { a.path.shift(); return; }
  const late = s.hurry && !S.hot, run = b.run && (late || p.stam > (a.tired ? .5 : .06)), boost = late && run && D > 6 && !S.alive().some(q => q.human && dist(p, q) < 26 && sight(p.x, p.z, q.x, q.z, shut)) ? 2 : 1; /* nobody sees him run, so he may run fast */ a.tired = b.run && !run; p.crouch = !!b.crouch && !run; if (run && b.id === 'flee' && a.slow < s.t - 9 && S.rnd() < dt * .05 * (1.3 - a.calm)) { a.slow = s.t + .7; ge(S, p, 'stumble'); } const sp = (p.crouch ? 1.5 : run ? 4.35 * boost : 2.6 * a.pace * (1 + Math.sin(s.t * .4 + a.way) * .07)) * (a.slow > s.t ? .45 : 1), ox = p.x, oz = p.z; p.mv = run ? 2 : 1;
  let sx = 0, sz = 0; for (const r of ROLES) { const q = s.p[r]; if (q === p || q.st !== 'ok') continue; const ex = q.x - p.x, ez = q.z - p.z, e = Math.hypot(ex, ez); if (e > 1.3 || ex * dx + ez * dz < 0) continue; const n = (1.3 - e) * (dx * ez - dz * ex > 0 ? -2.4 : 2.4); sx -= dz / d * n; sz += dx / d * n; } // step around whoever is in the way
  slide(p, (dx / d * sp + sx) * dt, (dz / d * sp + sz) * dt, .3, shut); if (!face(S, p, a, dt)) turn(p, Math.atan2(-dx, -dz), dt * 7); p.pitch = 0;
  if (Math.hypot(p.x - ox, p.z - oz) < sp * dt * .25) { a.stuck += dt; if (a.stuck > .7) { a.stuck = 0; a.path = null; slide(p, (S.rnd() - .5) * .8, (S.rnd() - .5) * .8, .3, shut); } } else a.stuck = 0;
}
function face(S, p, a, dt) { const k = a.aim && S.s.k.find(k => k.id === a.aim); if (!k) return false; turn(p, ang(p, k), dt * (5 + a.skill * 5)); return true; }
function turn(p, to, n) { const d = adiff(to, p.yaw); p.yaw += Math.max(-n, Math.min(n, d)); }
function route(S, p, a, g, shut) { const T = S.s.t, f = S.s.inc?.k === 'fire' ? S.s.inc : null, ks = traitor(S, p) ? f ? [{ ...f, t: T }] : [] : (f ? [{ ...f, t: T }] : []).concat( Object.values(a.keys).filter(k => T - k.t < 8 && dist(k, p) > .8)); a.path = findPath(p.x, p.z, g.x, g.z, { shut, doorCost: 60, cost: ks.length ? (x, z) => { let c = 0; for (const k of ks) { const d = Math.hypot(k.x - x, k.z - z); if (d < 5) c += (5 - d) * 2.2; } return c; } : (x, z) => (Math.sin(x * .33 + a.way) + Math.cos(z * .29 + a.way * 1.7) + 2) * .22 }); }
