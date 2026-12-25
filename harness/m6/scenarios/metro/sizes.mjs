import {assert,json,page,click,show,field,fresh,run} from '../../R15/4d521b0/web-01/surface.mjs';
const start=json('harness/m6/scenarios/metro/start.json');
import {readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
// Layout only. No dispatch or save. Pair the real public tender with the existing office lab's actor lists.
const root=resolve('apps/web');
const {build}=await import(pathToFileURL(createRequire(root+'/package.json').resolve('vite')));
const output=await build({configFile:false,publicDir:false,root,logLevel:'error',
 build:{write:false,target:'es2022',lib:{entry:'size-probe',formats:['iife'],name:'Sizer'}},
 plugins:[{name:'sizes',enforce:'pre',resolveId(id){if(id.endsWith('size-probe'))return root+'/measure.tsx'},
 load(id){if(id.endsWith('measure.tsx'))return `
   import {h, render} from 'preact';
   import {GameSession} from 'oot-platform';
   import {content,campaignContent} from './src/content';
   import {dispatchCommand,getViewModel} from 'oot-core';
   import {restoreBrowser} from 'oot-persistence/browser';
   import {CommissionLog} from './src/commission-log';
   import {CityDesk} from './src/city-desk';
   import {labSession} from './src/office-lab';
   // E06 isolated transaction fixture, matching city-transactions.test.ts. No storage.
   window.invitation=async function(text,english){
    const c=structuredClone(campaignContent());
    let {state:s}=await restoreBrowser(c,text);
    c.events=[];
    Object.assign(s.jobs[1],{template:c.commissions.find(t=>t.delivery==='retainer'&&t.phases===3).id,posted:s.absoluteSlot,
       status:'delivered',phase:3,quality:80});
    s.campaign.unlocked=c.versions.map(x=>x.id);s.campaign.hardware.network=2;
    c.commissions=c.commissions.filter(t=>t.offerOnly||t.delivery==='oneshot'||s.jobs.some(j=>j.template===t.id));
    for(const t of c.commissions)if(t.delivery!=='oneshot'&&!t.offerOnly)t.offerOnly=true;
    const dispatch=cmd=>{
      const r=dispatchCommand(s,cmd,c);
      if(r.error)throw Error(r.error);
      s=r.state;
    };
    dispatch({type:'campaign',action:'chapter',id:'2'});
    for(let n=0;n<28;n++)dispatch({type:'advance'});
    const view=getViewModel(s,c),calls=[];
    if(!view.fallbackOffer?.legal)throw Error('E06 fixture');
    window.inviteResult=()=>[calls,getViewModel(s,c).fallbackOffer,s.jobs.some(j=>j.id==='job:'+view.fallbackOffer.id)];
    render(h(CommissionLog,{key:english,view,english,locked:false,initialGroup:'active',selected:null,
     clearLocal(){},select(){},send:async cmd=>{calls.push(cmd);dispatch(cmd);return true}}),document.querySelector('.studio-app'));
    return view.fallbackOffer.id;
   };
   window.measure=async function(text,scenario,english){
    const session=new GameSession(campaignContent());
    await session.importSave(text);
    const actors=labSession(content,scenario).view.actors;
    render(h(CityDesk,{key:scenario+english,city:session.getCityView(),api:session,english,
     view:{...session.view,actors},next:session.previewNextPeriod(),busy:false,
     send:()=>{throw Error('layout only')},close:()=>{},returnFocus:()=>null}),document.querySelector('.studio-app'));
   };
 `}}]});
const sizes=[[390,844],[560,800],[619,800],[620,800],[680,900],[844,390],[1280,720],[1920,1080],[2560,1080]];
const matrix=async(label,compact=false)=>{
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const info=await page.locator('.metro-dialog').evaluate(async box=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const body=box.querySelector('.system-body'),rect=body.getBoundingClientRect();
   const controls=Array.from(box.querySelectorAll('button,select,summary')).filter(el=>el.getClientRects().length);
   const invalid=[],miss=[];
   for(const el of controls){
    const r=el.getBoundingClientRect();
    if(r.width<43.99||r.height<43.99||r.left<rect.left||r.right>rect.right+1)invalid.push([el.tagName,el.innerText.slice(0,12),r.width,r.height,r.left,r.right]);
    if(el.disabled||el.closest('.dialog-head'))continue;
    el.scrollIntoView({block:'center',behavior:'instant'});
    const b=el.getBoundingClientRect();
    if(!el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))miss.push(el.innerText.slice(0,22));
   }
   body.scrollTop=0;
   return {stage:box.querySelector('.metro').dataset.stage,theme:document.documentElement.dataset.theme,
     overflow:body.scrollWidth-body.clientWidth,count:controls.length,invalid,miss};
  });
  console.log(label,width,height,JSON.stringify(info));
  assert.equal(info.overflow,0);assert.deepEqual(info.invalid,[]);assert.deepEqual(info.miss,[]);

 }
 await page.setViewportSize({width:compact?1280:390,height:compact?720:844});
};

await run(async()=>{
 const url=await fresh('layout',[]);
 await page.route('**/size.html',r=>r.fulfill({contentType:'text/html',body:'<html><body><div id="app"><div class="studio-app"></div></div></body></html>'}));
 await page.goto(url+'size.html');
 const assets='apps/web/dist/assets/';
 for(const f of readdirSync(assets).filter(f=>f.endsWith('.css')))await page.addStyleTag({content:readFileSync(assets+f,'utf8')});
 await page.addScriptTag({content:(Array.isArray(output)?output[0]:output).output[0].code});
 for(const [scenario,count] of [['initial',4],['twelve',12]])for(const en of [false,true]){
  await page.evaluate(async args=>{document.documentElement.dataset.theme=args[2]?'light':'dark';await window.measure(...args)},[JSON.stringify(start),scenario,en]);
  await show('.metro-tasks');await click('[data-tender]');
  assert.equal(await page.locator('[data-field=first] option').count(),count);
  await field('first',count===12?'seedance':'mistral');await field('second','llama');
  await matrix(scenario+(en?'-en':'-zh'),true);
 }
 for(const action of ['accept','decline']){
  const id=await page.evaluate(args=>window.invitation(...args),[JSON.stringify(start),action==='decline']);
  await click('[data-fallback='+action+']');
  const [calls,offer,job]=await page.evaluate(()=>window.inviteResult());
  assert.deepEqual(calls,[{type:'campaign',action:action+'-fallback',id}]);
  assert.equal(offer,null);assert.equal(job,action==='accept');
  console.log('E06 isolated workbench',JSON.stringify(calls),job);
 }
});
