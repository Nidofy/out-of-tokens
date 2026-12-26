import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {available,byId,mode,seats} from '../../../apps/sim-cli/dist/city-work-policy.js';
import {prepare,priceFor} from '../../../apps/sim-cli/dist/city-market-policy.js';
import {branch,base,preview,notice,checkpoint,result,onCash} from './shared.mjs';

const member=a=>({character:a.id,mode:mode(a),role:'worker'});
const free=(v,t)=>available(v,15).filter(a=>!t.hardLines.includes('local-only')||a.modes.includes('local')).sort(byId);
function choice(b,t){
    if(!t.actions.includes('start-demo')||seats(b.view,'work')<2||free(b.view,t).length<2)return;
    const sample=prepare(b,t,'blind',{noReuse:true});
    if(!sample)return;
    return {style:sample.style,tier:'standard',team:[sample.team[0]],pricePermille:priceFor(b.city,t,'blind'),
        optionId:'quote-later'};
}
export function simulate(origin,t,plan,fixedSpeaker,recording=null){
    const g=branch(origin,undefined,recording);
    const {style,tier,team,pricePermille,optionId}=plan,id=t.tenderId;
    const reject=reason=>({legal:false,reason,plan,commands:g.commands,hash:hash(g.state)});
    const draft={style,tier,team},pilot=g.board.preview('demo',{...preview(t),...draft});
    if(!pilot.legal)return reject(pilot.error);
    if(pilot.constraints.some(x=>x.reason==='DEMO_TOO_LATE'))return reject('INSUFFICIENT_TIME');
    g.send({...base(t),action:'start-demo',...draft});
    g.until(t.lastSubmitSlot);
    if(g.state.bankrupt)return reject('BANKRUPT');
    const b=g.board,ready=notice(b,id);
    if(!ready.actions.includes('submit-bid'))return reject('NOT_READY');
    const quote=b.preview('demo',{...preview(ready),pricePermille});
    if(!quote.legal)return reject(quote.error);
    g.send({...base(ready),action:'submit-bid',pricePermille});
    g.until(t.closeSlot);
    if(g.state.bankrupt)return reject('BANKRUPT');
    while(g.state.absoluteSlot%4>=2&&notice(g.board,id).status==='hearing'&&!g.state.bankrupt)
        g.until(g.state.absoluteSlot+1);
    if(g.state.bankrupt)return reject('BANKRUPT');
    const hearing=g.board,question=notice(hearing,id);
    if(!question.hearing||!question.actions.includes('defend-round'))return reject('WRITTEN_ONLY');
    const speaker=available(hearing.view,5).sort(byId).find(a=>!fixedSpeaker||a.id===fixedSpeaker);
    if(!speaker)return reject('NO_SPEAKER');
    const fields={optionId,speakerId:speaker.id,round:1};
    const answer=hearing.preview('defense',{...preview(question),...fields});
    if(!answer.legal)return reject(answer.error);
    g.send({...base(question),action:'defend-round',...fields});
    const next=notice(g.board,id);
    if(next.status==='hearing')g.send({...base(next),action:'defend-round',optionId:'written',round:next.hearing.round});
    const ledger=g.state.resources.slice(origin.state.resources.length).filter(r=>r.job==='demo:'+id);
    const cost=ledger.reduce((n,r)=>n+Math.round(r.electricity*100)+Math.round(r.purchased*100)*.5,0);
    const units=ledger.reduce((n,r)=>n+Math.round(r.units*100),0);
    return {legal:true,plan,speaker:speaker.id,cost,units,actorSlots:ledger.length,commands:g.commands,
        ...result(g,id),hash:hash(g.state)};
}
function compare(start,g,b,t,plan,full,execute){
    const origin={state:g.state,index:g.index,inSlot:g.inSlot};
    const pool=free(b.view,t),other=pool.find(a=>a.id!==plan.team[0].character);
    const price=plan.pricePermille===t.pricing.max?t.pricing.min:t.pricing.max;
    const variations={
        reference:plan,
        style:{...plan,style:plan.style==='technical'?'experience':'technical'},
        price:{...plan,pricePermille:price},
        answer:{...plan,optionId:'accept-scope'},
        team:{...plan,team:[...plan.team,member(other)]},
    };
    const meta={location:checkpoint(start,g),id:t.tenderId,client:t.orgId,template:t.templateId,
        recruited:b.view.actors.map(a=>a.id),eligible:pool.map(a=>a.id)};
    const rosterPlans=full?pool.map(a=>({...plan,team:[member(a)]})):[];
    if(!execute)return {...meta,variations,rosterPlans};
    const reference=simulate(origin,t,plan);
    const run=x=>simulate(origin,t,x,reference.speaker);
    const trials=Object.fromEntries(Object.entries(variations).map(([name,x])=>[name,x===plan?reference:run(x)]));
    const roster=rosterPlans.map(run);
    return {...meta,trials,roster};
}
export function sensitivity(start,full,execute=true){
    const sampled={primary:null,local:null,flexible:null};
    if(!start)return sampled;
    onCash(start,(b,g)=>{
        if(b.view.absoluteSlot+28>start.state.absoluteSlot+240)return true;
        for(const t of b.city.tenders){
            const kind=t.hardLines.includes('local-only')?'local':'flexible';
            if(sampled[kind]||t.kind!=='public')continue;
            const plan=choice(b,t);
            if(!plan)continue;
            const test=compare(start,g,b,t,plan,full,execute);
            if(!sampled.primary)sampled.primary=test;
            if(full)sampled[kind]=test;
            if(!full||sampled.local&&sampled.flexible)return true;
        }
    });
    return sampled;
}
