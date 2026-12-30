import {initialWardrobe,freshCareer,startDuty,migrateStudio,activeDemos,paidVersions,capacityForCompute,createStateBase,dealInitialBoard,enterCity,officeSlots,slotZone} from 'oot-core';
import type {Content,State} from 'oot-core';
import {legacySources,migrationResets} from './legacy-export.js';
import type {LegacySource,MigrationV2} from './legacy-export.js';
import type {MigrationSnapshot} from './shared.js';

function need(test:unknown):asserts test {
    if(!test)throw Error('MIGRATION_UNAVAILABLE');
}
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const positive=(n:number)=>Number.isFinite(n)&&n>=0;
const unique=(ids:unknown[])=>Array.isArray(ids)&&new Set(ids).size===ids.length;

export function sameOrigin(data:LegacySource,row:LegacySource){
    return (Object.keys(row) as (keyof LegacySource)[]).every(k=>data[k]===row[k]);
}
function validateOrigin(s:State,snap:MigrationSnapshot,v:MigrationV2){
    const row=legacySources.find(r=>sameOrigin(v,r));
    if(!row||v.migrationVersion!==2||row.targetEngine!==s.engineVersion||row.targetContent!==s.contentVersion)
        throw Error('INCOMPATIBLE_SAVE');
    need([v.sourceTextHash,v.sourceStateHash].every(x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)));
    if(v.wardrobeProgress!==undefined)need(row.mapping===4&&v.wardrobeProgress&&
        !Array.isArray(v.wardrobeProgress)&&typeof v.wardrobeProgress==='object'&&
        Object.entries(v.wardrobeProgress).every(([key,value])=>
            ['stopped','cleanChapter','acoustic','night','partial'].includes(key)&&value===true));
    if(row.mapping>=3){
        need(v.sourceArchive===undefined);
        const source=v.fullState;
        need(v.memory&&Array.isArray(v.memory.worked)&&v.memory.worked.every(id=>source?.actors.some(a=>a.id===id))&&Array.isArray(v.memory.receipts)&&Array.isArray(v.memory.learned)&&Array.isArray(v.memory.open));
        need(source?.campaign&&source.engineVersion===row.sourceEngine&&source.contentVersion===row.sourceContent&&
            source.seed===snap.seed&&source.cash===snap.cash&&source.absoluteSlot===v.sourceAbsoluteSlot&&v.resets.length===0);
        return;
    }
    const archived=v.sourceArchive;
    need(archived&&archived.engineVersion===row.sourceEngine&&archived.contentVersion===row.sourceContent&&
        archived.seed===snap.seed&&archived.absoluteSlot===v.sourceAbsoluteSlot);
    need(!v.fullState&&!v.memory&&JSON.stringify(v.resets)===JSON.stringify(migrationResets));
    need(natural(v.sourceAbsoluteSlot)&&v.debtDue===56&&(snap.debtPaid||v.sourceAbsoluteSlot<v.debtDue));
    need(v.graceWeek===null||v.graceWeek===Math.floor(v.sourceAbsoluteSlot/28));
    need([v.loanCents,v.electricityCents,v.advanceCents].every(natural)&&
        [v.cashCents,v.liquidCents,v.netCents].every(Number.isSafeInteger));
    need(v.liquidCents===v.cashCents-v.loanCents-v.advanceCents&&v.netCents===v.liquidCents-v.electricityCents);
    need(snap.cash===v.netCents/100&&!v.bankrupt&&v.netCents>=0);
    need([snap.debtPaid,v.phase,v.qualified,v.legacyWin,v.majorDelivered,v.bankrupt].every(x=>typeof x==='boolean'));
    need([v.quota,v.purchased,snap.founderXP,snap.reputation,snap.peakReputation].every(positive));
    need(snap.peakReputation>=snap.reputation&&natural(snap.runs)&&snap.runs>0);
}

function restoreOffice(c:Content,chapter:number,{items,nextId}:MigrationV2['office']){
    need(Array.isArray(items)&&items.length<=64&&natural(nextId)&&nextId>0);
    const slots=officeSlots(chapter),used=new Set<string>(),seen=new Set<string>();
    const catalog=c.campaign!.office!.catalog;
    return {nextId,revision:0,reservations:{},items:items.map(({id,kind,slot})=>{
        const def=catalog.find(d=>d.id===kind);
        need(def&&/^f[1-9]\d*$/.test(id)&&Number(id.slice(1))<nextId&&!seen.has(id));
        seen.add(id);
        if(slot!==null){
            need(slots.includes(slot)&&!used.has(slot)&&slotZone(slot)===def.zone);
            used.add(slot);
        }
        return {id,kind,slot};
    })};
}

/** Translate live version keys only. The frozen export, receipt labels and historical resources remain intact. */
function alias(c:Content,id:string){
    const names=c.campaign?.families?.rename;
    return names&&Object.hasOwn(names,id)?names[id]!:id;
}
function remap(c:Content,actors:{version:string}[],unlocked:string[],
    relations:Record<string,{training?:{version:string}|null;bonuses:NonNullable<State['campaign']>['relations'][string]['bonuses']}>){
    if(!c.campaign?.families)return;
    for(const a of actors)a.version=alias(c,a.version);
    for(const r of Object.values(relations)){
        if(r.training)r.training.version=alias(c,r.training.version);
        const copied=Object.entries(r.bonuses).map(([key,value])=>[alias(c,key),value] as const);
        need(unique(copied.map(([key])=>key)));
        r.bonuses=Object.fromEntries(copied);
    }
    for(let i=0;i<unlocked.length;i++)unlocked[i]=alias(c,unlocked[i]!);
}
function familyCarry(s:State,c:Content,worked:string[]=[]){
    const p=s.campaign!,families=c.campaign?.families;
    if(!families)return;
    if(c.campaign?.origins){
        p.career=freshCareer(s);
        if(p.finale?.ending)p.career.graduationPeak=s.peakReputation;
    }
    const oldIds=Object.keys(families.familyId).filter(id=>families.familyId[id]===id);
    const invited=new Set(p.invitations??[]);
    if(!p.runRosterIds){
        p.runRosterIds=oldIds;
        const earned=(id:string,version:string)=>s.actors.some(a=>a.id===id)&&p.researchedVersions!.includes(alias(c,version));
        if(earned('claude','claude.sonnet'))invited.add('claude_haiku');
        if(earned('kimi','kimi.k2'))invited.add('kimi_k2');
        if(earned('mistral','mistral.large'))invited.add('mistral_large');
        const ready=(id:string,n:number)=>s.actors.some(a=>a.id===id)&&(p.relations[id]?.affinity??0)>=n;
        const originalLocal=oldIds.filter(id=>c.versions.some(v=>v.character===id&&v.modes.includes('local')));
        p.inheritedEndings=[];
        if(oldIds.every(id=>ready(id,65)))p.inheritedEndings.push('warm-shop');
        if(originalLocal.every(id=>ready(id,85)))p.inheritedEndings.push('open-source');
    }
    p.invitations=[...invited];
    for(const id of Object.keys(families.familyId)){
        const base=c.versions.find(v=>v.character===id)!.id;
        if(!p.unlocked.includes(base))p.unlocked.push(base);
    }
    if(!p.duty){
        startDuty(s);
        p.duty!.worked=[...new Set([...worked,...s.resources.filter(r=>!r.automatic&&Math.floor(r.slot/28)===Math.floor(s.absoluteSlot/28))
            .map(r=>r.character).filter(id=>s.actors.some(a=>a.id===id))])];
    }
}

export function applyV2(c:Content,snap:MigrationSnapshot):State {
    const v=snap.v2,sp=snap.campaign&&structuredClone(snap.campaign),d=c.campaign;
    need(v&&sp&&d?.office&&d.city?.rules);
    need(c.balance?.debtSlot===56&&c.balance.debt===8000&&c.balance.weekly===2300&&c.balance.localCapacity===120);
    const s=createStateBase(c,snap.seed),p=s.campaign!;
    validateOrigin(s,snap,v);
    if(v.mapping===4){
        // Native seasons already have their own career, invitations, equipment
        // and per-week locks. Running familyCarry would replace the entire gallery.
        const inherited=structuredClone(v.fullState!),campaign=inherited.campaign!;
        need(campaign.career&&campaign.duty&&campaign.runRosterIds&&campaign.office);
        inherited.engineVersion=s.engineVersion;
        inherited.contentVersion=s.contentVersion;
        if(v.sourceEngine==='0.20.0'||v.sourceEngine==='0.20.1'){
            // Full native snapshots already contain the equipped wardrobe and
            // its earned flags. A second transport overlay would be ambiguous.
            need(campaign.wardrobe&&v.wardrobeProgress===undefined);
        }else{
            need(!campaign.wardrobe&&!campaign.wardrobeProgress);
            campaign.wardrobe=initialWardrobe(campaign);
            if(v.wardrobeProgress)campaign.wardrobeProgress={...v.wardrobeProgress};
        }
        return inherited;
    }
    if(v.fullState)return carryCampaign(c,s,v.fullState,v.memory);
    s.cash=snap.cash;s.debtPaid=snap.debtPaid;s.founderXP=snap.founderXP;s.runs=snap.runs;
    s.reputation=snap.reputation;s.peakReputation=snap.peakReputation;
    need(unique(snap.discovered)&&snap.discovered.every(id=>c.events.some(e=>e.id===id)));
    s.discovered=[...snap.discovered];s.quota=v.quota;s.purchased=v.purchased;
    if(v.graceWeek!==null)s.loanGraceWeek=v.graceWeek;
    s.absoluteSlot=p.chapterStarted=v.sourceAbsoluteSlot;
    need(natural(sp.chapter)&&sp.chapter<=(d.maxChapter??4)&&['pending','passed','missed'].includes(sp.chapterZero));
    need(unique(sp.completed)&&sp.completed.every(n=>natural(n)&&n<=sp.chapter));
    need(!v.phase||sp.chapter===0);
    need(!v.qualified||sp.chapter===1||sp.chapter===2);
    p.chapter=sp.chapter;p.chapterZero=sp.chapterZero;p.completed=[...sp.completed];
    p.inheritedDelivery={chapter:sp.chapter,phase:v.phase,qualified:v.qualified};
    need(positive(sp.research)&&[0,1,2].includes(sp.subscription));
    p.research=sp.research;p.subscription=sp.subscription;
    for(const k of ['compute','office','storage','network'] as const){
        need(natural(sp.hardware[k])&&sp.hardware[k]<=d.maxHardware);
        p.hardware[k]=sp.hardware[k];
    }
    s.localCapacity=capacityForCompute(c,p.hardware.compute);
    p.office=restoreOffice(c,p.chapter,v.office);
    need(unique(sp.software)&&sp.software.every(id=>d.software.some(x=>x.id===id)));
    remap(c,sp.recruited,sp.unlocked,sp.relations);
    need(unique(sp.unlocked)&&sp.unlocked.every(id=>c.versions.some(x=>x.id===id)));
    p.software=[...sp.software];p.unlocked=[...sp.unlocked];
    if(d.expansion)p.researchedVersions=paidVersions(c,p.unlocked);
    need(unique(sp.recruited.map(x=>x.id))&&d.initial.every(id=>sp.recruited.some(a=>a.id===id)));
    need(Object.keys(sp.relations).length===sp.recruited.length);
    s.actors=sp.recruited.map(({id,version})=>{
        need(sp.unlocked.includes(version)&&c.versions.some(x=>x.id===version&&x.character===id));
        const r=sp.relations[id];
        need(r&&positive(r.xp)&&positive(r.affinity)&&r.affinity<=100&&unique(r.stories));
        need(r.stories.every(story=>d.stories?.some(x=>x.id===story&&x.character===id)));
        for(const [ver,bonus] of Object.entries(r.bonuses)){
            need(c.versions.some(x=>x.id===ver&&x.character===id));
            need(Object.entries(bonus).every(([k,n])=>['code','write','reason','create','media','recall','alignment'].includes(k)&&natural(n)));
        }
        p.relations[id]={xp:r.xp,affinity:r.affinity,stories:[...r.stories],bonuses:structuredClone(r.bonuses),
            location:null,locationUntil:0,training:null,stress:0,hunger:0};
        return {id,version,energy:100,mood:70,load:0,busyUntil:0};
    });
    if(sp.duos){
        need(unique(sp.duos)&&sp.duos.every(id=>d.living?.duos.some(x=>x.id===id)));
        p.duos=[...sp.duos];
    }
    if(sp.gifted){
        for(const [actor,ids] of Object.entries(sp.gifted))
            need(Object.hasOwn(p.relations,actor)&&unique(ids)&&ids.every(id=>d.living?.gifts.some(x=>x.id===id)));
        p.gifted=structuredClone(sp.gifted);
    }
    for(const [id,reply] of Object.entries(v.chatLog)){
        const thread=d.living?.threads.find(t=>t.id===id);
        need(thread&&natural(reply)&&reply<thread.replies.length);
    }
    p.chatLog={...v.chatLog};
    need(unique(v.completedProjectIds)&&v.completedProjectIds.every(id=>d.projects?.some(x=>x.id===id&&x.chapter<=p.chapter)));
    p.completedProjectIds=[...v.completedProjectIds];
    const f=p.finale!;
    need(sp.souvenirs&&unique(sp.souvenirs)&&sp.souvenirs.every(id=>['slime','castle','paper'].includes(id)));
    need(typeof sp.endless==='boolean'&&(sp.ending===null||['independent','acquired','open-source','warm-shop','paperclip'].includes(sp.ending!)));
    f.souvenirs=[...sp.souvenirs];f.ending=sp.ending as typeof f.ending;f.endless=sp.endless;
    f.challengeWeek=Math.floor(v.sourceAbsoluteSlot/28);
    if(sp.endless)f.endlessAt=v.sourceAbsoluteSlot;
    // This target was initialized from defaults. Its empty studio is not legacy equipment.
    if(d.studio){delete p.studio;migrateStudio(s);}
    if(d.families){delete p.runRosterIds;delete p.duty;familyCarry(s,c);}
    dealInitialBoard(s,c);
    enterCity(s,c,[],v.legacyWin,v.majorDelivered);
    return s;
}

/** Extend an original, replayed city campaign. Never reinterpret its command log under new rules. */
function carryCampaign(c:Content,fresh:State,verified:State,memory?:MigrationV2['memory']):State {
    const s=structuredClone(verified),p=s.campaign!;
    need(c.campaign?.expansion&&p.office&&p.projects&&p.finale&&p.relations);
    s.engineVersion=fresh.engineVersion;
    s.contentVersion=c.version;
    remap(c,s.actors,p.unlocked,p.relations);
    if(p.researchedVersions)p.researchedVersions=p.researchedVersions.map(id=>alias(c,id));
    const ids=new Map(c.versions.map(x=>[x.id,x]));
    need(unique(p.unlocked)&&p.unlocked.every(id=>ids.has(id)));
    p.researchedVersions??=paidVersions(c,p.unlocked);
    need(unique(p.researchedVersions)&&p.researchedVersions.every(id=>p.unlocked.includes(id)));
    p.incidentRng??=fresh.campaign!.incidentRng!;
    for(const a of s.actors){
        const r=p.relations[a.id];
        need(r&&ids.get(a.version)?.character===a.id&&p.unlocked.includes(a.version));
        need(!r.training||ids.get(r.training.version)?.character===a.id);
        need(Object.keys(r.bonuses).every(key=>ids.get(key)?.character===a.id));
    }
    const teams=[...s.jobs.filter(j=>['pre-review','hotspot','accepted','waiting','working','review'].includes(j.status)).map(j=>j.team),
        ...activeDemos(s).map(t=>t.demo.team)];
    for(const team of teams)for(const m of team){
        const actor=s.actors.find(a=>a.id===m.character);
        need(actor&&ids.get(actor.version)?.modes.includes(m.mode));
    }
    if(c.campaign.studio&&!p.studio){
        const open=new Map(memory?.open??[]);
        for(const j of s.jobs.filter(j=>['accepted','working','review','waiting'].includes(j.status))){
            j.credits=(open.get(j.id+':'+j.phase)??[]).map(row=>row[0]);
            need(unique(j.credits)&&j.credits.every(id=>Object.hasOwn(p.relations,id)));
            const order=s.ledger.findIndex(row=>row.reason==='advance:'+j.id);
            if(order>=0)j.acceptedOrder=order;
            // Waiting is immutable between phases. A working team could have
            // been swapped after delivery, so it is not proof of retention.
            if(j.status==='waiting'&&j.phase>0&&j.progress===0)
                j.previousCrew=j.team.map(m=>m.character);
        }
        migrateStudio(s);
    }
    familyCarry(s,c,memory?.worked);
    if(c.campaign.origins)p.wardrobe=initialWardrobe(p);
    need(s.jobs.every(j=>c.commissions.some(t=>t.id===j.template)));
    return s;
}
