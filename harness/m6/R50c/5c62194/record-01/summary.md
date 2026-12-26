# R50c · 统一公开决策视图

目标 5c62194eb8290892f89822082e1b2e89ce4e4948，父提交 dd6b4a18575f54152e3f846be6cfbf2424dc1bd3。

909 项通过。五类开发档与交互视图的区别仅为排除已结普通卡和标示模拟谱系。测试文件严格类型校验通过，训练及正式未启封。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-observation.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
