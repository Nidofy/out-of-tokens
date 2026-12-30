import {activeJob} from '../job-directory.js';
import type { CampaignContent, CampaignState, Content, Job, LivingContent, Member, Relation, Skill, StudioWardrobeState } from '../model.js';
import type { CampaignFallback, CityState, ContractTerms } from './model.js';

// Private state is an acyclic data tree. Copy every branch, including archived
// reports and optional terms. This copier must never decide public visibility.
export function copyTree<T>(value: T): T {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
        const a=new Array(value.length);
        for(let i=0;i<a.length;i++)if(Object.hasOwn(value,i))a[i]=copyTree(value[i]);
        return a as T;
    }
    // Each branch needs its own identity, even in archived rows. Avoid a second
    // tree of temporary key-value pairs on every command and preview.
    const from=value as Record<string,unknown>,result:Record<string,unknown>={};
    for(const key of Object.keys(from)){
        const child=copyTree(from[key]);
        if(key==='__proto__')Object.defineProperty(result,key,{value:child,enumerable:true,writable:true,configurable:true});
        else result[key]=child;
    }
    return result as T;
}
export const cloneCity = (city: CityState) => copyTree(city);
export const cloneFallback = (fallback: CampaignFallback) => copyTree(fallback);
export function cloneJob(job: Job): Job {
    return {
        ...job,
        ...(job.handover?{handover:copyTree(job.handover)}:{}),
        ...(job.previousCrew?{previousCrew:[...job.previousCrew]}:{}),
        ...(job.changedCrew?{changedCrew:[...job.changedCrew]}:{}),
        ...(job.credits?{credits:[...job.credits]}:{}),team:job.team.length?job.team.map(member=>({...member})):[],
        ...(job.cityTerms ? { cityTerms:copyTree<ContractTerms>(job.cityTerms) } : {}),
    };
}

// Explicit scalar lists keep future private fields out and preserve absent optionals.
type ScalarKey<T> = {[K in keyof T]-?: T[K] extends string | boolean | number | null | undefined ? K : never}[keyof T];
function fields<T extends object, K extends ScalarKey<T>>(from:T, ...keys:K[]): Pick<T,K> {
    const out={} as Pick<T,K>;
    for(const key of keys) if(Object.hasOwn(from,key)) out[key]=from[key];
    return out;
}
function record<T,U>(source:Record<string,T>, copy:(v:T)=>U): Record<string,U> {
    return Object.fromEntries(Object.entries(source).map(([key,value])=>[key,copy(value)]));
}

const hardwareFields=(h:CampaignState['hardware'])=>fields(h,'office','compute','storage','network');
const bonusFields=(b:Relation['bonuses'][string])=>fields(b,'code','write','reason','create','media','recall','alignment');

// Only scalar values are stored in the two character maps.
function sorted<T extends string>(map:Record<string,T>):Record<string,T>{
    return Object.fromEntries(Object.keys(map).sort().map(key=>[key,map[key]!]));
}
export function orderedWardrobe(w:StudioWardrobeState):StudioWardrobeState{
    return {outfits:sorted(w.outfits),accessories:sorted(w.accessories),furnitureEra:w.furnitureEra,vinylTrack:w.vinylTrack};
}

// The JSON migration snapshot includes these maps verbatim. Live dispatch
// orders their fields on the next command, including the command AFTER training
// finishes. Match that boundary without copying closed jobs or the whole city.
export function orderReplayFields(p:CampaignState){
    if(p.wardrobe)p.wardrobe=orderedWardrobe(p.wardrobe);
    p.hardware={office:p.hardware.office,compute:p.hardware.compute,storage:p.hardware.storage,network:p.hardware.network};
    for(const id in p.relations){
        const bonuses=p.relations[id]!.bonuses;
        for(const key in bonuses)bonuses[key]=bonusFields(bonuses[key]!);
    }
}

export function publicCampaign(p: CampaignState): Omit<CampaignState,'clarifyRng'|'lessonRng'|'incidentRng'|'city'|'fallback'|'arena'|'evening'|'wardrobeProgress'> {
    const f=p.finale, office=p.office;
    return {
        ...(p.wardrobe?{wardrobe:orderedWardrobe(p.wardrobe)}:{}),
        ...(p.career?{career:copyTree(p.career)}:{}),
        ...(p.duty?{duty:copyTree(p.duty)}:{}),
        ...(p.runRosterIds?{runRosterIds:[...p.runRosterIds]}:{}),
        ...(p.invitations?{invitations:[...p.invitations]}:{}),
        ...(p.inheritedEndings?{inheritedEndings:[...p.inheritedEndings]}:{}),
        ...(p.libraryStamp?{libraryStamp:{...p.libraryStamp}}:{}),
        ...(p.studio?{studio:copyTree(p.studio)}:{}),
        ...(p.researchedVersions ? {researchedVersions:[...p.researchedVersions]} : {}),
        ...fields(p,'chapter','chapterZero','scene','research','chapterStarted','subscription','lastTeaDay'),
        completed:[...p.completed], software:[...p.software], unlocked:[...p.unlocked],
        hardware:hardwareFields(p.hardware),
        incidents:p.incidents.map(x=>fields(x,'job','at','deadline','resolved','hazardId','severity','recurred','remedy')),
        ...(p.rewardedHazards?{rewardedHazards:[...p.rewardedHazards]}:{}),
        relations:record(p.relations,r=>({
            ...fields(r,'xp','affinity','location','locationUntil','stress','hunger','mealAt','inspirationAt','preferredSlot','expertise'),
            ...(r.remembered?{remembered:r.remembered.map(m=>fields(m,'kind','morning'))}:{}),
            stories:[...r.stories],
            training:r.training ? fields(r.training,'until','version','skill') : null,
            bonuses:record(r.bonuses,bonusFields),
        })),
        ...(p.gifted ? {gifted:record(p.gifted,a=>[...a])} : {}),
        ...(p.duos ? {duos:[...p.duos]} : {}),
        ...(p.chatLog ? {chatLog:{...p.chatLog}} : {}),
        ...(office ? {office:{
            revision:office.revision, nextId:office.nextId,
            items:office.items.map(x=>fields(x,'id','kind','slot')),
            reservations:record(office.reservations,r=>fields(r,'item','seat','job','zone','until')),
        }} : {}),
        ...(p.projects ? {projects:record(p.projects,v=>({
            ...fields(v,'route','step','job','attempts','completed'),history:[...v.history],
        }))} : {}),
        ...(f ? {finale:{
            ...fields(f,'ending','endless','endlessAt','challengeWeek'),
            expeditions:f.expeditions.map(x=>fields(x,'actor','world','until','claimed')),
            souvenirs:[...f.souvenirs], bids:f.bids.map(x=>fields(x,'job','rival','won')),
            challengeWins:[...f.challengeWins],
        }} : {}),
    };
}

export function publicJob(j: Job): Omit<Job,'cityTerms'|'handover'> {
    return {
        ...fields(j,'assurance','interfaceLesson','mediaLesson','flashMoment','haikuRefund','strictGate','scope','originalTemplate','rewardFactor','challengeWeek','id','template','status','posted','deadline','duration',
            'hidden','work','progress','weighted','review','defects','reworked','advance','quality','phase',
            'resumeAt','qualityBonus','clarifyingUntil','reviewCoverage','revealed'),
        team:j.team.map((m:Member)=>fields(m,'character','role','mode')),
    };
}
export const publicSkills=(s:Record<Skill,number>)=>fields(s,'code','write','reason','create','media','recall');

function publicLiving(l: LivingContent): LivingContent {
    return {
        gifts:l.gifts.map(g=>({...fields(g,'id','name','nameEn','cost','desc','descEn'),
            lovedBy:[...g.lovedBy],likedBy:[...g.likedBy]})),
        duos:l.duos.map(d=>({...fields(d,'id','title','titleEn','minDeliveries','desc','descEn'),
            actors:[...d.actors],bonus:fields(d.bonus,'kind','value','mode','category'),
            banter:d.banter.map(b=>fields(b,'speaker','zh','en'))})),
        threads:l.threads.map(t=>({...fields(t,'id','title','titleEn'),trigger:fields(t.trigger,'kind','value'),
            messages:t.messages.map(m=>fields(m,'speaker','zh','en')),
            replies:t.replies.map(r=>fields(r,'label','labelEn','targetActor','responseZh','responseEn'))})),
        clients:l.clients.map(x=>({...fields(x,'id','name','nameEn','role','roleEn','style'),quotes:copyTree(x.quotes)})),
        barks:record(l.barks,b=>({stage:copyTree(b.stage),social:copyTree(b.social),work:copyTree(b.work)})),
        eventQuotes:record(l.eventQuotes,q=>({default:[...q.default],...(q.byActor?{byActor:copyTree(q.byActor)}:{})})),
        slotBeats:copyTree(l.slotBeats),
    };
}

export function publicCatalog(p:CampaignContent, versions:Content['versions']) {
    return {
        ...(p.studio?{studio:copyTree(p.studio)}:{}),
        ...fields(p,'expansion','maxHardware','maxChapter'),
        ...(p.openingJobs ? {openingJobs:[...p.openingJobs]} : {}),
        ...(p.starterJobs ? {starterJobs:[...p.starterJobs]} : {}),
        living:p.living ? publicLiving(p.living) : undefined,
        office:p.office ? {
            catalog:p.office.catalog.map(d=>({...fields(d,'id','name','nameEn','zone','price','seats','minChapter','efficiency','energyCost'),...(d.upgradeFrom?{upgradeFrom:copyTree(d.upgradeFrom)}:{})})),
            computerVersions:[...p.office.computerVersions],computerTemplates:[...p.office.computerTemplates],
        } : undefined,
        projects:p.projects?.map(d=>({
            ...fields(d,'id','chapter','title','titleEn','brief','briefEn','requiredForChapter','retryCost','research','reputation','oldStreetTrust','honor'),
            routes:d.routes.map(r=>({...fields(r,'id','label','labelEn','description','descriptionEn'),
                steps:r.steps.map(step=>fields(step,'template','quality','feedback','feedbackEn'))})),
        })),
        stories:p.stories?.map(x=>({...fields(x,'id','character','affinity','text','textEn'),
            choices:x.choices.map(o=>fields(o,'label','labelEn','affinity','mood','research'))})) ?? [],
        initial:[...p.initial],
        recruits:p.recruits.map(x=>fields(x,'character','cost','reputation','minChapter')),
        software:p.software.map(x=>({...fields(x,'id','name','nameEn','cost','research'),requires:[...x.requires]})),
        versions:versions.map(v=>({...fields(v,'id','character','name','price','speed'),skills:publicSkills(v.skills)})),
    };
}

// A general editing copy must detach *every* archived row and retain key order.
export function cloneForPlanning(s:import('../model.js').State){return copyTree(s);}

// Internal projection only. No returned DTO retains the draft. A forecast
// can advance crews and demos, never reopen closed cards, append receipts
// to the caller or change an already resolved owner's contract.
export function forecastDraft(s:import('../model.js').State):import('../model.js').State {
    const {campaign:p,jobs,ledger,resources,eventHistory,...head}=s;
    const result:import('../model.js').State={...copyTree(head),
        jobs:jobs.map(j=>activeJob(j)||j.status==='posted'?cloneJob(j):j),
        ledger:ledger.slice(),resources:resources.slice(),eventHistory:eventHistory.slice()};
    if(!p)return result;
    const {city,arena,career,...traits}=p;
    const draft:CampaignState=copyTree(traits);
    result.campaign=draft;
    if(arena)draft.arena=arena;
    if(career)draft.career=career;
    if(city){
        const {tenders,...town}=city;
        const rows:CityState['tenders']={};
        for(const id of Object.keys(tenders)){
            const t=tenders[id]!;
            rows[id]=t.marketResolved&&t.status!=='signed'?t:copyTree(t);
        }
        draft.city={...copyTree(town),tenders:rows};
    }
    return result;
}
