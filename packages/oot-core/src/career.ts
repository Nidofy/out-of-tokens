import type {Content,State,CampaignState,Relation} from './model.js';
import {copyTree} from './city/clone.js';
import type {HallAlbum} from './arena/types.js';
import type {Ending} from './finale.js';
import {exact} from './staff.js';

export type OriginId='garage'|'star'|'audit'|'spectrum'|'rescue';
export interface Origin {
    id:OriginId;name:string;nameEn:string;xp:number;cash:number;
    initial:string[];roster:string[];hook:string;hookEn:string;
}
export interface Graduation {
    runId:string;origin:OriginId;iron:boolean;outcome:Ending|'bankrupt';
    slot:number;peak:number;award:number;reunion:boolean;
}
export interface Career {
    runId:string;origin:OriginId;iron:boolean;graduationPeak?:number;chronicle:Graduation[];
    gallery:{cast:string[];stories:string[];souvenirs:string[];projects:string[];
        versions:string[];duos:string[];messages:string[];jadeSpeakers?:string[];plugins:Record<string,number>;outfits:string[];trophies:string[];album?:HallAlbum;stamp:boolean};
}
export type CareerCommand={type:'career';action:'graduate';origin:OriginId;iron:boolean};

function check(ok:unknown,code='CAREER_LOCKED'):asserts ok {if(!ok)throw Error(code);}
export function parseCareer(v:Record<string,unknown>):CareerCommand {
    exact(v,['type','action','origin','iron'],'INVALID_CAREER');
    check(v.action==='graduate'&&typeof v.origin==='string'&&typeof v.iron==='boolean','INVALID_CAREER');
    return {type:'career',action:'graduate',origin:v.origin as OriginId,iron:v.iron};
}
export function freshCareer(s:State,origin:OriginId='garage',iron=false):Career{
    return {runId:s.seed+'-'+s.runs,origin,iron,chronicle:[],
        gallery:{cast:[],stories:[],souvenirs:[],projects:[],versions:[],duos:[],messages:[],plugins:{},outfits:[],trophies:[],stamp:false}};
}
export function canInvite(p:Pick<CampaignState,'runRosterIds'|'invitations'|'finale'>,id:string){
    return !p.runRosterIds||p.runRosterIds.includes(id)||!!p.finale?.endless||!!p.invitations?.includes(id);
}
export const starTokens=(s:State)=>s.campaign?.career?.origin==='star'?120:0;
export const foundingResearch=(xp:number)=>xp>=20?4:xp>=15?3:xp>=1?2:0;
type Summary=Pick<Career,'runId'|'iron'|'origin'>;
export function conclusion(s:State):Graduation|null{
    const p=s.campaign,career=p?.career,won=p?.finale?.ending;
    if(!p||!career||(!won&&!s.bankrupt))return null;
    const {runId,iron,origin}:Summary=career;
    const peak=career.graduationPeak??s.peakReputation;
    return {runId,iron,origin,outcome:won??'bankrupt',slot:s.absoluteSlot,peak,
        award:won?Math.max(15,Math.min(20,Math.floor(peak/2))+8):Math.floor(peak/10),
        reunion:!!p.finale?.endless&&s.actors.length>=26};
}
export function careerView(s:State,c:Content){
    const p=s.campaign,career=p?.career,choices=c.campaign?.origins;
    if(!career||!p||!choices)return null;
    const record=conclusion(s),xp=s.founderXP+(record?.award??0);
    return {
        record,run:s.runs,projectedXP:xp,research:foundingResearch(xp),
        ironUnlocked:!!p.finale?.ending||career.chronicle.some(x=>x.outcome!=='bankrupt'),
        reunion:!!p.finale?.endless&&s.actors.length>=26||career.chronicle.some(x=>x.reunion),
        origins:choices.map(o=>({...o,initial:[...o.initial],roster:[...o.roster],unlocked:xp>=o.xp})),
        allLocal:[...new Set(c.versions.filter(v=>v.modes.includes('local')).map(v=>v.character))],
        local:p.runRosterIds!.filter(id=>c.versions.some(v=>v.character===id&&v.modes.includes('local')))
    };
}
const union=(a:string[],b:string[])=>[...new Set([...a,...b])];
function collect(s:State){
    const p=s.campaign!,old=p.career!.gallery,plugins={...old.plugins};
    for(const [id,r] of Object.entries(p.studio?.plugins??{})){
        if(r.quality!==undefined)plugins[id]=Math.max(plugins[id]??0,r.stars);
    }
    return {
        cast:union(old.cast,s.actors.map(a=>a.id)),
        stories:union(old.stories,Object.values(p.relations).flatMap(r=>r.stories)),
        souvenirs:union(old.souvenirs,p.finale?.souvenirs??[]),
        projects:union(old.projects,[...(p.completedProjectIds??[]),
            ...Object.entries(p.projects??{}).filter(([,r])=>r.completed).map(([id])=>id)]),
        versions:union(old.versions,p.researchedVersions??[]),
        duos:union(old.duos,p.duos??[]),
        messages:union(old.messages,[...Object.keys(p.chatLog??{}),...(p.duty?.dragonChat?['jade-and-mint']:[])]),
        ...(p.duty?.dragonChat||old.jadeSpeakers?{jadeSpeakers:union(old.jadeSpeakers??[],
            p.duty?.dragonChat?[p.duty.dragonChat]:[])}:{}),
        stamp:old.stamp||!!p.libraryStamp,plugins,
        outfits:union(old.outfits,[...(p.duty?.dragon||p.duty?.dragonChat?['gpt_astra_dragon']:[]),...(p.duty?.academy??[]).map(id=>id+'_academy')]),
        ...(p.arena||old.album?{album:copyTree({...old.album,...p.arena?.album})}:{}),
        trophies:union(old.trophies,[...(p.finale?.challengeWins.map(week=>'week-'+week)??[]),...(p.arena?.prizes??[])])
    };
}

/** Build the successor before dealing any jobs. No equipment or economy carries over. */
export function beginCareer(s:State,c:Content,newRelation:()=>Relation,previous?:State,cmd?:CareerCommand){
    const p=s.campaign!,choices=c.campaign?.origins;
    check(choices);
    const origin=choices.find(x=>x.id===(cmd?.origin??'garage')),iron=cmd?.iron??false;
    check(origin,'INVALID_CAREER');
    if(previous){
        const old=previous.campaign?.career,record=conclusion(previous);
        check(old&&record&&!old.chronicle.some(r=>r.runId===record.runId));
        const nextXP=previous.founderXP+record.award;
        check(nextXP>=origin.xp&&(!iron||record.outcome!=='bankrupt'||old.chronicle.some(r=>r.outcome!=='bankrupt')),'ORIGIN_LOCKED');
        s.runs=previous.runs+1;
        s.discovered=[...previous.discovered];
        s.founderXP=nextXP;
        p.research=foundingResearch(nextXP);
        p.career={...freshCareer(s,origin.id,iron),chronicle:[...old.chronicle.map(r=>({...r})),record],gallery:collect(previous)};
    } else {
        check(!cmd);
        p.career=freshCareer(s);
    }
    s.cash=iron?3600:origin.cash;
    p.runRosterIds=[...origin.roster];
    s.actors=origin.initial.map(id=>({id,version:c.versions.find(v=>v.character===id)!.id,energy:100,mood:70,load:0,busyUntil:0}));
    p.relations=Object.fromEntries(origin.initial.map(id=>[id,newRelation()]));
    if(p.wardrobe&&origin.initial.includes('gpt'))p.wardrobe.outfits.gpt='astra_star';
    s.quota+=starTokens(s);
    if(origin.id==='star')p.studio!.kits.push({id:'dsh',serial:'dsh-1',created:0,actor:'gpt_sol'});
    if(origin.id==='spectrum')p.office!.items.find(i=>i.slot==='work-1')!.kind='ergo-creative';
    if(origin.id==='audit')p.software.push('explain');
    if(origin.id==='rescue')p.software.push('sandbox');
}
