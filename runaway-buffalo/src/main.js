import {layout} from './layout.js';import {AT} from './atlas.js';import * as V from './scene.js';import * as PG from './pages.js';import {SFX,sfx,setSound,setMusic,soundLate} from './sound.js';import {plainBar} from '../bar/plain_bar.js';import {COST,need,ready,draw,boardOf,WANT} from './books.js';import {NET,q,bare,cash,unit,words,say,sayAll} from './net.js';
const $=i=>document.getElementById(i),cv=$('c'),fv=$('f'),back2=cv.getContext('2d'),front=fv.getContext('2d');let g=back2; 
export const NAMES=['pumpkin','melon','boot','lantern','pot','bell','cactus','flower'];
let gotN=0,FIRSTN=30;const got=()=>{gotN++;const e=$('bar');if(e)e.style.transform=`scaleX(${Math.min(1,gotN/(FIRSTN))})`};

const A={},load=(n,x='webp')=>new Promise(ok=>{let k=0,h=0;const ask=()=>{if(A[n])return;const i=new Image,t=setTimeout(()=>{h++;ask()},20000*2**h);i.onload=()=>{clearTimeout(t);if(A[n])return;A[n]=i;came=Date.now();got();ok()};i.onerror=()=>{clearTimeout(t);setTimeout(ask,Math.min(3000,700*++k))};i.src=`assets/${n}.${x}${h?'?'+h:''}`};ask()});

const grab=n=>new Promise(ok=>{let k=0,h=0,end=0;const ask=()=>{if(end)return;let t;const alive=x=>{if(x)came=Date.now();clearTimeout(t);t=setTimeout(()=>{h++;ask()},20000*2**h)};alive();fetch(`assets/${n}.webp${h?'?'+h:''}`).then(async r=>{if(!r.ok)throw 0;const R=r.body.getReader(),a=[];for(;;){const{done,value}=await R.read();if(end){R.cancel().catch(()=>0);clearTimeout(t);return}if(done)break;a.push(value);alive(1)}clearTimeout(t);end=1;got();ok(new Blob(a,{type:'image/webp'}))}).catch(()=>{clearTimeout(t);setTimeout(ask,Math.min(3000,700*++k))})};ask()});

let came=Date.now();const patience=(on,mine)=>{const t0=Date.now();let up=0;const id=setInterval(()=>{if(up||Date.now()-Math.max(t0,came)<1e4&&!(mine&&Date.now()-Math.max(t0,mine())>25e3))return;up=1;on&&on();$('page').style.zIndex=21;PG.notice({head:'STILL LOADING',text:'Part of the game has not arrived yet. We keep trying. Nothing new has been played.',button:'TRY AGAIN',stay:1,on:()=>location.reload()})},500);return()=>{clearInterval(id);$('page').style.zIndex='';if(up)PG.close();return up}};
const MASS={pumpkin:1,melon:.93,boot:1,lantern:1.02,pot:1,bell:1,cactus:1.05,flower:1.05,sun:1.06};
let O,dpr=1,bg={},pick=2,eve=0;
let now=0; 
const st={board:[],phase:'rest',round:null,win:null,bull:{x:0},fx:[],nug:[],fly:[],puffs:[],show:null,shake:0,turbo:false,mood:0,moodAt:0,backAt:-1e5,k:1,last:''};
const rnd=Math.random,rint=n=>Math.floor(rnd()*n),cl=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),back=t=>t<=0?0:1+2.7*(t-1)**3+1.7*(t-1)**2; 

let row=0,lastGo=-1e5; 
const play=(n,v=1,r=1)=>sfx(n,v*(row>12?.55:row>4?.75:1),r*(.96+rnd()*.08));

 

const GAME=$('game'),BC=$('b'),BP=document.createElement('canvas'),BG=BP.getContext('2d');BP.id='b';


let turned=-9,onStop=0,wasBig=false;const calm=()=>!wasStop&&(turned<0?turned>-3:PG.when()-turned<300);

let freed=-9,wasBusy=false;const late=()=>freed<0?freed>-3:PG.finger()<freed;
let BAR,barW='',bk='',HIT=[],speak,flipAt=-1e9,wasStop=false;const PZ={},pressed1=id=>{const u=(now-(PZ[id]??-1e9))/170;return u<0||u>1?0:1-u};
function barNew(){const w=[red,eve>.5,NET.jur.disabledTurbo,NET.jur.disabledAutoplay,NET.jur.disabledBuyFeature,!!A.head].join();if(w==barW)return;barW=w;const off=NET.jur,first=!BAR;BAR=plainBar({ground:eve>.5?'rgba(62,24,78,.66)':'rgba(112,46,22,.66)',ink:'#fff3d2',win:'#ffd23c',strip:true,labels:false,spinImage:A.head?{image:A.head,frames:[...Array(8).keys()].map(i=>[i*300,0,300,300]),ms:300}:null,words:{bet:red?'SEES RED':say('BET'),win:say('WIN'),balance:say('BALANCE'),bonus:'BONUS',spin:'RUN'},buttons:['menu',off.disabledTurbo?0:'turbo','spin',off.disabledAutoplay?0:'auto',off.disabledBuyFeature?0:'bonus'].filter(Boolean)});if(first)speak=BAR.speak(document.body,id=>act(id));if(O)BAR.layout(O.W,O.H);bk=''}
function bar(){if(!O||NET.replay)return;barNew();const busy=st.phase!='rest',stop=(busy&&st.phase!='wait'&&!NET.jur.disabledSlamstop)||auto>0||held()||!busy&&bigDue(),u=unit()?' '+unit():'',up=Math.max(0,1-(now-(st.countAt||-1e9))/340)*(won>0?1:0),win=bare(winNow(),(st.sun?.base||0)+won)+u;
  const s={balance:bare(balNow(),bal)+u,bet:bare(cost())+u,win:{text:win,on:winNow()>0},paid:up,stop,off:later===1,turbo:st.turbo,auto,busyBet:busy||auto>0||!!later,bonusOff:busy||auto>0||!!later,press:pressed1};if(NET.fatal)s.balance=s.bet=s.win.text='...';bar.s=s;
  if(stop!=wasStop){wasStop=stop;flipAt=now;if(!stop)turned=-1}if(s.busyBet!=wasBusy){wasBusy=s.busyBet;if(!wasBusy)freed=-1}const live=now-flipAt<420||Object.keys(PZ).some(i=>now-PZ[i]<200)||up>0,k=[s.balance,s.bet,win,stop,s.off,st.turbo,auto,s.busyBet,document.fonts.check('600 12px BarSans')].join('|');if(k==bk&&!live&&!bar.live)return;bk=k;bar.live=live;
  BG.setTransform(1,0,0,1,0,0);BG.clearRect(0,0,BP.width,BP.height);BG.setTransform(dpr,0,0,dpr,0,-O.bp);HIT=BAR.draw(BG,now,s);speak(HIT)}
const hitAt=e=>{const x=e.clientX-GAME.x,y=e.clientY,q=HIT.filter(h=>Math.hypot(x-h.x-h.w/2,y-h.y-h.h/2)<h.w/2+2).sort((a,b)=>Math.hypot(x-a.x-a.w/2,y-a.y-a.h/2)-Math.hypot(x-b.x-b.w/2,y-b.y-b.h/2))[0];if(q)return q.id;const a=HIT.find(h=>h.id=='minus'),b=HIT.find(h=>h.id=='plus');return a&&b&&x>a.x+a.w&&x<b.x&&y>a.y&&y<a.y+a.h?'bet':null};
BC.addEventListener('pointerdown',e=>{const i=hitAt(e);onStop=i=='spin'&&(wasStop||calm());if(i&&!(i=='spin'&&calm()))PZ[i]=now;if(i=='spin'&&auto&&cur().t>=0)press()}); 
BC.addEventListener('click',e=>{const i=hitAt(e),late=i=='spin'&&onStop&&!wasStop;onStop=0;if(i&&!late)act(i,e)});BC.addEventListener('pointermove',e=>{BC.style.cursor=hitAt(e)?'pointer':''});
function resize(){
  const H=innerHeight,W=innerWidth/H>=1.3?innerWidth:Math.min(innerWidth,Math.round(H*.66)),x=(innerWidth-W)/2;dpr=Math.min(devicePixelRatio||1,W*H>1.2e6?2:3,Math.max(1,Math.sqrt(4.4e6/W/H)));GAME.style.width=W+'px';GAME.style.transform=x?`translateX(${x}px)`:'none';GAME.x=x;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);fv.width=cv.width;fv.height=cv.height;barNew();const L=BAR.layout(W,H);O=layout(W,H,L.h);O.by=Math.floor(L.y-L.h*.16);O.bp=Math.round(O.by*dpr);BP.width=cv.width;BP.height=cv.height-O.bp;BC.style.width=W+'px';BC.style.height=H-O.by+'px';bk='';hud()}
const footOf=b=>b.y+b.h*.45;
function word(t,x,y,s,fill='#fff'){if(!(s>.5))return;g.font=`${s}px Lil`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=s*.22;g.strokeStyle='#3b1709';g.strokeText(t,x,y);g.fillStyle=fill;g.fillText(t,x,y)}
const ink=(t,x,y,s)=>{if(!(s>.5))return;g.font=`${s}px Lil`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#3b1709';g.fillText(t,x,y)};
const KIND=1500,kindNow=()=>st.win.kinds[Math.floor((now-st.win.t0)/KIND)%st.win.kinds.length],winT=c=>(now-st.win.t0)%KIND-c*120;

const SC={st,get pick(){return pick},get eve(){return eve},get red(){return red},get sun(){return st.sun},get hint(){return !NET.replay&&!tapped&&!FILM&&st.phase=='rest'&&!won},get wait(){return later===1},get signs(){return TR.map((t,i)=>[t[1].slice(6),odds1(i)])},get keep(){return false},kind:()=>st.win&&!st.win.total&&!bigOn()?kindNow():null,winT:c=>winT(c),sum:k=>money(k.pay*own()),first:()=>now-st.win.t0<KIND};V.use(SC);
const cam=()=>{const z=st.zoom||0;if(z<.01)return;const x=O.lane(st.round?.c??pick,O.gy),y=O.gy*.9,k=1+(st.round?.tease?.045:.16)*z;g.translate(x,y);g.scale(k,k);g.translate(-x,-y)};

const ERR={n:0,at:{}};for(const x of[back2,front,BG]){x.d=0;x.save=function(){this.d++;CanvasRenderingContext2D.prototype.save.call(this)};x.restore=function(){if(this.d>0)this.d--;CanvasRenderingContext2D.prototype.restore.call(this)}}
const net=(where,x,f)=>{const d=x.d;x.save();try{f()}catch(e){ERR.n++;if(!ERR.at[where])console.error('drawing',where,e);ERR.at[where]=(ERR.at[where]||0)+1;return 1}finally{while(x.d>d)x.restore()}};SC.net=net;

const noScene=()=>{const c=CLIPS[st.clip];st.clip=0;if(st.win)st.win.so=0;if(st.intro)st.intro.off=1;$('logo').style.visibility=BC.style.visibility='';if(c){c.box.style.visibility='hidden';c.v.pause()}};
function frame(){
  const sh=st.shake,on=sh>.3||(st.zoom||0)>.01,u=V.V.u;if(!st.clip)net('board',back2,()=>V.back(back2,dpr,now,{on,go:x=>{if(sh>.3)x.translate(Math.sin(now*.09)*sh*.5/u,Math.cos(now*.13)*sh/u);x.scale(1/u,1/u);const o=g;g=x;cam();g=o;x.scale(u,u)}}));
  const near=V.above(now)||bigOn()||st.intro||st.ghost;if(near||st.near){front.setTransform(1,0,0,1,0,0);front.clearRect(0,0,fv.width,fv.height)}st.near=near;
  if(net('film',front,sceneAt))noScene();if(NET.replay&&st.mv!==bigOn()){st.mv=bigOn();$('mini').style.visibility=st.mv?'hidden':''}if(st.lg!==!!eve){st.lg=!!eve;$('logo').style.opacity=eve?0:1}
  if(near){g=front;net('him in front',front,()=>V.front(front,dpr,now));g.setTransform(dpr,0,0,dpr,0,0);if(net('win',front,bigWin))noScene();net('ghost',front,ghost);g=back2}
  {const b=bigOn();if(freed==-2)freed=performance.now();else if(freed==-1)freed=-2;if(turned==-2)turned=performance.now();else if(turned==-1)turned=-2;if(wasBig&&!b)turned=-1;wasBig=b}
  if(!st.clip&&!NET.replay){if(net('bar',BG,bar))bk='';g.setTransform(1,0,0,1,0,0);g.drawImage(BP,0,O.bp)}}
let pressed=-1e9,btnF=-1;

function ghost(){const h=st.ghost;if(!h)return;const u=(now-h.at)/280;if(u>=1){st.ghost=null;return}g.drawImage(h.c,0,u*u*O.H*1.05,O.W,O.H)}



const BIG=[[100,'MONSTER WIN'],[30,'HUGE WIN'],[10,'BIG WIN']],paid=()=>st.paid||bet,own=()=>st.bet||bet,dear=()=>st.sun?.out&&paid()>=99*own(),lim=i=>paid()*(dear()?[10,3,1.5]:[100,30,10])[i],isBig=()=>won>=lim(2),quiet=()=>st.sun?.out&&!isBig(),bigT=()=>st.win&&(isBig()||quiet())&&(!st.sun||st.sun.out)?now-st.win.t0-850:-1,bigOn=()=>{const t=bigT();return t>=0&&t<bigLen()},bigDue=()=>!!st.win&&(isBig()||quiet())&&(bigOn()||bigT()!=-1&&bigT()<0); 

const bigLen=()=>scene()?V.WAY.cover+[6400,4500,3500,2600][quiet()?3:tier()]+V.WAY.out-240:[5200,4200,3200,2200][quiet()?3:tier()]+520,roarIn=()=>300,tier=()=>[0,1,2].findIndex(i=>won>=lim(i));

const CLIPS={meadow:{rate:1,snd:[[480,'plop',.35],[760,'plop',.3],[1040,'plop',.35],[1300,'chirp',.7],[1620,'chirp',.6],[2250,'snort',.45],[2700,'chirp',.8]]},water:{rate:1,snd:[[92,'plunge',.8],[1322,'shake',.7],[3852,'plop',.8]]},gold:{rate:1,snd:[[1242,'snort',.8],[2012,'gold',.9],[3795,'plop',.4]]},sunset:{rate:1,snd:[[150,'stomp1',.7],[1116,'snort',.9],[2168,'stomp2',.6],[2453,'stomp3',.7],[2726,'stomp1',.8],[2999,'stomp2',.9],[3246,'stomp3',1]]}},SCENE=['gold','water','meadow'],scene=()=>{const w=st.win,n=w?quiet()?'sunset':isBig()?SCENE[tier()]:null:null;if(!n)return null;if(w.sn!==n){w.sn=n;w.so=here[n]}return w.so?n:null},INTRO=V.WAY.cover+3450+V.WAY.out-240,cur=()=>st.intro?{n:'sunset',t:now-st.intro.at,E:INTRO}:scene()?{n:scene(),t:bigT(),E:bigLen()}:{t:-1,E:0},FILM=false,FILMED=['water','gold','sunset','sunsetw'];

const boxIn=n=>{const c=CLIPS[n],v=c.v=document.createElement('video');Object.assign(v,{muted:true,playsInline:true,preload:'auto'});v.setAttribute('playsinline','');v.className='clip';const w=innerWidth/innerHeight>=1.15?'w':'',u=`clips/${n}${n=='meadow'?'':w}.webp`,d=c.box=document.createElement('div'),sd=w&&(n=='gold'||n=='water');d.className=sd?'side':'box';c.art=()=>new Promise(ok=>{let k=0;const ask=()=>{const i=new Image;i.onload=()=>{(sd?d:v).style.backgroundImage=`url(${u})`;came=Date.now();ok()};i.onerror=()=>setTimeout(ask,Math.min(3e3,700*++k));i.src=u};ask()});d.append(v);BC.before(d);
  d.onpointerdown=()=>press(); 
  c.film=()=>{if(n=='meadow'){const I=x=>{const i=new Image;i.src='clips/'+x+'.webp';return i.decode().then(()=>i)};return Promise.all([...V.MEADOW,'meadow0'+w].map(I)).then(a=>{c.roll=a;v.style.backgroundImage=`url(${a.at(-1).src})`})}const f=sd?n:n+w;if(!FILMED.includes(f))return;return [0,2e3,8e3].reduce((q,d)=>q.catch(()=>new Promise(k=>setTimeout(k,d)).then(()=>fetch(`clips/${f}.mp4`)).then(r=>{if(!r.ok)throw 0;return r.blob()})),Promise.reject()).then(b=>new Promise(ok=>{v.oncanplaythrough=()=>{c.ok=1;ok()};v.onerror=()=>ok();v.src=URL.createObjectURL(b);v.load()}))}};
function sceneAt(){const{n,t,E}=cur(),W=V.WAY,on=t>=W.cover&&t<E-W.out+240&&!st.intro?.off,c=CLIPS[n];st.away=t<0||t>=E-W.out+240?0:t<W.spring?1:2;
  if(t>=0&&t<E){const s=(i,w,x,a,b)=>{if(t>=w&&!(st.said>>i&1)){st.said|=1<<i;if(t<w+400)play(x,a,b)}};if(t<60)st.said=0;s(0,W.spring,'whoosh',.8);s(1,W.dust+60,'flop',.7);s(2,E-W.out,'whoosh',.5,.8);c.snd.forEach(([w,x,a],i)=>s(3+i,W.cover+w,x,a))}
  if(on&&st.clip!=n){st.clip=n;c.box.classList.toggle('eve',!!st.sun&&n!='sunset');c.box.style.visibility='visible';if(c.ok&&!FILM){c.v.currentTime=0;c.v.playbackRate=c.rate;c.v.play().catch(()=>c.v.removeAttribute('src')||c.v.load())}$('logo').style.visibility=BC.style.visibility='hidden'}
  if(!on&&st.clip){const c=CLIPS[st.clip];c.box.style.visibility='hidden';c.v.pause();st.clip=0;st.show=null;st.backAt=now+60;$('logo').style.visibility=BC.style.visibility=''}
  if(FILM&&on&&c.ok){const w=Math.min(c.v.duration-.05,(t-W.cover)/1000*c.rate);if(Math.abs(c.v.currentTime-w)>.02)st.seek=new Promise(ok=>{c.v.onseeked=ok;c.v.currentTime=w})}}
function bigWin(){if(!bigOn()&&!st.intro)return;if(cur().n)return bigScene();const t=bigT(),E=bigLen(),fl=quiet(),T=fl?2:tier(),e=t<260?back(cl(t/260)):1,o=t>E-260?cl((t-E+260)/250):0,w=O.W*.86,h=w*.5,y=O.H*.47-(1-e)*O.H*.6+o*o*O.H,im=V.pic('sign');if(!im)return;
  g.drawImage(im,(O.W-w)/2,y-h/2,w,h);const lv=[0,1,2].findIndex(i=>shown>=lim(i)),L=st.win.total?-1:Math.max(T,lv<0?2:lv);if(st.lv!==L){if(L>=0&&L<2&&st.lv>L){st.shake=O.H*.02;play('bellow',.6,1-.06*(2-L))}st.lv=L;st.lvAt=now}const z=1+.3*Math.max(0,1-(now-st.lvAt)/260);
  word(L<0?(st.sun?.floor?'AT LEAST '+st.sun.floor+'x':st.book.events.at(-1).maxWin?'MAX WIN':'SUNSET RUN'):BIG[L][1],O.W/2,y-h*.13,Math.min(w*.115*z,w*.13),'#fff3d2');const m=money(shown,won);g.font='100px Lil';const mw=g.measureText(m).width/100;word(m,O.W/2,y+h*.14,Math.min(w*.15,w*.78/mw),'#ffc814')}
function bigScene(){const{t,E}=cur(),W=V.WAY;net('leap',g,()=>V.spring(g,dpr,t,now));if(st.clip){if(st.clip=='meadow'&&CLIPS.meadow.roll)net('meadow',g,()=>V.meadow(g,dpr,t-W.cover,O.W,O.H,...CLIPS.meadow.roll));g.setTransform(dpr,0,0,dpr,0,0);if(st.clip=='meadow'&&st.sun){g.save();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(120,40,110,.3)';g.fillRect(0,0,O.W,O.H);g.restore()}const wd=O.W/O.H>=1.15,cx=wd?(O.W/2-O.H*.36)/2:O.W/2,mw0=wd?(O.W/2-O.H*.36)*.84:O.W*.86,top=wd?O.H*.3:Math.max(O.H*.046,12),s=wd?Math.min(O.H*.125,mw0*.22):Math.min(O.W*.15,O.H*.085),z=t-W.cover-160,pop=z=>z<0?0:z<130?1.25*z/130:1+.25*Math.max(0,1-(z-130)/140),p=pop(z);if(st.intro){const X=wd?O.W*.165:cx,iw=wd?O.W*.27:O.W*.9,w=(m,y,z,f)=>{g.font='100px Lil';word(m,X,y,Math.min(z,iw/(g.measureText(m).width/100+.22)),f)};w(st.sunBig?'BIG SUNSET':'SUNSET RUN',top+s*.75,Math.min(s*1.25,wd?1e3:O.W*.15)*p,'#ffc814');w('8 FREE RUNS',top+s*(wd?2:1.9),s*(wd?.92:.72)*pop(z-260),'#fff3d2');(st.sunBig?['ONE PRINT IS','GOLD ALREADY']:['GOLD STAYS','AND GROWS']).forEach((m,i)=>w(m,(wd?top+s*3.2:O.H*.86)+i*s*(wd?1.02:.86),s*(wd?.86:.72)*pop(z-520),'#fff3d2'))}else{
    const q3=quiet(),lv=[0,1,2].findIndex(i=>shown>=lim(i)),L=q3?2:Math.max(tier(),lv<0?2:lv);if(st.lv!==L){st.lvUp=L<2&&st.lv>L;if(st.lvUp){play('bellow',.9,1-.06*(2-L));play('gold',.9);play('stomp3',.9)}st.lv=L;st.lvAt=now}
    const up=1+(st.lvUp?.75:.28)*Math.max(0,1-(now-st.lvAt)/(st.lvUp?420:240)),end=st.book.events.at(-1).maxWin&&shown>=won,m=money(shown,won);
    {const w1=end?'MAX WIN':q3?st.sun?.floor?'AT LEAST '+st.sun.floor+'x':st.sunBig?'BIG SUNSET':'SUNSET RUN':BIG[L][1];g.font='100px Lil';word(w1,cx,top+s*.5,Math.min(s*.8*p*up,(wd?mw0*1.12:O.W*.93)/(g.measureText(w1).width/100+.22)),'#fff3d2')}g.font='100px Lil';const mw=g.measureText(money(won,won)).width/100;word(m,cx,top+s*1.75,Math.min(wd?mw0*.4:O.W*.235,wd?O.H*.17:O.H*.118,mw0/mw)*p*(shown>=won?1+.12*Math.max(0,1-(now-(st.fullAt||now))/220):1),'#ffc814');if(shown<won)st.fullAt=now}}
  net('dust',g,()=>{V.curtain(g,dpr,t-W.dust,W.open-W.dust,now);V.curtain(g,dpr,t-(E-W.out),380,now)});g.setTransform(dpr,0,0,dpr,0,0);
  
  const h=auto>0&&HIT.find(h=>h.id=='spin');if(h){const c=h.w/2,R=c,x=h.x+c,y=h.y+h.h/2;g.save();g.beginPath();g.arc(x,y,R,0,7);g.clip();g.drawImage(BP,(x-R)*dpr,(y-R)*dpr-O.bp,2*R*dpr,2*R*dpr,x-R,y-R,2*R,2*R);g.restore()}}
const small=()=>st.win&&(won<own()||(now-st.win.t0>600&&!bigOn())); 
 
const money=cash;
const keep=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('buffalo.'+k));localStorage.setItem('buffalo.'+k,JSON.stringify(v))}catch{return null}};
let bal=0,bet=1,tapped=keep('tapped'),won=0,shown=won,auto=0;
let BETS=[.1,.2,.4,.6,.8,1,2,5,10,20,50,100];
const TR=[['GOLD 1 IN 5','UP TO x5'],['GOLD 1 IN 6','UP TO x10'],['GOLD 1 IN 8','UP TO x25'],['GOLD 1 IN 11','UP TO x50'],['GOLD 1 IN 15','UP TO x100']];
const ODDS=[5,6,8,11,15],odds1=c=>'1 IN '+ODDS[c]/(red?2:1);
const balNow=()=>st.hold||shown==won?bal:bal-won,winNow=()=>st.sun?.out?Math.max(shown,Math.min(won,st.sun.was)):(st.sun?st.sun.base:0)+shown;

function hud(){if(NET.jur.disabledTurbo)st.turbo=false;document.body.classList.toggle('replay',NET.replay);document.body.classList.toggle('eve',eve>.5);if(!O)return;if(red&&NET.jur.disabledBuyFeature&&st.phase=='rest')red=false;const u=V.V.u,o=$('logo').style;o.left=(O.wide?14:9)*u+'px';o.top=(O.wide?10:V.V.H<800?22:30)*u+'px';o.width=(O.wide?168:127)*u+'px';const m=$('mw');if(m)m.textContent=money(winNow(),(st.sun?.base||0)+won);bar()}
const sign=()=>{};
const barred={turbo:'disabledTurbo',auto:'disabledAutoplay',bonus:'disabledBuyFeature'};
function act(id,e){if(!O||NET.jur[barred[id]]||!live&&!FILM||PG.isOpen()||PG.settling()&&!(auto&&id=='spin')||id=='spin'&&calm()||/^(plus|minus|bet|auto|bonus)$/.test(id)&&late())return;PZ[id]=now;if(id=='spin'){press();return}
  const pg=()=>PG.paint(V.thumb),old=st.phase=='rest'&&!auto&&!NET.replay&&!later,by=d=>{const i=BETS.indexOf(bet);setBet(BETS[Math.max(0,Math.min(BETS.length-1,(i<0?BETS.findIndex(v=>v>bet):i)+d))])};
  if(id=='menu'){PG.menu({PAY,NAMES,money,bet,TR,jur:NET.jur,SFX,setSound,setMusic,sign:BAR.sign});pg()}if(old){if(id=='bonus'){PG.buy({money,bet,red,on:buy});pg()}if(id=='auto')PG.auto(n=>{auto=n;go()},(red?'SEES RED, ':'')+money(cost())+' for every run.');if(id=='minus')by(-1);if(id=='plus')by(1);if(id=='bet')PG.bets({money,list:BETS,bet,mul:red?COST.RED:1,on:setBet})}
  play('click',.6);if(id=='turbo'){st.turbo=!st.turbo;keep('turbo',st.turbo);hud()}}

const setBet=v=>{if(st.phase!='rest'||auto||later||NET.replay)return;bet=v;if(!NET.on)keep('bet',{cur:NET.cur,v});hud()};
cv.addEventListener('pointerdown',e=>{if(st.phase!='rest'||auto||later||NET.replay||PG.isOpen()||PG.settling()||late())return;const c=O.laneAt(e.clientX-GAME.x,e.clientY);if(c>=0&&c!=pick){pick=c;keep('pick',c);tapped=1;keep('tapped',1);play('land1',.35);hud()}});


let hush=0;const held=()=>now<hush,hold=()=>{hush=now+700};
function press(){if(!O||!live&&!FILM||NET.replay||PG.isOpen()||held()||calm())return;
  
  if(later===1){if(auto){auto=0;st.autoAt=0;pressed=performance.now();hold();play('click',.6);hud()}return}
  pressed=performance.now();if(st.phase=='rest'&&bigDue()&&!auto){const lead=!bigOn();const c=document.createElement('canvas');c.width=fv.width;c.height=fv.height;c.getContext('2d').drawImage(fv,0,0);st.ghost={c,at:now};shown=won;st.countAt=-1e9;st.win.t0=scene()&&!lead?now-850-bigLen()+V.WAY.out:now-850-bigLen();if(lead||scene())st.ghost=null;st.roar=0;hold();hud();return}if(st.phase=='rest'&&!auto)go();else{if(auto&&later){clearTimeout(later);later=0}if(auto&&bigOn()){shown=won;st.countAt=-1e9}auto=0; 
  if(st.phase=='rest')hold();else if(!NET.jur.disabledSlamstop)st.rush=1;play('click',.6);hud()}}
addEventListener('keydown',e=>{if(/Enter/.test(e.code)&&e.repeat){e.preventDefault();return}if(e.code=='Space'){e.preventDefault();if(!NET.jur.disabledSpacebar&&!PG.isOpen()&&(auto||!PG.settling())&&!e.repeat)press()}});

 
const suns=b=>b.flatMap((c,i)=>c.map((s,r)=>s.n=='sun'?i*4+r:-1)).filter(i=>i>=0);
let red=false;const mode=()=>(red?'RED_':'TRAIL_')+(pick+1),cost=()=>bet*(red?COST.RED:1);
const warm=()=>NET.on?0:Promise.all([0,1,2,3,4].map(i=>need((red?'RED_':'TRAIL_')+(i+1))));
const poor=()=>{auto=0;hud();const w=words({code:'ERR_IPB'});PG.notice(w)};
const freeze=()=>{if(bigOn()&&!scene()){const c=document.createElement('canvas');c.width=fv.width;c.height=fv.height;c.getContext('2d').drawImage(fv,0,0);st.ghost={c,at:now}}};
const over=(m,c)=>NET.max[m]&&bet>NET.max[m]&&(auto=0,hud(),PG.notice({head:'BET TOO HIGH',text:'The highest bet for this is '+money(NET.max[m])+'.'}),1);

const here={},want={run:()=>full,sun:()=>Promise.all([full,...SUN.map(job)]),rest:()=>Promise.all([full,...SHOW.map(job)])},ok={run:()=>all,sun:()=>all&&SUN.every(n=>here[n]),rest:()=>all&&SHOW.every(n=>here[n])};
let all=0,freeAt=0,later=0,live=0,lately=0;

const deal=()=>{const b=bet,p=pick,r=red,s=st.sunBig;return()=>{bet=b;pick=p;red=r;st.sunBig=s}};
const loaded=(on,k='run')=>{later=1;hud();const end=patience(on,()=>lately);return want[k]().then(()=>{later=0;return end()})},whole=(f,k='run')=>{if(ok[k]())return 0;if(!later){const agreed=deal(),was=auto;loaded(()=>{auto=0},k).then(long=>{hud();if(long||was&&!auto)return;agreed();if(!PG.isOpen())f();else if(auto)st.autoAt=now+1})}return 1};const early=f=>{const w=freeAt-performance.now();if(w<=0)return 0;if(!later){const agreed=deal();later=setTimeout(()=>{later=0;agreed();if(!PG.isOpen())f();else if(auto)st.autoAt=now+1},w)}return 1};
const began=()=>{freeAt=performance.now()+(+NET.jur.minimumRoundDuration||0)};
function go(kind,run){if(st.phase!='rest'||NET.replay)return;if(whole(()=>go(kind,run))||early(()=>go(kind,run)))return;if(bal<cost()-1e-9){poor();return}const M=mode();if(over(M))return;if(!NET.on&&!ready(M)){need(M).then(()=>ready(M)&&go(kind,run));return}
  freeze();began();st.sunBig=0;st.at=0;st.book=NET.on?null:draw(M,WANT[kind]);st.paid=cost();st.bet=bet;bal-=cost();if(auto)auto--;tapped=1;st.autoAt=0;charge(kind,run);if(NET.on)ask(M,b=>{st.book=b;arm(st.round,b.events[st.at++])})}

function ask(M,then){NET.play(M,bet).then(b=>{bal=NET.bal;then(b);hud()},async e=>{auto=0;const w=words(e);if(!w.known&&!await NET.check()){}else if(w.stop)NET.fatal=w;bal=NET.bal;st.round=null;st.phase='rest';st.hold=0;st.rush=0;st.backAt=now;hud();if(NET.fatal)lost();else if(NET.resume)resume();else PG.notice(w)})}

function lost(){const f=NET.fatal;PG.notice({...f,stay:1,button:st.dead?'RELOAD':f.retry?'TRY AGAIN':'',on:async()=>{if(st.dead||!NET.levels){location.reload();return}PG.notice({head:'ONE MOMENT',text:'Connecting again.',stay:1});NET.fatal=null;await NET.check();bal=NET.bal;PG.close();hud();if(NET.fatal)lost();else if(NET.resume)resume()}})}

function settle(){if(!NET.on||NET.replay||!NET.open)return;const b=st.book;NET.end().then(ok=>{if(st.book==b)bal=NET.bal;if(!ok){auto=0;NET.check().then(()=>{bal=NET.bal;hud();if(NET.fatal)lost();else if(NET.resume)resume()})}hud()})}

function rerun(b,m,v){const k=NET.replay?'rest':b.events.some(e=>e.type=='sunset')?'sun':'run';if(!ok[k]()){st.phase='wait';loaded(0,k).then(()=>{st.phase='rest';rerun(b,m,v)});return}bet=v;st.sunBig=m=='BIG_SUNSET';if(!/SUNSET/.test(m))red=/^RED/.test(m);st.paid=v*price(m);st.bet=v;const e=b.events[0];if(e.type=='run')pick=e.trail;st.book=b;st.at=0;st.win=null;won=shown=0;tapped=1;began();if(e.type=='run')charge();else{st.phase='sun';st.hold=1;hud();sunStart(100)}}
const price=m=>COST[m]||COST[m.split('_')[0]]||1;
function resume(){const r=NET.resume;NET.resume=null;bet=r.bet;if(!/SUNSET/.test(r.mode))red=/^RED/.test(r.mode);hud();PG.notice({head:'STILL RUNNING',text:'Your last run was not finished. The bet was '+money(r.bet*price(r.mode))+'.',button:'CONTINUE',stay:1,on:()=>rerun(r,r.mode,r.bet)})}
function charge(kind,run){st.phase='run';if(!st.sun)st.rush=0;st.win=null;won=shown=0;hud();row=now-lastGo<5000?row+1:0;lastGo=now;play('click',.6);play('snort',.38);play('chirp',.3);
  const nx=st.sun&&st.book.events[st.at],k=st.k=st.turbo?.5:1; 
  
  const calm=!st.turbo&&!auto&&!st.sun,all=(calm?['quick','quick','quick','skid','skid','through','through','scrape','proud']:['quick','quick','skid','through']).filter(x=>x!=st.last);run=V.RUNS[run]?run:!st.ran&&calm?'scrape':all[rint(all.length)];st.last=run;st.ran=1;
  const s=V.RUNS[run];st.round={from:V.leaveFrom(),slow:calm&&run=='quick'&&(kind=='slow'||rnd()<.12),c:pick,kind:run,t0:now,hit:-1,y:0};st.show=null;st.backAt=now+(s.gone+90)*k;if(st.book)arm(st.round,st.book.events[st.at++])}
const COLT=[0,95,190,285];
function arm(R,ev){const s=V.RUNS[R.kind],next=boardOf(ev),tease=!st.sun&&!st.turbo&&suns(next).filter(i=>i>>2!=R.c).length>=2,gap=tease?330:62,refill=Math.max(s.go+s.rd*(R.kind=='through'?.8:1),s.stop-60)+(R.kind=='proud'?120:0),reveal=(R.kind=='through'?s.stop-120:s.leap+70)+(tease?320:0);
  Object.assign(R,{ev,next,tease,gap,refill,reveal,end:Math.max(refill+285,reveal)+3*Math.max(gap,62)+V.fall(0)+150});if(tease)R.end=reveal+3*gap+V.fall(0)+250}

function strike(c,r,m,wait=0){const b=O.cell(c,r),f=footOf(b)-b.h*.3,n=m>=50?11:m>=10?8:m>2?6:4;for(let i=0;i<n;i++){const d=(i+.5)/n*2-1;st.nug.push({x:b.x,y:f,vx:d*b.p*(1.1+rnd()*.5),h:b.h*(1.25-.5*Math.abs(d)+rnd()*.35+(m>=10?.35:0)),s:b.h*(.2+rnd()*.09),at:now+wait,life:560*st.k+rnd()*90,o:i})}st.shake=Math.max(st.shake,O.H*(m>=50?.014:m>=10?.009:.004))}
const nugs=()=>0;function nugs0(){st.nug=st.nug.filter(p=>now-p.at<p.life);for(const p of st.nug){const u=(now-p.at)/p.life;if(u<0)continue;0}}
function stomp(R,r){R.hit=r;R.t3=now;play('stomp'+(1+rint(3)),.6+.08*r,1.05-.05*r);play('crash'+(1+rint(3)),.55,1+.06*(rnd()-.5));st.shake=Math.max(st.shake,O.H*(.0035+.0007*R.c)*(1+r*.3));
  const was=st.board[R.c][r];if(st.sun&&was.n=='gold'){play('gold',.6,.9+.08*r);st.board[R.c][r]={...R.next[R.c][r],act:'grow',at:now}}else if(was.n=='gold')st.board[R.c][r]={n:'gold',m:1,act:'print'};else{V.toss(was,R.c,r,R.c);st.board[R.c][r]={...was,act:'wait'}}
  for(let c=0;c<5;c++)if(c!=R.c){const w=st.board[c][r];if(st.sun&&w.n=='gold')continue;if(w.n!='gold'&&w.act!='wait')V.toss(w,c,r,R.c);st.board[c][r]={...w,act:'wait'}}}
const landing=(c,r,d,v=.34)=>cue(d+V.fall(r)*st.k,()=>play('land'+(1+(c+r)%2),v*(r==3?1:.6),.92+.05*c));
function advance(){if(st.roar&&now>st.roar){st.roar=0;play('bellow',.55)}const R=st.round;if(!R?.ev)return;const t=now-R.t0,k=st.k,by=V.bullY(R,t/k);
  for(let r=0;r<4;r++)if(R.hit<r&&t/k>V.RUNS[R.kind].go&&V.reaches(by,r))stomp(R,r);const tr=V.trace(R,t/k,now);if(tr=='step'&&R.steps%2)play('stomp'+(1+rint(3)),.4,1.1);if(tr=='skid'){play('skid',R.kind=='skid'?.9:.7);st.shake=Math.max(st.shake,O.H*.004)}if(!R.wh&&t/k>V.RUNS[R.kind].leap&&R.kind!='through'){R.wh=1;play('whoosh',.6)}
  const order=[0,1,2,3,4].filter(c=>c!=R.c);
  order.forEach((c,i)=>{for(let r=0;r<4;r++){const at=(R.refill+COLT[i]+(3-r)*62)*k;if(t>at&&R.hit>=3&&!R['d'+c+r]){R['d'+c+r]=1;if(st.sun&&st.board[c][r].n=='gold')continue;if(R.next[c][r].n=='sun'){R.sn=(R.sn||0)+1;play('gold',.55,.7+.15*R.sn)}landing(c,r,0);if(r==3)V.puff('dust',V.trailX(c,V.V.bot),V.foot(3)+2,.17,26,V.fall(3));st.board[c][r]={...R.next[c][r],act:'drop',flip:rint(2),at:Math.max(R.t0+at,now-17)}}}});
  for(let r=0;r<4;r++){const n=R.next[R.c][r],at=(R.reveal+(3-r)*R.gap)*k;if(t>at&&R.hit>=3&&!R['p'+r]){R['p'+r]=1;if(st.board[R.c][r].act=='grow'||(st.sun&&st.board[R.c][r].n=='gold'&&!st.board[R.c][r].print&&st.board[R.c][r].act!='print'))continue;if(n.n=='gold'){R.g=(R.g||0)+1;play('gold',.7,.9+.12*R.g)}else{landing(R.c,r,0,.42);if(r==3)V.puff('dust',V.trailX(R.c,V.V.bot),V.foot(3)+2,.17,26,V.fall(3))}st.board[R.c][r]=n.n=='gold'?{...n,act:'gold',at:now}:{...n,act:'drop',at:now,print:1}}}
  if(t>R.end*k){st.board=st.board.map(c=>c.map(({n,m,f,act,at,flip})=>act=='drop'?{n,m,act,at,flip}:{n,m,f}));st.round=null;if(!st.sun){if(st.rush)hold();st.rush=0}st.phase='rest';evaluate(R.ev);if(st.sun){sunStep();return}const three=st.book.events[st.at].type=='sunset';if(three){st.phase='sun';st.hold=1}else{bal+=won;settle()}st.countAt=now;hud();if(three)sunStart(won?(isBig()?bigLen()+1000:1250):250);else if(auto)st.autoAt=now+(isBig()?1100+bigLen():won?(st.turbo?700:1300):st.turbo?120:350);st.show=st.win?{n:'look',at:Math.max(now+200,st.backAt+620)}:{n:'sulk',at:Math.max(now+60,st.backAt+600)};if(st.win){play(won>=5*paid()?'win2':won>=paid()?'win1':'gold',won>=paid()?.7:.5);if(isBig()){st.bigHit=-1e9;st.roar=scene()?0:now+1200+roarIn()}else if(won>=paid())st.roar=st.backAt+430}else{st.lostAt=now+60;play('miss',R.g?.4:.22)}st.next=now+900;if(!three&&NET.replay)cue(isBig()?bigLen()+700:1300,replayEnd)}}
 
const cue=(ms,f)=>{(st.cues??=[]).push([now+ms,f])};
function sunStart(w){SUN.forEach(job);const first=won,sw=st.board.flat().some(s=>s.n=='sun')&&w>150?1000:120,T=V.WAY;cue(w,()=>{st.win=null;st.sunHit=now;play('win2',.7)});cue(w+sw,()=>{st.intro={at:now}});
  cue(w+sw+INTRO-T.out+260,()=>{const e=st.book.events[st.at++];eve=1;st.sunHit=0;st.home=pick;pick=e.trail;st.board=st.board.map(c=>c.map(s=>s.n=='gold'||s.n=='sun'?{n:NAMES[rint(8)],m:1}:s)); 
  for(const[i,m]of e.gold){st.board[i>>2][i%4]={n:'gold',m};cue(420,()=>{st.board[i>>2][i%4]={n:'gold',m,act:'gold',at:now};play('gold',.7)})}st.sun={left:e.runs,total:first,base:first,home:st.home,top:pick};shown=won=0;hud()});cue(w+sw+INTRO+20,()=>{st.intro=0});cue(w+sw+INTRO+(st.sunBig?700:200),freeRun)}
function freeRun(){const S=st.sun,e=st.book.events[st.at],go2=()=>{S.left=8-e.n;S.leftAt=now;S.base=S.total;charge()};if(e.trail!=pick){st.note={at:now};play('win1',.6);cue(st.turbo?300:800,()=>{pick=e.trail;hud();play('click',.6)});cue(st.turbo?500:1250,go2)}else go2()}
function sunStep(){const S=st.sun;S.total+=won;st.phase='sun';st.countAt=now;hud();st.show=won?{n:'look',at:Math.max(now+200,st.backAt+620)}:null;if(won)play(won>=5*own()?'win2':'win1',.6);S.look=won>=100*own()&&!st.turbo?2100:won?(st.turbo?700:1000):120;cue(S.look,st.book.events[st.at].type=='free'?freeRun:sunEnd)}
function sunEnd(){const S=st.sun,lo=st.book.events[st.at];S.out=1;st.rush=0;S.floor=0;S.was=S.total;if(lo.type=='floor'){S.total=lo.total/10*own();S.floor=lo.total/10}st.hold=0;won=S.total;shown=0;bal+=won;settle();st.countAt=now;const big=won>0,joy=isBig();st.win=won?{total:1,cells:new Set,kinds:[{pay:won/own(),ways:1,n:'sunset',k:0,cells:new Set}],t0:now-(big?800:0)}:null;hud();play(joy?'win2':won>=paid()?'win1':'gold',joy?.8:.6);if(big){st.bigHit=-1e9;if(joy)st.roar=now+400}
  const day=()=>{eve=0;pick=S.home;for(let i=0;i<200;i++){const b=st.board.map(c=>c.map(s=>s.n=='gold'?{n:NAMES[rint(8)],m:1,}:s));if(i==199||!payOf(b).tot){st.board=b;break}}hud()};if(big)cue(bigLen()-V.WAY.out+300,day);cue(big?bigLen()+80:1700,()=>{if(!big)day();st.sun=null;st.win=null;st.phase='rest';if(st.rush)hold();st.rush=0;if(auto)st.autoAt=now+700;hud();if(NET.replay)replayEnd()})}

function buy(id){if(st.phase!='rest')return;if(id=='red'){red=!red;warm();hud();return}const M=id=='big'?'BIG_SUNSET':'SUNSET';st.sunBig=id=='big';if(whole(()=>buy(id),'sun')||early(()=>buy(id)))return;if(bal<bet*COST[M]-1e-9){poor();return}if(over(M))return;began();st.paid=bet*COST[M];st.bet=bet;st.phase='sun';hud();if(NET.on){bal-=bet*COST[M];st.win=null;won=shown=0;st.hold=1;st.at=0;hud();ask(M,b=>{st.book=b;sunStart(100)});return}need(M).then(()=>{if(!ready(M)){st.phase='rest';hud();return}bal-=bet*COST[M];st.win=null;won=shown=0;st.hold=1;st.book=draw(M);st.at=0;hud();sunStart(100)})}
const PAY={cactus:[.1,.2,.5],flower:[.1,.2,.5],bell:[.1,.3,.6],pumpkin:[.1,.3,.8],melon:[.2,.4,1],pot:[.2,.5,1.5],lantern:[.3,.7,2.5],boot:[.4,1.2,5]};
function payOf(board){let tot=0,cells=new Set,kinds=[];for(const n of NAMES){let ways=1,k=0,mine=[];for(let c=0;c<5;c++){let w=0,here=[];board[c].forEach((s,r)=>{if(s.n==n||s.n=='gold'){w+=s.n=='gold'?s.m:1;here.push(c*4+r)}});if(!w)break;ways*=w;k++;mine.push(...here)}
    if(k>=3){const pay=ways*PAY[n][k-3];tot+=pay;mine.forEach(i=>cells.add(i));kinds.push({pay,ways,n,k,cells:new Set(mine),row:mine.find(i=>i>>2==2)%4})}}
  if(!tot){let m=0,mine=[];board.forEach((c,i)=>c.forEach((s,r)=>{if(s.n=='gold'){m+=s.m;mine.push(i*4+r)}}));if(m){tot=m*.1;mine.forEach(i=>cells.add(i));kinds.push({pay:tot,ways:m,n:'gold',k:mine.length,cells:new Set(mine),row:mine[0]%4,col:mine[0]>>2})}} 
  return{tot,cells,kinds:kinds.sort((a,b)=>b.pay-a.pay)}}
function evaluate(ev){const{tot,cells,kinds}=payOf(st.board);if(ev&&Math.abs(tot*10-ev.pay)>.01&&!st.book.events.at(-1).maxWin)console.error('board pays',tot,'book says',ev.pay/10);if(ev&&tot*10>ev.pay+.01){kinds.length=1;kinds[0].pay=ev.pay/10;kinds[0].ways=1}won=(ev?ev.pay/10:tot)*own();st.win=tot?{cells,kinds,t0:now}:null;st.bigDust=0}

let ill=0;const dead=()=>{if(st.dead)return;st.dead=1;auto=0;if(later){clearTimeout(later);later=0}NET.fatal={head:'SOMETHING WENT WRONG',text:'Your bet is safe. Please reload: a run that was not finished will be finished then.',retry:1};lost()},
broke=(e,once)=>{ERR.n++;if(!ERR.at.round)console.error('drawing','round',e);ERR.at.round=(ERR.at.round||0)+1;if(once||++ill>30)dead()};
function tick(ms){if(!st.dead){const R=st.round;try{step(ms);ill=0}catch(e){broke(e,st.cueing||R&&!st.round);st.cueing=0}}frame()}
function step(ms){if(hush&&now>=hush){hush=0;hud()}ms=Math.max(0,ms)*(st.rush?3:1);{const R=st.round;if(R&&!R.ev){const x=now+ms-R.t0-165*st.k;if(x>0){R.t0+=x;st.backAt+=x;R.held=(R.held||0)+x}}}{const R=st.round,te=R&&R.tease&&!st.rush&&now-R.t0>R.reveal*st.k-250,sl=R&&R.slow&&!st.rush&&(R.hit==2||R.hit==3&&now-R.t3<90),on=te||sl;if(sl)ms*=.34;st.zoom=(st.zoom||0)+((on?1:0)-(st.zoom||0))*(1-Math.pow(.86,ms/(sl?5:16.7)))}now+=ms;if(st.cues?.length){const d=st.cues.filter(x=>x[0]<=now);if(d.length){st.cues=st.cues.filter(x=>x[0]>now);st.cueing=1;d.forEach(x=>x[1]());st.cueing=0}}if(st.autoAt&&auto&&now>st.autoAt&&!PG.isOpen())go();
  if(st.phase!='run'&&shown!=won){const u=cl(Math.max(0,now-st.countAt)/(st.sun&&!st.sun.out?st.sun.look*.6:isBig()?[5400,3300,2500][tier()]:quiet()?1500:won>=5*own()?1100:450));shown=u<1?won*(1-(1-u)**(isBig()?1.5:3)):won;if(NET.replay)hud()}st.shake*=Math.pow(.9,ms/16.7);
  if(!st.round){
    if(!st.win&&!st.sun&&now>(st.next||0)){st.next=now+500+rint(700);const c=rint(5),r=rint(4),s=st.board[c]?.[r];if(s&&s.n!='gold')st.board[c][r]={...s,act:'hop',at:now,flip:rint(2)}}}
  advance()}

let last=0;function loop(t){requestAnimationFrame(loop);const ms=Math.min(40,t-last);last=t;tick(ms)}

 

const linked=NET.init(),WIDE=innerWidth/innerHeight>=1.3,FIRST=[...V.STILLS.filter(n=>n!='stage'||!WIDE),...(WIDE?['stagew']:[]),'poses','head'];

const NEED=['idle','run','wind','brake',...NAMES,'sun','dust','splash'];

const SUN=['goldrise','wall',WIDE?'stagewsun':'stagesun','sunset'],REST=[...NAMES.map(n=>n+'smash'),'goldrise',...NAMES.map(n=>n+'win'),'gold+','water','look0','look1',...SUN.slice(1),'sunwin','meadow','sulk','bird','cards','cloud3','cloud4','cloud5',...(WIDE?['stage','stagesun']:['stagew','stagewsun'])];

const SHOW=REST.filter(n=>n!='cards'&&!/^cloud/.test(n)&&!(WIDE?['stage','stagesun']:['stagew','stagewsun']).includes(n));

const strip=n=>V.STILLS.includes(n)||/^(stage|cloud|head|wall)/.test(n)?load(n).then(()=>V.still(n,A[n])):grab(n).then(b=>n=='poses'?V.poses(b):V.cut(n,b));
const blob=(u,k=0)=>fetch(u+(k?'?'+k:'')).then(r=>{if(!r.ok)throw 0;return r.blob()}).catch(()=>new Promise(r=>setTimeout(r,Math.min(3000,700*(k+1)))).then(()=>blob(u,k+1)));
const look=k=>blob(`assets/look_${k}.webp`).then(b=>{came=Date.now();return V.lookPage(k,b)});
const doing={},job=n=>doing[n]??=(CLIPS[n.replace('+','')]?CLIPS[n.replace('+','')].art():/^look\d/.test(n)?look(+n.slice(4)):n=='cards'?load(n):strip(n)).then(()=>{here[n]=here[n.replace('+','')]=1;lately=Date.now()});
Object.keys(CLIPS).forEach(boxIn);
FIRSTN=FIRST.length;{const end=patience();await Promise.all([...FIRST.map(strip),Promise.race([document.fonts.load('20px Lil').catch(()=>0),new Promise(r=>setTimeout(r,20000))])]);end()}
const full=Promise.all(NEED.map(n=>strip(n).then(()=>{lately=Date.now();if(n=='idle')st.backAt=now-58/.024}))).then(()=>{all=1;PG.paint(V.thumb);if(O)hud()});

const looks=full.then(async()=>{soundLate('plains');const row=[...REST],by=async()=>{while(row.length)await Promise.race([job(row.shift()),new Promise(r=>setTimeout(r,8000))])};await Promise.all([by(),by(),by(),by()]);PG.paint(V.thumb);soundLate('music');for(let k=2;k<V.LOOK;k+=3)await Promise.race([Promise.all([k,k+1,k+2].filter(k=>k<V.LOOK).map(look)),new Promise(r=>setTimeout(r,8000))])}),clips=looks.then(()=>Promise.all(Object.keys(CLIPS).map(n=>CLIPS[n].film()?.catch?.(()=>0))));

const B=a=>a.map(s=>s.split(' ').map(n=>({n,m:1})));
st.board=B(['pumpkin melon boot lantern','bell sun flower pumpkin','boot flower pot melon','lantern pumpkin bell boot','pot melon cactus flower']);
pick=keep('pick')??2;st.turbo=!!keep('turbo');
await linked;if(NET.levels){BETS=NET.levels;bal=NET.bal;bet=NET.bet}else if(NET.fatal)bal=0;
resize();sayAll(document.body);
addEventListener('resize',resize);
 
const card=(end)=>{const R=NET.rep,m=R.mode,c=R.cost||price(m),x=R.payoutMultiplier/100,n=v=>v.toLocaleString('en-US',{maximumFractionDigits:2})+'x',name=m=='SUNSET'?'SUNSET RUN':m=='BIG_SUNSET'?'BIG SUNSET':/^RED/.test(m)?'SEES RED, TRAIL '+m.slice(-1):'TRAIL '+m.slice(-1);
  const rows=[['Mode',name],['Base Bet',money(NET.bet)],['Cost Multiplier',n(c)],['Total Bet Cost',money(NET.bet*c)],['Payout Multiplier',n(x)],['Total Win',money(NET.bet*x)]];$('mini').innerHTML=rows.slice(0,5).map(([a,b])=>`<p><b>${a}</b><span>${b}</span></p>`).join('')+'<p><b>Win</b><span id="mw"></span></p>';sayAll($('mini'));
  PG.replay({rows,end,on:()=>{$('mini').hidden=false;hud();rerun(R,m,NET.bet)}})};
const replayEnd=()=>{$('mini').hidden=true;card(1)};

{const b=$('rsnd'),show=()=>{b.classList.toggle('mute',!SFX.on);b.setAttribute('aria-pressed',''+!!SFX.on)};show();b.onclick=e=>{e.stopPropagation();setSound(!SFX.on);show();b.blur()}}
if(NET.fatal)lost();else if(NET.rep){bet=NET.bet;const e=NET.rep.events[0];if(e.trail!=null)pick=e.trail;hud();card()}else if(NET.resume)resume();
live=1;$('load').classList.add('gone');setTimeout(()=>$('load').remove(),450);last=performance.now();requestAnimationFrame(loop);
