import {deadlineAfterWorkSlots} from '../clock.js';
import type {Template} from '../model.js';
import type {RivalProject} from './model.js';

export const phaseWork=(job:Template)=>Math.round(100*(job.workload+(job.requirements??[]).reduce((n,r)=>n+r.work,0)));
export function windows(job:Template,start:number,count:number){
    const out:{phaseStart:number;dueSlot:number;phaseIndex:number}[]=[];
    for(let i=0;i<count;i++){
        const dueSlot=deadlineAfterWorkSlots(start,job.workSlots);
        out.push({phaseStart:start,dueSlot,phaseIndex:i});
        // Studios have no CI software. Renewals keep their original weekly anchor.
        start=job.delivery==='retainer'?start+28:dueSlot+1;
    }
    return out;
}
export const priority=(a:RivalProject,b:RivalProject)=>a.dueSlot-b.dueSlot||
    (a.sourceId<b.sourceId?-1:a.sourceId>b.sourceId?1:a.phaseIndex-b.phaseIndex);

export function allocate(queue:RivalProject[],slot:number,cap:number){
    let left=cap,heads=0;
    for(const p of queue){
        if(p.phaseStart>slot||p.dueSlot<=slot||!p.remainingWork)continue;
        const take=Math.min(left,p.remainingWork);
        p.remainingWork-=take;
        left-=take;
        if(take)heads+=p.reservedHeads;
        if(!left)break;
    }
    return {used:cap-left,heads};
}

// One queue copy per possible award time. It advances through gaps as well as
// proposal windows. A later window never consumes the same work a second time.
export function peak(queue:RivalProject[],now:number,from:number,last:number,job:Template,capacity:number,wp:number[]){
    let scheduledWP=0,heads=0,start=from,phase=0,firstScheduledWP=0;
    for(let award=from;award<=last;award++){
        const tasks=queue.map(q=>({...q})).sort(priority);
        let s=now;
        for(const w of windows(job,award,wp.length)){
            let used=0;
            for(;s<w.dueSlot;s++){
                if(s%4>=2)continue;
                const load=allocate(tasks,s,capacity);
                if(s>=w.phaseStart){
                    used+=load.used;
                    heads=Math.max(heads,load.heads);
                }
            }
            if(!w.phaseIndex)firstScheduledWP=Math.max(firstScheduledWP,used);
            // Every phase uses job.workSlots and the same studio capacity.
            // Compare numerators directly; retain the earliest pair on ties.
            if(used+wp[w.phaseIndex]!>scheduledWP+wp[phase]!){
                scheduledWP=used;start=award;phase=w.phaseIndex;
            }
        }
    }
    return {scheduledWP,start,phase,heads,firstScheduledWP};
}
