// Linked ablation matrix. The 240-slot origin trials are regenerated before
// *any* branch, so every fork is tied to a real policy and a pinned end state.
// The four ordinary weekend cups and the boss are mutually exclusive. Likewise
// a scope decision cannot be submitted on a legacy or rescue commission.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {arenaView,dispatchCommand,runIsolated} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {meters} from '../../apps/sim-cli/dist/city-measures.js';
import {measuredEpisode} from '../../apps/sim-cli/dist/measured-episode.js';
import {policies} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,root,graduation,run,step,report,splits,quick,args,tally,mapGroups} from './balance-kit.mjs';
import {rotationIds,rotationSplit,qualify,business} from './rotation-origins.mjs';
import {advance,defaultChoice,finishCommand,projectResult} from './work-fork.mjs';
import {first,placement} from './arena-rank.mjs';

const rotation=args.includes('--rotation');
const entries=[],operating=[],unavailable=[];
const reference=JSON.parse(gunzipSync(readFileSync(root+'balance/origins-after.json.gz'))).rows;
const variants=['book-a','book-b','rescue-loop','rescue-retry'];
const options=['original','small','phased'];
// A retained contract in the longest trial closes at slot 294. Use the
// next common Monday, keeping each trial's real expenses until then.
const commonStart=308;
const groups=[],seats=[];
const role=(character,role='worker')=>({character,role,mode:'cloud'});
const roster=front=>({type:'staff',action:'roster',front,aides:[]});
const rest=(s,t)=>run(s,Array(t-s.absoluteSlot).fill(advance));
const optionsOf=j=>j.handover.kind==='legacy'?(j.handover.legacyQualityBaseline===c.campaign.handover.legacyQualityBaseline[0]?'book-a':'book-b'):
    'rescue-'+j.handover.hotspot;

function prepare(origin){
    const commands=[];
    const state=runIsolated(origin,c,s=>{
        assert.ok(!s.bankrupt&&commands.length<180);
        const issue=input=>{commands.push(input);return {input};};
        if(s.pending)return issue(defaultChoice(s));
        const due=s.jobs.find(x=>x.status==='review');
        if(due)return issue(finishCommand(s,due));
        assert.ok(!s.jobs.some(x=>x.status==='accepted'));
        if(s.jobs.some(x=>['working','waiting','hotspot','pre-review'].includes(x.status))||
            s.actors.some(a=>a.busyUntil>s.absoluteSlot))return issue(advance);
        const missing=s.campaign.runRosterIds.find(id=>!s.actors.some(a=>a.id===id));
        if(missing)return issue({type:'campaign',action:'recruit',id:missing});
        if(!commands.some(cmd=>cmd.type==='buy'))return issue({type:'buy',amount:5000});
        if(s.absoluteSlot<commonStart)return issue(advance);
        return null;
    });
    assert.equal(state.actors.length,16);
    assert.equal(state.absoluteSlot,commonStart);
    return {state,commands};
}
// Use the first qualifying post. Never consult eventual payoffs or search for
// a favourable opponent. The visible clarification result is shared by all arms.
function findScope(base,used){
    const commands=[];
    const state=runIsolated(base,c,s=>{
        assert.ok(s.absoluteSlot<base.absoluteSlot+40);
        const j=s.jobs.find(j=>!j.handover&&!j.cityTerms&&!used.has(j.id)&&j.status==='posted'&&
            c.commissions.find(t=>t.id===j.template).proposals?.length);
        if(j&&!j.hidden&&j.clarifyingUntil<=s.absoluteSlot)return null;
        // Multiple failed attempts may fill both meeting tables in the
        // same slot. Probe legality only, never inspect the rolled outcome.
        let input=advance;
        if(j?.hidden&&s.absoluteSlot%4<2)for(const a of s.actors){
            if(a.energy<15||a.busyUntil>s.absoluteSlot||!s.campaign.duty.front.includes(a.id))continue;
            const cmd={type:'clarify',job:j.id,character:a.id};
            const {error}=dispatchCommand(s,cmd,c);
            if(error==='NO_MEETING_SEAT'||error==='NO_WORKSTATION')continue;
            assert.equal(error,null);
            input=cmd;
            break;
        }
        commands.push(input);
        return {input};
    });
    const job=state.jobs.find(j=>!j.handover&&!j.cityTerms&&!used.has(j.id)&&j.status==='posted'&&!j.hidden&&
        j.clarifyingUntil<=state.absoluteSlot&&c.commissions.find(t=>t.id===j.template).proposals?.length);
    assert.ok(job);
    used.add(job.id);
    return {state,job,commands};
}
function findHandovers(base){
    const posts={};
    // A promotion can post a job at any hour, and the rescue origin posts
    // every six slots. Sampling only mornings misses valid variants.
    runIsolated(base,c,s=>{
        // A six-card deck reverses the A/B order at the lap boundary.
        // Three visits per kind are sufficient even across that boundary.
        assert.ok(s.absoluteSlot<=base.absoluteSlot+72);
        for(const j of s.jobs)if(j.handover&&j.status==='posted'&&j.posted===s.absoluteSlot){
            const kind=optionsOf(j);
            if(!posts[kind]){
                const state=structuredClone(s);
                posts[kind]={state,job:state.jobs.find(x=>x.id===j.id)};
            }
        }
        return Object.keys(posts).length<4?{input:advance}:null;
    });
    return posts;
}
function contract(start,j,actor,choice){
    const job=j.id;
    const book=j.handover?.kind==='legacy',rescue=j.handover?.kind==='rescue';
    // Two workers and one reviewer, as in the official matched contracts.
    // Pick anchors from the eight partners common to every origin. Only the
    // first employee is replaced at the hotspot. All four stay on duty.
    const lead=actor==='bluewhale'?'gpt':'bluewhale';
    const reviewer=actor==='claude_opus'?'claude':'claude_opus';
    const alt=actor==='gemini_neon'?'gemini':'gemini_neon';
    const team=id=>[role(id),...(j.handover?[role(lead),role(reviewer,'reviewer')]:[])];
    const front=j.handover?[actor,lead,reviewer,...(rescue?[alt]:[])]:[actor];
    const setup=[roster(front),...(!j.handover?[{type:'scope',job,option:choice}]:[]),
        {type:'accept',job},{type:'assign',job,team:team(actor),...(book?{route:choice}:{})}];
    const commands=[];
    let hotspot=null;
    const end=runIsolated(start,c,s=>{
        const x=s.jobs.find(x=>x.id===job);
        if(['breached','delivered'].includes(x.status))return null;
        assert.ok(!s.bankrupt&&commands.length<150);
        let input=setup[commands.length];
        if(!input){
            if(s.pending)input=defaultChoice(s);
            else if(x.status==='review')input=finishCommand(s,x);
            else if(x.status==='pre-review')input={type:'seal',job};
            else if(x.status==='hotspot'){
                assert.equal(hotspot,null);
                hotspot=commands.length;
                input={type:'assign',job,team:team(choice==='keep'?actor:alt)};
            }else input=advance;
        }
        commands.push(input);
        return {input};
    });
    const r=projectResult(start,end,job,commands);
    const bounty=r.bountyCents??0;
    return {choice,net:r.netWithBounty??r.net,delivered:r.delivered,quality:r.quality,elapsed:r.elapsed,
        work:r.work,bounty,hotspot,commandHash:r.commandHash};
}
function fork(post,actor,choices){
    const arms=choices.map(x=>contract(post.state,post.job,actor,x));
    if(post.job.handover?.kind==='rescue'){
        assert.equal(arms[0].hotspot,arms[1].hotspot);
        if(arms[0].hotspot===null)assert.equal(arms[0].commandHash,arms[1].commandHash);
    }
    const winners=arms.filter(a=>a.net===Math.max(...arms.map(x=>x.net)));
    return {winner:winners.length===1&&winners[0].delivered?winners[0].choice:null,arms};
}
function play(s,cup,actor){
    const team=[actor,...['bluewhale','gpt','claude'].filter(x=>x!==actor)].slice(0,cup.min);
    // Even a free season ticket requires a funded Monday. Keep the
    // original debt and use the always-free quick tier for that cup.
    const viewBefore=arenaView(s,c);
    const ticket=viewBefore.fees.find(f=>f.id==='ticket');
    const tier=ticket.blocked==='cash'?'quick':'ticket';
    if(tier==='quick')assert.ok(ticket.monday<0);
    const half=run(s,[roster(team),{type:'arena',action:'enter',tier,cup:cup.id,team}]);
    const view=arenaView(half,c),id=view.halftime.id;
    const arms=view.moves.map(({move})=>{
        const end=run(half,[{type:'arena',action:'play',move,id}]);
        const replay=end.campaign.arena.history.at(-1);
        return {move,...placement(replay)};
    });
    assert.equal(arms.length,3);
    return {team,best:first(arms),arms,...(tier==='quick'?{tier,ticketMonday:ticket.monday}:{})};
}

const selected=quick?['cash','intel','warm']:policies;
const sources=rotation?rotationIds:splits;
for(const [ix,source] of sources.entries()){
    const split=rotation?rotationSplit:source;
    const end=rotation?qualify(source):graduation(split);
    if(rotation){
        entries.push(end.record);
        if(!end.record.ending)continue;
    }
    for(const {id:origin,roster:ids} of c.campaign.origins)for(const iron of [false,true]){
        const key=[rotation?source:split,origin,iron?'iron':'normal'].join('/');
        const cmd={type:'career',action:'graduate',origin,iron};
        const start={state:step(end.state,cmd),prefix:[...end.prefix,cmd],inSlot:0};
        const startHash=hash(start.state);
        for(const policy of selected){
            const ref=groups.length,measurement=meters(c,start.state);
            const trial=measuredEpisode(c,start,240,policy,measurement);
            assert.equal(trial.error,null);
            assert.equal(hash(start.state),startHash);
            const commandHash=hash(trial.commands),endHash=hash(trial.state);
            const selectedId=ids[(ix+(iron?8:0))%ids.length];
            if(rotation){
                const score=measurement.finish(trial);
                const {delta,rest,chapter,bankrupt,fulfilled,details}=score;
                operating.push({key,policy,startHash,commandHash,endHash,delta,rest,chapter,bankrupt,fulfilled,
                    selectedId,relays:tally(details.tenders,t=>t.relay)});
                if(bankrupt||chapter<4){
                    unavailable.push({key,policy,selectedId,reason:bankrupt?'bankrupt':'chapter'});
                    continue;
                }
            }else{
                const expected=reference.find(x=>x.key===key&&x.policy===policy);
                assert.equal(commandHash,expected.commandHash);
                assert.equal(endHash,expected.endHash);
            }
            const {state:base,commands}=prepare(trial.state),baseHash=hash(base);
            const posts=findHandovers(base);
            // Gaps in negotiable listings can make two searches land on
            // the same later posting. Each ID is eligible only once.
            const used=new Set();
            const scopes=[0,8,16].map(d=>findScope(rest(base,commonStart+d),used));
            assert.equal(new Set(scopes.map(x=>x.job.id)).size,scopes.length);
            const weeks=[330,386].map(t=>rest(base,t));
            const cups=weeks.flatMap(s=>arenaView(s,c).cups.map(cup=>({s,cup})));
            assert.equal(new Set(cups.map(x=>x.cup.id)).size,5);
            const snapshot=({state:s,job:j})=>({slot:s.absoluteSlot,job:j.id,template:j.template,startHash:hash(s)});
            groups.push({key,split,origin,iron,policy,seed:base.seed,endHash,
                prep:commands,baseHash,scopes:scopes.map((x,i)=>({...snapshot(x),from:commonStart+8*i,commands:x.commands})),
                posts:Object.fromEntries(variants.map(v=>[v,snapshot(posts[v])])),
                weekends:weeks.map(s=>({slot:s.absoluteSlot,startHash:hash(s)}))});
            const crew=rotation?base.actors.filter(x=>x.id===selectedId):base.actors;
            assert.equal(crew.length,rotation?1:16);
            for(const {id:actor,version} of crew){
                assert.ok(c.versions.find(x=>x.id===version).modes.includes('cloud'));
                const terms=scopes.map(x=>fork(x,actor,options));
                const jobs=Object.fromEntries(variants.map(v=>[v,fork(posts[v],actor,
                    v.startsWith('book')?['audit','rewrite']:['keep','swap'])]));
                const arena=Object.fromEntries(cups.map(({s,cup})=>[cup.id,play(s,cup,actor)]));
                seats.push({ref,actor,version,terms,jobs,arena});
            }
            assert.equal(hash(base),baseHash);
            if(!rotation||groups.length%30===0)console.log(groups.length,key,policy,scopes.map(x=>x.job.template).join('/'),seats.length);
        }
        if(quick)break;
    }
}
const unique=(rows,f)=>new Set(rows.map(f)).size;
const count=(rows,f)=>mapGroups(rows,r=>f(r)??'noUniqueWin',xs=>xs.length);
const describe=rows=>({starts:unique(rows,r=>r.ref),actors:unique(rows,r=>r.actor),seats:rows.length,
    scopes:count(rows.flatMap(r=>r.terms),r=>r.winner),
    jobs:Object.fromEntries(variants.map(v=>[v,{...count(rows,r=>r.jobs[v].winner),
        bothDelivered:tally(rows,r=>r.jobs[v].arms.every(a=>a.delivered)),
        neitherDelivered:tally(rows,r=>r.jobs[v].arms.every(a=>!a.delivered)),
        ...(v.startsWith('rescue')?{noHotspot:tally(rows,r=>r.jobs[v].arms[0].hotspot===null)}:{})}])),
    cups:Object.fromEntries(Object.keys(rows[0].arena).map(v=>[v,count(rows,r=>r.arena[v].best)]))});
// The old variant keys describe a baseline or a hotspot. Attribute each
// observed result to the real post as well, including runs without a winner.
const byBrief=mapGroups(seats.flatMap(row=>variants.map(v=>({
    ref:row.ref,template:groups[row.ref].posts[v].template,variant:v,...row.jobs[v]
}))),x=>x.template,rows=>({
    n:rows.length,starts:unique(rows,r=>r.ref),variants:count(rows,r=>r.variant),
    wins:count(rows,r=>r.winner),both:tally(rows,r=>r.arms.every(a=>a.delivered)),
    neither:tally(rows,r=>r.arms.every(a=>!a.delivered))
}));
const summary={all:describe(seats),byBrief,slots:240,postAt:commonStart,byPolicy:mapGroups(seats,r=>groups[r.ref].policy,describe),
    byOrigin:mapGroups(seats,r=>groups[r.ref].origin,describe),
    bySplit:mapGroups(seats,r=>groups[r.ref].split,describe),
    byActor:mapGroups(seats,r=>r.actor,x=>({n:x.length,policies:unique(x,r=>groups[r.ref].policy),
        origins:unique(x,r=>groups[r.ref].origin),splits:unique(x,r=>groups[r.ref].split)})),
    branches:{scopes:seats.length*9,jobs:seats.length*8,cups:seats.length*15}};
if(!quick){
    if(rotation){
        assert.equal(entries.length,32);
        assert.equal(operating.length,tally(entries,e=>e.ending)*5*2*9);
        assert.equal(seats.length+unavailable.length,operating.length);
    }else assert.equal(seats.length,splits.length*5*2*9*16);
    assert.equal(summary.all.actors,26);
    for(const d of Object.values(summary.byPolicy))assert.equal(d.actors,26);
    for(const d of Object.values(summary.byActor))assert.equal(d.policies,9);
    for(const v of variants){
        const f=summary.all.jobs[v];
        assert.ok(v.startsWith('book')?f.audit&&f.rewrite:f.keep&&f.swap);
    }
    for(const v of options)assert.ok(summary.all.scopes[v]);
}
if(rotation){
    const {pairs,...stats}=business(operating);
    assert.deepEqual(stats.universal,[]);
    const quickByCup=Object.fromEntries(Object.keys(seats[0].arena).map(cup=>[cup,tally(seats,r=>r.arena[cup].tier==='quick')]));
    Object.assign(summary,{quickByCup,first:rotationIds[0],last:rotationIds.at(-1),requested:entries.length,
        ended:tally(entries,r=>r.ending),trials:operating.length,unavailable:unavailable.length,business:stats});
    report('rotation',summary,{entries,operating,unavailable,pairs,groups,seats});
}else report('combined',summary,{groups,seats});
console.log(JSON.stringify(summary.all));
