import {createHash} from 'node:crypto';
import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,replayCommands,runIsolated} from 'oot-core';
import {createWorkDecisions,observeDecisions} from 'oot-platform';
import {extractMigrationSnapshot,hash} from 'oot-persistence';
import {meters} from './city-measures.js';
import {episode,root} from './city-episode.js';
import {policyFor} from './city-market-policy.js';
import {measuredEpisode} from './measured-episode.js';

const c=loadCityCandidate();

it('keeps private batch trials identical to a public policy, including all audit measurements',()=>{
    const start=root(createInitialState(c,730122)),before=structuredClone(start);
    const a=meters(c,start.state),b=meters(c,start.state);
    const full=episode(c,start,64,policyFor('cash'),a.audit);
    const fast=measuredEpisode(c,start,64,'cash',b);
    expect(full.error).toBeNull();
    expect(fast).toStrictEqual(full);
    expect(b.finish(fast)).toStrictEqual(a.finish(full));
    expect(JSON.stringify(extractMigrationSnapshot(fast.state))).toBe(JSON.stringify(extractMigrationSnapshot(full.state)));
    expect(start).toStrictEqual(before);
});

it('discards failed private drafts, even after observer exceptions and repeat runs',()=>{
    const s=createInitialState(c,730123),before=structuredClone(s),advance={type:'advance'};
    let index=0;
    expect(()=>runIsolated(s,c,()=>({input:index++===0?advance:{type:'invalid'}}))).toThrow('REPLAY_COMMAND:');
    expect(()=>runIsolated(s,c,()=>({input:advance}),()=>{throw Error('abort');})).toThrow('abort');
    const a=replayCommands(s,[advance],c),b=replayCommands(s,[advance],c);
    expect(a).toStrictEqual(b);
    a.actors[0]!.energy=0;
    a.campaign!.office!.items.length=0;
    expect(b).toStrictEqual(replayCommands(s,[advance],c));
    expect(s).toStrictEqual(before);
});

it('shares only frozen public data between transient observations',()=>{
    const s=createInitialState(c,730124),before=hash(s),content=hash(c);
    const see=createWorkDecisions(c);
    const a=see(s,0).view,b=observeDecisions(s,c,0).view;
    expect(a.actors.map(x=>x.clarifyChance)).toEqual(b.actors.map(x=>x.clarifyChance));
    expect(a.jobs.map(x=>x.weights)).toEqual(b.jobs.map(x=>x.weights));
    expect(a.possibleStops).toEqual(b.possibleStops);
    expect(()=>{a.catalog!.software[0]!.requires.push('other');}).toThrow();
    expect(()=>{a.campaign!.unlocked.push('other');}).toThrow();
    expect(()=>{a.office!.items[0]!.slot=null;}).toThrow();
    a.campaign!.hardware.compute=777;
    a.actors[0]!.energy=0;
    a.jobs.length=0;
    expect(policyFor('cash')(see(s,1))).toEqual(policyFor('cash')(observeDecisions(s,c,1)));
    expect(hash(s)).toBe(before);
    expect(hash(c)).toBe(content);
});

it('keeps canonical UTF-16 key order, control character escaping and JSON number semantics',()=>{
    const value={'2':-0,'10':NaN,'ab\n':'a"b\\\t','中文':['龍',null,undefined,Infinity],skip:undefined,
        ...JSON.parse('{"__proto__":"safe"}')};
    const canonical='{"10":null,"2":0,"__proto__":"safe","ab\\n":"a\\"b\\\\\\t","中文":["龍",null,null,null]}';
    expect(hash(value)).toBe(createHash('sha256').update(canonical).digest('hex'));
});

it('rechecks every key on shape collisions and never reuses a previous row value',()=>{
    const batch=[{z:2,b:'old',a:null},{z:3,b:'new',a:4},{z:0,c:5,a:6},
        {z:0,c:undefined,a:7},{z:9,a:8,c:7},{'':1,'雪':2},{}];
    const canonical='[{"a":null,"b":"old","z":2},{"a":4,"b":"new","z":3},{"a":6,"c":5,"z":0},'+
        '{"a":7,"z":0},{"a":8,"c":7,"z":9},{"":1,"雪":2},{}]';
    expect(hash(batch)).toBe(createHash('sha256').update(canonical).digest('hex'));
    batch[0]!.z=99;
    expect(hash(batch)).toBe(createHash('sha256').update(canonical.replace('"z":2','"z":99')).digest('hex'));
});
