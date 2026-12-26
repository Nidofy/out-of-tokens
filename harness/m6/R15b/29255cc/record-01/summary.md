# R15b · 跨版本旧页的存档面板

目标 29255cc4ae13e2937734eb54b931609c9dd100de，父提交 ae46441727fe32270667b5c2bea44d5fc97551e1。

旧版 357 文件、新版 360 文件原始字节匹配，旧页 10 个指纹模块仅供在场页面使用。核心 182 项 6,338,101 B，延后 178 项 11,799,174 B。全检 924 项，隔离与重启等 4 项专测通过。临时配置的前两轮缓存跨调用读取为空，第三次预热并发使已发请求数断言不可靠。改为同一缓存句柄逐个校验 Response 原始字节并断言缺失全集，保留先前失败。随后定位和修复旧页 404。冻结后重跑 X04。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist
    node node_modules/vitest/vitest.mjs run apps/web/offline-vary.test.ts

独立复核另列。真人 P01、P02 按 D082 豁免。
