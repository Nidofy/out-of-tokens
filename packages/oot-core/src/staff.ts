import {outfitSeries,universalAccessories} from './model.js';
import type {OutfitSeriesId,UniversalAccessoryId} from './model.js';
import {wear,isAccessoryUnlocked,isOutfitUnlocked} from './wardrobe.js';
import {activeDemos} from './city/model.js';
import {availability} from './city/availability.js';
import {mix,xorshift32} from './city/rng.js';
import type {Content,Job,Member,ResourceEntry,State} from './model.js';

export interface Families {
    familyId:Record<string,string>;
    teachers:Record<string,string[]>;
    rename:Record<string,string>;
}
export type Lesson={mentor:string;student:string};
export interface Study {
    count:number;
    teacher:string;
    known:string[];
    until:number;
}
export interface Duty {
    front:string[];
    aides:string[];
    week:number;
    worked:string[];
    helped:string[];
    coaching?:{day:number;tutors:string[];pupils:string[]};
    lessons:Record<string,Study>;
    extraStudy:number;
    reflective:boolean;
    academy?:string[];
    dragon?:boolean;
    dragonChat?:string;
}
export type StaffCommand=
    |{type:'staff';action:'outfit';character:string;outfit:OutfitSeriesId}
    |{type:'staff';action:'accessory';character:string;accessory:UniversalAccessoryId|null}
    |{type:'staff';action:'roster';front:string[];aides:string[]}
    |({type:'staff';action:'read'|'focus'}&Lesson)
    |{type:'staff';action:'academy';character:string;enabled:boolean}
    |{type:'staff';action:'reflect'|'appearance';enabled:boolean};
function need(ok:unknown,error='INVALID_ROSTER'):asserts ok {if(!ok)throw Error(error);}
export const isIdList=(xs:unknown):xs is string[]=>Array.isArray(xs)&&xs.length<=26&&
    Object.getPrototypeOf(xs)===Array.prototype&&Reflect.ownKeys(xs).length===xs.length+1&&
    Array.from({length:xs.length},(_,i)=>Object.getOwnPropertyDescriptor(xs,String(i))).every(d=>
        d?.enumerable&&'value' in d&&typeof d.value==='string'&&d.value.length>0);
export function exact(input:Record<string,unknown>,keys:string[],error='INVALID_ROSTER'){
    need([Object.prototype,null].includes(Object.getPrototypeOf(input))&&Reflect.ownKeys(input).length===keys.length&&
        keys.every(k=>{const d=Object.getOwnPropertyDescriptor(input,k);return d?.enumerable&&'value' in d;}),error);
}
export function parseLesson(input:unknown):Lesson{
    need(input&&typeof input==='object'&&!Array.isArray(input),'INVALID_LESSON');
    const v=input as Record<string,unknown>;
    exact(v,['mentor','student'],'INVALID_LESSON');
    need(typeof v.mentor==='string'&&typeof v.student==='string','INVALID_LESSON');
    return {mentor:v.mentor,student:v.student};
}
export function parseStaff(v:Record<string,unknown>):StaffCommand{
    const descriptor=Object.getOwnPropertyDescriptor(v,'action');
    need(descriptor?.enumerable&&'value' in descriptor);
    const type='staff',action:unknown=descriptor.value;
    if(action==='roster'){
        exact(v,['type','action','front','aides']);
        need(isIdList(v.front)&&isIdList(v.aides));
        return {type,action,front:[...v.front],aides:[...v.aides]};
    }
    if(action==='outfit'){
        exact(v,['type','action','character','outfit'],'INVALID_OUTFIT');
        need(typeof v.character==='string'&&outfitSeries.includes(v.outfit as OutfitSeriesId),'INVALID_OUTFIT');
        return {type,action,character:v.character,outfit:v.outfit as OutfitSeriesId};
    }
    if(action==='accessory'){
        exact(v,['type','action','character','accessory'],'INVALID_ACCESSORY');
        need(typeof v.character==='string'&&(v.accessory===null||
            universalAccessories.includes(v.accessory as UniversalAccessoryId)),'INVALID_ACCESSORY');
        return {type,action,character:v.character,accessory:v.accessory as UniversalAccessoryId|null};
    }
    if(action==='academy'){
        exact(v,['type','action','character','enabled']);
        need(typeof v.character==='string'&&typeof v.enabled==='boolean');
        return {type,action,character:v.character,enabled:v.enabled};
    }
    if(action==='reflect'||action==='appearance'){
        exact(v,['type','action','enabled']);need(typeof v.enabled==='boolean');
        return {type,action,enabled:v.enabled};
    }
    exact(v,['type','action','mentor','student']);
    need(action==='read'||action==='focus','INVALID_LESSON');
    return {type,action,...parseLesson({mentor:v.mentor,student:v.student})};
}
export const dutyLimit=(chapter:number)=>[4,6,9,12,12][Math.min(chapter,4)]!;
const week=(s:State)=>Math.floor(s.absoluteSlot/28);
const jobsInFlight=['working','hotspot','pre-review','waiting','review','accepted'];
export function dutyLock(s:State,id:string){
    const contract=s.jobs.find(j=>jobsInFlight.includes(j.status)&&(j.team.some(m=>m.character===id)||
        j.handover?.kind==='legacy'&&j.handover.pendingDeepScan?.character===id));
    if(contract)return {kind:'contract',owner:contract.id};
    const demo=activeDemos(s).find(t=>t.demo.team.some(m=>m.character===id));
    if(demo)return {kind:'demo',owner:demo.id};
    const p=s.campaign!,slot=s.absoluteSlot;
    const trip=p.finale?.expeditions.find(x=>x.actor===id&&x.until>slot);
    if(trip)return {kind:'expedition',owner:trip.world};
    const lock=p.city?.attendance?.[id];
    if(lock&&lock.until>slot)return {kind:'city',owner:lock.owner};
    if(s.overtime.includes(id))return {kind:'overtime',owner:String(slot+1)};
    const actor=s.actors.find(a=>a.id===id);
    if(actor&&actor.busyUntil>slot)return {kind:p.relations[id]?.training?'training':'personal',owner:String(actor.busyUntil)};
    return null;
}
export const onDuty=(s:State,id:string)=>!s.campaign?.duty||s.campaign.duty.front.includes(id);
export function startDuty(s:State){
    const p=s.campaign!;
    if(p.duty)return;
    const all=s.actors.map(a=>a.id);
    const locked=all.filter(id=>dutyLock(s,id));
    // Imported obligations retain their seats even if they exceed this chapter's new cap.
    // Only the original commitment may finish outside the new roster.
    p.duty={front:[...locked,...all.filter(id=>!locked.includes(id))].slice(0,dutyLimit(p.chapter)),
        aides:[],week:week(s),worked:[],helped:[],lessons:{},extraStudy:0,reflective:false};
    p.lessonRng=mix(s.seed^0x117c3db9);
}
export function refreshDuty(s:State){
    const duty=s.campaign?.duty;
    if(!duty||duty.week===week(s))return;
    if(duty.coaching)delete duty.coaching;
    duty.week=week(s);duty.worked=[];duty.helped=[];duty.extraStudy=0;
}
export function fillDuty(s:State){
    const p=s.campaign,d=p?.duty;
    if(!d||!p)return;
    for(const a of s.actors){
        if(d.front.length>=dutyLimit(p.chapter))return;
        if(!d.front.includes(a.id)&&!d.aides.includes(a.id)&&!d.helped.includes(a.id))d.front.push(a.id);
    }
}
export function markEvening(s:State,id:string,kind:'tea'|'plugin'|'class'){
    const p=s.campaign;
    if(!p?.career||s.absoluteSlot%4<2)return;
    if(p.evening?.slot!==s.absoluteSlot)p.evening={slot:s.absoluteSlot,uses:{}};
    p.evening.uses[id]=kind;
}
export function creditWork(s:State,id:string){
    const d=s.campaign?.duty;
    if(d&&!d.worked.includes(id))d.worked.push(id);
}
export function helper(s:State,c:Content,id:string){
    const d=s.campaign?.duty,f=c.campaign?.families?.familyId;
    return d&&f&&onDuty(s,id)?d.aides.find(a=>a!==id&&f[a]===f[id]&&!d.worked.includes(a)):undefined;
}
export function assist(s:State,c:Content,id:string){
    const tutor=helper(s,c,id);
    if(!tutor)return;
    const d=s.campaign!.duty!;
    if(!d.helped.includes(tutor))d.helped.push(tutor);
}
// The first paid daylight shift earns one note per tutor and pupil per
// day. Spend order breaks ties. Blocked work and idle seats never claim it.
function coachingFor(s:State,c:Content,id:string,log:NonNullable<Duty['coaching']>){
    const d=s.campaign!.duty!,family=c.campaign!.families!.familyId;
    if(!d.front.includes(id)||log.pupils.includes(id))return;
    return d.aides.find(a=>a!==id&&family[a]===family[id]&&!d.worked.includes(a)&&
        !log.tutors.includes(a)&&!dutyLock(s,a));
}
export function coachShift(s:State,c:Content,rows:ResourceEntry[],commit:boolean){
    const d=s.campaign?.duty;
    if(!d?.aides.length||s.absoluteSlot%4>=2)return;
    const day=Math.floor(s.absoluteSlot/4);
    const log=d.coaching?.day===day?{day,tutors:[...d.coaching.tutors],pupils:[...d.coaching.pupils]}:
        {day,tutors:[] as string[],pupils:[] as string[]};
    for(const row of rows){
        if(row.automatic||row.units<=0)continue;
        const actor=row.character,tutor=coachingFor(s,c,actor,log);
        if(!tutor)continue;
        row.aide=tutor;row.aideXP=1;
        log.tutors.push(tutor);log.pupils.push(actor);
        if(!commit)continue;
        d.coaching=log;
        if(!d.helped.includes(tutor))d.helped.push(tutor);
        s.campaign!.relations[actor]!.xp+=row.aideXP;
        s.ledger.push({slot:s.absoluteSlot,reason:'aide:'+tutor+':'+actor,amount:0});
    }
}
function validateRoster(s:State,front:string[],aides:string[]){
    const p=s.campaign!,d=p.duty!,all=[...front,...aides];
    need(front.length&&front.length<=dutyLimit(p.chapter)&&aides.length<=3&&new Set(all).size===all.length);
    need(all.every(id=>s.actors.some(a=>a.id===id)));
    need(!front.some(id=>d.helped.includes(id))&&!aides.some(id=>d.worked.includes(id)),'WEEK_CONFLICT');
    need(!d.front.some(id=>!front.includes(id)&&dutyLock(s,id))&&!aides.some(id=>!d.aides.includes(id)&&dutyLock(s,id)),'DUTY_LOCKED');
}
export function teacher(s:State,student:string):string|undefined{
    const r=s.campaign?.duty?.lessons[student];
    return r&&(r.count>=3||s.absoluteSlot<r.until)&&r.teacher?r.teacher:undefined;
}
function verify(s:State,c:Content,{mentor,student}:Lesson){
    const f=c.campaign?.families;
    need(f&&f.teachers[student]?.includes(mentor)&&f.familyId[mentor]===f.familyId[student]&&mentor!==student,'INVALID_LESSON');
    const a=s.actors.find(x=>x.id===mentor),b=s.actors.find(x=>x.id===student);
    need(a&&b,'INVALID_LESSON');
    return [a,b] as const;
}
function teach(s:State,{mentor,student}:Lesson){
    const d=s.campaign!.duty!;
    const r=d.lessons[student]??={count:0,until:0,teacher:mentor,known:[]};
    r.count=Math.min(3,r.count+1);
    if(!r.known.includes(mentor))r.known.push(mentor);
    r.teacher=mentor;
    r.until=r.count===3?0:s.absoluteSlot+28;
}
export function applyStaff(s:State,c:Content,cmd:StaffCommand){
    const p=s.campaign,d=p?.duty;
    need(p&&d&&c.campaign?.families);
    if(cmd.action==='roster'){
        validateRoster(s,cmd.front,cmd.aides);
        d.front=cmd.front;d.aides=cmd.aides;
    }else if(cmd.action==='outfit'||cmd.action==='accessory'){
        need(p.wardrobe&&s.actors.some(a=>a.id===cmd.character),'UNKNOWN_ACTOR');
        if(cmd.action==='outfit'){
            need(isOutfitUnlocked(s,c,cmd.character,cmd.outfit),'OUTFIT_LOCKED');
            wear(p,cmd.character,cmd.outfit);
        }else if(cmd.accessory===null)delete p.wardrobe.accessories[cmd.character];
        else{
            need(isAccessoryUnlocked(s,c,cmd.accessory),'ACCESSORY_LOCKED');
            p.wardrobe.accessories[cmd.character]=cmd.accessory;
        }
    }else if(cmd.action==='academy'){
        need(isOutfitUnlocked(s,c,cmd.character,'academy'));
        wear(p,cmd.character,cmd.enabled?'academy':'base');
    }else if(cmd.action==='appearance'){
        need(s.actors.some(a=>a.id==='gpt'));
        wear(p,'gpt',cmd.enabled?'astra_dragon':'astra_star');
    }else if(cmd.action==='reflect'){
        need(s.actors.some(a=>a.id==='bluewhale_flash'),'INVALID_LESSON');
        d.reflective=cmd.enabled;
    }else if(cmd.action==='focus'){
        const r=d.lessons[cmd.student];
        need(Object.hasOwn(d.lessons,cmd.student)&&r?.count===3&&(!cmd.mentor||r.known.includes(cmd.mentor)),'INVALID_LESSON');
        r.teacher=cmd.mentor;
    }else if(cmd.action==='read'){
        const pair=verify(s,c,cmd);
        need(s.absoluteSlot%4>=2&&p.scene==='library','READ_AT_NIGHT');
        for(const actor of pair){
            need(availability(s,c,actor,'life').legal,'ACTOR_BUSY');
            need(actor.energy>=10,'TIRED');
        }
        for(const actor of pair){
            markEvening(s,actor.id,'class');
            actor.energy-=10;actor.busyUntil=s.absoluteSlot+1;
            const r=p.relations[actor.id]!;
            r.location='library';r.locationUntil=s.absoluteSlot+1;
        }
        teach(s,cmd);
    }
}
export function lessonPossible(s:State,c:Content,j:Job,pair:Lesson){
    const f=c.campaign?.families;
    if(!f||!f.teachers[pair.student]?.includes(pair.mentor)||j.status!=='review')return false;
    const last=(j.cityTerms?.phases.length??c.commissions.find(t=>t.id===j.template)!.phases??1)-1;
    if(j.phase!==last||![pair.mentor,pair.student].every(id=>j.credits?.includes(id)&&j.team.some(m=>m.character===id)))return false;
    const shifts=new Set(s.resources.filter(r=>r.job===j.id&&!r.scan&&r.character===pair.mentor).map(r=>r.slot));
    return s.resources.some(r=>r.job===j.id&&r.character===pair.student&&!r.scan&&shifts.has(r.slot));
}
export function mentorDelivery(s:State,c:Content,j:Job,pair:Lesson){
    const [mentor]=verify(s,c,pair);
    need(lessonPossible(s,c,j,pair),'INVALID_LESSON');
    need(mentor.energy>=3,'TIRED');
    mentor.energy-=3;
    s.campaign!.relations[pair.student]!.xp+=6;
    teach(s,pair);
}
/** The one-time conversation is presentation only. No RNG, slot or payout. */
export function observeWorkshop(s:State,inRoom:(id:string)=>boolean){
    const p=s.campaign,d=p?.duty;
    if(!d?.dragon||d.dragonChat||p!.scene!=='workshop'||!d.front.includes('gpt'))return;
    if(!inRoom('gpt'))return;
    const sister=d.front.find(id=>id.startsWith('gpt_')&&inRoom(id));
    if(sister)d.dragonChat=sister;
}
export function staffView(s:State,c:Content){
    const p=s.campaign,d=p?.duty,f=c.campaign?.families;
    if(!p||!d||!f)return null;
    const day=Math.floor(s.absoluteSlot/4);
    const log=d.coaching?.day===day?d.coaching:{day,tutors:[],pupils:[]};
    const actors=s.actors.map(a=>({id:a.id,familyId:f.familyId[a.id]!,lock:dutyLock(s,a.id),
        coach:s.absoluteSlot%4<2?coachingFor(s,c,a.id,log)??null:null,
        helper:helper(s,c,a.id)??null,teacher:teacher(s,a.id)??null}));
    const pairs=actors.flatMap(a=>(f.teachers[a.id]??[]).filter(id=>actors.some(b=>b.id===id))
        .map(mentor=>({mentor,student:a.id})));
    const practical=s.jobs.filter(j=>j.status==='review').flatMap(j=>pairs.filter(pair=>lessonPossible(s,c,j,pair))
        .map(pair=>({...pair,job:j.id})));
    return {actors,coachingXP:1,limit:dutyLimit(p.chapter),pairs,practical};
}
export function matchFloor(s:State,j:{work:number},id:string,score:number){
    if(id==='gpt_sol'&&j.work<=45&&teacher(s,id)==='gpt')
        return Math.max(score,Math.min(.9,score+.05));
    return score;
}
export function lessonOutput(s:State,id:string,progress:number){
    if(id==='gemini_hydrogen'&&teacher(s,id)==='gemini_helium'&&!progress)return 1.15;
    if(id==='mistral'&&s.absoluteSlot%4===0&&teacher(s,id)==='mistral_large')return 1.28/1.2;
    return 1;
}
export function defectStudy(s:State,id:string,category:string|undefined){
    return category==='code'&&id==='gemini_hydrogen'&&teacher(s,id)==='gemini_neon'?.8:1;
}
export function lessonWork(s:State,c:Content,j:Job,m:Member,projection=false){
    const p=s.campaign!,id=m.character;
    const who=teacher(s,id);
    if(!who||m.role!=='worker')return;
    if(!projection&&id==='bluewhale_flash'&&m.mode==='local'&&p.duty!.reflective&&!j.flashRolled){
        j.flashRolled=true;
        p.lessonRng=xorshift32(p.lessonRng!);
        if(p.lessonRng/4294967296<.15){
            j.flashMoment=true;j.qualityBonus+=5;
        }
    }
    if(id==='gemini_hydrogen'&&who==='gemini'&&!j.mediaLesson&&c.commissions.find(t=>t.id===j.template)?.category==='media'){
        j.mediaLesson=true;j.qualityBonus+=4;
    }
    if(id==='qwen_coder'&&j.hidden&&!j.interfaceLesson&&c.commissions.find(t=>t.id===j.template)?.category==='code')
        j.interfaceLesson=true;
}
export const hiddenCost=(j:Job)=>Math.max(0,j.hidden-(j.interfaceLesson?1:0))*8;
