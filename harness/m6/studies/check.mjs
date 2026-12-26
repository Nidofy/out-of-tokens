// node harness/m6/studies/check.mjs <development.mjs output directory>
// Only the published development fixture 41 is accepted here.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {gunzipSync,gzipSync} from 'node:zlib';
import {recorder} from './metrics.mjs';
import {verifyStudy} from './replay.mjs';
import {verifyAll} from './verify-all.mjs';
import {verifyShape} from './coverage.mjs';
import {staticEngine} from './ablation.mjs';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

const root=resolve(process.argv[2]);
const get=key=>JSON.parse(gunzipSync(readFileSync(join(root,key+'.json.gz'))));
const pack=get('pack'),trial=get('result');
assert.equal(pack.seed,41);
const {stamp,verified}=JSON.parse(readFileSync(join(root,'verified.json'),'utf8'));
const dispatch=await staticEngine(root,stamp);
const change=edit=>{const t=structuredClone(trial);edit(t);return t};
const bad=edit=>assert.throws(()=>verifyShape(pack,change(edit),true));

test('new-hire availability is not inferred from eventual absence in a demo',()=>{
    const report=recorder();
    report.compare(pack,trial);
    const data=report.summary().noMember;
    const glm=data['natural/cash/glm'],first=data['natural/cash/bluewhale'];
    assert.equal(glm.absentFromDemo.assessed,5);
    assert.equal(glm['decision/notRecruited'].assessed,2);
    assert.equal(glm['decision/onRoster'].assessed,3);
    assert.equal(first['decision/onRoster'].assessed,5);
    for(const row of Object.values(data)){
        for(const kind of ['posting','decision','demo']){
            const groups=Object.keys(row).filter(k=>k.startsWith(kind+'/'));
            assert.equal(groups.reduce((n,k)=>n+row[k].assessed,0),row.all.assessed);
        }
    }
});
test('a missing control family, re-based reference, altered blind yield or erased arm cannot enter a report',()=>{
    bad(t=>{t.controls=null});
    bad(t=>t.refs.blind++);
    bad(t=>t.controls.noIntel.delta+=1000000);
    bad(t=>{t.forks.wide=null});
    bad(t=>{t.swaps.primary=null});
    bad(t=>{t.full=false});
    bad(t=>t.forks.narrow.arms.pop());
    bad(t=>t.swaps.local.roster.pop());
});
test('semantic replay detects a changed counterfactual amount, boundary, missing opportunity or cost',()=>{
    const reject=(edit,message)=>assert.throws(()=>verifyStudy(pack,change(edit),dispatch),message);
    reject(t=>t.controls.noReuse.delta++,/CONTROL_OBSERVATIONS/);
    reject(t=>t.forks.wide.arms[0].boundaries[1].delta++,/FORK_BOUNDARY/);
    reject(t=>{t.swaps.primary=null;t.coverage.primary='no-eligible-notice'},/MISSING_SWAP/);
    reject(t=>t.swaps.primary.trials.reference.cost++,/SWAP_OBSERVATIONS/);
});
test('the independent report reader rejects a re-hashed amount change even with a matching journal',async()=>{
    const dir=mkdtempSync(join(tmpdir(),'oot-replay-'));
    for(const folder of ['seeds','branches'])mkdirSync(join(dir,folder));
    const store=(folder,data)=>{
        const bytes=gzipSync(JSON.stringify(data));
        writeFileSync(join(dir,folder,'41.json.gz'),bytes);
        return {seed:41,digest:fingerprint(bytes)};
    };
    const panel=[store('seeds',pack)];
    const check=data=>verifyAll(dir,dir,dir,{stamp},panel,[store('branches',data)],1);
    const original=readFileSync(join(root,stamp.path));
    assert.equal(fingerprint(original),stamp.after);
    const {cpSync}=await import('node:fs');
    cpSync(join(root,'static-core'),join(dir,'static-core'),{recursive:true});
    assert.deepEqual(await check(trial),[verified]);
    await assert.rejects(check(change(t=>t.controls.noReuse.delta++)),/CONTROL_OBSERVATIONS/);
});
