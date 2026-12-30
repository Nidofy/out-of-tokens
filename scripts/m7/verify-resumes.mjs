// Transfer primary 0.21.0 saves at chapter, project, incident and graduation
// boundaries. The fixtures supply only commands and hashes. The exchange uses
// freshly encoded text rather than replaying an externally supplied state.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,hashRules,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {root,c,sum} from './balance-kit.mjs';
import {initialize,resume} from './resume-probe.mjs';

const sets=['flagship-careers','boundaries'];
function fixtures(){
    const rows=[];
    for(const source of sets){
        const file=root+source+'.json',archive=JSON.parse(readFileSync(file));
        const raw=JSON.parse(gunzipSync(readFileSync(file+'.gz')));
        assert.deepEqual([archive.engineVersion,archive.contentHash,archive.rowsHash],[engineVersion,hash(c),hash(raw)]);
        for(const r of raw){
            const {name,seed,commands,commandHash}=r;
            assert.equal(hash(commands),commandHash);
            const marks=r.marks??['invitation','partial','crossed','report','final']
                .filter(k=>r[k]).map(label=>({...r[label],label}));
            const points=marks.map(({label,index,digest})=>({label,index,digest}));
            assert.equal(points.at(-1).index,commands.length);
            rows.push({source,name,seed,commands,commandHash,points});
        }
    }
    return rows;
}
const file=root+'resumes.json';
export function verifyResumes(){
    const data=JSON.parse(readFileSync(file)),rows=fixtures();
    const {hosts,records}=data;
    assert.deepEqual([data.engineVersion,data.content,data.rules],[engineVersion,hash(c),hashRules(c)]);
    assert.equal(records.length,32);
    assert.deepEqual(records.map(({points,...row})=>({...row,points:points.map(({bytes,sha256,...p})=>p)})),
        rows.map(({commands,...row})=>row));
    for(const row of records){
        let cursor=0;
        for(const p of row.points){
            assert.ok(p.index>cursor&&Number.isInteger(p.bytes)&&p.bytes>0&&p.bytes<=8000000);
            assert.match(p.sha256,/^[a-f0-9]{64}$/);
            cursor=p.index;
        }
    }
    const steps=sum(rows,r=>r.commands.length);
    const saves=sets.map(k=>sum(rows.filter(r=>r.source===k),r=>r.points.length));
    assert.deepEqual(saves,[40,48]);
    const results=records.flatMap(r=>r.points);
    const digest=hash(records);
    for(const key of ['node','chromium','webkit']){
        const host=hosts[key];
        assert.ok(host.version);
        assert.deepEqual([host.saves,host.digest],[results.length,digest]);
    }
    return {cases:records.length,steps,saves,unique:new Set(results.map(p=>p.sha256)).size,
        maxBytes:Math.max(...results.map(p=>p.bytes)),digest};
}
if(import.meta.main){
    const flags=process.argv.slice(2),write=flags.includes('--write'),archived=flags.includes('--archived');
    assert.deepEqual(flags,write?['--write']:archived?['--archived']:[]);
    if(!archived){
        const {runBrowsers}=await import('./browser-core.mjs');
        const rows=fixtures(),samples=[],records=[];
        initialize(c);
        for(const row of rows){
            const texts=await resume(row,undefined,{hash,save,restore});
            const {commands,points,...info}=row;
            records.push({...info,points:points.map((p,i)=>({...p,bytes:Buffer.byteLength(texts[i]),
                sha256:createHash('sha256').update(texts[i]).digest('hex')}))});
            samples.push(texts);
        }
        const digest=hash(records),saves=sum(samples,r=>r.length);
        console.log('Node encoded and restored',saves);
        const browsers=await runBrowsers('scripts/m7/resume-probe.mjs',async(page,host)=>{
            await page.evaluate(value=>M7Probe.initialize(value),c);
            let checked=0;
            for(const [i,row] of rows.entries()){
                const count=await page.evaluate(async input=>(await M7Probe.resume(input.row,input.texts)).length,
                    {row,texts:samples[i]});
                assert.equal(count,row.points.length);
                checked+=count;
                if(i%8===7)console.log(host,i+1,checked);
            }
            assert.equal(checked,saves);
            return {saves:checked,digest};
        },new Map(),true);
        const hosts={node:{version:process.version,saves,digest},...browsers};
        const result={engineVersion,content:hash(c),rules:hashRules(c),hosts,records};
        if(write)writeFileSync(file,JSON.stringify(result,null,2)+'\n');
        else assert.deepEqual(result,JSON.parse(readFileSync(file)));
    }
    console.log(verifyResumes());
}
