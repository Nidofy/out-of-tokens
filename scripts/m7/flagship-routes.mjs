// Reachability, not frequency. Fork one ordinary cash career on public command
// boundaries. Never edit a state, a post, a crew's stats or a random cursor.
import assert from 'node:assert/strict';
import {getViewModel,chapterGoal,dispatchCommand,forecastAssignment} from '../../packages/oot-core/dist/index.js';
import {hash,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {chapterStarts} from '../../apps/sim-cli/dist/city-episode.js';
import {c,step,run,fresh,report,sum} from './balance-kit.mjs';
import {advance,defaultChoice,finishCommand,projectResult} from './work-fork.mjs';

const seed=710011;
const {starts}=chapterStarts(c,fresh(seed));
const chapters=new Map(starts);
// Bring the editorial and media team acquired in chapter 2 to Old Street.
const beforeThree=starts.get(3).prefix.slice(0,-1);
chapters.set(2,{state:run(fresh(seed),beforeThree),prefix:beforeThree});
const rows=[];
const member=(character,role='worker')=>({character,role,
    mode:['bluewhale','qwen','kimi'].includes(character)?'local':'cloud'});
const teamFor=t=>{
    const a=t.weights;
    const workers=a.media>=.3?['gemini','gpt']:a.create>=.3?['gpt','claude']:
        a.recall>=.3?['kimi','gpt']:a.write>=.25?['gpt','claude']:['claude','kimi'];
    return [...workers.map(id=>member(id)),member('bluewhale','reviewer')];
};
function branch(start){
    let s=start.state;
    const commands=[...start.prefix];
    const at=id=>s.jobs.find(j=>j.id===id);
    const send=cmd=>{s=step(s,cmd);commands.push(cmd);};
    function tick(){
        send(advance);
        if(s.pending)send(defaultChoice(s));
        assert.ok(!s.bankrupt&&s.absoluteSlot<650);
    }
    function close(){
        if(s.pending)send(defaultChoice(s));
        while(s.jobs.some(j=>['review','working','waiting'].includes(j.status))||s.actors.some(a=>a.busyUntil>s.absoluteSlot)){
            const review=s.jobs.find(j=>j.status==='review');
            if(review)send(finishCommand(s,review));else tick();
        }
    }
    function deliver(job,buy=true){
        const initial=s,i=commands.length,t=c.commissions.find(t=>t.id===at(job).template);
        const audit=t.kind==='legacy',team=teamFor(t);
        if(buy&&s.purchased<2000)send({type:'buy',amount:2000});
        send({type:'accept',job});
        send({type:'assign',job,team,...(audit?{route:'audit'}:{})});
        const forecast=forecastAssignment(s,c,at(job));
        let stops=0;
        while(!['delivered','breached'].includes(at(job).status)){
            const j=at(job);
            if(j.status==='hotspot')send({type:'assign',job,team});
            else if(j.status==='pre-review'){
                const hazards=t.hazards??c.campaign.handover.hazards;
                if(j.handover.pendingDeepScan)tick();
                else if(j.handover.cleared===hazards.length)send({type:'seal',job});
                else send({type:'deep-scan',job,character:'bluewhale',mode:'local'});
            }else if(j.status==='review')send(finishCommand(s,j));
            else tick();
            assert.ok(++stops<100,t.id);
        }
        const j=at(job);
        const payments=s.ledger.filter(l=>l.reason.startsWith('hazard:'+job+':'));
        const {commands:part,...detail}=projectResult(initial,s,job,commands.slice(i));
        if(buy)assert.equal(detail.status,'delivered',JSON.stringify({detail,team,forecast:forecast.quality,h:j.handover}));
        return {...detail,job,team,forecast:forecast.quality,assurance:j.assurance??0,
            ...(j.handover?{handover:j.handover,payments,bounty:sum(payments,x=>x.amount)}:{})};
    }
    function archive(name,details){
        const replay=restore(c,save(c,seed,commands,s)).state;
        assert.equal(hash(replay),hash(s),name);
        const row={name,seed,start:start.state.absoluteSlot,end:s.absoluteSlot,commands,commandHash:hash(commands),stateHash:hash(s),...details};
        rows.push(row);
        console.log(name,row.end,details.steps.map(t=>[t.template,t.quality,t.handover?.speedup??'-',t.bounty??'-'].join('/')).join(' '));
    }
    return {s:()=>s,fork:()=>branch({state:s,prefix:commands}),send,close,tick,deliver,archive};
}
for(const d of c.campaign.projects.filter(d=>d.reputation))for(const route of d.routes){
    const {s,send,close,deliver,archive}=branch(chapters.get(d.chapter));
    close();
    assert.equal(s().campaign.chapter,d.chapter);
    const state=()=>s().campaign.projects[d.id];
    const next={type:'campaign',action:'project-next',id:d.id};
    send({type:'campaign',action:'project-start',id:d.id,target:route.id});
    const steps=[];
    let reward;
    for(const [i,item] of route.steps.entries()){
        const details=deliver(state().job);
        assert.equal(details.template,item.template);
        assert.ok(details.quality>=item.quality,item.template);
        steps.push(details);
        const before=s();
        send(next);
        if(i===2){
            reward={research:s().campaign.research-before.campaign.research,reputation:s().reputation-before.reputation,
                trust:Object.fromEntries(Object.entries(s().campaign.city.organizations).map(([id,o])=>
                    [id,o.trust-before.campaign.city.organizations[id].trust])),
                honored:s().campaign.career.gallery.projects.includes(d.id)};
            assert.equal(reward.research,d.research);
            assert.equal(reward.reputation,d.reputation);
            assert.equal(reward.honored,!!d.honor);
            for(const [id,amount] of Object.entries(reward.trust)){
                const street=c.campaign.city.organizations.find(o=>o.id===id).districtId==='old-street';
                assert.equal(amount,street&&d.oldStreetTrust?Math.min(d.oldStreetTrust,100-before.campaign.city.organizations[id].trust):0);
            }
        }
    }
    assert.equal(state().completed,true);
    const duplicate=dispatchCommand(s(),next,c);
    assert.equal(duplicate.error,'PROJECT_COMPLETE');assert.equal(duplicate.state,s());
    if(d.id==='winter-grid')assert.ok(chapterGoal(s(),c).requirements.find(r=>r.id==='bid').met);
    const view=getViewModel(s(),c).projects.find(p=>p.id===d.id);
    assert.equal(view.feedbackHistory.length,3);
    assert.equal(Math.round(view.accounting.receipts*100),sum(steps,t=>t.money));
    archive(d.id+'/'+route.id,{steps,reward,accounting:view.accounting});
}
// Repeat the same Old Street route on free daily quota. The third deadline
// is missed. Retain the lost advance and penalty, then pay for a fresh attempt.
{
    const id='canal-artisan-atlas',route='oral-history',next={type:'campaign',action:'project-next',id};
    const {s,send,close,deliver,archive}=branch(chapters.get(2));
    const current=()=>s().campaign.projects[id];
    close();
    send({type:'campaign',action:'project-start',id,target:route});
    const steps=[];
    for(let i=0;i<3;i++){
        const item=deliver(current().job,false);
        assert.equal(item.status,i===2?'breached':'delivered');
        steps.push(item);
        send(next);
    }
    assert.equal(current().attempts,2);
    assert.equal(current().step,2);
    steps.push(deliver(current().job));
    send(next);
    assert.equal(current().completed,true);
    const {accounting}=getViewModel(s(),c).projects.find(p=>p.id===id);
    assert.equal(accounting.retries,c.campaign.projects.find(p=>p.id===id).retryCost);
    archive(id+'/'+route+'-retry',{steps,accounting});
}
// In chapter 4 two full laps visit every template with both baselines or
// hotspots. Branch at each post and keep the idle reference path independent.
const start=chapters.get(4);
const cursor=branch(start);
cursor.close();
const seen=new Set();
while(seen.size<24){
    const j=cursor.s().jobs.find(j=>j.status==='posted'&&j.handover);
    if(j&&!seen.has(j.id)){
        seen.add(j.id);
        const replay=cursor.fork();
        const item=replay.deliver(j.id),h=item.handover;
        const t=c.commissions.find(t=>t.id===item.template);
        const hazards=t.hazards??c.campaign.handover.hazards;
        const paid=h.kind==='legacy'?hazards:[hazards[Number(h.hotspot==='retry')]];
        if(h.kind==='rescue')assert.ok(h.diagnosed&&h.speedup>=3,t.id+' '+h.speedup);
        assert.equal(item.bounty,sum(paid,r=>r.bounty));
        assert.equal(item.netWithBounty,item.net+Math.round(item.bounty*100));
        if(!cursor.s().campaign.libraryStamp)assert.equal(replay.s().campaign.libraryStamp?.job,t.id==='m7-book'?j.id:undefined);
        assert.deepEqual(item.payments.map(p=>p.reason),paid.map(r=>'hazard:'+j.id+':'+r.id));
        replay.archive(t.id+'/'+(h.hotspot??h.legacyQualityBaseline),{steps:[item]});
    }
    cursor.tick();
}
assert.equal(new Set(rows.map(r=>r.name)).size,31);
const summary={seed,flagshipRoutes:6,steps:18,retryControls:1,handoverCases:24,
    cases:rows.map(({name,start,end,steps,reward,accounting,stateHash,commandHash})=>({name,start,end,
        steps:steps.map(({template,quality,late,net,bounty,netWithBounty,handover,assurance})=>({template,quality,late,net,bounty,netWithBounty,speedup:handover?.speedup,assurance})),
        reward,accounting,stateHash,commandHash}))};
report('flagship-routes',summary,rows);
