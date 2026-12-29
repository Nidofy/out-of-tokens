// Pure decisions: this module receives public cards and previews, never a state or a catalog file.
import type {Command,Member,WorkView} from 'oot-core';
import type {observeDecisions} from 'oot-platform';
export type Board=ReturnType<typeof observeDecisions>;
export type View=WorkView;
type WorkBoard={view:View;readonly city:Pick<NonNullable<Board['city']>,'contracts'>|null};
export type Worker=View['actors'][number];
export type Card=View['jobs'][number];
type CampaignAction=Extract<Command,{type:'campaign'}>['action'];
export const policies=['cash','blind','lean','tech','intel','risk','trust','open','warm'] as const;
export type Policy=typeof policies[number];
export const decisionLimit=32;
export const order=(a:string,b:string)=>a<b?-1:a>b?1:0;
export const byId=<T extends {id:string}>(a:T,b:T)=>order(a.id,b.id);
const atDay=(v:View)=>v.absoluteSlot%4<2;
const visit=(id:string):Command=>({type:'campaign',action:'visit',id});
const campaign=(action:CampaignAction,id:string,target?:string):Command=>
    ({type:'campaign',action,id,...(target?{target}:{})});
type Catalog=NonNullable<View['catalog']>;
function compileCatalog(cat:Catalog){
    const characters=new Map<string,Catalog['versions']>();
    for(const v of cat.versions){
        const row=characters.get(v.character)??[];
        row.push(v);
        characters.set(v.character,row);
    }
    return {characters,speeds:new Map(cat.versions.map(v=>[v.id,v.speed])),
        tools:new Map(cat.software.map(x=>[x.id,x])),recruits:new Map(cat.recruits.map(x=>[x.character,x]))};
}
// Only detached immutable catalogs can persist across decisions.
const catalogs=new WeakMap<Catalog,ReturnType<typeof compileCatalog>>();
function directory(cat:Catalog){
    const found=catalogs.get(cat);
    if(found)return found;
    const result=compileCatalog(cat);
    if(Object.isFrozen(cat))catalogs.set(cat,result);
    return result;
}
export const reserve=(v:View)=>Math.max(2300,v.nextWeeklyBill);
const spendable=(v:View)=>Math.min(v.cash,v.liquidCash-reserve(v)-v.debtDue);
export function seats(v:View,zone:'work'|'meeting'){
    const office=v.office!;
    let n=office.capacity[zone];
    for(const id in office.reservations)if(office.reservations[id]!.zone===zone)n--;
    return n;
}
export function supportSeat(v:View,actor:string,template:string){
    return v.office!.requirements.some(r=>r.actor===actor&&r.computerSupport)||v.office!.computerTemplates.includes(template)?'work':'meeting';
}
export const available=(v:View,limit=10)=>v.actors.filter(a=>!a.busy&&a.energy>=limit);
export const mode=(a:Worker):Member['mode']=>a.modes.includes('local')?'local':'cloud';
export const member=(a:Worker,role:Member['role']='worker'):Member=>({character:a.id,role,mode:mode(a)});
export function fit(a:Worker,j:Card,v:View){
    const fastLocal=mode(a)==='local'&&v.campaign!.software.includes('vllm');
    return matchScore(a,j,fastLocal);
}
function matchScore(a:Worker,j:Card,fastLocal:boolean){
    const w=j.weights,s=a.skills;
    // The addition order is part of policy tie breaking.
    return w.code*10*s.code+w.reason*10*(fastLocal?Math.min(10,s.reason*1.3):s.reason)+
        w.recall*10*s.recall+w.create*10*s.create+w.media*10*s.media+w.write*10*s.write;
}
export const speed=(a:Worker,v:View)=>Object.isFrozen(v.catalog!)?directory(v.catalog!).speeds.get(a.version)!:
    v.catalog!.versions.find(x=>x.id===a.version)!.speed;
export const daylight=(slot:number,end:number)=>{
    let n=0;
    for(let u=slot;u<end;u++)if(u%4<2)n++;
    return n;
};
const price=(a:Worker)=>mode(a)==='local'?a.price*.025:a.price*.5;
interface Assignment {team:Member[];quality:number;capacity:number;value:number}

function crewFor(v:View,free:Worker[]){
    const office=v.office!,fast=v.campaign!.software.includes('vllm');
    return {work:seats(v,'work'),meet:seats(v,'meeting'),people:free.slice().sort(byId).map(a=>({
        a,speed:speed(a,v),price:price(a),fastLocal:fast&&mode(a)==='local',
        computer:office.requirements.some(r=>r.actor===a.id&&r.computerSupport)
    }))};
}
// A conservative planning estimate. All actual work and checks run in dispatchCommand.
export function assignment(v:View,j:Card,policy:Policy,min=1,local=false,required=false):Assignment|undefined{
    const free=available(v,required?10:policy==='warm'?55:20)
        .filter(a=>!local||a.modes.includes('local'));
    return scoreTeam(v,j,crewFor(v,free),min,required);
}
function scoreTeam(v:View,j:Card,crew:ReturnType<typeof crewFor>,min:number,required:boolean):Assignment|undefined{
    const {work,meet}=crew;
    if(work<1||crew.people.length<min)return;
    const target=Math.max(j.passQuality,v.projects.find(p=>p.job===j.id)?.target??0,
        j.delivery==='retainer'&&v.campaign!.chapter===2?80:0,
        j.delivery==='multi'&&v.campaign!.chapter===1?75:0);
    const turn=j.status==='posted'?j.workSlots:Math.max(1,daylight(v.absoluteSlot,j.deadline));
    const needsComputer=v.office!.computerTemplates.includes(j.template);
    const people=crew.people.map(person=>{
        const match=matchScore(person.a,j,person.fastLocal);
        return {a:person.a,match,output:match*person.speed/10,needsWork:person.computer||needsComputer,price:person.price};
    });
    // Excluding the lead does not change the relative order of the others.
    const ranked=[...people].sort((a,b)=>b.match-a.match||b.output-a.output||byId(a.a,b.a));
    const reviewers=[...people].sort((a,b)=>b.match-a.match||byId(a.a,b.a));
    const limit=Math.min(work,people.length,required?4:2);
    let best:Omit<Assignment,'team'>|undefined;
    let lead:typeof people[number]|undefined,workerCount=0,check:Worker|undefined;
    const threshold=j.id.startsWith('project:')?0:3;
    const workers:typeof people=[];
    for(const first of people){
        workers.length=0;
        let total=0,weighted=0,cost=0,offset=0;
        for(let n=1;n<=limit;n++){
            if(n>1&&ranked[offset]===first)offset++;
            const worker=n===1?first:ranked[offset++]!;
            workers.push(worker);
            total+=worker.output;weighted+=worker.match*worker.output;cost+=worker.output*worker.price;
            const review=n<4?reviewers.find(r=>!workers.includes(r)&&(r.needsWork?work>n:meet>0)):undefined;
            for(let k=0;k<=(review?1:0);k++){
                const reviewer=k?review:undefined;
                const count=n+k;
                if(count<min)continue;
                const quality=weighted/total+(reviewer?.match??0)/10-j.hidden*8;
                const capacity=total*turn*1.05,missing=Math.max(0,j.work-capacity);
                const qMargin=quality-target;
                if(!required&&(missing>0||qMargin<threshold))continue;
                const slots=Math.max(1,Math.ceil(j.work/total));
                const gross=j.reward* Math.min(1.15,.95+qMargin*.008);
                const value=(gross-cost*slots)/(Math.max(1,slots*(1+0.25*(count-1))))+
                    Math.min(10,qMargin)*18+(reviewer&&qMargin<15?45:0)-Math.max(0,-qMargin)*100-missing*40-
                    (j.delivery==='retainer'?count*35:0);
                if(best&&best.value>=value)continue;
                best={quality,capacity,value};
                lead=first;workerCount=n;check=reviewer?.a;
            }
        }
    }
    if(!lead||!best)return;
    const team=[member(lead.a)];
    for(const other of ranked){
        if(team.length===workerCount)break;
        if(other!==lead)team.push(member(other.a));
    }
    if(check)team.push(member(check,'reviewer'));
    return {team,quality:best.quality,capacity:best.capacity,value:best.value};
}

function choice(v:View):Command{
    const ranked=v.pending!.choices.map((x,index)=>{
        const effects=(x.effects??[]).reduce((n,e)=>n+(e.kind==='reset'?-1000:e.kind==='quality'?e.value*4:
            e.kind==='defects'?-25*e.value:e.kind==='mood'?e.value:0),0);
        return {index,value:x.cost>Math.max(0,v.cash)?-Infinity:x.multiplier*30+effects-x.cost*.16};
    }).sort((a,b)=>b.value-a.value||a.index-b.index);
    return {type:'choose',index:ranked[0]!.index};
}
export function priorities(v:View,maxChapter=4):Command|undefined{
    if(v.pending)return choice(v);
    let j:Card|undefined;
    for(const row of v.jobs)if(row.status==='review'&&(!j||row.deadline<j.deadline||
        row.deadline===j.deadline&&byId(row,j)<0))j=row;
    if(j)return {type:j.quality<j.passQuality&&!j.reworked&&!j.overdue?'rework':'deliver',job:j.id};
    const incident=v.campaign!.incidents.find(i=>!i.resolved&&i.at<=v.absoluteSlot&&v.absoluteSlot<=i.deadline);
    if(incident){
        const a=available(v,15).sort(byId)[0];
        if(a)return {type:'respond',job:incident.job,character:a.id};
    }
    if(v.campaign!.chapter<Math.min(4,maxChapter)&&v.chapterGoal.ready)return campaign('chapter','next');
}

function furnish(v:View,budget:number):Command|undefined{
    const o=v.office!,items=[...o.items];
    let n=0;
    const want=Math.min(v.actors.length,9);
    for(const slot of o.slots){
        if(items.some(i=>i.slot===slot))continue;
        const kind=slot.startsWith('work-')&&Number(slot.slice(5))<=want?'basic':
            slot==='meeting-2'?'whiteboard':null;
        if(!kind)continue;
        const cost=o.catalog.find(x=>x.id===kind)!.price;
        if(budget<cost)break;
        items.push({id:'new:'+ ++n,kind,slot});
        budget-=cost;
    }
    if(n)return {type:'office',revision:o.revision,items:items.map(i=>({...i}))};
}
const upgrades=['gpt','kimi','gemini','claude','llama','mistral','bluewhale','qwen'];
const tools=['vllm','search','rag','prompt','analyst','sandbox','autotest','ci','explain',
    'management','crm','contract','tokenbank','versioncontrol','compact','filter','monitor'];
const hires=['gpt','kimi','claude','gemini','grok','minimax','seedance','glm','bluewhale','qwen','llama','mistral'];
// Build the ordered lists of possible upgrades when research or staffing
// changes. Prices, funds, busy flags and reputation are tested on every turn.
function candidatesFor(v:View,index:ReturnType<typeof compileCatalog>){
    const p=v.campaign!,office=v.office!;
    const switches:{position:number;version:string}[]=[],research:{id:string;chapter:number}[]=[];
    for(let i=0;i<upgrades.length;i++){
        const id=upgrades[i]!,position=v.actors.findIndex(a=>a.id===id);
        if(position===-1)continue;
        const options=index.characters.get(id)!;
        const next=options.find(n=>!p.unlocked.includes(n.id));
        if(next)research.push({id:next.id,chapter:i<2?0:2});
        for(let n=options.length-1;n>=0;n--){
            const version=options[n]!.id;
            if(!p.unlocked.includes(version))continue;
            if(v.actors[position]!.version!==version)switches.push({position,version});
            break;
        }
    }
    const recruit=hires.filter(id=>!v.actors.some(a=>a.id===id)&&(!p.runRosterIds||p.runRosterIds.includes(id)))
        .flatMap(id=>index.recruits.get(id)??[]);
    const available=tools.map(id=>index.tools.get(id)!).filter(u=>!p.software.includes(u.id)&&
        u.requires.every(x=>p.software.includes(x)));
    return {requirements:office.requirements,unlocked:p.unlocked,software:p.software,roster:p.runRosterIds,
        switches,recruit,research,available,vllm:available.find(x=>x.id==='vllm'),
        furnish:!!furnish(v,Infinity)};
}
const previous=new WeakMap<Catalog,ReturnType<typeof candidatesFor>>();
function choicesFor(v:View){
    const cat=v.catalog!,p=v.campaign!,prior=previous.get(cat);
    if(prior&&prior.requirements===v.office!.requirements&&prior.unlocked===p.unlocked&&
        prior.software===p.software&&prior.roster===p.runRosterIds)return prior;
    const list=candidatesFor(v,directory(cat));
    if(Object.isFrozen(cat)&&Object.isFrozen(list.requirements)&&Object.isFrozen(p.unlocked)&&
        Object.isFrozen(p.software)&&Object.isFrozen(p.runRosterIds))previous.set(cat,list);
    return list;
}
function upgrade(v:View):Command|undefined{
    const p=v.campaign!;
    const duo=v.living.duos.find(d=>d.canUnlock);
    if(duo)return campaign('duo',duo.id);
    const list=choicesFor(v);
    for(const row of list.switches){
        const a=v.actors[row.position]!;
        if(!a.busy)return campaign('switch',a.id,row.version);
    }
    const free=v.liquidCash-reserve(v);
    const cash=Math.min(v.cash,free-v.debtDue)-1400;
    const tool=list.vllm;
    if(tool&&p.research>=tool.research&&Math.min(v.cash,free)>=tool.cost)return campaign('software',tool.id);
    if(cash<180)return;
    if(p.chapter>=2&&p.hardware.network<2&&cash>=[600,1800][p.hardware.network]!)
        return campaign('hardware','network');
    for(const r of list.recruit)if(r.cost<=cash&&p.chapter>=(r.minChapter??0)&&v.reputation>=r.reputation)
        return campaign('recruit',r.character);
    if(list.furnish){
        const office=furnish(v,cash);
        if(office)return office;
    }
    if(p.research>=10&&cash>=600)for(const next of list.research)
        if(p.chapter>=next.chapter)return campaign('unlock',next.id);
    if(p.studio&&v.office&&p.hardware.compute<(p.chapter===0?1:2)){
        const o=v.office,rack=o.items.find(i=>i.slot==='server-1');
        const kind=p.chapter?'gpu-rack':'mini-node',price=(p.chapter?2800:600)-(o.catalog.find(d=>d.id===rack?.kind)?.price??0);
        if(cash>=price&&price>0)return {type:'office',revision:o.revision,items:rack?
            o.items.map(i=>i.id===rack.id?{...i,kind}:i):[...o.items,{id:'new:0',slot:'server-1',kind}]};
    }
    if(!p.studio&&p.hardware.compute<(p.chapter===0?1:2)&&cash>=[600,1800][p.hardware.compute]!)
        return campaign('hardware','compute');
    // Reserve the next 10 RP for the chapter gate before optional tooling.
    if(p.career&&p.chapter===2&&(p.researchedVersions?.length??0)<2)return;
    for(const u of list.available)if(u.research<=p.research&&u.cost<=cash)return campaign('software',u.id);
}
const cityJob=(j:Card)=>j.id.startsWith('job:city:');
const committed=(v:View)=>v.jobs.filter(j=>j.status!=='posted');
function assignAccepted(b:WorkBoard,policy:Policy):Command|undefined{
    const v=b.view;
    for(const j of v.jobs.filter(j=>j.status==='accepted').sort((a,b)=>a.deadline-b.deadline||byId(a,b))){
        const terms=cityJob(j)?b.city!.contracts.find(x=>x.jobId===j.id):undefined;
        const team=assignment(v,j,policy,terms?.minTeamSize,terms?.localOnly,true)?.team;
        if(team)return {type:'assign',job:j.id,team};
    }
}

function night(v:View,policy:Policy):Command|undefined{
    const p=v.campaign!;
    if(policy==='risk'&&p.chapter>=2){
        for(const j of v.jobs.filter(j=>j.status==='working'&&j.deadline<=v.absoluteSlot+(cityJob(j)?4:1))){
            for(const m of j.team.filter(m=>m.role==='worker')){
                const a=v.actors.find(a=>a.id===m.character)!;
                if(a.energy>=30&&a.busyUntil<=v.absoluteSlot&&!v.overtime.includes(a.id))
                    return {type:'overtime',character:a.id};
            }
        }
    }
    if(v.absoluteSlot%4===3)return;
    const overtime=v.overtime;
    const free=v.actors.filter(a=>a.busyUntil<=v.absoluteSlot&&!overtime.includes(a.id)&&
        (a.location==='library'||a.location==='canteen')).sort((a,b)=>
        Number(b.location===p.scene)-Number(a.location===p.scene)||byId(a,b));
    const hungry=free.filter(a=>p.relations[a.id]!.hunger>=(policy==='warm'?50:60));
    const next=v.liquidCash-reserve(v)>=30?hungry[0]:undefined;
    if(next)return p.scene===next.location?campaign('meal',next.id):visit(next.location);
    const student=free.find(a=>a.location==='library'&&a.energy>=45&&(!p.duty||p.duty.front.includes(a.id)));
    if(student&&p.research<36)return p.scene==='library'?campaign('study',student.id):visit('library');
}
function supply(v:View):Command|undefined{
    if(v.cash>=.5&&v.quota+v.purchased<400&&(v.absoluteSlot%4<2||v.overtime.length)&&
        v.actors.some(a=>a.busy&&mode(a)==='cloud'&&v.possibleStops.includes(a.id)))
        return {type:'buy',amount:Math.min(120,Math.floor(v.cash*2))};
}
const needed=(v:View,key:string)=>v.chapterGoal.requirements.some(r=>r.id===key&&!r.met);
const chapterPriority=(v:View,j:Card)=>j.id.startsWith('project:')?4:
    j.posted<v.campaign!.chapterStarted?0:
    j.delivery==='retainer'&&needed(v,'retainer')?3:
    j.delivery==='multi'&&(needed(v,'bid')||needed(v,'multi'))?2:0;

function takeJob(v:View,policy:Policy):Command|undefined{
    const p=v.campaign!,crew=available(v,policy==='warm'?55:20);
    const busy=committed(v).filter(j=>!cityJob(j));
    if(busy.length>=(policy==='warm'&&v.liquidCash>7000&&!busy.some(j=>j.delivery==='retainer')?1:2)||!crew.length||!seats(v,'work'))return;
    const project=v.projects.find(d=>d.id==='incubator'&&!d.completed&&p.chapter===d.chapter);
    if(project){
        if(!project.route){
            const developerStart=p.career?.origin==='rescue';
            return campaign('project-start',project.id,developerStart?'build':'guide');
        }
        if(project.canAdvance||project.canRetry&&spendable(v)>=project.retryCost)
            return campaign('project-next',project.id);
    }
    if(v.fallbackOffer?.legal&&v.liquidCash>=0&&crew.length>=2)
        return campaign('accept-fallback',v.fallbackOffer.id);
    const retainer=busy.some(j=>j.delivery==='retainer');
    const offers=v.jobs.filter(j=>j.status==='posted'&&!j.id.startsWith('handover:')&&
        (j.delivery!=='retainer'||!retainer&&needed(v,'retainer'))&&
        (v.liquidCash>=0||!j.hidden&&j.work*j.phases<=40));
    if(!offers.length)return;
    const pool=crewFor(v,crew);
    const ranked=offers.flatMap(j=>{
        const priority=chapterPriority(v,j);
        const plan=scoreTeam(v,j,pool,1,false);
        if(!plan&&!j.hidden)return [];
        const value=(plan?.value??j.reward/Math.max(1,j.work)*3)-j.hidden*65;
        return [{j,priority,value,plan}];
    }).sort((a,b)=>b.priority-a.priority||b.value-a.value||
        order(a.j.template,b.j.template)||byId(a.j,b.j));
    for(const {j,priority,plan} of ranked){
        if(j.clarifyingUntil>v.absoluteSlot&&!j.hidden){
            if(priority)return;
            continue;
        }
        if(j.hidden&&(!plan||priority||plan.quality<j.passQuality+5)){
            const scout=crew.filter(a=>seats(v,supportSeat(v,a.id,j.template))>0)
                .sort((a,b)=>b.clarifyChance-a.clarifyChance||byId(a,b))[0];
            if(scout)return {type:'clarify',job:j.id,character:scout.id};
        }
        if(plan&&j.clarifyingUntil<=v.absoluteSlot)return {type:'accept',job:j.id};
        if(priority)return;
    }
}

export function decideWork(b:WorkBoard,policy:Policy,city?:()=>Command|undefined,maxChapter=4):Command{
    const v=b.view;
    return priorities(v,maxChapter)??assignAccepted(b,policy)??upgrade(v)??city?.()??
        (atDay(v)?takeJob(v,policy):night(v,policy))??supply(v)??{type:'advance'};
}
