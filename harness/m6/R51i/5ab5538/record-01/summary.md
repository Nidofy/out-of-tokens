# R51i · 离线交付与练习提示

目标 5ab553898c0e1c88d215102bd1db246bc5f5b961，父提交 c36b18a6f6e0a5cde00f7fa98c798d5298b37613。

Chrome 159 使用 Windows 解压副本测试 527 文件，签约哈希 6a3ceb5a，交付 97ce9c25。第 38 天槽 149 查看回信和信任 +8。含独立玩家提示文件，未放入离线核心清单。全检 936 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node scripts/city/package.mjs ../artifacts/m6-017-ship-test-3 preview
    Expand-Archive -LiteralPath ../artifacts/m6-017-ship-test-3/Out-of-Tokens-0.17.0-web-preview.zip -DestinationPath ../artifacts/m6-017-ship-test-3/verified
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-ship-test-3/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/m6-017-ship-smoke-pack-3

独立复核另列。真人 P01、P02 按 D082 豁免。
