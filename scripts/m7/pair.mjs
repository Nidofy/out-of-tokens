// Run from the old-12 checkpoint in the 0.18.5 review packet, before the staffing expansion.
// Every command after chapter entry is clicked in the release UI. Every save is replayed by Node.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {browserLab,tab,screenshot,slots,row,assertLayout,c,store,out,chapter,json,manifest,sha} from './lab.mjs';
import {hash,hashRules,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {getViewModel,createInitialState,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {withExpansion} from '../../packages/oot-content/dist/browser.js';
import {loadLivingCityContent} from '../../packages/oot-content/dist/index.js';

const seed=710011,job='handover:0',names=['DeepSeek','Qwen','Kimi'];
const team=['bluewhale','qwen','kimi'].map((character,i)=>({character,mode:'local',role:i===2?'reviewer':'worker'}));
const prefix=chapter(seed,2).log;
const characters=[...new Set(c.versions.map(v=>v.character))];
assert.equal(characters.length,12,'use the 12-person prototype checkpoint');
const bundle=manifest.assets.filter(f=>f.startsWith('assets/content-')&&f.endsWith('.js'));
const field=/\bfridayWorkSlots:3\b/g;
const chunks=bundle.map(file=>({file,text:readFileSync('apps/web/dist/'+file,'utf8')})).filter(x=>x.text.match(field));
assert.equal(chunks.length,1);
const [source]=chunks;
assert.equal(source.text.match(field).length,1);
const wide=source.text.replace(field,'fridayWorkSlots:4');
assert.equal(wide.length,source.text.length);
const input=name=>json('content/campaign/m7-'+name+'.json');
const variant=withExpansion(loadLivingCityContent(),input('activation'),input('studio'),{...input('handover'),fridayWorkSlots:4});
const control=structuredClone(c);
control.campaign.handover.fridayWorkSlots=4;
assert.deepEqual(variant,control);
const rows=[];
const normalized=s=>{
    const copy=structuredClone(s),j=copy.jobs.find(j=>j.id===job);
    delete j.deadline;delete j.handover.workSlots;return hash(copy);
};
const round=n=>Math.round(n*100)/100;
const report={seed,characters,job,team,prefix:prefix.length,cache:manifest.cacheKey,
    changed:{file:source.file,delta:'fridayWorkSlots 3 → 4',control:sha(source.text),wide:sha(wide)},
    rows,subjective:'unmeasured'};
async function play(lab,content,route){
    const longer=content===variant,label=(longer?'wide':'tight')+'-'+route;
    const commands=[],checks=[];
    let state=createInitialState(content,seed);
    const go=cmd=>{
        const result=dispatchCommand(state,cmd,content);
        assert.equal(result.error,null,JSON.stringify([cmd,result.error]));
        commands.push(cmd);state=result.state;
    };
    const current=()=>state.jobs.find(j=>j.id===job);
    prefix.forEach(go);
    assert.equal(state.absoluteSlot,73);
    const snapshot=save(content,seed,commands,state);
    assert.equal(hash(restore(content,snapshot).state),hash(state));
    const start=normalized(state);
    const v=await tab(lab,{sw:false,go:false,rows:[row('auto',snapshot)]}),{page}=v;
    const shot=async key=>{
        await page.evaluate(()=>document.fonts.ready);
        await assertLayout(page);
        await screenshot(page,key);
    };
    let replacements=0;
    if(longer)await page.route(lab.host.url+source.file,async request=>{
        replacements++;await request.fulfill({body:wide,contentType:'text/javascript'});
    });
    async function check(){
        let raw;
        for(let i=0;i<100;i++){
            raw=(await slots(page)).auto.text;
            if(JSON.parse(raw).commands.length>=commands.length)break;
            await page.waitForTimeout(50);
        }
        const data=JSON.parse(raw);
        assert.deepEqual(data.commands.slice(prefix.length),commands.slice(prefix.length));
        const saved=restore(content,raw);
        assert.equal(hash(saved.state),hash(state));
        assert.equal(hash(saved.state),data.stateHash);
        checks.push({after:commands.length,slot:state.absoluteSlot,gate:current().status,qualityCursor:state.rng.quality,
            stateHash:data.stateHash,normalizedHash:normalized(state)});
    }
    const byName=name=>page.getByRole('button',{name,exact:true});
    async function action(button,cmd){go(cmd);await button.click();await check();}
    const ready=async()=>page.locator('.advance-period:enabled').waitFor();
    async function open(offer=false){
        await page.keyboard.press('2');
        await page.locator('.commission-tabs button').nth(offer?1:0).click();
        await page.locator('[data-job="'+job+'"]').click();
        await page.locator('.handover-note:visible').first().waitFor();
    }
    async function work(){
        while(['pre-review','working'].includes(current().status)){
            assert(!state.pending&&state.absoluteSlot<84);
            const advance=page.locator('.stage-hub-advance:visible,.advance-period:visible').first();
            await action(advance,{type:'advance'});
            assert(!state.pending);
            if(current().status==='pre-review'&&!current().handover.pendingDeepScan)break;
        }
    }
    try{
        await v.start();await ready();await open(true);
        await action(byName('接取委托'),{type:'accept',job});
        await page.locator('.work-deployment').getByRole('button',{name:route==='audit'?/审计深扫/:/干净重写/}).click();
        for(const [i,member] of team.entries())for(const [field,val] of [['岗位',member.role],['模式',member.mode]])
            await page.locator('.assignment-team').getByLabel(names[i]+' '+field,{exact:true}).selectOption(val);
        await action(byName('确认派遣'),{type:'assign',job,team,route});
        const contract=structuredClone(current());
        await work();
        if(route==='audit'){
            assert.equal(current().status,'pre-review');
            await open();
            await page.locator('.audit-select select').selectOption('bluewhale-local');
            await page.locator('.audit-grid').first().scrollIntoViewIfNeeded();
            if(!longer)await shot('deep-scan');
            const cursor=state.rng.quality;
            await action(byName('预约深扫'),{type:'deep-scan',job,character:'bluewhale',mode:'local'});
            assert.equal(state.rng.quality,cursor);
            await page.reload();await v.ready();await ready();await check();
            await work();
        }
        assert.equal(current().status,'review');
        await open();
        const vm=getViewModel(state,content).jobs.find(j=>j.id===job);
        const due=current().deadline,b=vm.settlement,h=vm.handover;
        const net=round(b.gross+h.bounty-h.cost.electricity);
        const card=page.locator('.handover-receipt');
        assert((await card.innerText()).includes('¥'+net.toFixed(2)));
        await card.scrollIntoViewIfNeeded();
        await shot(label);
        const normalizedReview=normalized(state);
        await action(byName('验收结算'),{type:'deliver',job});
        assert.equal(current().status,'delivered');
        const ledger=state.ledger.filter(r=>r.reason.includes(':'+job));
        assert.equal(round(ledger.reduce((sum,r)=>sum+r.amount,0)-h.cost.electricity),net);
        assert.equal(state.campaign.incidents.filter(i=>i.job===job&&i.severity==='high-severity').length,0);
        assert.equal(v.errors.length,0,JSON.stringify(v.errors));
        assert.equal(longer,replacements>0);
        rows.push({label,route,workSlots:contract.handover.workSlots,due,finish:state.absoluteSlot,grace:contract.duration/2,
            inheritedWP:contract.progress,initialWeight:contract.weighted,quality:vm.quality,
            settlement:b,bounty:h.bounty,power:h.cost.electricity,net,ledger,cursor:state.rng.quality,
            start,normalizedReview,contentHash:hash(content),rulesHash:hashRules(content),stateHash:hash(state),
            commands:commands.slice(prefix.length),checks,errors:v.errors,warnings:v.warnings,overrides:replacements});
        console.log(label,due,b.gross,h.bounty,h.cost.electricity,net);
    }catch(e){
        await screenshot(page,'failure-'+label+'-'+state.absoluteSlot);
        console.error(label,state.absoluteSlot,v.errors);
        throw e;
    }finally{await v.close();}
}
await browserLab(async lab=>{
    report.browser=lab.version;
    for(const ctx of [c,variant])for(const route of ['audit','rewrite'])await play(lab,ctx,route);
});
assert.equal(new Set(rows.map(r=>r.start)).size,1);
for(const i of [0,1]){
    assert.equal(rows[i].normalizedReview,rows[i+2].normalizedReview);
    assert.deepEqual(rows[i].commands,rows[i+2].commands);
    assert.deepEqual(rows[i].checks.slice(0,-1).map(r=>r.normalizedHash),rows[i+2].checks.slice(0,-1).map(r=>r.normalizedHash));
}
report.auditMinusRewrite=[round(rows[0].net-rows[1].net),round(rows[2].net-rows[3].net)];
assert(report.auditMinusRewrite[0]>0&&report.auditMinusRewrite[1]<0);
store(join(out,'commands.json'),{seed,prefix});
store(join(out,'pair.json'),report);
