import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {createInitialState,getViewModel} from 'oot-core';
import {loadCityCandidate} from 'oot-content';
import {GameSession} from 'oot-platform';
import {convertLegacyNode} from 'oot-persistence';
import {resolveClientPersona} from './src/living-adapter.js';
import {trackingCandidates} from './src/commission-tracking.js';

const c=loadCityCandidate();
it('T4 0175: migration keeps prior receipts and in-progress contributions in the browser session',async()=>{
    const text=readFileSync(new URL('../../harness/m7/0175/source-review.json',import.meta.url),'utf8');
    const {converted}=await convertLegacyNode(c,text);
    const session=new GameSession(c);
    await session.importSave(converted);
    const prior=session.getExperienceView();
    expect(prior.learning.filter(r=>r.observed).map(r=>r.node)).toContain('deliver');
    expect(prior.receipts).toHaveLength(1);
    expect(prior.receipts[0]).toMatchObject({jobId:'0-0',occurrence:0,participants:['bluewhale','mistral','qwen'],
        versionNames:{bluewhale:['DeepSeek V3'],qwen:['Qwen 2.5'],mistral:['Mistral 7B']}});
    expect(prior.receipts[0]!.assessment!.quality).toBeGreaterThanOrEqual(60);
    const s=session.workerSnapshot().state,j=s.jobs.find(j=>j.id==='0-3')!;
    expect(j.credits?.slice().sort()).toEqual(['bluewhale','llama','qwen']);
    expect(s.ledger[j.acceptedOrder!]!.reason).toBe('advance:0-3');
    const top=c.commissions.find(t=>t.id===j.template)!.qualityLines![2];
    expect(session.send({type:'deliver',job:'0-3'}).error).toBeNull();
    for(const [id,r] of Object.entries(s.campaign!.relations)){
        expect(session.view.campaign!.relations[id]!.xp-r.xp).toBe(j.credits!.includes(id)?j.quality>=top?7:5:0);
    }
    const next=session.getExperienceView();
    expect(next.receipts).toHaveLength(2);
    expect(next.receipts[1]).toMatchObject({occurrence:1,jobId:'0-3',participants:['bluewhale','llama','qwen'],versionNames:{llama:['Llama 3']}});
    expect(next.receipts[1]!.facts).toContainEqual({certainty:'certain',reason:'contributed-reviewer',actorId:'llama',jobId:'0-3'});
    await session.importSave(await session.exportSave());
    expect(session.getExperienceView().receipts).toEqual(next.receipts);
    await session.importSave(converted);
    expect(session.getExperienceView().receipts).toEqual(prior.receipts);
});

it('T4 0175: all negotiated routes retain the original client, closed projects release the pin',()=>{
    const living=c.campaign!.living!;
    for(const base of c.commissions.filter(t=>t.proposals?.length)){
        const before=resolveClientPersona(living,{template:base.id,title:base.title});
        for(const option of base.proposals!){
            const child=c.commissions.find(t=>t.id===option.template)!;
            expect(resolveClientPersona(living,{template:child.id,title:child.title,originalTemplate:base.id}).id).toBe(before.id);
        }
    }
    const s=createInitialState(c,730008);
    s.campaign!.chapter=2;
    expect(trackingCandidates(getViewModel(s,c))).toContain('project:night-shift');
    s.campaign!.chapter=3;
    expect(trackingCandidates(getViewModel(s,c))).not.toContain('project:night-shift');
});
