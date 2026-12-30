import {creditWork} from './staff.js';
import type {Actor,Command,Content,Incident,Job,Relation,State} from './model.js';
import {xorshift32} from './city/rng.js';
import {actorScene,effectiveVersion} from './campaign.js';
import {availability} from './city/availability.js';
import {peakCapacity} from './studio.js';
import {round} from './economy.js';
import type {Pay} from './city/contract.js';

export const affinityStage=(n:number)=>n>=85?5:n>=65?4:n>=40?3:n>=20?2:1;
export function remember(s:State,id:string,kind:NonNullable<Relation['remembered']>[number]['kind']){
    const r=s.campaign?.relations[id];
    if(!r||!s.campaign?.researchedVersions||r.affinity<20||r.remembered?.some(m=>m.kind===kind))return;
    (r.remembered??=[]).push({kind,morning:s.absoluteSlot-s.absoluteSlot%4+4});
}
export function morningNotes(s:State){
    if(!s.campaign?.researchedVersions||s.absoluteSlot%28!==0)return;
    for(const a of s.actors){
        const r=s.campaign.relations[a.id]!;
        if(r.affinity>=85&&a.mood>=75&&r.inspirationAt!==s.absoluteSlot){
            r.inspirationAt=s.absoluteSlot;s.campaign.research++;
        }
    }
}
export function hungerChange(s:State,a:Actor,worked:Set<string>){
    if(!s.campaign?.researchedVersions)return 3;
    if(s.campaign.relations[a.id]!.mealAt===s.absoluteSlot)return 0;
    if(s.absoluteSlot%4!==2||worked.has(a.id)||a.busyUntil>s.absoluteSlot||
        (s.campaign.city?.attendance?.[a.id]?.until??0)>s.absoluteSlot)return 3;
    const place=actorScene(s,a);
    return place==='canteen'?-15:place==='library'?-12:3;
}

function sample(s:State){
    const p=s.campaign!;
    p.incidentRng=xorshift32(p.incidentRng!);
    return p.incidentRng/4294967296;
}
const hazardKey=(job:string,hazardId:string)=>JSON.stringify([job,hazardId]);
export function hasHazardReward(s:State,job:string,hazardId:string){
    return s.campaign?.rewardedHazards?.includes(hazardKey(job,hazardId))??false;
}
export function rewardHazard(s:State,job:string,hazardId:string){
    const p=s.campaign!;
    if(hasHazardReward(s,job,hazardId))return false;
    (p.rewardedHazards??=[]).push(hazardKey(job,hazardId));
    p.research++;
    return true;
}
export function scheduleIncident(s:State,job:string,hazardId:string,high:boolean){
    const p=s.campaign!;
    if(p.incidents.some(x=>x.job===job&&x.hazardId===hazardId))return;
    const at=s.absoluteSlot+28+(high?Math.floor(sample(s)*15):sample(s)<.5?0:28);
    p.incidents.push({job,hazardId,at,deadline:at+2,severity:high?'high-severity':'ordinary',resolved:false});
}
export function ordinaryIncident(s:State,j:Job,retainer:boolean){
    const hazardId='defect-'+j.phase;
    if(s.campaign!.incidents.some(x=>x.job===j.id&&x.hazardId===hazardId))return;
    if(sample(s)<Math.min(.9,j.defects*.3+(retainer?.2:0)))scheduleIncident(s,j.id,hazardId,false);
}
// Root fixes reserve local units up front. Production later in this slot
// consumes the remainder, including when another incident is repaired.
export function availableCompute(s:State){
    let value=peakCapacity(s);
    for(let i=s.resources.length-1;i>=0;i--){
        const r=s.resources[i]!;
        if(r.slot!==s.absoluteSlot)break;
        if(r.mode==='local'&&(r.job.startsWith('sla:')||r.job.startsWith('arena:')))value-=r.units;
    }
    return round(value);
}
export function resolveIncident(s:State,c:Content,j:Job,cmd:Extract<Command,{type:'respond'}>,pay:Pay){
    const incident=s.campaign?.incidents.find(i=>i.job===j.id&&!i.resolved&&i.at<=s.absoluteSlot&&
        i.deadline>=s.absoluteSlot&&(!cmd.hazardId||cmd.hazardId===i.hazardId));
    if(!incident)throw Error('NO_INCIDENT');
    const method=cmd.method??'hotfix',mode=cmd.mode??'cloud',root=method==='root';
    if(method==='vendor'){
        if(s.cash<240)throw Error('INSUFFICIENT_CASH');
        pay(s,-240,'sla-vendor:'+j.id);
    }else{
        const a=s.actors.find(x=>x.id===cmd.character);
        if(!a||!availability(s,c,a,'team').legal||a.energy<(root?20:15))throw Error('ACTOR_BUSY');
        const v=effectiveVersion(s,c,a,mode);
        if(!v.modes.includes(mode))throw Error('UNSUPPORTED_DEPLOYMENT');
        if(root){
            if(v.skills.code+v.skills.reason<15)throw Error('SLA_SKILL');
            const local=mode==='local';
            if((local?availableCompute(s):s.quota+s.purchased)<25)throw Error('OUT_OF_TOKENS');
            const quota=local?0:Math.min(25,s.quota),purchased=local?0:round(25-quota);
            const electricity=local?2.5:0;
            s.resources.push({job:'sla:'+j.id,slot:s.absoluteSlot,character:a.id,mode,units:25,quota,purchased,electricity});
            s.tokensUsed=round(s.tokensUsed+25);s.quota=round(s.quota-quota);
            s.purchased=round(s.purchased-purchased);s.electricity=round(s.electricity+electricity);
            rewardHazard(s,j.id,incident.hazardId??'legacy');
            if(j.template==='m7-book'&&incident.severity==='high-severity'&&j.handover?.kind==='legacy'&&
                !s.campaign!.incidents.some(x=>x!==incident&&x.job===j.id&&x.severity==='high-severity'&&(!x.resolved||x.remedy==='penalty')))
                s.campaign!.libraryStamp??={job:j.id,slot:s.absoluteSlot,remedy:true};
        }else if(v.skills.code<5&&Math.max(...Object.values(v.skills))<6)throw Error('SLA_SKILL');
        creditWork(s,a.id);
        a.busyUntil=s.absoluteSlot+1;
        a.energy-=(root?20:15);
        remember(s,a.id,'rescue');
    }
    incident.remedy=method;
    if(method==='hotfix'&&!incident.recurred&&sample(s)<.25){
        incident.at=s.absoluteSlot+28;
        incident.deadline=incident.at+2;
        incident.recurred=true;
    }else incident.resolved=true;
}
export function expireIncident(s:State,i:Incident,pay:Pay){
    const high=i.severity==='high-severity';
    i.resolved=true;
    if(i.hazardId)i.remedy='penalty';
    pay(s,high?-300:-150,'sla-penalty:'+i.job);
    s.reputation=Math.max(0,s.reputation-(high?6:3));
}
