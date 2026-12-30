import {referralView} from './referrals.js';
import {candidates} from './job-directory.js';
import type { Content, State } from './model.js';
import { balance, round } from './economy.js';
import { scheduleWork } from './city/scheduler.js';
import { restEligible } from './city/availability.js';
import { eventTargets, matchesCard } from './events.js';

type Certainty = {certainty:'certain'} | {certainty:'conditional';conditions:readonly ['no-event-interference']};
type Fact<R extends string> = Certainty & {reason:R;actorId?:string;aideId?:string;aideXP?:number;jobId?:string;amount?:number;electricity?:number;until?:number;title?:string;titleEn?:string;templateId?:string;unit?:'energy'|'cash'|'quota'|'capacity'};
export interface PeriodFacts {
    slot:number;nextSlot:number;
    working:Fact<'contract-work'|'demo-work'|'overtime'|'night-batch'|'deep-scan'>[];
    resting:Fact<'idle-recover'|'night-sleep'>[];
    recoverySkipped:Fact<'sleep-skipped-by-activity'>[];
    waiting:Fact<'next-work-slot'|'clarify-pending'|'review-pending'|'hotspot'|'pre-review'>[];
    stops:Fact<'cloud-quota'|'local-capacity'>[];
    deadlines:Fact<'due-this-slot'|'due-next-day'>[];
    bills:Fact<'weekly-bill'|'debt-due'|'electricity'>[];
    referrals?:NonNullable<ReturnType<typeof referralView>>;
    blocked:null|'arena-halftime'|'pending-choice'|'bankrupt'|'ending'|'arranging';
}
// Keep historical demo labels usable after the tender has been archived.
export function demoTitles(c:Content,templateId?:string):{templateId?:string;title?:string;titleEn?:string} {
    if(!templateId)return {};
    const template=c.commissions.find(item=>item.id===templateId);
    return {templateId,...(template?{title:template.title}:{}),...(template?.titleEn?{titleEn:template.titleEn}:{})};
}

/** Independent scalar projection. Never dispatches advance/choose, rolls RNG, or computes quality. */
export function previewPeriod(s:State,c:Content):PeriodFacts {
    const result:PeriodFacts={slot:s.absoluteSlot,nextSlot:s.absoluteSlot+1,working:[],resting:[],recoverySkipped:[],waiting:[],stops:[],deadlines:[],bills:[],blocked:null};
    result.blocked=s.bankrupt?'bankrupt':s.campaign?.finale?.ending&&!s.campaign.finale.endless?'ending':s.pending?'pending-choice':s.campaign?.arena?.active?'arena-halftime':null;
    if(result.blocked)return result;
    const jobs=candidates(s);
    const targets=balance(c).eventChance>0?eventTargets(s,c,jobs):[];
    const possibleEvent=targets.length>0&&c.events.some(card=>targets.some(t=>matchesCard(s,c,card,t)));
    const certainty:Certainty=possibleEvent?{certainty:'conditional',conditions:['no-event-interference']}:{certainty:'certain'};
    const {working,resting,stops,waiting,deadlines,bills,recoverySkipped}=result;
    const {worked,spent,stops:blocked,pool:{electricity}}=scheduleWork(s,c);
    const title=(job:string)=>{
        const t=job.startsWith('demo:')?s.campaign?.city?.tenders?.[job.slice(5)]:undefined;
        return demoTitles(c,t?.templateId);
    };
    for(const r of spent)if(r.automatic)working.push({...certainty,reason:'night-batch',jobId:r.job,amount:r.units,electricity:r.electricity,unit:'capacity'});
    else working.push({...certainty,reason:r.scan?'deep-scan':r.job.startsWith('demo:')?'demo-work':'contract-work',
        actorId:r.character,jobId:r.job,...(r.aide?{aideId:r.aide,aideXP:r.aideXP!}:{}),...title(r.job)});
    for(const r of blocked)stops.push({...certainty,actorId:r.character,jobId:r.job,...title(r.job),
        ...(s.campaign?.city?{amount:r.shortage,...(r.until===null?{}:{until:r.until}),unit:r.mode==='cloud'?'quota' as const:'capacity' as const}:{}),
        reason:r.mode==='cloud'?'cloud-quota':'local-capacity'});
    for(const id of s.overtime){if(!worked.has(id))working.push({...certainty,reason:'overtime',actorId:id});worked.add(id);}
    for(const a of s.actors) {
        if(a.busyUntil>s.absoluteSlot){if(s.absoluteSlot%4===3)recoverySkipped.push({...certainty,reason:'sleep-skipped-by-activity',actorId:a.id});continue;}
        if(restEligible(s,a,worked))resting.push({...certainty,reason:s.absoluteSlot%4===3?'night-sleep':'idle-recover',actorId:a.id,amount:Math.min(100-a.energy,s.absoluteSlot%4===3?(a.lastOvertimeSlot===s.absoluteSlot-1?30:60):15),unit:'energy'});
    }
    for(const j of jobs) {
        if((j.status==='pre-review'&&j.handover?.kind==='legacy'&&!j.handover.pendingDeepScan)||j.status==='hotspot')waiting.push({certainty:'certain',reason:j.status,jobId:j.id});
        if(j.status==='review')waiting.push({certainty:'certain',reason:'review-pending',jobId:j.id});
        if(j.status==='posted'&&j.clarifyingUntil>s.absoluteSlot)waiting.push({certainty:'certain',reason:'clarify-pending',jobId:j.id});
        if((j.status==='waiting'&&j.resumeAt>s.absoluteSlot)||(j.status==='working'&&s.absoluteSlot%4>=2&&!spent.some(e=>e.job===j.id&&e.automatic)&&!j.team.some(m=>s.overtime.includes(m.character))))waiting.push({certainty:'certain',reason:'next-work-slot',jobId:j.id});
        if(['pre-review','hotspot','accepted','working','review','waiting'].includes(j.status)) {
            if(j.deadline===s.absoluteSlot)deadlines.push({certainty:'certain',reason:'due-this-slot',jobId:j.id});
            else if(Math.floor(j.deadline/4)===Math.floor(s.absoluteSlot/4)+1)deadlines.push({certainty:'certain',reason:'due-next-day',jobId:j.id});
        }
    }
    if(result.nextSlot%28===0){
        const referrals=referralView(s,true);
        if(referrals)result.referrals=referrals;
        bills.push({...certainty,reason:'weekly-bill',amount:balance(c).weekly+[0,120,420][s.campaign?.subscription??0]!+round(s.loan*balance(c).interest),unit:'cash'});
        bills.push({...certainty,reason:'electricity',amount:electricity,unit:'cash'});
    }
    if(!s.debtPaid&&result.nextSlot>=balance(c).debtSlot)bills.push({...certainty,reason:'debt-due',amount:balance(c).debt,unit:'cash'});
    return result;
}
