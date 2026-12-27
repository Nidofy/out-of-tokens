# M7 0.19.0 D4 R2 · 固定快照复核

2026-12-27 **M7 0.19.0 D4 R2 · 验包放行，静态战报需修正**。独立 T4 已关闭工具 P3。游戏 13b1e3d3 的一处减动效字幕裁切在实机复看时发现，追加修复。 打包工具 `8652a87f`，117 文件 1,072 测试通过，CORE 5,555,226 B，首次实际 9,166,144 B，全量 32,016,280 B。

固定打包工具 `8652a87f43bfda2317f6cd0529f2ba2da07051b4`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

## 复现

在含固定对象历史和依赖的独立本地副本中，检出上述 SHA，使用 Node 24.16.0、pnpm 11.25.0。每条命令检查退出码。

```powershell
$env:VITEST_MAX_WORKERS = '4'
pnpm check
git diff --check
node scripts/m7/vectors.mjs
node scripts/m7/legacy.mjs
node harness/m7/scenarios/metro/fixtures.mjs
```

在固定提交的干净本地副本中，先在新目录重建，再用两个独立浏览器运行。单独的验包器核对该固定提交对应的 Git 来源。

```powershell
node scripts/m7/package.mjs ../m7-test-verified release
node scripts/m7/verify-package.mjs ../m7-test-verified
node ../m7-test-verified/Out-of-Tokens-0.19.0-web/start.mjs --check
$env:M7_OUT='../m7-test-smoke-chrome'
node scripts/m7/package-smoke.mjs ../m7-test-verified
$env:M7_CHANNEL='msedge'
$env:M7_OUT='../m7-test-smoke-edge'
node scripts/m7/package-smoke.mjs ../m7-test-verified
```

[预检与复合负例](../m7/0190/preview.md) 保留两次重打的失败输出。T4 复审通过并关闭 f19b33e6 的 P3。工具从实际 ZIP 文件的解压流重算网页摘要、缓存键、分层字节和覆盖，用 Git rev-list、merge-base、diff 核对打包者。T4 只读审查固定快照和预检证据，未运行实测或读取正式发行物。

T0 还在临时副本把工具提交替换成 f19b33e6，重新生成 ZIP 与校验值。结果为 `WRONG_PACKAGER_SOURCE`，还原后全部通过。未在正式包上进行破坏性检验。

- 游戏 `13b1e3d36ad32942f3b5e6b2e48a056763cd36f5`，工具 `8652a87f43bfda2317f6cd0529f2ba2da07051b4`。两次生成 ZIP 与校验文件的二进制对比完全一致。此轮 ZIP 28,363,327 B，SHA-256 `505d699b498d452a072c349a69310ee97f9e4878f9bb7a421ab5c6648e319d95`，945 项共 33,488,551 B，Node 和 .NET 逐文件对读均无差异。只供回溯候选，最终请以修订版交付说明为准。
- [Chrome](../m7/0190/package/package-smoke.json) 8,746 次响应，[Edge](../m7/0190/package/package-edge.json) 8,779 次响应。各 19 组实机，各完成 15 档刷新、6 次中场揭榜、8 份交接账单与完整离线重启。0 控制台错误、0 CSP 告警。去除版本和请求数量后两份 JSON 逐项一致。

## T0 追加的可视范围核查

[英文造桥](../m7/0190/package/package-bridge-gale.jpg) 和 [英文绿茵](../m7/0190/package/package-soccer-press.jpg) 左上浮条将 Steady! 的开头裁去。[24 组尺寸实测](../m7/0190/package/panels.json) 使用 6 份包内中场例、两种语言和两种屏幕。第一格读取第 3.9 秒，滚动条偏移 −16.5%。20 组首个气泡越界，其中 10 组英文字形外接框超出 4.51 或 6.08 px。第二格锦囊与第三格结果在框内，未影响比分、扣费与保存。此项 P3 为 T0 在验包后发现，T4 工具复核未覆盖。复测脚本与修复在下一次产品提交。首次实验人为阻止 SW 引发 Playwright 提示，已在正常注册 SW 后重新测量。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
