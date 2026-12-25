// Fixed development inputs only. No consumption of training or evaluation queues.
import assert from 'node:assert/strict';
import {loadMetroContent} from '../../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,enterCity} from '../../../packages/oot-core/dist/index.js';
import {hashRules,hash} from '../../../packages/oot-persistence/dist/index.js';

const c=loadMetroContent();
const runs=[];
for(const u of [126,139,140]){
    let s=createInitialState(c,41);
    s.cash=60000;s.debtPaid=true;s.absoluteSlot=u;s.campaign.chapter=2;
    enterCity(s,c,[]);
    const frames=[],events=[];
    for(let i=0;i<=112;i++){
        const m=s.campaign.city.market;
        const slot=s.absoluteSlot;
        assert.equal(slot,u+i);
        frames.push([slot,m.currentTrend[0],m.nextTrend[0],m.posted,m.hearings,
            ...Object.values(s.campaign.city.rivals).map(r=>[r.publicLoad,r.cashCents,r.projects.length])]);
        if(i===112)break;
        do{
            const result=dispatchCommand(s,s.pending?{type:'choose',index:0}:{type:'advance'},c);
            assert.equal(result.error,null);
            s=result.state;
            events.push(...result.events.filter(e=>e.type.startsWith('Studio')||e.type.startsWith('Maintenance')||e.type==='TenderPosted'));
        }while(s.pending);
    }
    const city=s.campaign.city;
    const tenders=Object.values(city.tenders).map(t=>({slot:t.postedAt,kind:t.kind,template:t.templateId,
        source:t.offer?.terms.sourceId,decisions:t.sealedRivals.map(r=>[r.orgId,r.action,r.pricePermille,r.quality])}));
    assert.deepEqual(tenders.filter(t=>t.kind==='public').map(t=>t.slot),[u,u+28,u+56,u+84,u+112]);
    assert.equal(tenders.at(-1).decisions.length,4);
    runs.push({u,seed:41,stateHash:hash(s),columns:['slot','trend','forecast','posted','hearings',...Object.keys(city.rivals)],
        frames,events,tenders,outcomes:city.market.publicOutcomes});
}
console.log(JSON.stringify({version:c.version,rulesHash:hashRules(c),runs}));
