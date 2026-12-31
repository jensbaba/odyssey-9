// Private rooms over WebRTC. The host runs the simulation; if the host leaves, the next player continues from the last checkpoint.
const PRE = 'odyssey9-v1-'; const cfg = () => window.ODYSSEY_PEER || {};
const peer = id => new Promise((ok, no) => { const p = id ? new Peer(id, cfg()) : new Peer(cfg()); p.once('open', () => ok(p)); p.once('error', no); });
export const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
export class Net {
  constructor(on) { this.on = on; this.links = new Map(); this.epoch = 0; this.id = null; this.order = []; }
  async host(code, epoch = 0) { this.code = code; this.epoch = epoch; this.peer = await peer(PRE + code + '-' + epoch); this.id = this.peer.id; this.isHost = true;
    this.peer.on('connection', c => { c.on('open', () => { this.links.set(c.peer, c); this.on.join?.(c.peer); }); c.on('data', d => this.on.data?.(c.peer, d)); const bye = () => { if (this.links.get(c.peer) === c) { this.links.delete(c.peer); this.on.leave?.(c.peer); } }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); }); this.peer.on('disconnected', () => { if (!this.dead) this.peer.reconnect(); }); this.peer.on('error', () => { }); }
  async join(code, epoch = 0, tries = 1) { this.code = code; this.epoch = epoch; this.isHost = false; this.peer ||= await peer(); this.id = this.peer.id;
    for (let i = 0; ; i++) { try { await this.dial(PRE + code + '-' + epoch); return; } catch (e) { if (i + 1 >= tries) throw e; await new Promise(r => setTimeout(r, 900)); } } }
  dial(id) { return new Promise((ok, no) => { const c = this.peer.connect(id, { reliable: true }), t = setTimeout(() => fail(Error('No answer from that room')), 7000), fail = e => { clearTimeout(t); this.peer.off('error', fail); no(e); }; this.peer.on('error', fail); c.on('open', () => { clearTimeout(t); this.peer.off('error', fail); this.up = c; this.last = performance.now(); ok(); }); c.on('data', d => { this.last = performance.now(); this.on.data?.('host', d); }); c.on('close', () => this.lost(c)); }); }
  lost(c) { if (this.up !== c || this.dead) return; this.up = null; this.on.hostLost?.(); }
  check() { if (!this.isHost && this.up && performance.now() - this.last > 6000) { const c = this.up; try { c.close(); } catch { } this.lost(c); } }
  send(d, to) { if (this.isHost) { if (to) this.links.get(to)?.send(d); else for (const c of this.links.values()) if (c.open) c.send(d); } else if (this.up?.open) this.up.send(d); }
  close() { this.dead = true; this.peer?.destroy(); }
}
