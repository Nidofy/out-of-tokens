// Aggregate V8 CPU sample hits, inclusive counts include repeated callers.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const key=process.argv[2];
if(!/^[a-z0-9-]+$/.test(key))throw Error('profile key required');
const root='harness/m7/0210/';
const {nodes,startTime,endTime}=JSON.parse(readFileSync(root+'.scratch/'+key+'.cpuprofile'));
const ids=new Map(nodes.map(n=>[n.id,n])),records=new Map();
function visit(id){
    const {callFrame:f,children=[],hitCount=0}=ids.get(id);
    const where=(f.functionName||'(anonymous)')+' '+f.url.split('/').at(-1)+':'+(f.lineNumber+1);
    const count=hitCount+children.reduce((sum,k)=>sum+visit(k),0);
    const r=records.get(where)??{where,self:0,inclusive:0};
    r.self+=hitCount;r.inclusive+=count;
    records.set(where,r);
    return count;
}
const total=visit(nodes[0].id);
const ranked=metric=>[...records.values()].sort((a,b)=>b[metric]-a[metric]).slice(0,35)
    .map(r=>[r.where,Number((100*r[metric]/total).toFixed(2))]);
const run=root+'.scratch/throughput-'+key+'.json';
const workload=existsSync(run)?JSON.parse(readFileSync(run)):undefined;
const result={key,workload,total,durationMs:Math.round((endTime-startTime)/1000),selfPercent:ranked('self'),inclusivePercent:ranked('inclusive')};
console.log(result.selfPercent.slice(0,18),result.inclusivePercent.slice(0,28));
writeFileSync(root+'profile-'+key+'.json',JSON.stringify(result,null,2)+'\n');
