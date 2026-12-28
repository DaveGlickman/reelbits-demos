

import {AT,POSE} from './atlas.js';
const BM={},PO={},PIC={},LP=6,PG=[],PB=[];let shown=0;
const PIECES='pumpkin melon boot lantern pot bell cactus flower sun'.split(' ');
export const STILLS='stage troughw trough4 sign gold print cloud0 cloud1 cloud2'.split(' '),STRIPS=Object.keys(AT).filter(n=>n!='look');
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;


const open_=b=>createImageBitmap(b).catch(()=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(b)}));
export async function cut(n,file){const a=AT[n],o=[],s=await open_(file);for(let i=0;i<a.n;i++)o.push(await createImageBitmap(s,i%a.cols*a.w,(i/a.cols|0)*a.h,a.w,a.h));s.close?.();BM[n]=o}
export async function still(n,im){if(n=='wall')im=await createImageBitmap(im);PIC[n]=im;if(n=='wall'&&innerWidth>innerHeight*.93)soft();if(n=='sign'){const c=document.createElement('canvas');c.width=507;c.height=250;c.getContext('2d').drawImage(im,0,im.naturalHeight*.09,im.naturalWidth,im.naturalHeight*.74,0,0,507,250);PIC.sign=c}}

export async function poses(file){const s=await open_(file);for(const n in POSE)PO[n]=await createImageBitmap(s,POSE[n],0,AT[n].w,AT[n].h);s.close?.()}

export const LOOK=20,lookPage=(k,b)=>{PB[k]=b;return k<2?page(k)?.p:0};
function page(k){if(!PB[k])return null;if(PG[k])return PG[k];const e=PG[k]={};e.p=createImageBitmap(PB[k]).then(b=>{if(PG[k]===e)e.b=b;else b.close()}).catch(()=>{PG[k]=null});return e}
function film(i,keep){const k=i/LP|0;if(!keep)for(let j=2;j<LOOK;j++)if(PG[j]&&(j<k-1||j>k+2)){PG[j].b&&PG[j].b.close();PG[j]=null}page(k);page(k+1);page(k+2)}
export const has=n=>!!BM[n],pic=n=>PIC[n];
export const filmReady=()=>Promise.all([...Array(LOOK).keys()].map(k=>page(k)?.p));

 
export const V={u:1,H:745,W:430,cx:215,z:1};

export function lay(W,H,bar){const wide=W/H>=1.3;if(wide){const u=H/500,h=500,TH=bar/u,tt=h-TH-21,top=131;Object.assign(V,{wide,u,H:h,W:W/u,cx:W/u/2,z:.6,k:.638,sh:58,TH,tt,top,bot:tt-3,hill:92})}
  else{const u=W/430,h=H/u,s=h<800,TH=bar/u,tt=h-TH-26,top=h<700?Math.max(150,h*.3):s?224:246;Object.assign(V,{wide,u,H:h,W:430,cx:215,z:1,k:430/941,sh:s?38:14,TH,tt,top,bot:tt-5,hill:top-(s?54:50)})}V.p=(V.bot-V.top)/4;return V}
const TX=[[100,284,471,663,845],[116,293,472,649,822]];
export const trailX=(c,y)=>V.wide?V.cx+(c-2)*119.7:mix(TX[1][c],TX[0][c],cl((y-V.top)/(V.bot-V.top)))*V.k,foot=r=>V.top+(r+1)*V.p-2;
const size=n=>{const a=AT[n];return V.wide?.92*Math.min(106/a.rw,(V.p+9)/a.rh):Math.min(76/a.rw,(V.p-3)/a.rh)};

 

const BT=[0,70,150,270,400,500,600,720];
export const RUNS={quick:{go:190,rd:700,br:250,lp:290},scrape:{go:820,rd:700,br:250,lp:290},proud:{go:190,rd:720,br:830,lp:330},skid:{go:190,rd:470,br:560,lp:290},through:{go:190,rd:900,br:0,lp:0}};
for(const r of Object.values(RUNS)){r.stop=r.go+r.rd;r.leap=r.stop+r.br;r.gone=r.leap+r.lp}
const runP=u=>u<0?0:u>1?1:.55*u*u+.45*u;
export function bullY(R,t){const s=RUNS[R.kind],a=V.bot-26;if(t<s.go)return V.hill;
  if(R.kind=='through')return mix(V.hill,V.H+330,((t-s.go)/s.rd)**1.55);
  const y1=R.kind=='skid'?mix(V.hill,a,.52):a;if(t<s.stop)return mix(V.hill,y1,runP((t-s.go)/s.rd));
  return mix(y1,V.tt+WD(),1-(1-cl((t-s.stop)/(R.kind=='skid'?520:Math.min(450,s.br*1.3))))**2.2)}
const WD=()=>V.wide?11:14,bullH=y=>V.z*mix(176,284,cl((y-V.hill)/(V.tt+WD()-V.hill),0,1.75));
const bullX=(c,y)=>{const h=bullH(y),e=cl((y-V.hill)/(V.top+V.p-V.hill)),x=cl(trailX(c,y),h*.4,V.W-h*.4);return mix(V.cx,x,e*e*(3-2*e))};

export const reaches=(y,r)=>y>foot(r)-V.p*.34;
const G=5200;export const fall=r=>Math.sqrt(2*(foot(r)+90)/G)*1000;

 
let g,now,st,C;
export function use(c){C=c;st=c.st}
function dr(n,i,x,y,s,flip){const a=AT[n];i=cl(i|0,0,a.n-1);let im;
  if(n=='look'){i=Math.min(i,117);film(i,C.keep);let e=PG[i/LP|0];if(!e?.b){i=shown;e=PG[i/LP|0]}if(!e?.b)return;shown=i;g.drawImage(e.b,i%LP*a.w,0,a.w,a.h,x-a.ax*s,y-a.ay*s,a.w*s,a.h*s);return}
  im=BM[n]?.[i]||PO[n];if(!im)return;if(flip){g.save();g.translate(x,0);g.scale(-1,1);g.drawImage(im,-a.ax*s,y-a.ay*s,a.w*s,a.h*s);g.restore()}else g.drawImage(im,x-a.ax*s,y-a.ay*s,a.w*s,a.h*s)}
let blob;function shadow(x,y,w,al=.34){if(w<2||al<=0)return;if(!blob){blob=document.createElement('canvas');blob.width=blob.height=128;const b=blob.getContext('2d'),q=b.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(84,38,24,1)');q.addColorStop(.6,'rgba(84,38,24,.75)');q.addColorStop(1,'rgba(84,38,24,0)');b.fillStyle=q;b.fillRect(0,0,128,128)}
  g.save();g.globalAlpha=al;g.drawImage(blob,x-w/2,y-w*.13,w,w*.26);g.restore()}
export function text(s,x,y,z,f='#fff2d2',lw=.2){if(!(z>.5))return;g.font=z+'px Lil';g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';g.lineWidth=z*lw;g.strokeStyle='#3a1a10';g.strokeText(s,x,y+z*.05);g.fillStyle=f;g.fillText(s,x,y)}


let ground,key='',dull,again=0,bad='';const BL=24;

const shade=i=>{if(!dull){dull=document.createElement('canvas');dull.width=i.width;dull.height=i.height;const d=dull.getContext('2d');d.drawImage(i,0,0);d.globalCompositeOperation='source-atop';d.fillStyle='rgba(58,34,22,.55)';d.fillRect(0,0,i.width,i.height)}return dull};
function base(dpr){const k=[V.u,V.H,V.W,dpr,C.pick,C.eve,C.red,C.sun?1:0,C.wait?1:0,PIC.stage?1:0,PIC.stagesun?1:0,PIC.stagew?1:0,PIC.stagewsun?1:0].join();if(k==key||ground&&k==bad&&now<again)return ground;key=k;const s=ground||(ground=document.createElement('canvas')),B=BL*dpr,gw=Math.round(V.W*V.u*dpr),gh=Math.round(V.H*V.u*dpr);if(!s.isConnected){s.id='g';document.getElementById('c').before(s)}s.width=gw+2*B;s.height=gh+2*B;s.style.width=s.width/dpr+'px';s.style.height=s.height/dpr+'px';const o=g;g=s.getContext('2d');g.save();g.translate(B,B);g.beginPath();g.rect(0,0,gw,gh);g.clip();g.scale(V.u*dpr,V.u*dpr);g.imageSmoothingQuality='high';
  const dusk=C.eve&&(V.wide?PIC.stagewsun:PIC.stagesun),i=dusk||(V.wide?PIC.stagew:PIC.stage),yc=600,y1=yc*V.k-V.sh;
  if(V.wide){g.fillStyle='#8cc152';g.fillRect(0,0,V.W,V.H);if(i){const w=i.naturalWidth*V.k,x=V.cx-w/2,h=941*V.k;for(const s of[-1,1])if(x>0){g.save();g.translate(s<0?x+.5:x+w-.5,0);g.scale(-1,1);g.drawImage(i,s<0?0:-w,-V.sh,w,h);g.restore()}g.drawImage(i,x,-V.sh,w,h)}}
  else if(!i){g.fillStyle='#8cc152';g.fillRect(0,0,V.W,V.H)}else{g.drawImage(i,0,0,941,yc,0,-V.sh,430,yc*V.k);g.drawImage(i,0,yc-1,941,1290-yc,0,y1-.5,430,V.H-y1)}
  {const c=C.pick,a=V.top-6,b=V.H-20,w0=V.wide?48:37,w1=V.wide?48:39;g.save();g.beginPath();g.moveTo(trailX(c,a)-w0,a);g.quadraticCurveTo(trailX(c,a),a-34,trailX(c,a)+w0,a);g.lineTo(trailX(c,b)+w1,b);g.lineTo(trailX(c,b)-w1,b);g.closePath();g.clip();g.globalCompositeOperation='soft-light';const q=g.createLinearGradient(0,a-30,0,a+60);q.addColorStop(0,'rgba(238,158,10,0)');q.addColorStop(1,C.red?'rgba(255,70,20,.85)':'rgba(238,158,10,.95)');g.fillStyle=q;g.fillRect(0,a-40,430,b);g.restore()}
  if(C.eve&&!dusk){g.globalCompositeOperation='multiply';const q=g.createLinearGradient(0,0,0,V.H);q.addColorStop(0,'#8a5fb4');q.addColorStop(.26,'#ff9a6a');q.addColorStop(1,'#e88a78');g.fillStyle=q;g.fillRect(0,0,V.W,V.H);g.globalCompositeOperation='source-over'}
  for(let c=0;c<5;c++){const on=c==C.pick,x=trailX(c,V.top),y=V.top-(V.wide?25:17),w=on?84:74,h=w*250/507;const off=C.wait&&!on,ink=on?'#ffd23c':off?'#a8957c':'#fff2d2';g.drawImage(off?shade(PIC.sign):PIC.sign,x-w/2,y-h/2,w,h);const [m,od]=C.signs[c];text(m,x,y+1,on?20:17,ink);if(!C.sun)text(od,x,y+(on?13:12),on?11:10,ink,.24)}
  g.restore();g.drawImage(s,B,B,2,gh,0,B,B+1,gh);g.drawImage(s,B+gw-2,B,2,gh,B+gw-1,B,B+1,gh);g.drawImage(s,0,B,s.width,2,0,0,s.width,B+1);g.drawImage(s,0,B+gh-2,s.width,2,0,B+gh-1,s.width,B+1);g=o;return ground}
const step=(t,l)=>{for(const[f,d]of l){if(t<d)return f;t-=d}return-1};
const REST=[[9,70],[8,80],[10,120],[11,70],[10,90],[11,60]],LANDS=[[7,50],[8,70],[9,60],[10,70]];
function goldPrint(s,x,y,t){const w=V.wide?84:80,k=s.act=='gold'?t*20|0:s.act=='grow'?4+(t*16|0):11;if(has('goldrise'))dr('goldrise',Math.min(11,k),x,y-V.p*.42+w*AT.goldrise.rh/AT.goldrise.rw/2,w/AT.goldrise.rw);else{const i=PIC.gold,h=w*i.naturalHeight/i.naturalWidth;g.drawImage(i,x-w/2,y-V.p*.42-h/2,w,h)}
  if((s.act!='gold'&&s.act!='grow')||t>.3)NUM.push([s.m>1?'x'+s.m:'WILD',x,y-V.p*.42+(s.m>1?10:7),(s.m>=100?25:s.m>1?30:20)*(1+.6*cl(1-(t-.3)/.2)*(s.act=='gold'||s.act=='grow'?1:0))])}
const NUM=[];

const DK={};function dark(n,x,y,s){const a=AT[n];if(!DK[n]){const c=DK[n]=document.createElement('canvas');c.width=a.w;c.height=a.h;const q=c.getContext('2d');q.drawImage(BM[n][11],0,0);q.globalCompositeOperation='source-atop';q.fillStyle='rgba(84,42,28,.44)';q.fillRect(0,0,a.w,a.h)}g.drawImage(DK[n],x-a.ax*s,y-a.ay*s,a.w*s,a.h*s)}
function cell(c,r){const s=st.board[c]?.[r];if(!s||s.act=='wait')return;const y=foot(r),x=trailX(c,y),t=(now-(s.at||0))/1000/st.k;
  if(s.act=='print'){const i=PIC.print,w=56,h=w*i.naturalHeight/i.naturalWidth;g.drawImage(i,x-w/2,y-V.p*.4-h/2,w,h);return}
  if(s.n=='gold'){goldPrint(s,x,y,t);return}
  const k=size(s.n),h2=AT[s.n].rh*k/2;
  if(s.act=='drop'){if(t<0)return;const f=fall(r)/1000;if(t<f){const py=-90+G*t*t/2;shadow(x+3,y-3,30+40*t/f,.3*t/f);dr(s.n,t<f*.45?[5,6][(t*18|0)%2]:6,x,py-h2,k);return}const q=step((t-f)*1000,LANDS);if(q>=0){shadow(x+3,y-3,70);dr(s.n,q,x,y,k);return}}
  shadow(x+3,y-3,70);const w=C.kind();if(w&&!w.cells.has(c*4+r)){dr(s.n,11,x,y,k);const z=cl(C.winT(0)/160,0,1);if(C.first()||z>=1){g.globalAlpha=C.first()?z:1;dark(s.n,x,y,k);g.globalAlpha=1}return}
  if(w&&w.cells.has(c*4+r)){const z=C.winT(c)-(r%2)*45,n=s.n+'win';if(z>=0&&has(n)){const i=r%2?z/70:z<430?z/62:z<560?6.95:(z-128)/62;if(i<12){dr(n,i,x,y,k*1.08*AT[s.n].rw/AT[n].rw0);return}}else if(z>=0&&z<520){dr(s.n,Math.max(0,step(z,[[1,90],[2,130],[8,90],[9,90],[10,120]])),x,y,k);return}}
  if(s.n=='sun'&&st.sunHit&&has('sunwin')){const i=(now-st.sunHit-c*45)/72;if(i>=0){const j=i<12?i:4+(i-12)%4;dr('sunwin',j,x,y,k*1.12*AT.sun.rw/AT.sunwin.rw0);return}}
  if(s.act=='hop'){const q=step(t*1000*st.k,REST);if(q>=0){dr(s.n,q,x,y,k);return}}
  dr(s.n,11,x,y,k)}

function fly(p,top){const t=(now-p.at)/1000/st.k,y=foot(p.r),x=trailX(p.c,y),k=size(p.n);if(p.smash){if(top)return;const i=t*22,n=p.n+'smash';if(i<12)has(n)?dr(n,i,x,y,k*1.12):dr('dust',i,x,y,k*1.5);return}
  if(t<.085){if(top)return;shadow(x+3,y-3,70);dr(p.n,t<0?11:t<.042?0:1,x,y,k);return}
  const w=t-.085,py=y-p.up*w+1500*w*w,px=x+p.v*w;if(!top){if(w<.5)shadow(px+3,y-3,70-60*w,.3*(1-w*1.6));return}
  if(w<.05)dr(p.n,2,px,py,k);else dr(p.n,3+((w-.05)*15|0)%4,px,py-AT[p.n].rh*k/2,k)}
export function toss(o,c,r,lane){const d=Math.abs(c-lane),a=Math.random,near=d==1;st.fly.push(d==0&&has(o.n+'smash')?{n:o.n,c,r,at:now,smash:1}:{n:o.n,c,r,at:now+(d==0?0:near?50+a()*40:120+(d-2)*45+a()*40)*st.k,v:(d==0?(a()<.5?-1:1)*60:Math.sign(c-lane)*(near?150:85)*(1+.5*a())),up:720+260*a()+(near?120:0)})}
export const puff=(n,x,y,s,fps=24,wait=0)=>st.puffs.push({n,x,y,s,fps,at:now+wait*st.k});
function puffs(n){for(const p of st.puffs)if(p.n==n){const i=(now-p.at)/1000/st.k*p.fps;if(i>=0&&i<12)dr(n,i,p.x,p.y,p.s*V.z)}}
const S0=8,FPS=24;

export function trace(R,t,n){now=n;const s=RUNS[R.kind];if(t>s.go&&t<(R.kind=='through'?s.gone:s.stop)){const i=((t-s.go)/1000*FPS|0),p=(S0+i)%12;if(i!==R.pi){R.pi=i;const y=bullY(R,t);if((p==0||p==1||p==6||p==7)&&y<V.bot+10){const h=bullH(y),d=p<2?(p?1:-1):p==6?-.4:.4;puff('dust',bullX(R.c,y)+d*h*.2,y+2,h/1000);R.steps=(R.steps||0)+1;return'step'}}}
  if(s.br&&t>=s.stop&&!R.sk){R.sk=1;const y=bullY(R,t),L=R.kind=='skid'?[[40,-1],[210,1.1],[400,-1.1]]:[[30,-1],[150,1.1],[290,-1.1]];
    for(const[w,d]of L){const yy=bullY(R,s.stop+w);puff('dust',bullX(R.c,yy)+d*bullH(yy)*.33,yy+5,.33,18,w)}for(const d of[-1,1])puff('splash',bullX(R.c,V.tt)+d*98*V.z,V.tt+WD()+9*V.z,.33,20,s.stop+(R.kind=='skid'?330:170)-t);wet=now+(s.stop+(R.kind=='skid'?330:170)-t)*st.k;return'skid'}
  if(R.kind=='through'&&!R.sk&&bullY(R,t)>V.tt-6){R.sk=1;for(const d of[-1,1])puff('splash',bullX(R.c,V.tt)+d*98*V.z,V.tt+WD()+9*V.z,.36,20);wet=now;return'skid'}}
const idleF=t=>{const f=((t*.024%58)+58)%58;return f<29?f:58-f};
const hs=()=>150*V.z/AT.idle.h,rs=()=>176*V.z/600,LEN=117/24*1000;

function hillNow(){const u=now-st.backAt;if(st.show&&now>=st.show.at){const v=now-st.show.at;if(st.show.n=='look'&&v<LEN&&PG[0]?.b&&PG[1]?.b)return['look',v*.024,hs()*.9];if(st.show.n=='sulk'&&has('sulk')){const q=step(v,SULK);if(q>=0)return['sulk',q,hs()*AT.idle.rh/AT.sulk.rh]}}return['idle',idleF(u),hs()]}
const SULK=[[0,110],[1,90],[2,130],[3,110],[4,100],[5,100],[6,560],[7,170],[8,620],[9,120],[10,110],[11,120]];
export const leaveFrom=()=>{const[a,b]=hillNow();return{n:a,i:b}};
function onHill(n,i,s){shadow(V.cx,V.hill-2,120*V.z,.3);dr(n,i,V.cx,V.hill,s)}
function him(top){const R=st.round;
  if(R){const s=RUNS[R.kind],t=(now-R.t0)/st.k,F=R.from;
    if(t<s.go){if(top)return;
      if(R.held&&!R.ev){const f=(R.held*.024)%16;onHill('wind',30+(f<8?f:16-f),hs());return}
      if(t<95&&F){const q=1-t/95;if(F.n=='look')onHill('look',F.i*q,hs()*.9);else if(F.n=='sulk')onHill('sulk',mix(11,F.i,q),hs()*AT.idle.rh/AT.sulk.rh);else onHill('idle',mix(29,F.i,q),hs());return}
      if(t<s.go-95){onHill('wind',R.kind=='scrape'?(t-95)*45/(s.go-190):38+(t-95)*.1,hs());return}onHill('run',t<s.go-48?2:3,rs());return}
    if(t<s.leap||R.kind=='through'&&t<s.gone){const y=bullY(R,t),h=bullH(y),k=h/600,x=bullX(R.c,y),near=R.kind=='through'&&y>V.bot-4;if(near!=!!top)return;if(!near)shadow(x,y-3,h*.82,.36);
      if(t<s.stop)dr('run',(S0+((t-s.go)/1000*FPS|0))%12,x,y+4*k,k);else{const e=t-s.stop,z=R.kind=='skid'?.72:R.kind=='proud'?1:.62;let i=0;while(i<7&&e>=BT[i+1]*z)i++;if(R.kind!='proud')i=Math.min(i,4);dr('brake',i,x,y,k)}return}
    if(t<s.gone){if(!top)return;const u=(t-s.leap)/s.lp,k=mix(284*V.z,V.H*1.05,u*u)/600,x=bullX(R.c,V.tt);dr('run',u<.16?3:u<.34?8:u<.6?9:10,x,V.tt+WD()-Math.sin(Math.min(1,u*1.25)*Math.PI*.62)*95*V.z+u*u*u*V.H*.83,k);return}}
  if(top||now<st.backAt)return;if(st.away){if(st.away==1)onHill('run',2,rs());return}const u=(now-st.backAt)/1000; 
  if(u<.42){const j=u/.42,y=V.hill+(150-Math.sin(j*Math.PI*.6)*158)*V.z;g.save();g.beginPath();g.rect(0,-60,V.W,60+mix(V.hill-32,V.hill+20,cl((j-.45)*2.4)));g.clip();dr('run',j<.35?9:j<.75?10:11,V.cx,Math.min(y,j>.75?V.hill:1e9),rs());g.restore();return}
  if(u<.5){onHill('run',2,rs());return}if(u<.57){onHill('run',7,rs());return}const[a,b,s]=hillNow();onHill(a,b,s)}

const SKY=[[0,40,-6,.40,3.1],[1,250,34,.36,4.4],[2,360,6,.42,5.6],[1,520,2,.3,3.7],[2,150,52,.3,4.9]];
function sky(){const D=C.eve?3:0,top=V.top*(V.wide?.52:.4);for(const[i,x,y,s,v]of SKY){const p=PIC['cloud'+(i+D)];if(!p)continue;const w=p.naturalWidth*s,h=p.naturalHeight*s,L=Math.max(620,V.W+190)+w,X=((x+now/1000*v)%L+L)%L-w;g.drawImage(p,X,Math.min(y,top-h),w,h)}}

const bx=()=>V.cx+107;let bd={m:'off',at:0};
export const birdOut=()=>{bd={m:'off',at:now||0}};
function bird(){if(!has('bird'))return;const a=AT.bird,k=30*(V.wide?.85:1)/a.rh,crest=V.hill-6+((bx()-V.cx)/215)**2*30,run=st.round,calm=!run&&!st.sun&&!C.kind()&&now>st.backAt+1500,m=bd.m;let u=now-bd.at;
  if(u<0){bd.at=now;u=0}
  if(m=='off'){if(calm&&u>2600)bd={m:'in',at:now};return}
  if(m=='in'){const q=cl(u/1300);if(run&&q<1){bd={m:'out',at:now-260,x:mix(V.W+40,bx(),q),y:0};return}const e=1-(1-q)**1.6,x=mix(V.W+40,bx(),e),y=mix(crest-86,crest,q*q*(1.6-.6*q))-Math.sin(q*9)*4*(1-q);dr('bird',q>.86?4:[0,1,2,3][(u/62|0)%4],x,y,k,true);if(q>=1)bd={m:'on',at:now};return}
  if(m=='on'){if(run&&now-run.t0>0){bd={m:'out',at:now};u=0}else{const z=u%5200;shadow(bx(),crest-1,20,.28);const i=u<110?5:z<900?6:z<2100?7:z<2500?6:z<2680?8:z<2800?6:z<2980?8:z<3500?6:z<4300?7:6;dr('bird',i,bx(),crest,k,z<900||z>3500);return}}
  u=now-bd.at;if(u<150){shadow(bx(),crest-1,20,.28);dr('bird',9,bx(),crest,k,true);return}if(u<230){dr('bird',10,bx(),crest,k);return}
  const w=(u-230)/1000,x=(bd.x||bx())+w*(70+110*w),y=crest-w*150+w*w*40;if(x>V.W+40){bd={m:'off',at:now};return}dr('bird',w<.09?11:[0,1,2,3][(u/48|0)%4],x,y,k)}
let gt='';
export function back(ctx,dpr,n,cam){g=ctx;now=n;if(C.net('ground',ctx,()=>base(dpr))){bad=key;key='';again=now+500}g=ctx;const G0=ground;g.setTransform(1,0,0,1,0,0);const z=V.u*dpr;g.clearRect(0,0,g.canvas.width,g.canvas.height);g.imageSmoothingQuality='high';
  g.save();g.setTransform(z,0,0,z,0,0);cam.go(g);{const m=g.getTransform(),T=cam.on?`matrix(${m.a/z},0,0,${m.d/z},${m.e/dpr},${m.f/dpr})`:'none';if(T!=gt)G0.style.transform=gt=T}C.net('sky',g,sky);C.net('water',g,()=>trough(0));
  st.fly=st.fly.filter(p=>now-p.at<1500*st.k);st.puffs=st.puffs.filter(p=>(now-p.at)/1000/st.k*p.fps<12);
  const R=st.round,hill=!R||(now-R.t0)/st.k<RUNS[R.kind].go||now>=st.backAt;C.net('bird',g,bird);if(hill)C.net('him',g,()=>him(false));
  for(let r=0;r<4;r++){for(const p of st.fly)if(p.r==r)C.net('pieces',g,()=>fly(p,false));for(let c=0;c<5;c++)C.net('pieces',g,()=>cell(c,r))}
  C.net('puffs',g,()=>puffs('dust'));if(!hill)C.net('him',g,()=>him(false));for(const p of st.fly)C.net('pieces',g,()=>fly(p,true));
  if(C.eve&&C.sun)C.net('count',g,count);C.net('sums',g,()=>{while(NUM.length)text(...NUM.shift(),'#ffd23c');sums()});if(C.wait||C.hint&&now%1500<1150)text(C.wait?'LOADING...':'TAP A TRAIL',V.wide?(trailX(0,V.top)<205?V.W-92:98):74,V.wide?(trailX(0,V.top)<205?52:106):118,V.wide?18:17,'#ffd23c');g.restore();
  g.save();g.setTransform(z,0,0,z,0,0);trough(1);puffs('splash');g.restore()}


let wet=-1e9,drift=0,seen=0;export const splashAt=t=>{wet=t};
function trough(front){const i=PIC.trough4,b=PIC.troughw;if(!i||!b)return;const k=V.wide?.23:.28,w=2048*k,y=V.tt-3,yw=y+18*k,hw=47*k,yf=yw+hw,hf=34.67*k,z=now-wet,n=z<0||z>1150?0:z<300?3:z<620?2:z<900?3:1;
  if(!front){drift+=Math.min(60,Math.max(0,now-seen))/1000*(n?46:9);seen=now}
  const tile=(sy,sh,Y,h,o)=>{for(let x=(((o||0)%w)+w)%w-w;x<V.W;x+=w)g.drawImage(i,0,sy,2048,sh,x,Y,w+.4,h)};
  if(!front){tile(0,18,y,18*k+.5);tile(52.7+53.33*n,52.6,yw,hw+.5,drift);return}
  g.save();g.beginPath();g.rect(0,yw+hw*.62,V.W,hw);g.clip();tile(52.7+53.33*n,52.6,yw,hw+.5,drift);g.restore();
  const Y0=yf+hf*.8,W=b.naturalWidth,q=66*(V.wide?.5:.62),bw=W*(V.wide?.5:.62);for(let x=V.cx-bw/2-Math.ceil((V.cx-bw/2)/bw)*bw;x<V.W;x+=bw-.5)for(let n=0,Y=Y0;Y<V.H;n++,Y+=q){if(n%2){g.drawImage(b,0,34,W,66,x,Y-.4,bw,q+.4);continue}g.save();g.translate(0,Y+q);g.scale(1,-1);g.drawImage(b,0,34,W,66,x,0,bw,q+.8);g.restore()}
  tile(18,34.4,yf,hf)}

export const above=n=>{const R=st.round;if(!R)return false;const s=RUNS[R.kind],t=(n-R.t0)/st.k;return t<s.gone+60&&(t>s.leap-20||R.kind=='through'&&t>s.go&&bullY(R,t)>V.bot-30)};
export function front(ctx,dpr,n){g=ctx;now=n;const z=V.u*dpr;g.setTransform(z,0,0,z,0,0);him(true)}

function sums(){const w=C.kind();if(!w)return;const z=C.winT(0)-150;if(z<0)return;const free=[...w.cells].filter(i=>st.board[i>>2]?.[i%4]?.n!='gold'),on=free.length?free:[...w.cells],last=Math.max(...on.map(i=>i>>2)),r=Math.min(...on.filter(i=>i>>2==last).map(i=>i%4)),q=cl(z/160),s=q<1?mix(20,34,q):mix(34,30,cl((z-160)/120)),m=C.sum(w);g.font=s+'px Lil';const hw=g.measureText(m).width/2+7,x0=trailX(last,foot(r)),x1=free.length?x0:x0+(last<4?1:-1)*(hw+(V.wide?30:23));text(m,cl(x1,hw,V.W-hw),foot(r)-V.p*(free.length?.03:.3),s,'#ffd23c')}

const THUMB={gold:['goldrise',11],ready:['idle',0],run:['run',8],leap:['run',9],back:['brake',7],bull:['brake',7]};
export function thumb(x,n,w,h){const[a,i]=THUMB[n]||[n,11];if(!BM[a]&&!PO[a]&&n!='gold')return 0;const o=g;g=x;if(!BM[a]&&!PO[a]){const p=PIC[n]||PIC.gold,k=Math.min(w/p.naturalWidth,h/p.naturalHeight)*.96;x.drawImage(p,(w-p.naturalWidth*k)/2,(h-p.naturalHeight*k)/2,p.naturalWidth*k,p.naturalHeight*k)}else{const b=AT[a],rw=b.rw||b.w,rh=b.rh||b.h,k=Math.min(w/rw,h/rh)*.96;dr(a,i,w/2+(b.rw?0:(b.ax-b.w/2)*k),h*.98,k)}g=o}

 
export const WAY={spring:140,dust:430,cover:650,open:730,out:560};
export function spring(ctx,dpr,t,n){const u=(t-WAY.spring)/480;if(u<0||t>WAY.cover+40)return;g=ctx;now=n;const z=V.u*dpr;g.setTransform(z,0,0,z,0,0);const q=Math.min(1.1,u),e=q**2.3,h=mix(176*V.z,V.H*1.68,e),y=mix(V.hill-88*V.z,V.H*.5,Math.min(1,q)**1.5)+h*.5-Math.sin(Math.min(1,q)*Math.PI)*30;dr('run',u<.16?3:u<.4?8:u<.68?9:10,V.cx,y,h/600)}


let SOFT=null;function soft(){if(SOFT||!PIC.wall)return SOFT;const a=AT.wall,c=document.createElement('canvas'),q=c.getContext('2d'),f=a.w*.14;c.width=a.w*a.cols;c.height=a.h*Math.ceil(a.n/a.cols);q.drawImage(PIC.wall,0,0);q.globalCompositeOperation='destination-out';
  for(let i=0;i<a.cols;i++)for(const[x,z]of[[i*a.w,(i*a.w)+f],[(i+1)*a.w,(i+1)*a.w-f]]){const l=q.createLinearGradient(x,0,z,0);l.addColorStop(0,'#000');l.addColorStop(.12,'#000');l.addColorStop(1,'transparent');q.fillStyle=l;q.fillRect(Math.min(x,z),0,f,c.height)}return SOFT=c}
export function curtain(ctx,dpr,t,shut,n){if(t<0||t>shut+640)return;now=n;const a=AT.wall,im=PIC.wall,W=V.W*V.u*dpr,H=V.H*V.u*dpr,at=t=>t<shut?Math.min(3,Math.max(0,t/55|0)):Math.min(11,4+(t-shut)/75|0);ctx.setTransform(1,0,0,1,0,0);if(!im){if(t>150&&t<shut+20){ctx.fillStyle='#ecd3a4';ctx.fillRect(0,0,W,H)}return}
  const cell=(m,i,x,y,w,h,turn)=>{ctx.setTransform(turn?-1:1,0,0,1,turn?x+w:x,y);ctx.drawImage(m,i%4*a.w,(i>>2)*a.h,a.w,a.h,0,0,w,h);ctx.setTransform(1,0,0,1,0,0)};
  if(W<H*.93){if(t<shut+600)cell(im,at(t),0,0,W+1,H);return}
  const k=Math.ceil(W/H/.53),m=soft();for(const o of[1,0])for(let c=o;c<k;c+=2){const h=H*[1.3,1.12,1.44,1.2,1.36,1.15][c%6],w=h*a.w/a.h,late=[14,0,34,20,6,28][c%6];if(t<shut||t-shut-late<600)cell(m,t<shut?at(t-late):at(Math.max(shut,t-late)),(c+.5)*W/k-w/2,H-h,w,h,'011010'[c%6]=='1')}}



const HEAD=[[1,430],[3,130],[2,130],[3,110],[4,150],[3,110],[2,120],[3,110],[4,170],[5,470],[6,560],[7,260],[8,9e9]],TAIL=[0,1,2,3,4,5,6,7],LAND=1610;
let MC=null; 
export const MEADOW=['lie_body','lie_face','lie_tail','border','petals'];
export function meadow(ctx,dpr,t,W,H,body,face,tail,border,pet,bg){g=ctx;g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingQuality='high';const iw=bg.naturalWidth,ih=bg.naturalHeight,wd=iw>ih,s=Math.max(W/iw,H/ih),X=(W-iw*s)/2+iw*s*(wd?.505:.515),B=Math.min(iw*s*(wd?.4:.93),W*.93),Y=(H-ih*s)*.4+ih*s*(wd?.885:.855),k=B/985,at=(x,y)=>[X+(x*.8-590)*k,Y+(y*.8-800)*k];
  let i=0,a=0;while(t>=a+HEAD[i][1]){a+=HEAD[i][1];i++}const f=HEAD[i][0],z=(t+500)%1500,ti=z<640?TAIL[z/80|0]:0;
  const key=[W,H,dpr].join();if(MC?.key!=key){const lay=(f,x0,y0,x1,y1)=>{x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));const c=document.createElement('canvas');c.width=Math.ceil((Math.min(W,x1)-x0)*dpr);c.height=Math.ceil((Math.min(H,y1)-y0)*dpr);c.x0=x0;c.y0=y0;const o=g;g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,-x0*dpr,-y0*dpr);g.imageSmoothingQuality='high';f();g=o;return c};
  MC={key,back:lay(()=>{g.save();g.globalAlpha=.3;g.fillStyle='#1f3d10';g.beginPath();g.ellipse(X,Y-52*k,B*.52,B*.07,0,0,7);g.fill();g.restore();},X-B*.54,Y-90*k,X+B*.54,Y+50*k),body:lay(()=>{const[x,y]=at(0,0);g.drawImage(body,x,y,1229*k,819*k)},...at(0,0),at(1536,0)[0],at(0,1024)[1]),front:lay(()=>{const row=(w,y,f)=>{const h=w*border.naturalHeight/border.naturalWidth;g.save();g.translate(W/2,0);g.scale(f,1);g.drawImage(border,-w/2,y,w,h);g.restore()},R=border.naturalHeight/border.naturalWidth,w=wd?W*1.02:W*1.08,h=w*R,y=Y-34*k-.68*h,w2=w*1.22,h2=w2*R;row(w,y,1);if(y+h<H)row(w2,Math.min(H-h2,y+h-.68*h2),-1)},0,Y-40*k-.68*W*1.08*border.naturalHeight/border.naturalWidth,W,H)}}
  const all=c=>g.drawImage(c,c.x0,c.y0,c.width/dpr,c.height/dpr);all(MC.back);
  {const[x,y]=at(378,362);g.drawImage(tail,ti*352,0,352,320,x-296*k,y-318*k,352*k,320*k)}
  all(MC.body);{const[x,y]=at(270,330);g.drawImage(face,f%3*824,(f/3|0)*448,824,448,x,y,824*k,448*k)}
  for(let n=0;n<7;n++){const q=(t-470-n*150)/1000;if(q<0||q>1.1)continue;const[x,y]=at(960+30*Math.sin(n*5),690),e=Math.sin(n*9)*70+60;const px=x+k*(e*q*2+14*Math.sin(q*9+n)),py=y+k*(-140*q+620*q*q),w=62*k*(n%3?1:.8);g.drawImage(pet,Math.floor(q*13+n)%6*120,0,120,120,px-w/2,py-w/2,w,w)}
  if(has('bird')){const q=(t-LAND+620)/620,A=AT.bird,[nx,ny]=at(800,668),bs=86*k/A.rh;if(q>0){if(q<1){const e=1-(1-q)**1.7;dr('bird',q>.84?4:[0,1,2,3][(t/58|0)%4],mix(nx+B*.62,nx,e),mix(ny-B*.62,ny,q*q*(1.5-.5*q)),bs,true)}else{const u=t-LAND;dr('bird',u<110?5:u<620?6:u<820?8:u<960?6:u<1150?8:u<1500?6:7,nx,ny,bs,true)}}}
  all(MC.front)}


function count(){const S=st.sun,n=S.out?0:S.left,x=74,z=now-(S.leftAt||-1e9),k=1+.35*Math.max(0,1-z/260);if(!S.out)text(n?'RUNS LEFT':'LAST RUN',x,34,19,'#fff2d2');if(n)text(''+n,x,80,48*k,'#ffd23c');
  if(st.note&&now-st.note.at<1250){const u=now-st.note.at,s=u<140?u/140*1.2:u<260?1.2-.2*(u-140)/120:1;text('TRAIL FULL OF GOLD!',V.cx,V.top+V.p*1.75,32*s,'#ffd23c');if(u>420)text('He takes a new one',V.cx,V.top+V.p*1.75+32,21,'#fff2d2')}}
