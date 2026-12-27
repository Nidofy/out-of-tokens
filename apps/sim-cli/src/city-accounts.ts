import {liquidCash} from 'oot-core';
import type {State} from 'oot-core';

export const cents=(n:number)=>Math.round(n*100);
export function accountingCheck(test:unknown,reason:string):asserts test{
    if(!test)throw Error('CITY_ACCOUNTING:'+reason);
}
type Lot={slot:number;amount:number;left:number;uses:{slot:number;job:string;amount:number}[]};
function project(){
    return {advance:0,net:0,breach:0,incident:0,event:0,quota:0,purchased:0,power:0,
        actorSlots:0,demoSlots:0,earned:0,outstanding:0};
}
type Project=ReturnType<typeof project>;

// Cash and accruals are separate. Token lots and debits are in hundredths
// of T; 1 T costs 50 cents. Keep half-cent costs until the last aggregation.
export function accounts(s:State,end:State){
    const lots:Lot[]=[],projects=new Map<string,Project>();
    const addLot=(slot:number,n:number)=>{
        if(n>0)lots.push({slot,amount:n,left:n,uses:[]});
    };
    const owner=(id:string)=>{
        if(!projects.has(id))projects.set(id,project());
        return projects.get(id)!;
    };
    addLot(s.absoluteSlot-1,cents(s.purchased));
    let flow=0,buys=0,paid=0,free=0,power=0,lot=0;
    for(const l of end.ledger.slice(s.ledger.length)){
        const n=cents(l.amount);
        flow+=n;
        if(l.reason==='buy-tokens'){addLot(l.slot,-n*2);buys-=n}
        const j=l.reason.indexOf('job:city:');
        if(j<0)continue;
        const p=owner(l.reason.slice(j+4));
        if(l.reason.startsWith('advance:'))p.advance+=n;
        else if(l.reason.startsWith('delivery:'))p.net+=n;
        else if(l.reason.startsWith('breach:'))p.breach+=n;
        else if(l.reason.startsWith('sla-penalty:'))p.incident+=n;
        else p.event+=n;
    }
    for(const r of end.resources.slice(s.resources.length)){
        const q=cents(r.quota),cost=cents(r.electricity);
        let debit=cents(r.purchased);
        paid+=debit;free+=q;power+=cost;
        if(/^(demo|job):city:/.test(r.job)){
            const p=owner(r.job.slice(r.job.indexOf(':')+1));
            p.quota+=q;p.power+=cost;p.purchased+=debit;if(!r.automatic)p.actorSlots++;
            if(r.job.startsWith('demo:'))p.demoSlots++;
        }
        while(debit>0){
            const batch=lots[lot];
            accountingCheck(batch&&batch.slot<=r.slot,'debit without purchase');
            const amount=Math.min(debit,batch.left);
            batch.uses.push({slot:r.slot,job:r.job,amount});
            debit-=amount;batch.left-=amount;
            if(!batch.left)lot++;
        }
    }
    const inventory=lots.reduce((n,l)=>n+l.left,0);
    accountingCheck(inventory===cents(end.purchased),'inventory');
    accountingCheck(flow===cents(end.cash)-cents(s.cash),'cash');
    const city=end.campaign!.city;
    const entries=[...projects].map(([id,p])=>{
        const tender=city?.tenders[id];
        accountingCheck(tender,'unattributed project');
        const job=tender.jobId?end.jobs.find(j=>j.id===tender.jobId):undefined;
        if(tender.status==='signed')p.outstanding=cents(job!.advance);
        const previous=s.campaign!.city?.tenders[id];
        const opening=previous?.status==='signed'?cents(s.jobs.find(j=>j.id===previous.jobId)!.advance):0;
        const returned=p.breach<0&&job?.phase===0?p.advance+opening:0;
        p.earned=p.net+p.advance+opening-returned-p.outstanding;
        const contribution=p.earned+returned+p.breach+p.incident+p.event-p.purchased*.5-p.power;
        return {id,...p,returned,contribution,margin:p.earned>0?contribution/p.earned:null};
    });
    const begin=cents(liquidCash(s)),finish=cents(liquidCash(end));
    return {begin,finish,delta:finish-begin,flow,buys,paid,free,power,inventory,lots,entries};
}
