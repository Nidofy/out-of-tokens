// Natural ending proofs. All decisions are legal player commands on one content
// graph. Forks share their actual prefix, never a constructed snapshot.
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {liquidCash,createInitialState,dispatchCommand,getViewModel,engineVersion,endingReady} from '../../packages/oot-core/dist/index.js';
import {hash,hashRules,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {observeDecisions} from '../../packages/oot-platform/dist/index.js';
import {chapterStarts,cash} from '../../apps/sim-cli/dist/city-episode.js';
import {priorities} from '../../apps/sim-cli/dist/city-work-policy.js';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

export const originsContent=loadCityCandidate();
const c=originsContent;
const act=(action,id,target)=>({type:'campaign',action,id,...(target?{target}:{})});
const advance={type:'advance'};
const report=s=>({slot:s.absoluteSlot,cash:s.cash,reputation:s.reputation,chapter:s.campaign.chapter,
    debtPaid:s.debtPaid,loans:s.loan,peak:s.peakReputation,founderXP:s.founderXP,hash:hash(s)});
const ends=['independent','acquired','open-source','warm-shop','paperclip'];
function branch(state,commands=[]){
    let log=commands.slice();
    function send(op){
        const r=dispatchCommand(state,op,c);
        if(r.error)throw Error(JSON.stringify([state.campaign.career.origin,state.absoluteSlot,op,r.error]));
        state=r.state;log.push(op);
    }
    return {get state(){return state;},get log(){return log;},send,view:()=>getViewModel(state,c),fork:()=>branch(state)};
}
function path(s){
    const {run,starts}=chapterStarts(c,s,4);
    const g=branch(run.state,run.commands);
    assert.equal(run.reason,'reached',JSON.stringify([s.seed,s.campaign.career,run.error,run.commands.at(-1),run.state.absoluteSlot]));
    // The chapter-4 work plan reserves one member for each of two expeditions.
    const deadline=run.state.absoluteSlot+210;
    for(let actions=0;actions<2400;actions++){
        const b=observeDecisions(g.state,c,g.log.length),v=b.view;
        assert(!v.bankrupt&&v.absoluteSlot<deadline,JSON.stringify(report(g.state)));
        const first=priorities(v);
        if(first){g.send(first);continue;}
        const world=['paper','slime'].find(id=>!v.campaign.finale.expeditions.some(x=>x.world===id));
        const traveler=v.actors.slice().reverse().find(a=>!a.busy&&a.energy>=30);
        if(world&&traveler&&v.cash>=500){g.send(act('expedition',traveler.id,world));continue;}
        if(v.chapterGoal.ready&&v.liquidCash>=26500&&v.reputation>=36){
            g.send(act('chapter','next'));
            if(endingReady(g.state,c,'paperclip'))break;
            throw Error('Paperclip not ready '+JSON.stringify(report(g.state)));
        }
        g.send(cash(b));
    }
    assert(g.state.campaign.completed.includes(4));
    const milestones=Object.fromEntries([...starts.entries()].map(([ch,r])=>[ch,r.state.absoluteSlot]));
    return {g,milestones};
}
function affinity(g,ending){
    const p=g.state.campaign;
    const members=p.runRosterIds.filter(id=>ending==='warm-shop'||c.versions.some(v=>v.character===id&&v.modes.includes('local')));
    const minimum=ending==='warm-shop'?65:85;
    for(const id of members)if(!g.state.actors.some(a=>a.id===id))g.send(act('recruit',id));
    for(let n=0;n<52;n++){
        let v=g.view();
        if(v.pending){g.send(priorities(v));continue;}
        const want=members.filter(id=>v.campaign.relations[id].affinity<minimum);
        if(!want.length)return;
        const ready=v.actors.filter(a=>want.includes(a.id)&&a.busyUntil<=v.absoluteSlot&&!v.overtime.includes(a.id)&&
            (!a.busy||v.absoluteSlot%4>=2||!v.campaign.duty.front.includes(a.id)));
        for(const location of ['library','canteen','workshop']){
            const actors=ready.filter(a=>a.location===location);
            if(!actors.length)continue;
            if(g.state.campaign.scene!==location)g.send(act('visit',location));
            for(const {id} of actors){
                const gift=c.campaign.living.gifts.find(x=>x.lovedBy.includes(id));
                g.send(act('gift',id,gift.id));
            }
        }
        if(endingReady(g.state,c,ending))return;
        g.send(advance);
    }
    throw Error('Affinity timeout '+JSON.stringify(report(g.state)));
}
export function replay(seed,commands,onCommand){
    const g=branch(createInitialState(c,seed));
    commands.forEach((x,i)=>{g.send(x);onCommand?.(g.state,x,i);});
    return g.state;
}
const pack=data=>JSON.stringify(data)+'\n';
export function route(raw,row,ending){
    const keys=[...raw.entry,...row.shared,...(ending?row.paths[ending]:[])];
    return keys.map(index=>raw.dictionary[index]);
}
function generate(seed,dest){
    const dict=[],indices=new Map();
    const code=op=>{
        const key=JSON.stringify(op);
        if(!indices.has(key)){indices.set(key,dict.length);dict.push(op);}
        return indices.get(key);
    };
    const state=createInitialState(c,seed);
    const {g}=path(state);
    g.send(act('ending','independent'));
    const first=g.state;
    const data={engineVersion,seed,contentHash:hash(c),rulesHash:hashRules(c),dictionary:dict,entry:g.log.map(code),runs:[]};
    const matrix={engineVersion,seed,prelude:report(first),entryHash:hash(g.log),lines:[]};
    assert.equal(hash(replay(seed,g.log)),hash(first));
    for(const origin of c.campaign.origins)for(const iron of [false,true]){
        const id=origin.id;
        const opening=branch(first);
        opening.send({type:'career',action:'graduate',origin:id,iron});
        const start=opening.state;
        assert.equal(start.founderXP,28);
        assert.equal(start.campaign.research,4);
        assert.equal(start.cash,iron?3600:origin.cash);
        assert.equal(start.campaign.career.chronicle.length,1);
        if(iron)assert.equal(dispatchCommand(start,{type:'loan',amount:1},c).error,'LOAN_LIMIT');
        const {g:run,milestones}=path(start);
        const row={origin:id,iron,paths:{},shared:[...opening.log,...run.log].map(code)};
        data.runs.push(row);
        let debt;
        const check=replay(seed,route(data,row),(s,cmd,i)=>{
            if(i<g.log.length)return;
            if(iron)assert(s.loan===0&&cmd.type!=='loan');
            if(s.absoluteSlot===56&&cmd.type==='advance'){
                assert(s.debtPaid&&s.cash>=0&&!s.bankrupt);
                assert(liquidCash(s)>=0&&s.crisisSince===null);
                const bills=s.ledger.filter(l=>['weekly','inherited-debt'].includes(l.reason));
                assert.deepEqual(bills.map(l=>[l.slot,l.reason]),[[28,'weekly'],[56,'weekly'],[56,'inherited-debt']]);
                assert.equal(bills[2].amount,-8000);
                assert(bills[0].amount<=-2300&&bills[1].amount<=-2300);
                debt={...report(s),liquidCash:liquidCash(s),bills,prefixLength:i+1};
            }
        });
        assert(debt);
        assert.equal(hash(check),hash(run.state));
        const line={origin:id,iron,opening:report(start),members:origin.roster,local:gLocal(start),debt,milestones,
            chapter4:report(run.state),endings:{}};
        matrix.lines.push(line);
        for(const id of ends){
            const fork=run.fork();
            if(id==='open-source'||id==='warm-shop')affinity(fork,id);
            assert(endingReady(fork.state,c,id));
            fork.send(act('ending',id));
            row.paths[id]=fork.log.map(code);
            const terminal=fork.state;
            assert.equal(terminal.campaign.finale.ending,id);
            if(iron)assert(!terminal.ledger.some(l=>l.reason==='loan'));
            const tail=branch(check);fork.log.forEach(tail.send);
            assert.equal(hash(terminal),hash(tail.state));
            const log=route(data,row,id);
            const full=save(c,seed,log,terminal);
            assert.equal(hash(restore(c,full).state),hash(terminal));
            const only=id==='open-source'?line.local:id==='warm-shop'?origin.roster:[];
            line.endings[id]={...report(terminal),commands:log.length,logHash:hash(log),ending:id,actors:terminal.actors.length,
                awardedOnGraduation:getViewModel(terminal,c).career.record.award,
                ...(only.length?{minAffinity:Math.min(...only.map(x=>terminal.campaign.relations[x].affinity))}:{}),
                ...(id==='paperclip'?{deliveries:terminal.ledger.filter(x=>x.reason.startsWith('delivery:')&&x.slot>=terminal.absoluteSlot-112).length,
                    maxAffinity:Math.max(...terminal.actors.map(a=>terminal.campaign.relations[a.id].affinity))}:{})};
        }
        console.log(id,iron,debt.cash,milestones,line.chapter4.slot,Object.keys(row.paths).length);
    }
    mkdirSync(dest,{recursive:true});
    writeFileSync(join(dest,'commands.json'),pack(data));
    writeFileSync(join(dest,'matrix.json'),JSON.stringify(matrix,null,2)+'\n');
}
const gLocal=s=>getViewModel(s,c).career.local;
export function verify(dir){
    const read=name=>JSON.parse(readFileSync(join(dir,name+'.json'),'utf8'));
    const raw=read('commands'),matrix=read('matrix');
    assert.equal(raw.engineVersion,engineVersion);
    assert.equal(raw.contentHash,hash(c));assert.equal(raw.rulesHash,hashRules(c));
    assert.equal(new Set(raw.runs.map(r=>r.origin+'-'+r.iron)).size,10);
    for(const row of raw.runs){
        const line=matrix.lines.find(x=>x.origin===row.origin&&x.iron===row.iron);
        const shared=route(raw,row);
        const debt=replay(raw.seed,shared.slice(0,line.debt.prefixLength));
        assert.equal(debt.absoluteSlot,56);assert(debt.debtPaid);
        assert.equal(hash(debt),line.debt.hash);
        assert.equal(liquidCash(debt),line.debt.liquidCash);
        assert(liquidCash(debt)>=0&&debt.crisisSince===null);
        assert.equal(debt.cash,line.debt.cash);
        assert.deepEqual(debt.ledger.filter(l=>['weekly','inherited-debt'].includes(l.reason)),line.debt.bills);
        for(const id of ends){
            const log=route(raw,row,id);
            const state=replay(raw.seed,log);
            assert.equal(state.campaign.finale.ending,id);
            assert.equal(state.campaign.career.origin,row.origin);
            assert.equal(state.campaign.career.iron,row.iron);
            if(row.iron)assert(!state.ledger.some(l=>l.reason==='loan'));
            assert.equal(hash(state),line.endings[id].hash);
            assert.equal(hash(log),line.endings[id].logHash);
        }
        console.log(row.origin,row.iron,'5/5');
    }
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/origins.mjs')){
    if(process.argv.includes('--verify'))verify(process.env.M7_OUT??'harness/m7/0190/origins');
    else{
        const seed=Number(process.env.M7_SEED??710011);
        assert(Number.isInteger(seed)&&seed>=710001&&seed<=729999&&seed!==720000);
        generate(seed,process.env.M7_OUT??'../m7-test-origins');
    }
}
