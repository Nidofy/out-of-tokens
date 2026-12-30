// A separate continuation exercise, not an additional balance sample. The
// stock cash policy starts fresh and knows neither inherited open audits nor
// weekly endless-team rules. Keep each first rejection as an explicit control.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {convertLegacyNode,hash,hashRules,save} from '../../packages/oot-persistence/dist/index.js';
import {digestText} from '../../packages/oot-persistence/dist/browser.js';
import {replayCommands,engineVersion} from '../../packages/oot-core/dist/index.js';
import {episode} from '../../apps/sim-cli/dist/city-episode.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {c,root,sum,tally} from './balance-kit.mjs';
import {inheritanceCases} from './inheritance-cases.mjs';
import {initialize,runWeek} from './legacy-week-probe.mjs';

const regular=policyFor('cash');
const versions=new Map(c.versions.map(v=>[v.id,v]));
function forLegacy(board){
    const v=board.view;
    let choices=board;
    if(v.campaign.finale?.endless){
        const rule=Math.floor(v.absoluteSlot/28)%3;
        const allowed=a=>rule===0?versions.get(a.version).price<=8:
            rule===1?a.modes.includes('local'):versions.get(a.version).context<=6;
        const actors=v.actors.map(a=>allowed(a)?a:{...a,busy:true});
        choices={...board,view:{...v,actors}};
    }
    const input=regular(choices);
    if(input.type==='assign'&&v.jobs.find(j=>j.id===input.job)?.handover?.kind==='legacy')
        return {...input,route:'rewrite'};
    return input;
}
const path=root+'legacy-week.json';
const read=f=>JSON.parse(readFileSync(root+f+'.json'));
const prior=read('continuations'),lineage=read('inheritance');
const describe=rows=>({
    cases:rows.length,commands:sum(rows,x=>x.inputs.length),slots:sum(rows,x=>x.result.to-x.result.from),
    continuedEndings:tally(rows,x=>x.inputs[0]?.action==='endless'),
    chooseRoute:tally(rows,x=>x.refusal?.error==='CHOOSE_ROUTE'),
    challengeTeam:tally(rows,x=>x.refusal?.error==='CHALLENGE_TEAM'),
    paidPhases:sum(rows,x=>x.result.delivered),breaches:sum(rows,x=>x.result.breaches.length),
    partialWeeks:tally(rows,x=>x.result.periods!==null&&x.result.periods<28),
    referralPayments:tally(rows,x=>x.result.referrals>0),
    maxBytes:Math.max(...rows.map(x=>x.result.bytes)),digest:hash(rows)
});
function validate(row,source){
    const {name,inputs,refusal,result:r}=row,base=prior.results[name];
    assert.deepEqual([name,row.source,r.startHash,r.sourceHash,r.priorReceiptHash,r.from],
        [source.name,source.source,base.stateHash,base.sourceHash,base.receiptHash,base.to]);
    assert.equal(r.to-r.from,28);
    assert.equal(r.bill.slot,(Math.floor(r.from/28)+1)*28);
    assert.ok(r.bill.amount<0);
    assert.ok(r.bytes<=8000000&&r.receipts>=base.receipts);
    assert.equal(inputs.filter(x=>x.type==='advance').length,28);
    if(refusal){
        assert.ok(['CHOOSE_ROUTE','CHALLENGE_TEAM'].includes(refusal.error));
        assert.equal(refusal.commands.at(-1).type,'assign');
    }
    if(r.periods!==null&&r.periods<28)assert.equal(r.referrals,0);
}
export function verifyLegacyWeek(){
    const summary=read('legacy-week'),rows=JSON.parse(gunzipSync(readFileSync(path+'.gz')));
    const {hosts,...stats}=summary;
    for(const [i,row] of rows.entries())validate(row,lineage.results[i]);
    const expected=describe(rows);
    assert.deepEqual(stats,{engineVersion,content:hash(c),rules:hashRules(c),prior:prior.digest,...expected});
    assert.deepEqual([expected.cases,expected.slots,expected.continuedEndings,expected.chooseRoute,expected.challengeTeam],
        [81,2268,2,3,8]);
    for(const host of ['node','chromium','webkit']){
        assert.ok(hosts[host].version);
        assert.equal(hosts[host].digest,stats.digest);
    }
    return expected;
}
async function prepare(name,source,index){
    const base=prior.results[name];
    const {state,baseSnapshot}=await convertLegacyNode(c,source);
    const after=replayCommands(state,base.commands,c);
    const text=save(c,state.seed,base.commands,after,baseSnapshot);
    assert.equal(await digestText(text),base.textHash,name+' start');
    const f=after.campaign.finale;
    const open=f?.ending&&!f.endless?[{type:'campaign',action:'endless',id:'continue'}]:[];
    const start=replayCommands(after,open,c);
    const origin={state:start,prefix:base.commands.concat(open),inSlot:0};
    const before=hash(start),control=episode(c,origin,28,regular);
    assert.equal(hash(start),before);
    const refusal=control.error?{error:control.error,commands:open.concat(control.commands)}:null;
    const run=episode(c,origin,28,forLegacy);
    assert.equal(run.error,null,name);
    assert.equal(run.reason,'limit');
    assert.equal(hash(start),before);
    const inputs=open.concat(run.commands);
    const payload={text,name,inputs,refusal,prior:base.receipts};
    const result=await runWeek(payload);
    assert.equal(hash(run.state),result.endHash);
    const row={name,source:baseSnapshot.v2.sourceEngine,inputs,refusal,result};
    validate(row,lineage.results[index]);
    return {row,payload};
}
if(import.meta.main){
    const args=process.argv.slice(2),write=args.includes('--write'),archived=args.includes('--archived');
    assert.deepEqual(args,write?['--write']:archived?['--archived']:[]);
    if(!archived){
        const {runBrowsers}=await import('./browser-core.mjs');
        const rows=[],payloads=[];
        initialize(c);
        for(const [name,source] of inheritanceCases()){
            const {row,payload}=await prepare(name,source,rows.length);
            rows.push(row);
            payloads.push(payload);
            console.log('node',rows.length,name,row.result.from,row.result.to);
        }
        const stats=describe(rows);
        console.log(stats);
        const browsers=await runBrowsers('scripts/m7/legacy-week-probe.mjs',async(page,host)=>{
            await page.evaluate(v=>M7Probe.initialize(v),c);
            const checked=[];
            for(const [i,input] of payloads.entries()){
                const result=await page.evaluate(test=>M7Probe.runWeek(test),input);
                assert.deepEqual(result,rows[i].result,host+' '+input.name);
                checked.push({...rows[i],result});
                if(i%10===9||i===80)console.log(host,i+1,input.name);
            }
            return {digest:hash(checked)};
        },new Map(),true);
        const hosts={node:{version:process.version,digest:stats.digest},...browsers};
        const report={engineVersion,content:hash(c),rules:hashRules(c),prior:prior.digest,...stats,hosts};
        if(write){
            writeFileSync(path+'.gz',gzipSync(JSON.stringify(rows),{level:9}));
            writeFileSync(path,JSON.stringify(report,null,2)+'\n');
        }else{
            assert.deepEqual(report,read('legacy-week'));
            assert.deepEqual(rows,JSON.parse(gunzipSync(readFileSync(path+'.gz'))));
        }
    }
    console.log(verifyLegacyWeek());
}
