import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {startAt,decide,last,entry} from './cross-cups.mjs';
import {c,opening,out,store} from './lab.mjs';
import {arenaView,dispatchCommand,getViewModel} from '../../packages/oot-core/dist/index.js';
import {hash,hashRules,restore} from '../../packages/oot-persistence/dist/index.js';
const regular=['bluewhale','qwen','llama'];
export const stories=[
    {key:'corner',cup:'tron',seed:730071,team:['bluewhale'],move:'edge'},
    {key:'cut',cup:'tron',seed:730072,team:['bluewhale'],move:'cut'},
    {key:'sprint',cup:'tron',seed:730072,team:['mistral'],move:'dash'},
    {key:'diagonal',cup:'tron',seed:730074,team:['bluewhale'],move:'cut'},
    {key:'knockout',cup:'tron',seed:730072,team:['mistral'],move:'dash',format:'duel'},
    {key:'swap',cup:'tactics',seed:730072,team:regular.slice(0,2),move:'switch'},
    {key:'hold',cup:'tactics',seed:730071,team:regular.slice(0,2),move:'fort'},
    {key:'bait',cup:'tactics',seed:730078,team:regular.slice(0,2),move:'bait'},
    {key:'machine',cup:'boss',seed:730071,team:regular,move:'ward'},
    {key:'moon',cup:'boss',seed:730072,team:regular,move:'greed'},
    {key:'partners',cup:'boss',seed:730072,team:['qwen','kimi','gpt'],move:'combo'}
];
export const enterFor=story=>({...entry(story.cup,story.cup==='boss'?'ticket':'quick'),team:story.team,
    ...(story.cup==='tron'?{format:story.format??'four'}:{})});
export const create=story=>story.cup==='boss'?opening(story.seed,106):startAt(story);
export const find=key=>stories.find(row=>row.key===key);
function verify(story,prefixes){
    const g=create(story),before=g.state;
    const prefix=story.seed+'-'+before.absoluteSlot;
    if(prefixes[prefix])assert.deepEqual(prefixes[prefix],g.log);
    else prefixes[prefix]=g.log.slice();
    const command=enterFor(story);
    const h=g.send(command);
    const raw=g.snapshot();
    const v=getViewModel(h,c).arena;
    assert(!/"(secret|formation|swapped|guest)"/.test(JSON.stringify(v)));
    const outcomes=v.moves.map(({move})=>{
        const play=decide(g,move);
        const result=dispatchCommand(h,play,c);
        assert.equal(result.error,null);
        const state=result.state;
        const report=last({state});
        assert.equal(state.absoluteSlot,before.absoluteSlot);
        assert.equal(state.campaign.arena.rng,h.campaign.arena.rng);
        assert.deepEqual(state.rng,before.rng);
        assert.deepEqual(state.ledger,h.ledger);
        assert.deepEqual(state.resources,h.resources);
        const loaded=restore(c,raw).state;
        assert.deepEqual(dispatchCommand(loaded,play,c).state,state);
        return {play,report,stateHash:hash(state),stars:state.campaign.arena.stars};
    });
    const best=outcomes.find(x=>x.play.move===story.move).report;
    if(story.cup==='tron'){
        const score=r=>r.end.home-r.end.away;
        assert(best.won);
        assert(outcomes.every(x=>x.report===best||score(x.report)<score(best)));
        assert.equal(best.end.bonus,12);
        assert.equal(best.end.diagonal,story.key==='diagonal');
    }else if(story.cup==='tactics'){
        assert(best.won);
        assert.equal(outcomes.filter(x=>x.report.won).length,1);
    }else{
        const [ward,combo,greed]=outcomes.map(x=>x.report.end);
        assert(ward.first&&!ward.second&&!ward.wipe&&!ward.friendly&&ward.rate===82);
        assert(outcomes.every(x=>x.report.end.guest===ward.guest));
        if(story.key==='machine')assert(greed.wipe&&greed.first&&greed.grant);
        if(story.key==='moon')assert(greed.second&&!combo.second);
        if(story.key==='partners')assert(combo.second&&v.halftime.board.chain==='duo');
    }
    console.log(story.key,story.seed,outcomes.map(x=>x.report.end.move+' '+x.report.end.home+'/'+x.report.end.away));
    return {...story,prefix,command,board:v.halftime.board,stats:v.halftime.team,options:v.moves,
        halftime:hash(h),cursor:h.campaign.arena.rng,outcomes};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
    const prefixes={};
    const rows=stories.map(s=>verify(s,prefixes));
    assert.deepEqual(rows.find(x=>x.key==='swap').board,rows.find(x=>x.key==='bait').board);
    store(out+'/season-choices.json',{rules:hashRules(c),content:hash(c),prefixes,rows});
}
