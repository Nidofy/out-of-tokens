import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCityCandidate,loadFullContent} from '../../../../../packages/oot-content/dist/index.js';
import {hash,hashRules,save,restore} from '../../../../../packages/oot-persistence/dist/index.js';
import {createInitialState,dispatchCommand,getViewModel,enterCity} from '../../../../../packages/oot-core/dist/index.js';
import {context,seal} from '../../../../../packages/oot-core/dist/city/rival-economy.js';
import {evaluate,loadPenalty,choose} from '../../../../../packages/oot-core/dist/city/rival-policy.js';
import {createCityRng} from '../../../../../packages/oot-core/dist/city/rng.js';
import {projectCity} from '../../../../../packages/oot-platform/dist/experience-projection.js';
const base=loadFullContent(),candidate=loadCityCandidate();
assert(!base.campaign.city);
const {traces}=JSON.parse(readFileSync('harness/m6/R10/df87a9f/traces.json'));
let total=0;
for(const [name,{seed,commands}] of Object.entries(traces)){
    let old=createInitialState(base,seed),s=createInitialState(candidate,seed),i=0;
    const same=()=>{assert.deepEqual({...s,contentVersion:old.contentVersion},old);total++};
    same();
    for(const cmd of commands){
        const a=dispatchCommand(old,cmd,base),b=dispatchCommand(s,cmd,candidate);
        assert.equal(a.error,null);assert.equal(b.error,null);i++;
        old=a.state;s=b.state;
        if(s.campaign?.city){
            assert.equal(i,commands.length);
            assert.equal(s.campaign.chapter,2);
            assert.equal(s.campaign.city.lastResolvedSlot,s.absoluteSlot);
            assert.equal(b.events.filter(e=>e.type==='TenderPosted').length,1);
            assert.deepEqual(b.events.filter(e=>e.type!=='TenderPosted'),a.events);
            const copy=structuredClone(s);
            delete copy.campaign.city;copy.contentVersion=old.contentVersion;
            assert.deepEqual(copy,old);
            break;
        }
        assert.deepEqual(a.events,b.events);same();
    }
    assert.deepEqual(restore(candidate,save(candidate,seed,commands,s)).state,s);
    console.log(name,i,s.absoluteSlot,s.campaign?.city?'one post':'no unlock',hash(s));
}
console.log('pre-activation states',total,'content',hash(candidate),'rules',hashRules(candidate));
const s=createInitialState(candidate,71);s.campaign.chapter=2;enterCity(s,candidate,[]);
const m=s.campaign.city,t=m.tenders['city:1:1'];
const pub=()=>projectCity(s,candidate,{revision:1,contract:1,lineageId:'anonymous',contentVersion:candidate.version});
const before=hash([pub(),getViewModel(s,candidate)]),sealed=hash([t.sealedRivals,m.rng.rival]);
const policy=()=>Object.keys(m.rivals).sort().map(id=>context(candidate,m,t,id));
const frozen=hash(policy());
s.cash=42;
t.preferences.primary='unpublished-sentinel';t.preferences.idealPricePermille=71434567;
t.sealedRivals=[];m.rng=createCityRng(s.seed);seal(candidate,m,t);
assert.equal(hash(policy()),frozen);
assert.equal(hash([t.sealedRivals,m.rng.rival]),sealed);
s.cash=5000;assert.equal(hash([pub(),getViewModel(s,candidate)]),before);
for(const def of candidate.campaign.city.rules.tenders){
    const job=candidate.commissions.find(x=>x.id===def.templateId);
    Object.assign(t,{templateId:def.templateId,phaseWP:[job.workload*100],major:def.major});
    const ctx=context(candidate,m,t,'budget');
    const options=evaluate(ctx),total=options.reduce((n,x)=>n+x.weight,0);
    const low=options.find(x=>x.action==='low').weight;
    console.log(def.templateId,low,total,'low fraction',low/total);
    assert(low/total>=.4&&low/total<=.8);
}
assert.deepEqual([99000,100000,101000,101490,101500,115000,130000,130001,131000].map(n=>loadPenalty(n,100000)),[0,0,0,0,1,5,10,null,null]);
for(const boundary of [675,676]){
    const options=[{weight:676},{weight:256},{weight:0}];
    assert.equal(choose(options,()=>Math.ceil(boundary*2**32/932)),options[boundary===675?0:1]);
}
console.log('PASS');
