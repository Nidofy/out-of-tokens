// Continue the *already re-saved* legacy sessions, preserving the original
// campaign and receipt prefix. In particular, do not graduate into a new game.
import {GameSession} from '../../packages/oot-platform/dist/index.js';
import {dispatchCommand,replayCommands} from '../../packages/oot-core/dist/index.js';
import {hashBrowser,digestText} from '../../packages/oot-persistence/dist/browser.js';

let content;
export function initialize(c){content=c;}
export async function runWeek({text,name,inputs,refusal,prior}){
    const game=new GameSession(content,730001);
    await game.importSave(text);
    const start=game.workerSnapshot().state;
    const need=(ok,msg)=>{if(!ok)throw Error(name+' '+msg);};
    if(refusal){
        const s=replayCommands(start,refusal.commands.slice(0,-1),content);
        const before=await hashBrowser(s);
        const r=dispatchCommand(s,refusal.commands.at(-1),content);
        need(r.error===refusal.error&&r.state===s&&!r.events.length&&before===await hashBrowser(s),'non-atomic refusal');
    }
    for(const input of inputs){
        const {error}=game.send(input);
        need(!error,JSON.stringify(input)+' '+error);
    }
    const final=game.workerSnapshot().state;
    need(!final.bankrupt&&final.absoluteSlot===start.absoluteSlot+28,'incomplete week');
    const encoded=await game.exportSave(),copy=new GameSession(content,730002);
    await copy.importSave(encoded);
    const receipts=copy.getExperienceView().receipts;
    const endHash=await hashBrowser(final),receiptHash=await hashBrowser(receipts);
    need(endHash===await hashBrowser(copy.workerSnapshot().state),'restored state');
    need(receiptHash===await hashBrowser(game.getExperienceView().receipts),'restored receipts');
    const before=JSON.parse(text),after=JSON.parse(encoded);
    need(await hashBrowser(before.baseSnapshot)===await hashBrowser(after.baseSnapshot),'changed origin');
    need(await hashBrowser([...before.commands,...inputs])===await hashBrowser(after.commands),'changed commands');
    const source=after.baseSnapshot.v2;
    const sourceHash=await hashBrowser(source.fullState??source.sourceArchive);
    need(sourceHash===source.sourceStateHash,'source state');
    const history=final.ledger.slice(start.ledger.length);
    const bills=history.filter(x=>x.reason==='weekly');
    need(bills.length===1&&bills[0].slot%28===0,'missing weekly payment');
    const ref=final.campaign.studio?.lastReferrals??null;
    const referrals=history.filter(x=>x.reason.startsWith('referrals:'));
    need(referrals.length===(ref?.amount?1:0)&&(!referrals.length||referrals[0].amount===ref.amount),'referral ledger');
    if(ref&&ref.periods<28)need(!ref.amount,'partial week reward');
    return {from:start.absoluteSlot,to:final.absoluteSlot,bill:bills[0],periods:ref?.periods??null,referrals:ref?.amount??0,
        delivered:history.filter(r=>r.reason.startsWith('delivery:')&&r.amount>0).length,
        breaches:final.jobs.filter(j=>j.status==='breached'&&!start.jobs.some(b=>b.id===j.id&&b.status==='breached')).map(j=>j.id),
        startHash:await hashBrowser(start),endHash,sourceHash,
        priorReceiptHash:await hashBrowser(receipts.slice(0,prior)),
        receipts:receipts.length,receiptHash,bytes:new TextEncoder().encode(encoded).length,textHash:await digestText(encoded)};
}
