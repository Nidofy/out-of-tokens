import {createInitialState,dispatchCommand,getViewModel,restEligible} from 'oot-core';
import type {Content,State,Command,Result} from 'oot-core';
import type {MigrationSnapshot} from 'oot-persistence/browser';
import type {ExperienceView,Fact} from './experience-contract.js';

type Memory=NonNullable<NonNullable<MigrationSnapshot['v2']>['memory']>;
const nodes=['accept','assign','advance','deliver','clarify','rest','bill'] as const;
type Node=typeof nodes[number];
export class ExperienceProjection {
    private worked=new Set<string>();
    private learned=new Set<Node>();
    private contributions=new Map<string,Map<string,{roles:Set<string>;names:Set<string>}>>();
    private receipts:ExperienceView['receipts']=[];
    constructor(memory?:Memory){
        if(!memory)return;
        for(const id of memory.worked??[])this.worked.add(id);
        this.receipts=structuredClone(memory.receipts) as ExperienceView['receipts'];
        for(const receipt of this.receipts){
            if(!Number.isSafeInteger(receipt.occurrence)||typeof receipt.jobId!=='string'||
                !Array.isArray(receipt.participants)||!Array.isArray(receipt.facts))throw Error('MIGRATION_UNAVAILABLE');
        }
        for(const node of nodes)if(memory.learned.includes(node))this.learned.add(node);
        for(const [key,list] of memory.open){
            this.contributions.set(key,new Map(list.map(([id,roles,names])=>[id,{roles:new Set(roles),names:new Set(names)}])));
        }
    }
    capture():Memory{
        return {worked:[...this.worked],learned:[...this.learned],receipts:structuredClone(this.receipts),
            open:[...this.contributions].map(([key,list])=>[key,[...list].map(([id,r])=>[id,[...r.roles],[...r.names]])])};
    }
    observe(before:State,result:Result,command:Command,content:Content) {
        if(result.error)return;
        if(result.events.some(e=>e.type==='Restarted')){this.worked.clear();this.learned.clear();this.contributions.clear();this.receipts=[];return;}
        // Frozen source engines predate the weekly roster. Include productive
        // actions with no resource bill, as well as research and city attendance.
        if(Math.floor(before.absoluteSlot/28)!==Math.floor(result.state.absoluteSlot/28))this.worked.clear();
        else {
            if(command.type==='clarify'||(command.type==='respond'&&command.method!=='vendor')){
                if(command.character)this.worked.add(command.character);
            }
            if(command.type==='campaign'&&['study','train','align','expedition','develop'].includes(command.action))
                this.worked.add(command.id);
            for(const [id,lock] of Object.entries(result.state.campaign?.city?.attendance??{}))
                if(lock.until>before.absoluteSlot&&lock.until!==before.campaign?.city?.attendance?.[id]?.until)
                    this.worked.add(id);
        }
        if(['accept','assign','advance','deliver','clarify'].includes(command.type))this.learned.add(command.type as Node);
        const resources=result.state.resources.slice(before.resources.length);
        for(const resource of resources) {
            if(resource.automatic)continue;
            const job=before.jobs.find(j=>j.id===resource.job);if(!job)continue;
            const key=`${job.id}:${job.phase}`,actors=this.contributions.get(key)??new Map<string,{roles:Set<string>;names:Set<string>}>();
            const who=actors.get(resource.character)??{roles:new Set<string>(),names:new Set<string>()};
            const version=before.actors.find(a=>a.id===resource.character)?.version;
            const label=content.versions.find(v=>v.id===version)?.name;
            if(label)who.names.add(label);
            const role=resource.role??job.team.find(m=>m.character===resource.character)?.role;
            if(role)who.roles.add(role);actors.set(resource.character,who);this.contributions.set(key,actors);
        }
        if(result.state.absoluteSlot>before.absoluteSlot){
            const worked=new Set([...resources.filter(r=>!r.automatic).map(r=>r.character),...before.overtime]);
            if(before.actors.some(a=>restEligible(before,a,worked)))this.learned.add('rest');
        }
        const ledger=result.state.ledger.slice(before.ledger.length);
        if(ledger.some(l=>['weekly','loan-interest','inherited-debt'].includes(l.reason)))this.learned.add('bill');
        if(command.type==='deliver'||command.type==='rework') {
            const job=before.jobs.find(j=>j.id===command.job)!;
            const after=result.state.jobs.find(j=>j.id===job.id)!;
            const actors=this.contributions.get(`${job.id}:${job.phase}`)??new Map<string,{roles:Set<string>;names:Set<string>}>();
            const reason=command.type==='rework'?'delivery-rework':after.phase>job.phase?'delivery-passed':'delivery-failed';
            const facts:Fact[]=[{certainty:'certain',reason,jobId:job.id}];
            for(const [actorId,{roles}] of actors)for(const role of roles)facts.push({certainty:'certain',reason:`contributed-${role}`,actorId,jobId:job.id});
            const cash=ledger.filter(l=>l.reason===`delivery:${job.id}`||l.reason===`breach:${job.id}`).reduce((n,l)=>n+l.amount,0);
            if(command.type==='deliver')facts.push({certainty:'certain',reason:'delivery-cash',amount:cash,unit:'cash',jobId:job.id});
            // The next phase clears quality; rework clears penalties. Preserve the public
            // pre-command assessment instead of recomputing rules from the resulting job.
            const {quality,passQuality,qualityLines,qualityBreakdown}=getViewModel(before,content).jobs.find(j=>j.id===job.id)!;
            const assessment={quality,passQuality,qualityLines,qualityBreakdown};
            const versionNames=Object.fromEntries([...actors].map(([id,r])=>[id,[...r.names]]));
            this.receipts.push({versionNames,jobId:job.id,phase:job.phase,occurrence:this.receipts.length,participants:[...actors.keys()].sort(),facts,assessment});
            if(command.type==='deliver')this.contributions.delete(`${job.id}:${job.phase}`);
        }
    }
    view(state:State):Pick<ExperienceView,'learning'|'goal'|'receipts'> {
        const review=state.jobs.find(j=>j.status==='review'),working=state.jobs.find(j=>j.status==='working'||j.status==='waiting'),accepted=state.jobs.find(j=>j.status==='accepted');
        const ended=!!state.campaign?.finale?.ending&&!state.campaign.finale.endless;
        const reason=state.bankrupt?'restart-workshop':ended?'view-ending':state.pending?'resolve-pending-choice':review?'review-delivery':working?'advance-period':accepted?'assign-team':'choose-commission';
        const jobId=state.bankrupt||ended?undefined:state.pending?state.pending.job:(review??working??accepted)?.id;
        return {learning:nodes.map(node=>({node,observed:this.learned.has(node)})),goal:{certainty:'certain',reason,...(jobId?{jobId}:{})},receipts:structuredClone(this.receipts)};
    }
}
export function rebuildExperience(content:Content,seed:number,commands:readonly unknown[],initialState?:State,memory?:Memory) {
    const projection=new ExperienceProjection(memory);let state=initialState?structuredClone(initialState):createInitialState(content,seed);
    for(const command of commands){const result=dispatchCommand(state,command,content);if(result.error)throw Error('EXPERIENCE_REPLAY:'+result.error);projection.observe(state,result,command as Command,content);state=result.state;}
    return projection;
}
