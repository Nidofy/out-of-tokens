import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {loadCityCandidate} from 'oot-content';
import {GameSession} from 'oot-platform';
import {convertLegacyNode} from 'oot-persistence';
import {arenaClashFrames,arenaView,createInitialState,dispatchCommand,defenseOptions,
    isOutfitUnlocked,isAccessoryUnlocked,wardrobeView,outfitSeries,universalAccessories,
    planCity,previewSpatialSynergy,officeCommand,replayCommands,forecastAssignment,
    type State,type Command} from 'oot-core';
import {episode} from './city-episode.js';
import {policyFor} from './city-market-policy.js';

const c=loadCityCandidate(),seed=730121;
const fresh=()=>createInitialState(c,seed);
const raw=gunzipSync(readFileSync(new URL('../../../harness/m7/0200/native-sources.json.gz',import.meta.url)));
const samples=new Map<string,string>(JSON.parse(raw.toString()));
function sample(key:string){
    const data=JSON.parse(samples.get('0.19.1/'+key)!) as {seed:number;commands:Command[]};
    return {...data,state:replayCommands(createInitialState(c,data.seed),data.commands,c)};
}
function go(state:State,command:Command){
    const r=dispatchCommand(state,command,c);
    if(r.error)throw Error(JSON.stringify([r.error,command]));
    return r.state;
}
const outfit={type:'staff',action:'outfit',character:'qwen',outfit:'academy'} as const;
const accessory={type:'staff',action:'accessory',character:'qwen',accessory:'acc_bluelight_glasses'} as const;
const decor={type:'office',action:'decorTheme',era:'agi',vinylTrack:'jade_canal'} as const;

it('reads no random bits in either predicate or any cosmetic dispatch, including rejection',()=>{
    const s=fresh(),p=s.campaign!;
    let reads=0;
    for(const [obj,key] of [[s,'rng'],[p,'lessonRng'],[p,'clarifyRng'],[p,'incidentRng']] as const){
        Object.defineProperty(obj,key,{enumerable:true,get(){reads++;throw Error('stream read '+key);}});
    }
    expect(outfitSeries).toHaveLength(10);
    expect(universalAccessories).toHaveLength(16);
    for(const series of outfitSeries)isOutfitUnlocked(s,c,'qwen',series);
    for(const id of universalAccessories)isAccessoryUnlocked(s,c,id);
    const next=go(go(go(s,outfit),accessory),decor);
    expect(wardrobeView(next,c)).toMatchObject({outfits:{qwen:'academy'},furnitureEra:'agi',vinylTrack:'jade_canal'});
    expect(dispatchCommand(next,{...outfit,outfit:'career_agi'},c).error).toBe('OUTFIT_LOCKED');
    expect(dispatchCommand(next,{...accessory,accessory:'acc_duck_clip'},c).error).toBe('ACCESSORY_LOCKED');
    expect(p.wardrobe!.outfits.qwen).toBeUndefined();
    expect(next.absoluteSlot).toBe(s.absoluteSlot);
    expect(next.cash).toBe(s.cash);
    expect(reads).toBe(0);
});

it('refuses extra, inherited, accessor and prototype keys without reading them or committing state',()=>{
    const s=fresh(),before=structuredClone(s);
    let reads=0;
    for(const cmd of [outfit,accessory,decor]){
        const getter=Object.defineProperty({...cmd},'action',{enumerable:true,get(){reads++;return cmd.action;}});
        for(const forged of [getter,{...cmd,extra:undefined},{...cmd,[Symbol('x')]:0},
            Object.assign(Object.create({x:true}),cmd),Object.create(cmd),{...cmd,['__proto__']:{}},
            {...cmd,character:'__proto__'},{...cmd,character:'constructor'}]){
            const r=dispatchCommand(s,forged,c);
            expect(r.error).toBeTruthy();expect(r.state).toBe(s);expect(r.events).toEqual([]);
        }
    }
    expect(reads).toBe(0);expect(s).toEqual(before);
});

it('projects the legacy duty flags in both directions and round trips the public session',async()=>{
    const g=new GameSession(c,seed),start=g.workerSnapshot().state;
    for(const cmd of [outfit,accessory,decor])expect(g.send(cmd).error).toBeNull();
    const v=g.view;
    expect(v.campaign!.duty!.academy).toEqual(['qwen']);
    v.wardrobe!.outfits.qwen='base';
    expect(g.view.wardrobe!.outfits.qwen).toBe('academy');
    expect(g.view.wardrobe!.accessories.qwen).toBe(accessory.accessory);
    const archive=await g.exportSave(),loaded=new GameSession(c,seed);
    await loaded.importSave(archive);
    expect(await loaded.exportSave()).toBe(archive);
    expect(loaded.workerSnapshot().state.rng).toEqual(start.rng);
    expect(loaded.send({...accessory,accessory:null}).error).toBeNull();
    expect(loaded.view.wardrobe!.accessories).toEqual({});
    expect(loaded.send({type:'staff',action:'academy',character:'qwen',enabled:false}).error).toBeNull();
    expect(loaded.view.wardrobe!.outfits.qwen).toBe('base');
    const p=go(sample('chapter-2').state,{...outfit,character:'gpt',outfit:'astra_dragon'});
    expect(p.campaign!.duty!.dragon).toBe(true);
    expect(go(p,{type:'staff',action:'appearance',enabled:false}).campaign!.wardrobe!.outfits.gpt).toBe('astra_star');
});

it('uses real chapter, season, bounty and affinity cutoffs without rounding up',()=>{
    const s=fresh(),p=s.campaign!,r=p.relations.qwen!;
    const unlocked=(id:Parameters<typeof isAccessoryUnlocked>[2])=>isAccessoryUnlocked(s,c,id);
    s.absoluteSlot=335;expect(isOutfitUnlocked(s,c,'qwen','season_winter')).toBe(false);
    s.absoluteSlot++;expect(isOutfitUnlocked(s,c,'qwen','season_winter')).toBe(true);
    expect(unlocked('acc_winter_earmuffs')).toBe(true);
    r.affinity=39;expect(unlocked('acc_clover_sprout')).toBe(false);
    r.affinity=40;expect(unlocked('acc_clover_sprout')).toBe(true);
    r.affinity=64;expect(unlocked('acc_cat_paw_pin')).toBe(false);
    r.affinity=65;expect(unlocked('acc_cat_paw_pin')).toBe(true);
    s.ledger.push({slot:0,amount:399.99,reason:'hazard:a'});
    expect(unlocked('acc_duck_clip')).toBe(false);
    s.ledger.push({slot:0,amount:.01,reason:'hazard:b'});
    expect(unlocked('acc_duck_clip')).toBe(true);
    const late=sample('two-upgrades').state,id=late.campaign!.researchedVersions![0]!;
    const actor=c.versions.find(v=>v.id===id)!.character;
    expect(isOutfitUnlocked(late,c,actor,'career_pro')).toBe(true);
    late.campaign!.chapter=3;expect(isOutfitUnlocked(late,c,actor,'career_agi')).toBe(false);
    late.campaign!.chapter=4;expect(isOutfitUnlocked(late,c,actor,'career_agi')).toBe(true);
});

it('previews the funded co-worker, liquid rack and GLM desk without booking or mutating a seat',()=>{
    let s=fresh();
    s.cash=80000;s.reputation=30;
    const p=s.campaign!,office=p.office!;
    p.chapter=4;p.research=200;p.software=c.campaign!.software.map(x=>x.id);
    for(const item of office.items.slice(0,3))item.kind='dual-coder';
    s=go(s,officeCommand([...office.items,{kind:'standard',slot:'work-4',id:'new:0'},
        {kind:'gpu-rack',slot:'server-1',id:'new:1'},{kind:'liquid-rack',slot:'server-2',id:'new:2'}],office.revision));
    s.actors.push({...s.actors[0]!,id:'glm'});
    const noise=previewSpatialSynergy(s,c,'glm','work-4');
    expect(noise.effects).toContainEqual({kind:'whitenoise',sourceSlot:'server-1',metric:'efficiency',multiplier:1.05});
    expect(noise.effects.find(x=>x.kind==='thermal')?.multiplier).toBe(.9);
    expect(noise.active).toBe(false);
    s.actors.pop();
    s.actors.push({...s.actors[0]!,id:'gpt',version:'gpt.3.5'});
    const cloud=previewSpatialSynergy(s,c,'gpt','work-4');
    expect(cloud.electricityMultiplier).toBe(1);
    expect(cloud.effects.some(x=>x.kind==='thermal')).toBe(false);
    s.actors.pop();
    for(const [id,target] of [['qwen','work-1'],['llama','work-3']] as const)
        s=go(s,{type:'campaign',action:'pin',id,target});
    s=go(go(s,{type:'accept',job:'0-0'}),{type:'assign',job:'0-0',team:[
        {character:'qwen',mode:'local',role:'worker'},{character:'llama',mode:'local',role:'worker'}]});
    s.jobs[0]!.work=120;
    const before=structuredClone(s),trial=previewSpatialSynergy(s,c,'llama','work-2');
    expect(trial.effects).toContainEqual({kind:'pair',partnerId:'qwen',sourceSlot:'work-1',metric:'efficiency',multiplier:1.06});
    expect(trial.active).toBe(true);
    expect(previewSpatialSynergy(s,c,'llama','work-1').error).toBe('SLOT_OCCUPIED');
    expect(s).toEqual(before);
    const shifted=structuredClone(s),o=shifted.campaign!.office!;
    o.reservations.llama!.item=o.items.find(i=>i.slot==='work-2')!.id;
    const actual=forecastAssignment(shifted,c,shifted.jobs[0]!).firstSlot.members.find(x=>x.character==='llama');
    expect(trial.efficiency).toBe(actual!.efficiency);
    s.actors.find(x=>x.id==='qwen')!.energy=0;
    expect(previewSpatialSynergy(s,c,'llama','work-2').effects.some(x=>x.kind==='pair')).toBe(false);
    expect(new GameSession(c,seed).previewSpatialSynergy('qwen','server-1').legal).toBe(false);
});

it('replays F03 and distinguishes the actual speaker, question, stale round and signing gates',()=>{
    const {state,commands,seed}=sample('chapter-2');
    const run=episode(c,{state,prefix:commands,inSlot:0},110,policyFor('intel'));
    const i=run.commands.findIndex(x=>x.type==='city'&&x.action==='defend-round');
    const cmd=run.commands[i]!;
    if(cmd.type!=='city'||cmd.action!=='defend-round')throw Error('no hearing');
    const prefix=[...commands,...run.commands.slice(0,i)];
    const g=new GameSession(c,seed);
    for(const command of prefix)expect(g.send(command).error).toBeNull();
    const s=g.workerSnapshot().state;
    const t=s.campaign!.city!.tenders[cmd.tenderId]!;
    const {tenderId,round,expectedVersion,optionId}=cmd;
    const draft={tenderId,round,expectedVersion,optionId,draftKey:'hearing'};
    expect(prefix).toHaveLength(258);
    expect(tenderId).toBe('city:1:1');
    const busy=g.previewDefense({...draft,speakerId:'bluewhale'}).disabledReason!;
    expect(busy.code).toBe('ACTOR_BUSY');
    expect(busy.zh).toContain('改派');
    expect(busy.en).toContain('available');
    expect(g.previewDefense({...draft,speakerId:cmd.speakerId!}).disabledReason).toBeUndefined();
    for(const id of defenseOptions(c,t,s)){
        const option={tenderId,round,expectedVersion,optionId:id,...(id==='written'?{}:{speakerId:'bluewhale'})};
        const preview=g.previewDefense({...option,draftKey:'hearing'});
        const r=dispatchCommand(s,{type:'city',action:'defend-round',...option},c);
        if(r.error)expect(preview.disabledReason).toMatchObject({code:r.error,zh:expect.any(String),en:expect.any(String)});
        else expect(preview.disabledReason).toBeUndefined();
    }
    expect(g.previewDefense({...draft,speakerId:'gpt',round:2}).disabledReason?.code).toBe('STALE_ROUND');
    const duplicate=g.previewDefense({...draft,speakerId:'gpt',leadId:'gpt'}).disabledReason!;
    expect(duplicate.code).toBe('INVALID_CITY_COMMAND');
    expect(duplicate.zh).toContain('不同');
    expect(duplicate.en).toContain('distinct');
    expect(g.previewDefense({...draft,speakerId:'never-joined'}).disabledReason?.code).toBe('UNKNOWN_ACTOR');
    expect(g.previewDefense({...draft,leadId:'gpt'}).disabledReason?.code).toBe('SPEAKER_REQUIRED');
    expect(g.previewDefense({...draft,speakerId:'gpt',optionId:'show-proof'}).disabledReason?.code).toBe('INVALID_OPTION');
    expect(g.workerSnapshot().state).toEqual(s);
    expect(g.send(cmd).error).toBeNull();
    const next={...draft,expectedVersion:expectedVersion+1,round:2,optionId:'state-limits'};
    const locked=g.previewDefense({...next,speakerId:'mistral'}).disabledReason!;
    expect(locked.code).toBe('ACTOR_BUSY');
    expect(locked.zh).toContain('沿用');
    expect(locked.en).toContain('locked');
    expect(g.previewDefense({...next,speakerId:cmd.speakerId!}).disabledReason).toBeUndefined();
    expect(g.previewDefense({...next,optionId:'written'}).disabledReason).toBeUndefined();
    s.actors.find(x=>x.id===cmd.speakerId)!.energy=4;
    const tired=planCity(s,c,'defense',cmd);
    expect(tired.disabledReason?.code).toBe('TIRED');
    expect(tired.disabledReason!.zh).toContain('书面');
    s.actors.find(x=>x.id===cmd.speakerId)!.energy=5;
    s.cash=-1;t.defense!.draftTerms.phases[0]!.frozenWorkWP=4500;
    expect(planCity(s,c,'defense',cmd).disabledReason?.code).toBe('CRISIS_SMALL_ONLY');
    const phase=t.defense!.draftTerms.phases[0]!;
    phase.committedWP=phase.reworkBaseWP=phase.frozenWorkWP+phase.extraWork;
    expect(planCity(s,c,'defense',cmd).disabledReason?.code).toBe('CRISIS_WP_CAP');
    expect(planCity(s,c,'defense',{...draft,optionId:'written'}).disabledReason).toBeUndefined();
},30000);

it('honours the actual 0.19.1 bidding deadline when changing to consecutive M7 windows',async()=>{
    let {state:s}=await convertLegacyNode(c,samples.get('0.19.1/week')!);
    const calls=(x:State)=>Object.values(x.campaign!.city!.tenders).filter(t=>t.kind==='public'&&
        t.postedAt<=x.absoluteSlot&&x.absoluteSlot<t.closeSlot);
    expect(s.absoluteSlot).toBe(140);
    expect(calls(s).map(x=>[x.postedAt,x.closeSlot])).toEqual([[129,141]]);
    for(let i=0;i<13;i++){
        s=go(s,{type:'advance'});
        if(s.pending)s=go(s,{type:'choose',index:0});
        const start=i<12?141:153;
        expect(calls(s).map(x=>[x.postedAt,x.closeSlot])).toEqual([[start,start+12]]);
    }
},15000);

it('D-3 isolates the displayed tactic and nested trial from the archived replay',()=>{
    const {state}=sample('bridge-sun'),a=arenaView(state,c)!;
    const next=go(state,{type:'arena',action:'play',id:a.halftime!.id,move:a.moves[0]!.move});
    const before=JSON.stringify(next);
    const frames=arenaView(next,c)!.clashFrames;
    const tactic=frames.find(f=>f.kind==='tactic')!;
    const trial=frames.find(f=>f.trial)!.trial!;
    expect(tactic.move).toBe(a.moves[0]!.move);
    Object.assign(tactic,{move:'changed'});
    Object.assign(trial,{points:-999});
    expect(JSON.stringify(next)).toBe(before);
    expect(arenaView(next,c)!.clashFrames).not.toEqual(frames);
});

it('projects all five cups and every move from recorded beats with no invented score changes',()=>{
    const cups=new Set<string>();let breaks=0;
    for(const key of ['bridge-sun','bridge-gale','soccer-press','tron-corner','tactics-swap','boss-partners']){
        const {state}=sample(key),a=arenaView(state,c)!;
        expect(a.clashFrames).toEqual([]);
        for(const {move} of a.moves){
            const next=go(state,{type:'arena',action:'play',id:a.halftime!.id,move});
            const view=arenaView(next,c)!,replay=view.history.at(-1)!,end=replay.end;
            const frames=arenaClashFrames(replay);
            expect(view.clashFrames).toEqual(frames);
            expect(frames[0]).toMatchObject({kind:'opening',atMs:0});
            expect(frames.find(f=>f.kind==='tactic')).toMatchObject({home:a.halftime!.board.home,away:a.halftime!.board.away,move});
            expect(frames.at(-1)).toMatchObject({kind:'finish',home:end.home,away:end.away,won:replay.won,draw:replay.draw});
            cups.add(end.cup);
            for(let i=1;i<frames.length;i++){
                const before=frames[i-1]!,after=frames[i]!;
                expect(after.atMs).toBeGreaterThan(before.atMs);expect(after.atMs).toBeLessThanOrEqual(5000);
                expect(before.home+after.homeDelta).toBe(after.home);expect(before.away+after.awayDelta).toBe(after.away);
                if(after.kind==='tactic'||after.kind==='finish')expect([after.homeDelta,after.awayDelta]).toEqual([0,0]);
                if(after.kind==='armorBreak'){expect(before.away).toBe(0);expect(after.away).toBeGreaterThan(0);breaks++;}
            }
            const clashes=frames.filter(f=>f.kind==='clash');
            if(end.cup==='bridge'){
                expect(clashes.map(f=>f.trial)).toEqual(end.trials);
                expect(clashes[0]!.trial).not.toBe(end.trials[0]);
            }
            if(end.cup==='tron')expect(frames.at(-1)!.rank).toBe(end.rank);
            if(end.cup==='tactics')expect(clashes.at(-1)).toMatchObject({
                swapped:end.swapped,formation:end.formation,guard:end.guard,power:end.power,read:end.read
            });
            const board=replay.match.board;
            if(board.cup==='boss'){
                expect(clashes[0]!.hazards).toEqual(board.hazards);
                expect(clashes[0]!.hazards![0]).not.toBe(board.hazards[0]);
            }
            if(end.cup==='boss')expect(frames.filter(f=>f.atMs>2000&&f.kind==='clash')
                .map(({home,away,stage,dealt,hit,friendly})=>({home,away,stage,dealt,hit,friendly}))).toEqual(end.beats);
        }
    }
    expect(cups.size).toBe(5);expect(breaks).toBeGreaterThan(0);
},30000);

it('distinguishes an announced incident, a recurring repair and a completed remedy from a penalty',()=>{
    const s=fresh(),p=s.campaign!;
    const incident={job:'0-0',hazardId:'access',at:1,deadline:3,resolved:false};
    p.incidents=[incident];
    const cool=()=>isAccessoryUnlocked(s,c,'acc_cooling_patch');
    expect(cool()).toBe(false);
    p.incidents[0]={...incident,remedy:'hotfix',recurred:true};
    expect(cool()).toBe(false);
    p.incidents[0]={...incident,remedy:'penalty',resolved:true};
    expect(cool()).toBe(false);
    p.incidents[0]={...incident,remedy:'root',resolved:true};
    expect(cool()).toBe(true);
});

it('replays every wardrobe milestone and every selector through the recorded 0.21 cold-chain route',()=>{
    const log=readFileSync(new URL('../../../harness/m7/0210/balance/wardrobe.json.gz',import.meta.url));
    const {seed,commands}=JSON.parse(gunzipSync(log).toString()) as {seed:number;commands:Command[]};
    const first=commands.findIndex(x=>x.type==='staff'&&x.action==='outfit');
    expect(first).toBeGreaterThan(0);
    const current=replayCommands(createInitialState(c,seed),commands.slice(0,first),c);
    const wardrobe=wardrobeView(current,c)!;
    expect(wardrobe.unlockedAccessories).toEqual(universalAccessories);
    expect(new Set(Object.values(wardrobe.unlockedOutfits).flat())).toEqual(new Set(outfitSeries));
    expect(current.jobs.find(j=>j.id==='handover:12')).toMatchObject({template:'m8-coldchain-drift',status:'delivered',quality:93.21,
        handover:{kind:'legacy',cleared:3}});
    const changed=replayCommands(current,commands.slice(first),c);
    const gameOnly=(s:State)=>{
        const {campaign:p,...state}=s;
        const campaign={...p!},d=campaign.duty={...p!.duty!};
        delete campaign.wardrobe;
        delete d.academy;delete d.dragon;
        return {...state,campaign};
    };
    expect(gameOnly(changed)).toStrictEqual(gameOnly(current));
    expect(changed.campaign!.wardrobe!.accessories.qwen).toBeUndefined();
    expect(changed.campaign!.wardrobe!.furnitureEra).toBe('agi');
    expect(changed.campaign!.wardrobe!.vinylTrack).toBe('agi_pulse');
    expect(replayCommands(createInitialState(c,seed),commands,c)).toStrictEqual(changed);
},15000);

it('splits only the EDF shortfall before deadline, leaving trust and the retained fee intact',()=>{
    const advance={type:'advance'} as const;
    const base=sample('chapter-2').state;
    const source='city:1:1';
    const start=replayCommands(base,Array(88-base.absoluteSlot).fill(advance),c);
    const {city}=start.campaign!;
    const studio=city!.rivals.boutique!;
    // 3,400 remain at slot 88. Seven work shifts before 101 leave a 600 WP gap.
    expect(studio.projects[0]).toMatchObject({sourceId:source,dueSlot:101,remainingWork:3400,feeCents:166000});
    studio.capacity=400;
    function fork(relation:number,blocked=false){
        const s=structuredClone(start),town=s.campaign!.city!;
        town.rivals.boutique!.relation=relation;
        if(blocked)town.organizations['book-house']!.relayAfter=102;
        const before=structuredClone(s);
        const r=dispatchCommand(s,advance,c);
        expect(r.error).toBeNull();
        expect(s).toEqual(before);
        expect(dispatchCommand(s,advance,c)).toEqual(r);
        const handoff=r.events.filter(e=>e.type==='StudioSubcontracted');
        const next=r.state.campaign!.city!;
        const end=replayCommands(r.state,Array(12).fill(advance),c).campaign!.city!;
        const delivery=end.market.publicOutcomes.find(t=>t.tenderId===source)!.delivery;
        return {next,handoff,end,delivery};
    }
    const yes=fork(55),no=fork(54),cooldown=fork(55,true);
    expect(yes.handoff).toHaveLength(1);
    expect(yes.next.rivals.boutique).toMatchObject({reputation:10,projects:[{
        remainingWork:2400,rescueIssued:true,feeCents:141100
    }]});
    expect(yes.next.rivals.boutique!.trustByClient).toEqual(studio.trustByClient);
    expect(yes.delivery).toBe('on-time');
    expect(yes.end.rivals.boutique!.reputation).toBe(12);
    expect(yes.end.market.scheduledOpportunities.filter(x=>x.sourceId===source)).toHaveLength(0);
    expect(Object.values(yes.end.tenders).filter(t=>t.kind==='subcontract'&&t.offer?.terms.sourceId===source)).toHaveLength(1);
    for(const wait of [no,cooldown]){
        expect(wait.handoff).toHaveLength(0);
        expect(wait.next.rivals.boutique!.projects[0]).toMatchObject({remainingWork:3000,feeCents:166000,rescueIssued:false});
        expect(wait.delivery).toBe('failed');
        expect(wait.end.rivals.boutique!.reputation).toBe(9);
    }
    expect(no.end.market.scheduledOpportunities.filter(x=>x.sourceId===source)).toMatchObject([{kind:'rescue',missingWP:600}]);
    expect(cooldown.end.market.scheduledOpportunities.filter(x=>x.sourceId===source)).toHaveLength(0);
});
