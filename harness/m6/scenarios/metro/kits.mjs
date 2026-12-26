import {join} from 'node:path';
import {GameSession} from '../../../../packages/oot-platform/dist/index.js';
import {assert,json,content,page,click,show,act,field,advance,entry,fresh,enter,run,replay,saved} from '../../R15/4d521b0/web-01/surface.mjs';

const data=name=>json('harness/m6/scenarios/metro/'+name+'.json');
const game=new GameSession(content);
await game.importSave(JSON.stringify(data('success')));
const send=cmd=>assert.equal(game.send(cmd).error,null,JSON.stringify(cmd));
const to=n=>{
    while(game.view.absoluteSlot<n||game.view.pending)send(game.view.pending?{type:'choose',index:0}:{type:'advance'});
};
const doc=async()=>JSON.parse(await game.exportSave());
const check=async(name,selector)=>{
    const target=page.locator(selector).first();
    await target.evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const issues=await target.evaluate(el=>{
        const body=el.closest('.system-body');
        return [el.scrollWidth-el.clientWidth,body?body.scrollWidth-body.clientWidth:0,
            ...Array.from(el.querySelectorAll('button,summary')).filter(b=>b.getClientRects().length).flatMap(b=>{
                const r=b.getBoundingClientRect();
                return r.width<43.99||r.height<43.99?[b.textContent]:[];
            })];
    });
    assert.deepEqual(issues,[0,0],name+' dimensions');
    if(process.env.METRO_SHOTS)await page.screenshot({path:join(process.env.METRO_SHOTS,name+'.png')});
};
const open=async(name,document,width,english,art=false)=>{
    await fresh(name,[entry('auto',document)],{english,art});
    await page.setViewportSize({width,height:width<600?844:800});
};
const view=()=>game.getCityView();
const actOn=(n,action,cmd={})=>{
    const t=view().tenders.find(t=>t.tenderId==='city:1:'+n);
    send({type:'city',action,tenderId:t.tenderId,expectedVersion:t.tenderVersion,...cmd});
};
const select=n=>click('[data-tender="city:1:'+n+'"]');
const team=['qwen','kimi'].map(character=>({character,mode:'local',role:'worker'}));
const kit='storyboard-kit';
const earn=async failed=>{
    await game.importSave(JSON.stringify(data('success')));
    send({type:'campaign',action:'software',id:'prompt'});
    to(156);
    actOn(2,'start-demo',{team:team.slice(0,1),style:'experience',tier:failed?'deep':'standard'});
    to(163);actOn(2,'submit-bid',{pricePermille:1100});to(166);
    actOn(2,'defend-round',{round:1,optionId:'written'});
    const grade=view().tenders.find(t=>t.tenderId==='city:1:2').templateHint;
    assert.equal(grade.qualified,!failed);
    assert.equal(view().assets.length,failed?0:1);
    await open('earn-'+failed,await doc(),failed?320:390,failed,!failed);await enter();
    if(!failed){
        await click('[data-week-report] summary');
        assert.match(await page.locator('[data-kit=storyboard-kit]').innerText(),/余 2/);
        await click('[data-kit-source="city:1:2"]');
    }else await select(2);
    await show('[data-result=not-selected]');
    assert.equal(await page.locator('[data-earned=storyboard-kit]').count(),failed?0:1);
    assert.ok((await page.locator('[data-kit-grade]').innerText()).includes(grade.rawQuality+' / '+grade.pass));
    await check('grade-'+failed,'[data-kit-grade]');
    if(!failed){
        await page.keyboard.press('Escape');
        await show('[data-week-report][open] [data-kit-source="city:1:2"]');
        assert.equal(await page.evaluate(()=>document.activeElement.dataset.kitSource),'city:1:2');
    }
    await replay('raw quality '+grade.rawQuality+' earned '+!failed,await doc());
    to(184);return doc();
};
const fromDuo=async()=>{
    await game.importSave(JSON.stringify(data('success')));
    const job='148-4';
    send({type:'accept',job});send({type:'assign',job,team});to(154);
    send({type:'deliver',job});to(156);
    send({type:'campaign',action:'duo',id:'qwen-kimi'});to(184);
    return doc();
};
const tryUse=async(start,route)=>{
    const prep=route==='prep',duo=route==='duo';
    await game.importSave(JSON.stringify(start));
    await open(route,start,prep?320:duo?390:1280,prep,!prep);await enter();await select(3);
    await field('style','experience');await field('first','qwen');await field('mode','local');
    if(!duo){
        await field('first','bluewhale');await field('second','kimi');
        await click('[data-previous-team]');
        assert.equal(await page.inputValue('[data-field=first]'),'qwen');
        assert.equal(await page.inputValue('[data-field=second]'),'');
        assert.equal(await page.inputValue('[data-field=mode]'),'local');
        await check('prefill-'+route,'[data-previous-team]');
        await replay(route+' prefill only',start);
    }
    if(duo){await field('second','kimi');await field('otherMode','local')}
    if(prep){
        await click('[data-use-kit]');
        assert.ok(await page.isDisabled('[data-act=start-demo]'));
    }
    await field('tier','deep');await show('[data-demo-target]');
    if(prep){
        assert.match(await page.locator('[data-saved-wp]').innerText(),/1 WP/);
        assert.match(await page.locator('[data-demo-target]').innerText(),/5 WP/);
        await check('preview-prepare','[data-prep-kit]');
    }
    const slider=page.locator('[data-field=price] input');
    await slider.press('Home');for(let i=0;i<10;i++)await slider.press('ArrowRight');
    await act('start-demo');actOn(3,'start-demo',{team:duo?team:team.slice(0,1),style:'experience',tier:'deep',...(prep?{assetId:kit}:{})});
    if(prep){
        assert.match(await page.locator('[data-kit-debit]').innerText(),/Not yet used.*Left 2/);
        await advance(1);to(185);
        assert.match(await page.locator('[data-kit-debit]').innerText(),/Used at slot 184.*Left 1/);
        await replay('one use at first work',await doc());
    }
    await advance(prep?6:7);to(191);
    await act('submit-bid');actOn(3,'submit-bid',{pricePermille:900});
    await advance(5);to(196);
    await show('[data-prompt=scope-launch]');await field('speaker','qwen');
    if(duo){
        await show('[data-partners=qwen-kimi]');await field('lead','kimi');
        await show('[data-duo-delta]');await check('preview-duo','[data-duo-delta]');
    }else if(prep){
        assert.ok(await page.isDisabled('[data-answer=reuse-scope]'));
    }else{
        await check('preview-scope','[data-scope-kit]');
    }
    for(const [i,optionId] of [prep||duo?'accept-scope':'reuse-scope','show-proof','trade-buffer'].entries()){
        await click('[data-answer='+optionId+']');
        actOn(3,'defend-round',{round:i+1,optionId,speakerId:'qwen',...(duo?{leadId:'kimi'}:{})});
        if(duo&&i===0){
            await show('[data-partner-spoke]');await check('partner','[data-partner-spoke]');
            await saved();await page.reload();await enter();await select(3);
            await show('[data-partner-spoke]');
            assert.equal(await page.locator('[data-duo-delta]').count(),0);
        }
    }
    await show('[data-result=selected]');
    assert.match(await page.locator('.metro-contract').innerText(),prep||duo?/25 WP/:/21 WP/);
    if(!duo)assert.equal(view().assets[0].remaining,prep?1:2);
    await replay(route+' offer',await doc());
    await act('confirm-contract');actOn(3,'confirm-contract');
    await show('[data-result=signed]');
    if(!duo)assert.equal(view().assets[0].remaining,1);
    if(route==='scope')await check('signed-scope','[data-kit-signed]');
    if(duo)assert.equal(await page.locator('[data-partner-spoke]').count(),1);
    await saved();await page.reload();await enter();
    if(!duo){
        await click('[data-week-report] summary');
        assert.match(await page.locator('[data-kit=storyboard-kit]').innerText(),/余 1|Left 1/);
    }
    await replay(route+' signed and restored',await doc());
};
await run(async()=>{
    await earn(true);
    const base=await earn(false);
    const job='184-0';
    send({type:'accept',job});send({type:'assign',job,team:team.slice(0,1)});
    const occupied=await doc();
    await open('busy-team',occupied,320,true,false);await enter();await select(3);
    await field('tier','deep');await field('first','bluewhale');await field('mode','local');
    await click('[data-use-kit]');
    await click('[data-previous-team]');
    assert.match(await page.locator('[data-team-note]').innerText(),/unchanged.*Qwen/);
    assert.equal(await page.inputValue('[data-field=first]'),'bluewhale');
    await show('[data-field=tier] [data-option=deep][aria-pressed=true]');
    await show('[data-use-kit][aria-pressed=true]');
    await check('busy-team','[data-previous-team]');
    await replay('occupied member skipped, no automatic action',occupied);
    await tryUse(base,'prep');await tryUse(base,'scope');await tryUse(await fromDuo(),'duo');
    console.log('PASS');
});
