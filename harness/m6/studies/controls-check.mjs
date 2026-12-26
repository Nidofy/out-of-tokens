// Replay the three complete altered artifacts supplied by independent review.
// Unlike malformed fixtures, they include recalculated observations and hashes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';
import {prepareStatic} from './ablation.mjs';
import {verifyAll} from './verify-all.mjs';

const matrix=resolve(process.argv[2]);
const fixture='harness/m6/R50q/e74b2fb/t4-01';
const base='harness/m6/R50q/e74b2fb/record-01';
const digests=JSON.parse(readFileSync(join(fixture,'counterexamples.json'),'utf8'));
const pack=readFileSync(join(base,'pack.json.gz'));
mkdirSync(matrix);mkdirSync(join(matrix,'seeds'));
writeFileSync(join(matrix,'seeds','41.json.gz'),pack,{flag:'wx'});
const seeds=[{seed:41,digest:fingerprint(pack)}];
for(const [name,error] of Object.entries({
    baseline:null,'noReuse-substitution':/REUSE_IN_DISABLED_ARM/,
    'early-quote':/SWAP_PROTOCOL/,'immediate-tier':/FORK_PROTOCOL step 0/
})){
    const folder=join(matrix,name);mkdirSync(folder);mkdirSync(join(folder,'branches'));
    const stamp=prepareStatic(folder);
    const file=join(folder,'branches','41.json.gz');
    copyFileSync(error?join(fixture,name+'.json.gz'):join(base,'result.json.gz'),file);
    const digest=fingerprint(readFileSync(file));
    if(error)assert.equal(digest,digests[name]);
    const proof=verifyAll(matrix,folder,folder,{stamp},seeds,[{seed:41,digest}],1);
    if(error){
        await assert.rejects(proof,error);
        console.log(name,digest,'rejected',error);
    }else{
        const expected=JSON.parse(readFileSync(join(base,'verified.json'),'utf8')).verified;
        assert.deepEqual(await proof,[expected]);
        console.log(name,digest,'verified',expected);
    }
}
