import type {Actor,Content,State} from '../model.js';
import {effectiveVersion} from '../campaign.js';
import {mix,xorshift32} from '../city/rng.js';
import {copyTree} from '../city/clone.js';
import {creditWork,exact,isIdList} from '../staff.js';
import {feeBill,mondayCash,players} from './bill.js';
import {bridgeStart,bridgeOption,bridgeEnd} from './bridge.js';
import {soccerStart,soccerOption,soccerEnd} from './soccer.js';
import {cap} from './metrics.js';
import type {
    ArenaCommand,ArenaState,Bill,Board,Cup,CupRules,Match,Move,Outcome,Player,Replay,Shape,Team,Tier,Weather
} from './types.js';

function check(ok:unknown,code='INVALID_ARENA'):asserts ok {if(!ok)throw Error(code);}
export function parseArena(v:Record<string,unknown>):ArenaCommand{
    const d=Object.getOwnPropertyDescriptor(v,'action');
    check(d?.enumerable&&'value' in d);
    const type='arena';
    if(d.value==='enter'){
        exact(v,['type','action','team','cup','tier'],'INVALID_ARENA');
        check(typeof v.cup==='string'&&isIdList(v.team)&&typeof v.tier==='string');
        return {type,action:'enter',team:[...v.team],cup:v.cup as Cup,tier:v.tier as Tier};
    }
    exact(v,['type','action','id','move'],'INVALID_ARENA');
    check(d.value==='play'&&typeof v.id==='string'&&typeof v.move==='string');
    return {type,action:'play',id:v.id,move:v.move as Move};
}
const start=(s:State):ArenaState=>({
    rng:mix(s.seed^Math.imul(s.runs,0x641c5a5d)^0x1c9af47),entries:0,
    ratingBT:1000,ticketSeason:0,prizes:[],history:[]
});

function calendar(s:State,a:ArenaState){
    const slot=s.absoluteSlot,weekend=1+Math.floor(slot/56),season=1+Math.floor(slot/112);
    const saturday=56*(weekend-1)+50;
    const last=a.history.at(-1);
    const played=last?.match.weekend===weekend;
    const open=slot===saturday||slot===saturday+4;
    const next=slot<=saturday?saturday:!played&&slot<=saturday+4?saturday+4:saturday+56;
    const ticket=s.campaign!.chapter>=2&&a.ticketSeason!==season;
    const qualifier=weekend%2===0;
    const rating=a.ratingBT;
    const seedRank=cap(5-Math.floor((rating-1000)/16),1,8);
    return {weekend,season,open,played,next:played?saturday+56:next,ticket,qualifier,seedRank};
}

function player(s:State,c:Content,a:Actor):Player{
    const {id}=a,v=effectiveVersion(s,c,a),d=s.campaign!.duty!;
    const look=id==='gpt'?d.dragon?'gpt_astra_dragon':'gpt_astra_star':
        id+(d.academy?.includes(id)?'_academy':'_base');
    return {id,look,version:v.id,reason:v.skills.reason,create:v.skills.create,code:v.skills.code,
        speed:v.speed,stability:v.stability,recall:v.skills.recall,planner:v.skills.reason>=8};
}
function side(s:State,c:Content,ids:string[],bill:Bill):Team{
    const p=s.campaign!,f=c.campaign!.families!.familyId;
    const kin=ids.some((id,i)=>ids.slice(i+1).some(other=>f[id]===f[other]));
    const duo=c.campaign!.living!.duos.some(x=>p.duos?.includes(x.id)&&x.actors.every(id=>ids.includes(id)));
    return {players:ids.map(id=>player(s,c,s.actors.find(a=>a.id===id)!)),kin,duo,power:bill.power};
}
// The scout and the final match see the same draw. Only an accepted entry
// commits the private cursor. Reopening the panel never changes the field.
function scout(s:State,a:ArenaState){
    const cal=calendar(s,a);
    const roll=a.active||cal.played?a.rng:xorshift32(mix(a.rng^Math.imul(cal.weekend,0x2c1b3c6d)));
    const weather:Weather=(['sun','breeze','gale'] as const)[roll%3]!;
    const shape:Shape=(['press','block','compact'] as const)[(roll>>>5)%3]!;
    const rival=(roll>>>13)%3;
    return {roll,public:{...cal,weather,shape,rival}};
}
function startBoard(cup:Cup,team:Team,info:ReturnType<typeof scout>['public']):Board{
    switch(cup){
        case 'bridge':return bridgeStart(team,info.weather);
        case 'soccer':return soccerStart(team,info.shape);
    }
}
function play(match:Match,move:Move,secret:number):Outcome{
    // Neither public-information cup may use the sealed formation roll.
    void secret;
    const b=match.board;
    if(b.cup==='bridge'&&(move==='strip'||move==='guard'||move==='cable'))return bridgeEnd(match.team,b,move);
    if(b.cup==='soccer'&&(move==='wall'||move==='wing'||move==='link'))return soccerEnd(b,move);
    throw Error('INVALID_ARENA');
}
function options(match:Match){
    const b=match.board;
    switch(b.cup){
        case 'bridge':return (['strip','guard','cable'] as const).map(move=>({move,...bridgeOption(match.team,b,move)}));
        case 'soccer':return (['wall','wing','link'] as const).map(move=>({move,...soccerOption(b,move)}));
    }
}
function available(cup:CupRules,quarter:boolean){
    return !quarter;
}

type Pay=(s:State,amount:number,reason:string)=>void;
function debit(s:State,match:Match,pay:Pay){
    const {bill,team}=match;
    const reason='arena:'+match.board.cup;
    const round=(n:number)=>Math.round(100*n)/100;
    if(bill.cash)pay(s,-bill.cash,reason);
    if(bill.tokens){
        s.quota=round(s.quota-bill.quota);
        s.purchased=round(s.purchased-bill.purchased);
        s.electricity=round(s.electricity+bill.electricity);
        s.tokensUsed=round(s.tokensUsed+bill.tokens);
        s.resources.push({job:reason,slot:s.absoluteSlot,character:team.players[0]!.id,
            mode:bill.local?'local':'cloud',units:bill.tokens,quota:bill.quota,
            purchased:bill.purchased,electricity:bill.electricity});
    }
    for(const {id} of team.players){
        const actor=s.actors.find(x=>x.id===id)!;
        actor.energy-=bill.energy;
        actor.busyUntil=s.absoluteSlot+1;
        creditWork(s,id);
    }
}
function settle(s:State,a:ArenaState,match:Match,end:Outcome):Replay{
    const margin=end.cup==='soccer'?end.table-end.opponent:end.home-end.away;
    const won=margin>0,draw=margin===0;
    const basin=end.cup==='bridge'?end.failed.length>0:margin<0;
    const prizes:string[]=won?[end.cup]:[];
    if(basin)prizes.push('iron_basin');
    const fresh=prizes.some(id=>id!=='iron_basin'&&!a.prizes.includes(id));
    const mood=fresh?1:0;
    if(mood)for(const actor of s.actors)actor.mood=Math.min(100,actor.mood+mood);
    for(const id of prizes)if(!a.prizes.includes(id))a.prizes.push(id);
    // Bradley–Terry expected score on an integer, pre-rounded rating ladder.
    // Each step is 50 points. No floating exponent or seeded coin toss.
    const gap=Math.round((a.ratingBT-(950+match.rival*50))/50);
    const upper=[500,571,640,703,760,808,849,882,909,930,947] as const;
    const permille=upper[Math.min(10,Math.abs(gap))]!;
    const expected=gap<0?1000-permille:permille;
    const delta=Math.round(32*((won?1000:draw?500:0)-expected)/1000);
    a.ratingBT+=delta;
    return {match,end,won,draw,basin,delta,rating:a.ratingBT,prizes,mood};
}
export function applyArena(s:State,c:Content,cmd:ArenaCommand,pay:Pay){
    const p=s.campaign,rules=c.campaign?.arena;
    check(p?.career&&p.duty&&rules,'ARENA_LOCKED');
    const a=p.arena??=start(s);
    if(cmd.action==='play'){
        const active=a.active;
        check(active?.match.id===cmd.id,'ARENA_EXPIRED');
        const {match,secret}=active;
        const end=play(match,cmd.move,secret);
        const result=settle(s,a,match,end);
        a.history.push(result);
        if(a.history.length>12)a.history.shift();
        delete a.active;
        return;
    }
    check(!a.active,'ARENA_HALFTIME');
    const {roll,public:info}=scout(s,a);
    check(info.open,'ARENA_CLOSED');
    check(!info.played,'ARENA_PLAYED');
    const cup=rules.cups.find(x=>x.id===cmd.cup),fee=rules.fees.find(x=>x.id===cmd.tier);
    check(cup&&fee);
    check(available(cup,info.qualifier),'ARENA_CLOSED');
    const ids=cmd.team;
    check(ids.length>=cup.min&&ids.length<=cup.max&&new Set(ids).size===ids.length,'ARENA_TEAM');
    const roster=players(s,c);
    for(const id of ids){
        const rider=roster.find(x=>x.id===id);
        check(rider,'ARENA_TEAM');
        check(!rider.busy,'ACTOR_BUSY');
        check(rider.energy>=fee.energy,'TIRED');
    }
    const bill=feeBill(s,c,fee,info.ticket);
    check(!bill.blocked,bill.blocked==='cash'?'ARENA_CASH':bill.blocked==='ticket'?'ARENA_TICKET':'OUT_OF_TOKENS');
    const team=side(s,c,ids,bill);
    const match:Match={id:p.career.runId+'-cup-'+info.weekend,slot:s.absoluteSlot,season:info.season,
        weekend:info.weekend,rival:info.rival,seedRank:info.seedRank,team,bill,board:startBoard(cup.id,team,info)};
    debit(s,match,pay);
    if(bill.id==='ticket')a.ticketSeason=info.season;
    a.rng=roll;
    a.entries++;
    a.active={match,secret:mix(roll^0x173d43cd)};
}
export function arenaView(s:State,c:Content){
    const p=s.campaign,rules=c.campaign?.arena;
    if(!p?.career||!p.duty||!rules)return null;
    const a=p.arena??start(s);
    const info=scout(s,a).public;
    const active=a.active?.match;
    return {info,rating:a.ratingBT,entries:a.entries,prizes:[...a.prizes],
        history:copyTree(a.history),halftime:active?copyTree(active):null,
        moves:active?options(active):[],
        roster:players(s,c),cash:mondayCash(s,c),
        cups:copyTree(rules.cups.filter(x=>available(x,info.qualifier))),
        fees:rules.fees.map(f=>feeBill(s,c,f,info.ticket))};
}
