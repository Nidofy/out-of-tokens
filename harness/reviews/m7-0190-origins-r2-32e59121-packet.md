# M7 0.19.0 D1 R2 · 固定快照复核

2026-12-27 **M7 0.19.0 D1 R2 · 群像与起源复审通过**。独立 T4 已确认本切片上次 1 项 P1、3 项 P2、2 项 P3 全部关闭。接盘起源还未加入跨档预热自动化，最终包补查。 产品 `32e59121`，114 文件 1,048 测试通过，CORE 5,464,544 B，首次实际 9,054,162 B，全量 31,925,598 B。

固定产品 `32e591218f82bed12fe706c6cd67d4bca5c3003b`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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

第一轮 6e6e60d5 为 HOLD。T4 指出 1 项 P1、3 项 P2、2 项 P3。按 [旧引擎复现](../m7/0190/d1-review.log) 修复旧内容可误重开。结业命令拒绝活动预览，导入的已完成旗舰项目去重并入，龙角群聊按发言人永久收录。修正两处声望豁免与自习 RP 显示。

[跨起源与两次结业](../m7/0190/d1-review/cross-origin.json) 和 [手机实机](../m7/0190/d1-review/390-jade.jpg) 可用 `node scripts/m7/cross-origin.mjs` 重跑。7、33、36、34 个预热增量按素材逐项比对，不含越界身份。重叠构建期间网络探测报临时缺文件，已分时重跑 [X04](../m7/0190/d1-review/x04.json)，249 请求。原始失败同上。

[#1](../m7/0190/origins/README.md) 与 [0.18.5 兼容档](../m7/0190/duty-import.json) 沿用 D1 指纹，确认两组 50 条记录。[#2](../m7/0185/migration/README.md)、[#3](../m7/0185/old12/) 在 0.18.5 固定快照。#4 由 D2、D3 负责。无独立产品包。

独立 T4 核对修复差异与现有证据后同意本切片放行，未运行测试。擂台和最终版本需另审。
