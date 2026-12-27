// Walk the actual distribution all the way from imported contract to delivery.
// Verify each autosave and every visible net amount against a separate Node run.
import assert from 'node:assert/strict';
import {getViewModel,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {restore,hash} from '../../packages/oot-persistence/dist/index.js';
import {assertLayout,c,screenshot,slots} from './lab.mjs';

const round=x=>Math.round(x*100)/100;
const member=(character,role='worker')=>({character,role,mode:'local'});
const sorted=team=>[...team].sort((a,b)=>a.character.localeCompare(b.character));

export async function playJob(page,key,route,initial,count){
    const book=key.startsWith('book-');
    const job='handover:'+(book?0:key==='rescue-loop'?1:3);
    let state=initial;
    const get=()=>state.jobs.find(j=>j.id===job);
    const commands=[],states=[];
    const expectCommand=async(target,expected)=>{
        await target.click();
        let raw;
        for(let k=0;k<120;k++){
            raw=(await slots(page)).auto?.text;
            if(raw&&JSON.parse(raw).commands.length>count+commands.length)break;
            await page.waitForTimeout(60);
        }
        const parsed=JSON.parse(raw);
        assert.equal(parsed.commands.length,count+commands.length+1,JSON.stringify(expected));
        const cmd=parsed.commands.at(-1);
        if(expected.team){
            assert.deepEqual(sorted(cmd.team),sorted(expected.team));
            expected.team=cmd.team;
        }
        assert.deepEqual(cmd,expected);
        const r=dispatchCommand(state,cmd,c);
        assert.equal(r.error,null);
        state=r.state;
        const digest=hash(state);
        assert.equal(digest,parsed.stateHash);
        assert.equal(digest,hash(restore(c,raw).state));
        commands.push(cmd);
        states.push({slot:state.absoluteSlot,status:get().status,hash:digest});
    };
    const button=name=>page.getByRole('button',{name,exact:true});
    const open=async()=>{
        await page.locator('.advance-period:enabled').first().waitFor();
        await page.keyboard.press('2');
        await page.locator('[data-job="'+job+'"]').first().click();
        await page.locator('.handover-note:visible').first().waitFor();
    };
    const teamTab=async()=>{
        const tab=page.locator('.work-steps button').nth(1);
        if(await tab.isVisible())await tab.click();
    };
    const field=async(name,role)=>{
        const group=page.locator('.assignment-team');
        await group.getByLabel(new RegExp('^'+name+' (岗位|role)$')).selectOption(role);
        if(role!=='none')await group.getByLabel(new RegExp('^'+name+' (模式|mode)$')).selectOption('local');
    };
    await open();
    const due=get().deadline;
    if(book){
        await teamTab();
        const option=route==='audit'?/审计深扫|Audit/:/干净重写|Rewrite/;
        await page.locator('.work-deployment').getByRole('button',{name:option}).first().click();
        await field('DeepSeek','worker');await field('Qwen','worker');await field('Kimi','reviewer');
        const team=[member('bluewhale'),member('qwen'),member('kimi','reviewer')];
        await expectCommand(button(/^(确认派遣|Assign team)$/),{type:'assign',job,team,route});
    }else{
        const snapshot=get().weighted;
        const swap=route==='swap';
        const team=[member(swap?'mistral':'kimi'),member('bluewhale'),member('qwen','reviewer')];
        if(swap){
            await teamTab();
            await field('Kimi','none');await field('Mistral','worker');
        }
        await expectCommand(button(swap?/^(确认派遣|Assign team)$/:/^(原班继续|Keep crew)$/),{type:'assign',job,team});
        assert.equal(get().weighted,snapshot);
    }
    while(['pre-review','working'].includes(get().status)){
        assert.ok(commands.length<20);
        if(state.pending){
            await expectCommand(page.locator('.ui2-choice-card').first(),{type:'choose',index:0});
        }else if(get().status==='pre-review'&&!get().handover.pendingDeepScan){
            await open();
            const cursor=state.rng.quality;
            await page.locator('.audit-select select').selectOption('bluewhale-local');
            await expectCommand(button(/^(预约深扫|Book scan)$/),{type:'deep-scan',job,character:'bluewhale',mode:'local'});
            assert.equal(cursor,state.rng.quality);
        }else{
            await expectCommand(page.locator('.stage-hub-advance:visible,.advance-period:visible').first(),{type:'advance'});
        }
    }
    assert.equal(get().status,'review');
    await open();
    const vm=getViewModel(state,c).jobs.find(j=>j.id===job);
    const {gross,late}=vm.settlement,{cost}=vm.handover;
    const bounty=vm.handover.bounty??0;
    const net=round(gross+bounty-cost.electricity-cost.fee);
    const receipt=page.locator('.handover-receipt').first();
    await receipt.scrollIntoViewIfNeeded();
    const text=await receipt.innerText();
    assert.ok(text.includes('¥'+net.toFixed(2)),text);
    const layout=await assertLayout(page);
    await screenshot(page,'package-'+key+'-'+route);
    const at=state.absoluteSlot,speedup=vm.handover.speedup;
    await expectCommand(button(/^(验收结算|Deliver)$/),{type:'deliver',job});
    assert.equal(get().status,'delivered');
    const ledger=state.ledger.filter(r=>r.reason.includes(':'+job));
    assert.equal(round(ledger.reduce((total,r)=>total+r.amount,0)-cost.electricity-cost.fee),net);
    return {route,job,due,at,late,speedup,gross,bounty,cost,net,ledger,commands,states,layout};
}
