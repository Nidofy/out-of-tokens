# R50m · 候选封板和单线程计时入口

目标 40fec8d1fc79c353f6f32837d3108d3b5d95ae75，父提交 2f3e0265f923162fda0e349f87fe32fdb3cb3ec8。

本机开发 41 检查预跑单元能与原矩阵逐字段一致，拒绝错误策略、摘要及冻结内容变化。自动写入只限临时目录，不产生正式凭据。全检 927 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-freeze.test.ts apps/sim-cli/city-batch.test.ts apps/sim-cli/city-seeds.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
