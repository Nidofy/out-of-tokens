// Render the same Pixi scene in an in-memory visual-review build. The probe only
// observes Pixi bounds after its normal update. No test inputs ship in dist.
import {build} from '../../apps/web/node_modules/vite/dist/node/index.js';
import {getViewModel,createInitialState} from '../../packages/oot-core/dist/index.js';
import {browserLab,c,tab,out,store,screenshot} from './lab.mjs';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const result=await build({base:'./',configFile:false,root:resolve('apps/web'),publicDir:false,mode:'visual-review',logLevel:'error',
    plugins:[{name:'read-rendered-bounds',enforce:'pre',transform(code,id){
        if(!id.endsWith('/office-scene.ts'))return;
        const mark="const presence=outside.join('|')";
        assert(code.includes(mark));
        return code.replace(mark,`
        const rect=(n:Container)=>{const {x,y,width,height}=n.getBounds();return {x,y,width,height}};
        (window as any).measure={loaded:[...objects.values()].every(x=>(!x.hasBack||x.backSprite)&&(!x.hasFront||x.frontSprite)),
            count:objects.size,scale:activeCam.scale,entries:[...walkers.values()].filter(w=>w.root.visible).map(w=>({
            id:w.id,x:w.x,y:w.y,face:w.rig?.getFaceBounds(),label:rect(w.badge),show:w.badge.visible}))};
        `+mark);
    }}],
    build:{target:'es2022',write:false,minify:false,rolldownOptions:{input:resolve('apps/web/src/office-scene.ts'),
        preserveEntrySignatures:'strict',output:{entryFileNames:'scene.js'}}}});
const chunks=new Map(result.output.map(x=>[x.fileName,x.code??x.source]));
const ids=['qwen','bluewhale','llama','mistral','gpt','kimi'];
const base=getViewModel(createInitialState(c,730100),c);
function stage(chapter,night,full,crew=false){
    const v=structuredClone(base);
    v.campaign.chapter=chapter;v.absoluteSlot=night?3:0;
    const office=v.office;office.items=[];office.reservations={};
    v.actors=crew?ids.map(id=>({...v.actors[0],id,version:c.versions.find(x=>x.character===id).id,location:'workshop'})):[];
    if(full){
        const put=(slot,kind)=>office.items.push({id:slot,slot,kind});
        for(let i=0;i<16;i++)put('work-'+(i+1),['dual-coder','ergo-creative','focus-pod','standard'][i%4]);
        put('meeting-1','arch-board');put('meeting-2','arch-board');
        put('server-1','quantum-cluster');put('server-2','liquid-rack');
        put('lounge-1','espresso-bar');put('lounge-2','nap-pod');put('lounge-3',night?'cat-tree':'rice-cooker');
    }
    if(crew){
        const j=v.jobs[0];j.status='working';j.team=ids.map((character,i)=>({character,role:i%2?'reviewer':'planner',mode:'cloud'}));
        ids.forEach((id,i)=>office.reservations[id]={job:j.id,zone:'meeting',item:'meeting-'+(i<3?1:2),seat:i%3});
    }
    return v;
}
function disjoint(rows){
    for(const [i,a] of rows.entries())for(const b of rows.slice(i+1)){
        assert(a.x+a.width<=b.x+.01||b.x+b.width<=a.x+.01||a.y+a.height<=b.y+.01||b.y+b.height<=a.y+.01,
            'overlap '+JSON.stringify([a,b]));
    }
}
await browserLab(async lab=>{
    mkdirSync(out,{recursive:true});
    const {page,errors,warnings,close}=await tab(lab,{go:false,sw:false,touch:true});
    await page.route(lab.host.url+'visual/**',route=>{
        const key=new URL(route.request().url()).pathname.slice(8);
        assert(chunks.has(key),key);
        return route.fulfill({status:200,contentType:'text/javascript',body:chunks.get(key)});
    });
    const report={version:lab.version,rooms:[],meetings:[],errors,warnings};
    try{
        await page.evaluate(async()=>{
            document.documentElement.dataset.motion='still';document.body.style.margin='0';
            const host=document.createElement('div');host.style.cssText='width:100vw;height:100vh;overflow:hidden';
            host.id='room';document.body.append(host);
            const api=await import('/visual/scene.js');
            window.clicked=[];window.workshop=await api.createWorkshop(host,id=>window.clicked.push(id));
        });
        for(const ch of [1,2,3,4])for(const night of [false,true])for(const full of [false,true]){
            const file=['','incubator','office','campus','lab'][ch]+(night?'-night':'')+'.webp';
            const v=stage(ch,night,full);
            await page.evaluate(v=>window.workshop.update(v),v);
            await page.waitForFunction(({file,n})=>document.querySelector('#room').style.backgroundImage.includes(file)&&
                window.measure?.loaded&&window.measure.count===n,{file,n:v.office.items.length});
            const key=file.slice(0,-5)+(full?'-16':'-empty');
            await screenshot(page,key,{quality:62});
            report.rooms.push({key,items:v.office.items.length});
        }
        for(const [width,height] of [[1280,720],[1920,1080],[390,844]]){
            await page.setViewportSize({width,height});
            const v=stage(4,false,true,true);
            await page.evaluate(v=>{window.clicked=[];window.workshop.update(v,'zh',null,'overview',1,{x:innerWidth===390?Math.round((1920/2-300)*innerHeight/1080):0,y:0});},v);
            await page.waitForFunction(w=>window.measure?.entries.length===6&&window.measure.entries.every(e=>e.face)&&
                Math.abs(window.measure.scale-Math.max(w/1920,innerHeight/1080))<.001,width);
            const {entries,scale}=await page.evaluate(()=>window.measure);
            const dx=width===390?width/2-960*scale+Math.round((960-300)*scale):0;
            const visible=entries.filter(e=>e.x*scale+dx+22<=width&&e.x*scale+dx-22>=0);
            assert.equal(visible.length,6);
            const record={width,height,scale,visible,tests:[]};report.meetings.push(record);
            await screenshot(page,'six-'+width);
            assert.deepEqual(entries.map(e=>e.x).sort((a,b)=>a-b),[96,180,264,336,420,504]);
            assert(visible.every(e=>e.show));
            disjoint(visible.flatMap(e=>[e.face,e.label]));
            const targets=visible.map(e=>({x:e.x*scale+dx-22,y:(e.y-48)*scale-22,width:44,height:44}));
            disjoint(targets);
            for(const [i,t] of targets.entries()){
                for(const [dx,dy] of [[22,22],[1,1],[43,43],[1,43],[43,1]]){
                    const x=t.x+dx,y=t.y+dy;
                    if(width===390)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
                    const hit=await page.evaluate(()=>window.clicked.splice(0));
                    record.tests.push({x,y,hit});assert.deepEqual(hit,[visible[i].id]);
                }
            }
        }
        assert.deepEqual(errors,[]);
        assert(!lab.host.requests.some(r=>r.status===404));
        console.log(report.rooms.length+' scenes, '+report.meetings.reduce((s,r)=>s+r.tests.length,0)+' hits');
    }finally{
        store(out+'/layout.json',report);await close();
    }
});
