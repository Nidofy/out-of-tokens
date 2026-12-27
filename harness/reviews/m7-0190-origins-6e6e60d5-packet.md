# M7 0.19.0 D1 · 固定快照复核

2026-12-27 **M7 0.19.0 D1 · 群像与起源切片通过**。26 人、双入口、5 起源、铁人、团圆合照与 0.18.5 值班表迁移通过。两批各 50 条路径重放成功。独立静态预审中，双杯与最终包另设门。 产品 `6e6e60d5`，114 文件 1,046 测试通过，CORE 5,463,725 B，首次实际 9,052,889 B，全量 31,924,779 B。

固定产品 `6e6e60d51e422ab9c400dbfadd7b8e27b75aedef`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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
node scripts/m7/carry.mjs
$env:M7_OUT='harness/m7/0190/origins'
node scripts/m7/origins.mjs --verify
$env:M7_OUT='harness/m7/0190/validation'
node scripts/m7/origins.mjs --verify
$env:M7_OUT='../m7-test-browser'
node scripts/m7/founder.mjs
node scripts/m7/reunion.mjs
node scripts/m7/x04.mjs
```

## 复核要点

- m7-seasons，内容 `51c3f426ea24434e4c1ab5ad80fda58a528e0f1300f1b88f8466e311ce9ae5ce`，规则 `195ca69c1b6a501380634d8660c03552afb5716a4cd9e7be07c527a167e3bdb3`。
- [#1 可达性与两阶段回放](../m7/0190/origins/README.md)。铁人槽 56 最低余额训练 ¥1,865.78、独立验证 ¥1,746.24。结业无尽与直接两路、旧手动槽重载、4 点纪念 RP 上限、[团圆离线](../m7/0190/browser/reunion.json)和[双端结业](../m7/0190/browser/founder.json)实测。仅重放和工程结论。
- [0.18.5 旧值班表同一性](../m7/0190/duty-import.json) 主引擎 0.18.5，固定源用 e69cae1f，保留其 16 人名册、出勤记录和外观。[#2 旧档](../m7/0185/migration/README.md)、[#3 原班翻转](../m7/0185/old12/) 按原固定提交复现。#4 在 D2 验收。
- [初期失败](../m7/0190/d1-initial.log) 涉及身份变化、缓存规则、命令分类与测试构建顺序，均已复验。十位新成员和赛场来自 ac9dac16，[清单](../m7/0190/art.json)。[浏览器](../m7/0190/d1-network/x04.json) 249 请求，175 个独立文件，含重复请求。预热原最坏 4,544,639 B 超预算，12 席保留骨架、头像、顶饰，最大 11 张大立绘，最坏 4,449,349 B。完整包 765 文件。
- 工程切片，不作为独立放行或最终发布包。D1 的证据与 D2/D3 的规则隔离，后续改动须按新指纹复跑。
