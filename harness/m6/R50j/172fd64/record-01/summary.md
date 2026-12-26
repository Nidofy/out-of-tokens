# R50j · 小样机模板与配对完整性修订

目标 172fd642ef80b5d9885712abb3c12c52f58e3d17，父提交 f473d35df699f4f64e618a22f9a50508730b9a32。

922 项通过。开发 41 原错失的 infra-index 能以 4 WP 正常参标，追加 8 项专项覆盖预览和库存、前缀、槽位、已消耗步数、分数缺失、理由漂移及资金篡改。未取消任何反例。独立复验另记。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-panel.test.ts apps/sim-cli/city-market-policy.test.ts apps/sim-cli/city-batch.test.ts apps/sim-cli/city-accounts.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
