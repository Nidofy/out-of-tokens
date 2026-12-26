import type {Content,DomainEvent,State} from '../model.js';
import type {AssetId,CityState,TenderState} from './model.js';
import {record,requireCity as check} from './invariants.js';

export function familyFor(c:Content,t:TenderState){
    if(t.kind==='public')return c.campaign?.city?.rules?.life?.families.find(f=>f.templates.includes(t.templateId));
}
function available(city:CityState,c:Content,t:TenderState,id:string){
    const f=familyFor(c,t);
    check(f&&id===f.id,'ASSET_MISMATCH');
    const a=city.assets[f.id];
    check(a&&a.templateFamily===f.id&&a.remaining>0,'ASSET_EMPTY');
    return a;
}

// The same fixed-point target is used by starting, previewing and simulating a demo.
export function prepareDemo(s:State,c:Content,t:TenderState,wp:number,id?:string){
    if(id===undefined)return {targetWP:wp*100};
    const life=c.campaign?.city?.rules?.life;
    check(life,'CITY_LOCKED');
    available(s.campaign!.city!,c,t,id);
    const saving=Math.min(wp-1,Math.floor(wp*life.preparationPermille/1000));
    check(saving>0,'ASSET_NO_SAVING');
    return {targetWP:(wp-saving)*100,assetId:id,savedWP:saving*100};
}
export function scopeAsset(s:State,c:Content,t:TenderState){
    const f=familyFor(c,t);
    check(f,'ASSET_MISMATCH');
    check(!t.demo?.assetId,'ASSET_ALREADY_USED');
    available(s.campaign!.city!,c,t,f.id);
    return f.id;
}
export function consumeAsset(s:State,c:Content,t:TenderState,id:string,events:DomainEvent[]){
    const a=available(s.campaign!.city!,c,t,id);
    a.remaining--;
    record(s,events,'AssetUsed',t);
}

// Snapshot eligibility at completion. Research bought after a demo cannot
// improve its historical proof. No charge or entitlement is granted yet.
export function qualifyAsset(s:State,c:Content,t:TenderState){
    const f=familyFor(c,t),d=t.demo;
    if(!f||!d||!s.campaign?.software.includes(f.software)||!d.contributors.length||
        !d.evidenceIds.includes(f.proof)||!d.evidenceIds.includes('poc:'+t.id))return;
    const job=c.commissions.find(j=>j.id===t.templateId)!;
    if(d.quality>=job.qualityLines![0])d.qualifiedAssetId=f.id;
}
export function grantAsset(s:State,c:Content,t:TenderState,events:DomainEvent[]){
    const life=c.campaign?.city?.rules?.life,f=familyFor(c,t);
    if(!life||!f||!t.submitted||t.demo?.qualifiedAssetId!==f.id||
        !(t.status==='lost'||t.status==='fulfilled'))return;
    const id:AssetId=f.id,source='poc:'+t.id,city=s.campaign!.city!;
    if(!t.submitted.evidenceIds.includes(source)||!t.submitted.evidenceIds.includes(f.proof))return;
    const a=city.assets[id]??={templateFamily:id,evidenceIds:[],remaining:0};
    if(a.evidenceIds.includes(source))return;
    a.evidenceIds.push(source);
    a.remaining=Math.max(a.remaining,life.uses);
    t.earnedAssetId=id;
    record(s,events,'AssetGranted',t);
}
