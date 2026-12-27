import type {Command,Content,Job,Member,State} from './model.js';
import {round} from './economy.js';
import {hiddenCost} from './staff.js';
import {restEligible} from './city/availability.js';

export const activeJob = (j: Job) => j.status==='pre-review'||j.status==='hotspot'||j.status==='working'||
    j.status==='accepted'||j.status==='review'||j.status==='waiting';

export function assessmentOf(j:Job,t:Content['commissions'][number]){
    return {
        quality:j.quality,passQuality:t.qualityLines?.[0]??60,qualityLines:[...(t.qualityLines??[60,75,90])],
        qualityBreakdown:{base:round(100*j.weighted/Math.max(1,j.progress)),review:j.review,
            event:j.qualityBonus,hiddenPenalty:hiddenCost(j),defectPenalty:6*j.defects}
    };
}
type Credit={key:string;actor:string;role:Member['role']|undefined;version:string|undefined};
export type ReceiptStep={reset:true}|{
    reset:false;type:Command['type'];newWeek:boolean;worked:string[];rested:boolean;billed:boolean;credits:Credit[];
    delivery?:{id:string;phase:number;advanced:boolean;cash:number;assessment:ReturnType<typeof assessmentOf>};
};

// Capture only the values which disappear on transition. A phase change may
// replace the team, clear quality and open a new contract under the same ID.
export function beginReceipt(s:State,cmd:Command,c:Content):(next:State)=>ReceiptStep{
    if(cmd.type==='restart'||cmd.type==='career')return ()=>({reset:true});
    const slot=s.absoluteSlot,resourceCount=s.resources.length,ledgerCount=s.ledger.length;
    const locks=new Map(Object.entries(s.campaign?.city?.attendance??{}).map(([id,x])=>[id,x.until]));
    const attended:string[]=[];
    if(cmd.type==='clarify'||(cmd.type==='respond'&&cmd.method!=='vendor')){
        if(cmd.character)attended.push(cmd.character);
    }
    if(cmd.type==='campaign'&&['study','train','align','expedition','develop'].includes(cmd.action))attended.push(cmd.id);
    const job=cmd.type==='deliver'||cmd.type==='rework'?s.jobs.find(j=>j.id===cmd.job):undefined;
    const graded=job?{id:job.id,phase:job.phase,assessment:assessmentOf(job,c.commissions.find(t=>t.id===job.template)!)}:null;
    const overtime=new Set(s.overtime);
    const resting=s.actors.filter(a=>restEligible(s,a,overtime)).map(a=>a.id);
    const versions=new Map(s.actors.map(a=>[a.id,a.version]));
    const jobs=s.jobs.filter(activeJob).map(j=>({id:j.id,phase:j.phase,team:j.team.map(m=>({...m}))}));
    return next=>{
        const newWeek=Math.floor(slot/28)!==Math.floor(next.absoluteSlot/28);
        const worked=newWeek?[]:attended.slice();
        if(!newWeek)for(const [id,lock] of Object.entries(next.campaign?.city?.attendance??{})){
            if(lock.until>slot&&lock.until!==locks.get(id))worked.push(id);
        }
        const resources=next.resources.slice(resourceCount).filter(r=>!r.automatic);
        const credits:Credit[]=[];
        for(const r of resources){
            const j=jobs.find(x=>x.id===r.job);
            if(!j)continue;
            const actor=r.character;
            credits.push({key:j.id+':'+j.phase,actor,
                version:c.versions.find(v=>v.id===versions.get(actor))?.name,
                role:r.role??j.team.find(m=>m.character===actor)?.role});
        }
        const ledger=next.ledger.slice(ledgerCount);
        const summary:ReceiptStep={reset:false,type:cmd.type,newWeek,worked,credits,
            rested:next.absoluteSlot>slot&&resting.some(id=>!resources.some(r=>r.character===id)),
            billed:ledger.some(l=>['weekly','loan-interest','inherited-debt'].includes(l.reason))};
        if(graded)summary.delivery={...graded,advanced:next.jobs.find(j=>j.id===graded.id)!.phase>graded.phase,
            cash:ledger.filter(l=>l.reason==='delivery:'+graded.id||l.reason==='breach:'+graded.id).reduce((n,l)=>n+l.amount,0)};
        return summary;
    };
}
