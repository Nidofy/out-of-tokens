# M6 Revision 2 基线核查与复现

## 当前 R00 · 2026-12-15 · T0

**R00 通过。R01 与 G0 已在 [D064](DECISIONS.md) 另行签收。** 固定产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`，Phase 2 签收 `572bb80db6e57b6904eaee4c59d71a627ad6adec`，记录 `2f2c5a2ee202688f6c113eefde8bfdeeedeed3b6`。规划参照 `d4c49e96878dcac5994a985854d982f255b84a22`，早于 D057。下文关于缺项和 2f86516 的记载为历史。[签收包](../harness/reviews/phase2-close-572bb80-packet.md)、[R00 原始检查](../harness/m6/R00/3f9dd43/20261215-24ab/before/commands.log)、[A01 控制台输出](../harness/m6/R00/3f9dd43/20261215-24ab/before/planning.log)。

| 版本与依据 | 结论 |
|---|---|
| Node 24.16.0、pnpm 11.25.0、引擎 0.16.4 | 产品、签收及入卡工作树的 1,427 个输入用 [Git 和文件摘要](../harness/m6/R00/3f9dd43/20261215-24ab/before/product-tree.json)核过。相对 0.16.0 有 [21 个文件](../harness/m6/R00/3f9dd43/20261215-24ab/before/changes.log)，仅 Core 的经营、预览、版本，Web 音效、场景及提示，CLI 展示及回归。无规则数据、资产、存档包、宿主协议、策略、报表或依赖变化 |
| 完整战役 office-2 | contentHash `6283241d09978cf0339d87eae3de32f6da34dcd95c61e3b05497010d3fcd8116`，rulesHash `20aad5da350fdaa420786d8c4c9afc474294421712aecea8613212bc6943b067`。Node/Web/DSH 一致。完整战役只证程序回归与所列回放 |
| 经济片 m0.6-1 | contentHash `0c7a07d2829482d1efbd42f122946815ca551c4c00aea7da8cf96cd6a29a727d`，rulesHash `1ea392af9c8599dbb182e10ff283082353fb18ef8b162c66d8723a8ccb5689bb`。仅用于原 M05-03。两套指纹各自在新旧引擎不变，不能单凭指纹放行跨版命令 |
| A01 | 独立 [W3](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-3f9dd43-24ab-local-store/check.log) 与 [签收归档](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-572bb80-24ab-local-store/check.log) 均 62 文件 574 测试。三段基线 12、21、14 行与 44 行算例复现，首段差异明列，非同版直读许可。原四段与历次报警保留 |
| 依赖与发布 | [只读检查输入](../harness/m6/R00/3f9dd43/20261215-24ab/modules-1-input.txt)和[模块图与逐项结果](../harness/m6/R00/3f9dd43/20261215-24ab/modules-1/result.json)。7 个应用及包、137 个 src 文件静态入口核查。以不落盘的生产构建记录主图 947、体验 130、编码 24、风味 20 个模块。跳过写盘的 offline-build，24 个内存产物的文件名和内容逐个等于正常构建。核心包外部导入 0，Web 图中无 Node、开发夹具或训练路径，Zod 由 Content 的 browser/presentation 引用 |
| 包预算 | [357 件逐文件清单及缓存键](../harness/m6/R00/3f9dd43/20261215-24ab/before/build.json) `oot-alpha-97dc09de0703`。入口 700,378 B，体验、编码、风味 Worker 分别 433,061、56,418、2,181 B。核心 5,941,975 B（比入场 +1,625 B），距 8 MiB 余 2,446,633 B，距 6 MB 余 58,025 B。旧引擎迁移专用包尚不存在 |
| 离线 | [生产 UI](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-offline/verdict.json)与[双标签缓存、IndexedDB 和版本诊断](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/verdict.json)。测试 origin 内核对 357 件，断网冷刷新、删块后重试。另以真实 SW 更新清旧，缺一张图时须联网修复。双版 API 测试注入只在内存，不能证明 M6 旧档 Worker 已存在或可离线加载 |

按 [D057、D061](DECISIONS.md)，早期外测不入分母。R00 不消耗任何种子或性能批，按只读原件和同 SHA 等价性判定。产品身份、协议、数据或生产入口变化须先重核依赖。下一实施轮的写入范围按[已复审开工单](M6_CODEX_IMPLEMENTATION_TASKS.md)执行。

## R01 · A02/A03 锁定输入与映射预期

**历史价格探针的复现**　[首评](../harness/reviews/m6-r01-4463d0e-t4.md)发现 4463d0e 包中展示用文本比原件少一个末尾 LF，直接读展示版会在外层源哈希处失败。改用[原始字节入口](../harness/m6/R01/4463d0e/t0-delta-24ab/old-850-original-input.txt)校验并解压留档，命令及断言见[复验表](../harness/m6/R01/4463d0e/t0-delta-24ab/summary.md)。外层退出 0、历史子程序退出 0、850‰ 全局替换子程序触发原断言退出 1 才是已复现。

[原引擎轨迹](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json)、[0.16.4 全量命令及状态](../harness/m6/R01/b43179d/contract-24ab/before/traces.json)、[复核输入](../harness/m6/R01/b43179d/contract-24ab/historic-1-input.txt)和[逐前缀索引](../harness/m6/R01/b43179d/contract-24ab/historic-1/result.json)均使用 office-2。序号计执行完成的命令数，0 为初态。每行含原命令文本、哈希、事件、原状态与投影哈希、board/event/quality/clarify 游标、两类流水哈希。下表为定位入口。按 ID 比对时先核 commandsHash，再从首个分歧的前一状态缩小。严禁按版本字段之外的变化重新生成期望。

| 测例 | 输入与长度 | 固定检查点 | 0.16.4 终态 SHA-256 |
|---|---|---|---|
| [build-2](../apps/sim-cli/fixtures/commission-natural-build-2.json) | 种子 2，529 条 | 2 澄清未果，5 成功，7 槽 0 挂 format，8 选择至 1，16 槽 4 刷五单，112 槽 28 周结，171 槽 42 返工，235 槽 56 晋章，529 槽 126 到第 2 章 | `e4c857f5740f8a286e53939bbdb1d0989cbabc651e9a54587782947314a9ac04` |
| [guide-1](../apps/sim-cli/fixtures/commission-natural-guide-1.json) | 种子 1，419 条 | 2 澄清成功，7/8 事件结槽，10 未果，15 刷单，109 周结，198 返工，226 晋章，419 槽 98 到第 2 章 | `8a0f2eb01f94a2f413558657aed15c50e218e5cecaf590232bf376c2e9099c02` |
| restart | 种子 3，80 次 advance、restart、advance | 81 重开第 2 局回槽 0，82 到槽 1，原周结不重收 | `1a86dbf82c04685383f3d5047fabb8196a4c5fcfda081e045e4cc58c778cf1bb` |

1,030 条命令加 3 个初态，原始状态 1,033 个哈希因引擎版本不同而变化。逐步只剔除 engineVersion/contentVersion，状态、事件、四流和流水差异 0。另把每步版本换回原标识即还原对应原哈希。没有验证所有可能的加班路径。R10 在未启用的 office-2 必须复现全段。R13 启用后另验第 2 章创建 city 的**那条命令之前**整段等值，启用命令的显式新字段、城市事件和后续轨迹单列。严禁从启用前的差异中再剔除字段。

### A03 · 原件可见事实

- 在 build-2 后追加 `campaign/bid`，target=budget。124-2 胜再 accept，124-1 负后 accept 返回 NOT_POSTED。均扣 60 一次，重复投 BID_LOCKED。严格存取保留胜负、已完成 [0,1]、incubator 的 build 路线和四个步骤 ID、office revision=1、7 件含 4 桌、nextId=8。两条完整日志的保存和重放指纹在 A03.outcomes。旧 v1 摘要重建后均槽 0、bids=[]、projects={}、office revision=0，不能用缺失数据补造胜标或交付。
- [浏览器双版](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/verdict.json)严格同版恢复与 Node 等值，交叉拒绝。针对已经从缺失 bids 的 baseSnapshot 开始的合法旧局，只有可复演后缀能作为新增成绩。控制夹具仅把章节、声望和网络设到第 3 章边界。原版章目标、VM、命令在有胜时到第 4 章，无胜时 CHAPTER_LOCKED，两版摘要投影后原门均不再满足。此处不证明自然到达第 3 章或 M6 替代路线已能运行。
- 严格 v1 另验种子 3 空走 27 / 55 槽，借 1,000 后存取，再前进一槽。前者扣周费 2,300、利息 50，后者再扣一次旧债 8,000，槽 56 为现金 −6,650、净值 −7,650。旧摘要恢复会丢贷款和旧时钟。负例与重试见[系统 §8](M6_SYSTEM_DESIGN.md)。

### A03 · R13/R15 待实现，不计本版通过

| 输入 | 未来必须观察的结果 |
|---|---|
| 胜标并接单 / 落标，均槽 126 | 现金 6,588.83 / 6,321.73，未清预付 1,078.34 / 811.24，净值同为 5,510.49，扣已发生电费 69.97 后同为 5,440.52。保留 quota=16.92、purchased=0，工位逐件对齐。胜者仅有 legacyWin，败者无，两者均无新履约成绩 |
| 槽 27 / 55 两个同源贷款例 | 继承时结清本金，净额 5,000 / 2,700。无新增业务，下一槽仅按原账期扣周费，后者加旧债。目标现金 2,700 / −7,600，未留贷款不再扣利息，负值按目标危机处理，不提前拒绝正净额来源 |
| 无旧胜的第 3 章 | 完成标记不降章。直升第 3 章先有五单、新保底窗、无教学板。需其余章条件且另有合格普通末期或 major 城市最终交付。直签、救火、分包和公开同判，拒签、获选、预付、未完各期和违约均不足。UI 与两个目标函数及命令同判。G1 只验已开放途径，后续方式按卡补齐 |

## 原始探针及历史基准

**2026-12-15 W3 构建**　在 W2 上优化 Web 舞台。保留[清单变化报警](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-integrated/old.log.stderr.log)。[新清单](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-integrated/manifest.json)仅主入口 +196 B、场景 −102 B，其他内容寻址分块大小相同，非 Web 产品源码组、完整与经济数据、延迟件逐一复核。核心 181 件 5,941,975 B，低于 8 MiB 2,446,633 B，低于 6 MB 58,025 B。延迟 176 件 10,866,142 B，全量 357 件 16,808,117 B。状态与 E5 对应轨迹逐字一致。保留以下历史参照，当前裁决以[台账](PHASE2_LEDGER.md)为准。

**2026-12-15 W2 构建**　在下述 E5 之上仅修 Web 首次输入的音效准备。新清单 [w2-resume](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-resume/manifest.json) 与 [原比较失败](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-resume/verify.log.stderr.log)分开。主入口 699,530 → 700,182 B，关联分块内容寻址改名，大小不变。核心 181 件 5,941,881 B，离 8 MiB 余 2,446,727 B，离 6 MB 余 58,119 B。延迟内容仍为 176 件 10,866,142 B，总量 16,808,023 B。单步状态、engineVersion、两套规则与三端内容见下节 E5。清单和离线可用性分开检查。[Service Worker 实测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-offline-5/verdict.json)在接管时仅有 198 件，[完整覆盖](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-offline-5/cache-progress.json)后才核对全部哈希和离线重载，可见控制器不能证明缓存就绪。删除临时测试 origin 的独立分块后离线失败，联网补取并再次离线可读，委托面板正常。无 M6 旧版 Worker 实装结论。

**2026-12-15 Phase 2 候选差异**　下文 2f86516 的三段探针与输出完整保留。0.16.4 的[原比较失败](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-precheck/verify.log.stderr.log)、[新输出](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-a01/verify.log)和[构建清单](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-recheck/manifest.json)按 [D058](DECISIONS.md) 分列。首段仅第 1、3、4、7 行不同。核心 181 件 5,941,229 B，延迟 176 件 10,866,142 B，全量 357 件 16,807,371 B。入口与三个 Worker 或面板的净增量为 251 + 159 + 35 + 434 = 879 B。其他变名分块大小不变，全部延迟文件逐字节相同。余量 2,447,379 B（8 MiB）和 58,771 B（6 MB 观察线）。第 41 种子首步哈希为 5d9e6be131034ed1e48e171e366bc54c24bc2298917cbe51079ec83015c7196d，仅替换 engineVersion 可还原旧哈希。完整内容与规则指纹未变，说明校验投影只涵盖数据，不能证明结算实现相同。其余两段和定价算例无差异。[复算工具](../harness/phase2/a01-delta.mjs)对两份清单、所有资源及新旧状态强断言。最新裁决看 [Phase 2 台账](PHASE2_LEDGER.md)。

[返回产品规格](M6_PRODUCT_SPEC.md)　[查看兼容方案](M6_SYSTEM_DESIGN.md)　[查看放行条件](M6_ACCEPTANCE.md)

2026-12-14 在本地分支 `codex/m1-foundation` 核查，产品 SHA 为 `2f865162d9c7c657378afb3b7ce6739c87f127a2`。本页只陈述这个快照及标明日期的历史证据。规划文档不改变引擎、内容、历史存档或封存种子。

**2026-12-15 二轮审查时点**　首轮审查针对 0835896，二轮复审针对 bdaeda0。产品仍是上述基线。下文三段独立探针依次核验原版重放、继承损失与展示资源。当时尚缺 R00 外部证据，后续实测见页首。

## 输入和取证顺序

两份用户材料位于本地 docs，原文件均未纳入本次提交。下面的 SHA-256 用于核对来源。决策表完整记录实施取舍，开发者无须依赖原件或聊天记录。

| 输入 | 用法 | SHA-256 |
|---|---|---|
| 《Out of Tokens》M6 扩展项目计划书.docx | 五节原案、协议与三张表，用作逐项追踪基准 | `ac4ecf6cfac86d9e6cd6c3ed950bbe742d16b2726ac2aaf67ea5312fa079a0c9` |
| 《Out of Tokens》M6 扩展项目计划书-初步版.md | §18 定义交付，§3–17、19 确定产品取舍和范围 | `11198ed285438db64e885c68bfb31fe2bee9c640bf544af7547a5c5669f308b6` |

以 [开发约定](../AGENTS.md)、[状态](STATUS.md) 和 [路线图](ROADMAP.md) 的 2026-11-26 条目判断当前优先级。按 [GDD §2、3、6–11、14、16、18](GDD-v0.1.md)、[M0 规则](M0_RULES_FINAL.md)、[M5 规则](M5_RULES.md) 与 [决策记录](DECISIONS.md) 解释意图。实现是否存在看固定源码、测试和构建。早期 [架构说明](ARCHITECTURE.md) 中“未来 platform”已过时，STATUS 后段记录的旧入口不覆盖页首。版本号、源文件名和旧测试通过都不能单独证明玩家体验。

## 已实施的基础

以下路径按仓库根目录解析。源码锚点均在上述产品 SHA，后续版本应按符号重查。

| 范围 | 查到的行为 | 对 M6 的直接影响 |
|---|---|---|
| 纯模拟与事务 | [version.ts](../packages/oot-core/src/version.ts) 为 0.16.0。[model.ts](../packages/oot-core/src/model.ts) 定义 State、Command、Member、Job。[simulation.ts](../packages/oot-core/src/simulation.ts) 的 parse 和 dispatchCommand 校验、复制、失败返回原引用与空事件。board/event/quality 在 state.rng，clarifyRng 在 campaign | 新命令须经过解析和回滚。cloneCampaign 逐层复制，新嵌套字段须补齐 |
| 时钟与事件 | [simulation.ts 的 resolve、advance、choose](../packages/oot-core/src/simulation.ts) 按 absoluteSlot 推进。抽到事件只挂 pending，choose 完成该槽。4 槽一天，前两槽工作，28 槽周结。refill 日更 5 单，posted 有到期清理。tickCampaign、reserveOffice、crisis 在命令尾部执行 | 城市只在真正结槽时推进。公告单独保存，避免日刷误删 |
| 角色、工位与生活 | [campaign.ts](../packages/oot-core/src/campaign.ts) 的 actorScene、livingOccupied、teaAvailable、duo、chat-reply、gift、训练与切版，[office.ts](../packages/oot-core/src/office.ts) 的 requiredFacility、reserveOffice、reserveClarification 以及 simulation.occupied、远征各有检查。第 2/3 章工作位布局上限分别 9/12，实际看已放家具 | 不能假设 12 人永远超席。夜间茶歇有例外，不能把 busyUntil 当唯一真相。巡游展示不决定人员空闲 |
| 调度与费用 | resolve 按工作单顺序及角色职责分配，云端先 quota 再 purchased，本地每槽共享 localCapacity，电费累积至周结。resources 记用量，ledger 记资金。[economy.ts](../packages/oot-core/src/economy.ts) 的 liquidCash 扣贷款及活跃预付 | 禁止第二份算力池、重复扣电费或把预付当利润 |
| 委托与项目 | [jobs.ts](../packages/oot-core/src/jobs.ts) 的 postedJob、accept、assign、review、rework、deliver、自动 breach 及 [settlement.ts](../packages/oot-core/src/settlement.ts) 已处理多阶段、评级、迟交、CRM、预付款、SLA 等。[projects.ts](../packages/oot-core/src/projects.ts) 支持路线路径、重约。完整配置仅第 1 章 incubator | 有多路线执行基础。第 2–4 章旗舰内容尚未配置。不是每次 deliver 都到终态 |
| 章节与旧竞标 | [campaign.ts](../packages/oot-core/src/campaign.ts) 的 chapter 实际调用 [chapterGoal](../packages/oot-core/src/chapter-goal.ts)。[finale.ts](../packages/oot-core/src/finale.ts) 的 finaleGoal 也写了后两章条件。第 2 章起 campaign/bid 选 posted 单，每单一次付 60。budget 需无隐藏且声望 ≥10，boutique 需声望 ≥20 和研究 ≥10，wrapper 需 novice 且无隐藏。胜出倍率 0.85/1.15/1.5，之后另接单，失败 rejected。Web [finale-panel](../apps/web/src/finale-panel.tsx) 展示入口 | 第 3 章判的是曾赢，尚不要求履约。仅改 finaleGoal 会漏掉真实路径。旧对手没有现金、队列和学习 |
| 远征、结局 | finale 第 3 章起，有 8/12/16 槽的三处远征与一次性返程处理，五结局、显式无尽和周挑战。见 [M5 验收](M5_ACCEPTANCE.md) 与 [合成回放](../apps/sim-cli/finale-replay.test.ts) | 合成测试调整了资金、属性、模板，无法证明正式经济通关 |
| 内容 | [Node 加载器](../packages/oot-content/src/index.ts)、[严格 Zod 与引用校验](../packages/oot-content/src/browser.ts)、[Web 组装](../apps/web/src/content.ts) 及 [DSH 构建](../apps/dsh/build.mjs)。完整内容 office-2，12 人 20 版本、114 个模板、64 个事件、60 段故事、21 项软件、12 对搭档、20 条群聊、6 件礼物 | living-m6.json 是现有生活内容。能力为 code/write/reason/create/media/recall，speed 单列，部署看版本 modes。没有“情商”字段 |
| 平台 | [GameSession](../packages/oot-platform/src/session.ts) 暴露 send、view、previewAssignment、存取档。[ExperienceSession](../packages/oot-platform/src/experience-contract.ts) v1 包含时段、活动、解释、建议、体验投影、Worker 快照。[投影](../packages/oot-platform/src/experience-projection.ts) 取交付前质量，可重放重建 | getViewModel 会克隆 campaign 并展开 catalog，workerSnapshot 含完整 State。必须独立构造公开城市视图。检查点快照不能传风味层 |
| 存档 | [shared.ts](../packages/oot-persistence/src/shared.ts)、[Node](../packages/oot-persistence/src/index.ts)、[Browser](../packages/oot-persistence/src/browser.ts) 的 schemaVersion=1，严格读档匹配 engine/content 版本及 contentHash 或合法同 rulesHash，按可选 baseSnapshot 与命令重放核对 stateHash。迁移另验 snapshotHash，重新初始化并继承部分进度 | simulationContent 明列字段且含 version。仅同版本纯文案变更可走规则指纹兼容，新增数值字段不自动进入投影。快照未带 bids、进行中的单、贷款、时钟、RNG 或 pending，无法无损续局 |
| 风味与资源 | [M4 范围](M4_SCOPE.md)、[flavor-panel](../apps/web/src/flavor-panel.tsx)、[worker](../apps/web/src/flavor-worker.ts)、[flavor](../apps/web/src/flavor.ts) 有默认关闭的原创字符 bigram、双语模板与可选台词包。当前每请求新 Worker、id=1、500 ms 终止兜底。地图四锚、6 客户章、36 表情已在包内 | 复用基础，补请求身份和过期丢弃。现有 [Vite 分类](../apps/web/vite.config.ts) 把非 art 文件都算入核心，动态 import 不自动减少 SW 预缓存 |
| CLI 与 harness | [main](../apps/sim-cli/src/main.ts)、[batch](../apps/sim-cli/src/batch.ts)、[replay](../apps/sim-cli/src/replay.ts) 默认 loadContent() 为 m0.6-1，无 campaign。[policy](../apps/sim-cli/src/policy.ts) 五策略，runs 是每策略局数，report 和 --enforce 仍为原门禁。harness 已有 training-v*、validation-v*、m07、m5、product-b-* | 200 × 5 是 1,000 局、200 种子，无法验证中期城市。main 读档后再保存也须透传 baseSnapshot。历史报告留原处 |

## 待验收、未实施和仅有规划

| 状态 | 证据与界限 |
|---|---|
| Phase 1 工程已实施，Phase 2 待验收 | Web 公开试玩优先。依 [D057](DECISIONS.md)，第 0–1 章 5–10 人外部盲测延期且非阻塞。[早期 0/10 表](PLAYTEST_M1.md) 仅供历史查阅 |
| 2f86516 当时 M05-03 为 P1 | [原协议](M0.7_PROTOCOL.md) 的 1–100 训练在当前引擎配 m0.6-1 时，[实测](../harness/m07/phase2-2f86516-training.json)拒绝胜 18/116（15.52%），随机策略破产 33%。[M5 旧记录](M5_RULES.md) 的 34/152 仅作历史对照。7001–8000 已由 Phase 2 原协议消耗，M6 永不复用 |
| 2f86516 当时待 VF5 复验，整体 Visual Freeze 继续 HOLD | [11 月 19 日复验](visual-vcr4-codex-20261119.md) 的 443cd699 有 36 样本及双方约 605 秒，仅 reduced-still。后有 073ca16 美术合流和本次基线。真实完整动态、系统 200% 字号、真机触控、Tier 正式接入等不得从旧结果推断。见 [VF5](VF5_CHECKPOINT.md)、[视觉范围](VISUAL_FREEZE_1.md) |
| DSH 构建存在，实机阻塞 | [M3 工程](M3_ACCEPTANCE.md) 与 [安装记录](experience31/dsh-native-20261118.md) 分开看。manifest 仍要求 0.2.1-rc.5，历史 0.2.2-rc.1 拒装。认证、共存、冲突、卸载待真宿主验收 |
| 未实施 | 此 SHA 无 CityState、动态机构与对手经营、城市外派、PoC、商业答辩、城市预览及合同桥接。既有第 1 章路演、群聊、竞标按钮不能作这些功能的证据 |
| 仅有规划 | Engine 0.17.0、后续联合投标、独立产品、神经策略及 WASM 风味模型。无正式 M6 平衡、性能、产品外审或乐趣结论 |

## 可复现检查

Node v24.16.0，项目锁定 pnpm 11.25.0。仓库根运行 `pnpm check`，本次退出码 0，59 个测试文件、541 项测试通过，含类型、lint、Web 与 DSH 构建。首次沙箱内 Corepack 查询遇到 DNS 失败，切到获准环境执行成功。未运行正式平衡队列、真实用户档案、真人测试或 VF5。

构建后从仓库根进入 `apps/sim-cli`，将以下代码用 `node --input-type=module` 从标准输入执行。只读取构建产物，内存里使用种子 41。最后两项是隔离的转换探针，未改写存档。

```js
import {readFileSync,statSync} from 'node:fs'
import {loadFullContent,loadContent} from 'oot-content'
import {engineVersion,createInitialState,dispatchCommand,chapterGoal} from 'oot-core'
import {hash,hashRules,save,restore,extractMigrationSnapshot,applyMigrationSnapshot} from 'oot-persistence'
const c=loadFullContent(), p=c.campaign, b=loadContent()
const dir='../web/dist/', off=JSON.parse(readFileSync(dir+'offline-assets.json','utf8'))
for(const k of ['coreAssets','deferredAssets','assets'])
  console.log(k,off[k].length,off[k].reduce((n,f)=>n+statSync(dir+f).size,0))
console.log(engineVersion,c.version,b.version,!!b.campaign)
console.log(hash(c),hashRules(c),hash(JSON.parse(readFileSync('../dsh/dist/content.json','utf8')))===hash(c))
console.log(new Set(c.versions.map(v=>v.character)).size,c.versions.length,c.commissions.length,
  c.events.length,p.stories.length,p.software.length,p.living.duos.length,p.living.threads.length,
  p.living.gifts.length,p.projects.map(x=>x.id))
const s=createInitialState(c,41), cmd={type:'advance'}, t=dispatchCommand(s,cmd,c).state
console.log(hash(t),hash(restore(c,save(c,41,[cmd],t)).state)===hash(t))
const u=structuredClone(c)
u.commissions[0].title+='!'
console.log('copy',hash(u)===hash(c),hashRules(u)===hashRules(c))
u.commissions[0].reward++
console.log('reward',hashRules(u)===hashRules(c))
// 人工构造的边界样本，只比较投影，不用于自然通关或存档验收。
const a=structuredClone(s)
Object.assign(a.campaign,{chapter:3,completed:[0,1,2],research:10})
a.reputation=20
a.campaign.hardware.network=2
const win=dispatchCommand(a,{type:'campaign',action:'bid',id:a.jobs[0].id,target:'boutique'},c)
if(win.error) throw Error(win.error)
const z=applyMigrationSnapshot(c,extractMigrationSnapshot(win.state))
for(const x of [win.state,z])console.log(x.cash,x.campaign.finale.bids.length,chapterGoal(x,c).ready)
const h=dispatchCommand(s,{type:'campaign',action:'hardware',id:'compute'},c)
if(h.error)throw Error(h.error)
console.log('capacity',h.state.localCapacity,applyMigrationSnapshot(c,extractMigrationSnapshot(h.state)).localCapacity)
```

本次标准输出如下。copy 两列分别比较完整哈希与规则哈希。最后三行依次为胜标后、进度投影重建后、一级算力购买后与重建后。前两行的三列是现金、胜标记录总数、章节就绪。

```text
coreAssets 181 5940350
deferredAssets 176 10866142
assets 357 16806492
0.16.0 office-2 m0.6-1 false
6283241d09978cf0339d87eae3de32f6da34dcd95c61e3b05497010d3fcd8116 20aad5da350fdaa420786d8c4c9afc474294421712aecea8613212bc6943b067 true
12 20 114 64 60 21 12 20 6 [ 'incubator' ]
689d0027887df54db07d537b474251236b9f9e0d601181add3f4615702095a26 true
copy false true
reward false
4940 1 true
4940 0 false
capacity 200 180
```

首屏清单按文件原始字节求和，5,940,350 B，距十进制 6 MB 只剩 59,650 B。现有 [包测试](../apps/web/package-verification.test.ts) 上限是 8 × 1024² B。在本次构建中，清单内体验、存档编码和风味三个 Worker 入口分别为 432,902、56,383、2,181 B，未将 webworkerAll 共享块计作第四个入口。后续按 X04 逐项比增量。上述 true 只证明 Node 完整内容与 DSH 导出等值、单条命令的 Node 回放等值，不能推导跨浏览器一致或离线可玩。

## 复审补证 · 0.16.0 的继承与引用

2026-12-15 重跑，目录与执行方式同上，各段 JS **各用一个进程**。首行起六列数依次为等级、vllm 开关、实时与重建容量、实时与重建电费。购桌用真实命令，章节、软件开关、大额测试资金、已完成标记、群聊及未知字段为内存夹具。此处直接调用 extract/apply，绕过文件外壳，验证转换的损失范围。资金组从自然新局借款再接首单。没有改真实存档。

```js
import {loadFullContent} from 'oot-content'
import {createInitialState,dispatchCommand,chapterGoal,liquidCash,getViewModel} from 'oot-core'
import {applyMigrationSnapshot,extractMigrationSnapshot} from 'oot-persistence'
const c=loadFullContent(), start=()=>createInitialState(c,41)
function send(s,cmd){
  const r=dispatchCommand(s,cmd,c)
  if(r.error)throw Error(r.error)
  return r.state
}
const project=s=>applyMigrationSnapshot(c,extractMigrationSnapshot(s))
for(const v of [0,1]){
  let a=start()
  a.cash=100000
  if(v)a.campaign.software.push('vllm')
  for(let i=0;i<=5;i++){
    if(i)a=send(a,{type:'campaign',action:'hardware',id:'compute'})
    const b=project(a)
    console.log('compute',i,v,a.localCapacity,b.localCapacity,a.electricity,b.electricity)
  }
}
const s=start()
s.campaign.chapter=2
const t=send(s,{type:'office',revision:0,items:[...s.campaign.office.items,
  {id:'new:1',kind:'basic',slot:'work-4'}]})
for(const x of [t,project(t)]){
  const items=x.campaign.office.items
  console.log('office',items.length,items.filter(i=>i.slot?.startsWith('work-')).length,x.cash)
}
const a=start()
a.campaign.chapter=1
a.campaign.projects.incubator={completed:true,history:[]}
for(const x of [a,project(a)])console.log('incubator',chapterGoal(x,c).requirements.find(r=>r.id==='incubator').met)
const b=send(start(),{type:'loan',amount:5000})
const f=send(b,{type:'accept',job:b.jobs[0].id})
for(const x of [f,project(f)])console.log('funds',x.cash,x.loan,x.jobs[0].advance,liquidCash(x))
const m=start()
m.campaign.chapter=3
m.campaign.chatLog={fixture:0}
const n=extractMigrationSnapshot(m)
console.log('snapshot',Object.keys(n.campaign).sort().join(','))
console.log('opening',project(m).jobs.map(j=>j.template).join(',')===start().jobs.map(j=>j.template).join(','))
m.campaign.city={sentinel:1}
const vm=getViewModel(m,c)
console.log('aliases','clarifyRng' in vm.campaign,vm.campaign.city===m.campaign.city,
  send(m,{type:'loan',amount:1}).campaign.city===m.campaign.city)
```

```text
compute 0 0 120 120 0 0
compute 1 0 200 180 0 20
compute 2 0 800 240 0 40
compute 3 0 3000 300 0 60
compute 4 0 10000 360 0 80
compute 5 0 24000 420 0 100
compute 0 1 120 160 0 0
compute 1 1 200 220 0 20
compute 2 1 800 280 0 40
compute 3 1 3000 340 0 60
compute 4 1 10000 400 0 80
compute 5 1 24000 460 0 100
office 6 4 4820
office 5 3 4820
incubator true
incubator false
funds 10273.9 5000 273.9 5000
funds 10273.9 0 0 10273.9
snapshot chapter,chapterZero,completed,ending,endless,hardware,recruited,relations,research,software,souvenirs,subscription,unlocked
opening true
aliases true true true
```

- 12 格仅 0 级未装 vllm 一格同时满足两项。升级表见 campaign.ts 的 hardware 分支，本地 reason 提升不加容量。现有 shared.ts 使用初值加等级 ×60 再加软件 40，另写等级 ×20 的电费。
- office 为件数、摆放工作位、现金。花 180 后少一桌，现金未恢复。incubator 只查章节条件的单项布尔值。funds 为现金、贷款、首单预付、liquidCash。净偿付差 5273.90 来自贷款 5000 与预付 273.90 一并消失，不能据此推断其他章节条件已满足。
- 字段清单不含 office、projects、chatLog、bids、在途远征、事故、chapterStarted、clarifyRng、场景。纪念物、结局和无尽标记另有扁平字段。relations 只带 xp、affinity、bonuses、stories。顶层没有在手单、贷款、旧时钟、RNG、pending。第 3 章重建仍抽到教学开局组合。
- aliases 依次检查 VM 暴露 clarifyRng、VM 与原对象共用模拟 city、合法命令的新状态与原对象共用该引用。city 是人为注入的未知字段，证明浅拷贝的风险。现版没有真实城市数据。对应 A03、A04、A09、A11。

## R00 证据归属

| 依赖 | 收件人与完成证据 | 2026-12-15 判定 |
|---|---|---|
| Phase 2 基线 | T0 核对两类正式证据、3f9dd43、版本与哈希，复做 A01。R01 另收 A02/A03 与独立签审 | R00 PASS |
| 早期体验（备忘） | 第 0–1 章 5–10 人外部盲测延期，不招募、不等待，无需追加豁免 | 非阻塞，未执行，不计入验收 |
| M05-03 | [整数复核](../harness/m6/R00/3f9dd43/20261215-24ab/before/audit.json)。每策略 1,000 局，子集 200。78.2% 净偿付，随机破产 50.4%，小费拒绝胜 117/377，收入 +5.7011% | 正式四主门与四专项 PASS，贷款和单人定位 P2 仍失败 |
| 美术与长驻 | [同机 Web 只读复核](../harness/m6/R00/3f9dd43/20261215-24ab/before/vf5.log)，36 样本相对 1745653、c68541d 最大 +5.814%。当前和 c68541d 十二人各 605 秒。系统 reduce，游戏 full，当前实际 full，基线实际 still | 适用范围 PASS，仅限当前美术与本机分支 |
| 真机、系统字号和完整动态 | T2 分设备记录 U02、X01、X03，T0 单独裁决 | G5 对应范围 HOLD |
| 真实 DSH | 宿主负责人提供 0.2.1-rc.5 兼容环境或正式版本裁决并补齐实机证据 | X05 实机 HOLD，0.2.2-rc.1 冲突不阻断 Web 规划 |

## 城镇设计的基准核算

从 2f86516 产品代码构建，复核 [城镇 UI 规范](M6_UX_FLOW.md) 中的资源分层与实色对比。构建后在 apps/sim-cli 独立执行。颜色行分别是浅色和深色，数值按表内前景顺序排列。后七行是资源组、缓存层、文件数、字节数。只统计 story 目录的客户章，不重复统计 living。地图已核原图和原四锚，新增入口热区、文字放大、半透明叠色、实机与离线交互仍未测。

```js
import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
function light(s){
  return s.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4)
    .reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
}
function ratio(a,b){
  const x=light(a),y=light(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
for(const [name,lightSet,darkSet] of [
  ['required','F8E5DF 8F2D19','47241D FFB49A'],
  ['notice','EAE3D2 4E3E2F','3C352F E8DAC5'],
  ['verified','E2EFE6 245738','1F3B2B 95D5AA'],
  ['expired','EFECE6 75685A','332E2A A89B8C'],
  ['load','FCF6EB 43684D 9A6318 A83C25','282320 8BC29A E8B85A FFAB8D'],
  ['contract','FCF6EB 8A6220 A83C25','282320 E5C17B FF9E80'],
  ['district','FCF6EB 8C5832 2B6B8F 7A6328','282320 E4B684 6CBCE6 DFB978']
]){
  const check=pair=>{const [bg,...fg]=pair.split(' ')
    return fg.map(s=>{const r=ratio(bg,s);assert(r>=4.5,name+' '+s+' '+r);return r.toFixed(2)}).join('/')}
  console.log(name,check(lightSet),check(darkSet))
}
const dir='../web/dist/', off=JSON.parse(readFileSync(dir+'offline-assets.json'))
for(const [name,key,re,count] of [
  ['clients','coreAssets',/^art\/story\/client-/,6],
  ['avatars','coreAssets',/^art\/portraits\/avatars\//,12],
  ['desk','coreAssets',/\/empty-desk\.webp$/,1],
  ['rivals','deferredAssets',/\/rival-/,3],
  ['faces','deferredAssets',/^art\/portraits\/expressions\//,36],
  ['map','deferredAssets',/\/world-town-map\.webp$/,1],
  ['seal','deferredAssets',/\/stamp-seal-crest\.webp$/,1]
]){
  const group=off[key].filter(f=>re.test(f))
  assert.equal(group.length,count)
  console.log(name,key,group.length,group.reduce((n,f)=>n+statSync(dir+f).size,0))
}
```

```text
required 6.75 7.96
notice 7.99 8.76
verified 7.10 7.20
expired 4.59 4.94
load 5.87/4.68/5.85 7.61/8.46/8.48
contract 5.07/5.85 9.06/7.74
district 5.49/5.42/5.36 8.38/7.38/8.40
clients coreAssets 6 101304
avatars coreAssets 12 262364
desk coreAssets 1 14342
rivals deferredAssets 3 65644
faces deferredAssets 36 771058
map deferredAssets 1 175756
seal deferredAssets 1 10346
```
