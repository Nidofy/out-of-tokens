import {getViewModel,workObserver} from 'oot-core';
import type {Content,PlanKind,State} from 'oot-core';
import type {AnswerDraft,CityPublicView,ContractDraft,DemoBidDraft,ScoutDraft} from './experience-contract.js';
import {EXPERIENCE_CONTRACT} from './checkpoint-contract.js';
import {previewCity,projectCity} from './experience-projection.js';

// In-process runner adapter. Never give policies State, Content or save snapshots.
// Each observation is detached, exactly like the interactive public surface.
export function observeDecisions(state:State,content:Content,revision:number){
    return cityMethods(state,content,revision,getViewModel(state,content,'active'));
}
// Only the standard policies opt in to this smaller, transient public board.
export function createWorkDecisions(content:Content){
    const observe=workObserver(content);
    return (state:State,revision:number)=>cityMethods(state,content,revision,observe(state));
}
function cityMethods<T>(state:State,content:Content,revision:number,view:T){
    const identity={contract:EXPERIENCE_CONTRACT,contentVersion:content.version,lineageId:'simulation',revision} as const;
    let current:CityPublicView|null|undefined;
    return {
        view,
        get city(){
            if(current===undefined)current=projectCity(state,content,identity);
            return current;
        },
        preview:(kind:PlanKind,draft:ScoutDraft|DemoBidDraft|AnswerDraft|ContractDraft)=>
            previewCity(state,content,identity,kind,draft)
    };
}
