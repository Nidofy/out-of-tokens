import {openWindow} from '../../../../phase2/vf5-local.mjs';
const win=await openWindow(false);
try{
 const page=win.page;
 await page.setContent('<html lang="zh-CN"><title>显示刷新检查</title><body style="padding:4rem;background:#182137;color:#ffffff;font:24px sans-serif"><p>算力城 · 检查前台显示刷新</p><p style="font-size:16px">测试结束后本窗口会自动关闭。</p><progress max="180"></progress></body></html>');
 const check=await page.evaluate(()=>new Promise(resolve=>{
   const d=[],s=performance.now();
   let last=s,done=false;
   function end(){
    done=true;
    resolve({start:s,end:performance.now(),d,visibility:document.visibilityState,focus:document.hasFocus(),width:innerWidth,height:innerHeight,screen:[screen.width,screen.height],dpr:devicePixelRatio});
   }
   function tick(){
    if(done)return;
    const t=performance.now();d.push(t-last);last=t;
    document.querySelector('progress').value=d.length;
    if(d.length<180)requestAnimationFrame(tick);else end();
   }
   requestAnimationFrame(tick);setTimeout(end,5500);
 }));
 console.log(JSON.stringify({env:win.env,check}));
} finally { console.log(await win.close()); }
