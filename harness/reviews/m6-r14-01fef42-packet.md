# R14 易用性修订 · 固定复核包

目标 `01fef424f5086536f4542ed467cded53ab08382a`。原 R14 固定版本获独立 PASS。三个低优先级注记见 D080。仅修改完整战役派遣简写、输出路径预检、提示及同域帮助与测试，M0 保持四人。

[本地证据](../m6/R14/fd95b28/followup-01/summary.md)和[命令明细](../m6/R14/fd95b28/followup-01/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check 01fef424f5086536f4542ed467cded53ab08382a^ 01fef424f5086536f4542ed467cded53ab08382a
pnpm check
node node_modules/vitest/vitest.mjs run apps/sim-cli/city-cli.test.ts apps/sim-cli/cli.test.ts
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/finale.test.ts apps/sim-cli/finale-replay.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts packages/oot-content/city-slice.test.ts packages/oot-content/city-transactions.test.ts packages/oot-content/city-vectors.test.ts packages/oot-core/city-contract.test.ts apps/web/city-displays.test.ts --resolveJsonModule --lib ES2022,DOM packages/oot-platform/city-attendance.test.ts apps/sim-cli/city-cli.test.ts apps/sim-cli/cli.test.ts
node harness/m6/R14/eb1a0a4/cli-01/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
