// A diagnostic branch must refer to the exact completed matrix, with one
// permanent claim before any formal branch runs. Reading reports stays repeatable.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {hash} from '../../../packages/oot-persistence/dist/index.js';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';
import {fileFor} from '../../../apps/sim-cli/dist/city-freeze.js';
import {evidenceRoot,oneShot,verifyRegistry} from '../../../apps/sim-cli/dist/city-seeds.js';

const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const claim=use=>'harness/m6/openings/'+use+'-study.json';
const exact=/^[a-f0-9]{40}$/;
const fields=['contentVersion','contentHash','rulesHash','policyHash','scenarioHash'];

export function checkMatrix(m,current,finished,rows,queues,freeze){
    const q=m.request;
    assert.equal(q.scenario,'matrix');
    assert.match(m.candidate,exact);
    for(const key of fields)assert.equal(m[key],current[key],key);
    assert.equal(m.runtime.engineVersion,current.runtime.engineVersion,'engine');
    const registered=queues.find(x=>x.purpose===q.use);
    assert.ok(registered&&['train','validation','formal','replication'].includes(q.use),'USE');
    const formal=oneShot(q.use);
    assert.equal(registered.status,formal?'closed':'open');
    assert.ok(registered.firstOpen&&q.first>=registered.first&&q.last<=registered.last);
    assert.ok(rows.length>0&&rows.length===q.last-q.first+1);
    assert.equal(finished.failed,0);
    assert.equal(finished.count,rows.length*45);
    rows.forEach((x,i)=>{
        assert.equal(x.seed,q.first+i);assert.equal(x.failed,0);
        assert.match(x.digest,/^[a-f0-9]{64}$/);
    });
    if(!formal){
        assert.equal(m.record,null);
        return;
    }
    assert.equal(q.first,registered.first);
    assert.equal(q.last,registered.last);
    assert.equal(registered.firstOpen.candidate,m.candidate);
    assert.match(m.record,exact);
    assert.ok(freeze&&freeze.version===1&&freeze.scenario===q.scenario);
    assert.equal(q.workers,freeze.workers);
    assert.deepEqual(freeze.subject,{...current,candidate:m.candidate});
    for(const key of Object.keys(freeze.subject))assert.deepEqual(m[key],freeze.subject[key],key);
}
export function verifySource(m,current,finished,rows,reporting=false){
    const formal=oneShot(m.request.use);
    const releaseFile=formal?fileFor(m.request.use):null;
    const proof=formal?JSON.parse(readFileSync(releaseFile,'utf8')):null;
    checkMatrix(m,current,finished,rows,verifyRegistry().queues,proof);
    if(!formal)return;
    assert.equal(git('rev-parse',m.record+'^'),m.candidate);
    assert.deepEqual(JSON.parse(git('show',m.record+':'+releaseFile)),proof);
    const paths=['apps','packages','scripts','tools/m6-legacy-export','content','package.json',
        'pnpm-lock.yaml','tsconfig.base.json','harness/m6/scenarios','harness/m6/studies',
        'harness/m6/qualification','docs/M6_ACCEPTANCE.md','docs/M6_BALANCE_PROTOCOL.md'];
    git('diff','--exit-code',m.candidate,'--',...paths);
    assert.equal(git('status','--porcelain','--',...paths),'');
    assert.equal(proof.artifacts.length,7);
    for(const {base,files,sum} of proof.artifacts){
        const dist=resolve(base,'dist');
        const list=readdirSync(dist,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
            .map(e=>join(e.parentPath,e.name).slice(dist.length+1).replaceAll('\\','/')).sort();
        assert.equal(list.length,files);
        assert.equal(hash(list.map(f=>[f,fingerprint(readFileSync(join(dist,f)))])),sum,base);
    }
    if(!reporting)requireUnclaimed(process.cwd(),m.request.use);
}
// A merge can discard the claim while the other parent still records it.
export function requireUnclaimed(cwd=process.cwd(),use='formal'){
    const history=execFileSync('git',['log','--all','--full-history','-1','--format=%H','--',claim(use)],
        {cwd,encoding:'utf8'});
    assert.equal(history.trim(),'','FORMAL_STUDY_CONSUMED');
}
export function claimOnce(file,meta){
    writeFileSync(file,JSON.stringify(meta,null,2)+'\n',{flag:'wx',flush:true});
}
export function reserveStudy(meta){
    const {use}=meta.request;
    if(oneShot(use))claimOnce(join(evidenceRoot,'openings',use+'-study.json'),meta);
}
