import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {getViewModel,chapterGoal,dispatchCommand,engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {chapterStarts} from '../../apps/sim-cli/dist/city-episode.js';
import {c,fresh,step,run,sum,root,write} from './balance-kit.mjs';
import {advance,defaultChoice,finishCommand} from './work-fork.mjs';

const sources=JSON.parse(gunzipSync(readFileSync(root+'balance/flagship-routes.json.gz')));
const rows=[];
function branch(seed,prefix){
    const commands=prefix.slice();
    let state=run(fresh(seed),commands);
    const job=id=>state.jobs.find(j=>j.id===id);
    const send=cmd=>{state=step(state,cmd);commands.push(cmd);};
    function tick(){
        assert.ok(!state.bankrupt&&state.absoluteSlot<700);
        send(advance);
        if(state.pending)send(defaultChoice(state));
    }
    function checkpoint(){
        const before=hash(state);
        state=restore(c,save(c,seed,commands,state)).state;
        assert.equal(hash(state),before);
        return {at:state.absoluteSlot,index:commands.length,digest:before};
    }
    function finish(id,until=()=>job(id).status==='delivered'){
        for(let k=0;k<45&&!until();k++){
            const j=job(id);
            if(state.pending)send(defaultChoice(state));
            else if(j.status==='review')send(finishCommand(state,j));
            else tick();
            assert.notEqual(job(id).status,'breached');
        }
        assert.ok(until());
    }
    function retain(name,details){
        const final=checkpoint();
        rows.push({name,seed,commands,commandHash:hash(commands),final,...details});
    }
    return {s:()=>state,commands,job,send,tick,finish,checkpoint,retain};
}

// Selected for reachability, not an estimate of offer frequency. An ordinary
// board with no eligible multi-phase posting for 28 slots is unusually rare.
// A dry scan of the 730001..739999 fixture decks located this window. Every
// emitted command below is replayed from a fresh seed, without the dry scan.
{
    const seed=738142,begin=356;
    const {starts}=chapterStarts(c,fresh(seed),3);
    const prefix=starts.get(3).prefix;
    assert.deepEqual(prefix.at(-1),{type:'campaign',action:'chapter',id:'next'});
    const {s,job,commands,send,tick,finish,checkpoint,retain}=branch(seed,prefix.slice(0,-1));
    while(s().absoluteSlot<begin){
        const review=s().jobs.find(j=>j.status==='review');
        if(s().pending)send(defaultChoice(s()));
        else if(review)send(finishCommand(s(),review));
        else tick();
    }
    send(prefix.at(-1));
    assert.equal(s().campaign.chapterStarted,begin);
    const grid='winter-grid',next={type:'campaign',action:'project-next',id:grid};
    send({type:'campaign',action:'project-start',id:grid,target:'rehearsal'});
    const steps=[];
    const member=(character,role='worker')=>({character,role,mode:['gpt','claude'].includes(character)?'cloud':'local'});
    const team=(a,b)=>[member(a),member(b),member('bluewhale','reviewer')];
    for(let i=0;i<3;i++){
        const id=s().campaign.projects[grid].job;
        if(s().purchased<2000)send({type:'buy',amount:2000});
        send({type:'accept',job:id});
        send({type:'assign',job:id,team:i?team('gpt','claude'):team('kimi','gpt')});
        finish(id);
        steps.push({template:job(id).template,at:s().absoluteSlot,quality:job(id).quality});
        if(i<2)send(next);
    }
    while(s().absoluteSlot<begin+28)tick();
    const invitation=checkpoint();
    const offer=getViewModel(s(),c).fallbackOffer;
    assert.ok(offer.legal&&offer.issuedAt===begin+28);
    const accept={type:'campaign',action:'accept-fallback',id:offer.id};
    const id='job:'+offer.id;
    const waiting=()=>chapterGoal(s(),c).requirements.filter(r=>!r.met).map(r=>r.id);
    assert.deepEqual(waiting(),['bid']);
    const open=branch(seed,commands);
    open.send(next);
    assert.ok(chapterGoal(open.s(),c).ready);
    assert.equal(open.s().campaign.fallback.offer.status,'expired');
    const late=dispatchCommand(open.s(),accept,c);
    assert.equal(late.error,'FALLBACK_EXPIRED');
    assert.equal(late.state,open.s());
    assert.deepEqual(late.events,[]);
    open.retain('grid/open',{begin,invitation,steps,offer:offer.id,error:late.error});
    send(accept);
    send({type:'assign',job:id,team:team('kimi','qwen')});
    finish(id,()=>job(id).phase===1);
    const partial=checkpoint();
    assert.deepEqual(waiting(),['bid']);
    assert.equal(job(id).status,'working');
    const payments=()=>s().ledger.filter(l=>l.reason==='delivery:'+id);
    assert.equal(payments().length,1);
    const active=structuredClone(job(id)),ledger=structuredClone(s().ledger);
    send(next);
    assert.ok(chapterGoal(s(),c).ready);
    assert.equal(s().campaign.fallback.offer.status,'accepted');
    assert.deepEqual(s().ledger,ledger);
    assert.deepEqual(job(id),active);
    send({type:'campaign',action:'chapter',id:'3'});
    const crossed=checkpoint();
    assert.equal(s().campaign.chapter,4);
    assert.deepEqual(job(id),active);
    assert.deepEqual(s().ledger,ledger);
    finish(id);
    assert.equal(job(id).phase,2);
    assert.ok(payments().length===2&&payments().every(x=>x.amount>0));
    const receipts=s().ledger.filter(l=>l.reason.endsWith(':'+id));
    retain('grid/signed',{begin,invitation,steps,offer:offer.id,partial,crossed,receipts});
}

// Remove the reviewer on both issued baselines of every audit. Seal at once,
// including failed deliveries. Fork each actual set of incidents before the
// first appointment. No editing of job progress, clocks or incident flags.
for(const row of sources.slice(7).filter(r=>r.steps[0].handover.kind==='legacy')){
    const {job:id,template}=row.steps[0];
    const index=row.commands.findIndex(x=>x.type==='assign'&&x.job===id);
    const assign=row.commands[index];
    const {s,job,commands,send,tick,checkpoint,retain}=branch(row.seed,row.commands.slice(0,index));
    send({...assign,team:assign.team.filter(m=>m.role!=='reviewer')});
    while(job(id).status==='working')tick();
    assert.equal(job(id).handover.cleared,0);
    send({type:'seal',job:id});
    while(!['delivered','breached'].includes(job(id).status)){
        if(job(id).status==='review')send(finishCommand(s(),job(id)));
        else tick();
    }
    const outcomes=state=>state.campaign.incidents.filter(i=>i.job===id&&i.severity==='high-severity');
    const awards=state=>state.ledger.filter(x=>x.reason.startsWith('hazard:'+id+':'));
    const charges=state=>state.ledger.filter(x=>x.reason==='sla-penalty:'+id);
    const identity=()=>outcomes(getViewModel(s(),c)).map(i=>[i.hazardId,i.hazardName,i.hazardNameEn]);
    const attempt={template,job:id,quality:job(id).quality,baseline:job(id).handover.legacyQualityBaseline};
    assert.deepEqual(awards(s()),[]);
    assert.equal(s().campaign.libraryStamp,undefined);
    if(job(id).status==='breached'){
        assert.deepEqual(outcomes(s()),[]);
        retain(row.name+'/breach',attempt);
        continue;
    }
    const report=checkpoint();
    const t=c.commissions.find(t=>t.id===template);
    const hazards=t.hazards??c.campaign.handover.hazards;
    const labels=hazards.map(h=>[h.id,h.name,h.nameEn]);
    assert.deepEqual(identity(),labels);
    const incidents=outcomes(s()).map(({hazardId,at,deadline})=>({hazardId,at,deadline}));
    assert.ok(incidents.every(i=>i.at>=report.at+28&&i.at<=report.at+42&&i.deadline===i.at+2));
    const skipped=branch(row.seed,commands);
    while(skipped.s().absoluteSlot<=Math.max(...incidents.map(x=>x.deadline)))skipped.tick();
    assert.ok(outcomes(skipped.s()).every(i=>i.resolved&&i.remedy==='penalty'));
    assert.equal(charges(skipped.s()).length,hazards.length);
    const penalty=sum(charges(skipped.s()),x=>x.amount);
    assert.equal(penalty,-300*hazards.length);
    assert.equal(skipped.s().campaign.libraryStamp,undefined);
    skipped.retain(row.name+'/skip',{...attempt,report,incidents,penalty});
    for(const event of incidents.slice().sort((a,b)=>a.at-b.at)){
        while(s().absoluteSlot<event.at)tick();
        const input={type:'respond',job:id,hazardId:event.hazardId,method:'root',mode:'local',character:'bluewhale'};
        const wrong=dispatchCommand(s(),{...input,hazardId:'not-the-cause'},c);
        assert.equal(wrong.error,'NO_INCIDENT');
        assert.equal(wrong.state,s());
        assert.deepEqual(wrong.events,[]);
        send(input);
        const repeat=dispatchCommand(s(),input,c);
        assert.equal(repeat.error,'NO_INCIDENT');
        assert.equal(repeat.state,s());
        assert.deepEqual(repeat.events,[]);
    }
    assert.deepEqual(identity(),labels);
    assert.ok(outcomes(s()).every(i=>i.resolved&&i.remedy==='root'));
    const costs=s().resources.filter(r=>r.job==='sla:'+id);
    assert.equal(costs.length,hazards.length);
    assert.ok(costs.every(x=>x.units===25&&x.electricity===2.5));
    assert.deepEqual(awards(s()),[]);
    assert.deepEqual(charges(s()),[]);
    assert.equal(s().campaign.libraryStamp?.job,template==='m7-book'?id:undefined);
    retain(row.name+'/root',{...attempt,report,incidents,labels,tokens:sum(costs,x=>x.units),
        electricity:sum(costs,x=>x.electricity),stamp:!!s().campaign.libraryStamp});
}

const rooted=rows.filter(x=>x.name.endsWith('/root')),skipped=rows.filter(x=>x.name.endsWith('/skip'));
assert.equal(rows.length,24);
assert.equal(new Set(rows.map(x=>x.name)).size,24);
assert.equal(rooted.length,10);
assert.equal(new Set(rooted.map(x=>x.template)).size,6);
assert.equal(skipped.length,rooted.length);
for(const r of rooted){
    const miss=skipped.find(x=>x.job===r.job);
    assert.deepEqual(miss.report,r.report);
    assert.deepEqual(miss.incidents,r.incidents);
    assert.deepEqual(miss.commands.slice(0,r.report.index),r.commands.slice(0,r.report.index));
}
const raw=JSON.parse(JSON.stringify(rows));
const details={engineVersion,contentHash:hash(c),rowsHash:hash(raw),cases:rows.length,
    steps:sum(rows,r=>r.commands.length),incidents:sum(rooted,r=>r.incidents.length),
    penalty:sum(skipped,r=>r.penalty),tokens:sum(rooted,r=>r.tokens),electricity:sum(rooted,r=>r.electricity),
    results:raw.map(({commands,...row})=>row)};
const path=root+'boundaries.json';
const browser=process.argv.includes('--browsers');
assert.ok(process.argv.slice(2).every(x=>['--browsers','--write'].includes(x)));
if(write)assert.ok(browser,'Record new boundaries together with three-host traces');
if(!write){
    assert.deepEqual(raw,JSON.parse(gunzipSync(readFileSync(path+'.gz'))));
    const {hosts,...prior}=JSON.parse(readFileSync(path));
    assert.deepEqual(details,prior);
}
if(browser){
    const {runBrowsers}=await import('./browser-core.mjs');
    const {initialize,batch}=await import('./trace-probe.mjs');
    const inputs=raw.map(({seed,commands,name})=>({name,seed,commands}));
    initialize(c);
    const expected=await batch(inputs,'public');
    for(const [index,r] of rows.entries()){
        assert.equal(expected[index].length,r.commands.length);
        for(const mark of [r.invitation,r.partial,r.crossed,r.report,r.final].filter(Boolean))
            assert.equal(expected[index][mark.index-1],mark.digest);
    }
    const digest=hash(expected);
    const browsers=await runBrowsers('scripts/m7/trace-probe.mjs',async(page,engine)=>{
        await page.evaluate(c=>M7Probe.initialize(c),c);
        for(let i=0;i<inputs.length;i+=4){
            console.log(engine,i,inputs[i].name);
            const values=await page.evaluate(group=>M7Probe.batch(group,'public'),inputs.slice(i,i+4));
            assert.deepEqual(values,expected.slice(i,i+4));
        }
        return {digest};
    },new Map(),true);
    const hosts={node:{version:process.version,digest},...browsers};
    if(write){
        writeFileSync(path+'.gz',gzipSync(JSON.stringify(raw),{level:9}));
        writeFileSync(path,JSON.stringify({...details,hosts},null,2)+'\n');
    }else assert.deepEqual(hosts,JSON.parse(readFileSync(path)).hosts);
}
console.log(path,details.cases,details.steps,details.incidents,details.rowsHash);
