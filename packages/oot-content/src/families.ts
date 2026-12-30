import {livingSchema,storySchema,exactRecord,stages} from './narrative.js';
import {z} from 'zod';
import type {CharacterBarkSet,Content,Families,Version} from 'oot-core';

const word=z.string().trim().min(1),line=z.tuple([word,word]);
const whole=z.number().int().min(0);
const schema=z.strictObject({
    rename:z.record(word,word),titles:z.record(word,word),teachers:z.record(word,z.array(word).min(1)),
    members:z.array(z.strictObject({
        id:word,family:word,name:word,chapter:whole.max(3),cost:whole,reputation:whole,gift:word,
        versions:z.tuple([z.unknown(),z.unknown()]),tone:z.tuple([line,line,line]),story:z.unknown()
    })).length(14)
});
type Pack=z.infer<typeof schema>['members'][number];
function barks(m:Pack):CharacterBarkSet{
    const [morning,work,win]=m.tone;
    return {
        stage:{morning:[morning,['今天我先来。','I’ll start today.']],work:[work,['再核对一遍就好。','One more check.']],
            win:[win,['交付啦，一起去吃饭吧。','Shipped! Let’s get dinner.']],
            tired:[['有点困，借我靠一下。','Getting sleepy. Let me lean here a minute.'],['到休息时间了吗？','Break time yet?']],
            overload:[['慢一点，我记不住了。','Slow down. I’m losing track.'],['先把旧笔记收起来。','Let me file the old notes.']],
            library:[['这本书可以借走吗？','May I take this volume home?'],work],
            canteen:[['要不要加一颗蛋？','An extra egg?'],win]},
        social:{
            chat:[morning,work,win],
            giftLove:[['你怎么知道我喜欢这个？','How did you know?'],['我找了好久呢！','I’ve looked everywhere for this!'],['刚好缺这一个，谢谢你。','Just the one I needed. Thank you.']],
            giftNormal:[['谢谢。','Thanks.'],['我会好好收着的。','I’ll keep it safe.'],['下回换我带礼物来。','My turn to bring a gift next time.']],
            meal:[['我去取餐具。','I’ll get the cutlery.'],['给你留了个靠窗位。','Saved you a window seat.'],['还是老地方见。','See you at our usual table.']],
            study:[['我先读第一段。','I’ll read the opening.'],work,['等下给你看我的笔记。','I’ll share my notes in a bit.']]
        },
        work:{assignWorker:work,assignPlanner:morning,assignReviewer:['我来读最后一遍。','I’ll take the final pass.'],
            assignTool:['工具都到位啦。','Tools ready.'],clarifyHit:win,clarifyMiss:['我换个问法。','Let me rephrase.']}
    };
}
// The historical actor IDs remain the owners of their jobs, memories and affinity.
// Version aliases affect the live catalog, never the text in a delivery receipt.
export function addFamilies(c:Content,input:unknown):Families{
    const data=schema.parse(input),p=c.campaign!,l=p.living!;
    const rename=(id:string)=>Object.hasOwn(data.rename,id)?data.rename[id]!:id;
    const familyId:Record<string,string>={};
    if(Object.keys(data.rename).some(k=>!c.versions.some(v=>v.id===k)))throw Error('INVALID_FAMILY');
    for(const v of c.versions){
        familyId[v.character]=v.character;
        v.id=rename(v.id);
        if(Object.hasOwn(data.titles,v.id))v.name=data.titles[v.id]!;
    }
    const twins=l.duos.find(d=>d.id==='minimax-seedance')!;
    twins.title='双人舞台';twins.titleEn='Stage for Two';
    const familyIds=Object.keys(familyId);
    for(const m of data.members){
        if(!familyIds.includes(m.family)||!m.id.startsWith(m.family+'_')||Object.hasOwn(familyId,m.id)||
            m.versions.some(v=>(v as Version)?.character!==m.id))throw Error('INVALID_FAMILY');
        familyId[m.id]=m.family;
        p.recruits.push({character:m.id,minChapter:m.chapter,cost:m.cost,reputation:m.reputation});
        c.versions.push(...m.versions as Version[]);
        l.barks[m.id]=barks(m);
        const gift=l.gifts.find(g=>g.id===m.gift);
        if(!gift)throw Error('INVALID_FAMILY');
        gift.lovedBy.push(m.id);
        p.stories!.push(m.story as NonNullable<typeof p.stories>[number]);
    }
    for(const [id,teachers] of Object.entries(data.teachers)){
        if(!Object.hasOwn(familyId,id)||new Set(teachers).size!==teachers.length||
            teachers.some(t=>!Object.hasOwn(familyId,t)||t===id||familyId[t]!==familyId[id]))throw Error('INVALID_FAMILY');
    }
    p.office!.computerVersions=[...p.office!.computerVersions.map(rename),'opus.55','opus.56'];
    if(p.office!.computerVersions.some(id=>!c.versions.some(v=>v.id===id)))throw Error('INVALID_FAMILY');
    return {familyId,teachers:data.teachers,rename:data.rename};
}

// Both the Node loader and the bundled browser entry pass through this boundary.
// The writing brief used 42 for bond-2. The game unlocks it at the shared stage 40.
const bondChoice=storySchema.shape.choices.element.extend({
    affinity:z.int().min(3).max(5),mood:z.int().min(2).max(6),research:z.int().min(0).max(2)
});
const bond=storySchema.extend({
    affinity:z.union([z.literal(40),z.literal(42),z.literal(65),z.literal(85)]),
    choices:z.array(bondChoice).length(2)
});
const bonuses={
    efficiency:[.07,.10],quality:[4,5],clarify:[.10,.12],energySave:[2,2],defectGuard:[1,1]
} as const;
const duo=livingSchema.shape.duos.element.refine(d=>{
    const [a,b]=d.actors,[low,high]=bonuses[d.bonus.kind];
    return a<b&&d.id===a+'-'+b&&d.banter.every(m=>d.actors.includes(m.speaker))&&
        d.bonus.value>=low&&d.bonus.value<=high;
},'Invalid sister duo');
const thread=livingSchema.shape.threads.element;
export const sistersSoulPackSchema=z.strictObject({
    extraStories:z.array(bond).length(42),
    barks:z.record(word,livingSchema.shape.barks.valueType.extend({stage:exactRecord(stages,z.tuple([line,line]))})),
    duos:z.array(duo).length(14),
    threads:z.array(thread.extend({messages:thread.shape.messages.min(3)})).length(16)
});
export type SistersSoulPack=z.input<typeof sistersSoulPackSchema>;

/** Merge into an already expanded catalog. Check every reference before mutating it. */
export function applySistersSoulPack(c:Content,input:unknown):Content {
    const p=c.campaign,l=p?.living,ids=p?.families?.familyId;
    if(!l||!ids||!p?.stories)throw Error('INVALID_SISTERS_BASE');
    const sisters=Object.keys(ids).filter(actor=>actor!==ids[actor]);
    const pack=sistersSoulPackSchema.parse(input);
    if(sisters.length!==14||Object.keys(pack.barks).length!==14||
        sisters.some(actor=>!Object.hasOwn(pack.barks,actor)||!Object.hasOwn(l.barks,actor)||
            !p.stories!.some(s=>s.id===actor+'-bond-1'&&s.character===actor&&s.affinity===20)))
        throw Error('INVALID_SISTERS_ROSTER');
    const used=new Set([...p.stories,...l.gifts,...l.duos,...l.threads,...l.clients].map(x=>x.id));
    for(const {id} of [...pack.extraStories,...pack.duos,...pack.threads]){
        if(used.has(id))throw Error('DUPLICATE_SOUL_ID');
        used.add(id);
    }
    const stories=new Map(pack.extraStories.map(story=>[story.id,story]));
    const ordered=sisters.flatMap(actor=>[40,65,85].map((affinity,i)=>{
        const story=stories.get(actor+'-bond-'+(i+2));
        if(!story||story.character!==actor||(story.affinity!==affinity&&!(i===0&&story.affinity===42)))
            throw Error('INVALID_SISTERS_BOND');
        return {...story,affinity};
    }));
    const known=(actor:string)=>Object.hasOwn(ids,actor);
    const pairs=new Set(l.duos.map(x=>x.actors.join('-')));
    if(pack.duos.some(d=>!d.actors.every(known)||pairs.has(d.id))||
        sisters.some(actor=>!pack.duos.some(d=>d.actors.includes(actor))))throw Error('INVALID_SISTERS_DUO');
    for(const t of pack.threads){
        if(!t.messages.every(m=>known(m.speaker))||!t.replies.every(r=>known(r.targetActor))||
            (t.trigger.kind==='recruit'&&!p.recruits.some(r=>r.character===t.trigger.value)))
            throw Error('INVALID_SISTERS_THREAD');
    }
    Object.assign(l.barks,pack.barks);
    p.stories.push(...ordered);
    for(const d of pack.duos){
        const {kind,value,mode,category}=d.bonus;
        l.duos.push({...d,bonus:{kind,value,...(mode?{mode}:{}),...(category?{category}:{})}});
    }
    l.threads.push(...pack.threads);
    return c;
}
