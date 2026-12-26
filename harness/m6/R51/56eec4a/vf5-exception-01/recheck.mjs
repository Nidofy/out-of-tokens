// Single, expressly authorized extra c68541d residence after the original
// control's frame fault. Preserve both records. Never sample another product.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {host,prepare,serve,sha,json,openWindow} from '../../../../phase2/vf5-local.mjs';
import {inspect,compare} from '../../../../phase2/vf5-metrics.mjs';
import {sample} from '../../../../phase2/vf5-sample.mjs';
import {residencyVerdict} from '../../../qualification/vf5-long.mjs';
import {checkSession} from '../../../qualification/vf5-session.mjs';

const dir='harness/m6/R51/56eec4a/vf5-exception-01',source='harness/m6/R51/56eec4a/vf5-322b641cb35068ea311a';
const candidate='56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12',record='2c1af1a548e85861dd5286be166af8ed6850472b';
const protocolSha='325ac66a32b8793799866388b092faa5f8b5fe88c33046b4b2d331661b6eea5c';
const [action,pin]=process.argv.slice(2);
assert.ok(['register','check','run','verify'].includes(action));
assert.equal(process.argv.length,action==='register'?3:4);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const hash=f=>sha(readFileSync(f));
const load=f=>json(join(dir,f+'.json'));
const put=(f,obj)=>writeFileSync(join(dir,f+'.json'),JSON.stringify(obj)+'\n',{flag:'wx',flush:true});
const old=f=>json(join(source,f+'.json'));
const stage='long-c68541d';
assert.equal(resolve(dir),import.meta.dirname);
assert.equal(hash(join(source,'protocol.json')),protocolSha);
const {frozen}=old('protocol');
assert.equal(frozen.root,source);
assert.equal(frozen.limits.longPerProduct,1);
assert.equal(frozen.inputs.current.sha,candidate);
assert.equal(frozen.inputs.current.productionHash,'322b641cb35068ea311af2f41e72f0a7f52060d86d3e3e2bbc4ccd758f730424');
assert.equal(frozen.runner,hash('harness/m6/qualification/vf5-round.mjs'));
assert.equal(frozen.postProcessor,hash('harness/m6/qualification/vf5-long.mjs'));
for(const [f,d] of Object.entries(frozen.tools))
    assert.equal(sha(readFileSync(f,'utf8').replaceAll('\r\n','\n')),d,f);
for(const [v,b] of Object.entries(frozen.inputs))assert.equal(hash(join(frozen.build,v+'.json')),b.inventory,v);
const prior={};
const first=Array.from({length:36},(_,i)=>old('first/'+(i+1)));
checkSession(old,'first',protocolSha,frozen.environment,first);
assert.deepEqual(compare(first),old('first/verdict'));
assert.ok(old('first/verdict').pass&&!existsSync(join(source,'confirm')));
for(const path of ['long-current',stage]){
    const x=old(path+'/1');
    checkSession(old,path,protocolSha,frozen.environment,[x]);
    const v=await residencyVerdict(x);
    assert.deepEqual(v,old(path+'/verdict'));
    assert.equal(old(path+'/start').head,record);
    if(path===stage){
        assert.equal(v.pass,false);
        assert.deepEqual(v.inspection.faults,['frames']);
    }else assert.equal(v.pass,true);
}
for(const file of readdirSync(source,{recursive:true,withFileTypes:true})
    .filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name)).sort())
    prior[relative(source,file).replaceAll('\\','/')]=hash(file);
const policy={
    candidate,record,protocolSha,source,prior,stage,
    script:hash(new URL(import.meta.url)),checkSession:hash('harness/m6/qualification/vf5-session.mjs'),
    authority:'2026-12-26 允许额外复验一次基线，保留原记录',
    limit:1,version:'c68541d',scenario:'twelve',seconds:605,
    gate:'Same environment, same mandatory current/standard preflight. Check display pacing on a separate blank page for 75s beforehand.',
    outcome:'Report the supplemental result on its own. No replacement of any recorded row, no new short round or candidate residence.'
};
if(action==='register'){
    assert.equal(git('rev-parse','HEAD'),record);
    assert.equal(git('rev-parse','HEAD^'),candidate);
    assert.ok(!existsSync(join(dir,stage)));
    put('authorization',{at:host(),policy});
    console.log('Authorization',hash(join(dir,'authorization.json')),'prior files',Object.keys(prior).length);
}else{
    assert.equal(hash(join(dir,'authorization.json')),pin);
    assert.deepEqual(load('authorization').policy,policy);
    if(action==='run'||action==='check'){
        assert.equal(git('rev-parse','HEAD'),record);
        assert.equal(git('rev-parse','HEAD^'),candidate);
        git('diff','--exit-code',candidate,'--','apps','packages','content','art','scripts','harness/phase2','harness/m6/qualification');
        assert.equal(git('log','--all','--full-history','-1','--format=%H','--',dir+'/'+stage),'');
        assert.ok(!existsSync(join(dir,stage)),'Extra baseline already consumed');
        const {material}=prepare(frozen.build);
        console.log('Pinned snapshots verified',Object.keys(prior).length);
        if(action==='run')await run(material);
    }
    if(action==='verify'||action==='run'){
        const row=load(stage+'/1'),start=load(stage+'/start');
        assert.equal(start.head,record);
        assert.equal(start.authorization,pin);
        assert.equal(start.original,protocolSha);
        assert.ok(row.long&&row.version==='c68541d'&&row.scenario==='twelve');
        assert.ok(!Object.values(prior).includes(hash(join(dir,stage,'1.json'))));
        checkDisplay(load(start.id+'-display'));
        checkSession(load,stage,pin,frozen.environment,[row]);
        const verdict=await residencyVerdict(row);
        assert.deepEqual(verdict,load(stage+'/verdict'));
        console.log('Recalculated',JSON.stringify({...verdict,windows:verdict.windows?.length}));
        if(!verdict.pass)process.exitCode=1;
    }
}
function checkDisplay(data){
    assert.ok(data.visible&&data.focus&&!data.changes.length&&data.elapsed>=75000);
    assert.ok(data.intervals.length>=180&&data.intervals.every(x=>x>0&&x<250));
}
async function run(material){
    // No concurrent matrix, study, pack or replay work in either preflight or sampling.
    const file='../artifacts/m6-017-formal/completion.json';
    assert.equal(json(file).count,45000);
    assert.ok(!existsSync('harness/m6/openings/formal-study.json'));
    const server=await serve(material);
    const id=stage+'-'+randomUUID().slice(0,8);
    let win,cleanup={};
    try{
        win=await openWindow(false);
        const {env,page}=win,base=frozen.environment;
        for(const k of ['node','windows','cpu','threads','ram','playwright','browser','headless'])
            assert.equal(env[k],base[k],k);
        assert.equal(env.original.reduce,base.original.reduce);
        await page.setContent('<html lang="zh-CN"><title>显示状态预检</title><body style="font:20px sans-serif;color:#edf2f8;background:#182137;padding:4rem"><h2>算力城 · 前台显示预检</h2><p>等待显示刷新稳定，随后进入基线复验。</p><progress max="75"></progress></body></html>');
        const display=await page.evaluate(()=>new Promise(resolve=>{
            const start=performance.now(),intervals=[],changes=[];
            let previous=start,done=false;
            for(const type of ['blur','visibilitychange']){
                const target=type==='blur'?window:document;
                target.addEventListener(type,()=>changes.push([type,performance.now()]));
            }
            function finish(){
                if(done)return;
                done=true;
                resolve({elapsed:performance.now()-start,intervals,changes,
                    visible:document.visibilityState==='visible',focus:document.hasFocus()});
            }
            function tick(){
                if(done)return;
                const t=performance.now();
                if(t>previous)intervals.push(t-previous);
                previous=t;
                document.querySelector('progress').value=Math.floor((t-start)/1000);
                if(t-start>=75000)finish();else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
            setTimeout(finish,80000);
        }));
        put(id+'-display',display);
        checkDisplay(display);
        console.log('Display ready',display.intervals.length);
        const preflight=await sample(win,server,'current','standard');
        put(id+'-preflight',preflight);
        const gate=inspect(preflight);
        console.log('Preflight',JSON.stringify(gate));
        assert.ok(gate.valid);
        mkdirSync(join(dir,stage));
        put(stage+'/start',{when:host(),id,head:git('rev-parse','HEAD'),protocol:pin,authorization:pin,
            original:protocolSha,port:server.port,preflight:id+'-preflight',env});
        const progress=p=>console.log(new Date().toISOString(),p.elapsed,p.frames,p.count,p.env.visibility,p.env.focus);
        const row=await sample(win,server,'c68541d','twelve',{long:true,progress});
        put(stage+'/1',row);
        put(stage+'/verdict',await residencyVerdict(row));
    }finally{
        try{if(win)cleanup=await win.close()}finally{await server.close();put(id+'-cleanup',{...cleanup,closedPort:server.port,host:host()})}
    }
}
