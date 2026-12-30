// Frozen-rule validation. Independent graduation attempts, then a balanced
// rotation through the roster published for each origin, including iron mode.
import assert from 'node:assert/strict';
import {quick,seeds,by,mean,tally,mapGroups} from './balance-kit.mjs';

export const rotationSplit=quick?'train':'validation';
export const rotationIds=seeds(rotationSplit,quick?6801:3101,32);
export {qualify} from './balance-kit.mjs';

export function business(rows){
    const describe=v=>({n:v.length,bankrupt:tally(v,x=>x.bankrupt),chapter4:tally(v,x=>x.chapter===4),
        meanDeltaCents:mean(v,x=>x.delta),meanRest:mean(v,x=>x.rest),meanFulfilled:mean(v,x=>x.fulfilled),
        meanRelays:mean(v,x=>x.relays)});
    const scenarios=Object.values(by(rows,x=>x.key));
    const byPolicy=mapGroups(rows,x=>x.policy,describe);
    const policies=Object.keys(byPolicy);
    const pairs=[];
    for(const left of policies)for(const right of policies){
        if(left===right)continue;
        let higher=0,lower=0,ties=0,loss;
        for(const group of scenarios){
            const a=group.find(x=>x.policy===left),b=group.find(x=>x.policy===right);
            assert.equal(a.startHash,b.startHash);
            const delta=a.delta-b.delta;
            if(delta>0)higher++;
            else if(delta<0)lower++;
            else ties++;
            if(!loss&&(delta<0||a.rest<b.rest||a.chapter<b.chapter||a.bankrupt&&!b.bankrupt))
                loss={key:a.key,delta,rest:a.rest-b.rest,chapter:a.chapter-b.chapter,
                    survival:Number(b.bankrupt)-Number(a.bankrupt)};
        }
        pairs.push({left,right,higher,lower,ties,loss:loss??null});
    }
    return {scenarios:scenarios.length,byPolicy,pairs,
        neverLowerCash:policies.filter(p=>!pairs.some(x=>x.left===p&&x.lower>0)),
        universal:policies.filter(p=>!pairs.some(x=>x.left===p&&x.loss))};
}
