import {it,expect} from 'vitest';
import {GameSession,createWorkerSaveEncoder,defaultSaveEncoder,type SaveInput} from 'oot-platform';
import {loadCityCandidate,loadFullContent} from 'oot-content';
import {arenaView,createInitialState,dispatchCommand,replayCommands,type Command,type State} from 'oot-core';
import {hash,restore,save,replay,extractMigrationSnapshot} from 'oot-persistence';
import {restoreBrowser,saveBrowser} from 'oot-persistence/browser';
import {episode,cash,root} from './src/city-episode.js';

const c=loadCityCandidate(),seed=730071;
const enter:Command={type:'arena',action:'enter',tier:'ticket',cup:'boss',team:['bluewhale','qwen','llama']};
const initial=()=>createInitialState(c,seed);
const start=()=>episode(c,root(initial()),106,cash);
function run(s:State,cmd:Command){
    const r=dispatchCommand(s,cmd,c);
    expect(r.error).toBeNull();
    return r.state;
}
it('matches individual reductions and keeps the quarter, hidden draw and archive at every boundary',async()=>{
    const fingerprint=hash(c);
    const {commands,state}=start();
    const half=run(state,enter);
    const play:Command={type:'arena',action:'play',id:arenaView(half,c)!.halftime!.id,move:'greed'};
    const finished=run(half,play);
    const prefix=structuredClone(commands);
    const fromScratch=replayCommands(initial(),commands,c);
    expect(fromScratch).toEqual(state);
    expect(replayCommands(fromScratch,[enter],c)).toEqual(half);
    const direct=replayCommands(fromScratch,[enter,play],c);
    expect(fromScratch).toEqual(state);
    expect(direct).toEqual(finished);
    const full=[...commands,enter,play];
    const text=save(c,seed,full,finished);
    expect(text).toBe(await saveBrowser(c,seed,full,finished));
    expect((await restoreBrowser(c,text)).state).toEqual(finished);
    expect(restore(c,text).state).toEqual(finished);
    expect(commands).toEqual(prefix);
    const detached=replayCommands(direct,[],c);
    detached.campaign!.arena!.album[play.id]!.match.team.players[0]!.look='other';
    detached.actors[0]!.energy=0;
    detached.rng.quality=1;
    detached.ledger.length=0;
    expect(direct).toEqual(finished);
    expect(hash(c)).toBe(fingerprint);
});
it('discards a whole failed replay, including fees, history, RNG, pending moves and roster mutations',()=>{
    const {state}=start(),copy=structuredClone(state),input=structuredClone(enter);
    const half=run(state,enter);
    const halfCopy=structuredClone(half);
    const id=arenaView(half,c)!.halftime!.id;
    const play={type:'arena',action:'play',id,move:'greed'} as const;
    expect(()=>replayCommands(state,[enter,{type:'advance'}],c)).toThrow('REPLAY_COMMAND:ARENA_HALFTIME');
    expect(()=>replayCommands(state,[enter,play,play],c)).toThrow('REPLAY_COMMAND:ARENA_EXPIRED');
    expect(()=>replayCommands(half,[play,{type:'repay',amount:1}],c)).toThrow('REPLAY_COMMAND:INVALID_REPAYMENT');
    const malformed=Object.defineProperty({...play},'move',{value:'greed',enumerable:false});
    expect(()=>replayCommands(half,[malformed],c)).toThrow('REPLAY_COMMAND:');
    expect(state).toEqual(copy);
    expect(half).toEqual(halfCopy);
    expect(enter).toEqual(input);
    expect(replayCommands(half,[play],c)).toEqual(run(half,play));
});
it('keeps full validation and byte identity when a worker advances, diverges or rewinds',async()=>{
    const worker=createWorkerSaveEncoder();
    const {commands,state}=start();
    const half=run(state,enter);
    const play:Command={type:'arena',action:'play',id:arenaView(half,c)!.halftime!.id,move:'greed'};
    const input={content:c,seed,state:run(half,play),commands:[...commands,enter,play]};
    const check=async(value:SaveInput)=>expect(await worker.encode(value)).toBe(await defaultSaveEncoder.encode(value));
    await check({...input,throughCommand:commands.length});
    await check({...input,throughCommand:commands.length+1});
    await check(input);
    const corrupt=structuredClone(input);
    corrupt.state.cash+=1;
    await expect(worker.encode(corrupt)).rejects.toThrow('STATE_LOG_MISMATCH');
    await check(input);
    const hidden=structuredClone(input);
    hidden.commands[hidden.commands.length-1]=Object.assign({},play,{extra:undefined});
    await expect(worker.encode(hidden)).rejects.toThrow('REPLAY_COMMAND:');
    const other={...play,move:'ward'} as const;
    await check({...input,commands:[...commands,enter,other],state:run(half,other)});
    await check({...input,throughCommand:4});
    await expect(worker.encode({...input,throughCommand:-1})).rejects.toThrow('INVALID_CHECKPOINT_PREFIX');
    await check({...input,throughCommand:0});
    await check({...input,throughCommand:0,seed:seed+1});
    await Promise.all([check(input),check({...input,throughCommand:3}),check({...input,throughCommand:9})]);
});
it('invalidates the private replay prefix when content, migration source or original arrays change',async()=>{
    const worker=createWorkerSaveEncoder();
    const content=loadFullContent();
    const commands:Command[]=[{type:'advance'}];
    const base=extractMigrationSnapshot(createInitialState(content,seed));
    const pack=()=>({content,seed,commands,state:replay(content,seed,commands,base),baseSnapshot:base});
    const first=await worker.encode(pack());
    commands[0]={type:'buy',amount:20};
    const branch=pack();
    expect(await worker.encode(branch)).toBe(await defaultSaveEncoder.encode(branch));
    const changed=structuredClone(base);
    changed.cash+=42;
    const second={...branch,baseSnapshot:changed,state:replay(content,seed,commands,changed)};
    expect(await worker.encode(second)).toBe(await defaultSaveEncoder.encode(second));
    await expect(worker.encode({...second,state:branch.state})).rejects.toThrow('STATE_LOG_MISMATCH');
    const third={content:c,seed,commands,state:replay(c,seed,commands)};
    expect(await worker.encode(third)).toBe(await defaultSaveEncoder.encode(third));
    const alternate=structuredClone(c);
    alternate.campaign!.origins![0]!.cash+=40;
    const fourth={...third,content:alternate,state:replay(alternate,seed,commands)};
    expect(fourth.state.cash).not.toBe(third.state.cash);
    expect(await worker.encode(fourth)).toBe(await defaultSaveEncoder.encode(fourth));
    expect(await worker.encode({...pack(),commands:[{type:'advance'}],state:restore(content,first).state})).toBe(first);
});
it('restores the same weekly work, actual credit roles, names, grades and cash as a live session',async()=>{
    const {commands}=start();
    const live=new GameSession(c,seed);
    for(const cmd of commands)expect(live.send(cmd).error).toBeNull();
    const previous=live.getExperienceView();
    expect(previous.receipts.length).toBeGreaterThan(0);
    const imported=new GameSession(c,seed+1);
    const text=await live.exportSave();
    await imported.importSave(text);
    const now=imported.getExperienceView();
    expect(now.receipts).toEqual(previous.receipts);
    expect(now.goal).toEqual(previous.goal);
    expect(now.learning).toEqual(previous.learning);
    expect(await imported.exportSave()).toBe(text);
    const wrong=JSON.parse(text);
    wrong.stateHash='0'.repeat(64);
    await expect(imported.importSave(JSON.stringify(wrong))).rejects.toThrow('HASH_MISMATCH');
    expect(imported.getExperienceView()).toEqual(now);
});
it('retains exact bonus insertion order on completion, the next command and day-end backups',async()=>{
    const worker=createWorkerSaveEncoder();
    let state=initial();
    const commands:Command[]=[];
    function send(cmd:Command){state=run(state,cmd);commands.push(cmd);}
    function until(n:number){while(state.absoluteSlot<n)send({type:'advance'});}
    send({type:'campaign',action:'visit',id:'library'});
    for(const n of [2,3,6,7,10]){
        until(n);
        send({type:'campaign',action:'study',id:'qwen'});
    }
    send({type:'campaign',action:'align',id:'bluewhale'});
    until(14);
    send({type:'campaign',action:'train',id:'bluewhale',target:'code'});
    for(const slot of [21,22,23,24]){
        until(slot);
        const expected=save(c,seed,commands,state);
        const input={content:c,state,seed,commands};
        const boundary={...input,throughCommand:commands.length};
        const keys=Object.keys(state.campaign!.relations.bluewhale!.bonuses['bluewhale.v3']!);
        expect(keys).toEqual(slot===21?['alignment']:slot===22?['alignment','code']:['code','alignment']);
        expect(await worker.encode(boundary)).toBe(expected);
        expect(await worker.encode(input)).toBe(expected);
        expect(await defaultSaveEncoder.encode(boundary)).toBe(expected);
        const back=restore(c,expected);
        expect(save(c,seed,commands,back.state)).toBe(expected);
        const session=new GameSession(c,seed);
        await session.importSave(expected);
        expect(await session.exportSave()).toBe(expected);
    }
    // An earlier boundary encoded while the day-end state is already present
    // must neither read that newer state nor reuse the longer cached prefix.
    for(let offset=1;offset<=3;offset++){
        const prefix=commands.slice(0,-offset);
        const expected=save(c,seed,prefix,prefix.reduce(run,initial()));
        expect(await worker.encode({content:c,seed,state,commands,throughCommand:prefix.length})).toBe(expected);
    }
});
it('matches the original copy order on carried hardware without touching supplied state',()=>{
    const input=initial();
    const h=input.campaign!.hardware;
    input.campaign!.hardware={network:h.network,storage:h.storage,compute:h.compute,office:h.office};
    const before=JSON.stringify(input);
    const advance={type:'advance'} as const;
    const expected=extractMigrationSnapshot(run(input,advance));
    const replayed=extractMigrationSnapshot(replayCommands(input,[advance],c));
    expect(JSON.stringify(replayed)).toBe(JSON.stringify(expected));
    expect(JSON.stringify(input)).toBe(before);
});
