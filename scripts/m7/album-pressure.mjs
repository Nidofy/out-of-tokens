import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {hash,save,restore} from '../../packages/oot-persistence/dist/index.js';
import {dispatchCommand,getViewModel} from '../../packages/oot-core/dist/index.js';
import {episode,cash} from '../../apps/sim-cli/dist/city-episode.js';
import {game,c,json,store,out,manifest,sha} from './lab.mjs';

const data=json('harness/m7/0190/origins/commands.json');
const log=data.entry.map(i=>data.dictionary[i]);
log.push({type:'campaign',action:'endless',id:'continue'});
let s=game(data.seed,log).state;
const measurements=[];
const before=process.env.M7_BEFORE==='1';
const prior=before?null:json('harness/m7/0190/performance/before.json');
const bytes=x=>Buffer.byteLength(typeof x==='string'?x:JSON.stringify(x));
const route=(board)=>{
    const v=board.view;
    if(v.arena?.halftime)return {type:'arena',action:'play',id:v.arena.halftime.id,move:'greed'};
    if(!v.pending&&v.arena?.info.open&&v.arena.info.qualifier&&!v.arena.info.played){
        const team=v.arena.roster.filter(x=>!x.busy&&x.energy>=16).slice(0,3).map(r=>r.id);
        if(team.length===3)return {type:'arena',action:'enter',cup:'boss',team,tier:'ticket'};
    }
    // Respect the public endless weekly limitation when selecting workers.
    // No edits to state or to the original observation.
    const week=Math.floor(v.absoluteSlot/28)%3;
    const actors=v.actors.map(a=>{
        const version=c.versions.find(r=>r.id===a.version);
        const allowed=week===0?a.price<=8:week===1?a.modes.includes('local'):version.context<=6;
        return allowed?a:{...a,busy:true};
    });
    return cash({...board,view:{...v,actors}});
};
const elapsed=since=>Math.round(performance.now()-since);
let original;
for(let quarter=3;quarter<=22;quarter++){
    const start=performance.now();
    const round=episode(c,{state:s,prefix:log,inSlot:0},quarter*112-s.absoluteSlot,route);
    if(round.reason!=='limit')throw Error(JSON.stringify([round.reason,round.error,round.state.absoluteSlot,round.commands.at(-1)]));
    s=round.state;log.push(...round.commands);
    const progressMs=elapsed(start);
    const arena=s.campaign.arena;
    const album=arena?.album??{};
    const ids=Object.keys(album);
    if(!original&&ids.length)original=album[ids[0]];
    if(original)assert.deepEqual(album[original.match.id],original);
    assert.equal(ids.length,arena?.entries??0);
    const started=performance.now();
    const text=save(c,data.seed,log,s);
    const saveMs=elapsed(started);
    const item={slot:s.absoluteSlot,entries:ids.length,commands:log.length,history:arena?.history.length,
        archive:sha(text),textBytes:bytes(text),albumBytes:bytes(album),progressMs,saveMs,cash:s.cash,state:hash(s)};
    if([3,7,14,22].includes(quarter)){
        const begin=performance.now();
        const recovered=restore(c,text).state;
        item.restoreMs=elapsed(begin);
        assert.equal(hash(recovered),item.state);
        assert.deepEqual(getViewModel(recovered,c).arena.album,album);
    }
    if(prior){
        const sample=prior.measurements[measurements.length];
        for(const key of ['slot','entries','commands','textBytes','albumBytes','state','archive','history'])assert.equal(item[key],sample[key],key);
    }
    measurements.push(item);
    console.log(item.slot,item.entries,item.textBytes,item.albumBytes,progressMs,saveMs,item.restoreMs??'-');
}
assert.equal(s.campaign.arena.history.length,12);
assert(s.campaign.arena.entries>12);
if(prior)assert.equal(hash(log),prior.commandHash);
store(out+(before?'/before.json':'/after.json'),{seed:data.seed,cache:manifest.key,commandHash:hash(log),measurements});
if(process.argv.includes('--browser')){
    const {browserLab,tab,row,slots,assertLayout}=await import('./lab.mjs');
    const text=save(c,data.seed,log,s);
    const command={type:'advance'};
    const result=dispatchCommand(s,command,c);
    assert.equal(result.error,null);
    const expected=save(c,data.seed,[...log,command],result.state);
    const summary={cache:manifest.key,seed:data.seed,slot:s.absoluteSlot,initial:sha(text),autosave:sha(expected)};
    const {GameSession}=await import('../../packages/oot-platform/dist/index.js');
    const session=new GameSession(c,data.seed);
    const started=performance.now();
    await session.importSave(text);
    summary.sessionMs=elapsed(started);
    const {receipts}=session.getExperienceView();
    summary.receipts=receipts.length;
    summary.receiptHash=hash(receipts);
    assert.equal(summary.receipts,739);
    assert.equal(await session.exportSave(),text);
    if(process.argv.includes('--reference')){
        const {compareJournal}=await import('./journal-check.mjs');
        const reference=await compareJournal('endless',data.seed,log);
        assert.equal(reference.receipts,summary.receiptHash);
        assert.equal(reference.archive,summary.initial);
        store(out+'/reference.json',reference);
    }
    await browserLab(async lab=>{
        const view=await tab(lab,{width:390,height:844,rows:[row('auto',text)],go:false});
        const {page,errors,warnings}=view;
        page.setDefaultTimeout(45000);
        try{
            summary.browser=lab.version;
            const wait=async()=>page.locator('.advance-period:enabled').first().waitFor();
            const nav=performance.now();
            await view.start();await wait();
            summary.coldMs=elapsed(nav);
            await page.keyboard.press('4');
            await page.locator('[data-arena-journal]').click();
            const photos=page.locator('[data-keepsake]');
            await photos.first().waitFor();
            summary.photos=await photos.count();
            summary.replays=await page.locator('[data-replay]').count();
            assert.equal(summary.photos,s.campaign.arena.entries);
            assert.equal(summary.replays,12);
            const first=page.locator('[data-keepsake="'+original.match.id+'"]');
            await first.click();
            await page.locator('[data-guest="'+original.end.guest+'"]').waitFor();
            summary.layout=await assertLayout(page);
            assert.equal((await slots(page)).auto.text,text);
            await page.reload();await wait();await page.waitForLoadState('networkidle');
            const action=performance.now();
            await page.locator('.advance-period:enabled').first().click();
            let after;
            for(let i=0;i<480;i++){
                after=(await slots(page)).auto;
                if(after.revision>1&&JSON.parse(after.text).commands.length===log.length+1)break;
                await page.waitForTimeout(50);
            }
            summary.writeMs=elapsed(action);
            assert.equal(sha(after.text),sha(expected));
            assert.equal(hash(restore(c,after.text).state),hash(result.state));
            const append={type:'advance'};
            const b=dispatchCommand(result.state,append,c);
            assert.equal(b.error,null);
            const second=save(c,data.seed,[...log,command,append],b.state);
            const warm=performance.now();
            await page.locator('.advance-period:enabled').first().click();
            for(let i=0;i<480;i++){
                after=(await slots(page)).auto;
                if(after.revision>2&&JSON.parse(after.text).commands.length===log.length+2)break;
                await page.waitForTimeout(50);
            }
            summary.appendMs=elapsed(warm);
            summary.append=sha(after.text);
            assert.equal(summary.append,sha(second));
            assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
            store(out+'/endless-browser.json',{...summary,errors,warnings});
            console.log('Browser',summary);
        }finally{await view.close();}
    });
}
