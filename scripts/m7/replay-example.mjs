// Reproduce one case in an interactive session without running a bot,
// editing a snapshot, or reading a player save. No output is written to disk.
// Example: node scripts/m7/replay-example.mjs qwen
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {hash,save} from '../../packages/oot-persistence/dist/index.js';
import {c,args,root,run,fresh,classicSample} from './balance-kit.mjs';
import {projectResult} from './work-fork.mjs';

const path=name=>root+'balance/'+name+'.json';
const meta=name=>JSON.parse(readFileSync(path(name)));
function read(name){
    const data=JSON.parse(gunzipSync(readFileSync(path(name)+'.gz')));
    assert.equal(hash(data),meta(name).rowsHash);
    return data;
}
const {actors,records,prefixes}=read('witnesses');
const classics=meta('classics').tests.map(t=>t.key),cups=meta('arena').byCup;
const choices=[...actors.map(a=>a.ids[0]),'scope','meeting','rate-limit',...classics,...Object.keys(cups)];
const [selection]=args;
if(args.length!==1||!['all',...choices].includes(selection))
    throw Error('Choose one of '+[...choices,'all'].join(', '));
const include=name=>selection===name||selection==='all';
const saved=new Map(),rows=[];
async function play(key,{seed,prefix,startHash},commands,endHash){
    if(!saved.has(startHash)){
        const s=run(fresh(seed),prefix);
        assert.equal(hash(s),startHash);
        saved.set(startHash,save(c,seed,prefix,s));
    }
    const game=new GameSession(c,seed);
    await game.importSave(saved.get(startHash));
    const start=game.workerSnapshot().state;
    assert.equal(hash(start),startHash);
    for(const cmd of commands)assert.equal(game.send(cmd).error,null,key+' '+JSON.stringify(cmd));
    const end=game.workerSnapshot().state;
    assert.equal(hash(end),endHash,key);
    const text=await game.exportSave();
    const copy=new GameSession(c,seed);
    await copy.importSave(text);
    assert.equal(hash(copy.workerSnapshot().state),endHash);
    assert.deepEqual(copy.getExperienceView().receipts,game.getExperienceView().receipts);
    if(selection!=='all')console.log(key,seed,'prefix',prefix.length,'slot',start.absoluteSlot,'end',endHash);
    return {game,start,end};
}
for(const [i,r] of records.entries()){
    const name=r.kind==='cast'?actors.find(a=>a.witnesses.includes(i)).ids[0]:r.kind;
    if(!include(name))continue;
    const p=prefixes[r.ref];
    for(const b of r.branches){
        const key=name+'/'+i+'/'+b.label;
        const {start,end}=await play(key,p,b.commands,b.endHash);
        const result=projectResult(start,end,r.job,b.commands);
        assert.equal(result.net,b.net);
        assert.ok(result.delivered);
        const job=end.jobs.find(j=>j.id===r.job);
        rows.push({key,seed:p.seed,job:r.job,template:start.jobs.find(j=>j.id===r.job).template,
            crew:job.team.map(m=>m.character+'/'+m.mode).join(' + '),elapsed:result.elapsed,net:result.net/100});
    }
}
for(const name of classics.filter(include)){
    const {state,prefix,converted}=await classicSample(name);
    saved.set(hash(state),converted);
    for(const b of read('classics').filter(x=>x.key===name)){
        const key=name+'/'+b.route;
        const {seed,startHash}=b;
        assert.equal(hash(state),startHash);
        const {end}=await play(key,{seed,prefix,startHash},b.commands,b.endHash);
        const job=b.commands.at(-1).job;
        assert.equal(end.jobs.find(x=>x.id===job).status,'delivered');
        rows.push({key,seed,job,quality:b.quality,late:b.late,net:b.net/100});
    }
}
if(Object.keys(cups).some(include)){
    const arena=read('arena');
    for(const cup of Object.keys(cups).filter(include))for(const [move,{example}] of Object.entries(cups[cup].stats)){
        const row=arena.rows[example];
        assert.equal(row.best,move);
        const prefix=[...arena.prefixes[row.origin],row.enter];
        for(const b of row.arms){
            const key=cup+'/'+example+'/'+b.move;
            const {game}=await play(key,{seed:row.seed,prefix,startHash:row.initialHash},[b.command],b.hash);
            assert.deepEqual(game.view.arena.clashFrames,b.frames);
            rows.push({key,seed:row.seed,crew:row.enter.team.join(' + '),home:b.end.home,away:b.end.away,
                won:b.won,draw:b.draw,BT:b.delta,best:b.move===move});
        }
    }
}
assert.ok(rows.length);
if(selection==='all')assert.equal(rows.length,121+8+45);
else console.table(rows);
console.log(selection,rows.length,'session branches verified, including reload and receipt equality');
