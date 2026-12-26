import {GameSession} from 'oot-platform';
import {parseLine,parseFullLine,explain,fullHelp} from './src/console.js';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {expect,test} from 'vitest';
import {createInitialState,dispatchCommand} from 'oot-core';
import {loadCityCandidate,loadContent,loadFullContent} from 'oot-content';
import {applyMigrationSnapshot,convertLegacyNode,extractMigrationSnapshot,hash,restore,save} from 'oot-persistence';
import {restoreBrowser} from 'oot-persistence/browser';

const temp=()=>mkdtempSync(join(tmpdir(),'oot-city-cli-'));
const read=(file:string)=>readFileSync(file,'utf8');
const bin=(name:string)=>fileURLToPath(new URL('./dist/'+name+'.js',import.meta.url));
const run=(cwd:string,args:string[],input='',name='city')=>{
    const r=spawnSync(process.execPath,[bin(name),...args],{cwd,input,encoding:'utf8',timeout:20000,maxBuffer:8*1024*1024});
    expect(r.error).toBeUndefined();
    return r;
};
const full=['play','--profile','full'], replay=['replay','--profile','full','--file'];

test('A11 · the original CLI forwards the exact loaded base when continuing a migrated game',()=>{
    const cwd=temp(),dir=join(cwd,'saves'),path=join(dir,'manual.json');
    mkdirSync(dir);
    const c=loadContent(),seed=41;
    const base={...extractMigrationSnapshot(createInitialState(c,seed)),cash:3210.12};
    const s=applyMigrationSnapshot(c,base),advance={type:'advance'};
    const next=dispatchCommand(s,advance,c).state;
    writeFileSync(path,save(c,seed,[advance],next,base));
    const r=run(cwd,[],'load\nadvance\nsave\nquit\n','main');
    expect(r.status,r.stderr).toBe(0);
    expect(r.stdout).not.toContain('STATE_LOG_MISMATCH');
    expect(restore(c,read(path))).toEqual({state:dispatchCommand(next,advance,c).state,commands:[advance,advance],baseSnapshot:base});
});

test('A01 · full profile is mandatory, deterministic and separate from the historical loaders',async()=>{
    const cwd=temp();
    for(const args of [['play'],['play','--profile','economic'],[...full,'--seed','4294967296'],['batch','--profile','full'],replay]){
        expect(run(cwd,args).status,args.join(' ')).toBe(1);
    }
    const result=run(cwd,[...full,'--seed','41','--out','new.json'],'help\nadvance\nquit\n');
    expect(result.status,result.stderr).toBe(0);
    expect(result.stdout).toContain('start-demo');
    const text=read(join(cwd,'new.json')),c=loadCityCandidate(),node=restore(c,text);
    expect(node.state.seed).toBe(41);
    expect(node.commands).toEqual([{type:'advance'}]);
    expect(node.baseSnapshot).toBeUndefined();
    expect(await restoreBrowser(c,text)).toEqual(node);
    for(const other of [loadContent(),loadFullContent()]){
        expect(()=>restore(other,text)).toThrow('INCOMPATIBLE_SAVE');
        const state=createInitialState(other,41);
        writeFileSync(join(cwd,'other.json'),save(other,41,[],state));
        const wrong=run(cwd,[...replay,'other.json']);
        expect(wrong.status).toBe(1);
        expect(wrong.stderr).toContain('INCOMPATIBLE_SAVE');
    }
},30000);


const fixture=(name:string)=>fileURLToPath(new URL('../../harness/m6/scenarios/metro/'+name,import.meta.url));
const c=loadCityCandidate(),start=fixture('start.json');
const inCity=[...full,'--file',start];
const output=(s:string)=>JSON.parse(s.split(/\r?\n/).find(x=>x.startsWith('{"contract":'))!);

test.each([
    ['success',149,'fulfilled',8],['failure',140,'not-selected',undefined],
    ['decline',140,'declined',undefined],['breach',163,'failed',-12]
] as const)('A03/A08/A10 · CLI %s, pinned transcript, receipts and browser parity',async(name,slot,outcome,trust)=>{
    const cwd=temp(),path=join(cwd,'result.json');
    const script=read(fixture(name+'.txt'));
    const runPlay=run(cwd,[...inCity,'--out',path],script+'\ncity\nquit\n');
    expect(runPlay.status,runPlay.stderr).toBe(0);
    const view=output(runPlay.stdout);
    expect(view.slot).toBe(slot);
    expect(view.receipts.at(-1).outcome).toBe(outcome);
    expect(view.receipts.at(-1).trustDelta).toBe(trust);
    expect(view.receipts[0].advanceCents).toBe(0);
    expect(view.receipts.filter((r:{advanceCents:number})=>r.advanceCents)).toHaveLength(trust===undefined?0:1);
    const text=read(path),data=JSON.parse(text),node=restore(c,text);
    expect(data).toEqual(JSON.parse(read(fixture(name+'.json'))));
    expect(data.baseSnapshot).toEqual(JSON.parse(read(start)).baseSnapshot);
    expect(data.commands.length).toBe(script.trim().split(/\r?\n/).length);
    expect(await restoreBrowser(c,text)).toEqual(node);
    expect(node.state.jobs.filter(j=>j.id==='job:city:1:1')).toHaveLength(trust===undefined?0:1);
    const result=run(cwd,[...replay,path]);
    expect(result.status,result.stderr).toBe(0);
    expect(result.stdout).toContain('REPLAY_OK '+hash(node.state)+' slot='+slot);
},20000);

test('A05/A11 · resume pending choice, reject stale and illegal actions, keep base and suffix exactly once',()=>{
    const cwd=temp(),lines=read(fixture('success.txt')).trim().split(/\r?\n/);
    const n=lines.indexOf('choose 0');
    expect(n).toBeGreaterThan(0);
    const a=run(cwd,inCity,[...lines.slice(0,n),'save pending.json','quit',''].join('\n'));
    expect(a.status,a.stderr).toBe(0);
    const pending=read(join(cwd,'pending.json'));
    expect(restore(c,pending).state.pending).not.toBeNull();
    const b=run(cwd,[...full,'--file','pending.json','--out','automatic.json'],[
        'choose 99','advance','load pending.json',...lines.slice(n),'confirm-contract city:1:1','save continued.json','quit',''
    ].join('\n'));
    expect(b.status).toBe(1);
    for(const reason of ['INVALID_CHOICE','PENDING_CHOICE','OFFER_CLOSED'])expect(b.stderr).toContain(reason);
    expect(existsSync(join(cwd,'automatic.json'))).toBe(false);
    expect(read(join(cwd,'pending.json'))).toBe(pending);
    expect(JSON.parse(read(join(cwd,'continued.json')))).toEqual(JSON.parse(read(fixture('success.json'))));
},20000);

test('A08 · preview and rejected commands stay out of the playable log, submit on last slot only',()=>{
    const cwd=temp();
    const intro=read(fixture('failure.txt')).split('submit-bid')[0]!.trim();
    const r=run(cwd,inCity,[
        'preview demo city:1:1 {"style":"technical"}','campaign bid 124-1 budget','scout city:1:1@0 qwen',
        intro,'advance','advance','advance','submit-bid city:1:1 1000','revise-bid city:1:1 900',
        'advance','revise-bid city:1:1 1100','save result.json','quit',''
    ].join('\n'));
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('choose-team');
    for(const reason of ['LEGACY_BID_DISABLED','STALE_TENDER','BID_CLOSED'])expect(r.stderr).toContain(reason);
    const {commands,state}=restore(c,read(join(cwd,'result.json')));
    expect(commands).toHaveLength(16);
    expect(state.absoluteSlot).toBe(138);
    expect(state.campaign!.city!.tenders['city:1:1']?.submitted?.pricePermille).toBe(900);
},15000);

test('A11 · strict load errors preserve the session and never replace an existing file',()=>{
    const cwd=temp(),data=JSON.parse(read(start));
    const corruptions=[
        [{contentVersion:'office-2'},'INCOMPATIBLE_SAVE'],
        [{engineVersion:'0.16.4'},'INCOMPATIBLE_SAVE'],
        [{rulesHash:'0'.repeat(64)},'INCOMPATIBLE_SAVE'],
        [{baseSnapshot:{...data.baseSnapshot,cash:1}},'HASH_MISMATCH'],
        [{seed:0},'HASH_MISMATCH'],
        [{commands:[{type:'choose',index:0}]},'REPLAY_COMMAND:NO_PENDING_CHOICE'],
        [{stateHash:'0'.repeat(64)},'HASH_MISMATCH'],
    ] as const;
    const loads=corruptions.map(([patch],i)=>{
        writeFileSync(join(cwd,i+'.json'),JSON.stringify({...data,...patch}));
        return 'load '+i+'.json';
    });
    const original=read(join(cwd,'0.json'));
    const r=run(cwd,inCity,['{"type":"advance"}',...loads,'save 0.json','save valid.json','quit',''].join('\n'));
    expect(r.status).toBe(1);
    for(const [,error] of corruptions)expect(r.stderr).toContain(error);
    expect(r.stderr).toContain('EEXIST');
    expect(read(join(cwd,'0.json'))).toBe(original);
    const saved=restore(c,read(join(cwd,'valid.json')));
    expect(saved.baseSnapshot).toEqual(data.baseSnapshot);
    expect(saved.commands).toEqual([{type:'advance'}]);
    expect(saved.state.absoluteSlot).toBe(127);
    expect(run(cwd,[...full,'--file','0.json']).status).toBe(1);
},20000);


test.each(['0.16.0','0.16.4'])('A11 · %s migrated source survives CLI loads in every tender phase',async version=>{
    const cwd=temp();
    const sources=JSON.parse(readFileSync(new URL('../../tools/m6-legacy-export/fixtures.json',import.meta.url),'utf8'));
    const {converted}=await convertLegacyNode(c,JSON.stringify(sources[version].loss));
    writeFileSync(join(cwd,'base.json'),converted);
    const base=restore(c,converted).baseSnapshot!;
    expect(base.v2!.sourceEngine).toBe(version);
    const path=read(fixture('success.txt')).trim().split(/\r?\n/);
    const stops=new Map([[0,'open'],[5,'building'],[10,'ready'],[11,'submitted'],[15,'hearing'],
        [18,'hearing'],[19,'offered'],[20,'signed'],[32,'fulfilled']]);
    const lines:string[]=[];
    for(let i=0;i<=path.length;i++){
        if(i)lines.push(path[i-1]!);
        if(stops.has(i))lines.push('save step-'+i+'.json','load');
    }
    const result=run(cwd,[...full,'--file','base.json'],lines.join('\n')+'\nquit\n');
    expect(result.status,result.stderr).toBe(0);
    const expected=restore(c,read(fixture('success.json')));
    for(const [n,status] of stops){
        const text=read(join(cwd,'step-'+n+'.json')),node=restore(c,text);
        expect(node.baseSnapshot).toEqual(base);
        expect(node.commands).toEqual(expected.commands.slice(0,n));
        expect(node.state.campaign!.city!.tenders['city:1:1']!.status).toBe(status);
        expect(await restoreBrowser(c,text)).toEqual(node);
    }
    expect(read(join(cwd,'base.json'))).toBe(converted);
},30000);

test('A08 · abandon, withdrawal, written defense and expiry reproduce as distinct branches',()=>{
    const cwd=temp(),lines=read(fixture('success.txt')).trim().split(/\r?\n/);
    const result=run(cwd,inCity,[
        ...lines.slice(0,5),'save demo.json','abandon-demo city:1:1','save abandoned.json',
        'load demo.json',...lines.slice(5,11),'save bid.json','withdraw-bid city:1:1','save withdrawn.json',
        'load bid.json',...lines.slice(11,17),'save hearing.json','defend-round city:1:1 written','save written.json',
        'load hearing.json',lines[17],lines[18],...Array<string>(8).fill('advance'),'save expired.json','quit',''
    ].join('\n'));
    expect(result.status,result.stderr).toBe(0);
    const tender=(name:string)=>restore(c,read(join(cwd,name+'.json'))).state.campaign!.city!.tenders['city:1:1']!;
    expect(tender('abandoned').status).toBe('abandoned');
    expect(tender('withdrawn').status).toBe('withdrawn');
    expect(tender('written').defense!.answers).toEqual(['written']);
    expect(tender('expired').status).toBe('expired');
},20000);


test('P3 · full assignment shorthand reaches the domain for five and six, M0 stays at four',()=>{
    const g=new GameSession(c),line=(n:number)=>'assign job '+Array.from({length:n},(_,i)=>'a'+i).join(' ');
    for(const n of [5,6]){
        expect(()=>parseLine(line(n))).toThrow();
        expect(parseFullLine(line(n),g)).toEqual({type:'assign',job:'job',
            team:Array.from({length:n},(_,i)=>({character:'a'+i,role:'worker',mode:'cloud'}))});
    }
    expect(()=>parseFullLine(line(7),g)).toThrow();
    expect(fullHelp).toContain('multiagent');
    expect(fullHelp).not.toContain('单局日板');
});
test('P3 · output collision fails before any game input, even with a missing input file',()=>{
    const cwd=temp(),path=join(cwd,'existing.json');
    writeFileSync(path,'keep');
    const rejected=run(cwd,[...full,'--file','absent','--out',path],'advance\n');
    expect(rejected.status).toBe(1);
    expect(rejected.stderr).toContain('EEXIST');
    expect(rejected.stdout).toBe('');
    const race=run(cwd,[...full,'--out','new.json'],'save new.json\nadvance\n');
    expect(race.status).toBe(1);
    expect(race.stderr).toContain('EEXIST');
    expect(restore(c,read(join(cwd,'new.json'))).commands).toEqual([]);
    expect(read(path)).toBe('keep');
},15000);
test('P3 · full errors retain machine-readable codes and add context in Chinese',()=>{
    for(const error of ['OFFER_CLOSED','BID_CLOSED','DEMO_CLOSED','UNKNOWN_FALLBACK','FALLBACK_INELIGIBLE',
        'FALLBACK_CLOSED','FALLBACK_EXPIRED','INVALID_FALLBACK','EEXIST','REPLAY_COMMAND:NO_PENDING_CHOICE']){
        expect(explain(error)).toContain(error);
        expect(explain(error)).toMatch(/[\u4e00-\u9fff]/);
    }
});

test('R30 · a compact tier argument preserves old shorthand and round-trips the chosen demo',async()=>{
    const g=new GameSession(c);
    await g.importSave(read(start));
    const cmd=(tail:string)=>parseFullLine('start-demo city:1:1 technical '+tail,g);
    expect(cmd('qwen:local')).toEqual(cmd('standard qwen:local'));
    for(const tier of ['concept','deep']){
        const raw=cmd(tier+' qwen:local bluewhale:local');
        expect(raw).toMatchObject({tier,team:[{character:'qwen'},{character:'bluewhale'}]});
    }
    expect(()=>cmd('deep')).toThrow('INVALID_CITY_COMMAND');
    for(let i=0;i<2;i++)expect(g.send({type:'advance'}).error).toBeNull();
    expect(g.send(cmd('deep qwen:local') as import('oot-core').Command).error).toBeNull();
    const checkpoint=restore(c,await g.exportSave());
    expect(checkpoint.state.campaign!.city!.tenders['city:1:1']!.demo).toMatchObject({tier:'deep',targetWP:1200});
    expect(()=>cmd('concept qwen:local bluewhale:local llama:local')).toThrow('INVALID_CITY_COMMAND');
    const old=readFileSync(new URL('../../harness/m6/R20fix/91ab3f4/t4-01/8d38153-u154.json',import.meta.url),'utf8');
    expect(()=>restore(c,old)).toThrow('INCOMPATIBLE_SAVE');
});
