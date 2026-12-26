# R51t · 两端模拟触摸完成练习单、重载和横竖屏切换

目标 d34f4b24f01efc6b71048d56a462985c93ee0ef7，父提交 3dcc75e325730a592d054d213723bf8cb4b02796。

使用父提交 3dcc75e 的预检包。桌面断网和两组触摸模拟的练习单均在第 20 条签约、第 32 条履约，状态哈希一致。每端两档各 4 与 48 次可信触摸，横竖屏均无水平溢出。Windows WebKit 的 maxTouchPoints 返回 0，实际逐次核对 pointerType。空白页的 60 次磁盘路径选择出现 30 次 NotFoundError，相同文件字节注入 60 次均成功。保留失败记录和独立复现。全检 949 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node scripts/city/package.mjs ../artifacts/m6-017-r51t-preview preview
    Expand-Archive -LiteralPath ../artifacts/m6-017-r51t-preview/Out-of-Tokens-0.17.0-web-preview.zip -DestinationPath ../artifacts/m6-017-r51t-preview/verified
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-r51t-preview/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/check-r51t-desktop
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-r51t-preview/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/check-r51t-touch-chrome touch-chrome
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-r51t-preview/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/check-r51t-touch-webkit touch-webkit
    node harness/m6/R51t/d34f4b2/record-01/file-probe.mjs ../artifacts/m6-017-r51t-preview/verified/Out-of-Tokens-0.17.0-web-preview/examples/chapter-2.json

独立复核另列。真人 P01、P02 按 D082 豁免。
