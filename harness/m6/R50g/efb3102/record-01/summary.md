# R50g · 108 组配对和多重校正

目标 efb310214d5a0229afe61ff53cb98cc50e1bb515，父提交 4fe8603eda1edfcaea73c74b19993e8b4f1a645c。

918 项通过。专项验证小样本可手算的双尾计数、空样本、逆序输入、重复拒绝、步降首失即停。1,000 个构造值的单比较完整设置约 0.55 秒，未使用队列。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-statistics.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
