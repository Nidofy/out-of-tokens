import {mkdirSync,writeFileSync} from 'node:fs';
import {
 assert,json,content,dispatchCommand,restore,save,
 start,originals,page,click,show,hide,key,act,field,entry,fresh,enter,run
} from '../../../R15/4d521b0/web-01/surface.mjs';

const outDir='harness/m6/R16/36069f2/integration-01/shots';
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
  const hiddenEmblems=emblems.filter(img=>img.hidden).length;
  const crest=document.querySelector('.metro-seal-crest');
  const crestLoaded=crest?!crest.hidden&&crest.complete&&crest.naturalWidth>0:null;
  const overflow=body?Math.max(0,body.scrollWidth-body.clientWidth):0;
  return {head:Math.round(head),bar:Math.round(bar),hero:Math.round(hero),totalTop:Math.round(head+bar+hero),emblems:emblems.length,loadedEmblems,hiddenEmblems,crestLoaded,overflow};
 });
 assert.equal(m.overflow,0,'zero horizontal overflow in '+name);
 if(art&&m.emblems>0)assert.equal(m.loadedEmblems,m.emblems,'all org emblems loaded in '+name);
 if(!art&&m.emblems>0)assert.equal(m.hiddenEmblems,m.emblems,'all org emblems hidden cleanly on 404 in '+name);
 await page.screenshot({path:`${outDir}/${name}.png`});
 metrics.push({name,viewport,dark,art,...m});
}

await run(async()=>{
 const success=json('harness/m6/scenarios/success.json');
 const defendIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='defend-round');
 const confirmIdx=success.commands.findIndex(c=>c.type==='city'&&c.action==='confirm-contract');
 const hearingDoc=runCommands(start,success.commands.slice(start.commands.length,defendIdx)).doc;
 const signedDoc=runCommands(start,success.commands.slice(start.commands.length,confirmIdx+1)).doc;

 // 1. S4 Directory & S5 Prepare (Light & Dark, Desktop 1280x720 + Landscape 844x390 + Mobile 390x844)
 await fresh('r16-dir',[entry('auto',start)],{english:false,art:true});
 await enter();
 await inspectAndShoot('s4-directory-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s4-directory-1280-dark',{width:1280,height:720},true,true);
 await inspectAndShoot('s4-directory-844x390-light',{width:844,height:390},false,true);
 await inspectAndShoot('s4-directory-390x844-dark',{width:390,height:844},true,true);

 await click('[data-tender="city:1:1"]');
 await show('.metro-estimate');
 await inspectAndShoot('s5-prepare-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s5-prepare-1280-dark',{width:1280,height:720},true,true);
 await inspectAndShoot('s5-prepare-844x390-light',{width:844,height:390},false,true);

 // 2. S6 Hearing (with partner selected to verify dual expression portraits)
 await fresh('r16-hearing',[entry('auto',hearingDoc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('.metro-main');
 await field('speaker','qwen');
 await field('lead','kimi');
 await inspectAndShoot('s6-hearing-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s6-hearing-1280-dark',{width:1280,height:720},true,true);

 // 3. S7 Signed & S7 Fulfilled (wax seal + positive receipt)
 await fresh('r16-signed',[entry('auto',signedDoc)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="signed"]');
 await inspectAndShoot('s7-signed-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s7-signed-1280-dark',{width:1280,height:720},true,true);

 await fresh('r16-fulfilled',[entry('auto',success)],{english:false,art:true});
 await enter();
 await click('[data-tender="city:1:1"]');
 await show('[data-result="fulfilled"]');
 await inspectAndShoot('s7-fulfilled-1280-light',{width:1280,height:720},false,true);
 await inspectAndShoot('s7-fulfilled-390x844-light',{width:390,height:844},false,true);

 // 4. No-art 404 fallback verification (EN)
 await fresh('r16-noart',[entry('auto',success)],{english:true,art:false});
 await enter();
 await inspectAndShoot('s4-noart-en-1280-dark',{width:1280,height:720},true,false);
 await click('[data-tender="city:1:1"]');
 await show('[data-result="fulfilled"]');
 await inspectAndShoot('s7-noart-en-1280-dark',{width:1280,height:720},true,false);

 // 5. Map dialog dark mode polish check
 await fresh('r16-map-dark',[entry('auto',start)],{english:false,art:true});
 await page.evaluate(()=>{document.documentElement.dataset.theme='dark';localStorage.setItem('oot-display-theme','1')});
 await key('m');
 await show('.map-dialog');
 await page.waitForTimeout(150);
 const pinFont=await page.locator('.ui2-map-pin small').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
 assert.ok(pinFont>=12,'ui2-map-pin small font-size >= 12px, got '+pinFont);
 await page.screenshot({path:`${outDir}/map-1280-dark.png`});
 metrics.push({name:'map-1280-dark',pinFont});

 writeFileSync('harness/m6/R16/36069f2/integration-01/visual-metrics.json',JSON.stringify(metrics,null,2)+'\n','utf8');
 console.log('R16_VISUAL_AUDIT_PASS',metrics.length,'shots');
});
