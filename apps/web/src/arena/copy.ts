import type {ArenaReplay,Circuit,Cup,Formation,Match,Move,Shape,Tier,Weather} from 'oot-core';
import type {GameView} from 'oot-platform';
export type PublicArena=NonNullable<GameView['arena']>;
export type Card=PublicArena['moves'][number];
export type T=(zh:string,en:string)=>string;
export const copy=(en:boolean):T=>(cn,english)=>en?english:cn;
export const sign=(n:number)=>n>0?'+'+n:String(n);
export const yen=(n:number)=>'¥'+n.toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2});
export const title=(id:Cup,t:T)=>({
    bridge:t('造桥省钱闯关赛','Budget Bridge'),
    soccer:t('2v2 绿茵双子杯','Twin Strikers · 2v2'),
    tron:t('圈地与光轮疾风杯','Lightwheel Circuit'),
    tactics:t('纸上谈兵 · 盲摆统帅杯','Banner Tactics'),
    boss:t('武林大会 · 讨伐机甲','Quarterly Boss Raid')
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
export const circuitName=(id:Circuit,t:T)=>({
    lanes:t('长直道','Long straights'),bowl:t('碗形场','Bowl'),pincer:t('双侧夹击','Pincer')
})[id];
export const troop=(id:Formation,t:T)=>id==='armor'?t('重甲推中','Heavy center'):t('轻骑绕后','Light flank');
export const risk=(n:number,t:T)=>[t('低','Low'),t('中','Moderate'),t('高','High')][n]!;
export function forecast(a:PublicArena,cup:Cup,t:T){
    if(cup==='bridge')return weatherName(a.info.weather,t);
    if(cup==='tron')return circuitName(a.info.circuit,t);
    if(cup==='tactics')return troop(a.info.tell,t)+' · '+t('换阵 ','Swap ')+a.info.swapCost;
    if(cup==='boss')return t('友伤风险 ','Crossfire ')+risk(a.info.weakness,t)+' · '+t('种子 ','Seed ')+a.info.seedRank;
    return shapeName(a.info.shape,t);
}
export const label=(m:Move,t:T)=>({
    strip:t('抽掉两根斜撑','Remove two braces'),guard:t('加装防撞护栏','Fit crash rails'),
    cable:t('改用轻质悬索','Use light cables'),wall:t('双门将锁死胜局','Two keepers'),
    wing:t('边路直塞快攻','Through ball out wide'),link:t('同门默契二过一','Give and go'),
    cut:t('封堵领跑者','Cut off the leader'),edge:t('边角吃残局','Sweep the corners'),dash:t('贴墙极限冲刺','Wall sprint'),
    bait:t('设伏诱敌刺王','Set an ambush'),fort:t('缩阵护旗反击','Hold the flag'),switch:t('主帅先锋换位','Swap the front line'),
    ward:t('开启友伤保护阵','Guard the squad'),combo:t('破绽合击','Linked strike'),greed:t('取消后摇贪刀','All-out flurry')
})[m];
export const tacticName=(m:Move,b:Match['board'],t:T)=>m==='cut'&&b.cup==='tron'&&b.rank===1?
    t('对角线分割控场','Split the diagonal'):label(m,t);
export function alertLine(match:Match,t:T){
    const b=match.board;
    switch(b.cup){
        case 'tron':return circuitName(b.circuit,t)+' · '+(b.gap===0?t('同分','Tied'):b.rank===1?t('领先 ','Lead ')+(-b.gap):t('距榜首 ','Gap ')+b.gap);
        case 'tactics':return t('偏好 ','Prefers ')+troop(b.tell,t)+' · '+t('换阵 ','Swap ')+b.swapCost;
        case 'boss':return t('一关 1500 · 二关 3000','I · 1500   /   II · 3000');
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
    if('steps' in m&&b.cup==='tron'){
        const cost=m.move==='cut'?t('压制 ','Hold ')+'#'+(m.target+1)+' · −'+m.blocked:
            m.move==='edge'?t('避开夹击','Avoid the pincer'):t('速度越高越远','Scales with speed');
        return cost+' · '+t('可走 '+m.steps+' 格',m.steps+' steps');
    }
    if('against' in m&&b.cup==='tactics'){
        const tip=m.against==='swap'?t('拦截换阵空当','Catch a swap'):t('克制 ','Counters ')+troop(m.against,t);
        return tip+' · '+t('破旗力 ','Force ')+m.power;
    }
    if('pulse' in m&&b.cup==='boss'){
        const tag=m.move==='combo'?(b.chain==='none'?t('缺少联动','No link'):t('联动破防','Linked')):sign(m.rate-100)+'%';
        return tag+' · '+t('每击 ','Hit ')+m.pulse+' · '+t('友伤 ','Friendly ')+m.friendly;
    }
    return '';
}
export function briefing(match:Match,t:T){
    const b=match.board;
    switch(b.cup){
        case 'tron':return t('先涂的格子归你，重复不计。并列时路短者优先，再按车号。'+(b.format==='four'?'前三晋级。':'胜者晋级。'),
            'First paint counts. Ties favor shorter paths, then lower numbers. '+(b.format==='four'?'Top three advance.':'Winner advances.'));
        case 'tactics':return t('只看到上半场。换阵越贵，敌军越可能沿用旧阵。猜错会丢旗，猜对还需破防。',
            'Costly swaps are rarer. A wrong read loses your flag. A correct one still has to break their guard.');
        case 'boss':return t('剩 9 击。首关奖励保留，二关团灭也能带回合照。统帅、同门或搭档可合击破防。',
            'Nine hits left. Keep stage I rewards on a wipe. A planner, family or duo boosts linked strikes.');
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
        if(!r.won)return title+t(' → 全线通车，造价排名落后',' → survived but lost on cost');
        return title+t('，承重 '+e.limit+' ≥ '+b.required[2]+' → 全线通车',' · '+e.limit+' ≥ '+b.required[2]+' load → all spans clear');
    }
    if(e.cup==='soccer'&&b.cup==='soccer'){
        if(e.move==='wall')return label(e.move,t)+' → '+t('双方零进球 → ','No new goals → ')+
            (r.won?t('守住领先','lead held'):r.draw?t('比分持平','still level'):t('仍然落后','still behind'));
        const route=e.move==='wing'?t('边路空当 +','Space +')+b.space:
            r.match.team.kin||r.match.team.duo?t('协同 +20','Link +20'):t('未触发协同','No link');
        return label(e.move,t)+' → '+route+' → '+t('进 '+e.goals+' 球，失 '+e.conceded+' 球',e.goals+' scored, '+e.conceded+' conceded');
    }
    if(e.cup==='tron'&&b.cup==='tron'){
        const extra=e.bonus?t(' · 金杯 +12 星',' · Gold +12 stars'):e.qualified?t(' · 晋级',' · Advance'):t(' · 出局',' · Out');
        return tacticName(e.move,b,t)+' → '+t('涂满 ','Painted ')+e.fill+'% → #'+e.rank+extra;
    }
    if(e.cup==='tactics'&&b.cup==='tactics'){
        const result=!e.read?t('扑空失旗','Missed, flag lost'):r.won?t('破旗','Flag captured'):t('未能破旗','Flag held');
        return label(e.move,t)+' → '+(e.swapped?t('敌换 ','Swap to '):t('敌守 ','Held '))+troop(e.formation,t)+
            (e.read?' · '+e.power+'/'+e.guard:'')+' → '+result;
    }
    if(e.cup==='boss'){
        const detail=e.second?t('击破满血二关','3,000 HP down'):e.wipe?t('二关团灭，保留首关奖励','Wipe · kept stage I'):
            t('二关余 '+e.away+' 血，保留首关奖励','II · '+e.away+' HP left · kept I');
        return label(e.move,t)+' → '+t('友伤 ','Friendly ')+e.friendly+' → '+detail;
    }
    return '';
}
export function outcome(r:ArenaReplay,t:T){
    if(r.end.cup==='boss')return r.won?t('全通','Cleared'):r.basin?t('团灭','Wipe'):t('首关胜','Stage I');
    if(r.end.cup==='tron'&&!r.won)return r.end.qualified?t('晋级','Advance'):t('淘汰','Out');
    return r.won?t('夺冠','Champion'):r.draw?t('平局','Draw'):t('惜败','Defeat');
}
