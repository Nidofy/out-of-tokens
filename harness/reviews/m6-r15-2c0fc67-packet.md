# R15 独立 Web 城市闭环与旧档保护 · 固定复核包

目标 `2c0fc67f590c3b1635e8c5063a5f1d66744504ec`。基线 `4d521b0192243f8cba197838907127370b4e824b`。沿用引擎 0.17.0-dev.r10。独立 Web 接入 office-2-city-v2，保留原库名，宿主与实验室沿用原目录。R14 三项 P3 的[前置检查点](m6-r14-01fef42-packet.md)已提交。没有变更领域规则、旧基线或美术。

## 建议复核顺序

1. 用合成档从第 2 章按 M 或进入委托列表，查名册与两客户两同行。对照浏览器实际保存和 CLI 的 31、18、19 条路线，以及 546 条自然路线。检查二级界面首次失败重试、书面维持、过期报告、双击签约、派遣顺序、交付和工作台入口。旧版对手页签在外层与后备面板都不能发命令。
2. 用临时配置分别放入 0.16.0 与 0.16.4 原件。复核同修订换文、目标已占、五份备份移位、另一个标签页升级、取消、满槽导出。原件在轮换链时验证默认导出焦点、双重确认和后续六次跨日。以文件或手动档为来源且另有受保护的旧自动档时，新进度手存可用，自动写入继续暂停。
3. 核心 6,177,191 B，比 R14 多 86,748 B，距 8 MiB 余 2,211,417 B。两版旧验证闭包合计 933,056 B 全在 deferred。重点复核模块重复、离线签约、验证件错误缓存后的显式重取。维持 6 MB 观察项。
4. [桌面和模拟移动记录](../m6/R15/4d521b0/web-01/matrix.log)测 108 格。4/12 人仅对组件布局取证，保底直签独立用 E06 夹具。渐变与混色、真机、系统大字、语音读屏、正式性能、真人复玩及 DSH 实机均不在已通过结论内。R16 和 G1 尚未启动。

浏览器检查沿用仓库的 vf5-local 启动器，使用本机 Chrome、Playwright，独立临时配置与回环地址。可以按现有规则设置 PHASE2_PLAYWRIGHT。建议使用 PowerShell 7 依序执行。

[本地证据](../m6/R15/4d521b0/web-01/summary.md)和[命令明细](../m6/R15/4d521b0/web-01/commands.log)。固定目标检出后从仓库根使用 Node 24 与工作区锁定依赖复验。

```text
git diff --check 2c0fc67f590c3b1635e8c5063a5f1d66744504ec^ 2c0fc67f590c3b1635e8c5063a5f1d66744504ec
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/finale.test.ts apps/sim-cli/finale-replay.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts packages/oot-content/city-slice.test.ts packages/oot-content/city-transactions.test.ts packages/oot-content/city-vectors.test.ts packages/oot-core/city-contract.test.ts apps/web/city-displays.test.ts --resolveJsonModule --lib ES2022,DOM packages/oot-platform/city-attendance.test.ts apps/sim-cli/city-cli.test.ts apps/sim-cli/cli.test.ts
pnpm --dir apps/web exec tsc --noEmit --pretty false --target ES2022 --module ESNext --moduleResolution Bundler --resolveJsonModule --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types 'node,vite/client' --jsx react-jsx --jsxImportSource preact --verbatimModuleSyntax --ignoreConfig --lib 'ES2022,DOM,DOM.Iterable' city-web.test.ts
node node_modules/vitest/vitest.mjs run apps/web/city-web.test.ts apps/sim-cli/experience-ui.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts apps/web/package-verification.test.ts apps/web/offline-vary.test.ts packages/oot-content/city-transactions.test.ts
node harness/m6/R15/4d521b0/web-01/browser.mjs
node harness/m6/R15/4d521b0/web-01/layout.mjs
node harness/m6/R15/4d521b0/web-01/sizes.mjs
node harness/m6/R15/4d521b0/web-01/journal.mjs
node harness/m6/R15/4d521b0/web-01/migration.mjs
node harness/m6/R15/4d521b0/web-01/upgrade.mjs
node harness/m6/R13/5c2a8e3/migration-02/offline.mjs
node harness/m6/R15/4d521b0/web-01/development.mjs
node harness/m6/R15/4d521b0/web-01/graph.mjs
node harness/m6/R15/4d521b0/web-01/links.mjs
node harness/m6/R15/4d521b0/web-01/verify.mjs
```

本轮不作 G1、外部审查或真实设备结论。
