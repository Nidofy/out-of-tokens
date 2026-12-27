import {browserLab,tab,row,manifest,assertLayout,screenshot,game,json,c,out,store} from './lab.mjs';
import {decide,entry,last} from './cross-cups.mjs';
import {arenaView,dispatchCommand} from '../../packages/oot-core/dist/index.js';
import {inspect,saveState} from './match-tools.mjs';
import assert from 'node:assert/strict';

const d=json('harness/m7/0190/origins/commands.json'),first=d.entry.map(i=>d.dictionary[i]),g0=game(d.seed,first);
const plus=(origin)=>({type:'career',action:'graduate',origin,iron:false});
g0.send(plus('star'));
const cmd={type:'campaign',action:'equip',id:'gpt_sol',target:'none'};
const gear={cmd,xp:g0.state.campaign.relations.gpt_sol.xp,error:dispatchCommand(g0.state,cmd,c).error};
const g=game(d.seed),proofs=[];
const snap=()=>Object.values(arenaView(g.state,c).album).map(r=>r.match.id);
const send=cmd=>{
   if(cmd.type==='advance'&&g.state.absoluteSlot===106&&!g.state.pending){
     const v=arenaView(g.state,c);
     const team=v.roster.filter(r=>!r.busy&&r.energy>=16).map(x=>x.id).slice(0,3);
     const match={...entry('boss','quick'),team};
     g.send(match);
     const play=decide(g,'greed');
     g.send(play);
     proofs.push({match,play,wipe:last(g).end.wipe,after:snap()});
   }
   g.send(cmd);
};
first.forEach(send);
const next=d.runs.find(x=>x.origin==='garage'&&!x.iron);
[...next.shared,...next.paths.independent].map(i=>d.dictionary[i]).forEach(send);
g.send(plus('star'));
const result={seed:d.seed,gear,proofs,album:snap()};

assert.equal(gear.xp,0);
assert.equal(gear.error,null);
assert(proofs.every(r=>r.wipe));
assert.deepEqual(proofs[1].after,proofs.map(r=>r.play.id));
assert.deepEqual(result.album,proofs[1].after);
assert.equal(g.state.runs,3);
const album=arenaView(g.state,c).album;
assert.deepEqual(Object.values(album).map(r=>r.match.run),[1,2]);
await browserLab(async lab=>{
    const v=await tab(lab,{width:390,height:844,english:true,dark:true,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    try{
        await page.locator('.advance-period:enabled').first().waitFor();
        const original=await saveState(page,g);
        await page.keyboard.press('4');
        await page.locator('[data-arena-journal]').click();
        await page.locator('[data-keepsake]').first().waitFor();
        assert.equal(await page.locator('[data-keepsake]').count(),2);
        await page.waitForLoadState('networkidle');
        await page.locator('[data-keepsake]').last().scrollIntoViewIfNeeded();
        await inspect(page,'two-wipes');
        for(const proof of proofs){
            const id=proof.play.id,r=album[id],photo=page.locator('[data-keepsake="'+id+'"]');
            assert.match(await photo.innerText(),new RegExp('Run '+r.match.run+' .*Season 1'));
            await photo.click();
            await page.locator('[data-guest="'+r.end.guest+'"][data-wipe=true]').waitFor();
            const faces=await page.locator('[data-team-photo] [data-appearance]').evaluateAll(xs=>xs.map(x=>x.dataset.appearance));
            assert.deepEqual(faces,r.match.team.players.map(x=>x.look));
            assert.deepEqual(await saveState(page,g),original);
            proof.seen={guest:r.end.guest,faces};
            await page.locator('[data-arena-finish]').click();
        }
        // Check the new origin's starter outside the album, including reload.
        await page.reload();
        await page.locator('.advance-period:enabled').first().waitFor();
        await page.keyboard.press('3');
        await page.getByText(/Weekly plan · Gear/).first().click();
        await page.locator('.m7-tabs button').nth(1).click();
        const socket=page.locator('.m7-equip label').filter({hasText:/Origin slot/}).locator('select');
        assert.equal(await socket.inputValue(),'dsh-1');
        assert.equal(await page.locator('.m7-equip select:enabled').count(),1);
        await socket.scrollIntoViewIfNeeded();await assertLayout(page);
        await screenshot(page,'gifted-socket');
        for(const target of ['none','dsh-1']){
            await socket.selectOption(target);
            g.send({...cmd,target});
            gear[target]=await saveState(page,g);
            assert.equal(await socket.inputValue(),target);
            assert.equal(g.state.campaign.relations.gpt_sol.xp,0);
        }
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        store(out+'/keepsakes.json',{browser:lab.version,cache:manifest.key,...result,commands:g.log,original,errors,warnings});
        console.log(gear,proofs.map(r=>[r.play.id,r.seen]));
    }finally{await v.close();}
});
