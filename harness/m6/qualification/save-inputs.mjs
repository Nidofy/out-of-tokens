// Prepare command-only fixtures and canonical expected bytes before opening any timer.
// Usage: node save-inputs.mjs <new output>
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {loadFullContent,loadCityCandidate} from '../../../packages/oot-content/dist/index.js';
import {save,replay,hash,hashRules} from '../../../packages/oot-persistence/dist/index.js';
import {execFileSync} from 'node:child_process';
import {fingerprint} from '../../../apps/sim-cli/dist/city-worker.js';

const base=loadFullContent(),c=loadCityCandidate(),out=resolve(process.argv[2]);
mkdirSync(out);
const inputs=[];
const store=(content,name,seed,commands)=>{
    const state=replay(content,seed,commands);
    const text=save(content,seed,commands,state);
    const item={name,seed,commands:commands.length,slot:state.absoluteSlot,bytes:Buffer.byteLength(text),
        content:content.version,hash:hash(content),rules:hashRules(content),state:hash(state),file:fingerprint(text)};
    writeFileSync(join(out,name+'.json'),text,{flag:'wx'});
    inputs.push(item);
    console.log(name,item.commands,item.slot,item.bytes,item.file);
};
for(const [id,n]of [['build-2',529],['guide-1',419]]){
    const {seed,commands}=JSON.parse(readFileSync('apps/sim-cli/fixtures/commission-natural-'+id+'.json'));
    assert.equal(commands.length,n);
    store(base,id,seed,commands);
}
// Experience protocol revision 3 superseded runBot. Reuse its generator and
// verify the exact pre-registered command digest, including both restarts.
const longFile=join(out,'original-long.json');
execFileSync(process.execPath,['apps/sim-cli/experience-long-fixture.ts',longFile],{stdio:'inherit'});
const long=JSON.parse(readFileSync(longFile));
assert.equal(long.commands.length,962);
assert.equal(hash(long.commands),'eb98024438e47e62e752d994fc105ecda4ae43793db1062d23ab34976bd870f4');
store(base,'restart-60',21,long.commands);
const fixed=JSON.parse(gunzipSync(readFileSync(new URL('save-commands.json.gz',import.meta.url))));
for(const [id,commands]of Object.entries(fixed))store(c,id,41,commands);
const record={inputs,digest:hash(inputs)};
writeFileSync(join(out,'manifest.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(record.digest);
