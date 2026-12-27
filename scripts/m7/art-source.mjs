// Read only the requested runtime wave from the local pinned Git object store.
// No dependency on another checkout or a second copy of the master artwork.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
export const artSource='ac9dac1646cb95b0019ab513b2d325993111ca58';
// The four trial members require the pawn sockets, and Astra needs both outfits.
export const pilotFile=f=>f==='arena/appearance-toppers.json'||f.startsWith('arena/toppers/')||f.includes('gpt_astra_star');
export function readWave(root,batches,wave,pilot=false){
    const blob=names=>{
        const payload=execFileSync('git',['cat-file','--batch'],{cwd:root,maxBuffer:32<<20,
            input:names.map(n=>artSource+':'+n+'\n').join('')});
        let off=0;
        return names.map(name=>{
            const start=payload.indexOf(10,off)+1;
            const len=Number(payload.toString('ascii',off,start-1).match(/ blob (\d+)$/)?.[1]);
            if(!Number.isSafeInteger(len))throw Error('Missing M7 source '+name);
            const bytes=payload.subarray(start,start+len);off=start+len+1;
            return bytes;
        });
    };
    const folder=b=>'art/art-batch-'+b+'/';
    const records=blob(batches.map(b=>folder(b)+'manifest.json'));
    const manifests=Object.fromEntries(records.map((bytes,i)=>[batches[i],JSON.parse(bytes)]));
    const requested=batches.flatMap(b=>manifests[b].runtime.filter(a=>wave==='all'||a.wave<=wave||pilot&&pilotFile(a.file))
        .map(a=>({path:folder(b)+'runtime/'+a.file,expected:a.sha256})));
    const bytes=blob(requested.map(r=>r.path));
    const files=new Map(requested.map(({path,expected},i)=>{
        if(createHash('sha256').update(bytes[i]).digest('hex')!==expected)throw Error('M7 source changed '+path);
        return [path,bytes[i]];
    }));
    return {manifests,read:(b,f)=>files.get(folder(b)+'runtime/'+f)};
}
