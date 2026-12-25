# R13 审查修订 · 固定复核包

目标 `b0fa06bd56b35c09523882abdb683524c45c2b50`。对 098abb6 的独立结论仍记 HOLD。此提交修正尽调公开字段、权重与标书、迟交结算、保底提示、近期违约口径，补齐分步草稿、排序与事件文档。候选规则 office-2-city-v2。旧候选不可直接加载。旧档仍只有两个注册来源。默认 Web 入口未切换。X04 观察项见 R15。

[本地证据](../m6/R13/21f3193/followup-01/summary.md)和[命令明细](../m6/R13/21f3193/followup-01/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check b0fa06bd56b35c09523882abdb683524c45c2b50^ b0fa06bd56b35c09523882abdb683524c45c2b50
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/finale.test.ts apps/sim-cli/finale-replay.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts packages/oot-content/city-slice.test.ts packages/oot-content/city-transactions.test.ts packages/oot-content/city-vectors.test.ts packages/oot-core/city-contract.test.ts apps/web/city-displays.test.ts --resolveJsonModule --lib ES2022,DOM packages/oot-platform/city-attendance.test.ts
node node_modules/vitest/vitest.mjs run apps/sim-cli/city-experience.test.ts packages/oot-content/city-transactions.test.ts packages/oot-core/city-contract.test.ts packages/oot-platform/city-attendance.test.ts
node harness/m6/R13/443fd8f/platform-03/activation.mjs
node tools/m6-legacy-export/generate.mjs
node harness/m6/R13/5c2a8e3/migration-02/offline.mjs
node harness/m6/R13/c3a494e/web-gate-03/journal.mjs
node harness/m6/R13/098abb6/record-01/budget.mjs
node harness/m6/R13/098abb6/record-01/links.mjs
node harness/m6/R13/21f3193/followup-01/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
