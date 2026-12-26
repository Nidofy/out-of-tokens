// Extract the independently verified development archive into a new path.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const target=process.argv[2],origin=join(import.meta.dirname,'history');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.ok(target);
const archive=readFileSync(join(origin,'evidence.json.gz'));
const meta=JSON.parse(readFileSync(join(origin,'manifest.json')));
assert.equal(digest(archive),meta.stored);
const files=JSON.parse(gunzipSync(archive));
assert.deepEqual(Object.keys(files).sort(),meta.items.map(x=>x.key).sort());
mkdirSync(target);
for(const {key,bytes,hash} of meta.items){
    assert.match(key,/^[a-zA-Z0-9_-]+\.(?:csv|jsonl?)(?:\.gz)?$/);
    const data=Buffer.from(files[key],'base64');
    assert.equal(data.length,bytes,key);
    assert.equal(digest(data),hash,key);
    writeFileSync(join(target,key),data,{flag:'wx'});
}
console.log('Restored',meta.items.length,'development files');
