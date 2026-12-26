// Each monetary difference has exactly one observation per eligible seed.
// Additional strata are descriptive and never enter the Holm family.
import assert from 'node:assert/strict';
import {generator,resample,describe} from '../../../apps/sim-cli/dist/city-statistics.js';
import {verifyShape} from './coverage.mjs';
import {recruitment} from './recruitment.mjs';
import {c} from './shared.mjs';
const allActors=[...new Set(c.versions.map(x=>x.character))].sort();
const update=(obj,k,n=1)=>{obj[k]=(obj[k]??0)+n};
const distribution=(obj,k,x)=>{if(Number.isFinite(x))(obj[k]??=[]).push(x)};
const mapValues=(table,f)=>Object.fromEntries(Object.entries(table).sort(([a],[b])=>a<b?-1:a>b?1:0)
    .map(([key,value])=>[key,f(value,key)]));
const list=()=>({totals:{},samples:{}});
const group=(table,name)=>table[name]??=list();
const finish=x=>({totals:x.totals,distributions:mapValues(x.samples,describe)});
const range=x=>x<150?'narrow':'wide';
const assets=x=>x<0?'negative':x<800000?'under8000':'8000plus';
const weightKeys=['advance','net','incident','event','earned','outstanding','returned','breach','quota','purchased',
    'power','actorSlots','demoSlots','contribution'];

// A bankruptcy before adjudication is a financial outcome but gives no
// decision receipt. Keep observed prices/styles, and never infer a pass.
export function recordDecision(target,b,a,d){
    for(const k of ['price','style','participated']){
        if(k==='participated'&&(!b.assessed||!d.assessed))continue;
        if(b[k]!=null&&d[k]!=null){
            update(target,k+'Known');update(target,k+'Changed',Number(b[k]!==d[k]));
        }
    }
    for(const [label,y] of [['informed',b],['immediate',a],['delay',d]]){
        if(!y.assessed){update(target,label+'_unresolved');continue}
        for(const k of ['empty','won','unawarded','assessed','participated'])
            update(target,label+'_'+k,Number(!!y[k]));
    }
}

export function recorder(){
    const roles={},economy={},markets={},pairs={},chapterPairs={},strata={},costs={},noMember={};
    const availability={},informed={},choices={},examples={},roster={},failed={},coverage={},counterExamples={};
    let count=0,previous=0;
    function paired(table,k,seed,a,b){
        const obs=table[k]??=[];
        if(a==null||b==null)return;
        assert.ok(Number.isSafeInteger(a)&&Number.isSafeInteger(b));
        assert.ok(!obs.length||obs.at(-1)[0]<seed,k);
        obs.push([seed,a-b]);
    }
    function trial(t){
        if(!t.score)return;
        const {scenario,policy,score:x}=t,key=scenario+'/'+policy;
        const status=recruitment(t,allActors);
        const {tenders,roles:members,ordinary,lossPairs,ledger:l}=x.details;
        const {totals:v,samples:d}=group(economy,key);
        update(v,'sessions');
        for(const k of ['begin','finish','delta','commands','bids','wins','signs','fulfilled','failed','pending',
            'scouts','stops','crises','overtime','rest','slots'])update(v,k,x[k]);
        for(const k of ['flow','buys','paid','free','power','inventory'])update(v,'global_'+k,l[k]);
        update(v,'bankrupt',+x.bankrupt);
        update(v,'zeroBids',Number(!x.bids));
        if(x.margin===null)update(v,'noIncome');
        for(const k of ['delta','margin','rest','stops','crises','bids','contribution','overtime'])distribution(d,k,x[k]);
        distribution(d,'ordinaryPerRun',ordinary.length?ordinary.reduce((a,b)=>a+b,0)/ordinary.length:null);
        for(const elapsed of ordinary)distribution(d,'ordinarySlots',elapsed);
        for(const q of lossPairs){
            update(v,'twoLosses');
            if(q.recovery===null)update(v,'unrecovered');
            else distribution(d,'afterTwoLosses',q.recovery);
        }
        for(const [actor,values] of Object.entries(members)){
            const r=roles[key+'/'+actor]??={};
            update(r,'sessions');
            for(const [k,n] of Object.entries(values))update(r,k,n);
            update(r,'zeroWork',Number(!values.work));
            assert.ok(values.work+values.report+values.defense+values.recovery<=values.slots);
        }
        const byId=new Map(tenders.map(t=>[t.id,t]));
        for(const entry of l.entries){
            const t=byId.get(entry.id);
            const {totals:tot,samples:money}=group(costs,key+'/'+(t?.kind??'existing'));
            update(tot,'projects');
            for(const k of weightKeys){
                update(tot,k,entry[k]);update(v,'project_'+k,entry[k]);
            }
            if(entry.margin==null){update(tot,'zeroEarned');update(tot,'absoluteLoss',Math.min(0,entry.contribution))}
            distribution(money,'margin',entry.margin);
            distribution(money,'contribution',entry.contribution);
        }
        for(const t of tenders){
            if(t.kind==='public'){
                const s=group(strata,key+'/'+t.client+'/'+range(t.width)).totals;
                update(s,'opportunities');
                update(s,'bids',Number(t.price!=null));
                update(s,'assessed',+t.assessed);
                update(s,'wins',+t.win);
                if(t.assessed){
                    if(t.noBids!=null){
                        update(v,'assessments');
                        update(v,'noBids',+t.noBids);
                        update(v,'noWinner',+t.noWinner);
                    }
                    for(const id of allActors){
                        const {posting,decision,atDemo,contributing}=status(t,id);
                        const r=noMember[key+'/'+id]??={};
                        const track=name=>{
                            const band=r[name]??={};
                            update(band,'assessed');
                            update(band,'bids',Number(t.price!=null));
                            update(band,'wins',Number(t.win));
                            update(band,'produced',Number(contributing));
                        };
                        track('all');
                        track('posting/'+posting);
                        track('decision/'+decision);
                        track('demo/'+atDemo);
                        if(!contributing)track('absentFromDemo');
                    }
                }
            }
            if(t.price!=null){
                if(!t.assessed)update(v,'unresolvedBids');
                else update(v,t.win?'settledWins':'settledLosses');
            }
            if(t.scout){
                const a=t.scout;
                for(const target of [v,group(informed,key+'/'+range(t.width)).totals]){
                    update(target,'reports');
                    if(a.abstained==null)update(target,'awaitingClose');
                    for(const k of ['switched','repriced','abstained']){
                        if(a[k]==null)continue;
                        update(target,k+'Known');update(target,k,+a[k]);
                    }
                    if(a.switched||a.repriced||a.abstained)update(target,'changed');
                }
            }
            if(t.hearingSlots!=null){
                update(v,'hearings');
                update(v,'skipped',Number(!!t.skipped));
                distribution(d,'hearingSlots',t.hearingSlots);
                if(t.rounds===3)distribution(d,'completeHearingSlots',t.hearingSlots);
            }
        }
        const relays=tenders.filter(t=>t.relay&&t.posted>=x.from&&t.posted<x.to)
            .sort((a,b)=>a.posted-b.posted);
        const m=group(markets,key);
        for(const event of relays){
            assert.ok(event.relay.source&&event.relay.missing>0&&event.relay.slot<=event.posted);
            update(m.totals,'duplicateRows',Number(event.relay.duplicates>0));
            distribution(m.samples,'capacityGap',event.relay.missing);
        }
        for(let i=1;i<relays.length;i++)distribution(m.samples,'gap',relays[i].posted-relays[i-1].posted);
        for(let u=x.from;u+112<=x.to;u+=112){
            const window=relays.filter(t=>t.posted>=u&&t.posted<u+112);
            update(m.totals,'windows');
            for(const k of ['rescue','subcontract','all']){
                const n=window.filter(t=>k==='all'||t.kind===k).length;
                distribution(m.samples,k,n);
                update(m.totals,'zero_'+k,Number(n===0));
            }
            distribution(m.samples,'kinds',new Set(window.map(t=>t.kind)).size);
            distribution(m.samples,'sources',new Set(window.map(t=>t.relay.source)).size);
        }
        update(m.totals,'partialSlots',(x.to-x.from)%112);
        update(m.totals,'partialEvents',relays.filter(t=>t.posted>=x.to-(x.to-x.from)%112).length);
    }
    function strategy(pack,scenario){
        const rows=pack.trials.filter(x=>x.scenario===scenario);
        const cash=rows.find(x=>x.policy==='cash')?.score;
        if(!cash)return;
        const first=cash.details.tenders.find(x=>x.kind==='public');
        const byPolicy=Object.fromEntries(rows.map(x=>[x.policy,x.score]));
        const names=Object.keys(byPolicy).sort();
        for(const [i,a] of names.entries())for(const b of names.slice(i+1)){
            const left=byPolicy[a],right=byPolicy[b];
            if(!left||!right)continue;
            const id=scenario+'/'+a+'-'+b;
            for(const band of ['cash/'+assets(cash.begin),'client/'+(first?.client??'unknown'),
                'width/'+(first?range(first.width):'unknown')]){
                paired(chapterPairs,id+'/'+band,pack.seed,left.delta,right.delta);
            }
            const ea=left.details.ordinary,eb=right.details.ordinary;
            if(ea.length&&eb.length){
                const r=group(coverage,id);
                const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
                distribution(r.samples,'meanJobSlots',mean(ea)-mean(eb));
            }
        }
    }
    const eligible=t=>!!(t?.legal&&t.assessed&&t.participated);
    const exhibit=t=>({id:t.plan.team[0].character,style:t.style,price:t.price,cost:t.cost,
        units:t.units,slots:t.actorSlots,quality:t.quality,won:t.won,score:t.score});
    function substitutions(seed,kind,x){
        if(!x)return;
        const rows=x.roster.filter(eligible);
        for(const a of rows){
            const id=a.plan.team[0].character,r=roster[kind+'/'+id]??={};
            update(r,'legal');
            if(a.won)update(r,'won');
            for(const b of rows){
                if(a===b||a.speaker!==b.speaker)continue;
                update(r,'comparisons');
                const higher=a.score>b.score,cheaper=a.cost<b.cost;
                update(r,'higher',+higher);update(r,'cheaper',+cheaper);
                update(r,'winFlip',Number(a.won&&!b.won));
                const evidence={seed,kind,tender:x.id,slot:x.location.slot,client:x.client,template:x.template,
                    speaker:a.speaker,actor:exhibit(a),replacement:exhibit(b)};
                const gap=(Number(a.won)-Number(b.won))*10000+(a.score-b.score)*100;
                // A price or time advantage is an explicit trade-off. It is not called a win.
                const signals={outcome:gap,fees:b.cost-a.cost,speed:b.actorSlots-a.actorSlots,
                    quality:a.quality-b.quality,consumption:b.units-a.units};
                const example=examples[id]??={};
                for(const [key,n]of Object.entries(signals)){
                    if(!n)continue;
                    const name=key+(n>0?'Better':'Worse');
                    if(!example[name]||Math.abs(n)>Math.abs(example[name].difference))
                        example[name]={difference:n,...evidence};
                }
            }
        }
    }
    function single(seed,x){
        const ref=x?.trials.reference;
        for(const name of ['style','price','answer','team']){
            const other=x?.trials[name],r=choices[name]??={};
            update(r,'requested');
            if(!x){update(r,'noOpportunity');continue}
            if(!eligible(ref)||!eligible(other)||ref.speaker!==other.speaker){
                update(r,'invalid');
                for(const y of [ref,other])if(!eligible(y))
                    update(failed,name+'/'+(y.reason??'noOutcome'));
                continue;
            }
            update(r,'n');
            update(r,'flipped',Number(ref.won!==other.won));
            update(r,'worse',Number(ref.won&&!other.won));
            update(r,'lower',Number(ref.score>other.score));
            update(r,'tied',Number(ref.score===other.score));
            update(r,'unawarded',Number(ref.unawarded||other.unawarded));
            const sign=ref.won!==other.won?(ref.won?'worse':'better'):null;
            if(sign)counterExamples[name+'/'+sign]??={
                seed,tender:x.id,slot:x.location.slot,speaker:ref.speaker,
                base:exhibit(ref),other:exhibit(other),team:other.plan.team,option:other.plan.optionId};
        }
    }
    function compare(pack,record){
        assert.equal(pack.seed,record.seed);
        assert.ok(pack.seed>previous);
        verifyShape(pack,record,count<48);
        for(const [key,outcome] of Object.entries(record.coverage))update(availability,key+'/'+outcome);
        previous=pack.seed;count++;
        const {seed,controls,refs,forks,swaps}=record;
        for(const t of pack.trials)trial(t);
        for(const name of ['chapter2','chapter3','chapter4'])strategy(pack,name);
        for(const [k,x] of Object.entries(controls??{})){
            const id=k==='noIntel'?'intel':k==='noTrust'?'trust':'blind';
            paired(pairs,'ablation/'+k,seed,refs[id],x.delta);
        }
        for(const [band,x] of Object.entries(forks)){
            if(!x)continue;
            const [immediate,informedArm,delay]=x.arms;
            const target=group(informed,'controlled/'+band).totals;
            update(target,'n');update(target,'skipped',+informedArm.skipped);
            for(const [i,horizon] of ['close','28','end'].entries()){
                const b=informedArm.boundaries[i],a=immediate.boundaries[i],d=delay.boundaries[i];
                assert.equal(b.until,d.until);assert.equal(a.until,d.until);
                paired(pairs,band+'/'+horizon+'/vsImmediate',seed,b.delta,a.delta);
                paired(pairs,band+'/'+horizon+'/vsDelay',seed,b.delta,d.delta);
                if(b.delta<a.delta||b.delta>a.delta){
                    const id=band+'/'+horizon+(b.delta>a.delta?'/informed':'/immediate');
                    counterExamples[id]??={seed,tender:x.id,slot:x.location.slot,client:x.client,
                        range:x.range,focus:x.focus,immediate:a,informed:b,delay:d};
                }
                if(i===0)recordDecision(target,b,a,d);
            }
        }
        single(seed,swaps.primary);
        for(const kind of ['local','flexible'])substitutions(seed,kind,swaps[kind]);
    }
    function summary(){
        const boot=generator(6121503);
        const pairedResult=rows=>{
            const values=rows.map(x=>x[1]),{low,high}=resample(values,boot,()=>0,{bootstrap:10000,permutations:0});
            return {...describe(values),low,high,positive:values.filter(x=>x>0).length,
                negative:values.filter(x=>x<0).length,missing:count-values.length};
        };
        return {n:count,controls:mapValues(pairs,pairedResult),stratified:mapValues(chapterPairs,pairedResult),
            availability,choices,failed,roster,examples,counterExamples,informed:mapValues(informed,finish),
            economy:mapValues(economy,finish),markets:mapValues(markets,finish),roles,costs:mapValues(costs,finish),
            byClient:mapValues(strata,finish),noMember,ordinary:mapValues(coverage,finish)};
    }
    return {compare,summary};
}
