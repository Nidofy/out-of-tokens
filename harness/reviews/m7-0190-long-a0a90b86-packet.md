# M7 0.19.0 D3 R3 · 固定快照复核

2026-12-27 **M7 0.19.0 D3 R3 · 长档优化暂缓放行**。20 个赛季截点和 1,535 张回执通过。独立复审另发现 1 项 P2，连续训练后自动档与现场导出的字段顺序不同，已复现。 产品 `a0a90b86`，117 文件 1,070 测试通过，CORE 5,555,011 B，首次实际 9,165,714 B，全量 32,016,065 B。

固定产品 `a0a90b861d91cd56f3ae2341fdb010ab3275361c`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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
foreach ($part in @('cross-cups','arena-guard','arena-conflict','week','matches','x04','seasons','season-ui','season-album','keepsakes','film-order','album-pressure','journal-check','import-ui','cross-origin','founder','reunion')) {
    if ($part -eq 'album-pressure') { node scripts/m7/album-pressure.mjs --browser --reference }
    else { node "scripts/m7/$part.mjs" }
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
```

## 实测和判定

T0 运行 Web 与 DSH 双端全检，旧引擎回归，五杯 48 分支、28 份浏览器记录、100 份结局路径与 24.566 秒周历。缓存键 oot-alpha-aad1568b4baa。通过原存档窗口复测 0.18.0 四例各两次导入。长档 2,464 槽，5,350 条命令，20 场季度赛，每次保存的状态和原始字节一致，末次 Node 读档 8,836 ms 降到 831 ms。见 [对照记录与完整复现方法](../m7/0190/performance/README.md)。这项测试覆盖一份约 479 KB 的长档，不能推断接近导入上限的耗时。

T4 对导出的 PRODUCT_SHA、源码变更、长档、迁移和五杯资料只读复核。判定 HOLD，发现一项 P2，未发现新增 P0 或 P1。T4 未重新执行构建。T0 在 730071 车库开局进入图书馆，2/3/6/7/10 槽让 Qwen 研究，10 槽对 Bluewhale 做对齐，14 槽训练代码。槽 22 同序，槽 23 与 24 现场为 code、alignment，独占重演为 alignment、code。内容相同，导出及日结原始文件哈希不同。见 [失败前缀与校验值](../m7/0190/performance/training-initial.json)。修复后再复审。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
