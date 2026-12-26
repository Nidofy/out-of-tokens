// Controlled class C inputs. No economic inference. No writes to the product build.
// node core-performance.mjs <new out> <prepare|measure> [expected-input-digest]
import {createInitialState,dispatchCommand,enterCity,engineVersion} from '../../../packages/oot-core/dist/index.js';
import {loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
import {episode,root} from '../../../apps/sim-cli/dist/city-episode.js';
import {policyFor} from '../../../apps/sim-cli/dist/city-market-policy.js';
import {nearest} from '../../../apps/sim-cli/dist/city-statistics.js';
import {execFileSync} from 'node:child_process';
import {cpus,release,totalmem,freemem} from 'node:os';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';

const out=resolve(process.argv[2]),mode=process.argv[3],c=loadCityCandidate();
assert.ok(['prepare','measure'].includes(mode));
mkdirSync(out);
const put=(file,data)=>writeFileSync(join(out,file+'.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const host={sha:git('rev-parse','HEAD'),node:process.version,cpu:cpus()[0].model,logical:cpus().length,
    os:release(),ram:totalmem(),free:freemem(),at:new Date().toISOString(),engineVersion,
    content:c.version,contentHash:hash(c),rules:hashRules(c),purpose:mode};
if(process.platform==='win32'){
    const text=execFileSync('powercfg.exe',['/getactivescheme'],{encoding:'utf8'});
    host.powerPlan=text.match(/[0-9a-f-]{36}/i)?.[0]??'unavailable';
}
put('environment',host);

const fixtures={},snapshots={};
for(const size of [4,12]){
    let s=createInitialState(c,41);
    s.cash=100000;s.debtPaid=true;s.reputation=100;s.campaign.chapter=4;
    enterCity(s,c,[]);
    const city=s.campaign.city;
    assert.equal(Object.keys(city.organizations).length,6);
    assert.equal(Object.keys(city.rivals).length,4);
    const hired=[];
    if(size===12)for(const id of ['gpt','kimi','claude','gemini','grok','minimax','seedance','glm']){
        const action={type:'campaign',action:'recruit',id};
        const r=dispatchCommand(s,action,c);
        assert.equal(r.error,null);
        hired.push(action);s=r.state;
    }
    const first=hash(s),decide=policyFor('intel'),rows=[],commands=[];
    const run=episode(c,root(s),480,b=>{
        // The 4-person probe deliberately declines all recruitment. Only its
        // decision view is narrowed. Engine data and content are unchanged.
        return decide(size===4?{...b,view:{...b.view,reputation:-1}}:b);
    },(state,cmd,r)=>{
        assert.equal(state.actors.length,size);
        assert.equal(r.error,null);
        if(cmd.type==='advance')rows.push({state,commands:[],index:commands.length});
        if(cmd.type==='advance'||cmd.type==='choose'){
            const row=rows.at(-1);
            assert.ok(row&&row.state.absoluteSlot===state.absoluteSlot);
            row.commands.push(cmd);
            if(r.state.absoluteSlot>state.absoluteSlot)row.next=r.state;
        }
        commands.push(cmd);
    });
    assert.equal(run.reason,'limit');
    assert.equal(rows.length,480);
    snapshots[size]={first,hired,commands,end:hash(run.state)};
    for(const days of [60,120]){
        const end=days*4;
        const settled=rows.slice(0,end);
        for(const [type,list] of [
            ['ordinary',settled.slice(-28).filter(x=>x.next.absoluteSlot%28!==0)],
            ['weekly',settled.filter(x=>x.next.absoluteSlot%28===0).slice(-2)]
        ]){
            const group=size+'-'+days+'-'+type;
            fixtures[group]=list.map(row=>{
                const {state,next,commands,index}=row;
                assert.equal(next.absoluteSlot,state.absoluteSlot+1);
                const meta={index,slot:state.absoluteSlot,input:hash(state),output:hash(next),commands,
                    jobs:state.jobs.length,ledger:state.ledger.length,resources:state.resources.length,
                    tenders:Object.keys(state.campaign.city.tenders).length};
                return {state,meta};
            });
        }
    }
}
const inputs=Object.fromEntries(Object.entries(fixtures).map(([k,a])=>[k,a.map(x=>x.meta)]));
const digest=hash({inputs,snapshots});
put('inputs',{inputs,snapshots,digest});
console.log('Fixture hash',digest,'groups',Object.keys(inputs).length);
function settle(item){
    let current=item.state;
    for(const cmd of item.meta.commands){
        const result=dispatchCommand(current,cmd,c);
        if(result.error)throw Error(result.error);
        current=result.state;
    }
    return current;
}
if(mode==='measure'){
    assert.equal(process.argv[4],digest,'Inputs must match the preflight exactly');
    const summary={};
    for(const [name,list]of Object.entries(fixtures)){
        const samples=[],heap=[];
        let chosen=0;
        const memory=at=>heap.push({at,...process.memoryUsage()});
        memory(-100);
        for(let i=-100;i<1000;i++){
            const fixture=list[(100+i)%list.length];
            const t=performance.now();
            const result=settle(fixture);
            const duration=performance.now()-t;
            assert.equal(result.absoluteSlot,fixture.meta.slot+1);
            if(i<0)continue;
            samples.push([fixture.meta.slot,duration,fixture.meta.commands.length]);
            if(fixture.meta.commands.length>1)chosen++;
            if(i%100===0)memory(i);
        }
        memory(1000);
        for(const x of list){
            assert.equal(hash(x.state),x.meta.input);
            assert.equal(hash(settle(x)),x.meta.output);
        }
        put(name,{samples,heap});
        const values=samples.map(x=>x[1]);
        const stats={n:values.length,withChoice:chosen,p50:nearest(values,.5),p95:nearest(values,.95),
            p99:nearest(values,.99),max:Math.max(...values),over5:values.filter(x=>x>5).length};
        stats.pass=stats.p50<=2&&stats.p95<=5;
        summary[name]=stats;
        console.log(name,JSON.stringify(stats));
    }
    put('summary',summary);
    if(Object.values(summary).some(x=>!x.pass))process.exitCode=1;
}
