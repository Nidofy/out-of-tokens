# M7 0.19.0 D4 R1 · 固定快照复核

2026-12-27 **M7 0.19.0 D4 R1 · 发行预检通过**。游戏 13b1e3d3 保持不变。T4 复核同意出包，先补齐 1 项 P3 验包器建议。 打包工具 `f19b33e6`，117 文件 1,072 测试通过，CORE 5,555,226 B，首次实际 9,166,144 B，全量 32,016,280 B。

固定打包工具 `f19b33e66641d8130153a7a7b3725759b124a6c5`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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

在仓库根目录执行，预检目录应不存在。

```powershell
node scripts/m7/package.mjs ../m7-test-web-release preview
node scripts/m7/verify-package.mjs ../m7-test-web-release
node scripts/m7/preview-check.mjs
$env:M7_OUT='../m7-test-release-smoke'
node scripts/m7/package-smoke.mjs ../m7-test-web-release
```

[预检](../m7/0190/preview.md) 与 [19 组浏览器记录](../m7/0190/preview-smoke.json)。Node 与 .NET 两路对读 945 项，15 份示例，书店及抢救 8 路对照，六场中场读档。四个负例皆已拦截。另在独立的临时目录试打发行模式，ZIP 28,363,326 B、SHA-256 `58e9f822c551939c80a6d2192c7fcc7b34419e02fd1a342707a2db76ac2c0990`。未写入正式发行目录，临时产物已清理。

T4 只读复核 f19b33e6 的脚本、发行目标及预检证据，未运行测试或查看发行包。确认可打包，未发现 P0–P2。P3 建议用 ZIP 解压所得的网页摘要重算 webHash，并独立核对打包工具提交。R1 生成时有此摘要校验，验证时只比较声明值。保留建议后再追加校验。最终游戏为 `13b1e3d36ad32942f3b5e6b2e48a056763cd36f5`。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
