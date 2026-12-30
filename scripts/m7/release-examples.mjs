// Rebuild current saves from public commands. Preserve both original rescue
// contracts by importing their sealed snapshots before the new deck can draw.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createInitialState,dispatchCommand,engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,restore,save,convertLegacyNode} from '../../packages/oot-persistence/dist/index.js';
import {compareBooks} from './package-scenarios.mjs';

export const moves={'bridge-sun':'strip','bridge-gale':'guard','soccer-press':'wing',
    'tron-corner':'edge','tactics-swap':'switch','boss-partners':'combo'};
export const exampleNames=['chapter-2','chapter-4','graduation','star-iron',...Object.keys(moves),
    'book-a','book-b','rescue-loop','rescue-retry','week'];

export async function releaseExamples(c,add){
    const root='harness/m7/0210/';
    const trace=JSON.parse(gunzipSync(readFileSync(root+'trajectories-tuned.json.gz')));
    const checked=JSON.parse(readFileSync(root+'trace-tuned-candidate.json'));
    assert.equal(engineVersion,'0.21.0');
    assert.equal(trace.content,hash(c));
    assert.equal(hash(trace.rows.map(({name,seed,commands})=>({name,seed,commands}))),checked.commandHash);
    assert.equal(hash(trace.rows.map(r=>r.hashes)),checked.node.digest);
    const states={};
    const originals=new Map(JSON.parse(gunzipSync(readFileSync(root+'native-sources.json.gz'))));
    const checkedImports=JSON.parse(readFileSync(root+'inheritance.json')).results;
    const examples=[];
    for(const name of exampleNames){
        if(name.startsWith('rescue-')){
            const key='0.19.1/'+name,text=originals.get(key);
            const {state,converted}=await convertLegacyNode(c,text);
            const {seed,absoluteSlot:slot,campaign:{chapter}}=state;
            const stateHash=hash(state),file='examples/'+name+'.json';
            assert.equal(stateHash,checkedImports.find(x=>x.name===key).targetHash);
            assert.equal(hash(restore(c,converted).state),stateHash);
            assert.ok(state.jobs.some(j=>j.template==='m7-rescue'&&j.status==='hotspot'));
            states[name]=state;
            add(file,converted);
            examples.push({file,seed,slot,chapter,commands:0,stateHash,source:key});
            continue;
        }
        const move=moves[name];
        const key=move?name+'-'+move:name==='week'?'week-monday':name;
        const row=trace.rows.find(r=>r.name===key);
        assert.ok(row&&!row.reject,key);
        const commands=move?row.commands.slice(0,-1):row.commands;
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
        assert.equal(stateHash,row.hashes[commands.length-1],key);
        const text=save(c,seed,commands,state);
        assert.equal(hash(restore(c,text).state),stateHash);
        states[name]=state;
        add(file,text);
        examples.push({file,seed,slot,chapter,commands:commands.length,stateHash,...(cup?{cup}:{})});
    }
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
    const bid=Object.values(states.week.campaign.city.tenders).find(t=>t.kind==='public'&&t.status==='ready');
    assert.deepEqual([bid.kind,bid.status,bid.postedAt,bid.closeSlot],['public','ready',133,145]);
    return examples;
}
