// Run from any directory. Build first when using --dist to compare both packages.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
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
    assert.equal(added.length, 653);
    assert(m.coreBytes <= 6200000);
    assert.equal(bytes(WARM_DEFERRED), 11761215);
    assert.equal(m.largestWarm, 4449349);
    assert(m.largestWarm <= 4500000);
    assert.equal(m.fullBytes, bytes(m.assets));
    assert.deepEqual([...CORE, ...WARM_DEFERRED, ...ON_DEMAND_PACKS].sort(), [...m.assets].sort());
    console.log(root, {onDemand: added.length, addedBytes: bytes(added),
      coreBytes: m.coreBytes, warmPoolBytes: bytes(WARM_DEFERRED), largestWarm: m.largestWarm});
  }
}
