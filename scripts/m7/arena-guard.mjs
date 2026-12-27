import assert from 'node:assert/strict';
import {browserLab,game,json,manifest,opening,tab,row,store,out,screenshot,c} from './lab.mjs';
import {arenaView,dispatchCommand,liquidCash} from '../../packages/oot-core/dist/index.js';
import {entry,decide,last,advance,startAt,selected} from './cross-cups.mjs';
import {saveState,enroll,halfReady,inspect,fail} from './match-tools.mjs';

async function debt(lab){
    const g=opening(730098,54);
    g.send({type:'loan',amount:600});
    const v=await tab(lab,{width:390,height:844,rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    try{
        const fetched=new Set();
        page.on('request',r=>{
            const stage=new URL(r.url()).pathname.match(/art\/arena\/stages\/arena-stage-(\w+)\.webp$/);
            if(stage)fetched.add(stage[1]);
        });
        const cmd=entry('bridge','local');
        const forecast=arenaView(g.state,c);
        const rejected=dispatchCommand(g.state,entry('bridge','full'),c);
        assert.equal(rejected.error,'ARENA_CASH');assert.equal(rejected.state,g.state);
        await enroll(page,cmd);
        assert.deepEqual([...fetched],[]);
        const full=page.locator('[data-tier=full]');
        assert(await full.isDisabled());
        assert.match(await full.innerText(),/-1\.62/);
        const quote=await page.locator('.arena-account').innerText();
        assert.match(quote,/本金/);assert.match(quote,/597\.6/);
        await full.scrollIntoViewIfNeeded();await inspect(page,'sunday-gate');
        await page.locator('[data-enter-arena]').click();g.send(cmd);
        await halfReady(page);const half=await saveState(page,g);
        await page.locator('.arena-shell .dialog-head button').first().click();
        const advanceBtn=page.locator('.advance-period').first();
        assert(await advanceBtn.isDisabled());
        const why=await advanceBtn.innerText();
        assert.match(why,/返回擂台/);
        await page.getByText('已报名，经营时钟暂停。',{exact:true}).first().waitFor();
        await screenshot(page,'halftime-lock');
        await page.locator('[data-arena-chip]').click();
        await halfReady(page);
        assert.deepEqual(await saveState(page,g),half);
        await page.locator('[data-move=guard]').click();g.send(decide(g,'guard'));
        await page.locator('[data-arena-finish]').waitFor();
        const end=await saveState(page,g);
        assert.deepEqual([...fetched],['bridge']);
        await page.locator('.arena-shell .dialog-head button').first().click();
        for(let i=0;i<2;i++){
            await page.locator('.advance-period:enabled').first().click();
            g.send(advance);
            await saveState(page,g);
        }
        const state=g.state;
        assert.equal(state.absoluteSlot,56);assert(state.debtPaid);
        assert.equal(liquidCash(state),last(g).match.bill.monday);
        assert.equal(liquidCash(state),142.38);
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        return {stages:[...fetched],seed:state.seed,commands:g.log,half,end,why,quote,
            forecast:forecast.cash,tiers:forecast.fees,refused:rejected.error,
            actual:{balance:state.cash,liquid:liquidCash(state),loan:state.loan,slot:state.absoluteSlot,ledger:state.ledger.slice(-3)},
            errors,warnings};
    }catch(e){
        await fail(v,'gate',e);
    }finally{await v.close();}
}
async function goals(lab,pair){
    const d=json('harness/m7/0190/validation/commands.json');
    const g=pair?game(d.seed,[...d.entry.map(i=>d.dictionary[i]),{type:'career',action:'graduate',origin:'audit',iron:false}]):
        startAt(selected('block'));
    while(g.state.absoluteSlot<50)g.send(g.state.pending?{type:'choose',index:0}:advance);
    const cmd=entry('soccer');
    if(pair)cmd.team=['claude_opus','claude_haiku'];
    const move=pair?'link':'wing',key=pair?'counter':'twice';
    const v=await tab(lab,{width:pair?1280:390,height:pair?720:844,still:false,english:!pair,dark:!pair,
        rows:[row('auto',g.snapshot())]});
    const {page,errors,warnings}=v;
    try{
        await enroll(page,cmd);
        await page.locator('[data-enter-arena]').click();g.send(cmd);
        await halfReady(page);
        const match=g.state.campaign.arena.active.match;
        assert.equal(match.board.shape,'block');
        await page.locator('[data-move='+move+']').click();g.send(decide(g,move));
        const shots=[];
        for(const i of [0,1]){
            const svg=page.locator('svg[data-drive="'+i+'"]');
            await svg.waitFor();
            const shot=await svg.getAttribute('data-shot');
            const tally=i===0?(pair?'1-0':'0-1'):pair?'1-1':'0-2';
            await svg.locator('[data-tally="'+tally+'"]').waitFor();
            assert.equal(shot,i===0&&pair?'home':'away');
            const hud=await page.locator('.arena-score').getAttribute('data-score');
            assert.equal(hud,pair?(i===0?'2-0':'2-1'):(i===0?'1-1':'1-2'));
            shots.push({shot,tally,hud});
            await screenshot(page,key+'-goal-'+i);
        }
        await page.locator('[data-arena-finish]').waitFor();
        const finished=await saveState(page,g);
        await inspect(page);
        const report=last(g);
        assert.equal(report.end.goals,pair?1:0);
        assert.equal(report.end.conceded,pair?1:2);
        assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
        return {seed:g.state.seed,cmd,move,shots,finished,report,errors,warnings};
    }catch(e){
        await fail(v,key,e);
    }finally{await v.close();}
}
await browserLab(async lab=>{
    const test=await debt(lab);
    console.log(test.why,test.actual);
    const result={key:manifest.key,browser:lab.version,test};
    store(out+'/debt-guard.json',result);
    for(const pair of [true,false]){
        const row=await goals(lab,pair);console.log(row.shots);
        store(out+'/'+(pair?'counter':'twice')+'.json',{key:manifest.key,browser:lab.version,row});
    }
});
