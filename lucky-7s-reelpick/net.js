













export const MICRO = 1e6;
export const LIMIT_MS = 12000;


export const MODES = {
  LUCKY_1: { cost: 1, pick: 0 }, LUCKY_2: { cost: 1, pick: 1 }, LUCKY_3: { cost: 1, pick: 2 }, LUCKY_4: { cost: 1, pick: 3 }, LUCKY_5: { cost: 1, pick: 4 },
  HOT_PLATE: { cost: 2, pick: 2 }, BUY_HOT_SEVENS: { cost: 75, pick: 2 }, BUY_SCORCHING: { cost: 250, pick: 2 },
};


const TURNED_DOWN = new Set(['ERR_VAL', 'ERR_IPB', 'ERR_GLE', 'ERR_IS', 'ERR_ATE', 'ERR_LOC', 'ERR_MAINTENANCE', 'HTTP_401']);
export const OVER = new Set(['ERR_IS', 'ERR_ATE', 'HTTP_401', 'ERR_LOC', 'ERR_MAINTENANCE', 'NO_SESSION']);      

const isLocal = (host) => /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.)/.test(host);
const whole = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-6;


export function makeNet({ search = '', fetchFn = (...a) => fetch(...a), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), limit = LIMIT_MS } = {}) {
  const qs = new URLSearchParams(search);
  const host = (qs.get('rgs_url') || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const session = qs.get('sessionID') || '';
  const kind = !host ? 'demo' : qs.get('replay') === 'true' ? 'replay' : 'live';
  const base = `${isLocal(host) ? 'http' : 'https'}://${host}`;

  let balance = null;      
  let open = null;         
  let seen = false;        
  let mayArrive = false;   
  let known = true;        
  let busy = false;        
  const log = [];          

  
  async function call(method, path, body) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), limit), entry = { path, at: Date.now(), result: '' };
    log.push(entry); if (log.length > 40) log.shift();
    let res = null, data = null, complete = false;
    try {
      res = await fetchFn(base + path, method === 'GET' ? { method, signal: ac.signal } : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionID: session, ...body }), signal: ac.signal });
      try { data = await res.json(); complete = true; } catch (e) {   }
    } catch (e) { entry.result = 'NETWORK'; throw { code: 'NETWORK' }; } finally { clearTimeout(t); }
    if (!res.ok) { entry.result = (data && data.error) || 'HTTP_' + res.status; throw { code: entry.result }; }
    if (!complete || !data || typeof data !== 'object') { entry.result = 'NETWORK'; throw { code: 'NETWORK' }; }
    entry.result = 'ok'; return data;
  }
  const wallet = (name, body) => call('POST', '/wallet/' + name, body);

  function takeBalance(d) {
    if (!d || !d.balance || !Number.isFinite(d.balance.amount)) throw { code: 'BAD_ANSWER' };
    balance = Math.round(d.balance.amount);
  }

  
  
  function toRound(r, askedMode, askedBet) {
    if (!r || !Array.isArray(r.state) || !r.state.length) return null;
    const head = r.state.find((e) => e.type === 'round') || {}, end = r.state[r.state.length - 1];
    if (end.type !== 'end' || !Number.isFinite(end.win)) return null;
    const mode = [r.mode, head.mode, askedMode].find((m) => MODES[m]);
    if (!mode) return null;
    const bet = whole(r.amount) && r.amount > 0 ? Math.round(r.amount) : askedBet;
    if (!(bet > 0)) return null;
    const x = end.win / 10, sent = r.payoutMultiplier, agrees = !Number.isFinite(sent) || Math.abs(sent - x) < 1e-6;
    return { mode, cost: MODES[mode].cost, pick: MODES[mode].pick, bet: bet / MICRO, betMicro: bet, events: r.state, x, active: typeof r.active === 'boolean' ? r.active : x > 0, agrees, sentMultiplier: sent };
  }

  
  async function ask() {
    const a = await wallet('authenticate', {});
    takeBalance(a);
    open = a.round && a.round.active ? toRound(a.round) : null;
    if (a.round && a.round.active && !open) { known = false; throw { code: 'OPEN_ROUND_UNREADABLE' }; }      
    if (!open) seen = false;
    known = true;
    return a;
  }

  
  
  async function start() {
    if (kind === 'demo') return { kind };
    if (kind === 'replay') return startReplay();
    if (!session) return { kind: 'fatal', why: 'NO_SESSION' };      
    try {
      const a = await ask(), cf = a.config;
      if (!cf || !Array.isArray(cf.betLevels) || !cf.betLevels.length) return { kind: 'fatal', why: 'BAD_ANSWER' };
      let lv = cf.betLevels.filter((v) => whole(v) && v > 0 && (cf.minBet == null || v >= cf.minBet) && (cf.maxBet == null || v <= cf.maxBet)).map(Math.round).sort((p, q) => p - q);
      if (!lv.length) return { kind: 'fatal', why: 'BAD_ANSWER' };
      let want = open ? open.betMicro : cf.defaultBetLevel;
      if (open && !lv.includes(want)) lv = [...lv, want].sort((p, q) => p - q);      
      let level = lv.indexOf(want); if (level < 0) { want = Number.isFinite(want) ? want : lv[0]; level = lv.reduce((b, v, i) => (Math.abs(v - want) < Math.abs(lv[b] - want) ? i : b), 0); }
      return { kind, balance: balance / MICRO, currency: String(a.balance.currency || qs.get('currency') || 'USD').toUpperCase(), social: qs.get('social') === 'true' || !!(cf.jurisdiction && cf.jurisdiction.socialCasino), jurisdiction: cf.jurisdiction || {}, levels: lv.map((v) => v / MICRO), level, open, top: Object.fromEntries((cf.gameModes || []).filter((m) => m && m.maxBet > 0).map((m) => [m.mode, m.maxBet / MICRO])) };
    } catch (e) { return { kind: 'fatal', why: e.code || 'NETWORK' }; }
  }

  async function startReplay() {
    const part = (k) => encodeURIComponent(qs.get(k) || '');
    try {
      const d = await call('GET', `/bet/replay/${part('game')}/${part('version')}/${part('mode')}/${part('event')}`);
      const given = +qs.get('amount'), amount = given > 0 ? Math.round(given) : MICRO;
      const round = toRound({ state: d.state, payoutMultiplier: d.payoutMultiplier, mode: qs.get('mode'), active: false }, null, amount);
      if (!round) return { kind: 'fatal', why: 'NO_REPLAY' };
      return { kind, round, costMultiplier: d.costMultiplier > 0 ? d.costMultiplier : round.cost, amount: amount / MICRO, amountGiven: given > 0, currency: (qs.get('currency') || 'USD').toUpperCase(), social: qs.get('social') === 'true' };
    } catch (e) { return { kind: 'fatal', why: 'NO_REPLAY' }; }
  }

  
  
  
  
  
  
  
  async function play(mode, bet) {
    if (kind !== 'live') throw new Error('play() is for a live session');
    if (!MODES[mode]) throw new Error('unknown mode ' + mode);
    if (busy) return { kind: 'busy' };
    if (balance === null) return failed('NOT_STARTED', true);
    busy = true;
    try {
      if (open && seen) { const s = await settleNow(); if (!s.ok) return failed('UNSETTLED', true); }      
      if (open) return waiting();
      if (mayArrive || !known) {
        try { await ask(); mayArrive = false; } catch (e) { return failed(e.code, false); }
        if (open) return waiting();
      }
      const amount = Math.round(bet * MICRO), cost = amount * MODES[mode].cost;
      if (cost > balance) return { kind: 'low', balance: balance / MICRO, cost: cost / MICRO };
      let round = null;
      try {
        const d = await wallet('play', { amount, mode });
        round = toRound(d.round, mode, amount);
        if (!round) throw { code: 'BAD_ANSWER' };
        takeBalance(d);
      } catch (e) {
        const code = e.code || 'NETWORK', down = TURNED_DOWN.has(code);
        if (code === 'NETWORK') mayArrive = true;
        if (!down) known = false;
        if (OVER.has(code)) return failed(code, true);
        try { await ask(); } catch (e2) { return failed(code, down); }
        if (open) { mayArrive = false; seen = false; return { ...waiting(), arrived: !down && open.mode === mode && open.betMicro === amount }; }      
        return failed(code, down);
      }
      if (round.active) { open = round; seen = false; }
      return { kind: 'round', round, balance: balance / MICRO };
    } finally { busy = false; }
  }
  const waiting = () => ({ kind: 'open', round: open, balance: balance / MICRO });
  const failed = (why, sure) => ({ kind: 'failed', why, sure, balance: balance === null ? null : balance / MICRO });

  
  
  async function settle(round) {
    if (kind !== 'live' || !round.active || !open) return { ok: true, balance: balance === null ? null : balance / MICRO };
    seen = true;
    if (busy) return { ok: false, why: 'BUSY', balance: balance / MICRO };
    busy = true;
    try { const s = await settleNow(); if (s.ok) round.active = false; return s; } finally { busy = false; }
  }
  
  async function settleNow() {
    let why = 'NETWORK';
    for (let k = 0; k < 3; k++) {
      if (k) await sleep(700 * k);
      let done = false;
      try { const d = await wallet('end-round', {}); done = true; open = null; seen = false; takeBalance(d); return { ok: true, balance: balance / MICRO }; } catch (e) { why = e.code || 'NETWORK'; }
      if (done) known = false;      
      try { await ask(); if (!open) return { ok: true, balance: balance / MICRO }; } catch (e) { why = e.code || 'NETWORK'; if (done) return { ok: true, balance: balance / MICRO }; }      
    }
    return { ok: false, why, balance: balance / MICRO };
  }

  return { kind, start, play, settle, ask, log, get balance() { return balance === null ? null : balance / MICRO; }, get open() { return open; }, dev: (k) => (host ? null : qs.get(k)) };
  
}
