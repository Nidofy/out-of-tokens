// Train only. Always creates a fresh directory with no seed overrides.
import assert from 'node:assert/strict'
import {resolve,relative} from 'node:path'
import {mkdirSync} from 'node:fs'
import {collect} from './m07-record.mjs'
assert.equal(process.argv.length,3)
const root=resolve(process.argv[2])
assert.match(relative('harness/m07',root).replaceAll('\\','/'),/^phase2-[a-z0-9-]+\/calibrate-[a-z0-9-]+\/driver$/)
mkdirSync(root)
collect(root,{first:1,last:100,pairedThrough:100},true,1)
