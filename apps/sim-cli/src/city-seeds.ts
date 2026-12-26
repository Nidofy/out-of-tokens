import {readFileSync,existsSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual,parseArgs} from 'node:util';

export const evidenceRoot=fileURLToPath(new URL('../../../harness/m6/',import.meta.url));
const registry='seed-registry.json';
const protocol='08358961d8f0d52d36787d1434b80b3aada4fa47';
const legacy='3f9dd438aef11a2e8460ff457692a301e8172c32';
export const intervals=[
    ['legacy',7001,8000,legacy],
    ['train',260001,260300,protocol],
    ['validation',261001,261200,protocol],
    ['formal',270001,271000,protocol],
    ['replication',280001,281100,'ce59abf12792d9e86058a7fb3d675e8fc23425be'],
] as const;
type Purpose=typeof intervals[number][0];
export type Use=Exclude<Purpose,'legacy'>;
export type LockedUse=Extract<Use,'formal'|'replication'>;
export const oneShot=(purpose:Purpose):purpose is LockedUse=>purpose==='formal'||purpose==='replication';
export interface Opening {candidate:string;record:string}
interface Queue {purpose:Purpose;first:number;last:number;source:string;status:'sealed'|'open'|'closed';firstOpen:Opening|null}
interface Registry {format:1;queues:Queue[]}
function requireSeed(test:unknown,message='INVALID_SEED_REGISTRY'):asserts test{
    if(!test)throw Error(message);
}
const keys=(row:object,names:string)=>isDeepStrictEqual(Object.keys(row).sort(),names.split(' ').sort());

export function validateRegistry(value:unknown):Registry {
    const data=value as Registry;
    requireSeed(data?.format===1&&Array.isArray(data.queues)&&keys(data,'format queues')&&data.queues.length===intervals.length);
    const used=new Set<string>();
    for(const [i,q] of data.queues.entries()){
        const [purpose,first,last,source]=intervals[i]!;
        requireSeed(q&&keys(q,'purpose first last source status firstOpen')&&q.purpose===purpose&&q.source===source);
        requireSeed(Number.isSafeInteger(q.first)&&Number.isSafeInteger(q.last)&&q.first<=q.last&&
            (i===0||q.first>data.queues[i-1]!.last),'SEED_OVERLAP');
        requireSeed(first===q.first&&last===q.last,'SEED_BOUNDS');
        if(q.status==='sealed'){requireSeed(i>0&&q.firstOpen===null);continue}
        const opening=q.firstOpen;
        requireSeed(opening&&keys(opening,'candidate record')&&typeof opening.record==='string'&&
            typeof opening.candidate==='string'&&/^[\da-f]{40}$/.test(opening.candidate)&&!used.has(opening.record));
        used.add(opening.record);
        if(purpose==='legacy')requireSeed(q.status==='closed'&&opening.candidate===legacy&&
            opening.record==='harness/m07/phase2-7001-8000/journal.jsonl');
        else{
            requireSeed(q.status===(oneShot(purpose)?'closed':'open')&&opening.record==='harness/m6/openings/'+purpose+'.json');
            if(oneShot(purpose))requireSeed(data.queues[1]!.status==='open','UNTRAINED_CANDIDATE');
            if(purpose==='replication')requireSeed(data.queues[2]!.status==='open'&&
                data.queues[3]!.status==='closed','FIRST_MATRIX_REQUIRED');
        }
    }
    return data;
}
const read=(path:string):unknown=>JSON.parse(readFileSync(path,'utf8'));
const claim=(root:string,purpose:Use)=>join(root,'openings',purpose+'.json');
export function verifyRegistry(root=evidenceRoot){
    const data=validateRegistry(read(join(root,registry)));
    for(const q of data.queues){
        if(q.purpose==='legacy')continue;
        const path=claim(root,q.purpose);
        if(!q.firstOpen){requireSeed(!existsSync(path),'UNRECORDED_OPENING');continue}
        requireSeed(existsSync(path)&&isDeepStrictEqual(read(path),q),'OPENING_MISMATCH');
    }
    return data;
}
export function rejectReserved(seed:number){
    requireSeed(!intervals.some(([,a,b])=>seed>=a&&seed<=b),'RESERVED_SEED');
}
export function classifyRange(input:string,data:Registry){
    const m=/^([1-9]\d*)\.\.([1-9]\d*)$/.exec(input);
    requireSeed(m,'INVALID_SEED_RANGE');
    const first=Number(m[1]),last=Number(m[2]);
    const row=data.queues.find(q=>first<=last&&q.first<=first&&last<=q.last);
    requireSeed(row&&row.purpose!=='legacy','RESERVED_OR_UNKNOWN_RANGE');
    requireSeed(row.status!=='closed','SEEDS_CONSUMED');
    if(oneShot(row.purpose))requireSeed(first===row.first&&last===row.last,'PARTIAL_FORMAL');
    return {first,last,use:row.purpose};
}
export const scenarioNames=['natural','chapter2','chapter3','chapter4','stress','matrix'] as const;
export type Scenario=typeof scenarioNames[number];
export function parseBatch(args:string[],data:Registry){
    const {values:v,tokens}=parseArgs({args,tokens:true,options:{
        profile:{type:'string'},scenario:{type:'string'},seeds:{type:'string'},days:{type:'string'},
        policies:{type:'string'},out:{type:'string'},workers:{type:'string'}
    }});
    const names=tokens.flatMap(t=>t.kind==='option'?[t.name]:[]);
    requireSeed(new Set(names).size===names.length,'DUPLICATE_OPTION');
    requireSeed(v.profile==='full'&&v.policies==='all'&&v.out?.trim(),'CITY_BATCH_PARAMETERS');
    const scenario=scenarioNames.find(k=>k===v.scenario);
    requireSeed(scenario&&v.days===(scenario==='stress'?'120':'60'),'CITY_SCENARIO');
    const range=classifyRange(v.seeds??'',data);
    const workers=v.workers??'1';
    requireSeed(/^(?:[1-9]|[12]\d|3[0-2])$/.test(workers),'INVALID_WORKERS');
    if(oneShot(range.use))requireSeed(scenario==='matrix'&&v.workers===undefined,'FORMAL_PLAN_REQUIRED');
    return {...range,scenario,workers:Number(workers),out:v.out!};
}
export type BatchRequest=ReturnType<typeof parseBatch>;

// A durable, exclusive claim is written before any simulation. A crash between
// writes fails closed. Reopening a training set preserves its first record.
export function markOpening(use:Use,candidate:string,root=evidenceRoot){
    const data=verifyRegistry(root),q=data.queues.find(v=>v.purpose===use)!;
    requireSeed(q.status!=='closed','SEEDS_CONSUMED');
    if(q.firstOpen)return;
    const dest=claim(root,use);
    q.firstOpen={candidate,record:'harness/m6/openings/'+use+'.json'};
    q.status=oneShot(use)?'closed':'open';
    validateRegistry(data);
    mkdirSync(dirname(dest),{recursive:true});
    const put=(name:string,value:unknown)=>writeFileSync(name,JSON.stringify(value,null,2)+'\n',{flag:'wx',flush:true});
    put(dest,q);
    const path=join(root,registry),tmp=path+'.new';
    put(tmp,data);renameSync(tmp,path);
    verifyRegistry(root);
}
