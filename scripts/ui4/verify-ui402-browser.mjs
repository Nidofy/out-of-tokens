// Run from the repository root after pnpm check. No profile, real saves or
// archived release required. Each case starts at a replayed public prefix.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {browserLab,c,game,chapter,tab,row,json,manifest,out,slots,store,assertLayout,screenshot} from '../m7/lab.mjs';
import {getViewModel,engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,restore} from '../../packages/oot-persistence/dist/index.js';
import {episode} from '../../apps/sim-cli/dist/city-episode.js';
import {policyFor} from '../../apps/sim-cli/dist/city-market-policy.js';
import {studioLayout,rosterLayout,bookLayout,portraitLayout,metroLayout,ringLayout,center} from './ui402-layout.mjs';

const channel=process.env.M7_CHANNEL??'chrome';
assert.ok(['chrome','msedge'].includes(channel));
const {seed,entry,dictionary}=json('harness/m7/0190/origins/commands.json');
const at=n=>game(seed,entry.slice(0,n).map(k=>dictionary[k]));
const advance={type:'advance'},phone={width:390,height:844,touch:true};
function workshop(n){
    const g=chapter(seed,n);
    if(g.state.campaign.scene!=='workshop')g.send({type:'campaign',action:'visit',id:'workshop'});
    return g;
}
function hearing(){
    const g=workshop(2);
    const run=episode(c,{state:g.state,prefix:g.log,inSlot:0},110,policyFor('intel'));
    const i=run.commands.findIndex(x=>x.action==='defend-round');
    assert.equal(run.commands[i].tenderId,'city:1:1');
    const result=game(seed,[...g.log,...run.commands.slice(0,i)]);
    assert.equal(result.log.length,258);
    return result;
}
const job='0-0';
function start(mode){
    return game(seed,[{type:'accept',job},{type:'assign',job,team:[
        {character:'bluewhale',role:'worker',mode:'cloud'},{character:'llama',role:'worker',mode},
        {character:'qwen',role:'reviewer',mode:'local'}]}]);
}
const late=workshop(4),six=game(seed,late.log),trial=hearing();
const scout=game(seed,trial.log.slice(0,trial.log.findIndex(cmd=>cmd.action==='scout')+1));
assert.equal(scout.log.at(-1).actorId,'kimi');
assert.equal(late.log.length,716);
six.send({type:'campaign',action:'software',id:'multiagent'});
const edge=start('local');
for(let i=0;i<5;i++)edge.send(advance);
edge.send({type:'choose',index:0});
edge.send(advance);
const dock=(p,i)=>p.locator('.studio-dock button').nth(i).click();
async function desk(p,group,id){
    await dock(p,1);
    await p.locator('.commission-tabs button').nth(group).click();
    await p.locator('.commission-card[data-job="'+id+'"]').click();
    await p.locator('.work-confirm').waitFor();
}
async function tech(p){
    await dock(p,2);
    await p.locator('.stage-hub[open] [role=tablist] button:visible').nth(2).click();
    await p.locator('[data-sw-node]').first().waitFor();
}
const pause=p=>p.waitForTimeout(250);
const autosave=async p=>JSON.parse((await slots(p)).auto.text);
const stats=s=>({cash:s.cash,rp:s.campaign.research,slot:s.absoluteSlot});
async function hold(p,button){
    await center(button);
    const point=await button.evaluate(b=>{
        const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        if(b.disabled||!b.contains(document.elementFromPoint(x,y)))throw Error('Touch target is not reachable');
        return {x,y};
    });
    const session=await p.context().newCDPSession(p);
    try{
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        await p.waitForTimeout(500);
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await session.detach();}
}
const report={channel,engineVersion,key:manifest.key,core:manifest.coreBytes,full:manifest.fullBytes,worstWarm:manifest.largestWarm,cases:[]};
assert.ok(report.core<=6200000&&report.worstWarm<=4500000);
const failures=[];
const filter=process.argv[2]&&new RegExp(process.argv[2]);
await browserLab(async lab=>{
    const {host}=lab;
    report.browser=lab.version;
    async function run(name,source,options,test){
        if(filter&&!filter.test(name))return;
        const g=source&&game(seed,source.log);
        const v=await tab(lab,{sw:false,go:false,...options,rows:g?[row('auto',g.snapshot())]:[]});
        const {page:p,errors}=v;
        const record={name,errors,checks:[]};
        const csp=[];
        await p.exposeFunction('reportPolicyViolation',message=>csp.push(message));
        await p.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.reportPolicyViolation(e.violatedDirective)));
        const check=async expected=>{
            const before=stats(g.state);
            if(expected)g.send(expected);
            for(let i=0;expected&&i<80;i++){
                if((await autosave(p)).commands.length>=g.log.length)break;
                await p.waitForTimeout(60);
            }
            // Allow both deferred writes and a possible second synthetic click.
            await p.waitForTimeout(expected?220:650);
            const raw=(await slots(p)).auto.text,save=JSON.parse(raw);
            assert.equal(save.commands.length,g.log.length,name+' command count');
            if(expected)assert.deepEqual(save.commands.at(-1),expected);
            assert.equal(hash(save.commands),hash(g.log));
            const state=restore(c,raw).state;
            assert.equal(save.stateHash,hash(g.state));
            assert.equal(hash(state),save.stateHash);
            assert.deepEqual(stats(state),stats(g.state));
            if(!expected)assert.deepEqual(stats(state),before);
            record.checks.push({expected:expected??null,count:g.log.length,before,after:stats(state),hash:save.stateHash});
            return state;
        };
        try{
            const offset=host.requests.length;
            await v.start();
            if(options.sw)await p.locator('.studio-app[data-outfits-ready=true]').waitFor({timeout:20000});
            await pause(p);
            await test({p,v,g,record,check,offset});
            record.layout=await assertLayout(p);
            assert.deepEqual(errors,[]);
            assert.deepEqual(csp,[]);
            record.csp=csp;
            record.ok=true;
            console.log('PASS',name);
        }catch(e){
            failures.push(name);
            record.failure=e.stack.slice(0,1600);
            console.error('FAIL',name,record.failure.slice(0,740),errors.slice(0,2));
            await screenshot(p,'failed-'+name).catch(()=>{});
        }finally{
            host.setOnline(true);
            await v.close();
            report.cases.push(record);
        }
    }
    for(const [name,source] of [['new',null],['chapter4',late]]){
        await run('offline-'+name,source,{sw:true},async({p,v,record,offset})=>{
            await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
            await p.waitForLoadState('networkidle');
            const reqs=host.requests.slice(offset);
            const first={bytes:reqs.reduce((sum,r)=>sum+r.bytes,0),calls:reqs.length,
                files:new Set(reqs.map(r=>r.file)).size,failed:reqs.filter(r=>r.status!==200)};
            assert.deepEqual(first.failed,[]);
            assert.ok(!reqs.some(r=>r.file.startsWith('art/ui4/')));
            const keys=await p.evaluate(async key=>(await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname.slice(1)),manifest.key);
            assert.deepEqual(manifest.coreAssets.filter(f=>!keys.includes(f)),[]);
            const before=(await slots(p)).auto?.text;
            host.setOnline(false);
            await v.ctx.setOffline(true);
            const response=await p.reload();
            assert.ok(response.fromServiceWorker()&&response.ok());
            await v.ready();
            await p.locator('.advance-period:enabled').first().waitFor();
            await dock(p,1);
            await p.locator('.commission-tabs button').nth(source?0:1).click();
            await p.locator('.commission-card:visible').first().click();
            await p.locator('.work-confirm').waitFor();
            await p.waitForLoadState('networkidle');
            assert.equal((await slots(p)).auto?.text,before);
            Object.assign(record,{first,cached:keys.length,offlineReload:true,commands:before?JSON.parse(before).commands.length:0});
            if(!source)report.first=first;
        });
    }
    for(const inspect of [false,true])await run('01-event-'+inspect,at(11),{},async({p,check})=>{
        await dock(p,1);
        if(inspect){
            await p.locator('[data-inspect-toggle]').click();
            assert.equal(await p.locator('[data-inspect-toggle]').getAttribute('aria-pressed'),'true');
        }
        await p.mouse.move(8,7);
        await p.keyboard.press('3');
        await p.locator('.stage-hub-advance:enabled').click();
        await check(advance);
        await p.locator('.ui4-option-blade').first().click();
        await check({type:'choose',index:0});
    });
    for(const [type,n,id] of [['accept',2,'0-4'],['deliver',13,job]]){
        await run('05-inspect-'+type,at(n),phone,async({p,check})=>{
            await desk(p,type==='accept'?1:0,id);
            const btn=p.locator('.work-confirm .primary'),toggle=p.locator('[data-inspect-toggle]');
            assert.match(await btn.innerText(),type==='accept'?/接取/:/盖章验收/);
            if(type==='accept'){await hold(p,btn);await check();}
            await toggle.tap();
            assert.equal(await toggle.getAttribute('aria-pressed'),'true');
            await btn.tap();
            await check();
            await toggle.tap();
            assert.equal(await toggle.getAttribute('aria-pressed'),'false');
            await btn.tap();
            await check({type,job:id});
        });
    }
    for(const i of [0,1])await run('03-07-preview-'+i,at(12),{},async({p,check,record})=>{
        const opts=p.locator('.ui4-option-blade');
        await opts.first().waitFor();
        await p.keyboard.press(String(2-i));
        await opts.nth(i).hover();
        await pause(p);
        record.armed=await opts.nth(i).evaluate(el=>el===document.activeElement&&el.dataset.previewTarget==='true');
        assert.ok(record.armed,'preview and keyboard target must match');
        await check();
        await p.keyboard.press('Enter');
        const state=await check({type:'choose',index:i});
        assert.equal(state.jobs.find(j=>j.id===job).quality,i?59.48:66.48);
        await desk(p,0,job);
        await p.locator('.ui3-review-seal-card .ui3-forecast-detail-btn').click();
        record.breakdown=await p.locator('.ui3-review-seal-card .ui3-inline-breakdown').innerText();
        if(i)assert.match(record.breakdown,/事件[^\n]*[-−]7/);
    });
    await run('07-threshold',edge,{},async({p,g,record})=>{
        assert.equal(g.state.jobs.find(j=>j.id===job).quality,59.62);
        await desk(p,0,job);
        const seal=p.locator('.ui3-review-seal-card .ui2-seal-core');
        record.score=await seal.locator('strong').innerText();
        assert.equal(record.score,'59.62');
        assert.match(await seal.innerText(),/返工/);
    });
    for(const action of ['chat','advance'])await run('06-scope-'+action,at(14),{},async({p,check})=>{
        await desk(p,1,'4-0');
        await p.locator('.ui4-theater-expand-btn').click();
        await p.locator('.ui4-option-blade').first().waitFor();
        // A visible theater must have its keyboard handling ready on the first frame.
        // Keep the key pair consecutive, without sleeps or focus retries.
        await p.keyboard.press('2');
        await p.keyboard.press('Enter');
        await check({type:'scope',job:'4-0',option:'small'});
        await p.locator('.ui4-cinematic-theater').waitFor({state:'hidden'});
        assert.equal(await p.locator('.studio-app').getAttribute('data-panel'),'jobs');
        const next=p.locator('.advance-period:visible').first();
        assert.ok(await next.isEnabled());
        if(action==='chat'){
            await p.keyboard.press('c');
            await p.locator('.ui2-messenger-dialog[open]').waitFor();
            await check();
        }else{
            await next.click();
            await check(advance);
        }
    });
    await run('03-11-defense',trial,{width:844,height:390,english:true},async({p,record,check})=>{
        await dock(p,1);
        await p.locator('.metro-entry:visible').click();
        await p.locator('.ui3-landmark-envelope[data-tender="city:1:1"]').click();
        const opts=p.locator('.ui4-option-blade');
        await opts.first().waitFor();
        await p.mouse.move(4,4);
        await pause(p);
        record.answers=await opts.evaluateAll(list=>list.map(b=>{
            const r=b.getBoundingClientRect();
            return {disabled:b.disabled,label:b.innerText,hit:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
        }));
        assert.deepEqual(record.answers.map(b=>b.disabled),[true,true,true,false]);
        for(const b of record.answers.filter(b=>b.disabled))assert.doesNotMatch(b.label,/✓|✔/);
        record.guidance=await p.locator('.ui4-cinematic-theater').evaluate(el=>[...el.querySelectorAll('span,small,p,aside,div')].some(e=>{
            const r=e.getBoundingClientRect();
            return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&/scroll|press 1|1[–-]4|swipe/i.test(e.innerText)
                &&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        assert.ok(record.answers[3].hit||record.guidance,'no first-screen guidance');
        await p.keyboard.press('4');
        await pause(p);
        await p.keyboard.press('1');
        await pause(p);
        await p.keyboard.press('Enter');
        await check();
        await p.keyboard.press('4');
        await p.keyboard.press('Enter');
        await check({type:'city',action:'defend-round',tenderId:'city:1:1',expectedVersion:8,round:1,optionId:'written'});
    });
    await run('04-tech',late,phone,async({p,check,record})=>{
        await tech(p);
        const node=p.locator('[data-sw-node="messenger"].is-ready');
        await center(node);
        await node.focus();
        await p.evaluate(()=>{
            window.repeatFlags=[];
            window.addEventListener('keydown',e=>{if(e.key==='Enter')window.repeatFlags.push(e.repeat);},true);
        });
        await p.keyboard.down('Enter');
        await pause(p);
        await p.keyboard.down('Enter');
        await p.keyboard.up('Enter');
        record.keys=await p.evaluate(()=>window.repeatFlags);
        assert.deepEqual(record.keys,[false,true]);
        await check();
        assert.equal(await node.getAttribute('aria-pressed'),'true');
        const install=p.locator('[data-sw-card="messenger"] button.primary');
        const upgrade=p.locator('.ui2-hw-card:has(img[src*="hardware-storage"]) button.primary');
        assert.match(await install.innerText(),/研发安装/);
        assert.match(await upgrade.innerText(),/升级\s*¥600/);
        for(const button of [install,upgrade]){
            await hold(p,button);
            await check();
        }
        // A second, deliberate tap must still work.
        await upgrade.tap();
        const s=await check({type:'campaign',action:'hardware',id:'storage'});
        assert.equal(Math.round((late.state.cash-s.cash)*100),60000);
    });
    for(const english of [true,false]){
        await run('02-12-tech-'+english,late,{...phone,english},async({p,record,check})=>{
            await tech(p);
            record.sizes=await studioLayout(p);
            await check();
        });
    }
    for(const cap of [4,6])for(const dark of [false,true]){
        for(const english of [true,false])await run('08-09-16-crew-'+cap+'-'+english+(dark?'-dark':''),cap===4?late:six,{english,dark},async({p,record,check})=>{
            await desk(p,0,'204-3');
            record.sizes=await rosterLayout(p,cap,english);
            assert.equal(record.sizes.dark,dark);
            await check();
            await p.locator('.work-confirm button.primary').click();
            const team=record.sizes.actors.map(character=>({character,role:'worker',mode:'cloud'}));
            await check({type:'assign',job:'204-3',team});
        });
    }
    await run('08-presets',at(0),{},async({p,check,record})=>{
        await desk(p,1,'0-0');
        const presets=p.locator('.ui4-preset-compare-grid button[data-kind]');
        await presets.first().waitFor();
        await p.mouse.move(2,3);
        await presets.first().focus();
        await p.keyboard.press('Tab');
        assert.ok(await presets.nth(1).evaluate(el=>el===document.activeElement));
        record.compare=await presets.allInnerTexts();
        assert.equal(record.compare.length,3);
        for(const word of ['省流','稳质','极速'])assert.ok(record.compare.some(t=>t.includes(word)));
        for(const text of record.compare){
            assert.match(text,/Q\s*\d/);
            assert.match(text,/\d[UT]/);
            assert.match(text,/时段|天|周/);
        }
        assert.equal(await p.locator('.ui3-roster-chip.is-selected').count(),0);
        await check();
    });
    await run('10-portrait',late,phone,async({p,record})=>{
        await dock(p,0);
        await p.locator('.poster-card:visible').filter({hasText:'DeepSeek'}).first().click();
        record.frames=await portraitLayout(p);
    });
    await run('13-14-album',late,{},async({p,record,check})=>{
        const album=async()=>{
            await dock(p,3);
            await p.locator('[data-tab-id=album]').click();
            await p.locator('.ui4-manga-pin').first().waitFor();
            // The original 12 strips and 15 new signature stories are one album in UI 5.
            assert.equal(await p.locator('.ui4-manga-pin').count(),27);
            assert.equal(await p.locator('.ui4-manga-pin[data-seen=true]').count(),0);
            assert.match(await p.locator('[data-journal-tab=album]').innerText(),/\b0\/27\b/);
        };
        const closeComic=async()=>{
            await p.locator('.ui3-manga-overlay[open]').waitFor();
            for(const key of ['Tab','Tab','Tab','Shift+Tab','Escape'])await p.keyboard.press(key);
            await p.locator('.ui3-manga-overlay').waitFor({state:'hidden'});
            await pause(p);
        };
        await album();
        const card=p.locator('.ui4-manga-pin button').nth(8);
        await center(card);
        await card.click();
        await closeComic();
        assert.ok(await card.evaluate(e=>document.activeElement===e),'return focus to card 9');
        assert.equal(await p.locator('.ui4-manga-pin[data-seen=true]').count(),0);
        await p.locator('.stage-hub-close').click();
        await dock(p,0);
        await p.locator('.poster-card:visible').filter({hasText:'Qwen'}).first().click();
        await p.locator('.ui2-stage-controls [data-tip]').first().click();
        await closeComic();
        await p.locator('.stage-hub-close').click();
        await album();
        record.seen='0/27';
        await check();
    });
    await run('15-production',start('cloud'),{still:false},async({p,check,record,g})=>{
        assert.deepEqual(getViewModel(g.state,c).possibleStops,[]);
        await p.locator('.advance-period:enabled').first().click();
        await p.locator('.ui3-stage-popup').first().waitFor();
        await p.waitForTimeout(450);
        record.beats=await p.locator('.ui3-stage-popup').allInnerTexts();
        const state=await check(advance);
        assert.equal(state.resources.find(r=>r.slot===0&&r.character==='llama').units,27.36);
        assert.equal(state.jobs.find(j=>j.id===job).progress,12.54);
        assert.deepEqual(getViewModel(state,c).possibleStops,['llama']);
        assert.match(record.beats.join(' '),/12\.5.*WP/);
        assert.ok(record.beats.some(t=>/下.*(可能|或|预警|风险|恐|预计)/.test(t)),record.beats.join(' '));
    });
    await run('17-ring',null,{},async({p,record})=>{
        await p.waitForTimeout(380);
        await p.mouse.click(284,554);
        record.ring=await ringLayout(p);
    });
    await run('18-preferences',null,{still:false},async({p,v,record})=>{
        const prefs=()=>p.evaluate(()=>({
            stored:['locale','motion','theme'].map(k=>localStorage.getItem('oot-display-'+k)),
            applied:[document.documentElement.lang,document.documentElement.dataset.motion,document.documentElement.dataset.theme]
        }));
        record.plain=await prefs();
        assert.deepEqual(record.plain,{stored:['0','0','0'],applied:['zh-CN','full','light']});
        await p.goto(host.url+'?locale=en&motion=still&theme=dark');
        await v.ready();
        await pause(p);
        record.url=await prefs();
        assert.deepEqual(record.url,{stored:record.plain.stored,applied:['en','still','dark']});
        await v.start();
        await pause(p);
        assert.deepEqual(await prefs(),record.plain);
    });
    await run('journal',late,{},async({p,record})=>{
        await dock(p,3);
        record.spreads=await bookLayout(p);
    });
    for(const english of [true,false])for(const [scene,prefix] of [['scout',scout],['hearing',trial]]){
        await run('metro-'+scene+'-'+english,prefix,{...phone,english},async({p,record})=>{
            await dock(p,1);
            await p.locator('.metro-entry:visible').click();
            record.pins=await metroLayout(p,scene,english);
        });
    }
    report.requests=host.requests.length;
    assert.deepEqual(host.requests.filter(r=>r.status!==200),[]);
});
assert.ok(report.cases.length>0);
const name='ui402-'+channel+(filter?'-subset':'');
store(join(out,name+(failures.length?'-failed':'')+'.json'),report);
assert.deepEqual(failures,[]);
if(!filter){
    const {browser,key,core,full,worstWarm,first,cases}=report;
    const sample={engineVersion,browser,key,core,full,worstWarm,first,offline:cases.filter(r=>r.name.startsWith('offline-'))};
    store(join(out,'x04-'+channel+'.json'),sample);
    if(channel==='chrome')store(join(out,'x04.json'),sample);
}
console.log('UI 4.0.2',channel,report.browser,report.key,report.cases.length,'cases, no console errors or CSP violations');
