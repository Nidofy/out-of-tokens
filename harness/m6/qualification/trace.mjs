// The Node and browser harnesses call the same observer. It consumes no game RNG.
export async function trace(api,seed,commands){
    const {c,createInitialState,dispatchCommand,hash}=api;
    let s=createInitialState(c,seed);
    const steps=[],windows=[],due=new Set(),observed=new Set();
    // Include same-slot actions (including declining and withdrawing), and
    // transitions that can occur automatically without a player city command.
    const transitions=new Set(['HearingOpened','BidEvaluated','OfferExpired','OfferDeclined',
        'ContractSigned','CityDeliveryRecorded','BidWithdrawn','DemoReady','IntelReported','PendingChoice']);
    const mark=async index=>{
        const [full,ledger,resources]=await Promise.all([hash(s),hash(s.ledger),hash(s.resources)]);
        windows.push([index,s.absoluteSlot,full,ledger,resources]);
    };
    await mark(0);
    for(const [i,cmd] of commands.entries()){
        const before=s.absoluteSlot,previous=s.campaign.chapter;
        const r=dispatchCommand(s,cmd,c);
        s=r.state;
        const p=s.campaign,city=p.city,u=s.absoluteSlot;
        const tenders=Object.values(city?.tenders??{});
        for(const t of tenders){
            if(t.offer?.offerUntil)due.add(t.offer.offerUntil);
            if(t.defense?.until)due.add(t.defense.until);
        }
        const stages=tenders.map(t=>[t.id,t.version,t.status,t.defense?.answers?.length,t.jobId]);
        const work=s.jobs.filter(x=>['working','review','accepted','waiting'].includes(x.status))
            .map(x=>[x.id,x.phase,x.status,x.progress,x.deadline]);
        const cursor=city?['market','rival','client','intel','defense','demo']
            .map(k=>[city.rng[k].cursor,city.rng[k].draws]):null;
        const streams=[s.rng.board,s.rng.event,s.rng.quality,p.clarifyRng,cursor];
        const events=r.events.map(x=>[x.type,x.message]);
        const pending=s.pending?[s.pending.card,s.pending.slot,s.pending.job??null]:null;
        steps.push(JSON.stringify([r.error,u,p.chapter,p.chapterZero,s.bankrupt,pending,stages,work,events,streams]));
        let boundary=false;
        const cadence=c.campaign.city.rules.cadence;
        for(const t of tenders)if(!observed.has(t.id)){
            observed.add(t.id);
            boundary=true;
            due.add(t.closeSlot);
            due.add(t.closeSlot+cadence.hearingSlots);
            due.add(t.closeSlot+cadence.hearingSlots+cadence.offerSlots);
        }
        if(i===commands.length-1||boundary||previous!==p.chapter||r.error||
            before!==u&&(u%28===0||due.has(u)||city&&(u-city.unlockedAtSlot)%cadence.intervalSlots===0)||
            cmd.type==='city'||cmd.type==='choose'||events.some(([type])=>transitions.has(type)))
            await mark(i+1);
    }
    return {steps,windows};
}
