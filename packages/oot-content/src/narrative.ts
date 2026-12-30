import './csp.js';
import {z} from 'zod';

const words=z.string().refine(v=>v.trim().length>0,'empty text');
const positive=z.number().finite().positive();
export const storySchema=z.object({id:words,character:words,affinity:z.number().min(0).max(100),text:words,textEn:words,choices:z.array(z.object({label:words,labelEn:words,affinity:z.number().min(-10).max(10),mood:z.number().min(-20).max(20),research:z.number().int().min(0).max(5)}).strict()).length(2)}).strict();
const pair=z.tuple([words,words]);
const message=z.object({speaker:words,zh:words,en:words}).strict();
const reply=z.object({label:words,labelEn:words,targetActor:words,responseZh:words,responseEn:words}).strict();
export const stages=['morning','work','tired','overload','canteen','library','win'] as const;
const socials=['chat','giftLove','giftNormal','meal','study'] as const;
const workLines=['assignWorker','assignPlanner','assignReviewer','assignTool','clarifyHit','clarifyMiss'] as const;
export const exactRecord=<T extends z.ZodType>(keys:readonly string[],value:T)=>z.record(z.string(),value).superRefine((v,ctx)=>{if(Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))ctx.addIssue({code:'custom',message:'exact keys required'});});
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
