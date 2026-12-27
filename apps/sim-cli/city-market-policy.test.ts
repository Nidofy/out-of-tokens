import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand} from 'oot-core';
import type {CityCommand} from 'oot-core';
// Historical B01 commands must keep the office-2-city-v5.1 economy and RNG sequence.
import {loadLivingCityContent} from 'oot-content';
import {hash,replay} from 'oot-persistence';
import {observeDecisions} from 'oot-platform';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {chapterStarts,episode} from './src/city-episode.js';
import {policies} from './src/city-work-policy.js';
import {draft,prepare,policyFor} from './src/city-market-policy.js';
const c=loadLivingCityContent();
const b2=chapterStarts(c,createInitialState(c,41),2).starts.get(2)!;

test('B01 · same natural start, independent teams, real public bids and obligations',()=>{
    const original=hash(b2);
    const paths=new Set<string>();
    for(const p of policies){
        const actions:CityCommand[]=[];
        const run=episode(c,b2,p==='intel'?240:80,policyFor(p),(_,cmd,r,board)=>{
            if(r.error)throw Error(p+' '+r.error+JSON.stringify(cmd));
            if(cmd.type!=='city'||cmd.action==='respond-lead')return;
            actions.push(cmd);
            const t=board.city!.tenders.find(t=>t.tenderId===cmd.tenderId)!;
            expect(t.actions).toContain(cmd.action);
            expect(cmd.expectedVersion).toBe(t.tenderVersion);
            if(cmd.action==='start-demo'){
                if(p==='warm')for(const a of cmd.team)
                    expect(board.view.actors.find(x=>x.id===a.character)!.energy).toBeGreaterThanOrEqual(50);
                if(p==='lean')expect(cmd.tier).toBe('concept');
                if(p==='risk')expect(cmd.tier).toBe('deep');
                if(p==='tech')expect(cmd.style).toBe('technical');
                if(p==='open')expect(cmd.team.every(a=>a.mode==='local')).toBe(true);
            }
            if(cmd.action==='confirm-contract')
                expect(board.preview('contract',draft(t)).signability!.canSignNow).toBe(true);
        });
        expect(run.reason).toBe('limit');
        expect(hash(b2)).toBe(original);
        if(p==='cash')expect(actions).toHaveLength(0);
        else{
            expect(actions.some(x=>x.action==='submit-bid')).toBe(true);
            expect(actions.some(x=>x.action==='scout')).toBe(p==='intel');
        }
        if(p!=='risk')expect(run.commands.some(x=>x.type==='overtime')).toBe(false);
        paths.add(hash(run.commands.slice(0,100)));
    }
    expect(paths.size).toBeGreaterThanOrEqual(5);
},30000);
test('B01 · removing investigation or relationship preferences restores the blind baseline',()=>{
    const base=episode(c,b2,48,policyFor('blind'));
    for(const p of ['intel','trust'] as const){
        const run=episode(c,b2,48,policyFor(p,{noTrust:true,noIntel:true}));
        expect(run.commands).toEqual(base.commands);
        expect(hash(run.state)).toBe(hash(base.state));
    }
},15000);

test('B01 · a four-WP demo with zero template saving is still proposed without spending a use',()=>{
    // Preserve the historical pre-fix opportunity even when the ordinary
    // strategy, chapter transitions and subsequent tenders change.
    const file=new URL('./fixtures/city-four-wp-41.json.gz',import.meta.url);
    const {seed,commands,expected}=JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
    const state=replay(c,seed,commands),b=observeDecisions(state,c,commands.length);
    const t=b.city!.tenders.find(x=>x.tenderId===expected.tenderId)!;
    expect([state.absoluteSlot,t.templateId]).toEqual([174,'infra-index']);
    const cmd=prepare(b,t,'blind')!;
    expect(cmd).toEqual(expected);
    const plan={...draft(t),team:cmd.team,tier:cmd.tier,style:cmd.style};
    expect(b.preview('demo',{...plan,assetId:t.asset!.id}).error).toBe('ASSET_NO_SAVING');
    expect(b.preview('demo',plan)).toMatchObject({legal:true,targetWP:4});
    expect(cmd.assetId).toBeUndefined();
    const r=dispatchCommand(state,cmd,c);
    expect(r.error).toBeNull();
    expect(r.state.campaign!.city!.assets[t.asset!.id]!.remaining).toBe(t.asset!.remaining);
},15000);
