# M6 R00 · 固定通过基线

目标 `b43179dac0bfc1e19d14231c4815e04d916065d4`，父提交 `2f2c5a2ee202688f6c113eefde8bfdeeedeed3b6`。[原规划](m6-r2-d4c49e9-packet.md)、[Phase 2](phase2-close-572bb80-packet.md)、[版本与双内容指纹](../../docs/M6_BASELINE.md)。GDD §2、3、5、6–11、14、16、18，D057–D061。变化限 M6_BASELINE、M6_ROADMAP、STATUS、build-log 与本卡证据。产品 `3f9dd438aef11a2e8460ff457692a301e8172c32` 不变，签收 `572bb80db6e57b6904eaee4c59d71a627ad6adec`。

**T0 R00 PASS**　[验收逐行结果](../../harness/m6/R00/3f9dd43/20261215-24ab/summary.md)及[指纹](../../harness/m6/R00/3f9dd43/20261215-24ab/manifest.json)。A01 首段 4 项差异有旧输出、红测与 D058–060 三段增量解释。完整游戏回归与旧经济切片分列。M05-03、适用 Web VF5 与双侧 ≥600 秒均有本轮证据。生产边界复算见 [模块图](../../harness/m6/R00/3f9dd43/20261215-24ab/final/modules.json)。[提交复核](../../harness/m6/R00/b43179d/record-24ab/verify/commands.log)及[52 文件、9 原件、8 引用](../../harness/m6/R00/b43179d/record-24ab/refs/result.json)均通过。初次摘要核对的临时目录名取值过早，四件移到 initial-path 保留，随后按正式相对路径复核，结论相同。贷款与单人定位 P2、触控、系统字号、跨环境完整动态、真实 DSH、整体 Visual Freeze 各自保留。R01 和 G0 须另判。

在目标 SHA 的**完整独立归档**根目录运行。先按锁文件离线安装。基线外部七份材料按单独指纹核对。按 [审查协议](../../docs/REVIEW_PROTOCOL.md)报告，禁止重启正式模拟和性能批次。

```powershell
pnpm check
node harness/phase2/verify-planning.mjs
pnpm exec tsx harness/phase2/manifest.mjs
Get-Content -LiteralPath 'harness/m6/R00/3f9dd43/20261215-24ab/modules-1-input.txt' -Raw -Encoding utf8 | node --input-type=module
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json
node harness/phase2/m07-audit.mjs harness/m07/phase2-7001-8000 harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/summary.json
node harness/phase2/vf5-read.mjs harness/m07/vf5-ed296d3d8df470052d52
```

源库对照 `git diff --exit-code 3f9dd43 b43179d -- apps packages content art scripts package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json eslint.config.js`。Git 不携带本机源码 CRLF，生产清单和轨迹用 JSON 内容核对，原始字节差异说明见 Phase 2 包。本次仅为准备。不得以本包签发 R10。
