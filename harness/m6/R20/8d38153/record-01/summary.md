# R20 · 入口与重放

目标 8d38153f85012e957a738e3a511cbeb2396709df，父提交 314fc56ec40df70323f0e2412d8c683c1c12ecaa。

31、18、19、42 步四路合计 110 步，Node 与 Chrome 159 一致。全检 801 项。市场原始记录见 R20b。G2 待 R21 与独审。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/browser.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
