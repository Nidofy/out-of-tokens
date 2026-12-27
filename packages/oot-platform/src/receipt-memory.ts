import {createInitialState,replayJournal,beginReceipt,type ReceiptStep} from 'oot-core';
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
    observe(before:State,result:Result,command:Command,content:Content){
        if(!result.error)this.record(beginReceipt(before,command,content)(result.state));
    }
    record(step:ReceiptStep){
        if(step.reset){this.worked.clear();this.learned.clear();this.contributions.clear();this.receipts=[];return;}
        if(step.newWeek)this.worked.clear();
        for(const id of step.worked)this.worked.add(id);
        if(['accept','assign','advance','deliver','clarify'].includes(step.type))this.learned.add(step.type as Node);
        for(const {key,actor,role,version} of step.credits){
            const actors=this.contributions.get(key)??new Map<string,{roles:Set<string>;names:Set<string>}>();
            const who=actors.get(actor)??{roles:new Set<string>(),names:new Set<string>()};
            if(version)who.names.add(version);
            if(role)who.roles.add(role);
            actors.set(actor,who);
            this.contributions.set(key,actors);
        }
        if(step.rested)this.learned.add('rest');
        if(step.billed)this.learned.add('bill');
        const job=step.delivery;
        if(job){
            const {assessment,cash}=job;
            const actors=this.contributions.get(`${job.id}:${job.phase}`)??new Map<string,{roles:Set<string>;names:Set<string>}>();
            const reason=step.type==='rework'?'delivery-rework':job.advanced?'delivery-passed':'delivery-failed';
            const facts:Fact[]=[{certainty:'certain',reason,jobId:job.id}];
            for(const [actorId,{roles}] of actors)for(const role of roles)facts.push({certainty:'certain',reason:`contributed-${role}`,actorId,jobId:job.id});
            if(step.type==='deliver')facts.push({certainty:'certain',reason:'delivery-cash',amount:cash,unit:'cash',jobId:job.id});
            const versionNames=Object.fromEntries([...actors].map(([id,r])=>[id,[...r.names]]));
            this.receipts.push({versionNames,jobId:job.id,phase:job.phase,occurrence:this.receipts.length,participants:[...actors.keys()].sort(),facts,assessment});
            if(step.type==='deliver')this.contributions.delete(`${job.id}:${job.phase}`);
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
    const {journal}=replayJournal(initialState??createInitialState(content,seed),commands,content);
    const projection=new ExperienceProjection(memory);
    for(const entry of journal)projection.record(entry);
    return projection;
}
