import assert from 'node:assert/strict';
import {runIsolated} from '../../packages/oot-core/dist/index.js';
import {createWorkDecisions} from '../../packages/oot-platform/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {decisionLimit,policies as allPolicies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {args,c,lane,report,seeds,fresh,mapGroups,mean,tally,sum,splits} from './balance-kit.mjs';

const panel=args.includes('--panel');
const policies=panel?allPolicies:['cash','trust','warm'],slots=112;
const rows=[],origins=[],unreached=[];
function milestones(seed){
    const observe=createWorkDecisions(c),decide=policyFor('cash'),starts=new Map(),prefix=[];
    let inSlot=0,previous=0;
    const end=runIsolated(fresh(seed),c,s=>{
        if(s.campaign.chapter>=4||s.bankrupt||s.absoluteSlot>=480)return null;
        assert.ok(inSlot<decisionLimit);
        const input=decide(observe(s,prefix.length));
        prefix.push(input);
        previous=s.absoluteSlot;
        return {input};
    },({state:s})=>{
        inSlot=previous===s.absoluteSlot?inSlot+1:0;
        const chapter=s.campaign.chapter;
        if(chapter>=2&&!starts.has(chapter))starts.set(chapter,{state:structuredClone(s),prefix:prefix.slice(),inSlot});
    });
    for(const chapter of [2,3,4])if(!starts.has(chapter))
        unreached.push({seed,chapter,bankrupt:end.bankrupt,slot:end.absoluteSlot,commands:prefix.length,hash:hash(end)});
    return starts;
}
// Count only new, visible offers in the half-open window. A rescue and the
// original public tender never double-count. The ordinary handover board is
// a separate system. meters independently follows the rolling history tail.
function window(split,seed,chapter,policy,start){
    const meter=meters(c,start.state),decide=policyFor(policy,{maxChapter:chapter});
    const run=measuredEpisode(c,start,slots,decide,meter);
    assert.ok(!run.error,[seed,chapter,policy,run.error,JSON.stringify(run.commands.at(-1))].join(' '));
    const score=meter.finish(run);
    assert.equal(score.chapter,chapter);
    const {from,to,details}=score,city=run.state.campaign.city;
    const tenders=details.tenders.filter(t=>t.posted>=from&&t.posted<to);
    const publicRows=tenders.filter(t=>t.kind==='public');
    const offers=tenders.filter(t=>t.relay).map(t=>{
        const x=t.relay,source=city.tenders[x.source];
        assert.equal(source.kind,'public');
        assert.equal(source.publicWinner,x.studio);
        assert.equal(x.duplicates,0);
        assert.ok(x.missing>0&&x.slot<=t.posted&&x.slot>source.postedAt);
        const phase=city.tenders[t.id].offer.terms.sourcePhase;
        assert.ok(x.missing<=source.phaseWP[phase??0]);
        const terms=city.tenders[t.id].offer.terms.phases;
        assert.equal(terms.length,1);
        assert.equal(terms[0].committedWP,x.missing);
        return {id:t.id,kind:t.kind,status:t.status,posted:t.posted,phase,...x};
    });
    assert.equal(offers.length,new Set(offers.map(x=>x.source)).size);
    const all=Object.values(city.tenders);
    const results=city.market.publicOutcomes.filter(t=>t.slot>=from&&t.slot<to&&all.some(a=>a.id===t.tenderId&&a.kind==='public'));
    const rival=results.filter(r=>r.winnerOrgId&&r.winnerOrgId!=='player');
    return {split,seed,chapter,policy,from,to,reason:run.reason,complete:to-from===slots,
        public:publicRows.length,direct:tally(tenders,t=>t.kind==='direct'),
        rivalWon:rival.length,rivalFailed:tally(rival,r=>r.delivery==='failed'),rivalDelivered:tally(rival,r=>r.delivery==='on-time'),
        noBid:tally(publicRows,t=>t.noBids),playerWins:score.wins,signed:score.signs,fulfilled:score.fulfilled,
        delta:score.delta,rest:score.rest,stops:score.stops,crises:score.crises,
        ordinaryHandover:tally(run.state.jobs,j=>j.handover&&j.posted>=from&&j.posted<to),
        offers,count:offers.length,rescue:tally(offers,t=>t.kind==='rescue'),
        subcontract:tally(offers,t=>t.kind==='subcontract'),commands:run.commands.length,commandHash:hash(run.commands),
        endHash:hash(run.state)};
}
function describe(group){
    const full=group.filter(r=>r.complete);
    return {n:group.length,complete:full.length,mean:mean(full,x=>x.count),zero:tally(full,x=>!x.count),
        zeroFraction:mean(full,x=>Number(!x.count)),inBand:tally(full,x=>x.count>=2&&x.count<=4),
        max:full.length?Math.max(...full.map(x=>x.count)):null,rescue:sum(full,x=>x.rescue),subcontract:sum(full,x=>x.subcontract),
        ordinaryHandover:mean(full,x=>x.ordinaryHandover),meanPublic:mean(full,x=>x.public),meanDirect:mean(full,x=>x.direct),
        meanPlayerWins:mean(full,x=>x.playerWins),meanRivalWins:mean(full,x=>x.rivalWon),
        rivalDelivered:sum(full,x=>x.rivalDelivered),rivalFailed:sum(full,x=>x.rivalFailed),noBid:sum(full,x=>x.noBid),
        meanLiquidDeltaCents:mean(full,x=>x.delta),meanRest:mean(full,x=>x.rest)};
}
for(const split of splits){
    const ids=seeds(split,101,args.includes('--pilot')?8:32);
    for(const seed of ids){
        for(const [chapter,start] of milestones(seed)){
            const prefixHash=hash(start.prefix),startHash=hash(start.state);
            origins.push({split,seed,chapter,from:start.state.absoluteSlot,prefixHash,startHash,commands:start.prefix.length});
            for(const p of policies)rows.push(window(split,seed,chapter,p,start));
            assert.equal(hash(start.state),startHash);
        }
        if((seed-100)%8===0)console.log('windows',seed,rows.length);
    }
}
const summary={slots,policies,unreached,all:describe(rows),byChapter:mapGroups(rows,r=>r.chapter,describe),
    byPolicy:mapGroups(rows,r=>r.policy,describe),bySplit:mapGroups(rows,r=>r.split,describe),
    byCell:mapGroups(rows,r=>[r.split,r.chapter,r.policy].join('/'),describe)};
if(!args.some(k=>['--quick','--train','--pilot','--before'].includes(k))){
    const n=panel?1728:576;
    assert.equal(rows.length,n);
    assert.equal(summary.all.complete,n);
    assert.equal(unreached.length,0);
    const exposures=sum(rows,x=>x.count);
    assert.ok(exposures*10>=18*n&&exposures<=3*n);
    assert.ok(summary.all.zero*100<=15*n);
    for(const [a,cap] of [[summary.all,22],[summary.byChapter[2],25]]){
        assert.ok(a.rivalDelivered>0&&100*a.rivalFailed<=cap*(a.rivalFailed+a.rivalDelivered));
    }
    if(panel)assert.ok(summary.all.noBid<=220);
}
report((panel?'city-panel-':'city-')+lane,summary,{origins,rows});
console.log(JSON.stringify(summary.all));
console.log('rates', [summary.all,...Object.values(summary.byChapter)].map(x=>x.rivalFailed/(x.rivalFailed+x.rivalDelivered)));
console.log('chapter means',Object.values(summary.byChapter).map(x=>x.mean),'policy means',Object.values(summary.byPolicy).map(x=>x.mean));
