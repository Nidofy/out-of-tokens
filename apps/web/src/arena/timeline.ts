import type {ArenaReplay,Boss,BossEnd,Match,SoccerEnd,Tron,TronEnd} from 'oot-core';

const fraction=(n:number)=>Math.min(1,Math.max(0,n));
export function kick(end:SoccerEnd|undefined,seconds:number){
    const progress=fraction((seconds-5)/6.75);
    const goals=end?.goals??0,conceded=end?.conceded??0;
    const count=Math.max(1,goals+conceded);
    const drive=Math.min(count-1,Math.floor(progress*count));
    const phase=progress*count-drive;
    const goal=drive<goals,receives=conceded>0&&!goal;
    const motion=fraction(phase*1.14)*(!receives&&!goal&&end?.move!=='wall'?.58:1);
    const completed=drive+Number(motion>.94);
    return {drive,progress,receives,goal,motion,
        scored:Math.min(completed,goals),lost:Math.min(conceded,Math.max(0,completed-goals))};
}
export function race(b:Tron,e:TronEnd|undefined,s:number):{side:Tron['sides'][number];length:number;count:number}[]{
    const teams=e&&s>=5?e.sides:b.sides;
    const duration=Math.max(...teams.map((side,i)=>side.trail.length-b.sides[i]!.trail.length));
    const at=fraction((s-5)/6.8)*duration;
    return teams.map((side,i)=>{
        const start=b.sides[i]!.trail.length;
        const length=e&&s<4?1+(start-1)*fraction(s/3.7):Math.min(start+at,side.trail.length);
        const count=side.stamps.filter(t=>t<=length).length;
        return {side,length,count};
    });
}
export function raid(b:Boss,e:BossEnd|undefined,s:number){
    const before=e?fraction(s/3.8):1;
    const stage1={home:Math.round(b.life-(b.life-b.home)*before),away:1500-Math.round(b.damage*before)};
    const cursor=e?fraction((s-5)/6.85)*e.beats.length:0;
    const i=Math.min((e?.beats.length??1)-1,Math.floor(cursor));
    const beat=e&&s>=5?e.beats[i]:undefined;
    const prev=i>0?e?.beats[i-1]:undefined;
    const phase=cursor-i;
    const stage=beat?.stage??1;
    const struck=!!beat&&phase>=.56;
    const old=prev??stage1;
    return {stage,phase,beat,index:i,struck,
        home:struck?beat!.home:old.home,away:struck?beat!.away:prev&&prev.stage!==stage?3000:old.away};
}
export function runningScore(match:Match,r:ArenaReplay|undefined,s:number){
    const b=match.board,e=r?.end;
    if(!e||s>=12)return e??b;
    if(b.cup==='soccer'&&e.cup==='soccer'){
        const {scored,lost}=kick(e,s);
        return {home:b.home+scored,away:b.away+lost};
    }
    if(b.cup==='tron'&&e.cup==='tron'){
        const cars=race(b,e,s);
        return {home:cars[0]!.count,away:Math.max(...cars.slice(1).map(p=>p.count))};
    }
    if(b.cup==='tactics'&&s>=10.6)return e;
    if(b.cup==='boss'&&e.cup==='boss')return raid(b,e,s);
    return b;
}
