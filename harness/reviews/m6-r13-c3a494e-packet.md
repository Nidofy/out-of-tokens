# R13 第三步平台、候选轨迹与公开投影 · 固定复核包

目标 `c3a494e1ea86e6eb918c871d3f3879e39dd11546`。复核启用前逐前缀、公开字段白名单、承接和真实候选回执、100 次预览、双端存取、旧竞标命令的领域拒绝。本项未打开默认入口。

[本地证据](../m6/R13/443fd8f/platform-03/summary.md)和[命令明细](../m6/R13/443fd8f/platform-03/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check c3a494e1ea86e6eb918c871d3f3879e39dd11546^ c3a494e1ea86e6eb918c871d3f3879e39dd11546
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/city-experience.test.ts --resolveJsonModule --lib ES2022,DOM
node node_modules/vitest/vitest.mjs run apps/sim-cli/city-experience.test.ts packages/oot-content/city-transactions.test.ts packages/oot-platform/city-attendance.test.ts --reporter=verbose
node harness/m6/R13/443fd8f/platform-03/activation.mjs
node harness/m6/R13/443fd8f/platform-03/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
