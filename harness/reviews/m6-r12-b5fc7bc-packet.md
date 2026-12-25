# R12 复核修订 · 固定复核包

目标 `b5fc7bc63dd8515842765af181067d4f24add849`。原审查对象 004d9b2 通过。修订版核机构断开引用、越界分子、负号与金额样例。规则、文本和生产不变。

[本地证据](../m6/R12/43c14ca/followup-01/summary.md)和[命令明细](../m6/R12/43c14ca/followup-01/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check b5fc7bc63dd8515842765af181067d4f24add849^ b5fc7bc63dd8515842765af181067d4f24add849
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig packages/oot-content/city-slice.test.ts packages/oot-content/city-vectors.test.ts apps/web/city-displays.test.ts --resolveJsonModule
node node_modules/vitest/vitest.mjs run packages/oot-content/city-slice.test.ts packages/oot-content/city-vectors.test.ts apps/web/city-displays.test.ts --reporter=verbose
node harness/m6/R12/43c14ca/followup-01/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
