import {browserLab,tab,chapter,opening,row,slots,c,assertLayout,screenshot,out,store,textButtons} from './lab.mjs';
import {restore,hash} from '../../packages/oot-persistence/dist/index.js';
import assert from 'node:assert/strict';
const report=[];
await browserLab(async lab=>{
 for(const mobile of [false,true]){
    const s=chapter(710011,2);
    s.send({type:'campaign',action:'visit',id:'workshop'});
    const device=mobile?{width:390,height:844,dark:true,english:true}:{};
    const v=await tab(lab,{...device,rows:[row('auto',s.snapshot())]});
    const {page,errors}=v;
    const label=mobile?'390-en':'1280-zh';
    const item={label,pre:hash(s.state),errors};report.push(item);
    const shot=async key=>{
        await page.waitForLoadState('networkidle');
        await screenshot(page,label+'-'+key);
        item[key]=await assertLayout(page);
    };
    try{
      await page.locator('.advance-period:enabled').waitFor();
      await page.keyboard.press('3');
      await page.getByText(/周计划 · 工具箱|Weekly plan · Gear/).first().click();
      await page.locator('.m7-dual').first().waitFor();
      await shot('policies');
      await page.locator('.m7-tabs button').nth(1).click();
      const dsh=page.locator('.m7-grid article').filter({hasText:'DSH'}).first();
      await dsh.locator('button').click();
      s.send({type:'campaign',action:'craft',id:'dsh'});
      const socket=page.locator('.m7-equip label').filter({hasText:/Qwen/}).locator('select');
      await socket.locator('option[value="dsh-1"]').waitFor({state:'attached'});
      await socket.selectOption('dsh-1');
      s.send({type:'campaign',action:'equip',id:'qwen',target:'dsh-1'});
      await page.locator('.m7-equip label').filter({hasText:/Qwen/}).locator('select:disabled').waitFor();
      await shot('craft');
      await page.locator('.m7-tabs button').nth(2).click();
      await page.locator('.m7-grid article').nth(7).waitFor();
      await shot('plugins');
      await page.locator('.m7-tabs button').nth(3).click();
      const edit=page.locator('.m7-week').getByText(/布置办公室|Arrange office/).first();
      if(mobile)await edit.tap();else await edit.click();
      await page.locator('.m7-inspector').waitFor();
      const svg=page.locator('.office-plan g[role=button]');
      const keyPath=[];
      async function tabTo(locator,back=false){
         const hit=async()=>locator.evaluate(node=>document.activeElement===node);
         for(let n=0;n<64;n++){
            if(await hit())return;
            await page.keyboard.press(back?'Shift+Tab':'Tab');
            keyPath.push(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')||
                (document.activeElement.innerText??document.activeElement.tagName).slice(0,50)));
         }
         throw Error('Unreachable control '+locator+' '+JSON.stringify(keyPath));
      }
      if(mobile){
          await page.locator('.office-inventory button').filter({hasText:'Station 5'}).tap();
          item.touch=['inventory-5','upgrade','save'];
      }else await tabTo(svg.nth(4));
      assert.match(await page.locator('.m7-inspector').innerText(),/工位 5|Station 5/);
      await shot('layout');
      if(!mobile)await page.keyboard.press('Space');
      await page.locator('.m7-selected-item').filter({hasText:/工位 5|Station 5/}).waitFor();
      const upgrade=page.locator('.ui2-editor-tabs button.primary').filter({hasText:/标准桌|Standard desk/});
      if(mobile)await upgrade.tap();
      else{await tabTo(upgrade);await page.keyboard.press('Enter');}
      await page.locator('.ui2-editor-head button.primary:enabled').waitFor();
      await shot('upgrade');
      const o=s.state.campaign.office;
      s.send({type:'office',revision:o.revision,items:o.items.map(i=>i.slot==='work-5'?{...i,kind:'standard'}:i)});
      item.saved=s.state.campaign.office.items.find(i=>i.slot==='work-5');
      const save=page.locator('.ui2-editor-head button.primary');
      if(mobile)await save.tap();
      else{await tabTo(save,true);await page.keyboard.press('Enter');}
      item.focus=keyPath;
      await page.locator('.m7-inspector').waitFor({state:'detached'});
      await page.waitForFunction(async()=>!(document.querySelector('.ui2-hud-save-pill[aria-busy=true]')));
      for(let i=0;i<30;i++){
         const rec=(await slots(page)).auto;
         item.post=hash(restore(c,rec.text).state);
         if(item.post===hash(s.state))break;
         await page.waitForTimeout(120);
      }
      assert.equal(item.post,hash(s.state));assert.deepEqual(errors,[]);
      console.log(label,item.post,'ok');
    }catch(e){
      console.log(errors,(await textButtons(page)).slice(-9));
      await screenshot(page,label+'-debug');throw e;
    }finally{await v.close();store(out+'/studio.json',report);}
 }
 const plugin=opening(710011,83);
 const weekend=await tab(lab,{rows:[row('auto',plugin.snapshot())]});
 {
    const {page,errors}=weekend;
    const open=async()=>{
        await page.keyboard.press('3');
        await page.getByText('周计划 · 工具箱',{exact:false}).first().click();
        await page.locator('.m7-tabs button').nth(2).click();
        await page.locator('.m7-grid article').first().waitFor();
    };
    try{
        await page.locator('.advance-period:enabled').waitFor();await open();
        const card=page.locator('.m7-grid article').first();
        const makers=['bluewhale','qwen','llama','mistral'];
        for(const id of makers){
            const menu=page.locator('.m7-week select');
            await menu.selectOption(id);
            await card.getByText('共同制作').click();
            plugin.send({type:'campaign',action:'develop',id,target:'cat_linter'});
            await card.getByText(plugin.state.campaign.studio.plugins.cat_linter.progress+'/15 WP',{exact:false}).waitFor();
        }
        await card.getByText('设为精选').click();plugin.send({type:'campaign',action:'feature',id:'cat_linter'});
        await card.getByText('当前精选').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('.advance-period:enabled').click();plugin.send({type:'advance'});
        await page.locator('.m7-monday').waitFor();await page.keyboard.press('3');
        await page.getByText('上周精选赞赏 ¥240',{exact:false}).waitFor();
        await screenshot(page,'featured-payout');
        const s=restore(c,(await slots(page)).auto.text).state;
        assert.equal(hash(s),hash(plugin.state));assert.deepEqual(errors,[]);
        const tips=s.ledger.filter(r=>r.reason.startsWith('plugin:'));
        assert.equal(tips.length,1);assert.equal(tips[0].amount,240);
        report.push({makers,record:s.campaign.studio.plugins.cat_linter,tips,hash:hash(s),errors});
    }catch(e){console.log(errors,(await textButtons(page)).slice(-10));await screenshot(page,'plugin-debug');throw e;}
    finally{await weekend.close();store(out+'/studio.json',report);}
 }
 const m=opening(710011,28);
 const v=await tab(lab,{rows:[row('auto',m.snapshot())]});
 await v.page.locator('.advance-period:enabled').waitFor();
 await screenshot(v.page,'monday-start');
 await v.page.locator('.m7-monday').waitFor();
 await v.page.locator('.advance-period').click();
 await v.page.locator('.m7-monday').waitFor({state:'detached'});
 report.push({monday:true,forcedDecisions:0,errors:v.errors});assert.deepEqual(v.errors,[]);
 await v.close();store(out+'/studio.json',report);
});
