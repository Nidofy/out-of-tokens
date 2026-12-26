import type {Content,State} from '../model.js';
import type {TenderState} from './model.js';
import {definition} from './invariants.js';

// Archive actual demo contributors, never infer them from a later version,
// an assigned seat, current affection or a future unlock.
export function archivePartners(s:State,c:Content,t:TenderState){
    const d=t.demo!,p=s.campaign!;
    if(!c.campaign?.city?.rules?.life||!p.duos?.length||d.contributors.length!==2)return;
    const pair=c.campaign.living?.duos.find(b=>p.duos!.includes(b.id)&&
        b.actors.every(id=>d.contributors.includes(id)&&d.contributorVersions?.[id]));
    const proof=definition(c,t).proof.id;
    if(!pair||!d.evidenceIds.includes(proof))return;
    d.partners={id:pair.id,key:proof==='storyboard'?'duo-storyboard':'duo-retrieval',
        actors:pair.actors.map(actorId=>({actorId,version:d.contributorVersions![actorId]!}))};
}
export function contribution(t:TenderState,option:string,actors:readonly string[]){
    const pair=t.demo?.partners;
    if(!pair||option==='written'||t.defense!.duoReply||actors.length!==2||
        !pair.actors.every(a=>actors.includes(a.actorId)))return;
    const actorId=actors[1]!;
    return {actorId,version:pair.actors.find(a=>a.actorId===actorId)!.version,key:pair.key,round:t.defense!.round};
}