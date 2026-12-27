import assert from 'node:assert/strict';
import {browserLab,out,row,store,screenshot,tab,manifest} from './lab.mjs';
import {create,find,enterFor} from './seasons.mjs';
import {last,decide} from './cross-cups.mjs';
import {saveState,enroll,halfReady,ready,observe,inspect,watch,fail} from './match-tools.mjs';

const cases=[
    ['machine','greed',390,'still','en',true,'offline'],
    ['partners','combo',1280,'full','zh',false],
    ['machine','greed',1280,'full','zh',true],
    ['machine','greed',390,'skip','zh',false],
    ['machine','ward',390,'still','zh',true],
    ['moon','greed',390,'still','en',false],
    ['swap','switch',390,'full','en',true],
    ['swap','bait',1280,'still','zh',true],
    ['bait','bait',390,'still','zh',false],
    ['hold','fort',1280,'still','en',false],
    ['cut','cut',1280,'full','en',false],
    ['diagonal','cut',390,'still','en',true],
    ['corner','edge',390,'still','zh',true],
    ['sprint','dash',1280,'still','zh',false],
    ['knockout','dash',390,'full','zh',false]
];
async function test(lab,[story,move,width,mode,locale,dark,network]){
    const fixture=find(story);
    const g=create(fixture);
    const cmd=enterFor(fixture);
    const key=[story,move,width,mode].join('-');
    const disconnected=network==='offline';
    const v=await tab(lab,{width,height:width===390?844:720,dark,english:locale==='en',
        still:mode==='still'&&!disconnected,rows:[row('auto',g.snapshot())]});
    const {page,ctx,errors,warnings}=v;
    const result={key,story,cmd,width,mode,locale,dark,disconnected,seed:g.state.seed,checks:{}};
    const shot=async(label,photo=true)=>result.checks[label]=await inspect(page,photo?key+'-'+label:null);
    const files=new Set();
    page.on('request',req=>{
        if(req.url().includes('/art/arena/'))files.add(new URL(req.url()).pathname.split('/art/arena/').at(-1));
    });
    const stages=()=>[...files].filter(f=>f.startsWith('stages/'));
    try{
        if(disconnected)await page.emulateMedia({reducedMotion:'reduce'});
        await enroll(page,cmd);
        await shot('enter',disconnected||story==='diagonal'||story==='swap'&&width===1280);
        assert.deepEqual(stages(),[]);
        await page.locator('[data-enter-arena]').click();g.send(cmd);
        await halfReady(page);
        result.half=await saveState(page,g);
        assert.deepEqual(stages(),['stages/arena-stage-'+cmd.cup+'.webp']);
        if(story==='diagonal')assert.match(await page.locator('[data-move=cut]').innerText(),/Split the diagonal/);
        if(cmd.cup==='tactics')assert.equal(await page.locator('[data-guest]').count(),0);
        await shot('half',mode!=='skip'&&story!=='moon'&&story!=='sprint');
        if(disconnected||cmd.cup==='tactics'&&mode==='full'){
            if(disconnected){
                await ctx.setOffline(true);
                lab.host.setOnline(false);
            }
            await page.reload();await ready(page);await halfReady(page);
            result.reloaded=await saveState(page,g);
            assert.deepEqual(result.reloaded,result.half);
        }
        await observe(page);
        await page.locator('[data-move='+move+']').click();g.send(decide(g,move));
        result.film=await watch(page,key,mode);
        result.finished=await saveState(page,g);
        const report=last(g),end=report.end;
        result.expected={cup:end.cup,move,home:end.home,away:end.away,won:report.won,basin:report.basin};
        assert.equal(await page.locator('[data-score]').getAttribute('data-score'),end.home+'-'+end.away);
        if(cmd.cup==='boss'){
            assert.equal(await page.locator('[data-guest]').getAttribute('data-guest'),end.guest);
            assert.equal(await page.locator('[data-team-photo] .m7-pawn').count(),3);
            result.guest=end.guest;
        }
        await page.waitForLoadState('networkidle');
        await shot('receipt',mode!=='skip');
        if(disconnected){
            const missing=await page.locator('.arena-monogram').count();
            result.offlineName=await page.locator('.arena-unmask-top b').innerText();
            result.offlinePortrait=missing===0;
            lab.host.setOnline(true);await ctx.setOffline(false);
            await page.locator('img.arena-reveal').waitFor();
            await page.waitForLoadState('networkidle');
            await shot('revealed');
        }
        await page.locator('[data-arena-finish]').click();
        await page.locator('[data-replay]').first().waitFor();
        await page.waitForLoadState('networkidle');
        if(cmd.cup==='boss'){
            await shot('honors',disconnected||story==='partners');
            assert.equal(await page.locator('[data-keepsake]').count(),1);
            await page.locator('[data-keepsake]').first().click();
            await page.locator('.arena-film').waitFor();
            if(mode==='full')await page.locator('[data-skip-arena]').click();
            await page.locator('[data-arena-finish]').waitFor({timeout:21000});
            assert.deepEqual(await saveState(page,g),result.finished);
        }
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        console.log(key,result.film.ms,end.home,end.away,result.checks.receipt.hud.scroll,errors.length,warnings.length);
        return {...result,errors,warnings,stages:stages()};
    }catch(e){
        store(out+'/'+key+'-failure.json',{...result,error:String(e),errors,warnings});
        await fail(v,key,e);
    }finally{
        lab.host.setOnline(true);
        await v.close();
    }
}
await browserLab(async lab=>{
    const rows=[];
    const filter=process.env.M7_CASE;
    for(const spec of cases){
        if(!filter||new RegExp(filter).test(spec.join('-')))rows.push(await test(lab,spec));
    }
    if(!filter){
        const versions=rows.filter(r=>r.story==='machine'&&r.expected.move==='greed');
        assert.equal(versions.length,3);
        for(const phase of ['half','finished'])assert.equal(new Set(versions.map(x=>x[phase].raw)).size,1);
        assert.equal(versions.find(r=>r.disconnected).offlinePortrait,false);
    }
    store(out+'/season-ui.json',{key:manifest.key,browser:lab.version,rows});
});
