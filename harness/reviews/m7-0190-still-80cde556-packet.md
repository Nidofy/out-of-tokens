# M7 0.19.0 D3 R5 · 固定快照复核

2026-12-27 **M7 0.19.0 D3 R5 · 最终产品放行**。静态战报 24 组 96 个标签越界归零，T4 复核通过。正常演出、战术、存档与内容规则保持一致。 产品 `80cde556`，117 文件 1,072 测试通过，CORE 5,555,255 B，首次实际 9,166,173 B，全量 32,016,309 B。

固定产品 `80cde556e517b42be7b32193b9a152dc771582dc`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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

```powershell
node scripts/m7/origins.mjs --verify
$env:M7_OUT='harness/m7/0190/validation'
node scripts/m7/origins.mjs --verify
$env:M7_OUT='../m7-test-season-audit'
foreach ($part in @('cross-cups','arena-guard','arena-conflict','week','matches','x04','seasons','season-ui','season-album','keepsakes','film-order','album-pressure','journal-check','import-ui','training-order','cross-origin','founder','reunion')) {
    if ($part -eq 'album-pressure') { node scripts/m7/album-pressure.mjs --browser --reference }
    else { node "scripts/m7/$part.mjs" }
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
```

## 静态演出复验

先完成 D4 发行或取得同版中场示例，再按 [24 组目视范围记录](../m7/0190/still/README.md) 加跑。

```powershell
node scripts/m7/panel-bounds.mjs ../artifacts/0.19.0
```

- 13b1e3d3 已存的原始 20 组外框越界、10 组文字裁切均修复。四类文字最小安全间距分别汇总为外框 4.22 px 和文字 4.79 px。单张卡的开局、战术与结尾仍采第 3.9、4.6、14 秒。动态播放与经营逻辑未变。
- [新缓存实测](../m7/0190/final-duel/x04.json) 标识 `oot-alpha-d2c8a0890c76`。首进 249 次响应，预热上界 4,449,349 B。完整周历 24.594 秒，30 条命令。长档复测末次读档 Node 1,314 ms、Chrome 冷启动 1,657 ms，保留 20 份季度留念和 12 条常规回看。
- T4 独立只读复核固定产品的三个代码替换处和重测证据。独立重算 24 组 96 个标签与 28 组五杯实机结算，文字和状态摘要均与原版一致。20 个长档截点的非计时字段、回执和训练结果一致。判定 APPROVE，未新增 P0–P3。T4 未另行运行测试。明暗主题在字幕量测中交错分配，未覆盖所有设备与字体。正式打包工具重新绑定此产品后的结果见后续发行记录。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
