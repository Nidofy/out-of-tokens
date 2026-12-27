/**
 * Preproduction is not a service worker install list. No writes without --target.
 * Each wave is an independent delta, so applying A+B+C equals applying all.
 */
import {artSource,readWave,pilotFile} from './m7/art-source.mjs';
import {createHash, randomUUID} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {dirname, join, parse, resolve, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const batches = ['15c', '16a', '16b', '17', '18a', '18b', '19'];
const waves = ['0.18.0', '0.18.5', '0.19.0'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const {values: options} = parseArgs({
  options: {
    wave: {type: 'string', default: 'all'},
    'pilot-looks': {type:'boolean'},
    'dry-run': {type: 'boolean'},
    target: {type: 'string'},
    'baseline-root': {type: 'string'},
    'cache-plan': {type: 'boolean'},
    json: {type: 'boolean'},
    chapter: {type: 'string'},
    actors: {type: 'string'},
  },
});
if (![...waves, 'all'].includes(options.wave)) throw Error('Expected --wave 0.18.0 | 0.18.5 | 0.19.0 | all');
if (options.target !== undefined && !options.target.trim()) throw Error('Empty --target');
const target = options.target ? resolve(options.target) : null;
const dryRun = !target || !!options['dry-run'];
const baseline = options['baseline-root'];
if (baseline !== undefined && !baseline.trim()) throw Error('Empty --baseline-root');
const baselineRoot = baseline ? resolve(baseline) : null;
if (!dryRun && baselineRoot && (inside(baselineRoot, target) || inside(target, baselineRoot))) {
  throw Error('A read-only baseline cannot be a staging destination.');
}
const rows = [];
const seen = new Set();
const groups = new Map();
const available = new Map();

function inside(dir, file) {
  const p = relative(dir, file);
  return p === '' || (!p.startsWith('..' + sep) && p !== '..' && !parse(p).root);
}

function noLinks(path) {
  for (let p = path; p !== dirname(p); p = dirname(p)) {
    const st = lstatSync(p, {throwIfNoEntry: false});
    if (st?.isSymbolicLink()) throw Error('Symlinks and junctions are not staging targets: ' + p);
    if (p !== path && st && !st.isDirectory()) throw Error('Blocked parent: ' + p);
  }
}

if (target) {
  if (inside(target, root) || inside(join(root, 'art'), target) || inside(join(root, '.git'), target)) {
    throw Error('Use a dedicated output directory outside the source archive.');
  }
  noLinks(target);
}

// Validate all selected source bytes and target paths before writing the first file.
const pilot=!!options['pilot-looks'];
if(pilot&&options.wave!=='0.18.5')throw Error('Pilot avatars require 0.18.5.');
const sourceArt = readWave(root, batches, options.wave,pilot);
for (const batch of batches) {
  const manifest = sourceArt.manifests[batch];
  if (manifest.batch !== batch || manifest.schemaVersion !== 1) throw Error('Invalid manifest ' + batch);
  for (const asset of manifest.runtime) {
    const {file, wave, warmGroup} = asset;
    if (!waves.includes(wave)) throw Error('Invalid wave for ' + file);
    if (options.wave !== 'all' && wave > options.wave && !(pilot&&pilotFile(file))) continue;
    if (!/^(?:[a-z0-9_-]+(?:\.\d+)*\/)+[a-z0-9_-]+\.(webp|json)$/.test(file) || seen.has(file)) {
      throw Error('Duplicate or invalid staging path ' + file);
    }
    seen.add(file);
    const bytes = sourceArt.read(batch, file);
    if (sha(bytes) !== asset.sha256 || bytes.length !== asset.bytes) throw Error('Source hash mismatch ' + file);
    available.set(file, bytes.length);
    if (pilot?!pilotFile(file):options.wave !== 'all' && wave !== options.wave) continue;
    if (target) {
      const dest = join(target, file);
      noLinks(dest);
      if (existsSync(dest) && !lstatSync(dest).isFile()) throw Error('Target not a file ' + dest);
    }
    if (warmGroup) groups.set(warmGroup, (groups.get(warmGroup) ?? 0) + bytes.length);
    rows.push({batch, file, warmGroup, bytes});
  }
}

// Conservative cold-save simulation. Count one complete day/night pair and
// the 12 largest active sprite+rig+avatar bundles, never sibling appearances.
function biggest(prefix, count) {
  return [...groups].filter(([k]) => k.startsWith(prefix)).sort((a, b) =>
    b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, count).map(([k]) => k);
}
// A real save uses one chapter and one currently active appearance per hired actor.
// Count the whole bundle even when its legacy members are already cached in CORE.
const published = join(root, 'apps/web/public/art');
const legacy = 'bluewhale qwen llama mistral gpt claude kimi gemini grok glm minimax seedance'.split(' ');
const parts = ['stand_3q.webp', 'walk_3q.webp', 'back_3q.webp', 'work_front.webp', 'rest_3q.webp', 'rig.json'];
const roomIds = ['garage', 'incubator', 'office', 'campus', 'lab'];
const roster = new Map();
const rooms = new Map();
const priorBytes = file => lstatSync(join(published, file)).size;
const size = files => files.reduce((sum,file) => sum + (available.get(file) ?? priorBytes(file)), 0);
const orderByBytes = (a,b) => b.bytes - a.bytes || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
for (const [chapter, id] of roomIds.entries()) {
  const prefix = available.has('scenes/' + id + '.webp') ? 'scenes/' : '';
  const files = ['', '-night'].map(s => prefix + id + s + '.webp');
  rooms.set(String(chapter), {chapter, id, files, bytes: size(files)});
}
function addLook(id, actor, chibi, avatar) {
  const files = [...parts.map(p => 'chibi/characters/' + chibi + '/' + p), avatar];
  roster.set(id, {id, actor, files, bytes: size(files)});
}
for (const key of legacy) {
  addLook(key, key, key, 'portraits/avatars/' + key + '.webp');
  const alternate = 'portraits/academy/' + key + '-avatar.webp';
  if (available.has(alternate)) addLook(key + '_academy', key, key, alternate);
}
for (const file of available.keys()) {
  const key = file.match(/^chibi\/characters\/([a-z0-9_]+)\/rig\.json$/)?.[1];
  if (key) addLook(key, key === 'gpt_astra_star' ? 'gpt' : key, key, 'portraits/avatars/' + key + '.webp');
}
function largestRoster(looks) {
  const heaviest = new Map();
  for (const look of [...looks].sort(orderByBytes)) {
    if (!heaviest.has(look.actor)) heaviest.set(look.actor, look);
  }
  return [...heaviest.values()].slice(0, 12);
}
const worstRoom = [...rooms.values()].sort(orderByBytes)[0];
const worstActors = largestRoster(roster.values());
function packet(room, actors) {
  const bytes = room.bytes + actors.reduce((s,a) => s + a.bytes, 0);
  if (bytes > 4_500_000) throw Error('Save warm budget exceeded: ' + bytes);
  return {chapter: room.chapter, pairBytes: room.bytes, actors: actors.map(a => a.id), bytes};
}
const worstSave = packet(worstRoom, worstActors);
let save = null;
let selected = new Set([...biggest('room:', 1), ...biggest('actor:', 12)]);
let warmFiles;
if (options.actors !== undefined || options.chapter !== undefined) {
  const room = options.chapter !== undefined ? rooms.get(options.chapter) : worstRoom;
  if (!room) throw Error('Expected --chapter 0 through 4');
  const actors = options.actors === undefined ? worstActors : options.actors.split(',').map(raw => {
    const name = raw.trim().replace(/_base$/, '');
    const look = roster.get(name === 'gpt_astra_dragon' ? 'gpt' : name);
    if (!look) throw Error('Unknown appearance in this wave: ' + raw);
    return look;
  });
  if (actors.length > 12 || new Set(actors.map(a => a.actor)).size !== actors.length) {
    throw Error('Expected up to 12 distinct actors, each wearing one appearance');
  }
  save = packet(room, actors);
  selected = new Set(['room:' + room.id, ...actors.map(a => 'actor:' + a.id)]);
  warmFiles = new Set([...room.files, ...actors.flatMap(a => a.files)]);
}
const blank = () => ({webp: 0, rigs: 0, maxWebP: 0, webpBytes: 0, CORE: 0, WARM_DEFERRED: 0, ON_DEMAND_PACKS: 0, total: 0});
const summary = {};
const filesByTier = {CORE: [], WARM_DEFERRED: [], ON_DEMAND_PACKS: []};
const total = blank();
for (const {batch, file, warmGroup, bytes} of rows) {
  const tier = (warmFiles ? warmFiles.has(file) : selected.has(warmGroup)) ? 'WARM_DEFERRED' : 'ON_DEMAND_PACKS';
  filesByTier[tier].push('art/' + file);
  for (const stats of [summary[batch] ??= blank(), total]) {
    if (file.endsWith('.webp')) {
      stats.webp++;
      stats.webpBytes += bytes.length;
      stats.maxWebP = Math.max(stats.maxWebP, bytes.length);
    }
    if (file.endsWith('/rig.json')) stats.rigs++;
    stats[tier] += bytes.length;
    stats.total += bytes.length;
  }
}
if (total.CORE !== 0 || total.WARM_DEFERRED > 4_500_000) throw Error('M7 warm budget exceeded');
// Explicit save selection is the only case that can produce a WARM_MANIFEST.
// filesByTier is this release's delta. The message also covers previous releases and M6.
const warmManifest = options.actors !== undefined && options.chapter !== undefined
  ? {type: 'WARM_MANIFEST', chapter:save.chapter, actors:save.actors, assets: [...warmFiles].map(f => 'art/' + f), bytes: save.bytes} : null;
const cachePlan = options['cache-plan'] ? {filesByTier, warmManifest} : undefined;

function budget(bytes) {
  return {bytes, underObservationTarget: bytes <= 6_200_000, observationHeadroom: 6_200_000 - bytes,
    withinHardLimit: bytes < 8 * 1024 * 1024};
}

// Forecast the cost of copying the cumulative waves into the unchanged M6 build.
// Never execute another checkout's config. This forecast only applies to the audited rule.
function projectedM6(source, observed, currentBytes) {
  const rule = source.split(/\r?\n/).find(line => line.trim().startsWith('const isCoreAsset='))?.trim();
  if (!rule || sha(rule) !== 'b084b05f944c0f2b98e7c20f425c8b37799c6526fea54960ffd204c1cc2f04d1') return null;
  // Intersect the rule with the M7 inventory. These are the three overlapping path families.
  const byKind = {catalogs: 0, furniture: 0, avatars: 0};
  let assets = 0;
  for (const [file, size] of available) {
    if (observed.has('art/' + file)) continue;
    if (file.endsWith('/catalog.json')) byKind.catalogs += size;
    else if (file.startsWith('furniture/')) byKind.furniture += size;
    else if (file.startsWith('portraits/avatars/')) byKind.avatars += size;
    else continue;
    assets++;
  }
  const addedBytes = Object.values(byKind).reduce((a, b) => a + b, 0);
  return {assets, byKind, addedBytes, ...budget(currentBytes + addedBytes)};
}

// Read the actual built files before any target write. Never rebuild the other checkout.
// A missing local dist is fine when only the archive is available. An explicit baseline must resolve.
function builtCore(project, required = false) {
  const web = join(project, 'apps/web');
  const directory = join(web, 'dist');
  const index = join(directory, 'offline-assets.json');
  if (!required && !existsSync(index)) return null;
  noLinks(index);
  const data = readFileSync(index);
  const {coreAssets: paths, key} = JSON.parse(data.toString('utf8'));
  if (!Array.isArray(paths) || !paths.length) throw Error('Missing coreAssets in ' + index);
  const observed = new Set();
  const overlap = [];
  let bytes = 0;
  for (const file of paths) {
    if (typeof file !== 'string' || /[\\:]/.test(file) || file.split('/').some(s => !s || s === '.' || s === '..')) {
      throw Error('Invalid CORE asset in ' + index);
    }
    const path = resolve(directory, file);
    if (!inside(directory, path) || observed.has(file)) throw Error('Duplicate or invalid CORE path ' + file);
    noLinks(path);
    const st = lstatSync(path);
    if (!st.isFile()) throw Error('Invalid CORE file ' + file);
    bytes += st.size;
    observed.add(file);
    if (file.startsWith('art/') && available.has(file.slice(4))) overlap.push(file);
  }
  // A concurrent main build may replace the manifest while the files are being counted.
  if (!data.equals(readFileSync(index))) throw Error('Offline index changed during measurement. Retry after build.');
  const config = join(web, 'vite.config.ts');
  noLinks(config);
  const source = existsSync(config) ? readFileSync(config, 'utf8') : '';
  const workerSource = source.includes('build/offline-worker.js') && existsSync(join(web, 'build/offline-worker.js'))
    ? 'apps/web/build/offline-worker.js' : source.includes('self.addEventListener') ? 'apps/web/vite.config.ts' : null;
  return {
    assets: paths.length, ...budget(bytes), overlap, workerSource, indexSha256: sha(data), buildKey: key ?? null,
    legacyProjection: projectedM6(source, observed, bytes),
  };
}

const lastBuildCore = builtCore(root);
const baselineCore = baselineRoot ? builtCore(baselineRoot, true) : null;

let written = 0;
if (!dryRun) {
  for (const {file, bytes} of rows) {
    const dest = join(target, file);
    if (existsSync(dest) && readFileSync(dest).equals(bytes)) continue;
    mkdirSync(dirname(dest), {recursive: true});
    const temp = dest + '.' + randomUUID() + '.tmp';
    writeFileSync(temp, bytes, {flag: 'wx'});
    renameSync(temp, dest);
    if (!readFileSync(dest).equals(bytes)) throw Error('Staged file mismatch ' + file);
    written++;
  }
}
const report = {artSource, wave: options.wave, dryRun, written, files: rows.length, warmGroups: [...selected],
  lastBuildCore, baselineCore, worstSave, save, summary, total, cachePlan};
if (options.json) console.log(JSON.stringify(report));
else {
  console.log('M7', options.wave, dryRun ? 'DRY RUN' : target, rows.length, 'files /', written, 'writes');
  console.table({...summary, total});
  if (report.lastBuildCore) console.log('CORE in last Web build (observation only):', report.lastBuildCore);
  if (baselineCore) console.log('CORE in reference build (read-only)', baselineRoot, baselineCore);
  console.log('All byte counts include runtime JSON except webpBytes and maxWebP.');
  console.log('WARM_DEFERRED (current save example):', [...selected].join(', ') || 'none');
  console.log('Upper bound for one chapter and 12 actors, including legacy files:', worstSave);
  if (save) console.log('Selected save including legacy files:', save);
  if (cachePlan) console.log('Cache plan:', JSON.stringify(cachePlan));
  console.log('Incremental policy only. Update the M7 service worker before enabling these paths.');
}
