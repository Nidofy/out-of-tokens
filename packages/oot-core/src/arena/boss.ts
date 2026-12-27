import type {Boss,BossEnd,RaidBeat,Team} from './types.js';
import {mean} from './metrics.js';

export function bossStart(team:Team,seedRank:number,weakness:number):Boss{
    const hazards=team.players.map(p=>({id:p.id,damage:Math.max(8,Math.round(102-10*p.stability+weakness*4))}));
    const life=1000;
    const home=life-hazards.reduce((v,f)=>v+f.damage,0);
    const damage=500+Math.round(18*mean(team,'reason'))+(5-seedRank)*12+team.power*35;
    const chain=team.duo?'duo':team.kin?'family':team.players.some(p=>p.planner)?'planner':'none';
    const strike=Math.round(214+13*mean(team,'code')+10*mean(team,'reason')+40*mean(team,'speed')+team.power*20);
    return {cup:'boss',home,away:1500-damage,life,damage,hazards,chain,weakness,strike};
}
export function bossOption(team:Team,b:Boss,move:BossEnd['move']){
    const ward=move==='ward',chain=b.chain!=='none';
    const rate=ward?82:move==='combo'?chain?116:96:136;
    const risk=Math.max(10,Math.round(166-15*mean(team,'stability')+12*b.weakness-7*team.power));
    const friendly=ward?0:move==='combo'?Math.round(risk*(chain?.15:.55)):risk;
    return {rate,friendly,pulse:Math.round(b.strike*rate/100)};
}
// At most nine simultaneous strikes. A clean kill prevents retaliation.
// An uncleared second stage cannot revoke a first-stage win.
export function bossEnd(team:Team,b:Boss,move:BossEnd['move'],guest:string):BossEnd{
    const {rate,friendly,pulse}=bossOption(team,b,move);
    const beats:RaidBeat[]=[];
    let home=b.home,away=b.away,first=false,second=false;
    let stage:1|2=1,total=0;
    for(let n=0;n<9&&home>0&&!second;n++){
        if(first&&stage===1){stage=2;away=3000;}
        const dealt=Math.min(away,pulse);
        away-=dealt;
        const hit=away?(stage===1?48:66):0;
        const self=away?Math.min(home,friendly):0;
        const taken=Math.min(home-self,hit);
        home-=self+taken;
        total+=self;
        if(away===0){
            if(stage===1)first=true;
            else second=true;
        }
        beats.push({stage,dealt,hit:taken,friendly:self,home,away});
    }
    return {cup:'boss',move,rate,friendly:total,stage,beats,first,second,wipe:home===0,
        home,away,guest,grant:false};
}
