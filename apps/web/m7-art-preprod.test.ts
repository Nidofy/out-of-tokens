// Retain the pinned field and portal tests from ac9dac16. The integration
// branch ships the runtime subset, not a second store of masters and rejects.
import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {statSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {officeCamera, slotPoint, separateOfficeLabels} from './src/office-scene-spec.js';
import {meetingHitBox} from './src/office-hit-area.js';
const root='apps/web/public/art';
const readJson=(file:string)=>JSON.parse(readFileSync(file,'utf8'));
const catalog=(root:string,batch:string,wave:string)=>readJson(join(root,'m7-expansion/catalogs',batch,wave,'catalog.json'));

it('ships only accepted layers, with exact CRC-independent bytes outside CORE',()=>{
 const index=readJson('apps/web/dist/offline-assets.json');
 const catalogs=join(root,'m7-expansion/catalogs');
 const files=new Set<string>();
 for(const path of readdirSync(catalogs,{recursive:true,encoding:'utf8'})){
    if(!path.endsWith('catalog.json'))continue;
    const cat=readJson(join(catalogs,path));
    expect(index.coreAssets).not.toContain('art/m7-expansion/catalogs/'+path.replaceAll('\\','/'));
    for(const a of cat.assets){
        expect(files.has(a.file)).toBe(false);files.add(a.file);
        expect(index.deferredAssets).toContain('art/'+a.file);
        for(const dir of [root,'apps/web/dist/art']){
          const bytes=readFileSync(join(dir,a.file));
          expect(bytes.length).toBe(a.bytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(a.sha256);
        }
    }
 }
 expect([...files].filter(x=>x.startsWith('furniture/'))).toHaveLength(27);
 expect([...files].filter(x=>x.startsWith('scenes/'))).toHaveLength(8);
 expect([...files].filter(x=>x.includes('/harnesses/'))).toHaveLength(6);
 expect([...files].filter(x=>x.includes('/plugins/'))).toHaveLength(8);
});
it('recounts the three disjoint offline tiers and rejects prefetch creep',()=>{
 const index=readJson('apps/web/dist/offline-assets.json');
 const {CORE,WARM_DEFERRED,ON_DEMAND_PACKS}=index.tiers;
 const bytes=(list:string[])=>list.reduce((sum,f)=>sum+statSync('apps/web/dist/'+f).size,0);
 expect([...CORE,...WARM_DEFERRED,...ON_DEMAND_PACKS].sort()).toEqual([...index.assets].sort());
 expect(new Set(index.assets).size).toBe(index.assets.length);
 expect(bytes(CORE)).toBe(index.coreBytes);expect(index.coreBytes).toBeLessThanOrEqual(6200000);
 expect(bytes(index.assets)).toBe(index.fullBytes);
 expect(index.largestWarm).toBeLessThanOrEqual(4500000);
 expect(CORE.filter((p:string)=>p.includes('/portraits/avatars/')&&p.endsWith('.webp'))).toHaveLength(4);
 expect(WARM_DEFERRED.every((p:string)=>/^art\/(scenes|arena\/toppers|chibi\/characters|portraits\/(avatars|base|flagship|academy))\//.test(p))).toBe(true);
 expect(WARM_DEFERRED.filter((p:string)=>p.startsWith('art/scenes/'))).toHaveLength(8);
 expect(ON_DEMAND_PACKS).toContain('art/furniture/arch-board-back.webp');
});
it('uses real chapter slot positions and checks six 44px hit areas and the label solver', () => {
  const {slots, furniture} = catalog(root,'15c','0.18.0');
  const keys = [['work', 16], ['meeting', 2], ['lounge', 3], ['server', 2]] as const;
  for (const chapter of [1, 2, 3, 4]) {
    const expected = Object.fromEntries(keys.flatMap(([zone, count]) => Array.from({length:count}, (_, i) => {
      const id = zone + '-' + (i + 1);
      const {x, y} = slotPoint(id, chapter);
      return [id, [x, y]];
    })));
    expect(slots).toEqual(expected);
  }
  const board = furniture.find((f:{kind:string}) => f.kind === 'arch-board');
  const centers = [1, 2].flatMap(n =>
    (board.seatOffsets as number[]).map(dx => slotPoint('meeting-' + n, 4).x + dx));
  expect(centers).toEqual([96, 180, 264, 336, 420, 504]);
  for(const scale of [1024/1920,2/3,844/1080,1]){
    const areas=centers.map(x=>{const b=meetingHitBox(scale,x);return {left:(x+b.x)*scale,right:(x+b.x+b.width)*scale};});
    areas.forEach((a,i)=>{
      expect(a.right-a.left).toBeGreaterThanOrEqual(43.9999);
      if(i)expect(a.left).toBeGreaterThan(areas[i-1]!.right);
    });
  }
  for (const zoom of [1, 2/3]) {
    expect(meetingHitBox(zoom).width*zoom).toBeGreaterThanOrEqual(44);
    const labels = separateOfficeLabels(centers.map((x, i) =>
      ({id:String(i), x:x*zoom, y:580*zoom, width:44, height:20})), 1920*zoom, 1080*zoom);
    expect(labels).toHaveLength(6);
    centers.slice(1).forEach((x, i) => {
      expect((x - centers[i]!) * zoom).toBeGreaterThanOrEqual(44);
      expect(labels[i+1]!.x - labels[i]!.x).toBeGreaterThanOrEqual(44);
    });
  }
});

it('keeps the lab portal inside the overview at desktop and tablet sizes without moving work-1', () => {
  const {portal, slots} = catalog(root, '15c', '0.18.0');
  expect(slots['work-1']).toEqual([640, 620]);
  expect(portal.scenes).toEqual(['scenes/lab.webp', 'scenes/lab-night.webp']);
  expect(portal.coordinateSystem).toBe('world-px');
  const [x, y] = portal.centerPx;
  const [l, t, r, b] = portal.entryRectPx;
  expect([l+r, t+b]).toEqual([2*x, 2*y]);
  expect(Math.hypot(r-x, b-y)).toBeLessThan(portal.clearRadiusPx);
  for (const [width, height] of [[1920,1080], [1280,720], [1024,768], [1366,768]] as const) {
    const cam = officeCamera(width, height, 'overview');
    const radius = portal.clearRadiusPx * cam.scale;
    const cx = x * cam.scale + cam.x;
    const cy = y * cam.scale + cam.y;
    expect(Math.min(cx, cy, width-cx, height-cy)).toBeGreaterThan(radius);
    expect(Math.min(r-l, b-t) * cam.scale).toBeGreaterThanOrEqual(44);
  }
});

it('integrates only pinned pilot looks, resolves the exact socket and rejects unregistered forms',()=>{
 const manifest=readJson('apps/web/dist/offline-assets.json');
 const rows=catalog(root,'17','0.18.5').assets as {file:string}[];
 expect(rows.filter(a=>a.file.endsWith('.webp'))).toHaveLength(60);
 expect(rows.filter(a=>a.file.endsWith('rig.json'))).toHaveLength(4);
 const map=readJson(join(root,'arena/appearance-toppers.json'));
 const t=map.byAppearanceId;
 expect(t.gpt_astra_star.topperId).toBe('star_knot');expect(t.gpt_astra_dragon.topperId).toBe('dragon_horn');
 for(const id of ['llama','gemini','gemini_neon']){
  expect(t[id+'_base'].suppressTopEarPatch).toBe(true);expect(t[id+'_base'].topper).toBeNull();
 }
 const extra=['gpt_astra_star','gpt_sol','claude_opus','gemini_neon','bluewhale_flash'];
 for(const id of extra){
  const rig=readJson(join(root,'chibi/characters',id,'rig.json'));
  expect(rig.id).toBe(id);
  const spec=t[id==='gpt_astra_star'?id:id+'_base'];
  expect(spec.avatar).toBe('portraits/avatars/'+id+'.webp');
  expect(manifest.warmAssets).toContain('art/'+spec.avatar);
  if(spec.topper)expect(manifest.warmAssets).toContain('art/'+spec.topper);
  expect(manifest.onDemandAssets).toContain('art/portraits/expressions/'+id+'-focused.webp');
  const work=rig.poses.work_front;
  expect(work.anchors.deskClipY).toBe(370);
  if(id==='bluewhale_flash'){
   expect(work.desktopProp).toMatchObject({screenSide:'left',kind:'riceBall'});
   expect(work.desktopProp.bottomY).toBeLessThanOrEqual(342);
  }
 }
 expect(new Set(['llama','grok','minimax','seedance','mistral'].map(id=>t[id+'_base'].topperId)).size).toBe(5);
});

it('covers ten more rigs, five academy switches and every distinct tournament socket',()=>{
 const index=readJson('apps/web/dist/offline-assets.json');
 const specs=readJson(join(root,'arena/appearance-toppers.json')).byAppearanceId;
 expect(Object.keys(specs)).toHaveLength(32);
 for(const key of Object.keys(specs)){
   const look=specs[key];
   for(const asset of [look.avatar,look.topper].filter(Boolean)){
      expect(index.assets).toContain('art/'+asset);
      expect(statSync(join(root,asset)).size).toBeGreaterThan(500);
   }
 }
 for(const id of ['gpt_luna','gpt_terra','claude_fable','claude_haiku','gemini_helium','gemini_hydrogen','qwen_coder','kimi_k2','glm_air','mistral_large']){
    const rig='chibi/characters/'+id+'/rig.json';
    const {id:actor,poses}=readJson(join(root,rig));
    expect(actor).toBe(id);
    expect(poses.work_front.anchors.deskClipY).toBe(370);
    expect(index.warmAssets).toContain('art/'+rig);
    expect(index.warmAssets).toContain('art/'+specs[id+'_base'].avatar);
    for(const pose of ['stand_3q','walk_3q','work_front','rest_3q','back_3q'])
        expect(index.warmAssets).toContain('art/chibi/characters/'+id+'/'+pose+'.webp');
    expect(index.onDemandAssets).toContain('art/portraits/expressions/'+id+'-focused.webp');
 }
 for(const id of ['claude','qwen','gemini','glm','grok']){
    const key=id+'_academy';
    expect(specs[key].avatar).not.toBe(specs[id+'_base'].avatar);
    expect(index.warmAssets).toContain('art/'+specs[key].avatar);
    expect(index.warmAssets).toContain('art/portraits/academy/'+id+'-base.webp');
 }
 expect(index.onDemandAssets).toContain('art/m7-expansion/cg/cg-endless-26-reunion.webp');
 for(const dir of ['bosses','stages','npcs','trophies']){
    const rows=readdirSync(join(root,'arena',dir));
    expect(rows).toHaveLength(dir==='bosses'?2:dir==='npcs'?6:5);
    for(const file of rows)expect(index.onDemandAssets).toContain('art/arena/'+dir+'/'+file);
 }
});
