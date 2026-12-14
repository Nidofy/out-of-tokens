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
| DemoState | id=demo:<tenderId>、style、tier、team: Member[]、targetWP、progress、weighted、defects、quality、evidenceIds、assetId?。仅售前使用。投入通过 State.resources 的 job 键关联，不伪造 Job |
| CityDeployment | id、tenderId、actor、focus、startedAt、until、status。外派地点是派生展示。完成、撤回或终止后只释放同一 owner 的锁 |
| IntelReport | id、orgId、tenderId、kind、sourceActorId、observedAtSlot、expiresAtSlot、confidencePermille、evidenceId、payload。预算为分币区间，偏好为标签，约束为枚举，技术风险为风险键，同行意向为公开倾向档 |
| DefenseState | round、maxRounds、promptId、evidenceIds、speakerId?、leadId?、answers、delta、draftTerms、until。问题和选项顺序可重放，不能在读面板时生成 |
| ContractTerms | tenderId、orgId、templateId、sourceKind、major、pricePermille、frozenWorkWP、extraWork、advancePermille、extraWorkSlots、localOnly、evidenceIds、riskFlags。offer 持有候选，签署后只在 Job.cityTerms 保存生效版本 |
| 成长及历史 | achievements 存 legacyWin、majorDelivered 等跨章证据。assets 按模板族和证据去重。history 只保留有界公开摘要与关联 ID，历史解释由合法日志投影重建，不能用当前角色或偏好代替当时事实 |

**生命周期与体积**　新局无 city。启用城市内容且 chapter 首次到达 2 时在该命令内原子创建，迁移时在 applyMigrationSnapshot 完成进度映射后创建。初始 lastResolvedSlot 等于当前槽。ID 按 `city:<runs>:<serial>` 单调递增，序号入档。签约用 `job:<tenderId>`，命令不可传入 Job 或金额结果。结束机会可在周切换后压缩，保留关联活跃 Job、未结对手项目、未到期报告和收据索引。近 28 条新闻、每机构近 8 次结果为待校准留存上限。不得裁掉命令日志、正式账本或仍被引用的状态。cloneCampaign 必须深复制所有可变分支，Job.cityTerms 的数组也要断开引用。

## 3. 时钟与占用

### 3.1 一次结槽的固定顺序

1. 现有 parse、破产、结局、版本、pending 检查先行。已抽到事件的 advance 只保存 pending，不结算城市。choose 成功才进 resolve。普通指令、反复读档、打开界面、预览、领奖均不走市场 tick。
2. 在槽 s 开始按原顺序恢复 waiting、处理既有 working，包括已签城市 Job。再按 ID 处理未完成 Demo，使用同一局部剩余算力、quota、purchased、worked。先完成正式合同是玩家可见的优先级。事件只影响原目标 Job。
3. 按实际出勤更新精力、压力、负载与恢复。外派及出席答辩的角色计入占用，避免同槽休息。沿用原先加班、夜间清理、饥饿、日结、周结、旧债、超期与自动违约逻辑。绝不额外增加 absoluteSlot。
4. 在新边界 n=s+1，先处理正式履约终态，再收外派回报、Demo 完成、释放过期锁。按 tenderId 截标和处理答辩、签约超时。再推进已有对手项目，结算到期结果。刚授予的项目下一槽才开工。按 orgId 更新客户压力，周界先兑现上周预告再排下周机会。清失效报告、归档并写 lastResolvedSlot=n。该步骤只允许从 resolve 成功路径调用一次。
5. 非结槽的 deliver、拒签、撤标及即时答辩结果走同一终态处理函数，在对应命令内完成。按旧→新状态边沿发事件，禁止每条命令扫描重复发奖。保留 SLA、tickCampaign、reserveOffice、crisis 尾部校验。任何失败丢弃整个候选，包括抽样、临时占位和事件。
6. 若进入破产，城市未决事项随本局冻结，重开走现行 restart，仅继承原有项目允许的图鉴与创始人经验。结局冻结期间无法借城市操作推进，显式 endless 后恢复并逐槽检查 challengeAllows。

### 3.2 一个可用性服务，多种行为

抽取 `availability(state, content, actor, intent, exceptOwner?)`，返回 {legal, reason, until?, owner?, facility?}。同一服务供派遣、预览、VM、建议和反向检查使用。exceptOwner 只允许更新本人当前团队。原 actor.busy 与 lifeBusy 的语义差异保留。

| 行为 | 占用及互斥 | 释放和成本 |
|---|---|---|
| 正式工作 | accepted/working/review/waiting 的已有成员持续占用。澄清、响应 SLA、切版、训练、远征、加班、故事和生活入口均检查冲突 | 沿用原角色、工位与加班规则。未派人接单不凭空占人 |
| 外派 | 当前工作槽，未加班、未远征、无任务或个人占用、精力够，专用 owner 到 s+1。占人不占工位。记录消耗前后数值和报告到达时间 | 开始时一次性扣精力，拒绝重复调查同一标的同一焦点。无现金情报费。截止后不返还已经花掉的时间 |
| 样机 | 1–2 名互异 worker，检查版本模式、挑战、精力、所需席位。以 Demo 团队建立长期 owner，不能用 busyUntil 锁死其自身生产。reserveOffice 接入同一 wanted 与 seat 集合，布局变更也校验 | 工作槽用公共执行内核，夜间不接加班且照常休息。完成、放弃、撤回或到期释放席位。资源不足零进度、零扣费，显示原因并可退出 |
| 答辩 | 可选一名主讲和一名不同的技术伙伴，首答时验证空闲与会议席，白天只占当前一槽。后续同槽续答复用 owner，跨槽改为书面或重新验人。无空位或夜间有免费书面选项 | 现场代表付一次当槽精力，不消耗算力。下一槽释放，提前结束不抵消已出席成本。保存重开不重复付费 |
| 茶歇和自主活动 | 保留原茶会发起条件及原普通角色收益。明确排除外派、答辩出席和当前工作槽的样机成员。生活地点不是授权依据 | 下班自然故事不占时、不替玩家接单、不抢睡眠、不隐性改好感。工作外派与正式任务都不得豁免疲劳 |

冲突测试必须双向覆盖，包括先外派后训练和先训练后外派。地点在展示投影扩展为 city，不把新地点塞入现有 visit 可选场景。对 story、tea 等原来不完全依赖 occupied 的分支单独做回归。

### 3.3 执行内核的提取边界

先以原命令轨迹证明纯重构等价，再从 resolve 提取有序工作分配、单成员产出与扣量服务。接收 WorkItem 适配器、资源上下文和质量抽样器。正式任务保持原排序、舍入、技能匹配、支持位预算、负载、工位、搭档、研发及 RNG 调用次序。Demo 复用 worker 路径，只在完成时产出 PoC 证据。缺陷、波动用独立 demo 流，不发正式 Ready、交付经验奖励、回款、SLA、章节计数或生活共同交付。基础出勤效应沿用，禁止用假订单刷交付。

资源可行性同时更新 estimateResources、forecastAssignment、previewPeriod、activityEffects 和建议服务。资源表仍用 units/quota/purchased/electricity 及角色、模式、job。预估与实际共用计量函数，禁止将预估记账。正式合同先分配后的可用量才是 PoC 的上界。

## 4. 命令、截止和竞标生命周期

以下为拟增联合类型的载荷约定。每个动作带 `{type:'city',action,tenderId,expectedVersion}`，expectedVersion 只比较领域 Tender.version，不使用 UI revision 参与回放。所有新字段严格拒绝未知键、非安全整数和无效引用。成功改变该标的时递增 version，重复点击旧版本返回 STALE_TENDER。涉及城市但不改变标的的行为见下文。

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

**枚举与错误优先级**　style 取 experience / technical / local，tier 取 concept / standard / deep，focus 取 tech-dd / coffee-chat / market-research，kind 取 public / direct / rescue / subcontract。切片只接纳 standard、tech-dd 和 public。以根命令解析和全局锁为先，再依次判功能开放、实体存在、expectedVersion、阶段与截止、资格、出席及资源。缺失标的报 UNKNOWN_TENDER，已关闭功能报 CITY_LOCKED。expectedVersion 是大于等于 0 的安全整数，UI 只带回视图给出的值。respond-lead 另以 leadId 定位。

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

**签约**　在事务内部调用 postedJob，再调用从 accept 抽出的同一校验与激活函数。专用模板须 offerOnly，不能被普通抽取、scope 重定向、project-start 或旧 bid 再次发放。按模板含 requirements 的工作量计算危机小单限制时加入承诺范围。新增工作量只作用第一阶段，后续重置按原模板。期限调用 deadlineAfterWorkSlots，明确额外工作槽及 duration。合同固化本地要求，对初次和换队 assign、实际出勤、预估和无尽条件共同生效。公开承诺为全本地时全部成员必须支持并选择 local，不预扣未来算力。

**救火与分包**　来源项目先冻结剩余范围和应付价。选择同族 offerOnly 单阶段救援模板，明确只做未完部分。用合同中的 frozenWorkWP 覆盖首期基础量，extraWork 仅记谈判新增量。报价先按原基础报酬 × 未完占比取对应部分，再对救火用一次溢价、分包用一次公示比例，转换为该模板的唯一 rewardFactor。此类固定来单可低于原公开投标报价下限。危机检查和重做基数看真实承诺量，违约基础罚金按对应救援模板计算并在签前明示。不得把同一份工作同时交给同行和玩家。

**现金**　报价写一次 Job.rewardFactor=pricePermille/1000，cityTerms 内的报价仅用于审计且必须相等。首次预付沿用原始基准 × 倍率 × 预付率，合同软件的 50% 与默认 30% 在报价条款生成时锁定，谈判变更在此基础上一次形成最终费率。只入一次 advance:<job>。settlement 延续等级、逾期、长期 CRM 和每阶段计费，CRM 不计入预付基数。违约追回未结预付并按未乘报价倍率的基础报酬 ×30% 扣罚。禁止覆盖 Job.advance、双乘倍率、追加城市场外奖金或以签约绕过 liquidCash。M6.1 单阶段起步，M6.3 再开多阶段并明确每阶段报价。

**章节**　提取 `hasMajorCooperation(s,c)`，由 chapterGoal、finaleGoal 共用。第 3 章原有声望 ≥20、liquidCash ≥4000、网络 ≥2 全保留。城市启用时以下任一条件可满足第四项。

1. 有有效 legacyWin 摘要或原 finale.bids 中的 won，原记录继续只读，不能追溯发奖。
2. 第 2 章起来自 major=true 且已最终 delivered 的城市项目，公开、直签、救火及分包同判。仅赢、拒签、仅预付、部分阶段与违约均不算。
3. 第 3 章开始后新发且最终交付的非城市 multi 或 retainer（至少两阶段）。允许全程走原看板。若本章连续一周未出现可接的此类单且条件未满足，在下一周提供可反复等到的固定普通多轮邀约，走原 postedJob，不能替换日常五单或消耗 board RNG。

第 2 章仍需本章三期 retainer 末期质量 ≥80 及两项高级版本，第 4 章沿用两类纪念物、研究 ≥30、净偿付 ≥6000。保留 requiredForChapter 项目条件。新增普通保底邀约为 offerOnly，不计城市信任，无投标费。完整内容启用 city 后在核心与 Web 同步关闭新增 campaign/bid，报 LEGACY_BID_DISABLED。无 city 定义的旧规则夹具保持旧行为。禁止靠隐藏 UI 防止双系统并存。

## 6. 随机、公开信息与报告

- 城市内部独立非零 uint32 流，按 `mix(seed XOR salt)` 派生，复用原 mix 和 xorshift32 步进，salt 固定为 market 0x4d360001、rival 0x4d360002、client 0x4d360003、intel 0x4d360004、defense 0x4d360005、demo 0x4d360006。保存游标与抽取次数。不得取原 board、event、quality、clarifyRng 的下一个数做种子。
- 仅在排趋势或发包、锁定同行、客户周期更新、报告完成、抽题、样机质量判定时分别消耗对应流。唯一确定分支不抽，切片固定题不动 defense。先固定 ID 顺序后计算，禁止 localeCompare、随机排序和运行时 exp。正式项目合法加入工作队列后沿用原事件和质量流。隔离断言以相同正式任务和输入为前提。
- `RivalPolicy.evaluate(context: Readonly<RivalDecisionContext>): readonly ActionWeight[]` 只接收该机构自己的运营快照、已公告条款、市场、过往已发布结果。上下文按白名单新建，不传 State、Draft、报价、私有现金、未公开情报或候选预览。发布时由 core 检查合法性、排序、采样一次，存 action、报价、分项和 publicHistoryCutoff。只在后续新公告适应，不因改价、预览、反复开关而重掷本标。
- 市场只发布获选方、已公开的签约价档、已交付的定位及履约结果。不公布玩家失败底价或全套证据。同一公开历史下改变玩家私有草稿、现金、预览次数，同行权重与封存结果逐字节相同。
- 公告公开所有资格、一票否决、最高可签价、时间与不可逆费用。情报仅缩小理想预算、倾向和风险的区间。报告到期后可读带时间戳的历史，不能继续作为活证据。置信度描述证据来源和粒度，不是胜率。报告不得改变底层偏好。若信息到期，投标仍可凭公告完成。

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
- getViewModel 原有 campaign clone 与 catalog 展开必须显式排除 city，改以白名单导出公开机构、可选行动、有效报告、截止、自己已耗成本、听证、签约条款、新闻与回执。技术预览只读公共事实和自己的状态。纯函数返回深拷贝，不能调用抽样、保存、发事件或消耗 ID。NextPeriodPreview 显示城市占用、预期完成、算力不足和窗口到期。ActivityPreview 纳入 city 行为。严禁从旧的空闲角色列表直接推断。
- 身份比对包括 contract/contentVersion/revision/lineageId、cityContract/tenderId/tenderVersion/draftKey。任何一项变化即丢弃旧建议。仅 send 成功写合法日志并增加 revision。展示闭包不持有 workerSnapshot，可信建议与保存 Worker 继续按现有协议处理原始快照。
- 沿用 DomainEvent 的 type/message，增加可选结构化公开载荷，以 eventId、tenderId、jobId、slot、reasonCodes、facts 表达。事件包括 CityOpened、OpportunityPosted、ScoutReturned、DemoReady、BidSubmitted、HearingOpened、TermsChanged、BidResolved、ContractSigned、CityDeliveryRecorded、RivalDelayed、LeadOffered。键按实体、转换版本和事件序号构造，先采集当次分项再重置。ExperienceProjection.observe 与重放生成相同公开历史。纯文案本地化不入状态与规则哈希。
- 分包来单或直签走同一 confirm/decline。M6.4 自主线索提供 `{type:'city',action:'respond-lead',leadId,expectedVersion,choice}`（inspect / keep / rest），替代 tenderId。inspect 只展示关联机会，之后外派另行确认，keep 只标记保留到到期，rest 结束提示。不同 lead 不能重复更新同一机会。

## 8. 存档、迁移与回放

| 来源 | 明确处理 | 必验反例 |
|---|---|---|
| 同引擎、内容版本及有效指纹 | 保持 schemaVersion=1 的严格恢复路径，使用 seed 或 baseSnapshot + 合法 commands 重演，校验 stateHash，重建投影 | 事件悬停、外派中、ready、submitted、答辩各轮、签约前后、阶段等待、违约、结局和无尽均逐步核对 |
| 同版本纯文案变化 | simulationContent 纳入影响解锁、模板、策略、题目条件及效果、权重、顺序、硬约束、资产上限的全部结构和数值，排除名称、译文、头像与坐标。仍按版本管理约定发布内容 | 同版本只变文案则 contentHash 可变、rulesHash 不变。变规则必须变指纹。提升 contentVersion 后即使只变文案也按版本不兼容处理 |
| 0.16.0/office-2 → 新版 | 严格 restore 拒绝。显式选择继承，校验来源白名单、snapshotHash、形状、范围及 ID 后走版本映射。旧快照无 bids，绝不读取未验证 commands 猜胜负。保留现有 completed 与 chapter，不降章，不补造奖金。第 3 章未完成者明确提示旧胜标无法证明，并给普通多阶段替代路径 | 无快照报 MIGRATION_UNAVAILABLE，错哈希报 HASH_MISMATCH，未知映射报 INCOMPATIBLE_SAVE。原槽位与会话保留 |
| 可证明旧胜标 | 若提供旧版过渡导出器，必须先在原固定规则严格重演验证，再导出带版本和 legacyWin 的受校验摘要。未提供该能力的旧档按上一行处理。当前规则下已存在的有效 finale.bids 只读映射 | 胜负未知不可当胜，历史失败、重复 Job ID 与已经完成的章节不得重新发奖 |
| 新版跨规则继承 | 增加独立迁移子版本及明确映射，保存已履约摘要、合法资产和有限信任，丢弃当局城市队列、情报、抽样、外派、对手在途单和未决谈判。回到新时钟，重新建市场。新快照按 max(0, liquidCash) 剔除贷款及未结预付款，继承前单独提示负净额重置，明确列示重置项 | 禁止旧局在途预付款与新局双领。0.16 快照只有非负 cash，无法还原贷款和预付款，旧继承标为非连续经济样本，不用于平衡和成绩 |

继承页先展示来源、可保留、无法恢复和新初始值。玩家确认后才在独立目标写入。修正继承的 compute 推导差异前，先冻结支持版本的硬件容量表与电费初始化策略，直接复用升级时的容量函数。一级购买与继承均应为 200，按等级和 vllm 全矩阵比较。旧快照没有有效记录时不得推断旧工作进度。迁移不产生 in-flight Job，首次重存的 baseSnapshot 必须能独立重建同一初态。

Node 和 Browser 同步更新 extract/apply、decode、migrate、restore、基于 baseSnapshot 的 save 与 checkpoint 前缀编码，要求 `apply(extract(migrated))` 可稳定再现规范化初态。失败先验证后替换，遵守 CAS、五份备份与会话切换。导入、日结自动保存、手存、导出、再导入及 restart 都须实测。版本升级从 0.16.0/office-2 切至独立开发版本，规则变化跟随升版，每个可发布快照单独留证，0.17.0 只给最终候选。

## 9. 不变量与检查点

任一非法命令必须 `result.state === original`、原对象深哈希不变、events 为空、命令数和 revision 不增。相同合法输入与版本逐步比较状态、两类流水、公开投影及分流游标。一个人不能同时承担两项排他任务，一个席位最多一个 owner，一个 tender 最多一个正式 Job 和一次预付。无 pending 双结槽、幽灵占位、负 Token、越权合同、私有事实泄露或反复发奖。具体反例及失败分级见 [验收矩阵](M6_ACCEPTANCE.md)。
