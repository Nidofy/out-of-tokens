# M6 R11 固定复核包

固定实现 `d16a244d55ca1903bcfa537da8ccecf7603872e9`。从 [R10 修订 47c444d](m6-r10-47c444d-packet.md) 到[纯提取 b95eed3](m6-r11-b95eed3-packet.md)，再接入占用、同池排程、参考产能与建议。T0 本地通过。独立复核来件只覆盖 D065 与 R10 原目标，R11 待独立审查。

- [任务范围和交接](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)与[判定](../../docs/DECISIONS.md)
- [首测、修订和验收矩阵](../m6/R11/b95eed3/owners-03/summary.md)、[最终定向明细](../m6/R11/b95eed3/owners-03/matrix.log)与[最低容量测试](../../packages/oot-core/city-scheduler.test.ts)
- [固定提交复验](../m6/R11/d16a244/record-01/summary.md)、[构建清单](../m6/R11/b95eed3/owners-03/manifest.json)、[包体变化](../m6/R11/b95eed3/owners-03/budget.json)
- [资源与双流](../../packages/oot-core/src/city/scheduler.ts)、[人员](../../packages/oot-core/src/city/availability.ts)、[工位](../../packages/oot-core/src/office.ts)、[恢复与建议测试](../../packages/oot-platform/city-attendance.test.ts)

## 可复算输入

在固定目标仓库根目录，Node 24.16.0、pnpm 11.25.0，依赖已按锁文件安装。兼容 PowerShell 7 与 Windows PowerShell 5.1，由 Node 直接读取 UTF-8 文件。各次复核另存结果，勿覆盖原证据。

```powershell
git rev-parse HEAD
git diff --check 47c444d d16a244
pnpm.cmd check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig packages/oot-core/city-scheduler.test.ts packages/oot-core/city-owners.test.ts packages/oot-platform/city-attendance.test.ts
node node_modules/vitest/vitest.mjs run packages/oot-core/city-owners.test.ts packages/oot-core/city-scheduler.test.ts packages/oot-platform/city-attendance.test.ts --reporter=verbose
node harness/m6/R11/b95eed3/owners-03/verify.mjs
```

[核验程序](../m6/R11/b95eed3/owners-03/verify.mjs)从当前构建重跑自然轨迹、75 组原执行和完整 manifest，核对三端清单、分类求和、版本、产品路径、卡号与链接。最低容量四种组合的输入与流水在定向日志开头。单独复算可按[命令表](../m6/R11/b95eed3/owners-03/commands.log)操作。

## 建议独立复核的边界

1. 对照整条旧轨迹、支持位预算和成员排序。区分正式单旧算法与样机的十进制末端半入，复核参考池不二次计费、同槽收尾不挤占后续工作。
2. 检验同槽答辩复用、提前结束、跨槽重验、外派与团队双向排他、夜间例外和座位撤销。测试用结构化副本演练待决事件，真实城市档案须等 R13 开关。
3. 复核角色用量、停工、晚到窗口和恢复投影。旧局不创建 city。R12 内容、R13 真正的外派报告与签约、前端消费、v2 迁移、真机与离线抽测均未启动。未触碰正式经营或性能样本。
4. 核心 5,966,747 B，6 MB 观察余量 33,253 B。后卡按同一分类复算四个入口，优先检查存档编码 Worker 的重复依赖。
