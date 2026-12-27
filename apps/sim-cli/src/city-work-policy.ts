// Pure decisions: this module receives public cards and previews, never a state or a catalog file.
import type {Command,Member,Skill} from 'oot-core';
import type {observeDecisions} from 'oot-platform';
export type Board=ReturnType<typeof observeDecisions>;
export type View=Board['view'];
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
const advanced=(v:View,id:string)=>v.catalog!.versions.find(n=>n.character===id&&!v.campaign!.unlocked.includes(n.id));
export const reserve=(v:View)=>Math.max(2300,v.nextWeeklyBill);
const spendable=(v:View)=>Math.min(v.cash,v.liquidCash-reserve(v)-v.debtDue);
export function seats(v:View,zone:'work'|'meeting'){
    const office=v.office!;
    return office.capacity[zone]-Object.values(office.reservations).filter(r=>r.zone===zone).length;
}
export function supportSeat(v:View,actor:string,template:string){
    return v.office!.requirements.some(r=>r.actor===actor&&r.computerSupport)||v.office!.computerTemplates.includes(template)?'work':'meeting';
}
export const available=(v:View,limit=10)=>v.actors.filter(a=>!a.busy&&a.energy>=limit);
export const mode=(a:Worker):Member['mode']=>a.modes.includes('local')?'local':'cloud';
export const member=(a:Worker,role:Member['role']='worker'):Member=>({character:a.id,role,mode:mode(a)});
const skills:Skill[]=['code','reason','recall','create','media','write'];
export function fit(a:Worker,j:Card,v:View){
    const fastLocal=mode(a)==='local'&&v.campaign!.software.includes('vllm');
    return skills.reduce((s,k)=>s+j.weights[k]*10*(fastLocal&&k==='reason'?Math.min(10,a.skills[k]*1.3):a.skills[k]),0);
}
export const speed=(a:Worker,v:View)=>v.catalog!.versions.find(x=>x.id===a.version)!.speed;
export const daylight=(slot:number,end:number)=>{
    let n=0;
    for(let u=slot;u<end;u++)if(u%4<2)n++;
    return n;
};
const price=(a:Worker)=>mode(a)==='local'?a.price*.025:a.price*.5;
interface Assignment {team:Member[];quality:number;capacity:number;value:number}

// A conservative planning estimate. All actual work and checks run in dispatchCommand.
export function assignment(v:View,j:Card,policy:Policy,min=1,local=false,required=false):Assignment|undefined{
    const free=available(v,required?10:policy==='warm'?55:20)
        .filter(a=>!local||a.modes.includes('local')).sort(byId);
    const work=seats(v,'work'),meet=seats(v,'meeting');
    if(work<1||free.length<min)return;
    const target=Math.max(j.passQuality,v.projects.find(p=>p.job===j.id)?.target??0,
        j.delivery==='retainer'&&v.campaign!.chapter===2?80:0,
        j.delivery==='multi'&&v.campaign!.chapter===1?75:0);
    const turn=j.status==='posted'?j.workSlots:Math.max(1,daylight(v.absoluteSlot,j.deadline));
    const people=free.map(a=>({a,match:fit(a,j,v),output:fit(a,j,v)*speed(a,v)/10,
        needsWork:supportSeat(v,a.id,j.template)==='work'}));
    let best:Assignment|undefined;
    for(const first of people){
        const options=[first,...people.filter(b=>b!==first).sort((a,b)=>b.match-a.match||b.output-a.output||byId(a.a,b.a))];
        let total=0,weighted=0,cost=0;
        for(let n=1;n<=Math.min(work,options.length,required?4:2);n++){
            const worker=options[n-1]!;
            total+=worker.output;weighted+=worker.match*worker.output;cost+=worker.output*price(worker.a);
            const workers=options.slice(0,n);
            const review=people.filter(r=>!workers.includes(r)&&(r.needsWork?work>n:meet>0))
                .sort((a,b)=>b.match-a.match||byId(a.a,b.a))[0];
            for(const reviewer of [undefined,...(review&&n<4?[review]:[])]){
                const count=n+Number(!!reviewer);
                if(count<min)continue;
                const quality=weighted/total+(reviewer?.match??0)/10-j.hidden*8;
                const capacity=total*turn*1.05,missing=Math.max(0,j.work-capacity);
                const qMargin=quality-target;
                if(!required&&(missing>0||qMargin<(j.id.startsWith('project:')?0:3)))continue;
                const slots=Math.max(1,Math.ceil(j.work/total));
                const gross=j.reward* Math.min(1.15,.95+qMargin*.008);
                const value=(gross-cost*slots)/(Math.max(1,slots*(1+0.25*(count-1))))+
                    Math.min(10,qMargin)*18+(reviewer&&qMargin<15?45:0)-Math.max(0,-qMargin)*100-missing*40-
                    (j.delivery==='retainer'?count*35:0);
                if(best&&best.value>=value)continue;
                best={team:[...workers.map(x=>member(x.a)),...(reviewer?[member(reviewer.a,'reviewer')]:[])],
                    quality,capacity,value};
            }
        }
    }
    return best;
}

function choice(v:View):Command{
    const ranked=v.pending!.choices.map((x,index)=>{
        const effects=(x.effects??[]).reduce((n,e)=>n+(e.kind==='reset'?-1000:e.kind==='quality'?e.value*4:
            e.kind==='defects'?-25*e.value:e.kind==='mood'?e.value:0),0);
        return {index,value:x.cost>Math.max(0,v.cash)?-Infinity:x.multiplier*30+effects-x.cost*.16};
    }).sort((a,b)=>b.value-a.value||a.index-b.index);
    return {type:'choose',index:ranked[0]!.index};
}
export function priorities(v:View):Command|undefined{
    if(v.pending)return choice(v);
    const j=v.jobs.filter(j=>j.status==='review').sort((a,b)=>a.deadline-b.deadline||byId(a,b))[0];
    if(j)return {type:j.quality<j.passQuality&&!j.reworked&&!j.overdue?'rework':'deliver',job:j.id};
    const incident=v.campaign!.incidents.find(i=>!i.resolved&&i.at<=v.absoluteSlot&&v.absoluteSlot<=i.deadline);
    if(incident){
        const a=available(v,15).sort(byId)[0];
        if(a)return {type:'respond',job:incident.job,character:a.id};
    }
    if(v.campaign!.chapter<4&&v.chapterGoal.ready)return campaign('chapter','next');
}

function furnish(v:View,budget:number):Command|undefined{
    const o=v.office!,items=o.items.map(i=>({...i}));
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
    if(n)return {type:'office',revision:o.revision,items};
}
const upgrades=['gpt','kimi','gemini','claude','llama','mistral','bluewhale','qwen'];
const tools=['vllm','search','rag','prompt','analyst','sandbox','autotest','ci','explain',
    'management','crm','contract','tokenbank','versioncontrol','compact','filter','monitor'];
function upgrade(v:View):Command|undefined{
    const p=v.campaign!,cash=spendable(v)-1400,cat=v.catalog!;
    const duo=v.living.duos.find(d=>d.canUnlock);
    if(duo)return campaign('duo',duo.id);
    for(const id of upgrades){
        const a=v.actors.find(a=>a.id===id);
        if(!a||a.busy)continue;
        const best=[...cat.versions].reverse().find(x=>x.character===id&&p.unlocked.includes(x.id));
        if(best&&a.version!==best.id)return campaign('switch',a.id,best.id);
    }
    const buffer=Math.min(v.cash,v.liquidCash-reserve(v));
    const tool=cat.software.find(t=>t.id==='vllm')!;
    if(!p.software.includes(tool.id)&&p.research>=tool.research&&buffer>=tool.cost&&
        tool.requires.every(x=>p.software.includes(x)))return campaign('software',tool.id);
    if(cash<180)return;
    if(p.chapter>=2&&p.hardware.network<2&&cash>=[600,1800][p.hardware.network]!)
        return campaign('hardware','network');
    for(const id of ['gpt','kimi','claude','gemini','grok','minimax','seedance','glm','bluewhale','qwen','llama','mistral']){
        if(v.actors.some(a=>a.id===id)||p.runRosterIds&&!p.runRosterIds.includes(id))continue;
        const r=cat.recruits.find(x=>x.character===id)!;
        if(r&&r.cost<=cash&&p.chapter>=(r.minChapter??0)&&v.reputation>=r.reputation)
            return campaign('recruit',id);
    }
    const office=furnish(v,cash);
    if(office)return office;
    for(const id of upgrades.filter((_,i)=>i<2||p.chapter>=2)){
        if(!v.actors.some(a=>a.id===id))continue;
        const next=advanced(v,id);
        if(next&&p.research>=10&&cash>=600)return campaign('unlock',next.id);
    }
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
    for(const id of tools){
        const u=cat.software.find(s=>s.id===id)!;
        if(!p.software.includes(id)&&u.requires.every(x=>p.software.includes(x))&&
            u.research<=p.research&&u.cost<=cash)return campaign('software',id);
    }
}
const cityJob=(j:Card)=>j.id.startsWith('job:city:');
const committed=(v:View)=>v.jobs.filter(j=>j.status!=='posted');
function assignAccepted(b:Board,policy:Policy):Command|undefined{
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
    const free=v.actors.filter(a=>a.busyUntil<=v.absoluteSlot&&!v.overtime.includes(a.id)&&
        (a.location==='library'||a.location==='canteen')).sort((a,b)=>
        Number(b.location===p.scene)-Number(a.location===p.scene)||byId(a,b));
    const hungry=free.filter(a=>p.relations[a.id]!.hunger>=(policy==='warm'?50:60));
    const next=v.liquidCash-reserve(v)>=30?hungry[0]:undefined;
    if(next)return p.scene===next.location?campaign('meal',next.id):visit(next.location);
    const student=free.find(a=>a.location==='library'&&a.energy>=45&&(!p.duty||p.duty.front.includes(a.id)));
    if(student&&p.research<36)return p.scene==='library'?campaign('study',student.id):visit('library');
}
function supply(v:View):Command|undefined{
    if(v.possibleStops.length&&v.cash>=.5&&v.quota+v.purchased<400&&
        v.actors.some(a=>v.possibleStops.includes(a.id)&&mode(a)==='cloud'))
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
    const ranked=offers.flatMap(j=>{
        const priority=chapterPriority(v,j);
        const plan=assignment(v,j,policy);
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

export function decideWork(b:Board,policy:Policy,city?:()=>Command|undefined):Command{
    const v=b.view;
    return priorities(v)??assignAccepted(b,policy)??upgrade(v)??city?.()??
        (atDay(v)?takeJob(v,policy):night(v,policy))??supply(v)??{type:'advance'};
}
