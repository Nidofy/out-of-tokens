# R13 第二步存档与两版独立验证 · 固定复核包

目标 `443fd8f006caebd2a857fa66894b8df6c7fdc50f`。核对无前史摘要只供预览，时间、资产、章节、新板与原版账务校验，同事务源和空手动槽 CAS。离线脚本需本机 Chrome 和 Phase 2 Playwright，以临时配置执行。

[本地证据](../m6/R13/5c2a8e3/migration-02/summary.md)和[命令明细](../m6/R13/5c2a8e3/migration-02/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check 443fd8f006caebd2a857fa66894b8df6c7fdc50f^ 443fd8f006caebd2a857fa66894b8df6c7fdc50f
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/persistence-migration.test.ts --resolveJsonModule --lib ES2022,DOM
node node_modules/vitest/vitest.mjs run apps/sim-cli/persistence-migration.test.ts apps/web/package-verification.test.ts --reporter=verbose
node tools/m6-legacy-export/generate.mjs
node harness/m6/R13/5c2a8e3/migration-02/offline.mjs
node harness/m6/R13/5c2a8e3/migration-02/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
