import { expect, test } from 'vitest';
import { createInitialState, dispatchCommand } from 'oot-core';
import type { CityCommand, Command, State } from 'oot-core';
import { loadFullContent, loadContent } from 'oot-content';
import { hash } from 'oot-persistence';
import { GameSession } from 'oot-platform';
import { explain } from './src/console.js';
import * as coverage from './src/experience-command-coverage.js';

const c = loadFullContent();
const initial = () => createInitialState(c, 41);
const target = {type:'city', tenderId:'city:1:0', expectedVersion:0} as const;
const worker = {character:'qwen', role:'worker', mode:'local'} as const;
const demo = {...target, action:'start-demo', style:'technical', tier:'standard', team:[worker]} as const;
const city: CityCommand[] = [
    {...target, action:'scout', actorId:'qwen', focus:'tech-dd'},
    {...demo, team:[worker]},
    {...target, action:'abandon-demo'},
    {...target, action:'submit-bid', pricePermille:1000},
    {...target, action:'revise-bid', pricePermille:900},
    {...target, action:'withdraw-bid'},
    {...target, action:'defend-round', round:1, optionId:'written'},
    {...target, action:'confirm-contract'},
    {...target, action:'decline-contract'},
    {type:'city', action:'respond-lead', leadId:'lead:1', expectedVersion:2, choice:'keep'},
];
const offers = (['accept-fallback','decline-fallback'] as const).map(action =>
    ({type:'campaign', action, id:'fallback:0:84'} as const));

function rejected(s:State, input:unknown, code:string, content=c) {
    const before=hash(s), result=dispatchCommand(s,input,content);
    expect(result.error).toBe(code);
    expect(result.events).toEqual([]);
    expect(result.state).toBe(s);
    expect(hash(s)).toBe(before);
}

test('A01 all original activities and settlements retain their exact classifications',()=>{
    const groups = (items:Record<string,string>) => Object.fromEntries(Object.entries(items)
        .flatMap(([group,keys])=>keys.split(' ').map(key=>[key,group])));
    expect(coverage.commandCoverage).toEqual(groups({
        activity:'campaign office scope overtime loan repay accept reject rework clarify respond assign buy deep-scan reset-audit staff',
        settlement:'arena career restart advance choose deliver seal', disabled:'city',
    }));
    expect(coverage.campaignCoverage).toEqual(groups({
        'occupancy-or-location':'train align chat gift meal study recall story expedition develop',
        'gain-only':'tea duo chat-reply',
        other:'project-start project-next visit recruit unlock switch software hardware chapter subscribe ending endless bid challenge pin fan policy craft equip feature expertise',
        disabled:'accept-fallback decline-fallback',
    }));
    expect(coverage.cityCoverage).toEqual(Object.fromEntries(city.map(x=>[x.action,'disabled'])));
    expect(new Set(city.map(x=>x.action)).size).toBe(10);
});

test('A04 closed actions are recognized, including optional fields and future tiers',()=>{
    for(const content of [c,loadContent()]){
        const s=createInitialState(content,41);
        for(const cmd of [...city,...offers,
            {...city[0],focus:'coffee-chat'}, {...city[0],focus:'market-research'},
            {...demo,style:'experience',tier:'concept',assetId:'asset:1'},
            {...demo,style:'local',tier:'deep',team:[worker,{...worker,character:'kimi',mode:'cloud'}]},
            {...city[6],speakerId:'qwen',leadId:'kimi'}, {...city[9],choice:'rest'}, {...city[9],choice:'inspect'}
        ]) rejected(s,cmd,'CITY_LOCKED',content);
    }
});

test('A04 strict payloads reject unknown keys, IDs, modes, teams and unsafe integers',()=>{
    const s=initial();
    const bad:unknown[] = [
        {...target,action:'unknown'}, {...target,action:'scout'}, {...city[0],actorId:''},
        {...city[0],focus:'no'}, {...city[9],leadId:''}, {...city[9],choice:'yes'},
        {...city[9],tenderId:'extra'}, {...demo,style:'any'}, {...demo,tier:0},
        {...demo,assetId:''}, {...demo,assetId:undefined}, {...demo,team:'qwen'},
        ...[[],[worker,worker],[worker,worker,worker],Array(1),[null],
            [{...worker,character:''}],[{...worker,role:'planner'}],[{...worker,mode:'auto'}],
            [{...worker,extra:true}]].map(team=>({...demo,team})),
        {...city[3],pricePermille:799}, {...city[4],pricePermille:1410}, {...city[3],pricePermille:805},
        {...city[6],round:4}, {...city[6],optionId:''}, {...city[6],speakerId:'a',leadId:'a'},
    ];
    for(const value of [-1,0.1,Number.MAX_SAFE_INTEGER+1,Infinity,NaN,'1',null,undefined]){
        for(const cmd of city) bad.push({...cmd,expectedVersion:value});
        bad.push({...city[3],pricePermille:value},{...city[6],round:value});
    }
    for(const cmd of city) {
        bad.push({...cmd,extra:1},Object.defineProperty({...cmd},'secret',{value:0}),{...cmd,[Symbol()]:1});
        if('tenderId' in cmd) bad.push({...cmd,tenderId:''});
    }
    for(const cmd of bad) rejected(s,cmd,'INVALID_CITY_COMMAND');
});

test('A04 V3 rejects target even when undefined or invisible to structuredClone',()=>{
    const s=initial(), session=new GameSession(c);
    for(const cmd of offers) {
        const bad:unknown[]=[{...cmd,id:''},{...cmd,id:7},{...cmd,extra:0},{...cmd,[Symbol()]:true},
            Object.defineProperty({...cmd},'target',{value:'x'}),
            Object.defineProperty({...cmd},'id',{enumerable:false}),
            ...[undefined,null,'','x'].map(target=>({...cmd,target}))];
        for(const input of bad) {
            rejected(s,input,'INVALID_CAMPAIGN_COMMAND');
            expect(session.send(input as Command)).toEqual({events:[],error:'INVALID_CAMPAIGN_COMMAND'});
        }
    }
    expect(session.checkpointSnapshot().input.commands).toEqual([]);
});

test('A04 type, shape, global locks, then closed capability',()=>{
    const s=initial();
    s.bankrupt=true; s.campaign!.finale!.ending='independent'; s.engineVersion='old';
    s.pending={card:'x',slot:0};
    rejected(s,{type:'x'},'UNSUPPORTED_COMMAND');
    rejected(s,{...offers[0],target:undefined},'INVALID_CAMPAIGN_COMMAND');
    rejected(s,{...demo,expectedVersion:-1},'INVALID_CITY_COMMAND');
    const check=(error:string)=>{for(const cmd of [...offers, ...city]) rejected(s,cmd,error);};
    check('BANKRUPT'); s.bankrupt=false;
    check('ENDING_FINISHED'); s.campaign!.finale!.ending=null;
    check('VERSION_MISMATCH'); s.engineVersion=initial().engineVersion;
    check('PENDING_CHOICE'); s.pending=null;
    check('CITY_LOCKED');
});

test('A04 no shared ledger row after loan and advance',()=>{
    const loan=dispatchCommand(initial(),{type:'loan',amount:1},c);
    expect(loan.error).toBeNull();
    const next=dispatchCommand(loan.state,{type:'advance'},c);
    expect(next.error).toBeNull();
    expect(next.state.ledger[0]).not.toBe(loan.state.ledger[0]);
});

test.each(['CITY_LOCKED','INVALID_CITY_COMMAND','INVALID_CAMPAIGN_COMMAND'])(
    'A01 Chinese guidance also retains the original code for %s',code=>{
        expect(explain(code)).toMatch(/[一-龥]/);
        expect(explain(code)).toContain('['+code+']');
    },
);
