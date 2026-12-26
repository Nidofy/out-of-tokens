import {browserWindow} from '../../../scenarios/runtime.mjs';
import {readFileSync} from 'node:fs';
const win=await browserWindow('webkit');
const target=process.argv[2];
const buffer=readFileSync(target);
try{
 const ctx=await win.browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const page=await ctx.newPage();
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><input type=file>'}));
 await page.goto('http://127.0.0.1:42769/test.html');
 for(const kind of ['file','memory'])for(const mode of ['instant','defer','keep','clearFirst','reader','copy']){
  const records=[];
  for(let i=0;i<10;i++){
    await page.evaluate(mode=>{
      const input=document.querySelector('input');
      input.value='';
      window.result=new Promise(resolve=>{
       input.onchange=async e=>{
        const selected=input.files[0];
        const source=mode==='copy'?new File([selected],selected.name,{type:selected.type}):selected;
        if(mode==='clearFirst')input.value='';
        const pending=mode==='reader'?new Promise((ok,no)=>{
          const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsText(source)
        }):source.text();
        if(['instant','reader','copy'].includes(mode))input.value='';
        try{const t=await pending; resolve(t.length===source.size&&JSON.parse(t).engineVersion==='0.17.0'?'ok':'bad')}
        catch(e){resolve(e.name)}
        if(mode==='defer')input.value='';
       };
      });
     },mode);
    await page.locator('input').setInputFiles(kind==='file'?target:{name:'chapter-2.json',buffer,mimeType:'application/json'});
    records.push(await page.evaluate(()=>window.result));
  }
  console.log(win.version,kind,mode,records.join(' '));
 }
 await ctx.close();
}finally{await win.close()}
