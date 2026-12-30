import {arenaView,settlement} from '../../packages/oot-core/dist/index.js';
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {hashBrowser,digestText} from '../../packages/oot-persistence/dist/browser.js';

// Keep the inherited manual slot untouched. Exercise a real next decision,
// export the continued session, and restore it in a second, fresh session.
export async function continueImport(c,game){
    const before=game.getExperienceView().receipts;
    const commands=[];
    const send=input=>{
        const r=game.send(input);
        if(r.error)throw Error('CONTINUE '+JSON.stringify(input)+' '+r.error);
        commands.push(input);
    };
    const state=()=>game.workerSnapshot().state;
    const initial=state(),p=initial.campaign;
    if(initial.bankrupt)throw Error('UNEXPECTED_BANKRUPTCY');
    const ending=p.finale?.ending&&!p.finale.endless;
    const currentCall=s=>Object.values(s.campaign.city.tenders).filter(t=>
        t.kind==='public'&&t.postedAt<=s.absoluteSlot&&t.closeSlot>s.absoluteSlot);
    const inherited=p.city?currentCall(initial)[0]:undefined;
    const windows=[];
    const resolve=()=>{
        const s=state();
        if(s.pending){
            const card=c.events.find(x=>x.id===s.pending.card);
            send({type:'choose',index:card.choices.findIndex(x=>!x.cost)});
        }else if(s.campaign.arena?.active){
            const v=arenaView(s,c);
            send({type:'arena',action:'play',id:v.halftime.id,move:v.moves[0].move});
        }
    };
    resolve();
    if(ending){
        send({type:'campaign',action:'visit',id:p.scene==='workshop'?'library':'workshop'});
    }else{
        // Also verify that the new cosmetic commands can follow an old base.
        send({type:'office',action:'decorTheme',era:'studio',vinylTrack:'jade_canal'});
        const s=state(),due=s.jobs.find(x=>x.status==='review');
        if(due)send({type:settlement(s,c,due).canRework?'rework':'deliver',job:due.id});
        const trainedUntil=p.relations.qwen?.training?.until??0;
        // The old weekly market may have a live call that overlaps the
        // new cadence. Check each slot through the real submission deadline.
        const through=Math.max(initial.absoluteSlot+1,trainedUntil,inherited?.closeSlot??0);
        let current=state();
        while(current.absoluteSlot<through){
            if(commands.length>40)throw Error('CONTINUATION_STALLED');
            send({type:'advance'});
            resolve();
            current=state();
            if(p.city){
                const calls=currentCall(current);
                if(calls.length!==1)throw Error('PUBLIC_CALL_COUNT '+calls.length+' at '+current.absoluteSlot);
                const live=calls[0],at=current.absoluteSlot;
                const expected=inherited?.closeSlot??initial.absoluteSlot+1;
                if(at<expected&&(live.id!==inherited.id||live.closeSlot!==expected))throw Error('INHERITED_CALL_REPLACED');
                if(at===expected&&live.postedAt!==at)throw Error('MISSED_PUBLIC_CALL');
                windows.push({at,id:live.id,posted:live.postedAt,close:live.closeSlot});
            }
        }
        if(trainedUntil&&state().campaign.relations.qwen.training)throw Error('TRAINING_STALLED');
    }
    const log=await game.exportSave(),bytes=new TextEncoder().encode(log).length;
    if(bytes>8000000)throw Error('CONTINUATION_TOO_LARGE');
    const inherited=JSON.parse(log).baseSnapshot.v2;
    const sourceHash=await hashBrowser(inherited.fullState??inherited.sourceArchive);
    if(sourceHash!==inherited.sourceStateHash)throw Error('CONTINUATION_SOURCE_DRIFT');
    const copy=new GameSession(c,730003);
    await copy.importSave(log);
    const after=copy.getExperienceView().receipts;
    const end=state(),target=await hashBrowser(end);
    if(target!==await hashBrowser(copy.workerSnapshot().state))throw Error('CONTINUATION_DRIFT');
    if(await hashBrowser(before)!==await hashBrowser(after.slice(0,before.length))||
        await hashBrowser(after)!==await hashBrowser(game.getExperienceView().receipts))
        throw Error('CONTINUATION_RECEIPTS');
    return {sourceHash,from:initial.absoluteSlot,to:end.absoluteSlot,commands,windows,bytes,stateHash:target,textHash:await digestText(log),
        receiptHash:await hashBrowser(after),priorReceipts:before.length,receipts:after.length};
}
