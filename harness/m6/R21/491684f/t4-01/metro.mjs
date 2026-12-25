import {assert,json,host,ctx,page,click,show,hide,key,act,field,entry,fresh,enter,advance,run,replay,saved} from '../../../../../harness/m6/R15/4d521b0/web-01/surface.mjs';
const doc=name=>json('harness/m6/scenarios/metro/'+name+'.json');
const pick=async id=>{await page.locator(id).first().focus();await key('Enter')};
const focus=async tag=>console.log(tag,await page.evaluate(()=>{const e=document.activeElement;return [e.closest('.metro-tasks,.metro-orgs,.map-dialog,.metro-dialog')?.className,e.outerHTML.slice(0,105),e.getBoundingClientRect().top]}));
await run(async()=>{
  await fresh('focus',[entry('auto',doc('start'))],{art:true,english:false});
  await enter();const org='.metro-orgs [data-org=book-house]',tender=org+' [data-tender]';
  await pick(org+' summary'); await show(tender);
  const positions=()=>page.locator('[data-tender="city:1:1"]').evaluateAll(es=>es.map(e=>[!!e.getClientRects().length,e.innerText.slice(0,32)]));
  console.log('links',await positions());await pick(tender);await show('[data-field=focus]');
  await field('first','kimi');await key('Escape');await show('.metro-orgs');await focus('from book-house entry');
  console.log('book open',await page.locator(org).getAttribute('open'));
  await pick('[data-show-campus]');await show('[data-confirm=campus]');await focus('confirm');await key('Escape');await focus('return from cancelled campus');
  await click('.metro-tasks [data-tender]');await show('[data-field=first]');console.log('draft',await page.inputValue('[data-field=first]'));
  await advance(2);
  for(const f of ['coffee-chat','market-research']){
    await field('focus',f);await act('scout');
    await act('directory');console.log('during scout',await page.locator('.metro-tasks').innerText());
    await click('.metro-tasks [data-tender]');await advance(1);await show('[data-report="'+f+'"]');
    console.log('report',await page.locator('[data-report="'+f+'"]').innerText());
  }
  await advance(4);console.log('expired',await page.locator('[data-report]').allInnerTexts());
  await replay('2 reports');
  await fresh('legacy',[entry('auto',doc('success'))],{art:true,english:true});await page.evaluate(()=>localStorage.setItem('oot-story-legacy','1'));await page.reload();await show('.advance-period:enabled');
  await key('m');await show('.map-dialog');console.log('legacy',await page.locator('.map-dialog').innerText(),await page.locator('[data-metro-sign]').count());
  await click('[data-open-city]');await show('.metro');for(const el of await page.locator('.metro-orgs summary').all())await el.click();
  console.log('post',await page.locator('.metro-orgs').innerText());await replay('same',doc('success'));
});
