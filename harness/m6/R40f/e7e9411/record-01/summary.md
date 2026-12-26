# R40f · 三路过章、保底与继承

目标 e7e941153d5b3093f7919330311ad3ec30c8fc5b，父提交 2a917d65697cd70c818a516917ce0d1c6614395c。

899 项通过。规则 ba54ea9018910556009273251ea2dbc6ac23599fdef68be67386d7c6a3376e7c，两端 114 步一致。9 项受控对照含实际两期普通单 149 槽达标、保底两期 169 达标、v2 继承后 +27/+28/+32/+55/+56 恢复、过期与在手保护。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/sim-cli/city-routes.test.ts
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/browser.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
