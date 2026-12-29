import {startCityIndex,closeCityIndex,refreshCityIndex} from './city/tender-directory.js';
import type {Job,State} from './model.js';

export const activeJob=(j:Job)=>j.status==='pre-review'||j.status==='hotspot'||j.status==='working'||
    j.status==='accepted'||j.status==='review'||j.status==='waiting';

// The canonical log is append-only. Inside isolated replay, index it by ID,
// keeping the still-visible rows in original board order. Outside this scope
// support arbitrary edited fixtures, without retaining a cache on public state.
interface Directory {
    seen:number;
    open:Job[];
    byId:Map<string,Job>;
    handovers:Job[];
    delivered:Job[];
}
const directories=new WeakMap<Job[],Directory>();
function append(rows:Job[],index:Directory){
    for(;index.seen<rows.length;index.seen++){
        const job=rows[index.seen]!;
        if(!index.byId.has(job.id))index.byId.set(job.id,job);
        if(job.status==='posted'||activeJob(job))index.open.push(job);
        if(job.handover)index.handovers.push(job);
        if(job.status==='delivered')index.delivered.push(job);
    }
}
export function startDirectory(s:State){
    const index:Directory={seen:0,open:[],byId:new Map(),handovers:[],delivered:[]};
    append(s.jobs,index);
    directories.set(s.jobs,index);
    startCityIndex(s.campaign?.city);
}
export function closeDirectory(s:State){
    directories.delete(s.jobs);
    closeCityIndex(s.campaign?.city);
}
export function refreshDirectory(s:State){
    refreshCityIndex(s.campaign?.city);
    const index=directories.get(s.jobs)!;
    let n=0;
    for(const row of index.open){
        if(row.status==='posted'||activeJob(row))index.open[n++]=row;
        else if(row.status==='delivered')index.delivered.push(row);
    }
    index.open.length=n;
    append(s.jobs,index);
}
function directory(s:State){
    const index=directories.get(s.jobs);
    if(index&&index.seen<s.jobs.length)append(s.jobs,index);
    return index;
}
// A row can close mid-command. Consumers still test the live status.
export const candidates=(s:State)=>directory(s)?.open??s.jobs;
export const handovers=(s:State)=>directory(s)?.handovers??s.jobs.filter(j=>j.handover);
// A delivery is visible to the current command before the directory is swept.
// Only unordered existential/count queries may use completion order.
export function hasDelivery(s:State,match:(j:Job)=>boolean){
    const index=directory(s);
    if(!index)return s.jobs.some(j=>j.status==='delivered'&&match(j));
    return index.delivered.some(match)||index.open.some(j=>j.status==='delivered'&&match(j));
}
export function deliveryCount(s:State,match:(j:Job)=>boolean){
    const index=directory(s);
    let n=0;
    if(index)for(const job of index.delivered)if(match(job))n++;
    for(const job of index?.open??s.jobs)if(job.status==='delivered'&&match(job))n++;
    return n;
}
export function jobById(s:State,id:string){
    const index=directory(s);
    return index?index.byId.get(id):s.jobs.find(j=>j.id===id);
}
