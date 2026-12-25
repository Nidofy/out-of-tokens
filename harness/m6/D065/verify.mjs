// Run from the repository root after pnpm check. No emit, simulations or product edits.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'

const read = file => readFileSync(file, 'utf8').replaceAll('\r', '')
const design = read('docs/M6_SYSTEM_DESIGN.md')
const dto = design.split('```ts\n').find(block => block.includes('export interface CityExperience {'))?.split('\n```')[0]
assert(dto, 'Missing §7 DTO')
const base = 'packages/oot-platform'
const config = ts.readConfigFile(base + '/tsconfig.json', ts.sys.readFile)
assert(!config.error)
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve(base))
assert.deepEqual(parsed.errors, [])
const options = { ...parsed.options, composite: false, noEmit: true }
assert(options.strict && options.exactOptionalPropertyTypes && options.noUncheckedIndexedAccess)
const source = resolve(base, 'src/experience-contract.ts')
// R10 has not begun. Model only the common draft envelope, never its future payload.
const envelopes = ['ScoutDraft', 'DemoBidDraft', 'AnswerDraft', 'ContractDraft'].map(name =>
  'interface ' + name + ' { tenderId: string; expectedVersion: number; draftKey: string }'
).join('\n')
const probes = `
declare const view: CityPublicView
declare const api: CityExperience
declare const preview: CityPreview
const revision: RevisionIdentity = view
const cap: 1 = api.cityContract
const signed: CitySignability = {
  canSignNow: true, totalWPBefore: 40, totalWP: 40, firstPhaseWPBefore: 40, firstPhaseWP: 40,
  slackBefore: 1, slackAfter: 1, crisisCapWP: 40, scoreDelta: 1
}
const phase: CityContractPhaseView = view.contracts[0]!.phases[0]!
const receipt: CityReceiptView = view.receipts[0]!
// @ts-expect-error Public nested terms are immutable
phase.committedWP = 0
// @ts-expect-error Shared facts are read-only in new DTOs
preview.costs[0]!.amount = 0
// @ts-expect-error No private rival information on the public receipt
receipt.sealedRivals
// @ts-expect-error Public identity is read-only
view.revision++
`
const host = ts.createCompilerHost(options)
const originalRead = host.readFile.bind(host)
host.readFile = file => resolve(file) === source
  ? [read(source), envelopes, dto, probes].join('\n')
  : originalRead(file)
const program = ts.createProgram([source], options, host)
assert(program.getSourceFile(source)?.text.includes(probes))
const diagnostics = ts.getPreEmitDiagnostics(program)
assert(!diagnostics.length, ts.formatDiagnosticsWithColorAndContext(diagnostics, host))
console.log('TS', ts.version, '§7 DTO + real Fact and RevisionIdentity, four draft envelopes only: PASS')

// Independent arithmetic for the published examples, in cents and hundredths of WP.
const halfUp = (n, d) => Math.floor((2 * n + d) / (2 * d))
const baseFee = halfUp(200000 * 830, 1000)
const price = halfUp(baseFee * 10 * 1150, 40 * 1000)
const advance = halfUp(price * 300, 1000)
const penalty = halfUp(baseFee * 10 * 300, 40 * 1000)
assert.deepEqual([price, advance, price - advance, penalty], [47725, 14318, 33407, 12450])
for (const pair of ['totalFeeCents=47725', 'advanceCents=14318', 'normalFinalCents=33407',
  'breachRefundCents=14318', 'breachPenaltyCents=12450']) assert(design.includes(pair), pair)
assert.deepEqual([40, 50].map(wp => 8 - Math.ceil(wp / 6)), [1, -1])
const delta = (base, taken, total = 4000) => Math.sign(base) * halfUp(Math.abs(base) * 100 * taken, total)
assert.deepEqual([400 + delta(5, 400), halfUp(400 * 20, 100), delta(5, 4000)], [450, 80, 500])
const raised = 1000 + delta(4, 1000)
assert.deepEqual([raised, delta(-8, 1000), Math.max(960, raised + delta(-8, 1000)),
  halfUp(1000 * 20, 100)], [1100, -200, 960, 200])
assert.deepEqual([delta(1, 1, 8), delta(-1, 1, 8)], [13, -13])
for (const file of ['SYSTEM_DESIGN', 'UX_FLOW', 'GAMEPLAY_AND_CONTENT', 'BALANCE_PROTOCOL', 'ACCEPTANCE']) {
  assert.match(read('docs/M6_' + file + '.md'), /另列二期.{0,30}后续商业线索/, file)
}
console.log('S6, S7, A10-W1/W2 and symmetric rounding: PASS (planning examples only)')
