import {readdirSync,readFileSync,statSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import assert from 'node:assert/strict';
const read=path=>readFileSync(path,'utf8').replaceAll('\r','');
const docs=readdirSync('docs').filter(f=>/^M6_.*\.md$/.test(f)).map(f=>'docs/'+f);
assert.equal(docs.length,10);
const cards=Array.from(read('docs/M6_CODEX_IMPLEMENTATION_TASKS.md').matchAll(/^### (R\d\d)[　 ]/gm),m=>m[1]);
assert.equal(cards.length,18);
assert.equal(new Set(cards).size,18);
assert.deepEqual(new Set(cards),new Set(read('docs/M6_ROADMAP.md').match(/R\d\d/g)));
const packets=readdirSync('harness/reviews').filter(f=>/^m6-r1[345]-.*packet.md$/.test(f)).map(f=>'harness/reviews/'+f);
const summaries=readdirSync('harness/m6/R13',{recursive:true}).filter(f=>f.endsWith('summary.md')).map(f=>'harness/m6/R13/'+f);
let links=0;
const cli=readdirSync('harness/m6/R14',{recursive:true}).filter(f=>f.endsWith('summary.md')).map(f=>'harness/m6/R14/'+f);
const web=readdirSync('harness/m6/R15',{recursive:true}).filter(f=>f.endsWith('summary.md')).map(f=>'harness/m6/R15/'+f);
for(const path of [...docs,...packets,...summaries,...cli,...web,'harness/m6/scenarios/README.md','harness/reviews/m6-r12-b5fc7bc-packet.md']){
    let width=0;
    for(const line of read(path).split('\n')){
        if(!line.startsWith('|'))width=0;
        else {width ||= line.split('|').length;assert.equal(line.split('|').length,width,line);}
    }
    for(const [,link] of read(path).matchAll(/\]\(([^)]+)\)/g)){
        assert.ok(statSync(resolve(dirname(path),link.split('#')[0])).isFile(),link);
        links++;
    }
}
console.log({docs:docs.length,cards:cards.length,packets:packets.length,summaries:summaries.length,links});
