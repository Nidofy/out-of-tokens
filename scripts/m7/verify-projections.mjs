// Player-visible examples for the host. Every initial state here is a prefix
// of a real M7 log. No direct energy edits, seat injections or forced draws.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {arenaClashFrames,defenseOptions,dispatchCommand,officeCommand,planCity,
    previewSpatialSynergy,forecastAssignment} from '../../packages/oot-core/dist/index.js';
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {hash,save} from '../../packages/oot-persistence/dist/index.js';
import {episode} from '../../apps/sim-cli/dist/city-episode.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {c,fresh,run,sample,root} from './balance-kit.mjs';

const data=name=>JSON.parse(gunzipSync(readFileSync(root+'balance/'+name+'.json.gz')));
async function session(seed,commands){
    const s=run(fresh(seed),commands);
    const g=new GameSession(c,seed,'projection');
    await g.importSave(save(c,seed,commands,s),'projection');
    assert.deepEqual(g.workerSnapshot().state,s);
    return g;
}
function send(g,input){
    const result=g.send(input);
    assert.equal(result.error,null,JSON.stringify(input)+' '+result.error);
}
const snapshot=g=>g.workerSnapshot().state;
async function hearing(){
    const start=sample('chapter-2');
    const run=episode(c,start,110,policyFor('intel'));
    const i=run.commands.findIndex(cmd=>cmd.action==='defend-round');
    const commands=[...start.prefix,...run.commands.slice(0,i)];
    assert.equal(commands.length,258);
    const first=run.commands[i],id=first.tenderId;
    const g=await session(start.state.seed,commands);
    function check(s,speakerId){
        const t=s.campaign.city.tenders[id],before=hash(s);
        const verdict=defenseOptions(c,t,s).map(optionId=>{
            const input={tenderId:id,round:t.defense.round,expectedVersion:t.version,optionId,
                ...(optionId==='written'?{}:{speakerId})};
            const preview=g.previewDefense({...input,draftKey:'F03'});
            const actual=dispatchCommand(s,{type:'city',action:'defend-round',...input},c);
            const core=planCity(s,c,'defense',input);
            assert.deepEqual(preview.disabledReason,core.disabledReason);
            assert.equal(preview.disabledReason?.code??null,actual.error);
            if(actual.error){
                assert.ok(preview.disabledReason.zh&&preview.disabledReason.en);
                assert.equal(actual.state,s);
                assert.deepEqual(actual.events,[]);
            }
            return {input,allowed:!actual.error,...(actual.error?{disabledReason:preview.disabledReason}:{})};
        });
        assert.equal(hash(snapshot(g)),before);
        assert.equal(hash(s),before);
        return verdict;
    }
    const s=snapshot(g),firstBlocked=check(s,'bluewhale'),firstAvailable=check(s,'gpt');
    assert.deepEqual(firstBlocked.map(x=>x.disabledReason?.code??null),['ACTOR_BUSY','ACTOR_BUSY','ACTOR_BUSY',null]);
    assert.ok(firstAvailable.some(x=>x.allowed&&x.input.optionId===first.optionId));
    send(g,first);
    const next=snapshot(g),locked=check(next,'mistral'),sameSpeaker=check(next,'gpt');
    const lock=locked.find(x=>x.disabledReason?.code==='ACTOR_BUSY');
    assert.ok(lock&&lock.disabledReason.zh.includes('沿用')&&firstBlocked[0].disabledReason.zh.includes('改派'));
    assert.ok(sameSpeaker.some(x=>x.allowed&&x.input.optionId===lock.input.optionId));
    assert.ok(locked.some(x=>x.allowed&&x.input.optionId==='written'));
    return {seed:s.seed,slot:s.absoluteSlot,commands:commands.length,commandHash:hash(commands),startHash:hash(s),
        firstBlocked,firstAvailable,first,afterFirst:hash(next),locked,sameSpeaker};
}
async function spatial(){
    const {seed,commands}=data('wardrobe');
    const job='handover:12';
    const prefix=commands.slice(0,commands.findIndex(x=>x.type==='accept'&&x.job===job));
    const cases=[];
    for(const actor of ['llama','glm'])for(const rack of ['liquid-rack','quantum-cluster']){
        const g=await session(seed,prefix);
        const log=[];
        const apply=cmd=>{send(g,cmd);log.push(cmd);};
        const o=snapshot(g).campaign.office;
        const slots=['work-1','work-3','work-4'];
        const items=o.items.map(i=>slots.includes(i.slot)?{...i,slot:null}:i).concat(
            slots.map((slot,i)=>({slot,id:'new:'+i,kind:'dual-coder'})),
            [{id:'new:3',kind:rack,slot:'server-2'}]);
        apply(officeCommand(items,o.revision));
        for(const [id,target] of [[actor,'work-1'],['qwen','work-3']])
            apply({type:'campaign',action:'pin',id,target});
        const mode=actor==='glm'?'cloud':'local';
        apply({type:'accept',job});
        apply({type:'assign',job,route:'rewrite',team:[{character:actor,role:'worker',mode},
            {character:'qwen',role:'worker',mode:'local'}]});
        const before=snapshot(g),from=before.campaign.office;
        const target='work-4';
        const forecast=previewSpatialSynergy(before,c,actor,target);
        const {revision,lineageId,contentVersion,contract,...host}=g.previewSpatialSynergy(actor,target);
        assert.deepEqual(host,forecast);
        assert.ok(forecast.active&&forecast.legal&&revision>0&&lineageId==='projection'&&contentVersion===c.version&&contract);
        assert.deepEqual(forecast.effects.map(e=>e.kind),['pair',mode==='local'?'thermal':'whitenoise']);
        assert.deepEqual(forecast.effects.map(e=>e.multiplier),[1.06,mode==='cloud'?1.05:rack==='liquid-rack'?.9:.85]);
        assert.equal(g.previewSpatialSynergy(actor,'work-3').error,'SLOT_OCCUPIED');
        assert.deepEqual(snapshot(g),before);
        // Move the occupied desk in the real layout. The vacant destination
        // has the same model, so the only changed quantity is its position.
        apply(officeCommand(from.items.map(i=>({...i,slot:i.slot===target?'work-1':i.slot==='work-1'?target:i.slot})),from.revision));
        const ready=snapshot(g);
        assert.deepEqual(g.view.spatialSynergy.find(x=>x.actorId===actor),forecast);
        const quote=forecastAssignment(ready,c,ready.jobs.find(j=>j.id===job));
        assert.equal(quote.firstSlot.members.find(x=>x.character===actor).efficiency,forecast.efficiency);
        apply({type:'advance'});
        const card=snapshot(g).pending?.card;
        if(card)apply({type:'choose',index:c.events.find(e=>e.id===card).choices.findIndex(x=>!x.cost)});
        const end=snapshot(g);
        const charge=end.resources.find(x=>x.slot===before.absoluteSlot&&x.job===job&&x.character===actor);
        assert.ok(charge?.units>0);
        const cost=mode==='local'?Math.round(100*charge.units*(.1*forecast.electricityMultiplier))/100:0;
        assert.equal(charge.electricity,cost);
        assert.deepEqual(end,run(fresh(seed),[...prefix,...log]));
        cases.push({actor,mode,rack,startHash:hash(before),forecast,log,card,charge,endHash:hash(end)});
    }
    return {seed,prefix:prefix.length,commandHash:hash(prefix),cases};
}

async function clashes(){
    const {rows,prefixes}=data('arena');
    const cases=[];
    for(const id of ['bridge','soccer','tron','tactics','boss']){
        const index=rows.findIndex(r=>r.cup===id&&(id!=='boss'||r.arms.some(a=>a.end.stage===2&&a.won)));
        const r=rows[index];
        const g=await session(r.seed,prefixes[r.origin]);
        send(g,r.enter);
        assert.equal(hash(snapshot(g)),r.initialHash);
        const arm=r.arms.find(a=>a.won)??r.arms[0];
        send(g,arm.command);
        const state=snapshot(g),replay=state.campaign.arena.history.at(-1);
        assert.equal(hash(state),arm.hash);
        const projected=g.view.arena.clashFrames;
        assert.deepEqual(projected,arenaClashFrames(replay));
        assert.deepEqual(projected,arm.frames);
        assert.equal(hash(snapshot(g)),arm.hash);
        cases.push({index,cup:id,move:arm.move,frames:projected});
    }
    return cases;
}
const examples={hearing:await hearing(),spatial:await spatial(),clashes:await clashes()};
const file=root+'projections.json';
if(process.argv.includes('--write'))writeFileSync(file,JSON.stringify(examples,null,2)+'\n');
else assert.deepEqual(examples,JSON.parse(readFileSync(file)));
console.log('Hearing',examples.hearing.commands,examples.hearing.firstBlocked.map(x=>x.disabledReason?.code));
console.log('Seats',examples.spatial.cases.map(x=>[x.actor,x.rack,x.forecast.efficiency,x.charge.electricity]));
console.log('Cups',examples.clashes.map(x=>[x.cup,x.move,x.frames.length]));
console.log('Projection digest',hash(examples));
