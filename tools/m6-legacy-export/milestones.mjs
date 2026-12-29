// Imported exclusively in a mapping-4 worker, against the *source* public API.
// The native receipt observer predates wardrobe milestones. Just looking at
// resource debits would count a failed (zero debit) shift as uninterrupted.
import {createInitialState,dispatchCommand,replayCommands} from 'oot-core';
import {applyMigrationSnapshot} from 'oot-persistence/browser';

export function milestones(c,{state,commands,baseSnapshot}){
    const start=commands.findLastIndex(x=>x.type==='restart'||x.type==='career')+1;
    const progress={};
    // Inspect observed actions in this run only. Advancing into a pending
    // choice does not advance the clock until its successful resolution.
    let at=state.absoluteSlot;
    for(let i=commands.length-1;i>=start;i--){
        const cmd=commands[i];
        if(cmd.type==='choose'||cmd.type==='advance'&&commands[i+1]?.type!=='choose'&&
            !(i===commands.length-1&&state.pending))at--;
        if(cmd.type==='campaign'&&cmd.action==='fan'&&cmd.target==='on')progress.acoustic=true;
        if(cmd.type==='overtime'&&at%4===3&&at<state.absoluteSlot)progress.night=true;
    }
    let current=baseSnapshot?applyMigrationSnapshot(c,baseSnapshot):createInitialState(c,state.seed);
    if(start)current=replayCommands(current,commands.slice(0,start),c);
    if(at!==current.absoluteSlot)throw Error('HASH_MISMATCH');
    // A partial pre-0.19 chapter has no observation of its earlier shifts.
    let witnessed=!!start||!baseSnapshot||current.absoluteSlot===current.campaign.chapterStarted;
    for(let i=start;i<commands.length;i++){
        const cmd=commands[i];
        const result=dispatchCommand(current,cmd,c);
        if(result.error)throw Error('HASH_MISMATCH');
        current=result.state;
        if(result.events.some(x=>x.type==='OutOfTokens'))progress.stopped=true;
        if(cmd.type==='campaign'&&cmd.action==='chapter'){
            if(witnessed&&!progress.stopped){
                progress.cleanChapter=true;
                break; // permanent unlock, subsequent stops cannot revoke it
            }
            witnessed=true;
            delete progress.stopped;
        }
    }
    if(!witnessed)progress.partial=true;
    return progress;
}
