# R30fix · 自选本地、证据与上限

目标 7afac76e24eb27433a3f0e3b4fd81b708722a043，父提交 dc009d39031cad15092367e2e1a0056a2a9f1797。

全检 850 项通过。office-2-city-v4.1 启用。初派、工作后换队、下一期均不能改用云端。Chrome 159 与 Node 114 步、三问和布局通过。原版反例、两期预算与现金记录见 R30/85e7a12/t4-01。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/browser.mjs
    node harness/m6/scenarios/metro/negotiation.mjs
    node harness/m6/scenarios/metro/layout.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
