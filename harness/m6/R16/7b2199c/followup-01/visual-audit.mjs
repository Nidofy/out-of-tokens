import {mkdirSync,writeFileSync} from 'node:fs';
import {
 assert,json,content,dispatchCommand,restore,save,
 start,page,click,show,key,field,entry,fresh,enter,run
} from '../../../R15/4d521b0/web-01/surface.mjs';

const outDir='harness/m6/R16/7b2199c/followup-01/shots';
mkdirSync(outDir,{recursive:true});

function runCommands(baseDoc,extra){
 const restored=restore(content,JSON.stringify(baseDoc));
 let s=restored.state;
 const cmds=[...baseDoc.commands];
 for(const cmd of extra){
  const r=dispatchCommand(s,cmd,content);
  assert.equal(r.error,null,'command failed: '+JSON.stringify(cmd)+' -> '+r.error);
  s=r.state;cmds.push(cmd);
 }
 return {doc:JSON.parse(save(content,baseDoc.seed,cmds,s,baseDoc.baseSnapshot)),state:s};
}

const metrics=[];
async function inspectAndShoot(name,viewport,dark,art=true){
 await page.setViewportSize(viewport);
 await page.evaluate(d=>{document.documentElement.dataset.theme=d?'dark':'light';localStorage.setItem('oot-display-theme',d?'1':'0')},dark);
 await page.waitForTimeout(150);
 const m=await page.evaluate(()=>{
  const body=document.querySelector('.metro-dialog > .system-body');
  const head=document.querySelector('.metro-dialog > .dialog-head')?.getBoundingClientRect().height??0;
  const bar=document.querySelector('.metro-bar')?.getBoundingClientRect().height??0;
  const hero=document.querySelector('.metro-hero')?.getBoundingClientRect().height??0;
  const emblems=Array.from(document.querySelectorAll('.metro-org-emblem'));
  const loadedEmblems=emblems.filter(img=>!img.hidden&&img.complete&&img.naturalWidth>0).length;
  const brokenImgs=Array.from(document.querySelectorAll('.metro img')).filter(img=>img.hidden||!img.complete||img.naturalWidth===0).length;
  const crest=document.querySelector('.metro-seal-crest');
  const crestLoaded=crest?!crest.hidden&&crest.complete&&crest.naturalWidth>0:null;
  const overflow=body?Math.max(0,body.scrollWidth-body.clientWidth):0;
  return {head:Math.round(head),bar:Math.round(bar),hero:Math.round(hero),totalTop:Math.round(head+bar+hero),emblems:emblems.length,loadedEmblems,brokenImgs,crestLoaded,overflow};
 });
 assert.equal(m.overflow,0,'zero horizontal overflow in '+name);
 if(art&&m.emblems>0)assert.equal(m.loadedEmblems,m.emblems,'all org emblems loaded in '+name);
 if(!art)assert.equal(m.emblems,0,'org emblems cleanly unmounted on 404 in '+name);
 assert.equal(m.brokenImgs,0,'zero broken/hidden lingering img elements in '+name);
 await page.screenshot({path:`${outDir}/${name}.png`});
 metrics.push({name,viewport,dark,art,...m});
}

await run(async()=>{
 const success=json('harness/m6/scenarios/success.json');
 const defendIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='defend-round');
 const confirmIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='confirm-contract');
 const hearingDoc=runCommands(start,success.commands.slice(start.commands.length,defendIdx)).doc;
 const signedDoc=runCommands(start,success.commands.slice(start.commands.length,confirmIdx+1)).doc;

 // 1. S5 Prepare with segmented buttons (Light & Dark, Desktop 1280x720, Landscape 844x390, Mobile 390x844)
 await fresh('r16-f-s5',[entry('auto',start)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 await inspectAndShoot('s5-segmented-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s5-segmented-1280-dark',{width:1280,height:720},true,true);
 await inspectAndShoot('s5-segmented-844x390-light',{width:844,height:390},false,true);
 await inspectAndShoot('s5-segmented-390x844-light',{width:390,height:844},false,true);

 // 2. S6 Hearing (verified evidence -> happy expressions on Qwen + Kimi)
 await fresh('r16-f-s6',[entry('auto',hearingDoc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-main');
 await field('speaker','qwen');
 await field('lead','kimi');
 await inspectAndShoot('s6-hearing-happy-1280-light',{width:1280,height:720},false,true);

 // 3. S7 Signed & Fulfilled (50 WP hero, executing actor Kimi portrait, single-row 390x844 bar)
 await fresh('r16-f-s7s',[entry('auto',signedDoc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="signed"]');
 await inspectAndShoot('s7-signed-50wp-1280-light',{width:1280,height:720},false,true);

 await fresh('r16-f-s7f',[entry('auto',success)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="fulfilled"]');
 await inspectAndShoot('s7-fulfilled-kimi-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s7-fulfilled-390x844-light',{width:390,height:844},false,true);

 // 4. No-art 404 clean unmount verification (EN)
 await fresh('r16-f-noart',[entry('auto',success)],{english:true,art:false});
 await enter();
 await inspectAndShoot('s4-noart-en-1280-dark',{width:1280,height:720},true,false);
 await click('[data-tender="city:1:1"]');
 await show('[data-result="fulfilled"]');
 await inspectAndShoot('s7-noart-en-1280-dark',{width:1280,height:720},true,false);

 writeFileSync('harness/m6/R16/7b2199c/followup-01/visual-metrics.json',JSON.stringify(metrics,null,2)+'\n','utf8');
 console.log('R16_FOLLOWUP_VISUAL_AUDIT_PASS',metrics.length,'shots');
});
