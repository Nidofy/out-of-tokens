import type {Content, DemoMember, DemoState, Member, State, TenderState, Version} from './src/index.js';
import {createInitialState, reserveOffice} from './src/index.js';
import {createCityRng} from './src/city/rng.js';
import {reserveDemo} from './src/city/availability.js';

function version(id:string, skills:number[], speed:number, price:number, am:number, pm:number):Version {
    const [code,write,reason,create,media,recall]=skills as [number,number,number,number,number,number];
    const character=id.split('.')[0]!;
    return {id,character,name:id,skills:{code,write,reason,create,media,recall},speed,price,stability:6,
        context:6,modes:['local','cloud'],rhythm:[am,pm,1,1]};
}

// Fixed numeric examples from M6_BALANCE_PROTOCOL. No dependency on a content loader.
export function fixture(slot=0) {
    const c:Content={
        version:'r11-test',events:[],versions:[
            version('bluewhale.v3',[7,6,7,5,2,5],1,6,1,.8),
            version('qwen.2.5',[7,7,6,6,4,6],1.1,7,1.2,1),
            version('kimi.1.5',[6,7,6,5,3,9],1,7,.8,1),
            version('kimi.k2',[8,8,8,6,5,10],.85,11,.8,1),
        ],
        commissions:['tea','book'].map(id=>({id,title:id,description:id,workload:40,workSlots:8,reward:2000,
            clarity:50,delivery:'oneshot',weights:id==='tea'?
                {code:.05,write:.15,reason:.05,create:.30,media:.40,recall:.05}:
                {code:.25,write:.05,reason:.30,create:0,media:0,recall:.40}})),
        campaign:{initial:['bluewhale','qwen','kimi'],maxChapter:4,maxHardware:4,recruits:[],software:[],
            stories:[{id:'story',character:'qwen',affinity:0,text:'',textEn:'',
                choices:[{label:'',labelEn:'',affinity:2,mood:1,research:1}]}],
            living:{gifts:[],threads:[],clients:[],barks:{},eventQuotes:{},
                slotBeats:{toAfternoon:[],toEvening:[],toNight:[],toMorning:[]},
                duos:[{id:'pair',actors:['bluewhale','qwen'],minDeliveries:2,title:'',titleEn:'',desc:'',descEn:'',
                    bonus:{kind:'efficiency',value:.08},banter:[]}]},
            office:{computerVersions:[],computerTemplates:[],catalog:[
                {id:'basic',name:'',nameEn:'',zone:'work',seats:1,price:180,energyCost:2},
                {id:'whiteboard',name:'',nameEn:'',zone:'meeting',seats:2,price:240},
                {id:'coffee',name:'',nameEn:'',zone:'lounge',seats:1,price:0},
            ]}},
    };
    const s=createInitialState(c,41),p=s.campaign!;
    s.absoluteSlot=slot;
    p.chapter=3;
    p.research=50;
    p.city={schemaVersion:1,unlockedAtSlot:0,lastResolvedSlot:slot,nextSerial:2,rng:createCityRng(41),
        market:{week:0,currentTrend:[],nextTrend:[],scheduledOpportunities:[],publicOutcomes:[],posted:0,hearings:0},
        organizations:{},rivals:{},deployments:{},intelligence:{},assets:{},tenders:{},
        achievements:{legacyWin:false,majorDelivered:false},history:[]};
    const tender:TenderState={id:'t',orgId:'org',templateId:'tea',status:'open',version:0,kind:'public',major:false,
        postedAt:0,closeSlot:slot+12,publicTags:[],phaseWP:[4000],hardLines:[],sealedRivals:[],
        preferences:{primary:'',secondary:'',idealPricePermille:1000}};
    p.city.tenders.t=tender;
    const actor=(id='qwen')=>s.actors.find(a=>a.id===id)!;
    return {s,c,p,tender,actor};
}
export const worker=(character='qwen',mode:Member['mode']='cloud'):DemoMember=>({character,mode,role:'worker'});
export function demo(team=[worker()],targetWP=800,id='t'):DemoState {
    return {id:'demo:'+id,style:'technical',tier:'standard',team,targetWP,progress:0,weighted:0,defects:0,quality:0,
        evidenceIds:[],referenceSlot:-1,referenceContributors:[],normalizedRefWP:0,contributors:[],actorSlots:0};
}
export function start(f:ReturnType<typeof fixture>,team=[worker()],targetWP=800) {
    reserveDemo(f.s,f.c,f.tender,demo(team,targetWP));
}
export function formal(s:State,c:Content,team=[worker('bluewhale')],work=1){
    const job=s.jobs[0]!;
    Object.assign(job,{template:'tea',status:'working',team,work,deadline:s.absoluteSlot+16});
    reserveOffice(s,c);
    return job;
}
