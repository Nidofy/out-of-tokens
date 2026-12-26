// Compare a previously frozen execution directory and an independent clean
// build. This is read-only on both builds. It cannot authorize a batch.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import ts from 'typescript';
import {hash} from '../../../../../packages/oot-persistence/dist/index.js';

const root=resolve(import.meta.dirname,'../../../../..');
const original=JSON.parse(readFileSync(join(root,'harness/m6/frozen-candidate.json')));
const sha=b=>createHash('sha256').update(b).digest('hex');
const evidence=join(import.meta.dirname,'inventories.json.gz');
const js=list=>list.filter(([f])=>f.endsWith('.js'));
function listFiles(dir){
    const names=readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
        .map(f=>join(f.parentPath,f.name).slice(dir.length+1).replaceAll('\\','/')).sort();
    return names.map(f=>[f,sha(readFileSync(join(dir,f)))]);
}
function extract(cleanRoot){
    return original.artifacts.map(({base})=>{
        const path=prefix=>join(prefix,base,'dist');
        const frozen=listFiles(path(root)),clean=listFiles(path(cleanRoot));
        assert.deepEqual(frozen.map(x=>x[0]),clean.map(x=>x[0]));
        const changes={};
        frozen.forEach(([file,sum],i)=>{
            if(sum===clean[i][1])return;
            assert.ok(file.endsWith('.d.ts'),'runtime drift '+base+'/'+file);
            changes[file]=[root,cleanRoot].map(prefix=>readFileSync(join(path(prefix),file),'utf8'));
        });
        return {base,frozen,clean,changes};
    });
}
function canonical(name,source,properties){
    const file=ts.createSourceFile(name,source,ts.ScriptTarget.ESNext,true);
    assert.equal(file.parseDiagnostics.length,0);
    let normalized=source;
    function visit(node){
        // Canonicalize nested type unions before their parents. Every edit
        // preserves length, so sibling and parent offsets stay exact.
        ts.forEachChild(node,visit);
        if(properties&&ts.isTypeLiteralNode(node)&&node.members.length>1&&
            node.members.every(m=>ts.isPropertySignature(m)&&ts.isIdentifier(m.name))){
            // Sort unique named property signatures only. Keep every byte of
            // each property. Never reorder overloads, indexes, or methods.
            const terms=node.members.map(m=>[m.name.text,normalized.slice(m.getFullStart(),m.end)]);
            assert.equal(new Set(terms.map(x=>x[0])).size,terms.length);
            const first=node.members[0].getFullStart(),last=node.members.at(-1).end;
            assert.equal(normalized.slice(first,last),terms.map(x=>x[1]).join(''));
            terms.sort(([a],[b])=>a<b?-1:a>b?1:0);
            normalized=normalized.slice(0,first)+terms.map(x=>x[1]).join('')+normalized.slice(last);
        }
        if(!ts.isUnionTypeNode(node))return;
        const start=node.getStart(file),end=node.end;
        const terms=node.types.map(t=>normalized.slice(t.getStart(file),t.end));
        assert.equal(normalized.slice(start,end),terms.join(' | '));
        normalized=normalized.slice(0,start)+terms.sort().join(' | ')+normalized.slice(end);
    }
    visit(file);
    return normalized;
}
function compare(name,before,after){
    const unionOnly=canonical(name,before,false)===canonical(name,after,false);
    if(!unionOnly)assert.equal(canonical(name,before,true),canonical(name,after,true),'unexpected declaration changes in '+name);
    const source=before.split('\n'),other=after.split('\n');
    assert.equal(source.length,other.length);
    const changed=source.flatMap((line,i)=>line===other[i]?[]:[i+1]);
    assert.ok(changed.length>0);
    return {unionOnly,changed};
}
const [action,path]=process.argv.slice(2);
assert.ok(!action||['capture','compare'].includes(action)&&path);
assert.equal(ts.version,'6.0.3');
const raw=action==='capture'?extract(resolve(path)):JSON.parse(gunzipSync(readFileSync(evidence)));
if(action==='compare')assert.deepEqual(extract(resolve(path)),raw);
assert.deepEqual(raw.map(x=>x.base),original.artifacts.map(x=>x.base));
const results=raw.map(({base,frozen,clean,changes},i)=>{
    const {sum,files}=original.artifacts[i];
    assert.equal(frozen.length,files);
    if(base!=='apps/sim-cli')assert.equal(hash(frozen),sum,base);
    assert.deepEqual(frozen.map(x=>x[0]),clean.map(x=>x[0]));
    assert.deepEqual(js(frozen),js(clean),base);
    const changed={};
    frozen.forEach(([name,digest],i)=>{
        if(digest===clean[i][1])return;
        assert.ok(name.endsWith('.d.ts'));
        const [before,after]=changes[name];
        assert.equal(sha(before),digest);
        assert.equal(sha(after),clean[i][1]);
        changed[name]=compare(name,before,after);
    });
    assert.deepEqual(Object.keys(changes),Object.keys(changed));
    return {base,files,execution:hash(frozen),clean:hash(clean),original:sum,
        matchesOriginal:hash(frozen)===sum,jsFiles:js(frozen).length,js:hash(js(frozen)),changed};
});
if(action==='capture')writeFileSync(evidence,gzipSync(JSON.stringify(raw),{level:9}),{flag:'wx'});
console.log(JSON.stringify({candidate:original.subject.candidate,compiler:ts.version,
    inventory:sha(readFileSync(evidence)),results},null,2));
