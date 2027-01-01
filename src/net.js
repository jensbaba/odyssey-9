// Private rooms over WebRTC. The host runs the simulation; if the host leaves, the next player continues from the last checkpoint.
const PRE = 'odyssey9-v3-'; const cfg = () => window.ODYSSEY_PEER || {};
const wait = t => new Promise(r => setTimeout(r, t));
// No answer from the room service counts as offline, so the menu never hangs
const peer = id => new Promise((ok, no) => { if (!window.Peer) return no(Error('offline')); const p = id ? new Peer(id, cfg()) : new Peer(cfg()), stop = e => { clearTimeout(t); p.destroy(); no(e?.type === 'unavailable-id' ? e : Error('offline')); }, t = setTimeout(stop, 9000); p.once('error', stop); p.once('open', () => { clearTimeout(t); p.off('error', stop); ok(p); }); });
// Phones cut the line while another app is open. Go back online as soon as the game is visible again
const keep = (net, p) => { const back = () => { if (!net.dead && !p.destroyed && p.disconnected && !document.hidden) p.reconnect(); }; p.on('disconnected', () => setTimeout(back, 800)); p.on('error', () => { }); document.addEventListener('visibilitychange', back); };
export const newCode = () => Array.from({ length: 5 }, () => Math.random() * 10 | 0).join('');
export class Net {
  constructor(on) { this.on = on; this.links = new Map(); this.epoch = 0; this.id = null; this.order = []; }
  async host(code, epoch = 0) { this.code = code; this.epoch = epoch; this.peer = await peer(PRE + code + '-' + epoch); this.id = this.peer.id; this.isHost = true;
    this.peer.on('connection', c => { c.on('open', () => { this.links.set(c.peer, c); this.on.join?.(c.peer); }); c.on('data', d => this.on.data?.(c.peer, d)); const bye = () => { if (this.links.get(c.peer) === c) { this.links.delete(c.peer); this.on.leave?.(c.peer); } }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); }); keep(this, this.peer); }
  async join(code, epoch = 0, tries = 1) { this.code = code; this.epoch = epoch; this.isHost = false; if (!this.peer) { this.peer = await peer(); keep(this, this.peer); } this.id = this.peer.id;
    for (let i = 0; ; i++) { if (this.dead) throw Error('closed'); try { await this.dial(PRE + code + '-' + epoch); return; } catch (e) { if (i + 1 >= tries) throw e; await wait(900); if (this.peer.disconnected && !this.peer.destroyed) { this.peer.reconnect(); await wait(700); } } } }
  dial(id) { return new Promise((ok, no) => { const c = this.peer.connect(id, { reliable: true }), t = setTimeout(() => fail(Error('No answer from that room')), 7000), fail = e => { clearTimeout(t); this.peer.off('error', fail); try { c.close(); } catch { /* never opened */ } no(e); }; this.peer.on('error', fail); c.on('open', () => { clearTimeout(t); this.peer.off('error', fail); this.up = c; this.last = performance.now(); ok(); }); c.on('data', d => { this.last = performance.now(); this.on.data?.('host', d); }); c.on('close', () => this.lost(c)); }); }
  lost(c) { if (this.up !== c || this.dead) return; this.up = null; this.on.hostLost?.(); }
  check() { if (!this.isHost && this.up && performance.now() - this.last > 6000) { const c = this.up; try { c.close(); } catch { } this.lost(c); } }
  send(d, to) { if (this.isHost) { if (to) this.links.get(to)?.send(d); else for (const c of this.links.values()) if (c.open) c.send(d); } else if (this.up?.open) this.up.send(d); }
  close() { this.dead = true; this.peer?.destroy(); }
}
