import {game,opening,c,out,store} from './lab.mjs';
import {liquidCash,arenaView,getViewModel,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {restore,hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

export const pairs=[
    {name:'sun',seed:730074,cup:'bridge',best:'strip'},
    {name:'gale',seed:730071,cup:'bridge',best:'guard'},
    {name:'breeze',seed:730072,cup:'bridge',best:'cable'},
    {name:'press',seed:730073,cup:'soccer',best:'wing'},
    {name:'block',seed:730108,cup:'soccer',best:'wall'}
];
export const advance={type:'advance'};
export const selected=name=>pairs.find(row=>row.name===name);
export const startAt=({seed})=>game(seed,Array(50).fill(advance));
export const entry=(cup,tier='quick')=>({type:'arena',action:'enter',cup,tier,
    team:cup==='bridge'?['bluewhale','qwen']:['mistral','llama']});
export const decide=(g,move)=>({type:'arena',action:'play',id:g.state.campaign.arena.active.match.id,move});
export const last=g=>g.state.campaign.arena.history.at(-1);
export const paid=()=>opening(730071,54);
export const stateOf=g=>({slot:g.state.absoluteSlot,cash:g.state.cash,liquidCash:liquidCash(g.state),quota:g.state.quota,purchased:g.state.purchased,
    tokens:g.state.tokensUsed,rng:g.state.rng,arenaCursor:g.state.campaign.arena?.rng??null,entries:g.state.campaign.arena?.entries??0,
    energy:g.state.actors.map(a=>[a.id,a.energy]),hash:hash(g.state)});
function cross(row){
    const g=startAt(row),before=stateOf(g),v=arenaView(g.state,c);
    const enter=entry(row.cup);
    const joined=g.send(enter);
    const half=stateOf(g),snap=g.snapshot(),view=arenaView(joined,c);
    const match=view.halftime;
    assert.equal(JSON.parse(snap).stateHash,half.hash);
    assert.equal(match.board.cup,row.cup);
    assert.equal(match.board.weather??match.board.shape,row.name);
    assert.equal(half.slot,50);
    assert.equal(half.entries,1);assert.deepEqual(before.rng,half.rng);
    assert(!JSON.stringify(getViewModel(joined,c).arena).includes('"secret"'));
    const results=view.moves.map(({move})=>{
        const cmd=decide(g,move),direct=game(row.seed,[...g.log,cmd]);
        const detail=last(direct);
        const b=restore(c,snap).state,again=dispatchCommand(b,cmd,c);
        assert.equal(again.error,null);assert.equal(hash(again.state),hash(direct.state));
        const result=stateOf(direct);
        assert.equal(result.entries,1);assert.equal(result.arenaCursor,half.arenaCursor);
        assert.deepEqual(result.rng,before.rng);
        assert.equal(result.slot,before.slot);
        assert.equal(hash(restore(c,direct.snapshot()).state),result.hash);
        const {match,...report}=detail;
        return {cmd,report,result,margin:report.end.home-report.end.away};
    });
    const sorted=results.slice().sort((a,b)=>b.margin-a.margin);
    assert(sorted[0].margin>sorted[1].margin&&sorted[0].report.won);
    assert.equal(sorted[0].cmd.move,row.best);
    assert(results.some(x=>!x.report.won&&!x.report.draw));
    assert.equal(hash(g.state),half.hash);
    console.log(row.name,row.best,results.map(r=>r.cmd.move+' '+r.report.end.home+' / '+r.report.end.away));
    return {...row,enter,match,info:v.info,before,half,results};
}
function highPower(){
    const g=paid(),before=stateOf(g);
    const v=arenaView(g.state,c);
    g.send(entry('bridge','full'));
    const half=stateOf(g),snapshot=g.snapshot(),charge=arenaView(g.state,c).halftime.bill;
    assert.equal(half.tokens-before.tokens,180);assert.equal(before.cash-half.cash,150);
    const op=decide(g,'guard');
    const after=g.send(op);
    for(let i=0;i<2;i++){
        const s=restore(c,snapshot).state;
        assert.equal(hash(s),half.hash);
        const again=dispatchCommand(s,op,c);
        assert.deepEqual(again.state,after);
    }
    const finished=stateOf(g);
    g.send(advance);g.send(advance);
    const monday=stateOf(g);
    assert.equal(monday.liquidCash,charge.monday);
    assert.equal(monday.cash,Math.round((charge.monday+v.cash.advances+v.cash.principal)*100)/100);
    assert.equal(monday.slot,56);assert(g.state.debtPaid);
    assert.equal(g.state.resources.filter(x=>x.job==='arena:bridge').length,1);
    assert.equal(g.state.ledger.filter(x=>x.reason==='arena:bridge').length,1);
    return {before,forecast:v.cash,charge,half,finished,monday,ledger:g.state.ledger.slice(-3),seed:g.state.seed,commands:g.log};
}
function generate(){
    const matches=pairs.map(cross);
    const uniform=(row,condition)=>{
        const o=structuredClone(row.match);delete o.id;
        if(condition==='bridge'){
            delete o.board.weather;delete o.board.required;
        }else delete o.board;
        return o;
    };
    for(const row of matches){
        const ref=matches.find(x=>x.cup===row.cup);
        assert.deepEqual(uniform(ref,row.cup),uniform(row,row.cup));
        assert.equal(ref.info[row.cup==='bridge'?'shape':'weather'],row.info[row.cup==='bridge'?'shape':'weather']);
    }
    const fees=highPower();
    const result={rules:hashRules(c),content:hash(c),prefix:{repeat:50,command:advance},matches,fees};
    store(out+'/cross-cups.json',result);
    console.log('Sunday',fees.before.cash,fees.charge.monday,fees.monday.cash,fees.monday.liquidCash);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)generate();
