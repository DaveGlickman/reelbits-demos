
const Q=new URLSearchParams(location.search),HOST=(Q.get('rgs_url')||'').trim().replace(/^https?:\/\//i,'').replace(/\/+$/,''),SID=Q.get('sessionID')||'',M=1e6;
export const q=new URLSearchParams(); 
export const NET={on:!!HOST,replay:!!HOST&&Q.get('replay')==='true',social:Q.get('social')==='true',cur:(Q.get('currency')||q.get('cur')||'USD').toUpperCase(),levels:null,bet:null,max:{},bal:0,jur:{},resume:null,rep:null,fatal:null,open:false,closing:null};
const url=p=>`${/^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(HOST)?'http':'https'}://${HOST}${p}`;
async function call(path,body,ms=15000){let r,d=null;try{r=await fetch(url(path),{signal:AbortSignal.timeout(ms),...(body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionID:SID,...body})})})}catch{throw{code:'NETWORK'}}
  try{d=await r.json()}catch{}if(!r.ok||!d)throw{code:d?.error||d?.code||'HTTP_'+r.status};return d}

const book=r=>({events:r.state,payoutMultiplier:Math.round((r.payoutMultiplier||0)*100)});

const kind=r=>{const e=r.state[0];return r.mode||(e?.type=='sunset'?(e.gold?.length?'BIG_SUNSET':'SUNSET'):'TRAIL_'+((e?.trail??0)+1))};
const money=d=>{if(d?.balance&&Number.isFinite(d.balance.amount)){NET.bal=d.balance.amount/M;if(d.balance.currency)NET.cur=String(d.balance.currency).toUpperCase()}};
const GONE={head:'CANNOT CONNECT',text:'Please close the game and open it again. A run that was not finished will be finished then.'},DOWN={head:'NO CONNECTION',text:'The game cannot reach the server. A run that was not finished will be finished as soon as it can.',retry:1};
async function login(){const a=await call('/wallet/authenticate',{language:Q.get('lang')||'en'}),c=a.config;if(!c||!a.balance)throw{code:'BAD'};money(a);
  NET.jur=c.jurisdiction||{};if(NET.jur.socialCasino)NET.social=true;
  const ok=(c.betLevels||[]).filter(v=>(!c.minBet||v>=c.minBet)&&(!c.maxBet||v<=c.maxBet));if(!ok.length)throw{code:'BAD'};NET.levels=ok.map(v=>v/M);
  NET.bet=ok.reduce((b,v)=>Math.abs(v-c.defaultBetLevel)<Math.abs(b-c.defaultBetLevel)?v:b,ok[0])/M;for(const m of c.gameModes||[])if(m.maxBet)NET.max[m.mode]=m.maxBet/M;
  NET.resume=null;NET.open=false;const r=a.round;if(r?.active&&Array.isArray(r.state)&&r.state.length){NET.open=true;NET.resume={...book(r),mode:kind(r),bet:r.amount/M}}}
NET.init=async()=>{
  if(!NET.on){NET.fatal=GONE;return}
  if(NET.replay){try{const e=k=>encodeURIComponent(Q.get(k)||''),r=await call(`/bet/replay/${e('game')}/${e('version')}/${e('mode')}/${e('event')}`,null,12000);if(!Array.isArray(r.state)||!r.state.length)throw 0;const a=+Q.get('amount');NET.bet=(a>0?a:M)/M;NET.rep={...book(r),mode:(Q.get('mode')||'').toUpperCase(),cost:r.costMultiplier}}catch{NET.fatal={head:'REPLAY NOT FOUND',text:'This run could not be loaded. Please close it and try again.'}}return}
  if(!SID){NET.fatal=GONE;return}try{await login()}catch(e){NET.fatal=words(e).stop?words(e):DOWN}};

NET.play=async(mode,bet)=>{if(NET.closing)await NET.closing;if(NET.open&&!await NET.end())throw{code:'OPEN'};const d=await call('/wallet/play',{mode,amount:Math.round(bet*M)});money(d);if(!Array.isArray(d.round?.state))throw{code:'NETWORK'};NET.open=d.round.active??d.round.payoutMultiplier!==0;return book(d.round)};
NET.end=()=>NET.closing??=(async()=>{for(let i=0;i<4&&NET.open;i++)try{money(await call('/wallet/end-round',{}));NET.open=false}catch(e){if(words(e).stop)break;await new Promise(r=>setTimeout(r,500*2**i))}NET.closing=null;return!NET.open})();

NET.check=async()=>{for(let i=0;i<3;i++)try{const b=NET.bet;await login();NET.bet=b;return true}catch(e){if(words(e).stop){NET.fatal=words(e);return false}await new Promise(r=>setTimeout(r,900*(i+1)))}NET.fatal=DOWN;return false};
export function words(e){const c=e?.code||'';
  if(c=='ERR_IPB')return{head:'NOT ENOUGH BALANCE',text:'Your balance does not cover this run.',known:1};
  if(c=='ERR_GLE')return{head:'LIMIT REACHED',text:'Your gambling limit has been reached. Nothing was played.',known:1};
  if(/ERR_IS|ERR_ATE|ERR_ATH|HTTP_401|HTTP_403/.test(c))return{head:'SESSION ENDED',text:'Please close the game and open it again.',stop:1,known:1};
  if(c=='ERR_LOC')return{head:'NOT AVAILABLE',text:'This game is not available where you are.',stop:1,known:1};
  if(/MAINT/.test(c))return{head:'BACK SOON',text:'The game is being looked after. Please try again later.',stop:1,known:1};
  if(!/NETWORK|OPEN|BAD/.test(c))return{head:'SERVER BUSY',text:'The run did not start and nothing was taken. Press RUN to try again.'};
  return{head:'CONNECTION LOST',text:'We asked again: your balance is up to date. Press RUN to go on.'}}
 
const SIGN={USD:'$',CAD:'CA$',AUD:'A$',NZD:'NZ$',SGD:'SG$',MXN:'MX$',BRL:'R$',EUR:'€',GBP:'£',INR:'₹',PHP:'₱',TRY:'₺',NGN:'₦',JPY:'¥',KRW:'₩',CNY:'CN¥',PLN:'zł',VND:'₫',ARS:'AR$',CLP:'CLP$',PEN:'S/'},CODE={XGC:'GC',XSC:'SC',XEC:'SC'},DP={JPY:0,KRW:0,CLP:0,VND:0,IDR:0,BTC:6,ETH:6,LTC:6};
export const unit=()=>SIGN[NET.cur]?'':CODE[NET.cur]||NET.cur;

export const bare=(v,like=v)=>{if(!Number.isFinite(v))v=0;if(!Number.isFinite(like))like=v;let d=DP[NET.cur]??2;while(d<8&&Math.abs(Math.round(like*10**d)/10**d-like)>1e-9*Math.max(1,Math.abs(like)))d++;return(SIGN[NET.cur]||'')+v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})};
export const cash=(v,like)=>bare(v,like)+(unit()?' '+unit():'');
 
const S=[[/Change the bet\. Press the amount to see all bets\./g,'Change how much you play with. Press the amount to see every choice.'],[/\bBUY (\d+x) BET\b/g,'$1 PLAY'],[/Runs cost double\./g,'Every run plays double.'],[/PAYS FOR ONE WAY AT/g,'WINS FOR ONE WAY AT'],[/This is a replay of a previous round\. No bets will be placed\./g,'This is a replay of a previous round. Nothing will be played from your balance.'],[/BET REPLAY/g,'REPLAY'],[/Your gambling limit has been reached/g,'Your play limit has been reached'],[/Total Bet Cost/g,'Total Play Worth'],[/Cost Multiplier/g,'Feature Multiplier'],[/Payout Multiplier/g,'Final Multiplier'],[/Base Bet/g,'Base Play'],[/SUNSET RUN PAID/g,'SUNSET RUN WON'],
  [/\bBUY\b/g,'PLAY'],[/\bbets\b/g,'plays'],[/\bbet\b/g,'play'],[/\bBet\b/g,'Play'],[/\bBET\b/g,'PLAY'],[/\bpays\b/g,'wins'],[/\bPays\b/g,'Wins'],[/\bPAYS\b/g,'WINS'],[/\bpay\b/g,'win'],[/\bPAID\b/g,'WON'],[/\bpaid\b/g,'won'],[/\bcosts?\b/g,'play'],[/\bCost\b/g,'Play'],[/\bCOST\b/g,'PLAY AMOUNT'],[/\bmoney\b/g,'coins']];
export const say=t=>{if(NET.social)for(const[a,b]of S)t=t.replace(a,b);return t};
export const sayAll=el=>{if(!NET.social)return;const w=document.createTreeWalker(el,4);while(w.nextNode()){const n=w.currentNode,t=say(n.data);if(t!=n.data)n.data=t}for(const x of el.querySelectorAll('[aria-label]'))x.setAttribute('aria-label',say(x.getAttribute('aria-label')))};
