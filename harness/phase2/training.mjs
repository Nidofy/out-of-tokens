// Phase 2 diagnostics only. After pnpm build:core, run pnpm exec tsx harness/phase2/training.mjs.
// Intentionally no seed options, no writes, and no import of campaign or M6 content.
import assert from 'node:assert/strict'
import { runBot, strategies } from '../../apps/sim-cli/src/bot.ts'
import { gates, summarize } from '../../apps/sim-cli/src/report.ts'
import { dispatchCommand, engineVersion, liquidCash } from '../../packages/oot-core/dist/index.js'
import { hash, hashRules } from '../../packages/oot-persistence/dist/index.js'
import { content, makeDriver, cloneDriver, step, metrics } from '../m07/opus-lib.mjs'

assert.equal(process.argv.length, 2, 'Training only. No arguments accepted.')
const seeds = Array.from({ length: 100 }, (_, i) => i + 1)
const days = 60
const choices = content.events.find(e => e.id === 'tip').choices
assert.equal(choices.length, 2)
assert.match(choices[0].label, /^接受/)
assert.match(choices[1].label, /^拒绝/)
const forks = []
function choose(d, index) {
  const result = dispatchCommand(d.s, { type: 'choose', index }, content)
  assert.equal(result.error ?? null, null, JSON.stringify(result.error))
  d.s = result.state
}
function branch(d, index) {
  const b = cloneDriver(d)
  b.o.fork = false
  choose(b, index)
  // The choice resolves the pending slot. The M5 comparison then advances 28 more.
  assert.equal(b.s.absoluteSlot, d.s.absoluteSlot + 1)
  const end = b.s.absoluteSlot + 28
  while (b.s.absoluteSlot < end && !b.s.bankrupt) {
    if (step(b) === 'end') break
  }
  assert(b.s.bankrupt || b.s.absoluteSlot === end)
  return liquidCash(b.s) - (b.s.bankrupt ? 20000 : 0)
}
function paired(seed, overtime) {
  const d = makeDriver(content, seed, 'value', { overtime, fork: overtime === 'always' })
  while (d.s.absoluteSlot < days * 4 && !d.s.bankrupt) {
    const action = step(d)
    if (action === 'end') break
    if (action !== 'fork') continue
    const { card, job } = d.s.pending
    assert.equal(card, 'tip')
    const team = d.s.jobs.find(j => j.id === job).team
    assert(team.length > 0)
    const mood = Math.min(...team.map(m => d.s.actors.find(a => a.id === m.character).mood))
    if (mood < 50) {
      const accept = branch(d, 0), decline = branch(d, 1)
      forks.push({ seed, slot: d.s.absoluteSlot, job, mood, accept, decline })
    }
    choose(d, 0) // As in the historic M5 probe, future forks come from the accept path.
  }
  return metrics(d, days)
}
const main = strategies.flatMap(strategy => seeds.map(seed => runBot(content, seed, strategy, days).metrics))
const summary = summarize(main)
const groups = {}
for (const mode of ['none', 'energy60', 'always', 'night']) {
  const rows = seeds.map(seed => paired(seed, mode))
  if (mode === 'none') {
    for (const r of rows) {
      const cli = main.find(m => m.seed === r.seed && m.strategy === 'value')
      for (const key of ['slots', 'bankrupt', 'chapterCash', 'chapterLiquid', 'chapterSolvent']) {
        assert.equal(r[key], cli[key], 'Driver disagreement: ' + r.seed + ' ' + key)
      }
    }
  }
  const mean = key => rows.reduce((total, r) => total + Number(r[key] ?? 0), 0) / rows.length
  groups[mode] = { income14: mean('income14'), chapterCash: mean('chapterCash'), bankruptcy60: mean('bankrupt') }
}
function counts(rows, tolerance = 0) {
  const decline = rows.filter(r => r.decline - r.accept > tolerance).length
  const accept = rows.filter(r => r.accept - r.decline > tolerance).length
  return { n: rows.length, decline, accept, tie: rows.length - decline - accept, share: rows.length ? decline / rows.length : null }
}
const strict = counts(forks)
const { none, energy60, always, night } = groups
const gain = key => none[key] ? energy60[key] / none[key] - 1 : null
const checks = {
  income: none.income14 > 0 && gain('income14') <= 0.10,
  overwork: always.income14 < energy60.income14,
  night: night.bankruptcy60 > none.bankruptcy60,
  tip: strict.n >= 30 && strict.share >= 0.25
}
console.log(JSON.stringify({
  scope: 'training only, seeds 1-100, 60 days, loadContent', engineVersion,
  contentVersion: content.version, contentHash: hash(content), rulesHash: hashRules(content),
  mainRuns: main.length, mainGates: gates(summary), summary, groups,
  incomeGain: gain('income14'), legacyCashGain: gain('chapterCash'),
  strict, historicM5Tolerance1: counts(forks, 1),
  byMood: [counts(forks.filter(r => r.mood === 0)), counts(forks.filter(r => r.mood > 0 && r.mood < 25)), counts(forks.filter(r => r.mood >= 25))],
  checks, forks
}, null, 2))
