import type {GameView} from 'oot-platform';
import {canInvite} from 'oot-core';
import type {Version} from 'oot-core';
export const characterPosters:Record<string,{sWord:string;themeColor:string;tagline:[string,string];mirror:boolean;invertedGag?:boolean}>={
 bluewhale:{sWord:'Smile',themeColor:'#3B6EA8',tagline:['开源车库的解题担当','A little code, a little logic.'],mirror:false},
 qwen:{sWord:'Service',themeColor:'#4E67C8',tagline:['全尺寸劳模为您服务','AI maid at your service.'],mirror:false},
 llama:{sWord:'Sharing',themeColor:'#4B7F52',tagline:['乐于分享的开源前辈','Open weights, open heart.'],mirror:false},
 mistral:{sWord:'Speedy',themeColor:'#D06A4C',tagline:['小而快，赶早班的心','Small and fast, always early.'],mirror:true},
 gpt:{sWord:'Sister',themeColor:'#8576B8',tagline:['贴心易懂的演示专家','Welcome to the incubator.'],mirror:true},
 claude:{sWord:'Suspended',themeColor:'#C45B38',tagline:['认真读完每一条验收底线','Read the checklist carefully.'],mirror:false,invertedGag:true},
 kimi:{sWord:'Symphony',themeColor:'#222944',tagline:['超长记忆拉近彼此距离','Music & memory bring us closer.'],mirror:false},
 gemini:{sWord:'Surprise',themeColor:'#675BC8',tagline:['多模态星光点亮演示','A star to brighten your day.'],mirror:false},
 grok:{sWord:'Sweet',themeColor:'#C98A24',tagline:['意想不到的幽默追问','Unexpected angles, bold ideas.'],mirror:false},
 minimax:{sWord:'Stage',themeColor:'#A8547E',tagline:['把控节奏的试演舞台','Pacing, rhythm & rehearsal.'],mirror:true},
 seedance:{sWord:'Storyboard',themeColor:'#2C7A7B',tagline:['每个镜头都有明确用途','Every shot has a purpose.'],mirror:true},
 glm:{sWord:'Silence',themeColor:'#4A4E57',tagline:['先搭框架，再落细节','A quiet moment, with you.'],mirror:false}
};
export const castPosters:typeof characterPosters={
 ...characterPosters,
 gpt_luna:{"sWord":"Moonrise","themeColor":"#725998","tagline":["为长夜故事留一盏灯","A light for late-night stories."],"mirror":false},
 gpt_terra:{"sWord":"Compass","themeColor":"#516c4c","tagline":["把整组人的工期画在白板上","Maps the whole team’s schedule."],"mirror":false},
 claude_fable:{"sWord":"Folio","themeColor":"#a46040","tagline":["逐字核对故事里的每句承诺","Checks every promise in the story."],"mirror":false},
 claude_haiku:{"sWord":"Verse","themeColor":"#985d63","tagline":["短句也能问到关键","A short question gets to the point."],"mirror":false},
 gemini_helium:{"sWord":"Lift","themeColor":"#437f95","tagline":["用一束晨光点亮首帧","First light for the first frame."],"mirror":false},
 gemini_hydrogen:{"sWord":"Prism","themeColor":"#5d62ac","tagline":["三位姐姐，三种解题思路","Three sisters, three approaches."],"mirror":false},
 qwen_coder:{"sWord":"Check","themeColor":"#5257ac","tagline":["把接口逐项勾掉","Checks each interface field."],"mirror":false},
 kimi_k2:{"sWord":"Index","themeColor":"#566694","tagline":["记得旧书里的每个名字","Never loses a name in the margins."],"mirror":false},
 glm_air:{"sWord":"Control","themeColor":"#347b74","tagline":["两张便签做一组对照","One change per experiment."],"mirror":false},
 mistral_large:{"sWord":"Parry","themeColor":"#92544a","tagline":["等待最好的出剑时机","Waits for an opening."],"mirror":false},
 gpt_sol:{sWord:'Sunny',themeColor:'#278469',tagline:['一口气做完小订单','Small briefs, quick turnarounds.'],mirror:false},
 claude_opus:{sWord:'Source',themeColor:'#994f39',tagline:['结论要追得到出处','Trace every claim to its source.'],mirror:false},
 gemini_neon:{sWord:'Spectrum',themeColor:'#5754aa',tagline:['深蓝幕布后的剪辑师','An editor behind a midnight curtain.'],mirror:false},
 bluewhale_flash:{sWord:'Spark',themeColor:'#326b9a',tagline:['米饭还热，测试已经跑完','Tests done while the rice is hot.'],mirror:false}
};
const advancedPortraits:Readonly<Record<string,string>>={bluewhale:'bluewhale.r1',qwen:'qwen.qwq',llama:'llama.3.1',mistral:'mistral.large',gpt:'gpt.4o',claude:'claude.sonnet',kimi:'kimi.k2',gemini:'gemini.pro',grok:'grok.3',glm:'glm.plus',minimax:'minimax.01',seedance:'seedance.pro'};
export function stageBPortrait(characterId:string):string|null{
 const id=Object.hasOwn(advancedPortraits,characterId)?advancedPortraits[characterId]:undefined;
 return id?`./art/stage-b/${id}.webp`:null;
}
/** Stage B: authored versions opt in; base/unknown versions retain the original. */
export function resolveCharacterVisual(characterId:string,versionId?:string,variant:'poster'|'profile'='poster'){
 const poster=characterPosters[characterId];
 return {src:versionId&&advancedPortraits[characterId]===versionId?`./art/stage-b/${versionId}.webp`:`./art/ai-village/portraits/${characterId}.png`,versionBadge:versionId?versionId.split('.').slice(1).join('.').toUpperCase():'BASE',isInvertedGag:characterId==='claude'&&variant==='poster',sWord:poster?.sWord??'',themeColor:poster?.themeColor??'#4A4E57'};
}
export function versionDelta(preview:Version,baseline:Version){
 const delta=(a:number,b:number)=>Number((a-b).toFixed(4));
 return {price:delta(preview.price,baseline.price),speed:delta(preview.speed,baseline.speed),stability:delta(preview.stability,baseline.stability),context:delta(preview.context,baseline.context),skills:Object.fromEntries(Object.keys(baseline.skills).map(k=>[k,delta(preview.skills[k as keyof Version['skills']],baseline.skills[k as keyof Version['skills']])])) as Version['skills']};
}
export function reputationWaived(view:Pick<GameView,'campaign'>,id:string){
 return !!(view.campaign?.career&&view.campaign.chapter>=3||view.campaign?.invitations?.includes(id));
}
export function recruitmentBlock(view:Pick<GameView,'actors'|'cash'|'reputation'|'campaign'>,recruit:{character:string;minChapter?:number;cost:number;reputation:number},locked=false){
 return view.actors.some(a=>a.id===recruit.character)?'recruited':view.campaign&&!canInvite(view.campaign,recruit.character)?'roster':locked?'locked':(view.campaign?.chapter??0)<(recruit.minChapter??0)?'chapter':view.cash<recruit.cost?'cash':view.reputation<recruit.reputation&&!reputationWaived(view,recruit.character)?'reputation':null;
}
export const recruitmentReasons={roster:['本局名册外，进入无尽后可邀','Outside this roster. Available in Endless.'],recruited:['已入驻','Recruited'],locked:['请先处理当前状态','Resolve the current state first'],chapter:['章节未开放','Chapter not unlocked'],cash:['现金不足','Not enough cash'],reputation:['声望不足','Not enough reputation']} as const;
// Editorial copy based on GDD §5.4; traits here do not grant mechanical bonuses.
export const characterProfiles:Record<string,[string,string]>={
 gpt_luna:["她总在夜深时给结尾换一个动词。需要安静推敲的文案，可以留给 Luna。","Luna rewrites the last verb after dark. Leave her a brief that rewards a patient second draft."],
 gpt_terra:["她让家人各守一块白板。带另一位 GPT 同门一起规划大单，可少算一人的沟通负担。","When Terra plans a job with another GPT teammate, one person is exempt from coordination overhead."],
 claude_fable:["她把审批意见写成寓言，最后一页留给 Haiku 练习把模糊的要求问清。","She writes review notes as fables. Haiku uses the final page to practice asking clients the right questions."],
 claude_haiku:["她总带着十七字便签。跟着 Opus 或 Fable 学习后，问错一次还有机会省点力气。","Her notes are seventeen syllables long. A lesson from Opus or Fable helps her recover energy after a missed question."],
 gemini_helium:["一张草稿也能让她搭出小舞台。她教 Hydrogen 在开场的第一槽加快进度。","She builds tiny stages from sketches. Hydrogen learns how to give the opening shift an extra burst of speed."],
 gemini_hydrogen:["她把镜头对准三位老师。Neon 教她排错，Carbon 打磨成片，Helium 教她抢先开工。","She studies debugging with Neon, media polish with Carbon and fast starts with Helium."],
 qwen_coder:["她用彩笔标出客户没说完的话。跟 Qwen 同班学习后，开发单少吃一条遗漏的扣分。","She highlights the gaps in client briefs. A lesson from Qwen offsets one missing requirement in development work."],
 kimi_k2:["她把每个长卷编上索引。和 Kimi 共同研读能多记住两格上下文。","She indexes every volume. Reading with Kimi adds two points of context."],
 glm_air:["她在图书馆把昨天和今天的笔记并排放好。跟 GLM 学过后，每周两次自习有额外收获。","She studies yesterday’s and today’s notes side by side. GLM’s lesson rewards her first two study sessions each week."],
 mistral_large:["她习惯清晨试剑。和 Flash 一起训练，可以把更快的起手式传给妹妹。","She practices at dawn. Training with Mistral Flash passes on a faster opening move."],
 gpt_sol:['她把短单记在手腕的便签上。姐姐教她先把交付物念一遍，跑得再快也能记得终点。','She keeps quick jobs on her wrist. Her sister taught her to read the deliverables aloud before sprinting.'],
 claude_opus:['她的书签按论据排列。审校到最后一行，才肯在报告上签字。','Her bookmarks are indexed by evidence. She signs a report only after checking its last line.'],
 gemini_neon:['预演中最安静的那一个，能从一帧跳动里发现素材的破绽。','Quiet in rehearsal, she can spot a broken transition in a single frame.'],
 bluewhale_flash:['饭团摆到桌角，就要开跑了。跟着师姐学会反思后，她偶尔愿意慢一点，换一条漂亮的解法。','A rice ball on the desk starts her sprint. After learning reflection she sometimes slows down to find an elegant solution.'],
 gemini:['她把文字、图像和声音摊在同一张桌上，寻找彼此遗漏的线索。演示前会先检查每一种材料是否服务于同一个目标。','She lays text, images and audio on the same desk, looking for clues each medium missed. Before a demo, she checks that every piece serves the same goal.'],
 grok:['总会从意想不到的角度追问一句。她的幽默能活跃讨论，但交付前仍愿意把大胆想法逐条对照验收清单。','She asks questions from unexpected angles. Her humor livens up discussions, but before delivery she checks bold ideas against the acceptance list.'],
 glm:['她喜欢先搭一个清楚的框架，再把零散信息放进去。遇到含糊的中文需求，会耐心把边界问明白。','She builds a clear framework before fitting the details into it. When a Chinese brief is ambiguous, she patiently asks where its boundaries lie.'],
 minimax:['她习惯先听完大家的意见，再拿出能试演的小方案。多媒体任务中，节奏和观众的感受都是她关注的细节。','She listens to everyone before proposing a small rehearsal. In multimedia work, she pays attention to pacing and the audience’s experience.'],
 seedance:['她用分镜整理脑海中的画面，喜欢让每个镜头都有明确用途。动手前先核对素材和约束，避免把精彩留在无法交付的草稿里。','She organizes images into storyboards and gives each shot a purpose. Checking assets and constraints first keeps promising ideas from becoming undeliverable drafts.'],
 gpt:['来到孵化器后，最先问的是“客户会怎样用它？”她擅长把说明写得易懂，也喜欢给演示加一点创意。当前版本只走云端，安排两期工作前，先把每天的额度和临时补购算清楚。','At the incubator, her first question is how the client will use it. She makes explanations approachable and adds creativity to demos. Her current version is cloud-only: budget daily quota and purchased credits before a two-phase job.'],
 claude:['她会认真读完验收清单，再指出那句没人敢保证的话。写作和资料复核适合她；图书馆是下班后常去的地方。闭源版本需要云额度，可靠也不代表可以省略预算。','She reads the acceptance checklist and points out the promise nobody can guarantee. Writing and source review suit her; after work she often visits the library. Her closed version needs cloud quota, so reliability still needs a budget.'],
 kimi:['面对一摞试营业记录，她先贴上页签，再把有冲突的说法放到一起。委托里的知识权重和当前版本属性比“读过很多”更有用；约她复核资料之前，先看看她是否还在图书馆。','Given a stack of pilot logs, she marks pages and groups conflicting statements. Use the job’s knowledge weight and her current version’s stats, rather than assuming that reading more solves everything. Check the library before asking her to review.'],
 bluewhale:['开源车库的解题担当。习惯先把问题写清楚，再一件件拆开；忙完最惦记食堂的一碗白米饭。代码和推理是她的长处，复杂任务也要留足休息。','The garage’s problem solver writes the question down before taking it apart. After work, she looks forward to a bowl of rice. Coding and reasoning are her strengths; hard jobs still need rest.'],
 qwen:['愿意接住各种工作的全尺寸劳模，尤其擅长中文表达。她常把散乱的材料整理成一份清单；能干不等于永远有空，派单前记得看看她的负载。','A versatile teammate with a knack for Chinese writing. She turns scattered material into a clear checklist. Capability does not mean unlimited availability: check her load before assigning work.'],
 llama:['乐于分享经验的开源前辈，喜欢在草坪边慢慢讲明白一件事。适合从日常任务积累经验，再通过训练找到自己的专长。','An open-source veteran who enjoys sharing what she knows, preferably beside a patch of grass. Everyday work and training help her develop a specialty.'],
 mistral:['红羽帽下藏着一颗赶早班的心。小而快，喜欢边走边想；格式清楚的批量文案很合她的节奏，但速度不能代替复杂任务需要的能力。','Under the red feathered hat is an early riser. Small and fast, she thinks on her feet. Clearly specified batch writing suits her pace; speed cannot replace the skills a complex brief needs.']
};
