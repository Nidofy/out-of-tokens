# R50k · 分列首单与城市终交

目标 de9b51091df3430f41fc9a9ad16452baa358b848，父提交 1c6afe5bfc62db9c8114595b7491f218fbfcc405。

923 项通过。5 项专项含全合同终交、跨批库存、滚动窗口、缺失样本和 CSV。保留原独审的 43 条口径差异用于复验，未更改决策、种子与产品规则。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-accounts.test.ts apps/sim-cli/city-batch.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
