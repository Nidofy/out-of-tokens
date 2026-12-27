import type {ArenaReplay,Cup,Match,Move,Shape,Tier,Weather} from 'oot-core';
import type {GameView} from 'oot-platform';
export type PublicArena=NonNullable<GameView['arena']>;
export type Card=PublicArena['moves'][number];
export type T=(zh:string,en:string)=>string;
export const copy=(en:boolean):T=>(cn,english)=>en?english:cn;
export const sign=(n:number)=>n>0?'+'+n:String(n);
export const yen=(n:number)=>'¥'+n.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2});
export const title=(id:Cup,t:T)=>({
    bridge:t('造桥省钱闯关赛','Budget Bridge'),
    soccer:t('2v2 绿茵双子杯','Twin Strikers · 2v2')
})[id];
export const feeTitle=(id:Tier,t:T)=>({
    quick:t('闪电十分钟','Lightning · 10 min'),standard:t('标准 · 云端','Standard · Cloud'),
    local:t('标准 · 本地','Standard · Local'),full:t('满血 · 云端','Full power'),ticket:t('满血 · TPU 券','Full · TPU pass')
})[id];
export const weatherName=(weather:Weather,t:T)=>({
    sun:t('轻载晴天','Sun · light load'),breeze:t('峡谷中风','Canyon breeze'),gale:t('强侧风与重型捣蛋车','Crosswind · heavy truck')
})[weather];
export const shapeName=(shape:Shape,t:T)=>({
    press:t('高位压上','High press'),block:t('退守反击','Low block'),compact:t('中路密防','Compact midfield')
})[shape];
export const rivalName=(n:number,t:T)=>[
    t('苔原队','Moss FC'),t('橘子汽水队','Orange Soda'),t('云雀队','Skylarks')
][n]!;
export function forecast(a:PublicArena,cup:Cup,t:T){
    if(cup==='bridge')return weatherName(a.info.weather,t);
    return shapeName(a.info.shape,t);
}
export const label=(m:Move,t:T)=>({
    strip:t('抽掉两根斜撑','Remove two braces'),guard:t('加装防撞护栏','Fit crash rails'),
    cable:t('改用轻质悬索','Use light cables'),wall:t('双门将锁死胜局','Two keepers'),
    wing:t('边路直塞快攻','Through ball out wide'),link:t('同门默契二过一','Give and go')
})[m];
export function alertLine(match:Match,t:T){
    const b=match.board;
    switch(b.cup){
        case 'bridge':return weatherName(b.weather,t)+' · '+t('第 7 关承重线 ','Stage 7 load ')+b.required[2];
        case 'soccer':return shapeName(b.shape,t)+' · '+t('压上 ','Depth ')+b.depth+'% · '+t('边路空当 +','Wide +')+b.space;
    }
}
export function tacticInfo(m:Card,match:Match,t:T){
    const b=match.board;
    if('percent' in m&&b.cup==='bridge'){
        return t('造价 ','Cost ')+sign(m.percent)+'% · '+t('承重 ','Support ')+m.limit+' / '+b.required[2]+
            (m.move==='cable'?t(' · 看创意',' · Creativity'):'');
    }
    if('attack' in m&&b.cup==='soccer'){
        if(m.move==='wall')return b.home<b.away?t('当前落后 1 球，纯死守将维持败局','One goal down. Defending alone loses.'):
            t('不进球，不失球，维持当前比分','Freeze the score. No goals for either side.');
        const detail=m.move==='wing'?t('速度与空当','Pace + space'):match.team.kin||match.team.duo?
            t('同门或搭档 +20','Family or duo +20'):t('无搭档加成','No link bonus');
        return detail+' · '+m.attack+' / '+m.target;
    }
    return '';
}
export function briefing(match:Match,t:T){
    const b=match.board;
    switch(b.cup){
        case 'bridge':return t('过载则该关 0 分，过关后造价越低得分越高。','Overload scores zero. Survive and lower costs earn more points.');
        case 'soccer':return t('循环赛末轮，胜 3 分，平 1 分。进攻过线进 1 球，高出 12 进 2 球。','Final round. Win 3 pts, draw 1. Hit the target for one goal, beat it by 12 for two.');
    }
}
export function receipt(r:ArenaReplay,t:T){
    const e=r.end,b=r.match.board;
    if(e.cup==='bridge'&&b.cup==='bridge'){
        const title=label(e.move,t)+' → '+t('造价 ','Cost ')+sign(e.percent)+'%';
        if(e.failed.length){
            const fail=e.failed.includes(7)?7:e.failed[0]!,miss=e.trials[fail-1]!.load-e.limit;
            return title+t('，第 '+fail+' 关承重差 '+miss+' 格 → 塌桥，得 0 分',' · Stage '+fail+' short by '+miss+' → collapse, 0 pts');
        }
        return title+t('，承重 '+e.limit+' ≥ '+b.required[2]+' → 全线通车',' · '+e.limit+' ≥ '+b.required[2]+' load → all spans clear');
    }
    if(e.cup==='soccer'&&b.cup==='soccer'){
        if(e.move==='wall')return label(e.move,t)+' → '+t('双方零进球 → ','No new goals → ')+
            (r.won?t('守住领先','lead held'):r.draw?t('比分持平','still level'):t('仍然落后','still behind'));
        const route=e.move==='wing'?t('边路空当 +','Space +')+b.space:
            r.match.team.kin||r.match.team.duo?t('协同 +20','Link +20'):t('未触发协同','No link');
        return label(e.move,t)+' → '+route+' → '+t('进 '+e.goals+' 球，失 '+e.conceded+' 球',e.goals+' scored, '+e.conceded+' conceded');
    }
    return '';
}
export function outcome(r:ArenaReplay,t:T){
    return r.won?t('夺冠','Champion'):r.draw?t('平局','Draw'):t('惜败','Defeat');
}
