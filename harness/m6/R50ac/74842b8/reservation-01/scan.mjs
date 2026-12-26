import {gunzipSync} from 'node:zlib';
// Scan tracked inputs at the specified commit, before opening a queue.
// Literal byte counts, checksums, timestamps and standalone RNG cursors are not seeds.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const source=process.argv[2]??'HEAD',file=process.argv[3];
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:128*1024*1024});
const sha=git('rev-parse','--verify',source+'^{commit}').trim();
const intervals=[[280001,281100]];
const ranges=[],hits=[],numeric=[];
const intersects=(a,b)=>intervals.some(([l,h])=>l<=b&&a<=h);
const files=git('ls-tree','-rlz',sha).split('\0').flatMap(entry=>{
    const m=/^\d+ blob (\w+)\s+(\d+)\t(.*)$/.exec(entry);
    return m&&/\.(?:ts|tsx|js|mjs|cjs|md|txt|json|jsonl|csv|(?:jsonl?|csv)\.gz|ps1|ya?ml|toml|rs|html)$/i.test(m[3])
        ?[{id:m[1],bytes:Number(m[2]),name:m[3]}]:[];
});
function* blobs(){
    for(let i=0;i<files.length;){
        const group=[];
        for(let bytes=0;i<files.length&&bytes<16000000;i++){group.push(files[i]);bytes+=files[i].bytes}
        const buffer=execFileSync('git',['cat-file','--batch'],{
            input:group.map(f=>f.id+'\n').join(''),maxBuffer:256*1024*1024
        });
        let start=0;
        for(const {bytes,name} of group){
            start=buffer.indexOf(10,start)+1;
            const payload=buffer.subarray(start,start+bytes);
            yield [name,(name.endsWith('.gz')?gunzipSync(payload):payload).toString('utf8')];
            start+=bytes+1;
        }
    }
}
for(const [name,data] of blobs()){
    for(const m of data.matchAll(/\b(?:28[01][0-9]{3})\b/g)){
        if(intersects(+m[0],+m[0])&&/(?:seed|createInitialState|rng|gameSession|playBot|runBot|随机|种子)/i.test(data.slice(Math.max(0,m.index-80),m.index)))numeric.push([name,m.index,m[0]]);
    }
    for(const m of data.matchAll(/(?:seed(?:s|start|end|_from|_to)?["' ]*[:= ]+\s*\[?|createInitialState\([^,\n]+,\s*|--seed(?:s)?\s+)(\d{1,10})/gi)){
        if(intersects(Number(m[1]),Number(m[1])))hits.push([name,m.index,m[0].slice(-80)]);
    }
    for(const m of data.matchAll(/(\d{4,10})\s*(?:\.\.|–|—|-)\s*(\d{4,10})/g)){
        if(intersects(Number(m[1]),Number(m[2]))&&Number(m[1])<=Number(m[2]))
            ranges.push([name,m.index,m[0]]);
    }
    if(/\.csv$/i.test(name)){
        const [header,...lines]=data.split(/\r?\n/),idx=header.split(',').findIndex(x=>/^"?seed"?$/i.test(x));
        if(idx>=0)lines.forEach((line,i)=>{const seed=Number(line.split(',')[idx]);if(intersects(seed,seed))hits.push([name,'row '+(i+2),seed])});
    }
}
const result={sha,intervals,files:files.length,compressed:files.filter(f=>f.name.endsWith('.gz')).length,hits,ranges,numeric};
console.log(sha,files.length,hits.length,ranges.length,JSON.stringify(result).slice(0,980));
if(file)writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
