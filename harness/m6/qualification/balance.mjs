// Read-only B01 audit. Works on raw runs.csv or the archived runs.csv.gz.
// Does not load the game or sample any game seed. All resampling uses the
// pre-registered analysis streams, including in historical negative cases.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,writeFileSync,mkdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join,resolve} from 'node:path';

const [root,out]=process.argv.slice(2).map(x=>resolve(x));
const hashes={};
function bytes(file){
    const b=readFileSync(join(root,file));
    hashes[file]=createHash('sha256').update(b).digest('hex');
    return b;
}
const json=file=>JSON.parse(bytes(file+'.json'));
const meta=json('manifest'),finished=json('completion'),summary=json('summary');
const {first,last,scenario}=meta.request;
assert.equal(scenario,'matrix');
const count=last-first+1;
const policies=['blind','cash','intel','lean','open','risk','tech','trust','warm'];
const chapters=['chapter2','chapter3','chapter4'];
const scenes=['natural',...chapters,'stress'];
assert.equal(finished.failed,0);
assert.deepEqual(summary.hard,[]);
assert.equal(finished.count,count*45);
assert.equal(summary.count,finished.count);
assert.deepEqual(summary.range,[first,last]);
assert.deepEqual(summary.inference,{bootstrap:10000,permutations:100000,bootstrapSeed:6121501,
    permutationSeed:6121502,alpha:.05});
const parse=buffer=>{
    // No arbitrary text field is present in a closed, error-free matrix.
    const [header,...records]=buffer.toString('utf8').trimEnd().split(/\r?\n/);
    const columns=header.split(',');
    assert.equal(new Set(columns).size,columns.length);
    return records.map(line=>{
        const fields=line.split(',');
        assert.equal(fields.length,columns.length);
        assert.ok(!line.includes('"'));
        return Object.fromEntries(columns.map((name,i)=>[name,fields[i]]));
    });
};
const raw=existsSync(join(root,'runs.csv'))?bytes('runs.csv'):gunzipSync(bytes('runs.csv.gz'));
const runs=parse(raw),pairs=parse(bytes('pairs.csv'));
assert.equal(runs.length,finished.count);
assert.equal(pairs.length,108);
const groups=new Map(),initials=new Map();
for(const r of runs){
    const key=r.scenario+'/'+r.policy;
    if(!groups.has(key))groups.set(key,new Map());
    const group=groups.get(key),seed=Number(r.seed);
    assert.ok(Number.isInteger(seed)&&seed>=first&&seed<=last);
    assert.ok(!group.has(seed));
    assert.equal(r.error,'');
    group.set(seed,r);
    const start=r.scenario+'/'+seed;
    const id=[r.prefix,r.initial,r.begin,r.from];
    if(initials.has(start))assert.deepEqual(initials.get(start),id,start+' mismatched origin');
    else initials.set(start,id);
    if(!r.initial){
        assert.match(r.reason,/^unreached/);
        assert.equal(r.delta,'');
    }else{
        assert.match(r.initial,/^[a-f0-9]{64}$/);assert.match(r.final,/^[a-f0-9]{64}$/);
        assert.ok(r.delta!==''&&Number.isSafeInteger(+r.delta));
        assert.equal(+r.finish-(+r.begin),+r.delta);
        assert.equal(r.bankrupt,String(r.reason==='bankrupt'));
        if(r.policy==='cash')assert.equal(+r.bids,0);
    }
}
assert.equal(groups.size,45);
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const average=xs=>xs.length?sum(xs)/xs.length:null;
const describe=values=>{
    const n=values.length,ordered=[...values].sort((a,b)=>a-b);
    const middle=Math.floor(n/2);
    return {n,mean:average(values),median:!n?null:n%2?ordered[middle]:(ordered[middle-1]+ordered[middle])/2,
        p10:n?ordered[Math.ceil(n*.1)-1]:null,p90:n?ordered[Math.ceil(n*.9)-1]:null};
};
const measures={};
assert.equal(summary.reports.length,45);
let missing=0;
for(const scene of scenes)for(const policy of policies){
    const key=scene+'/'+policy;
    const rows=Array.from(groups.get(key).values());
    const record=summary.reports.find(x=>x.policy===policy&&x.scenario===scene);
    assert.equal(rows.length,count);
    const valid=rows.filter(row=>row.initial);
    missing+=count-valid.length;
    const by=name=>valid.filter(x=>x[name]!=='').map(x=>+x[name]);
    assert.equal(record.n,valid.length);
    assert.equal(record.requested,count);
    assert.equal(record.missing,count-valid.length);
    const reasons={};
    for(const row of rows)reasons[row.reason]=(reasons[row.reason]??0)+1;
    assert.deepEqual(record.reasons,reasons);
    const bankruptcy=average(valid.map(x=>+(x.bankrupt==='true')));
    const zeroBids=average(valid.map(x=>+(+x.bids===0)));
    assert.equal(record.bankrupt,bankruptcy);
    assert.equal(record.zeroBids,zeroBids);
    for(const [name,stat] of Object.entries(record.distribution))
        assert.deepEqual(stat,describe(by(name)),key+'/'+name);
    const reach=record.reach.map(({chapter,slot,rate})=>{
        const result=describe(by('chapter'+chapter));
        assert.deepEqual(slot,result);
        assert.equal(rate,valid.length?result.n/valid.length:null);
        return {chapter,n:slot.n,median:slot.median};
    });
    measures[key]={n:valid.length,missing:count-valid.length,bankruptcy,zeroBids,reach,
        mean:average(by('delta')),rest:average(by('rest')),restShare:sum(by('rest'))/sum(by('slots'))};
}
assert.equal(missing,summary.missing);
assert.equal(missing,finished.missing);
console.log('Verified 45 groups, same origins, distributions, missing and bankruptcy totals');
function next(x){
    x^=x<<13;
    x^=x>>>17;
    return (x^(x<<5))>>>0;
}
let boot=6121501,permutation=6121502;
function estimate(diff){
    const n=diff.length;
    if(!n)return {low:null,high:null,p:1,extreme:null};
    const sample=Float64Array.from(diff),means=new Float64Array(10000);
    for(let i=0;i<means.length;i++){
        let total=0;
        for(let j=0;j<n;j++){
            boot=next(boot);
            total+=sample[Math.trunc(boot*n/4294967296)];
        }
        means[i]=total/n;
    }
    means.sort();
    let extreme=0;
    const obs=Math.abs(sum(diff));
    for(let i=0;i<100000;i++){
        let total=0;
        for(let j=0;j<n;j++){
            permutation=next(permutation);
            const sign=(permutation>>>31)*2-1;
            total+=sign*sample[j];
        }
        if(Math.abs(total)>=obs)extreme++;
    }
    return {low:means[249],high:means[9749],extreme,p:(extreme+1)/100001};
}
let seq=0;
for(const panel of chapters)for(const [i,a] of policies.entries())for(const b of policies.slice(i+1)){
    const pair=pairs[seq++];
    assert.deepEqual([pair.scenario,pair.a,pair.b],[panel,a,b]);
    const left=groups.get(panel+'/'+a),right=groups.get(panel+'/'+b),diff=[];
    for(let seed=first;seed<=last;seed++){
        const x=left.get(seed),y=right.get(seed);
        if(x.delta!==''&&y.delta!=='')diff.push(+x.delta-(+y.delta));
    }
    const expected={missing:count-diff.length,...describe(diff),...estimate(diff)};
    for(const [name,value] of Object.entries(expected))
        assert.equal(pair[name],value===null?'':String(value),[panel,a,b,name].join('/'));
    if(seq%36===0)console.log('Resampling verified',panel,seq);
}
let peak=0,rejections=0,continueTesting=true;
for(const [rank,pair] of [...pairs].sort((a,b)=>+a.p-(+b.p)).entries()){
    peak=Math.min(1,Math.max(peak,(108-rank)*(+pair.p)));
    continueTesting=continueTesting&&(+pair.p<=.05/(108-rank));
    assert.equal(+pair.adjusted,peak);
    assert.equal(pair.reject,String(continueTesting));
    if(continueTesting)rejections++;
}
assert.equal(rejections,summary.holmRejected);
// A directional screen only. A missing comparison never qualifies, and no
// noninferiority margin or claim of dominance is inferred from a p-value.
const complete=missing===0;
const screen={};
for(const a of policies){
    const opponents=policies.filter(b=>a!==b);
    const defeats={};
    for(const b of opponents){
        const blocks=[];
        for(const scene of scenes){
            const x=measures[scene+'/'+a],y=measures[scene+'/'+b];
            if(x.n!==count||y.n!==count){blocks.push(scene+'/missing');continue}
            if(x.mean<y.mean)blocks.push(scene+'/cash');
            if(x.bankruptcy>y.bankruptcy)blocks.push(scene+'/survival');
            if(x.rest<y.rest)blocks.push(scene+'/rest');
        }
        const favorable=pairs.filter(p=>p.reject==='true'&&(
            (p.a===a&&p.b===b&&+p.mean>0)||(p.a===b&&p.b===a&&+p.mean<0)));
        defeats[b]={blocks,significantCashAdvantages:favorable.map(p=>p.scenario)};
    }
    const outcomes=Object.values(defeats);
    screen[a]={candidate:complete&&outcomes.every(x=>!x.blocks.length)&&
        outcomes.some(x=>x.significantCashAdvantages.length>0),opponents:defeats};
}
const alerts=policies.filter(id=>screen[id].candidate);
mkdirSync(out);
const record={candidate:meta.candidate,range:[first,last],hashes,rows:runs.length,missing,
    pairs:seq,holmRejected:rejections,analysis:summary.inference,complete,measures,screen,alerts};
writeFileSync(join(out,'verified.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log({rows:runs.length,missing,rejections,alerts});
