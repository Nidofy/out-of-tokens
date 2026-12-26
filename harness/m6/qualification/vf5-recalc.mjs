// Read-only reproduction. No Chrome window, candidate or baseline re-sampling.
import {prepare,sha,json,versions} from '../../phase2/vf5-local.mjs';
import {inspect,sequence,compare} from '../../phase2/vf5-metrics.mjs';
import {checkSession} from './vf5-session.mjs';
import {residencyVerdict} from './vf5-long.mjs';
import {join,relative} from 'node:path';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const [build,root]=process.argv.slice(2);
const {all}=prepare(build);
const print=key=>({version:key,source:all[key].meta.sha,production:all[key].productionHash,
    files:Object.keys(all[key].files).length});
console.log(versions.map(print));
for(const k of versions){
    const b=all[k];
    assert.equal(sha(JSON.stringify(b.productionFiles)),b.productionHash);
    assert.equal(sha(readFileSync('harness/phase2/vf5-build.mjs')),b.builder);
}
if(!root){
    assert.equal(all.current.meta.sha,'3f9dd438aef11a2e8460ff457692a301e8172c32');
    console.log('Baseline references and probe bytes verified');
}else{
    const load=f=>json(join(root,f+'.json'));
    const exists=f=>existsSync(join(root,f+'.json'));
    const {frozen}=load('protocol');
    assert.equal(frozen.runner,sha(readFileSync(new URL('./vf5-round.mjs',import.meta.url))));
    assert.equal(frozen.postProcessor,sha(readFileSync(new URL('./vf5-long.mjs',import.meta.url))));
    assert.equal(frozen.root,root);
    assert.equal(frozen.build,build);
    assert.deepEqual(frozen.sequence,sequence);
    for(const [key,digest] of Object.entries(frozen.tools))
        assert.equal(sha(readFileSync(key,'utf8').replaceAll('\r\n','\n')),digest);
    for(const k of versions){
        const source=frozen.inputs[k];
        assert.equal(source.productionHash,all[k].productionHash);
        assert.equal(source.inventory,sha(readFileSync(join(build,k+'.json'))));
    }
    const dist='apps/web/dist';
    const actual=readdirSync(dist,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())
        .map(f=>relative(dist,join(f.parentPath,f.name)).replaceAll('\\','/')).sort();
    assert.deepEqual(actual,Object.keys(all.current.productionFiles).sort());
    for(const f of actual){
        const bytes=readFileSync(join(dist,f));
        assert.deepEqual([bytes.length,sha(bytes)],all.current.productionFiles[f],f);
    }
    for(const {source,hash,...before} of frozen.checks){
        assert.equal(hash,sha(readFileSync(source)));
        assert.deepEqual(inspect(json(source)),before);
    }
    const protocol=sha(readFileSync(join(root,'protocol.json')));
    for(const stage of ['first','confirm','long-current','long-c68541d'])
        assert.equal(existsSync(join(root,stage)),exists(stage+'/start'),'missing start for '+stage);
    assert.ok(!exists('confirm/start')||exists('first/start'));
    assert.ok(!exists('long-c68541d/start')||exists('long-current/start'));
    let passed=false,canConfirm=false;
    for(const stage of ['first','confirm']){
        if(!exists(stage+'/start'))break;
        if(stage==='confirm')assert.ok(canConfirm);
        const rows=sequence.map((_,i)=>load(stage+'/'+(i+1)));
        checkSession(load,stage,protocol,frozen.environment,rows);
        const verdict=compare(rows);
        assert.deepEqual(verdict,load(stage+'/verdict'));
        console.log(stage,verdict.pass,verdict.groups,verdict.delta);
        passed=verdict.pass;
        canConfirm=verdict.complete&&!passed&&verdict.exceeded.length>0;
    }
    const residency=[];
    for(const key of ['current','c68541d']){
        const path='long-'+key;
        if(!exists(path+'/start'))continue;
        assert.ok(passed);
        const row=load(path+'/1');
        checkSession(load,path,protocol,frozen.environment,[row]);
        assert.ok(row.long&&row.scenario==='twelve'&&row.version===key);
        const verdict=await residencyVerdict(row);
        assert.deepEqual(verdict,load(path+'/verdict'));
        residency.push(verdict.pass);
        console.log(path,verdict.pass,verdict.first95,verdict.last95,verdict.heap);
    }
    console.log('Short pass',passed,'Long pass',residency.length===2&&residency.every(Boolean));
}
