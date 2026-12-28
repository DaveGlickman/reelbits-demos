
import {lay,V,trailX,foot} from './scene.js';
export function layout(W,H,bar){const v=lay(W,H,bar),u=v.u,o={W,H,tall:true,wide:v.wide,ctrl:v.TH*u,gy:v.tt*u,hill:(v.top-44)*u,top:v.top*u,rowH:v.p*u,ridgeY:v.hill*u,bullH:150*u};
  o.lane=(c,y)=>trailX(c,y/u)*u;o.pitch=y=>(o.lane(4,y)-o.lane(0,y))/4;
  o.cell=(c,r)=>{const f=foot(r),h=v.p;return{x:trailX(c,f)*u,y:(f-h*.45)*u,w:76*u,h:h*u,p:82*u}};
  o.laneAt=(x,y)=>{if(y<o.hill||y>o.gy)return-1;const c=Math.round((x-o.lane(0,y))/o.pitch(y));return c<0||c>4?-1:c};return o}
