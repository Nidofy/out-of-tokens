# R13 第一步领域交易与保底 · 固定复核包

目标 `5c2a8e35c41d536febf03fd491157e72ca74d09f`。核对三类游标隔离、单人证据冻结、两个观察窗、签约与逐期履约及 D065 偶发增量。生产关闭，待独立复核。

[本地证据](../m6/R13/b5fc7bc/transactions-01/summary.md)和[命令明细](../m6/R13/b5fc7bc/transactions-01/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check 5c2a8e35c41d536febf03fd491157e72ca74d09f^ 5c2a8e35c41d536febf03fd491157e72ca74d09f
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig packages/oot-content/city-transactions.test.ts packages/oot-core/city-contract.test.ts --resolveJsonModule
node node_modules/vitest/vitest.mjs run packages/oot-content/city-transactions.test.ts packages/oot-core/city-contract.test.ts --reporter=verbose
node harness/m6/R13/b5fc7bc/transactions-01/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
