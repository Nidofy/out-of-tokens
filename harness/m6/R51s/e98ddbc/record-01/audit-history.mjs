// Read historical original packs only. No simulation or queue access.
import {reconcile} from '../../../qualification/replay-route.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2],csv=readFileSync(join(root,'runs.csv'));
const packs=readFileSync(join(root,'journal.jsonl'),'utf8').trim().split(/\r?\n/).map(x=>JSON.parse(x)).sort((a,b)=>a.seed-b.seed);
const rows=[];
for(const {seed,digest} of packs){
    const bytes=readFileSync(join(root,'seeds',seed+'.json.gz'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);
    const g=JSON.parse(gunzipSync(bytes));
    const route=k=>g.trials.find(x=>x.scenario===k&&x.policy==='intel');
    const t=route('chapter2').origin?route('chapter2'):route('natural');
    rows.push({seed,source:digest,initial:t.origin.hash,prefix:t.origin.prefix,final:t.endHash,
        commands:t.commands.length+t.origin.prefix,scenario:t.scenario});
}
const fallback=reconcile(rows,packs,csv);
assert.equal(fallback,rows.filter(x=>x.scenario==='natural').length);
console.log(root,rows.length,'pairs,',fallback,'natural fallbacks');
