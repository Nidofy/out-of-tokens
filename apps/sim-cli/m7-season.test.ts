import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {
    createInitialState,dispatchCommand,arenaView,getViewModel,
    type ArenaCommand,type Command,type State,type Cup,type Tier,type Move,type RaceFormat
} from 'oot-core';
import {hash,save,restore} from 'oot-persistence';
import {episode,cash} from './src/city-episode.js';

const c=loadCityCandidate();
const fresh=(seed:number)=>createInitialState(c,seed);
const view=(s:State)=>arenaView(s,c)!;
const team=['bluewhale','qwen','llama'];
const enter=(cup:Cup,team:string[],tier:Tier='quick',format?:RaceFormat):ArenaCommand=>
    ({type:'arena',action:'enter',cup,tier,team,...(format?{format}:{})});
function apply(s:State,...commands:Command[]){
    for(const cmd of commands){
        const r=dispatchCommand(s,cmd,c);
        if(r.error)throw Error(JSON.stringify([r.error,cmd,s.absoluteSlot]));
        s=r.state;
    }
    return s;
}
function reject(s:State,cmd:unknown,why='INVALID_ARENA'){
    const before=hash(s);
    const r=dispatchCommand(s,cmd,c);
    expect(r.state).toBe(s);expect(r.events).toEqual([]);
    expect(r.error).toBe(why);expect(hash(s)).toBe(before);
}
const sat=(seed:number)=>apply(fresh(seed),...Array<Command>(50).fill({type:'advance'}));
const decide=(s:State,move:Move):ArenaCommand=>({type:'arena',action:'play',id:view(s).halftime!.id,move});
const end=(s:State,move:Move)=>view(apply(s,decide(s,move))).history.at(-1)!;

it('alternates four regular cups with exclusive quarterly raids, without seasonal penalties for skipping',()=>{
    const s=sat(730071);
    for(const n of [50,54,162,166,274,278]){
        const t={...s,absoluteSlot:n};
        expect(view(t).cups.map(k=>k.id)).toEqual(['bridge','soccer','tron','tactics']);
        reject(t,enter('boss',team),'ARENA_CLOSED');
    }
    for(const n of [106,110,218,222,330,334]){
        const t={...s,absoluteSlot:n};
        expect(view(t).cups.map(k=>k.id)).toEqual(['boss']);
        expect(view(t).rating).toBe(1000);
        reject(t,enter('tron',['qwen']),'ARENA_CLOSED');
        reject(t,enter('boss',team.slice(0,2)),'ARENA_TEAM');
    }
    for(const n of [107,108,109,111,112]){
        reject({...s,absoluteSlot:n},enter('boss',team),'ARENA_CLOSED');
    }
    const base=enter('tron',['qwen']);
    reject(s,{...base,format:'podium'});
    reject(s,{...base,format:undefined});
    reject(s,Object.defineProperty({...base},'format',{get:()=>{throw Error('getter');},enumerable:true}));
    reject(s,{...base,cup:'bridge',format:'duel'});
    reject(s,enter('tactics',['qwen']),'ARENA_TEAM');
});
it('uses real unshared tiles in both race formats and never cuts off the player in first place',()=>{
    for(const format of ['four','duel'] as const){
        for(const [seed,who,best,rank] of [
            [730071,'bluewhale','edge',2],[730072,'bluewhale','cut',2],
            [730072,'mistral','dash',2],[730074,'bluewhale','cut',1]
        ] as const){
            const s=sat(seed);
            const h=apply(s,enter('tron',[who],'quick',format));
            const b=view(h).halftime!.board;
            if(b.cup!=='tron')throw Error('wrong cup');
            expect(b.rank).toBe(rank);
            expect(b.sides).toHaveLength(format==='four'?4:2);
            expect(view(h).moves[0]).toMatchObject({move:'cut',diagonal:rank===1});
            const choices=view(h).moves.map(r=>end(h,r.move));
            for(const r of choices){
                const e=r.end;
                if(e.cup!=='tron')throw Error('wrong race');
                if(e.move==='cut')expect(e.target).toBeGreaterThan(0);
                const cells=e.sides.flatMap(p=>p.claims);
                expect(cells.every(n=>n>=0&&n<b.height*b.width)).toBe(true);
                expect(new Set(cells).size).toBe(cells.length);
                for(const {trail} of e.sides)for(let j=1;j<trail.length;j++){
                    const from=trail[j-1]!,to=trail[j]!;
                    expect(Math.abs(from%b.width-to%b.width)+Math.abs(Math.floor(from/b.width)-Math.floor(to/b.width))).toBe(1);
                }
                expect(e.home).toBe(e.sides[0]!.claims.length);
                expect(e.qualified).toBe(e.rank<=(format==='four'?3:1));
                expect(e.bonus).toBe(r.won?12:0);
            }
            choices.sort((a,b)=>(b.end.home-b.end.away)-(a.end.home-a.end.away));
            expect(choices[0]!).toMatchObject({won:true,end:{move:best,rank:1}});
            const winner=apply(h,decide(h,best));
            expect(view(winner).stars).toBe(12);
            expect(view(winner).best[format]).toBe(choices[0]!.end.home);
            reject(h,decide(h,'guard'));
        }
    }
});
it('keeps the formation sealed until commitment, including on reload, and responds to a correct read',()=>{
    const choices=[];
    for(const [seed,move] of [[730072,'switch'],[730078,'bait'],[730071,'fort']] as const){
        const s=sat(seed),cmd=enter('tactics',team.slice(0,2));
        const h=apply(s,cmd);
        const raw=save(c,seed,[...Array<Command>(50).fill({type:'advance'}),cmd],h);
        const back=restore(c,raw).state;
        expect(back).toEqual(h);
        const a=getViewModel(h,c).arena!;
        expect(JSON.stringify(a)).not.toMatch(/"secret"|"rng"|"formation"|"swapped"/);
        const hidden=structuredClone(h);
        hidden.campaign!.arena!.active!.secret=0;
        expect(getViewModel(hidden,c)).toEqual(getViewModel(h,c));
        const plan=decide(back,move);
        const settled=apply(h,plan);
        expect(apply(back,plan)).toEqual(settled);
        expect(view(settled).history[0]).toMatchObject({won:true,end:{move,read:true,away:0}});
        expect(a.moves.some(item=>end(h,item.move).basin)).toBe(true);
        if(seed!==730071)choices.push(a.halftime!.board);
        reject(h,decide(h,'dash'));
        reject(settled,plan,'ARENA_EXPIRED');
    }
    expect(choices[0]).toEqual(choices[1]);
});
it('saves the exact redacted raid at halftime and retains first-stage rewards through a team wipe',()=>{
    const seed=730071;
    const run=episode(c,{state:fresh(seed),prefix:[],inSlot:0},106,cash);
    expect(run.error).toBeNull();
    const s=run.state,cmd=enter('boss',team,'ticket');
    const h=apply(s,cmd);
    const raw=save(c,seed,[...run.commands,cmd],h);
    const back=restore(c,raw).state;
    expect(back).toEqual(h);
    expect(view(back).info.ticket).toBe(false);
    expect(JSON.stringify(view(h))).not.toMatch(/"guest"|"secret"/);
    const b=view(h).halftime!.board;
    if(b.cup!=='boss')throw Error('wrong cup');
    expect(b.away+b.damage).toBe(1500);
    expect(b.home+b.hazards.reduce((n,x)=>n+x.damage,0)).toBe(b.life);
    const safe=end(h,'ward');
    expect(safe.end).toMatchObject({rate:82,friendly:0,first:true,second:false,wipe:false,grant:true});
    const play=decide(h,'greed');
    const result=apply(back,play);
    expect(result).toEqual(apply(h,play));
    const a=view(result);
    const photo=a.history[0]!.match.id;
    expect(a.album[photo]).toMatchObject({won:false,basin:true,end:{first:true,second:false,wipe:true,grant:true}});
    expect(a.album[photo]).toEqual(a.history[0]);
    expect(a.prizes).toEqual(expect.arrayContaining(['team-photo','gate-1','aurora','iron_basin']));
    expect(a.prizes).not.toContain('boss');
    expect(a.album[photo]!.end).toMatchObject({guest:(safe.end as {guest:string}).guest});
    expect(a.album[photo]!.match.team).toEqual(view(h).halftime!.team);
    expect(result.campaign!.studio!.kits.filter(k=>k.id==='antigravity')).toHaveLength(1);
    expect(result.absoluteSlot).toBe(106);expect(result.rng).toEqual(s.rng);
    const newer={...result,absoluteSlot:218};
    const again=apply(newer,cmd);
    const next=apply(again,decide(again,'ward'));
    expect(view(next).history.at(-1)!.end).toMatchObject({first:true,grant:false});
    expect(next.campaign!.studio!.kits.filter(k=>k.id==='antigravity')).toHaveLength(1);
    expect(view(next).album[photo]).toEqual(a.album[photo]);
    const roundtrip=restore(c,save(c,seed,[...run.commands,cmd,play],result));
    expect(roundtrip.state).toEqual(result);
});
it('gives an actual planner or family a second-stage combo and allows a risky unlinked clear',()=>{
    const seed=730072,s=episode(c,{state:fresh(seed),prefix:[],inSlot:0},106,cash).state;
    const h=apply(s,enter('boss',team,'ticket'));
    expect(end(h,'greed')).toMatchObject({won:true,basin:false,end:{second:true,away:0}});
    expect(end(h,'combo')).toMatchObject({won:false,end:{second:false}});
    const pair=apply(s,enter('boss',['qwen','kimi','gpt'],'ticket'));
    const r=end(pair,'combo');
    expect(r.match.board).toMatchObject({chain:'duo'});
    expect(r).toMatchObject({won:true,end:{second:true,away:0,rate:116}});
    expect(r.prizes).toEqual(expect.arrayContaining(['gate-1','boss','full-moon']));
    if(r.end.cup!=='boss')throw Error('wrong cup');
    const first=r.end.beats.filter(q=>q.stage===1);
    const second=r.end.beats.filter(q=>q.stage===2);
    expect(first.reduce((n,v)=>n+v.dealt,0)).toBe(r.match.board.away);
    expect(second.reduce((n,v)=>n+v.dealt,0)).toBe(3000);
    expect(r.end.beats.reduce((n,v)=>n+v.friendly+v.hit,r.end.home)).toBe(r.match.board.home);
});
it('boosts only full-power Codex users and keeps the bonus within the bridge safety limit',()=>{
    const s=sat(730071);s.cash=30000;
    s.campaign!.studio!.kits.push({id:'codex',serial:'codex-1',actor:'bluewhale',created:0});
    const stats=(tier:Tier)=>view(apply(s,enter('bridge',team.slice(0,2),tier))).halftime!.team.players;
    const quick=stats('quick'),full=stats('full');
    expect(quick[0]!.boosted).toBe(false);expect(full[0]!.boosted).toBe(true);
    expect(full[0]!.speed).toBeCloseTo(quick[0]!.speed*1.08);
    expect(full[1]).toEqual(quick[1]);
});
