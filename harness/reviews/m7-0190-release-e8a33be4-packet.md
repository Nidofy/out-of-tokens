# M7 0.19.0 D4 R3 · 固定快照复核

2026-12-27 **M7 0.19.0 D4 R3 · M7 本地交付完成**。[交付说明](../../docs/M7_0190_RELEASE.md) 已归档。游戏产品 `80cde556`，四个节点通过独立静态复核。两次出包逐字节相同，945 项零差异。Chrome 和 Edge 各 19 组实测均通过。真人理解度、盲认和长驻未测。 打包工具 `e8a33be4`，117 文件 1,072 测试通过，CORE 5,555,255 B，首次实际 9,166,173 B，全量 32,016,309 B。

固定打包工具 `e8a33be4787035b499cdb2519d01196c95f5537f`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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

## 交付目录与生成

游戏固定提交为 `80cde556e517b42be7b32193b9a152dc771582dc`，内容 m7-seasons。验包工具按独立提交核准，网页锁定详见 [release-target.json](../m7/0190/release-target.json)。[总说明](../../docs/M7_0190_RELEASE.md) 记录所有版本、指纹与启动方式。正式 ZIP 存于仓库同级 `artifacts/0.19.0`，SHA-256 为 `f22fc3561a61369bd83bb1e51262c840598fa6e71b841781ec060405af6d5590`，28,363,338 B。重新生成时使用全新目录，保留历史包与现有发行物。

```powershell
node scripts/m7/package.mjs ../m7-test-verified release
node scripts/m7/verify-package.mjs ../m7-test-verified
node ../m7-test-verified/Out-of-Tokens-0.19.0-web/start.mjs --check
& '../m7-test-verified/Out-of-Tokens-0.19.0-web/start.cmd' --check
Get-FileHash -LiteralPath '../m7-test-verified/Out-of-Tokens-0.19.0-web.zip' -Algorithm SHA256
$env:M7_OUT='../m7-test-smoke-chrome'
$env:M7_CHANNEL='chrome'
node scripts/m7/package-smoke.mjs ../m7-test-verified
node scripts/m7/panel-bounds.mjs ../m7-test-verified
$env:M7_CHANNEL='msedge'
$env:M7_OUT='../m7-test-smoke-edge'
node scripts/m7/package-smoke.mjs ../m7-test-verified
```

复现依赖有完整 Git 历史的本地检出，包括预产分支 ac9dac16。浏览器脚本使用本机 Playwright、Chrome 和 Edge 与临时配置，可用 M7_PLAYWRIGHT 指定已安装的 Playwright 模块。运行游戏只需随包文件和 Node.js。

## 实测与独立复核

- [验包数据](../m7/0190/delivery/verification.json)。两次独立生成的 ZIP 和校验文本相同。Node 及 .NET ZipFile 对比 945 项、33,488,580 B，差异均为零。清单含 944 个成员，另有清单自身。Windows 启动器和 Node 入口均通过。另把已校验的 ZIP 用 .NET 解压至含中文和空格的新临时路径，实得 945 份文件。分别从外层目录调用展开后的 start.cmd 与 start.mjs，两个 --check 均再次通过。产品目录只提供 767 个网页文件，静态资源总表为 765 份。完整离线后切断网络可重新进入。
- [Chrome](../m7/0190/delivery/package-smoke.json) 与 [Edge](../m7/0190/delivery/package-edge.json) 分别 8,756 和 8,762 次响应，均无失败、控制台错误或 CSP 告警。每个浏览器 19 组、8 种实际显示组合、15 个示例。导入和刷新后的状态摘要、每端 76 步交接任务的账本、六场中场的结果与前版相同。两端的 24 个战报标签外框与文字范围相同，最小气泡或标签边距 4.22 px。见 [侧风](../m7/0190/delivery/package-bridge-gale.jpg) 与 [绿茵](../m7/0190/delivery/package-soccer-press.jpg)。
- [游戏 T4](m7-0190-still-80cde556-packet.md) 只读复审 APPROVE。[工具 T4](m7-0190-verify-8652a87f-packet.md) 关闭首轮验包器 P3。此轮更新固定目标并将游戏复核过的边界测量接到验包流程。正式 ZIP、两个浏览器的实测与交付文档核对均由 T0 完成，未将其计为 T4 运行的测试。
- [预检](../m7/0190/preview-final.json) 对应 80cde556，六项负例拒绝后 945 项复核一致。[首版预检](../m7/0190/preview.md) 及 [前版战报失败数据](../m7/0190/package/panels.json) 保留。临时打包和浏览器目录已移除。自动审批未允许删除早期双杯 T4 导出 ZIP，保留 14,890,481 B。历史证据和 M6 产品未改动。
- [美术题面核对](../m7/0190/delivery/art-check.json) 覆盖五组、三轮。实测 1280 与 390 宽离线首题可见，未提交答卷。原制作者熟悉角色，独立玩家的识别率仍未知。未测 6–8 人主观理解、实体手机、可见窗口长驻和接近 8 MB 的超长导入。最坏预热仍守 4.5 MB，满员的第十二张大立绘按需读取。无玩法收缩，未推送或部署。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
