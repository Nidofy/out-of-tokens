import type {Content,State} from './model.js';
import type {getViewModel} from './simulation.js';
import {actorScene,canUnlockDuo,clarifyChance,effectiveSkills} from './campaign.js';
import {activeJob,candidates} from './job-directory.js';
import {balance,liquidCash,round} from './economy.js';
import {chapterGoal,chapterOffers} from './chapter-goal.js';
import {combos,officeView} from './office.js';
import {progress,projectCompleted} from './projects.js';
import {assignmentLocks} from './city/availability.js';
import {effectiveTerms} from './city/contract.js';
import {scheduleWork} from './city/scheduler.js';
import {publicSkills} from './city/clone.js';

type Full=ReturnType<typeof getViewModel>;
type Campaign=NonNullable<Full['campaign']>;
type Catalog=NonNullable<Full['catalog']>;
export type WorkView=Pick<Full,'absoluteSlot'|'cash'|'liquidCash'|'reputation'|'nextWeeklyBill'|'debtDue'|
    'quota'|'purchased'|'overtime'|'chapterGoal'|'possibleStops'|'fallbackOffer'|'pending'|'office'>&{
    catalog:Pick<Catalog,'versions'|'software'|'recruits'>|null;
    campaign:(Pick<Campaign,'chapter'|'chapterStarted'|'scene'|'research'|'unlocked'|'software'|'hardware'|
        'runRosterIds'|'researchedVersions'> & {
        career?:{origin:string};studio?:object;duty?:{front:string[]};
        incidents:Pick<Campaign['incidents'][number],'at'|'job'|'deadline'|'resolved'>[];
        relations:Record<string,{hunger:number}>;
    })|null;
    projects:Pick<Full['projects'][number],'id'|'chapter'|'job'|'route'|'retryCost'|'canAdvance'|'canRetry'|'completed'|'target'>[];
    living:{duos:{id:string;canUnlock:boolean}[]};
    actors:Pick<Full['actors'][number],'id'|'version'|'energy'|'busy'|'busyUntil'|'location'|'skills'|'price'|'modes'|'clarifyChance'>[];
    jobs:Pick<Full['jobs'][number],'id'|'template'|'posted'|'work'|'deadline'|'status'|'team'|'quality'|'hidden'|
        'reworked'|'overdue'|'clarifyingUntil'|'weights'|'reward'|'workSlots'|'passQuality'|'delivery'|'phases'>[];
};

type Worker=WorkView['actors'][number];
class WorkActor implements Worker {
    #s:State;
    #actor:State['actors'][number];
    #data:StaticBoard;
    #chance?:number;
    id:string;
    version:string;
    energy:number;
    busyUntil:number;
    busy:boolean;
    skills:Worker['skills'];
    location:Worker['location'];
    price:number;
    modes:Worker['modes'];
    constructor(s:State,a:State['actors'][number],data:StaticBoard,locked:Set<string>){
        const {v,skills,modes}=data.versions.get(a.version)!;
        this.#s=s;this.#actor=a;this.#data=data;
        this.id=a.id;this.version=a.version;this.energy=a.energy;this.busyUntil=a.busyUntil;
        this.busy=locked.has(a.id);this.location=actorScene(s,a);
        this.skills=s.campaign!.relations[a.id]?.bonuses[a.version]?effectiveSkills(s,a,v):skills;
        this.price=v.price;this.modes=modes;
    }
    get clarifyChance(){
        const {c}=this.#data;
        return this.#chance??=(c.campaign?.maxChapter??0)>=2?
            clarifyChance(this.#s,c,this.#actor,this.skills.recall,this.#data.brainstorm(this.#s)):1;
    }
}
function people(s:State,data:StaticBoard){
    const locked=assignmentLocks(s);
    return s.actors.map(a=>new WorkActor(s,a,data,locked));
}
function cards(s:State,data:StaticBoard){
    const {c,templates,b}=data;
    const rows:WorkView['jobs']=[];
    for(const j of candidates(s)){
        if(j.status!=='posted'&&!activeJob(j))continue;
        const {id,template,posted,deadline,status,quality,hidden,work,reworked,clarifyingUntil}=j;
        const {t,weights}=templates.get(template)!;
        rows.push({id,template,posted,deadline,status,quality,work,reworked,hidden,clarifyingUntil,
            team:j.team.length?j.team.map(({character,mode,role})=>({character,mode,role})):[],overdue:activeJob(j)&&s.absoluteSlot>deadline,
            weights,delivery:t.delivery,passQuality:t.qualityLines?.[0]??60,
            phases:j.cityTerms?.phases.length??t.phases??1,
            reward:j.cityTerms?effectiveTerms(j,j.phase,c)!.feeCents/100:round(t.reward*(j.rewardFactor??1)*b.rewardScale),
            workSlots:j.handover?.kind==='legacy'?j.handover.workSlots:j.cityTerms?j.duration/2:t.workSlots});
    }
    return rows;
}
function projects(s:State,c:Content){
    const rows:WorkView['projects']=[];
    for(const d of c.campaign?.projects??[]){
        if(d.chapter>s.campaign!.chapter)continue;
        const p=s.campaign!.projects?.[d.id],next=p?progress(s,d,p):null;
        const open=d.chapter===s.campaign!.chapter&&!p?.completed;
        rows.push({id:d.id,chapter:d.chapter,job:p?.job??null,route:p?.route??null,retryCost:d.retryCost,
            canAdvance:open&&!!next?.successful,canRetry:open&&!!next?.retry,completed:projectCompleted(s,d.id),target:next?.step.quality??null});
    }
    return rows;
}
function snapshot(){
    let old:string[]|undefined;
    return (values:string[])=>{
        if(old&&old.length===values.length){
            let i=0;
            while(i<values.length&&old[i]===values[i])i++;
            if(i===values.length)return old;
        }
        old=[...values];Object.freeze(old);
        return old;
    };
}
function campaign(s:State,data:StaticBoard):NonNullable<WorkView['campaign']>{
    const p=s.campaign!;
    const {scene,chapter,chapterStarted,research}=p;
    const relations:Record<string,{hunger:number}>={};
    for(const a of s.actors)relations[a.id]={hunger:p.relations[a.id]!.hunger};
    return {scene,chapter,chapterStarted,research,relations,unlocked:data.unlocked(p.unlocked),software:data.software(p.software),
        hardware:{...p.hardware},...(p.runRosterIds?{runRosterIds:data.roster(p.runRosterIds)}:{}),
        ...(p.researchedVersions?{researchedVersions:[...p.researchedVersions]}:{}),
        ...(p.duty?{duty:{front:[...p.duty.front]}}:{}),...(p.studio?{studio:{}}:{}),
        ...(p.career?{career:{origin:p.career.origin}}:{}),
        incidents:p.incidents.map(({at,deadline,job,resolved})=>({at,deadline,job,resolved}))};
}
function freeze<T>(x:T):T{
    if(x&&typeof x==='object'){
        for(const child of Object.values(x))freeze(child);
        Object.freeze(x);
    }
    return x;
}

function staticBoard(c:Content){
    const d=c.campaign!;
    const catalog:NonNullable<WorkView['catalog']>=freeze({
        versions:c.versions.map(({id,character,name,price,speed,skills})=>({id,character,name,price,speed,skills:publicSkills(skills)})),
        software:d.software.map(({id,name,nameEn,cost,research,requires})=>({id,name,nameEn,cost,research,requires:[...requires]})),
        recruits:d.recruits.map(({character,cost,reputation,minChapter})=>({character,cost,reputation,...(minChapter===undefined?{}:{minChapter})}))
    });
    const versions=new Map(c.versions.map((v,i)=>[v.id,{v,skills:catalog.versions[i]!.skills,modes:freeze([...v.modes])}]));
    const templates=new Map(c.commissions.map(t=>[t.id,{t,weights:freeze(publicSkills(t.weights))}]));
    const b=balance(c);
    let layout:Full['office']=null,chapter=-1,last:State['actors'][number]['version'][]=[];
    let prior:NonNullable<State['campaign']>['office'];
    function office(s:State):Full['office']{
        const p=s.campaign!,o=p.office;
        if(!o||!d.office)return null;
        if(!layout||prior!==o||layout.revision!==o.revision||chapter!==p.chapter||
            last.length!==s.actors.length||s.actors.some((a,i)=>a.version!==last[i])){
            layout=freeze(officeView(s,c))!;
            chapter=p.chapter;prior=o;
            last=s.actors.map(a=>a.version);
        }
        const reservations:NonNullable<Full['office']>['reservations']={};
        for(const id in o.reservations)reservations[id]={...o.reservations[id]!};
        return {...layout,reservations};
    }
    let cornerLayout:NonNullable<Full['office']>['items']|undefined,corner=false;
    function brainstorm(s:State){
        if(!s.campaign?.studio)return false;
        const items=office(s)!.items;
        if(cornerLayout!==items){
            cornerLayout=items;
            corner=combos(items,s.campaign.chapter).brainstorm;
        }
        return corner;
    }
    return {c,catalog,versions,templates,b,office,brainstorm,unlocked:snapshot(),software:snapshot(),roster:snapshot()};
}
type StaticBoard=ReturnType<typeof staticBoard>;

// Policy evaluation is synchronous. Never expose the source state, hidden
// city contracts or mutable catalog records, even through enumeration.
class Selection implements WorkView {
    #s:State;
    #data:StaticBoard;
    #crew?:WorkView['actors'];
    #cards?:WorkView['jobs'];
    #campaign?:WorkView['campaign'];
    #projects?:WorkView['projects'];
    #office?:WorkView['office'];
    #goal?:WorkView['chapterGoal'];
    #stops?:string[];
    #money?:number;
    #pending?:WorkView['pending'];
    constructor(s:State,data:StaticBoard){this.#s=s;this.#data=data;}
    get absoluteSlot(){return this.#s.absoluteSlot;}
    get cash(){return this.#s.cash;}
    get reputation(){return this.#s.reputation;}
    get quota(){return this.#s.quota;}
    get purchased(){return this.#s.purchased;}
    get overtime(){return [...this.#s.overtime];}
    get catalog(){return this.#data.catalog;}
    get liquidCash(){return this.#money??=liquidCash(this.#s);}
    get nextWeeklyBill(){
        const {b}=this.#data,s=this.#s;
        return b.weekly+[0,120,420][s.campaign!.subscription]!+s.electricity+round(s.loan*b.interest);
    }
    get debtDue(){return this.#s.debtPaid?0:this.#data.b.debt;}
    get chapterGoal(){return this.#goal??=chapterGoal(this.#s,this.#data.c);}
    get fallbackOffer(){return chapterOffers(this.#s,this.#data.c).fallbackOffer;}
    get pending(){
        const s=this.#s;
        if(!s.pending)return null;
        const event=this.#data.c.events.find(x=>x.id===s.pending!.card)!;
        return this.#pending??={...event,actors:candidates(s).find(j=>j.id===s.pending!.job)?.team.map(m=>m.character)??[],
            choices:event.choices.map(x=>({...x,...(x.effects?{effects:x.effects.map(e=>({...e}))}:{})}))};
    }
    get campaign(){return this.#campaign??=campaign(this.#s,this.#data);}
    get projects(){return this.#projects??=projects(this.#s,this.#data.c);}
    get jobs(){return this.#cards??=cards(this.#s,this.#data);}
    get actors(){return this.#crew??=people(this.#s,this.#data);}
    get living(){
        const {c}=this.#data;
        return {duos:(c.campaign?.living?.duos??[]).map(d=>({id:d.id,canUnlock:canUnlockDuo(this.#s,c,d)}))};
    }
    get office(){return this.#office??=this.#data.office(this.#s);}
    get possibleStops(){return this.#stops??=scheduleWork(this.#s,this.#data.c,undefined,true).stops.map(x=>x.character);}
}

/** Read a transient subset of the public view inside a synchronous decision. */
export function workObserver(c:Content){
    const data=staticBoard(c);
    return (s:State):WorkView=>new Selection(s,data);
}
