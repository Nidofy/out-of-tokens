# P2-V 驱动校准与 VF5 登记

目标 dbbd6164841035ea2ca1f474efa7e70986eb0cd4，基准 a10cbe972f10c7b44376695acf32df173bd384f2，产品 [a0810db](phase2-e5-a0810db-packet.md)。变更限 harness、STATUS 和台账。GDD §3、5 与 M0.7 的生产、心情、考勤按 D058 实测，未更改门槛或代码。T0 自检，无独立签审。

- [完整记录](../../docs/PHASE2_LEDGER.md)。[pnpm check 562 项](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/tools-check/check.log)、[规划探针](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/tools-check/planning.log)、git diff --check 通过。
- [训练验证](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibration-verify/summary.json)和[校准原件](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver/journal.jsonl)。同批 100 种子、500 局逐字段主报告，策略逐命令、1,200 条末态和存取一致，保留 173 个合格分叉，原贷款、角色 P2 仍开。未启用 7001–8000。
- [VF5 协议](../../harness/m07/vf5-203b08367655dc9e47cb/protocol.json)固定双基线与本版物料，详见[预检](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-1/run.log)。系统减少动效开启，游戏 full，候选实际动态、两条基线实际静止。适用环境以实际观测为准。未签短测、长驻或整体封板。
- 独立完整 git archive 内用冻结依赖执行如下只读复验。严禁在审查中运行采样命令或正式经营队列。登记前的历史压力结果无法覆盖本版。按 ID | P0–P3 | SHA | file:line | 复现 | 影响 | 最小修复 | 阻塞依赖 报告。

```powershell
pnpm check
pnpm exec tsx harness/phase2/m07-report.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver
node harness/phase2/vf5-read.mjs harness/m07/vf5-203b08367655dc9e47cb
```
