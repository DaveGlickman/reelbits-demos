
export class Store { constructor(mp) { this.top = mp * 1e6; this.m = new Map(); this.sum = 0; } get(k) { const c = this.m.get(k); if (c) { this.m.delete(k); this.m.set(k, c); } return c; } set(k, c) { this.m.set(k, c); this.sum += c.width * c.height; for (const [q, o] of this.m) { if (this.sum <= this.top || o === c) break; this.m.delete(q); this.sum -= o.width * o.height; o.width = 0; } } }
