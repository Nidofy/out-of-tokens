// Single published development seed. Never reads the queue registry or reuses a study result.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {simulateSeed,verifyPack} from '../../../apps/sim-cli/dist/city-panel.js';
import {prepareStatic,staticEngine} from './ablation.mjs';
import {study} from './run.mjs';
import {verifyStudy} from './replay.mjs';
import {c} from './shared.mjs';

const out=resolve(process.argv[2]);
mkdirSync(out);
const pack=simulateSeed(c,41,'matrix');
verifyPack(pack,41,'matrix');
assert.ok(pack.trials.every(x=>!x.error));
const stamp=prepareStatic(out),rival=await staticEngine(out,stamp);
const result=study(pack,rival,true);
const verified=await verifyStudy(pack,result,rival,true);
assert.equal(verified.controls,4);
assert.equal(verified.forks,6);
assert.ok(verified.swaps>=5);
for(const [file,data] of Object.entries({pack,result})){
    writeFileSync(join(out,file+'.json.gz'),gzipSync(JSON.stringify(data)),{flag:'wx'});
}
const samples=Object.fromEntries(Object.entries(result.swaps).map(([k,x])=>[k,x&&{
    id:x.id,template:x.template,comparable:Object.values(x.trials).filter(t=>t.legal).length,roster:x.roster.length}]));
const proof={verified,samples,stamp,initial:result.refs};
writeFileSync(join(out,'verified.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(verified,samples);
