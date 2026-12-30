import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {officeCommand,previewSpatialSynergy,outfitSeries,universalAccessories,wardrobeView,replayCommands,createInitialState} from '../../packages/oot-core/dist/index.js';
import {hash,restore,save} from '../../packages/oot-persistence/dist/index.js';
import {slots,row,c,game,screenshot,json} from '../m7/lab.mjs';

async function openFixture(host,p,text){
 await p.goto(host.url+'probe.html');
 await slots(p,[row('auto',text)]);
 await p.goto(host.url);
 await p.locator('.workshop canvas').first().waitFor();
 await p.locator('.advance-period:enabled').first().waitFor();
}
export async function spatialCase(host,p,late){
 const g=game(late.state.seed,late.log),office=()=>g.state.campaign.office;
 for(const kind of ['standard','dual-coder']){
  g.send(officeCommand(office().items.map(i=>['work-3','work-4'].includes(i.slot)?{...i,kind}:
   i.slot==='server-1'?{...i,kind:'liquid-rack'}:i),office().revision));
 }
 const rack=office().items.find(i=>i.slot==='server-1');
 g.send({type:'campaign',action:'fan',id:rack.id,target:'on'});
 for(const [id,target] of [['qwen','work-3'],['glm','work-4']])g.send({type:'campaign',action:'pin',id,target});
 const job='208-1';
 g.send({type:'accept',job});
 g.send({type:'assign',job,team:['qwen','glm'].map(character=>({character,role:'worker',mode:'local'}))});
 const before=g.snapshot();
 const expected=previewSpatialSynergy(g.state,c,'glm','work-4');
 assert.ok(expected.legal&&expected.active);
 assert.deepEqual(expected.effects.map(e=>e.kind),['pair','whitenoise','thermal']);
 await openFixture(host,p,before);
 const canvas=p.locator('.workshop canvas[data-desk-layers*="ui5-agi:dual-coder-back"][data-desk-layers*="ui5-agi:dual-coder-front"][data-ornaments*="fg-agi-light-arch"]');
 await canvas.waitFor();
 const spot=id=>p.locator('.ui5-trinket-hotspot[data-trinket-owner="'+id+'"]');
 await spot('qwen').hover();
 const tip=p.locator('#ui3-smart-tooltip');
 await tip.waitFor();
 const plaque=await tip.innerText();
 assert.match(plaque,/Checklist Clipboard/);
 assert.match(plaque,/Item seventy-three/);
 await screenshot(p,'trinket');
 await p.locator('.studio-dock button').nth(1).click();
 await p.locator('.commission-tabs button').nth(0).click();
 await p.locator('.commission-card[data-job="204-3"]').click();
 const token=p.locator('[data-token-actor="glm"]:enabled');
 await token.hover();
 const box=await token.boundingBox();
 await p.waitForTimeout(500);
 const desk=await spot('glm').boundingBox();
 const x=desk.x-18,y=desk.y+40;
 assert.ok(x>0&&y>0&&x<p.viewportSize().width&&y<p.viewportSize().height);
 await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
 await p.mouse.down();
 await p.mouse.move(x,y,{steps:8});
 await p.locator('.ui5-drag-synergy-pill').first().waitFor();
 const arcs=await p.locator('.ui5-synergy-bezier').evaluateAll(els=>els.map(e=>({
  ice:e.classList.contains('is-ice'),gold:e.classList.contains('is-gold'),length:e.getTotalLength(),from:e.getAttribute('d').split(' Q')[0]
 })));
 const pills=await p.locator('.ui5-drag-synergy-pill').evaluateAll(els=>els.map(e=>({label:e.innerText,kind:e.classList[1]})));
 assert.equal(arcs.length,expected.effects.length);
 assert.equal(pills.length,expected.effects.length);
 for(const [i,e] of expected.effects.entries()){
  const ice=e.kind!=='pair',kind={pair:'duo_adjacent',whitenoise:'white_noise',thermal:'thermal'}[e.kind];
  assert.ok(arcs[i].length>0&&arcs[i].ice===ice&&arcs[i].gold===!ice);
  assert.equal(arcs[i].from,'M '+x+' '+y);
  assert.equal(pills[i].kind,'is-'+kind);
  assert.ok(pills[i].label.endsWith((e.metric==='electricity'?'-':'+')+Math.round(100*Math.abs(e.multiplier-1))+'%'),pills[i].label);
 }
 await screenshot(p,'spatial');
 assert.equal((await slots(p)).auto.text,before);
 await p.mouse.move(2,2,{steps:5});
 await p.mouse.up();
 await p.locator('.ui5-drag-chibi-ghost').waitFor({state:'hidden'});
 await p.waitForTimeout(450);
 assert.equal((await slots(p)).auto.text,before);
 return {expected,arcs,pills,plaque,unchanged:true,layers:await canvas.getAttribute('data-desk-layers')};
}

export async function fittingCase(host,p,savedCommand){
 const root='harness/m7/0201/balance/wardrobe.json';
 const {seed,commands}=JSON.parse(gunzipSync(readFileSync(root+'.gz')));
 const log=commands.slice(0,json(root).wearableFrom);
 const state=replayCommands(createInitialState(c,seed),log,c);
 const wardrobe=wardrobeView(state,c);
 assert.deepEqual(wardrobe.unlockedAccessories,universalAccessories);
 const text=save(c,seed,log,state);
 await openFixture(host,p,text);
 await p.locator('.studio-dock button').first().click();
 await p.locator('.poster-card:visible').first().click();
 const choose=id=>p.locator('.ui2-rail-avatar').filter({has:p.locator('img[data-appearance^="'+id+'_"],img[data-appearance="'+id+'"]')}).first().click();
 await choose('gpt');
 await p.locator('.ui2-stage-controls button').filter({hasText:'专属演出'}).click();
 const manga=p.locator('dialog.ui3-manga-overlay[open]');
 await manga.waitFor();
 assert.equal(await manga.locator('.ui3-manga-panel').count(),3);
 const comic=await manga.getAttribute('data-manga');
 await screenshot(p,'manga');
 await p.keyboard.press('Escape');
 await manga.waitFor({state:'hidden'});
 let prefix=log;
 const outfits=[],accessories=[];
 async function wear(character,action,key){
  const button=p.locator('[data-wardrobe-'+action+'="'+key+'"]:enabled');
  await button.click();
  const persisted=await savedCommand(p,prefix);
  const doc=JSON.parse(persisted);
  assert.deepEqual(doc.commands.at(-1),{type:'staff',action,character,[action]:key});
  prefix=doc.commands;
  assert.equal(await button.getAttribute('aria-pressed'),'true');
  if(action==='accessory')await p.locator('.ui3-profile-stage-hero .ui5-stage-actor [data-accessory-svg="'+key+'"]').waitFor();
  return doc.stateHash;
 }
 const toggle=p.locator('[data-wardrobe-toggle]');
 await toggle.click();
 for(const id of ['gpt','qwen']){
  if(id!=='gpt')await choose(id);
  const choices=id==='gpt'?['astra_dragon','astra_star']:outfitSeries.filter(k=>!k.startsWith('astra_')&&k!=='base').concat('base');
  for(const outfit of choices)outfits.push({id,outfit,stateHash:await wear(id,'outfit',outfit)});
 }
 assert.deepEqual(outfits.map(r=>r.outfit).sort(),[...outfitSeries].sort());
 for(const accessory of universalAccessories)accessories.push({accessory,stateHash:await wear('qwen','accessory',accessory)});
 const raw=(await slots(p)).auto.text;
 assert.equal(hash(restore(c,raw).state),accessories.at(-1).stateHash);
 await screenshot(p,'all-looks');
 return {comic,panels:3,outfits,accessories};
}
