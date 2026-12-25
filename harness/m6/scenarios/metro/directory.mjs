import {assert,json,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved,start as old} from '../../R15/4d521b0/web-01/surface.mjs';
import {join} from 'node:path';
const root='harness/m6/scenarios/metro/';
const start=json(root+'start.json');
const sizes=[[390,844],[560,800],[619,800],[620,800],[680,900],[844,390],[1280,720],[1920,1080],[2560,1080]];
const shot=async name=>{if(process.env.METRO_SHOTS)await page.screenshot({path:join(process.env.METRO_SHOTS,name+'.png')})};
async function compareOrder(){
    const order=()=>page.locator('[data-org]').evaluateAll(rows=>rows.map(r=>r.dataset.org));
    const before=await order(),expected=(await saved()).stateHash;
    assert.equal(before.length,10);
    assert.equal(new Set(before).size,10);
    assert.equal(await page.locator('[data-district]').count(),3);
    await click('[data-directory-mode=list]');
    assert.deepEqual(await order(),before);
    await click('[data-directory-mode=districts]');
    assert.deepEqual(await order(),before);
    await click('[data-show-campus]');await show('.map-dialog');
    await click('.map-dialog [data-open-city]');await show('.metro');
    assert.equal((await saved()).stateHash,expected);
}
async function map(english,art){
    await fresh('atlas-'+english,[entry('auto',json(root+'success.json'))],{english,art});
    await key('m');await show('.map-dialog');
    const records=[];
    for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        const result=await page.locator('.map-dialog').evaluate(async box=>{
            const bg=box.querySelector('.ui2-town-map-bg');
            await bg?.decode().catch(()=>{});
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
            const sign=box.querySelector('[data-metro-sign]');
            const pins=[...box.querySelectorAll('.ui2-map-pin')];
            const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round)};
            sign?.scrollIntoView({block:'center'});
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
            const b=sign?.getBoundingClientRect();
            return {pins:pins.map(rect),sign:sign&&rect(sign),hit:b?sign.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)):false};
        });
        assert.equal(result.pins.length,4);
        if(!art||width<620||height<500)assert.equal(result.sign,null);
        if(result.sign){
            const [x,y,w,h]=result.sign;
            assert.ok(w>=44&&h>=44&&result.hit,JSON.stringify({width,height,result}));
            for(const [l,t,p,q] of result.pins)assert.ok(x+w+4<l||x>l+p+4||y+h+4<t||y>t+q+4);
        }
        records.push({width,height,...result});
        if(width===1280)await shot('map-'+english);
    }
    console.log(JSON.stringify({english,art,records}));
    if(art){
        await show('[data-metro-sign]');
        await page.locator('[data-metro-sign]').focus();await key('Enter');
    }else await click('[data-open-city]');
    await show('.metro');await compareOrder();
    await page.setViewportSize({width:1280,height:720});await shot('districts-'+english);
    for(const [width,height] of sizes){
        await page.setViewportSize({width,height});
        const errors=await page.locator('.metro-dialog').evaluate(box=>{
            const body=box.querySelector('.system-body');
            const rows=[...box.querySelectorAll('button,summary,select')].filter(e=>e.getClientRects().length);
            return [...(body.scrollWidth>body.clientWidth+1?['overflow']:[]),...rows.flatMap(el=>{
                const b=el.getBoundingClientRect();
                return b.width<43.99||b.height<43.99?[el.outerHTML.slice(0,140)]:[];
            })];
        });
        assert.deepEqual(errors,[],String(width));
        if(width===390)await shot('mobile-'+english);
    }
    await key('Escape');await hide('.metro');
    await replay('navigate without command',json(root+'success.json'));
}
await run(async()=>{
    assert.notEqual(old.contentHash,start.contentHash);
    await map(false,true);await map(true,false);
    await fresh('restore-focus',[entry('auto',start)]);
    await enter();
    const org='.metro-orgs [data-org=book-house]',item=org+' [data-tender]';
    const press=async sel=>{await page.locator(sel).first().focus();await key('Enter')};
    await press(org+' summary');await show(item);await press(item);
    await field('first','kimi');await key('Escape');
    await show(item+':focus');
    await press('[data-show-campus]');await show('[data-cancel]:focus');
    await key('Escape');await show('[data-show-campus]:focus');
    await show(item);await press(item);assert.equal(await page.inputValue('[data-field=first]'),'kimi');
    await advance(2);await field('focus','coffee-chat');await act('scout');await act('directory');
    await show('.metro-tasks');
    assert.equal(await page.locator('.metro-tasks [data-tender]').count(),1);
    assert.equal(await page.locator('.metro-tasks .metro-due').count(),2);
    const active=await page.locator('.metro-tasks').innerText();
    assert.match(active,/拜访客户/);assert.doesNotMatch(active,/尽调返回|来信与历史/);
    await replay('one active tender, two deadlines');
    await fresh('tea',[entry('auto',json(root+'success.json'))]);
    await enter();await advance(5);await click('[data-tender="city:1:2"]');
    assert.match(await page.locator('.metro-detail').innerText(),/云端或本地/);
    await click('.metro-language');
    const englishTea=await page.locator('.metro-detail').innerText();
    assert.match(englishTea,/Cloud or local/);assert.match(englishTea,/Min\. 1 person/);
    assert.doesNotMatch(englishTea,/cloud-or-local/);await replay('bilingual tea');
    await fresh('research',[entry('auto',start)]);
    await enter();await click('[data-tender="city:1:1"]');await advance(2);
    for(const focus of ['coffee-chat','market-research']){
        await field('focus',focus);await act('scout');await advance(1);
        await show('[data-report="'+focus+'"]');
    }
    await shot('reports');
    await replay('two reports');
    await page.reload();await enter();await click('[data-tender="city:1:1"]');
    assert.equal(await page.locator('[data-report]').count(),2);
    await page.route('**/art/portraits/**bluewhale*',r=>r.fulfill({status:404,body:''}));
    await page.reload();await enter();await click('[data-tender="city:1:1"]');
    const face='.metro-sheet:not(.metro-brief) .metro-pair img.metro-face';
    await page.waitForSelector(face,{state:'detached'});
    await page.unroute('**/art/portraits/**bluewhale*');
    for(const id of ['qwen','bluewhale']){
        await field('first',id);
        await page.waitForFunction(([selector,id])=>[...document.querySelectorAll(selector)].some(i=>i.src.includes(id)&&i.naturalWidth>0),[face,id]);
    }
    await fresh('sealed-price',[entry('auto',start)],{english:true,art:true});
    const detail=async()=>{await enter();await click('[data-tender="city:1:1"]')};
    await detail();await advance(2);await field('first','kimi');
    await act('start-demo');await advance(5);await field('price','900');
    await act('submit-bid');await show('[data-act=revise-bid]');
    const before=await replay('sealed 900');
    await page.reload();await detail();await show('[data-act=revise-bid]');
    assert.equal(await page.locator('[data-field=price] [aria-pressed=true]').getAttribute('data-option'),'900');
    assert.ok(await page.locator('[data-act=revise-bid]').isDisabled());
    await replay('sealed 900 reloaded',before);
    await field('price','1000');await act('revise-bid');
    const after=await replay('explicit revision');
    assert.equal(after.commands.length,before.commands.length+1);
    assert.equal(after.commands.at(-1).pricePermille,1000);
    console.log('PASS');
});
