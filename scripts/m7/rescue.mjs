// Original roster, same crew, same chapter prefix. The public queue alternates hotspot types.
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {browserLab,tab,screenshot,slots,row,assertLayout,c,store,out,chapter,game} from './lab.mjs';
import {hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {getViewModel} from '../../packages/oot-core/dist/index.js';

const seed=710011,prefix=chapter(seed,2).log,rows=[];
const worker=(character,role='worker')=>({character,role,mode:'local'});
const team=[worker('kimi'),worker('bluewhale'),worker('qwen','reviewer')];
const advance=g=>g.send(g.state.pending?{type:'choose',index:0}:{type:'advance'});
await browserLab(async lab=>{
    for(const n of [1,3]){
        const g=game(seed,prefix),job='handover:'+n;
        const get=x=>x.state.jobs.find(j=>j.id===job);
        while(g.state.absoluteSlot<73+12*n)advance(g);
        g.send({type:'accept',job});g.send({type:'assign',job,team});
        while(get(g).status==='working')advance(g);
        assert.equal(get(g).status,'hotspot');
        const stop=get(g),kind=stop.handover.hotspot;
        assert(stop.progress>stop.work*.25);
        const measure=()=>{
            const stat=[];
            for(const swap of [false,true]){
                const x=game(seed,g.log);
                const crew=swap?[worker('mistral'),...team.slice(1)]:team;
                x.send({type:'assign',job,team:crew});
                assert.equal(get(x).weighted,stop.weighted);
                while(get(x).status==='working')advance(x);
                assert.equal(get(x).status,'review');
                const view=getViewModel(x.state,c).jobs.find(j=>j.id===job);
                const {gross,tier,late,multiplier}=view.settlement;
                assert.equal(late,0);assert.equal(tier,'good');
                x.send({type:'deliver',job});
                assert.equal(get(x).status,'delivered');
                const net=Math.round((gross-view.handover.cost.electricity)*100)/100;
                assert.equal(hash(x.state),hash(restore(c,x.snapshot()).state));
                stat.push({swap,quality:view.quality,speedup:view.handover.speedup,gross,net,multiplier,
                    contributors:get(x).credits,commands:x.log.slice(g.log.length),hash:hash(x.state)});
            }
            assert.equal(stat[1].net>stat[0].net,kind==='loop');
            return stat;
        };
        const measures=measure();
        const v=await tab(lab,{sw:false,rows:[row('auto',g.snapshot())],width:390,height:844,english:n===3,dark:n===3});
        const {page}=v;
        try{
            await page.locator('.advance-period:enabled').waitFor();
            await page.keyboard.press('2');
            await page.locator('[data-job="'+job+'"]').tap();
            const panel=page.locator('.work-brief .handover-note');
            await panel.waitFor();
            const text=await panel.innerText();
            assert.match(text,n===1?/热循环/:/Retry storm/);
            await screenshot(page,'rescue-'+kind);
            const layout=await assertLayout(page);
            if(kind==='retry')await panel.getByRole('button',{name:'Keep crew'}).tap();
            else{
                await page.locator('.work-steps button').nth(1).tap();
                const fields=page.locator('.assignment-team');
                await fields.getByLabel('Kimi 岗位',{exact:true}).selectOption('none');
                await fields.getByLabel('Mistral 岗位',{exact:true}).selectOption('worker');
                await fields.getByLabel('Mistral 模式',{exact:true}).selectOption('local');
                await page.getByRole('button',{name:'确认派遣',exact:true}).tap();
            }
            let saved;
            for(let k=0;k<80;k++){
                const raw=(await slots(page)).auto.text;
                if(JSON.parse(raw).commands.length>g.log.length){saved=raw;break;}
                await page.waitForTimeout(60);
            }
            assert(saved);
            const change=JSON.parse(saved).commands.at(-1);
            assert.equal(change.type,'assign');assert.equal(change.job,job);
            const mirrored=game(seed,[...g.log,change]);
            assert.equal(hash(mirrored.state),hash(restore(c,saved).state));
            assert.equal(get(mirrored).weighted,stop.weighted);
            assert.equal(change.team.some(m=>m.character==='mistral'),kind==='loop');
            while(get(mirrored).status==='working')advance(mirrored);
            const amount=getViewModel(mirrored.state,c).jobs.find(j=>j.id===job).settlement.gross;
            assert.equal(amount,Math.max(...measures.map(m=>m.gross)));
            assert.deepEqual(v.errors,[]);
            rows.push({job,kind,at:g.state.absoluteSlot,progress:stop.progress,weighted:stop.weighted,
                stopHash:hash(g.state),log:g.log.slice(prefix.length),measures,phone:{change,amount,layout,errors:v.errors}});
            console.log(kind,measures.map(x=>[x.speedup,x.gross,x.net]),amount);
        }catch(e){await screenshot(page,'failure-'+kind);throw e;}
        finally{await v.close();}
    }
    store(join(out,'rescue.json'),{browser:lab.version,seed,prefix:'commands.json',team,rows});
});
