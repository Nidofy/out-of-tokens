# M7 0.19.0 D3 R4 · 固定快照复核

2026-12-27 **M7 0.19.0 D3 R4 · 整版工程放行**。独立 T4 整版复审通过。训练结束后的快照顺序已修复，20 个赛季截点、五杯和跨代导入复测完成。 产品 `13b1e3d3`，117 文件 1,072 测试通过，CORE 5,555,226 B，首次实际 9,166,144 B，全量 32,016,280 B。

固定产品 `13b1e3d36ad32942f3b5e6b2e48a056763cd36f5`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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

## 放行依据

- T0 实跑四进程全检和差异检查。缓存标识 `oot-alpha-8aa0bf5ceb3d`，预热峰值 4,449,349 B。浏览器实际周历操作 24.252 秒，共 30 条命令，交付 145 / 截止 153，周一沿用无需重设。此计时不含人类阅读和判断。
- [上版原始差异](../m7/0190/performance/training-initial.json) 及 [复验](../m7/0190/performance/training-ordered.json) 显示，第 22 槽训练完成时保留 alignment、code 的写入顺序。第 23 槽下一条命令才投影成 code、alignment。21–24 槽的现场、重导、前缀、Worker 连写、自动档和手机导出文件逐槽字节一致。也补测无序硬件和非法命令。
- [长档原始数据、读写比较和局限](../m7/0190/performance/README.md)。自然累计 5,350 次命令，槽 2,464。20 个截点的 JSON 长度与摘要、状态哈希全部保持。13 条记录的 1,535 张回执无差异。末档 479,425 B，Node 读取 942 ms，Chrome 冷启动读档 1,732 ms。单机个例，未覆盖接近 8 MB 上限的档案。
- T4 独立只读检查已导出快照的 PRODUCT_SHA、与 a0a90b86 的差异及实测记录。确认唯一 P2 关闭，两批共 100 条路径、五杯 48 路与 28 组浏览器记录未发现回归，跨局留念、慢写入和迁移均可接受。整版 APPROVE，未发现新增 P0–P3。T4 未自行运行构建或测试。打包、发行校验与说明另归 D4，真人理解和趣味性仍未测。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
