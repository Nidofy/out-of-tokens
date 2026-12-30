// The integrated catalog is the live target. Preserve the bare fingerprints as
// the negative control, without relying on a sibling worktree at verification time.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {root,sum} from './balance-kit.mjs';

export function verifyRehearsal({rows,cases,content,rules,inheritance,continued}){
    const read=name=>JSON.parse(readFileSync(root+name+'.json'));
    const soul=read('sisters-compatibility'),trial=read('sisters-play');
    const paths=JSON.parse(gunzipSync(readFileSync(root+'sisters-play.json.gz')));
    assert.equal(trial.engineVersion,engineVersion);
    assert.equal(trial.fileHash,soul.sourceSHA256);
    assert.equal(soul.external,false);
    assert.deepEqual(soul.node,{content,rules});
    assert.notEqual(soul.standalone.content,content);
    assert.notEqual(soul.standalone.rules,rules);
    assert.equal(trial.corpusContent,content);
    assert.deepEqual(trial.withPack,soul.node);
    assert.deepEqual([soul.sisters,soul.stories,soul.duos,soul.threads],[14,42,14,16]);
    assert.deepEqual(soul.effective,[20,40,65,85]);
    const finals=[...rows.map(x=>[x.name,x.hashes.at(-1)]),...cases.map(x=>[x.name,x.final.digest])];
    assert.deepEqual(trial.finalStates,{routes:finals.length,changed:0,hash:hash(finals)});
    const sources=inheritance.results.map(({name,targetHash})=>{
        const x=continued.results[name];
        return [name,targetHash,x.stateHash,x.receiptHash,true];
    });
    assert.deepEqual(trial.inheritance,{sources:81,matches:81,hash:hash(sources)});
    for(const host of ['node','chromium','webkit']){
        assert.ok(trial[host].version);
        assert.equal(trial[host].digest,hash(trial.verified));
        if(host!=='node'){
            const {version,...seen}=soul.browsers[host];
            assert.equal(trial[host].version,version);
            assert.deepEqual(seen,soul.node);
        }
    }
    assert.equal(hash(paths),trial.pathsHash);
    assert.equal(paths.length,6);
    assert.deepEqual(paths[0].prefix,rows.find(r=>r.name==='champions-26').commands);
    assert.deepEqual(paths.map(({seed,prefix,startHash,children})=>({seed,startHash,commands:prefix.length,
        commandHash:hash(prefix),children:children.map(x=>x.id)})),trial.starts);
    const arms=paths.flatMap(p=>p.children);
    assert.deepEqual(arms.map(a=>[a.id,a.endHash]),trial.verified.map(r=>[r.id,r.state]));
    assert.equal(sum(arms,x=>x.commands.length),trial.trialCommands);
    const branches=new Map(arms.map(r=>[r.id,r]));
    assert.equal(branches.size,33);
    const issued=branches.get('stories').commands.slice();
    assert.equal(issued.length,trial.storyCommands);
    assert.deepEqual(issued.filter(x=>x.action==='story').map(x=>x.id),trial.stories.map(x=>x.id));
    assert.deepEqual(issued.filter(x=>x.action==='chat-reply').map(x=>x.id),trial.chats);
    assert.equal(new Set(trial.chats).size,16);
    assert.equal(new Set(trial.stories.map(x=>x.id)).size,56);
    assert.ok(trial.stories.every(x=>x.gate===x.affinity));
    for(const gate of soul.effective)assert.equal(trial.stories.filter(t=>t.gate===gate).length,14);
    assert.equal(new Set(trial.duos.map(d=>d.id)).size,14);
    assert.equal(trial.attempts,sum(trial.duos,d=>d.jobs.length));
    assert.equal(trial.delivered,28);
    for(const d of trial.duos){
        assert.equal(d.jobs.filter(j=>j.delivered).length,2);
        const {id,on,off,count,example}=d;
        const a=branches.get(id+'/on'),b=branches.get(id+'/off');
        assert.deepEqual([a.commands.length,a.endHash],[on.commands,on.stateHash]);
        assert.deepEqual([b.commands.length,b.endHash],[off.commands,off.stateHash]);
        const commands=a.commands.slice(0,count);
        const matched=commands.filter(x=>!(x.action==='duo'&&x.id===id));
        assert.equal(matched.length,count-1);
        assert.deepEqual(matched,b.commands.slice(0,count-1));
        issued.push(...commands);
        if(example.kind==='clarify'){
            assert.ok(on.chance>off.chance);
            assert.equal(on.chance,example.chance);
            continue;
        }
        assert.equal(on.status,'review');
        assert.equal(off.status,'review');
        if(!example.event)assert.equal(on.firstWP,on.predictedWP);
        if(example.kind==='efficiency')assert.ok(on.firstWP>off.firstWP&&on.predictedWP>off.predictedWP);
        if(example.kind==='quality')assert.ok(on.lower>off.lower&&on.quality>off.quality);
        if(example.kind==='energySave')assert.equal(on.afterEnergy-off.afterEnergy,off.energyCost-on.energyCost);
        if(example.kind==='defectGuard')for(const [key,original] of [['on',a],['off',b]]){
            const extra=branches.get(id+'/unreviewed/'+key),result=d.unreviewed[key];
            assert.deepEqual([extra.commands.length,extra.endHash],[result.commands,result.stateHash]);
            const prefix=original.commands.slice(0,count-Number(key==='off')).map(x=>
                x.type==='assign'&&x.job===example.job?{...x,team:x.team.filter(m=>m.role!=='reviewer')}:x);
            assert.deepEqual(extra.commands.slice(0,prefix.length),prefix);
        }
    }
    assert.ok(trial.duos.some(d=>d.unreviewed&&d.unreviewed.on.defects<d.unreviewed.off.defects));
    assert.equal(issued.length,trial.commands);
    assert.equal(hash(issued),trial.commandHash);
    return {pack:trial.fileHash,paths:trial.pathsHash,digest:trial.node.digest,branches:branches.size,
        commands:trial.trialCommands,routes:finals.length,imports:sources.length};
}
