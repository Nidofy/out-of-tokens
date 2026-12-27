# M7 0.19.0 D3 R2 · 固定快照复核

2026-12-27 **M7 0.19.0 D3 R2 · 完整工程版通过**。T4 独立静态复审通过，前三项 P2 关闭。季度照按比赛保存，Sol 起源插槽与慢写入演出复验通过。 产品 `be6610ce`，116 文件 1,065 测试通过，CORE 5,553,527 B，首次实际 9,162,752 B，全量 32,014,581 B。

固定产品 `be6610ce76c047e4a67e7a9f9dfa315b2774e35a`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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
foreach ($part in @('cross-cups','arena-guard','arena-conflict','week','matches','x04','seasons','season-ui','season-album','keepsakes','film-order','cross-origin','founder','reunion')) {
    node "scripts/m7/$part.mjs"
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
```

引擎 0.19.0，内容 m7-seasons。内容摘要 1ae8d9348115d68469ad3879d52a59af3f5b72bcb2213196424a7dcba77fb830，规则 3bb3f3d5cf1962d4201478b662cbe6e721cb540688aca3e497a217e76e9332c9。实际首进 249 次请求，CORE 163 项，全量离线 765 项，预热最坏 4,449,349 B，键 oot-alpha-efe32578e5a8。

## 独立复审和边界

T4 核对导出的 PRODUCT_SHA、差异及已有实机证据。判定 APPROVE，ab154921 的 3 项 P2 全部关闭，本轮未发现新增 P0 至 P3。T4 未自行跑构建及浏览器。T0 执行全部命令和复测。

- 同一 710011 连续两局车库第 106 槽团灭，第三局查看 710011-1-cup-2 与 710011-2-cup-2，保存两名不同擂主、三名队员外观及回看。回看不改档。
- 星结赠送 DSH，0 XP 卸下、重装、状态复原。其他成员依旧锁定，周中也不能随意更换。
- 人为延迟本地存档写入 1,400 ms，48 ms 直接进入第 0 段，直到揭榜前从未出现荣誉柜，保存的状态与对应战术结果一致。
- 100 条结局、48 份选项结果和 28 次浏览器结果对照，临界账单与周一沿用通过。整周操作 25.062 秒，完整、跳过、离线减动效对应的原始存档哈希一致。

同类季度纪念照含每季完整重播，超长档增长待在发行预检中量测。保留 [失败记录](../m7/0190/initial-slow/)。真人理解度未测。本地包另行归档。

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。两个独立区间各 50 条，完整命令和状态哈希分别核对。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯先行 R2](../m7/0190/duel-r2/README.md) 与 [复验分镜及周历](../m7/0190/final-duel/)，另见 [赛季战报](../m7/0190/seasons/README.md)。
