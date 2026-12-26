# R51h · 独立 Web 交付包与解压回归

目标 9d45b2cc014f14d26095e6c6d4900f916d4f7005，父提交 2691b23a2fd8999b1b3b2d4dc23edf109f738c87。

Windows 解压 526 文件，校验 362 个 Web 文件。两档初始命令数为 279 和 0，完全离线签约到第 20 条后复载相符。预检重复构建字节一致，损坏文件、路径越界和已占目录均拒绝。预检摘要只对应封板前测试。全检 931 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/archive-check.mjs ../artifacts/m6-017-archive-1
    node scripts/city/package.mjs ../artifacts/m6-017-ship-test-2 preview
    Expand-Archive -LiteralPath ../artifacts/m6-017-ship-test-2/Out-of-Tokens-0.17.0-web-preview.zip -DestinationPath ../artifacts/m6-017-ship-test-2/verified
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-ship-test-2/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/m6-017-ship-smoke-pack-2

独立复核另列。真人 P01、P02 按 D082 豁免。
