import {liquidCash,publicPricing,restEligible} from 'oot-core';
import type {Command,Content,Result,State} from 'oot-core';
import {accounts,accountingCheck,cents} from './city-accounts.js';
import type {Audit,Episode} from './city-episode.js';
import {priceFor,styleFor} from './city-market-policy.js';

const role=()=>({slots:0,work:0,city:0,report:0,defense:0,recovery:0});
type Scout={id:string;slot:number;actor:string;style:string;price:number};
type Pair={slot:number;liquid:number;recovery:number|null};

// Only these scalars disappear when a shift commits. Capture them before
// exclusive replay so the independent accounting audit sees the same data.
export function beforeMeasurement(s:State,cmd:Command){
    const city=s.campaign!.city,elapsed=cmd.type==='advance'||cmd.type==='choose';
    return {absoluteSlot:s.absoluteSlot,chapter:s.campaign!.chapter,crisisSince:s.crisisSince,
        tail:city?.history.at(-1)?.eventId,resourceCount:s.resources.length,
        actors:elapsed?s.actors.map(({id,busyUntil})=>({id,busyUntil})):[],
        attendance:elapsed&&city?.attendance?{...city.attendance}:undefined,
        overtime:elapsed?[...s.overtime]:[]};
}
export function meters(c:Content,start:State){
    const roles:Record<string,ReturnType<typeof role>>={};
    const chapters:Record<number,number>={[start.campaign!.chapter]:start.absoluteSlot};
    const scouts:Scout[]=[],lossPairs:Pair[]=[],events:[number,string,string][]=[];
    const delays=(start.campaign!.city?.history??[]).filter(x=>x.kind==='StudioDelayed'||x.kind==='StudioSubcontracted');
    const completed:{slot:number;id:string;kind:'city'|'fallback'|'project'|'ordinary'}[]=[];
    const attempts=new Map<string,number>(),ordinary:number[]=[],deliveries:number[]=[];
    let consecutive=0,stops=0,crises=0,overtime=0;
    const audit:Audit=(s,cmd,r,b)=>record(beforeMeasurement(s,cmd),cmd,r,b);
    function record(s:ReturnType<typeof beforeMeasurement>,cmd:Command,r:Result,b:Pick<Parameters<Audit>[3],'city'>){
        const u=s.absoluteSlot,next=r.state,city=next.campaign!.city;
        if(r.error)return;
        const elapsed=u!==next.absoluteSlot;
        // The public feed evicts old rows. Follow its tail at every command.
        const history=city?.history??[],tail=s.tail;
        let offset=history.length;
        if(tail){
            while(offset>0&&history[offset-1]!.eventId!==tail)offset--;
            accountingCheck(offset>0,'history overrun');
        }else offset=0;
        const changes=history.slice(offset);
        if(next.campaign!.chapter!==s.chapter)
            chapters[next.campaign!.chapter]=next.absoluteSlot;
        if(next.crisisSince!==null&&s.crisisSince!==next.crisisSince)crises++;
        stops+=r.events.filter(e=>e.type==='OutOfTokens').length;
        accountingCheck(next.quota>=0&&next.purchased>=0&&Number.isFinite(next.cash),'resources');
        if(elapsed){
            const rows=next.resources.slice(s.resourceCount);
            const worked=new Set(rows.map(x=>x.character));
            for(const a of s.actors){
                const counts=roles[a.id]??=role();
                counts.slots++;
                const row=rows.find(x=>x.character===a.id&&x.units>0);
                if(row){
                    counts.work++;
                    if(/^(job|demo):city:/.test(row.job))counts.city++;
                }
                if(!s.overtime.includes(a.id)&&restEligible(s,a,worked))counts.recovery++;
                const lock=s.attendance?.[a.id];
                if(lock?.owner.startsWith('defense:')&&lock.until>u)counts.defense++;
                if(lock?.owner.startsWith('scout:')&&lock.until>u&&
                    Object.values(city!.intelligence).some(x=>x.sourceActorId===a.id&&x.observedAtSlot===u+1&&x.expiresAtSlot>u+1))counts.report++;
            }
            overtime+=s.overtime.length;
        }
        if(cmd.type==='city'&&cmd.action==='scout'){
            const t=b.city!.tenders.find(t=>t.tenderId===cmd.tenderId)!;
            scouts.push({id:t.tenderId,slot:u,actor:cmd.actorId,style:styleFor(b.city!,t,'blind'),
                price:priceFor(b.city!,t,'blind')});
        }
        if(cmd.type==='accept')attempts.set(cmd.job,u);
        if(cmd.type==='deliver'){
            const job=next.jobs.find(j=>j.id===cmd.job)!;
            if(job.status==='delivered'){
                const id=job.id,kind=job.cityTerms?'city':id.startsWith('job:fallback:')?'fallback':
                    id.startsWith('project:')?'project':'ordinary';
                completed.push({slot:u,id,kind});
                if(job.cityTerms)deliveries.push(u);
                else if(attempts.has(job.id))ordinary.push(u-attempts.get(job.id)!);
            }
        }
        for(const x of changes){
            if(x.kind==='StudioDelayed'||x.kind==='StudioSubcontracted')delays.push(x);
            if(x.tenderId)events.push([x.slot,x.kind,x.tenderId]);
            if(x.kind!=='BidEvaluated'||!x.tenderId)continue;
            const t=city!.tenders[x.tenderId]!;
            if(t.status==='lost'){
                if(++consecutive===2)lossPairs.push({slot:x.slot,liquid:cents(liquidCash(next)),recovery:null});
            }else if(t.submitted)consecutive=0;
        }
        if(elapsed&&lossPairs.some(x=>x.recovery===null)){
            const value=cents(liquidCash(next));
            for(const x of lossPairs)
                if(x.recovery===null&&value>Math.max(0,x.liquid))x.recovery=next.absoluteSlot-x.slot;
        }
    };
    function finish(run:Episode){
        const end=run.state,city=end.campaign!.city,ledger=accounts(start,end);
        const all=Object.values(city?.tenders??{});
        const opportunities=all.filter(t=>t.postedAt>=start.absoluteSlot||
            events.some(x=>x[2]===t.id)||start.campaign!.city?.tenders[t.id]?.status==='open');
        const tenders=opportunities.map(t=>{
            const [low,high]=publicPricing(c,t).soft,source=t.offer?.terms.sourceId;
            const relay=t.kind==='rescue'||t.kind==='subcontract';
            const delay=relay?delays.find(e=>e.sourceId===source&&
                e.missingWP===t.phaseWP[0]&&e.slot<=t.postedAt):undefined;
            if(relay)accountingCheck(source&&delay&&t.sourceStudio&&t.phaseWP[0]!>0,'relay');
            const prior=scouts.find(x=>x.id===t.id),bid=t.submitted;
            const timeline=events.filter(e=>e[2]===t.id);
            const at=(kind:string)=>timeline.find(e=>e[1]===kind)?.[0];
            const hearing=at('HearingOpened'),decision=at('BidEvaluated');
            return {id:t.id,client:t.orgId,template:t.templateId,posted:t.postedAt,closes:t.closeSlot,kind:t.kind,
                status:t.status,width:high-low,price:bid?.pricePermille,style:t.demo?.style,tier:t.demo?.tier,
                crew:t.demo?.contributors,assessed:t.scoreReceipt!==undefined,win:t.scoreReceipt?.winnerOrgId==='player',
                noBids:t.scoreReceipt?Object.keys(t.scoreReceipt.scores).length===0:null,
                noWinner:t.scoreReceipt?!t.scoreReceipt.winnerOrgId:null,
                signed:t.signedAt,rounds:t.defense?.answers.length,skipped:t.defense?.answers.includes('written'),
                hearingSlots:decision!==undefined&&hearing!==undefined?decision-hearing:null,
                ...(prior?{scout:{...prior,switched:t.demo?t.demo.style!==prior.style:null,
                    repriced:bid?bid.pricePermille!==prior.price:null,
                    // Absence is only observable once the submission window has closed.
                    abstained:bid?false:end.absoluteSlot>=t.closeSlot?true:null}}:{}),
                ...(relay?{relay:{source,missing:delay!.missingWP,slot:delay!.slot,studio:t.sourceStudio,
                    duplicates:all.filter(o=>o.offer?.terms.sourceId===source&&o.kind!=='direct').length-1}}:{})};
        });
        const people=Object.values(roles);
        const rest=people.reduce((n,x)=>n+x.recovery,0),slots=people.reduce((n,x)=>n+x.slots,0);
        const projects=ledger.entries,earned=projects.reduce((n,x)=>n+x.earned,0);
        const contribution=projects.reduce((n,x)=>n+x.contribution,0);
        return {reason:run.reason,error:run.error,from:start.absoluteSlot,to:end.absoluteSlot,
            chapter:end.campaign!.chapter,bankrupt:end.bankrupt,commands:run.commands.length,
            bids:tenders.filter(t=>t.price!==undefined).length,wins:tenders.filter(t=>t.win).length,
            signs:tenders.filter(t=>t.signed!==undefined).length,fulfilled:deliveries.length,
            failed:tenders.filter(t=>t.status==='failed').length,pending:tenders.filter(t=>t.status==='signed').length,
            scouts:scouts.length,rest,slots,overtime,stops,crises,earned,contribution,margin:earned>0?contribution/earned:null,
            begin:ledger.begin,finish:ledger.finish,delta:ledger.delta,
            details:{roles,chapters,tenders,events,ledger,lossPairs,ordinary,deliveries,completed}};
    }
    return {audit,finish,record};
}
export type Outcome=ReturnType<ReturnType<typeof meters>['finish']>;
