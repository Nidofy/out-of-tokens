// A real, playable M7 route. No state edits, injected cards or scalar unlocks.
// This is a reachability witness, not an estimate of natural drop rates.
import assert from 'node:assert/strict';
import {isAccessoryUnlocked,universalAccessories,outfitSeries,vinylTracks,furnitureEras,arenaView,
    runIsolated,officeCommand,wardrobeView} from '../../packages/oot-core/dist/index.js';
import {hash,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {c,fresh,step,report,run} from './balance-kit.mjs';
import {defaultChoice,finishCommand,advance} from './work-fork.mjs';

const seed=710506,initial=fresh(seed),commands=[];
let s=initial;
function send(cmd){s=step(s,cmd);commands.push(cmd);}
function act(action,id,target){send({type:'campaign',action,id,...(target?{target}:{})});}
function tick(){send(advance);if(s.pending)send(defaultChoice(s));}
function play(slots,policy){
    const route=measuredEpisode(c,{state:s,prefix:commands,inSlot:0},slots,policy,meters(c,s));
    assert.equal(route.error,null);
    assert.equal(route.reason,'limit');
    s=route.state;
    commands.push(...route.commands);
}
play(240,'cash');
// Wait for the next high-baseline audit and close existing commitments first.
let job;
while(!job){
    assert.ok(s.absoluteSlot<300);
    if(s.pending){send(defaultChoice(s));continue;}
    const review=s.jobs.find(j=>j.status==='review');
    if(review){send(finishCommand(s,review));continue;}
    const busy=s.jobs.some(j=>['working','waiting'].includes(j.status))||s.actors.some(a=>a.busyUntil>s.absoluteSlot);
    if(!busy)job=s.jobs.find(j=>j.status==='posted'&&j.handover?.legacyQualityBaseline===74)?.id;
    if(!job)tick();
}
const team=[{character:'claude',role:'worker',mode:'cloud'},{character:'kimi',role:'reviewer',mode:'local'}];
send({type:'buy',amount:2000});send({type:'accept',job});send({type:'assign',job,team,route:'audit'});
const audit=()=>s.jobs.find(j=>j.id===job);
while(audit().status==='working'){
    assert.ok(s.absoluteSlot<270);tick();
}
send({type:'seal',job});
assert.equal(audit().template,'m8-coldchain-drift');
assert.equal(audit().quality,93.21);
assert.equal(isAccessoryUnlocked(s,c,'acc_brass_badge'),false);
send({type:'deliver',job});
assert.ok(isAccessoryUnlocked(s,c,'acc_brass_badge'));
const bounty=s.ledger.filter(x=>x.reason.startsWith('hazard:'+job+':')).reduce((n,r)=>n+r.amount,0);
const hazards=c.commissions.find(t=>t.id===audit().template).hazards??c.campaign.handover.hazards;
assert.equal(bounty,hazards.reduce((n,h)=>n+h.bounty,0));

const office=s.campaign.office;
send(officeCommand([...office.items,{id:'new:0',kind:'liquid-rack',slot:'server-2'}],office.revision));
const fan=s.campaign.office.items.find(i=>i.slot==='server-2').id;
act('fan',fan,'on');act('fan',fan,'off');
assert.ok(isAccessoryUnlocked(s,c,'acc_cat_headphones'));
act('train','bluewhale','code');
for(let i=0;i<9;i++){
    const place=s.absoluteSlot%4<2?'workshop':'library';
    if(s.campaign.scene!==place)act('visit',place);
    act('gift','qwen','rice-bento');
    if(i===1){
        const id=s.jobs.find(x=>x.status==='posted'&&!x.handover).id;
        send({type:'accept',job:id});
        send({type:'assign',job:id,team:[{character:'llama',role:'worker',mode:'local'}]});
        send({type:'overtime',character:'llama'});
    }
    if(i===8)act('train','bluewhale','reason');
    tick();
}
while(s.absoluteSlot<274){
    const review=s.jobs.find(j=>j.status==='review');
    if(review)send(finishCommand(s,review));
    tick();
}
send({type:'arena',action:'enter',cup:'bridge',tier:'ticket',team:['bluewhale','qwen']});
send({type:'arena',action:'play',id:arenaView(s,c).halftime.id,move:'cable'});
assert.ok(s.campaign.arena.prizes.includes('bridge'));
play(112,'intel');
assert.equal(s.absoluteSlot,386);
assert.deepEqual(wardrobeView(s,c).unlockedAccessories,universalAccessories);

// Record the very first command boundary at which each trophy is usable.
let cursor=0;
const moments={},before=s;
function observe(x){
    for(const id of universalAccessories)if(!moments[id]&&isAccessoryUnlocked(x,c,id))
        moments[id]={slot:x.absoluteSlot,commands:cursor};
}
observe(initial);
const replay=runIsolated(initial,c,()=>cursor<commands.length?{input:commands[cursor++]}:null,
    ({state:x})=>observe(x));
assert.deepEqual(replay,s);
assert.equal(Object.keys(moments).length,16);
const wearableFrom=commands.length;
for(const outfit of outfitSeries){
    const character=outfit.startsWith('astra_')?'gpt':'qwen';
    send({type:'staff',action:'outfit',character,outfit});
    assert.equal(s.campaign.wardrobe.outfits[character],outfit);
}
for(const [i,accessory] of universalAccessories.entries()){
    const character=s.actors[i%s.actors.length].id;
    send({type:'staff',action:'accessory',character,accessory});
    assert.equal(s.campaign.wardrobe.accessories[character],accessory);
}
for(const era of furnitureEras)for(const vinylTrack of vinylTracks)send({type:'office',action:'decorTheme',era,vinylTrack});
send({type:'staff',action:'accessory',character:'qwen',accessory:null});
function gameplay(x){
    const d=structuredClone(x);
    delete d.campaign.wardrobe;
    delete d.campaign.duty.dragon;
    delete d.campaign.duty.academy;
    return d;
}
assert.deepEqual(gameplay(before),gameplay(s));
assert.deepEqual(run(initial,commands),s);
const file=save(c,seed,commands,s);
assert.equal(hash(restore(c,file).state),hash(s));
const game=new GameSession(c,seed);
await game.importSave(file);
assert.equal(hash(game.workerSnapshot().state),hash(s));
assert.deepEqual(game.view.wardrobe,wardrobeView(s,c));
const summary={seed,commands:commands.length,wearableFrom,slot:s.absoluteSlot,accessories:universalAccessories.length,
    outfits:outfitSeries.length,themes:furnitureEras.length,tracks:vinylTracks.length,moments,
    audit:{job,template:audit().template,bounty,quality:audit().quality},commandHash:hash(commands),stateHash:hash(s),
    gameplayHash:hash(gameplay(s)),receipts:game.getExperienceView().receipts.length};
report('wardrobe',summary,{seed,commands});
console.log(summary);
