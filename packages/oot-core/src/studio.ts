import {lessonOutput,creditWork,markEvening} from './staff.js';
import type {Command,State,Skill,Job,Member,Content} from './model.js';
import {round} from './economy.js';
import {availability} from './city/availability.js';
import {projectCompleted} from './projects.js';
import type {Pay} from './city/contract.js';
import type {Furniture} from './office.js';

export interface Harness {
    id:string; name:string; alias:string; aliasEn:string; effect:string; effectEn:string;
    cost:number; rp:number; chapter:number; reputation:number; requires:string[];
}
export interface StudioContent {
    harnesses:Harness[];
    policies:{id:string;pair:string;name:string;nameEn:string;effect:string;effectEn:string}[];
    plugins:{id:string;name:string;nameEn:string;skill:Skill;season:number}[];
}
export interface StudioState {
    referrals?:import('./referrals.js').Referrals;
    lastReferrals?:NonNullable<ReturnType<typeof import('./referrals.js').referralView>>;
    kits:{id:string;serial:string;created:number;actor?:string}[];
    policies:string[];
    plugins:Record<string,{progress:number;weighted:number;stars:number;by:string[];quality?:number}>;
    featured?:string;
    whiteNoise:string[];
    garageFloor?:number;
    grantIds?:string[];
    batchAt?:number;
    weekendSince?:number;
    restMonday?:number;
    forecastNoiseAt?:number;
    latestTips?:{week:number;id:string;stars:number;amount:number};
}
const cap=(n:number)=>Math.max(0,Math.min(100,round(n)));
function check(ok:unknown,code:string):asserts ok{if(!ok)throw Error(code)}
export const freshStudio=():StudioState=>({kits:[],policies:[],plugins:{},whiteNoise:[]});
// The starter DSH opens Sol’s socket only. XP and expertise still require work.
export const kitSlotOpen=(xp:number,id:string,origin?:string)=>xp>=28||origin==='star'&&id==='gpt_sol';
export const levelOf=(xp:number)=>xp>=80?3:xp>=28?2:1;
export const policy=(s:State,id:string)=>!!s.campaign?.studio?.policies.includes(id);
export const equipped=(s:State,id:string)=>s.campaign?.studio?.kits.find(k=>k.actor===id)?.id;
export const seasonAt=(slot:number)=>Math.floor(slot/112)%4;
export const starsOf=(p:StudioState)=>Object.values(p.plugins).reduce((s,r)=>s+r.stars,0);
export const weekendBan=(s:State)=>policy(s,'weekend')&&s.absoluteSlot%28>=20&&s.absoluteSlot%4>=2;
export const afternoon=(s:State)=>policy(s,'sprint')&&s.absoluteSlot%28<20&&s.absoluteSlot%4===1;
export const rackUnits=(kind:string)=>kind==='mini-node'?240:kind==='gpu-rack'?1440:
    kind==='liquid-rack'?4940:kind==='quantum-cluster'?11940:0;
export const isLiquid=(kind:string)=>kind==='liquid-rack'||kind==='quantum-cluster';
export function gridFor(items:Furniture[],floor=0){
    let installed=120,saving=0;
    for(const rack of items){
        if(!rack.slot?.startsWith('server-'))continue;
        installed+=rackUnits(rack.kind);
        if(rack.kind==='quantum-cluster')saving=.15;
        else if(!saving&&rack.kind==='liquid-rack')saving=.1;
    }
    return {installed,capacity:Math.max(floor,installed),saving};
}
export function syncGrid(s:State){
    const p=s.campaign,b=p?.studio,o=p?.office;
    if(!b||!o||!p)return;
    if(p.chapter>0&&b.grantIds){
        const legacy=b.garageFloor??0;
        const boxes=o.items.filter(x=>b.grantIds!.includes(x.id)&&x.kind==='mini-node').sort((a,b)=>Number(!!b.slot)-Number(!!a.slot));
        // A few older saves could buy late-game compute before changing chapters.
        for(const box of boxes.slice(0,legacy>=3000?2:1)){
            box.kind=legacy>=24000?'quantum-cluster':legacy>=10000?'liquid-rack':'gpu-rack';
        }
        delete b.garageFloor;delete b.grantIds;o.revision++;
    }
    b.whiteNoise=b.whiteNoise.filter(id=>o.items.some(i=>i.id===id&&isLiquid(i.kind)));
    s.localCapacity=gridFor(o.items,b.garageFloor).capacity;
    // Legacy level remains a display/agent hint only. Never add it to the grid.
    p.hardware.compute=s.localCapacity>=24000?5:s.localCapacity>=10000?4:s.localCapacity>=3000?3:
        s.localCapacity>=1560?2:s.localCapacity>120?1:0;
}
export function migrateStudio(s:State){
    const p=s.campaign!,o=p.office!;
    if(p.studio)return;
    const b=p.studio=freshStudio(),n=p.hardware.compute;
    const garage=p.chapter===0;
    const pair=garage&&n>0?['mini-node','mini-node']:[
        [],['mini-node','gpu-rack'],['gpu-rack'],['gpu-rack','gpu-rack'],
        ['liquid-rack','liquid-rack'],['quantum-cluster','quantum-cluster']
    ][n];
    check(pair,'MIGRATION_UNAVAILABLE');
    const ids:string[]=[];
    for(const [i,kind] of pair.entries()){
        const slot=pair.length===1?o.items.find(x=>x.kind==='server'&&x.slot)?.slot??'server-1':'server-'+(i+1);
        let item=o.items.find(x=>x.slot===slot)??o.items.find(x=>x.kind==='server'&&!x.slot);
        if(!item){
            item={id:'f'+o.nextId++,kind,slot};o.items.push(item);
        }
        item.kind=kind;item.slot=slot;ids.push(item.id);
    }
    if(garage&&n){
        b.grantIds=ids;b.garageFloor=s.localCapacity;
    }
    syncGrid(s);
    rewardProject(s);
}
export const peakCapacity=(s:State)=>s.campaign?.studio?.batchAt===s.absoluteSlot-1&&s.absoluteSlot%4===0?
    Math.floor(s.localCapacity*.85):s.localCapacity;

export function addKit(s:State,id:string,copy=false){
    const b=s.campaign!.studio!,n=b.kits.filter(k=>k.id===id).length;
    if(n>(copy?1:0))return;
    b.kits.push({id,serial:id+'-'+(n+1),created:s.absoluteSlot});
}
export function rewardProject(s:State){
    if(s.campaign?.studio&&projectCompleted(s,'incubator'))addKit(s,'qoder');
}
export function harnessQuote(s:State,h:Harness){
    const p=s.campaign!,b=p.studio!,count=b.kits.filter(k=>k.id===h.id).length;
    const free=h.id==='opencode'&&starsOf(b)>=100;
    const project=h.id==='qoder'?projectCompleted(s,'incubator'):h.id==='claude-code'&&projectCompleted(s,'night-shift');
    const recipe=h.id!=='qoder'&&p.chapter>=h.chapter&&s.reputation>=h.reputation&&h.requires.every(x=>p.software.includes(x));
    const price=free&&count===0?0:Math.round(h.cost*(count?1.2:1));
    const rp=free&&count===0?0:h.rp;
    const error=count>=2?'KIT_LIMIT':count&&p.chapter<3?'KIT_CHAPTER':!(free||project||recipe||count)?'KIT_RECIPE':
        s.cash<price||p.research<rp?'INSUFFICIENT_RESOURCES':null;
    return {id:h.id,count,price,rp,error};
}

export function applyStudio(s:State,c:Content,cmd:Extract<Command,{type:'campaign'}>,pay:(cost:number,rp?:number)=>void){
    const {action,id,target}=cmd;
    if(!['craft','equip','pin','fan','policy','develop','feature','expertise'].includes(action))return false;
    const p=s.campaign!,b=p.studio,d=c.campaign!.studio,o=p.office;
    check(b&&d&&o,'INVALID_CAMPAIGN_COMMAND');
    const getActor=()=>{
        const a=s.actors.find(a=>a.id===id);
        check(a,'UNKNOWN_ACTOR');return a;
    };
    if(action==='pin'){
        getActor();
        const r=p.relations[id]!;
        const slot=target?.match(/^work-([1-9]|1[0-6])$/);
        check(target==='none'||slot&&Number(slot[1])<=[4,6,9,12,16][p.chapter]!,'INVALID_OFFICE_SLOT');
        if(target==='none')delete r.preferredSlot;else r.preferredSlot=target!;
    }
    if(action==='fan'){
        check(o.items.some(x=>x.id===id&&x.slot&&isLiquid(x.kind))&&['on','off'].includes(target??''),'INVALID_OFFICE_SLOT');
        b.whiteNoise=b.whiteNoise.filter(x=>x!==id);
        if(target==='on'){
            b.whiteNoise.push(id);
            if(p.wardrobe)(p.wardrobeProgress??={}).acoustic=true;
        }
    }
    if(action==='craft'){
        const h=d.harnesses.find(x=>x.id===id);check(h,'KIT_RECIPE');
        const q=harnessQuote(s,h);
        if(q.error)throw Error(q.error);
        if(q.price||q.rp)pay(q.price,q.rp);
        addKit(s,id,true);
    }
    if(action==='equip'){
        getActor();
        check(kitSlotOpen(p.relations[id]!.xp,id,p.career?.origin),'KIT_LEVEL');
        const kit=b.kits.find(k=>k.serial===target);
        const old=b.kits.find(k=>k.actor===id);
        check(target==='none'||kit&&!kit.actor,'KIT_OCCUPIED');
        const monday=s.absoluteSlot%28===0;
        check(monday||!old&&kit&&kit.created>=s.absoluteSlot-s.absoluteSlot%28,'KIT_LOCKED');
        if(old)delete old.actor;
        if(kit)kit.actor=id;
    }
    if(action==='expertise'){
        getActor();
        const r=p.relations[id]!;
        check(r.xp>=80&&!r.expertise&&(target==='builder'||target==='editor'),'EXPERTISE_LOCKED');
        r.expertise=target;
    }
    if(action==='policy'){
        const rule=d.policies.find(x=>x.id===id);
        check(rule&&(target==='on'||target==='off'),'INVALID_POLICY');
        check(s.absoluteSlot%28===0||rule.pair==='time'&&s.absoluteSlot%28<=20,'POLICY_LOCKED');
        const was=b.policies.includes('weekend');
        if(target==='on'){
            b.policies=b.policies.filter(other=>!d.policies.some(x=>x.pair===rule.pair&&x.id===other));
            b.policies.push(id);
        }else b.policies=b.policies.filter(other=>other!==id);
        if(!b.policies.includes('weekend'))delete b.weekendSince;
        else if(!was)b.weekendSince=s.absoluteSlot;
    }
    if(action==='develop'){
        const a=getActor(),spec=d.plugins.find(x=>x.id===target);
        check(spec&&p.software.includes('versioncontrol'),'PLUGIN_LOCKED');
        check(s.absoluteSlot%28>=20&&s.absoluteSlot%4>=2,'PLUGIN_WEEKEND');
        check(availability(s,c,a,'team').legal&&a.energy>=10,'ACTOR_BUSY');
        const t=b.plugins[spec.id]??={progress:0,weighted:0,stars:0,by:[]};
        check(t.progress<15,'PLUGIN_COMPLETE');
        const v=c.versions.find(v=>v.id===a.version)!;
        const score=Math.min(10,v.skills[spec.skill]+(p.relations[id]!.bonuses[a.version]?.[spec.skill]??0));
        const work=Math.min(15-t.progress,3+Math.floor(score/3));
        t.progress+=work;t.weighted+=work*score*10;
        if(!t.by.includes(id))t.by.push(id);
        if(t.progress===15)t.quality=round(t.weighted/15);
        markEvening(s,a.id,'plugin');creditWork(s,a.id);a.energy-=10;a.busyUntil=s.absoluteSlot+1;
    }
    if(action==='feature'){
        check(d.plugins.some(x=>x.id===id)&&b.plugins[id]?.quality!==undefined,'PLUGIN_LOCKED');
        b.featured=id;
    }
    return true;
}

export function closeStudioWeek(s:State,c:Content,pay:Pay){
    const p=s.campaign,b=p?.studio,d=c.campaign?.studio;
    if(!b||!d||!p)return false;
    for(const spec of d.plugins){
        const t=b.plugins[spec.id];
        if(t?.quality!==undefined)t.stars+=Math.max(5,Math.round(t.quality*.25+s.reputation*.3));
    }
    const choice=d.plugins.find(x=>x.id===b.featured);
    if(choice){
        const amount=choice.season===seasonAt(s.absoluteSlot-1)?240:120;
        b.latestTips={week:s.absoluteSlot/28,id:choice.id,stars:starsOf(b),amount};
        pay(s,amount,'plugin:'+choice.id);
    }
    return !!choice;
}
export function startStudioWeek(s:State){
    const p=s.campaign,b=p?.studio;if(!b||!p||s.absoluteSlot%28!==0)return;
    if(b.weekendSince!==undefined&&b.weekendSince<=s.absoluteSlot-8&&policy(s,'weekend')){
        b.restMonday=s.absoluteSlot;
        for(const a of s.actors){
            a.mood=cap(a.mood+12);
            const r=p.relations[a.id]!;r.stress=cap(r.stress-15);
        }
    }
}

export function startPhase(s:State,j:Job){
    if(!s.campaign?.studio)return;
    if(j.assurance!==undefined)delete j.assurance;
    if(!j.phase)j.acceptedOrder=s.ledger.length;
    j.strictGate=policy(s,'strict');
    if(j.strictGate)j.work=round(j.work*1.08);
    j.credits=[];
    j.previousCrew=j.team.map(m=>m.character);
    j.changedCrew=[];
}
export function phaseSwap(s:State,j:Job,team:Member[]){
    if(!s.campaign?.studio)return;
    const old=j.team;
    j.changedCrew=(j.changedCrew??[]).filter(id=>team.some(m=>m.character===id));
    if(old.length&&(j.phase>0||j.progress>0))for(const m of team){
        if(!old.some(prev=>prev.character===m.character)&&!j.changedCrew.includes(m.character))j.changedCrew.push(m.character);
    }
}
export function creditDelivery(s:State,c:Content,j:Job){
    const p=s.campaign;if(!p?.studio)return;
    const top=c.commissions.find(t=>t.id===j.template)!.qualityLines?.[2]??90;
    for(const id of j.credits??[])p.relations[id]!.xp+=j.quality>=top?7:5;
}
export const repairCost=(strict:boolean,arch:boolean,claude:boolean)=>Math.max(1,5-(strict?1:0)-(arch?1:0)-(claude?2:0));
export function repairOf(s:State,j:Pick<Job,'id'|'strictGate'>,reviewer:string){
    const p=s.campaign,r=p?.office?.reservations[reviewer];
    return repairCost(!!j.strictGate,!!(r?.job===j.id&&p?.office?.items.find(i=>i.id===r.item)?.kind==='arch-board'),
        equipped(s,reviewer)==='claude-code');
}

export type JobFrame=Pick<Job,'id'|'progress'|'team'|'template'> & Partial<Pick<Job,'phase'|'credits'|'previousCrew'|'changedCrew'|'strictGate'>>;
export function kitFactors(s:State,j:JobFrame,m:Member,progress=j.progress){
    const p=s.campaign,kit=equipped(s,m.character),first=progress===0;
    const retained=first&&!!j.phase&&j.previousCrew?.length===j.team.length&&j.team.every(x=>j.previousCrew?.includes(x.character));
    const context=retained?.25:first&&policy(s,'shared')?.2:0;
    const warm=kit==='codex'&&first&&!!j.phase;
    const fast=kit==='opencode'&&m.mode==='local'&&first&&!j.phase;
    const onboarding=kit!=='codex'&&!!j.changedCrew?.includes(m.character);
    const rest=p?.studio?.restMonday!==undefined&&s.absoluteSlot-p.studio.restMonday<2;
    const single=policy(s,'solo')&&m.role==='worker'&&j.team.filter(m=>m.role==='worker').length===1;
    const expert=p?.relations[m.character]?.expertise;
    const expertise=m.role==='worker'&&expert==='builder';
    const coverage=m.role==='reviewer'&&expert==='editor'?1.05:1;
    const output=lessonOutput(s,m.character,progress)*(warm?1.2:fast?1.18:1)*(onboarding?.85:1)*(rest?1.1:1)*(afternoon(s)?1.07:1)*(single?1.05:1)*(expertise?1.05:1);
    return {kit,context,output,coverage,price:(1-context)*(kit==='dsh'?.88:kit==='codex'?1.1:1),speed:kit==='antigravity'?.15:0};
}
export function teamFactors(s:State,j:JobFrame,planner?:string){
    const management=!!s.campaign?.software.includes('management');
    const plannerHelp=!!planner&&(equipped(s,planner)==='qoder'||planner==='gpt_terra'&&j.team.some(m=>m.character!==planner&&(m.character==='gpt'||m.character.startsWith('gpt_'))));
    const count=j.team.filter(m=>m.role==='worker').length;
    const extra=Math.max(0,count-2-(plannerHelp?1:0));
    const penalty=management?0:(policy(s,'shared')?.025:.05)*extra;
    const help=plannerHelp&&management?1.04:1;
    return {team:1-penalty,help};
}
export function adjustQuality(s:State,j:Job,value:number,random:number){
    if(!s.campaign?.studio)return value+random;
    const reviewer=j.credits?.some(id=>equipped(s,id)==='claude-code');
    const solo=policy(s,'solo')&&j.team.filter(m=>m.role==='worker').length===1;
    const covered=(j.assurance??0)/100;
    return value+4*covered+Math.max(reviewer?-2:-5,-5+5*covered,random)-(solo?2:0);
}
