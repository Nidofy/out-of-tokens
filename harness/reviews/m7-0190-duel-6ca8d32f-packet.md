# M7 0.19.0 D2 · 固定快照复核

2026-12-27 **M7 0.19.0 D2 · 双杯原型 HOLD**。T4 确认 15 条交叉对照成立。发现 1 项 P1、2 项 P2、1 项 P3，修订前暂停集成。样本周一 ¥635.96 是账面额，扣除预付后净额 ¥399.41。 产品 `6ca8d32f`，115 文件 1,057 测试通过，CORE 5,517,384 B，首次实际 9,119,172 B，全量 31,978,438 B。

固定产品 `6ca8d32fc62694a34962f4f3c863530689ede99b`，基线 0ab4233c，复核范围为本地工程。未推送、部署或触碰用户存档。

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
$env:M7_OUT='../m7-proof-duel'
node scripts/m7/cross-cups.mjs
node scripts/m7/matches.mjs
node scripts/m7/week.mjs
node scripts/m7/arena-conflict.mjs
node scripts/m7/x04.mjs
```

## 四组证据入口

- #1 [五起源与结业矩阵](../m7/0190/origins/README.md) 及 [保留样本](../m7/0190/validation/)。按 D1 R2 复现，最终规则将重跑。
- #2 [旧引擎真实迁移](../m7/0185/migration/README.md)。
- #3 [老 12 人同委托对照](../m7/0185/old12/) 按版本 12896fe9 复现。
- #4 [双杯原型和单周](../m7/0190/duel/README.md)。

## T4 只读复核与风险

独立审查者已核实导出副本与产品号，静态审查差异、命令和实测记录，未另运行测试。晴天抽撑、中风悬索、重车护栏、压上直塞、收缩双门将五组交叉有唯一最优解。完整、跳过、断网减动效三份中场原文与三份结算原文分别等哈希，短会话 25.389 秒。

1. P1，arena/bill.ts 与 cross-cups.mjs 计算净偿付时漏扣贷款本金和未结预付款。临界样本借款 ¥150 后仍放行，周一账面 ¥0，净偿付 −¥150。原型 README 的净额描述作废，复核包记录纠正值。
2. P2，中场关闭后下一时段按钮未禁用，核心能挡住。P2，足球两边都有进球时仅播对面一次反击。
3. P3，报名页会并行加载未选的另一张赛场图。单周需另核实前排、助教和周计划。
4. 复测时更新规则指纹、补浏览器与 Node 用例，再扩三杯。原型未测真人决策速度和理解率。归档沿用原始结论，后续更正见 R2。
