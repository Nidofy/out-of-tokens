# 0.17.0 · 本地 Web 交付包

构建 56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12，冻结记录 2c1af1a548e85861dd5286be166af8ed6850472b。交付目录 ../artifacts/0.17.0/，ZIP 文件 Out-of-Tokens-0.17.0-web.zip。该包面向本机，不含 DSH。

## 解压核验

ZIP 共 15,769,518 字节，解压 532 份文件，共 18,266,120 字节。SHA-256 为 188a24f6b069cd30e8f0b71a2b354276bd47e15ebf06f92471ec6a81066d6d2e。见[校验清单](../m6/R51/56eec4a/delivery-01/SHA256SUMS.txt)、[打包日志](../m6/R51/56eec4a/delivery-01/package-0.17.0.txt)与[包内清单](../m6/R51/56eec4a/delivery-01/package.json.txt)。Windows start.cmd --check 通过，内容 office-2-city-v5.1。另验证了 start.mjs --check，核对 366 份 Web 文件。

## 从 ZIP 运行

桌面离线、Chrome 和 WebKit 触控模拟三条路线使用解压副本。加载的状态摘要、机构列表及签约交付结果相同。分别保留[桌面](../m6/R51/56eec4a/delivery-01/desktop/summary.json)、[Chrome](../m6/R51/56eec4a/delivery-01/chrome/summary.json)、[WebKit](../m6/R51/56eec4a/delivery-01/webkit/summary.json)。每个目录的 manifest.json 记录七张截图及摘要的原始 SHA-256，evidence.json.gz 包含完整字节。测试均为隔离环境，无真人参与。

|示例|导入时命令数|实际验证|
|---|---:|---|
|chapter-2.json|279|普通经营推进至第 2 章，载入与开城|
|chapter-4.json|698|12 位伙伴，6 家客户和 4 家同行，多期项目|
|first-tender.json|0|合成练习，第 20 条命令签约，第 32 条交付|

## 复核

冻结打包需保留原始候选及匹配构建。输出目录必须为空且未创建，复现请使用新路径。不得覆盖上面的交付目录。

    node scripts/city/package.mjs ../artifacts/verify-0.17.0 frozen
    Expand-Archive -LiteralPath ../artifacts/verify-0.17.0/Out-of-Tokens-0.17.0-web.zip -DestinationPath ../artifacts/verify-0.17.0/verified
    node harness/m6/qualification/web-archive.mjs ../artifacts/verify-0.17.0/verified/Out-of-Tokens-0.17.0-web ../artifacts/check-repro-desktop
    node harness/m6/qualification/web-archive.mjs ../artifacts/verify-0.17.0/verified/Out-of-Tokens-0.17.0-web ../artifacts/check-repro-touch-chrome touch-chrome
    node harness/m6/qualification/web-archive.mjs ../artifacts/verify-0.17.0/verified/Out-of-Tokens-0.17.0-web ../artifacts/check-repro-touch-webkit touch-webkit

解压包内的 README.txt、examples/first-tender.txt 分别列有启动、保护旧进度和练习步骤。导入会更新自动档。换用独立的浏览器配置或先导出备份。触控模拟不计为手机。
