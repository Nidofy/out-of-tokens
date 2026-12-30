import {candidates,hasDelivery} from './job-directory.js';
import {projectCompleted} from './projects.js';
import {postedJob} from './jobs.js';
import {activate,canAccept} from './city/contract.js';
import type {Pay} from './city/contract.js';
import type {FallbackOffer} from './city/model.js';
import type {Job} from './model.js';
import type {State,Content} from './model.js';
import {liquidCash} from './economy.js';
/** Only used when reading pre-ledger campaigns. A character's first version is free. */
export function paidVersions(c:Content,unlocked:readonly string[]){
 const defaults=new Set<string>(),seen=new Set<string>();
 for(const v of c.versions)if(!seen.has(v.character)){seen.add(v.character);defaults.add(v.id)}
 return [...new Set(unlocked.filter(id=>!defaults.has(id)&&c.versions.some(v=>v.id===id)))];
}
export function chapterGoal(s:State,c:Content){
 const p=s.campaign,requirements:{id:string;label:string;labelEn:string;current:number;target:number;met:boolean}[]=[];
 const add=(id:string,label:string,labelEn:string,current:number,target:number)=>requirements.push({id,label,labelEn,current,target,met:current>=target});
 if(!p)return {ready:false,requirements};
 const inherited=p.inheritedDelivery?.chapter===p.chapter&&p.inheritedDelivery.qualified;
 if(p.chapter===0)add('debt','结清旧债并完成交付','Settle inherited debt and deliver a job',+(p.chapterZero==='passed'),1);
 if(p.chapter===1){add('reputation','声望','Reputation',s.reputation,15);add('cash','净偿付资金','Net solvency',liquidCash(s),2500);add('multi','本章多轮合同末期质量≥75','Final phase quality 75+ on a chapter multi-phase job',+(inherited||hasDelivery(s,j=>j.posted>=p.chapterStarted&&j.phase>=2&&j.quality>=75&&c.commissions.find(t=>t.id===j.template)!.delivery==='multi')),1);}
 if(p.chapter===2){add('retainer','本章三期长期合同末期质量≥80','Final phase quality 80+ on a three-phase chapter retainer',+(inherited||hasDelivery(s,j=>j.posted>=p.chapterStarted&&j.phase>=3&&j.quality>=80&&c.commissions.find(t=>t.id===j.template)!.delivery==='retainer')),1);add('versions','高级版本研发数','Advanced versions researched',(p.researchedVersions ?? paidVersions(c,p.unlocked)).length,2);}
 if(p.chapter===3){add('reputation','声望','Reputation',s.reputation,20);add('cash','净偿付资金','Net solvency',liquidCash(s),4000);add('network','网络等级','Network level',p.hardware.network,2);add('bid',c.campaign?.city?.rules?'完成重大合作':'赢得竞标',c.campaign?.city?.rules?'Complete a major partnership':'Win a bid',+hasMajorCooperation(s,c),1);}
 if(p.chapter===4){add('souvenirs','远征纪念物种类','Distinct expedition souvenirs',p.finale?.souvenirs.length??0,2);add('research','保留研发点','Research retained',p.research,30);add('cash','净偿付资金','Net solvency',liquidCash(s),6000);}
 for(const d of c.campaign?.projects??[])if(d.chapter===p.chapter&&d.requiredForChapter)add(d.id,d.title,d.titleEn,+projectCompleted(s,d.id),1);
 return {ready:!p.completed.includes(p.chapter)&&requirements.length>0&&requirements.every(r=>r.met),requirements};
}


function qualifies(s:State,c:Content,j:Job){
 if(j.cityTerms)return j.cityTerms.major;
 if(j.posted<s.campaign!.chapterStarted)return false;
 const t=c.commissions.find(t=>t.id===j.template)!;
 return (t.delivery==='multi'||t.delivery==='retainer')&&(t.phases??1)>=2&&
    (!t.offerOnly||t.id===c.campaign?.city?.rules?.fallbackTemplateId);
}
export function hasMajorCooperation(s:State,c:Content){
 const p=s.campaign!;
 if(p.finale?.bids.some(b=>b.won)||projectCompleted(s,'winter-grid'))return true;
 if(!c.campaign?.city?.rules||!p.city)return false;
 return p.city.achievements.legacyWin||p.city.achievements.majorDelivered||
    hasDelivery(s,j=>qualifies(s,c,j));
}
function inHand(s:State,c:Content){
 return candidates(s).some(j=>['pre-review','hotspot','accepted','working','waiting','review'].includes(j.status)&&
    s.absoluteSlot<=j.deadline+Math.floor(j.duration/2)&&qualifies(s,c,j));
}
export function observeFallback(s:State,c:Content,resolved:boolean){
 const p=s.campaign,r=c.campaign?.city?.rules;
 if(!p?.city||!r||s.bankrupt)return;
 if(p.chapter!==3){delete p.fallback;return}
 const window=p.fallback??={anchor:p.chapterStarted,windowHadNatural:false};
 const done=hasMajorCooperation(s,c);
 if(resolved&&s.absoluteSlot===window.anchor+28){
    const id='fallback:'+s.runs+':'+window.anchor;
    if(window.offer?.status==='open')window.offer.status='expired';
    if(!window.windowHadNatural&&!done&&!inHand(s,c)){
        window.offer={id,templateId:r.fallbackTemplateId,issuedAt:s.absoluteSlot,offerUntil:s.absoluteSlot+28,status:'open'};
    }
    window.anchor=s.absoluteSlot;
    window.windowHadNatural=false;
 }
 if(done&&window.offer?.status==='open')window.offer.status='expired';
 if(!window.windowHadNatural&&!s.pending&&(!p.finale?.ending||p.finale.endless))
    window.windowHadNatural=candidates(s).some(j=>{
        if(j.status!=='posted'||j.cityTerms||!qualifies(s,c,j))return false;
        const t=c.commissions.find(t=>t.id===j.template)!;
        return !t.offerOnly&&!canAccept(s,j,t);
    });
}
function fallbackError(s:State,c:Content,id:string){
 const p=s.campaign,o=p?.fallback?.offer;
 if(!p?.city||!c.campaign?.city?.rules)return 'CITY_LOCKED';
 if(p.chapter!==3||!o||o.id!==id)return 'UNKNOWN_FALLBACK';
 if(o.status==='expired'||s.absoluteSlot<o.issuedAt||s.absoluteSlot>=o.offerUntil)return 'FALLBACK_EXPIRED';
 if(o.status!=='open')return 'FALLBACK_CLOSED';
 if(hasMajorCooperation(s,c)||inHand(s,c))return 'FALLBACK_INELIGIBLE';
 return null;
}
export function respondFallback(s:State,c:Content,id:string,accept:boolean,pay:Pay){
 const reason=fallbackError(s,c,id);
 if(reason)throw Error(reason);
 const o=s.campaign!.fallback!.offer!;
 if(!accept){o.status='declined';return}
 const template=c.commissions.find(t=>t.id===o.templateId);
 if(!template||template.id!==c.campaign!.city!.rules!.fallbackTemplateId)throw Error('INVALID_FALLBACK');
 const j=postedJob(template,'job:'+id,s.absoluteSlot);
 activate(s,c,j,template,pay);
 s.jobs.push(j);o.status='accepted';o.jobId=j.id;
}
export function chapterOffers(s:State,c:Content):{fallbackOffer:FallbackOffer|null;nextFallbackCheckSlot:number|null}{
 const w=s.campaign?.fallback,o=w?.offer;
 const empty={fallbackOffer:null,nextFallbackCheckSlot:null};
 if(!w||!c.campaign?.city?.rules||s.campaign?.chapter!==3||hasMajorCooperation(s,c))return empty;
 const nextFallbackCheckSlot=w.anchor+28;
 if(o?.status!=='open'||s.absoluteSlot<o.issuedAt||s.absoluteSlot>=o.offerUntil)return {...empty,nextFallbackCheckSlot};
 const t=c.commissions.find(t=>t.id===o.templateId)!;
 const reason=fallbackError(s,c,o.id)??(s.pending?'PENDING_CHOICE':s.bankrupt?'BANKRUPT':null);
 return {nextFallbackCheckSlot,fallbackOffer:{id:o.id,templateId:t.id,issuedAt:o.issuedAt,offerUntil:o.offerUntil,
    phaseCount:t.phases!,totalWP:t.workload*t.phases!,legal:!reason,...(reason?{reason}:{})}};
}
