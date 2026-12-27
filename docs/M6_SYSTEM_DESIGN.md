# M6 Revision 2 系统契约

[产品](M6_PRODUCT_SPEC.md)　[当前实现与证据](M6_BASELINE.md)　[评分及参数](M6_BALANCE_PROTOCOL.md)　[验收用例](M6_ACCEPTANCE.md)

本文保留 R01 冻结时的接口与转换。 当前实现与实测范围见 [0.17.0 交付判定](M6_0170_RELEASE.md)。所有新增平衡参数均为待校准设计值。时钟、事务、可见性、单一记账及兼容性约束不可由调参覆盖。

## 1. 模块所有权与入口

| 所有者与位置 | 写入职责 | 禁止越界 |
|---|---|---|
| T1 · oot-core/src/model.ts、index.ts、simulation.ts、campaign.ts、city/ | 扩展公共类型、导出、解析、事务复制、时钟、调度与投影。city/model、market、client-state、rival-policy、rival-economy、intelligence、tender、defense、contract、preview、invariants 按切片落地 | 零运行时依赖，不引入 Zod、平台、I/O、宿主时间、Math.random 或模型运行时 |
| T3 · content/campaign、oot-content/src | 由 core 定义数据接口。city-v1.json 放机构、规则、内容键，commissions-city-v1.json 放专用 offerOnly 模板，展示文本放独立双语表。browser.ts 严格校验，index.ts 组装 loadFullContent | 数据不执行脚本。不得让展示键控制结算或将新模板混入普通抽池 |
| T1 · oot-platform、oot-persistence | GameSession、体验契约、回放、指纹、继承及保存链、独立同版验证适配。内部信任边界包含领域快照与校验 Worker | 宿主只能从包的公开入口取得能力，不跨包引用 src |
| T2 · apps/web | content.ts 按相同版本拼装数据，消费公开视图与事件、派发命令、管草稿、展示降级及隔离迁移 Worker 宿主。DSH 继续复制 Web 构建和完整内容 | 不自行打分、过滤可用性、扣费、读私有城市或修改宿主认证 |
| T3 · apps/sim-cli、harness/m6 | 完整内容入口、可复现命令记录、Bot、断言与报表。开发夹具单独导入 | 不进入生产模块图，不改旧默认策略和验收统计 |

Web 运行时调用顺序保持 `host → GameSession.send → dispatchCommand → Result → projection/view`。新增 type='city' 的解析分支放在通用 v.job 校验之前。保留既有 campaign 解析器供非城市规则使用。扩展 apps/sim-cli/src/experience-command-coverage.ts 的顶层穷举并单列 CityAction 分类，保底仍在 campaign 分类。

## 2. 状态的唯一来源

采用 `Content.campaign.city?` 与 `CampaignState.city?`。下表是字段字典，名称和单位作为实现约定。CityState 不包含另一份玩家现金、总时间、角色表或正式进度。

| 对象 | 最小字段和约束 |
|---|---|
| OrganizationDef | id、kind（enterprise / bigtech-bu / rival-studio）、name/nameEn、anchorId、portraitId、templateIds、personaId、偏好向量和权重。对手引用 policyId，禁止引用运行时代码 |
| CityState | schemaVersion=1、unlockedAtSlot、lastResolvedSlot、nextSerial、rng、market、organizations、rivals、tenders、deployments、intelligence、assets、achievements、history。Record 用稳定 ID，遍历按 ASCII 升序 |
| CampaignState.fallback? | 仅启用新章节规则且位于第 3 章时创建，独立于 CityState。含 anchor、windowHadNatural、offer? { id, templateId, issuedAt, offerUntil, status, jobId? }。status 取 open / declined / accepted / expired。只保留本窗，旧 ID 与当前不符即拒绝。与 campaign 一起深复制、入状态哈希、严格重放及 checkpoint |
| MarketState | week=floor(absoluteSlot/28)、currentTrend、nextTrend、scheduledOpportunities、publicOutcomes、已发单和答辩计数。只存日程，时间取 State |
| OrganizationState | orgId、trust、maturity、priceSensitivity、pressures{scope,deadline,budget,compliance}、familiarityByActor、lastDelivery、recentOutcomes、nextInviteSlot。压力可并存，签约后不回写合同 |
| RivalStudioState | id、cashCents、capacity、projects[{sourceId,phaseIndex,phaseStart,dueSlot,remainingWork,reservedHeads,costCents,feeCents,rescueIssued}]、specialty、reputation、pressure、relation、recentActions。对手余额仅约束自己，绝不写玩家账本 |
| TenderState | id、orgId、kind、templateId、major、postedAt、closeSlot、status、version、公开条款、私有偏好快照、sealedRivals、demo?、submitted?、defense?、scoreReceipt?、offer?、jobId?。一个 ID 最多一份生效合同 |
| DemoState | id=demo:<tenderId>、style、tier、team: Member[]、targetWP、progress、weighted、defects、quality、evidenceIds、assetId?、referenceSlot、referenceContributors、normalizedRefWP、实际贡献者与人槽。仅售前，投入按 State.resources 的 job 键关联 |
| CityDeployment | id、tenderId、actor、focus、startedAt、until、status。外派地点是派生展示。完成、撤回或终止后只释放同一 owner 的锁 |
| IntelReport | id、orgId、tenderId、kind、sourceActorId、observedAtSlot、expiresAtSlot、confidencePermille、evidenceId、payload。预算为分币区间，偏好为标签，约束为枚举，技术风险为风险键，同行意向为公开倾向档 |
| DefenseState | round、maxRounds、promptId、evidenceIds、speakerId?、leadId?、answers、delta、draftTerms、until。问题和选项顺序可重放，不能在读面板时生成 |
| ContractTerms | termsVersion=1、tenderId、orgId、templateId、sourceKind、sourceId?、major、pricePermille、advancePermille、extraWorkSlots、localOnly、minTeamSize、evidenceIds、riskFlags、phases[]。每期存 workSlots、frozenWorkWP、extraWork、committedWP、reworkBaseWP、penaltyBaseCents、feeCents、factorNum/Den、shareNum/shareDen。签前只在 offer，生效后以 Job.cityTerms 为准 |
| 成长及历史 | achievements 存 legacyWin、majorDelivered 等跨章证据。assets 按模板族和证据去重。history 只保留有界公开摘要与关联 ID，历史解释由合法日志投影重建，不能用当前角色或偏好代替当时事实 |

**生命周期与体积**　新局无 city。启用城市内容且 chapter 首次到达 2 时在该命令内原子创建，迁移时在 applyMigrationSnapshot 完成进度映射后创建。初始 lastResolvedSlot 等于当前槽。ID 按 `city:<runs>:<serial>` 单调递增，序号入档。签约用 `job:<tenderId>`，命令不可传入 Job 或金额结果。结束机会可在周切换后压缩，保留关联活跃 Job、未结对手项目、未到期报告和收据索引。近 28 条新闻、每机构近 8 次结果为待校准留存上限。不得裁掉命令日志、正式账本或仍被引用的状态。cloneCampaign 必须深复制所有可变分支，Job.cityTerms 的数组也要断开引用。

## 3. 时钟与占用

### 3.1 一次结槽的固定顺序

1. 现有 parse、破产、结局、版本、pending 检查先行。已抽到事件的 advance 只保存 pending，不结算城市。choose 成功才进 resolve。普通指令、反复读档、打开界面、预览、领奖均不走市场 tick。
2. 在槽 s 开始按原顺序恢复 waiting、处理既有 working，包括已签城市 Job。再按 ID 处理未完成 Demo，使用同一局部剩余算力、quota、purchased、worked。先完成正式合同是玩家可见的优先级。事件只影响原目标 Job。
3. 沿用原加班、夜间清理、饥饿、日周结、旧债和超期。以槽首占用及本槽实际出勤判定恢复，再推进一次时钟。外派和现场出席令 actor.busyUntil=s+1，沿用已有忙碌互斥。提前答完也保留当槽 owner，不造零额 resources、XP 或负载。只在 s+1 释放本次占用，不能清掉别的锁。
4. 在新边界 n=s+1，先处理正式履约终态，再收外派回报、Demo 完成、释放过期锁。按 tenderId 截标和处理答辩、签约超时。再推进已有对手项目，结算到期结果。刚授予的项目下一槽才开工。按 orgId 更新客户压力，周界先兑现上周预告，再排本周业务与下周预告。仅在应发公告的槽发布本轮公开标。清失效报告、归档并写 lastResolvedSlot=n。该步骤只允许从 resolve 成功路径调用一次。

**首公告例外（D-10）**　仅首次入城、迁移映射后满足入城条件且新建 city 的同一事务，可复用公告发布函数。初始化本周和 lastResolvedSlot，按 u 只发一次。不得调用整段结槽、补算周结、结算项目、推进对手或更新压力。读档、预览和打开面板不触发发布。重放同一命令按原顺序再现该转换，不额外发布。
5. 非结槽的 deliver、拒签、撤标及即时答辩结果走同一终态处理函数，在对应命令内完成。按旧→新状态边沿发事件，禁止每条命令扫描重复发奖。保留 SLA、tickCampaign、reserveOffice、crisis 尾部校验。任何失败丢弃整个候选，包括抽样、临时占位和事件。
6. 若进入破产，城市未决事项随本局冻结，重开走现行 restart，仅继承原有项目允许的图鉴与创始人经验。结局冻结期间无法借城市操作推进，显式 endless 后恢复并逐槽检查 challengeAllows。

**入城和周界分开计时**　R13 起启用的存档在 u=unlockedAtSlot 发首次公告，后续公开公告到期槽固定 u+28k（k≥1）。相同入城事务内只发一次，不随日刷、开面板、切档或重放追加。城市时间沿用绝对槽。计数、压力回归、趋势和维护单使用自然周 [28w,28w+28)，入城只初始化本周，不回放过去的周结。结槽恰逢周界时，先到期结算，再兑现趋势、排当周维护和预告，最后发布此槽到期的公告及有来源的后续。与首次入城同槽只初始化一次。半周入城给中性首周和下周预告，R13 固定切片不抽趋势或维护单。存档记录已排日期与已发 ID，不能由 UI 按周重复生成。第 3 章保底使用独立 anchor，见 §5。

例如 u=126，首单在 138 截标，若答辩到时才决出则签约最迟到 146 前，140 换周不改条款或增发，下一公开公告在 154。u=139 时首单 151 截，实际工作机会由绝对槽决定，不能套用周一教学表。首个机会与进入第 2 章在同一原子命令完成，任何尾部校验失败都不能消费发单流水号。

### 3.2 一个可用性服务，多种行为

抽取 `availability(state, content, actor, intent, exceptOwner?)`，返回 {legal, reason, until?, owner?, facility?}。同一服务供派遣、预览、VM、建议和反向检查使用。exceptOwner 只允许更新本人当前团队。原 actor.busy 与 lifeBusy 的语义差异保留。

| 行为 | 占用及互斥 | 释放和成本 |
|---|---|---|
| 正式工作 | accepted/working/review/waiting 的已有成员持续占用。澄清、响应 SLA、切版、训练、远征、加班、故事和生活入口均检查冲突 | 沿用原角色、工位与加班规则。未派人接单不凭空占人 |
| 外派 | 当前工作槽，未加班、未远征、无任务或个人占用、精力够，专用 owner 到 s+1。占人不占工位。记录消耗前后数值和报告到达时间 | 开始时一次性扣精力，拒绝重复调查同一标的同一焦点。无现金情报费。截止后不返还已经花掉的时间 |
| 样机 | 1–2 名互异 worker，检查版本模式、挑战、精力、所需席位。以 Demo 团队建立长期 owner，制作中无需临时 busyUntil，不能锁死自身生产。reserveOffice 接入同一 wanted 与 seat 集合，布局变更也校验 | 工作槽用公共执行内核，夜间不接加班且照常休息。完成、放弃、撤回或到期释放席位。资源不足零进度、零扣费，显示原因并可退出 |
| 答辩 | 可选一名主讲和一名不同的技术伙伴，首答时验证空闲与会议席，白天只占当前一槽。后续同槽续答复用 owner，跨槽改为书面或重新验人。无空位或夜间有免费书面选项 | 现场代表付一次当槽精力，不消耗算力。下一槽释放，提前结束不抵消已出席成本。保存重开不重复付费 |
| 茶歇和自主活动 | 保留原发起门槛，外派、现场答辩和工作时段制作中的成员不能充当唯一空闲发起人。有人可发起时与正式单相同，所有非远征成员各获精力 +12、心情 +8、压力 −8，沿用钳制与每日冷却 | 茶会与槽末恢复分开。下班故事不占时，不替玩家接单或抢睡眠。原夜间例外仍有效 |

抽取统一的 restEligible，simulation.resolve、period-preview 与 Platform/experience-projection 都以结槽前 s 判断 `!worked.has(id) && busyUntil <= s`，worked 含实际耗用者和加班者。预览用同一排程的预计集合，学习记录用实际集合。无出勤的样机成员按正式单闲置规则恢复。覆盖两种派遣顺序、提前答完、跨槽、一人休息与无人休息。场景投影可显示 city，不开放 visit 新场景。

### 3.3 执行内核的提取边界

先以原命令轨迹证明纯重构等价，再从 resolve 提取有序工作分配、单成员产出与扣量服务。接收 WorkItem 适配器、资源上下文和质量抽样器。正式任务保持原排序、舍入、技能匹配、支持位预算、负载、工位、搭档、研发及 RNG 调用次序。Demo 复用 worker 路径，只在完成时产出 PoC 证据。缺陷、波动用独立 demo 流，不发正式 Ready、交付经验奖励、回款、SLA、章节计数或生活共同交付。基础出勤效应沿用，禁止用假订单刷交付。

estimateResources、forecastAssignment、previewPeriod、activityEffects、getViewModel.possibleStops 与建议共用只读调度。正式单先扣预估池，按剩余 quota、purchased、本地容量逐样机判停工。返回 owner、短缺量、受影响成员和最晚可用槽。预览不记账。实际 resources 保留 units/quota/purchased/electricity、角色、模式、job。样机用 demo:<tenderId> 关联公开标题。

## 4. 命令、截止和竞标生命周期

以下为拟增联合类型的载荷约定。每个动作带 `{type:'city',action,tenderId,expectedVersion}`，expectedVersion 只比较领域 Tender.version，不使用 UI revision 参与回放。所有新字段严格拒绝未知键、非安全整数和无效引用。成功改变该标的时递增 version，重复点击旧版本返回 STALE_TENDER。涉及城市但不改变标的的行为见下文。 非城市保底走 campaign 的 accept-fallback / decline-fallback，id 为邀请 ID，校验当前窗口、章节、资格与未处理标记，过期或重发的旧 ID 拒绝。

| action 与附加载荷 | 合法条件与成功结果 | 失败示例 |
|---|---|---|
| scout(actorId,focus) | open，白天到 s+1 返回，未查过该焦点。若报告到达不早于 closeSlot 则拒绝。返回后没有足够制作时间时另报风险，不能以未选队伍为由直接否决。与 start-demo 串行 | INTEL_TOO_LATE、ACTOR_BUSY |
| start-demo(style,tier,team,assetId?) | open，校验硬条件、可用成员与工位，未有在途调查。锁定方案与目标，转 building。报价独立提交 | HARD_CONSTRAINT、NO_WORKSTATION |
| abandon-demo() | building 或 ready，释放样机成员，转 abandoned，标的不可重刷 | DEMO_CLOSED |
| submit-bid(pricePermille) | ready 且 s < closeSlot，再次验证本地、预算硬线、部署证据及报价范围，冻结样机、分项输入与当时履约能力，转 submitted | DEMO_INCOMPLETE、BUDGET_CAP |
| revise-bid(pricePermille) | submitted 且未截标，只改报价，按原快照重算价格和相关可行性，不改 Demo 或对手，不收费 | BID_CLOSED、INVALID_PRICE |
| withdraw-bid() | submitted 且未截标，转 withdrawn，不返已花成本 | BID_CLOSED |
| defend-round(round,optionId,speakerId?,leadId?) | hearing 且 s < until，回合和证据匹配，写入明示的有限条款变化。末轮进入评标。内置 written 只保留原承诺，可一次结束剩余回合 | STALE_ROUND、EVIDENCE_REQUIRED |
| confirm-contract() | offered 且未过签约窗，验证危机、准入、合同及唯一索引，原子创建 accepted Job，转 signed | CRISIS_SMALL_ONLY、CONTRACT_EXISTS |
| decline-contract() | offered，转 declined，不创建 Job，不收罚金 | OFFER_CLOSED |

**枚举与开关**　R13 只开 public、tech-dd、standard、experience / technical / local 三定位与一问，另接第 3 章的非城市保底。R20 开 direct / rescue / subcontract 与 coffee-chat / market-research。R30 开 concept / deep 与多问。R40 开 respond-lead。按规则版本在内容、解析、投影、存档与 UI 同步，提前调用报 CITY_LOCKED。根命令解析和全局锁后依次判开放、实体、expectedVersion、阶段截止、资格、出席、资源。标的缺失报 UNKNOWN_TENDER。版本为非负安全整数，UI 原样带回。

**边界定义**　所有窗口均为左闭右开绝对槽，关门时先结算刚完成的工作，再按当前状态处理。提交必须严格早于截标。若 Demo 恰在 closeSlot 完工，可展示完工结果但来不及投标，也不能入复用库，预览必须提前提示“最后可提交槽”。关闭面板不派发命令。未决普通事件期间城市写入一律返回 PENDING_CHOICE。

**调查前的时钟**　previewIntelAction 可选带与草稿身份绑定的 team、style、tier，只供估算。返回 reportAt、lastSubmitSlot、remainingWorkSlots、earliestReadySlot（未知可空）与风险原因。对报告到达后的每个工作槽 t，只有 t+1 < closeSlot 才能用于这次投标。按正式单优先、占用、实际节律与精力估算，把“报告来不及”“回来后样机估计赶不上”“尚未配置，无法估算”分开。首项阻止派遣，后两项提示改队、降档或跳过。无剩余工作槽须明说本次无法再投。不得对尚未发生的事件作保证或抽样。

| 触发 | 转换及幂等要求 |
|---|---|
| 开标公告 | 公开招标进入 open，发布时生成对手封存决策。直签、救火、分包来单以明确的固定条款直接进入 offered，跳过调查、PoC、对手竞价和答辩 |
| 工作推进 | building 达标转 ready。公告未提交、未完成，到 closeSlot 均 expired。abandoned、withdrawn、expired 只结束玩家参加资格，市场仍要在截止时只评一次同行，标记 marketResolved |
| 截止 | submitted 检查已冻结的资格。合法时转 hearing 或直接评标。若公开条件不满足，提交时即报错，不留隐藏否决。历史损坏或规则变化不能静默判输 |
| 答辩 | hearing 选择后递增 round。到期保留已选条件，余轮采用 written，自动评标，不阻塞时间。无玩家时仅评同行。评标一次，失败转 lost，获选转 offered |
| 处理报价 | offered 开窗至 offerUntil。签约即确定归属。主动拒签或超时转 declined / expired，公开标按原排序顺延首位合格同行。无合格者或固定来单则关单。同行锁定方案不重新抽样 |
| 合同执行 | signed 只保存 jobId 与可见回执。Job 到 delivered / breached 才转 fulfilled / failed。阶段支付、review、rework 和 waiting 均非终态。城市关系更新一次，不重复发现金 |
| 其他终态 | 已终止的个人参与不能通过 re-open、重读回执或重新生成合同恢复。市场完成与玩家退出分开记录，防止撤回吞掉对手机会 |

一个标的同一时刻最多一方持有签约权。同行中标只插入其私有项目，绝不能生成玩家 Job。签约与触发正式项目付款在同一事务，失败保留原 offered 和剩余窗口。

## 5. 合同桥接、章节和旧规则

**正式激活**　从 accept 抽出共用校验与激活逻辑，在一次事务内调用 postedJob、装入已核验条款、验证准入、创建唯一 Job、记一次预付。失败整体回滚。城市模板为 offerOnly，禁止普通抽取、scope、project-start 或旧 bid 重发。期限用 deadlineAfterWorkSlots 计算并含约定延期。全本地约束覆盖初派、换队、逐槽、预估和无尽。未派人不锁未来算力。

**唯一取值入口**　由 Core 的 effectiveTerms(job,phase,content) 同时服务确认、工作台、危机、返工、事故、自动违约、主动交付、settlement、阶段重置和预览。无 cityTerms 的普通单逐字保留既有公式。城市单若字段缺失、版本不识别、来源重复或金额矛盾则拒绝，禁止回落到静态整单模板。金额为分，工作量为百分之一 WP 的整数计量，乘除检查安全范围，正数半入。

**让执行内核真正按承接量开工**　postedJob 只负责创建临时对象，模板的 work 和 accept 分支的 requirements 赋值都不是城市最终值。首次激活和换期共用 applyPhaseTerms，置于所有通用默认赋值之后、发布事件和账本之前。按零基 j.phase 取对应期，phaseStart 取首签当前槽或后续期实际 resumeAt。令 `j.work = round2(phase.committedWP / 100)`、progress=0、`j.deadline = deadlineAfterWorkSlots(phaseStart, phase.workSlots + extension)`，duration 按有效工作槽 ×2，extension 仅首期取约定延期。保持 waiting 与续约时钟。不得重复加 requirements。工作过程中仅限明确的返工、审阅修缺和规则事件修改当前目标，不在每次 resolve 重置。返工把 `Math.round(reworkBaseWP × 20 / 100) / 100` WP 加一次。交付换期重置后不沿用旧增量，末期完成不越界读取 phases。失败不发布临时 Job。

**分期范围**　普通城市合同每期 frozenWorkWP 取该期公告基础工作及已列明的 requirements，逐项只算一次。extraWork 是谈判新增量，只加到首期。committedWP = frozenWorkWP + extraWork，reworkBaseWP = committedWP。返工一次加该期 reworkBaseWP 的 20%，不滚入下一期。危机时所有期 committedWP 之和须 ≤4000 个百分之一 WP（40 WP）。答辩前后 previewDefense 返回 canSignNow、reason、totalWP、slackBefore/After 与成本差。外部标为 WP 的视图字段转换为自然 WP，不能直接显示内存计量值。当前危机下把 40 加至 50 的选项置灰，直接派发同样拒绝，仍可书面维持或只保留后续线索。日后财务变化须在确认时复检，允许拒签。

**S6 另列二期（D065）**　只保留后续商业线索，不生成本合同第二期、额外承诺、预付或自动签约。示例首期与合计仍为 40 WP，余量仍为 1 槽，答辩 +1。若立即承诺 10 WP，无论放在首期还是另一期，合计 50 WP，危机拒绝。预览 reason 为 `CRISIS_WP_CAP`，确认命令维持 §4 的 `CRISIS_SMALL_ONLY`。余量风险本身不新增硬门槛。真正的多期合同仍逐期求和。

**偶发增量**　`simulation.ts` 审阅修缺（每修 1 个缺陷 `+5 WP`）与 `events.ts` 事件 `work` 效果统称偶发增量，只改当期在用 `j.work`，**不改** `frozenWorkWP / extraWork / committedWP / reworkBaseWP / feeCents / penaltyBaseCents / advance / deadline / duration`。非城市单（含第 3 章保底）逐字保留原公式。城市单按已锁定的承接比例 `w/W` 缩放：`Δ = sign(base) × round(|base| × 100 × w / W) / 100`（此处 round 为取整，百分之一 WP 末端半入，正负对称）；公开与直签 `w=W`，故与普通单逐位相同（仍 `+5`）。事件仍取 `j.work = round2(max(j.progress, j.work + Δ))`。返工恒按 `Math.round(reworkBaseWP × 20 / 100) / 100` 只加一次，**不读在用 `j.work`**。危机 40 WP 门只读本合同全期 `committedWP` 合计，在预览与确认时判定；偶发增量不计入、不回溯撤销已签合同、不出现在 `signability`。换期由 `applyPhaseTerms` 重置，增量不跨期。`w/W` 落为 `ContractTerms.phases[i].shareNum / shareDen`（百分之一 WP 整数），属 §5“R、T、W、w、p 锁入可复核条款”的具体化。

与 effectiveTerms 同模块提供唯一 `incidentalWorkDelta(j, baseWP)`。取零基 j.phase 当前期的承接量和原量，校验 0 < shareNum ≤ shareDen，以整数比例对绝对值半入后恢复符号。不得代入报价倍率或已谈附加量。城市单修缺用 round2(j.work + Δ)，事件保留 progress 下限。非城市修缺仍直接 +5。质量抽样次数与顺序不变。见[验收 A10-W1/W2](M6_ACCEPTANCE.md)。

**来源与计价**　每期取原始未折价报酬 R（分）、规则倍率 S（0.83 写作 830/1000）、原定总工作量 W、承接量 w，且 0<w≤W。公开和直签 w=W。救火与分包只转移一笔已冻结的未完成范围 w，签单方不再执行这一段。救援模板限定同族单阶段、无隐含追加项，frozenWorkWP=w、extraWork=0。来源若跨期，首版只转出有确切 R、W、w 的单一期，无法拆明则不发。sourceId 唯一且不递归。

- 未乘报价的精确基数 B = R × S × w/W。p 为最终 pricePermille，公开用玩家报价，固定来单用明示比例（分包 1000，救火 1150–1500）。不继承上家折扣。penaltyBaseCents = round(B)，feeCents = round(B × p/1000)。只对各自最终金额舍入，禁止先把份额或合并倍率取到千分位。
- 兼容显示倍率 factorNum/Den = (R × w × p)/(T × W × 1000)，T 是本期承接模板原价分。来源和模板的 Template.reward 均为元，先各自精确转分，w 与 W 同用百分之一 WP，先约分再安全乘除。公开同模板同范围时 Job.rewardFactor = p/1000。金额只读 feeCents。异价反例见 [平衡协议](M6_BALANCE_PROTOCOL.md)。

**现金**　首次 submit-bid 时按是否拥有 contract 锁定 advancePermille 为 300 或 500，改价不重读软件。固定来单在创建时锁定。谈判仅按已选条款变更一次。签约预付 round(首期 feeCents × advancePermille/1000)，记一次 advance:<job>。之后研发、切档重载和重开面板都不改。后续阶段不重复预付。各期以 feeCents 为底，沿用评级、迟交和长期 CRM，净结扣当期未清预付，清零后才换期。违约退未清预付并另罚 round(该期 penaltyBaseCents × 300/1000)，资源与已结期独立。按 [三笔算例](M6_BALANCE_PROTOCOL.md) 核实每笔与 liquidCash。

**章节**　提取 `hasMajorCooperation(s,c)`，由 chapterGoal、finaleGoal 共用。第 3 章原有声望 ≥20、liquidCash ≥4000、网络 ≥2 全保留。城市启用时以下任一条件可满足第四项。

1. 有有效 legacyWin 摘要或原 finale.bids 中的 won，原记录继续只读，不能追溯发奖。
2. 第 2 章起来自 major=true 且已最终 delivered 的城市项目，公开、直签、救火及分包同判。仅赢、拒签、仅预付、部分阶段与违约均不算。
3. 第 3 章起新发且最终交付的非城市 multi 或 retainer（至少两阶段），按 posted ≥ chapterStarted 判断。普通板仍为五单。保底采用专用非城市 offerOnly 模板，multi、每期 20 WP、两期、requirements=[]、无人员或部署硬线，危机合计恰为 40。报价与时限由 R12 对齐普通同档并登记，R13 接入。

**保底时钟**　以 chapterStarted 为第一窗 anchor。在 [anchor,anchor+28) 内，只要存在本章新发且按当前 accept 可接的自然多期单，就锁存 windowHadNatural。入章、发单和影响准入的成功命令后复核，不耗 RNG。到 n=anchor+28 时先关旧邀请，使用旧窗记录和当前在手/交付状态判定，不能把 n 时刻新刷的自然单算回旧窗。未达标、没有可继续的合格在手单且旧窗无可接自然单才发 `fallback:<runs>:<旧anchor>`，issuedAt=n，offerUntil=n+28。再令 anchor=n，清旧窗标志并采集新窗。每次真正结槽只执行一次，禁止挂在会因其他命令反复执行的 tickCampaign 上。

拒绝或接受立即改变 status，校验当前 ID、open、绝对槽窗口和章内资格，旧 ID 一律无效。拒绝或错过不吞下窗保障。达标或离章关闭未接邀请，保留既有 Job。邀请不受日刷影响，接受时在同一事务内 postedJob→普通 accept，赋唯一 jobId。与城市标书、信任、board RNG 无关。新章节规则关闭时不建字段，不改变旧夹具。

第 2 章仍需本章三期 retainer 末期质量 ≥80 及两项高级版本，第 4 章沿用两类纪念物、研究 ≥30、净偿付 ≥6000。保留 requiredForChapter。完整内容启用 city 后核心拒绝新增 campaign/bid（LEGACY_BID_DISABLED），Web 同步关入口。无 city 定义的旧夹具保持旧行为。

### 首期、续期与末期的反例

[当前源码](../packages/oot-core/src/simulation.ts)仍按旧模板工作。以下是 R13、R20、R30 必须实现的差分，未声明可运行。金额和期限的[输入](../harness/m6/R01/b43179d/contract-24ab/terms-1-input.txt)与[结果](../harness/m6/R01/b43179d/contract-24ab/terms-1/result.json)直接调用当前 clock。对已签约的 Job，确认时校验全部期，不建裸 posted 条目供玩家另接一次。

| 检查点 | 现版可能覆盖之处 | 新路径须断言 |
|---|---|---|
| 准入与激活 | [postedJob](../packages/oot-core/src/jobs.ts)先给模板 workload，accept 的 requirements 即使是空数组也会重写。危机旧分支读取全模板 | 准入从已校验条款读合计量，写入 work 前完成旧默认赋值，money 与事件在最后。40.00 可接、40.01 拒，80 剩 10 按 10 判。模板 work 改成 80，承接 10 时首槽实际目标仍 10，首个进度、完工判据、资源、预估和交付一致 |
| 确认与收款 | 旧 accept 会按此刻是否有 contract 取比例 | 提交 / 固定来单已锁。按锁定的首期费率记预付一次，清空未使用的 offer 付款入口。确认后即时放弃重签、重复请求、旧 revision、另一终态和无效工位均无第二笔。签约成功但未派人时无资源流水 |
| 交付换期 | 旧 deliver 自增 phase、重写 work、deadline 和 duration。waiting 会在结槽时再检查 | 先按旧期的冻结价和实际交付状态结账，清本期 advance 和已消耗增量，再递增 phase。还存在下一期才取下一条，两处进入 working 不再重置。多轮有 CI 在交付槽接续，无 CI 加 1。retainer 取上期 resumeAt+28，不能把晚交日当续约起点 |
| 返工与违约 | 旧 rework 取静态 workload。旧 breach、[settlement](../packages/oot-core/src/settlement.ts)取模板报酬 | 城市单首次返工增加当前承诺量的 20%，未清预付不变，第二次拒绝。主动不合格交付、自动违约、预览及失败回执都取同一当期条款。期末后不得索引越界。已交付期、预付、信用与 SLA 逐笔可核 |

例如第 1 槽签约，首期 6 个工作槽加 2 槽，最后工作槽 16，deadline=17，duration=16。17 交付不迟，18 迟一槽，超过 25 才自动违约。在第 14 槽提早交付且未返工时，多轮下一期分别从 14 或 15 起，6 个工作槽都到 26，duration=12。长期续约从 29 起到 41。另用当前期 10 WP 返工至 12，再换期承诺 20 WP，核 work=20、progress=0、reworked=false、advance=0、deadline 和 duration 重置一次。这是分期执行夹具。正式救火和分包仍限同族单期。

**舍入和锁定范围**　R、T、W、w、p、工作槽、证据和预付率均锁入可复核条款或其只读来源记录，压缩历史不得丢失。普通成功期的城市实收按本期 feeCents × 交付评级（135/115/100 除 100）× max(0,10−迟交槽数)/10 × 当次长期 CRM（有则 12/10，否则 1），保留有理数至末端半入为分，再减本期未清预付。CRM 依交付时点，与锁定的 contract 预付率分开。失败只追回未清预付并扣罚，末期后在手余额和后续可追收预付均为 0，支付历史保留。罚金依已半入的 penaltyBaseCents 再乘 300‰ 半入。绝不把同一罚金再乘报价或把旧版金额写进新账。

### 第 3 章保底窗口反例

**观察点**　从初入第 3 章的槽 a 开始，随每个合法命令提交最终状态后检查普通板中本章 posted、非城市、非项目专用、非保底且至少两期的 multi / retainer。只在此状态可合法接该自然单时置位，排除未解除的澄清、危机限额、pending、终局及全局锁。不调用实际 accept，不占位、不试扣、不抽数。澄清、偿债、交付或恢复至可接均要观察。锁存后接单、拒绝、过期不倒清，进入下一窗才清。已有合格普通单、已接保底或可满足该项的已签 major，在 accepted / working / review / waiting 且未超自动违约边界时阻止重复邀请。普通单须 posted ≥ chapterStarted 且满足多期类型和期数，章前旧单不能挡本章保底。尚未签约的 offered 不阻止。可预先完成的第四项与其余三项单独判断。

| 输入 | 应有结果 |
|---|---|
| 无自然可接，a+27、+28、+32、+55 | +27 无。+28 先按旧窗判定后发第一张，ID 取 a，anchor 更新到 a+28。+32 普通五个新单仍发，旧澄清保留单另算。+55 仍可处理未关邀请。仅普通日刷推进 board，保底独立槽位 |
| +28 边界才刷出可接普通多期 | 新出现的普通单只计第二窗。旧窗应发邀请仍发，两者不合并。若先接自然单，对当前未接邀请按在手资格暂停受理，直至过期或资格恢复。达标、离章即关闭。当天多次预览不改变标志 |
| +56 边界 | 先关第一张。第二窗全程无资格且当前无在手或成绩才发第二张，ID 取 a+28。第二窗确有可接自然单则不发。第一张拒绝不立即补发，已接不删除 Job。旧 ID、重复 accept/decline、过期、跨会话回包均不能扣款或重建 |
| 旧窗在手单恰在边界违约 | 先结算并检查第四项及仍在手条件，再看该窗锁存值。未达标且无在手且锁存为假才发。危机下只给 40.01 WP 单时始终不锁存，20×2 保底能接，已破产时按终局冻结 |
| 重放与继承 | 同版严格存取逐字段保留，pending 未选不关窗。v2 在来源绝对槽重建，先映射证据，再观察新五单，旧邀请不转移。旧 ID 不可直接拿来接。接受后普通单按现有接单、结算、过章和期限规则推进。无城市规则、非第 3 章均无可写保底，离章销毁字段 |

只有结槽跨窗才更新 anchor 并按新窗初始化。即时命令只能锁存、响应或关闭。保底的发放和响应在同一回滚单元中，accept-fallback 直接走内部激活，不派发第二条独立顶层命令。普通单替代资格必须是第 3 章起新发且最终交付，保底从接受时创建的非城市 Job 取得这一资格。

## 6. 随机、公开信息与报告

- 城市内部独立非零 uint32 流，按 `mix(seed XOR salt)` 派生，复用原 mix 和 xorshift32 步进，salt 固定为 market 0x4d360001、rival 0x4d360002、client 0x4d360003、intel 0x4d360004、defense 0x4d360005、demo 0x4d360006。保存游标与抽取次数。不得取原 board、event、quality、clarifyRng 的下一个数做种子。
- 仅在排趋势或发包、锁定同行、客户周期更新、报告完成、抽题、样机质量判定时分别消耗对应流。唯一确定分支不抽，切片固定题不动 defense。先固定 ID 顺序后计算，禁止 localeCompare、随机排序和运行时 exp。正式项目合法加入工作队列后沿用原事件和质量流。隔离断言以相同正式任务和输入为前提。
- `RivalPolicy.evaluate(context: Readonly<RivalDecisionContext>): readonly ActionWeight[]` 仅取下面的复制值。公告时按 ID 过滤、算权、采样，封存 action、pricePermille、style、evidenceIds、Q、可承诺人数、排程、成本、publicHistoryCutoff。放弃不抽质量。评委只在评标时读取私有偏好算 F_bid 与 P，绝不把分项真值回传选择器。
- 市场只发布获选方、已公开的签约价档、已交付的定位及履约结果。不公布玩家失败底价或全套证据。同一公开历史下改变玩家私有草稿、现金、预览次数，同行权重与封存结果逐字节相同。

| 上下文 | 仅可传入的值 |
|---|---|
| self | 本家 ID、策略权重、能力与证明标签、声望、现金与已预留成本、产能、已排项目剩余量和期限、承诺人数、公开同类参评历史 |
| notice | tenderId、客户 ID、类型、级别、已发布高压标签、可见评价标签、公开模式和硬线、允许价格、软区间、公开低价参考档 publicLowPermille、原始报酬、公开规则倍率、每期 WP、起讫与工作槽、minTeamSize、截止与授予窗口 |
| market | 已公告趋势、时间、截止日前已公布的成交价档、定位与履约结果 |
| 禁止 | State、完整模板与机构对象、第一或第二偏好、精确理想价、未公开风险、玩家资金/方案/情报、其他同行封存动作或任何 RNG 游标 |

公告公开所有一票否决、费用、最高价、可见评价标签与时间。报告只缩小偏好、理想价和风险区间，到期仍可读历史，不能充当有效证据。置信度说明来源与粒度。固定公告可见内容只替换客户私有字段，同行权重、选择、质量、抽取次数必须逐字节相同，评委结论可变。

## 7. 公开视图与平台

保留 EXPERIENCE_CONTRACT=1 原成员，增量接口设能力标记 `cityContract:1`。旧生产者没有标记时关闭入口并显示版本说明，不回退到旧投标。若需破坏既有字段语义，另升契约、同步全部生产者和消费者。新增公开形状如下，类型名指本节约定。

**D065 公开契约**　R10 声明类型和关闭态，R12 按此提供展示样例，R13 接真实投影。复用平台既有类型，禁止重复导入。

```ts
// 在 experience-contract.ts 复用已有 RevisionIdentity 导入和 Fact。四种 Draft 由 R10 声明。

/** 绝对槽；金额一律整数分；WP 一律自然 WP（内存百分之一计量 ÷100，两位小数）。 */
export type CitySlot = number;
export type CityCents = number;
export type CityWP = number;
export type CityTenderKind = 'public' | 'direct' | 'rescue' | 'subcontract';
export type CityPublicStatus = 'open' | 'building' | 'ready' | 'submitted' | 'hearing' | 'offered' | 'signed'
  | 'lost' | 'declined' | 'expired' | 'withdrawn' | 'abandoned' | 'fulfilled' | 'failed';
export type CityLoadBand = 'unpublished' | 'light' | 'steady' | 'busy' | 'full';   // 文字档，禁止暴露 650 阈值
export type CityActionName = 'scout' | 'start-demo' | 'abandon-demo' | 'submit-bid' | 'revise-bid' | 'withdraw-bid'
  | 'defend-round' | 'confirm-contract' | 'decline-contract' | 'respond-lead';
export type CityTodoKind = 'submit' | 'hearing' | 'sign' | 'scout-return' | 'demo-ready';
export type CityScoreKey = 'Q' | 'F' | 'P' | 'T' | 'C' | 'D';
export type CitySignReason = 'CRISIS_WP_CAP' | 'NEGATIVE_SLACK' | 'CASH_RECHECK' | 'HARD_LINE' | 'OFFER_CLOSED' | 'CITY_LOCKED';
export interface CityRange {
  readonly key: string; readonly unit: 'cents' | 'permille' | 'score' | 'wp' | 'slots';
  readonly low: number; readonly high: number; readonly basis: string;
}
export type CityIdentity = Readonly<RevisionIdentity> & {
  readonly cityContract: 1; readonly tenderId: string; readonly tenderVersion: number; readonly draftKey: string;
};
export interface CitySignability {
  readonly canSignNow: boolean;
  readonly reason?: CitySignReason;
  readonly totalWPBefore: CityWP;      readonly totalWP: CityWP;       // 本合同全期 committedWP 合计（危机门基数）
  readonly firstPhaseWPBefore: CityWP; readonly firstPhaseWP: CityWP;  // S6 “首期 40 → 50 WP”
  readonly slackBefore: number;        readonly slackAfter: number;    // 槽，可为负
  readonly crisisCapWP: CityWP | null;                                 // 危机中为 40，否则 null
  readonly scoreDelta: number | null;                                  // previewDefense 必填整数；previewContract 恒 null
}
export type CityPreview = CityIdentity & {
  readonly legal: boolean; readonly error?: string;
  readonly costs: readonly Readonly<Fact>[]; readonly constraints: readonly Readonly<Fact>[]; readonly alternatives: readonly Readonly<Fact>[];
  readonly publicRange?: readonly [number, number];
  readonly signability?: CitySignability;          // 答辩与签约有可计算条款时必填
  readonly opportunity?: { readonly actorSlots: number; readonly displacedWP?: CityWP; readonly basis: string };
  readonly scoutTiming?: { readonly reportAt: CitySlot; readonly lastSubmitSlot: CitySlot; readonly remainingWorkSlots: number;
                           readonly earliestReadySlot: CitySlot | null; readonly risk?: string };
};
export interface CityTenderView {
  readonly tenderId: string; readonly tenderVersion: number; readonly orgId: string; readonly kind: CityTenderKind;
  readonly templateId: string; readonly major: boolean; readonly status: CityPublicStatus;
  readonly postedAt: CitySlot; readonly closeSlot: CitySlot; readonly lastSubmitSlot: CitySlot;
  readonly deliverableKey: string; readonly phaseWP: readonly CityWP[];
  readonly publicTags: readonly string[]; readonly hardLines: readonly string[]; readonly minTeamSize: number;
  readonly priceRangePermille: readonly [number, number]; readonly publicLowPermille?: number;
  readonly rawRewardCents: CityCents; readonly ruleFactorPermille: number; readonly evaluationKeys: readonly string[];
  readonly actions: readonly CityActionName[];
  readonly investment?: { readonly actorSlots: number; readonly spentCents: CityCents; readonly quotaUsed: number;
                          readonly demoProgressWP?: CityWP; readonly demoTargetWP?: CityWP;
                          readonly evidence: 'none' | 'pending' | 'verified' };
  readonly hearing?: { readonly round: number; readonly maxRounds: number; readonly promptId: string;
                       readonly autoWrittenAt: CitySlot };        // DefenseState.until，S6 自动书面应答时点
}
export interface CityOrgView {
  readonly orgId: string; readonly role: 'client' | 'rival'; readonly districtId: string;
  readonly lastCooperation?: { readonly slot: CitySlot; readonly tenderId: string;
                               readonly outcome: 'fulfilled' | 'failed' | 'lost' | 'declined' };
  readonly trust?: { readonly value: number;
                     readonly changes: readonly { readonly slot: CitySlot; readonly delta: number;
                                                  readonly reasonKey: string; readonly jobId?: string }[] };
  readonly publicLoad?: CityLoadBand;                               // 仅 rival；未发布即 'unpublished'
  readonly publicHistory: readonly { readonly slot: CitySlot; readonly tenderId: string; readonly winnerOrgId: string;
                                     readonly priceBandPermille?: readonly [number, number];
                                     readonly delivery?: 'on-time' | 'late' | 'failed' }[];
}
export interface CityContractPhaseView {
  readonly index: number; readonly workSlots: number; readonly committedWP: CityWP;
  readonly feeCents: CityCents; readonly advanceCents: CityCents;    // 仅 index 0 非零
  readonly normalFinalCents: CityCents;                              // feeCents − advanceCents，不含评级/资源
  readonly breachRefundCents: CityCents; readonly breachPenaltyCents: CityCents;
  readonly reworkWP: CityWP; readonly status: 'pending' | 'active' | 'delivered' | 'failed';
}
export interface CityContractSummary {
  readonly tenderId: string; readonly tenderVersion: number; readonly jobId?: string;
  readonly orgId: string; readonly templateId: string; readonly major: boolean;
  readonly sourceKind: CityTenderKind; readonly sourceId?: string;
  readonly status: 'offered' | 'signed' | 'fulfilled' | 'failed';
  readonly shareWP: { readonly taken: CityWP; readonly total: CityWP };   // w / W；公开与直签相等
  readonly pricePermille: number; readonly advancePermille: 300 | 500; readonly totalFeeCents: CityCents;
  readonly phases: readonly CityContractPhaseView[];
  readonly localOnly: boolean; readonly minTeamSize: number; readonly extraWorkSlots: number;
  readonly offerUntil?: CitySlot; readonly deadline?: CitySlot;
}
export interface CityReceiptView {
  readonly eventId: string; readonly tenderId: string; readonly slot: CitySlot; readonly jobId?: string;
  readonly outcome: 'selected' | 'not-selected' | 'signed' | 'declined' | 'expired' | 'withdrawn' | 'fulfilled' | 'failed';
  readonly headlineKey: string; readonly actionableKeys: readonly string[];   // 最大可行动原因优先
  readonly own?: { readonly total: number;
                   readonly parts: readonly { readonly key: CityScoreKey; readonly value: number; readonly max: number }[] };
  readonly winner?: { readonly orgId: string; readonly total: number };       // 仅评标后获准披露
  readonly cost: { readonly actorSlots: number; readonly spentCents: CityCents; readonly quotaUsed: number;
                   readonly bidFeeCents: CityCents };
  readonly reusable: readonly { readonly kind: 'evidence' | 'asset'; readonly id: string }[];
  readonly advanceCents: CityCents;                                           // selected 恒 0；signed 为实付
  readonly trustDelta?: number;                                               // 仅 fulfilled / failed
}
export interface CityPublicView extends Readonly<RevisionIdentity> {
  readonly cityContract: 1; readonly slot: CitySlot;
  readonly week: { readonly start: CitySlot; readonly trendKeys: readonly string[]; readonly nextWeekKeys: readonly string[] };
  readonly todos: readonly { readonly tenderId: string; readonly kind: CityTodoKind; readonly dueSlot: CitySlot }[];
  readonly tenders: readonly CityTenderView[]; readonly orgs: readonly CityOrgView[];
  readonly deployments: readonly { readonly id: string; readonly actorId: string; readonly tenderId: string;
                                   readonly focus: string; readonly until: CitySlot }[];
  readonly reports: readonly { readonly id: string; readonly orgId: string; readonly tenderId: string; readonly kind: string;
                               readonly observedAtSlot: CitySlot; readonly expiresAtSlot: CitySlot;
                               readonly confidencePermille: number; readonly ranges: readonly CityRange[];
                               readonly sourceActorId?: string; readonly evidenceId?: string; readonly tags?: readonly string[];
                               readonly constraints?: readonly string[]; readonly riskKeys?: readonly string[];
                               readonly expired: boolean }[];
  readonly news: readonly { readonly eventId: string; readonly slot: CitySlot; readonly kind: string;
                            readonly tenderId?: string; readonly jobId?: string; readonly facts: readonly Readonly<Fact>[] }[];
  readonly receipts: readonly CityReceiptView[]; readonly contracts: readonly CityContractSummary[];
}
export interface CityExperience {
  readonly cityContract: 1;
  getCityView(): CityPublicView | null;
  previewIntelAction(input: ScoutDraft): CityPreview;   previewDemoBid(input: DemoBidDraft): CityPreview;
  previewDefense(input: AnswerDraft): CityPreview;      previewContract(input: ContractDraft): CityPreview;
}
```

- **排序由 Core 完成**：`todos` 按 `(dueSlot, tenderId)`，`orgs` 按 `(districtId, orgId)`，`tenders` 由 orgId 关联街区后按 `(districtId, orgId, tenderId)`；UI 不得重排或补算。
- **泄漏禁列（A09 键名 + 哨兵双扫，任一命中即红）**：`pressure`、`sealedRivals`、`preference*`、`idealPrice*`、`*Rng`/`cursor`/`draws`、`clarifyRng`、对手 `cashCents`/`capacity`/`projects`、`scoreReceipt` 原件、他方分项、`riskFlags`、`factorNum`、`factorDen`、`shareNum`、`shareDen`、`penaltyBaseCents`、`frozenWorkWP`/`extraWork`/`committedWP` 的百分之一原值、`cityTerms`、`fallback` 原记录、`windowHadNatural`。
- **单位**：所有 `*WP` 已 ÷100；所有 `*Cents` 为整数分；不得把内存计量值直出。

**[S4–S7 画面与字段对照](M6_UX_FLOW.md)**

| 画面 | UX 承诺 | DTO 字段 |
|---|---|---|
| S4 | 本周趋势 / 下周预告 / 最近截止 / 驻点伙伴 / 文本负载档 | `week.trendKeys/nextWeekKeys`、`todos[0]`、`deployments`、`orgs[].publicLoad` |
| S4 | 上次合作、信任变化原因、公开履约 | `orgs[].lastCooperation`、`trust.changes[].reasonKey`、`publicHistory` |
| S5 | 硬条件、软区间、报告、人槽/算力、预计/已验证证明 | `hardLines`、`priceRangePermille`、`reports[].tags / constraints / riskKeys / evidenceId / sourceActorId / ranges`、`investment`、`investment.evidence` |
| S6 | 首期 40→50、余量 1→−1、答辩 +3、危机上限、可签性、自动书面时点 | `firstPhaseWPBefore/firstPhaseWP`、`slackBefore/After`、`scoreDelta`、`crisisCapWP`、`canSignNow+reason`、`hearing.autoWrittenAt` |
| S7 | 结论+最大原因、己方 Q/F/P/T/C+D、赢家总分、已耗成本 | `outcome`、`headlineKey/actionableKeys`、`own.parts`、`winner.total`、`cost` |
| S7 | 来源、w/W、总价、预付、尾款、退还、罚金、返工、签约截止 | `sourceKind/sourceId`、`shareWP`、`totalFeeCents`、`phases[0].advanceCents`、`normalFinalCents`、`breachRefundCents`、`breachPenaltyCents`、`reworkWP`、`offerUntil` |
| S7 | 获选空心章预付 0；ContractSigned 后实心章、重放不重播 | `outcome:'selected'`+`advanceCents:0` → `'signed'`；按 `eventId` 去重 |

- **[金额样例](M6_UX_FLOW.md)**：10/40 救火 1150‰ → `totalFeeCents=47725`、`advanceCents=14318`、`normalFinalCents=33407`、`breachRefundCents=14318`、`breachPenaltyCents=12450`；整单 → `advanceCents=49800`、`normalFinalCents=116200`。

- 四种 Draft 都有 tenderId、expectedVersion、draftKey，分别附对应命令的候选载荷。DemoBidDraft 支持分步填写。开放时缺 style、tier 或 team 返回 DEMO_INCOMPLETE，待提交或改价时缺价格返回 PRICE_REQUIRED。legal 为 false，保留公开报价范围，constraints.conditions 列缺项，alternatives 列 choose-字段名。不创建命令。公开区间限可解释的价格或分数上下界，界面标单位与前提。不得通过试报价泄露私有最优点。

- `scoreDelta` 在答辩可计算时为整数，签约预览为 null。保留失效原因，不披露密封信息。`Readonly<Fact>` 与 `Readonly<RevisionIdentity>` 只用于新增投影。旧版接口不变。
- getViewModel 的 campaign、catalog、jobs 与城市展示均逐字段新建，禁止浅展开、复用嵌套数组或只靠删键。剔除原 clarifyRng、原始 city、私有配置及全部随机游标。CityPublicView 仅导出公告、可用行动、玩家有效报告、时窗、个人投入、己方条款、新闻与公开回执。体验契约若有消费者依赖删除字段，同步升版并测试。预览只读、不抽样、不保存、不发事件、不耗 ID。NextPeriodPreview 和 ActivityPreview 使用共用占用服务与停工结果。签约可行性在有有效条款的答辩及合同预览必填（含危机拒签），关闭态、无标的或失效版本只报错误，不伪造数值，样机给机会成本及计算依据。
- 普通工作台只从 getViewModel 的 fallbackOffer 读取 {id, templateId, issuedAt, offerUntil, phaseCount, totalWP, legal, reason?}。非 open 或过期即为 null。另给章节目标卡 nextFallbackCheckSlot，只有在章内规则启用且该目标未满足时返回 anchor+28，其余为 null。受理暂停的有效 open 邀请仍给出 legal=false 和具体原因。原始窗口标志不外露，不挂到 CityPublicView。accept-fallback / decline-fallback 计入 campaign 解析、回放和覆盖表，不经过城市 tenderVersion。
- 城市地图与名册使用同一 CityPublicView，按上表的机构、标的与待办排序规则展示。仅允许公开预告、已发布的同行负载档、自己的出勤和信任信息、评标后获准披露的赢家总分与己方分项。客户端不得读取压力值、对手密封材料或由缺省值编造新闻。
- 身份比对包括 contract/contentVersion/revision/lineageId、cityContract/tenderId/tenderVersion/draftKey。任何一项变化即丢弃旧建议。仅 send 成功写合法日志并增加 revision。展示闭包不持有 workerSnapshot，可信建议与保存 Worker 继续按现有协议处理原始快照。
- 外派与报告分别按 id 升序。报告仅复制已归档结论，过期保留来源与时效，收起结论、证据和区间。deliverableKey 为 templateId 加 .brief。回执 Q/F/P/T/C 显示原分乘客户权重除以 100 的贡献和对应权重上限，D 单列，total 取领域总分。
- 沿用 DomainEvent 的 type/message，增加可选结构化公开载荷，以 eventId、tenderId、jobId、slot、reasonCodes、facts 表达。M6.1 实际事件名为 TenderPosted、ScoutDispatched、IntelReported、DemoStarted、DemoReady、DemoAbandoned、BidSubmitted、BidRevised、BidWithdrawn、HearingOpened、DefenseAnswered、BidEvaluated、OfferExpired、OfferDeclined、ContractSigned、CityDeliveryRecorded。首次入城以公开视图从空转为可用和首条 TenderPosted 为准，迁移从历史读取。无独立入城事件。type 表示上述名称，message 为 eventId，结构化事实查公开 news 与 receipts。城市事件键由标的、版本、事件名和绝对槽构造，先采集当次分项再重置。ExperienceProjection.observe 与重放生成相同公开历史。纯文案本地化不入状态与规则哈希。
- 分包来单或直签走同一 confirm/decline。M6.4 自主线索提供 `{type:'city',action:'respond-lead',leadId,expectedVersion,choice}`（inspect / keep / rest），替代 tenderId。inspect 只展示关联机会，之后外派另行确认，keep 只标记保留到到期，rest 结束提示。不同 lead 不能重复更新同一机会。

### R10 的最小边界

在当前 [GameSession](../packages/oot-platform/src/session.ts) 中，`view` 是 getter，调用 [getViewModel](../packages/oot-core/src/simulation.ts)，`getExperienceView()` 另取体验投影。沿用这两个入口。R10 先声明 CityExperience。cityContract=1 仅标明能解读增量消息，不等于本局已解锁。宿主同时检查标记和非空 getCityView() 才可显示城市入口。规则关闭或未解锁时 getCityView() 为 null，合法形状的预览以输入 ID、版本、draftKey 和当前 RevisionIdentity 返回 legal=false、CITY_LOCKED，不创建空城、不假造标的。动作启用后，成功预览才可把已校验的标的版本作为有效依据。已识别的新动作严格核字段后才依原顺序检查破产、结局、版本与 pending。保底动作走 parseCampaign 单独校验且只收 type/action/id。能力开启后，未匹配的原始 ID 与过期版本均拒绝，不能把草稿身份写入领域 RNG 或日志。旧命令及无城市内容保持原有合法行为。

**D065 · R10-1 至 R10-3**　按[开工单](M6_CODEX_IMPLEMENTATION_TASKS.md)使用单一 campaign 成员 V3。保底仅允许 type、action、id 三个自有可枚举字段，拒绝包括不可枚举 target 在内的一切额外自有键。旧 VM、State 及共享类型保持原声明，只以逐字段深复制隔离。

**T0 裁决 R10-3**　判定顺序固定为：① 顶层类型未知 → `UNSUPPORTED_COMMAND`；② 保底动作形状非法 → `INVALID_CAMPAIGN_COMMAND`；③ 原顺序全局锁：破产 → 结局 → 版本 → pending，沿用各自原错误码；④ 新章节规则关闭、无 city 内容或本局未解锁时，**形状合法的 `accept-fallback` / `decline-fallback` 统一报 `CITY_LOCKED`**，与形状合法的 `{type:'city',…}` 同码。失败返回 `result.state === original`、深哈希不变、无事件、无日志、revision 不增、不耗 ID/RNG。`CITY_LOCKED` 只表达“M6 规则集未启用/未解锁”；R13 启用后对旧 ID、非 open、过期、重复响应的错误码由 R13 T0 另行登记，**不得复用 `CITY_LOCKED`**。

**分清传输和展示**　[体验契约](../packages/oot-platform/src/experience-contract.ts)现有 workerSnapshot() 返回含 state 的可信内部输入。保持原有建议、保存、回放通路，展示层只得选取公开接口的窄类型与逐字段复制值。不能把整个会话、原始内容、快照、命令附带对象、未公开条款或原始错误透传给城市组件、风味文本和公开日志。原命令记录、存档及内部核查轨迹按原协议保护。先检索全部消费者，现有 checkpoint-contract 的 v1 身份只扩展到城市 DTO，不偷改版本常量。确需破坏 v1 公共承诺时停在 T0 追加裁决，补齐同步路径后再写。

[版本投影输入](../harness/m6/R01/b43179d/contract-24ab/projection-1-input.txt)和[逐前缀结果](../harness/m6/R01/b43179d/contract-24ab/projection-1/result.json)覆盖原版 1,030 次成功转换。测试实测新旧对象共享 ledger、resources、eventHistory 行。抽检初态、每 30 步、pending 和终态时，catalog 与内容共享 openingJobs、starterJobs 数组，未观察到视图与状态的共享对象，但 [clarifyRng 仍暴露](../harness/m6/R01/b43179d/contract-24ab/boundaries-1/result.json)。后者另外注入四个假字段，揭示泛拷贝会保留 city、fallback、cityTerms 引用。假字段不属于现版生产功能。检查需逐层比较键和值、跨图引用交集及写后深哈希。单纯 Object.freeze、全量序列化带私有键、只改 TypeScript 声明均不够。版本投影仅把 0.16.4 的每个原状态临时换上拟用版本字符串求哈希，未构建或运行新引擎。

## 8. 存档、迁移与回放

| 来源 | 明确处理 | 必验反例 |
|---|---|---|
| 同引擎、内容版本及有效指纹 | 保持 schemaVersion=1 的严格恢复路径，使用 seed 或 baseSnapshot + 合法 commands 重演，校验 stateHash，重建投影 | 事件悬停、外派中、ready、submitted、答辩各轮、签约前后、阶段等待、违约、结局和无尽均逐步核对 |
| 同版本纯文案变化 | simulationContent 纳入影响解锁、模板、策略、题目条件及效果、权重、顺序、硬约束、资产上限的全部结构和数值，排除名称、译文、头像与坐标。仍按版本管理约定发布内容 | 同版本只变文案则 contentHash 可变、rulesHash 不变。变规则必须变指纹。提升 contentVersion 后即使只变文案也按版本不兼容处理 |
| 0.16.0 或 0.16.4 / office-2 原档 | 新引擎严格 restore 拒绝。由隔离的同版过渡导出器用固定旧规则、原 baseSnapshot 与合法命令严格重演并核对 stateHash，再用验证后的领域状态提取 v2，不从旧摘要猜测资产与资金。原版重演本就缺失的历史不可追认 | 拒绝错版本、错指纹、错哈希或不完整回放，保留源槽和当前会话。导出器不可静默链接到新模拟或接受外部脚本 |
| 仅有 0.16 摘要 | 标记 legacyEconomy，列出能读出的章节、已完成项及缺失资产。缺少已验证的完整来源时仅供预览，不把旧 cash 变成新局可支配资金。引导选完整文件或本机原槽重试，不假设旧站仍可访问 | 不假定零负债、按贷款上限扣钱、伪造退款或以丢资产为代价自动覆盖。无法验证时报 MIGRATION_UNAVAILABLE，不进入成绩、章节或平衡样本 |
| 旧胜标与已过章节 | 已验证领域记录中的 won 映为 legacyWin，缺失则明确“旧胜标无法证明”，允许以普通多期履约替代。不降低已证章节，不发历史奖金 | 已有 baseSnapshot 可能本来就没有 bids，成功重演也不能还原未知结果。重复导入不新增业绩 |
| 新版显式继承 | 外层 schemaVersion=1 与迁移子版本 migrationVersion=2 分开。固定 sourceEngine、sourceContent、sourceRulesHash、映射表版本、snapshotHash 与验证后的来源状态。只处理已登记的组合 | 版本未知 INCOMPATIBLE_SAVE，摘要错误 HASH_MISMATCH，数据不足 MIGRATION_UNAVAILABLE。与严格恢复分测 |

### Web 端旧档验证

选择随新版发布、在浏览器内按需运行的独立迁移 Worker。用户无需 Node、旧站点或已失效的缓存。当前版本的严格恢复、导出、自动保存和正常经营均不得依赖它。

1. **构建**　tools/m6-legacy-export/ 分别从固定的 2f86516、3f9dd43 公开入口及各自 office-2 规则产出独立 Worker 和数据。清单绑定 sourceEngine、sourceContent、sourceRulesHash、导出协议、各产物内容哈希和当前发布版本。禁止解析到工作区新版引擎。Node 与 Browser 用同一套原版校验向量。原代码、旧内容和回放状态均不进入当前模拟器、首屏依赖图或存档编码 Worker。
2. **缓存**　Web 宿主仅在用户选择“验证旧档”时动态加载适配器并启动专用 Worker。按构建清单将其完整依赖闭包以版本化、内容寻址路径单列入 deferredAssets，仍纳入当前发行版清单与缓存键。允许现有 SW 在激活后预热字节，不能预先执行旧代码。新 SW 清除旧缓存后无需回取旧站资源。唯一例外是受隔离的迁移资源，不得用旧规则接管新局。清单版本或依赖不一致时整体失败，不能跨版本拼装。

   **R13 构建（X04）**　T2 在 Web/vite.config.ts 对 dist/art 和 dist/assets 递归枚举 Dirent，只收 isFile()，统一相对路径及正斜杠，重复路径报 OFFLINE_ASSET_DUPLICATE。两份旧版闭包输出至 `dist/assets/legacy/<来源 SHA 前12位>/<内容哈希>.<扩展名>`。先排除 `assets/legacy/` 再应用既有核心分类，其余规则不动。旧闭包均计入清单与缓存键，只进入 deferredAssets。以独立依赖图核对实际文件与归属，遗漏、错放或重复均失败。

3. **输入与输出**　Persistence/browser 从宿主取得 IndexedDB 原槽或导入文件的只读副本。先核支持的引擎及内容，再传请求 ID、源指纹和原文给 Worker。原版严格解码、重演和核对 stateHash 后只返回可校验的 v2 进度与重置清单。主线程按来源、槽修订、请求 ID、目标版本及摘要再验，切档或迟到结果丢弃。用户确认后 CAS 写入独立目标。原槽和备份始终可导出。CLI 仅提供等价途径。
4. **失败**　预热前断网、资源缺失、503、Worker 超时或版本漂移均不写入，终止本次 Worker，可取消、重试、导出原档或继续当前游戏。预热完整后断网冷启动必须可验证。重演不一致、来源未知和仅有摘要分别报告原有错误，不用裸现金兜底。预算及验收见 [A11 与 X04](M6_ACCEPTANCE.md)。

### 两份旧引擎的边界与提交顺序

此节是 R13/R15 必须满足的设计约束。实测仅限[原 API 及升级诊断](M6_BASELINE.md)。严格续玩和显式继承分两个动作，失败不自动降级。

| 来源注册表（构建设计） | 独立源码和数据 | 身份判定 |
|---|---|---|
| schema 1，0.16.0，office-2 | `2f865162d9c7c657378afb3b7ce6739c87f127a2` | 只用该版本公开入口及锁文件解析，禁止解析到 0.16.4 或当前开发包 |
| schema 1，0.16.4，office-2 | `3f9dd438aef11a2e8460ff457692a301e8172c32` | 使用单独闭包和清单。即使与上一行的两项内容指纹一致，仍须严格用本行重演 |

- 初始两行均只登记[基线表](M6_BASELINE.md)的 office-2 contentHash 与 rulesHash，另锁 sourceSHA、导出协议、映射版本、目标引擎/内容、资源长度和 SHA-256。以原档原文为输入，不把版本字段改写到目标上。不认识的版本（含未登记的 0.16.1–3）或经济片不匹配时拒绝，禁止循环试各引擎。同版本纯文案兼容的自动放宽仅限原严格恢复。跨版本导出需要来源注册表明确列入的组合。原档缺可选 rulesHash 时必须精确命中登记的 contentHash 并由原版复算规则。任一已提供的指纹矛盾都拒绝。
- **实际可信范围**　主仓只读构建输入与锁定的离线依赖，分别在各自独立目录解析。输出两张依赖图及无共享旧模拟代码的验证结果。原版在自己的 Worker 内核对命令和 stateHash。附带 snapshot 时核 snapshotHash 及其与重演状态重新提取的摘要一致性。若 baseSnapshot 是合法旧起点，核其结构、版本及可证的来源，缺失更早历史不据此授勋。旧 v1 自有摘要不具来源认证能力，单有摘要或无法核对起点的资金仅预览并保留原件，不能用“重演空后缀”证明此前债务已清。转换的是已核准的当前进度，无法证明的旧胜标和项目各自标未知。A03 的无 bids 例既测独立原档没有旧胜，也测缺前史的旧起点。
- **执行前核验**　R13 优先把每行所需代码与旧数据封为单个自足的同源 Worker 文件，不允许现场解析包名、加载外部脚本或动态引入未列依赖。当前核心只持有小型注册表、隔离适配与错误 UI。选择来源后按目标发行清单取对应版本资源的实际字节，核长度、指纹和映射身份后用同一份已验字节在专用 Worker 中执行，禁止先执行后比较或校验一份再按地址取第二份。可用受目标环境支持的本地 Blob Worker，结束、超时或取消后释放对象 URL，不放宽站点加载限制。若宿主不支持此实现，在该宿主记不可用，不得回退到主线程或新版回放。当前 Web 必须有可用路径才过 G1。
- **旧缓存不可信**　[现 SW](../apps/web/vite.config.ts)安装核心，激活清旧并在 clients.claim 后逐个尝试预热，fetch 还可能命中其他缓存。控制器存在、激活完成、版本号相同或某一资源返回 200 均非就绪证据。只在本次发行版、该行闭包逐件验证后显示可离线验证。错误字节绝不运行。断网缺件保留原档，联网后按相同发行版清单重取并验，必要时只修复本版同路径的迁移件，禁止主动清用户缓存、存档或跨版拼接。错缓存命中可用一次性请求标识获取新响应，验过后写回本版规范 URL 并复查，移除本次临时响应。不得依靠未关闭的旧标签。冷开需新页面、新 Worker、禁网络，不能沿用内存实例。
- **版本切换**　校验开始、响应、确认写入三处核当前构建和目标版本。controllerchange、会话替换、revision 或来源文本变化、取消或超时同时使预览与请求 ID 失效，终止 Worker，保留用户当前进度。等待中的 SW 未接管时不能借其新包服务旧页。另一标签激活后明确提示刷新再重试。控制器改变与写事务竞合时，提交前发现失效就中止，已成功提交后只读对账，禁止重试第二次扣费或替换当前会话。
- **独立目标**　只写用户选定的空手动槽。没有空槽时提供导出转换文件、导出原件与返回，不能写 auto、backup-*、boundary-head 或原槽。文件输入绑定实际字节。IDB 输入须在 [slots](../packages/oot-platform/src/storage.ts) 同一 readwrite 事务内重读来源和目标，逐项比对原槽标识、revision、meta.lineageId 的存在性与值、原文本和目标仍空，再执行一次目标 CAS。备份轮换后即使 revision 恰相同也不可认作原记录。不得先在 UI 校验源再只调用现有单目标 write。超时、配额不足、写入结果未知时先只读核对，目标不匹配须报告冲突。成功后也不自动切档、不安排自动保存、不转动备份。另经用户明确载入才走普通切档协议。验证和导出从不写源，手动槽、自动档、边界头、五备份、在玩谱系和草稿逐一比哈希。

**旧自动档保护**　若迁移来源为 `auto` 或 `backup-*`，且该来源原记录（槽标识、revision、原文本 SHA-256）在载入时仍位于 `auto/backup-1..5` 轮换链中，宿主在用户显式载入该迁移新槽之前必须弹出强制前置面板：默认焦点“导出 0.16 原档 JSON”（逐字节原文，导出后核 SHA-256 与来源一致）；“我已导出 / 放弃原自动档，继续载入”须二次确认；“取消”直接返回。未作选择前不得调用 `enqueue('load')` 或普通切档。来源为手动槽或文件输入时不弹（原件不在轮换链）。确认结果仅属本次操作，不写入存档、不进入规则哈希；面板支持键盘与无图模式。A11 增补：载入后连续 6 个边界写，“未导出且未确认”路径不可达；已确认路径按原协议轮换；导出文件哈希与源文本一致。

跨重启保留来源识别所需的最小宿主元数据。备份移动时按原文摘要复查轮换链，不能只比槽名或 revision。来源不明或在提示期间改变时停止并重新核对，不静默跳过。

**R15 冷启动（AUDIT-9AB-08）**　Web/use-game.ts 的纯函数 `classifyColdStartError(e: unknown)` 按 Error.message 分类，非 Error 使用 STORAGE_UNAVAILABLE。两态均暂停自动保存，不写 auto。

| 状态 | 允许 | 禁止 | 离开条件 |
|---|---|---|---|
| `INCOMPATIBLE_SAVE` → `incompatible-save`（held，storageUnavailable=false，migratable=true） | `list()`、导出原 `auto` 原文、迁移入口（写空手动槽事务）、手存至空手动槽（非空槽须二次确认） | 写 `auto`/`backup-*`、轮换、自动迁移、置 `storageUnavailable` | (a) 经上文确认面板后载入 v2 新槽；或 (b) 导出提示后用户显式确认“放弃旧自动档并新开”→ `paused=false` |
| 其他异常 → `storage-unavailable`（storageUnavailable=true，migratable=false） | 沿用现行仅导出行为 | 迁移入口 | 原有恢复路径不变 |

旧档 held 标志独立于 paused。边界、页面隐藏、重试、切档和手存成功不得绕过保护。仅明确确认并成功切换或新开后解除。验证不长期占用 run()，仅最终提交入闸。开始、响应、提交都复核请求 ID、构建 key 和 service worker controller。

**旧入口排除**　[现版切换](../packages/oot-platform/src/session-switch.ts)在 `migrate:true` 时可能调用 prepareMigrationImport，接着提交会话并释放原协调器。[Web hook](../apps/web/src/use-game.ts)读槽后会写入谱系并排队 load，文件路径会排队 import。两者都不能用于 v2 转换。新规则中旧捷径必须拒绝跨版载入，不能在原宿主尚未更新时退回旧摘要。R15 的槽和文件入口只调用独立验证、差异预览和写空手动槽事务，完成后只读刷新槽位，既有协调器、在玩状态和自动档均不动。此后明确加载已生成的本版新槽才允许进入原同版切换逻辑。

### v2 规范化顺序

1. 保留已校验的稳定进度（包括 chapter、completed、debtPaid、软硬件、招募/版本、关系、搭档、已赠礼记录、纪念物、结局）、有来源的 legacyWin / majorDelivered、客户信任和合法复用次数。映射前显示来源及差异。丢弃在手订单、未决事件、旧保底邀请与任务日程、抽样游标、训练、派遣、在途项目、旧工位锁、市场队列和未决谈判，逐项列为新局重置。缺失关键字段拒绝，不能拿空数组补证。
2. 按分保存 cash、loan、活跃 Job 未清预付合计、liquidCash 与已发生未付电费。校验 `liquidCash = cash − loan − 未清预付`。新现金 = liquidCash − 未付电费，贷款、预付和电费归零。只结一次已发生费用，不按硬件预收。新现金为负或原局破产时拒绝经济继承并列出差额，原存档不变。旧债结清标记独立保留。例 10273.90 − 5000 − 273.90 = 5000。继承局标来源，不混入自然新局统计。 另存经重演核验的 sourceAbsoluteSlot、旧债截止和是否已有过第 0 章要求的交付证据。未清债且已过截止的矛盾来源拒绝。
3. Core 公开同一 capacityForCompute 供升级与初始化调用。office-2 的 0–5 级依次为 [120,200,800,3000,10000,24000]，0 级来自 balance，vllm 只作用本地 reason。后续规则按版本映射。保留 office.items 的 id、kind、slot（含未摆放）、nextId。核对 catalog、≤64 件、唯一 ID、区域与 officeSlots(chapter)，nextId 大于全部现有编号，重置 revision 和 reservations。已知家具仅因目标布局缩小失去位置时收入库存并告知。源档先验布局合法性，重复编号、非法件或未知类型拒绝，防止伪造退款。
4. completedProjectIds 只收录已验证完成的项目，按项目定义映射。chapterGoal、projectViews、project-start / next 共用完成谓词，不造虚假 route、step 或 Job，不再领研究。未完路线重新开始并列明。chatLog 按 thread ID 与回复索引校验并保留，已选回复不可再领。任何无法验证的重置项先展示。
5. 保留来源 absoluteSlot 及日、周相位，以该槽开始新进度，chapterStarted 设为该槽。旧债未清时保留剩余期限，0.16 的第 55 槽继承后再过一槽仍在 56 扣一次旧债，周费同槽先结。已清债不重扣。已核验的过往阶段交付只用于第 0 章既有交付条件，不伪造在手单。模拟、预览、章节和 VM 共享到期边界。源与目标账期或旧债映射不兼容则拒绝未知映射。账期内已有配额余额按来源验证保留，不以继承触发额外日刷新。
6. 先映射章节再发一次五单，保留当前槽作为 posted。仅第 0 章且时钟为 0 才允许 openingJobs。board 恰走五抽，不先发教学板。随后按章建城市，lastResolvedSlot 设为当前槽。第 3 章重新建立 fallback，anchor=当前槽，清旧邀请，按首批普通单初始化标志。严格同版恢复则逐项保留原窗和已处理状态。迁移不生成正在执行的 Job。

**迁移反例**　按 [A03 逐前缀](M6_BASELINE.md)核 27→28、55→56 和胜负两分支。纯恢复不结费用。显式继承计入旧未付电费，订阅与下一周费档位保留，清本金后下一周利息为零，loanGraceUntil 清除，已占用的周宽限次数到下周才释放。保留 quota 和 purchased 的实际余额，正常日界再补，禁止继承即补满。首板生成用单独初始化路径，按章筛选后调用 board 五次，不能先 createInitialState 发教学板再丢弃。第 0 章阶段交付证据遵从当前 tickCampaign 的 `phase > 0`（含已交首期未终结），不能改成仅终态 delivered 或每次继承都重置。既有 passed 保留。未过章的来源在第 56 槽仍要同时满足结清旧债、净值非负和阶段证据。第 1/2 章已具名的已交付资格须从原章范围按原有模板、期数与末期质量核验成章内证明，连同所在章 ID 保存，换章即失效。第 3 章已满足的第四项也保留已核验证据。仅保留本章已达的对应谓词，不生成虚构在手单或跨章累计。

**可重演起点**　v2 携带显式版本、来源元组和起点字段。来源状态哈希、来源原始净额输入、一次性对账结果与目标规范化起点分别记账。持久化起点含重建用 seed、绝对槽、已核验的章节证据、净额和日周余额、稳定资产及映射表版本。首次转换对原值核算一次，严格读档只从规范化起点重建并校验，不再扣原贷款、电费、抽额外板或注入新的奖励。v2 重新继承要验证完整现局再取当前净值。外层 schema=1 不能让旧解码器把未识别的 migrationVersion 当无 baseSnapshot 的新档。出错不得静默回退到 v1 继承。

预览列原值、来源、保留值、净额、不可恢复项。玩家确认后才写独立目标。Node、Browser 同步更新 extract/apply、decode、migrate、restore、save 与 checkpoint 前缀。baseSnapshot 保存规范化起点，加载后手存、自动存、CLI 重存与导出均保留。规范化必须幂等，二次应用不重扣电费、重新发奖或多抽。测试 CAS、五份备份、切档、重启和损坏回退。开发版单独升规则、内容和映射版本，0.17.0 仅给最终候选。

## 9. 不变量与检查点

任一非法命令必须 `result.state === original`、原对象深哈希不变、events 为空、命令数和 revision 不增。相同合法输入与版本逐步比较状态、两类流水、公开投影及分流游标。一个人不能同时承担两项排他任务，一个席位最多一个 owner，一个 tender 最多一个正式 Job 和一次预付。无 pending 双结槽、幽灵占位、负 Token、越权合同、私有事实泄露或反复发奖。具体反例及失败分级见 [验收矩阵](M6_ACCEPTANCE.md)。
