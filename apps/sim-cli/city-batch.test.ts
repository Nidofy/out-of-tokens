import {expect,test} from 'vitest';
import {mkdtempSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {loadCityCandidate} from 'oot-content';
import {createInitialState,dispatchCommand} from 'oot-core';
import {verifyOrigins} from './src/city-panel.js';
import {csv,summarize} from './src/city-report.js';
import {fingerprint,packPath,readPack} from './src/city-worker.js';
import {policies} from './src/city-work-policy.js';
import type {Pack} from './src/city-panel.js';

test('B01 · censored pack produces nine missing rows, no imputation or overwrite',()=>{
    const out=mkdtempSync(join(tmpdir(),'city-censored-'));
    mkdirSync(join(out,'seeds'));
    const seed=41;
    const pack:Pack={seed,prefix:[],prefixError:null,prefixStop:'bankrupt',
        trials:policies.map(policy=>({seed,scenario:'chapter3',policy,origin:null,commands:[],endHash:null,
            score:null,reason:'unreached-bankrupt',error:null}))};
    const content=loadCityCandidate();
    for(const prefixStop of ['bankrupt','limit','timeout','reached'])
        expect(()=>verifyOrigins(content,{...pack,prefixStop})).toThrow('FALSE_PREFIX_STOP');
    let current=createInitialState(content,seed);
    while(!current.bankrupt&&current.absoluteSlot<480){
        const cmd=current.pending?{type:'choose' as const,index:0}:{type:'advance' as const};
        const r=dispatchCommand(current,cmd,content);
        if(r.error)throw Error(r.error);
        pack.prefix.push(cmd);
        current=r.state;
    }
    expect(current.bankrupt).toBe(true);
    const bytes=gzipSync(JSON.stringify(pack)),digest=fingerprint(bytes);
    writeFileSync(packPath(out,seed),bytes);
    const request={scenario:'chapter3',out,use:'train',workers:1,first:seed,last:seed} as const;
    const progress=[{seed,digest,ms:0,failed:0}];
    const c=loadCityCandidate(),s=summarize(c,request,progress);
    expect([s.count,s.missing,s.hard.length]).toEqual([9,9,0]);
    expect(s.reports.every(x=>x.n===0&&x.zeroBids===null)).toBe(true);
    const lines=(f:string)=>readFileSync(join(out,f),'utf8').trim().split('\n');
    expect(lines('pairs.csv')).toHaveLength(109);
    expect(lines('runs.csv')).toHaveLength(10);
    expect(lines('event-trace.jsonl')).toHaveLength(9);
    expect(()=>summarize(c,request,progress)).toThrow('EEXIST');
    expect(()=>readPack(out,seed,'chapter3','0')).toThrow('SEED_FILE_MISMATCH');
    expect(()=>summarize(c,request,[])).toThrow('INCOMPLETE_QUEUE');
});
test('B01 · CSV quotes commas, line breaks, quotes and retains null cells',()=>{
    expect(csv([{a:'b,c',d:'"a"\n',x:null}])).toBe('a,d,x\n"b,c","""a""\n",\n');
});
