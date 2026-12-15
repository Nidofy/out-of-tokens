# R01 · T0 回查与送回复验

2026-12-15 上海。首个候选 4463d0e46f59c02bbc554ee6a14280dc2c57a044，记录 ec64054ed4795b228f2cdbe2aad0946f318b120a，原产品 3f9dd438aef11a2e8460ff457692a301e8172c32。Windows 11、PowerShell 7.7.0、Node 24.16.0、pnpm 11.25.0。目录按首个受审目标归档。包含本次修订的目标 SHA 另在后置包中登记。对应脚本均为证据文本，从仓库根通过 Get-Content -Raw -Encoding utf8 传给 Node，逐条记录见子目录 commands.log。输入及输出如有行尾差异另保留 .raw.gz。旧证据未改写。

| 用例 | 目标 SHA | 输入及环境 | 期望 | 实测 | 证据相对路径 | 判定 | 责任人及复验条件 |
|---|---|---|---|---|---|---|---|
| R10 授权缺口 | 4463d0e | 当前 TypeScript AST、CLI 覆盖表、原断言、任务卡 | 类型与全部启用前测试均有改动路径 | 两张表与类型等值，但旧测试锁 17/26。增加一类和两动作需 18/28，旧白名单未含该断言 | inventory-1/result.json | FAIL | T0 修订，T4 新 SHA 再验 |
| 当前 v1 | 3f9dd43 | activity、checkpoint、迁移、UI | 保留旧版现有行为对照 | 4 文件 61 项，含旧迁移接受伪版本与原 17/26 断言。此项限历史基线 | v1-controls/vitest.log | PASS | T1 R13 以登记真格式正例和未知版本负例分测，T2 R15 接宿主 |
| 复现命令 | 4463d0e | 原包 old-850-input.txt 对展示文本 | 读到 bdaeda0 原输入 | 第 8 行 SHA 检查提前失败。展示文本 4,526 字节，缺末尾一个 LF。这个 exit 1 不代表价格反例 | old-850-archive-neg/stdout.log.stderr.log | FAIL | T0 保留旧包，改用下行 |
| 历史输入与反例 | 4463d0e | 读取候选中留存的压缩原件 | 验证解压哈希 2c497186…，保留原断言 | 历史 exit 0，变体在 grid 原断言 exit 1，compare tea qwen.2.5 1 1。外层对照 exit 0，输入 SHA、stdout 与原版历史记录逐项相等 | old-850-original-input.txt、old-850-original/result.json | PASS | T4 用新归档复验，不能改阈值 |
| 原始版本 | bdaeda0、d4c49e9 | Git blob 提取夹具与四段输入输出 | 逐字节不变 | 解压原件与 bdaeda0 首段 JS 同为 4,527 字节。三段基线和设计夹具及预期与 d4c49e9 完全一致 | lineage-1/result.json | PASS | T0，需源库历史，独立 ZIP 另核压缩件与本文哈希 |
| 同版 | 3f9dd43 | 驱动、签收、R00、首个 R01 与记录提交的 Git 树 | 无产品差异 | 1,427 行路径、类型及 Git 对象等值。1,003 个正式输入自签收起未改。Git 行摘要和快照内容摘要按各自算法计算 | lineage-1/result.json | PASS | T0，不复跑任何正式样本 |
| 经营门与性能 | 3f9dd43 | 现成日记、压缩件、整数总数、原始帧和点击 | 按冻结口径还原 | 1,000 次单领单结，8 项门通过。36 样本 6,480 帧 432 输入，首批最大 +5.814%。双侧均 605 秒，各 60 窗 120 输入。堆末值高于初值，期间有 28 / 45 次下降 | recount-1-input.txt、recount-1/result.json | PASS | T0 只读复算，原范围外不签 |
| 证据一致性 | 4463d0e | 六项原诊断、四项新复核、构建清单及 A02/A03 | 可以再读，结果等值 | 12 份 JSON 全量比较一致，62 文件 574 项回归通过 | pre-review/commands.log、agreement-1/result.json | PASS | 提交时重做 K，独立快照待 T4 |
| 未来执行 | 4463d0e | R10 以后、G1–G5 | 分卡验收 | 均未写入、未执行。D057 早期外测延期且非阻塞 | ../../../../../docs/M6_ACCEPTANCE.md | 未测 | 按卡负责 |

**两个 exit 1 含义不同。** 旧归档路径先在文件摘要失败。新入口逐项验证压缩包、原字节、展示文本和旧脚本，用原始内容运行后保留历史业务失败。当期送审包必须使用 `Get-Content -LiteralPath "harness/m6/R01/4463d0e/t0-delta-24ab/old-850-original-input.txt" -Raw -Encoding utf8 | node --input-type=module`。对原包的读法修订不改变任何价格或校验带。
