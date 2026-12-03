// SPILL: Engine launch parameters and the RGS wallet calls (plain JS port of PAY DIRT's src/lib/params.ts + rgs.ts). Nothing hardcoded:
// the RGS host always comes from rgs_url. Amounts are integers with 6 decimals (1,000,000 = 1.00).
const q = new URLSearchParams(location.search);
const host = (raw) => (raw ? raw.trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '') : '');
export const params = { sessionID: q.get('sessionID') || '', rgsHost: host(q.get('rgs_url')), lang: (q.get('lang') || 'en').toLowerCase(), currency: (q.get('currency') || '').toUpperCase(),
  social: (q.get('social') || '').toLowerCase() === 'true', replay: (q.get('replay') || '').toLowerCase() === 'true', game: q.get('game') || '', version: q.get('version') || '',
  mode: q.get('mode') || '', event: q.get('event') || '', amount: Number(q.get('amount') || '') };
export function rgsUrl(path) { const local = /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(params.rgsHost); return `${local ? 'http' : 'https'}://${params.rgsHost}${path}`; }
export class RgsError extends Error { constructor(code, message, status = 0) { super(message); this.code = code; this.status = status; } }
async function post(path, body) {
  if (!params.rgsHost) throw new RgsError('NO_HOST', 'missing rgs_url'); let res;
  try { res = await fetch(rgsUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new RgsError('NETWORK', 'network'); }
  let data = null; try { data = await res.json(); } catch { data = null; }
  if (!res.ok) throw new RgsError((data && data.error) || `HTTP_${res.status}`, (data && data.message) || '', res.status); return data;
}
export const rgs = {
  on: () => !!params.rgsHost && (!!params.sessionID || params.replay),
  authenticate: () => post('/wallet/authenticate', { sessionID: params.sessionID }),
  play: (amount, mode) => post('/wallet/play', { sessionID: params.sessionID, amount, mode }),
  endRound: () => post('/wallet/end-round', { sessionID: params.sessionID }),
  balance: () => post('/wallet/balance', { sessionID: params.sessionID }),
  event: (event) => post('/bet/event', { sessionID: params.sessionID, event }),
  async replay() { const p = `/bet/replay/${encodeURIComponent(params.game)}/${encodeURIComponent(params.version)}/${encodeURIComponent(params.mode)}/${encodeURIComponent(params.event)}`;
    let res; try { res = await fetch(rgsUrl(p)); } catch { throw new RgsError('NETWORK', 'network'); } if (!res.ok) throw new RgsError(`HTTP_${res.status}`, '', res.status); return res.json(); },
};
export const MODE_KEY = { quiet: 'QUIET', busy: 'BUSY', tip: 'TIP' };
