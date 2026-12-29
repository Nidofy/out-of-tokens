import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {liquidCash,runIsolated} from '../../packages/oot-core/dist/index.js';
import {createWorkDecisions} from '../../packages/oot-platform/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {decisionLimit} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,lane,root,quick,validate,report,fresh,seeds,mean,tally,mapGroups,splits,args} from './balance-kit.mjs';

const follow=args.includes('--follow');
const rows=[],through=follow?240:112;
// Independent stress replication after freezing the loan rule at 7b55e541.
const panel=args.includes('--panel');
const specs=panel?[['cash',12,8401,1024],['warm',8,8401,1024]]:[['cash',0,5001,512],['warm',0,5001,512],['warm',8,6001,256],['cash',12,6501,256]];
const cents=n=>Math.round(n*100);
function trial(seed,policy,idle,borrow,repay=false){
    let boundary,paidAt=null;
    const observe=createWorkDecisions(c),decide=policyFor(policy),commands=[];
    let inSlot=0,prior=0,debt,first,loan,grace,min=Infinity,recovered,second,old=0;
    const stamps=[];
    const result=runIsolated(fresh(seed),c,s=>{
        if(follow&&!boundary&&(s.absoluteSlot>=112||s.bankrupt))
            boundary={commandHash:hash(commands),endHash:hash(s)};
        if(s.absoluteSlot>=through||s.bankrupt)return null;
        assert.ok(inSlot<decisionLimit);
        const board=observe(s,commands.length),v=board.view;
        let cmd;
        if(s.debtPaid&&!debt)debt={at:s.absoluteSlot,net:cents(v.liquidCash)};
        if(!first&&!v.pending&&v.campaign.chapter<2&&v.liquidCash<0){
            first={at:v.absoluteSlot,shortfall:cents(-v.liquidCash),prefix:hash(commands),stateHash:hash(s)};
            if(borrow){
                // One ordinary bridge loan, rounded up to the observed cash hole.
                loan=Math.min(c.balance.loanLimit,Math.ceil(-v.liquidCash));
                cmd={type:'loan',amount:loan};
            }
        }
        if(repay&&loan&&paidAt===null&&!v.pending&&v.liquidCash>=0){
            paidAt=v.absoluteSlot;
            cmd={type:'repay',amount:loan};
        }
        cmd??=v.absoluteSlot<idle&&!v.pending?{type:'advance'}:decide(board);
        commands.push(cmd);
        prior=v.absoluteSlot;
        return {input:cmd};
    },({state:s})=>{
        const net=cents(liquidCash(s));
        min=Math.min(min,net);
        if(s.crises.length>old)stamps.push(s.absoluteSlot);
        old=s.crises.length;
        if(s.crises.length===2)second??=s.absoluteSlot;
        if(loan&&!grace){
            assert.equal(net,-first.shortfall,'loan principal must remain a liability');
            grace=s.loanGraceUntil-s.absoluteSlot;
        }
        if(first&&net>=0)recovered??=s.absoluteSlot;
        inSlot=s.absoluteSlot===prior?inSlot+1:0;
    });
    return {...(follow?{boundary,paidAt,principal:result.loan}:{}),debt,first,loan,grace,minNet:min,recovered,second,crisisStamps:stamps,
        bankrupt:result.bankrupt,to:result.absoluteSlot,net:cents(liquidCash(result)),chapter:result.campaign.chapter,
        interestCents:-cents(result.ledger.reduce((v,x)=>x.reason==='loan-interest'?v+x.amount:v,0)),
        commands:commands.length,commandHash:hash(commands),endHash:hash(result)};
}
function describe(group){
    const paired=group.filter(r=>r.withLoan);
    return {n:group.length,crisis:tally(group,r=>r.base.crisisStamps.length),borrowable:paired.length,
        second:tally(group,r=>r.base.second),bankrupt:tally(group,r=>r.base.bankrupt),chapter2:tally(group,r=>r.base.chapter>=2),
        pairedBankrupt:tally(paired,r=>r.base.bankrupt),loanBankrupt:tally(paired,r=>r.withLoan.bankrupt),
        rescued:tally(paired,r=>r.base.bankrupt&&!r.withLoan.bankrupt),harmed:tally(paired,r=>!r.base.bankrupt&&r.withLoan.bankrupt),
        secondAvoided:tally(paired,r=>r.base.second&&!r.withLoan.second),recovered:tally(paired,r=>r.base.recovered),
        loanRecovered:tally(paired,r=>r.withLoan.recovered),lowerNet:tally(paired,r=>r.withLoan.net<r.base.net),
        meanInterestCents:mean(paired,r=>r.withLoan.interestCents)};
}
// Extend exactly the eligible arms of the frozen 112-slot stress panel.
// Neither endpoint nor eligibility can be chosen after observing a rescue.
function followPanel(){
    const original=JSON.parse(gunzipSync(readFileSync(root+'balance/credit-panel-after.json.gz')));
    const eligible=original.filter(r=>r.withLoan&&splits.includes(r.split));
    const compare=(group,field)=>{
        const both=group.filter(x=>!x.base.bankrupt&&!x[field].bankrupt);
        return {bankrupt:tally(group,x=>x[field].bankrupt),rescued:tally(group,x=>x.base.bankrupt&&!x[field].bankrupt),
            harmed:tally(group,x=>!x.base.bankrupt&&x[field].bankrupt),bothAlive:both.length,
            lowerNet:tally(both,x=>x[field].net<x.base.net),higherNet:tally(both,x=>x[field].net>x.base.net),
            meanInterestCents:mean(group,x=>x[field].interestCents),repaid:tally(group,x=>x[field].paidAt!==null)};
    };
    const summary=group=>({n:group.length,bankrupt:tally(group,x=>x.base.bankrupt),
        held:compare(group,'held'),repaid:compare(group,'repaid')});
    for(const row of quick?eligible.slice(0,8):eligible){
        const {seed,policy,idle,split,group}=row;
        validate(seed,split);
        const base=trial(seed,policy,idle,false),held=trial(seed,policy,idle,true),repaid=trial(seed,policy,idle,true,true);
        for(const [arm,prior] of [[base,row.base],[held,row.withLoan]]){
            assert.equal(arm.boundary.commandHash,prior.commandHash);
            assert.equal(arm.boundary.endHash,prior.endHash);
        }
        assert.deepEqual(repaid.first,base.first);
        assert.equal(repaid.loan,held.loan);
        assert.equal(held.principal,held.loan);
        if(repaid.paidAt!==null)assert.ok(repaid.paidAt>=repaid.recovered&&repaid.recovered!==undefined);
        assert.equal(repaid.principal,repaid.paidAt===null?repaid.loan:0);
        rows.push({seed,split,policy,idle,group,base,held,repaid});
        if(rows.length%100===0)console.log('follow',rows.length,eligible.length);
    }
    const all=summary(rows);
    report('credit-follow',{through,all,bySplit:mapGroups(rows,x=>x.split,summary),
        groups:mapGroups(rows,x=>x.split+'/'+x.group,summary)},rows);
    console.log(JSON.stringify(all));
}
if(follow)followPanel();
else {
    for(const split of splits)for(const [policy,idle,offset,count] of specs){
        const group=policy+'-idle-'+idle;
        for(const seed of seeds(split,offset,args.includes('--pilot')?64:count)){
            const base=trial(seed,policy,idle,false);
            const withLoan=base.first?trial(seed,policy,idle,true):null;
            if(withLoan)assert.deepEqual(withLoan.first,base.first);
            rows.push({split,seed,policy,idle,group,base,withLoan});
        }
        console.log(split,group,JSON.stringify(describe(rows.filter(x=>x.group===group&&x.split===split))));
    }
    const summary={through,all:describe(rows),natural:describe(rows.filter(x=>!x.idle)),stress:describe(rows.filter(x=>x.idle)),
        groups:mapGroups(rows,x=>x.split+'/'+x.group,describe)};
    report((panel?'credit-panel-':'credit-')+lane,summary,rows);
}
