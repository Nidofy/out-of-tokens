import {join} from 'node:path';
import {GameSession} from '../../../../packages/oot-platform/dist/index.js';
import {assert,json,content,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../R15/4d521b0/web-01/surface.mjs';
const root='harness/m6/scenarios/metro/';
const session=new GameSession(content);
await session.importSave(JSON.stringify(json(root+'success.json')));
const to=slot=>{
    while(session.getCityView().slot<slot||session.view.pending){
        const out=session.send(session.view.pending?{type:'choose',index:0}:{type:'advance'});
        assert.equal(out.error,null);
    }
};
const send=(action,args={})=>{
    const row=session.getCityView().tenders.find(x=>x.templateId==='launch-brief');
    const out=session.send({type:'city',action,tenderId:row.tenderId,expectedVersion:row.tenderVersion,...args});
    assert.equal(out.error,null);
};
to(184);
const start=JSON.parse(await session.exportSave());
const tender=session.getCityView().tenders.find(t=>t.templateId==='launch-brief').tenderId;
send('start-demo',{team:[{character:'qwen',mode:'local',role:'worker'}],style:'experience',tier:'deep'});
to(191);send('submit-bid',{pricePermille:900});to(196);
for(const [i,optionId] of ['accept-scope','show-proof','trade-buffer'].entries()){
    send('defend-round',{round:i+1,optionId,speakerId:'qwen'});
}
send('confirm-contract');
const expected=JSON.parse(await session.exportSave());
const open=async()=>{await enter();await click('[data-tender="'+tender+'"]')};
const shot=async(name,selector)=>{
    const target=page.locator(selector).first();
    await target.evaluate(e=>e.scrollIntoView({block:'center'}));
    if(process.env.METRO_SHOTS)await page.screenshot({path:join(process.env.METRO_SHOTS,name+'.png')});
};
const inspect=async tag=>{
    const bad=await page.locator('.metro-dialog').evaluate(root=>{
        const body=root.querySelector('.system-body');
        return [body.scrollWidth-body.clientWidth,...[...body.querySelectorAll('button,summary,select,input')]
            .filter(e=>e.getClientRects().length).flatMap(e=>{
                const r=e.getBoundingClientRect();
                return r.width<43.99||r.height<43.99?[e.outerHTML.slice(0,100)]:[];
            })];
    });
    assert.deepEqual(bad,[0],tag);
};
async function route(english){
    const lang=english?'en':'zh';
    await fresh('launch-'+lang,[entry('auto',start)],{english,art:!english});
    await page.setViewportSize(english?{width:390,height:844}:{width:1280,height:720});
    await open();
    await field('style','experience');await field('first','qwen');await field('mode','local');
    for(const [tier,wp] of [['concept',2],['standard',4],['deep',6]]){
        await field('tier',tier);await show('[data-demo-target]');
        assert.ok((await page.locator('[data-demo-target]').innerText()).endsWith(wp+' WP'));
    }
    const slider=page.locator('[data-field=price] input');
    await slider.press('Home');assert.equal(await slider.inputValue(),'800');
    await slider.press('End');assert.equal(await slider.inputValue(),'1400');
    await click('[data-price-step=down]');assert.equal(await slider.inputValue(),'1390');
    await slider.press('ArrowLeft');assert.equal(await slider.inputValue(),'1380');
    await slider.press('Home');
    for(let i=0;i<10;i++)await slider.press('ArrowRight');
    assert.equal(await slider.inputValue(),'900');
    await inspect(lang+' invest');await shot(lang+'-quote','.metro-prices');
    await replay(lang+' draft unchanged',start);
    await act('start-demo');await advance(7);
    await show('[data-act=submit-bid]');
    assert.match(await page.locator('.metro-quote').innerText(),/1822\.68/);
    await act('submit-bid');await advance(5);
    await show('[data-prompt=scope-launch]');await field('speaker','qwen');
    await click('[data-answer=accept-scope]');await show('[data-prompt=proof-source]');
    await inspect(lang+' proof');await shot(lang+'-proof','[data-answer=show-proof]');
    const middle=await saved();
    await page.reload();await open();await show('[data-prompt=proof-source]');
    assert.equal(await page.inputValue('[data-field=speaker]'),'qwen');
    assert.ok(await page.locator('[data-field=speaker]').isDisabled());
    assert.deepEqual((await saved()).commands,middle.commands);
    await click('[data-answer=show-proof]');await show('[data-prompt=terms-window]');
    await inspect(lang+' terms');
    await shot(lang+'-terms','[data-answer=trade-buffer]');
    await click('[data-answer=trade-buffer]');
    await show('[data-result=selected]');await inspect(lang+' offer');
    const contract=page.locator('.metro-contract');
    assert.equal(await contract.locator('[data-phase]').count(),2);
    const text=await contract.innerText();
    for(const v of ['1822.68','182.27','729.07','303.78','911.34','25 WP','20 WP'])assert.ok(text.includes(v),v);
    await shot(lang+'-offer','[data-phase="0"]');
    await act('confirm-contract');await show('[data-result=signed]');
    assert.match(await page.locator('[data-result=signed]').innerText(),/182\.27/);
    await replay(lang+' two phases, three rounds',expected);
}
async function phaseRoute(breach){
    await session.importSave(JSON.stringify(expected));
    const job='job:'+tender;
    const sendJob=(type,args={})=>assert.equal(session.send({type,job,...args}).error,null);
    const inspectPhase=async(label,states,english)=>{
        const current=JSON.parse(await session.exportSave());
        const c=session.getCityView().contracts.find(row=>row.tenderId===tender);
        assert.deepEqual(c.phases.map(p=>p.status),states,label);
        await fresh('phase-'+label,[entry('auto',current)],{english,art:false});
        await open();
        for(const [i,status] of states.entries())await show('[data-phase="'+i+'"][data-status="'+status+'"]');
        if(states.includes('waiting'))assert.match(await page.locator('.metro-contract').innerText(),/起始槽 210/);
        if(states.includes('review'))assert.equal(await page.locator('[data-act="assign"]').innerText(),'Open workbench');
        if(states.includes('failed'))assert.equal(await page.locator('[data-act="assign"]').count(),0);
        for(const p of c.phases){
            const payment=page.locator('[data-phase="'+p.index+'"] [data-collected]');
            if(p.settledCents===undefined){assert.equal(await payment.count(),0);continue}
            const net=p.settledCents+p.advanceCents;
            assert.equal(p.collectedCents,net);
            const amount=(net<0?'-':net>0?'+':'')+'¥'+(Math.abs(net)/100).toFixed(2);
            assert.ok((await payment.innerText()).includes(amount));
        }
        await shot(label,'[data-phase="1"]');
        await replay(label,current);
    };
    if(!breach)await inspectPhase('accepted',['accepted','pending'],false);
    to(197);
    sendJob('assign',{team:[{character:'qwen',role:'worker',mode:'local'},
        {character:'kimi',role:breach?'worker':'reviewer',mode:'local'}]});
    if(breach){
        to(205);sendJob('rework');to(206);sendJob('deliver');
        await inspectPhase('cancelled',['failed','cancelled'],true);
    }else{
        to(209);sendJob('deliver');
        await inspectPhase('waiting',['delivered','waiting'],false);
        to(224);await inspectPhase('review',['delivered','review'],true);
        sendJob('deliver');await inspectPhase('completed',['delivered','delivered'],false);
        assert.equal(await page.locator('[data-settled]').count(),2);
    }
}
await run(async()=>{
    await route(false);await route(true);
    await phaseRoute(false);await phaseRoute(true);
    await session.importSave(JSON.stringify(start));
    send('start-demo',{team:[{character:'qwen',mode:'local',role:'worker'}],style:'experience',tier:'deep'});
    to(191);send('submit-bid',{pricePermille:900});to(196);
    send('defend-round',{round:1,optionId:'accept-scope',speakerId:'qwen',leadId:'kimi'});
    to(197);
    for(const [i,optionId] of ['show-proof','trade-buffer'].entries())
        send('defend-round',{round:i+2,optionId,speakerId:'bluewhale'});
    const offer=await session.exportSave();
    for(const expired of [false,true]){
        await session.importSave(offer);
        if(expired)to(211);else send('decline-contract');
        const doc=JSON.parse(await session.exportSave());
        const outcome=expired?'expired':'declined';
        await fresh('successor-'+outcome,[entry('auto',doc)],{english:expired,art:false});
        await open();
        const receipt=page.locator('[data-result="'+outcome+'"]');
        await show('[data-successor=budget]');
        assert.match(await receipt.innerText(),expired?/Initial selection/:/评标时初选/);
        assert.doesNotMatch(await receipt.innerText(),/For next time|下次可改进/);
        assert.doesNotMatch(await receipt.locator('[data-successor]').innerText(),/\d/);
        await shot(outcome,'[data-successor]');
        await replay(outcome+' and reassigned',doc);
    }
    await fresh('old-bid',[entry('auto',json(root+'success.json'))]);
    await enter();await click('[data-tender="city:1:1"]');
    await show('[data-phase="0"][data-status=delivered]');
    await show('[data-settled]');
    assert.equal(await page.locator('[data-settled]').count(),1);
    assert.equal(await page.locator('[data-collected]').innerText(),'本期合计（含预付） +¥1909.00');
    assert.match(await page.locator('[data-adjustment]').innerText(),/\+¥249\.00/);
    await shot('receipt','[data-collected]');
    await replay('view past settlement',json(root+'success.json'));
    const tea=new GameSession(content);
    await tea.importSave(JSON.stringify(json(root+'success.json')));
    const advanceTea=n=>{
        while(tea.getCityView().slot<n||tea.view.pending)
            assert.equal(tea.send(tea.view.pending?{type:'choose',index:0}:{type:'advance'}).error,null);
    };
    const sendTea=(action,args)=>{
        const view=tea.getCityView().tenders.find(t=>t.templateId==='tea-window');
        assert.equal(tea.send({type:'city',action,tenderId:view.tenderId,expectedVersion:view.tenderVersion,...args}).error,null);
    };
    advanceTea(156);
    sendTea('start-demo',{style:'experience',tier:'concept',team:[{character:'qwen',mode:'local',role:'worker'}]});
    advanceTea(162);sendTea('submit-bid',{pricePermille:900});advanceTea(166);
    const night=JSON.parse(await tea.exportSave());
    await fresh('single-night',[entry('auto',night)],{art:false});
    await enter();await click('[data-tender="city:1:2"]');await show('[data-prompt=scope-voice]');
    assert.ok(await page.locator('[data-answer=accept-scope]').isDisabled());
    assert.ok(await page.locator('[data-answer=written]').isEnabled());
    await click('[data-answer=written]');await show('[data-result]');
    sendTea('defend-round',{optionId:'written',round:1});
    await replay('one question at night, no speaker',JSON.parse(await tea.exportSave()));
    console.log('PASS');
});
