# R50 / R51　0.17.0 候选冻结

产品基线 04748e1，固定目标 a6a5fc4940432bf698eab095f43bd3afed2d399e。本记录的直接父提交是产品快照。对照 [7 项构建清单与运行身份](../m6/R51/a6a5fc4/frozen-candidate.json)，[独立解包清单](../m6/R51/a6a5fc4/preflight/snapshot.json)列出 9,957 个文件。此时尚未启用正式种子。

## 进入冻结的条件

- [全检](../m6/R51/a6a5fc4/preflight/seal-check.txt)通过 104 文件 954 项。[封存与审计](../m6/R51/a6a5fc4/preflight/seal-qacases.txt)24 项、[招募时序](../m6/R51/a6a5fc4/preflight/seal-recruit.txt)2 项通过。[负对照](../m6/R51/a6a5fc4/preflight/seal-controls.txt)拒绝复用、报价与层级分叉的三处蓄意改动。
- [训练 03](m6-train-03-8ab4175-packet.md)13,500 局，[开发验证 02](m6-validation-02-3f9e73b-packet.md)9,000 局。两组执行和行数完整，开发验证保留 1 局破产。按内容、规则、策略和场景核对开发原件，与候选的游戏版本一致。见[无写预检](../m6/R51/a6a5fc4/preflight/seal-test.txt)及[落盘核对](../m6/R51/a6a5fc4/preflight/seal-final.txt)。
- [种子扫描](../m6/R51/a6a5fc4/preflight/scan.json.gz)覆盖 5,015 份文件。扫描仪的正式种子游戏记录命中为 0。队列范围和拒绝测试是封存说明，历史日志中的随机状态数值不充作游戏起点。还需在正式运行时核查所有本地引用和独占开启标记。
- [R50aa/ab 只读复验](m6-r50ab-a6a5fc4-t4.md)和 [R15i/j 只读复验](m6-r15j-a6a5fc4-t4.md)分别关闭归档覆盖、缺组解释、旧标签派工恢复问题。结论限所列增量。

## 性能与发布边界

- [X02](../m6/R51/a6a5fc4/x02-01/summary.md)的 8 组结槽和 12 组保存逐样本复算均通过。最慢一组结槽 p50 为 0.995 ms，p95 为 2.368 ms，保存 p95 为 499 ms，主线程最大单段 5.7 ms。单线程 1,000 局留给 B01，同一批只计一次。
- [X03 协议](../m6/R51/a6a5fc4/vf5-19724aa8780eae7e8ee9/protocol.json)固定三版本、环境、预检、交错顺序与唯一确认条件。生产摘要 19724aa8780eae7e8ee9558b9e504d3b2b9cb7b2bb7cec01fb1de75f674d7295。[6 组预检](../m6/R51/a6a5fc4/preflight/vf-a6a5fc4-preflight-01.txt)各 180 帧与 12 次可信输入合格。系统 reduce 为真，候选 effectiveStill 为假，两基线为真。保留这个差异，不更改偏好。未验证系统未减弱动画的场景。
- [X04](../m6/R51/a6a5fc4/x04-01/summary.md)的生产清单、安装、迁移、断网、冷启、换版与 Worker 回退通过。核心 5,689,689 B，延后 11,799,174 B。另查 9 个视口共 180 项和 56 项对比度。
- [X05](../m6/R51/a6a5fc4/x05-01/summary.md)的独立 Web 与 DSH 外壳共用 366 份 Web 文件，宿主仍限 office-2。断连、冲突和对账的临时宿主契约通过。[电脑环境记录](../m6/R51/a6a5fc4/preflight/seal-devices.txt)没有可用的移动设备接口，系统 200% 字号与真实 DSH 未验。

## 复核

在保留 Git 历史的独立固定快照中构建，检查历史和逐样本证据。以下最后一条只读检查依赖本地开发原件及未启封状态。正式启封后须改查归档，不应再从历史提交启封。

    pnpm check
    node harness/m6/R51/a6a5fc4/x02-01/verify.mjs
    node harness/m6/qualification/prepare.mjs ../artifacts/m6-017-train-r03 ../artifacts/m6-017-validation-r02 10 --check

正式运行只使用此冻结记录的来源、二进制和 10 个工作线程。单线程诊断、正式矩阵、分叉和跨端复演各自报告。无真人环节按 D082 处理，人数 0。此处只冻结，不签 G5。
