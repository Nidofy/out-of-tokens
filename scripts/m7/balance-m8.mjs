// Pair reviewers on the same issued job with identical workers. Keep losing
// arms, blocked scans and quality ties. All inputs are public command streams.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {previewPeriod,forecastAssignment,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {c,step,run,fresh,root,report,mapGroups,mean,tally,sum,round} from './balance-kit.mjs';
import {advance,defaultChoice,finishCommand,projectResult} from './work-fork.mjs';

const archive=name=>JSON.parse(gunzipSync(readFileSync(root+'balance/'+name+'.json.gz')));
const routes=archive('flagship-routes'),groups=[],traces=[];
const fast={type:'campaign',action:'switch',id:'mistral',target:'mistral.7b'};
function witness(name,seed,commands,stateHash){
    assert.equal(hash(run(fresh(seed),commands)),stateHash,name);
    traces.push({name,seed,commands,stateHash});
}
function review(start,assignment,actor){
    const {job}=assignment,commands=[];
    let s=start,atReview;
    const current=()=>s.jobs.find(j=>j.id===job);
    const team=assignment.team.map(x=>x.role==='reviewer'?{...x,character:actor}:x);
    assert.equal(team.find(m=>m.role==='reviewer').mode,'local');
    const send=cmd=>{s=step(s,cmd);commands.push(cmd);};
    send({...assignment,team});
    const forecast=forecastAssignment(s,c,current()).quality;
    const t=c.commissions.find(t=>t.id===current().template);
    const hazards=t.hazards??c.campaign.handover.hazards;
    let scans=0,blocked=0;
    while(!['delivered','breached'].includes(current().status)){
        assert.ok(commands.length<120,job);
        const j=current(),h=j.handover;
        if(s.pending)send(defaultChoice(s));
        else if(j.status==='review')send(finishCommand(s,j));
        else if(j.status==='hotspot')send({type:'assign',job,team});
        else if(j.status==='pre-review'){
            atReview??={cleared:h.cleared,detection:h.detection,at:s.absoluteSlot};
            if(h.pendingDeepScan)send(advance);
            else if(h.cleared===hazards.length)send({type:'seal',job});
            else{
                const scan={type:'deep-scan',job,character:actor,mode:'local'};
                if(dispatchCommand(s,scan,c).error){blocked++;send(advance);}
                else{scans++;send(scan);}
            }
        }else send(advance);
    }
    const result=projectResult(start,s,job,commands);
    const role=s.actors.find(a=>a.id===actor);
    return {actor,version:role.version,forecast,assurance:current().assurance??0,atReview,scans,blocked,
        ...result,bountyCents:result.bountyCents??0,netWithBounty:result.netWithBounty??result.net,endHash:hash(s)};
}

for(const route of routes){
    if(route.name.endsWith('-retry'))continue;
    for(const item of route.steps){
        const {template,job}=item;
        const t=c.commissions.find(t=>t.id===template);
        // Include all three rigorous audits at both baselines, the two rescue
        // lines at both hotspots and every rigorous project stage, plus controls.
        if(!t.highAssurance&&!['m8-ancient-ocr','m8-festival-subtitles'].includes(template))continue;
        const i=route.commands.findIndex(x=>x.type==='assign'&&x.job===job);
        assert.ok(i>0);
        const assignment=route.commands[i];
        const prefix=[...route.commands.slice(0,i),fast];
        const start=run(fresh(route.seed),prefix);
        const startHash=hash(start),arms=['mistral','bluewhale','qwen'].map(id=>review(start,assignment,id));
        assert.equal(hash(start),startHash);
        assert.deepEqual(arms.map(a=>a.version),['mistral.7b','bluewhale.r1','qwen.qwq']);
        const kind=!t.highAssurance?'control':t.kind==='legacy'?'audit':t.kind==='rescue'?'rescue':'project';
        const key=route.name+'/'+template;
        if(['audit','project','rescue'].includes(kind)&&!groups.some(g=>g.kind===kind)){
            for(const arm of arms)witness('review-'+kind+'-'+arm.actor,route.seed,[...prefix,...arm.commands],arm.endHash);
        }
        groups.push({key,seed:route.seed,job,template,kind,prefix,startHash,arms});
    }
}
const pairs=groups.flatMap(g=>g.arms.slice(1).map(a=>({kind:g.kind,a,b:g.arms[0]})));
const reviewers=mapGroups(pairs,r=>r.kind+'/'+r.a.actor,v=>({
    n:v.length,forecastHigher:tally(v,r=>r.a.forecast[0]>r.b.forecast[0]),
    meanFloorGain:mean(v,r=>r.a.forecast[0]-r.b.forecast[0]),
    qualityHigher:tally(v,r=>r.a.quality>r.b.quality),qualityLower:tally(v,r=>r.a.quality<r.b.quality),
    paidBoth:tally(v,r=>r.a.delivered&&r.b.delivered),fewerScans:tally(v,r=>r.a.scans<r.b.scans),
    fewerSlots:tally(v,r=>r.a.elapsed<r.b.elapsed),moreSlots:tally(v,r=>r.a.elapsed>r.b.elapsed),
    moreCleared:tally(v,r=>r.a.atReview?.cleared>r.b.atReview?.cleared),
    netHigher:tally(v,r=>r.a.netWithBounty>r.b.netWithBounty),
    netLower:tally(v,r=>r.a.netWithBounty<r.b.netWithBounty),
    meanElectricityDeltaCents:mean(v,r=>r.a.electricity-r.b.electricity)
}));
for(const id of ['bluewhale','qwen']){
    const audit=reviewers['audit/'+id],project=reviewers['project/'+id];
    assert.ok(audit.n===6&&audit.forecastHigher>0&&audit.moreCleared>0&&audit.fewerScans>0);
    assert.ok(project.n>=10&&project.forecastHigher>0);
}
console.table(reviewers);

// Hire in BOTH arms. Identical front roster, one unused seat vs a named aide.
// The first paid shift is a review in the elevator branch, with no clarification.
const source=routes.find(r=>r.name==='m8-midnight-elevator/52');
const index=source.commands.findLastIndex(x=>x.type==='assign');
const tutor='bluewhale_flash',pupil='bluewhale';
const prefix=[...source.commands.slice(0,index),{type:'campaign',action:'recruit',id:tutor}];
const base=run(fresh(source.seed),prefix);
const aides=[false,true].map(active=>{
    const roster={type:'staff',action:'roster',front:base.campaign.duty.front.filter(id=>id!==tutor),aides:active?[tutor]:[]};
    const commands=[...prefix,roster,source.commands[index]];
    const s=run(fresh(source.seed),commands);
    const preview=previewPeriod(s,c).working.find(r=>r.actorId===pupil);
    const after=step(s,advance);
    const posted=after.ledger.slice(s.ledger.length).filter(l=>l.reason.startsWith('aide:'));
    const paid=after.resources.slice(s.resources.length).find(r=>r.character===pupil);
    assert.ok(paid?.units>0);
    assert.equal(paid.aide,active?tutor:undefined);
    assert.equal(preview.aideId,paid.aide);
    assert.equal(preview.aideXP,paid.aideXP);
    assert.deepEqual(posted,active?[{slot:s.absoluteSlot,reason:'aide:'+tutor+':'+pupil,amount:0}]:[]);
    const xp=after.campaign.relations[pupil].xp-s.campaign.relations[pupil].xp;
    const endHash=hash(after);
    witness('aide-'+(active?'active':'idle'),source.seed,[...commands,advance],endHash);
    return {active,preview,paid,posted,xp,cash:after.cash,endHash};
});
assert.equal(aides[1].xp-aides[0].xp,1);
assert.equal(aides[1].cash,aides[0].cash);

// Select the first strict win and first strict loss in frozen seed order.
const {entries,operating}=archive('rotation-business');
const cash=operating.filter(x=>x.policy==='cash');
const warm=operating.filter(x=>x.policy==='warm');
const outcome=warm.map((w,i)=>{
    assert.equal(w.key,cash[i].key);
    assert.equal(w.startHash,cash[i].startHash);
    return {w,b:cash[i],delta:w.delta-cash[i].delta};
});
const matches=['win','loss'].map(label=>{
    const {w,b,delta}=outcome.find(p=>label==='win'?p.delta>0:p.delta<0);
    const [id,origin,mode]=w.key.split('/'),seed=Number(id);
    const startCommands=[...entries.find(e=>e.seed===seed).prefix,{type:'career',action:'graduate',origin,iron:mode==='iron'}];
    const state=run(fresh(seed),startCommands);
    assert.equal(hash(state),w.startHash);
    const arms=[w,b].map(r=>{
        const meter=meters(c,state);
        const t=measuredEpisode(c,{state,prefix:startCommands,inSlot:0},240,r.policy,meter);
        assert.equal(hash(t.commands),r.commandHash);
        assert.equal(hash(t.state),r.endHash);
        assert.equal(meter.finish(t).delta,r.delta);
        const payments=t.state.ledger.filter(l=>l.reason.startsWith('referrals:'));
        assert.equal(sum(payments,l=>Math.round(l.amount*100)),r.referrals);
        assert.ok(payments.every(p=>p.amount>0&&p.amount<=4200));
        witness('shop-'+label+'-'+r.policy,seed,[...startCommands,...t.commands],r.endHash);
        return {...r,payments};
    });
    return {label,key:w.key,delta,arms};
});
const shop=matches.map(({label,key,delta,arms})=>({label,key,delta:round(delta/100),
    warm:arms[0].referrals/100,cash:arms[1].referrals/100}));
const evaluated=groups.flatMap(g=>g.arms),above=evaluated.filter(a=>a.quality>a.forecast[1]);
const ranges={n:evaluated.length,below:tally(evaluated,a=>a.quality<a.forecast[0]),above:above.length,
    aboveWithDecision:tally(above,a=>a.commands.some(x=>x.type==='choose'))};
report('m8',{reviewers,ranges,comparisons:pairs.length,aideXP:aides[1].xp-aides[0].xp,shop,traces:traces.length},
    {groups,aides,matches,traces});
console.table(shop);
