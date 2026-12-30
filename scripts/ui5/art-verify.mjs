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
const counts = {21: 30, 22: 378, 23: 108, 24: 108, 25: 27, 26: 216};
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

if (args.includes('--dist')) {
  const prefix = 'art/ui5/';
  const pub = 'apps/web/public';
  const added = readdirSync(join(pub, prefix), {recursive: true})
    .map(p => prefix + p.replaceAll('\\', '/')).filter(f => statSync(join(pub, f)).isFile()).sort();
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
    // Freeze every art path and byte count in both early tiers against d4ef5b4b.
    // Non-art chunks can change when the separate web and engine branches land.
    const signature = files => createHash('sha256').update(JSON.stringify(
      files.filter(p => p.startsWith('art/')).sort().map(p => [p, statSync(join(root, p)).size])
    )).digest('hex');
    assert.equal(signature(CORE), '79fe66bcf9f0d318468aa53b1be47e53da0996fe1415fca23fe0945f62b97907');
    assert.equal(signature(WARM_DEFERRED), '7afa9fc6f867011de62838c598b343c0656fed6dff3cc6fecafc474aadd08f9f');
    assert(m.coreBytes <= 6200000);
    assert.equal(bytes(WARM_DEFERRED), 11761215);
    assert.equal(m.largestWarm, 4449349);
    assert(m.largestWarm <= 4500000);
    assert.equal(m.fullBytes, bytes(m.assets));
    assert.deepEqual([...CORE, ...WARM_DEFERRED, ...ON_DEMAND_PACKS].sort(), [...m.assets].sort());
    console.log(root, {onDemand: added.length, addedBytes: bytes(added),
      ui5DeltaBytes: bytes(added) - 12023863, coreBytes: m.coreBytes,
      coreArtDelta: bytes(CORE.filter(p => p.startsWith('art/'))) - 2883208,
      warmPoolBytes: bytes(WARM_DEFERRED), warmDelta: bytes(WARM_DEFERRED) - 11761215,
      largestWarm: m.largestWarm, fullBytes: m.fullBytes});
  }
}
