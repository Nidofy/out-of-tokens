import type {Content, State, Furniture} from 'oot-core';
import type {MigrationSnapshot} from './shared.js';

const previous = [
    {sourceEngine:'0.16.0',sourceSHA:'2f865162d9c7c657378afb3b7ce6739c87f127a2'},
    {sourceEngine:'0.16.4',sourceSHA:'3f9dd438aef11a2e8460ff457692a301e8172c32'}
].map(source=>({...source,sourceContent:'office-2',
    sourceContentHash:'6283241d09978cf0339d87eae3de32f6da34dcd95c61e3b05497010d3fcd8116',
    sourceRulesHash:'20aad5da350fdaa420786d8c4c9afc474294421712aecea8613212bc6943b067',
    protocol:1,mapping:2}));
const fullSources=[
    {sourceEngine:'0.17.1',sourceSHA:'7886b12255f4ebd5a2592a7a4562ee3449560fa8',
        sourceContent:'office-2-city-v5.1',sourceContentHash:'6cf6e02e6a4795d902f80c52e955e27e2c179ae9af77f46969a5f04f2e659807',
        sourceRulesHash:'3190f955db57148b324e0057f4c72912d87fd310d4527d61b2fcf52f98337c10'},
    {sourceEngine:'0.17.5',sourceSHA:'4676bf9abdf49d491d5d823d78b681dfa11be448',
        sourceContent:'m7-activation',sourceContentHash:'86afb0610940e8a875770a0b7b590ff0c82bc0e3deb82c1fd22b7ad2beadb430',
        sourceRulesHash:'7d27493771a127528fb5a08b3af4add2f33f4dd3b68cdf8083c84a332b9a283f'},
    {sourceEngine:'0.18.0',sourceSHA:'1887726b005af61dac513c8d0190e0145885d0b2',
        sourceContent:'m7-studio',sourceContentHash:'433bd94d1f7c682a717b5bd9e842053526dcd9beaaf178f07d3ab26fef3ab21e',
        sourceRulesHash:'8dabd6125f3d22a0e96ffa0f6a1badec79ebb57ff3463dc43690c6f6125748ca'},
    {sourceEngine:'0.18.5',sourceSHA:'e69cae1fcfa65eda5582765b081f955d65323aba',
        sourceContent:'m7-handover',sourceContentHash:'0380bf4589d6f630e9f17b3ec7cd92e22234440c1b1af4c47981ee7c73aea530',
        sourceRulesHash:'44d7a9f821bf7a10c908cf35607af32cfe9e47e173625f64bc08322bfc08062f'}
].map(source=>({...source,protocol:1,mapping:3}));
const nativeSources=[
    {sourceEngine:'0.19.0',sourceSHA:'80cde556e517b42be7b32193b9a152dc771582dc'},
    {sourceEngine:'0.19.1',sourceSHA:'1d919b65953204723a4a5f702e2af20a50be69d2'},
    {sourceEngine:'0.20.0',sourceSHA:'714076bb594403ab9cc59423026a47bd8dc91d52'},
    {sourceEngine:'0.20.1',sourceSHA:'39dbef58c7330eb5a5500a9c9efddaab6d845d51'}
].map(source=>({...source,protocol:1,mapping:4,sourceContent:'m7-seasons',
    sourceContentHash:'1ae8d9348115d68469ad3879d52a59af3f5b72bcb2213196424a7dcba77fb830',
    sourceRulesHash:'3bb3f3d5cf1962d4201478b662cbe6e721cb540688aca3e497a217e76e9332c9'}));
export const legacySources=[...previous,...fullSources,...nativeSources].map(source=>({...source,targetEngine:'0.21.0',targetContent:'m8-living-world'}));

export type LegacySource=typeof legacySources[number];
export type LegacyAsset=LegacySource & {path:string;hash:string;bytes:number};
export interface LegacyRequest {requestId:string;text:string;sourceTextHash:string;source:LegacySource}
export const migrationResets=['jobs','pending','fallback','schedule','rng','training','deployments','unfinishedProjects',
    'reservations','market','negotiations','loan','advances','electricity','energy','mood','incidents','history'] as const;
export interface MigrationV2 extends LegacySource {
    migrationVersion:2;sourceTextHash:string;sourceStateHash:string;sourceAbsoluteSlot:number;debtDue:56;
    cashCents:number;loanCents:number;advanceCents:number;liquidCents:number;electricityCents:number;netCents:number;
    bankrupt:boolean;quota:number;purchased:number;graceWeek:number|null;
    phase:boolean;qualified:boolean;legacyWin:boolean;majorDelivered:boolean;
    completedProjectIds:string[];chatLog:Record<string,number>;office:{items:Furniture[];nextId:number};
    resets:readonly string[];
    /** Verified by the pinned source worker. Never copied from an input snapshot. */
    fullState?:State;
    /** Exact pre-city state, retained as evidence only. Never drive new jobs
     * or bill a pre-city loan a second time from this sealed copy. */
    sourceArchive?:Pick<State,'seed'|'engineVersion'|'contentVersion'|'absoluteSlot'>;
    wardrobeProgress?:NonNullable<State['campaign']>['wardrobeProgress'];
    // Transport only. The versioned game session owns receipt interpretation.
    memory?:{worked:string[];learned:string[];receipts:unknown[];open:[string,[string,string[],string[]][]][]};
}
export interface LegacyResponse {
    requestId:string; snapshot:MigrationSnapshot & {v2:MigrationV2};snapshotHash:string;
}
export function identifyLegacy(text:string):LegacySource {
    const v=JSON.parse(text);
    const row=legacySources.find(r=>v?.schemaVersion===1&&v.engineVersion===r.sourceEngine&&v.contentVersion===r.sourceContent&&
        v.contentHash===r.sourceContentHash&&(!('rulesHash' in v)||v.rulesHash===r.sourceRulesHash));
    if(!row)throw Error('INCOMPATIBLE_SAVE');
    if(!Array.isArray(v.commands)||!v.stateHash||(row.mapping===2&&('baseSnapshot' in v||'migrationVersion' in v)))
        throw Error('MIGRATION_UNAVAILABLE');
    return {...row};
}
export function legacyPreview(text:string) {
    const v=JSON.parse(text),p=v?.snapshot?.campaign;
    return {legacyEconomy:true,chapter:Number.isSafeInteger(p?.chapter)?Number(p.chapter):null,
        completed:Array.isArray(p?.completed)?(p.completed as unknown[]).filter(Number.isSafeInteger):[],
        missing:['verifiedBalance','office','projects','clock','history']};
}
export async function digestBytes(data:ArrayBuffer){
    const digest=await globalThis.crypto.subtle.digest('SHA-256',data);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
export const digestText=(text:string)=>digestBytes(new TextEncoder().encode(text).buffer);

// Bundled as a data adapter inside each old engine. No runtime imports from today's engine.
export function progressOf(s:State,c:Content,source:LegacySource,sourceTextHash:string,sourceStateHash:string,liquid:number):MigrationV2 {
    const p=s.campaign!,office=p.office!,chapter=p.chapter,slot=s.absoluteSlot;
    const cents=(v:number)=>Math.round(v*100);
    const delivered=s.jobs.filter(j=>j.posted>=p.chapterStarted&&j.status==='delivered');
    const final=delivered.map(job=>({job,t:c.commissions.find(t=>t.id===job.template)!}));
    const advanceCents=s.jobs.filter(j=>['working','accepted','waiting','review'].includes(j.status))
        .reduce((n,j)=>n+cents(j.advance),0);
    const liquidCents=cents(liquid),electricityCents=cents(s.electricity);
    return {...source,migrationVersion:2,sourceTextHash,sourceStateHash,sourceAbsoluteSlot:slot,debtDue:56,
        cashCents:cents(s.cash),loanCents:cents(s.loan),advanceCents,liquidCents,electricityCents,
        netCents:liquidCents-electricityCents,bankrupt:s.bankrupt,quota:s.quota,purchased:s.purchased,
        graceWeek:s.loanGraceWeek===Math.floor(slot/28)?s.loanGraceWeek:null,
        phase:chapter===0&&s.jobs.some(j=>j.phase>0),
        qualified:final.some(({job,t})=>chapter===1&&t.delivery==='multi'&&job.phase>=2&&job.quality>=75||
            chapter===2&&t.delivery==='retainer'&&job.phase>=3&&job.quality>=80),
        legacyWin:p.finale!.bids.some(b=>b.won),
        majorDelivered:chapter===3&&final.some(({t})=>!t.offerOnly&&(t.phases??1)>=2&&
            (t.delivery==='multi'||t.delivery==='retainer')),
        completedProjectIds:Object.entries(p.projects!).filter(([,v])=>v.completed).map(([id])=>id),
        chatLog:{...p.chatLog},office:{items:office.items.map(({id,kind,slot})=>({id,kind,slot})),nextId:office.nextId},
        ...(source.mapping>=3?{resets:[],fullState:s}:{resets:[...migrationResets],sourceArchive:s})};
}
