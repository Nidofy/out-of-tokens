import {expect,test} from 'vitest';
import type {RivalProject,Template} from './src/index.js';
import {allocate,peak,priority,windows} from './src/city/windows.js';
import {loadPenalty} from './src/city/rival-policy.js';
import {fixture} from './city-fixture.js';

const base=fixture().c.commissions[0]!;
const job:Template={...base,delivery:'retainer',phases:3,workSlots:6,workload:20};
function work(phaseStart:number,dueSlot:number,remainingWork:number,sourceId='x'):RivalProject{
    return {sourceId,phaseIndex:0,phaseStart,dueSlot,remainingWork,reservedHeads:1,costCents:0,feeCents:0,rescueIssued:false};
}
test('E02 · project every possible award over three separate retainer windows',()=>{
    expect(windows(job,140,3).map(w=>[w.phaseStart,w.dueSlot])).toEqual([[140,150],[168,178],[196,206]]);
    expect(windows({...job,delivery:'multi'},140,2).map(w=>[w.phaseStart,w.dueSlot])).toEqual([[140,150],[151,162]]);
    const plan=(q:RivalProject[])=>peak(q,128,140,148,job,500,[2000,2000,2000]);
    const empty=plan([]);
    expect(empty).toMatchObject({phase:0,start:140,scheduledWP:0,heads:0});
    expect(loadPenalty(2000+empty.scheduledWP,3000)).toBe(0);
    const overlap=plan([work(168,178,2000)]);
    expect(overlap).toMatchObject({phase:1,start:140,scheduledWP:2000,firstScheduledWP:0,heads:1});
    expect(loadPenalty(2000+overlap.scheduledWP,3000)).toBeNull();
    const later=plan([work(206,220,2000)]);
    // 146 and 147 are night slots. They see exactly the same six work slots as 148.
    expect([146,147,148].map(x=>windows(job,x,3)[2]!.dueSlot)).toEqual([214,214,214]);
    expect(later).toMatchObject({phase:2,start:146,scheduledWP:2000});
});
test('E02 · ties, real simultaneous headcount and consumption do not multiply across windows',()=>{
    const q=[work(140,200,1000,'b'),work(140,200,800,'a')].sort(priority);
    const original=structuredClone(q);
    const plan=peak(q,128,140,140,job,500,[2000,2000,2000]);
    expect(q).toEqual(original);
    expect(plan).toMatchObject({phase:0,scheduledWP:1800,heads:2});
    const exact=[work(140,141,500),work(141,142,500)];
    expect(peak(exact,128,140,140,job,500,[2000]).heads).toBe(1);
    expect(allocate(q,140,500)).toEqual({used:500,heads:1});
    expect(q.map(x=>x.remainingWork)).toEqual([300,1000]);
    expect(allocate(q,141,500)).toEqual({used:500,heads:2});
    expect(q.map(x=>x.remainingWork)).toEqual([0,800]);
});
