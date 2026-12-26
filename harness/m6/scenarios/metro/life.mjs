import {join} from 'node:path';
import {GameSession} from '../../../../packages/oot-platform/dist/index.js';
import {assert,json,content,page,click,show,hide,key,entry,fresh,enter,run,replay,saved} from '../../R15/4d521b0/web-01/surface.mjs';

const data=name=>json('harness/m6/scenarios/metro/'+name+'.json');
const game=new GameSession(content);
await game.importSave(JSON.stringify(data('start')));
const send=cmd=>assert.equal(game.send(cmd).error,null,JSON.stringify(cmd));
const to=n=>{
    while(game.view.absoluteSlot<n||game.view.pending)send(game.view.pending?{type:'choose',index:0}:{type:'advance'});
};
const doc=async()=>JSON.parse(await game.exportSave());
to(130);
const start=await doc(),lead=game.getCityView().lead;
const answer=choice=>send({type:'city',action:'respond-lead',leadId:lead.leadId,expectedVersion:lead.leadVersion,choice});
const chat=async()=>{await click('.ui2-hud-icon[aria-label*="(C)"]');await show('.ui2-messenger-dialog [data-message]')};
const hit=async selector=>{await page.locator(selector).first().focus();await key('Enter')};
const focused=async selector=>{
    await page.waitForFunction(sel=>document.activeElement?.matches(sel),selector,{timeout:2000});
};
const loop=async()=>{
    const dialog=page.locator('.ui2-messenger-dialog');
    const buttons=dialog.locator('button:visible:enabled');
    await buttons.first().focus();await key('Shift+Tab');
    assert.ok(await buttons.last().evaluate(el=>el===document.activeElement));
    await key('Tab');assert.ok(await buttons.first().evaluate(el=>el===document.activeElement));
};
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
await run(async()=>{
    for(const [choice,inCity] of [['inspect',false],['keep',false],['rest',true],['rest',false],['keep',true]]){
        const english=choice==='keep'?!inCity:choice==='rest'&&!inCity;
        await game.importSave(JSON.stringify(start));
        await open('lead-'+choice+'-'+inCity,start,choice==='inspect'?390:choice==='keep'?320:1280,english,!english);
        if(inCity)await enter();
        else{
            if(choice==='rest')await page.setViewportSize({width:844,height:390});
            await chat();await loop();
        }
        await show('[data-lead-answer=inspect]');
        assert.match(await page.locator('[data-message]').innerText(),/插座|sockets/);
        await check('message-'+choice+(inCity?'-city':''),'[data-message]');
        await hit('[data-lead-answer='+choice+']');answer(choice);
        if(choice==='inspect'){
            await show('[data-act=start-demo]');
            await key('Escape');await focused('.metro [data-heading]');
        }
        if(choice==='rest'){await hide('[data-message]');await focused('[data-lead-skipped]')}
        if(choice==='keep'){await show('[data-kept=true]');await focused('[data-lead-answer=inspect]')}
        await replay(choice,await doc());
        if(choice==='keep'){
            await saved();await page.reload();await show('.ui2-hud-save-pill');await enter();
            await show('[data-kept=true]');
            assert.equal(await page.locator('[data-lead-answer]').count(),1);
            await hit('[data-lead-answer=inspect]');await show('[data-act=start-demo]');
            await key('Escape');await focused('[data-lead-answer=inspect]');
            await replay('view kept without a second answer',await doc());
        }
    }
    for(const [name,width,en] of [['success',320,true],['failure',390,false],['breach',1280,true]]){
        await game.importSave(JSON.stringify(data(name)));
        to(168);
        const end=await doc(),report=game.getCityView().lastWeek;
        await open('report-'+name,end,width,en,name!=='failure');await enter();
        await click('[data-week-report] summary');await show('[data-week-cash]');
        assert.ok((await page.locator('[data-week-cash]').innerText()).includes((report.cityCents/100).toFixed(2)));
        assert.equal(await page.locator('[data-week-story]').count(),Number(!!report.story));
        await check('report-'+name,'[data-week-report]');
        if(report.highlight){
            await hit('[data-highlight]');await show('[data-result]');
            await key('Escape');await focused('[data-week-report][open] [data-highlight]');
        }
        await replay(name+' weekly report is read-only',end);
    }
    console.log('PASS');
});
