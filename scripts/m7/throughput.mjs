// Single-thread X02 workload. No M6 queue access, no warm-up results substituted.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {platform,cpus} from 'node:os';
import {createHash} from 'node:crypto';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {timedCash} from '../../apps/sim-cli/dist/city-panel.js';

const scratch=process.argv.includes('--scratch');
const [name='after',count='1000',start='721001']=process.argv.slice(2).filter(x=>x!=='--scratch');
const first=Number(start),n=Number(count),last=first+n-1;
const registry=JSON.parse(readFileSync('harness/m7/seed-registry.json'));
if(!/^[a-z0-9-]+$/.test(name)||!Number.isSafeInteger(n)||!Number.isSafeInteger(first)||n<=0||
    !registry.queues.some(q=>['train','validation'].includes(q.purpose)&&first>=q.first&&last<=q.last))throw Error('M7_RANGE');
const c=loadCityCandidate();
const digest=createHash('sha256'),batches=[];
let commands=0,bankrupt=0,slots=0,crises=0,computeMs=0,batch=0;
const now=performance.now();
for(let seed=first;seed<=last;seed++){
    const begin=performance.now();
    const r=timedCash(c,seed);
    const duration=performance.now()-begin;
    computeMs+=duration;
    batch+=duration;
    if(r.error||!['limit','bankrupt'].includes(r.reason)||!r.score||!r.endHash)throw Error(JSON.stringify([seed,r.error,r.reason]));
    commands+=r.commands.length;
    bankrupt+=Number(r.reason==='bankrupt');
    slots+=r.score.to;
    crises+=r.score.crises;
    digest.update(r.endHash);
    if((seed-first+1)%100===0||seed===last){
        batches.push(Math.round(batch));
        console.log(seed,Math.round(computeMs),r.endHash);
        batch=0;
    }
}
const report={engineVersion,content:c.version,contentHash:hash(c),rulesHash:hashRules(c),node:process.version,os:platform(),cpu:cpus()[0].model,
    threads:1,first,last,n,policy:'cash',scenario:'natural',days:60,commands,slots,bankrupt,crises,
    computeMs:Math.round(computeMs),wallMs:Math.ceil(performance.now()-now),batchesMs:batches,
    endHashDigest:digest.digest('hex')};
console.log(report);
const folder='harness/m7/0210/'+(scratch?'.scratch/':'');
if(scratch)mkdirSync(folder,{recursive:true});
writeFileSync(folder+'throughput-'+name+'.json',JSON.stringify(report,null,2)+'\n');
