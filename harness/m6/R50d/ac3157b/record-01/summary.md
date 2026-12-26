# R50d · 普通经营与自然到章分叉

目标 ac3157b60ac17f925b9103ac2d39894e3d0c25b1，父提交 9bfda2c4d1df316a7efc9202f817e519e2ab7bc7。

911 项通过。开发种子 41 的现金前缀在第 90、153、178 槽自然到达 2/3/4 章，逐命令重放与分支哈希相同。封存队列未动。另测已破产、首条非法和同槽步数耗尽。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-episode.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
