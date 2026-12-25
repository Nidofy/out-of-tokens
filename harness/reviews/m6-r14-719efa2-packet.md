# R14 完整战役命令行 · 固定复核包

目标 `719efa2396cb2e32204ae49c70527338dd8c91f1`。依赖 [R13 修订 b0fa06b](m6-r13-b0fa06b-packet.md)，基线 eb1a0a4。已验证显式 full、严格版本、合法命令、旧版 CLI 透传前缀、两注册来源与八个检查点。A01/A03/A05/A08/A10/A11 的命令行结果与 [输入说明](../m6/scenarios/README.md)同读。检查 `apps/sim-cli/src/city.ts`、console、main、replay、CLI 测试、根脚本与场景。回放成功需打印 REPLAY_OK 及相同摘要。Chrome 脚本依赖本机 Chrome 和项目的临时浏览器测试环境。Web 产品入口仍使用 office-2，R15 未开始。X04 继续跟踪。

[本地证据](../m6/R14/eb1a0a4/cli-01/summary.md)和[命令明细](../m6/R14/eb1a0a4/cli-01/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check 719efa2396cb2e32204ae49c70527338dd8c91f1^ 719efa2396cb2e32204ae49c70527338dd8c91f1
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/finale.test.ts apps/sim-cli/finale-replay.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts packages/oot-content/city-slice.test.ts packages/oot-content/city-transactions.test.ts packages/oot-content/city-vectors.test.ts packages/oot-core/city-contract.test.ts apps/web/city-displays.test.ts --resolveJsonModule --lib ES2022,DOM packages/oot-platform/city-attendance.test.ts apps/sim-cli/city-cli.test.ts apps/sim-cli/cli.test.ts
node node_modules/vitest/vitest.mjs run apps/sim-cli/city-cli.test.ts apps/sim-cli/cli.test.ts apps/sim-cli/city-experience.test.ts apps/sim-cli/persistence-migration.test.ts packages/oot-content/city-transactions.test.ts packages/oot-core/city-contract.test.ts
node harness/m6/scenarios/browser.mjs
pnpm sim:city --help
pnpm sim:city replay --profile full --file harness/m6/scenarios/success.json
pnpm sim:city replay --profile full --file harness/m6/scenarios/failure.json
pnpm sim:city replay --profile full --file harness/m6/scenarios/decline.json
pnpm sim:city replay --profile full --file harness/m6/scenarios/breach.json
Get-Content -LiteralPath harness/m6/scenarios/success.txt | pnpm sim:city play --profile full --file harness/m6/scenarios/start.json
node harness/m6/R14/eb1a0a4/cli-01/links.mjs
node harness/m6/R14/eb1a0a4/cli-01/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
