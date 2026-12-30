// The logs are public synthetic commands only. An official source save is
// always encoded by the locked source engine, never by changing a version tag.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {gzipSync,gunzipSync} from 'node:zlib';
import {readFileSync,writeFileSync} from 'node:fs';
import {loadCityCandidate} from '../../packages/oot-content/dist/index.js';
import {createInitialState,dispatchCommand,replayCommands,arenaView} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {withOriginal} from './original.mjs';
import {jobExamples} from './package-scenarios.mjs';

const read=name=>JSON.parse(readFileSync('harness/m7/'+name+'.json'));
const old=path=>read('0190/'+path),source=old('origins/commands'),{seed}=source;
const c=loadCityCandidate(),entry=source.entry.map(i=>source.dictionary[i]);
const visit={type:'campaign',action:'visit',id:'workshop'};
const start=()=>createInitialState(c,seed);
const examples=[];
const add=(name,commands,n=seed)=>examples.push({name,seed:n,commands});

function official(){
    const chapters=entry.flatMap((cmd,i)=>cmd.action==='chapter'?[entry.slice(0,i+1)]:[]);
    const second=chapters[1];
    add('chapter-2',[...second,visit]);
    add('chapter-4',[...chapters[3],visit]);
    add('graduation',[...entry,visit]);
    add('star-iron',[...entry,{type:'career',action:'graduate',origin:'star',iron:true}]);
    const duel=old('final-duel/cross-cups'),season=old('seasons/season-choices');
    for(const key of ['sun','gale','press']){
        const r=duel.matches.find(x=>x.name===key);
        add(r.cup+'-'+key,[...Array(duel.prefix.repeat).fill(duel.prefix.command),r.enter],r.seed);
    }
    for(const key of ['corner','swap','partners']){
        const r=season.rows.find(x=>x.key===key);
        add(r.cup+'-'+key,[...season.prefixes[r.prefix],r.command],r.seed);
    }
    for(const [name,commands] of jobExamples(c,seed,second))add(name,commands);
    const week=old('final-duel/week');
    add('week',week.prefix,week.seed);
    assert.equal(examples.length,15);
}

function inFlight(){
    let state=start();
    const found=new Set();
    for(const [i,cmd] of entry.entries()){
        const next=dispatchCommand(state,cmd,c);
        assert.equal(next.error,null);
        state=next.state;
        const p=state.campaign;
        const keep=(name,ok,extra=[])=>{
            if(!ok||found.has(name))return;
            found.add(name);
            add(name,[...entry.slice(0,i+1),...extra]);
        };
        keep('computer',Object.values(p.office.reservations).some(r=>r.zone==='work'));
        keep('review',state.jobs.some(j=>j.status==='review'));
        keep('two-upgrades',p.researchedVersions.length===2);
        if(!found.has('training')&&p.research>=5&&state.cash>=300){
            const train={type:'campaign',action:'train',id:'qwen',target:'reason'};
            keep('training',!dispatchCommand(state,train,c).error,[train]);
        }
        if(found.size===4)return;
    }
    throw Error('Missing in-flight states '+JSON.stringify([...found]));
}

function champions(commands){
    let s=replayCommands(start(),commands,c);
    const log=[...commands];
    const send=cmd=>{
        const result=dispatchCommand(s,cmd,c);
        assert.equal(result.error,null,JSON.stringify([cmd,result.error,s.absoluteSlot]));
        s=result.state;
        log.push(cmd);
    };
    for(const {character:id} of c.campaign.recruits)
        if(!s.actors.some(a=>a.id===id))send({type:'campaign',action:'recruit',id});
    for(const character of ['claude','qwen','glm','gemini','grok'])
        send({type:'staff',action:'academy',character,enabled:true});
    send({type:'staff',action:'appearance',enabled:true});
    const cups=['bridge','soccer','tron','tactics','boss'];
    const missing=()=>cups.filter(id=>!s.campaign.arena.prizes.includes(id));
    // Only keep a winning branch. Trials operate on detached states and never enter the save.
    for(let weekend=0;weekend<20&&missing().length;weekend++){
        const at=arenaView(s,c).info.next;
        while(s.absoluteSlot<at&&(s.pending||s.jobs.some(j=>j.status==='working'||j.status==='waiting')))
            send(s.pending?{type:'choose',index:0}:{type:'advance'});
        const skip=Array(at-s.absoluteSlot).fill({type:'advance'});
        s=replayCommands(s,skip,c);log.push(...skip);
        const a=arenaView(s,c),cup=a.cups.find(t=>missing().includes(t.id));
        if(!cup){send({type:'advance'});continue;}
        const roster=a.roster.filter(x=>!x.busy&&x.energy>=25).map(x=>x.id);
        let won=false;
        for(let i=0;i<roster.length&&!won;i++){
            const team=[...roster,...roster].slice(i,i+cup.min);
            const enter={type:'arena',action:'enter',cup:cup.id,tier:'full',team};
            const half=dispatchCommand(s,enter,c);
            if(half.error)continue;
            for(const move of cup.moves){
                const play={type:'arena',action:'play',id:half.state.campaign.arena.active.match.id,move};
                const r=dispatchCommand(half.state,play,c);
                assert.equal(r.error,null);
                if(r.state.campaign.arena.prizes.includes(cup.id)){
                    send(enter);send(play);won=true;break;
                }
            }
        }
        if(!won)send({type:'advance'});
        console.log('Remaining cups',missing());
    }
    assert.deepEqual(missing(),[]);
    add('champions-26',log);
}

official();
inFlight();
const path='harness/m7/0201/native-sources.json.gz';
const packed=[];
if(!process.argv.includes('--short')){
    const legacy=read('0200/seasons'),commands=legacy.codes.map(i=>legacy.dictionary[i]);
    assert.equal(hash(commands),old('performance/after').commandHash);
    add('seasons-20',commands);
    const extended=read('0200/extended');
    const route=extended.codes.map(i=>extended.dictionary[i]);
    assert.equal(hash(route),extended.commandHash);
    assert.deepEqual(route.slice(0,commands.length),commands);
    champions(route);
}
for(const version of ['0.19.0','0.19.1']){
    const smoke=read(version==='0.19.0'?'0190/delivery/package-smoke':'0191/delivery/package-smoke-chrome');
    await withOriginal(version,async (exportGame,row)=>{
        for(const example of examples){
            const {name,seed,commands}=example;
            const raw=await exportGame(seed,commands),doc=JSON.parse(raw);
            const expected=smoke.rows.find(r=>r.key===name)?.imported;
            if(examples.indexOf(example)<15)assert.equal(doc.stateHash,expected,name+' '+version);
            assert.equal(doc.engineVersion,version);
            packed.push([version+'/'+name,raw]);
            console.log(version,name,doc.commands.length,doc.stateHash);
        }
        // A second-generation save already carrying an earlier migration root.
        const inherited=execFileSync('git',['show',row.sourceSHA+':harness/m7/scenarios/metro/success.json'],{encoding:'utf8'});
        assert.ok(JSON.parse(inherited).baseSnapshot.v2);
        packed.push([version+'/metro-success',inherited]);
    });
}
if(!process.argv.includes('--short')){
    const readArchive=key=>JSON.parse(gunzipSync(readFileSync('harness/m7/0200/'+key+'.json.gz')));
    assert.deepEqual(packed,readArchive('native-sources'));
    const archive=readArchive('trajectories-tuned');
    await withOriginal('0.20.0',async(exportGame,row)=>{
        for(const name of ['chapter-4','wardrobe','champions-26']){
            const {seed,commands,hashes}=archive.rows.find(r=>r.name===name);
            const extra=name==='champions-26'?[
                {type:'staff',action:'accessory',character:'gpt',accessory:'acc_champion_crown'},
                {type:'staff',action:'accessory',character:'qwen',accessory:'acc_bluelight_glasses'},
                {type:'office',action:'decorTheme',era:'agi',vinylTrack:'jade_canal'}
            ]:[];
            const raw=await exportGame(seed,[...commands,...extra]),doc=JSON.parse(raw);
            assert.equal(doc.engineVersion,row.sourceEngine);
            if(!extra.length)assert.equal(doc.stateHash,hashes.at(-1));
            packed.push([row.sourceEngine+'/'+name,raw]);
            console.log(row.sourceEngine,name,doc.commands.length,doc.stateHash);
        }
        const inherited=execFileSync('git',['show',row.sourceSHA+':harness/m7/scenarios/metro/success.json'],{encoding:'utf8'});
        assert.ok(JSON.parse(inherited).baseSnapshot.v2);
        packed.push([row.sourceEngine+'/metro-success',inherited]);
    });
    if(process.argv.includes('--write'))writeFileSync(path,gzipSync(JSON.stringify(packed),{level:9}));
    else assert.deepEqual(packed,JSON.parse(gunzipSync(readFileSync(path))));
}
