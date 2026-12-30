import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {runBot} from '../../apps/sim-cli/dist/policy.js';
import {c,splits,seeds,report,mapGroups,sum,mean,tally,args,quick} from './balance-kit.mjs';

// Do not re-open the M6 queues. This is a matched M7 remeasurement of the
// original value bot's 60-day writing niche. Neither arm recruits or promotes.
const roles=['mistral','llama'],jobs=['translation','newsletter'];
const rows=[];
function play(seed,split,forecast){
    const mode=forecast==='local'?'local':'cloud';
    const {state:s,metrics:m,commands}=runBot(c,seed,'value',60,forecast==='local'?'daylight':forecast,mode);
    assert.ok(s.bankrupt||s.absoluteSlot===240);
    const exposed=s.jobs.filter(j=>jobs.includes(j.template)&&j.posted<240);
    const eligible=roles.filter(id=>s.actors.some(a=>a.id===id));
    const solo=[];
    const dispatched=commands.filter(x=>x.type==='assign'&&x.team.length===1&&roles.includes(x.team[0].character));
    for(const cmd of dispatched){
        const j=exposed.find(x=>x.id===cmd.job);
        if(!j)continue;
        const actor=cmd.team[0].character;
        assert.deepEqual(j.team,cmd.team);
        const actual=s.resources.filter(r=>r.job===j.id&&r.character===actor&&!r.automatic);
        const paid=s.ledger.filter(r=>r.reason==='delivery:'+j.id&&r.amount>0);
        assert.ok(!paid.length||actual.length);
        assert.ok(actual.every(t=>t.mode===mode));
        const phases=c.commissions.find(t=>t.id===j.template).phases??1;
        if(j.status==='delivered')assert.equal(j.phase,phases);
        solo.push({job:j.id,actor,mode,phases,completed:j.phase,template:j.template,status:j.status,work:actual.length,
            paidCents:sum(paid,r=>Math.round(100*r.amount)),delivered:j.status==='delivered'});
    }
    assert.equal(exposed.filter(j=>j.team.length===1&&roles.includes(j.team[0].character)).length,solo.length);
    return {seed,split,forecast,bankrupt:s.bankrupt,slots:s.absoluteSlot,netCash:m.netCash,eligible,
        posted:exposed.length,assigned:tally(exposed,j=>j.team.length),solo,commandHash:hash(commands),endHash:hash(s)};
}
function describe(group){
    const cases=group.flatMap(x=>x.solo);
    const totals=r=>({solo:r.length,worked:tally(r,x=>x.work>0),positivePayment:tally(r,x=>x.paidCents>0),
        paidDelivery:tally(r,x=>x.delivered&&x.paidCents>0),breached:tally(r,x=>x.status==='breached'),
        open:tally(r,x=>!x.delivered&&x.status!=='breached')});
    const pairs={};
    for(const actor of roles)for(const template of jobs)
        pairs[actor+'/'+template]=totals(cases.filter(x=>x.actor===actor&&x.template===template));
    return {n:group.length,teamAvailable:Object.fromEntries(roles.map(id=>[id,tally(group,x=>x.eligible.includes(id))])),
        bankrupt:tally(group,x=>x.bankrupt),meanCashChange:mean(group,x=>x.netCash),
        posted:sum(group,x=>x.posted),assigned:sum(group,x=>x.assigned),gamesWithSolo:tally(group,x=>x.solo.length),
        gamesWithPaidDelivery:tally(group,x=>x.solo.some(y=>y.paidCents>0&&y.delivered)),...totals(cases),pairs};
}
for(const split of splits)for(const seed of seeds(split,7001,args.includes('--pilot')?20:500)){
    for(const forecast of ['flat','daylight','local'])rows.push(play(seed,split,forecast));
    if(seed%100===0)console.log('value',seed,rows.length);
}
const summary={days:60,policy:'value',all:mapGroups(rows,r=>r.forecast,describe),
    split:mapGroups(rows,r=>r.split+'/'+r.forecast,describe)};
report('solo',summary,rows);
console.log(JSON.stringify(summary.all));
if(!quick&&!args.includes('--pilot')){
    for(const forecast of ['daylight','local']){
        for(const pair of ['llama/newsletter','mistral/translation']){
            assert.ok(summary.all[forecast].pairs[pair].paidDelivery>0);
            for(const split of splits)assert.ok(summary.split[split+'/'+forecast].pairs[pair].paidDelivery>0);
        }
    }
    assert.ok(summary.all.daylight.worked>=summary.all.daylight.n/10);
    assert.ok(summary.all.daylight.paidDelivery>summary.all.flat.paidDelivery);
}
