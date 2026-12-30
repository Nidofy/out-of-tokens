// Bind the destination, never the identity of a historical source worker, to
// the current release vector. Source workers must replay their own frozen rules.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {engineVersion} from '../../packages/oot-core/dist/index.js';
import {hash,hashRules} from '../../packages/oot-persistence/dist/index.js';
import {legacySources} from '../../packages/oot-persistence/dist/browser.js';

export function migrationTarget(content,assets){
    const target={engineVersion,contentVersion:content.version,contentHash:hash(content),rulesHash:hashRules(content)};
    const vector=JSON.parse(readFileSync('harness/m7/0210/vectors-'+engineVersion+'.json'));
    assertTarget(vector,target);
    assert.equal(assets.length,10);
    assert.deepEqual(assets.map(({path,hash,bytes,...source})=>source),legacySources);
    for(const asset of assets){
        assert.equal(asset.targetEngine,target.engineVersion);
        assert.equal(asset.targetContent,target.contentVersion);
    }
    return target;
}
export function assertTarget(save,target){
    const {engineVersion,contentVersion,contentHash,rulesHash}=save;
    assert.deepEqual({engineVersion,contentVersion,contentHash,rulesHash},target,'Wrong destination fingerprint');
}
