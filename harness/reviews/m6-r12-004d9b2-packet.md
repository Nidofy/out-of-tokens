# M6 R12 固定复核包

目标 `004d9b23d03fba4eb56eeb2ddeaa392f234d3fe7`。入口 [R11 修订 a3f3ae6](m6-r11-a3f3ae6-packet.md)。R12 只制作切片数据、独立内容校验与 Web 展示样例，未开生产功能。T0 本地复验，未代替 T4。

- [任务卡](../../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)、[D071](../../docs/DECISIONS.md)与[证据索引](../m6/R12/a3f3ae6/content-01/summary.md)
- [规则及机构](../../content/campaign/city-v1.json)、[专用模板](../../content/campaign/commissions-city-v1.json)、[37 组双语文本](../../content/campaign/city-i18n-v1.json)
- [坏输入](../../packages/oot-content/city-slice.test.ts)、[E02 算例](../../packages/oot-content/city-vectors.test.ts)、[双语对照](../m6/R12/a3f3ae6/content-01/cards-final.md)、[展示测试](../../apps/web/city-displays.test.ts)
- [三端输入及 SHA-256](../m6/R12/a3f3ae6/content-01/inventory-final.json)、[活动清单](../m6/R12/a3f3ae6/content-01/manifest-5.json)、[包体](../m6/R12/a3f3ae6/content-01/budget.json)
- [固定提交全检](../m6/R12/004d9b2/record-01/check.log)、[命令](../m6/R12/004d9b2/record-01/commands.log)、[复算](../m6/R12/004d9b2/record-01/verify.log)

## 复现

使用已安装工作区依赖的目标副本，从仓库根运行。Node 24.16.0，pnpm 11.25.0。证据按 UTF-8 读取，换行规范到 LF。

```text
git diff --check a3f3ae6 004d9b2
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig packages/oot-content/city-slice.test.ts packages/oot-content/city-vectors.test.ts apps/web/city-displays.test.ts --resolveJsonModule
node node_modules/vitest/vitest.mjs run packages/oot-content/city-slice.test.ts packages/oot-content/city-vectors.test.ts apps/web/city-displays.test.ts --reporter=verbose
node harness/m6/R12/a3f3ae6/content-01/verify.mjs
```

## 目标判定

51 项定向和 74 个文件的 699 项全检通过。脚本核对 9 个内容、加载器和样例文件，重做 3 段基线、44 行平衡示例、75 个执行对照和 1,033 个旧状态，逐项对照 Node、Web 内容模块与 DSH 内容文件。独立输入 city-v1 规则与文字分开计算。活动状态仍为 0.17.0-dev.r10、office-2。离线生产资源无新增字节，核心离线清单距 6 MB 观察线尚余 31,145 B。

下一卡 R13 需复核实际抽样、证明和可签性、两期保底与正式激活、迁移和前缀回放，按任务卡分段接入。R12 的 wrapper、collective、收窄报价和 10/40 救火均为独立对照。尚未交付真实交易界面、迁移或 G1，不把本地检查记作独立审查或试玩。
