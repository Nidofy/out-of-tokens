import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {arenaView,arenaClashFrames} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {root} from '../../apps/sim-cli/dist/city-episode.js';
import {c,step,run,fresh,seeds,splits,report,tally,mapGroups,quick} from './balance-kit.mjs';

import {compare,placement,first} from './arena-rank.mjs';

const cupCases=JSON.parse(readFileSync('harness/m7/0190/final-duel/cross-cups.json'));
const seasonal=JSON.parse(readFileSync('harness/m7/0190/seasons/season-choices.json'));
const rows=[],prefixes={},unavailable=[];
function evaluate(start,enter,origin,key){
    const s=step(start,enter),v=arenaView(s,c),b=v.halftime.board,initialHash=hash(s);
    assert.equal(v.moves.length,3);
    const arms=v.moves.map(({move})=>{
        const command={type:'arena',action:'play',id:v.halftime.id,move};
        const result=step(s,command),replay=result.campaign.arena.history.at(-1);
        const e=replay.end,frames=arenaClashFrames(replay);
        assert.deepEqual(arenaView(result,c).clashFrames,frames);
        assert.equal(frames[0].atMs,0);
        assert.equal(frames.at(-1).atMs,4600);
        const tactic=frames.find(f=>f.kind==='tactic');
        assert.deepEqual([tactic.atMs,tactic.move,tactic.home,tactic.away],[2000,move,b.home,b.away]);
        assert.deepEqual([frames.at(-1).home,frames.at(-1).away,frames.at(-1).won,frames.at(-1).draw],
            [e.home,e.away,replay.won,replay.draw]);
        for(let i=1;i<frames.length;i++){
            const prev=frames[i-1],f=frames[i];
            assert.ok(f.atMs>prev.atMs);
            assert.equal(f.home,prev.home+f.homeDelta);
            assert.equal(f.away,prev.away+f.awayDelta);
        }
        const beats=frames.filter(f=>f.kind==='clash');
        if(e.cup==='bridge'){
            assert.deepEqual(beats.map(f=>f.trial),e.trials);
            for(const f of beats)assert.deepEqual([f.homeDelta,f.awayDelta],[f.trial.points,f.trial.rivalPoints]);
        }
        if(e.cup==='tactics'){
            for(const key of ['formation','swapped','read','power','guard'])assert.equal(beats.at(-1)[key],e[key]);
        }
        if(e.cup==='tron'){
            assert.equal(frames.at(-1).rank,e.rank);
            assert.deepEqual(beats.at(-1).points,e.sides.map(s=>s.claims.length));
            for(const f of beats){
                assert.equal(f.home,f.points[0]);
                assert.equal(f.away,Math.max(...f.points.slice(1)));
            }
        }
        if(e.cup==='soccer'){
            assert.equal(frames.at(-1).table,e.table);
            assert.equal(frames.at(-1).opponent,e.opponent);
            assert.equal(e.goals,e.home-b.home);
            assert.equal(e.conceded,e.away-b.away);
        }
        if(e.cup==='boss'){
            assert.deepEqual(beats[0].hazards,b.hazards);
            assert.equal(beats[0].hit,b.hazards.reduce((s,x)=>s+x.damage,0));
            assert.equal(beats[0].dealt,b.damage);
            const armor=frames.filter(f=>f.kind==='armorBreak');
            assert.equal(armor.length,Number(e.stage===2));
            if(armor.length){
                const i=frames.indexOf(armor[0]);
                assert.equal(frames[i-1].away,0);
                assert.equal(armor[0].away,3000);
            }
            const actual=frames.filter(f=>f.atMs>2000&&f.kind==='clash');
            assert.equal(actual.length,e.beats.length);
            e.beats.forEach((beat,i)=>{
                const f=actual[i];
                for(const k of Object.keys(beat))assert.equal(f[k],beat[k]);
                assert.equal(f.homeDelta+beat.hit+beat.friendly,0);
                assert.equal(f.awayDelta+beat.dealt,0);
            });
        }
        assert.equal(hash(s),initialHash);
        return {move,command,...placement(replay),prizes:replay.prizes,end:e,frames,hash:hash(result)};
    });
    const best=first(arms);
    const situation=b.weather??b.shape??b.circuit??b.tell??b.chain;
    rows.push({origin,key,seed:s.seed,slot:s.absoluteSlot,cup:enter.cup,situation,enter,initialHash,board:b,best,arms});
}
for(const x of cupCases.matches){
    const origin='classic-'+x.seed;
    prefixes[origin]=Array(cupCases.prefix.repeat).fill(cupCases.prefix.command);
    evaluate(run(fresh(x.seed),prefixes[origin]),x.enter,origin,x.name);
}
for(const x of seasonal.rows){
    prefixes[x.prefix]=seasonal.prefixes[x.prefix];
    evaluate(run(fresh(x.seed),prefixes[x.prefix]),x.command,x.prefix,x.key);
}
// Fixed operating route to real qualifier weekends, then compare two crews
// and all available quick/ticket entries at identical public halftime states.
for(const split of splits)for(const seed of seeds(split,301,16)){
    const start=root(fresh(seed));
    const runAll=measuredEpisode(c,start,162,'cash',meters(c,start.state));
    assert.equal(runAll.error,null);
    for(const slot of [106,162]){
        if(runAll.state.absoluteSlot<slot){unavailable.push({seed,slot,reason:runAll.reason});continue;}
        const key=split+'-'+seed+'-'+slot;
        const trial=slot===162?runAll:measuredEpisode(c,start,slot,'cash',meters(c,start.state));
        assert.equal(trial.error,null);
        const s=trial.state,v=arenaView(s,c);
        assert.equal(v.info.open,true);
        prefixes[key]=trial.commands;
        for(const cup of v.cups)for(const bill of v.fees.filter(x=>x.id==='quick'||x.id==='ticket')){
            const roster=v.roster.filter(r=>!r.busy&&r.energy>=bill.energy);
            if(bill.blocked||roster.length<cup.min){
                unavailable.push({seed,slot,cup:cup.id,tier:bill.id,reason:bill.blocked??'crew'});continue;
            }
            const value=id=>{
                const a=s.actors.find(a=>a.id===id);
                const d=c.versions.find(x=>x.id===a.version).skills;
                return d.reason+d.create;
            };
            const ids=roster.map(x=>x.id);
            const teams=[ids.slice(0,cup.min),ids.slice().sort((a,b)=>value(b)-value(a)).slice(0,cup.max)];
            if(teams[0].join()===teams[1].join())teams.pop();
            for(const team of teams)evaluate(s,{type:'arena',action:'enter',cup:cup.id,tier:bill.id,team},key,'operating');
        }
    }
}
const byCup=mapGroups(rows,x=>x.cup,group=>{
    const moves=group[0].arms.map(a=>a.move);
    const stats=Object.fromEntries(moves.map(move=>[move,{first:tally(group,x=>x.best===move),
        won:tally(group,x=>x.arms.find(a=>a.move===move).won),
        behind:tally(group,x=>x.arms.some(a=>compare(a,x.arms.find(y=>y.move===move))<0)),
        example:rows.indexOf(group.find(x=>x.best===move))}]));
    return {n:group.length,stats,neverOutscored:moves.filter(m=>!stats[m].behind)};
});
const summary={forks:rows.length,outcomes:rows.length*3,unavailable:unavailable.length,byCup,
    armorBreaks:rows.flatMap(x=>x.arms).filter(a=>a.frames.some(f=>f.kind==='armorBreak')).length};
report('arena',summary,{prefixes,rows,unavailable});
console.log(JSON.stringify(byCup));
if(!quick){
    assert.equal(Object.keys(byCup).length,5);
    for(const cup of Object.values(byCup)){
        assert.deepEqual(cup.neverOutscored,[]);
        for(const result of Object.values(cup.stats))assert.ok(result.first>0);
    }
    assert.ok(summary.armorBreaks>0);
}
