import {it,expect,vi} from 'vitest';
import {readdirSync,readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {chapterBannerArt,projectCoverArt,financeArt,ritualBackdropArt,stampSealCrestArt} from './src/generated-art.js';
import {emoteArt,giftArt,clientArt,teaBreakArt} from './src/living-art.js';
import {studioFurniture, decorPropArt, decorPropIds, furnitureKinds, furnitureLayerArt, furniturePreviewArt} from './src/furniture-art.js';
import {avatarPortraitArt, basePortraitArt, expressionAvatarArt, flagshipPortraitArt, portraitCharacters, portraitEmotions} from './src/portraits-art.js';
import {endingArt, paperclipMascotArt, storyClientArt, worldArt} from './src/story-art.js';
import {expansionOutcomeArt, expansionSoftwareArt, expansionVignetteArt, worldTownMapArt} from './src/expansion-art.js';

// Full-batch byte comparisons exceeded 5s before Batch 6 on this Windows host.
// This is an integrity test, not a performance gate; retain every byte assertion.
vi.setConfig({testTimeout:15000});

function resolveHistoricalPath(file: string): string {
 return file.replace(/^apps\/web\/public\/art\/(ai-village|stage-b)\//, 'art/legacy-archive/$1/');
}

it('ships all nineteen Living assets, original masters and whitelist paths with verified provenance',()=>{
 const emotes=['coffee','idea','sweat','sleepy','rice','sparkle'];
 const gifts=['rice-bento','espresso-pods','fountain-pen','prism-sketchbook','vinyl-coaster','keycap-artisan'];
 const clients=['tea-lin','book-zhou','tech-yan','curator-su','oss-zhe','vc-lu'];
 const paths=[...emotes.map(emoteArt),...gifts.map(giftArt),...clients.map(clientArt),teaBreakArt];
 expect(paths).toEqual([...emotes.map(id=>`./art/living/emote-${id}.webp`),...gifts.map(id=>`./art/living/gift-${id}.webp`),...clients.map(id=>`./art/living/client-${id}.webp`),'./art/living/card-tea-break.webp']);
 for(const id of ['','../coffee','../../office/basic','constructor','__proto__','toString','coffee/../../x','%2e%2e','COFFEE']){
  expect(emoteArt(id)).toBe('./art/living/emote-sparkle.webp');expect(giftArt(id)).toBe('./art/living/gift-keycap-artisan.webp');expect(clientArt(id)).toBe('./art/living/client-book-zhou.webp');
 }
 type Entry={file:string;publicFile?:string;sha256:string;bytes:number;width:number;height:number;alphaRange:[number,number];model:string};
 const entries=JSON.parse(readFileSync(resolve('art/art-batch-6/manifest.json'),'utf8')) as Entry[];
 const runtime=entries.filter(e=>e.publicFile),masters=entries.filter(e=>e.file.startsWith('masters/'));
 expect(runtime).toHaveLength(19);expect(masters).toHaveLength(19);expect(new Set(entries.map(e=>e.file)).size).toBe(38);
 expect(runtime.map(e=>'./'+e.publicFile).sort()).toEqual([...paths].sort());
 expect(readdirSync(resolve('apps/web/public/art/living')).sort()).toEqual(paths.map(p=>p.split('/').at(-1)!).sort());
 const offline=JSON.parse(readFileSync(resolve('apps/web/dist/offline-assets.json'),'utf8')) as {assets:string[]};
 const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
 for(const e of entries){
  const bytes=readFileSync(resolve('art/art-batch-6',e.file));expect(bytes.length).toBe(e.bytes);expect(sha(bytes)).toBe(e.sha256);expect(e.model).toMatch(/unknown|not exposed/i);
  if(e.file.startsWith('masters/')){expect(bytes.subarray(1,4).toString()).toBe('PNG');expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([e.width,e.height]);}
  if(!e.publicFile)continue;
  const banner=e.publicFile.endsWith('card-tea-break.webp'),client=e.publicFile.includes('/client-'),emote=e.publicFile.includes('/emote-');
  expect([e.width,e.height]).toEqual(banner?[640,360]:client?[256,256]:[128,128]);
  expect(e.bytes).toBeLessThan(banner?160000:client?60000:emote?30000:35000);
  if(!banner)expect(e.alphaRange).toEqual([0,255]);
  expect(offline.assets).toContain(e.publicFile);
  for(const folder of ['public','dist']){const copy=readFileSync(resolve('apps/web',folder,e.publicFile));expect(copy.length).toBe(e.bytes);expect(sha(copy)).toBe(e.sha256);}
  const master=masters.find(m=>m.file===e.file.replace('runtime/','masters/').replace('.webp','.png'));expect(master).toBeDefined();
 }
});

it('maps chapter, project, finance and ritual art to shipped offline assets',()=>{
 const offline=JSON.parse(readFileSync(resolve('apps/web/dist/offline-assets.json'),'utf8')) as {assets:string[]};
 const covers=['garage','incubator','release-night','crisis-429','last-token'];
 const paths=[ritualBackdropArt,stampSealCrestArt];
 for(const [chapter,name] of covers.entries()){
  const path=`./art/cards/project-${name}.webp`;
  expect(chapterBannerArt(chapter)).toBe(path);expect(projectCoverArt('unknown',chapter)).toBe(path);
  expect(projectCoverArt('incubator',chapter)).toBe('./art/cards/project-incubator.webp');paths.push(path);
 }
 for(const chapter of [-1,5,NaN,Infinity])expect(chapterBannerArt(chapter)).toBe('./art/cards/project-last-token.webp');
 expect(projectCoverArt('unknown')).toBe('./art/cards/project-incubator.webp');
 for(const kind of ['quota-pack','plan-basic','plan-pro','ledger-loan'] as const){const path=financeArt(kind);expect(path).toBe(`./art/upgrades/finance-${kind}.webp`);paths.push(path);}
 expect(ritualBackdropArt).toBe('./art/cards/ritual-stage-backdrop.webp');expect(stampSealCrestArt).toBe('./art/cards/stamp-seal-crest.webp');
 for(const path of paths){expect(offline.assets).toContain(path.slice(2));expect(readFileSync(resolve('apps/web/dist',path))).toEqual(readFileSync(resolve('apps/web/public',path)));}
});

it('rejects a hash-valid package declaring desktop without its executable and stale web build metadata',()=>{
 const root=mkdtempSync(join(tmpdir(),'oot-package-test-')),sha='1'.repeat(40),files:Record<string,string>={};
 const put=(file:string,text:string)=>{const path=join(root,file);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,text);files[file]=createHash('sha256').update(text).digest('hex');};
 const metadata={sourceCommit:sha,engineVersion:'0.11.0',contentVersion:'m5-1'};
 try{
  for(const file of ['start.mjs','start.cmd','web/index.html','dsh/dist/index.js','dsh/dist/client.js','dsh/dist/content.json','dsh/cordis.patch.yml'])put(file,'fixture');
  for(const file of ['web/build-meta.json','dsh/dist/build-meta.json'])put(file,JSON.stringify(metadata));
  const manifest=()=>writeFileSync(join(root,'manifest.json'),JSON.stringify({schemaVersion:1,...metadata,desktopIncluded:true,files}));
  const verify=()=>spawnSync(process.execPath,[resolve('scripts/verify-playtest.mjs'),root],{encoding:'utf8'});
  manifest();let result=verify();expect(result.status).not.toBe(0);expect(result.stderr).toContain('MISSING:desktop/out-of-tokens.exe');
  put('web/build-meta.json',JSON.stringify({...metadata,sourceCommit:'2'.repeat(40)}));manifest();result=verify();expect(result.status).not.toBe(0);expect(result.stderr).toContain('BUILD_SOURCE_MISMATCH');
 }finally{rmSync(root,{recursive:true,force:true});}
});

it('includes generated PWA icons in tiered precache and excludes archived Stage B / PaperDoll bloat from dist',()=>{
 const publicRoot=resolve('apps/web/public'),dist=resolve('apps/web/dist');
 const offline=JSON.parse(readFileSync(join(dist,'offline-assets.json'),'utf8')) as {assets:string[];coreAssets:string[];deferredAssets:string[]};
 const manifest=JSON.parse(readFileSync(join(publicRoot,'manifest.webmanifest'),'utf8')) as {icons:{src:string}[]};
 for(const icon of manifest.icons){const path=icon.src.replace('./','');expect(offline.assets).toContain(path);expect(offline.coreAssets).toContain(path);expect(readFileSync(join(dist,path))).toEqual(readFileSync(join(publicRoot,path)));}
 expect([...offline.coreAssets,...offline.deferredAssets].sort()).toEqual([...offline.assets].sort());
 const coreBytes=offline.coreAssets.reduce((sum,f)=>sum+readFileSync(join(dist,f)).length,0);
 expect(coreBytes).toBeLessThanOrEqual(8*1024*1024);
 expect(offline.assets.some(f=>f.startsWith('art/stage-b/')||(f.startsWith('art/ai-village/')&&f!=='art/ai-village/LICENSE.txt'))).toBe(false);
 const portraits=JSON.parse(readFileSync(resolve('art/legacy-archive/stage-b/manifest.json'),'utf8')) as {file:string;sha256:string;bytes:number}[];
 for(const entry of portraits){const path='art/stage-b/'+entry.file;expect(offline.assets).not.toContain(path);expect(createHash('sha256').update(readFileSync(resolve('art/legacy-archive/stage-b',entry.file))).digest('hex')).toBe(entry.sha256);expect(entry.bytes).toBeLessThan(200000);}
});

it('verifies each generated runtime asset and its offline copy against provenance',()=>{
 for(const dir of readdirSync(resolve('art')).filter(name=>/^art-batch-[2345]$/.test(name))){
  const manifest=JSON.parse(readFileSync(resolve('art',dir,'manifest.json'),'utf8')) as {file:string;publicFile?:string;sha256:string;bytes:number}[];
  const offline=JSON.parse(readFileSync(resolve('apps/web/dist/offline-assets.json'),'utf8')) as {assets:string[]};
  for(const entry of manifest.filter(e=>e.publicFile)){
   const archivedStageB=entry.publicFile!.startsWith('art/stage-b/');
   const limit=dir!=='art-batch-5'?400000:archivedStageB?200000:entry.publicFile!.startsWith('art/upgrades/')?40000:entry.publicFile!.endsWith('stamp-seal-crest.webp')?50000:180000;
   expect(entry.bytes).toBeLessThan(limit);
   if(archivedStageB){
    expect(offline.assets).not.toContain(entry.publicFile);
    const archivedBytes=readFileSync(resolve('art/legacy-archive',entry.publicFile!.slice(4)));
    expect(archivedBytes.length).toBe(entry.bytes);
    expect(createHash('sha256').update(archivedBytes).digest('hex')).toBe(entry.sha256);
    expect(readFileSync(resolve('art',dir,entry.file))).toEqual(archivedBytes);
    continue;
   }
   expect(offline.assets).toContain(entry.publicFile);
   for(const folder of ['public','dist']){const bytes=readFileSync(resolve('apps/web',folder,entry.publicFile!));expect(bytes.length).toBe(entry.bytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(entry.sha256);}
   expect(readFileSync(resolve('art',dir,entry.file))).toEqual(readFileSync(resolve('apps/web/public',entry.publicFile!)));
  }
 }
});

import {experienceArt,experienceArtPaths} from './src/experience-art.js';
it('verifies all eight Batch 7 assets, provenance, whitelist, dimensions and offline bytes',()=>{
 const entries=JSON.parse(readFileSync(resolve('art/art-batch-7/manifest.json'),'utf8')) as {id:string;file:string;publicFile?:string;sha256:string;bytes:number;width:number;height:number;model:string;promptFile:string;promptSha256:string}[];
 expect(entries).toHaveLength(16);const runtime=entries.filter(e=>e.publicFile);expect(runtime).toHaveLength(8);
 const expected=['outcome-tea-menu','outcome-cafe-sign','outcome-community-web','outcome-bookshop-system','outcome-bookshop-guide','outcome-workshop-display','vignette-rest-corner','vignette-first-delivery'].sort();
 expect(runtime.map(e=>e.id).sort()).toEqual(expected);expect(entries.filter(e=>!e.publicFile).map(e=>e.id).sort()).toEqual(expected);
 expect(new Set(entries.map(e=>e.file)).size).toBe(16);
 expect(readdirSync(resolve('apps/web/public/art/experience')).sort()).toEqual(expected.map(id=>id+'.webp').sort());
 const originalSamples={'outcome-tea-menu':'5fa39c0ba38150bb3507e2f52fecaa3bd6ca66096de4682cdce26999b620638c','vignette-rest-corner':'58d3213405597fdc41528c54dc8570aafa93424f5ce22c3b3cb9ec417cfafc96'};
 for(const [id,sha] of Object.entries(originalSamples))expect(runtime.find(e=>e.id===id)!.sha256).toBe(sha);
 const offline=JSON.parse(readFileSync(resolve('apps/web/dist/offline-assets.json'),'utf8')) as {assets:string[]};
 expect(runtime.map(e=>'./'+e.publicFile).sort()).toEqual(Object.values(experienceArtPaths).sort());
 for(const id of ['__proto__','constructor','../x','outcome-unknown'])expect(experienceArt(id)).toBeNull();
 let total=0;
 for(const e of entries){
  const prompt=readFileSync(resolve('art/art-batch-7',e.promptFile));expect(createHash('sha256').update(prompt).digest('hex')).toBe(e.promptSha256);
  const bytes=readFileSync(resolve('art/art-batch-7',e.file));expect(bytes.length).toBe(e.bytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(e.sha256);expect(e.model).toContain('unknown');
  if(!e.publicFile){expect([bytes.readUInt32BE(16),bytes.readUInt32BE(20)]).toEqual([e.width,e.height]);continue;}
  expect(bytes.subarray(0,4).toString()).toBe('RIFF');expect(bytes.subarray(12,16).toString()).toBe('VP8 ');
  expect([bytes.readUInt16LE(26)&0x3fff,bytes.readUInt16LE(28)&0x3fff]).toEqual([e.width,e.height]);
  const banner=e.file.includes('vignette-');expect([e.width,e.height]).toEqual(banner?[960,320]:[768,512]);expect(e.bytes).toBeLessThanOrEqual(banner?150000:100000);total+=e.bytes;
  expect(offline.assets).toContain(e.publicFile);
  for(const folder of ['public','dist'])expect(readFileSync(resolve('apps/web',folder,e.publicFile))).toEqual(bytes);
 }
 expect(total).toBeLessThanOrEqual(900000);
});

import {chibiCharacters, chibiFxIds, hasChibiRig, chibiRigPath, chibiFxArt} from './src/chibi-art.js';

const batch8Fx = ['emote-focus', 'emote-sweat', 'emote-crash', 'emote-zzz',
 'emote-excited', 'emote-daze', 'prop-code_bit', 'prop-coffee_cup'];
const batch9Fx = ['emote-slack', 'emote-anger', 'emote-dizzy', 'emote-heart', 'emote-alert',
 'emote-spark', 'prop-doc_page', 'prop-smoke_puff', 'prop-dust_step', 'prop-heal_leaf'];

const batch10ACharacters = ['qwen', 'llama', 'mistral', 'gpt', 'claude'] as const;
const batch10BCharacters = ['kimi', 'gemini', 'grok', 'glm', 'minimax', 'seedance'] as const;
// Exact additional delivery manifest pinned from ac9dac16. Never filter away
// unexpected files in legacy directories: compare to the union of both waves.
const expansionFiles=(JSON.parse(readFileSync('harness/m7/0190/extra-sha.json','utf8')) as {file:string;sha256:string;bytes:number}[]);
const addedPaths=expansionFiles.map(x=>'art/'+x.file);
it('re-verifies SHA-256 for each M7 newcomer and appearance in both distribution trees',()=>{
 for(const {file,sha256,bytes} of expansionFiles){
  for(const root of ['apps/web/public','apps/web/dist','apps/dsh/dist/web']){
   const copy=readFileSync(join(root,'art',file));
   expect(copy.length).toBe(bytes);expect(createHash('sha256').update(copy).digest('hex')).toBe(sha256);
  }
 }
});
const chibiPoses = ['stand_3q', 'walk_3q', 'work_front', 'rest_3q', 'back_3q'] as const;

type Pixels = [string, number, number, number[], number[], number | null, number, number];

function inspectChibiPixels(paths: string[]): Pixels[] {
 const inspect = spawnSync('python', ['-c', [
  'import json, math, sys',
  'from PIL import Image, ImageChops',
  'result = []',
  'for path in sys.argv[1:]:',
  '    with Image.open(path) as image:',
  '        alpha = image.getchannel("A")',
  '        l,t,r,b = alpha.getbbox()',
  '        band = alpha.crop((l, b-math.ceil((b-t)*0.15), r, b))',
  '        columns = [x+l for y in range(band.height) for x in range(band.width) if band.getpixel((x,y))] if image.width == 512 else []',
  '        head = alpha.crop((l,t,r,t+math.ceil((b-t)*0.45))).getbbox()',
  '        red,green,blue = image.convert("RGB").split()',
  '        ink = ImageChops.lighter(red, ImageChops.lighter(green,blue)).point(lambda c: 255 if c==0 else 0)',
  '        cutoff = 1 if image.format == "WEBP" else 14',
  '        black = ImageChops.multiply(ink, alpha.point(lambda a: 255 if a>=cutoff else 0)).histogram()[255]',
  '        result.append([image.format, *image.size, alpha.getextrema(), [l,t,r,b], sum(columns)/len(columns) if columns else None, head[2]-head[0], black])',
  'print(json.dumps(result))',
 ].join('\n'), ...paths], {encoding: 'utf8'});
 expect(inspect.status, inspect.error?.message ?? inspect.stderr).toBe(0);
 return JSON.parse(inspect.stdout);
}

it('limits chibi paths to all twelve studio partners and eighteen shipped stickers', () => {
 expect(chibiCharacters).toEqual(['bluewhale', ...batch10ACharacters, ...batch10BCharacters]);
 expect(chibiFxIds).toEqual([...batch8Fx, ...batch9Fx]);
 for (const id of chibiCharacters) {
  expect(hasChibiRig(id)).toBe(true);
  expect(chibiRigPath(id)).toBe(`./art/chibi/characters/${id}/rig.json`);
 }
 for (const id of chibiFxIds) expect(chibiFxArt(id)).toBe(`./art/chibi/fx/${id}.webp`);
 for (const id of ['', '../bluewhale', 'fx/../../x', '..\\bluewhale', '%2e%2e', '/emote-focus',
  'constructor', '__proto__', 'toString', 'Bluewhale', 'emote-focus?x']) {
  expect(hasChibiRig(id)).toBe(false);
  expect(chibiRigPath(id)).toBeNull();
  expect(chibiFxArt(id)).toBe('./art/chibi/fx/emote-excited.webp');
 }
});

it.each([8, 9])('checks Art-Batch %i PNGs, decoded WebP geometry, rig, catalog and offline copies', batchNo => {
 const batch = 'art/art-batch-' + batchNo;
 const characterDir = 'art/chibi/characters/bluewhale';
 const poseIds = ['stand_3q', 'walk_3q', 'work_front', 'rest_3q'];
 const ref = 'art/art-batch-8/masters/bluewhale/ref_sheet.png';
 const portrait = 'apps/web/public/art/ai-village/portraits/bluewhale.png';
 const paths = [characterDir + '/rig.json', 'art/chibi/fx/catalog.json'];
 const sha = (path: string) => createHash('sha256').update(readFileSync(resolve(resolveHistoricalPath(path)))).digest('hex');
 type Entry = {
  id: string; file: string; publicFile?: string; sha256: string; bytes: number;
  width: number; height: number; alphaBounds: number[]; alphaRange: number[];
  model: string; tool: string; parameters: {transparent_background: boolean}; prompt: string;
  references: {file: string; sha256: string}[]; masterSha256?: string;
  visiblePureBlackPixels?: number;
  normalization?: {visibleHeight: number; feet: number[]; shoeCentroidX: number; warnings: string[];
   standHeadWidth?: number; backHeadWidth?: number; headWidthRatio?: number};
 };
 const entries: Entry[] = JSON.parse(readFileSync(join(batch, 'manifest.json'), 'utf8'));
 const runtimeIds = batchNo === 8 ? [...poseIds, ...batch8Fx] : ['back_3q', ...batch9Fx];
 const masterIds = batchNo === 8 ? ['ref_sheet', ...runtimeIds] : runtimeIds;
 const masters = entries.filter(e => !e.publicFile);
 const runtime = entries.filter(e => e.publicFile);
 expect(masters.map(e => e.id).sort()).toEqual([...masterIds].sort());
 expect(runtime.map(e => e.id).sort()).toEqual([...runtimeIds].sort());
 const pixels = inspectChibiPixels([...entries.map(e => resolve(batch, e.file)),
  resolve('apps/web/public', characterDir, 'stand_3q.webp')]);
 const rig = JSON.parse(readFileSync(resolve('apps/web/public', paths[0]!), 'utf8'));
 expect(rig).toMatchObject({schemaVersion: 2, renderer: 'maple-chibi', id: 'bluewhale', canvas: [512,512],
  feet: [256,480], visibleHeight: 400, facingDefault: 'right', heightScale: 1, optionalPoses: {back_3q: {file: 'back_3q.webp'},
   react_front: null}, faceOverrides: null, motionProfile: {walkSpeed: 1, hopHeight: 10, stepCadenceHz: 3.2,
   squashAmount: 0.06, breathAmp: 0.025}});
 expect(Object.keys(rig.poses).sort()).toEqual([...poseIds].sort());
 expect(rig.anchors).toEqual(rig.poses.stand_3q.anchors);
 const catalog = JSON.parse(readFileSync(resolve('apps/web/public', paths[1]!), 'utf8')) as
  {id: string; file: string; bytes: number; sha256: string; anchor: string; animationPreset: string; scale: number}[];
 expect(catalog.map(item => item.id)).toEqual(chibiFxIds);
 // Preserve every historical field and catalog position at the Phase 1 baseline.
 const jsonHash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
 expect(jsonHash({...rig, optionalPoses: {...rig.optionalPoses, back_3q: null}}))
  .toBe('ba25d939bf71b681cfea4ccbd0b40fd0df22058193625fa1c82aaa9b7aaa19e7');
 expect(jsonHash(catalog.slice(0, 8))).toBe('9dbe42f1255777b708f23afdfb946294e0685b954a0b0c427e153a792426d37a');
 for (const [index, e] of entries.entries()) {
  const pose = poseIds.includes(e.id) || e.id === 'back_3q';
  const character = e.id === 'ref_sheet' || pose;
  const masterFile = `masters/${character ? 'bluewhale' : 'fx'}/${e.id}.png`;
  const relative = `${pose ? 'characters/bluewhale' : 'fx'}/${e.id}.webp`;
  expect(e.file).toBe(e.publicFile ? 'runtime/' + relative : masterFile);
  const local = resolve(batch, e.file);
  expect(sha(local)).toBe(e.sha256);
  expect(readFileSync(local).length).toBe(e.bytes);
  expect(e.tool).toBe('built-in image_gen');
  expect(e.model).toBe('unknown; not exposed');
  expect(e.parameters.transparent_background).toBe(true);
  expect(e.prompt.length).toBeGreaterThan(100);
  let references: string[] = [];
  if (e.id === 'ref_sheet') references = [portrait, 'apps/web/public/art/stage-b/bluewhale.r1.webp'];
  else if (e.id === 'walk_3q' || e.id === 'back_3q') references = [ref, 'art/art-batch-8/masters/bluewhale/stand_3q.png'];
  else if (pose) references = [ref, portrait];
  else if (batchNo === 9) references = ['emote-focus', 'emote-sweat', 'prop-coffee_cup']
   .map(id => 'art/art-batch-8/masters/fx/' + id + '.png');
  expect(e.references).toEqual(references.map(file => ({file, sha256: sha(file)})));
  const [format, width, height, range, bounds, centroid, headWidth, black] = pixels[index]!;
  expect([format, width, height, range, bounds]).toEqual([
   e.publicFile ? 'WEBP' : 'PNG', e.width, e.height, e.alphaRange, e.alphaBounds]);
  expect(range).toEqual([0,255]);
  expect(width).toBe(height);
  if (batchNo === 9) expect(black).toBe(0);
  if (!e.publicFile) continue;
  if (batchNo === 9) expect(e.visiblePureBlackPixels).toBe(black);
  expect(e.masterSha256).toBe(sha(join(batch, masterFile)));
  expect(e.publicFile).toBe('art/chibi/' + relative);
  paths.push(e.publicFile);
  expect(sha(resolve('apps/web/public', e.publicFile))).toBe(e.sha256);
  expect(width).toBe(pose ? 512 : 128);
  expect(e.bytes).toBeLessThan(pose ? 90000 : 25000);
  const [left, top, right, bottom] = bounds as [number, number, number, number];
  if (pose) {
   const actualHeight = bottom - top;
   expect(left).toBeGreaterThanOrEqual(12);
   expect(right - 1).toBeLessThanOrEqual(500);
   expect(bottom - 1).toBe(480);
   expect(actualHeight).toBe(e.id === 'work_front' ? 348 : 400);
   expect(centroid).not.toBeNull();
   expect(Math.abs(centroid! - 256)).toBeLessThanOrEqual(0.5);
   expect(e.normalization!.shoeCentroidX).toBeCloseTo(centroid!, 4);
   expect(e.normalization).toMatchObject({visibleHeight: actualHeight, feet: [256,480], warnings: []});
   const config = e.id === 'back_3q' ? rig.optionalPoses.back_3q : rig.poses[e.id];
   if (e.id === 'back_3q') {
    const standWidth = pixels.at(-1)![6];
    expect(e.normalization).toMatchObject({standHeadWidth: standWidth, backHeadWidth: headWidth,
     headWidthRatio: headWidth / standWidth});
   }
   expect(config).toMatchObject({file: e.id + '.webp', feet: [256,480], visibleHeight: actualHeight,
    mirrorable: e.id !== 'work_front', warnings: []});
   if (e.id === 'work_front') expect(config.seatedOffsetY).toBe(-42);
   expect(config.anchors.deskClipY).toBe(370);
   expect(config.anchors.headTop[1]).toBe(top);
   for (const name of ['headTop', 'faceCenter', 'emoteLeft', 'emoteRight', 'propHand']) {
    const point = config.anchors[name];
    expect(point).toHaveLength(2);
    expect(point.every((v: number) => Number.isInteger(v) && v >= 0 && v < 512)).toBe(true);
   }
  } else {
   expect(Math.min(left, top, 128-right, 128-bottom)).toBeGreaterThanOrEqual(16);
   const item = catalog.find(item => item.id === e.id)!;
   expect(item).toMatchObject({file: e.id + '.webp', bytes: e.bytes, sha256: e.sha256});
   expect(['headTop', 'emoteLeft', 'emoteRight', 'propHand']).toContain(item.anchor);
   expect(['pulse', 'drop', 'shake', 'float', 'pop', 'rise']).toContain(item.animationPreset);
   expect(item.scale).toBeGreaterThan(0);
  }
 }
 const offline = JSON.parse(readFileSync(resolve('apps/web/dist/offline-assets.json'), 'utf8')) as {assets: string[]};
 const allChibiPaths = ['art/chibi/fx/catalog.json',...addedPaths.filter(p=>p.startsWith('art/chibi/')),
  ...chibiCharacters.flatMap(id => ['rig.json', ...chibiPoses.map(p => p + '.webp')]
   .map(name => `art/chibi/characters/${id}/${name}`)),
  ...chibiFxIds.map(id => chibiFxArt(id).slice(2))];
 expect(offline.assets.filter(p => p.startsWith('art/chibi/')).sort()).toEqual(allChibiPaths.sort());
 for (const path of paths) expect(sha(join('apps/web/dist', path))).toBe(sha(join('apps/web/public', path)));
});

type Batch10Entry = {
 characterId: string; id: string; file: string; publicFile?: string; sha256: string; bytes: number;
 width: number; height: number; alphaRange: number[]; alphaBounds: number[]; model: string; tool: string;
 sourceSha256?: string; masterSha256?: string; blackPixelsAtAlpha14OrAbove?: number; visiblePureBlackPixels?: number;
 references?: {file: string; sha256: string}[]; parameters: {transparent_background: boolean};
 normalization?: {visibleHeight: number; poseScale: number; headWidthRatio: number; shoeCentroidX: number};
};
const batch10Profiles = {
 qwen: [1, 9, 3.1, 0.055, 0.024], llama: [0.96, 9, 2.9, 0.05, 0.024],
 mistral: [1.08, 11, 3.5, 0.065, 0.026], gpt: [1, 9, 3, 0.05, 0.023], claude: [0.98, 8.5, 2.95, 0.05, 0.022],
 kimi: [0.98, 9, 3, 0.05, 0.023], gemini: [1.04, 10, 3.25, 0.058, 0.025],
 grok: [1.06, 10.5, 3.35, 0.06, 0.026], glm: [0.94, 8, 2.8, 0.045, 0.021],
 minimax: [1.02, 9.5, 3.15, 0.055, 0.025], seedance: [1.05, 10, 3.3, 0.058, 0.025],
};
const batch10Versions = {
 qwen: 'qwen.qwq', llama: 'llama.3.1', mistral: 'mistral.large', gpt: 'gpt.4o', claude: 'claude.sonnet',
 kimi: 'kimi.k2', gemini: 'gemini.pro', grok: 'grok.3', glm: 'glm.plus', minimax: 'minimax.01', seedance: 'seedance.pro',
};

const phase3Cases = [
 ...batch10ACharacters.map(id => ({id, batchName: '10A', count: batch10ACharacters.length})),
 ...batch10BCharacters.map(id => ({id, batchName: '10B', count: batch10BCharacters.length})),
];
it.each(phase3Cases)('verifies Art-Batch $batchName masters, rig, decoded poses and offline copies for $id', ({id, batchName, count}) => {
 const batch = 'art/art-batch-' + batchName.toLowerCase();
 const publicDir = `art/chibi/characters/${id}`;
 const read = (path: string) => readFileSync(resolve(resolveHistoricalPath(path)));
 const sha = (path: string) => createHash('sha256').update(read(path)).digest('hex');
 const all: Batch10Entry[] = JSON.parse(readFileSync(join(batch, 'manifest.json'), 'utf8'));
 expect(all).toHaveLength(count * 12);
 const entries = all.filter(e => e.characterId === id);
 const masters = entries.filter(e => !e.publicFile);
 const runtime = entries.filter(e => e.publicFile && e.id !== 'rig');
 const names = ['ref_sheet', ...chibiPoses];
 const inventory = ['rig.json', ...chibiPoses.map(pose => pose + '.webp')].sort();
 const masterDir = `${batch}/masters/${id}`;
 const offline = JSON.parse(readFileSync('apps/web/dist/offline-assets.json', 'utf8')) as {assets: string[]};
 expect(readdirSync(masterDir).sort()).toEqual(names.map(pose => pose + '.png').sort());
 expect(masters.map(e => e.id).sort()).toEqual([...names].sort());
 expect(runtime.map(e => e.id).sort()).toEqual([...chibiPoses].sort());
 expect(entries.filter(e => e.id === 'rig')).toHaveLength(1);
 expect(readdirSync(join('apps/web/public', publicDir)).sort()).toEqual(inventory);
 expect(offline.assets.filter(path => path.startsWith(publicDir + '/')).sort()).toEqual(inventory.map(name => publicDir + '/' + name));
 for (const e of entries) {
  const file = e.publicFile ? e.file : join(batch, e.file);
  expect(read(file).length).toBe(e.bytes);
  expect(sha(file)).toBe(e.sha256);
  if (e.publicFile) {
   expect(e.publicFile).toBe(`${publicDir}/${e.id === 'rig' ? 'rig.json' : e.id + '.webp'}`);
   expect(e.file).toBe('apps/web/public/' + e.publicFile);
   expect(sha(join('apps/web/dist', e.publicFile))).toBe(e.sha256);
  }
 }
 const rig = JSON.parse(readFileSync(join('apps/web/public', publicDir, 'rig.json'), 'utf8'));
 const [walkSpeed, hopHeight, stepCadenceHz, squashAmount, breathAmp] = batch10Profiles[id];
 expect(rig).toMatchObject({schemaVersion: 2, renderer: 'maple-chibi', id, feet: [256,480], visibleHeight: 400,
  canvas: [512,512], facingDefault: 'right', heightScale: 1, optionalPoses: {react_front: null}, faceOverrides: null,
  motionProfile: {walkSpeed, hopHeight, stepCadenceHz, squashAmount, breathAmp}});
 expect(Object.keys(rig.poses).sort()).toEqual(chibiPoses.slice(0,4).sort());
 expect(Object.keys(rig.optionalPoses).sort()).toEqual(['back_3q', 'react_front']);
 expect(rig.anchors).toEqual(rig.poses.stand_3q.anchors);
 const images = [...masters, ...runtime];
 const pixels = inspectChibiPixels(images.map(e => resolve(e.publicFile ? e.file : join(batch, e.file))));
 const standWidth = pixels[images.findIndex(e => e.publicFile && e.id === 'stand_3q')]![6];
 for (const [i, e] of images.entries()) {
  const [format, width, height, range, bounds, center, headWidth, black] = pixels[i]!;
  expect([format, width, height, range, bounds, black]).toEqual([e.publicFile ? 'WEBP' : 'PNG', e.width, e.height,
   e.alphaRange, e.alphaBounds, 0]);
  expect(width).toBe(height);
  expect(range).toEqual([0,255]);
  expect(e).toMatchObject({tool: 'built-in image_gen', model: 'unknown; not exposed', parameters: {transparent_background: true}});
  const master = `${masterDir}/${e.id}.png`;
  if (!e.publicFile) {
   expect(e.file).toBe(`masters/${id}/${e.id}.png`);
   expect(e.sourceSha256).toBe(e.sha256);
   expect(e.blackPixelsAtAlpha14OrAbove).toBe(black);
   const portrait = `apps/web/public/art/ai-village/portraits/${id}.png`;
   const ref = masterDir + '/ref_sheet.png';
   const references = e.id === 'ref_sheet' ? [portrait, `apps/web/public/art/stage-b/${batch10Versions[id]}.webp`,
    'art/art-batch-8/masters/bluewhale/ref_sheet.png'] : [ref, ['walk_3q','back_3q'].includes(e.id) ? masterDir + '/stand_3q.png' : portrait];
   expect(e.references).toEqual(references.map(file => ({file, sha256: sha(file)})));
   continue;
  }
  expect(e.masterSha256).toBe(sha(master));
  expect(e.visiblePureBlackPixels).toBe(black);
  expect(width).toBe(512);
  expect(e.bytes).toBeLessThan(90000);
  const [l,t,r,b] = bounds as [number, number, number, number];
  const visibleHeight = b-t;
  expect(b-1).toBe(480);
  expect(Math.min(l, 512-r)).toBeGreaterThanOrEqual(12);
  expect(Math.abs(center! - 256)).toBeLessThan(1);
  expect(headWidth).toBe(standWidth);
  const seated = e.id === 'work_front' || e.id === 'rest_3q';
  if (seated) {
   expect(visibleHeight).toBeGreaterThanOrEqual(356);
   expect(visibleHeight).toBeLessThanOrEqual(392);
  } else expect(visibleHeight).toBe(400);
  const pose = e.id === 'back_3q' ? rig.optionalPoses.back_3q : rig.poses[e.id];
  expect(pose).toMatchObject({file: e.id + '.webp', mirrorable: e.id !== 'work_front', feet: [256,480],
   visibleHeight, headWidthRatio: headWidth/standWidth, poseScale: 1, anchors: {deskClipY: 370}});
  expect(pose.anchors.headTop[1]).toBe(t);
  if (e.id === 'work_front') expect(pose.anchors.propHand[1]).toBeLessThan(370);
  expect(e.normalization).toMatchObject({visibleHeight, feet: [256,480], headWidthRatio: headWidth/standWidth,
   headWidth, standHeadWidth: standWidth, quality: 88, method: 6, poseScale: 1});
  expect(e.normalization!.shoeCentroidX).toBeCloseTo(center!, 5);
 }
});

const furnitureLayers = {
 basic: ['back', 'front'], standard: ['back', 'front'], whiteboard: ['back'], coffee: ['back'],
 sofa: ['back'], server: ['back'], dining: ['front'], reading: ['front'],
} as const;
const batch11Decor = ['decor-studio_cat', 'decor-monstera_pot', 'decor-token_jar', 'decor-vinyl_player'];
const batch13Decor = ['decor-ramen_cart', 'decor-bento_board', 'decor-book_trolley', 'decor-library_owl'];

it('limits Art-Batch 11 paths to shipped layers, previews and decor', () => {
 expect(furnitureKinds).toEqual(Object.keys(furnitureLayers));
 expect(decorPropIds).toEqual([...batch11Decor, ...batch13Decor]);
 for (const kind of furnitureKinds) {
  const layers: readonly string[] = furnitureLayers[kind];
  for (const layer of ['back', 'front'] as const) {
   expect(furnitureLayerArt(kind, layer)).toBe(layers.includes(layer) ? `./art/furniture/${kind}-${layer}.webp` : null);
  }
  expect(furniturePreviewArt(kind)).toBe(`./art/furniture/${kind}-preview.webp`);
 }
 for (const id of decorPropIds) expect(decorPropArt(id)).toBe(`./art/furniture/${id}.webp`);
 for (const invalid of ['', '../../office', 'basic/../sofa', 'basic%2f..', '__proto__', 'constructor', 'toString', 'BASIC']) {
  expect(furnitureLayerArt(invalid, 'front')).toBeNull();
  expect(furnitureLayerArt('basic', invalid as 'front')).toBeNull();
  expect(furniturePreviewArt(invalid)).toBe('./art/furniture/basic-preview.webp');
  expect(decorPropArt(invalid)).toBe('./art/furniture/decor-studio_cat.webp');
 }
});

type FurnitureEntry = {
 id: string; file: string; publicFile?: string; width?: number; height?: number; bytes: number; sha256: string;
 alphaRange?: number[]; alphaBounds?: number[]; visiblePureBlackPixels?: number; sourceSha256?: string[];
};

it('verifies Art-Batch 11 PNGs, decoded WebPs, composite sources, catalog and offline copies', () => {
 const batch = 'art/art-batch-11';
 const pub = 'art/furniture/';
 const entries: FurnitureEntry[] = JSON.parse(readFileSync(join(batch, 'manifest.json'), 'utf8'));
 const layers = furnitureKinds.flatMap(k => furnitureLayers[k].map(l => k + '-' + l));
 const previews = furnitureKinds.map(k => k + '-preview');
 const originals = [...layers, ...batch11Decor];
 const images = [...originals, ...previews];
 const studio=Object.entries(studioFurniture).flatMap(([k,layers])=>[...layers,'preview'].map(l=>k+'-'+l));
 const inventory = [...images, ...batch13Decor,...studio].map(k => k + '.webp').concat('catalog.json').sort();
 const sha = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
 const offline: {assets: string[]} = JSON.parse(readFileSync('apps/web/dist/offline-assets.json', 'utf8'));
 expect(entries).toHaveLength(37);
 expect(new Set(entries.map(e => e.file)).size).toBe(37);
 expect(readdirSync(join(batch, 'masters')).sort()).toEqual(originals.map(k => k + '.png').sort());
 expect(readdirSync(join(batch, 'runtime')).sort()).toEqual(images.map(k => k + '.webp').sort());
 expect(readdirSync(join('apps/web/public', pub)).sort()).toEqual(inventory);
 expect(offline.assets.filter(p => p.startsWith(pub)).sort()).toEqual(inventory.map(p => pub + p));
 const masters = entries.filter(e => !e.publicFile);
 const runtime = entries.filter(e => e.publicFile && e.id !== 'catalog');
 expect(masters.map(e => e.id).sort()).toEqual(originals.sort());
 expect(runtime.map(e => e.id).sort()).toEqual(images.sort());
 const byId = (id: string) => runtime.find(e => e.id === id)!;
 const pixels = inspectChibiPixels([...masters, ...runtime].map(e => resolve(batch, e.file)));
 for (const [i, e] of [...masters, ...runtime].entries()) {
  const master = !e.publicFile;
  expect(e.file).toBe(master ? 'masters/' + e.id + '.png' : 'runtime/' + e.id + '.webp');
  const path = join(batch, e.file);
  expect(readFileSync(path).length).toBe(e.bytes);
  expect(sha(path)).toBe(e.sha256);
  const [format, w, h, range, bounds, , , black] = pixels[i]!;
  expect([format, w, h, range, bounds]).toEqual([master ? 'PNG' : 'WEBP', e.width, e.height, e.alphaRange, e.alphaBounds]);
  if (master) {
   expect(e).toMatchObject({tool: 'built-in image_gen', model: 'unknown; not exposed', parameters: {transparent_background: true}});
   expect(range[0]).toBe(0);
   expect(range[1]).toBeGreaterThanOrEqual(250);
   continue;
  }
  expect(e.publicFile).toBe(pub + e.id + '.webp');
  for (const folder of ['public', 'dist']) expect(sha(join('apps/web', folder, e.publicFile!))).toBe(e.sha256);
  expect(e).toMatchObject({visiblePureBlackPixels: 0, encoder: {quality: 88, method: 6}});
  expect([range, black]).toEqual([[0, 255], 0]);
  expect([w, h]).toEqual(layers.includes(e.id) ? [560, 480] : [256, 256]);
  expect(e.bytes).toBeLessThan(w === 560 ? 70000 : 35000);
  if (previews.includes(e.id)) {
   const kind = furnitureKinds.find(k => e.id === k + '-preview')!;
   expect(e.sourceSha256).toEqual(furnitureLayers[kind].map(l => byId(kind + '-' + l).sha256));
   expect(Math.min(bounds[0]!, bounds[1]!, 256 - bounds[2]!, 256 - bounds[3]!)).toBeGreaterThanOrEqual(26);
  } else {
   expect(e.sourceSha256).toEqual([masters.find(m => m.id === e.id)!.sha256]);
  }
 }
 const catalogEntry = entries.find(e => e.id === 'catalog')!;
 const catalogPath = join('apps/web/public', pub, 'catalog.json');
 expect(catalogEntry.file).toBe('apps/web/public/art/furniture/catalog.json');
 expect(catalogEntry.publicFile).toBe(pub + 'catalog.json');
 const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
 // Reconstruct the exact Batch 11 document after the additive Batch 13 extension.
 const original = Buffer.from(JSON.stringify({...catalog, decor: catalog.decor.slice(0, batch11Decor.length)}, null, 2) + '\n');
 expect(original.length).toBe(catalogEntry.bytes);
 expect(createHash('sha256').update(original).digest('hex')).toBe(catalogEntry.sha256);
 expect(sha(join('apps/web/dist', pub, 'catalog.json'))).toBe(sha(catalogPath));
 expect(catalog).toMatchObject({schemaVersion: 1, layerCanvas: [560,480], pixelsPerWorldUnit: 2, worldOriginPx: [280,400],
  previewCanvas: [256,256], decorCanvas: [256,256]});
 expect(catalog.furniture).toHaveLength(8);
 for (const [i, kind] of furnitureKinds.entries()) {
  expect(catalog.furniture[i]).toMatchObject({kind, layers: furnitureLayers[kind], preview: kind + '-preview.webp',
   alphaBounds: Object.fromEntries(furnitureLayers[kind].map(l => [l, byId(kind + '-' + l).alphaBounds])),
   previewAlphaBounds: byId(kind + '-preview').alphaBounds});
 }
 expect(catalog.decor.map((entry: {id: string}) => entry.id)).toEqual(decorPropIds);
 for (const [i, id] of batch11Decor.entries()) {
  const e = byId(id), [l,t,r,b] = e.alphaBounds as [number,number,number,number];
  expect(catalog.decor[i]).toMatchObject({id, file: id + '.webp', feet: [128,236], visibleHeight: b-t, bytes: e.bytes,
   sha256: e.sha256, alphaBounds: e.alphaBounds});
  expect(b-1).toBe(236);
  expect(Math.min(l,t,256-r)).toBeGreaterThanOrEqual(20);
  expect(Math.max(r-l,b-t)).toBeGreaterThanOrEqual(192);
  expect(Math.max(r-l,b-t)).toBeLessThanOrEqual(204);
 }
});

it('checks Art-Batch 11 layer registration, desk opacity, catalog anchors and editor composition', () => {
 const result = spawnSync('python', ['-c', [
  'import json, numpy as np',
  'from pathlib import Path',
  'from PIL import Image',
  'root = Path("apps/web/public/art/furniture")',
  'catalog = json.loads((root / "catalog.json").read_bytes())',
  'dims = {"whiteboard":(430,460,340,360,412),"coffee":(320,350,310,330,424),"sofa":(460,490,265,290,424),"server":(220,250,370,390,426),"dining":(460,500,240,280,428),"reading":(460,500,240,280,428)}',
  'for obj in catalog["furniture"]:',
  '    kind = obj["kind"]',
  '    merged = Image.new("RGBA", (560,480))',
  '    for layer in obj["layers"]:',
  '        image = Image.open(root / (kind+"-"+layer+".webp")).convert("RGBA")',
  '        merged.alpha_composite(image)',
  '        a = np.asarray(image.getchannel("A")); l,t,r,b = image.getchannel("A").getbbox()',
  '        assert abs((l+r)/2-280)<=1, kind',
  '        if kind in ("basic","standard"):',
  '            if layer=="back": assert 260<=b-t<=290 and b-1==396, kind',
  '            else:',
  '                assert 460<=r-l<=500 and b-1==428, kind',
  '                assert 222<=np.flatnonzero((a[:,210:351]>=248).all(axis=1))[0]<=224, kind',
  '                assert a[224:261,210:351].min()==255 and a[284:385,180:381].min()==255, kind',
  '                x,y,w,h=obj["anchors"]["screenRect"]; assert w>0 and h>0 and a[y:y+h,x:x+w].min()>=248, kind',
  '        else:',
  '            w0,w1,h0,h1,foot=dims[kind]; assert w0<=r-l<=w1 and h0<=b-t<=h1 and b-1==foot, kind',
  '    for field in ("seatY",) if kind in ("sofa","basic","standard") else (): assert 0<obj["anchors"][field]<400',
  '    if kind=="server":',
  '        assert len(obj["anchors"]["ledPoints"])>=2',
  '        for x,y in obj["anchors"]["ledPoints"]: assert a[y,x]>=248',
  '    if kind=="coffee": x,y=obj["anchors"]["steamAnchor"]; assert l<x<r and t<y<b',
  '    crop=merged.crop(merged.getchannel("A").getbbox()); scale=202/max(crop.size)',
  '    thumb=crop.resize(tuple(round(v*scale) for v in crop.size),Image.Resampling.LANCZOS).getchannel("A").point(lambda a:a if a>=14 else 0)',
  '    thumb=thumb.crop(thumb.getbbox()); expected=Image.new("L",(256,256)); expected.paste(thumb,((256-thumb.width)//2,(256-thumb.height)//2))',
  '    assert expected.tobytes()==Image.open(root/obj["preview"]).getchannel("A").tobytes(), kind',
  'for obj in catalog["decor"]:',
  '    a=np.asarray(Image.open(root/obj["file"]).getchannel("A")); center=np.average(np.arange(256),weights=a.sum(axis=0))',
  '    assert abs(center-128)<=0.5 and abs(center-obj["alphaCentroidX"])<1e-6, obj["id"]',
 ].join('\n')], {encoding: 'utf8'});
 expect(result.status, result.error?.message ?? result.stderr).toBe(0);
});

const portraitTiers = ['base', 'flagship', 'avatar'] as const;
const portraitPaths = {base: basePortraitArt, flagship: flagshipPortraitArt, avatar: avatarPortraitArt};
const batch12ACharacters = ['bluewhale', ...batch10ACharacters] as const;
type PortraitTier = typeof portraitTiers[number];
type ArtFile = {file: string; sha256: string; bytes: number};
type PortraitReference = ArtFile & {external?: boolean};
type PortraitMaster = ArtFile & {
 method: string; references: PortraitReference[];
 editedFrom?: ArtFile & {references: PortraitReference[]};
 attachmentGuide?: ArtFile;
};
type PortraitManifest = {
 catalog: ArtFile; masters: Record<string, Record<PortraitTier, PortraitMaster>>;
 runtime: (ArtFile & {id: string; tier: PortraitTier; sourceSha256: string; encoder: {quality: number; method: number}})[];
};
type PortraitEntry = {
 path: string; width: number; height: number; sha256: string; bytes: number;
 alphaRange: number[]; alphaBounds: [number, number, number, number]; visiblePureBlackPixels: number;
 eyes: [number, number][]; headRegion: [number, number, number, number]; headCentroid: [number, number]; eyeCenter: [number, number];
};

it('resolves each shipped portrait tier and rejects unknown or path-like character IDs', () => {
 expect(portraitCharacters).toEqual([...batch12ACharacters, ...batch10BCharacters]);
 for (const tier of portraitTiers) {
  const directory = tier === 'avatar' ? 'avatars' : tier;
  for (const id of portraitCharacters) expect(portraitPaths[tier](id)).toBe(`./art/portraits/${directory}/${id}.webp`);
  for (const id of ['', 'Bluewhale', '../qwen', '%2fclaude', 'llama.webp', 'gpt?x', '__proto__', 'constructor']) {
   expect(portraitPaths[tier](id)).toBeNull();
  }
 }
});

it('decodes all 36 partner portraits and verifies both art batches, the catalog and both offline packages', () => {
 const directory = 'art/portraits/';
 const publicRoot = 'apps/web/public';
 const catalogPath = publicRoot + '/' + directory + 'catalog.json';
 const catalog: {characters: Record<string, Record<PortraitTier, PortraitEntry>>} = JSON.parse(readFileSync(catalogPath, 'utf8'));
 const loadBatch = (batch: string): PortraitManifest => JSON.parse(readFileSync(join(batch, 'manifest.json'), 'utf8'));
 const first = loadBatch('art/art-batch-12a'), second = loadBatch('art/art-batch-12b');
 const digest = (path: string) => {
  const bytes = readFileSync(resolveHistoricalPath(path));
  return {bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')};
 };
 expect(catalog).toMatchObject({schemaVersion: 1, portraitCanvas: [768, 1024], avatarCanvas: [256, 256]});
 expect(Object.keys(catalog.characters).sort()).toEqual([...portraitCharacters].sort());
 expect(Object.keys(first.masters).sort()).toEqual([...batch12ACharacters].sort());
 expect(Object.keys(second.masters).sort()).toEqual([...batch10BCharacters].sort());
 expect(first.runtime).toHaveLength(18);
 expect(second.runtime).toHaveLength(18);
 expect(second.catalog).toEqual({file: catalogPath, ...digest(catalogPath)});
 // Recreate the historical six-entry JSON with the original exporter's float formatting.
 const historical = spawnSync('python', ['-c', [
  'import json, sys',
  'from pathlib import Path',
  'catalog = json.loads(Path(sys.argv[1]).read_bytes())',
  'catalog["characters"] = {key: catalog["characters"][key] for key in sys.argv[2:]}',
  'sys.stdout.buffer.write((json.dumps(catalog, ensure_ascii=False, indent=2) + "\\n").encode())',
 ].join('\n'), catalogPath, ...batch12ACharacters]);
 expect(historical.status, historical.stderr?.toString()).toBe(0);
 expect(first.catalog).toEqual({file: catalogPath, bytes: historical.stdout.length,
  sha256: createHash('sha256').update(historical.stdout).digest('hex')});
 const published = new Map([[directory + 'catalog.json', second.catalog.sha256]]);
 const files: PortraitEntry[] = [];
 for (const id of portraitCharacters) {
  const from12A = Object.hasOwn(first.masters, id);
  const batch = from12A ? 'art/art-batch-12a' : 'art/art-batch-12b';
  const manifest = from12A ? first : second;
  const entries = catalog.characters[id]!;
  const masters = manifest.masters[id]!;
  const refBatch = id === 'bluewhale' ? '8' : from12A ? '10a' : '10b';
  const version = id === 'bluewhale' ? 'bluewhale.r1' : batch10Versions[id];
  const lobby = `art/art-batch-${refBatch}/masters/${id}/ref_sheet.png`;
  const original = '../../dsh_docs/live2d_assets/Character-reference/';
  expect(Object.keys(entries).sort()).toEqual([...portraitTiers].sort());
  expect(readdirSync(join(batch, 'masters', id)).sort()).toEqual(portraitTiers.map(t => t + '.png').sort());
  for (const tier of portraitTiers) {
   const entry = entries[tier], master = masters[tier];
   expect(master.file).toBe(`${batch}/masters/${id}/${tier}.png`);
   expect(master).toMatchObject(digest(master.file));
   const refs = master.references.map(r => r.file);
   for (const ref of master.references) {
    if (ref.file.startsWith(original)) {
     expect(ref.external).toBe(true);
     expect(ref.sha256).toMatch(/^[a-f0-9]{64}$/);
     expect(ref.bytes).toBeGreaterThan(0);
    } else {
     expect(ref).toMatchObject(digest(ref.file));
    }
   }
   if (!from12A) {
    expect(master.method).toBe('built-in image_gen');
    const styleTiers = tier === 'base' ? ['base', 'flagship'] : ['base', 'flagship', 'avatars'];
    const parent = master.editedFrom?.file ?? masters.base.file;
    expect(refs).toEqual([original + 'style_reference.jpg',
     ...styleTiers.map(t => publicRoot + '/' + directory + t + '/bluewhale.webp'),
     original + id + '.jpg', lobby, ...(tier === 'base' ? [] : [parent])]);
    if (master.editedFrom) {
     expect(parent).toBe(`${batch}/studies/${id}-${tier}.png`);
     expect(master.editedFrom).toMatchObject(digest(parent));
     expect(master.editedFrom.references).toEqual([...master.references.slice(0, -1),
      {file: masters.base.file, ...digest(masters.base.file)}]);
     const guide = `${batch}/studies/${id}-five-rule-guide.png`;
     expect(master.attachmentGuide).toEqual({file: guide, ...digest(guide)});
    }
   } else if (master.method === 'built-in image_gen') {
    expect(refs.slice(0, 2)).toEqual([lobby, `${publicRoot}/art/stage-b/${version}.webp`]);
    if (tier !== 'base') expect(refs[2]).toBe(masters.base.file);
   } else {
    expect([tier, master.method, refs]).toEqual(['avatar', 'native-resolution contour crop', [masters.base.file]]);
   }
   const publicFile = directory + entry.path;
   expect('./' + publicFile).toBe(portraitPaths[tier](id));
   const file = publicRoot + '/' + publicFile;
   const actual = digest(file);
   expect(entry).toMatchObject(actual);
   const runtime = manifest.runtime.find(e => e.id === id && e.tier === tier);
   expect(runtime).toMatchObject({file, ...actual, sourceSha256: master.sha256, encoder: {method: 6}});
   expect(runtime!.encoder.quality).toBeGreaterThanOrEqual(86);
   expect(runtime!.encoder.quality).toBeLessThanOrEqual(90);
   published.set(publicFile, actual.sha256);
   files.push(entry);
  }
 }
 const pixels = inspectChibiPixels(files.map(e => resolve(publicRoot, directory, e.path)));
 for (const [i, entry] of files.entries()) {
  const [format, w, h, range, bounds, , , black] = pixels[i]!;
  expect([format, w, h, range, bounds, black]).toEqual(['WEBP', entry.width, entry.height, entry.alphaRange, entry.alphaBounds, 0]);
  expect([range, entry.visiblePureBlackPixels]).toEqual([[0, 255], 0]);
  const [l, t, r, b] = entry.alphaBounds;
  const [hl, ht, hr, hb] = entry.headRegion;
  const [hx, hy] = entry.headCentroid;
  expect(l <= hl && hl < hx && hx < hr && hr <= r && t <= ht && ht < hy && hy < hb && hb <= b).toBe(true);
  expect(entry.eyes).toHaveLength(2);
  for (const axis of [0, 1] as const) {
   expect(entry.eyeCenter[axis]).toBeCloseTo((entry.eyes[0]![axis] + entry.eyes[1]![axis]) / 2, 1);
  }
  if (entry.path.startsWith('avatars/')) {
   expect([w, h]).toEqual([256, 256]);
   expect(entry.bytes).toBeLessThanOrEqual(35000);
   expect(Math.min(l, t, w - r, h - b)).toBeGreaterThanOrEqual(12);
   for (const [, y] of entry.eyes) expect(y >= h * 0.38 && y <= h * 0.54).toBe(true);
   expect(Math.abs(entry.eyeCenter[0] - w / 2)).toBeLessThanOrEqual(16);
  } else {
   expect([w, h]).toEqual([768, 1024]);
   expect(entry.bytes).toBeLessThanOrEqual(140000);
   expect(t >= 24 && Math.min(l, w - r) >= 12 && b - t >= 840 && b - t <= 972 && b >= 990 && b <= h).toBe(true);
  }
 }
 expect(published.size).toBe(37);
 for (const root of ['apps/web/dist', 'apps/dsh/dist/web']) {
  const offline: {assets: string[]} = JSON.parse(readFileSync(join(root, 'offline-assets.json'), 'utf8'));
  const legacy = offline.assets.filter(p => p.startsWith(directory) && !p.startsWith(directory + 'expressions/'));
  expect(legacy.sort()).toEqual([...published.keys(),...addedPaths.filter(p=>p.startsWith(directory)&&!p.startsWith(directory+'expressions/'))].sort());
  for (const [path, hash] of published) expect(digest(join(root, path)).sha256).toBe(hash);
 }
});

it('keeps Gemini’s pink iris on the viewer’s left and gold iris on the right in all three decoded portraits', () => {
 const result = spawnSync('python', ['-c', [
  'import json, sys',
  'from pathlib import Path',
  'from PIL import Image, ImageStat',
  'root = Path(sys.argv[1])',
  'entries = json.loads((root / "catalog.json").read_bytes())["characters"]["gemini"]',
  'for tier, entry in entries.items():',
  '    left, right = entry["eyes"]',
  '    assert left[0] < right[0], (tier, left, right)',
  '    radius = max(1, round((right[0] - left[0]) * 0.14))',
  '    colors = []',
  '    with Image.open(root / entry["path"]) as image:',
  '        for eye in (left, right):',
  '            x, y = map(round, eye)',
  '            iris = image.crop((x-radius, y-radius, x+radius+1, y+radius+1)).convert("RGB")',
  '            colors.append(ImageStat.Stat(iris).median)',
  '    (pr, pg, pb), (gr, gg, gb) = colors',
  '    assert pr > pb > pg + 15 and gr > gg > gb + 15, (tier, colors)',
 ].join('\n'), resolve('apps/web/public/art/portraits')], {encoding: 'utf8'});
 expect(result.status, result.error?.message ?? result.stderr).toBe(0);
});

it('preserves the five lines of Kimi K2’s music staff in the decoded WebP', () => {
 const result = spawnSync('python', ['-c', [
  'from itertools import groupby',
  'from PIL import Image',
  'import sys',
  'with Image.open(sys.argv[1]) as image:',
  '    for x in (398, 418, 480):',
  '        # The staff crosses the navy skirt here, clear of jewelry and star glints.',
  '        column = image.crop((x, 795, x+1, 880)).convert("RGB")',
  '        gold = [r >= 190 and g >= 142 and r-b >= 15 for r, g, b in column.getdata()]',
  '        strokes = sum(1 for lit, pixels in groupby(gold) if lit)',
  '        assert strokes == 5, (x, strokes)',
 ].join('\n'), resolve('apps/web/public/art/portraits/flagship/kimi.webp')], {encoding: 'utf8'});
 expect(result.status, result.error?.message ?? result.stderr).toBe(0);
});

const storyGroups = [
 {prefix: 'client', ids: ['tea-lin', 'book-zhou', 'tech-yan', 'curator-su', 'oss-zhe', 'vc-lu'], path: storyClientArt},
 {prefix: 'ending', ids: ['independent', 'acquired', 'open-source', 'warm-shop', 'paperclip'], path: endingArt},
 {prefix: 'world', ids: ['slime', 'paper', 'castle'], path: worldArt},
 {prefix: 'mascot-paperclip', ids: ['idle', 'alert'], path: paperclipMascotArt},
];
const storyIds = storyGroups.flatMap(group => group.ids.map(id => group.prefix + '-' + id));

it('resolves exactly sixteen story paths and rejects IDs from outside their category', () => {
 for (const {prefix, ids, path} of storyGroups) {
  for (const id of ids) expect(path(id)).toBe(`./art/story/${prefix}-${id}.webp`);
  for (const invalid of ['', '../tea-lin', 'SLIME', 'idle.webp', 'acquired?x', '%2e%2e', 'constructor', '__proto__',
   ...storyGroups.flatMap(group => group.ids).filter(id => !ids.includes(id))]) {
   expect(path(invalid)).toBeNull();
  }
 }
});

type Batch13Metadata = {
 width: number; height: number; mode: 'RGBA' | 'RGB'; alphaRange?: number[]; alphaBounds?: number[];
 visiblePureBlackPixels?: number; feet?: number[]; visibleHeight?: number; alphaCentroidX?: number;
};
type Batch13Asset = {id: string; master: ArtFile & Batch13Metadata; runtime: ArtFile & Batch13Metadata};

it('verifies the twenty Batch 13 masters and WebPs, both catalogs and both offline copies', () => {
 const batch = 'art/art-batch-13', pub = 'apps/web/public', expected = [...storyIds, ...batch13Decor];
 const manifest: {assets: Batch13Asset[]; catalogs: ArtFile[]; reviews: ArtFile[]; studies: ArtFile[]} =
  JSON.parse(readFileSync(join(batch, 'manifest.json'), 'utf8'));
 const catalog: {assets: ({id: string} & ArtFile & Batch13Metadata)[]} =
  JSON.parse(readFileSync(join(pub, 'art/story/catalog.json'), 'utf8'));
 const furniture: {decor: ({id: string} & ArtFile & Partial<Batch13Metadata>)[]} =
  JSON.parse(readFileSync(join(pub, 'art/furniture/catalog.json'), 'utf8'));
 const published = new Map<string, string>();
 const hash = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex');
 function verified(file: ArtFile) {
  const bytes = readFileSync(file.file);
  expect({bytes: bytes.length, sha256: hash(bytes)}).toEqual({bytes: file.bytes, sha256: file.sha256});
  return bytes;
 }
 expect(manifest.assets.map(a => a.id)).toEqual(expected);
 expect(catalog.assets.map(a => a.id)).toEqual(storyIds);
 expect(readdirSync(join(pub, 'art/story')).sort()).toEqual(['catalog.json', ...storyIds.map(id => id + '.webp')].sort());
 expect(readdirSync(join(batch, 'masters')).sort()).toEqual(expected.map(id => id + '.png').sort());
 expect(manifest.studies.map(e => e.file)).toEqual(['client-oss-zhe', 'world-castle'].map(id => `${batch}/studies/${id}.png`));
 for (const study of manifest.studies) verified(study);
 for (const {id, master, runtime} of manifest.assets) {
  expect(master.file).toBe(`${batch}/masters/${id}.png`);
  const png = verified(master);
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([master.width, master.height]);
  const decor = batch13Decor.includes(id);
  const publicPath = `art/${decor ? 'furniture' : 'story'}/${id}.webp`;
  expect(runtime.file).toBe(pub + '/' + publicPath);
  verified(runtime);
  published.set(publicPath, runtime.sha256);
  const common = {id, file: id + '.webp', bytes: runtime.bytes, sha256: runtime.sha256};
  if (decor) {
   const entry = furniture.decor.find(e => e.id === id);
   expect(entry).toMatchObject({...common, alphaBounds: runtime.alphaBounds, feet: [128, 236],
    visibleHeight: runtime.visibleHeight, alphaCentroidX: runtime.alphaCentroidX});
  } else {
   const entry = catalog.assets.find(e => e.id === id);
   expect(entry).toMatchObject({...common, width: runtime.width, height: runtime.height, mode: runtime.mode});
   if (runtime.mode === 'RGBA') expect(entry).toMatchObject({alphaBounds: runtime.alphaBounds, alphaRange: [0, 255],
    visiblePureBlackPixels: 0});
  }
 }
 expect(manifest.catalogs.map(e => e.file).sort()).toEqual(['art/furniture', 'art/story'].map(dir => pub + '/' + dir + '/catalog.json'));
 for (const file of manifest.catalogs) {
  verified(file);
  published.set(file.file.slice(pub.length + 1), file.sha256);
 }
 expect(manifest.reviews.map(e => e.file).sort()).toEqual(['clients', 'endings-worlds', 'mascot-decor'].map(id => `${batch}/review/${id}-review.png`));
 for (const proof of manifest.reviews) verified(proof);
 for (const root of ['apps/web/dist', 'apps/dsh/dist/web']) {
  const offline: {assets: string[]} = JSON.parse(readFileSync(join(root, 'offline-assets.json'), 'utf8'));
  expect(offline.assets.filter(p => p.startsWith('art/story/')).sort()).toEqual([...published.keys()].filter(p => p.startsWith('art/story/')).sort());
  for (const [file, sha] of published) {
   expect(offline.assets).toContain(file);
   expect(hash(readFileSync(join(root, file)))).toBe(sha);
  }
 }
});

it('decodes Batch 13 scene budgets, clear sprite edges and four floor anchors', () => {
 const result = spawnSync('python', ['-c', [
  'import json',
  'from pathlib import Path',
  'import numpy as np',
  'from PIL import Image',
  'assets = json.loads(Path("art/art-batch-13/manifest.json").read_bytes())["assets"]',
  'for asset in assets:',
  '    key, item = asset["id"], asset["runtime"]',
  '    ending, world = key.startswith("ending-"), key.startswith("world-")',
  '    size = (1280,720) if ending else (768,512) if world else (256,256)',
  '    with Image.open(item["file"]) as im:',
  '        assert im.format == "WEBP" and im.size == size == (item["width"],item["height"]), key',
  '        assert im.mode == item["mode"] == ("RGB" if ending or world else "RGBA"), key',
  '        if ending or world:',
  '            assert Path(item["file"]).stat().st_size <= (180000 if ending else 90000), key',
  '            continue',
  '        alpha = im.getchannel("A"); a = np.asarray(alpha)',
  '        assert list(alpha.getextrema()) == item["alphaRange"] == [0,255], key',
  '        assert list(alpha.getbbox()) == item["alphaBounds"], key',
  '        assert not np.any((a>0) & (np.asarray(im)[:,:,:3]==0).all(axis=2)) and item["visiblePureBlackPixels"] == 0, key',
  '        assert np.all(a[[0,-1],:]==0) and np.all(a[:,[0,-1]]==0), key',
  '        if key.startswith("client-"):',
  '            y,x = np.ogrid[:256,:256]; radius = np.hypot(x-127.5,y-127.5)',
  '            assert not a[radius>122].any() and a[radius<108].min()>=240, key',
  '        if key.startswith("decor-"):',
  '            l,t,r,b = alpha.getbbox(); cx = np.average(np.arange(256),weights=a.sum(axis=0))',
  '            assert b-1==236 and 170<=b-t<=198 and item["visibleHeight"]==b-t, key',
  '            assert abs(cx-128)<=1 and abs(item["alphaCentroidX"]-cx)<1e-6 and item["feet"]==[128,236], key',
 ].join('\n')], {encoding: 'utf8'});
 expect(result.status, result.error?.message ?? result.stderr).toBe(0);
});

type RuntimeArt = ArtFile & {
 id: string; width: number; height: number; mode: 'RGB' | 'RGBA'; visiblePureBlackPixels: number;
 alphaRange?: number[]; alphaBounds?: number[];
};

function fileSha(path: string): string {
 return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function decodeRuntimeArt(paths: string[]): (Pick<RuntimeArt, 'width' | 'height' | 'mode' | 'visiblePureBlackPixels' | 'alphaBounds' | 'alphaRange'> & {format: string; alphaCentroidPx?: number[]})[] {
 const result = spawnSync('python', ['-c', [
  'import json, sys',
  'import numpy as np',
  'from PIL import Image',
  'result = []',
  'for path in sys.argv[1:]:',
  '    with Image.open(path) as im:',
  '        p = np.asarray(im); black = (p[:, :, :3] == 0).all(axis=2)',
  '        item = dict(format=im.format, mode=im.mode, width=im.width, height=im.height)',
  '        if im.mode == "RGBA":',
  '            alpha = im.getchannel("A"); black &= p[:, :, 3] > 0',
  '            item.update(alphaBounds=alpha.getbbox(), alphaRange=alpha.getextrema())',
  '            a = p[:, :, 3]; item["alphaCentroidPx"] = [float(np.average(np.arange(n),weights=a.sum(axis=ax))) for ax,n in enumerate(im.size)]',
  '        result.append(dict(**item, visiblePureBlackPixels=int(black.sum())))',
  'print(json.dumps(result))',
 ].join('\n'), ...paths], {encoding: 'utf8'});
 expect(result.status, result.error?.message ?? result.stderr).toBe(0);
 return JSON.parse(result.stdout);
}

function verifyArtPackages(directory: string, entries: RuntimeArt[], catalog: ArtFile) {
 const additions=addedPaths.filter(p=>p.startsWith(directory+'/')).map(p=>p.slice(directory.length+1));
 const inventory = ['catalog.json', ...entries.map(e => e.file), ...additions].sort();
 const pub = join('apps/web/public', directory);
 expect(readdirSync(pub).sort()).toEqual(inventory);
 expect(fileSha(join(pub, 'catalog.json'))).toBe(catalog.sha256);
 for (const root of ['apps/web/dist', 'apps/dsh/dist/web']) {
  const {assets}: {assets: string[]} = JSON.parse(readFileSync(join(root, 'offline-assets.json'), 'utf8'));
  const prefix = directory + '/';
  expect(assets.filter(p => p.startsWith(prefix)).sort()).toEqual(inventory.map(name => prefix + name));
  const folder = join(root, directory);
  expect(readdirSync(folder).sort()).toEqual(inventory);
  expect(fileSha(join(folder, 'catalog.json'))).toBe(catalog.sha256);
  const decoded = decodeRuntimeArt(entries.map(entry => join(folder, entry.file)));
  for (const [i, entry] of entries.entries()) {
   const source = join(pub, entry.file), copy = join(folder, entry.file);
   expect(fileSha(source)).toBe(entry.sha256);
   expect(fileSha(copy)).toBe(entry.sha256);
   expect(readFileSync(copy).length).toBe(entry.bytes);
   const pixel = decoded[i]!;
   expect(pixel.format).toBe('WEBP');
   expect(pixel).toMatchObject({mode: entry.mode, width: entry.width, height: entry.height,
    visiblePureBlackPixels: entry.visiblePureBlackPixels});
   expect(pixel.alphaBounds).toEqual(entry.alphaBounds);
   expect(pixel.alphaRange).toEqual(entry.alphaRange);
   if ('alphaCentroidPx' in entry) expect(pixel.alphaCentroidPx).toEqual(entry.alphaCentroidPx);
   expect(pixel.visiblePureBlackPixels).toBe(0);
   if (entry.mode === 'RGBA') expect(pixel.alphaRange).toEqual([0, 255]);
  }
 }
}

const runFullArtReexport = process.env.OOT_FULL_ART_REEXPORT === '1' || process.env.CI === 'true';

function verifyRepeatExport(script: string, files: Map<string, string>, args: string[] = []) {
 expect(readFileSync(script).length).toBeGreaterThan(0);
 if (!runFullArtReexport) return;
 const scratch = mkdtempSync(join(tmpdir(), 'oot-art-'));
 try {
  for (const pass of ['first', 'second']) {
   const output = join(scratch, pass);
   const built = spawnSync('python', ['-B', script, ...args, '--output-root', output], {encoding: 'utf8'});
   expect(built.status, built.error?.message ?? built.stderr).toBe(0);
   for (const [path, sha] of files) expect(fileSha(join(output, path)), path).toBe(sha);
  }
 } finally {
  rmSync(scratch, {recursive: true, force: true});
 }
}

const expansionGroups = [
 {category: 'outcome', ids: ['pitch-demo', 'code-ops', 'release-night', 'crisis-429', 'museum-media', 'open-dawn'],
  lookup: expansionOutcomeArt, size: [768, 512], limit: 95000},
 {category: 'software', ids: ['rag', 'vllm', 'autotest', 'multiagent', 'versioncontrol', 'tokenbank', 'prompt', 'remote'],
  lookup: expansionSoftwareArt, size: [128, 128], limit: 18000},
 {category: 'vignette', ids: ['chapter-clear', 'duo-tea', 'crisis-429'], lookup: expansionVignetteArt,
  size: [960, 320], limit: 95000},
] as const;

it('checks the expansion whitelist, eighteen decoded assets, map pins and both offline inventories', () => {
 const batch = 'art/art-batch-14', directory = 'art/expansion';
 type Entry = RuntimeArt & {category: string; mapPins?: Record<string, {x: number; y: number}>};
 const catalog: {schemaVersion: number; assets: Entry[]} = JSON.parse(readFileSync('apps/web/public/' + directory + '/catalog.json', 'utf8'));
 const manifest: {assets: {id: string; master: ArtFile; runtime: Entry}[]; catalog: ArtFile} =
  JSON.parse(readFileSync(join(batch, 'manifest.json'), 'utf8'));
 expect(catalog.schemaVersion).toBe(1);
 const expected = [...expansionGroups.flatMap(g => g.ids.map(id => g.category + '-' + id)), 'world-town-map'];
 expect(catalog.assets.map(a => a.id)).toEqual(expected);
 expect(manifest.assets.map(a => a.id)).toEqual(expected);
 expect(readdirSync(join(batch, 'masters')).sort()).toEqual(expected.map(id => id + '.png').sort());
 for (const {category, ids, lookup, size, limit} of expansionGroups) {
  for (const id of ids) {
   const key = category + '-' + id, entry = catalog.assets.find(e => e.id === key)!;
   expect(lookup(id)).toBe('./' + directory + '/' + key + '.webp');
   expect(entry).toMatchObject({file: key + '.webp', category, mode: category === 'software' ? 'RGBA' : 'RGB',
    width: size[0], height: size[1]});
   expect(entry.bytes).toBeLessThanOrEqual(limit);
   if (category === 'software') {
    const [l, t, r, b] = entry.alphaBounds!;
    expect(Math.min(l!, t!, 128-r!, 128-b!)).toBeGreaterThanOrEqual(8);
   }
  }
  for (const id of ['', '../rag', '__proto__', 'RAG', 'town-map', ...expected]) expect(lookup(id)).toBeNull();
 }
 const map = catalog.assets.at(-1)!;
 expect(map).toMatchObject({file: 'world-town-map.webp', category: 'world', mode: 'RGB', width: 1280, height: 720});
 expect(worldTownMapArt).toBe('./' + directory + '/' + map.file);
 expect(map.bytes).toBeLessThanOrEqual(185000);
 const zones = {workshop: [.20,.35,.60,.78], canteen: [.42,.58,.24,.42],
  library: [.68,.85,.26,.46], expedition: [.68,.84,.64,.82]} as const;
 expect(Object.keys(map.mapPins!).sort()).toEqual(Object.keys(zones).sort());
 for (const [name, [minX,maxX,minY,maxY]] of Object.entries(zones)) {
  const {x,y} = map.mapPins![name]!;
  expect(x >= minX && x <= maxX && y >= minY && y <= maxY).toBe(true);
 }
 for (const [i, {id, master, runtime}] of manifest.assets.entries()) {
  const entry = catalog.assets[i]!;
  expect(master.file).toBe(batch + '/masters/' + id + '.png');
  expect(fileSha(master.file)).toBe(master.sha256);
  expect(runtime).toMatchObject({...entry, file: 'apps/web/public/' + directory + '/' + entry.file});
 }
 verifyArtPackages(directory, catalog.assets, manifest.catalog);
});

it('re-exports Batch 14 twice from the masters including the catalog and proof sheets', () => {
 const batch = 'art/art-batch-14', path = batch + '/manifest.json';
 const manifest: {assets: {runtime: ArtFile}[]; catalog: ArtFile; reviews: ArtFile[]} = JSON.parse(readFileSync(path, 'utf8'));
 const files = new Map([[path, fileSha(path)]]);
 for (const file of [...manifest.assets.map(a => a.runtime), manifest.catalog, ...manifest.reviews]) {
  expect(fileSha(file.file)).toBe(file.sha256);
  files.set(file.file, file.sha256);
 }
 expect(files.size).toBe(23);
 verifyRepeatExport(batch + '/export.py', files);
}, 180000);

type ExpressionEntry = RuntimeArt & {
 character: string; emotion: string; heightRatio: number; centroidShiftPx: [number, number]; alphaCentroidPx: number[];
};
type ExpressionManifest = {assets: {id: string; master: ArtFile; reference: ArtFile; default: ArtFile; expressionStyle?: ArtFile;
 runtime: ExpressionEntry}[]; catalog: ArtFile; reviews: ArtFile[]};
const expressionsDir = 'art/portraits/expressions';
const expressionPublic = 'apps/web/public/' + expressionsDir;
const expressionCases = [{batch: '15a', reference: '12a', ids: batch12ACharacters},
 {batch: '15b', reference: '12b', ids: batch10BCharacters}];

it('verifies every expression, its identity reference, geometry, whitelist and both offline copies', () => {
 const catalog: {schemaVersion: number; canvas: number[]; assets: ExpressionEntry[]} =
  JSON.parse(readFileSync(join(expressionPublic, 'catalog.json'), 'utf8'));
 expect([catalog.schemaVersion, catalog.canvas]).toEqual([1, [256, 256]]);
 expect(portraitEmotions).toEqual(['happy', 'flustered', 'focused']);
 const rows: string[] = expressionCases.flatMap(c => [...c.ids]);
 expect(catalog.assets.map(e => e.id)).toEqual(rows.flatMap(id => portraitEmotions.map(emotion => id + '-' + emotion)));
 const baseline = decodeRuntimeArt(rows.map(id => 'apps/web/public/art/portraits/avatars/' + id + '.webp'));
 for (const id of ['', '../qwen', '__proto__', 'CLAUDE', ...portraitCharacters.filter(id => !rows.includes(id))])
  expect(expressionAvatarArt(id, 'happy')).toBeNull();
 for (const emotion of ['', '../happy', '__proto__', 'Happy', 'default']) expect(expressionAvatarArt('qwen', emotion)).toBeNull();
 let currentCatalog: ArtFile | undefined;
 for (const c of expressionCases) {
  const archive = 'art/art-batch-' + c.batch;
  const manifest: ExpressionManifest = JSON.parse(readFileSync(join(archive, 'manifest.json'), 'utf8'));
  expect(manifest.assets.map(m => m.id)).toEqual(c.ids.flatMap(id => portraitEmotions.map(e => id + '-' + e)));
  const proofs = ['batch' + c.batch + '-expressions-review.png'];
  if (c.batch === '15b') proofs.push('all-12-expressions-matrix.png');
  expect(manifest.reviews.map(r => r.file).sort()).toEqual(proofs.map(name => archive + '/review/' + name).sort());
  expect(readdirSync(join(archive, 'masters')).sort()).toEqual([...c.ids].sort());
  for (const character of c.ids) {
   expect(readdirSync(join(archive, 'masters', character)).sort()).toEqual(portraitEmotions.map(e => e + '.png').sort());
  }
  for (const asset of manifest.assets) {
   const entry = catalog.assets.find(item => item.id === asset.id)!;
   const {emotion, character} = entry;
   const file = asset.id + '.webp';
   expect(entry).toMatchObject({file, mode: 'RGBA', width: 256, height: 256, alphaRange: [0, 255], visiblePureBlackPixels: 0});
   expect(asset.id).toBe(character + '-' + emotion);
   expect(expressionAvatarArt(character, emotion)).toBe('./' + expressionsDir + '/' + file);
   expect(asset.runtime).toMatchObject({...entry, file: expressionPublic + '/' + file});
   expect(asset.master.file).toBe(archive + '/masters/' + character + '/' + emotion + '.png');
   expect(asset.reference.file).toBe('art/art-batch-' + c.reference + '/masters/' + character + '/avatar.png');
   expect(asset.default.file).toBe('apps/web/public/art/portraits/avatars/' + character + '.webp');
   for (const item of [asset.master, asset.reference, asset.default]) expect(fileSha(item.file)).toBe(item.sha256);
   if (c.batch === '15b') {
    expect(asset.expressionStyle!.file).toBe('art/art-batch-15a/masters/qwen/' + emotion + '.png');
    expect(fileSha(asset.expressionStyle!.file)).toBe(asset.expressionStyle!.sha256);
   }
   expect(entry.bytes).toBeLessThanOrEqual(35000);
   const base = baseline[rows.indexOf(character)]!;
   const [l,t,r,b] = entry.alphaBounds!;
   expect(Math.min(l!,t!,256-r!,256-b!)).toBeGreaterThanOrEqual(10);
   const heightRatio = (b! - t!) / (base.alphaBounds![3]! - base.alphaBounds![1]!);
   expect(entry.heightRatio).toBeCloseTo(heightRatio, 6);
   expect(heightRatio >= 0.94 && heightRatio <= 1.06).toBe(true);
   for (const axis of [0,1] as const) {
    const shift = entry.alphaCentroidPx[axis]! - base.alphaCentroidPx![axis]!;
    expect(entry.centroidShiftPx[axis]).toBeCloseTo(shift, 5);
    expect(Math.abs(shift)).toBeLessThanOrEqual(axis === 0 ? 4 : 5);
   }
  }
  currentCatalog = manifest.catalog;
 }
 verifyArtPackages(expressionsDir, catalog.assets, currentCatalog!);
});

it.each(expressionCases)('repeats the $batch expression export and compares the historical catalog and review hashes', ({batch}) => {
 const archive = 'art/art-batch-' + batch, file = archive + '/manifest.json';
 const manifest: ExpressionManifest = JSON.parse(readFileSync(file, 'utf8'));
 const outputs = new Map([[file, fileSha(file)], [manifest.catalog.file, manifest.catalog.sha256]]);
 for (const item of [...manifest.assets.map(m => m.runtime), ...manifest.reviews]) {
  expect(fileSha(item.file)).toBe(item.sha256);
  outputs.set(item.file, item.sha256);
 }
 verifyRepeatExport(archive + '/export.py', outputs);
}, 180000);

type IrisSample = {centerPx: [number, number]; radiusPx: number; medianRgb: number[]; hueDegrees: number;
 matchingPixels: number; sampledPixels: number};

function rgbHue([r, g, b]: number[]): number {
 const high = Math.max(r!, g!, b!), low = Math.min(r!, g!, b!), delta = high - low;
 if (delta === 0) return 0;
 const sector = high === r ? (g! - b!) / delta : high === g ? (b! - r!) / delta + 2 : (r! - g!) / delta + 4;
 return (sector * 60 + 360) % 360;
}

it.each(['flustered', 'focused'])('decodes Gemini’s pink and gold irises from both packaged %s avatars', emotion => {
 const catalog: {assets: (ExpressionEntry & {irisColors?: Record<string, IrisSample>})[]} =
  JSON.parse(readFileSync(join(expressionPublic, 'catalog.json'), 'utf8'));
 const entry = catalog.assets.find(x => x.character === 'gemini' && x.emotion === emotion)!;
 const reference: {characters: Record<string, {avatar: {eyes: [number, number][]}}>} =
  JSON.parse(readFileSync('apps/web/public/art/portraits/catalog.json', 'utf8'));
 const eyes = reference.characters.gemini!.avatar.eyes.map(pair => pair.map(Math.round));
 expect(eyes[0]![0]!).toBeLessThan(eyes[1]![0]!);
 const radius = 4;
 for (const root of ['apps/web/dist', 'apps/dsh/dist/web']) {
  const decoded = spawnSync('python', ['-c', [
   'import json,sys',
   'from PIL import Image',
   'with Image.open(sys.argv[1]) as im:',
   '    im=im.convert("RGB"); rad=int(sys.argv[3]); samples=[]',
   '    for cx,cy in json.loads(sys.argv[2]):',
   '        samples.append([im.getpixel((cx+x,cy+y)) for y in range(-rad,rad+1) for x in range(-rad,rad+1) if x*x+y*y<=rad*rad])',
   'print(json.dumps(samples))',
  ].join('\n'), join(root, expressionsDir, entry.file), JSON.stringify(eyes), String(radius)], {encoding: 'utf8'});
  expect(decoded.status, decoded.error?.message ?? decoded.stderr).toBe(0);
  const disks: number[][][] = JSON.parse(decoded.stdout);
  for (const [i, [side, lo, hi]] of ([['viewerLeft', 300, 358], ['viewerRight', 20, 65]] as const).entries()) {
   const samples = disks[i]!;
   expect(samples.length).toBe(49);
   const rgb = [0,1,2].map(channel => samples.map(pixel => pixel[channel]!).sort((a,b) => a-b)[24]!);
   const hue = rgbHue(rgb);
   expect(hue >= lo && hue <= hi).toBe(true);
   const matched = samples.filter(pixel => {
    const h = Number(rgbHue(pixel).toFixed(9)), max = Math.max(...pixel);
    const saturation = max > 0 ? (max - Math.min(...pixel)) / max : 0;
    return h >= lo && h <= hi && Number(saturation.toFixed(9)) >= .2;
   }).length;
   expect(matched).toBeGreaterThanOrEqual(27);
   expect(entry.irisColors![side]).toEqual({centerPx: eyes[i], radiusPx: radius, medianRgb: rgb,
    hueDegrees: Number(hue.toFixed(3)), matchingPixels: matched, sampledPixels: samples.length});
  }
 }
});

it('preserves the crown, bat ribbons, wolf ears, tassels, beret, piano bag, strap and glowing hair ring', () => {
 const regions = {
  grok: {crown: [89,29,137,61], leftWing: [25,98,65,134], rightWing: [187,82,221,110]},
  glm: {leftEar: [45,33,88,85], rightEar: [158,27,196,78], tassels: [172,102,188,154]},
  minimax: {beret: [76,32,162,61], strap: [110,174,139,210], pianoKeys: [146,217,176,232]},
  seedance: {cyanRing: [151,50,179,91]},
 };
 const check = spawnSync('python', ['-c', [
  'import json,sys',
  'import numpy as np',
  'from pathlib import Path',
  'from PIL import Image',
  'root=Path(sys.argv[1]); emotions=json.loads(sys.argv[3])',
  'for char,regions in json.loads(sys.argv[2]).items():',
  '    with Image.open(root/"avatars"/(char+".webp")) as im: base=np.array(im,dtype=int)',
  '    for emotion in emotions:',
  '        with Image.open(root/"expressions"/(char+"-"+emotion+".webp")) as im: expr=np.array(im,dtype=int)',
  '        assert np.array_equal(base[:,:,3],expr[:,:,3]), (char,emotion,"silhouette")',
  '        for name,(l,t,r,b) in regions.items():',
  '            visible=base[t:b,l:r,3]>=180; assert visible.sum()>50',
  '            delta=np.abs(base[t:b,l:r,:3]-expr[t:b,l:r,:3])[visible]',
  '            assert delta.mean()<5 and np.mean(delta.max(axis=1)>30)<0.06,(char,emotion,name,delta.mean())',
 ].join('\n'), 'apps/web/dist/art/portraits', JSON.stringify(regions), JSON.stringify(portraitEmotions)], {encoding: 'utf8'});
 expect(check.status, check.error?.message ?? check.stderr).toBe(0);
});

it('binds the Batch 20 Silicon Metro master, catalog and both on-demand copies to the source manifest',()=>{
 const file='art/art-batch-20/manifest.json',dir='art/ui4',name='world-silicon-metro-map';
 expect(fileSha(file)).toBe('21a724a8268c4cb9042108edadf8168be7c1288744bcbe350fccb9f01b5616b2');
 const batch:{batch:string;assets:{id:string;master:RuntimeArt;runtime:RuntimeArt}[];catalog:ArtFile}=JSON.parse(readFileSync(file,'utf8'));
 expect(batch.batch).toBe('20');
 expect(batch.assets.map(a=>a.id)).toEqual([name]);
 const {master,runtime}=batch.assets[0]!;
 expect(master).toMatchObject({file:'art/art-batch-20/masters/'+name+'.png',width:1920,height:1080,bytes:5841829});
 expect(fileSha(master.file)).toBe(master.sha256);
 expect(readFileSync(master.file).length).toBe(master.bytes);
 expect(decodeRuntimeArt([master.file])[0]).toMatchObject({format:'PNG',width:master.width,height:master.height,mode:master.mode});
 const path=dir+'/'+name+'.webp';
 expect(runtime).toMatchObject({file:'apps/web/public/'+path,width:1280,height:720,mode:'RGB',bytes:167486,
  sha256:'d5d7e76742ec1636443e0d57d24aa1b3d01a3b9a3c7bc2ab65b87e740c473373'});
 expect(batch.catalog.file).toBe('apps/web/public/'+dir+'/catalog.json');
 const catalog:{assets:RuntimeArt[]}=JSON.parse(readFileSync(batch.catalog.file,'utf8'));
 expect(catalog.assets).toHaveLength(1);
 expect(runtime).toMatchObject({...catalog.assets[0],file:'apps/web/public/'+path});
 expect(catalog.assets[0]!.file).toBe(name+'.webp');
 verifyArtPackages(dir,catalog.assets,batch.catalog);
 for(const root of ['apps/web/dist','apps/dsh/dist/web']){
  const {tiers,onDemandAssets}=JSON.parse(readFileSync(join(root,'offline-assets.json'),'utf8'));
  for(const f of [dir+'/catalog.json',path]){
   expect(tiers.ON_DEMAND_PACKS).toContain(f);
   expect(onDemandAssets).toContain(f);
   expect([...tiers.CORE,...tiers.WARM_DEFERRED]).not.toContain(f);
  }
 }
});

it('isolates ten closed legacy graphs in deferred assets and binds every byte to the SW key',()=>{
 const dist=resolve('apps/web/dist');
 const offline=JSON.parse(readFileSync(join(dist,'offline-assets.json'),'utf8')) as {
    key:string;assets:string[];coreAssets:string[];deferredAssets:string[];
    legacy:import('oot-persistence/browser').LegacyAsset[];
    legacyGraphs:{lock:string;modules:Record<string,string>}[]
 };
 const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
 const files=readdirSync(join(dist,'assets/legacy'),{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>join(e.parentPath,e.name).slice(dist.length+1).replaceAll('\\','/')).sort();
 expect(files).toHaveLength(10);
 expect(offline.legacy.map(a=>a.path).sort()).toEqual(files);
 expect(new Set(offline.assets).size).toBe(offline.assets.length);
 expect(offline.coreAssets.filter(f=>f.startsWith('assets/legacy/'))).toEqual([]);
 expect(offline.deferredAssets.filter(f=>f.startsWith('assets/legacy/')).sort()).toEqual(files);
 expect(offline.legacy.map(a=>a.sourceEngine)).toEqual(['0.16.0','0.16.4','0.17.1','0.17.5','0.18.0','0.18.5','0.19.0','0.19.1','0.20.0','0.20.1']);
 expect(offline.legacyGraphs).toHaveLength(10);
 expect(offline.legacy.map(a=>a.mapping)).toEqual([2,2,3,3,3,3,4,4,4,4]);
 for(const [index,a] of offline.legacy.entries()){
    expect(a.targetEngine).toBe('0.21.0');
    const file=readFileSync(join(dist,a.path)),graph=offline.legacyGraphs[index]!;
    expect(a.path).toBe('assets/legacy/'+a.sourceSHA.slice(0,12)+'/'+sha(file)+'.js');
    expect(a.hash).toBe(sha(file));expect(a.bytes).toBe(file.length);
    expect(file.toString()).not.toMatch(/importScripts\(|\bimport\s*\(/);
    // Read each source graph in one Git process, retaining every blob assertion.
    const paths=['pnpm-lock.yaml','packages/oot-core/src/index.ts','packages/oot-core/src/simulation.ts',
        'packages/oot-persistence/src/browser.ts','packages/oot-content/src/browser.ts','apps/web/src/content.ts',
        'content/campaign/m5.json',...(a.mapping>=3?['apps/web/src/city-content.ts']:[]),
        ...(a.mapping===4?['packages/oot-platform/src/receipt-memory.ts']:[])];
    const blobs=spawnSync('git',['cat-file','--batch'],{input:paths.map(p=>a.sourceSHA+':'+p+'\n').join('')});
    expect(blobs.status).toBe(0);
    let offset=0;
    for(const path of paths){
        const header=blobs.stdout.indexOf(10,offset);
        const length=Number(blobs.stdout.toString('ascii',offset,header).match(/ blob (\d+)$/)?.[1]);
        expect(Number.isSafeInteger(length)).toBe(true);
        const key=path==='packages/oot-platform/src/receipt-memory.ts'?'receipt-memory.ts':path;
        const actual=path==='pnpm-lock.yaml'?graph.lock:graph.modules[key];
        expect(actual).toBe(sha(blobs.stdout.subarray(header+1,header+1+length)));
        offset=header+length+2;
    }
    expect(offset).toBe(blobs.stdout.length);
    expect(Object.keys(graph.modules).some(x=>x.includes('vectors'))).toBe(false);
    expect(Object.keys(graph.modules).some(x=>x.includes('city/'))).toBe(a.mapping>=3);
 }
 expect(offline.key).toBe('oot-alpha-'+sha(offline.assets.map(p=>p+sha(readFileSync(join(dist,p)))).join('|')).slice(0,12));
},20000);
