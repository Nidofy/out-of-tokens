import assert from 'node:assert/strict';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {c,graduation,step,report,splits,quick,args} from './balance-kit.mjs';
import {advance,defaultChoice,finishCommand,finishJob} from './work-fork.mjs';

const groups=[],rows=[];
const roles=c.campaign.recruits.map(r=>r.character);
assert.equal(new Set(roles).size,26);
const makeCount=()=>({eligible:0,matched:0,delivered:0,netWins:0,netLosses:0,netTies:0,
    winsBothDelivered:0,lossesBothDelivered:0,earlier:0,later:0,qualityWins:0,qualityLosses:0});
const counts=Object.fromEntries(roles.map(id=>[id,makeCount()]));
const witnesses=new Map(roles.map(id=>[id,new Map()]));
function assess(ref,group,s,id,mode){
    const startHash=hash(s),j=s.jobs.find(x=>x.id===id);
    const eligible=s.actors.filter(a=>c.versions.find(v=>v.id===a.version).modes.includes(mode));
    const arms=[];
    for(const a of eligible){
        const actor=a.id,d=counts[actor];
        d.eligible++;
        const setup=[{type:'staff',action:'roster',front:[actor],aides:[]},{type:'accept',job:id},
            {type:'assign',job:id,team:[{character:actor,role:'worker',mode}]}];
        const {report:r}=finishJob(s,id,setup);
        assert.ok(r.work>0);
        if(r.delivered)d.delivered++;
        const relation=s.campaign.relations[actor];
        arms.push({actor,version:a.version,energy:a.energy,mood:a.mood,hunger:relation.hunger,...r});
    }
    assert.equal(hash(s),startHash);
    const row=rows.length;
    rows.push({group:ref,slot:s.absoluteSlot,id,template:j.template,mode,startHash,arms});
    // Directed comparisons include ties, both failures, and late deliveries.
    // Examples require successful delivery on the winning side.
    for(const a of arms)for(const b of arms)if(a.actor!==b.actor){
        const d=counts[a.actor];
        d.matched++;
        if(a.net>b.net)d.netWins++;
        else if(a.net<b.net)d.netLosses++;
        else d.netTies++;
        if(a.delivered&&b.delivered){
            if(a.net>b.net)d.winsBothDelivered++;
            if(a.net<b.net)d.lossesBothDelivered++;
            if(a.elapsed<b.elapsed)d.earlier++;
            if(a.elapsed>b.elapsed)d.later++;
            if(a.quality>b.quality)d.qualityWins++;
            if(a.quality<b.quality)d.qualityLosses++;
        }
        if(a.net===b.net||!(a.net>b.net?a.delivered:b.delivered))continue;
        const byOther=witnesses.get(a.actor),pair=byOther.get(b.actor)??{win:[],loss:[]};
        const side=a.net>b.net?'win':'loss';
        const both=a.delivered&&b.delivered;
        const margin=Math.abs(a.net-b.net);
        pair[side].push({row,ref,split:group.split,origin:group.origin,slot:s.absoluteSlot,template:j.template,mode,
            net:a.net,otherNet:b.net,both,margin});
        byOther.set(b.actor,pair);
    }
}
for(const split of splits){
    const end=graduation(split);
    for(const {id:origin} of c.campaign.origins){
        const command={type:'career',action:'graduate',origin,iron:false};
        const start=step(end.state,command);
        const prefix=[...end.prefix,command],meter=meters(c,start);
        const episode=measuredEpisode(c,{state:start,prefix,inSlot:0},240,'cash',meter);
        assert.equal(episode.error,null);
        let s=episode.state;
        assert.equal(s.campaign.chapter,4);
        const prep=[],send=cmd=>{s=step(s,cmd);prep.push(cmd);};
        // Finish all existing commitments before swapping. No challenge
        // exception, off-duty actor, fake time, or edited save is required.
        while(true){
            assert.ok(prep.length<150);
            if(s.pending){send(defaultChoice(s));continue;}
            const j=s.jobs.find(x=>x.status==='review');
            if(j){send(finishCommand(s,j));continue;}
            if(s.jobs.some(x=>x.status==='accepted'))throw Error('UNASSIGNED '+origin);
            if(s.jobs.some(x=>['working','waiting','hotspot','pre-review'].includes(x.status))||
                s.actors.some(a=>a.busyUntil>s.absoluteSlot)||s.absoluteSlot%4!==0){send(advance);continue;}
            break;
        }
        for(const id of s.campaign.runRosterIds)if(!s.actors.some(a=>a.id===id))send({type:'campaign',action:'recruit',id});
        for(const a of s.actors){
            const target=c.versions.find(v=>v.character===a.id).id;
            if(a.version!==target)send({type:'campaign',action:'switch',id:a.id,target});
        }
        assert.equal(s.actors.length,16);
        assert.equal(s.campaign.duty.aides.length,0);
        send({type:'buy',amount:5000});
        for(let i=0;i<8;i++)send(advance);
        const group={split,origin,seed:s.seed,graduationPrefixHash:hash(prefix),commands:[...episode.commands,...prep],
            hash:hash(s),slot:s.absoluteSlot,actors:s.actors.map(a=>a.id)};
        const ref=groups.length;
        groups.push(group);
        for(let day=0;day<(quick||args.includes('--pilot')?2:6);day++){
            if(day)for(let i=0;i<4;i++)s=step(s,advance);
            assert.ok(!s.pending&&!s.bankrupt);
            const board=s.jobs.filter(j=>j.status==='posted'&&j.posted===s.absoluteSlot&&!j.handover&&!j.cityTerms);
            assert.equal(board.length,5);
            for(const j of board)for(const mode of ['cloud','local'])assess(ref,group,s,j.id,mode);
        }
        console.log('cast',split,origin,rows.length);
    }
}
const coverage=roles.map(id=>{
    const pairs=[...witnesses.get(id)].filter(([,p])=>p.win.length&&p.loss.length);
    // Prefer the strongest counterexample: same opponent, same idle roster,
    // same board and mode. Change only the commission. Break ties on the
    // smaller of the two margins. Keep all failed and tied trials above.
    let best=-1,other,pair;
    for(const [opponent,p] of pairs)for(const win of p.win)for(const loss of p.loss){
        const board=win.ref===loss.ref&&win.slot===loss.slot;
        const score=16*Number(board&&win.mode===loss.mode)+8*Number(win.both&&loss.both)+
            4*Number(board)+2*Number(win.ref===loss.ref)+Number(win.mode===loss.mode)+
            Math.min(0.99,Math.min(win.margin,loss.margin)/1e6);
        if(score>best){best=score;other=opponent;pair={sameBoardAndMode:board&&win.mode===loss.mode,win,loss};}
    }
    const d=counts[id];
    assert.equal(d.netWins+d.netLosses+d.netTies,d.matched);
    return {id,...d,reversingOpponents:pairs.length,other,...pair};
});
const summary={unit:'CNY cents',groups:groups.length,boards:rows.length,
    actors:coverage.length,arms:coverage.reduce((n,x)=>n+x.eligible,0),directedPairs:coverage.reduce((n,x)=>n+x.matched,0),
    reversed:coverage.filter(x=>x.reversingOpponents>0).length,coverage};
report('cast',summary,{groups,rows});
console.log(summary.arms,summary.directedPairs,'opposite results vs same actor',summary.reversed,
    coverage.filter(x=>!x.reversingOpponents).map(x=>x.id));
if(!quick&&!args.includes('--pilot')){
    assert.equal(summary.reversed,26);
    for(const d of coverage){
        assert.ok(d.sameBoardAndMode&&d.win.both&&d.loss.both,d.id);
        assert.notEqual(d.win.template,d.loss.template,d.id);
    }
}
