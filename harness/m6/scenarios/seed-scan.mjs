// Scan tracked inputs at the specified commit, before opening a queue.
// Literal byte counts, checksums, timestamps and standalone RNG cursors are not seeds.
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const source=process.argv[2]??'HEAD',file=process.argv[3];
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:128*1024*1024});
const sha=git('rev-parse','--verify',source+'^{commit}').trim();
if(process.argv.length>5||process.argv[4]&&process.argv[4]!=='--replication')throw Error('SCAN_OPTIONS');
const intervals=process.argv[4]?[[280001,281100]]:[[260001,260300],[261001,261200],[270001,271000],[280001,281100]];
const compressed=name=>/\.gz$/i.test(name);
const tables=[],ranges=[],hits=[],numeric=[];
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
            yield [name,(compressed(name)?gunzipSync(payload):payload).toString('utf8')];
            start+=bytes+1;
        }
    }
}
// Parse complete CSV records. Commas, doubled quotes and line breaks in a
// quoted field must not change which cell supplies the registered seed.
function* csv(data){
    let row=[],field='',quoted=false;
    if(data.charCodeAt(0)===0xfeff)data=data.slice(1);
    for(let i=0;i<data.length;i++){
        const ch=data[i];
        if(quoted){
            if(ch==='"'&&data[i+1]==='"'){field+='"';i++}
            else if(ch==='"')quoted=false;
            else field+=ch;
        }else if(ch==='"'&&!field)quoted=true;
        else if(ch===','){row.push(field);field=''}
        else if(ch==='\r'||ch==='\n'){
            row.push(field);
            if(row.length>1||field!=='')yield row;
            row=[];field='';
            if(ch==='\r'&&data[i+1]==='\n')i++;
        }else field+=ch;
    }
    if(quoted)throw Error('UNCLOSED_CSV_FIELD');
    if(field!==''||row.length)yield [...row,field];
}
function scanColumns(name,data){
    const rows=csv(data),head=rows.next().value??[];
    const indices=head.flatMap((key,i)=>key.trim().toLowerCase()==='seed'?[i]:[]);
    let count=0,values=0;
    if(indices.length)for(const fields of rows){
        count++;
        if(fields.length!==head.length)throw Error('CSV_WIDTH '+name+' row '+(count+1));
        for(const i of indices){
            const text=fields[i].trim();
            if(!text)continue;
            const seed=Number(text);
            if(!Number.isSafeInteger(seed))throw Error('INVALID_SEED_FIELD '+name+' row '+(count+1));
            values++;
            if(intersects(seed,seed))hits.push([name,'row '+(count+1),seed]);
        }
    }
    tables.push({name,indices,count,values});
}
for(const [name,data] of blobs()){
    for(const m of data.matchAll(/\b(?:260\d{3}|261\d{3}|270\d{3}|271000|28[01]\d{3})\b/g)){
        if(intersects(+m[0],+m[0])&&/(?:seed|createInitialState|rng|gameSession|playBot|runBot|随机|种子)/i.test(data.slice(Math.max(0,m.index-80),m.index)))numeric.push([name,m.index,m[0]]);
    }
    for(const m of data.matchAll(/(?:seed(?:s|start|end|_from|_to)?["' ]*[:= ]+\s*\[?|createInitialState\([^,\n]+,\s*|--seed(?:s)?\s+)(\d{1,10})/gi)){
        if(intersects(Number(m[1]),Number(m[1])))hits.push([name,m.index,m[0].slice(-80)]);
    }
    for(const m of data.matchAll(/(\d{4,10})\s*(?:\.\.|–|—|-)\s*(\d{4,10})/g)){
        if(intersects(Number(m[1]),Number(m[2]))&&Number(m[1])<=Number(m[2]))
            ranges.push([name,m.index,m[0]]);
    }
    if(/\.csv(?:\.gz)?$/i.test(name))scanColumns(name,data);
}
const result={sha,intervals,files:files.length,compressed:files.filter(f=>compressed(f.name)).length,tables,hits,ranges,numeric};
console.log(sha,files.length,hits.length,ranges.length,JSON.stringify(result).slice(0,980));
if(file)writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
