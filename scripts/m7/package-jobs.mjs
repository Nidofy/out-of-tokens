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
    const dispatch=page.locator('.work-confirm button.primary').filter({hasText:/确认派遣|Dispatch/});
    const draft=async team=>{
        const names={bluewhale:'DeepSeek',qwen:'Qwen',kimi:'Kimi',mistral:'Mistral'};
        const chips=page.locator('.ui3-roster-chip');
        const standees=page.locator('[data-squad-actor]');
        for(const id of await standees.evaluateAll(list=>list.map(el=>el.dataset.squadActor))){
            if(!team.some(m=>m.character===id))await page.locator('[data-squad-actor="'+id+'"] .ui3-squad-remove').click();
        }
        for(const {character,role} of team){
            const chip=chips.filter({has:page.getByText(names[character],{exact:true})});
            if(await chip.getAttribute('aria-pressed')!=='true')await chip.click();
            const slot=page.locator('[data-squad-actor="'+character+'"]');
            const paddle=slot.locator('.ui3-paddle-btn:not(.is-mode)');
            const label=role==='reviewer'?/^(审校|Review)$/:/^(执行|Work)$/;
            for(let i=0;i<4&&!label.test((await paddle.innerText()).trim());i++)await paddle.click();
            assert.match((await paddle.innerText()).trim(),label);
            const mode=slot.locator('.ui3-paddle-btn.is-mode');
            if(/云端|Cloud/.test(await mode.innerText()))await mode.click();
            assert.match(await mode.innerText(),/本地|Local/);
        }
        assert.equal(await standees.count(),team.length);
    };
    await open();
    const due=get().deadline;
    if(book){
        const option=route==='audit'?/审计深扫|Audit/:/干净重写|Rewrite/;
        await page.locator('.audit-grid button').filter({hasText:option}).click();
        const team=[member('bluewhale'),member('qwen'),member('kimi','reviewer')];
        await draft(team);
        await expectCommand(dispatch,{type:'assign',job,team,route});
    }else{
        const snapshot=get().weighted;
        const swap=route==='swap';
        const team=[member(swap?'mistral':'kimi'),member('bluewhale'),member('qwen','reviewer')];
        if(swap)await draft(team);
        await expectCommand(swap?dispatch:button(/^(原班继续推进|Keep current crew)$/),{type:'assign',job,team});
        assert.equal(get().weighted,snapshot);
    }
    while(['pre-review','working'].includes(get().status)){
        assert.ok(commands.length<20);
        if(state.pending){
            await expectCommand(page.locator('.ui3-theater-opt').first(),{type:'choose',index:0});
        }else if(get().status==='pre-review'&&!get().handover.pendingDeepScan){
            await open();
            const cursor=state.rng.quality;
            const operator=page.locator('.ui3-operator-pill').filter({hasText:/DeepSeek.*U$/});
            await operator.click();
            assert.equal(await operator.getAttribute('aria-pressed'),'true');
            await expectCommand(page.locator('button.ui3-ticket-card').filter({hasText:/深扫交单|Deep scan/}),
                {type:'deep-scan',job,character:'bluewhale',mode:'local'});
            assert.equal(cursor,state.rng.quality);
        }else{
            await expectCommand(page.locator('.stage-hub-advance:visible,.advance-period:visible').first(),{type:'advance'});
        }
    }
    assert.equal(get().status,'review');
    await open();
    const vm=getViewModel(state,c).jobs.find(j=>j.id===job);
    const {late}=vm.settlement,{cost}=vm.handover;
    const gross=vm.settlement.contractGross??vm.settlement.gross;
    const bounty=vm.settlement.rescueBounty??vm.handover.bounty??0;
    const net=round(gross+bounty-cost.electricity-cost.fee);
    const receipt=page.locator('.handover-receipt').first();
    await receipt.scrollIntoViewIfNeeded();
    const text=await receipt.innerText();
    assert.ok(text.includes('¥'+net.toFixed(2)),text);
    const layout=await assertLayout(page);
    await screenshot(page,'package-'+key+'-'+route);
    const at=state.absoluteSlot,speedup=vm.handover.speedup;
    await expectCommand(button(/^(盖章验收|Deliver)$/),{type:'deliver',job});
    assert.equal(get().status,'delivered');
    const ledger=state.ledger.filter(r=>r.reason.includes(':'+job));
    assert.equal(round(ledger.reduce((total,r)=>total+r.amount,0)-cost.electricity-cost.fee),net);
    return {route,job,due,at,late,speedup,gross,bounty,cost,net,ledger,commands,states,layout};
}
