// Evidence #2. Original 0.18.0 replay in the source worker, then two independent
// conversions using the actual hash-verified target worker from the Web build.
import {join} from 'node:path';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {withOriginal} from './original.mjs';
import {getViewModel,activeDemos,dispatchCommand,engineVersion} from '../../packages/oot-core/dist/index.js';
import {convertLegacyNode,hash,restore,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {restoreBrowser} from '../../packages/oot-persistence/dist/browser.js';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';

const c=loadCityCandidate(),target=process.env.M7_OUT??'../m7-test-table';
const {prefix,seed}=JSON.parse(readFileSync('harness/m7/0185/old12/commands.json'));
const next={type:'advance'};
const op=(action,id,target)=>({type:'campaign',action,id,...(target?{target}:{})});
const step=(s,n=1)=>{for(let t=0;t<n;t++)s.push(next);return s;};
const read=[op('study','qwen'),op('study','kimi'),op('study','claude')];
const to74=[...prefix,next,...read];
const grade=(who,key)=>[op('unlock',key),op('switch',who,key)];const before=[...to74,next],gpt=[...step([...to74],3),{type:'deliver',job:'72-3'},...grade('gpt','gpt.4o')];
const claude=[...before,...grade('claude','claude.sonnet')];
const down=[...claude,op('switch','claude','claude.haiku')];
const train=[...before,...grade('kimi','kimi.k2'),...read,next,op('train','kimi','reason')];
const bonus=step([...train],8);
const supervisor=[...gpt,{type:'accept',job:'76-3'},{type:'assign',job:'76-3',team:[{character:'qwen',role:'worker',mode:'local'},{character:'gpt',role:'planner',mode:'cloud'}]}];
const two=[...down,...read,next,next,next,...read,op('unlock','kimi.k2')];
const demo=[...before,...grade('kimi','kimi.k2'),next,{type:'city',action:'start-demo',tenderId:'city:1:1',expectedVersion:1,tier:'standard',style:'local',team:[{character:'kimi',role:'worker',mode:'local'}]}];
const scenarios=[
    ['study-shift',prefix.slice(0,182)],['week-reset',step([...bonus],1)],
    ['unrecruited',[]],['base-only',prefix],['paid-downgrade',down],['training',train],['trained',bonus],
    ['review',step([...to74],3)],['computer',supervisor],['two-upgrades',two],['demo',demo]
];
const rooms=s=>s.campaign.office.reservations;
const phases=s=>s.jobs.filter(j=>['working','review','waiting','accepted'].includes(j.status))
    .map(j=>({id:j.id,phase:j.phase,quality:j.quality,status:j.status,progress:j.progress,team:j.team}));
const versions=s=>Object.fromEntries(s.actors.map(a=>[a.id,a.version]));
const data={source:'0.18.0',engineVersion,contentHash:hash(c),rulesHash:hashRules(c),seed,
    prefix:'harness/m7/0185/old12/commands.json',cases:[]};
mkdirSync(target,{recursive:true});
const store=(file,content)=>writeFileSync(join(target,file),content);
await withOriginal(data.source,async (exportGame,row)=>{
    data.sourceSHA=row.sourceSHA;
    for(const [name,commands] of scenarios){
        const text=await exportGame(seed,commands);
        const one=await convertLegacyNode(c,text),two=await convertLegacyNode(c,text);
        const s=one.state,p=s.campaign,v=one.baseSnapshot.v2,old=v.fullState;
        assert.equal(hash(old),JSON.parse(text).stateHash);
        assert.equal(one.converted,two.converted);
        assert.equal(hash(s),hash((await restoreBrowser(c,one.converted)).state));
        // Normalize the JSON spelling of -0 only at the serialized boundary.
        assert.deepEqual(JSON.parse(JSON.stringify(s)),restore(c,one.converted).state);
        assert.equal(old.absoluteSlot,s.absoluteSlot);
        assert.deepEqual(rooms(s),rooms(old));
        assert.deepEqual(phases(s),phases(old));
        assert.deepEqual(s.jobs,old.jobs);
        assert.deepEqual(s.ledger,old.ledger);
        assert.deepEqual(s.resources,old.resources);
        assert.deepEqual(s.rng,old.rng);
        assert.deepEqual(s.campaign.city,old.campaign.city);
        assert.equal(p.researchedVersions.length,old.campaign.researchedVersions.length);
        assert.equal(p.runRosterIds.length,12);
        assert.equal(new Set(p.invitations).size,p.invitations.length);
        const before=versions(old),after=versions(s);
        const bonus=p=>Object.fromEntries(Object.entries(p.relations).filter(([,r])=>Object.keys(r.bonuses).length||r.training)
            .map(([id,r])=>[id,{training:r.training,bonuses:r.bonuses}]));
        if(name==='study-shift'){
            assert.equal(s.absoluteSlot,67);
            assert(!s.resources.some(r=>r.character==='claude'));
            assert(p.duty.worked.includes('claude'));
            const cmd={type:'staff',action:'roster',front:p.duty.front.filter(id=>id!=='claude'),aides:['claude']};
            assert.equal(dispatchCommand(s,cmd,c).error,'WEEK_CONFLICT');
        }
        if(name==='week-reset'){
            assert.equal(s.absoluteSlot,85);
            assert(!p.duty.worked.includes('claude'));
        }
        if(name==='unrecruited'){
            assert(!after.claude&&p.unlocked.includes('claude.sonnet_35'));
            assert(!p.invitations.length);
        }
        if(name==='base-only'){
            assert.equal(before.claude,'claude.haiku');assert.equal(after.claude,'claude.sonnet_35');
            assert(!p.invitations.length);
        }
        if(name==='paid-downgrade'){
            assert.equal(after.claude,'claude.sonnet_35');
            assert.deepEqual(p.researchedVersions,['claude.sonnet_55']);
            assert.deepEqual(p.invitations,['claude_haiku']);
        }
        if(name==='two-upgrades'){
            assert.deepEqual(p.researchedVersions,['claude.sonnet_55','kimi.long']);
            assert.deepEqual(p.invitations,['claude_haiku','kimi_k2']);
            assert(getViewModel(s,c).chapterGoal.requirements.find(r=>r.id==='versions').met);
            assert.equal(p.chapter,2);
        }
        if(name==='training'){
            assert.equal(p.relations.kimi.training.version,'kimi.long');
            let x=s;
            while(x.absoluteSlot<84){
                const r=dispatchCommand(x,x.pending?{type:'choose',index:0}:next,c);
                assert(!r.error);x=r.state;
            }
            assert.equal(x.campaign.relations.kimi.bonuses['kimi.long'].reason,1);
        }
        if(name==='trained')assert.equal(p.relations.kimi.bonuses['kimi.long'].reason,1);
        if(name==='demo'){
            assert.equal(activeDemos(s)[0].demo.team[0].mode,'local');
            assert.equal(after.kimi,'kimi.long');
            assert(p.duty.front.includes('kimi'));
        }
        if(name==='review')assert(phases(s).some(j=>j.id==='72-3'&&j.status==='review'));
        if(name==='computer'){
            assert.equal(after.gpt,'gpt.astra_63');
            assert.equal(rooms(s).gpt.zone,'work');
            assert.equal(rooms(s).gpt.job,'76-3');
            assert.equal(phases(s)[0].team.find(m=>m.character==='gpt').role,'planner');
            assert.deepEqual(v.memory.receipts.find(r=>r.jobId==='72-3').versionNames.gpt,['GPT 3.5']);
            assert(!dispatchCommand(s,next,c).error);
            store('computer-source.json',text);
        }
        if(name==='review'||name==='training'||name==='two-upgrades')store(name+'-source.json',text);
        const item={name,prefixLength:Math.min(commands.length,prefix.length),worked:p.duty.worked,tail:commands.slice(prefix.length),
            sourceTextHash:v.sourceTextHash,sourceStateHash:hash(old),targetStateHash:hash(s),reimport:hash(two.state),
            chapter:p.chapter,slot:s.absoluteSlot,before,after,paidBefore:old.campaign.researchedVersions,paidAfter:p.researchedVersions,
            invitations:p.invitations,roster:p.runRosterIds,front:p.duty.front,office:rooms(s),
            phases:phases(s),demos:activeDemos(s).map(t=>t.demo.team),
            trainingBefore:bonus(old.campaign),trainingAfter:bonus(p),
            lastReceipt:v.memory.receipts.at(-1)?.versionNames??null,unfinished:v.memory.open,
            same:{clock:true,offices:true,ledger:true,resources:true,city:true,rng:true,jobs:true,reimport:true,browser:true}};
        data.cases.push(item);
        console.log(name,item.slot,item.paidAfter.join(','),item.invitations.join(','));
    }
});
store('matrix.json',JSON.stringify(data,null,2)+'\n');
