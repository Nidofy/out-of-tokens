import {expect,test} from 'vitest';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {classifyRange,evidenceRoot,markOpening,parseBatch,rejectReserved,validateRegistry,verifyRegistry} from './src/city-seeds.js';

const temp=()=>mkdtempSync(join(tmpdir(),'oot-seeds-'));
function sandbox(){
    const data=structuredClone(verifyRegistry());
    // Only a disposable registry exercises first-open logic. No game is run.
    for(const q of data.queues.slice(1)){q.status='sealed';q.firstOpen=null}
    const root=temp(),file=join(root,'seed-registry.json');
    writeFileSync(file,JSON.stringify(data));
    return {data,root,file};
}
const request=(range:string,name='chapter2',days='60')=>
    ['--profile','full','--scenario',name,'--seeds',range,'--days',days,'--policies','all','--out','temporary'];
const sha='b'.repeat(40);

test('B01 · the checked in reservation table and the former formal journal are disjoint',()=>{
    const actual=verifyRegistry();
    expect(JSON.parse(readFileSync(join(evidenceRoot,'seed-registry.json'),'utf8'))).toEqual(actual);
    expect(actual.queues.map(q=>[q.purpose,q.first,q.last])).toEqual([
        ['legacy',7001,8000],['train',260001,260300],['validation',261001,261200],['formal',270001,271000],
        ['replication',280001,281100]
    ]);
    for(const v of [7001,8000,260001,261200,270001,271000,280001,280500,281100])expect(()=>rejectReserved(v)).toThrow('RESERVED_SEED');
    for(const v of [0,7000,8001,268800,271001,280000,281101])expect(()=>rejectReserved(v)).not.toThrow();
});
test('B01 · the CLI rejects holes, cross-queue or malformed ranges, missing fields and ambiguous options',()=>{
    const {data}=sandbox();
    for(const range of ['1..2','7001..8000','7001..260299','260001..261001','260300..260001','260000..260001',
        '261200..261201','268800..268800','270001..270001','270000..271000','0260001..260300','260001..26e4','1']){
        expect(()=>classifyRange(range,data),range).toThrow();
    }
    expect(parseBatch(request('260001..260300'),data)).toMatchObject({use:'train',first:260001,last:260300});
    expect(parseBatch(request('261001..261200','stress','120'),data).use).toBe('validation');
    expect(parseBatch(request('270001..271000','matrix'),data).use).toBe('formal');
    const args=request('260001..260300');
    for(const a of [[...args,'--days','60'],[...args,'--workers','0'],[...args,'ignored'],args.slice(2),
        request('270001..271000'),request('261001..261200','stress'),request('260001..260300','natural','120')]){
        expect(()=>parseBatch(a,data)).toThrow();
    }
});
test('B01 · overlapping, extended, moved, reordered, extra or reset segments are refused',()=>{
    for(const change of [{first:8000},{last:261200},{source:sha},{purpose:'formal'},{status:'open'},{extra:1}]){
        const {data}=sandbox();
        Object.assign(data.queues[1]!,change);
        expect(()=>validateRegistry(data)).toThrow();
    }
    const {data}=sandbox();
    data.queues.push(data.queues[1]!);expect(()=>validateRegistry(data)).toThrow();
    data.queues.pop();data.queues.reverse();expect(()=>validateRegistry(data)).toThrow();
});
test('B01 · a failed claim cannot authorize another opening, training retains its first record',()=>{
    const {data,root,file}=sandbox();
    expect(()=>markOpening('formal',sha,root)).toThrow('UNTRAINED_CANDIDATE');
    markOpening('train',sha,root);
    markOpening('train','c'.repeat(40),root);
    expect(verifyRegistry(root).queues[1]!.firstOpen?.candidate).toBe(sha);
    markOpening('formal',sha,root);
    expect(()=>classifyRange('270001..271000',verifyRegistry(root))).toThrow('SEEDS_CONSUMED');
    expect(()=>markOpening('formal',sha,root)).toThrow('SEEDS_CONSUMED');
    writeFileSync(file,JSON.stringify(data));
    expect(()=>verifyRegistry(root)).toThrow('UNRECORDED_OPENING');
    expect(()=>markOpening('formal',sha,root)).toThrow('UNRECORDED_OPENING');
});
function runIsolated(args:string[]){
    const bin=fileURLToPath(new URL('./dist/city.js',import.meta.url));
    return spawnSync(process.execPath,[bin,...args],{cwd:temp(),input:'',encoding:'utf8',timeout:10000});
}
test('B01 · the registry is readable even from a different directory',()=>{
    expect(runIsolated(['seeds']).status).toBe(0);
});
test.each(['270001','280001','281100'])('B01 · standalone city CLI rejects reserved seed %s away from the repository',seed=>{
    const rejected=runIsolated(['play','--profile','full','--seed',seed]);
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain('RESERVED_SEED');
});

test('B01 · replication is a separate one-shot full matrix after both development cohorts and the first matrix',()=>{
    const {data,root,file}=sandbox(),range='280001..281100',args=request(range,'matrix');
    for(const invalid of ['280000..281100','280001..281101','280002..281100','281100..281100','270001..281100'])
        expect(()=>classifyRange(invalid,data)).toThrow();
    expect(()=>parseBatch(request(range),data)).toThrow('FORMAL_PLAN_REQUIRED');
    expect(()=>parseBatch([...args,'--workers','10'],data)).toThrow('FORMAL_PLAN_REQUIRED');
    markOpening('train',sha,root);
    expect(()=>markOpening('replication',sha,root)).toThrow('FIRST_MATRIX_REQUIRED');
    markOpening('formal',sha,root);
    expect(()=>markOpening('replication',sha,root)).toThrow('FIRST_MATRIX_REQUIRED');
    markOpening('validation',sha,root);
    const before=verifyRegistry(root);
    expect(parseBatch(args,before).use).toBe('replication');
    markOpening('replication','c'.repeat(40),root);
    const after=verifyRegistry(root);
    expect(after.queues.slice(0,4)).toEqual(before.queues.slice(0,4));
    expect(after.queues[4]!.status).toBe('closed');
    expect(()=>parseBatch(args,after)).toThrow('SEEDS_CONSUMED');
    expect(()=>markOpening('replication',sha,root)).toThrow('SEEDS_CONSUMED');
    writeFileSync(file,JSON.stringify(before));
    expect(()=>verifyRegistry(root)).toThrow('UNRECORDED_OPENING');
});
