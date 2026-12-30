import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {root,c} from './balance-kit.mjs';

const baseline='d4ef5b4bb975f0aa5fa7fb25a077290f423175c9';
const sealed='1ae8d9348115d68469ad3879d52a59af3f5b72bcb2213196424a7dcba77fb830';
const current=hash(c);
export const old='harness/m7/0200/',prior='harness/m7/0201/';
export function archive(name,dir=root){
    assert.ok([root,old,prior].includes(dir)&&/^[a-z0-9-]+$/.test(name));
    const path=dir+'balance/'+name+'.json';
    const meta=JSON.parse(readFileSync(path));
    const raw=JSON.parse(gunzipSync(readFileSync(path+'.gz')));
    // A historical comparison must match the sealed archive's own content
    // and row digests. It cannot be validated against today's live catalog.
    if(dir!==root){
        const pinned=JSON.parse(execFileSync('git',['show',baseline+':'+path],{maxBuffer:32<<20}));
        assert.deepEqual(meta,pinned,path);
        assert.equal(meta.contentHash,sealed);
        assert.equal(meta.engineVersion,dir===old?'0.20.0':name==='historical-0191'?'0.19.1':'0.20.1');
    }else{
        assert.equal(meta.contentHash,current);
        assert.equal(meta.engineVersion,engineVersion);
    }
    assert.equal(meta.rowsHash,hash(raw),path);
    return {path,meta,raw};
}
