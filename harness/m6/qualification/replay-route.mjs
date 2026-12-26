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
        const initial=get('initial'),final=get('final'),prefix=get('prefix'),commands=get('commands');
        const reason=get('reason'),late=get('scenario')==='chapter2';
        if(!initial){
            assert.ok(late&&['unreached-limit','unreached-bankrupt'].includes(reason),id);
            assert.deepEqual([initial,prefix,commands,final],['','','',''],id);
            routes.set(id,null);
            continue;
        }
        assert.ok(['limit','bankrupt'].includes(reason),id);
        assert.match(initial,/^[a-f0-9]{64}$/,id);
        assert.match(final,/^[a-f0-9]{64}$/,id);
        assert.match(prefix,late?/^[1-9]\d*$/:/^0$/,id);
        assert.match(commands,/^[1-9]\d*$/,id);
        const count=Number(prefix)+Number(commands);
        assert.ok(Number.isSafeInteger(count),id);
        routes.set(id,{initial,final,prefix:Number(prefix),commands:count});
    }
    assert.equal(routes.size,n*2);
    for(const [i,r] of input.entries()){
        assert.equal(r.seed,packs[i].seed);
        assert.equal(r.source,packs[i].digest);
        const late=routes.get(r.seed+'/chapter2');
        assert.notEqual(late,undefined,'Missing chapter 2 record '+r.seed);
        const mode=late===null?'natural':'chapter2';
        if(mode==='natural')fallback++;
        const route=routes.get(r.seed+'/'+mode);
        assert.ok(route?.final, 'Missing outcome '+r.seed);
        assert.deepEqual([r.scenario,r.initial,r.prefix,r.final,r.commands],
            [mode,route.initial,route.prefix,route.final,route.commands],String(r.seed));
    }
    return fallback;
}
