import {expect,test} from 'vitest';
import {createInitialState} from 'oot-core';
// Historical B01 commands must keep the office-2-city-v5.1 economy and RNG sequence.
import {loadLivingCityContent} from 'oot-content';
import {cash,episode,root} from './src/city-episode.js';
import {meters} from './src/city-measures.js';
import {policyFor} from './src/city-market-policy.js';

test('B01 · a report with no bid remains unresolved until the notice closes',()=>{
    const c=loadLivingCityContent(),s=createInitialState(c,41),intel=policyFor('intel');
    const meter=meters(c,s);
    const report=episode(c,root(s),90,intel,meter.audit);
    const observed=meter.finish(report).details.tenders.find(t=>t.scout)!;
    expect(observed).toMatchObject({closes:101,scout:{abstained:null,repriced:null}});
    const start={state:report.state,prefix:report.commands,inSlot:report.inSlot};
    const waiting=episode(c,start,10,cash,meter.audit);
    function decision(run:typeof report){
        return meter.finish(run).details.tenders.find(t=>t.id===observed.id)!;
    }
    expect(waiting.state.absoluteSlot).toBe(observed.closes-1);
    expect(decision(waiting).scout?.abstained).toBeNull();
    const closed=episode(c,{state:waiting.state,prefix:[...report.commands,...waiting.commands],
        inSlot:waiting.inSlot},1,cash,meter.audit);
    expect(decision(closed)).toMatchObject({scout:{abstained:true,repriced:null}});
    const submitted=meters(c,s);
    const bidding=episode(c,root(s),95,intel,submitted.audit);
    const t=submitted.finish(bidding).details.tenders.find(t=>t.id===observed.id)!;
    expect(t.price).toBeDefined();
    expect(t.scout?.abstained).toBe(false);
    expect(t.assessed).toBe(false);
    expect(t.noWinner).toBeNull();
    expect(t.hearingSlots).toBeNull();
},20000);
