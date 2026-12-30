// One continuous career per route combination. Replay the complete canal run,
// never splice in the state from an independent grid or commons experiment.
// The only reused material for the later jobs is the published team choice.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {getViewModel,chapterGoal,liquidCash,engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {c,run,fresh,root,step,sum} from './balance-kit.mjs';
import {archive} from './balance-archive.mjs';
import {advance,defaultChoice,finishCommand} from './work-fork.mjs';
import {initialize,batch} from './trace-probe.mjs';
import {runBrowsers} from './browser-core.mjs';

const ids=['canal-artisan-atlas','winter-grid','open-eval-commons'];
const routes=archive('flagship-routes').raw.slice(0,6);
const input=id=>routes.filter(r=>r.name.startsWith(id+'/'));
const campaign=(action,id,target)=>({type:'campaign',action,id,...(target?{target}:{})});
function career(canal,grid,commons){
    const choices=[canal,grid,commons].map(r=>r.name.split('/')[1]);
    const name=choices.join('/'),seed=canal.seed;
    const commands=canal.commands.slice(),marks=[],projects=[];
    let s=run(fresh(seed),commands);
    assert.equal(hash(s),canal.stateHash);
    const send=cmd=>{
        s=step(s,cmd);
        commands.push(cmd);
        assert.ok(!s.bankrupt&&commands.length<1500,name);
    };
    const tick=()=>send(s.pending?defaultChoice(s):advance);
    const checkpoint=label=>{
        const digest=hash(s);
        const encoded=save(c,seed,commands,s);
        const mark={label,index:commands.length,slot:s.absoluteSlot,chapter:s.campaign.chapter,
            bytes:Buffer.byteLength(encoded),digest,liquid:liquidCash(s),research:s.campaign.research,reputation:s.reputation};
        s=restore(c,encoded).state;
        assert.equal(hash(s),digest);
        marks.push(mark);
    };
    const observe=(id,route)=>{
        const current=s.campaign.projects[id];
        assert.ok(current.completed);
        assert.equal(current.route,route);
        const attempts=current.history.map(job=>{
            const j=s.jobs.find(r=>r.id===job);
            // Standard project jobs record phase deliveries in the ledger.
            const paidAt=s.ledger.filter(x=>x.reason==='delivery:'+job).map(x=>x.slot);
            if(j.status==='delivered')assert.equal(paidAt.length,j.phase);
            return {job,template:j.template,status:j.status,quality:j.quality,paidAt};
        });
        const view=getViewModel(s,c).projects.find(r=>r.id===id);
        assert.equal(view.feedbackHistory.length,3);
        projects.push({id,route,attempts,accounting:view.accounting});
        checkpoint(id);
    };
    observe(ids[0],choices[0]);
    for(const [i,source] of [[1,grid],[2,commons]]){
        assert.ok(chapterGoal(s,c).ready,name+' '+JSON.stringify(chapterGoal(s,c)));
        send(campaign('chapter','next'));
        const id=ids[i],route=choices[i],at=()=>s.campaign.projects[id];
        if(i===1)assert.deepEqual(chapterGoal(s,c).requirements.filter(r=>!r.met).map(r=>r.id),['bid']);
        send(campaign('project-start',id,route));
        while(!at().completed){
            assert.ok(at().attempts<=3,name);
            const plan=source.steps[at().step],job=at().job;
            const actual=()=>s.jobs.find(j=>j.id===job);
            assert.equal(actual().template,plan.template);
            if(s.purchased<2000)send({type:'buy',amount:2000});
            send({type:'accept',job});
            send({type:'assign',job,team:plan.team});
            while(s.pending||!['delivered','breached'].includes(actual().status)){
                if(!s.pending&&actual().status==='review')send(finishCommand(s,actual()));
                else tick();
            }
            send(campaign('project-next',id));
        }
        observe(id,route);
    }
    assert.ok(s.campaign.career.gallery.projects.includes(ids[2]));
    for(const world of ['paper','slime']){
        let actor;
        while(s.pending||!(actor=getViewModel(s,c).actors.find(a=>!a.busy&&a.energy>=30)))tick();
        send(campaign('expedition',actor.id,world));
    }
    while(s.pending||!chapterGoal(s,c).ready)tick();
    send(campaign('chapter','next'));
    send(campaign('ending','independent'));
    assert.equal(s.campaign.finale.ending,'independent');
    checkpoint('independent');
    send({type:'career',action:'graduate',origin:'garage',iron:false});
    const honors=s.campaign.career.gallery.projects.filter(x=>ids.includes(x));
    assert.deepEqual(honors.slice().sort(),ids.slice().sort());
    assert.equal(s.campaign.chapter,0);
    checkpoint('graduation');
    return {name,seed,commands,commandHash:hash(commands),marks,projects,honors};
}
const rows=[];
for(const a of input(ids[0]))for(const b of input(ids[1]))for(const d of input(ids[2])){
    const row=career(a,b,d);
    rows.push(row);
    console.log(row.name,row.commands.length,row.marks[3].liquid,row.projects.map(t=>t.attempts.length));
}
assert.equal(rows.length,8);
assert.equal(new Set(rows.map(r=>r.name)).size,8);
const write=process.argv.includes('--write');
assert.deepEqual(process.argv.slice(2),write?['--write']:[]);
const inputs=rows.map(({name,seed,commands})=>({name,seed,commands}));
initialize(c);
const hashes=await batch(inputs,'public');
for(const [i,row] of rows.entries()){
    assert.equal(hashes[i].length,row.commands.length);
    for(const point of row.marks)assert.equal(point.digest,hashes[i][point.index-1]);
}
const digest=hash(hashes);
const browsers=await runBrowsers('scripts/m7/trace-probe.mjs',async(page,engine)=>{
    await page.evaluate(c=>M7Probe.initialize(c),c);
    for(const [i,item] of inputs.entries()){
        const [actual]=await page.evaluate(r=>M7Probe.batch([r],'public'),item);
        assert.deepEqual(actual,hashes[i],engine+' '+item.name);
    }
    return {digest};
},new Map(),true);
const hosts={node:{version:process.version,digest},...browsers};
const raw=rows.map((row,i)=>({...row,hashes:hashes[i]}));
const summary={engineVersion,contentHash:hash(c),cases:rows.length,steps:sum(rows,r=>r.commands.length),
    checkpoints:sum(rows,r=>r.marks.length),rowsHash:hash(raw),hosts,
    careers:rows.map(({commands,...row})=>({...row,count:commands.length}))};
const file=root+'flagship-careers.json';
if(write){
    writeFileSync(file+'.gz',gzipSync(JSON.stringify(raw),{level:9}));
    writeFileSync(file,JSON.stringify(summary,null,2)+'\n');
}else{
    assert.deepEqual(JSON.parse(gunzipSync(readFileSync(file+'.gz'))),raw);
    assert.deepEqual(JSON.parse(readFileSync(file)),summary);
}
console.log('Eight careers',summary.steps,'steps',summary.checkpoints,'checkpoints',digest);
