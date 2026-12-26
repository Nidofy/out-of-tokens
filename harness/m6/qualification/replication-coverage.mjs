// Only the pre-registered replication uses a minimum intersection. The
// original all-requested analysis in balance.mjs stays intact for both runs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const policies=['blind','cash','intel','lean','open','risk','tech','trust','warm'];
const chapters=['chapter2','chapter3','chapter4'];
const scenes=['natural',...chapters,'stress'];
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const integer=x=>{
    assert.ok(/^[-]?\d+$/.test(x)&&Number.isSafeInteger(Number(x)),x);
    return Number(x);
};
const signature=x=>[x.prefix,x.initial,x.begin,x.from];
function screen(groups,samples,pairs){
    const values={},opponents={},alerts=[];
    for(const scene of scenes)for(const id of policies){
        const key=scene+'/'+id;
        const rows=samples[scene].map(seed=>groups.get(key).get(seed));
        // Each comparison in a scene has identical denominators. Use sums,
        // without rounding the cash, bankruptcy or rest comparison.
        values[key]={n:rows.length,cents:sum(rows.map(x=>integer(x.delta))),
            bankrupt:rows.filter(x=>x.bankrupt==='true').length,rest:sum(rows.map(x=>integer(x.rest)))};
    }
    for(const a of policies){
        const byRoute=opponents[a]={};
        for(const b of policies.filter(id=>id!==a)){
            const worse=[];
            for(const scene of scenes){
                const x=values[scene+'/'+a],y=values[scene+'/'+b];
                if(!x.n){worse.push(scene+'/missing');continue}
                if(x.cents<y.cents)worse.push(scene+'/cash');
                if(x.bankrupt>y.bankrupt)worse.push(scene+'/survival');
                if(x.rest<y.rest)worse.push(scene+'/rest');
            }
            const significant=pairs?.filter(p=>p.reject==='true'&&(
                (p.a===a&&p.b===b&&+p.mean>0)||(p.a===b&&p.b===a&&+p.mean<0))).map(p=>p.scenario);
            byRoute[b]=pairs?{worse,significant}:{worse};
        }
        const rows=Object.values(byRoute);
        if(rows.every(r=>!r.worse.length)&&(!pairs||rows.some(r=>r.significant.length)))alerts.push(a);
    }
    return {values,opponents,alerts};
}

export function assess(rows,pairs,first,last,minimum){
    const n=last-first+1,groups=new Map();
    assert.ok(Number.isSafeInteger(minimum)&&minimum>0&&minimum<=n);
    assert.equal(rows.length,n*45);
    for(const row of rows){
        const seed=integer(row.seed),key=row.scenario+'/'+row.policy;
        assert.ok(seed>=first&&seed<=last&&scenes.includes(row.scenario)&&policies.includes(row.policy));
        if(!groups.has(key))groups.set(key,new Map());
        assert.ok(!groups.get(key).has(seed),'DUPLICATE_CELL');
        groups.get(key).set(seed,row);
        assert.equal(row.error,'');
        if(row.initial){
            assert.match(row.initial,/^[a-f0-9]{64}$/);
            assert.match(row.final,/^[a-f0-9]{64}$/);
            assert.ok(integer(row.prefix)>=0&&integer(row.from)>=0);
            assert.equal(integer(row.finish)-integer(row.begin),integer(row.delta));
            assert.ok(['limit','bankrupt'].includes(row.reason),row.reason);
            assert.equal(row.bankrupt,String(row.reason==='bankrupt'));
        }else{
            assert.notEqual(row.scenario,'natural');
            assert.match(row.reason,/^unreached-/);
            for(const key of ['begin','finish','from','prefix','delta','final','bankrupt','rest'])assert.equal(row[key],'');
        }
    }
    const byScene=Object.fromEntries(scenes.map(s=>[s,[]])),excluded=[],common=[];
    for(let seed=first;seed<=last;seed++){
        const missed={};
        for(const scene of scenes){
            const set=policies.map(p=>groups.get(scene+'/'+p).get(seed)),lead=set[0];
            for(const x of set){
                assert.deepEqual(signature(x),signature(lead),'ORIGIN_DRIFT');
                if(!lead.initial)assert.equal(x.reason,lead.reason);
            }
            if(scene==='stress')assert.deepEqual(signature(lead),signature(groups.get('chapter2/cash').get(seed)),'STRESS_DRIFT');
            if(lead.initial)byScene[scene].push(seed);
            else missed[scene]=lead.reason;
        }
        if(Object.keys(missed).length)excluded.push({seed,missed});
        else common.push(seed);
    }
    const sizes=Object.fromEntries(scenes.map(s=>[s,byScene[s].length]));
    assert.equal(pairs.length,108);
    let i=0;
    for(const s of chapters)for(const [j,a] of policies.entries())for(const b of policies.slice(j+1)){
        const pair=pairs[i++];
        assert.deepEqual([pair.scenario,pair.a,pair.b],[s,a,b]);
        assert.deepEqual([integer(pair.n),integer(pair.missing)],[sizes[s],n-sizes[s]]);
        assert.ok(['true','false'].includes(pair.reject));
        if(sizes[s])assert.ok(pair.mean!==''&&Number.isFinite(Number(pair.mean)));
        else assert.equal(pair.reject,'false');
    }
    const pairMinimum=Math.min(...pairs.map(p=>integer(p.n)));
    const coverage=common.length>=minimum&&pairMinimum>=minimum&&Math.min(...Object.values(sizes))>=minimum;
    const matched=screen(groups,byScene,pairs);
    const balanced=screen(groups,Object.fromEntries(scenes.map(k=>[k,common])),null);
    return {first,last,minimum,requested:n,common:common.length,excluded,sizes,pairMinimum,coverage,
        missingRows:sum(scenes.map(s=>n-sizes[s]))*policies.length,matched,balanced,
        alerts:[...new Set([...matched.alerts,...balanced.alerts])]};
}

function csv(buffer){
    const [head,...lines]=buffer.toString().trimEnd().split(/\r?\n/);
    const cols=head.split(',');
    assert.equal(new Set(cols).size,cols.length);
    return lines.map(line=>{
        assert.ok(!line.includes('"'));
        const fields=line.split(',');
        assert.equal(fields.length,cols.length);
        return Object.fromEntries(cols.map((key,i)=>[key,fields[i]]));
    });
}

export function replicationCoverage(dir){
    const get=f=>readFileSync(join(dir,f));
    const audit=JSON.parse(get('audit.json'));
    const verified=f=>{
        const bytes=f==='runs.csv'?gunzipSync(get(f+'.gz')):get(f);
        assert.equal(createHash('sha256').update(bytes).digest('hex'),audit.hashes[f],f);
        return bytes;
    };
    const input=JSON.parse(verified('manifest.json')),done=JSON.parse(verified('completion.json'));
    const {first,last,use,scenario}=input.request;
    assert.deepEqual([first,last,use,scenario],[280001,281100,'replication','matrix']);
    assert.deepEqual([audit.candidate,audit.rows,audit.pairs,done.failed,done.count],[input.candidate,49500,108,0,49500]);
    const study=assess(csv(verified('runs.csv')),csv(verified('pairs.csv')),first,last,1000);
    assert.equal(study.missingRows,done.missing);
    assert.equal(study.missingRows,audit.missing);
    assert.equal(audit.complete,study.missingRows===0);
    assert.deepEqual(audit.range,[first,last]);
    if(audit.complete)assert.deepEqual(study.matched.alerts,audit.alerts);
    return {candidate:input.candidate,record:input.record,hashes:audit.hashes,...study};
}

export function replicationText(r){
    const direction=r.alerts.length?'需核查 '+r.alerts.join('、')+'。':
        '两种口径均未列出待查路线。没有预设非劣界，不能推断等价或排除支配。';
    return [
        '> **独立复验的共同起点'+(r.coverage?'达到预登记数量':'证据不足')+'。** '+
        r.requested+' 个种子中 '+r.common+' 个有五场景全部策略的真实起点，要求至少 '+r.minimum+' 个。'+
        '共 '+r.missingRows+' 行未到达，各主比较最少 '+r.pairMinimum+' 对。'+
        '保留所有请求，与首轮分开统计。参见[预登记](../../../scenarios/replication-v1.md)和[覆盖复算](coverage.json)。','',
        '按每场景所有共同到达者筛查，另按五场景交集单列方向。'+direction,
        '下文全量检查仍采用原协议的全部请求口径。',''
    ];
}
