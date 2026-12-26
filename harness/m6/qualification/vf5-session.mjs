// Independently bind a VF5 sample set to the registered environment and the
// actual foreground qualification in the same browser run. No re-sampling.
import assert from 'node:assert/strict';
import {inspect} from '../../phase2/vf5-metrics.mjs';

export function checkSession(load,stage,digest,environment,rows){
    const start=load(stage+'/start');
    assert.equal(start.protocol,digest,'protocol');
    assert.match(start.id,new RegExp('^'+stage+'-[a-f0-9]{8}$'));
    assert.equal(start.preflight,start.id+'-preflight');
    for(const key of ['node','windows','cpu','threads','ram','playwright','browser','headless'])
        assert.equal(start.env[key],environment[key],key);
    assert.equal(start.env.original.reduce,environment.original.reduce,'system preference');
    const preflight=load(start.preflight);
    assert.deepEqual([preflight.version,preflight.scenario,preflight.long],['current','standard',false]);
    assert.ok(inspect(preflight).valid,'invalid session preflight');
    const urls=new Set();
    for(const sample of [preflight,...rows]){
        assert.deepEqual(sample.env,start.env,'session environment');
        const url=new URL(sample.url);
        assert.equal(url.origin,'http://127.0.0.1:'+start.port);
        assert.equal(url.pathname,'/'+sample.version+'/'+sample.id+'/');
        assert.equal(url.searchParams.get('office-lab'),sample.scenario);
        assert.ok(!urls.has(sample.url),'reused sample');
        urls.add(sample.url);
    }
    const cleanup=load(start.id+'-cleanup');
    assert.deepEqual([cleanup.pageClosed,cleanup.browserClosed,cleanup.closedPort],[true,true,start.port]);
}
