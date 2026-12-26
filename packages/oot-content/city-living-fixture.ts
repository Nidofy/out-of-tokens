import {expect} from 'vitest';
import {createInitialState,dispatchCommand,enterCity} from 'oot-core';
import {loadLivingCityContent} from './src/index.js';

export const kit='retrieval-kit';
export const team=['qwen','bluewhale'].map(character=>({character,role:'worker',mode:'local'} as const));
export function game(index=0,seed=41,software=true){
    const c=loadLivingCityContent(),r=c.campaign!.city!.rules!;c.events=[];
    r.tenders.unshift(r.tenders.splice(index,1)[0]!);
    let s=createInitialState(c,seed);
    s.absoluteSlot=128;s.campaign!.chapter=2;s.cash=60000;s.debtPaid=true;
    if(software)s.campaign!.software.push('search','rag','prompt');
    enterCity(s,c,[]);
    const city=()=>s.campaign!.city!,t=()=>city().tenders['city:1:1']!,key=()=>({tenderId:t().id,expectedVersion:t().version});
    const send=(cmd:unknown,error?:string)=>{
        const old=s,copy=JSON.stringify(old),res=dispatchCommand(s,cmd,c);
        expect(res.error,JSON.stringify(cmd)).toBe(error??null);
        expect(JSON.stringify(old)).toBe(copy);
        if(error){expect(res.state).toBe(s);expect(res.events).toEqual([])}
        s=res.state;
        return res.events.map(e=>e.type);
    };
    const to=(slot:number)=>{while(s.absoluteSlot<slot)send({type:'advance'})};
    const act=(action:string,args:object={},error?:string)=>send({type:'city',...key(),action,...args},error);
    const inventory=(remaining=2,source='poc:prior')=>{
        city().assets[kit]={templateFamily:kit,evidenceIds:[source],remaining};
    };
    const draft={style:index===1?'experience':'local',tier:'deep',team:[team[0]!]} as const;
    const submit=(use=false,price=r.tenders[0]!.maxPermille)=>{
        act('start-demo',{...draft,...(use?{assetId:kit}:{})});
        to(137);act('submit-bid',{pricePermille:price});
    };
    const answer=(round:number,optionId:string,error?:string)=>act('defend-round',
        {round,optionId,...(optionId==='written'?{}:{speakerId:'qwen'})},error);
    const lose=()=>{
        submit();to(140);answer(1,'hold-scope');
        if(t().status==='hearing')answer(2,'written');
        expect(t().status).toBe('lost');
    };
    return {c,s:()=>s,city,t,send,to,key,act,inventory,draft,submit,answer,lose};
}
