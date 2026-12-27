import assert from 'node:assert/strict';
import {browserLab,c,game,json,manifest,out,row,store,tab} from './lab.mjs';
import {entry,decide,last} from './cross-cups.mjs';
import {inspect,saveState,fail} from './match-tools.mjs';
import {arenaView} from '../../packages/oot-core/dist/index.js';
import {hash} from '../../packages/oot-persistence/dist/index.js';

const d=json('harness/m7/0190/origins/commands.json');
const g=game(d.seed);
const filmed=[];
for(const key of d.entry){
    const cmd=d.dictionary[key];
    if(cmd.type==='advance'&&[106,218].includes(g.state.absoluteSlot)&&!g.state.pending){
        const v=arenaView(g.state,c);
        const first=g.state.absoluteSlot===106;
        const available=v.roster.filter(r=>!r.busy&&r.energy>=16).map(r=>r.id);
        const team=first?available.slice(0,3):['minimax','mistral','seedance'];
        g.send({...entry('boss',first?'quick':'ticket'),team});
        g.send(decide(g,'greed'));
        filmed.push(last(g));
    }
    g.send(cmd);
}
assert.equal(g.state.absoluteSlot,225);
assert.equal(g.state.campaign.finale.ending,'independent');
assert.equal(filmed.length,2);
assert(filmed[0].end.wipe&&filmed[0].end.grant);
assert(filmed[1].end.second&&!filmed[1].end.grant);
assert.equal(g.state.campaign.studio.kits.filter(k=>k.id==='antigravity').length,1);
const before=hash(g.state);
g.send({type:'career',action:'graduate',origin:'spectrum',iron:false});
const a=arenaView(g.state,c);
assert.deepEqual(a.album.wipe,filmed[0]);
assert.deepEqual(a.album.clear,filmed[1]);
assert.equal(a.history.length,0);assert.equal(a.entries,0);assert.equal(a.rating,1000);
assert.equal(g.state.campaign.studio.kits.filter(k=>k.id==='antigravity').length,0);
const proofs=[];
await browserLab(async lab=>{
    const v=await tab(lab,{rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    try{
        await page.locator('.advance-period:enabled').first().waitFor();
        const original=await saveState(page,g);
        await page.keyboard.press('4');
        await page.locator('[data-arena-journal]').click();
        await page.locator('[data-keepsake]').first().waitFor();
        assert.equal(await page.locator('[data-keepsake]').count(),2);
        await page.waitForLoadState('networkidle');
        await inspect(page,'honors-next-run');
        for(const r of filmed){
            await page.locator('[data-keepsake="'+r.match.id+'"]').click();
            await page.locator('[data-guest="'+r.end.guest+'"]').waitFor();
            await page.waitForLoadState('networkidle');
            const ids=await page.locator('[data-team-photo] [data-appearance]').evaluateAll(xs=>xs.map(x=>x.dataset.appearance));
            assert.deepEqual(ids,r.match.team.players.map(x=>x.look));
            const file='archived-season-'+r.match.season;
            await inspect(page,file);
            const replay=await saveState(page,g);
            assert.deepEqual(original,replay);
            proofs.push({slot:r.match.slot,season:r.match.season,rating:r.rating,seedRank:r.match.seedRank,
                wipe:r.end.wipe,won:r.won,guest:r.end.guest,prizes:r.prizes,actors:ids,replay});
            await page.locator('[data-arena-finish]').click();
        }
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        store(out+'/two-seasons.json',{browser:lab.version,key:manifest.key,seed:d.seed,before,commands:g.log,
            ending:'independent',graduatedAt:225,origin:'spectrum',proofs,errors,warnings});
        console.log('Two seasons',proofs.map(p=>[p.slot,p.won,p.guest,p.actors]));
    }catch(e){await fail(v,'honors',e);}finally{await v.close();}
});
