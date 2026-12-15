# R00 · 基线复验

2026-12-15 上海。产品 3f9dd438aef11a2e8460ff457692a301e8172c32，收口 572bb80db6e57b6904eaee4c59d71a627ad6adec，收件 2f2c5a2ee202688f6c113eefde8bfdeeedeed3b6，原规划 d4c49e96878dcac5994a985854d982f255b84a22。Windows 10.0.26200、Node 24.16.0、pnpm 11.25.0。以下路径相对本目录，before 和 final 分别为登记前与登记后。命令、标准输出名称、退出码见各子目录 commands.log，非 LF 记录另附原始字节 .raw.gz 和 SHA-256。只读检查不启动正式引擎或性能驱动。

| 用例 | 目标 SHA | 输入及环境 | 期望 | 实测 | 证据相对路径 | 判定 | 责任人及复验条件 |
|---|---|---|---|---|---|---|---|
| 产品 | 3f9dd43 | 两个完整归档及工作树 | 无产品漂移 | 1,427 输入与清单一致，21 路径相对 2f86516 有变动 | before/product-tree.json、before/changes.log | PASS | T0，任何产品变化 |
| A01 | 3f9dd43 | 两套内容、四段探针、打包与模块 | 旧结果保留，差异可解释，包域正确 | 574 测试，12/21/14/44 行，24 个输出逐个同内容，主应用和三 Worker | before/planning.log、modules-1/result.json、final/check.log、final/modules.json | PASS | T0，构建或输入变动 |
| X04 现版基准 | 3f9dd43 | 生产 Web | 8 MiB 内，验证真实缓存 | 核心 5,941,975 B，延迟 10,866,142 B，冷开和补取成功 | before/build.json、../../../../../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-offline/verdict.json | PASS | T2，分层及内容变动 |
| M05-03 | 3f9dd43 | 已完成同源取样的原件 | 四主四专项 | 8/8，P2 贷款与单人定位仍失败 | before/audit.json、before/close.json | PASS | T0，新规则需新协议 |
| Web | 3f9dd43 | 适用 VF5 和双方长驻原件 | 36 样本、双方 ≥600 秒 | 36/36，最大 +5.814%，各 605 秒 | before/vf5.log | PASS | T2，限本机当前美术分支 |
| A02/A03 基准 | 3f9dd43 | 固定命令和版本差异 | 保留原档证据 | 1,030 步，三个初态，投影无差异，旧章节损失可复现 | before/traces.json、final/traces.json | PASS | T0，契约由 R01 独立判定 |
| 后续 | 3f9dd43 | 无产品变动 | 无提前签收 | M6 实装、整体验收、完整动态跨环境、系统字号、触控、真实 DSH、P01/P02 无本卡结论 | ../../../../../docs/M6_ACCEPTANCE.md | 未测 | 各卡负责人按 G1–G5 |

第 0–1 章外部盲测延期、非阻塞、未执行。无 M6 新种子或正式性能批次。
