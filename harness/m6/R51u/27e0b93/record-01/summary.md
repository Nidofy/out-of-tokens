# R51u · 加入第 4 章完整城市示例档

目标 27e0b93278320964f34c3c7daefdefabc075e7c8，父提交 ac1bb8044556caeab3f3d935a287c6846840b6fd。

全检 949 项。工作树预检之后用固定目标重新打包。解压后三个示例在桌面断网和两组触摸模拟中读档、重载和交互结果相同。第四章 698 条命令与十个机构均可核，调查和制作按钮可用。固定提交的 532 文件预检包连续生成逐字节相同，改写文件、越界条目与已用目录被拒绝。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node scripts/city/package.mjs ../artifacts/m6-017-r51u-preview preview
    Expand-Archive -LiteralPath ../artifacts/m6-017-r51u-preview/Out-of-Tokens-0.17.0-web-preview.zip -DestinationPath ../artifacts/m6-017-r51u-preview/verified
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-r51u-preview/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/check-r51u-desktop
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-r51u-preview/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/check-r51u-touch-chrome touch-chrome
    node harness/m6/qualification/web-archive.mjs ../artifacts/m6-017-r51u-preview/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/check-r51u-touch-webkit touch-webkit
    node harness/m6/qualification/archive-check.mjs ../artifacts/check-archive

独立复核另列。真人 P01、P02 按 D082 豁免。
