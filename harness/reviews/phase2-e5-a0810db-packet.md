# Phase 2 E5 经营候选审查包

入场 a0a123ab2ddf85ee385afa20b5f24cc1d47e7a99，旧产品 2f865162d9c7c657378afb3b7ce6739c87f127a2，目标 **a0810db7a0d8dd19bb12639dfc816d195880634f**。此包固定训练候选，T0 复现记录。待正式验证和独立审查。D057 早期盲测延期且非阻塞，P01/P02 后置。

- [台账](../../docs/PHASE2_LEDGER.md)、[D058](../../docs/DECISIONS.md)、[GDD](../../docs/GDD-v0.1.md) §3.3、§5.2、[M0.7](../../docs/M0.7_PROTOCOL.md)。变更仅既有日板澄清、低心情睡眠、次晨节律、心情考勤及预览双语说明。核对 core 的 simulation/economy/preview/period-preview/version，Web 的 onboarding/partner-profile，CLI 的 console、四份自然回放断言和 phase2-economy 测试。不得仅用 rulesHash 推断引擎相同。两个运行时内容指纹及 [Web 与 DSH 构建](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-a0810db-24ab-local-store/manifest.json)已核。
- [完整快照](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-a0810db-24ab/snapshot.json) 位于 ../artifacts/p2-a0810db-24ab/tree，ZIP 含 5,359 个文件，逐项校验 Git blob，压缩包 SHA-256 48222c49832613ac04313e62d547be046050bf3f613596387d305358d9e9029f。[等价复算](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-e5-proof/equal.json)按 Git 归档字节固定 1,425 个产品输入，校验主树换行差异、清单、DSH 与逐步轨迹。源码指纹使用归档版本。
- [命令与退出](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-a0810db-24ab-local-store/commands.log)，[完整测试](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-a0810db-24ab-local-store/check.log)，[三段与算例](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-a0810db-24ab-local-store/a01.log)，[轨迹](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-a0810db-24ab-local-store/traces.json)。有尾空格或末尾空行的测试日志有同名 .raw.gz 原始字节，.log 为可读副本。首轮 commands.log 中 Corepack 变量名被 PowerShell 展开，作用域仅当次进程。pnpm 11.25.0，Node 24.16.0。
- 在独立快照根目录用 PowerShell 7 依次执行。若已有依赖可跳过安装。复算训练可另加 pnpm exec tsx harness/phase2/training.mjs，不传种子参数。严禁运行旧 M5 覆盖脚本、正式队列、性能批次或 M6 队列。

```powershell
pnpm install --offline --frozen-lockfile --store-dir 'D:\.pnpm-store'
pnpm check
pnpm exec tsx harness/phase2/manifest.mjs
node harness/phase2/verify-planning.mjs
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json
```

风险。旧经济训练 47/173、+9.0800% 余量有限，四个阶段失败均在台账。完整战役仅有程序和继承差异证据。旧引擎存档新版严格拒绝，后续 R13 须隔离两个旧入口。前台、离线、贷款与角色、独立 T4 未签。问题请按 ID | P0/P1/P2/P3 | SHA | file:line | 复现 | 影响 | 最小修复 | 阻塞依赖 提交。
