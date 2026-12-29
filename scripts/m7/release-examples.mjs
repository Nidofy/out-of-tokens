// Rebuild playable 0.20.0 saves from public commands only. The pinned post-balance
// trace supplies independent expected states, including the corrected Monday tender.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createInitialState,dispatchCommand,engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {compareBooks} from './package-scenarios.mjs';

export const moves={'bridge-sun':'strip','bridge-gale':'guard','soccer-press':'wing',
    'tron-corner':'edge','tactics-swap':'switch','boss-partners':'combo'};
export const exampleNames=['chapter-2','chapter-4','graduation','star-iron',...Object.keys(moves),
    'book-a','book-b','rescue-loop','rescue-retry','week'];

// The legal trace's demo starts at slot 132 and expires at 133. Move that
// single order to the next public window, so Monday starts with a usable bid.
function monday(commands){
    const next=commands.slice();
    const [demo]=next.splice(427,1);
    assert.deepEqual([demo.action,demo.tenderId,demo.expectedVersion],['start-demo','city:1:6',1]);
    next.splice(431,0,{...demo,tenderId:'city:1:8'});
    return next;
}

export function releaseExamples(c,add){
    const root='harness/m7/0200/';
    const trace=JSON.parse(gunzipSync(readFileSync(root+'trajectories-tuned.json.gz')));
    const checked=JSON.parse(readFileSync(root+'trace-tuned-candidate.json'));
    assert.equal(engineVersion,'0.20.0');
    assert.equal(trace.content,hash(c));
    assert.equal(hash(trace.rows.map(({name,seed,commands})=>({name,seed,commands}))),checked.commandHash);
    assert.equal(hash(trace.rows.map(r=>r.hashes)),checked.node.digest);
    const states={};
    const examples=exampleNames.map(name=>{
        const move=moves[name];
        const key=move?name+'-'+move:name==='week'?'week-current':name;
        const row=trace.rows.find(r=>r.name===key);
        assert.ok(row&&!row.reject,key);
        const commands=move?row.commands.slice(0,-1):name==='week'?monday(row.commands):row.commands;
        let state=createInitialState(c,row.seed);
        for(const cmd of commands){
            const res=dispatchCommand(state,cmd,c);
            assert.equal(res.error,null,JSON.stringify([name,cmd,res.error]));
            state=res.state;
        }
        const file='examples/'+name+'.json',seed=row.seed,slot=state.absoluteSlot;
        const {chapter,arena}=state.campaign;
        const cup=arena?.active?.match.board.cup;
        assert.equal(cup,move?name.split('-')[0]:undefined,name);
        if(move){
            const next=dispatchCommand(state,row.commands.at(-1),c);
            assert.equal(next.error,null);
            assert.equal(hash(next.state),row.hashes.at(-1));
            assert.equal(next.state.campaign.arena.history.at(-1).won,true,name);
        }
        const stateHash=hash(state);
        // Independent dispatch of the revised week at the reference engine 7b55e541.
        assert.equal(stateHash,name==='week'?'37a97e89c09aa230f3e269768cd9ba64c68ef407bae013714007e5905769b250':
            row.hashes[commands.length-1],key);
        const text=save(c,seed,commands,state);
        assert.equal(hash(restore(c,text).state),stateHash);
        states[name]=state;
        add(file,text);
        return {file,seed,slot,chapter,commands:commands.length,stateHash,...(cup?{cup}:{})};
    });
    for(const n of [2,4])assert.equal(states['chapter-'+n].campaign.chapter,n);
    assert.equal(states.graduation.campaign.finale.ending,'independent');
    const star=states['star-iron'];
    assert.equal(star.cash,3600);
    assert.equal(star.campaign.career.iron,true);
    assert.equal(star.campaign.studio.kits[0].actor,'gpt_sol');
    compareBooks(states['book-a'],states['book-b']);
    for(const kind of ['loop','retry'])assert.ok(states['rescue-'+kind].jobs.some(j=>
        j.status==='hotspot'&&j.handover.hotspot===kind));
    assert.equal(states.week.absoluteSlot,140);
    const bid=states.week.campaign.city.tenders['city:1:8'];
    assert.deepEqual([bid.kind,bid.status,bid.postedAt,bid.closeSlot],['public','ready',133,145]);
    return examples;
}
