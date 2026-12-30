import {deliveryCount} from './job-directory.js';
import {combos} from './office.js';
import {applyStudio,equipped,freshStudio,syncGrid} from './studio.js';
import {remember} from './m7-life.js';
import {canInvite} from './career.js';
import {onDuty,helper,teacher,fillDuty,creditWork,markEvening} from './staff.js';
import { availability } from './city/availability.js';
import { copyTree, cloneCity, cloneFallback, publicCampaign } from './city/clone.js';
import {initialOffice} from './office.js';
import type { Actor, CampaignState, Command, Content, Relation, Scene, Skill, State, Version, DuoDef, Job, ChatThreadDef, LivingView } from './model.js';
import {applyFinale,tickFinale} from './finale.js';
import {applyProject} from './projects.js';
import {chapterGoal} from './chapter-goal.js';
import { liquidCash, round } from './economy.js';
const check = (ok: unknown, error: string) => { if (!ok) throw Error(error); };
const cap = (n: number) => Math.max(0, Math.min(100, n));
export const newRelation = (): Relation => ({ xp: 0, affinity: 0, location: null, locationUntil: 0, training: null, bonuses: {}, stories: [], stress: 0, hunger: 0 });
export function capacityForCompute(c: Content, level: number): number {
    const value = [c.balance?.localCapacity ?? 120, 200, 800, 3000, 10000, 24000][level];
    if (value === undefined) throw Error('INVALID_COMPUTE_LEVEL');
    return value;
}
import {initialWardrobe} from './wardrobe.js';
export function initialCampaign(c: Content): CampaignState {
    return { ...(c.campaign?.origins?{wardrobe:initialWardrobe()}:{}), ...(c.campaign?.studio?{studio:freshStudio()}:{}), ...(c.campaign?.expansion?{researchedVersions:[]}:{}), ...(c.campaign?.office?{office:initialOffice()}:{}), ...(c.campaign?.projects?{projects:{}}:{}), ...((c.campaign?.maxChapter??0)>=4?{finale:{ending:null,endless:false,endlessAt:0,expeditions:[],souvenirs:[],bids:[],challengeWeek:0,challengeWins:[]}}:{}), chapterStarted: 0, clarifyRng: 1, subscription: 0, incidents: [], chapter: 0, chapterZero: 'pending', completed: [], scene: 'workshop', research: 0, software: [], hardware: { office: 0, compute: 0, storage: 0, network: 0 }, unlocked: c.versions.filter((v, i, all) => all.findIndex(x => x.character === v.character) === i).map(v => v.id), relations: Object.fromEntries(c.campaign!.initial.map(id => [id, newRelation()])) };
}
export function cloneCampaign(p: CampaignState): CampaignState {
    return {
        ...publicCampaign(p),
        ...(p.wardrobeProgress?{wardrobeProgress:{...p.wardrobeProgress}}:{}),
        ...(p.arena?{arena:copyTree(p.arena)}:{}),
        ...(p.evening?{evening:copyTree(p.evening)}:{}),
        ...(p.completedProjectIds ? {completedProjectIds:[...p.completedProjectIds]} : {}),
        ...(p.inheritedDelivery ? {inheritedDelivery:{...p.inheritedDelivery}} : {}),
        clarifyRng:p.clarifyRng,
        ...(p.lessonRng!==undefined?{lessonRng:p.lessonRng}:{}),
        ...(p.incidentRng!==undefined ? {incidentRng:p.incidentRng} : {}),
        ...(p.city ? {city:cloneCity(p.city)} : {}),
        ...(p.fallback ? {fallback:cloneFallback(p.fallback)} : {}),
    };
}
export const owns = (s: State, id: string) => s.campaign?.software.includes(id) ?? false;
export function studyRP(s:State,id:string){
    return id==='glm_air'&&teacher(s,id)&&(s.campaign?.duty?.extraStudy??2)<2?3:2;
}
export function actorScene(s: State, a: Actor): Scene | 'expedition' {
    if (s.campaign?.finale?.expeditions.some(x=>x.actor===a.id && x.until>s.absoluteSlot)) return 'expedition';
    const r = s.campaign?.relations[a.id];
    if (r?.location && r.locationUntil > s.absoluteSlot) return r.location;
    if (s.absoluteSlot % 4 < 2 || s.overtime.includes(a.id)) return 'workshop';
    if(s.campaign?.career&&['claude_fable','claude_haiku','claude_opus','qwen_coder','glm_air','kimi_k2','gemini_neon','gpt_luna'].includes(a.id))return 'library';
    return ['qwen', 'claude', 'kimi', 'glm'].includes(a.id) ? 'library' : 'canteen';
}
export function effectiveSkills(s:State,a:Actor,v:Version,mode:'cloud'|'local'='cloud'){
    const b=s.campaign?.relations[a.id]?.bonuses[a.version],k=v.skills;
    // Keep the multiply-before-clamp rule for local reasoning. Do not
    // construct entries, pairs or a second copy of every version per shift.
    const reason=(k.reason+(b?.reason??0))*(mode==='local'&&owns(s,'vllm')?1.3:1);
    return {code:Math.min(10,k.code+(b?.code??0)),write:Math.min(10,k.write+(b?.write??0)),
        reason:Math.min(10,reason),create:Math.min(10,k.create+(b?.create??0)),
        media:Math.min(10,k.media+(b?.media??0)),recall:Math.min(10,k.recall+(b?.recall??0))};
}
export function effectiveVersion(s: State, c: Content, a: Actor, mode: 'cloud' | 'local' = 'cloud'): Version {
    const v = c.versions.find(v => v.id === a.version)!;
    const p = s.campaign;
    if (!p) return v;
    const b = p.relations[a.id]?.bonuses[a.version] ?? {};
    return { ...v, ...(p.researchedVersions&&(p.relations[a.id]?.affinity??0)>=65?{rhythm:v.rhythm.map(n=>n===.8?.95:n)}:{}), skills: effectiveSkills(s,a,v,mode), context: v.context + p.hardware.storage + (a.id==='kimi_k2'&&teacher(s,a.id)?2:0), stability: Math.min(10, v.stability + (b.alignment ?? 0)) };
}
export function tickCampaign(s: State) {
    tickFinale(s);
    const p = s.campaign;
    if (!p) return;
    for (const r of Object.values(p.relations)) if (r.training && r.training.until <= s.absoluteSlot) {
        const t = r.training, b = r.bonuses[t.version] ??= {};
        b[t.skill] = (b[t.skill] ?? 0) + 1;
        r.training = null;
    }
    if (s.absoluteSlot >= 56 && p.chapterZero !== 'passed') p.chapterZero = s.debtPaid && liquidCash(s) >= 0 && (s.jobs.some(j => j.phase > 0) || p.inheritedDelivery?.phase) ? 'passed' : 'missed';
}
const actions = ['craft','equip','pin','fan','policy','develop','feature','expertise','tea', 'duo', 'chat-reply', 'project-start', 'project-next', 'visit', 'chat', 'gift', 'meal', 'study', 'recall', 'recruit', 'unlock', 'switch', 'train', 'align', 'software', 'hardware', 'chapter', 'story', 'subscribe', 'expedition', 'ending', 'endless', 'bid', 'challenge', 'accept-fallback', 'decline-fallback'];
export function parseCampaign(v: Record<string, unknown>): Extract<Command, { type: 'campaign' }> {
    // Only data fields which survive a round trip through a command log.
    const proto=Object.getPrototypeOf(v);
    check(proto===Object.prototype||proto===null,'INVALID_CAMPAIGN_COMMAND');
    const keys=Reflect.ownKeys(v);
    const plain=keys.every(k=>{
        const p=Object.getOwnPropertyDescriptor(v,k);
        return p?.enumerable&&'value' in p&&['type','action','id','target'].includes(String(k));
    });
    check(plain&&['type','action','id'].every(k=>keys.includes(k))&&
        typeof v.action==='string'&&actions.includes(v.action)&&typeof v.id==='string'&&
        (v.target===undefined||keys.includes('target')&&typeof v.target==='string'),'INVALID_CAMPAIGN_COMMAND');
    const pair=['pin','fan','policy','develop','equip','expertise'].includes(v.action as string);
    if(pair||['craft','feature','accept-fallback','decline-fallback'].includes(v.action as string))
        check(keys.length===(pair?4:3)&&!!(v.id as string).trim()&&
            (!pair||typeof v.target==='string'&&!!v.target.trim()),'INVALID_CAMPAIGN_COMMAND');
    return { type: 'campaign', action: v.action as Extract<Command, { type: 'campaign' }>['action'], id: v.id as string, ...(v.target === undefined ? {} : { target: v.target as string }) };
}
export function applyCampaign(s: State, c: Content, cmd: Extract<Command, { type: 'campaign' }>) {
    check(s.campaign && c.campaign, 'NO_CAMPAIGN');
    const p = s.campaign!, spec = c.campaign!;
    if(applyProject(s,c,cmd)||applyFinale(s,c,cmd))return;
    const pay = (cash: number, research = 0) => { check(s.cash >= cash && p.research >= research, 'INSUFFICIENT_RESOURCES'); s.cash = round(s.cash - cash); p.research -= research; s.ledger.push({ slot: s.absoluteSlot, amount: -cash, reason: `campaign:${cmd.action}:${cmd.id}` }); };
    if(applyStudio(s,c,cmd,pay))return;
    if (cmd.action === 'tea') {
        check(cmd.id === 'all', 'INVALID_CAMPAIGN_COMMAND');
        const day = Math.floor(s.absoluteSlot / 4) + 1;
        check(p.lastTeaDay !== day, 'TEA_COOLDOWN');
        check(p.scene === 'workshop', 'WRONG_SCENE');
        const participants = s.actors.filter(a => actorScene(s,a) !== 'expedition'&&(!spec.expansion||s.absoluteSlot%4<2||teaAvailable(s,c,a)));
        check(participants.some(a => teaAvailable(s,c,a)), 'ACTOR_BUSY');
        pay(80); p.lastTeaDay = day;
        const extra=p.studio&&combos(p.office!.items,p.chapter).tea?3:0;
        for (const a of participants) { markEvening(s,a.id,'tea'); if(spec.expansion&&s.absoluteSlot%4>=2)a.busyUntil=s.absoluteSlot+1; a.energy=cap(a.energy+12); a.mood=cap(a.mood+8+extra); const r=p.relations[a.id]!; r.stress=cap(r.stress-8); }
        return;
    }
    if (cmd.action === 'duo') {
        const duo = spec.living?.duos.find(d => d.id === cmd.id);
        check(duo && !p.duos?.includes(cmd.id) && duo.actors.every(id => s.actors.some(a=>a.id===id)) && sharedDeliveries(s,duo)>=duo.minDeliveries, 'DUO_LOCKED');
        check(duoPresent(s,duo!), 'ACTOR_ELSEWHERE');
        check(duo!.actors.every(id=>!livingOccupied(s,c,s.actors.find(a=>a.id===id)!)), 'ACTOR_BUSY');
        (p.duos ??= []).push(duo!.id); p.research+=2;
        for (const id of duo!.actors) {const a=s.actors.find(a=>a.id===id)!,r=p.relations[id]!;a.mood=cap(a.mood+6);r.affinity=cap(r.affinity+3);}
        return;
    }
    if (cmd.action === 'chat-reply') {
        const thread=spec.living?.threads.find(t=>t.id===cmd.id);
        check(thread && isThreadUnlocked(s,thread) && !Object.hasOwn(p.chatLog??{},cmd.id), 'THREAD_LOCKED');
        check(cmd.target!==undefined && /^(0|1|2)$/.test(cmd.target) && Number(cmd.target)<thread!.replies.length, 'INVALID_CHOICE');
        const index=Number(cmd.target), reply=thread!.replies[index]!;
        (p.chatLog??={})[thread!.id]=index;
        const a=s.actors.find(a=>a.id===reply.targetActor);
        if(a){const r=p.relations[a.id]!;r.affinity=cap(r.affinity+2);a.mood=cap(a.mood+3);}
        return;
    }
    if (cmd.action === 'visit') { check(['workshop', 'canteen', 'library'].includes(cmd.id), 'UNKNOWN_SCENE'); p.scene = cmd.id as Scene; return; }
    if (cmd.action === 'recruit') {
        const recruit = spec.recruits.find(x => x.character === cmd.id);
        check(recruit && canInvite(p,cmd.id) && p.chapter >= (recruit.minChapter??0) && !s.actors.some(a => a.id === cmd.id) && (s.reputation >= recruit.reputation||!!p.invitations?.includes(cmd.id)||!!p.career&&p.chapter>=3), 'RECRUIT_LOCKED');
        pay(recruit!.cost);
        s.actors.push({ id: cmd.id, version: c.versions.find(v => v.character === cmd.id)!.id, energy: 100, mood: 70, load: 0, busyUntil: 0 });
        if(p.wardrobe&&cmd.id==='gpt')p.wardrobe.outfits.gpt='astra_star';
        p.relations[cmd.id] = newRelation(); fillDuty(s);return;
    }
    if (cmd.action === 'software') {
        const u = spec.software.find(x => x.id === cmd.id);
        check(u && !p.software.includes(cmd.id) && u.requires.every(id => p.software.includes(id)), 'UPGRADE_LOCKED');
        pay(u!.cost, u!.research); p.software.push(cmd.id); return;
    }
    if (cmd.action === 'hardware') {
        check(Object.hasOwn(p.hardware, cmd.id), 'UNKNOWN_HARDWARE');
        const key = cmd.id as keyof typeof p.hardware, level = p.hardware[key];
        check((key!=='office'||!p.office)&&(key!=='compute'||!p.studio),'USE_OFFICE_LAYOUT');
        check(level < spec.maxHardware, 'MAX_LEVEL'); pay([600, 1800, 4500, 10000, 24000][level]!); p.hardware[key]++;
        if (key === 'compute') s.localCapacity = capacityForCompute(c, p.hardware.compute);
        return;
    }
    if (cmd.action === 'chapter') {
        const ready = chapterGoal(s,c).ready;
        check(!p.completed.includes(p.chapter) && ready, 'CHAPTER_LOCKED');
        if(p.wardrobe){
            const progress=p.wardrobeProgress??={};
            if(!progress.partial&&!progress.stopped)progress.cleanChapter=true;
            delete progress.partial;
            delete progress.stopped;
        }
        p.completed.push(p.chapter);
        if(p.chapter < (spec.maxChapter ?? 0)) {p.chapter++;p.chapterStarted=s.absoluteSlot;delete p.inheritedDelivery;syncGrid(s);}
        return;
    }
    if (cmd.action === 'subscribe') {
        const level=Number(cmd.id);check([0,1,2].includes(level) && level !== p.subscription, 'INVALID_SUBSCRIPTION');
        // Pay the positive difference for the remainder of this week, never refund downgrades.
        pay(Math.ceil(Math.max(0, [0,120,420][level]!-[0,120,420][p.subscription]!) * (28-s.absoluteSlot%28)/28));
        p.subscription=level;return;
    }
    if(cmd.action === 'story') {
        const story=spec.stories?.find(t=>t.id===cmd.id);check(story,'UNKNOWN_STORY');
        const r=p.relations[story!.character],a=s.actors.find(a=>a.id===story!.character);
        check(r && a && r.affinity>=story!.affinity && !r.stories.includes(cmd.id) && actorScene(s,a)===p.scene && availability(s,c,a,'story').legal,'STORY_LOCKED');
        check(cmd.target==='0'||cmd.target==='1','INVALID_CHOICE');const choice=story!.choices[Number(cmd.target)]!;
        r!.affinity=cap(r!.affinity+choice.affinity);a!.mood=cap(a!.mood+choice.mood);p.research+=choice.research;r!.stories.push(cmd.id);
        if(!p.city || s.absoluteSlot%4<2)a!.busyUntil=s.absoluteSlot+1;
        return;
    }
    if (cmd.action === 'unlock') {
        const v = c.versions.find(v => v.id === cmd.id);
        check(v && s.actors.some(a => a.id === v.character) && !p.unlocked.includes(cmd.id), 'VERSION_LOCKED');
        pay(600, 10); p.unlocked.push(cmd.id); p.researchedVersions?.push(cmd.id); return;
    }
    const a = s.actors.find(a => a.id === cmd.id); check(a, 'UNKNOWN_ACTOR');
    const r = p.relations[a!.id]!;
    const assigned = livingOccupied(s,c,a!);
    check(a!.busyUntil <= s.absoluteSlot && !s.overtime.includes(a!.id), 'ACTOR_BUSY');
    if (cmd.action === 'switch') {
        check(!assigned, 'ACTOR_BUSY'); const v = c.versions.find(v => v.id === cmd.target && v.character === a!.id);
        check(v && p.unlocked.includes(v.id), 'VERSION_LOCKED'); a!.version = v!.id; a!.load = 0; return;
    }
    if (cmd.action === 'train' || cmd.action === 'align') {
        check(!assigned && c.versions.find(v => v.id === a!.version)!.modes.includes('local'), 'TRAINING_LOCKED');
        const skill = cmd.action === 'align' ? 'alignment' : cmd.target as Skill;
        check(['code', 'write', 'reason', 'create', 'media', 'recall', 'alignment'].includes(skill), 'UNKNOWN_SKILL');
        const b = r.bonuses[a!.version] ?? {};
        check(skill === 'alignment' ? !b.alignment : Object.entries(b).filter(([k]) => k !== 'alignment').reduce((n, [, x]) => n + (x ?? 0), 0) < 2, 'TRAINING_LIMIT');
        creditWork(s,a!.id);pay(300, 5); a!.busyUntil = s.absoluteSlot + (skill === 'alignment' ? 4 : 8); r.training = { until: a!.busyUntil, version: a!.version, skill }; r.location = 'library'; r.locationUntil = a!.busyUntil; return;
    }
    check(availability(s,c,a!,'life').legal, 'ACTOR_BUSY');
    check(actorScene(s, a!) === p.scene || (cmd.action === 'recall' && owns(s,'remote')), 'ACTOR_ELSEWHERE');
    if (cmd.action === 'recall') { check(actorScene(s,a!) !== 'workshop', 'ALREADY_HERE');if(owns(s,'remote') && actorScene(s,a!) !== p.scene) a!.mood=cap(a!.mood-(spec.expansion&&r.affinity>=40?2:5)); r.location = 'workshop'; r.locationUntil = s.absoluteSlot + 1; r.affinity = cap(r.affinity + 1); return; }
    if (cmd.action === 'meal') { check(p.scene === 'canteen' || p.scene === 'library', 'WRONG_SCENE'); pay(30);
        r.hunger=cap(r.hunger-(spec.expansion?60:50));r.stress=cap(r.stress-8);
        a!.energy = cap(a!.energy + 25); a!.mood = cap(a!.mood + (spec.expansion?10:8));
        if(spec.expansion){r.mealAt=s.absoluteSlot;remember(s,a!.id,'meal');} }
    if (cmd.action === 'study') {
        check(onDuty(s,a!.id),'OFF_DUTY');
        creditWork(s,a!.id);
        const rp=studyRP(s,a!.id);
        if(rp===3)p.duty!.extraStudy++;
        check(p.scene === 'library', 'WRONG_SCENE'); check(a!.energy >= 10, 'TIRED'); a!.energy -= 10; r.xp += p.studio?6:10; p.research += rp; }
    if (cmd.action === 'chat') { r.stress=cap(r.stress-10); a!.mood = cap(a!.mood + 5); r.affinity = cap(r.affinity + 3); }
    if (cmd.action === 'gift') {
        if(cmd.target===undefined || !spec.living){pay(60); a!.mood = cap(a!.mood + 10); r.affinity = cap(r.affinity + 5);}
        else {
            const gift=spec.living.gifts.find(g=>g.id===cmd.target);check(gift,'UNKNOWN_GIFT');pay(gift!.cost);
            const loved=gift!.lovedBy.includes(a!.id),liked=gift!.likedBy.includes(a!.id);
            a!.mood=cap(a!.mood+(loved?16:liked?12:8));r.affinity=cap(r.affinity+(loved?10:liked?7:4));
            if(loved||liked)r.stress=cap(r.stress-(loved?10:5));
            const gifts=(p.gifted??={})[a!.id]??=[];if(!gifts.includes(gift!.id))gifts.push(gift!.id);
        }
    }
    a!.busyUntil = s.absoluteSlot + 1;
}

export const clarifyChance=(s:State,c:Content,a:Actor,recall=effectiveVersion(s,c,a).skills.recall,
    corner=s.campaign?.studio&&combos(s.campaign.office!.items,s.campaign.chapter).brainstorm,
    category?:DuoDef['bonus']['category'])=>{
    const base=Math.min(.95,.35+.04*recall+(owns(s,'analyst')?.15:0));
    const chance=Math.min(1,base+(helper(s,c,a.id)?.10:0)+(a.id==='claude_haiku'&&teacher(s,a.id)?.15:0)+(corner?.05:0)+(equipped(s,a.id)==='qoder'?.1:0));
    if(!s.campaign?.duos?.length)return chance;
    let added=0;
    for(const d of c.campaign?.living?.duos??[]){
        if(d.bonus.kind!=='clarify'||!d.actors.includes(a.id)||!s.campaign.duos.includes(d.id))continue;
        const {mode,category:filter}=d.bonus;
        if(filter&&filter!==category)continue;
        const partner=s.actors.find(b=>b.id!==a.id&&d.actors.includes(b.id));
        if(!partner||actorScene(s,a)==='expedition'||actorScene(s,a)!==actorScene(s,partner))continue;
        // Clarification precedes assignment. A deployment filter requires
        // both current versions to support it, without booking either actor.
        if(mode&&![a,partner].every(b=>effectiveVersion(s,c,b).modes.includes(mode)))continue;
        added+=d.bonus.value;
    }
    return Math.min(1,chance+added);
};
export function clarifyRoll(s:State):number {let x=s.campaign!.clarifyRng;x^=x<<13;x^=x>>>17;x^=x<<5;s.campaign!.clarifyRng=x>>>0;return(x>>>0)/4294967296;}
export const needsFactor=(s:State,id:string)=>{const r=s.campaign?.relations[id];return r&&s.campaign&&r.hunger>=70?.85:1;};

function livingOccupied(s:State,c:Content,a:Actor):boolean {
    return !availability(s,c,a,'team').legal;
}
function teaAvailable(s:State,c:Content,a:Actor):boolean {
    return availability(s,c,a,'life').legal;
}
export function sharedDeliveries(s:State,d:DuoDef):number {
    return deliveryCount(s,j=>d.actors.every(id=>j.team.some(m=>m.character===id)));
}
function duoPresent(s:State,d:DuoDef):boolean {
    const scene=s.campaign?.scene;
    return d.actors.every(id=>{const a=s.actors.find(a=>a.id===id);if(!a)return false;const at=actorScene(s,a);return at===scene||(owns(s,'remote')&&at==='workshop');});
}
export function isThreadUnlocked(s:State,t:ChatThreadDef):boolean {
    if(!s.campaign || !t.messages.every(m=>s.actors.some(a=>a.id===m.speaker)) || !t.replies.every(r=>s.actors.some(a=>a.id===r.targetActor)))return false;
    const n=Number(t.trigger.value);
    switch(t.trigger.kind){
        case 'day':return Math.floor(s.absoluteSlot/4)+1>=n;
        case 'chapter':return s.campaign.chapter>=n;
        case 'deliveries':return s.jobs.filter(j=>j.status==='delivered').length>=n;
        case 'recruit':return s.actors.some(a=>a.id===t.trigger.value);
        case 'overtime':return s.overtime.length>0||s.actors.some(a=>a.lastOvertimeSlot!==undefined);
        case 'weeklyBill':return s.absoluteSlot>=28*n-2;
        case 'crisis':return s.crises.length>=n||s.crisisSince!==null;
    }
}
export function canUnlockDuo(s:State,c:Content,d:DuoDef,shared?:number){
    return !s.campaign?.duos?.includes(d.id)&&duoPresent(s,d)&&
        d.actors.every(id=>{const a=s.actors.find(a=>a.id===id);return a&&!livingOccupied(s,c,a);})&&
        (shared??sharedDeliveries(s,d))>=d.minDeliveries;
}
export function livingView(s:State,c:Content):LivingView {
    const p=s.campaign,defs=c.campaign?.living;
    const threads=(defs?.threads??[]).filter(t=>isThreadUnlocked(s,t)).map(t=>({id:t.id,title:t.title,titleEn:t.titleEn,messages:t.messages.map(m=>({...m})),replies:t.replies.map(r=>({...r})),chosenReply:p?.chatLog?.[t.id]??null}));
    return {teaReady:!!p&&(p.lastTeaDay??0)<Math.floor(s.absoluteSlot/4)+1&&s.cash>=80&&p.scene==='workshop'&&s.actors.some(a=>actorScene(s,a)!=='expedition'&&teaAvailable(s,c,a)),
        gifted:Object.fromEntries(Object.entries(p?.gifted??{}).map(([id,gifts])=>[id,[...gifts]])),
        duos:(defs?.duos??[]).map(d=>{const shared=sharedDeliveries(s,d),unlocked=p?.duos?.includes(d.id)??false;return {id:d.id,actors:[...d.actors] as [string,string],title:d.title,titleEn:d.titleEn,desc:d.desc,descEn:d.descEn,sharedDeliveries:shared,unlocked,canUnlock:canUnlockDuo(s,c,d,shared)};}),
        threads,unreadThreads:threads.filter(t=>t.chosenReply===null).length};
}
// Shared resolution/preview predicates; no allocation or RNG work for legacy sessions.
const noDuos:DuoDef[]=[];
export function activeJobDuos(s:State,c:Content,j:Pick<Job,'template'|'team'>):DuoDef[] {
    if(!s.campaign?.duos?.length)return noDuos;
    const template=c.commissions.find(t=>t.id===j.template)!;
    return (c.campaign?.living?.duos??[]).filter(d=>s.campaign!.duos!.includes(d.id)&&d.actors.every(id=>j.team.some(m=>m.character===id&&(!d.bonus.mode||m.mode===d.bonus.mode)))
        &&(!d.bonus.category||d.bonus.category===template.category)
        &&(d.id!=='kimi-glm'||['write','research'].includes(template.category??''))
        &&(d.id!=='gpt-gemini'||['design','media'].includes(template.category??''))
        &&(d.id!=='mistral-seedance'||s.absoluteSlot%4===0)
        &&(d.id!=='gemini-minimax'||template.delivery!=='oneshot'));
}
export function duoEfficiency(duos:DuoDef[],id:string):number {
    return duos.reduce((n,d)=>d.bonus.kind==='efficiency'&&d.actors.includes(id)?n*(1+d.bonus.value):n,1);
}
export function duoValue(duos:DuoDef[],kind:DuoDef['bonus']['kind'],id?:string):number {
    return duos.reduce((n,d)=>n+(d.bonus.kind===kind&&(!id||d.actors.includes(id))?d.bonus.value:0),0);
}
export function duoEnergyCost(base:number,duos:DuoDef[],id:string):number {
    const saving=duoValue(duos,'energySave',id);
    return saving?Math.max(1,base-saving):base;
}
