// Exercise the actual static report buttons in small touch-enabled viewports.
// Only synthetic input and the disposable browser's local download are used.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {browserLab,out,row,tab,store,assertLayout,waitForAutosave,screenshot,slots,c} from '../../../../scripts/m7/lab.mjs';
import {moves} from '../../../../scripts/m7/release-examples.mjs';
import {verifyPackage} from '../../../../scripts/m7/verify-package.mjs';
import {hash,restore} from '../../../../packages/oot-persistence/dist/index.js';
import {dispatchCommand} from '../../../../packages/oot-core/dist/index.js';
const folder=process.argv[2]??'../artifacts/0.20.1',report=verifyPackage(folder);
const raw=readFileSync(join(folder,report.name,'examples/boss-partners.json'),'utf8');
const {state}=restore(c,raw),id=state.campaign.arena.active.match.id,move=moves['boss-partners'];
const expected=dispatchCommand(state,{type:'arena',action:'play',id,move},c);
assert.equal(expected.error,null);
const rows=[];
await browserLab(async lab=>{
    assert.equal(lab.host.use(join(folder,report.name,'web')).key,report.cacheKey);
    for(const [width,height] of [[320,568],[568,320],[844,390]])for(const english of [false,true]){
        const screen=await tab(lab,{width,height,dark:width===320,english,touch:true,rows:[row('auto',raw)]});
        const {page,errors,warnings}=screen;
        try{
            await page.locator('[data-move='+move+']:enabled').tap();
            await page.locator('.arena-strip').waitFor();
            await page.waitForLoadState('networkidle');
            await waitForAutosave(page,hash(expected.state));
            const before=(await slots(page)).auto.text;
            await assertLayout(page);
            const buttons=page.locator('.arena-foot-actions');
            const poster=buttons.locator('[data-share-poster="arena"]'),honors=buttons.locator('[data-arena-finish]');
            const bounds=await buttons.boundingBox();
            await buttons.scrollIntoViewIfNeeded();
            await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
            const measured=await buttons.locator('button').evaluateAll(list=>list.map(el=>{
                const b=el.getBoundingClientRect();
                const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
                return {text:el.innerText.trim(),width:b.width,height:b.height,
                    centerHit:hit!==null&&el.contains(hit),margin:Math.min(b.left,b.top,innerWidth-b.right,innerHeight-b.bottom)};
            }));
            assert.equal(measured.length,2);
            assert.ok(measured.every(b=>b.centerHit&&b.margin>=0),JSON.stringify(measured));
            if(english)await screenshot(page,'actions-'+width);
            const [download]=await Promise.all([page.waitForEvent('download'),poster.tap()]);
            assert.equal(await download.failure(),null);
            const filename=download.suggestedFilename(),png=readFileSync(await download.path());
            assert.match(filename,/^out-of-tokens-arena-boss-day\d+\.png$/);
            assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
            assert.equal(png.subarray(12,16).toString(),'IHDR');
            const size=[png.readUInt32BE(16),png.readUInt32BE(20)];
            assert.deepEqual(size,[1200,675]);
            assert.equal(png.subarray(-8,-4).toString(),'IEND');
            await honors.tap();
            await page.locator('.arena-hall .arena-shelf').waitFor();
            await assertLayout(page);
            assert.equal(await page.locator('.arena-hall .arena-shelf>div').count(),5);
            assert.equal((await slots(page)).auto.text,before);
            assert.deepEqual([...errors,...warnings],[]);
            rows.push({width,height,english,buttons:measured,initialFooterBottom:bounds.y+bounds.height,
                filename,size,pngBytes:png.length,pngHash:createHash('sha256').update(png).digest('hex'),
                honors:5,unchanged:true,stateHash:hash(expected.state)});
            console.log(width,height,english,filename,png.length,'honors 5');
        }catch(error){
            await screenshot(page,'failed-actions-'+width+'-'+english);
            throw error;
        }finally{await screen.close();}
    }
    assert.equal(rows.length,6);
    assert.deepEqual(lab.host.requests.filter(r=>r.status!==200),[]);
    store(join(out,'actions.json'),{channel:process.env.M7_CHANNEL??'chrome',browser:lab.version,
        key:report.cacheKey,zipSHA256:report.zipSHA256,rows});
});
