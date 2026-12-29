import type {State,Content} from './model.js';
import {gridFor,isLiquid} from './studio.js';
import {officeSlots,stationDetail} from './office.js';
import {activeDemos} from './city/model.js';
import {scheduleWork} from './city/scheduler.js';
import {forecastDraft} from './city/clone.js';

export interface SpatialEffect {
    readonly kind:'pair'|'whitenoise'|'thermal';
    readonly sourceSlot:string;
    readonly partnerId?:string;
    readonly metric:'efficiency'|'electricity';
    readonly multiplier:number;
}
export interface SpatialSynergyPreview {
    readonly actorId:string;
    readonly targetSlot:string;
    readonly legal:boolean;
    readonly error?:string;
    /** Only a funded shift can activate pair. An idle pin shows conditional desk effects. */
    readonly active:boolean;
    readonly effects:readonly SpatialEffect[];
    readonly efficiency:number;
    readonly stress:number;
    readonly electricityMultiplier:number;
}
type Frame=ReturnType<typeof scheduleWork>;

function project(s:State,c:Content,actorId:string,targetSlot:string,frame?:Frame):SpatialSynergyPreview{
    const p=s.campaign!,o=p.office!,r=o.reservations[actorId]!;
    const charge=frame?.spent.find(x=>x.character===actorId&&!x.automatic&&x.job===r.job);
    const current=frame?.stations?.get(actorId);
    const active=!!(charge&&current);
    const station=active?current:stationDetail(s,c,actorId,r.job,'worker',new Set());
    const effects:SpatialEffect[]=[];
    if(active&&station.pair){
        const item=o.reservations[station.pair]!.item;
        effects.push({kind:'pair',partnerId:station.pair,sourceSlot:o.items.find(i=>i.id===item)!.slot!,
            metric:'efficiency',multiplier:1+station.pairBonus});
    }
    if(station.noiseBonus&&station.source)
        effects.push({kind:'whitenoise',sourceSlot:station.source,metric:'efficiency',multiplier:1+station.noiseBonus});
    // A dormant cloud-only model cannot claim a local electricity saving.
    // If a shift is unfunded, use the actual deployment on its job or demo.
    const supportsLocal=()=>{
        const version=s.actors.find(a=>a.id===actorId)!.version;
        return c.versions.find(v=>v.id===version)?.modes.includes('local');
    };
    const assignedLocal=()=>{
        const team=s.jobs.find(j=>j.id===r.job)?.team??
            activeDemos(s).find(t=>t.demo.id===r.job)?.demo.team;
        return team?.some(m=>m.character===actorId&&m.mode==='local');
    };
    const local=charge?charge.mode==='local':r.job?assignedLocal():supportsLocal();
    const saving=local?gridFor(o.items).saving:0;
    if(saving){
        const rack=o.items.find(i=>i.slot?.startsWith('server-')&&isLiquid(i.kind)&&gridFor([i]).saving===saving)!;
        effects.push({kind:'thermal',sourceSlot:rack.slot!,metric:'electricity',multiplier:1-saving});
    }
    return {actorId,targetSlot,legal:true,active,effects,efficiency:station.efficiency,
        stress:station.stress,electricityMultiplier:local?station.electricity:1};
}

/** Move a single reservation in a private draft, preserving the production queue and resource order. */
export function previewSpatialSynergy(s:State,c:Content,actorId:string,targetSlot:string):SpatialSynergyPreview {
    const p=s.campaign,o=p?.office;
    const blocked=(error:string):SpatialSynergyPreview=>({actorId,targetSlot,legal:false,error,active:false,
        effects:[],efficiency:0,stress:0,electricityMultiplier:1});
    if(!p?.studio||!o||!c.campaign?.office)return blocked('NO_OFFICE');
    if(!s.actors.some(a=>a.id===actorId))return blocked('UNKNOWN_ACTOR');
    if(!officeSlots(p.chapter).includes(targetSlot)||!targetSlot.startsWith('work-'))return blocked('INVALID_OFFICE_SLOT');
    const item=o.items.find(i=>i.slot===targetSlot);
    if(!item)return blocked('NO_WORKSTATION');
    if(Object.entries(o.reservations).some(([id,r])=>id!==actorId&&r.item===item.id))return blocked('SLOT_OCCUPIED');
    const current=o.reservations[actorId];
    if(current&&(current.zone!=='work'||current.until!==undefined))return blocked('ACTOR_BUSY');
    const draft=forecastDraft(s);
    draft.campaign!.office!.reservations[actorId]={item:item.id,seat:0,job:current?.job??'',zone:'work'};
    return project(draft,c,actorId,targetSlot,current?scheduleWork(draft,c):undefined);
}

export function currentSynergies(s:State,c:Content,frame?:Frame){
    if(!frame?.stations||!s.campaign?.studio)return [];
    const o=s.campaign.office!;
    return Object.entries(o.reservations).flatMap(([id,r])=>{
        const slot=o.items.find(i=>i.id===r.item)?.slot;
        return r.zone==='work'&&slot&&frame.stations!.has(id)?[project(s,c,id,slot,frame)]:[];
    });
}
