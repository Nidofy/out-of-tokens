// Verify both development matrices against their committed receipts before
// pinning the candidate. Read-only, never dispatches policies or opens seeds.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {intervals} from '../../../apps/sim-cli/dist/city-seeds.js';
import {matrix} from '../../../apps/sim-cli/dist/city-panel.js';
import {policies} from '../../../apps/sim-cli/dist/city-work-policy.js';
import {infer} from '../../../apps/sim-cli/dist/city-statistics.js';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

const read=f=>JSON.parse(readFileSync(f,'utf8'));
const records=fileURLToPath(new URL('./records.mjs',import.meta.url));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();

export function requireComplete(name,subject,m,done,s){
    const [,first,last]=intervals.find(([use])=>use===name);
    const n=last-first+1,rows=45*n;
    assert.match(m.candidate,/^[a-f0-9]{40}$/);
    assert.equal(m.record,null);
    assert.equal(m.runtime.engineVersion,subject.runtime.engineVersion);
    for(const k of ['contentVersion','policyHash','contentHash','rulesHash','scenarioHash'])
        assert.equal(m[k],subject[k],k);
    const q=m.request;
    assert.deepEqual([q.use,q.scenario,q.first,q.last],[name,'matrix',first,last]);
    assert.deepEqual([done.count,done.missing,done.failed],[rows,0,0]);
    assert.deepEqual([s.scenario,s.range,s.count,s.missing,s.hard],['matrix',[first,last],rows,0,[]]);
    assert.deepEqual(s.inference,infer);
    assert.equal(s.holmRejected,done.holm);
    const keys=new Set(matrix('matrix').flatMap(scene=>policies.map(p=>scene+'/'+p)));
    assert.equal(s.reports.length,45);
    for(const row of s.reports){
        assert.ok(keys.delete(row.scenario+'/'+row.policy),'DUPLICATE_OR_UNKNOWN_GROUP');
        assert.deepEqual([row.requested,row.n,row.missing],[n,n,0]);
    }
    assert.equal(keys.size,0);
}

export function checkReceipt(m,s,inventory,audit){
    assert.equal(audit.candidate,m.candidate);
    assert.deepEqual(audit.range,s.range);
    assert.deepEqual([audit.complete,audit.rows,audit.missing,audit.pairs,audit.holmRejected],
        [true,s.count,0,108,s.holmRejected]);
    assert.deepEqual(audit.alerts,[]);
    assert.deepEqual(audit.analysis,s.inference);
    for(const key of ['manifest.json','completion.json','summary.json','runs.csv','pairs.csv']){
        assert.match(audit.hashes[key],/^[a-f0-9]{64}$/);
        assert.equal(audit.hashes[key],inventory.files[key].sha256,key);
    }
}

export function verifyEvidence(name,folder,subject){
    const manifest=join(folder,'manifest.json');
    const m=read(manifest),done=read(join(folder,'completion.json')),s=read(join(folder,'summary.json'));
    requireComplete(name,subject,m,done,s);
    git('merge-base','--is-ancestor',m.candidate,'HEAD');
    const hash=fingerprint(readFileSync(manifest));
    const root='harness/m6/R50/'+m.candidate.slice(0,7)+'/';
    const suffix='/inventory.json';
    const candidates=git('ls-tree','-r','--name-only','HEAD','--',root).split('\n')
        .filter(f=>f.startsWith(root+name+'-')&&f.endsWith(suffix)&&!f.slice(root.length,-suffix.length).includes('/'))
        .filter(f=>read(f).files['manifest.json'].sha256===hash);
    assert.equal(candidates.length,1,'EXPECTED_COMMITTED_MATRIX '+name);
    const path=candidates[0].slice(0,-suffix.length);
    const auditPath=path+'/audit.json';
    git('ls-files','--error-unmatch',auditPath);
    checkReceipt(m,s,read(candidates[0]),read(auditPath));
    // This checks every original file, including each seed, event trace and
    // replay. Replays for the archived subset also have to restore correctly.
    const verified=JSON.parse(execFileSync(process.execPath,[records,path,folder],{encoding:'utf8'}));
    assert.equal(verified.candidate,m.candidate);
    assert.equal(verified.rawMatrix,true);
    assert.ok(verified.recordedReplays>0);
    return {name,path,rows:verified.rows,candidate:m.candidate,inventory:verified.inventory};
}
