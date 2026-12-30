import {flagshipProjects,flagshipSteps,checkFlagships} from './flagships.js';
import {arenaRules} from './arena.js';
import {addOrigins} from './origins.js';
import {addFamilies,applySistersSoulPack} from './families.js';
import {z} from 'zod';
import type {Content, Template} from 'oot-core';
import {hazardsSchema} from './hazards.js';
import {validateContent} from './browser.js';

const line=z.string().trim().min(1).max(100);
const activation=z.strictObject({
    versions:z.array(z.unknown()).length(4),
    newsletter:z.strictObject({id:z.literal('newsletter'),description:z.string().trim().min(1),
        descriptionEn:z.string().trim().min(1),workSlots:z.int().min(4).max(8),weights:z.unknown()}),
    project:z.unknown(),steps:z.array(z.unknown()).length(3),
    scopes:z.array(z.tuple([line,line,line])).min(3).max(16)
});

const cost=z.number().int().min(0);
const handoverData=z.strictObject({
    fridayWorkSlots:z.number().int().min(2).max(4),ratio:z.number().min(.5).max(.8),
    legacyQualityBaseline:z.tuple([z.number().min(72).max(76),z.number().min(50).max(56)]),
    hazards:hazardsSchema.length(2),
    briefs:z.array(z.unknown()).length(12)
});
const studioData=z.strictObject({
    furniture:z.array(z.unknown()).length(12),
    harnesses:z.array(z.strictObject({id:line,name:line,alias:line,aliasEn:line,effect:line,effectEn:line,
        cost,rp:cost,chapter:cost.max(4),reputation:cost,requires:z.array(line)})).length(6),
    policies:z.array(z.strictObject({id:line,pair:line,name:line,nameEn:line,effect:z.string().min(1),effectEn:z.string().min(1)})).length(6),
    plugins:z.array(z.strictObject({id:line,name:line,nameEn:line,skill:z.enum(['code','write','reason','create','media','recall']),season:cost.max(3)})).length(8)
});
function negotiate(c:Content, [id,focus,en]:[string,string,string]){
    const base=c.commissions.find(t=>t.id===id);
    if(!base?.requirements?.length||base.delivery!=='oneshot'||base.offerOnly)throw Error('INVALID_SCOPE_ORIGIN');
    const total=base.workload+base.requirements.reduce((sum,r)=>sum+r.work,0);
    const pass=base.qualityLines?.[0]??60;
    const phases=base.workSlots;
    const create=(kind:string,label:string,labelEn:string,work:number,slots:number,reward:number,delta:number,description:string,descriptionEn:string)=>{
        const template=id+'-scope-'+kind;
        const child:Template={...base,id:template,offerOnly:true,workload:work,workSlots:slots,reward,
            title:base.title+' · '+label,titleEn:(base.titleEn??id)+' · '+labelEn,
            requirements:[],clarity:100,description,descriptionEn,
            phases:kind==='phased'?2:1,delivery:kind==='phased'?'multi':'oneshot',
            qualityLines:[pass+delta,base.qualityLines?.[1]??75,base.qualityLines?.[2]??90]};
        delete child.proposals;
        c.commissions.push(child);
        return {id:kind,label,labelEn,template};
    };
    base.proposals=[
        create('original','维持原案','Keep brief',total,phases,base.reward,0,
            '所有约定一起验收，尾款一次付清。','Deliver all agreed features together for one final payment.'),
        create('small','缩减范围','Trim scope',Math.ceil(total*.46),Math.max(2,phases-2),Math.round(base.reward*.65),-5,
            '只交付'+focus+'，先解决眼下的问题。','Deliver just '+en+' to solve the immediate problem.'),
        create('phased','拆分为两期','Two phases',Math.ceil(total*.55),Math.max(3,phases-1),Math.round(base.reward*.48),-2,
            '先验收'+focus+'，下一期补齐其余需求。','Start with '+en+' and deliver the rest after the first payment.')
    ];
    if(id==='website'){
        base.description='负责人拿聊天软件作参考，最关心新人找到活动。问清两条需求后，可以保留原案、只做报名页或分两期上线。';
        base.descriptionEn='The club cited a chat app. Newcomers need to find events. Clarify both needs to compare the full site, sign-up only and a phased launch.';
    }
}

// Vite replaces the literal eager glob with an empty object before the content
// branch lands. In unbundled Node, index.ts supplies the optional JSON instead.
declare global {
    interface ImportMeta {
        glob(path:string,options:{eager:true;import:'default'}):Record<string,unknown>;
    }
}
function bundledSoul():unknown {
    if(!(import.meta as ImportMeta & {env?:unknown}).env)return undefined;
    const files=import.meta.glob('../../../content/campaign/m8-sisters-soul.json',{eager:true,import:'default'});
    return Object.values(files)[0];
}

// Re-validate the entire expanded campaign including cross-references. The city
// graph has already passed its independent schema and retains its own identity.
export function withExpansion(base:Content,input:unknown,studio:unknown,handover:unknown,families:unknown,origins:unknown,arena:unknown,...optional:[]|[soul:unknown]):Content {
    const soul=optional.length?optional[0]:bundledSoul();
    const data=activation.parse(input);
    if(base.version!=='office-2-city-v5.1'||!base.campaign?.city?.rules)throw Error('INVALID_EXPANSION_BASE');
    const c=structuredClone(base),p=c.campaign!,city=p.city!;
    delete p.city;
    // A multi-issue newsletter must check last week's names and corrections.
    // Keep the frozen Office campaign and single-format cafe notice intact.
    const issue=c.commissions.find(t=>t.id===data.newsletter.id);
    if(issue?.delivery!=='retainer'||issue.phases!==3)throw Error('INVALID_NEWSLETTER');
    Object.assign(issue,data.newsletter);
    if(new Set(data.scopes.map(([id])=>id)).size!==data.scopes.length)throw Error('DUPLICATE_SCOPE');
    for(const item of data.scopes)negotiate(c,item);
    const counts=new Map<string,number>();
    for(const story of p.stories??[]){
        const idx=counts.get(story.character)??0;
        story.affinity=[20,40,65,75,85][idx]??85;
        counts.set(story.character,idx+1);
    }
    const {furniture,...tools}=studioData.parse(studio);
    if(tools.harnesses.some(h=>h.requires.some(id=>!p.software.some(x=>x.id===id)))||
        tools.harnesses.map(h=>h.id).join()!=='dsh,qoder,codex,claude-code,antigravity,opencode'||
        tools.policies.map(h=>h.id).join()!=='weekend,sprint,night,shared,strict,solo'||
        new Set(tools.plugins.map(x=>x.id)).size!==8)throw Error('INVALID_STUDIO');
    const {briefs,...inherited}=handoverData.parse(handover);
    const family=addFamilies(c,families);
    const validated=validateContent({...c,version:'m8-living-world',versions:[...c.versions,...data.versions],
        campaign:{...p,office:{...p.office,catalog:[...p.office!.catalog,...furniture]},projects:[...p.projects!,...flagshipProjects,data.project]},commissions:[...c.commissions,...flagshipSteps,...data.steps,...briefs]});
    checkFlagships(validated);
    const flagship=validated.campaign!.projects!.at(-1)!;
    if(flagship.id!=='night-shift'||flagship.chapter!==2||flagship.routes.length!==1||flagship.requiredForChapter||
        flagship.routes[0]!.steps.length!==3)throw Error('INVALID_FLAGSHIP_PROJECT');
    if(validated.versions.slice(-4).map(v=>v.id).join()!=='grok.3,glm.plus,minimax.01,seedance.pro')
        throw Error('INVALID_FLAGSHIPS');
    const legacy=['m7-book','m8-clinic-records','m8-midnight-elevator','m8-ancient-ocr','m8-festival-subtitles','m8-coldchain-drift'];
    const rescue=['m7-rescue','m8-livestream-avalanche','m8-campus-enrollment','m8-webgl-gallery','m8-mirror-deadlock','m8-morning-digest'];
    const contracts=validated.commissions.slice(-briefs.length);
    if(validated.commissions.filter(t=>t.kind).length!==briefs.length||
        contracts.some(t=>!t.kind||!(t.kind==='legacy'?legacy:rescue).includes(t.id)||
            (t.minChapter??0)<2||t.id.startsWith('m7-')&&t.minChapter!==2))
        throw Error('INVALID_HANDOVER');
    validated.campaign!.families=family;
    validated.campaign!.handover=inherited;
    validated.campaign!.studio=tools;
    validated.campaign!.city=city;
    validated.campaign!.expansion=true;
    addOrigins(validated,origins);
    validated.campaign!.arena=arenaRules(arena);
    return soul===undefined?validated:applySistersSoulPack(validated,soul);
}
