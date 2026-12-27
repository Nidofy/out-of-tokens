import type {Circuit,RaceFormat,Side,Standings,Team,Tron,TronEnd} from './types.js';
import {cap} from './metrics.js';

type Point=[number,number];
const width=32,height=18;
const x=(n:number)=>n%width;
const y=(n:number)=>Math.floor(n/width);
function boardPoint(lane:number,[i,j]:Point):Point{
    return [lane===1||lane===2?width-1-i:i,lane===1||lane===3?height-1-j:j];
}
// Emit exactly one orthogonal step per tick. The first brush to reach
// a tile keeps it. Racing back across an existing field scores nothing.
function path(cell:number,targets:Point[],steps:number){
    const track:number[]=[];
    let a=x(cell),b=y(cell);
    for(const [i,j] of targets){
        while((a!==i||b!==j)&&track.length<steps){
            if(Math.abs(i-a)>=Math.abs(j-b))a+=Math.sign(i-a);
            else b+=Math.sign(j-b);
            track.push(a+b*width);
        }
    }
    return track;
}
function paint(sides:Side[],paths:number[][]){
    const occupied=new Set(sides.flatMap(s=>s.claims));
    const ticks=Math.max(...paths.map(p=>p.length));
    for(let t=0;t<ticks;t++){
        for(let i=0;i<sides.length;i++){
            const lane=(t+i)%sides.length;
            const pos=paths[lane]![t];
            if(pos===undefined)continue;
            const side=sides[lane]!;
            side.trail.push(pos);
            for(const c of [pos,pos-1,pos+1,pos-width,pos+width]){
                if(c<0||c>=width*height||Math.abs(x(c)-x(pos))>1||occupied.has(c))continue;
                occupied.add(c);side.claims.push(c);side.stamps.push(side.trail.length);
            }
        }
    }
}
function standings(sides:Side[]):Standings{
    const pts=sides.map(s=>s.claims.length);
    const order=sides.map(s=>s.lane).sort((a,b)=>pts[b]!-pts[a]!||
        sides[a]!.trail.length-sides[b]!.trail.length||a-b);
    const home=pts[0]!,leader=order[0]!;
    const away=pts[order.find(i=>i!==0)!]!;
    return {order,rank:order.indexOf(0)+1,leader,home,away,
        cut:home-pts[order.at(order.at(-1)===0?-2:-1)!]!,gap:away-home};
}
export function tronStart(team:Team,format:RaceFormat,circuit:Circuit,record:number):Tron{
    const p=team.players[0]!;
    const pace=Math.round(p.speed*10)+team.power;
    const control=Math.round((p.reason+p.create)/2)+team.power;
    const lengths=[Math.floor(8+pace/3+control/4),circuit==='bowl'?11:15,circuit==='bowl'?11:12,10];
    const sides:Side[]=Array.from({length:format==='duel'?2:4},(_,lane)=>({lane,claims:[],trail:[],stamps:[]}));
    paint(sides,sides.map(({lane})=>{
        const [u,v]=boardPoint(lane,[2,2]);
        const at=u+v*width;
        const stops:Point[]=[[11,2],[11,5],[16,5]];
        return [at,...path(at,stops.map(pt=>boardPoint(lane,pt)),lengths[lane]!-1)];
    }));
    return {cup:'tron',format,circuit,width,height,sides,record,pace,control,
        bonus:12,...standings(sides)};
}
export function tronOption(b:Tron,move:TronEnd['move']){
    const diagonal=move==='cut'&&b.leader===0;
    const target=move==='cut'?b.order.find(i=>i!==0)!:-1;
    const jam=b.circuit==='pincer',run=b.circuit==='lanes';
    const blocked=move==='cut'?Math.floor(b.control/2)+(diagonal?6:9):0;
    const steps=move==='cut'?(diagonal?34:25)+b.control-(jam?16:0):
        move==='edge'?(jam?36:18):cap(13+(b.pace-10)*3+(run?7:jam?-4:0),9,42);
    return {diagonal,target,steps,blocked};
}
export function tronEnd(b:Tron,move:TronEnd['move']):TronEnd{
    const {diagonal,target,steps,blocked}=tronOption(b,move);
    const sides=b.sides.map(s=>({lane:s.lane,claims:[...s.claims],trail:[...s.trail],stamps:[...s.stamps]}));
    paint(sides,sides.map(s=>{
        const start=s.trail.at(-1)!;
        if(s.lane){
            const stops:Point[]=b.circuit==='pincer'?[[14,8],[27,8],[27,2],[20,2]]:
                [[14,7],[4,7],[4,13],[12,13]];
            const ticks=[0,21,17,14][s.lane]!-(target===s.lane?blocked:0);
            return path(start,stops.map(pt=>boardPoint(s.lane,pt)),ticks);
        }
        const to:Point[]=move==='edge'?[[10,6],[1,6],[1,0],[17,0],[17,10]]:
            move==='dash'?[[15,1],[30,1],[30,16],[15,16]]:
            diagonal?[[14,7],[10,12],[3,16],[0,9],[0,0],[20,0]]:[[16,7],boardPoint(target,[11,6]),boardPoint(target,[1,6]),boardPoint(target,[1,14]),[16,1]];
        return path(start,to,steps);
    }));
    const result=standings(sides);
    const qualified=result.rank===1||b.format==='four'&&result.rank<=3;
    return {cup:'tron',move,sides,diagonal,target,blocked,qualified,...result,
        record:result.home>b.record,bonus:result.rank===1?b.bonus:0,
        fill:Math.round(result.home*1000/(width*height))/10};
}
