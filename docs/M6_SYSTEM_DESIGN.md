# M6 Revision 2 系统契约

[产品](M6_PRODUCT_SPEC.md)　[当前实现与证据](M6_BASELINE.md)　[评分及参数](M6_BALANCE_PROTOCOL.md)　[验收用例](M6_ACCEPTANCE.md)

本文是拟冻结的接口与转换，尚无运行时实现。所有新增平衡参数均为待校准设计值。时钟、事务、可见性、单一记账及兼容性约束不可由调参覆盖。

## 1. 模块所有权与入口

| 所有者与位置 | 写入职责 | 禁止越界 |
|---|---|---|
| T1 · oot-core/src/model.ts、index.ts、simulation.ts、campaign.ts、city/ | 扩展公共类型、导出、解析、事务复制、时钟、调度与投影。city/model、market、client-state、rival-policy、rival-economy、intelligence、tender、defense、contract、preview、invariants 按切片落地 | 零运行时依赖，不引入 Zod、平台、I/O、宿主时间、Math.random 或模型运行时 |
| T3 · content/campaign、oot-content/src | 由 core 定义数据接口。city-v1.json 放机构、规则、内容键，commissions-city-v1.json 放专用 offerOnly 模板，展示文本放独立双语表。browser.ts 严格校验，index.ts 组装 loadFullContent | 数据不执行脚本。不得让展示键控制结算或将新模板混入普通抽池 |
| T1 · oot-platform、oot-persistence | GameSession、体验契约、回放、指纹、继承及保存链。内部信任边界包含领域快照与校验 Worker | 宿主只能从包的公开入口取得能力，不跨包引用 src |
| T2 · apps/web | content.ts 按相同版本拼装数据，消费公开视图与事件、派发命令、管草稿及展示降级。DSH 继续复制 Web 构建和完整内容 | 不自行打分、过滤可用性、扣费、读私有城市或修改宿主认证 |
| T3 · apps/sim-cli、harness/m6 | 完整内容入口、可复现命令记录、Bot、断言与报表。开发夹具单独导入 | 不进入生产模块图，不改旧默认策略和验收统计 |

Web 运行时调用顺序保持 `host → GameSession.send → dispatchCommand → Result → projection/view`。新增 type='city' 的解析分支放在通用 v.job 校验之前。保留既有 campaign 解析器供非城市规则使用。扩展 apps/sim-cli/src/experience-command-coverage.ts 的顶层穷举并单列 CityAction 分类。

## 2. 状态的唯一来源

采用 `Content.campaign.city?` 与 `CampaignState.city?`。下表是字段字典，名称和单位作为实现约定。CityState 不包含另一份玩家现金、总时间、角色表或正式进度。

| 对象 | 最小字段和约束 |
|---|---|
| OrganizationDef | id、kind（enterprise / bigtech-bu / rival-studio）、name/nameEn、anchorId、portraitId、templateIds、personaId、偏好向量和权重。对手引用 policyId，禁止引用运行时代码 |
| CityState | schemaVersion=1、unlockedAtSlot、lastResolvedSlot、nextSerial、rng、market、organizations、rivals、tenders、deployments、intelligence、assets、achievements、history。Record 用稳定 ID，遍历按 ASCII 升序 |
| MarketState | week=floor(absoluteSlot/28)、currentTrend、nextTrend、scheduledOpportunities、publicOutcomes、已发单和答辩计数。只存日程，时间取 State |
| OrganizationState | orgId、trust、maturity、priceSensitivity、pressures{scope,deadline,budget,compliance}、familiarityByActor、lastDelivery、recentOutcomes、nextInviteSlot。压力可并存，签约后不回写合同 |
| RivalStudioState | id、cashCents、capacity、projects[{sourceId,dueSlot,remainingWork,costCents,feeCents,rescueIssued}]、specialty、reputation、pressure、relation、recentActions。对手余额仅约束自己，绝不写玩家账本 |
| TenderState | id、orgId、kind、templateId、major、postedAt、closeSlot、status、version、公开条款、私有偏好快照、sealedRivals、demo?、submitted?、defense?、scoreReceipt?、offer?、jobId?。一个 ID 最多一份生效合同 |
| DemoState | id=demo:<tenderId>、style、tier、team: Member[]、targetWP、progress、weighted、defects、quality、evidenceIds、assetId?、lastPositiveFullWP、finishPotentialWP、实际贡献者与人槽。仅售前，投入按 State.resources 的 job 键关联 |
| CityDeployment | id、tenderId、actor、focus、startedAt、until、status。外派地点是派生展示。完成、撤回或终止后只释放同一 owner 的锁 |
| IntelReport | id、orgId、tenderId、kind、sourceActorId、observedAtSlot、expiresAtSlot、confidencePermille、evidenceId、payload。预算为分币区间，偏好为标签，约束为枚举，技术风险为风险键，同行意向为公开倾向档 |
| DefenseState | round、maxRounds、promptId、evidenceIds、speakerId?、leadId?、answers、delta、draftTerms、until。问题和选项顺序可重放，不能在读面板时生成 |
| ContractTerms | termsVersion=1、tenderId、orgId、templateId、sourceKind、sourceId?、major、pricePermille、advancePermille、extraWorkSlots、localOnly、minTeamSize、evidenceIds、riskFlags、phases[]。每期存 frozenWorkWP、extraWork、committedWP、reworkBaseWP、penaltyBaseCents、feeCents、factorNum/Den。签前只在 offer，生效后以 Job.cityTerms 为准 |
| 成长及历史 | achievements 存 legacyWin、majorDelivered 等跨章证据。assets 按模板族和证据去重。history 只保留有界公开摘要与关联 ID，历史解释由合法日志投影重建，不能用当前角色或偏好代替当时事实 |

**生命周期与体积**　新局无 city。启用城市内容且 chapter 首次到达 2 时在该命令内原子创建，迁移时在 applyMigrationSnapshot 完成进度映射后创建。初始 lastResolvedSlot 等于当前槽。ID 按 `city:<runs>:<serial>` 单调递增，序号入档。签约用 `job:<tenderId>`，命令不可传入 Job 或金额结果。结束机会可在周切换后压缩，保留关联活跃 Job、未结对手项目、未到期报告和收据索引。近 28 条新闻、每机构近 8 次结果为待校准留存上限。不得裁掉命令日志、正式账本或仍被引用的状态。cloneCampaign 必须深复制所有可变分支，Job.cityTerms 的数组也要断开引用。

## 3. 时钟与占用

### 3.1 一次结槽的固定顺序

1. 现有 parse、破产、结局、版本、pending 检查先行。已抽到事件的 advance 只保存 pending，不结算城市。choose 成功才进 resolve。普通指令、反复读档、打开界面、预览、领奖均不走市场 tick。
2. 在槽 s 开始按原顺序恢复 waiting、处理既有 working，包括已签城市 Job。再按 ID 处理未完成 Demo，使用同一局部剩余算力、quota、purchased、worked。先完成正式合同是玩家可见的优先级。事件只影响原目标 Job。
3. 沿用原加班、夜间清理、饥饿、日周结、旧债和超期。以槽首占用及本槽实际出勤判定恢复，再推进一次时钟。外派和现场出席令 actor.busyUntil=s+1，沿用已有忙碌互斥。提前答完也保留当槽 owner，不造零额 resources、XP 或负载。只在 s+1 释放本次占用，不能清掉别的锁。
4. 在新边界 n=s+1，先处理正式履约终态，再收外派回报、Demo 完成、释放过期锁。按 tenderId 截标和处理答辩、签约超时。再推进已有对手项目，结算到期结果。刚授予的项目下一槽才开工。按 orgId 更新客户压力，周界先兑现上周预告再排下周机会。清失效报告、归档并写 lastResolvedSlot=n。该步骤只允许从 resolve 成功路径调用一次。
5. 非结槽的 deliver、拒签、撤标及即时答辩结果走同一终态处理函数，在对应命令内完成。按旧→新状态边沿发事件，禁止每条命令扫描重复发奖。保留 SLA、tickCampaign、reserveOffice、crisis 尾部校验。任何失败丢弃整个候选，包括抽样、临时占位和事件。
6. 若进入破产，城市未决事项随本局冻结，重开走现行 restart，仅继承原有项目允许的图鉴与创始人经验。结局冻结期间无法借城市操作推进，显式 endless 后恢复并逐槽检查 challengeAllows。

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
| scout(actorId,focus) | open，能在截止前收到有用报告，未查过该焦点。建立外派，标的仍 open。切片仅 tech-dd | INTEL_TOO_LATE、ACTOR_BUSY |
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

**分期范围**　普通城市合同每期 frozenWorkWP 取该期公告基础工作及已列明的 requirements，逐项只算一次。extraWork 是谈判新增量，只加到首期。committedWP = frozenWorkWP + extraWork，reworkBaseWP = committedWP。返工一次加该期 reworkBaseWP 的 20%，不滚入下一期。危机时所有期 committedWP 之和须 ≤40 WP。答辩前后 previewDefense 返回 canSignNow、reason、totalWP、slackBefore/After 与成本差。当前危机下把 40 加至 50 的选项置灰，直接派发同样拒绝，仍可书面维持或拆期。日后财务变化须在确认时复检，允许拒签。

**来源与计价**　每期取原始未折价报酬 R（分）、规则倍率 S（0.83 写作 830/1000）、原定总工作量 W、承接量 w，且 0<w≤W。公开和直签 w=W。救火与分包只转移一笔已冻结的未完成范围 w，签单方不再执行这一段。救援模板限定同族单阶段、无隐含追加项，frozenWorkWP=w、extraWork=0。来源若跨期，首版只转出有确切 R、W、w 的单一期，无法拆明则不发。sourceId 唯一且不递归。

- 未乘报价的精确基数 B = R × S × w/W。p 为最终 pricePermille，公开用玩家报价，固定来单用明示比例（分包 1000，救火 1150–1500）。不继承上家折扣。penaltyBaseCents = round(B)，feeCents = round(B × p/1000)。只对各自最终金额舍入，禁止先把份额或合并倍率取到千分位。
- 兼容展示用 factorNum/Den = (R × w × p)/(救援或本期模板原价分 × W × 1000)，按同一 WP 单位约分。Job.rewardFactor 仅为该比值派生值，公开同模板等于 p/1000。城市金额读取 feeCents，既不反算又不再次乘倍率。

**现金**　首次 submit-bid 时按是否拥有 contract 锁定 advancePermille 为 300 或 500，改价不重读软件。固定来单在创建时锁定。谈判仅按已选条款变更一次。签约预付 round(首期 feeCents × advancePermille/1000)，记一次 advance:<job>。之后研发、切档重载和重开面板都不改。后续阶段不重复预付。各期以 feeCents 为底，沿用评级、迟交和长期 CRM，净结扣当期未清预付，清零后才换期。违约退未清预付并另罚 round(该期 penaltyBaseCents × 300/1000)，资源与已结期独立。按 [三笔算例](M6_BALANCE_PROTOCOL.md) 核实每笔与 liquidCash。

**章节**　提取 `hasMajorCooperation(s,c)`，由 chapterGoal、finaleGoal 共用。第 3 章原有声望 ≥20、liquidCash ≥4000、网络 ≥2 全保留。城市启用时以下任一条件可满足第四项。

1. 有有效 legacyWin 摘要或原 finale.bids 中的 won，原记录继续只读，不能追溯发奖。
2. 第 2 章起来自 major=true 且已最终 delivered 的城市项目，公开、直签、救火及分包同判。仅赢、拒签、仅预付、部分阶段与违约均不算。
3. 第 3 章起新发且最终交付的非城市 multi 或 retainer（至少两阶段），按 posted ≥ chapterStarted 判断。普通板仍为五单。保底采用专用非城市 offerOnly 模板，multi、每期 20 WP、两期、requirements=[]、无人员或部署硬线，危机合计恰为 40。报价与时限由 R12 对齐普通同档并登记，R13 接入。

**保底时钟**　进入第 3 章时记 anchor=chapterStarted。在 [anchor,anchor+28) 内按原 accept 的实际准入记录是否曾有可接的普通多期单，单看抽到模板不够。每过 28 槽先结上一窗，再计新窗。若未达标、没有可继续的合格在手单且该窗没有可接自然单，发唯一邀请 `fallback:<runs>:<anchor>`，offerUntil=anchor+28+28。随后 anchor 加 28。到期先关旧再判新窗，未接可重发，忽略或拒绝不吞掉下次保障。只认新窗自然单，不把保底自身算作出现。取得业绩或离章即关未接邀请，保留已接履约。邀请独立于日刷 posted，确认时在同一事务内 postedJob→普通 accept，不走城市报价、信任或 board RNG。存窗界和标志防重读重发。

第 2 章仍需本章三期 retainer 末期质量 ≥80 及两项高级版本，第 4 章沿用两类纪念物、研究 ≥30、净偿付 ≥6000。保留 requiredForChapter。完整内容启用 city 后核心拒绝新增 campaign/bid（LEGACY_BID_DISABLED），Web 同步关入口。无 city 定义的旧夹具保持旧行为。

## 6. 随机、公开信息与报告

- 城市内部独立非零 uint32 流，按 `mix(seed XOR salt)` 派生，复用原 mix 和 xorshift32 步进，salt 固定为 market 0x4d360001、rival 0x4d360002、client 0x4d360003、intel 0x4d360004、defense 0x4d360005、demo 0x4d360006。保存游标与抽取次数。不得取原 board、event、quality、clarifyRng 的下一个数做种子。
- 仅在排趋势或发包、锁定同行、客户周期更新、报告完成、抽题、样机质量判定时分别消耗对应流。唯一确定分支不抽，切片固定题不动 defense。先固定 ID 顺序后计算，禁止 localeCompare、随机排序和运行时 exp。正式项目合法加入工作队列后沿用原事件和质量流。隔离断言以相同正式任务和输入为前提。
- `RivalPolicy.evaluate(context: Readonly<RivalDecisionContext>): readonly ActionWeight[]` 仅取下面的复制值。公告时按 ID 过滤、算权、采样，封存 action、pricePermille、style、evidenceIds、Q、可承诺人数、排程、成本、publicHistoryCutoff。放弃不抽质量。评委只在评标时读取私有偏好算 F_bid 与 P，绝不把分项真值回传选择器。
- 市场只发布获选方、已公开的签约价档、已交付的定位及履约结果。不公布玩家失败底价或全套证据。同一公开历史下改变玩家私有草稿、现金、预览次数，同行权重与封存结果逐字节相同。

| 上下文 | 仅可传入的值 |
|---|---|
| self | 本家 ID、策略权重、能力与证明标签、声望、现金与已预留成本、产能、已排项目剩余量和期限、承诺人数、公开同类参评历史 |
| notice | tenderId、客户 ID、类型、级别、可见评价标签、公开模式和硬线、允许价格、软区间、原始报酬、公开规则倍率、WP、工作槽、minTeamSize、截止与授予窗口 |
| market | 已公告趋势、时间、截止日前已公布的成交价档、定位与履约结果 |
| 禁止 | State、完整模板与机构对象、第一或第二偏好、精确理想价、未公开风险、玩家资金/方案/情报、其他同行封存动作或任何 RNG 游标 |

公告公开所有一票否决、费用、最高价、可见评价标签与时间。报告只缩小偏好、理想价和风险区间，到期仍可读历史，不能充当有效证据。置信度说明来源与粒度。固定公告可见内容只替换客户私有字段，同行权重、选择、质量、抽取次数必须逐字节相同，评委结论可变。

## 7. 公开视图与平台

保留 EXPERIENCE_CONTRACT=1 原成员，增量接口设能力标记 `cityContract:1`。旧生产者没有标记时关闭入口并显示版本说明，不回退到旧投标。若需破坏既有字段语义，另升契约、同步全部生产者和消费者。新增公开形状如下，类型名指本节约定。

```ts
type CityIdentity = RevisionIdentity & {
  cityContract: 1
  tenderId: string
  tenderVersion: number
  draftKey: string
}
type CityPreview = CityIdentity & {
  legal: boolean
  error?: string
  costs: readonly Fact[]
  constraints: readonly Fact[]
  alternatives: readonly Fact[]
  publicRange?: readonly [number, number]
  signability?: { canSignNow: boolean, reason?: string, totalWP: number,
                  slackBefore: number, slackAfter: number }
  opportunity?: { actorSlots: number, displacedWP?: number, basis: string }
}
interface CityExperience {
  getCityView(): CityPublicView | null
  previewIntelAction(input: ScoutDraft): CityPreview
  previewDemoBid(input: DemoBidDraft): CityPreview
  previewDefense(input: AnswerDraft): CityPreview
  previewContract(input: ContractDraft): CityPreview
}
```

- 四种 Draft 都有 tenderId、expectedVersion、draftKey，分别附对应命令的候选载荷。DemoBidDraft 支持仅选定位、团队和报价阶段，缺项返回条件和原因。公开区间限可解释的价格或分数上下界，界面标单位与前提。不得通过试报价泄露私有最优点。
- getViewModel 的 campaign、catalog、jobs 与城市展示均逐字段新建，禁止浅展开、复用嵌套数组或只靠删键。剔除原 clarifyRng、原始 city、私有配置及全部随机游标。CityPublicView 仅导出公告、可用行动、玩家有效报告、时窗、个人投入、己方条款、新闻与公开回执。体验契约若有消费者依赖删除字段，同步升版并测试。预览只读、不抽样、不保存、不发事件、不耗 ID。NextPeriodPreview 和 ActivityPreview 使用共用占用服务与停工结果。签约可行性在答辩及合同预览必填，样机给机会成本及计算依据。
- 身份比对包括 contract/contentVersion/revision/lineageId、cityContract/tenderId/tenderVersion/draftKey。任何一项变化即丢弃旧建议。仅 send 成功写合法日志并增加 revision。展示闭包不持有 workerSnapshot，可信建议与保存 Worker 继续按现有协议处理原始快照。
- 沿用 DomainEvent 的 type/message，增加可选结构化公开载荷，以 eventId、tenderId、jobId、slot、reasonCodes、facts 表达。事件包括 CityOpened、OpportunityPosted、ScoutReturned、DemoReady、BidSubmitted、HearingOpened、TermsChanged、BidResolved、ContractSigned、CityDeliveryRecorded、RivalDelayed、LeadOffered。键按实体、转换版本和事件序号构造，先采集当次分项再重置。ExperienceProjection.observe 与重放生成相同公开历史。纯文案本地化不入状态与规则哈希。
- 分包来单或直签走同一 confirm/decline。M6.4 自主线索提供 `{type:'city',action:'respond-lead',leadId,expectedVersion,choice}`（inspect / keep / rest），替代 tenderId。inspect 只展示关联机会，之后外派另行确认，keep 只标记保留到到期，rest 结束提示。不同 lead 不能重复更新同一机会。

## 8. 存档、迁移与回放

| 来源 | 明确处理 | 必验反例 |
|---|---|---|
| 同引擎、内容版本及有效指纹 | 保持 schemaVersion=1 的严格恢复路径，使用 seed 或 baseSnapshot + 合法 commands 重演，校验 stateHash，重建投影 | 事件悬停、外派中、ready、submitted、答辩各轮、签约前后、阶段等待、违约、结局和无尽均逐步核对 |
| 同版本纯文案变化 | simulationContent 纳入影响解锁、模板、策略、题目条件及效果、权重、顺序、硬约束、资产上限的全部结构和数值，排除名称、译文、头像与坐标。仍按版本管理约定发布内容 | 同版本只变文案则 contentHash 可变、rulesHash 不变。变规则必须变指纹。提升 contentVersion 后即使只变文案也按版本不兼容处理 |
| 0.16.0 / office-2 原档 | 新引擎严格 restore 拒绝。由隔离的同版过渡导出器用固定旧规则、原 baseSnapshot 与合法命令严格重演并核对 stateHash，再用验证后的领域状态提取 v2，不从旧摘要猜测资产与资金。原版重演本就缺失的历史不可追认 | 拒绝错版本、错指纹、错哈希或不完整回放，保留源槽和当前会话。导出器不可静默链接到新模拟或接受外部脚本 |
| 仅有 0.16 摘要 | 标记 legacyEconomy，列出能读出的章节、已完成项及缺失资产。缺少已验证的完整来源时仅供预览，不把旧 cash 变成新局可支配资金。引导从原完整存档重导，有原档时可在旧版继续原局 | 不假定零负债、按贷款上限扣钱、伪造退款或以丢资产为代价自动覆盖。无法验证时报 MIGRATION_UNAVAILABLE，不进入成绩、章节或平衡样本 |
| 旧胜标与已过章节 | 已验证领域记录中的 won 映为 legacyWin，缺失则明确“旧胜标无法证明”，允许以普通多期履约替代。不降低已证章节，不发历史奖金 | 已有 baseSnapshot 可能本来就没有 bids，成功重演也不能还原未知结果。重复导入不新增业绩 |
| 新版显式继承 | 外层 schemaVersion=1 与迁移子版本 migrationVersion=2 分开。固定 sourceEngine、sourceContent、sourceRulesHash、映射表版本、snapshotHash 与验证后的来源状态。只处理已登记的组合 | 版本未知 INCOMPATIBLE_SAVE，摘要错误 HASH_MISMATCH，数据不足 MIGRATION_UNAVAILABLE。与严格恢复分测 |

### v2 规范化顺序

1. 保留已校验的稳定进度（包括 chapter、completed、debtPaid、软硬件、招募/版本、关系、搭档、已赠礼记录、纪念物、结局）、有来源的 legacyWin / majorDelivered、客户信任和合法复用次数。映射前显示来源及差异。丢弃在手订单、未决事件、日程、抽样游标、训练、派遣、在途项目、旧工位锁、市场队列和未决谈判，逐项列为新局重置。缺失关键字段拒绝，不能拿空数组补证。
2. 按分保存 cash、loan、活跃 Job 未清预付合计、liquidCash 与已发生未付电费。校验 `liquidCash = cash − loan − 未清预付`。新现金 = liquidCash − 未付电费，贷款、预付和电费归零。只结一次已发生费用，不按硬件预收。新现金为负或原局破产时拒绝经济继承并列出差额，原存档不变。旧债结清标记独立保留。例 10273.90 − 5000 − 273.90 = 5000。继承局标来源，不混入自然新局统计。
3. Core 公开同一 capacityForCompute 供升级与初始化调用。office-2 的 0–5 级依次为 [120,200,800,3000,10000,24000]，0 级来自 balance，vllm 只作用本地 reason。后续规则按版本映射。保留 office.items 的 id、kind、slot（含未摆放）、nextId。核对 catalog、≤64 件、唯一 ID、区域与 officeSlots(chapter)，nextId 大于全部现有编号，重置 revision 和 reservations。已知家具仅因目标布局缩小失去位置时收入库存并告知。源档先验布局合法性，重复编号、非法件或未知类型拒绝，防止伪造退款。
4. completedProjectIds 只收录已验证完成的项目，按项目定义映射。chapterGoal、projectViews、project-start / next 共用完成谓词，不造虚假 route、step 或 Job，不再领研究。未完路线重新开始并列明。chatLog 按 thread ID 与回复索引校验并保留，已选回复不可再领。任何无法验证的重置项先展示。
5. 以新时钟 0 初始化，先映射章节再发一次五单。仅第 0 章允许 openingJobs，后续章用对应普通池，board 恰走五抽。禁止 createInitialState 先抽教学板再抽普通板。随后按章建城市和保底计时。继承不造正在执行的 Job。

预览列原值、来源、保留值、净额、不可恢复项。玩家确认后才写独立目标。Node、Browser 同步更新 extract/apply、decode、migrate、restore、save 与 checkpoint 前缀。baseSnapshot 保存规范化起点，加载后手存、自动存、CLI 重存与导出均保留。规范化必须幂等，二次应用不重扣电费、重新发奖或多抽。测试 CAS、五份备份、切档、重启和损坏回退。开发版单独升规则、内容和映射版本，0.17.0 仅给最终候选。

## 9. 不变量与检查点

任一非法命令必须 `result.state === original`、原对象深哈希不变、events 为空、命令数和 revision 不增。相同合法输入与版本逐步比较状态、两类流水、公开投影及分流游标。一个人不能同时承担两项排他任务，一个席位最多一个 owner，一个 tender 最多一个正式 Job 和一次预付。无 pending 双结槽、幽灵占位、负 Token、越权合同、私有事实泄露或反复发奖。具体反例及失败分级见 [验收矩阵](M6_ACCEPTANCE.md)。
