// M6 U02. Read actual Chrome pixels in an ephemeral profile. The second
// capture hides only the selected ink/edge, preserving the composited backdrop.
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {GameSession,defaultSaveEncoder} from '../../../packages/oot-platform/dist/index.js';
import {assert,json,sha,content,page,entry,fresh,enter,click,show,run,replay}
    from '../R15/4d521b0/web-01/surface.mjs';

const out=resolve(process.argv[2]);
mkdirSync(out);
const write=(name,value)=>writeFileSync(join(out,name),value,{flag:'wx'});
const fixture=async name=>{
    const doc=json('harness/m6/scenarios/metro/'+(name==='signed'?'success':name)+'.json');
    if(name!=='signed')return doc;
    const game=new GameSession(content,41);
    await game.importSave(JSON.stringify(doc));
    const {input}=game.checkpointSnapshot();
    return JSON.parse(await defaultSaveEncoder.encode({...input,throughCommand:20}));
};
const rows=[],pages=[];
const scale=4.5;
async function sample(id,label,selector,edge=false){
    const elt=page.locator(selector).first();
    await elt.waitFor({state:'visible'});
    const rect=await elt.evaluate(async(e,edge)=>{
        e.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
        await document.fonts.ready;
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const r=e.getBoundingClientRect(),p=edge?5:0;
        const clip={x:Math.floor(r.left)-p,y:Math.floor(r.top)-p,
            width:Math.ceil(r.right)-Math.floor(r.left)+p*2,height:Math.ceil(r.bottom)-Math.floor(r.top)+p*2};
        if(clip.x<0||clip.y<0||clip.x+clip.width>innerWidth||clip.y+clip.height>innerHeight)throw Error('CUT_OFF '+e.className);
        const css=getComputedStyle(e);
        const ref=(edge?css.borderTopColor:css.color).match(/[\d.]+/g).slice(0,3).map(Number);
        return {clip,ref,text:e.textContent.trim().slice(0,160),width:r.width};
    },edge);
    const capture={clip:rect.clip,scale:'css',animations:'disabled'};
    const rendered=await page.screenshot(capture);
    const mask=edge?selector+' {border-color:transparent!important;box-shadow:none!important}':
        selector+', '+selector+' * {-webkit-text-fill-color:transparent!important;text-shadow:none!important}';
    const background=await page.screenshot({...capture,style:mask});
    const key=id+'-'+label;
    write(key+'.png',rendered);write(key+'-back.png',background);
    const measure=await page.evaluate(async({pair,ref,edge})=>{
        async function decode(base64){
            const bytes=Uint8Array.from(atob(base64),s=>s.charCodeAt(0));
            const src=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
            const ctx=new OffscreenCanvas(src.width,src.height).getContext('2d');
            ctx.drawImage(src,0,0);src.close();
            return ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height);
        }
        const [a,b]=await Promise.all(pair.map(decode));
        if(a.width!==b.width||a.height!==b.height)throw Error('LAYOUT_CHANGED');
        const luma=color=>color.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*
            (c<=10?c/3294.6:((c/255+.055)/1.055)**2.4),.05);
        let count=0,min=22,peak=1,closest=999,example;
        for(let i=0;i<a.data.length;i+=4){
            const x=(i/4)%a.width,y=Math.floor(i/4/a.width);
            // Use the straight parts of the seal. Avoid crest pixels, moving
            // images and curved corners when measuring the edge.
            if(edge&&(x<28||x>=a.width-28||(y>10&&y<a.height-10)))continue;
            const ink=Array.from(a.data.slice(i,i+3)),base=Array.from(b.data.slice(i,i+3));
            if(ink.every((v,k)=>Math.abs(v-base[k])<2))continue;
            const left=luma(ink),right=luma(base);
            const ratio=Math.max(left,right)/Math.min(left,right);
            peak=Math.max(peak,ratio);
            const d=Math.max(...ink.map((v,k)=>Math.abs(v-ref[k])));
            closest=Math.min(closest,d);
            // Exclude the antialiased fringe. Evaluate tones measured in the
            // two PNGs at the same pixel, not the CSS foreground/background pair.
            if(d>3)continue;
            count++;
            if(ratio<min){min=ratio;example={x,y,ink,base}}
        }
        return {count,min:count?min:null,peak,closest,example,width:a.width,height:a.height};
    },{pair:[rendered,background].map(x=>x.toString('base64')),ref:rect.ref,edge});
    const limit=edge?3:scale;
    rows.push({id,label,selector,...rect,...measure,limit,pass:measure.count>=3&&measure.min>=limit,
        image:sha(rendered),backdrop:sha(background)});
}

async function inspect(name,outcome,english,width){
    const id=[name,english?'en':'zh',width].join('-'),doc=await fixture(name);
    await fresh('contrast-'+id,[entry('auto',doc)],{english,art:!english});
    await page.setViewportSize({width,height:width===390?844:720});
    await enter();await click('[data-tender="city:1:1"]');
    await show('[data-result="'+outcome+'"]');
    const modal=page.locator('.metro-dialog');
    const state=await modal.evaluate(el=>({theme:document.documentElement.dataset.theme,
        lang:el.querySelector('.metro').lang,dpr:devicePixelRatio,
        overflow:el.querySelector('.system-body').scrollWidth-el.querySelector('.system-body').clientWidth}));
    assert.equal(state.overflow,0);
    const tree=await modal.ariaSnapshot();
    const label=(await modal.locator('.metro-seal > span').innerText()).trim();
    assert.ok(label&&tree.includes(label),id+' outcome missing in accessibility tree');
    if(name==='success'||name==='breach'){
        const total=await modal.locator('[data-collected]').innerText();
        assert.ok(tree.indexOf(total)>tree.indexOf(label),id+' outcome before total');
    }
    write(id+'-accessibility.txt',tree.trimEnd()+'\n');
    pages.push({id,...state,tender:'city:1:1',outcome,commands:doc.commands.length,hash:doc.stateHash});
    await sample(id,'seal','.metro-seal > span');
    await sample(id,'edge','.metro-seal',true);
    if(name==='success')await sample(id,'reply','.metro-thanks');
    if(name==='success'||name==='breach'){
        await sample(id,'amount','[data-settled] b');
        await sample(id,'total','[data-collected]');
        if(name==='success')await sample(id,'detail','[data-adjustment]');
    }
    await replay(id,doc);
    console.log(id,state.theme,rows.filter(r=>r.id===id).map(x=>x.label+' '+(x.min?.toFixed(2)??'n/a')+' ('+x.count+')').join(' '));
}
await run(async()=>{
    try{
        for(const english of [false,true])for(const width of [1280,390]){
            for(const [name,outcome] of [['signed','signed'],['success','fulfilled'],['breach','failed'],['failure','not-selected']])
                await inspect(name,outcome,english,width);
        }
        assert.deepEqual([...new Set(pages.map(x=>x.theme))].sort(),['dark','light']);
        assert.deepEqual(rows.filter(x=>!x.pass).map(x=>[x.id,x.label,x.count,x.min]),[]);
    }finally{
        write('summary.json',JSON.stringify({pages,rows},null,2)+'\n');
    }
});
