# R30 · 升级规则与跨端重建

目标 85e7a12365c2d3640297d030761ffbb425a206f0，父提交 3152aa1eef93a4266ef6f92f6ea4973aad27e579。

848 项通过。Chrome 159 和 Node 重建 32、19、20、43 步，计 114 步，v4 指纹 05e0f910380903ebe0bc66f634fc8149ac2fedf059d83da4bace9ff79caa9d95。R20-F01 合成反例在两端明确拒绝。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/scenarios/metro/fixtures.mjs
    node harness/m6/scenarios/browser.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
