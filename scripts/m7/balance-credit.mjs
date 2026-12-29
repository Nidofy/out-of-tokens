import assert from 'node:assert/strict';
import {liquidCash,runIsolated} from '../../packages/oot-core/dist/index.js';
import {createWorkDecisions} from '../../packages/oot-platform/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {decisionLimit} from '../../apps/sim-cli/dist/city-work-policy.js';
import {c,lane,report,fresh,seeds,mean,tally,mapGroups,splits,args} from './balance-kit.mjs';

const rows=[],through=112;
const specs=[['cash',0,5001,512],['warm',0,5001,512],['warm',8,6001,256],['cash',12,6501,256]];
const cents=n=>Math.round(n*100);
function trial(seed,policy,idle,borrow){
    const observe=createWorkDecisions(c),decide=policyFor(policy),commands=[];
    let inSlot=0,prior=0,debt,first,loan,grace,min=Infinity,recovered,second,old=0;
    const stamps=[];
    const result=runIsolated(fresh(seed),c,s=>{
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
    return {debt,first,loan,grace,minNet:min,recovered,second,crisisStamps:stamps,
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
report('credit-'+lane,summary,rows);
