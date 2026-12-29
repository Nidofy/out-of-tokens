// Independent, public-dispatch recheck of selected reversals. Selection uses
// the complete archived denominators. Both the original arm and its direct
// alternative must deliver. Store exact prefixes so a witness can be replayed
// without rerunning a policy or constructing a state by hand.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {root,by,step,run,fresh,report,tally,mapGroups,graduation} from './balance-kit.mjs';
import {advance,projectResult} from './work-fork.mjs';
const file=name=>root+'balance/'+name+'.json';
const metadata=name=>JSON.parse(readFileSync(file(name)));
const raw=name=>{
    const rows=JSON.parse(gunzipSync(readFileSync(file(name)+'.gz')));
    assert.equal(hash(rows),metadata(name).rowsHash);
    return rows;
};
const records=[],prefixes=[];
function playback(kind,seed,prefix,startHash,job,arms){
    const state=run(fresh(seed),prefix);
    assert.equal(hash(state),startHash);
    let ref=prefixes.findIndex(x=>x.startHash===startHash);
    if(ref===-1){
        ref=prefixes.length;
        prefixes.push({seed,prefix,startHash});
    }
    const branches=arms.map(({label,arm})=>{
        const end=arm.commands.reduce((s,cmd)=>step(s,cmd),state);
        const outcome=projectResult(state,end,job,arm.commands);
        assert.ok(outcome.delivered);
        // JSON archives encode a zero debit as 0 (including JS negative zero).
        for(const [key,value] of Object.entries(outcome))
            assert.deepEqual(Object.is(value,-0)?0:value,arm[key],key);
        assert.equal(hash(state),startHash);
        return {label,...outcome,endHash:hash(end)};
    });
    const index=records.length;
    records.push({ref,kind,job,branches});
    return index;
}

const cast=raw('cast');
const actors=metadata('cast').coverage.map(d=>{
    const ids=[d.id,d.other];
    const witnesses=[d.win,d.loss].map((w,i)=>{
        const row=cast.rows[w.row],g=cast.groups[row.group];
        const graduate={type:'career',action:'graduate',origin:g.origin,iron:false};
        const base=[...graduation(g.split).prefix,graduate];
        assert.equal(hash(base),g.graduationPrefixHash);
        const prefix=[...base,...g.commands,...Array(row.slot-g.slot).fill(advance)];
        const arms=ids.map(label=>({label,arm:row.arms.find(a=>a.actor===label)}));
        const [left,right]=arms.map(a=>a.arm.net);
        assert.equal(Math.sign(left-right),i===0?1:-1);
        return playback('cast',g.seed,prefix,row.startHash,row.id,arms);
    });
    assert.equal(records[witnesses[0]].ref,records[witnesses[1]].ref);
    return {ids,witnesses};
});

// Holding seed, commission, clarification and public board fixed, can the
// staffing choice alone produce each possible winner?
const scope=raw('scope'),options=metadata('scope').options;
const groups=Object.values(by(scope.rows,x=>x.ref));
const allWin=(g,complete)=>options.every(opt=>g.some(x=>
    x.winner===opt&&(!complete||x.branches.every(b=>b.delivered))));
const switches=mapGroups(groups,g=>g[0].split,list=>({n:list.length,all:tally(list,g=>allWin(g,false)),
    allDelivered:tally(list,g=>allWin(g,true))}));
const group=groups.find(g=>allWin(g,true));
const post=scope.starts[group[0].ref];
const winners=options.map(option=>{
    const row=group.find(x=>x.winner===option&&x.branches.every(b=>b.delivered));
    const net=row.branches.map(b=>b.net);
    assert.ok(row.branches.every(b=>b.option===option||b.net<net[options.indexOf(option)]));
    const witness=playback('scope',post.seed,post.prefix,post.startHash,post.id,
        row.branches.map(arm=>({label:arm.option,arm})));
    return {witness,option,team:scope.teams[row.team],net,slots:row.branches.map(b=>b.elapsed)};
});

const rate=raw('rate-limit');
const eligible=rate.cases.filter(r=>r.split==='validation'&&r.arms.every(a=>a.delivered));
const grouped=Object.values(by(eligible,r=>r.template+'/'+r.team));
const gain=x=>x.arms[1].net-x.arms[0].net;
const flipped=grouped.filter(g=>g.some(x=>gain(x)>0)&&g.some(x=>gain(x)<0));
const fees=[1,-1].map(side=>{
    const x=flipped[0].find(x=>Math.sign(gain(x))===side);
    const witness=playback('rate-limit',x.seed,x.prefix,x.startHash,x.job,
        x.arms.map(arm=>({label:String(arm.index),arm})));
    return {witness,seed:x.seed,job:x.job,slot:x.slot,template:x.template,team:rate.teams[x.team],
        net:x.arms.map(a=>a.net),elapsed:x.arms.map(a=>a.elapsed)};
});
const events=raw('events');
const morale=[1,-1].map(side=>{
    const x=events.events.find(x=>x.split==='validation'&&x.event==='meeting'&&
        x.branches.every(b=>b.delivered)&&x.branches[1].mood<x.branches[0].mood&&
        Math.sign(x.branches[1].net-x.branches[0].net)===side);
    const prefix=[...events.starts[x.origin].prefix,...x.commands];
    const witness=playback('meeting',x.seed,prefix,x.startHash,x.id,
        x.branches.map(arm=>({label:String(arm.index),arm})));
    return {witness,seed:x.seed,job:x.id,slot:x.slot,mood:x.branches.map(a=>a.mood),
        net:x.branches.map(a=>a.net),quality:x.branches.map(a=>a.quality)};
});

// Distinguish a tournament win from a higher BT settlement and from a
// conditional lead on remaining points. Compare the same three moves on
// every board even when there is a tie or all three have lost.
const arena=raw('arena');
const bt=mapGroups(arena.rows,x=>x.cup,rows=>Object.fromEntries(rows[0].arms.map(({move})=>{
    const gaps=rows.map(x=>{
        const a=x.arms.find(y=>y.move===move);
        const other=x.arms.filter(y=>y.move!==move);
        return {gap:a.delta-Math.max(...other.map(y=>y.delta)),won:a.won,draw:a.draw};
    });
    return [move,{higher:tally(gaps,x=>x.gap>0),lower:tally(gaps,x=>x.gap<0),draw:tally(gaps,x=>x.draw),
        won:tally(gaps,x=>x.won),n:rows.length}];
})));
for(const cup of Object.values(bt))for(const stats of Object.values(cup))assert.ok(stats.lower>0);
const summary={actors:actors.length,prefixes:prefixes.length,forks:records.length,
    branches:records.reduce((n,x)=>n+x.branches.length,0),
    scope:{switches,seed:post.seed,template:post.template,job:post.id,hash:post.startHash,winners},
    paid:{groups:grouped.length,flips:flipped.length,fees},morale,bt};
report('witnesses',summary,{prefixes,records,actors});
console.log(summary.branches,'delivered branches',summary.actors,'actors',post.seed,post.id);
