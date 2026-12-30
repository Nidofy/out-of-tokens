// Compare complete modes and blob IDs, including deleted files. The merged
// first-parent diff for each tree must match that tree's own isolated diff.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';

const git=(...args)=>execFileSync('git',args,{windowsHide:true,maxBuffer:64<<20});
const line=(...args)=>git(...args).toString().trim();
const sha=data=>createHash('sha256').update(data).digest('hex');
const base='d4ef5b4bb975f0aa5fa7fb25a077290f423175c9';
const sources=[
    ['codex/core-0.21.0-m8','ad6f9bd205687e13a9b75a0186a57e55c4f92259',223],
    ['opus/m8-sisters-soul-pack','6a161c13069b323242b5723342f10fc0c5a10019',2],
    ['art/m8-batches-26-30','e0204cd19dbaf1a89f57944a2535b367fa152ec2',944],
    ['carbon/m8-mesh-qol-web','073c68a6cae5dd135cd1cd46ebe1c46d72e4a698',36]
];
export function integrate(){
    const merges=line('rev-list','--merges','--first-parent','--reverse',base+'..f85708db5c6f3fa73cd7046eee304817e18fb1fc').split(/\r?\n/);
    assert.equal(merges.length,4);
    const paths=new Set(),trees=[];
    for(const [i,[branch,commit,count]] of sources.entries()){
        assert.equal(line('merge-base',base,commit),base);
        const parent=merges[i-1]??base,merge=merges[i];
        assert.equal(line('show','-s','--format=%P',merge),parent+' '+commit);
        const diff=(a,b)=>git('diff','--raw','--no-renames','--no-abbrev','-z',a,b);
        const original=diff(base,commit);
        assert.ok(original.equals(diff(parent,merge)),branch);
        const files=git('diff','--name-only','--no-renames','-z',base,commit).toString().split('\0').filter(Boolean);
        assert.equal(files.length,count);
        for(const f of files){
            assert.ok(!paths.has(f),f);
            paths.add(f);
        }
        trees.push({branch,commit,parent,merge,files:count,rawDiffSHA256:sha(original)});
    }
    assert.equal(paths.size,1205);
    const scope='harness/m7/0210/',trajectory=scope+'trajectories-tuned.json.gz';
    const decode=data=>JSON.parse(gunzipSync(data));
    const before=decode(git('show',sources[0][1]+':'+trajectory)),after=decode(readFileSync(trajectory));
    const soul=JSON.parse(readFileSync(scope+'sisters-compatibility.json'));
    assert.equal(soul.standalone.content,before.content);
    assert.equal(soul.node.content,after.content);
    assert.equal(after.rows.length,1114);
    const changed=[];
    assert.deepEqual(before.rows.map(r=>r.name),after.rows.map(r=>r.name));
    for(const [i,row] of after.rows.entries()){
        const old=before.rows[i];
        assert.equal(old.seed,row.seed);
        if(isDeepStrictEqual(old.commands,row.commands)){
            assert.deepEqual(row.hashes,old.hashes);
            continue;
        }
        const first=old.commands.findIndex((x,n)=>!isDeepStrictEqual(x,row.commands[n]));
        const index=first===-1?old.commands.length:first;
        assert.deepEqual(old.hashes.slice(0,index),row.hashes.slice(0,index));
        changed.push({name:row.name,seed:row.seed,before:old.commands.length,after:row.commands.length,
            firstChangedCommand:index+1,priorAction:old.commands[index],currentAction:row.commands[index],
            beforeEnd:old.hashes.at(-1),afterEnd:row.hashes.at(-1)});
    }
    assert.deepEqual(changed.map(x=>x.name),['m8-shop-win-warm']);
    // The trace corpus fixes commands. Policies can also choose new commands
    // after the soul pack is enabled. Compare every matched graduate separately.
    const panels={};
    for(const series of ['rotation-business','rotation-replication']){
        const path=scope+'balance/'+series+'.json.gz';
        const prior=decode(git('show',sources[0][1]+':'+path)).operating;
        const now=decode(readFileSync(path)).operating;
        const identity=({key,policy,startHash})=>[key,policy,startHash];
        assert.deepEqual(now.map(identity),prior.map(identity));
        assert.equal(now.length,2880);
        const counts=Object.fromEntries(Object.keys(now[0]).map(k=>[k,now.filter((r,i)=>r[k]!==prior[i][k]).length]));
        for(const [i,r] of now.entries())if(prior[i].commandHash===r.commandHash)assert.deepEqual(r,prior[i]);
        const deltas=data=>{
            const groups=Object.groupBy(data,r=>r.key);
            assert.equal(Object.keys(groups).length,320);
            return Object.fromEntries(Object.entries(groups).map(([key,rows])=>{
                const gains=new Map(rows.map(r=>[r.policy,r.delta]));
                assert.equal(gains.size,9);
                return [key,gains.get('warm')-gains.get('cash')];
            }));
        };
        const left=deltas(prior),right=deltas(now);
        const reversals=Object.keys(left).filter(k=>Math.sign(left[k])!==Math.sign(right[k]))
            .map(key=>({key,beforeCents:left[key],afterCents:right[key]}));
        const wins=v=>Object.values(v).filter(x=>x>0).length;
        panels[series]={trials:now.length,counts,priorWins:wins(left),wins:wins(right),reversals};
    }
    return {base,trees,uniquePaths:paths.size,overlap:0,identicalMergeDiffs:trees.length,
        bare:soul.standalone,integrated:soul.node,unchanged:after.rows.length-changed.length,changed,panels};
}
if(import.meta.main)console.log(JSON.stringify(integrate(),null,2));
