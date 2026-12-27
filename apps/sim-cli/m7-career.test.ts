import {expect,it} from 'vitest';
import {loadCityCandidate,loadFullContent,loadContent,loadLivingCityContent} from 'oot-content';
import {activityEffects,createInitialState,dispatchCommand,getViewModel,endingReady,conclusion,canInvite,
    type OriginId,type CareerCommand,type State,type Command} from 'oot-core';
import {hash,hashRules} from 'oot-persistence';

const c=loadCityCandidate();
const seed=730061;
const fresh=()=>createInitialState(c,seed);
const view=(s:State)=>getViewModel(s,c);
const camp=(action:Extract<Command,{type:'campaign'}>['action'],id:string):Command=>({type:'campaign',action,id});
const graduate=(origin:OriginId,iron=false):CareerCommand=>({type:'career',action:'graduate',origin,iron});
const next=(s:State,n:number)=>act(s,...Array.from({length:n},()=>({type:'advance'} as const)));
function act(s:State,...commands:Command[]){
    for(const command of commands){
        const r=dispatchCommand(s,command,c);
        if(r.error)throw Error(JSON.stringify([command,r.error]));
        s=r.state;
    }
    return s;
}
function illegal(s:State,cmd:unknown,expected:string){
    const before=hash(s);
    const r=dispatchCommand(s,cmd,c);
    expect(r.error).toBe(expected);expect(r.events).toEqual([]);
    expect(r.state).toBe(s);expect(hash(s)).toBe(before);
}
it('refuses to graduate a vanilla, pre-expansion or city save before constructing a fresh state',()=>{
    for(const old of [loadContent(),loadFullContent(),loadLivingCityContent()]){
        const state=dispatchCommand(createInitialState(old,seed),{type:'advance'},old).state;
        const before=hash(state);
        const r=dispatchCommand(state,graduate('rescue',true),old);
        expect(r.error).toBe('CAREER_LOCKED');
        expect(r.events).toEqual([]);expect(r.state).toBe(state);
        expect(hash(state)).toBe(before);expect(state.absoluteSlot).toBe(1);
    }
});
function complete(peak=40){
    const s=fresh();s.peakReputation=peak;
    const p=s.campaign!;p.chapter=4;p.completed=[0,1,2,3,4];
    return act(s,camp('ending','acquired'));
}
it('publishes a fixed, complete invitation list before any hires and separates the two affinity denominators',()=>{
    const all=new Set<string>();
    expect(c.versions).toHaveLength(52);
    const v=complete();
    const entries=c.campaign!.origins!;
    expect(entries.map(o=>o.xp)).toEqual([0,12,15,15,20]);
    expect(entries.map(o=>view(act(v,graduate(o.id))).career!.local.length)).toEqual([8,5,6,5,5]);
    for(const {id,initial,roster,cash} of entries){
        const s=act(v,graduate(id)),p=s.campaign!;
        expect(s.cash).toBe(cash);
        expect(s.actors.map(a=>a.id)).toEqual(initial);
        expect(p.duty!.front).toEqual(initial);
        expect(p.runRosterIds).toEqual(roster);expect(new Set(roster).size).toBe(16);
        roster.forEach(x=>all.add(x));
        const result=view(s);
        result.campaign!.runRosterIds!.pop();result.career!.origins[0]!.roster.pop();
        expect(p.runRosterIds).toHaveLength(16);expect(entries[0]!.roster).toHaveLength(16);
        s.cash=100000;s.reputation=0;p.chapter=3;
        const outside=c.campaign!.recruits.find(x=>!roster.includes(x.character))!.character;
        illegal(s,camp('recruit',outside),'RECRUIT_LOCKED');
        expect(canInvite(p,outside)).toBe(false);
        const local=result.career!.local;
        const hire=(x:string)=>camp('recruit',x);
        const t=act(s,...local.filter(x=>!initial.includes(x)).map(hire));
        t.campaign!.completed.push(4);
        for(const x of local)t.campaign!.relations[x]!.affinity=85;
        expect(endingReady(t,c,'open-source')).toBe(true);
        expect(endingReady(t,c,'warm-shop')).toBe(false);
        t.campaign!.relations[local[0]!]!.affinity=84;
        expect(endingReady(t,c,'open-source')).toBe(false);
        const u=act(t,...roster.filter(x=>!t.actors.some(a=>a.id===x)).map(hire));
        for(const r of Object.values(u.campaign!.relations))r.affinity=65;
        expect(endingReady(u,c,'warm-shop')).toBe(true);
        u.campaign!.relations[roster[0]!]!.affinity=64;
        expect(endingReady(u,c,'warm-shop')).toBe(false);
        expect(u.campaign!.runRosterIds).toEqual(roster);
    }
    expect(all.size).toBe(26);
    const x=structuredClone(c);
    x.campaign!.origins![0]!.roster.reverse();
    expect(hashRules(x)).not.toBe(hashRules(c));
});
it('opens only the gifted DSH socket without raising XP or bypassing Monday swaps',()=>{
    const equip=(id:string,target:string):Command=>({type:'campaign',action:'equip',id,target});
    for(const iron of [false,true]){
        const s=act(complete(),graduate('star',iron));
        expect(s.campaign!.relations.gpt_sol!.xp).toBe(0);
        const blank=act(s,equip('gpt_sol','none'));
        expect(blank.campaign!.studio!.kits[0]!.actor).toBeUndefined();
        illegal(blank,equip('gpt','dsh-1'),'KIT_LEVEL');
        const refit=act(blank,equip('gpt_sol','dsh-1'));
        expect(refit.campaign!.studio!.kits).toEqual(s.campaign!.studio!.kits);
        expect(refit.campaign!.relations.gpt_sol!.xp).toBe(0);
        illegal(next(refit,1),equip('gpt_sol','none'),'KIT_LOCKED');
    }
});
it('applies each studio identity on top of its own ordinary and iron opening',()=>{
    for(const iron of [false,true]){
        const begin=(id:OriginId)=>act(complete(),graduate(id,iron));
        const garage=begin('garage'),star=begin('star'),audit=begin('audit');
        const spectrum=begin('spectrum'),rescue=begin('rescue');
        for(const s of [garage,star,audit,spectrum,rescue]){
            expect(s.campaign!.career!.iron).toBe(iron);
            if(iron){
                expect(view(s).loanLimit).toBe(0);expect(s.cash).toBe(3600);
                illegal(s,{type:'loan',amount:1},'LOAN_LIMIT');
            }else expect(act(s,{type:'loan',amount:1}).loan).toBe(1);
        }
        expect(garage.localCapacity).toBe(120);
        expect(star.campaign!.studio!.kits).toMatchObject([{id:'dsh',actor:'gpt_sol'}]);
        expect(star.quota-garage.quota).toBe(120);
        expect(next(star,8).quota-next(garage,8).quota).toBe(120);
        expect(audit.campaign!.software).toEqual(['explain']);
        const trial=audit.jobs.find(j=>j.handover)!;
        expect(trial.handover).toMatchObject({practice:true,workSlots:7});
        const accepted=act(audit,{type:'accept',job:trial.id});
        const bill=view(accepted).jobs.find(j=>j.id===trial.id)!.settlement;
        expect(bill.penalty).toBe(Math.round(bill.contract*10)/100);
        const active=accepted.jobs.find(j=>j.id===trial.id)!;
        const expired=next(accepted,active.deadline+Math.floor(active.duration/2)+1);
        expect(expired.jobs.find(j=>j.id===trial.id)?.status).toBe('breached');
        expect(expired.ledger.find(x=>x.reason==='breach:'+trial.id)?.amount).toBeCloseTo(-bill.advance-bill.penalty,2);
        expect(spectrum.campaign!.office!.items[0]!.kind).toBe('ergo-creative');
        expect(spectrum.jobs.slice(0,2).map(t=>t.template)).toEqual(['video','poster']);
        expect(spectrum.actors.every(a=>!view(spectrum).career!.allLocal.includes(a.id))).toBe(true);
        expect(rescue.campaign!.software).toEqual(['sandbox']);
        expect(next(rescue,12).jobs.filter(j=>j.handover).map(j=>j.posted)).toEqual([0,6,12]);
        expect(next(garage,12).jobs.some(j=>j.handover)).toBe(false);
    }
});
it('blocks cross-roster settlement previews and merges imported projects once into the permanent gallery',()=>{
    const won=complete(),p=won.campaign!;
    p.completedProjectIds=['incubator','inherited'];
    p.career!.gallery.projects=['incubator'];
    const cmd=graduate('star',true),before=hash(won);
    expect(activityEffects(won,c,cmd)).toMatchObject({error:'ACTIVITY_NOT_SUPPORTED',actors:[]});
    const again=act(won,cmd);
    expect(again.campaign!.career!.gallery.projects).toEqual(['incubator','inherited']);
    expect(act(won,cmd)).toEqual(again);
    expect(hash(won)).toBe(before);
});
it('freezes achievement XP, archives once and unlocks the four regular origins on an ordinary first win',()=>{
    const s=fresh();
    illegal(s,graduate('garage'),'CAREER_LOCKED');
    illegal(s,{...graduate('garage'),iron:'false'},'INVALID_CAREER');
    illegal(s,{...graduate('garage'),xp:100},'INVALID_CAREER');
    const won=complete(9),plan=conclusion(won)!;
    expect(plan.award).toBe(15);
    illegal(won,graduate('rescue'),'ORIGIN_LOCKED');
    illegal(won,{...graduate('garage'),origin:'__proto__'},'INVALID_CAREER');
    const after=act(won,graduate('audit',true));
    expect(after.founderXP).toBe(15);expect(after.campaign!.research).toBe(3);
    expect(after.campaign!.career!.chronicle).toEqual([plan]);
    expect(after.campaign!.career!.runId).not.toBe(plan.runId);
    illegal(after,graduate('star'),'CAREER_LOCKED');
    const playing=act(won,camp('endless','continue'));
    playing.peakReputation=200;
    expect(act(playing,graduate('audit',true))).toEqual(after);
    expect(act(won,graduate('audit',true))).toEqual(after);
    expect(won.campaign!.career!.chronicle).toHaveLength(0);
    const bad=structuredClone(won);bad.campaign!.career!.chronicle.push(plan);
    illegal(bad,graduate('garage'),'CAREER_LOCKED');
    after.bankrupt=true;after.peakReputation=53;
    const third=act(after,graduate('rescue',true));
    expect(third.founderXP).toBe(20);expect(third.campaign!.research).toBe(4);
    expect(third.campaign!.career!.chronicle.map(x=>x.award)).toEqual([15,5]);
    expect(third.campaign!.career!.chronicle.map(x=>x.iron)).toEqual([false,true]);
    s.bankrupt=true;s.peakReputation=125;
    illegal(s,graduate('garage',true),'ORIGIN_LOCKED');
    const retry=act(s,{type:'restart'});
    expect(retry.founderXP).toBe(12);expect(retry.campaign!.research).toBe(2);
    expect(retry.campaign!.career!.iron).toBe(false);
});
it('opens all 26 after entering endless and carries the gallery without carrying equipment or grants',()=>{
    const s=act(complete(),camp('endless','continue'));
    const p=s.campaign!;s.cash=50000;
    p.duty!.dragonChat='gpt_sol';p.duty!.dragon=false;
    p.finale!.souvenirs=['paper'];p.duos=['qwen-kimi'];p.libraryStamp={slot:0,job:'job',remedy:true};
    s.discovered.push('kept');
    p.studio!.plugins.test={progress:15,weighted:1000,quality:75,stars:122,by:['qwen']};
    const all=c.campaign!.recruits.filter(r=>!s.actors.some(a=>a.id===r.character));
    const t=act(s,...all.map(r=>camp('recruit',r.character)));
    expect(t.actors).toHaveLength(26);expect(view(t).career!.reunion).toBe(true);
    expect(t.campaign!.runRosterIds).toHaveLength(16);
    expect(t.campaign!.duty!.front).toHaveLength(12);
    const u=act(t,graduate('garage'));
    expect(view(u).career!.reunion).toBe(true);expect(u.discovered).toContain('kept');
    expect(u.campaign!.career!.gallery).toMatchObject({duos:['qwen-kimi'],jadeSpeakers:['gpt_sol'],messages:expect.arrayContaining(['jade-and-mint']),stamp:true,souvenirs:['paper'],plugins:{test:122}});
    expect(u.campaign!.studio!.plugins).toEqual({});expect(u.campaign!.finale!.souvenirs).toEqual([]);
    expect(u.actors).toHaveLength(4);expect(u.founderXP).toBe(28);expect(u.campaign!.research).toBe(4);
});
it('raises Haiku’s published chance but refunds energy only on the first actual miss for this contract',()=>{
    const character='claude_haiku',mentor='claude_opus';
    let s=act(complete(),graduate('audit'),camp('visit','library'));
    const student=(s:State)=>view(s).actors.find(a=>a.id===character)!;
    const chance=student(s).clarifyChance;
    s=act(next(s,2),{type:'staff',action:'read',mentor,student:character});
    expect(student(s).clarifyChance).toBeCloseTo(chance+.15);
    s=next(s,2);
    const job=s.jobs.find(j=>j.hidden>0&&j.status==='posted')!.id;
    const clarify={type:'clarify',job,character} as const;
    for(const cost of [10,15]){
        s.campaign!.clarifyRng=15872; // first uniform > 0.98
        const before=student(s).energy;
        const miss=act(s,clarify);
        expect(miss.jobs.find(j=>j.id===job)?.haikuRefund).toBe(true);
        expect(student(miss).energy).toBe(before-cost);
        s=next(miss,1);
    }
});
it('lets GLM-Air walk to the library in the evening and caps bonus research at two uses per week',()=>{
    const student='glm_air',mentor='glm';
    let s=act(complete(),graduate('audit'));
    s.reputation=20;s.campaign!.chapter=3;
    s=act(s,camp('recruit',mentor),camp('visit','library'));
    s=next(s,2);
    expect(view(s).actors.filter(a=>[student,mentor].includes(a.id)).map(a=>a.location)).toEqual(['library','library']);
    s=act(s,{type:'staff',action:'read',student,mentor});
    for(const [slot,amount] of [[3,3],[6,3],[7,2]] as const){
        s=next(s,slot-s.absoluteSlot);
        expect(view(s).actors.find(a=>a.id===student)?.studyRP).toBe(amount);
        const before=s.campaign!.research;
        s=act(s,camp('study',student));
        expect(s.campaign!.research-before).toBe(amount);
    }
    expect(s.campaign!.duty!.extraStudy).toBe(2);
    s=next(s,28-s.absoluteSlot);
    expect(s.campaign!.duty!.extraStudy).toBe(0);
});
