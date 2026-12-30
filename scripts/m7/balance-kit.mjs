// M7-only deterministic comparison harness. Every fork starts at a real public
// command boundary. Register seed ranges here, before any simulation is run.
import {qualifyingRun} from './graduate.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,replayCommands,engineVersion} from '../../packages/oot-core/dist/index.js';
import {convertLegacyNode,hash} from '../../packages/oot-persistence/dist/index.js';

export const root='harness/m7/0210/';
export const c=loadCityCandidate();
export const args=process.argv.slice(2);
export const quick=args.includes('--quick'),write=args.includes('--write');
export const trainOnly=args.includes('--train'),before=args.includes('--before');
export const lane=before?'before':'after';
export const splits=quick||trainOnly?['train']:['train','validation'];
const registry=JSON.parse(readFileSync('harness/m7/seed-registry.json')).queues;
export function validate(seed,split){
    assert.ok(Number.isSafeInteger(seed)&&registry.some(r=>['train','validation','fixtures'].includes(r.purpose)&&
        (!split||r.purpose===split)&&seed>=r.first&&seed<=r.last),'M7_RANGE '+seed);
    return seed;
}
export const seeds=(split,offset,count)=>Array.from({length:quick?Math.min(count,3):count},(_,i)=>
    validate((split==='train'?710000:720000)+offset+i,split));
export const fresh=seed=>createInitialState(c,validate(seed));
export function step(s,cmd){
    const r=dispatchCommand(s,cmd,c);
    if(r.error)throw Error(JSON.stringify({seed:s.seed,at:s.absoluteSlot,cmd,error:r.error}));
    return r.state;
}
export const run=(s,commands)=>replayCommands(s,commands,c);
export const qualify=seed=>qualifyingRun(c,fresh(seed));
export function graduation(split='train'){
    const dir=split==='train'?'origins':'validation';
    const {seed}=JSON.parse(readFileSync('harness/m7/0190/'+dir+'/commands.json'));
    validate(seed,split);
    const {prefix,state}=qualify(seed);
    assert.ok(state.campaign.finale.ending);
    return {state,prefix,inSlot:0};
}
let fixtures;
function original(name){
    fixtures??=new Map(JSON.parse(gunzipSync(readFileSync(root+'native-sources.json.gz'))));
    return fixtures.get('0.19.1/'+name);
}
export function sample(name){
    const {seed,commands}=JSON.parse(original(name));
    return {state:run(fresh(seed),commands),prefix:commands,inSlot:0};
}
// A fresh M8 rotation need not open with this card. Import the original
// save when comparing the exact, already-issued contract and its alternatives.
export async function classicSample(name){
    const raw=original(name);
    const {commands}=JSON.parse(raw);
    const {state,converted}=await convertLegacyNode(c,raw);
    return {state,converted,prefix:commands,inSlot:0};
}
export function by(rows,key){
    const m=Object.create(null);
    for(const row of rows)(m[key(row)]??=[]).push(row);
    return m;
}
export const round=n=>Math.round(n*1e4)/1e4;
export const sum=(rows,f)=>rows.reduce((n,r)=>n+f(r),0);
export const mean=(rows,f)=>rows.length?round(sum(rows,f)/rows.length):null;
export const tally=(rows,f)=>sum(rows,r=>Number(!!f(r)));
export function mapGroups(rows,key,summary){
    return Object.fromEntries(Object.entries(by(rows,key)).map(([k,v])=>[k,summary(v)]));
}
export function report(name,summary,data){
    const scratch=quick||trainOnly||args.includes('--scratch');
    const folder=root+(scratch?'.scratch/':'balance/');
    const file=folder+name;
    const rows=JSON.parse(JSON.stringify(data));
    const meta=JSON.parse(JSON.stringify({engineVersion,contentHash:hash(c),rowsHash:hash(rows),...summary}));
    const path=file+'.json',detail=file+'.json.gz';
    if(write||scratch){
        mkdirSync(folder,{recursive:true});
        writeFileSync(path,JSON.stringify(meta,null,2)+'\n');
        writeFileSync(detail,gzipSync(JSON.stringify(rows),{level:9}));
    }else{
        assert.deepEqual(meta,JSON.parse(readFileSync(path)));
        assert.deepEqual(rows,JSON.parse(gunzipSync(readFileSync(detail))));
    }
    console.log(path,hash(rows));
    return meta;
}
