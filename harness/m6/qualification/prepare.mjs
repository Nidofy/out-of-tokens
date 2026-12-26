// Run after independent review, pnpm check, archived training and validation,
// controlled measurements and a fresh seed scan. Never opens any queue.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {identity} from '../../../apps/sim-cli/dist/city-batch.js';
import {fileFor,requireClean,freezeIdentity} from '../../../apps/sim-cli/dist/city-freeze.js';
import {checkDevelopment} from './development-diff.mjs';
import {verifyEvidence} from './ready.mjs';

const args=process.argv.slice(2);
const use=args.at(-1)==='--replication'?'replication':'formal';
if(use==='replication')args.pop();
const [training,validation,workers,mode]=args;
assert.ok(args.length===3||args.length===4&&mode==='--check',
    'prepare.mjs <training> <validation> <workers> [--check] [--replication]');
requireClean();
const subject=identity();
const stamp=freezeIdentity(subject,Number(workers),use);
for(const [name,path] of [['train',training],['validation',validation]]){
    const verified=verifyEvidence(name,path,subject);
    console.log(verified);
    if(use==='replication')console.log(checkDevelopment(verified.path));
}
requireClean();
assert.deepEqual(freezeIdentity(identity(),Number(workers),use),stamp);
if(!mode)writeFileSync(fileFor(use),JSON.stringify(stamp,null,2)+'\n',{flag:'wx',flush:true});
console.log(mode?'Checked without pinning':'Ready to pin',subject.candidate,stamp.artifacts.length,'build inventories');
