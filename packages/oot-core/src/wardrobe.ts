import type {CampaignState,Content,OutfitSeriesId,State,StudioWardrobeState,UniversalAccessoryId} from './model.js';
import {outfitSeries,universalAccessories} from './model.js';
import {affinityStage} from './m7-life.js';
import {copyTree} from './city/clone.js';

const scholars=['grok','claude','glm','gemini','qwen','bluewhale','kimi','minimax','seedance'];
const seasons=['season_spring','season_summer','season_autumn','season_winter'] as const;
const cups=['bridge','soccer','tron','tactics','boss'];

export function initialWardrobe(p?:CampaignState):StudioWardrobeState {
    const outfits:StudioWardrobeState['outfits']={};
    for(const id of p?.duty?.academy??[])if(scholars.includes(id))outfits[id]='academy';
    if(p?.duty&&(p.duty.dragon!==undefined||Object.hasOwn(p.relations,'gpt')))outfits.gpt=p.duty.dragon?'astra_dragon':'astra_star';
    return {outfits,accessories:{},furnitureEra:'auto',vinylTrack:'auto'};
}

function experienced(s:State,season:number){
    const p=s.campaign!;
    return s.absoluteSlot>=season*112 || !!p.career?.chronicle.some(r=>r.slot>=season*112) ||
        !!p.arena?.history.some(r=>r.won&&(r.match.season-1)%4===season);
}
export function isOutfitUnlocked(s:State,c:Content,character:string,outfit:OutfitSeriesId):boolean {
    const p=s.campaign;
    if(!p?.duty||!c.campaign?.origins||!s.actors.some(a=>a.id===character))return false;
    switch(outfit){
        case 'base':return true;
        case 'academy':return scholars.includes(character);
        case 'astra_dragon':case 'astra_star':return character==='gpt';
        case 'career_pro':case 'career_agi':{
            const versions=c.versions.filter(v=>v.character===character).slice(1);
            const eligible=outfit==='career_pro'?versions:versions.slice(-1);
            return (outfit==='career_pro'||p.chapter>=4)&&eligible.some(v=>
                p.researchedVersions?.includes(v.id)||p.career?.gallery.versions.includes(v.id));
        }
        default:{
            const season=seasons.indexOf(outfit);
            return season>=0&&experienced(s,season);
        }
    }
}

export function isAccessoryUnlocked(s:State,c:Content,accessory:UniversalAccessoryId):boolean {
    const p=s.campaign;
    if(!p?.duty||!c.campaign?.origins)return false;
    const affinity=(stage:number)=>s.actors.some(a=>affinityStage(p.relations[a.id]?.affinity??0)>=stage);
    switch(accessory){
        case 'acc_bluelight_glasses':return true;
        case 'acc_cat_headphones':return !!(p.wardrobeProgress?.acoustic||p.studio?.whiteNoise.length);
        case 'acc_cooling_patch':return p.incidents.some(i=>i.resolved&&!!i.remedy&&i.remedy!=='penalty')||
            // Both queue choices can clear a 429. A pending card or an
            // unfunded slot is not evidence that work actually resumed.
            s.eventHistory.some(e=>(e.card==='rate-limit'||e.card==='finale-event-0')&&
                s.resources.some(r=>r.job===e.job&&r.slot===e.slot&&r.units>0&&!r.automatic));
        case 'acc_duck_clip':return s.ledger.reduce((v,r)=>r.reason.startsWith('hazard:')?v+r.amount:v,0)>=400;
        case 'acc_champion_crown':return cups.some(id=>p.arena?.prizes.includes(id)||p.career?.gallery.trophies.includes(id));
        case 'acc_jade_mini_horn':return !!(p.duty.dragonChat||p.career?.gallery.jadeSpeakers?.length)||affinity(5);
        case 'acc_coffee_beret':return s.ledger.filter(r=>/^campaign:(meal|tea):/.test(r.reason)).length>=5;
        case 'acc_star_monocle':return Object.values(p.city?.tenders??{}).some(t=>
            !!t.defense?.answers.length&&t.scoreReceipt?.winnerOrgId==='player');
        case 'acc_sakura_pin':return experienced(s,0);
        case 'acc_clover_sprout':return affinity(3);
        case 'acc_sleep_mask':return !!p.wardrobeProgress?.night||s.actors.some(a=>(a.lastOvertimeSlot??-1)%4===3)
            ||s.resources.some(r=>!r.automatic&&r.slot%4===3&&!r.job.startsWith('arena:')&&!r.job.startsWith('sla:'));
        case 'acc_brass_badge':return s.jobs.some(j=>j.status==='delivered'&&j.quality>=90&&
            j.handover?.kind==='legacy'&&j.handover.route==='audit');
        case 'acc_halo_ring':return !!p.wardrobeProgress?.cleanChapter;
        case 'acc_pixel_shades':return Object.values(p.relations).some(r=>Object.entries(r.bonuses).some(([id,b])=>
            c.versions.some(v=>v.id===id&&v.modes.includes('local'))&&
            Object.entries(b).reduce((sum,[key,value])=>key==='alignment'?sum:sum+value,0)>=2));
        case 'acc_winter_earmuffs':return experienced(s,3);
        case 'acc_cat_paw_pin':return affinity(4);
        default:return false;
    }
}

/** Each projection is detached. The ledger and career are the source of truth, including after import. */
export function wardrobeView(s:State,c:Content){
    const p=s.campaign;
    if(!p?.wardrobe)return null;
    return {...copyTree(p.wardrobe),
        unlockedOutfits:Object.fromEntries(s.actors.map(({id})=>[id,outfitSeries.filter(o=>isOutfitUnlocked(s,c,id,o))])),
        unlockedAccessories:universalAccessories.filter(a=>isAccessoryUnlocked(s,c,a))};
}

export function wear(p:CampaignState,id:string,outfit:OutfitSeriesId){
    const d=p.duty!;
    if(p.wardrobe)p.wardrobe.outfits[id]=outfit;
    if(id==='gpt')d.dragon=outfit==='astra_dragon';
    if(scholars.includes(id)){
        const other=(d.academy??[]).filter(a=>a!==id);
        if(outfit==='academy')other.push(id);
        d.academy=other;
    }
}

/** Outfit changes can also set duty.dragonChat in observeWorkshop.
 * Detach both writable branches without evaluating random stream getters. */
export function appearanceDraft(s:State):State {
    const p=s.campaign;
    if(!p?.wardrobe||!p.duty)throw Error('WARDROBE_LOCKED');
    const campaign=Object.getOwnPropertyDescriptors(p);
    const root=Object.getOwnPropertyDescriptors(s);
    const field=(value:unknown)=>({enumerable:true,configurable:true,writable:true,value});
    const next=Object.defineProperties({},{
        ...campaign,duty:field(copyTree(p.duty)),wardrobe:field(copyTree(p.wardrobe))
    });
    return Object.defineProperties({},{...root,campaign:field(next)}) as State;
}
