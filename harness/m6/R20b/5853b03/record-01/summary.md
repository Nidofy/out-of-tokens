# R20b · 市场、来单和履约

目标 5853b030cf2ea6b2c141405ffaf6753652eccdc4，父提交 34e44130f750288043cb57089641e4975240f095。

从 126、139、140 槽运行各 112 槽，核对预告、负载与投标封存。4/40、10/40、10/80 合同违约净扣 99.60、267.68、133.84。13 项市场用例和 801 项全检通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/market.mjs
    pnpm exec vitest run packages/oot-content/city-market.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
