# R01 · T0 契约与可复现反例

2026-12-15 上海，Windows 11、PowerShell 7、Node 24.16.0、pnpm 11.25.0。入口 ab617796a2481ae901855157d9148b9e9640dde9，基线 b43179dac0bfc1e19d14231c4815e04d916065d4，产品 3f9dd438aef11a2e8460ff457692a301e8172c32，Phase 2 572bb80db6e57b6904eaee4c59d71a627ad6adec。本目录按 R00 上游目标归档，当次包含这些文件的 R01 审查对象将由记录提交另绑。未建城市代码。所有路径均相对本目录，各子目录 commands.log 另记退出码。输入为仓库根执行的文本，命令行见对应记录。非 LF 和有空白差异的原输出另保存在 .raw.gz，manifest 同时记录指纹。所有状态均为可丢弃样本。

| 用例 | 目标 SHA | 输入及环境 | 期望 | 实测 | 证据相对路径 | 判定 | 责任人及复验条件 |
|---|---|---|---|---|---|---|---|
| 入口与 A01 | b43179d | ab61779、0.16.4/office-2、两套内容 | 上游清单与正式产品一致，7 份外部输入真实 | 变更 0，核心 181 件 5,941,975 B，延后 176 件 10,866,142 B，三段及 44 行设计夹具通过 | before/commands.log、before/build.json、before/r00.json、mid-check-1/planning.log | PASS | T0，版本或归档变动 |
| 原件溯源 | b43179d | 初稿、Word、两轮各两份审查、UI 设计 | 7 个 SHA-256、32+13 个 ID 和级别、逐项响应 | 对应 10 项 P1、20 项 P2、15 项 P3。行号按本次候选 | sources-1-input.txt、sources-1/result.json | PASS | T0/T4，与各自来源逐项比对 |
| A02 原轨迹 | 3f9dd43 | 原始命令 build-2、guide-1、restart | 0.16.0→0.16.4 除版本无变化 | 1,030 命令加三个初态，四流、事件、双账、投影零差异，另核每步原版本完整哈希 | before/traces.json、historic-1-input.txt、historic-1/result.json | PASS | T1 R10，启用后按入城前缀另核 |
| A03 原版与控制 | 3f9dd43 | 胜负 bid、存取、无 bids、旧项目、27/55 | 严格版保真，旧摘要丢失项可定位 | 124-2 胜、124-1 负，摘要不保留 bids 与项目。控制局胜/负跟随原证据，旧债 56 到期，严格续玩 −7,650 | historic-1/result.json、before/traces.json | PASS | T1 R13，v2 另验 |
| A03 映射算术 | 3f9dd43 | 原价、工位、贷款、配额、章节证据 | 推演两条 126 槽轨迹的继承结果 | 5,440.52，7 件 4 桌，nextId=8，quota=16.92。槽 55 提前还本金推演至 56 为 −7,600 | historic-1/result.json、../../../../../docs/M6_BASELINE.md | PASS | T1 R13，仅算术，未验新引擎 |
| A04/A09 当前缺口 | 3f9dd43 | 借款、逐命令引用检查及私有字段夹具 | 检出旧实现与将来边界不符 | 原版共享三组行、两组内容数组，公开 clarifyRng。额外注入字段展示浅拷贝风险。当前不支持 city | boundaries-1/result.json、projection-1/result.json | FAIL | T1 R10，作为新契约红灯，不在规划阶段修产品 |
| A02 预设哈希 | 3f9dd43 | 原始状态只替换开发引擎标签 | 1,033 个独立期望 | 530+420+83 个仅版本预测值，含终态、列表哈希，未运行开发引擎 | projection-1-input.txt、projection-1/result.json | PASS | T0/T1 R10，实际版必须全等 |
| A10 设计 | 3f9dd43 | 真时钟函数、整单、两份拆分和两份异价算式 | 原子激活、分币、工作量与有效时窗可追溯 | 五笔合同额 166000/16600/47725/23863/49022 分，续期与跨周边界分列 | terms-1-input.txt、terms-1/result.json | PASS | T1 R13/R20/R30，交易与 Job 执行未测 |
| E06 危机对照 | 3f9dd43 | 28 个可选自然多期模板的内存控制状态 | 按隐藏工作量与期数核准入 | 10 可接，18 超限，不能由此保证任一实际窗口出现自然单 | boundaries-1-input.txt、boundaries-1/result.json | PASS | T1 R13，保底邀请时序另验 |
| A07/E02 算术 | 3f9dd43 | 现角色参数、整数舍入、权重、负载 | 复核非整数速度、阈值与游标 | K2 标准 6.73，旧简式 7.13。675/676、24/25、101.49/101.5 和 130.001 分界独立记录 | arithmetic-1-input.txt、arithmetic-1/result.json | PASS | T1/T3 R11–R30，非实际出价或胜率 |
| 旧 850‰ 反例 | bdaeda0 | 历史夹具单独保存，不更改主夹具 | 保留旧断言、复现失败 | 原版 exit 0，反例 exit 1，短片 Qwen 两家与四家均为 1。外部检查命令验证该失败后 exit 0 | bdaeda0-input.txt、old-850-input.txt、old-850/result.json | FAIL | T3/T1 R30，拒用全局替换，按公开低预算验 |
| U02 既有地图 | 3f9dd43 | 临时 origin、独立无头 Chromium，键盘、矩形、两语言 | 识别布局转折和拥挤路径 | 22 组，现版四锚、旧模式三锚，619/620 切换。假定快捷点 44 px 在 560/619 裁切，保留名册。已关闭进程及服务 | map-1-input.txt、map-1/result.json | PASS | T2 R15/R21，仅旧 UI，未测新交互 |
| 检查点 K | b43179d | 当前源码及候选规划 | pnpm check、git diff --check、A01，重放与构建不变 | 中途检查 62 文件 574 项，最终按同一规则另留完整输出和逐项差异 | mid-check-1/commands.log、final/commands.log | PASS | T0，固定归档另核 |
| 独立审查 | b43179d | 本次候选尚待固定目标 | T4 在完整 git archive 独立提交报告 | 本目录只含 T0 证据，不判 G0 | 本目录 manifest.json，后续报告单独归档 | HOLD | T4 对新目标复核，T0 登记裁决 |
| M6 产品 | b43179d | R10 以后、迁移 Worker、S4–S7、B01、G1–G5 | 按后卡实测 | 未实施，未启动种子、性能批或 P01/P02 | ../../../../../docs/M6_ACCEPTANCE.md | 未测 | 按任务卡分期 |

D057 的早期外测延期、非阻塞、未执行。保留旧结论和原始失败。本目录不重跑 Phase 2 正式经营与 VF5。真实设备、系统 200% 字号、动态各分支、整体 Visual Freeze 和真实 DSH 仍分别举证。
