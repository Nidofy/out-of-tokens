# M6 R11 审查修订 · 固定本地检查点

目标 `a3f3ae62d58dc5543c49a89203cff5837e9d8dcd`，起点 12fddfe。原目标 d16a244 的[独立审查摘要](m6-r11-d16a244-t4.md)与本次[本地修订实测](../m6/R11/12fddfe/followup-01/summary.md)分开。原审查无 P0/P1，未对本次修订给出独立结论。

复验在目标检出副本的仓库根目录执行。需要已安装的工作区依赖。布局检查另需 vf5-local 使用的本机 Playwright 和 Chrome。

```text
git diff --check 12fddfe a3f3ae62d58dc5543c49a89203cff5837e9d8dcd
pnpm check
node node_modules/vitest/vitest.mjs run packages/oot-core/city-owners.test.ts packages/oot-core/city-scheduler.test.ts packages/oot-platform/city-attendance.test.ts apps/web/city-review.test.ts --reporter=verbose
pnpm exec tsx harness/phase2/manifest.mjs
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/traces.json
node harness/m6/R11/47c444d/extract-01/compare.mjs
node harness/m6/R11/12fddfe/followup-01/ui.mjs
```

判据为 648 项全检、43 项定向、四组界面通过。清单与 [manifest.json](../m6/R11/12fddfe/followup-01/manifest.json) 比较，回放对照 [R10 原序列](../m6/R10/df87a9f/traces.json)，75 行逐行对照 [R11 提取前结果](../m6/R11/47c444d/extract-01/before.log)，UTF-8 读取并规范 LF。无旧行为差异，活动战役仍为 office-2。

Web 与样机衔接由公开事实和临时输入验证。真实城市场景待 R13、R15。6 MB 观察线余 31,145 B。编码 Worker 的 throughCommand 路径需重演命令前缀，拆分前必须对照前缀、边界与完整检查点的规范字节。未动缓存与实际存档。
