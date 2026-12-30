// Run from any directory. Build first when using --dist to compare both packages.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const args = process.argv.slice(2);
assert(args.every(s => ['--dist', '--check'].includes(s)), 'Expected --dist and/or --check');
const run = spawnSync(process.env.PYTHON || 'python', [
  '-B', 'scripts/ui5/art-audit.py', ...args.filter(s => s !== '--dist')
], {stdio: 'inherit'});
if (run.error) throw run.error;
if (run.status !== 0) process.exit(run.status ?? 1);

const catalog = JSON.parse(readFileSync('apps/web/public/art/ui5/catalog.json'));
const counts = {21: 30, 22: 378, 23: 108, 24: 108, 25: 27, 26: 216, 27: 108, 28: 36, 29: 10, 30: 40};
assert.equal(catalog.assets.length, Object.values(counts).reduce((a, b) => a + b));
for (const [batch, expected] of Object.entries(counts)) {
  assert.equal(catalog.assets.filter(a => a.batch === Number(batch)).length, expected, 'Batch ' + batch);
}
const index = new Map(catalog.assets.map(a => [a.file, a]));
assert.equal(index.size, catalog.assets.length);
for (const [series, looks] of Object.entries(catalog.outfits)) {
  for (const [actor, row] of Object.entries(looks)) {
    assert.equal(row.rigId, actor + '_' + series);
    for (const category of ['portrait','avatar','topper','rig']) {
      const item = index.get(row[category]);
      assert.equal(item?.category, category, row[category]);
      assert.equal(item.rigId, row.rigId);
      assert.equal(item.series, series);
    }
  }
}

const cards = ['project-canal', 'project-winter-grid', 'project-commons', 'm8-clinic', 'm8-elevator',
  'm8-ocr', 'm8-festival', 'm8-coldchain', 'm8-livestream', 'm8-gallery'].map(id => 'outcome-' + id);
assert.deepEqual(Object.keys(catalog.outcomes).sort(), cards.sort());
for (const key of cards) {
  const file = 'ui5/outcomes/' + key + '.webp';
  assert.equal(catalog.outcomes[key], file);
  const item = index.get(file);
  assert.equal(item?.category, 'outcome');
  assert.deepEqual([item.width, item.height, item.mode], [960, 540, 'RGB']);
}

const ui5 = 'apps/web/public/art/ui5';
const rigs = ['bluewhale', 'gpt_astra_star', 'gemini_neon', 'claude_opus'];
const components = ['hair_back', 'body_torso', 'prop_accent', 'head_face',
  'eye_iris', 'eyelid_blink', 'mouth_parts', 'hair_front'];
const bindings = ['hair_back_chain', 'chest', 'prop_float', 'neck_head',
  'eye_gaze', 'neck_head', 'jaw_mouth', 'hair_front_chain'];
assert.deepEqual(Object.keys(catalog.meshRigs).sort(), [...rigs].sort());
for (const id of rigs) {
  const row = catalog.meshRigs[id];
  const folder = 'mesh-rigs/' + id + '/';
  assert.equal(row.rigJson, 'ui5/' + folder + 'mesh-rig.json');
  assert.deepEqual(Object.keys(row.parts).sort(), [...components].sort());
  const meta = index.get(row.rigJson);
  assert.equal(meta.category, 'mesh-rig');
  assert.equal(meta.rigId, id);
  const data = JSON.parse(readFileSync(join(ui5, folder, 'mesh-rig.json')));
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.rigKey, id);
  assert.deepEqual(data.canvas, [768, 1024]);
  assert.deepEqual([meta.width, meta.height], data.canvas);
  const bones = new Map();
  for (const {id: name, parent, pivot} of data.bones) {
    assert(!bones.has(name) && (name === 'root' ? parent === null : bones.has(parent)));
    assert(pivot.length === 2 && pivot.every(Number.isFinite));
    bones.set(name, pivot);
  }
  assert.deepEqual(new Set(bones.keys()), new Set(['root', ...bindings]));
  for (const name of ['headTop', 'faceCenter', 'propHand']) {
    const {bone, pos, local} = data.accessoryAnchors[name];
    assert.equal(bone, name === 'propHand' ? 'prop_float' : 'neck_head');
    assert.equal(pos.length, 2);
    assert.equal(local.length, 2);
    pos.forEach((v, j) => {
      assert(v > 0 && v < data.canvas[j]);
      assert(Math.abs(v - bones.get(bone)[j] - local[j]) < 0.001);
    });
  }
  assert.deepEqual(data.layers.map(l => l.id), components);
  for (const [i, layer] of data.layers.entries()) {
    const {id: part, file, crop, grid, mesh} = layer;
    const [x, y, w, h] = crop;
    assert(crop.every(Number.isInteger) && x >= 0 && y >= 0 && x + w <= 768 && y + h <= 1024);
    assert.equal(layer.bone, bindings[i]);
    assert.equal(layer.opacity, part === 'eyelid_blink' ? 0 : 1);
    assert(!i || layer.z > data.layers[i - 1].z);
    assert.equal(file, part + '.webp');
    assert.equal(row.parts[part], 'ui5/' + folder + file);
    const item = index.get(row.parts[part]);
    assert.deepEqual([item.rigId, item.layer, item.width, item.height, item.mode], [id, part, w, h, 'RGBA']);
    const [cols, rows] = grid;
    assert.deepEqual(grid, [mesh.cols, mesh.rows]);
    assert(cols >= 1 && rows >= 1 && cols <= 16 && rows <= 20);
    const count = (cols + 1) * (rows + 1);
    assert.deepEqual([mesh.vertices.length, mesh.uv.length, mesh.weights.length], [count, count, count]);
    assert.equal(mesh.triangles.length, 2 * cols * rows);
    for (let j = 0; j < count; j++) {
      const [u, v] = mesh.uv[j];
      assert(Math.abs(j % (cols+1) / cols - u) < 1e-6 && Math.abs(Math.floor(j/(cols+1)) / rows - v) < 1e-6);
      const [a, b] = mesh.vertices[j];
      assert(Math.abs(a - x - w*u) < .001 && Math.abs(b - y - h*v) < .001);
      assert(mesh.weights[j] >= 0 && mesh.weights[j] <= 1);
    }
    for (const face of mesh.triangles) {
      assert.equal(new Set(face).size, 3);
      assert(face.every(p => Number.isInteger(p) && p >= 0 && p < count));
    }
    if (part.startsWith('hair_')) {
      assert(layer.softBody.stiffness > 0 && layer.softBody.damping > 0);
      assert.equal(mesh.weights[0], 0);
      assert.equal(mesh.weights.at(-1), layer.softBody.amplitude);
    }
  }
}

const songs = ['daylight_lofi','jade_canal','midnight_rhodes','agi_pulse'];
assert.deepEqual(Object.keys(catalog.audio).sort(), [...songs].sort());
let musicBytes = 0;
for (const name of songs) {
  const rel = 'audio/' + name + '.opus';
  const track = catalog.audio[name];
  const item = index.get(track);
  assert.equal(track, 'ui5/' + rel);
  assert.deepEqual([item.category, item.kind, item.channels, item.sampleRate], ['audio', name, 2, 48000]);
  const bytes = readFileSync(join(ui5, rel));
  musicBytes += bytes.length;
  assert.equal(bytes.length, item.bytes);
  assert(bytes.length <= 450000);
  let page = 0, serial, skip, granule = 0;
  for (let start = 0; start < bytes.length; page++) {
    assert.equal(bytes.toString('ascii', start, start + 4), 'OggS');
    assert.equal(bytes[start + 4], 0);
    assert.equal(bytes.readUInt32LE(start + 18), page);
    const sid = bytes.readUInt32LE(start + 14);
    if (!page) serial = sid;
    assert.equal(sid, serial);
    const pos = Number(bytes.readBigUInt64LE(start + 6));
    assert(pos >= granule);
    granule = pos;
    const offset = start + 27 + bytes[start + 26];
    const end = offset + bytes.subarray(start + 27, offset).reduce((s, n) => s + n, 0);
    assert(end > offset && end <= bytes.length);
    assert.equal(!!(bytes[start+5] & 2), page === 0);
    assert.equal(!!(bytes[start+5] & 4), end === bytes.length);
    if (page < 2) {
      assert.equal(bytes.toString('ascii', offset, offset + 8), page ? 'OpusTags' : 'OpusHead');
      if (!page) {
        assert.equal(end - offset, 19);
        assert.equal(bytes[offset + 8], 1);
        assert.equal(bytes[offset + 9], 2);
        assert.equal(bytes.readUInt32LE(offset + 12), 48000);
        skip = bytes.readUInt16LE(offset + 10);
      }
    }
    start = end;
  }
  assert(page > 3 && skip > 0);
  const frames = granule - skip;
  assert.equal(frames, item.frames);
  assert.equal(frames, Math.round(item.beats * 60 * 48000 / item.bpm));
  assert(frames >= 36 * 48000 && frames <= 48 * 48000);
  const rate = 8 * bytes.length / (frames / 48000);
  assert(rate >= 64000 && rate <= 80000);
}
assert(musicBytes <= 1700000);
console.log('M8', {rigs: rigs.length, cards: cards.length, tracks: songs.length, musicBytes});

const archive = 'art/art-batch-31';
const remaster = JSON.parse(readFileSync(join(archive, 'neon-remaster-map.json')));
const neon = JSON.parse(readFileSync(join(archive, 'manifest.json')));
const assets31 = new Map(neon.assets.map(({runtime: row}) => ['art/' + row.file, row]));
const warm31 = new Map(remaster.assets.filter(a => a.warm).map(a => ['art/' + a.file, a.oldBytes]));
assert.equal(assets31.size, 65);
assert.equal(remaster.assets.length, 15);
assert.equal(warm31.size, 8);
assert.equal(remaster.warm.oldBytes, 426486);
assert(remaster.warm.newBytes <= remaster.warm.oldBytes);
assert.equal(neon.visiblePureBlackPixels, 0);
assert.equal(neon.premultipliedBlackPixels, 0);
assert.equal(neon.changedAlphaPixels, 0);
for (const [file, row] of assets31) {
  assert(file.includes('gemini_neon') && file.endsWith('.webp'));
  assert.equal(row.visiblePureBlackPixels, 0);
  const bytes = readFileSync(join('apps/web/public', file));
  assert.equal(row.bytes, bytes.length, file);
  assert.equal(row.sha256, createHash('sha256').update(bytes).digest('hex'), file);
  if (file.startsWith('art/ui5/')) assert.deepEqual(index.get(row.file), row);
}
for (const file of remaster.assets) {
  const row = assets31.get('art/' + file.file);
  assert.equal(row.sha256, file.newSha256);
  assert.notEqual(row.sha256, file.oldSha256);
  assert.equal(row.bytes, file.newBytes);
}

if (args.includes('--dist')) {
  const prefix = 'art/ui5/';
  const pub = 'apps/web/public';
  const added = readdirSync(join(pub, prefix), {recursive: true})
    .map(p => prefix + p.replaceAll('\\', '/')).filter(f => statSync(join(pub, f)).isFile()).sort();
  // Check the actual project loader as well as raw asset paths. This covers
  // the expanded academy roster even on the isolated, pre-M8 web baseline.
  const {tsImport} = await import('tsx/esm/api');
  const {normalizeUi5Catalog, ui5CatalogAssetUrls, toUrl} = await tsImport(
    '../../apps/web/src/art/ui5-art-loader.ts', import.meta.url);
  const normalized = normalizeUi5Catalog(catalog);
  const urls = ui5CatalogAssetUrls(catalog);
  const shipped = new Set(added.map(file => './' + file));
  assert.equal(toUrl('ui5/world/fg-pothos-canopy.webp'), './art/ui5/world/fg-pothos-canopy.webp');
  assert.equal(toUrl('face-patches/qwen/smug.webp'), './art/ui5/face-patches/qwen/smug.webp');
  assert.deepEqual(urls, catalog.assets.map(a => toUrl(a.file)).sort());
  for (const url of urls) assert(!url.includes('ui5/ui5/') && shipped.has(url), url);
  const scholars = ['grok','claude','glm','gemini','qwen','bluewhale','kimi','minimax','seedance'];
  assert.deepEqual(Object.keys(normalized.academyChibi).sort(), scholars.sort());
  for (const actor of scholars) {
    assert.equal(normalized.academyChibi[actor].rigJson, 'ui5/chibi/characters/' + actor + '_academy/rig.json');
  }
  for (const [series, looks] of Object.entries(catalog.outfits)) {
    for (const [actor, row] of Object.entries(looks)) {
      const norm = normalized.outfitPortraits[actor][series];
      assert.equal(norm.base, row.portrait);
      for (const key of ['avatar','topper','rig']) assert.equal(norm[key], row[key]);
    }
  }
  assert.equal(Object.keys(normalized.facePatches).length, 54);
  assert.equal(normalized.facePatches.qwen_flagship.confident.file, 'ui5/face-patches/qwen_flagship/smug.webp');
  assert.equal(Object.keys(normalized.chibiV3Frames).length, 27);
  assert.equal(Object.keys(normalized.world).length, 9);
  assert.equal(normalized.outfitPortraits.bluewhale.career_pro.base, 'ui5/outfits/career_pro/bluewhale-portrait.webp');
  for (const era of ['studio', 'agi']) {
    const table = normalized.eraFurniture[era];
    const kinds = ['basic','standard','dual-coder','focus-pod','ergo-creative',
      'whiteboard','arch-board','gpu-rack','liquid-rack','sofa','coffee'];
    for (const [i, kind] of kinds.entries()) {
      const layers = i < 5 ? ['back','front','preview'] : ['back','preview'];
      for (const layer of layers) {
        const key = kind + '-' + layer;
        assert.equal(table[key], 'ui5/furniture-eras/' + era + '/' + key + '.webp');
      }
    }
  }
  console.log('Loader', {urls: urls.length, deadLinks: 0, academy: scholars.length});
  for (const root of ['apps/web/dist', 'apps/dsh/dist/web']) {
    const m = JSON.parse(readFileSync(join(root, 'offline-assets.json')));
    const {CORE, WARM_DEFERRED, ON_DEMAND_PACKS} = m.tiers;
    const onlyNew = files => files.filter(p => p.startsWith(prefix)).sort();
    const bytes = paths => paths.reduce((s, p) => s + statSync(join(root, p)).size, 0);
    for (const list of [m.assets, m.deferredAssets, m.onDemandAssets, ON_DEMAND_PACKS])
      assert.deepEqual(onlyNew(list), added);
    assert.deepEqual(onlyNew([...CORE, ...WARM_DEFERRED]), []);
    for (const p of added)
      assert(readFileSync(join(pub, p)).equals(readFileSync(join(root, p))), p);
    // WARM_DEFERRED is the eligible pool. The budget applies to the largest single load.
    assert.equal(bytes(CORE), m.coreBytes);
    assert.equal(added.length, catalog.assets.length + 2); // Main index and face patch index.
    const onlyNeon = paths => paths.filter(p => p.includes('gemini_neon') && p.endsWith('.webp')).sort();
    assert.deepEqual(onlyNeon(m.assets), [...assets31.keys()].sort());
    assert.deepEqual(onlyNeon(CORE), []);
    assert.deepEqual(onlyNeon(WARM_DEFERRED), [...warm31.keys()].sort());
    assert.deepEqual(onlyNeon(ON_DEMAND_PACKS), [...assets31.keys()].filter(p => !warm31.has(p)).sort());
    for (const p of [...assets31.keys(), 'art/' + remaster.catalog.file]) {
      assert(readFileSync(join(root, p)).equals(readFileSync(join(pub, p))), p);
    }
    const size = bytes([...warm31.keys()]);
    assert.equal(size, remaster.warm.newBytes);
    // Reconstruct the original art signatures against d4ef5b4b. Only the eight
    // individually verified Neon WebPs have replacements in the warm pool.
    const signature = (files, original = new Map()) => createHash('sha256').update(JSON.stringify(
      files.filter(p => p.startsWith('art/')).sort().map(p => [p, original.get(p) ?? statSync(join(root, p)).size])
    )).digest('hex');
    assert.equal(signature(CORE), '79fe66bcf9f0d318468aa53b1be47e53da0996fe1415fca23fe0945f62b97907');
    assert.equal(signature(WARM_DEFERRED, warm31), '7afa9fc6f867011de62838c598b343c0656fed6dff3cc6fecafc474aadd08f9f');
    // The integrated program and story bundle have grown. The sealed art budget has not.
    assert.equal(bytes(CORE.filter(p => p.startsWith('art/'))), 2883208);
    assert(m.coreBytes <= 6200000, 'CORE exceeds 6,200,000 bytes');
    assert.equal(bytes(WARM_DEFERRED), 11761215 + size - remaster.warm.oldBytes);
    assert(m.largestWarm > 0 && m.largestWarm <= 4449349, 'Warm load rose to ' + m.largestWarm);
    assert.equal(m.fullBytes, bytes(m.assets));
    assert.deepEqual([...CORE, ...WARM_DEFERRED, ...ON_DEMAND_PACKS].sort(), [...m.assets].sort());
    console.log(root, {onDemand: added.length, addedBytes: bytes(added),
      ui5DeltaBytes: bytes(added) - 12023863, coreBytes: m.coreBytes,
      coreArtDelta: bytes(CORE.filter(p => p.startsWith('art/'))) - 2883208,
      warmPoolBytes: bytes(WARM_DEFERRED), warmDelta: bytes(WARM_DEFERRED) - 11761215,
      largestWarm: m.largestWarm, fullBytes: m.fullBytes, neonWebPs: assets31.size,
      neonWarmBytes: size, visiblePureBlackPixels: neon.visiblePureBlackPixels});
  }
}
