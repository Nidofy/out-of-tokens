import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {available,byId} from '../../../apps/sim-cli/dist/city-work-policy.js';
import {policyFor,prepare,priceFor} from '../../../apps/sim-cli/dist/city-market-policy.js';
import {c,onCash,branch,base,preview,notice,value,checkpoint,result} from './shared.mjs';

export function plan(b,t){
    if(!t.actions.includes('scout')||!t.actions.includes('start-demo'))return;
    const start=prepare(b,t,'blind');
    if(!start)return;
    const [low,high]=t.priceRangePermille,threshold=t.publicLowPermille??low;
    const narrow=high-low<150;
    const focus=narrow||low<threshold&&threshold<high?'coffee-chat':'tech-dd';
    const ability=a=>focus==='coffee-chat'?a.skills.write:Math.max(a.skills.reason,a.skills.recall);
    const agent=available(b.view,20).sort((a,b)=>ability(b)-ability(a)||byId(a,b))[0];
    if(!agent||!t.scoutFocuses?.includes(focus))return;
    const action={...base(t),action:'scout',actorId:agent.id,focus};
    const probe=b.preview('intel',{...preview(t),actorId:agent.id,focus,style:start.style,tier:start.tier,
        team:start.team,...(start.assetId?{assetId:start.assetId}:{})});
    if(probe.legal&&!probe.scoutTiming?.risk)
        return {action,start,band:narrow?'narrow':'wide',focus,low,high};
}

export function variant(origin,t,choices,name,end,recording=null){
    const g=branch(origin,undefined,recording),u=origin.state.absoluteSlot,id=t.tenderId;
    const informed=name==='informed',immediate=name==='immediate';
    if(immediate)g.send(choices.start);
    if(informed)g.send(choices.action);
    // Neither immediate nor delayed arms can spend this time on an extra job.
    g.until(u+1);
    let skipped=false;
    if(!immediate&&!g.state.bankrupt){
        const b=g.board,post=notice(b,id);
        const start=post&&post.actions.includes('start-demo')&&prepare(b,post,informed?'intel':'blind');
        if(start)g.send(start);
        else skipped=true;
    }
    const blind=policyFor('blind');
    const choose=()=>{
        const b=g.board;
        const board=!skipped?b:{...b,city:{...b.city,tenders:b.city.tenders.filter(x=>x.tenderId!==id)}};
        const cmd=blind(board);
        if(informed&&cmd.type==='city'&&cmd.tenderId===id&&cmd.action==='submit-bid'){
            const post=notice(b,id);
            const pricePermille=priceFor(b.city,post,'intel');
            if(b.preview('demo',{...preview(post),pricePermille}).legal)return {...cmd,pricePermille};
        }
        return cmd;
    };
    const boundaries=[t.closeSlot+c.campaign.city.rules.cadence.hearingSlots,u+28,end];
    const outcomes=[];
    for(const until of boundaries){
        g.until(until,choose);
        outcomes.push({...result(g,id),until,delta:value(g.state)-value(origin.state)});
    }
    return {name,skipped,boundaries:outcomes,hash:hash(g.state),commands:g.commands};
}
export function information(start,execute=true){
    const vacancies={wide:null,narrow:null};
    if(!start)return vacancies;
    const end=start.state.absoluteSlot+240;
    onCash(start,(b,g)=>{
        if(b.view.absoluteSlot+28>end)return true;
        for(const t of b.city.tenders){
            const size=t.priceRangePermille[1]-t.priceRangePermille[0]<150?'narrow':'wide';
            if(vacancies[size])continue;
            const choices=plan(b,t);
            if(!choices)continue;
            const location=checkpoint(start,g);
            const origin={state:g.state,index:g.index,inSlot:g.inSlot};
            const arms=execute?['immediate','informed','delay'].map(name=>variant(origin,t,choices,name,end)):[];
            vacancies[size]={location,id:t.tenderId,client:t.orgId,template:t.templateId,focus:choices.focus,
                range:t.priceRangePermille,begin:value(g.state),arms};
        }
        return !!(vacancies.wide&&vacancies.narrow);
    });
    return vacancies;
}
