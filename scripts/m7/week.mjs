import assert from 'node:assert/strict';
import {browserLab,tab,row,opening,store,c,manifest,out,slots,screenshot} from './lab.mjs';
import {observeDecisions} from '../../packages/oot-platform/dist/index.js';
import {market} from '../../apps/sim-cli/dist/city-market-policy.js';
import {saveState,ready,enroll,halfReady,inspect,fail} from './match-tools.mjs';
import {entry,decide,last} from './cross-cups.mjs';

// A commercially live Monday, with a public deadline one slot away.
// No route overrides, no clock controls, no developer-session edits.
const g=opening(710011,132);
const city=()=>observeDecisions(g.state,c,g.log.length);
const tender=()=>city().city.tenders.find(t=>t.tenderId==='city:1:3');
g.send({type:'campaign',action:'policy',id:'weekend',target:'on'});
const shifts=()=>{
    const {front,aides}=g.state.campaign.duty;
    return {front:front.slice(),aides:aides.slice()};
};
const incumbent=shifts();
g.send({type:'campaign',action:'visit',id:'workshop'});
g.send(market(city(),'blind'));
const step=()=>g.send(g.state.pending?{type:'choose',index:0}:{type:'advance'});
while(g.state.absoluteSlot<140){
    const due=g.state.jobs.find(j=>j.status==='review');
    if(!g.state.pending&&due)g.send({type:'deliver',job:due.id});
    else step();
}
assert.equal(tender().status,'ready');
assert.equal(tender().closeSlot,141);
const job='job:city:1:3';
const start=g.log.length;
const work=()=>g.state.jobs.find(j=>j.id===job);
await browserLab(async lab=>{
    assert.deepEqual(shifts(),incumbent);
    const record={incumbent,monday:shifts(),key:manifest.key,browser:lab.version,seed:g.state.seed,prefix:g.log.slice(),closeSlot:tender().closeSlot,
        reused:g.state.campaign.studio.policies.slice(),checkpoints:[]};
    const v=await tab(lab,{still:false,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    const hit=s=>page.locator(s).first().click();
    const by=name=>page.getByRole('button',{name}).first().click();
    try{
        await ready(page);
        await page.getByText(/周一.*沿用上周计划/).first().waitFor();
        await page.evaluate(()=>{
            window.sessionInput={click:0,change:0,keys:0,start:performance.now()};
            for(const [event,kind] of [['click','click'],['change','change'],['keydown','keys']]){
                window.addEventListener(event,()=>{window.sessionInput[kind]++;},true);
            }
        });
        const measure=()=>page.evaluate(()=>{
            const {start,...counts}=window.sessionInput;
            return {...counts,ms:Math.round(performance.now()-start)};
        });
        async function check(label,photo=true){
            const checkpoint={label,slot:g.state.absoluteSlot,...await saveState(page,g),...await measure()};
            record.checkpoints.push(checkpoint);
            if(photo)await screenshot(page,'week-'+label);
        }
        await check('monday');
        await by(/城市事务所/);
        await hit('[data-open-city]');
        await hit('.metro-tasks [data-tender="city:1:3"]');
        await page.locator('[data-act=submit-bid]').scrollIntoViewIfNeeded();
        await screenshot(page,'week-deadline');
        await hit('[data-act=submit-bid]');
        g.send({...market(city(),'blind'),pricePermille:1000});
        await hit('[data-act=advance]');step();
        await page.locator('[data-field=speaker]').selectOption('claude');
        await hit('[data-answer=quote-later]');g.send(market(city(),'blind'));
        await hit('[data-act=confirm-contract]');g.send(market(city(),'blind'));
        await check('signed',false);
        await hit('[data-act=assign]');
        for(const name of ['DeepSeek','Qwen','Kimi']){
            await page.locator('.assignment-team').getByLabel(name+' 岗位',{exact:true}).selectOption('worker');
        }
        await by('确认派遣');
        g.send({type:'assign',job,team:['bluewhale','qwen','kimi'].map(character=>({character,role:'worker',mode:'local'}))});
        await hit('.stage-hub-advance:visible,.advance-period:visible');step();
        assert.equal(g.state.pending.card,'coffee');
        await hit('.ui2-choice-card');step();
        const forward=async()=>{
            await hit('.advance-period:enabled');step();
            await page.waitForTimeout(290);
        };
        while(work().status==='working'&&g.state.absoluteSlot<153)await forward();
        assert.equal(work().status,'review');
        await page.keyboard.press('2');
        await hit('[data-job="job:city:1:3"]');await by('验收结算');
        g.send({type:'deliver',job});
        await page.locator('.ui2-delivery-close').waitFor();
        assert.equal(work().status,'delivered');
        record.fulfilled={quality:work().quality,due:work().deadline,at:g.state.absoluteSlot,cash:g.state.cash};
        await check('fulfilled');
        await hit('.ui2-delivery-close');
        // Closing the receipt already returns to the office.
        while(g.state.absoluteSlot<162)await forward();
        await check('saturday',false);
        const cmd=entry('bridge','standard');
        await enroll(page,cmd);
        await hit('[data-enter-arena]');g.send(cmd);
        await halfReady(page);
        await check('half');
        const match=g.state.campaign.arena.active.match;
        assert.equal(match.board.weather,'gale');
        await hit('[data-move=guard]:enabled');
        g.send(decide(g,'guard'));
        await page.locator('[data-arena-finish]').waitFor({timeout:20000});
        record.report=last(g);
        assert(record.report.won);
        await inspect(page);
        await check('award');
        await hit('[data-arena-finish]');
        await page.locator('[data-replay]').first().waitFor();
        record.total=await measure();
        assert(record.total.ms<180000);
        assert.equal(g.state.absoluteSlot,162);
        record.commands=g.log.slice(start);
        record.policyClicks=record.commands.filter(x=>x.action==='policy').length;
        assert.equal(record.policyClicks,0);
        assert.equal(record.commands.filter(x=>x.action==='roster').length,0);
        assert.deepEqual(shifts(),incumbent);
        assert.deepEqual(record.reused,['weekend']);
        assert.deepEqual(g.state.campaign.studio.policies,record.reused);
        assert.deepEqual(JSON.parse((await slots(page)).auto.text).commands.slice(start),record.commands);
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        store(out+'/week.json',{...record,errors,warnings});
        console.log(record.total,record.fulfilled,record.checkpoints.map(x=>x.ms),record.commands.length,record.report.won);
    }catch(e){
        store(out+'/week-failure.json',{...record,commands:g.log.slice(start),error:String(e),errors,warnings});
        await fail(v,'week',e);
    }finally{await v.close();}
});
