// Run after independent review, pnpm check, archived training and validation,
// controlled measurements and a fresh seed scan. Never opens any queue.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {identity} from '../../../apps/sim-cli/dist/city-batch.js';
import {freezeFile,requireClean,freezeIdentity} from '../../../apps/sim-cli/dist/city-freeze.js';
import {verifyEvidence} from './ready.mjs';

const [training,validation,workers,mode]=process.argv.slice(2);
assert.ok(process.argv.length===5||process.argv.length===6&&mode==='--check',
    'prepare.mjs <training> <validation> <workers> [--check]');
requireClean();
const subject=identity();
const stamp=freezeIdentity(subject,Number(workers));
for(const [name,path] of [['train',training],['validation',validation]])
    console.log(verifyEvidence(name,path,subject));
requireClean();
assert.deepEqual(freezeIdentity(identity(),Number(workers)),stamp);
if(!mode)writeFileSync(freezeFile,JSON.stringify(stamp,null,2)+'\n',{flag:'wx',flush:true});
console.log(mode?'Checked without pinning':'Ready to pin',subject.candidate,stamp.artifacts.length,'build inventories');
