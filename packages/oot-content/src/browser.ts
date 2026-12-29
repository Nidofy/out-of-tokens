import './csp.js';
import { z } from 'zod';
import type { Content } from 'oot-core';
const positive = z.number().finite().positive();
const score = z.number().min(0).max(10);
const vector = (value: z.ZodNumber) => z.object({ code: value, write: value, reason: value, create: value, media: value, recall: value }).strict();
const words = z.string().min(1);
const pair=z.tuple([words,words]);
const message=z.object({speaker:words,zh:words,en:words}).strict();
const reply=z.object({label:words,labelEn:words,targetActor:words,responseZh:words,responseEn:words}).strict();
const stages=['morning','work','tired','overload','canteen','library','win'] as const;
const socials=['chat','giftLove','giftNormal','meal','study'] as const;
const workLines=['assignWorker','assignPlanner','assignReviewer','assignTool','clarifyHit','clarifyMiss'] as const;
const exactRecord=<T extends z.ZodType>(keys:readonly string[],value:T)=>z.record(z.string(),value).superRefine((v,ctx)=>{if(Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))ctx.addIssue({code:'custom',message:'exact keys required'});});
export const livingSchema=z.object({
    gifts:z.array(z.object({id:words,name:words,nameEn:words,cost:z.number().int().min(45).max(70),desc:words,descEn:words,lovedBy:z.array(words).min(2).max(3),likedBy:z.array(words).min(2).max(3)}).strict()).length(6),
    duos:z.array(z.object({id:words,actors:pair,title:words,titleEn:words,minDeliveries:z.literal(2),bonus:z.object({kind:z.enum(['efficiency','quality','clarify','energySave','defectGuard']),value:positive.max(100),mode:z.enum(['local','cloud']).optional(),category:z.enum(['code','write','research','design','media','data']).optional()}).strict().superRefine((b,ctx)=>{if((['efficiency','clarify'].includes(b.kind)&&b.value>1)||(['quality','energySave','defectGuard'].includes(b.kind)&&!Number.isInteger(b.value)))ctx.addIssue({code:'custom',message:'invalid bonus magnitude'});}),desc:words,descEn:words,banter:z.array(message).min(2).max(3)}).strict()).length(12),
    threads:z.array(z.object({id:words,title:words,titleEn:words,trigger:z.discriminatedUnion('kind',[
        z.object({kind:z.literal('recruit'),value:words}).strict(),
        z.object({kind:z.enum(['day','deliveries','overtime','weeklyBill','crisis']),value:positive.int()}).strict(),
        z.object({kind:z.literal('chapter'),value:z.number().int().min(0).max(4)}).strict()
    ]),messages:z.array(message).min(2).max(4),replies:z.array(reply).min(2).max(3)}).strict()).length(20),
    clients:z.array(z.object({id:words,name:words,nameEn:words,role:words,roleEn:words,style:z.enum(['novice','normal','expert','rush']),quotes:exactRecord(['excellent','good','pass','fail'],pair)}).strict()).length(6),
    barks:z.record(z.string(),z.object({stage:exactRecord(stages,z.array(pair).min(2)),social:exactRecord(socials,z.tuple([pair,pair,pair])),work:exactRecord(workLines,pair)}).strict()),
    eventQuotes:z.record(z.string(),z.object({default:pair,byActor:z.record(z.string(),pair).optional()}).strict()),
    slotBeats:exactRecord(['toAfternoon','toEvening','toNight','toMorning'],z.array(pair).min(4))
}).strict();
const rosterLiving=livingSchema.extend({gifts:z.array(livingSchema.shape.gifts.element.extend({
    lovedBy:z.array(words).min(2).max(7)
})).length(6)});
const effect = z.object({ kind: z.enum(['work', 'quality', 'defects', 'mood', 'compact', 'reset', 'tokenRate', 'cashPercent']), value: z.number().finite().min(-100).max(100) }).strict().superRefine((e, ctx) => {
    if (['compact', 'cashPercent'].includes(e.kind) && (e.value < 0 || e.value > 1))
        ctx.addIssue({ code: 'custom', message: 'fraction 0..1' });
    if (e.kind === 'tokenRate' && (e.value < .1 || e.value > 3))
        ctx.addIssue({ code: 'custom', message: 'token rate .1..3' });
    if (e.kind === 'defects' && !Number.isInteger(e.value))
        ctx.addIssue({ code: 'custom', message: 'integer defects' });
});
const balanceSchema = z.object({ startingCash: positive, debt: positive, debtSlot: positive.int(), weekly: positive, dailyQuota: positive, upgradedQuota: positive, localCapacity: positive, loanLimit: positive, interest: z.number().min(0).max(1), eventChance: z.number().min(0).max(1), rewardScale: positive, crisisLength: positive.int(), bankruptcyFloor: z.number().negative() }).strict();
const project = z.object({id:words,chapter:z.number().int().min(1).max(4),title:words,titleEn:words,brief:words,briefEn:words,requiredForChapter:z.boolean(),retryCost:z.number().finite().min(0),research:z.number().int().min(0).max(20),routes:z.array(z.object({id:words,label:words,labelEn:words,description:words,descriptionEn:words,steps:z.array(z.object({template:words,quality:z.number().min(1).max(100),feedback:words,feedbackEn:words}).strict()).min(1).max(8)}).strict()).min(1).max(3)}).strict();
const officeSchema=z.object({catalog:z.array(z.object({id:words,name:words,nameEn:words,zone:z.enum(['work','meeting','lounge','server']),price:z.number().int().min(0),seats:z.number().int().min(0).max(4),minChapter:z.number().int().min(0).max(4).optional(),upgradeFrom:z.union([words,z.array(words).min(1)]).optional(),efficiency:z.number().min(0).max(.5).optional(),energyCost:z.number().int().min(-5).max(5).optional()}).strict()).min(5),computerVersions:z.array(words),computerTemplates:z.array(words)}).strict();
const schema = z.object({ version: words,
    versions: z.array(z.object({ id: words, character: words, name: words, skills: vector(score), speed: positive.max(2), price: positive, stability: score, context: positive, modes: z.array(z.enum(['cloud', 'local'])).min(1), rhythm: z.array(positive.max(2)).length(4) }).strict()).min(1),
    commissions: z.array(z.object({ offerOnly:z.boolean().optional(), proposals:z.array(z.object({id:words,label:words,labelEn:words,template:words}).strict()).min(2).max(3).optional(), minChapter:z.number().int().min(0).max(4).optional(), id: words, title: words, titleEn: words.optional(), category: z.enum(['code', 'write', 'research', 'design', 'media', 'data']).optional(), client: z.enum(['expert', 'normal', 'novice', 'rush']).optional(), phases: z.number().int().min(1).max(4).optional(), qualityLines: z.tuple([z.number().min(1).max(100), z.number().min(1).max(100), z.number().min(1).max(100)]).refine(x => x[0] < x[1] && x[1] < x[2], 'ordered quality lines').optional(), description: words, descriptionEn: words.optional(), requirements: z.array(z.object({label:words,labelEn:words,work:z.number().min(0).max(20)}).strict()).max(4).optional(), weights: vector(z.number().min(0).max(1)).refine(v => Math.abs(Object.values(v).reduce((a, b) => a + b, 0) - 1) < 1e-8, 'weights sum'), workload: positive, workSlots: positive.int().max(56), reward: positive, clarity: z.number().min(0).max(100), delivery: z.enum(['oneshot', 'multi', 'retainer']) }).strict().refine(t => t.delivery === 'oneshot' ? (t.phases ?? 1) === 1 : (t.phases ?? 1) >= 2, 'delivery phases')).min(1),
    events: z.array(z.object({ minChapter:z.number().int().min(0).max(4).optional(), id: words, title: words, titleEn: words.optional(), cooldown: z.number().int().min(0).optional(), weight: positive.optional(), trigger: z.enum(['bluewhale-cloud', 'working', 'code', 'write', 'design', 'media', 'research', 'data', 'multi', 'cloud', 'overload', 'novice']).optional(), choices: z.array(z.object({ label: words, labelEn: words.optional(), cost: z.number().min(0), multiplier: z.number().min(0).max(2), effects: z.array(effect).optional() }).strict()).min(1).refine(xs => xs.some(x => x.cost === 0), 'free escape required') }).strict()),
    balance: balanceSchema.optional(),
    campaign: z.object({ living:rosterLiving.optional(), office:officeSchema.optional(), projects:z.array(project).optional(), openingJobs:z.array(words).length(5).optional(),starterJobs:z.array(words).min(5).optional(), initial: z.array(words).min(1), recruits: z.array(z.object({character: words, cost: positive, reputation: z.number().min(0), minChapter:z.number().int().min(0).max(4).optional()}).strict()), software: z.array(z.object({id: words, name: words, nameEn: words, cost: positive, research: z.number().int().min(0), requires: z.array(words)}).strict()), maxHardware: z.number().int().min(1).max(5), maxChapter:z.number().int().min(0).max(4).optional(), stories:z.array(z.object({id:words,character:words,affinity:z.number().min(0).max(100),text:words,textEn:words,choices:z.array(z.object({label:words,labelEn:words,affinity:z.number().min(-10).max(10),mood:z.number().min(-20).max(20),research:z.number().int().min(0).max(5)}).strict()).length(2)}).strict()).optional() }).strict().optional()
}).strict();
export function validateContent(input: unknown): Content {
    const c = schema.parse(input);
    const ids = [...c.versions, ...c.commissions, ...c.events].map(x => x.id);
    if (new Set(ids).size !== ids.length || (!c.campaign && new Set(c.versions.map(v => v.character)).size !== c.versions.length))
        throw Error('DUPLICATE_ID');
    for(const t of c.commissions)if(t.proposals){
        if(new Set(t.proposals.map(p=>p.id)).size!==t.proposals.length)throw Error('PROPOSAL_REFERENCE');
        for(const p of t.proposals){const target=c.commissions.find(x=>x.id===p.template);if(!target||!target.offerOnly||target.proposals||(target.minChapter??0)>(t.minChapter??0))throw Error('PROPOSAL_REFERENCE');}
    }
    if (c.campaign) {
        const office=c.campaign.office;if(office){if(new Set(office.catalog.map(x=>x.id)).size!==office.catalog.length||['basic','standard','whiteboard','coffee'].some(id=>!office.catalog.some(x=>x.id===id)))throw Error('OFFICE_REFERENCE');for(const d of office.catalog){if(d.zone!=='work'&&((d.efficiency??0)!==0||(d.energyCost??0)!==0))throw Error('OFFICE_REFERENCE');if(d.zone==='work'&&d.seats!==1)throw Error('OFFICE_REFERENCE');if(d.upgradeFrom)for(const key of Array.isArray(d.upgradeFrom)?d.upgradeFrom:[d.upgradeFrom]){const from=office.catalog.find(x=>x.id===key);if(!from||from.id===d.id||from.price>d.price||from.zone!==d.zone)throw Error('OFFICE_REFERENCE');}}for(const id of office.computerVersions)if(!c.versions.some(v=>v.id===id))throw Error('OFFICE_REFERENCE');for(const id of office.computerTemplates)if(!c.commissions.some(t=>t.id===id))throw Error('OFFICE_REFERENCE');}

        for(const id of [...(c.campaign.openingJobs??[]),...(c.campaign.starterJobs??[])])if(!c.commissions.some(t=>t.id===id&&!t.offerOnly&&(t.minChapter??0)===0))throw Error('OPENING_REFERENCE');
        const projects=c.campaign.projects??[];
        if(new Set(projects.map(d=>d.id)).size!==projects.length)throw Error('PROJECT_REFERENCE');
        for(const d of projects){
            if((d.routes.length===1&&d.id!=='night-shift')||d.chapter>(c.campaign.maxChapter??0)||new Set(d.routes.map(r=>r.id)).size!==d.routes.length)throw Error('PROJECT_REFERENCE');
            for(const r of d.routes)for(const step of r.steps){const t=c.commissions.find(t=>t.id===step.template);if(!t||!t.offerOnly||t.proposals||(t.minChapter??0)>d.chapter||step.quality!==(t.qualityLines?.[0]??60))throw Error('PROJECT_REFERENCE');}
        }
        const p = c.campaign, roster = [...p.initial, ...p.recruits.map(r => r.character)];
        if (new Set(roster).size !== roster.length || roster.some(id => !c.versions.some(v => v.character === id)) || c.versions.some(v => !roster.includes(v.character))) throw Error('CAMPAIGN_REFERENCE');
        if(p.stories && (new Set(p.stories.map(x=>x.id)).size !== p.stories.length || p.stories.some(x=>!roster.includes(x.character)))) throw Error('STORY_REFERENCE');
        if(p.living){
            const l=p.living,unique=(xs:string[])=>new Set(xs).size===xs.length;
            const allIds=[...l.gifts,...l.duos,...l.threads,...l.clients].map(x=>x.id);
            if(!unique(allIds))throw Error('LIVING_DUPLICATE_ID');
            const refs=(xs:string[])=>xs.every(id=>roster.includes(id));
            const giftIds=['rice-bento','espresso-pods','fountain-pen','prism-sketchbook','vinyl-coaster','keycap-artisan'];
            const clientIds=['tea-lin','book-zhou','tech-yan','curator-su','oss-zhe','vc-lu'];
            if(l.gifts.some(g=>!giftIds.includes(g.id))||l.clients.some(c=>!clientIds.includes(c.id)))throw Error('LIVING_REFERENCE');
            for(const g of l.gifts)if(g.lovedBy.length>Math.max(3,Math.ceil(roster.length/4))||!refs([...g.lovedBy,...g.likedBy])||!unique([...g.lovedBy,...g.likedBy]))throw Error('LIVING_REFERENCE');
            for(const d of l.duos)if(!refs(d.actors)||d.actors[0]>=d.actors[1]||!d.banter.every(m=>d.actors.includes(m.speaker)))throw Error('LIVING_REFERENCE');
            for(const t of l.threads){
                if(!refs([...t.messages.map(m=>m.speaker),...t.replies.map(r=>r.targetActor)])||(t.trigger.kind==='recruit'&&!p.recruits.some(r=>r.character===t.trigger.value)))throw Error('LIVING_REFERENCE');
            }
            if(Object.keys(l.barks).length!==roster.length||!refs(Object.keys(l.barks)))throw Error('LIVING_REFERENCE');
            const eventIds=[...c.events.map(e=>e.id),'default','bluewhale-cloud','working','code','write','design','media','research','data','multi','cloud','overload','novice'];
            // A deliberately disabled event deck may retain dormant presentation quotes.
            // Active decks still reject dangling event ids; actor references always apply.
            const eventsDisabled=c.events.length===0&&c.balance?.eventChance===0;
            for(const [id,q] of Object.entries(l.eventQuotes))if((!eventsDisabled&&!eventIds.includes(id))||!refs(Object.keys(q.byActor??{})))throw Error('LIVING_REFERENCE');
        }
        const unlocked = new Set<string>();
        for (const u of p.software) {
            if (unlocked.has(u.id) || u.requires.some(id => !unlocked.has(id))) throw Error('UPGRADE_REFERENCE');
            unlocked.add(u.id);
        }
    }
    if (c.events.some(e => e.trigger === 'bluewhale-cloud') && !c.versions.some(v => v.character === 'bluewhale' && v.modes.includes('cloud')))
        throw Error('EVENT_REFERENCE');
    // Strip explicit undefined optional keys while keeping the validated data shape.
    return JSON.parse(JSON.stringify(c)) as Content;
}
export const contentVersion = 'm0.6-1';


// R12 is a separate, versioned input. Keep its schema lazy so ordinary campaign
// loading neither reads these files nor instantiates a second campaign schema.
function citySliceSchema(){
    const int=z.number().int().positive(), percent=z.number().int().min(0).max(100);
    const permille=z.number().int().min(0).max(1000);
    const style=z.enum(['technical','local','experience']);
    const skill=int.max(10);
    const text=z.string().refine(v=>v.trim().length>0,'empty text');
    const client=z.strictObject({
        id:z.enum(['book-house','tea-chain']),kind:z.literal('enterprise'),
        anchorId:z.enum(['library','canteen']),districtId:z.literal('old-street'),portraitId:text,personaId:text,
        templateIds:z.tuple([text]),preferences:z.tuple([style,style]).refine(([a,b])=>a!==b),
        weights:z.array(percent).length(5).refine(w=>w.reduce((a,b)=>a+b,0)===100,'score weights'),
        trust:percent,pressure:z.strictObject({budget:permille,deadline:permille,scope:permille,compliance:permille})
    });
    const rivalId=z.enum(['budget','boutique']);
    const rival=z.strictObject({
        id:rivalId,kind:z.literal('rival-studio'),anchorId:z.literal('workshop'),districtId:z.literal('workshop-row'),
        portraitId:text,personaId:rivalId,policyId:rivalId,templateIds:z.tuple([]),
        preferences:z.tuple([z.enum(['technical','low'])]),weights:z.array(int.max(10)).length(6)
    });
    const policy=z.strictObject({
        id:rivalId,cash:int,capacityWP:int,costPerWP:int,baseQ:percent,specialty:z.enum(['technical','low']),
        canLocal:z.literal(true),heads:int.max(12),trust:percent,reputation:percent,relationship:percent,
        proof:z.enum(['dedup','storyboard']),proofStyle:z.enum(['experience','any']),lowBonus:percent
    });
    // Skills in one branch must be tested on one actual contributor.
    const person=z.literal('contributor');
    const gate={
        completed:z.literal(true),positiveWP:z.literal(true),resourceEntry:z.literal(true),
        version:z.literal('effectiveVersion'),maxAwards:z.literal(1)
    };
    const dedup=z.strictObject({...gate,id:z.literal('dedup'),anyOf:z.tuple([
        z.strictObject({when:person,skills:z.strictObject({recall:skill})}),
        z.strictObject({when:person,style:z.literal('technical'),skills:z.strictObject({reason:skill,recall:skill})}),
        z.strictObject({when:z.literal('research'),softwareId:z.literal('search'),sample:z.literal('retrieval'),
            styles:z.tuple([z.literal('technical'),z.literal('local')])})
    ])});
    const storyboard=z.strictObject({...gate,id:z.literal('storyboard'),anyOf:z.tuple([
        z.strictObject({when:person,skills:z.strictObject({create:skill})}),
        z.strictObject({when:person,skills:z.strictObject({media:skill})}),
        z.strictObject({when:person,style:z.literal('experience'),skills:z.strictObject({write:skill,create:skill})})
    ])});
    const terms={
        minTeamSize:int.max(12),maxPermille:z.literal(1100),
        softPermille:z.tuple([int.max(1100),int.max(1100)]),idealPermille:int.max(1100)
    };
    const book=z.strictObject({...terms,templateId:z.literal('book-offline'),major:z.literal(true),
        localOnly:z.literal(true),tag:z.literal('local'),sample:z.literal('catalog-check'),proof:dedup,
        questionId:z.literal('scope-import'),followUp:z.literal('newspaper-index')});
    const tea=z.strictObject({...terms,templateId:z.literal('tea-window'),major:z.literal(false),
        localOnly:z.literal(false),tag:z.literal('experience'),sample:z.literal('storyboard'),proof:storyboard,
        questionId:z.literal('scope-voice'),followUp:z.literal('seasonal-drink')});
    const hearing=z.strictObject({
        rounds:z.literal(1),energyPerAttendee:z.literal(5),prompts:z.tuple([z.literal('scope-import'),z.literal('scope-voice')]),
        options:z.tuple([
            z.strictObject({id:z.literal('accept-scope'),scoreDelta:z.literal(3),extraPermille:z.literal(250),
                rounding:z.literal('ceil'),scopePressure:permille}),
            z.strictObject({id:z.literal('quote-later'),scoreDelta:z.literal(1),leadOnly:z.literal(true)}),
            z.strictObject({id:z.literal('hold-scope'),scoreDelta:z.literal(-1),fulfilledPressure:z.literal(-100)}),
            z.strictObject({id:z.literal('written'),scoreDelta:z.literal(0),energy:z.literal(0),endsHearing:z.literal(true)})
        ])
    });
    const rules=z.strictObject({
        version:z.literal('city-v1'),kinds:z.tuple([z.literal('public')]),
        styles:z.tuple([z.literal('experience'),z.literal('technical'),z.literal('local')]),
        pricesPermille:z.tuple([z.literal(900),z.literal(1000),z.literal(1100)]),publicLowPermille:z.literal(900),
        cadence:z.strictObject({chapter:z.literal(2),intervalSlots:z.literal(28),noticeSlots:z.literal(12),
            hearingSlots:z.literal(4),offerSlots:z.literal(4)}),
        actions:z.tuple([z.literal('scout'),z.literal('start-demo'),z.literal('abandon-demo'),z.literal('submit-bid'),
            z.literal('revise-bid'),z.literal('withdraw-bid'),z.literal('defend-round'),z.literal('confirm-contract'),z.literal('decline-contract')]),
        scout:z.strictObject({id:z.literal('tech-dd'),dayOnly:z.literal(true),slots:z.literal(1),energy:z.literal(10),
            skills:z.tuple([z.literal('reason'),z.literal('recall')]),verifiedAt:skill,validSlots:int.max(12),
            reveals:z.tuple([z.literal('first-preference'),z.literal('risk'),z.literal('sample')])}),
        evaluation:z.strictObject({
            rewardScalePermille:int.max(1000),rank:z.strictObject({ordinary:percent,priority:percent,major:percent}),
            rivalDefense:z.literal(0),lowStyle:z.literal('specialty-or-public-tag'),loadCapPercent:z.literal(130),
            lowStreakBonus:z.literal(4),cutoff:z.literal(55),
            trustDelta:z.strictObject({onTime:z.literal(8),late:z.literal(2),breach:z.literal(-12)})
        }),
        demo:z.strictObject({tier:z.literal('standard'),ratioPermille:z.literal(180),role:z.literal('worker'),
            minMembers:z.literal(1),maxMembers:z.literal(2)}),
        organizations:z.tuple([client,client,rival,rival]),rivals:z.tuple([policy,policy]),
        tenders:z.tuple([book,tea]),hearing,fallbackTemplateId:z.literal('fallback-archive')
    });
    // These are the numeric parts of ordinary Template records. Names and
    // descriptions are joined from the lexicon, then checked by validateContent.
    const template={
        offerOnly:z.literal(true),requirements:z.tuple([]),reward:int,workSlots:int.max(56),
        clarity:percent,weights:vector(z.number().min(0).max(1)),qualityLines:z.tuple([percent,percent,percent])
    };
    const job={...template,minChapter:z.literal(2),phases:z.literal(1),delivery:z.literal('oneshot'),workload:int};
    const templates=z.tuple([
        z.strictObject({...job,id:z.literal('book-offline'),category:z.literal('data'),client:z.literal('expert')}),
        z.strictObject({...job,id:z.literal('tea-window'),category:z.literal('media'),client:z.literal('novice')}),
        z.strictObject({...template,id:z.literal('fallback-archive'),category:z.literal('research'),client:z.literal('normal'),
            delivery:z.literal('multi'),workload:z.literal(20),minChapter:z.literal(3),phases:z.literal(2)})
    ]);
    return z.strictObject({rules,templates,texts:z.record(text,z.strictObject({zh:text,en:text}))});
}

type SliceInput=z.infer<ReturnType<typeof citySliceSchema>>;
export type CitySlice=SliceInput & {city: import('oot-core').CityContent; commissions:Content['commissions']};

function checkTranslations({rules:r,templates,texts}:SliceInput){
    const keys=new Set([
        ...r.organizations.flatMap(o=>[o.id,o.districtId,...(o.kind==='enterprise'?[o.id+'.story']:[])]),
        ...templates.flatMap(t=>[t.id,t.id+'.brief']),...r.styles,r.demo.tier,
        r.scout.id,r.scout.id+'.report',r.scout.id+'.hint',r.tenders[0].proof.anyOf[2].sample,
        ...r.tenders.flatMap(t=>[t.sample,t.proof.id,t.followUp,t.questionId,t.templateId+'.risk',t.templateId+'.thanks']),
        ...r.hearing.options.map(o=>o.id)
    ]);
    if(Object.keys(texts).length!==keys.size)throw Error('CITY_TEXT_KEYS');
    for(const key of keys){
        const pair=texts[key];
        if(!pair)throw Error('CITY_TEXT_MISSING '+key);
        const parameter=key==='tech-dd.report'||key==='tech-dd.hint';
        for(const line of [pair.zh,pair.en]){
            const rest=parameter?line.replace('{sample}',''):line;
            if((parameter && line===rest)||/[{}]/.test(rest))throw Error('CITY_TEXT_PARAMETER '+key);
        }
    }
}

function checkCityReferences({rules:r,templates}:SliceInput,base:Content){
    const clients=base.campaign?.living?.clients;
    if(!clients || !base.campaign?.software.some(s=>s.id===r.tenders[0].proof.anyOf[2].softwareId))
        throw Error('CITY_SOFTWARE_OR_CLIENTS');
    const ids=[...r.organizations,...base.commissions,...templates,...base.versions,...base.events].map(o=>o.id);
    if(new Set(ids).size!==ids.length)throw Error('CITY_DUPLICATE');
    const clientsByTemplate={
        'book-offline':['book-house','book-zhou','library'],
        'tea-window':['tea-chain','tea-lin','canteen']
    };
    r.tenders.forEach((t,i)=>{
        const org=r.organizations[i]!, [id,persona,anchor]=clientsByTemplate[t.templateId];
        if(org.kind!=='enterprise'||org.id!==id||org.personaId!==persona||org.anchorId!==anchor||
            org.portraitId!=='client-'+persona||!clients.some(c=>c.id===persona)||org.templateIds[0]!==t.templateId||
            templates[i]!.id!==t.templateId)throw Error('CITY_CLIENT_REFERENCE '+t.templateId);
        if(t.softPermille[0]>t.idealPermille||t.idealPermille>t.softPermille[1]||
            t.softPermille[1]>t.maxPermille||!r.pricesPermille.includes(r.publicLowPermille))
            throw Error('CITY_PRICE '+t.templateId);
    });
    r.rivals.forEach((p,i)=>{
        const org=r.organizations[i+2]!, budget=i===0;
        if(org.kind!=='rival-studio'||p.id!==(budget?'budget':'boutique')||org.id!==p.id||
            org.personaId!==p.id||org.portraitId!=='rival-'+p.id||org.policyId!==p.id||
            org.preferences[0]!==p.specialty||p.specialty!==(budget?'low':'technical')||
            p.proof!==(budget?'storyboard':'dedup')||p.proofStyle!==(budget?'experience':'any'))
            throw Error('CITY_POLICY_REFERENCE '+p.id);
    });
    if(!base.balance)throw Error('CITY_SCALE');
    const scale=Math.round(base.balance.rewardScale*1000);
    if(scale!==r.evaluation.rewardScalePermille||scale/1000!==base.balance.rewardScale)throw Error('CITY_SCALE');
    const safe=(...factors:number[])=>{
        if(!Number.isSafeInteger(factors.reduce((x,y)=>x*y,1)))throw Error('CITY_PRODUCT');
    };
    for(const t of templates){
        // Guard the numerator before a half-up division, including conversion
        // to cents, permille, and the extra factor of two for rounding.
        safe(t.reward,100,t.workload,100,scale,Math.max(...r.pricesPermille),2);
        safe(t.workload,100,t.phases,1000,2);
        for(const p of r.rivals){
            safe(t.workload,t.phases,p.costPerWP,100,100,2);
            safe(t.workSlots,p.capacityWP,100,130,2);
            safe(p.cash,100,100,2);
        }
    }
}

/** Independent R12 input. No activation, registration, draws, or mutation of the base campaign. */
export function validateCitySlice(input:unknown,base:Content):CitySlice {
    const slice=citySliceSchema().parse(input);
    checkCityReferences(slice,base);
    checkTranslations(slice);
    const {texts,rules,templates}=slice;
    const organizations=rules.organizations.map(org=>({
        id:org.id,kind:org.kind,name:texts[org.id]!.zh,nameEn:texts[org.id]!.en,
        anchorId:org.anchorId,portraitId:org.portraitId,districtId:org.districtId,personaId:org.personaId,
        ...(org.kind==='rival-studio'?{policyId:org.policyId}:{}),
        templateIds:[...org.templateIds],preferences:[...org.preferences],weights:[...org.weights]
    }));
    const jobs=templates.map(t=>({
        ...t,title:texts[t.id]!.zh,titleEn:texts[t.id]!.en,
        description:texts[t.id+'.brief']!.zh,descriptionEn:texts[t.id+'.brief']!.en
    }));
    const checked=validateContent({...base,commissions:[...base.commissions,...jobs]});
    return {...slice,city:{organizations},commissions:checked.commissions.slice(base.commissions.length)};
}

/** Independent SHA-256 digests. Objects use ASCII key order, arrays retain their declared order. */
export async function cityFingerprints({rules,templates,texts}:CitySlice){
    async function digest(value:unknown){
        const canonical=JSON.stringify(value,(_,v:unknown)=>{
            if(!v||typeof v!=='object'||Array.isArray(v))return v;
            return Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0));
        });
        const hash=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical));
        return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
    }
    return {version:rules.version,rulesHash:await digest({rules,templates}),textHash:await digest(texts)};
}


/** Explicit integration candidate. Keep the default campaign unchanged pending T4. */
export function withCity(base:Content, slice:CitySlice):Content {
    if(!base.campaign || base.version!=='office-2' || base.campaign.city)throw Error('INVALID_CITY_BASE');
    return structuredClone({...base, version:'office-2-city-v2',
        campaign:{...base.campaign,city:{...slice.city,rules:slice.rules}},
        commissions:[...base.commissions,...slice.commissions]});
}

// The v2 expansion references the validated v1 proof library. Keep the slice
// independently loadable for replay comparisons and legacy rejection vectors.
const registry = {
    museum:['curator-su','museum-silent','storyboard'],
    infra:['tech-yan','infra-index','dedup'],
    commons:['oss-zhe','commons-schema','dedup'],
    launch:['vc-lu','launch-brief','storyboard']
} as const;
function metroSchema(){
    const n=z.int().positive(),percent=z.int().min(0).max(100),permille=z.int().min(0).max(1000);
    const style=z.enum(['technical','local','experience']);
    const text=z.string().trim().min(1).regex(/^[^{}]+$/);
    const trends=z.enum(['local-wave','savings','media-wave','api-cost','compliance','startup','open-source']);
    const market=z.strictObject({
        trends:z.array(trends).length(7).refine(a=>new Set(a).size===7),
        focuses:z.tuple([z.literal('tech-dd'),z.literal('coffee-chat'),z.literal('market-research')]),
        directTrust:percent,directDeliveries:n.max(10),subcontractRelation:percent,
        pressureThreshold:permille,maintenanceSlots:n.max(28),
        maintenancePermille:z.tuple([z.literal(0),permille,permille]).refine(([,a,b])=>a>0&&a<b),
        rescuePermille:n.min(1150).max(1500),rescueDelay:z.tuple([n.min(8),n.max(12)]).refine(([a,b])=>a<=b),
        cooldown:n.max(112),recoveryCents:n.max(100000)
    });
    const client=z.strictObject({
        id:z.enum(['museum','infra','commons','launch']),kind:z.enum(['enterprise','bigtech-bu']),
        anchorId:z.enum(['library','workshop']),districtId:z.enum(['old-street','cloud-valley']),
        personaId:words,portraitId:words,preferences:z.tuple([style,style]).refine(([a,b])=>a!==b),
        weights:z.array(percent).length(5).refine(w=>w.reduce((a,b)=>a+b,0)===100),
        trust:percent,pressure:z.strictObject({budget:permille,deadline:permille,scope:permille,compliance:permille}),
        tender:z.strictObject({
            templateId:words,tag:style,major:z.boolean(),minTeamSize:n.max(12),localOnly:z.boolean(),
            maxPermille:n.min(900).max(1100),softPermille:z.tuple([n.min(800),n.max(1100)]),
            idealPermille:n.max(1100),proofId:z.enum(['dedup','storyboard']),sample:z.enum(['catalog-check','storyboard']),
            questionId:words,followUp:words
        }),
        job:z.strictObject({
            id:words,category:z.enum(['code','media','data','design']),client:z.enum(['expert','normal','rush']),
            minChapter:z.literal(2),delivery:z.literal('oneshot'),phases:z.literal(1),offerOnly:z.literal(true),
            requirements:z.tuple([]),workload:n.max(500),workSlots:n.max(56),reward:n,clarity:percent,
            weights:vector(z.number().min(0).max(1)),qualityLines:z.tuple([percent,percent,percent])
        })
    });
    const studio=z.strictObject({
        id:z.enum(['wrapper','collective']),weights:z.array(n.max(10)).length(6),
        cash:n.max(1000000),capacityWP:n.max(1000),costPerWP:n.max(10000),baseQ:percent,
        specialty:z.enum(['local','experience']),canLocal:z.boolean(),heads:n.max(12),
        trust:percent,reputation:percent,relationship:percent,proof:z.enum(['dedup','storyboard']),
        proofStyle:z.literal('any'),lowBonus:z.literal(0)
    });
    return z.strictObject({
        data:z.strictObject({version:z.literal('city-v2'),market,clients:z.array(client).length(4),rivals:z.array(studio).length(2)}),
        texts:z.record(words,z.strictObject({zh:text,en:text}))
    });
}
export function withMetro(base:Content,slice:CitySlice,input:unknown):Content{
    const {data,texts}=metroSchema().parse(input);
    const spec=structuredClone(slice.city);
    const r:import('oot-core').CityRules=structuredClone(slice.rules);
    r.version=data.version;
    r.market=data.market;
    r.kinds=['public','direct','rescue','subcontract'];
    const keys=new Set(['cloud-valley','book-offline.failed','tea-window.failed',...data.market.trends,...data.market.focuses.slice(1)]);
    const pass=(id:string)=>{keys.add(id);return texts[id]??{zh:'',en:''}};
    const jobs=data.clients.map(row=>{
        const {id,kind,personaId,portraitId,districtId,anchorId,preferences,weights,trust,pressure,tender,job}=row;
        const [persona,template,expected]=registry[id],museum=id==='museum';
        const {proofId,...details}=tender;
        const proof=slice.rules.tenders.find(x=>x.proof.id===proofId)?.proof;
        if(!proof||proofId!==expected||tender.sample!==(proofId==='dedup'?'catalog-check':'storyboard')||
            !base.campaign?.living?.clients.some(o=>o.id===persona)||personaId!==persona||portraitId!=='client-'+persona||
            job.id!==template||template!==tender.templateId||tender.questionId!=='scope-'+id||tender.followUp!=='next-'+id||
            kind!==(museum?'enterprise':'bigtech-bu')||districtId!==(museum?'old-street':'cloud-valley')||
            anchorId!==(museum?'library':'workshop'))throw Error('CITY_CLIENT_REFERENCE '+id);
        if(tender.softPermille[0]>tender.idealPermille||tender.idealPermille>tender.softPermille[1]||
            tender.softPermille[1]>tender.maxPermille)throw Error('CITY_PRICE '+template);
        const name=pass(id),title=pass(template),brief=pass(template+'.brief');
        for(const key of [id+'.story',template+'.risk',template+'.thanks',template+'.failed',tender.questionId,tender.followUp])keys.add(key);
        spec.organizations.push({id,kind,anchorId,portraitId,personaId,districtId,preferences,weights,
            templateIds:[template],name:name.zh,nameEn:name.en});
        r.organizations.push({id,kind,trust,pressure});
        r.tenders.push({...details,proof:structuredClone(proof)});
        return {...job,title:title.zh,titleEn:title.en,description:brief.zh,descriptionEn:brief.en};
    });
    for(const {weights,...policy} of data.rivals){
        const id=policy.id,name=pass(id),wrapper=id==='wrapper';
        if(policy.canLocal===wrapper||policy.specialty!==(wrapper?'experience':'local')||
            policy.proof!==(wrapper?'storyboard':'dedup'))throw Error('CITY_POLICY_REFERENCE '+id);
        r.rivals.push(policy);
        r.organizations.push({id,kind:'rival-studio'});
        spec.organizations.push({id,kind:'rival-studio',name:name.zh,nameEn:name.en,anchorId:'workshop',
            portraitId:'rival-'+id,districtId:'workshop-row',personaId:id,policyId:id,
            templateIds:[],preferences:[policy.specialty],weights});
    }
    if(new Set(r.organizations.map(o=>o.id)).size!==10)throw Error('CITY_DUPLICATE');
    if(Object.keys(texts).length!==keys.size||[...keys].some(k=>!Object.hasOwn(texts,k)))throw Error('CITY_TEXT_KEYS');
    for(const j of [...slice.templates,...jobs]){
        if(!Number.isSafeInteger(j.reward*100*j.workload*100*r.evaluation.rewardScalePermille*1500*2))
            throw Error('CITY_PRODUCT');
    }
    const checked=validateContent({...base,commissions:[...base.commissions,...slice.commissions,...jobs]});
    if(base.version!=='office-2'||!checked.campaign)throw Error('INVALID_CITY_BASE');
    return {...checked,version:'office-2-city-v3',campaign:{...checked.campaign,city:{...spec,rules:r}}};
}

export {withNegotiations} from './negotiation.js';

export {withCityLife} from './life.js';

export {withExpansion} from './expansion.js';
