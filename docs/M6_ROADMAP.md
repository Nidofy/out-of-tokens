# M6 Revision 2 路线图与任务台账

> D082（2026-12-26）用户明确豁免本轮真人 P01、P02 等试玩，授权独立子代理只读复核固定提交。仅修订 G1、G4、G5 的真人参与条件。P01 工程对照、版本隔离、设备和性能证据、T4 审查保留。R52 记为豁免未执行，参与人数为零，不填原话或复玩率，不能据此宣称已验证玩家理解与体验。

**2026-12-25 · [D065 契约补遗](M6_DECISIONS.md)已签收。** R10、[R11 固定修订 a3f3ae6](../harness/reviews/m6-r11-a3f3ae6-packet.md)、R12 审查修订与 [R13 候选 098abb6](../harness/reviews/m6-r13-098abb6-packet.md)已完成本地验证。098abb6 来件为 HOLD，D078 修订 b0fa06b 复验通过，D079 已接入 R14 显式 full 入口。D080 登记两份独立 PASS 和 P3 修订。D081 在独立 Web 启用 office-2-city-v2。[R12 证据](../harness/m6/R12/a3f3ae6/content-01/summary.md)。[R11 证据](../harness/m6/R11/b95eed3/owners-03/summary.md)。[R10 证据](../harness/m6/R10/df87a9f/summary.md)。S6“另列二期”只保留后续商业线索，不增加本合同承诺量。按[任务卡](M6_CODEX_IMPLEMENTATION_TASKS.md)分阶段复验。

2026-12-25 **R12 审查修订通过。** 独立来件通过 004d9b2。已修正字段隔离、计价边界与双语排版，53 项定向、701 项全检通过。下一步 R13 领域交易，生产开关关闭。 [证据](../harness/m6/R12/43c14ca/followup-01/summary.md)。

2026-12-25 **R13 第一步领域交易与保底通过本地检查。** 交易、时钟、两期邀请与合同生效已接入，生产关闭。下一步为原版验证与迁移。 [证据](../harness/m6/R13/b5fc7bc/transactions-01/summary.md)。[入口 b5fc7bc](../harness/reviews/m6-r12-b5fc7bc-packet.md)。

2026-12-25 **R13 第二步原版重演与显式 v2 转换通过本地检查。** 两版各五条真实格式合成档通过复现。Chrome 离线四组与 Node 一致。728 项通过，迁移闭包 933,056 B 全延后，核心 6,072,495 B。下一步为第三步平台与旧竞标入口核对，生产仍关闭。 [证据](../harness/m6/R13/5c2a8e3/migration-02/summary.md)。[入口 5c2a8e3](../harness/reviews/m6-r13-5c2a8e3-packet.md)。

2026-12-25 **R13 第三步平台候选通过本地检查。** 候选前缀 1,031 项逐步相等，入城首公告独立对照。731 项通过。下一步串行复核 T4-R01-06，Web 入口单独提交。生产关闭。 [证据](../harness/m6/R13/443fd8f/platform-03/summary.md)。[入口 443fd8f](../harness/reviews/m6-r13-443fd8f-packet.md)。

2026-12-25 **R13 第三步 Web 旧竞标入口独立回退点。** 六组中英文 Chrome 验收与 731 项全检通过。下一步串行核 CLI，未启用生产。 [证据](../harness/m6/R13/c3a494e/web-gate-03/summary.md)。[入口 c3a494e](../harness/reviews/m6-r13-c3a494e-packet.md)。

2026-12-25 **R13 第三步 CLI 分流与候选集成本地通过。** T4-R01-06 已在 Core、Web 与 CLI 分流。735 项全检和三端包清单通过。下一步固定候选供独立审查。 [证据](../harness/m6/R13/5c3c7ba/cli-gate-03/summary.md)。[入口 5c3c7ba](../harness/reviews/m6-r13-5c3c7ba-packet.md)。

2026-12-25 **R13 审查修订。** 098abb6 收到 HOLD。1 项 P1 与 4 项 P2 有反例和修订，P3 已校正文档、分步预览与排序，体积跟踪归 R15。36 项定向、748 项全检通过。下一步在新提交复验后接 R14 显式 full 入口，Web 默认保持 office-2。 [证据](../harness/m6/R13/21f3193/followup-01/summary.md)。[入口 098abb6](../harness/reviews/m6-r13-098abb6-packet.md)。

2026-12-25 **R13 [b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md) 固定提交复验。** 748 项全检、36 项定向、两版离线迁移、三端兼容和旧入口隔离通过。按来件与用户指令进入 R14，在显式 full 配置使用新版城市规则。Web 默认仍为 office-2。 [实测](../harness/m6/R13/b0fa06b/record-01/summary.md)。

2026-12-25 **R14 完整战役命令行通过本地检查。** 在 b0fa06b 复验后以 `sim:city play/replay --profile full` 启用 office-2-city-v2。旧入口保留加载前缀。四条轨迹、110 条命令在 Node 与隔离 Chrome 对齐，58 项定向、760 项全检通过。[试玩与重放](../harness/m6/scenarios/README.md)。Web 默认、DSH、五策略与历史门禁不变。未启动 R15。 [证据](../harness/m6/R14/eb1a0a4/cli-01/summary.md)。[入口 b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md)。

2026-12-25 **R14 [719efa2](../harness/reviews/m6-r14-719efa2-packet.md) 固定提交复验。** 760 项全检、58 项定向、四条 CLI 轨迹的 110 条命令在 Node 与 Chrome 逐步比对通过。两版来源均保留原始前缀。[试玩与回放入口](../harness/m6/scenarios/README.md)。本地检查点完成，下一张为 R15，尚未启动。生产 Web 仍用 office-2，G1 未判定。 [实测](../harness/m6/R14/719efa2/record-01/summary.md)。

2026-12-25 **R13 修订和 R14 收到独立 PASS，三项 P3 已修订。** 来件覆盖 b0fa06b 与 719efa2，无 P0–P2，原 HOLD 全部关闭。完整战役的派遣简写支持到六人，领域照常判定资格。新增输出预检和中文反馈。17 项 CLI 与 763 项全检通过。X04 留在 R15。 [证据](../harness/m6/R14/fd95b28/followup-01/summary.md)。[入口 719efa2](../harness/reviews/m6-r14-719efa2-packet.md)。

2026-12-25 **R14 [01fef42](../harness/reviews/m6-r14-01fef42-packet.md) 固定提交复验。** 三项 P3 定向复验通过，完整战役仍与旧入口隔离。下一张 R15。 [实测](../harness/m6/R14/01fef42/record-01/summary.md)。

2026-12-25 **R15 独立 Web 城市闭环本地验证通过。** 第 2 章起通过园区或原委托工作台进入名册。已核尽调与跳过、投标、听证、签约派人、交付回信、落标和拒签。两版旧档受保护。766 项全检、102 项定向通过，离线成功路线与 CLI 逐命令一致。R16 未启动，G1 未判定。 [证据](../harness/m6/R15/4d521b0/web-01/summary.md)。[入口 01fef42](../harness/reviews/m6-r14-01fef42-packet.md)。

2026-12-26 **R16 独立审查修订已固定至 [5692ff4](../harness/reviews/m6-r16-5692ff4-packet.md)（归档 [T4 报告](../harness/reviews/m6-r16-7b2199c-t4.md)，G1 仍维持 HOLD）。** 针对 `7b2199c` 审查来件的 3 项 P2 与 2 项 P3（`R16-T4-01`~`05`）逐项收口：主工作树 114 份 `w/mixed` 跟踪文件归一化纯 LF（并在 `5692ff4` 独立分离工作树实测 `verify.mjs` 全绿）、受控 `SafeImg`/`CrewPortrait` 延后表情 404 回退核心默认头像并杜绝复用节点隐身、S5 复用 `defaultMemberMode` 同步纯云端模式并补单槽双人 0 产出预警、S6/S7 接入 `happy` 表情/实际履约伙伴/`50 WP` 动态页头/单次落印动效、实装 S5 方案定位与报价分段按钮并同步升级 `surface.mjs` 选择器、`390×844` 顶栏收敛单行 `57px`。79 文件 768 项全检、两组严格 `tsc`、R16/R15 对抗探针、108 格布局、10 张实拍与全套回归全绿，`coreAssets = 6,194,194 B`、新增美术 0 B。待 `5692ff4` 独立复核与真人 P01 盲测后再裁决 G1。 [修订证据](../harness/m6/R16/7b2199c/followup-01/summary.md)。

2026-12-25 **R16 零字节美术与体验收口、P01 工程对照本地通过（G1 待真人试玩与 T4 独审）。** 在 `36069f2` 基础上完成既有美术零字节挂载、紧凑顶栏与深色地图打磨，完成两单初始四人/专长双路径、单决策翻转、Kimi/双人贡献对照（含 `qwen+mistral` 0 WP 空挂记录）及 9 条 CLI 重放校验；768 项全检、108 格布局、16 张有图/无图视觉实拍与全套回归通过，新增美术 0 B。真人 P01 与 T4 独审尚未完成，G1 未判定。 [R16 证据](../harness/m6/R16/36069f2/integration-01/summary.md)。

2026-12-25 **R15 独立审查 HOLD 修订通过本地复验。** 针对 `2c0fc67` 来件的 `R15-T4-01`（P1 旧自动档保护绕过）、`02`（迟交表扬信）、`03`（原始错误码与纯云端空模式）、`04`（`held` 态静默载入）、`05`（工作树 CRLF/LF 清单差异）与 `06`（`written` 守卫与文案/角标）已完成修复与 4 组浏览器对抗复验；767 项全检、两组严格 `tsc`、全部 R15 浏览器回归与 LF `verify.mjs` 通过。进入 R16。 [修订证据](../harness/m6/R15/2683cf9/followup-01/summary.md)。

2026-12-25 **R15 视觉风格止血修补与 R16 视觉范围扩容。** 按 R15 视觉审核修复 4 项 P1：将 `city.css` 全量迁入 `@layer ui2-modules` / `ui2-responsive`、修复 E06 保底直签卡 `.metro-invite` 浅色模式白底白字（1.11∶1 → 13.18∶1）、统一算力城顶栏与入口配色至暖胡桃/米纸/黄铜体系并恢复 VF2 无衬线标题与 VF-05 双环焦点、补齐报价人民币换算与 `ProtectOriginal` 主/危险按钮层级；同时按用户裁决将零字节既有美术复用（客户圆章、同行徽章、36 情绪差分、`stamp-seal-crest.webp` 火漆章）与紧凑双层顶栏、`Icon` 矢量图标等视觉收口纳入 R16（G1 前）。

2026-12-25 **R15 [2c0fc67](../harness/reviews/m6-r15-2c0fc67-packet.md) 固定提交复验。** 766 项全检、102 项定向及四条 Web→CLI 路线通过，双版本旧档保护和离线重演通过。独立 Web 核心 6,177,191 B。待独立复核，R16 未启动，G1 未判定。 [实测](../harness/m6/R15/2c0fc67/record-01/summary.md)。

[规划入口](M6_PRODUCT_SPEC.md)　[详细任务和启动 Prompt](M6_CODEX_IMPLEMENTATION_TASKS.md)　[验收矩阵](M6_ACCEPTANCE.md)

历史交接（2026-12-15）。**Phase 2、R00、R01、G0 PASS。R10 READY，未开工。** 产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`，[Phase 2 固定签收](../harness/reviews/phase2-close-572bb80-packet.md)，原规划 d4c49e9。[R00 基线](M6_BASELINE.md)、[两轮处理记录](M6_DECISIONS.md)、[验收矩阵](M6_ACCEPTANCE.md)。本轮按 D064 交[开工单](M6_CODEX_IMPLEMENTATION_TASKS.md)即止，未写 M6 产品。

| 决策 | 允许开展的工作 | 结束条件 |
|---|---|---|
| 执行方式可采用 | 用用户指定的 6.3 Astra Persistent 按任务卡持续推进。每次恢复先核最新 SHA、证据和工作区。T0 统一集成，T4 独立复核 | 模型选择与门禁分别记录。本次未切换或启动开发会话 |
| R00 PASS | M05-03 原经济片主门与专项、当前美术适用范围 Web VF5 与候选/基线各 ≥600 秒长驻均通过 | 同一产品 3f9dd43，A01 与[旧轨迹](../harness/m6/R00/3f9dd43/20261215-24ab/before/traces.json)核过，[差异](../harness/m6/R00/3f9dd43/20261215-24ab/before/changes.log)和 P2 见基线。未消耗任何 M6 队列 |
| R01 PASS | 验证新版 Web 旧档路径与包预算、Job.work 与期限、保底状态和投影，复算负载边界、角色节律及报价，核 S4–S7 范围 | T4 对 8f6f6d7 的独立复审通过。若上游改变依赖，对受影响部分重审 |
| R10 本地通过 | A01、A02、A04、A09 关闭态与隔离验证通过。开发版本 0.17.0-dev.r10，城市与保底均未启用 | 见 [D066](DECISIONS.md)。[独立来件](../harness/reviews/m6-r10-ad96776-t4.md)无 P0/P1。D067 另验 P2、P3。用户授权 R11 |
| R11 本地通过 | [固定实现 d16a244](../harness/reviews/m6-r11-d16a244-packet.md)，纯提取独立提交，人员互斥、样机同池、参考产能和恢复一致性通过 | [R11 证据](../harness/m6/R11/b95eed3/owners-03/summary.md)。[R11 修订](../harness/m6/R11/12fddfe/followup-01/summary.md)通过，[R11 固定修订 a3f3ae6](../harness/reviews/m6-r11-a3f3ae6-packet.md) |
| R12 本地通过 | [R12 固定实现 004d9b2](../harness/reviews/m6-r12-004d9b2-packet.md)，独立内容 city-v1，2 客户、2 同行、3 定位、两张公告和非城市保底。[S4–S7 双语样例](../harness/m6/R12/a3f3ae6/content-01/cards-final.md) | [R12 证据](../harness/m6/R12/a3f3ae6/content-01/summary.md)。[审查修订 b5fc7bc](../harness/reviews/m6-r12-b5fc7bc-packet.md) 已本地通过，通用引用校验按 R20 处理 |
| R13 修订独立通过 | [原候选 098abb6](../harness/reviews/m6-r13-098abb6-packet.md) 收到 HOLD。[修订 b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md) 完成交易、保底、双版验证、v2 与平台投影复验 | 748 项全检通过，生产核心 6,090,443 B，旧引擎对核心贡献 0 B。X04 体积观察交 R15 |
| R14 独立通过 | [固定提交 719efa2](../harness/reviews/m6-r14-719efa2-packet.md)，显式 full 使用 office-2-city-v2。默认内容与五策略不变 | 760 项全检，58 项定向。两版来源各 8 个阶段、四条轨迹和 110 步双端比对通过。独立审查 PASS，三项 P3 见 D080。 |
| R15 修订本地通过 | [固定提交 2c0fc67](../harness/reviews/m6-r15-2c0fc67-packet.md) 收到 HOLD（`R15-T4-01`~`06`），已连同视觉止血一并完成修订与对抗复验 | 767 项全检、两组严格 `tsc`、4 组对抗探针、全套 R15 回归与 LF `verify.mjs` 全绿，待 T4 复审并推进 R16。 |
| R16 修订固定 `5692ff4` | [固定复核包 5692ff4](../harness/reviews/m6-r16-5692ff4-packet.md) 与 [7b2199c T4 报告](../harness/reviews/m6-r16-7b2199c-t4.md)，闭环 `R16-T4-01`~`05` 并实装 S5 分段按钮与选择器升级 | 768 项全检、108 格布局、R16/R15 对抗探针、10 张新实拍与独立分离快照 `verify.mjs` 通过，新增美术 0 B；待 `5692ff4` 独审与真人 P01 后再判 G1。 |

按 [D057](DECISIONS.md)，第 0–1 章 5–10 人外部盲测延期、非阻塞，未执行。任何阶段都不等待这批玩家。后续 P01 内部切片与 P02 中后期形成性测试保留各自用途。本表只约束 M6。[Phase 2 执行 Prompt](PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md) 单列平衡和性能工作。真机字号、完整动态与真实 DSH 分项留证，不作为 Web 规划前置。

**G0 裁决**　固定目标 [c9075f7df644222d39292dabd894723f03facf58](../harness/reviews/m6-g0-c9075f7-packet.md)。[8f6f6d7 复审包](../harness/reviews/m6-r01-8f6f6d7-packet.md)和[独立报告](../harness/reviews/m6-r01-8f6f6d7-t4.md)已确认五项闭环。[D064](DECISIONS.md)与[复核汇总](../harness/m6/G0/8f6f6d7/evidence-24ab/summary.md)只签开发前提。T4-R01-06 为 P2，R13 开工前 T0 核[第 9 节限定范围](M6_DECISIONS.md)，T2 关闭手账旧收费入口，T3/T1 保留旧夹具和新拒绝配对。R15/G1 再验。当前旧版路径不动。

**R01 首评 FAIL**　[4463d0e 定点包](../harness/reviews/m6-r01-4463d0e-packet.md)与[独立报告](../harness/reviews/m6-r01-4463d0e-t4.md)。1 项 P1 阻断 R10，另 3 项 P2、1 项 P3。[D063](DECISIONS.md) 与[分项处置](M6_DECISIONS.md)登记更正和责任，含[原始字节入口及复算](../harness/m6/R01/4463d0e/t0-delta-24ab/summary.md)。当时判定 G0 HOLD，后由 D064 对修订目标另判。

**R01 首次送审记录**　上游目标 [b43179d](../harness/reviews/m6-r00-b43179d-packet.md)，记录提交 ab61779。A02 原轨迹、A03 原证据及预期、当前公开边界、合同精度和旧版园区见 [T0 证据](../harness/m6/R01/b43179d/contract-24ab/summary.md)。七份输入和两轮 ID [按行列出](../harness/m6/R01/b43179d/contract-24ab/sources-1/result.json)。现版引用与游标缺口由 T1 R10 首测，历史 850‰ 反例及角色集中风险由 R30/R50 复验。D062 送审不代签。当时的 R10 草案已在上方交接单更新。

## 1. 与现有路线衔接

[主路线](ROADMAP.md) 的 M05-03、同版当前美术 Web VF5 和双侧长驻按 D061 收口，7001–8000 已消耗，关闭旧产品批次。未达项保留原负责人和原口径。凡要动尚未放行的视觉、工位和真实 DSH 路径，先核其具体范围，不把单项通过当整体 Visual Freeze。M6 不抢先改这些基线。Phase 3 的第 2–4 章旗舰项目通过模板与履约证据接入，新增强制章节任务须另做可达性评审。

时间为 Phase 2 放行后的估计窗口，按出口证据推进。若首玩要返工或新基线变化，后面顺延，不按日期自动放行。

| 阶段 | 窗口 | 任务与责任 | 交付及出口 | 现状 |
|---|---|---|---|---|
| M6.0 | 准备期及第 1 周 | R00、R01，T0 + T4 | 固定产品 SHA、旧轨迹、预算、范围、最小规则与契约。G0 | R00、R01、G0 PASS |
| M6.1 | 第 2–3 周 | R10、R11、R12、R13、R14、R15、R16 | 两客户两同行、三定位、尽调、制作、简答、签约、交付或失败。完整 CLI 与真实 Web 名册、旧档迁移 Worker、内容校验、升级离线抽检与 R16 零字节美术/顶栏视觉统一。G1 | R10–R16 工程、视觉与 P01 对照本地通过，待真人 P01 试玩与 T4 独审后裁决 G1 |
| M6.2 | 第 4–5 周 | R20、R21 | 完整 6+4、趋势、经营压力、直签、救火与分包来单、三街区与等价名册，默认零新图。G2 | 等 G1 |
| M6.3 | 第 6–7 周 | R30、R31 | 三档投入、弹性报价、最多三轮与多阶段合同、分项解释、队伍预设。G3 | 等 G2 |
| M6.4 | 第 8 周 | R40 | 自主商机、搭档故事、两类有限复用、五种经营倾向与章节回归。G4 | 等 G3 |
| M6.5 | 第 9–10 周及必要复验 | R50、R51、R52、R53 | 未见样本、真人盲测、回放及兼容、离线与性能、独立审查、Web 发布候选判断。G5 | 等 G4 |

## 2. 依赖与文件所有权

```text
R00 + R01 → G0 → R10 → R11 ─┐
                     → R12 ─┴→ R13 → R14 ─┐
                                   → R15 ─┴→ R16 → G1
G1 → R20 → R21 → G2 → R30 → R31 → G3 → R40 → G4
G4 → R50 + R51 + R52 → R53 → G5
```

- T0 为唯一集成人，管理契约、变更顺序、公共脚本、版本清单、状态与审查包。T1 独占 core、platform、persistence 和命令覆盖表。T2 独占 Web。T3 独占内容、Schema、CLI 与新情景数据。T4 对固定 SHA 只读。角色可以由当前环境分次承担，自测不能签成独立审核。
- 同时写代码只允许在独立 worktree 和互斥路径进行。同一任务含多包时按任务卡先交数据与类型、再接领域、最后接消费者。没有独立工作树时串行执行。不得在当前目录并发修改 Command、CampaignState、资源分配器、rulesHash 或相同的测试文件。
- R12 的 Web 草图可按冻结样例与 R11 并行，正式接线只用 R13 实际接口。R14 与 R15 分别交 CLI 与 Web 证据。R50/51/52 可并行准备，正式设备性能采样独占机器和前台窗口，不能与构建或跑批同时进行。 R13 按交易与保底、旧版验证与 v2、平台和内容三个子检查点串行推进，R20 重新开放合同与内容接点，R30 复用同一有效条款。R13/R15/R21 的包分类权限受 X04 约束。G1–G4 的 U02 只及桌面与模拟移动，G5 按平台分判。
- 每阶段先做可运行检查点、再记录目标 SHA 和审查包。G0–G5 均由 T0 汇总 T4 结论和未通过项。硬失败修复产生新 SHA，只重测能明确界定范围的受影响证据。跨包规则变化需完整重放与经济复核。

## 3. 失败时如何缩小范围

| 风险信号 | 本阶段动作 | 可以保留到以后 |
|---|---|---|
| 盲测看不懂中标和签约之别，或不愿再投 | 回到两家客户，修正首单、回执、沉没成本与普通单对照，保留旧反馈 | 全部地图、更多题与新素材 |
| 调查成为固定税或全员外派压倒休息 | 增加公开信息、限制重复收益，重跑情报三分叉与温暖路线 | 额外调查种类与自动活动 |
| 签约、存档或迁移无法对账 | 停相应集成，最小化命令轨迹，修正共享计费或版本映射 | 模型、表现层扩容不可掩盖错误 |
| 性能或离线越线 | 优先拆展示资源、限制历史与重绘，保留规则、回执及保存入口 | 新画、装饰动效与所有可选生成 |
| DSH 兼容性仍阻塞 | 明确只评 Web 范围，保留 DSH 构建及契约回归，单列未验证项 | 真宿主发布随原平台路线，不通过伪改版本解锁 |

**后续队列**　0.17.x 的联合投标、主动外包、专属长期合同、重大终验、资产深化。M7 的自主产品、发布会、维护收入及更完整无尽生态。训练模型、HMM 与 WASM 均需另立实验，输入使用隔离样本，采用前须相同场景优于规则基准、公开可解释、跨端一致且预算达标。它们没有本次实施任务，不纳入 G5 的分母。

2026-12-26 **G1 [2a11c61](../harness/reviews/m6-g1-2a11c61-packet.md)**。依据 [5692ff4 独审](../harness/reviews/m6-r16-5692ff4-t4.md) 与 D082，G1 工程 PASS。P0/P1 为零，新增 1 项 P2、2 项 P3，报价回显归 R31、头像重试归 R21、对比度记录已校正。进入 R20。

2026-12-26 **R20a · 扩展内容表**。city-v2 以独立输入扩展原切片，校验六客户、四同行、三街区、双语回信和经营参数。20 项新反例先失败，接线后两套 E01 共 60 项通过。沙箱内 DSH 回环 EACCES 三项，授权复跑 pnpm check 全部 788 项通过。尚未切换 Web 或 CLI 默认内容。

2026-12-26 **R20a [2ba3521](../harness/reviews/m6-r20a-2ba3521-packet.md)**。规则指纹 182fd13d0badf261b310644525e73f76c1ac15264ff3e2ee9d5f5832d1900f00，office-2-city-v3 独立输入。60 项 E01 与 788 项全检通过。

2026-12-26 **R20b · 市场与履约**。入城及三个不同时点的 112 槽预告与公告、四家同行封存、外区维护、压力、客户拜访和同行调研、三种固定来单接入独立内容。13 项市场测试、严格类型和 801 项全检通过。139 入城原探针误限所有在手维护单合计一份，已按自然周核对每周唯一来源。生产入口仍为切片。

2026-12-26 **R20b [5853b03](../harness/reviews/m6-r20b-5853b03-packet.md)**。从 126、139、140 槽运行各 112 槽，核对预告、负载与投标封存。4/40、10/40、10/80 合同违约净扣 99.60、267.68、133.84。13 项市场用例和 801 项全检通过。

2026-12-26 **R20 · Web、CLI 和旧档验证切换至同一规则**。独立 Web 与 full 入口启用 office-2-city-v3，DSH 沿用 office-2。老版本显式转换的两种目标同步，原切片严格拒绝。4 条合成路线共 110 步在 Node 与 Chrome 159 逐命令一致。801 项全检通过。R21 接三街区和多类情报。

2026-12-26 **R20 [8d38153](../harness/reviews/m6-r20-8d38153-packet.md)**。31、18、19、42 步四路合计 110 步，Node 与 Chrome 159 一致。全检 801 项。市场原始记录见 R20b。G2 待 R21 与独审。
