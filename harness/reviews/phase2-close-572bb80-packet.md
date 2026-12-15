# Phase 2 固定审查包 · 正式签收

**目标 572bb80db6e57b6904eaee4c59d71a627ad6adec · T0 PASS**。父提交 a48d3b42397d7d7041631b1fa2a9ef8be82cc7c2 先登记启封，目标新增原件、汇总与处置。对照产品 3f9dd438aef11a2e8460ff457692a301e8172c32，对照规划 d4c49e96878dcac5994a985854d982f255b84a22。决策 D057–061。核 [GDD §3、§5、§6、§11](../../docs/GDD-v0.1.md)、[原协议](../../docs/M0.7_PROTOCOL.md) 与[台账](../../docs/PHASE2_LEDGER.md)。M6 G0 在本包不作裁决。以下材料中，归档和复验日志随包所在的记录提交附上。

| 证据 | 结果 |
|---|---|
| [产品](phase2-w3-3f9dd43-packet.md)与[冻结驱动](phase2-v3-47487e0-packet.md) | 0.16.4，office-2 完整战役与 m0.6-1 原经济片分别列哈希。冻结 9ec92b51cecd138912bd145682094b3fb4a097aa。最终运行身份与门槛见 [封存清单](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-freeze/seal.json) |
| [原账](../../harness/m07/phase2-7001-8000/journal.jsonl)、[报表](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/summary.json)、[整数复算](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/audit.json) | 正式 1,000 颗，五策略各 60 天。其中前 200 颗同源专项，均为一次消耗。净偿付 78.2%，领先 64.6 与 54.1 个百分点，随机破产 50.4%，最低参与 13.89%，无澄清小白违约 26.90% 对澄清 3.38%。收入 +5.7011%，每晚低于精力门控，通宵 100% 对 2.5%，拒绝小费 117/377 胜。P2 贷款救回 0、角色单人 0 未过 |
| [Web 原件](../../harness/m07/vf5-ed296d3d8df470052d52/first/verdict.json)、[长驻候选](../../harness/m07/vf5-ed296d3d8df470052d52/long-current/verdict.json)、[基线](../../harness/m07/vf5-ed296d3d8df470052d52/long-c68541d/verdict.json) | 当前美术，同机同协议 36/36，最大 +5.814%。两侧各 605 秒通过。系统 reduce、游戏 full、候选实际 full、旧版实际 still。未宣称完整动态跨设备、触控、系统 200%、Visual Freeze 或真实 DSH。前两产品失败不撤销 |
| [完整归档](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-snapshots/p2-572bb80-24ab.json)与[命令](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-572bb80-24ab-local-store/commands.log) | 7,343 个文件按 Git blob 全验。离线安装后全量 574 测试，A01、[A02/A03](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-572bb80-24ab-local-store/traces.json)、[构建](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-572bb80-24ab-local-store/manifest.json)、正式只读复算通过。产品输入 1,427 项聚合 de7f5019f0d7716e7d2819c84b8a017e0ca2151e5063770503f4429caf9a7aec |
| [逐项等价](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-proof-1/equal.json)和[原始字节审计](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-proof-1/proof.json) | 1,003 个正式输入逐字节相同。Windows [报表原始压缩件](../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-raw/summary.json.gz) 解压 SHA-256 56d2123c85d8f5fadf3a38bb9407d256383f8fee57ba11b4381e7c32e08d9765。Git LF 版 79eb1869bd2ee4c6ed1dbc5baa49394d2104e0ba1e65a267eb040529f5b8f468，复算输出唯一 JSON 差异是被核对文件的该指纹。独立两快照清单相同。工作树与归档的原始文本并非逐字节相同，来源行尾差异已列，生产文件、回放和所有数值一致 |

## 在完整 Git 归档内只读复核

在源库用 `git diff --exit-code 3f9dd43 572bb80 -- apps packages content art scripts package.json pnpm-lock.yaml`，再用 `node harness/phase2/snapshot.mjs 572bb80db6e57b6904eaee4c59d71a627ad6adec review-572bb80-local` 导出至未使用的本地目录。以下命令在其 tree 内用 Node 24、pnpm 11.25.0 执行。使用既有本地依赖缓存。严禁启动 vault、正式队列、性能测试、模拟这些种子或访问用户存档。下列两个报表工具只处理现成原件。

```powershell
pnpm install --offline --frozen-lockfile
pnpm check
node harness/phase2/verify-planning.mjs
pnpm exec tsx harness/phase2/manifest.mjs
node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json
pnpm exec tsx harness/phase2/m07-report.mjs harness/m07/phase2-7001-8000
node harness/phase2/m07-audit.mjs harness/m07/phase2-7001-8000 harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/summary.json
node harness/phase2/vf5-read.mjs harness/m07/vf5-ed296d3d8df470052d52
```

按 [审查协议](../../docs/REVIEW_PROTOCOL.md)交报告，列 SHA、行号、最小反例、影响、修订与阻塞范围。实际生产变化会使相关签收失效。正式样本和旧批次数不恢复，需单独新协议。
