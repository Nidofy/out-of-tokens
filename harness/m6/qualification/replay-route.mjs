// The X01 command stream includes the natural prefix leading up to the chapter.
import assert from 'node:assert/strict';
export function reconcile(input,packs,csv){
    const n=input.length;
    assert.equal(packs.length,n);
    let fallback=0;
    const [head,...lines]=csv.toString().trim().split(/\r?\n/);
    const keys=head.split(','),routes=new Map();
    const columns=Object.fromEntries(keys.map((k,i)=>[k,i]));
    assert.equal(lines.length,n*45);
    for(const line of lines){
        const cells=line.split(',');
        const get=key=>cells[columns[key]];
        if(get('policy')!=='intel'||!['chapter2','natural'].includes(get('scenario')))continue;
        const id=get('seed')+'/'+get('scenario');
        assert.ok(!routes.has(id),id);
        routes.set(id,{reason:get('reason'),final:get('final'),commands:Number(get('prefix'))+Number(get('commands'))});
    }
    assert.equal(routes.size,n*2);
    for(const [i,r] of input.entries()){
        assert.equal(r.seed,packs[i].seed);
        assert.equal(r.source,packs[i].digest);
        const late=routes.get(r.seed+'/chapter2');
        assert.ok(late, 'Missing chapter 2 record '+r.seed);
        const mode=late.reason.startsWith('unreached-')?'natural':'chapter2';
        if(mode==='natural')fallback++;
        const route=routes.get(r.seed+'/'+mode);
        assert.ok(route?.final, 'Missing outcome '+r.seed);
        assert.deepEqual([r.scenario,r.final,r.commands],[mode,route.final,route.commands],String(r.seed));
    }
    return fallback;
}
