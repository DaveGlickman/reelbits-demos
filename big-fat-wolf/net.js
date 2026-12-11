// BIG FAT WOLF: Engine RGS client, launch parameters and money display.
// Ported to plain JS from the Blowdown / Cart Wars library (src/lib/rgs.ts, params.ts, money.ts), the code whose bar and replay passed
// Engine's review. Nothing is hard-coded: the RGS host always comes from rgs_url. Amounts are RGS integers with 6 decimals (1_000_000 = 1.00).

const q = new URLSearchParams(location.search);
const host = raw => (raw || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');

export const params = {
  sessionID: q.get('sessionID') ?? '',
  rgsHost: host(q.get('rgs_url')),
  lang: (q.get('lang') ?? 'en').toLowerCase(),
  currency: (q.get('currency') ?? '').toUpperCase(),
  device: q.get('device') ?? '',
  social: (q.get('social') ?? '').toLowerCase() === 'true',
  demo: (q.get('demo') ?? '').toLowerCase() === 'true',
  replay: (q.get('replay') ?? '').toLowerCase() === 'true',
  game: q.get('game') ?? '',
  version: q.get('version') ?? '',
  mode: q.get('mode') ?? '',
  event: q.get('event') ?? '',
  amount: Number(q.get('amount') ?? ''),
};

export function rgsUrl(path) {
  // a local mock server (this Mac, or this Mac from a phone on the same Wi-Fi) is plain http; every real RGS host is https
  const local = /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(params.rgsHost);
  return `${local ? 'http' : 'https'}://${params.rgsHost}${path}`;
}

export class RgsError extends Error { constructor(code, message, status = 0) { super(message); this.code = code; this.status = status; } }

async function post(path, body) {
  if (!params.rgsHost) throw new RgsError('NO_HOST', 'missing rgs_url');
  let res;
  try { res = await fetch(rgsUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new RgsError('NETWORK', 'network'); }
  let data = null; try { data = await res.json(); } catch { data = null; }
  if (!res.ok) throw new RgsError(data?.error ?? `HTTP_${res.status}`, data?.message ?? '', res.status);
  return data;
}

export const rgs = {
  authenticate: () => post('/wallet/authenticate', { sessionID: params.sessionID }),
  play: (amount, mode) => post('/wallet/play', { sessionID: params.sessionID, amount, mode }),
  endRound: () => post('/wallet/end-round', { sessionID: params.sessionID }),
  balance: () => post('/wallet/balance', { sessionID: params.sessionID }),
  event: event => post('/bet/event', { sessionID: params.sessionID, event }),
  async replay() {
    if (!params.rgsHost) throw new RgsError('NO_HOST', 'missing rgs_url');
    const path = `/bet/replay/${encodeURIComponent(params.game)}/${encodeURIComponent(params.version)}/${encodeURIComponent(params.mode)}/${encodeURIComponent(params.event)}`;
    let res; try { res = await fetch(rgsUrl(path)); } catch { throw new RgsError('NETWORK', 'network'); }
    if (!res.ok) throw new RgsError(`HTTP_${res.status}`, '', res.status);
    return res.json();
  },
};

// ---- money ----
const M = {
  USD: ['$', 2], CAD: ['CA$', 2], JPY: ['¥', 0], EUR: ['€', 2], RUB: ['₽', 2], CNY: ['CN¥', 2], PHP: ['₱', 2], INR: ['₹', 2], IDR: ['Rp', 0],
  KRW: ['₩', 0], BRL: ['R$', 2], MXN: ['MX$', 2], DKK: ['kr', 2, 1], PLN: ['zł', 2, 1], VND: ['₫', 0, 1], TRY: ['₺', 2], CLP: ['CLP', 0, 1],
  ARS: ['ARS', 2, 1], PEN: ['S/', 2], NGN: ['₦', 2], SAR: ['SAR', 2, 1], ILS: ['₪', 2], AED: ['AED', 2, 1], TWD: ['NT$', 2], NOK: ['kr', 2, 1],
  KWD: ['KD', 3], JOD: ['JD', 3], CRC: ['₡', 2], TND: ['TND', 3, 1], SGD: ['SG$', 2], MYR: ['RM', 2], OMR: ['OMR', 3, 1], QAR: ['QAR', 2, 1],
  BHD: ['BD', 3], PKR: ['₨', 2], EGP: ['EGP', 2, 1], NZD: ['NZ$', 2], BOB: ['Bs', 2], GHS: ['GH₵', 2], KES: ['KSh', 2], MAD: ['MAD', 2, 1],
  BAM: ['KM', 2], ISK: ['kr', 0, 1], TZS: ['TSh', 2], UGX: ['USh', 0], XOF: ['CFA', 0, 1], AUD: ['A$', 2], BWP: ['P', 2], GEL: ['₾', 2],
  HNL: ['L', 2], JMD: ['J$', 2], KGS: ['KGS', 2, 1], MZN: ['MZN', 2, 1], PGK: ['K', 2], TMT: ['TMT', 2, 1], TTD: ['TT$', 2], UAH: ['₴', 2],
  XCD: ['EC$', 2], APE: ['APE', 4, 1], BCH: ['BCH', 6, 1], BNB: ['BNB', 6, 1], BTC: ['BTC', 6, 1], BUSD: ['BUSD', 2, 1], CRO: ['CRO', 4, 1],
  DAI: ['DAI', 2, 1], DOGE: ['DOGE', 4, 1], EOS: ['EOS', 4, 1], ETH: ['ETH', 6, 1], LINK: ['LINK', 4, 1], LTC: ['LTC', 6, 1], POL: ['POL', 4, 1],
  SAND: ['SAND', 4, 1], SHIB: ['SHIB', 0, 1], SOL: ['SOL', 6, 1], TRUMP: ['TRUMP', 4, 1], TRX: ['TRX', 4, 1], UNI: ['UNI', 4, 1],
  USDC: ['USDC', 2, 1], USDT: ['USDT', 2, 1], XRP: ['XRP', 4, 1], XGC: ['GC', 2, 1], XSC: ['SC', 2, 1], XEC: ['SC', 2, 1], XRC: ['SC', 2, 1], WRW: ['SC', 2, 1],
};
export const meta = c => { const m = M[c]; return m ? { symbol: m[0], decimals: m[1], after: !!m[2] } : { symbol: c || '', decimals: 2, after: true }; };
const wrap = (v, m) => !m.symbol ? v : m.after ? `${v} ${m.symbol}` : `${m.symbol}${v}`;
/** Exact decimal string of a 6-decimal integer amount, at least `min` decimals, more only if the amount needs them. */
export function exactNumber(amount, min) {
  const neg = amount < 0, a = Math.round(Math.abs(amount)), whole = Math.floor(a / 1e6);
  let frac = String(a % 1e6).padStart(6, '0'), keep = 6;
  while (keep > min && frac[keep - 1] === '0') keep--;
  frac = frac.slice(0, keep);
  return (neg ? '-' : '') + (keep > 0 ? `${whole.toLocaleString('en-US')}.${frac}` : whole.toLocaleString('en-US'));
}
export function fmtBalance(amount, currency) {
  const m = meta(currency);
  return wrap((Math.floor(amount / 10 ** (6 - m.decimals)) / 10 ** m.decimals).toLocaleString('en-US', { minimumFractionDigits: m.decimals, maximumFractionDigits: m.decimals }), m);
}
export const fmtMoney = (amount, currency) => wrap(exactNumber(amount, meta(currency).decimals), meta(currency));
/** payout in hundredths of the base bet -> 6-decimal money (exact integer maths) */
export const payoutAmount = (bet, hundredths) => Math.round(bet * hundredths / 100);

// ---- Engine's disclaimer and the social-mode wording (restricted terms replaced; checked by ~/Engine/tools/social_scan.mjs) ----
export const DISCLAIMER = 'Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, ' +
  'reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is ' +
  'not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the ' +
  'amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.';
