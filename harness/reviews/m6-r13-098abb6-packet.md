# M6 R13 固定复核包

请独立复核本地提交 `098abb64ee842187ac3c6e7e7a74e402a238f453`。比较入口 `43c14ca`，领域开发基线 `b5fc7bc`。**本地验证已通过，城市总开关仍关闭。** 收到的 T4 结论仅覆盖 R12 的 `004d9b2`。正式复核与切换须另行记录。

## 逐步核查

| 顺序 | 固定目标 | 建议复核重点 |
|---|---|---|
| R12 审查修订 | [b5fc7bc](m6-r12-b5fc7bc-packet.md) | 机构键与数组隔离，部分承接分子边界，负号、千位与单轮 D 上限 |
| R13 第一步 | [5c2a8e3](m6-r13-5c2a8e3-packet.md) | 时钟、同行封存、单人证据、两窗保底与 A10-W1/W2。首公告不得引发结槽 |
| R13 第二步 | [443fd8f](m6-r13-443fd8f-packet.md) | 原版严格重演、v2 时钟净值和资产、原槽重读、空手动槽 CAS、预热与执行前验字节 |
| R13 第三步平台 | [c3a494e](m6-r13-c3a494e-packet.md) | A04、A09 公开接口与隔离，危机 40 WP、另列二期与重放前缀，有效报告和回执 |
| 第三步 Web | [5c3c7ba](m6-r13-5c3c7ba-packet.md) | 独立可回退。新旧手账、残留选择、点击时复核、键盘 4、中英文与重载 |
| 第三步 CLI | [098abb6](../m6/R13/5c3c7ba/cli-gate-03/summary.md) | 同一封存命令后的胜负分流、签约预付、原子拒绝与未变的存档 |

[任务卡](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)、[系统规范](../../docs/M6_SYSTEM_DESIGN.md)、[验收矩阵](../../docs/M6_ACCEPTANCE.md)、[决策记录 D072–D077](../../docs/DECISIONS.md)。正式运行仍用 `loadFullContent()` 的 office-2，Node 与 Web 候选分别通过 [Content/index](../../packages/oot-content/src/index.ts) 和 [Web/content](../../apps/web/src/content.ts) 的 `loadCityCandidate()` 提供。引擎维持 `0.17.0-dev.r10`。目标候选内容 `office-2-city-v1`，仅 public、tech-dd、standard 和一问。

## 固定提交复验

[完整命令与退出码](../m6/R13/098abb6/record-01/commands.log)及[全检](../m6/R13/098abb6/record-01/check.log)记录 77 个测试文件、735 项。另有[测试文件严格编译](../m6/R13/098abb6/record-01/types.log)、[回放](../m6/R13/098abb6/record-01/verify.log)、[启用点与 E02](../m6/R13/098abb6/record-01/activation.log)、[原版样本](../m6/R13/098abb6/record-01/vectors.log)、[离线 Chrome](../m6/R13/098abb6/record-01/offline.log)、[双语 Web](../m6/R13/098abb6/record-01/journal.log)。

从仓库根使用 Node 24 与 pnpm 11.25.0。依赖已安装，Git 对象库须保有两份旧源码。Chrome 脚本沿用 [Phase 2 临时环境](../phase2/vf5-local.mjs)，仅加载合成档。先在目标 `098abb6` 独立工作副本运行下列命令。每个子包中的历史清单只与该子包对应的检出比较。

```text
git diff --check 43c14ca 098abb6
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig apps/sim-cli/finale.test.ts apps/sim-cli/finale-replay.test.ts apps/sim-cli/persistence-migration.test.ts apps/sim-cli/city-experience.test.ts packages/oot-content/city-slice.test.ts packages/oot-content/city-transactions.test.ts packages/oot-content/city-vectors.test.ts packages/oot-core/city-contract.test.ts apps/web/city-displays.test.ts --resolveJsonModule --lib ES2022,DOM
node harness/m6/R13/5c3c7ba/cli-gate-03/verify.mjs
node harness/m6/R13/443fd8f/platform-03/activation.mjs
node tools/m6-legacy-export/generate.mjs
node harness/m6/R13/5c2a8e3/migration-02/offline.mjs
node harness/m6/R13/c3a494e/web-gate-03/journal.mjs
```

[体积对照脚本](../m6/R13/098abb6/record-01/budget.mjs)与[结果](../m6/R13/098abb6/record-01/budget-final.log)随复核记录提交，可在该记录副本运行 `node harness/m6/R13/098abb6/record-01/budget.mjs`。未改变发行目录。Web 核心和 DSH 复制以[实际构建清单](../m6/R13/5c3c7ba/cli-gate-03/manifest.json)为准。

| 口径 | 核心字节 | 超 6 MB 观察线 | 8 MiB 余量 | 旧版闭包计入核心 |
|---|---|---|---|---|
| 默认 office-2 | 6,088,010 | 88,010 | 2,300,598 | 0 |
| 内存构建，静态接入三份城市数据 | 6,103,774 | 103,774 | 2,284,834 | 0 |

两个旧版自足 Worker 共 933,056 B，全部进入 deferredAssets，计入缓存键。相对 R12，实际核心增 119,155 B。优先保留文字回退，继续隔离旧版与延后资源。正式启用时再测实际包。

## 本次证据的边界

- 浏览器验证采用隔离页面和临时空库。迁移探针使用真实构建的 SW 和 Worker，模拟旧缓存名、控制器变更和失败响应。手账探针用单独内存构建并屏蔽 SW。未做真实用户升级和 DSH 运行时验收。
- 登记的原版来源为 0.16.0、0.16.4 的完整 office-2 可重演档。缺失可核前史的 v1 起点只可查看，不将原摘要转为现金。R15 再核真正导入界面、旧自动档导出提示、会话切换与冷启动。R14 的完整 CLI 展示尚未启动。
- 本包不作独立审查、G1、长期经营或正式设备性能签收。T4 应着重核对未公开偏好、原档对账、迟到写入和两端所有旧竞标路径。
