import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {loadReference,reference,preBalance,corpusFile,controlModules} from './reference-engine.mjs';
import {initialize,trace} from './trace-probe.mjs';
const root='harness/m7/0210/',c=loadCityCandidate();
const {engine}=await loadReference();
initialize(c);
function randomRun(seed){
    // Test-driver entropy is separate from all domain streams. Only accepted
    // steps enter this replay corpus. No actions from an old formal queue.
    let n=seed,s=engine.createInitialState(c,seed);
    const pick=k=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return Math.floor(n/4294967296*k);};
    const commands=[],one=list=>list[pick(list.length)];
    const total=24+pick(17);
    for(let i=0;i<total;i++){
        const options=[{type:'advance'}];
        if(s.pending){
            const card=c.events.find(e=>e.id===s.pending.card);
            const choices=card.choices.flatMap((x,k)=>x.cost<=Math.max(s.cash,0)?[k]:[]);
            options.unshift({type:'choose',index:one(choices)});
        }else{
            const posted=s.jobs.filter(j=>j.status==='posted');
            const active=s.jobs.filter(j=>['accepted','working','review','waiting'].includes(j.status));
            const review=active.find(j=>j.status==='review'),open=active.find(j=>j.status==='accepted');
            if(review)options.unshift({type:!review.reworked&&pick(6)===0?'rework':'deliver',job:review.id},{type:'deliver',job:review.id});
            if(open){
                const ids=['qwen','llama','bluewhale'],a=one(ids);
                const team=[{character:a,role:'worker',mode:a==='bluewhale'?'cloud':'local'}];
                if(pick(2)){
                    const b=one(ids.filter(x=>x!==a));
                    team.push({character:b,role:one(['reviewer','worker']),mode:b==='bluewhale'?'cloud':'local'});
                }
                options.unshift({type:'assign',job:open.id,team});
            }else if(!active.length&&posted.length){
                const j=one(posted);
                options.unshift({type:'accept',job:j.id});
                if(j.hidden&&pick(2))options.unshift({type:'clarify',job:j.id,character:one(s.actors).id});
            }
            const kind=pick(15);
            if(kind===0)options.unshift({type:'staff',action:'outfit',character:'qwen',outfit:one(['base','academy','season_spring'])});
            if(kind===1)options.unshift({type:'staff',action:'accessory',character:one(s.actors).id,accessory:one([null,'acc_bluelight_glasses'])});
            if(kind===2)options.unshift({type:'office',action:'decorTheme',era:one(['garage','auto','studio','agi']),
                vinylTrack:one(['auto','daylight_lofi','midnight_rhodes','jade_canal','agi_pulse'])});
            if(kind===3)options.unshift({type:'buy',amount:pick(40)+1});
            if(kind===4&&s.absoluteSlot%4>=2)options.unshift({type:'overtime',character:one(s.actors).id});
            if(kind===5&&posted.length)options.unshift({type:'reject',job:one(posted).id});
            if(kind===6)options.unshift({type:'campaign',action:'visit',id:one(['workshop','library','canteen'])});
        }
        for(const cmd of options){
            const result=engine.dispatchCommand(s,cmd,c);
            if(result.error)continue;
            commands.push(cmd);s=result.state;break;
        }
        assert.equal(commands.length,i+1);
    }
    return {name:'random-'+seed,seed,commands};
}
const quick=process.argv.includes('--quick');
const rows=Array.from({length:quick?4:1024},(_,i)=>randomRun(713001+i));
const originals=JSON.parse(gunzipSync(readFileSync(root+'native-sources.json.gz')));
for(const [key,raw] of originals){
    if(!key.startsWith('0.19.1/')||key.endsWith('metro-success')||preBalance&&key.endsWith('champions-26'))continue;
    const {seed,commands}=JSON.parse(raw);
    if(quick&&commands.length>256)continue;
    const name=key.split('/')[1];
    if(['bridge-sun','bridge-gale','soccer-press','tron-corner','tactics-swap','boss-partners'].includes(name)){
        let s=engine.createInitialState(c,seed);
        for(const cmd of commands)s=engine.dispatchCommand(s,cmd,c).state;
        const arena=engine.arenaView(s,c);
        for(const {move} of arena.moves)rows.push({name:name+'-'+move,seed,commands:[...commands,
            {type:'arena',action:'play',id:arena.halftime.id,move}]});
    }else rows.push({name,seed,commands});
}
// Additional identical forks on the final rule set: a real 26-actor long
// route, bidding at all three positions and a negative-cash bridge loan.
if(!preBalance&&!quick){
    const styles=JSON.parse(gunzipSync(readFileSync(root+'balance/styles.json.gz')));
    const sample=styles.rows.find(r=>r.flipped);
    const prefix=styles.starts.find(r=>r.seed===sample.seed).commands.slice(0,sample.prefix);
    for(const arm of sample.arms)rows.push({name:'demo-'+arm.style,seed:sample.seed,commands:[...prefix,...arm.commands]});
    const advance={type:'advance'};
    rows.push({name:'credit',seed:730133,commands:[...Array(56).fill(advance),{type:'loan',amount:5000},
        ...Array(28).fill(advance)]});
    const cases=new Map(rows.map(r=>[r.name,r]));
    // The archived itinerary still addresses public notice #3 at slot 132.
    // Keep the original step and prove the exact rejection is a no-op.
    const week=cases.get('week');
    const index=427,cmd=week.commands[index];
    assert.deepEqual([cmd.action,cmd.tenderId],['start-demo','city:1:3']);
    week.reject={index,error:'STALE_TENDER'};
    let s=engine.createInitialState(c,week.seed);
    for(const command of week.commands.slice(0,index)){
        const result=engine.dispatchCommand(s,command,c);
        assert.equal(result.error,null);
        s=result.state;
    }
    const live=Object.values(s.campaign.city.tenders).filter(t=>t.kind==='public'&&t.status==='open');
    assert.equal(live.length,1);
    const valid={...cmd,tenderId:live[0].id,expectedVersion:live[0].version};
    rows.push({name:'week-current',seed:week.seed,commands:week.commands.with(index,valid)});
    const monday=week.commands.slice();
    monday.splice(index,1);
    for(const command of monday.slice(index,431)){
        const result=engine.dispatchCommand(s,command,c);
        assert.equal(result.error,null);
        s=result.state;
    }
    const bid=Object.values(s.campaign.city.tenders).find(t=>t.kind==='public'&&t.status==='open'&&t.postedAt===133);
    assert.ok(bid);
    monday.splice(431,0,{...cmd,tenderId:bid.id,expectedVersion:bid.version});
    rows.push({name:'week-monday',seed:week.seed,commands:monday});
    const wardrobe=JSON.parse(gunzipSync(readFileSync(root+'balance/wardrobe.json.gz')));
    rows.push({name:'wardrobe',...wardrobe});
    // Preserve every historical named stream except the re-issued wardrobe
    // mission. A new style reversal is additional evidence, never a substitute.
    const old=JSON.parse(gunzipSync(readFileSync('harness/m7/0201/trajectories-tuned.json.gz')));
    const prior=old.rows.slice(1024).map(({name,commands,seed})=>({name,commands,seed}));
    assert.equal(hash(prior),'0eca9d8033f2e182f2965e89788e6f80b3e3a90d8de6d6d41d573fdbfe96b8c2');
    for(const oldRow of prior){
        if(oldRow.name==='wardrobe')continue;
        const item=rows.find(x=>x.name===oldRow.name);
        if(item.name.startsWith('demo-')&&hash(item)!==hash(oldRow)){
            rows.push({...item,name:'m8-'+item.name});
            Object.assign(item,oldRow);
        }
        assert.deepEqual({name:item.name,seed:item.seed,commands:item.commands},oldRow);
    }
    const before=old.rows.slice(0,1024);
    const input=({name,commands,seed})=>({name,commands,seed});
    assert.equal(hash(before.map(input)),'3e299b26ceceeb69bf79a75b61a43ffbf329e17be0ac19575afb25fafe59151e');
    const changed=before.filter((r,i)=>hash(r.commands)!==hash(rows[i].commands));
    assert.deepEqual(changed.map(x=>x.seed),[713267,713641,713905]);
    // Retain all 1,024 prior random inputs. Two old commands now reject
    // atomically, and the legacy wardrobe prefix ends at its obsolete seal.
    const rejects={713641:{index:36,error:'NOT_READY'},713905:{index:27,error:'REWORK_AVAILABLE'}};
    for(const x of changed)rows.push({...input(x),name:'old-'+x.name,...(rejects[x.seed]?{reject:rejects[x.seed]}:{})});
    const sealed=prior.find(x=>x.name==='wardrobe');
    rows.push({name:'old-wardrobe-seal',seed:sealed.seed,commands:sealed.commands.slice(0,825),
        reject:{index:824,error:'NOT_SEALABLE'}});
    const data=name=>JSON.parse(gunzipSync(readFileSync(root+'balance/'+name+'.json.gz')));
    for(const {name,seed,commands} of [...data('flagship-routes'),...data('m8').traces])
        rows.push({name:'m8-'+name,seed,commands});
    assert.equal(new Set(rows.map(x=>x.name)).size,rows.length);
}
// Prepare the exact input stream so independent runtimes can work
// concurrently with the reference. Never publish a hash-free corpus.
if(process.argv.includes('--plan')){
    assert.ok(!quick&&!preBalance);
    writeFileSync(root+'.scratch/plan.json.gz',gzipSync(JSON.stringify({reference,controlModules,content:hash(c),rows})));
    process.exit(0);
}
for(const [i,row] of rows.entries()){
    if(i%100===0||i>=1024)console.log(row.name,row.commands.length);
    row.hashes=await trace(row,'reference',engine);
    assert.equal(row.commands.length,row.hashes.length);
}
const result={reference,controlModules,content:hash(c),rows};
const file=root+corpusFile;
console.log({rows:rows.length,commands:rows.reduce((n,r)=>n+r.commands.length,0),digest:hash(rows.map(r=>r.hashes))});
if(!quick){
    if(process.argv.includes('--write'))writeFileSync(file,gzipSync(JSON.stringify(result),{level:9}));
    else assert.deepEqual(result,JSON.parse(gunzipSync(readFileSync(file))));
}
