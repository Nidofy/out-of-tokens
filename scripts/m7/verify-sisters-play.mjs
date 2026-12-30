// Integration rehearsal only. Both the base and the candidate stay in memory.
// Compare final states on the frozen standalone sequences. A different final
// state is useful information and is not a cross-runtime determinism error.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {engineVersion,createInitialState,dispatchCommand,runIsolated,getViewModel,forecastAssignment,settlement,explainDuos} from '../../packages/oot-core/dist/index.js';
import {loadCityCandidate,applySistersSoulPack} from '../../packages/oot-content/dist/index.js';
import {hash,hashRules,convertLegacyNode} from '../../packages/oot-persistence/dist/index.js';
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {continueImport} from './continue-import.mjs';
import {inheritanceCases} from './inheritance-cases.mjs';

import {graduation} from './balance-kit.mjs';
import {compareBranches} from './sisters-probe.mjs';
import {runBrowsers} from './browser-core.mjs';

const write=process.argv.includes('--write');
const args=process.argv.slice(2).filter(k=>k!=='--write');
assert.ok(args.length<=1&&!args[0]?.startsWith('--'));
const root='harness/m7/0210/';
const read=name=>JSON.parse(readFileSync(root+name+'.json'));
const zipped=name=>JSON.parse(gunzipSync(readFileSync(root+name+'.json.gz')));
const source=read('sisters-compatibility');
const packText=readFileSync(resolve(args[0]??'.','content/campaign/m8-sisters-soul.json'));
const fileHash=createHash('sha256').update(packText).digest('hex');
assert.equal(fileHash,source.sourceSHA256);
const base=loadCityCandidate();
const prior=zipped('trajectories-tuned');
assert.ok([source.node.content,source.standalone.content].includes(hash(base)));
assert.equal(prior.content,hash(base));
const pack=JSON.parse(packText);
const c=hash(base)===source.node.content?base:applySistersSoulPack(structuredClone(base),pack);
assert.deepEqual({content:hash(c),rules:hashRules(c)},source.node);
const changed=[],records=[],errors=[];
function test({name,seed,commands,reject},target){
    let cursor=0;
    try{
        const end=runIsolated(createInitialState(c,seed),c,s=>{
            if(reject&&cursor===reject.index){
                const r=dispatchCommand(s,commands[cursor++],c);
                assert.equal(r.error,reject.error);
                assert.equal(r.state,s);
                assert.equal(r.events.length,0);
            }
            return cursor===commands.length?null:{input:commands[cursor++]};
        });
        assert.equal(cursor,commands.length);
        const final=hash(end);
        records.push([name,final]);
        if(final!==target)changed.push(name);
    }catch(e){
        errors.push({name,cursor,error:e.message.slice(0,120)});
    }
}
for(const row of prior.rows)test(row,row.hashes.at(-1));
for(const row of zipped('boundaries'))test(row,row.final.digest);
assert.deepEqual(errors,[]);
assert.equal(records.length,1138);
assert.deepEqual(changed,[]);
const starts=read('inheritance').results,steps=read('continuations').results,results=[];
for(const [name,text] of inheritanceCases()){
    const {converted,state}=await convertLegacyNode(c,text);
    const s=new GameSession(c,730002);
    await s.importSave(converted);
    const end=await continueImport(c,s),saved=starts.find(t=>t.name===name);
    assert.equal(saved.sourceHash,end.sourceHash);
    assert.equal(saved.targetHash,hash(state));
    assert.deepEqual(end.commands,steps[name].commands);
    results.push([name,hash(state),end.stateHash,end.receiptHash,end.stateHash===steps[name].stateHash]);
}
assert.equal(results.length,81);
assert.ok(results.every(r=>r.at(-1)));
console.log('End states match for',records.length,'routes and',results.length,'source saves');

const sisters=Object.keys(pack.barks),campaign=(action,id,target)=>({type:'campaign',action,id,...(target===undefined?{}:{target})});
const commands=[],stories=[],chats=[],duos=[];
const advance={type:'advance'};
const choice=s=>({type:'choose',index:c.events.find(e=>e.id===s.pending.card).choices.findIndex(a=>!a.cost)});
let live;
function* daytime(){
    while(live.absoluteSlot%4>=2||live.pending)yield live.pending?choice(live):advance;
}
function* afterHours(){
    yield campaign('visit','workshop');
    yield* daytime();
    const unread=getViewModel(live,c).living.threads;
    for(const def of pack.threads){
        const t=unread.find(t=>t.id===def.id);
        assert.deepEqual(t.messages,def.messages);
        yield campaign('chat-reply',def.id,'0');
        assert.equal(live.campaign.chatLog[def.id],0);
        chats.push(def.id);
    }
    const storyDefs=c.campaign.stories.filter(t=>sisters.includes(t.character));
    for(let shift=0;shift<55;shift++){
        yield* daytime();
        let active=0;
        for(const id of sisters){
            const r=live.campaign.relations[id];
            if(r.stories.length>=4)continue;
            active++;
            const next=storyDefs.find(t=>t.character===id&&!r.stories.includes(t.id));
            if(r.affinity>=next.affinity){
                const affinity=r.affinity;
                yield campaign('story',next.id,'0');
                assert.ok(live.campaign.relations[id].stories.includes(next.id));
                stories.push({id:next.id,affinity,gate:next.affinity});
            }else{
                const gap=next.affinity-r.affinity;
                yield campaign(gap%5&&gap>=3?'chat':'gift',id);
            }
        }
        if(!active)break;
        yield advance;
    }
    assert.equal(stories.length,56);
    assert.ok(stories.filter(t=>t.gate===40).every(t=>t.affinity===40));
}
function fullPlay(start,sequence){
    return runIsolated(start,c,state=>{
        live=state;
        const {done,value}=sequence.next();
        if(done)return null;
        commands.push(value);
        assert.ok(commands.length<2500);
        return {input:value};
    });
}

function* pairings(d){
    const ids=d.actors,anchor=ids.includes('bluewhale')?'qwen':'bluewhale';
    const team=ids.map(character=>({character,role:'worker',mode:d.bonus.mode??'cloud'}));
    team.push({character:anchor,role:'reviewer',mode:'local'});
    const jobs=[];
    yield* daytime();
    if(live.campaign.scene!=='workshop')yield campaign('visit','workshop');
    yield {type:'staff',action:'roster',front:team.map(m=>m.character),aides:[]};
    for(let k=0;k<12&&jobs.filter(j=>j.delivered).length<2;k++){
        if(live.purchased<1200)yield {type:'buy',amount:2000};
        let offer;
        for(let tries=0;tries<60;tries++){
            if(live.pending){yield choice(live);continue;}
            if(live.absoluteSlot%4===0){
                const available=live.jobs.filter(j=>j.status==='posted'&&!j.handover&&!j.cityTerms);
                offer=available.map(j=>({j,t:c.commissions.find(t=>t.id===j.template)}))
                    .filter(({t})=>!t.offerOnly&&(t.phases??1)===1&&t.workload<=45)
                    .sort((a,b)=>(a.t.qualityLines?.[0]??60)-(b.t.qualityLines?.[0]??60))[0];
                if(offer)break;
            }
            yield advance;
        }
        assert.ok(offer);
        const job=offer.j.id,at=()=>live.jobs.find(j=>j.id===job);
        yield {type:'accept',job};
        yield {type:'assign',job,team};
        for(let n=0;n<80&&!['delivered','breached'].includes(at().status);n++){
            if(live.pending)yield choice(live);
            else if(at().status==='review')yield {type:settlement(live,c,at()).canRework?'rework':'deliver',job};
            else yield advance;
        }
        jobs.push({job,template:at().template,quality:at().quality,delivered:at().status==='delivered'});
        while(live.pending||live.absoluteSlot%4!==0||team.some(m=>live.actors.find(a=>a.id===m.character).busyUntil>live.absoluteSlot)){
            yield live.pending?choice(live):advance;
        }
    }
    assert.equal(jobs.filter(j=>j.delivered).length,2);
    const view=getViewModel(live,c).living.duos.find(r=>r.id===d.id);
    assert.ok(view.canUnlock,JSON.stringify({view,scene:live.campaign.scene}));
    yield campaign('duo',d.id);
    assert.ok(live.campaign.duos.includes(d.id));
    const at=live.absoluteSlot,kind=d.bonus.kind,clarify=kind==='clarify';
    let offer;
    for(let k=0;k<140;k++){
        if(live.absoluteSlot%4===0&&!live.pending){
            offer=live.jobs.find(j=>j.status==='posted'&&!j.handover&&!j.cityTerms&&(!clarify||j.hidden>0)&&
                (!d.bonus.category||c.commissions.find(t=>t.id===j.template).category===d.bonus.category));
            if(offer)break;
        }
        yield live.pending?choice(live):advance;
    }
    assert.ok(offer,d.id);
    const {id:job,template}=offer;
    const actual=()=>live.jobs.find(j=>j.id===job);
    const effect=explainDuos(live,c,job,team).find(x=>x.duoId===d.id);
    assert.equal(effect.reason,clarify?'duo-clarification-only':'duo-active');
    const example={job,template,kind,at:live.absoluteSlot,reason:effect.reason};
    if(clarify){
        const view=getViewModel(live,c),card=view.jobs.find(j=>j.id===job);
        const actor=ids.map(id=>view.actors.find(a=>a.id===id)).sort((a,b)=>a.clarifyChance-b.clarifyChance)[0];
        const chance=card.clarifyByActor[actor.id];
        assert.ok(Math.abs(chance-Math.min(1,actor.clarifyChance+d.bonus.value))<1e-9);
        const prior=offer.hidden;
        yield {type:'clarify',job,character:actor.id};
        Object.assign(example,{character:actor.id,baseChance:actor.clarifyChance,chance,revealed:prior-actual().hidden});
    }else{
        yield {type:'accept',job};
        yield {type:'assign',job,team};
        const forecast=forecastAssignment(live,c,actual());
        assert.ok(forecast.studio.firstWP>0);
        const before=actual().progress;
        yield advance;
        const event=live.pending?.card;
        if(event)yield choice(live);
        Object.assign(example,{predictedWP:forecast.studio.firstWP,firstWP:actual().progress-before,event:event??null});
        if(!event)assert.equal(example.firstWP,example.predictedWP);
    }
    duos.push({id:d.id,jobs,at,example});
}

// Keep the same earned roster, shared deliveries, job, event choices and
// staffing. The only initial difference is whether we spend the unlock action.
// Record the unconstrained follow-up too, including events and null effects.
function pairedArm(member,d,record,issued,enabled,review=true){
    const unlock=cmd=>cmd.type==='campaign'&&cmd.action==='duo'&&cmd.id===d.id;
    assert.equal(issued.filter(unlock).length,1);
    const inputs=enabled?[...issued]:issued.filter(cmd=>!unlock(cmd));
    const actor=d.actors[0],job=record.example.job;
    if(!review){
        const at=inputs.findIndex(t=>t.type==='assign'&&t.job===job);
        const cmd=inputs[at];
        assert.equal(cmd.team.length,3);
        inputs[at]={...cmd,team:cmd.team.filter(m=>m.role!=='reviewer')};
        assert.equal(inputs[at].team.length,2);
    }
    const actual=()=>s.jobs.find(j=>j.id===job);
    const energy=()=>s.actors.find(a=>a.id===actor).energy;
    const measurements={};
    let s=member.start;
    function send(cmd){
        const r=dispatchCommand(s,cmd,c);
        assert.equal(r.error,null,d.id+' '+cmd.type+' '+r.error);
        s=r.state;
    }
    for(const cmd of inputs){
        if(cmd.type==='clarify'&&cmd.job===job){
            const view=getViewModel(s,c),card=view.jobs.find(j=>j.id===job);
            const actor=view.actors.find(a=>a.id===cmd.character);
            measurements.chance=card.clarifyByActor?.[cmd.character]??actor.clarifyChance;
            measurements.hidden=actual().hidden;
        }
        send(cmd);
        if(cmd.type==='assign'&&cmd.job===job){
            const forecast=forecastAssignment(s,c,actual());
            measurements.predictedWP=forecast.studio.firstWP;
            measurements.energyCost=forecast.firstSlot.members.find(m=>m.character===actor).energyCost;
            measurements.lower=forecast.quality?.[0]??null;
            measurements.initialEnergy=energy();
        }
    }
    assert.equal(s.campaign.duos?.includes(d.id)??false,enabled);
    if(enabled&&review)assert.equal(hash(s),record.stateHash);
    if(record.example.kind==='clarify'){
        measurements.revealed=measurements.hidden-actual().hidden;
        if(enabled)assert.equal(measurements.chance,record.example.chance);
    }else{
        measurements.afterEnergy=energy();
        measurements.firstWP=actual().progress;
        measurements.firstDefects=actual().defects;
        if(enabled&&review)assert.equal(measurements.firstWP,record.example.firstWP);
        for(let i=0;i<60&&(s.pending||actual().status==='working');i++){
            const cmd=s.pending?choice(s):advance;
            inputs.push(cmd);
            send(cmd);
        }
        Object.assign(measurements,{status:actual().status,quality:actual().quality,
            defects:actual().defects,elapsed:s.absoluteSlot-record.example.at});
    }
    const id=d.id+(review?'':'/unreviewed')+(enabled?'/on':'/off'),endHash=hash(s);
    member.children.push({id,commands:inputs,endHash});
    return {...measurements,commands:inputs.length,stateHash:endHash};
}

// Revisit all recruits in the endless champions career. Gifts and chats
// reach the actual gates; neither the roster nor affinity is set by the test.
const long=prior.rows.find(r=>r.name==='champions-26');
let offset=0;
const end=runIsolated(createInitialState(c,long.seed),c,()=>offset===long.commands.length?null:{input:long.commands[offset++]});
const finished=fullPlay(end,afterHours());
const first={id:'stories',commands:commands.slice(),endHash:hash(finished)};
const branches=[{seed:long.seed,prefix:long.commands,startHash:hash(end),children:[first]}];

// Endless weekly team restrictions exclude some versions permanently.
// Use the actual cast experiment's five regular chapter 4 crews instead.
const cast=zipped('balance/cast');
const trained=graduation('train').prefix;
const members=new Map();
for(const group of cast.groups.filter(g=>g.split==='train')){
    const prefix=[...trained,{type:'career',action:'graduate',origin:group.origin,iron:false},...group.commands];
    let cursor=0;
    const start=runIsolated(createInitialState(c,group.seed),c,()=>cursor===prefix.length?null:{input:prefix[cursor++]});
    assert.equal(hash(start),group.hash);
    const children=[];
    branches.push({seed:group.seed,prefix,startHash:group.hash,children});
    members.set(group.origin,{group,start,children});
}
for(const d of pack.duos){
    const member=[...members.values()].find(m=>d.actors.every(id=>m.group.actors.includes(id)));
    assert.ok(member,d.id);
    const offset=commands.length;
    const final=fullPlay(member.start,pairings(d));
    const record=duos.at(-1);
    Object.assign(record,{origin:member.group.origin,count:commands.length-offset,stateHash:hash(final)});
    const issued=commands.slice(offset);
    record.on=pairedArm(member,d,record,issued,true);
    record.off=pairedArm(member,d,record,issued,false);
    if(record.example.kind==='defectGuard'){
        // A reviewer can repair defects and conceal the guard's effect.
        record.unreviewed={on:pairedArm(member,d,record,issued,true,false),
            off:pairedArm(member,d,record,issued,false,false)};
    }
}

assert.equal(duos.length,14);
assert.equal(chats.length,16);
const paid=duos.flatMap(d=>d.jobs);
assert.equal(paid.filter(x=>x.delivered).length,28);
const checked=await compareBranches(c,branches);
assert.equal(checked.length,33);
const trialCommands=branches.flatMap(b=>b.children).reduce((n,x)=>n+x.commands.length,0);
const digest=hash(checked);
const browsers=await runBrowsers('scripts/m7/sisters-probe.mjs',async(page,engine)=>{
    const actual=await page.evaluate(([c,inputs])=>M7Probe.compareBranches(c,inputs),[c,branches]);
    assert.deepEqual(actual,checked,engine);
    return {digest};
});
const stats={engineVersion,fileHash,trialCommands,pathsHash:hash(branches),standalone:prior.content,withPack:source.node,
    finalStates:{routes:records.length,changed:changed.length,hash:hash(records)},
    inheritance:{sources:results.length,matches:results.filter(r=>r.at(-1)).length,hash:hash(results)},
    commands:commands.length,commandHash:hash(commands),starts:branches.map(({seed,startHash,prefix,children})=>
        ({seed,startHash,commands:prefix.length,commandHash:hash(prefix),children:children.map(x=>x.id)})),
    storyCommands:first.commands.length,stories,chats,duos,attempts:paid.length,delivered:28,
    verified:checked,node:{version:process.version,digest},...browsers};
const file=root+'sisters-play.json';
if(write){
    writeFileSync(file,JSON.stringify(stats,null,2)+'\n');
    writeFileSync(file+'.gz',gzipSync(JSON.stringify(branches),{level:9}));
}else{
    assert.deepEqual(branches,zipped('sisters-play'));
    assert.deepEqual(stats,JSON.parse(readFileSync(file)));
}
console.log('Scenes',stories.length,'replies',chats.length,'pairs',duos.length,'jobs',paid.length,'digest',digest);
