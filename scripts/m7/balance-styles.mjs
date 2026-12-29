import assert from 'node:assert/strict';
import {runIsolated,planCity,isAccessoryUnlocked} from '../../packages/oot-core/dist/index.js';
import {createWorkDecisions} from '../../packages/oot-platform/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {decisionLimit} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,fresh,seeds,splits,report,tally,mapGroups,quick} from './balance-kit.mjs';
import {defaultChoice,advance} from './work-fork.mjs';

// A second meaning of solo specialization is demo positioning. Hold team,
// deployment, tier, sealed rivals and quote fixed. Let style change the real
// evidence, hearing and final offer, including the local-only commitment.
const starts=[],rows=[],unavailable=[];
const styles=c.campaign.city.rules.styles;
const member=character=>({character,role:'worker',mode:'local'});
function tryDemo(s,t,style,actor,tier){
    const commands=[];
    const end=runIsolated(s,c,x=>{
        if(x.bankrupt)return null;
        const y=x.campaign.city.tenders[t.id];
        if(y.scoreReceipt)return null;
        const city={type:'city',tenderId:t.id,expectedVersion:y.version};
        let cmd;
        if(x.pending)cmd=defaultChoice(x);
        else if(!commands.length)cmd={...city,action:'start-demo',style,tier,team:[member(actor)]};
        else if(y.status==='ready')cmd={...city,action:'submit-bid',pricePermille:1000};
        else if(y.status==='hearing')cmd={...city,action:'defend-round',round:y.defense.round,optionId:'written'};
        else cmd=advance;
        assert.ok(commands.length<48);
        commands.push(cmd);
        return {input:cmd};
    });
    const y=end.campaign.city.tenders[t.id],scores=y.scoreReceipt?.scores;
    assert.deepEqual(y.sealedRivals,t.sealedRivals);
    const won=y.scoreReceipt?.winnerOrgId==='player';
    if(won)assert.ok(isAccessoryUnlocked(end,c,'acc_star_monocle'));
    const others={...scores};delete others.player;
    return {style,commands,endHash:hash(end),status:y.status,won,opponents:hash(others),
        winner:y.scoreReceipt?.winnerOrgId,points:scores?.player??null,
        effort:y.demo.actorSlots,proof:y.demo.evidenceIds,quality:y.submitted?.quality??null};
}
for(const split of splits)for(const seed of seeds(split,401,16)){
    const decide=policyFor('cash'),observe=createWorkDecisions(c);
    const commands=[],seen=new Set();
    let slot=-1,n=0;
    runIsolated(fresh(seed),c,s=>{
        if(s.absoluteSlot>=240||s.bankrupt)return null;
        if(slot!==s.absoluteSlot){slot=s.absoluteSlot;n=0;}
        assert.ok(++n<=decisionLimit);
        const city=s.campaign.city;
        if(city&&!s.pending)for(const t of Object.values(city.tenders)){
            if(t.kind!=='public'||t.status!=='open'||seen.has(t.id))continue;
            seen.add(t.id);
            const base={seed,split,slot,id:t.id,template:t.templateId,chapter:s.campaign.chapter,prefix:commands.length};
            const actor=s.campaign.duty.front.find(id=>planCity(s,c,'demo',{
                tenderId:t.id,expectedVersion:t.version,style:'local',tier:'standard',team:[member(id)]}).error===undefined);
            if(!actor){unavailable.push(base);continue;}
            const startHash=hash(s);
            for(const tier of ['concept','standard','deep']){
                const arms=styles.map(style=>tryDemo(s,t,style,actor,tier));
                assert.ok(arms.every(x=>x.opponents===arms[0].opponents));
                const assessed=arms.every(x=>x.points!==null);
                const wins=tally(arms,a=>a.won);
                rows.push({...base,actor,tier,startHash,assessed,flipped:wins>0&&wins<arms.length,arms});
            }
            assert.equal(hash(s),startHash);
        }
        const cmd=decide(observe(s,commands.length));
        commands.push(cmd);
        return {input:cmd};
    });
    starts.push({seed,split,commands});
    console.log(seed,rows.length);
}
function summarize(group){
    const matched=group.filter(r=>r.assessed);
    return {n:group.length,matched:matched.length,flips:tally(matched,r=>r.flipped),styles:Object.fromEntries(
        styles.map((style,i)=>[style,{won:tally(matched,r=>r.arms[i].won),
            alone:tally(matched,r=>r.arms[i].won&&tally(r.arms,a=>a.won)===1),
            lostAgainstOther:tally(matched,r=>r.flipped&&!r.arms[i].won)}]))};
}
const all=summarize(rows);
report('styles',{starts:starts.length,notices:rows.length/3,unavailable:unavailable.length,all,
    bySplit:mapGroups(rows,x=>x.split,summarize),byTemplate:mapGroups(rows,x=>x.template,summarize)},
    {starts,unavailable,rows});
console.log(JSON.stringify(all));
if(!quick){
    assert.ok(all.flips>0);
    for(const d of Object.values(all.styles))assert.ok(d.won>0&&d.lostAgainstOther>0);
}
