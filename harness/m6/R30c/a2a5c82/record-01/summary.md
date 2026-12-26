# R30c · 分窗与分期

目标 a2a5c8288567e3a783ed7301962edfbbc16f3420，父提交 c46388e1ad9da239566cd4ab33a9f80309a2a7c5。

846 项通过。实际三期收款总计 3187.20 元，第二期返工基数 20 WP，履约加信任一次。另验两期违约与 4/20 单期分包。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run packages/oot-core/city-windows.test.ts packages/oot-content/city-phases.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
