# R20fix · 五个复核反例

目标 91ab3f4eeaad469f98561f89c5224dfdf649a754，父提交 cd1dc4cd1a1d451fe75d88141bc25a7b4753ffc6。

805 项全检、三组 112 槽和四路 110 步回放通过。原 8d38153 HOLD 保留，G2 待 R21 独立复核。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/market.mjs
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/browser.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
