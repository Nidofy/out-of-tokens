# R11 · 纯提取

[起点 47c444d](../../../../reviews/m6-r10-47c444d-packet.md)。Node 24.16.0、pnpm 11.25.0，Windows。执行[命令](commands.log)，[对照脚本](compare.mjs)在两次构建后各运行一次。种子 41，无随机事件，正式单含规划、工具、生产、审阅，初始缺陷 2。覆盖白天、两夜与周界，配额与本地容量 0/1/40/90/300，40 时另有 20 购入，剩余工作 0.01/6/40。两侧逐行比较完整流水、事件、状态、时段预览、派工预测与 VM 的 JSON 或 SHA-256。没有涉及城市 owner、交易或迁移。

用例 | 输入 | 预期 | 实测 | 记录 | 结论 | 责任与复验
---|---|---|---|---|---|---
A02 | 47c444d 至纯提取候选 | 旧轨迹无差异 | 1,033 步一致 | traces-match.log | PASS | T1 加入 owner 后再验
A04–A07 原流程 | 同上 | 75 例逐行一致 | 无首差 | before.log、after.log、equivalence.log | PASS | T1
K | 纯提取候选 | 全量回归及构建 | 605 项 | check.log、manifest.json、budget.json | PASS | T0
