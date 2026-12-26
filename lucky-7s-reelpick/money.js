
export const qs = new URLSearchParams(location.search);
export const DEMO = false;      
export const RGS_ON = !!(qs.get('rgs_url') || '').trim(), REPLAY = RGS_ON && qs.get('replay') === 'true';
const SOC = [[/NOTHING WAS BOUGHT/g, 'NO BONUS WAS STARTED'], [/NO SECOND BONUS WAS BOUGHT/g, 'NO SECOND BONUS WAS STARTED'], [/TOTAL BET COST/g, 'TOTAL PLAY WORTH'], [/COST MULTIPLIER/g, 'FEATURE MULTIPLIER'], [/BET REPLAY/g, 'REPLAY'], [/BASE BET/g, 'BASE PLAY'], [/NO BETS WILL BE PLACED/g, 'NOTHING IS PLAYED FROM YOUR BALANCE'], [/PAYOUT MULTIPLIER/g, 'FINAL MULTIPLIER'], [/\bPAYOUT\b/g, 'WIN'],
  [/\bCOSTS\b/g, 'PLAYS FOR'], [/\bCOST\b/g, 'PLAY'], [/\bBETS\b/g, 'PLAYS'], [/\bBET\b/g, 'PLAY'], [/\bPAYS\b/g, 'WINS'], [/\bPAY\b/g, 'WIN'], [/\bPAID\b/g, 'WON'],
  [/\bBUYS\b/g, 'STARTS'], [/\bBUY\b/g, 'GET'], [/\bBOUGHT\b/g, 'INSTANTLY TRIGGERED'], [/\bPURCHASE\b/g, 'START'], [/\bMONEY\b/g, 'COINS'], [/\bCASH\b/g, 'COINS'], [/\bCREDITS?\b/g, 'COINS'], [/\bSTAKE\b/g, 'PLAY'], [/\bWAGER\b/g, 'PLAY'], [/\bGAMBL(E|ING)\b/g, 'PLAY']];
export let social = qs.get('social') === 'true';
export const setSocial = (v) => { social = social || !!v; };
export const say = (s) => { if (social) { s = s.toUpperCase(); for (const [re, to] of SOC) s = s.replace(re, to); } return s; };   
const CURS = { USD: ['$', '', 2], CAD: ['CA$', '', 2], AUD: ['A$', '', 2], EUR: ['€', '', 2], GBP: ['£', '', 2], MXN: ['MX$', '', 2], JPY: ['¥', '', 0], BRL: ['R$', '', 2], KRW: ['', ' KRW', 0], TRY: ['', ' TRY', 2], INR: ['', ' INR', 2], PHP: ['', ' PHP', 2],
  XSC: ['', ' SC', 2], XGC: ['', ' GC', 2], XEC: ['', ' SC', 2], BTC: ['', ' BTC', 6], ETH: ['', ' ETH', 6], LTC: ['', ' LTC', 6] };
let CI = CURS.USD, CNAME = 'USD';
export const setCurrency = (c) => { c = CNAME = (c || 'USD').toUpperCase(); CI = CURS[c] || ['', ' ' + c, 2]; };
setCurrency(qs.get('currency'));
export const code = () => (CI[1] || CNAME).trim();      
const NF = new Map(); export const num = (v, lo = 0, hi = 3) => { const k = lo + '|' + hi; let f = NF.get(k); if (!f) NF.set(k, f = new Intl.NumberFormat('en-US', { minimumFractionDigits: lo, maximumFractionDigits: hi })); return f.format(v); };      
const SUMS = new Map(); export const money = (v) => { if (Object.is(v, -0)) return money1(v); const k = CNAME + v; let t = SUMS.get(k); if (t === undefined) { if (SUMS.size > 600) SUMS.clear(); SUMS.set(k, t = money1(v)); } return t; };
const money1 = (v) => {   
  const [sym, suf, base] = CI; let dp = base; while (dp < 8 && Math.abs(Math.round(v * 10 ** dp) / 10 ** dp - v) > 1e-9 * Math.max(1, Math.abs(v))) dp++;
  return sym + num(v, base, dp) + suf;
};
