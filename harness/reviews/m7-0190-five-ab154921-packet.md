# M7 0.19.0 D3 · 固定快照复核

2026-12-27 **M7 0.19.0 D3 · 五杯暂缓放行**。T4 确认 #1 和 #4 的工程数据，3 项 P2 待复审。星结工具槽、跨局同类照片、写盘时提前揭榜均已复现。 产品 `ab154921`，116 文件 1,064 测试通过，CORE 5,553,212 B，首次实际 9,162,401 B，全量 32,014,266 B。

固定产品 `ab15492199017e1c3e765a44a456cb9b824fedc2`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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
foreach ($part in @('cross-cups','arena-guard','arena-conflict','week','matches','x04','seasons','season-ui','season-album','cross-origin','founder','reunion')) {
    node "scripts/m7/$part.mjs"
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
```

原美术套件另用 `node scripts/m7/verify-art-suite.mjs`，固定 ac9dac16，10/10 通过。首进 249 次请求，完整离线 765 个资源，预热最坏 4,449,349 B，键 oot-alpha-5cedefbe0c78。中英明暗、手机和桌面共用 Chrome 临时配置，28 次赛事结算与 Node 对齐，完整赛周 25.668 秒。保留首次工程失败 d3-initial.log，真实玩家体验未测。

## T4 静态独立审查

导出固定树与 PRODUCT_SHA。T4 核对代码、数据和截图，没有重跑构建。100 条命令分支、48 条锦囊分支、28 条浏览器记录和上轮比分与专属提示通过，未发现 P0、P1。HOLD 原因如下，T0 已另行重现，见 [原始读数](../m7/0190/initial-slow/)。

1. 同一自然经营前缀 710011 先后两局车库，在槽 106 用相同三位选手打闪电档贪刀，二关团灭。arena/state.ts:195,235 与 career.ts:80 以类别合并且次序相反，第二局进行时遮掉首张，结业后丢失后张。
2. 同前缀独立结局后星结开局，0 XP 的 Sol 在槽 0 卸下 dsh-1，studio.ts:147 拒绝 KIT_LEVEL，studio-planner.tsx:52 禁用。
3. machine 赛季样本手机端在写入前占用独立测试 IndexedDB 事务 1,400 ms。use-game.ts:532 先更新视图，arena/hub.tsx:243–244 等待写盘，59 ms 可见荣誉柜，1,404 ms 才出第一帧。此时决策已经完成。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
