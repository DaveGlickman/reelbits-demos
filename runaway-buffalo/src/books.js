const N=['cactus','flower','bell','pumpkin','melon','pot','lantern','boot','sun','gold'];
export const COST={TRAIL:1,RED:2,SUNSET:100,BIG_SUNSET:200};
export function boardOf(e){const g=new Map(e.gold);return[0,1,2,3,4].map(c=>[0,1,2,3].map(r=>{const i=c*4+r;return{n:N[+e.board[i]],m:g.get(i)??1}}))}
export const need=()=>Promise.resolve(),ready=()=>false,draw=()=>null,WANT={};
