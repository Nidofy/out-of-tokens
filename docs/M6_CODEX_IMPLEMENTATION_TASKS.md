# M6 Revision 2 Codex + Astra 实施任务与启动 Prompt

2026-12-26 **[G4 工程通过](../harness/reviews/m6-g4-ac9d81c.md)**。生活、复用、实绩周报、保底和过章已接入。全检 901 项，领域与界面独立复验已归档。真人 P01/P02 按 D082 豁免。转 R50 种子登记、训练与 R51 准备，G5 尚未裁决。

> D082（2026-12-26）用户明确豁免本轮真人 P01、P02 等试玩，授权独立子代理只读复核固定提交。仅修订 G1、G4、G5 的真人参与条件。P01 工程对照、版本隔离、设备和性能证据、T4 审查保留。R52 记为豁免未执行，参与人数为零，不填原话或复玩率，不能据此宣称已验证玩家理解与体验。

[总入口](M6_PRODUCT_SPEC.md)　[任务顺序](M6_ROADMAP.md)　[接口](M6_SYSTEM_DESIGN.md)　[验收编号](M6_ACCEPTANCE.md)

**裁决 · 2026-12-25**　可采用用户指定的 6.3 Astra Persistent 承接持续工作。[D064](DECISIONS.md) 已登记 R00、R01 和 G0 PASS。**R10 已按授权完成本地检查，保持新动作关闭。** [D065 补遗](M6_DECISIONS.md)及 [D066](DECISIONS.md)已执行，[本轮证据](../harness/m6/R10/df87a9f/summary.md)。[独立来件](../harness/reviews/m6-r10-ad96776-t4.md)与 D067 已登记。R11、R12 审查修订和 [R13 候选 098abb6](../harness/reviews/m6-r13-098abb6-packet.md)已通过本地验证。[第 06 项补充范围](M6_DECISIONS.md)已串行核对。098abb6 的独立复核为 HOLD。D078 修订已通过本地固定复验。R14 的 CLI 使用显式 full。R15 独立 Web 使用完整战役，自第 2 章开放名册。旧宿主与实验室沿用原内容。G1 待评。详见 [路线图](M6_ROADMAP.md) 与 [两轮取舍](M6_DECISIONS.md)。

**持续执行交接**　每次恢复先读 AGENTS、STATUS、最新固定包和最近的门禁记录，再对照 git status/log。保留当前卡、输入 SHA、可改路径、最后一条成功命令、失败轨迹、剩余阻塞与下一步。单次只推进依赖已满足的卡，不以会话持续时间、旧版结论或模型名称替代签审。通过 G0 后第一张产品卡为 R10。不能将同一实施会话自测登记为 T4。

## 通用执行合同

- 每张卡的“修改”是写入白名单，其他路径默认只读。“禁止”列出尤其容易误改之处。包路径简记 Core、Content、Platform、Persistence 对应 packages/oot-core、oot-content、oot-platform、oot-persistence。Web、CLI、DSH 对应 apps/web、sim-cli、dsh。前述路径均含任务所需同域测试。原 GDD、原始来稿、真实存档、旧证据、已封存种子、历史美术清单和无关改动全程保护。

**白名单读法**　下文包内省略的源码路径指 src/，无扩展名的模块指 .ts。Web/vite.config.ts 和根 package.json 按字面定位。下列组名在各卡内展开为精确文件，授权只限本卡写明的字段与目的。T1 负责 Core/Platform/Persistence，T3 负责 Content/CLI，T2 负责 Web，交叉项按卡另列。先提交类型，再接内容、实现和消费者，最后由 T0 校验版本和总开关。

| 组 | 可修改的文件 |
|---|---|
| 平台接线 | Platform/index、session、experience-contract、experience-projection、suggestions、checkpoint-contract、checkpoint、worker、session-switch、host-storage、storage |
| 继承接线 | T1 的 Persistence/shared、index、browser，新增 migration-v2、legacy-export，tools/m6-legacy-export/ 分别固定 2f86516 与 3f9dd43 旧规则、公开入口及依赖闭包。R13 由 T2 接 Web/legacy-export-worker、legacy-export-host 的加载和取消，T0 仅接必要构建脚本。禁止修改旧 SHA、静态引用进当前模拟或让旧引擎运行当前存档 |
| 内容接线 | T3 的 content/campaign/city-v1.json、commissions-city-v1.json、city-i18n-v1.json、Content/browser、index。T2 仅 Web/content.ts。T1 仅 CLI/experience-command-coverage.ts。内容变化由 T0 协调规则版本 |
| 城市交易 | Core/city/model、tender、contract、preview、invariants、defense 与 Core/model、index、simulation、jobs、settlement、economy、campaign、preview、period-preview、activity-preview、experience-rules、office。每次只改相应规则、类型、导出、投影和命令接点 |
| 包与离线 | T2 的 Web/vite.config.ts 仅限迁移独立构建入口、版本/哈希清单与 isCoreAsset 分类，Web/package-verification.test.ts 只加断言。除可缺失展示外，唯一额外允许延后的是隔离的旧版验证 Worker 及独占依赖，R13 即可接入。正常读写、现版规则、签约和无图路径不得延后。禁止放宽预算、改变 SW 生命周期或动原美术清单 |
- T0 单点集成，只有 T0 维护公共脚本、版本发行表、状态和合流记录。多人写入需独立 worktree 和互斥范围，否则串行。卡内箭头代表先交上游再接下游，互斥包的作者各自只改授权部分。当前环境只采用 Codex + Astra。T4 只交报告，不复用实现者自测充当独立结论。
- 依赖项须有固定 SHA、可复现输入和合格结论。每张卡都按检查点 K 执行。核查 git status/log、各级 AGENTS 和 STATUS，记基线，先补失败反例，再最小实现，运行受影响测试、pnpm check、git diff --check。可运行阶段更新 STATUS、任务台账和 harness/build-log，完成本地检查点提交，再由 T0 在后续记录提交写目标 SHA 与 harness/reviews/<phase>-<shortsha>-packet.md。只读卡只交证据，不写主工作树。禁止 push、部署、真实安装、付费 API 或重置他人改动。
- 每卡“验收”引用 [验收矩阵](M6_ACCEPTANCE.md) 的实际输入和预期。“检查点”是在 K 之外必留的特定材料。失败保留日志与最小复现，修复必须换 SHA 再验。不删样本，不降低口径。P0 当即停止危险路径，P1 拦相关集成，P2/P3 记责任和复验条件。

## M6.0 核实与冻结

### R00　T0，核对 Phase 2 入口

先读 [Phase 2 收口与 M6 准备 Prompt](PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md)。Phase 2 可在其自身范围内整改，R00 只登记结果。依 [D057](DECISIONS.md)，第 0–1 章 5–10 人外部盲测延期、非阻塞。T0 和 T4 均不得据历史审查包恢复这一条件。

- **目标与依赖**　基于当前 HEAD 和主路线明确是否允许产品写入。无需其他 M6 卡。
- **修改与禁止**　只维护 M6 台账、基线证据索引。禁止改 Phase 2 协议、使用 7001–8000、改动代码或把历史 VF5 当本次结论。
- **接口与验收**　交付 baseSHA、engine/content/rulesHash、check、M05-03 主门及专项、VF5 适用范围与双侧各 ≥600 秒证据表。复做 A01，逐项判 G0 外部依赖。
- **并行与失败**　可与 R01 文档评审并行。缺项保留 HOLD，指向原负责阶段，不开产品分支。
- **检查点**　K 加原始输出、输入哈希、待办责任与后续固定基线差异。

### R01　T0 起草，T4 独立复核最小契约

- **目标与依赖**　复核产品、状态机、兼容、任务边界。起草用 R00 当前证据，最终冻结依赖 R00 通过。
- **修改与禁止**　T0 仅改 docs/M6_* 和决策记录。T4 只读。禁止创建空包、修改引擎版本或提前导出模型。
- **接口与验收**　核首轮 32 项及复审 13 项。复跑三段基线与平衡算例。对照系统 §5/§8 检查实际目标、保底归属、浏览器 Worker 和缓存隔离。审查 E01/E02/E04、U01–U03、A07/A10/A11 与 X04 的反例，补 A02/A03 旧轨迹。证据缺失不得自行放行。
- **并行与失败**　T1/T2/T3 可分别给只读评语。由 T0 处理冲突。有字段歧义或无可行替代路线就退回修订。
- **检查点**　K 加已签契约、证据版本、未决风险与 G0 裁决，独立评审缺席不得自签。

## M6.1 第一笔可玩订单

### R10　T1，建立类型、确定性及公开边界

- **目标与依赖**　G0 后先让城市可选且可隔离，固定新引擎开发版本，T0 协调内容版本。
- **修改与禁止**　Core/model、index、version、simulation、campaign、city/model、city/rng、city/clone、city/preview，Platform/experience-contract、experience-projection、session、index，CLI/experience-command-coverage 及下表 CLI/console 仅三条提示。两处旧测试例外仅按下文 T1 的 experience-activity.test.ts 清单与 T0 的 fixtures/assert-natural.ts 版本断言处理。T2 只同步旧 VM 字段的类型消费者与测试。禁止变更经济常量、引入依赖和导出私有字段。
- **接口与验收**　CampaignState.fallback、fallbackOffer、campaign 命令覆盖、CityState、OrganizationDef、CityCommand、CityIdentity、独立流和无 city 回退。campaign、catalog、jobs 白名单去除 clarifyRng 和原始 city，验证失败原对象深哈希及新旧状态无可变别名。A01/A02/A04/A09。未实现动作明确拒绝。
- **并行与失败**　协议文件由 T1 独占。T3 在 R10 通过后依 R12 准备不接线的 JSON。旧轨迹发生非版本差异先回到最小克隆或解析改动。
- **检查点**　K 加公开导出清单、未激活旧轨迹、分流向量和深复制测试。

#### T1 开工单 · R10 已执行，保留复验依据

**执行条件**　T0 已据独立复审登记 G0 PASS。本轮已获用户授权，入口基线为 df87a9f，先核下表固定包。此单不启动 R11 或 R12。复验时在仓库根核对 AGENTS、STATUS、这张卡、[验收矩阵](M6_ACCEPTANCE.md)、[系统 §2/4/6/7](M6_SYSTEM_DESIGN.md)和最新固定包。用 `git status -sb`、`git log -6 --oneline`、`git rev-parse HEAD` 验证来源。逐路径比较下列依赖，未核变动交 T0 先重审。不得从旧规划 SHA 另起产品基线。

| 依赖 | 固定输入 |
|---|---|
| 规划与产品 | 原规划 `d4c49e96878dcac5994a985854d982f255b84a22`。产品 `3f9dd438aef11a2e8460ff457692a301e8172c32`，0.16.4 / office-2，两个内容指纹见[基线](M6_BASELINE.md) |
| Phase 2 与 R00 | [签收](../harness/reviews/phase2-close-572bb80-packet.md) `572bb80db6e57b6904eaee4c59d71a627ad6adec`，[R00](../harness/reviews/m6-r00-b43179d-packet.md) `b43179dac0bfc1e19d14231c4815e04d916065d4` |
| 最终 R01 | [复审目标](../harness/reviews/m6-r01-8f6f6d7-packet.md) `8f6f6d7df73c112dd1613ef11f1a78af546d7940`，记录 `2bcf0d860c63a66bab3b0be99972ae13ad46979e`。[T4 独立复审](../harness/reviews/m6-r01-8f6f6d7-t4.md)已关闭 01–05，06 仅限 R13 启用前。首评 4463d0e 不可作为开工依据 |
| G0 | [D064](DECISIONS.md) 通过。[G0 固定包](../harness/reviews/m6-g0-c9075f7-packet.md)对应目标 `c9075f7df644222d39292dabd894723f03facf58`，[T0 证据表](../harness/m6/G0/8f6f6d7/evidence-24ab/summary.md)。以含本包的后置记录为交接点，核 R01 SHA、T4 报告、G0 固定包，缺任何一项即停 |
| D065 | [补遗及源文件指纹](M6_DECISIONS.md)、[系统 §5/7/8](M6_SYSTEM_DESIGN.md)与[验收增补](M6_ACCEPTANCE.md)同时适用。原 G0 归档保持不变，核最新补遗检查点再动工 |
| 起步对照 | [命令及退出码](../harness/m6/G0/8f6f6d7/evidence-24ab/t1-start/commands.log)、[同版零差异](../harness/m6/G0/8f6f6d7/evidence-24ab/old-bid-1/result.json)和[只读证据核验](../harness/m6/G0/8f6f6d7/evidence-24ab/portable-2-input.txt)。在最后一个未改产品的完整树先运行 `pnpm check` 及 `node harness/phase2/verify-planning.mjs`，保留 0.16.4 对照。下一步先写下方四组失败测试，不运行任何经营或性能批 |

**路径边界**　T1 只写原 14 个模块、下列单文件提示例外及指定测试。无扩展名为 .ts。除新增 city-*.test.ts 外，原有 CLI 测试的写入权限只有表中的两处。各人串行交 T0 集成。

| 责任与目录 | 文件 | 修改限度 |
|---|---|---|
| T1 · packages/oot-core/src | model、index、version、simulation、campaign、city/model、city/rng、city/clone、city/preview | 旧版回退、类型、受限解析、隔离、纯函数与白名单投影。版本由 T0 统一登记 |
| T1 · packages/oot-platform/src | experience-contract、experience-projection、session、index | 公开身份与禁用能力、无副作用查询，不动保存协议 |
| T1 · apps/sim-cli/src | experience-command-coverage | 顶层、campaign、CityAction 三表穷举，不能预接产品命令入口 |
| T1 · 2026-12-25 用户授权的唯一 CLI 文案例外 | [apps/sim-cli/src/console.ts](../apps/sim-cli/src/console.ts) | CLI 首测 NS-01..03 失败后，仅在 explain 增加 CITY_LOCKED、INVALID_CITY_COMMAND、INVALID_CAMPAIGN_COMMAND 三条中文提示。禁止改旧测试、命令入口、解析和启用状态 |
| T1 · 同域新增测试 | packages/oot-core、packages/oot-platform、apps/sim-cli 下的 city-*.test.ts | 放在 src 之外，须由 [Vitest](../vitest.config.ts) 发现，不能进生产包 |
| T1 · 旧测试 | [apps/sim-cli/experience-activity.test.ts](../apps/sim-cli/experience-activity.test.ts) 第 100 行 | 只扩展命令清单断言，保留召回、群聊和原行为断言 |
| T0 · 旧版本核验 | [apps/sim-cli/fixtures/assert-natural.ts](../apps/sim-cli/fixtures/assert-natural.ts) | 串行补开发版预计算完整哈希，再把同一状态仅还原 engineVersion 分别核 0.16.4、0.16.0 的原始全量哈希。未知版本仍须失败。原始 JSON、模拟输出、探针与旧哈希不改 |
| T2 · 默认无改动 | 仅限 typecheck 报错所指的原 Web VM 类型消费者及对应测试 | 列出实际报错和准确路径，由 T0 核实后只修类型引用。无报错不动 Web |

T0 另维护台账、证据及检查点。禁止改 Persistence、Content、生产配置、Web 功能、DSH、经济、出单、继承、资产、SW、脚本及包依赖。本卡不启动 R11/R12，T3 不并行写入。

**R10-2　隔离方式**　后续各卡保持 State、Job、Actor、共享类型、getViewModel()、GameView 与 GameSession.view 的原可变声明。不得新增 readonly、Readonly、DeepReadonly 或 ReadonlyArray 包装，不得在运行时对 VM、State 或其后代使用 Object.freeze、Object.seal 或 Proxy。只靠逐字段新建、深复制和 A09 写后深哈希验证。只在新增城市 DTO 与 RivalDecisionContext 上声明只读。不可变需求另交 T0。

**清单增量**　[当前静态枚举核对](../harness/m6/R01/4463d0e/t0-delta-24ab/inventory-1/result.json)在 experience-activity.test.ts 第 100 行发现写死的 17 与 26。先原样保存这两份键名及分类，新增顶层 city 和 campaign 下 accept-fallback / decline-fallback 后分别精确断言 18 与 28。逐键检查旧 17、26 项未改类，禁止仅将数量改为下限或同表自比。按系统 §4 的 scout、start-demo、abandon-demo、submit-bid、revise-bid、withdraw-bid、defend-round、confirm-contract、decline-contract 与 §7 的独立 respond-lead 作 10 项精确穷举，须能捕获删、重、替换、拼错或误开。所有新动作整卡关闭。R40 才接线 respond-lead。新命令须保留旧 campaign 对 target 的类型兼容，保底分支不得接收 target。

**R10-1　V3**　只在原有单一 campaign 联合成员尾部追加两个保底动作，保持 `id: string` 和 `target?: string`，不拆成员。parseCampaign 先判 action 为字符串，对两新动作要求自有可枚举键恰为 type、action、id，id 为非空字符串。用 Reflect.ownKeys 核对所有自有键及长度，再验枚举性。任何额外自有键（含不可枚举键和 Symbol）均拒绝。旧 26 项校验、分类与 target 语义不变。A01 以独立清单逐键核 campaignCoverage 与解析器动作表。

**先留红灯与对照**　固定输入见[自然轨迹](../harness/m6/R01/b43179d/contract-24ab/before/traces.json)、[原版边界](../harness/m6/R01/b43179d/contract-24ab/boundaries-1/result.json)、[引用及版本投影](../harness/m6/R01/b43179d/contract-24ab/projection-1/result.json)、[六流算例](../harness/m6/R01/b43179d/contract-24ab/arithmetic-1/result.json)。正常旧轨迹是对照。以下新增用例应能抓住对应反例，保留首个失败。未实现接口时报类型缺失应另列，不能代替行为失败。

| 首批 | 输入、负例和通过条件 |
|---|---|
| A01 入口 | 先在固定产品运行 `pnpm check`、`node harness/phase2/verify-planning.mjs`。新测试使缺失的类型、命令分类、导出报错。穷举 city 与逐个 CityAction、两条 campaign 保底动作。以引入私有配置、越包导入、错误内容或缺分类的测试副本证明检查会失败。修复后列公开类型、运行时导出及三端内容哈希。零新增运行依赖，活动内容仍为 office-2，原经济片 m0.6-1 不动，不可引入旧引擎 |
| A02 旧轨迹 | 用锁定 build-2、guide-1、restart 三段逐条重放。负例在测试副本多推进一次 board 或重复一笔资源，必须在首次偏离报出前缀。引擎开发标识固定为 `0.17.0-dev.r10`，仅改 Core/version。按全状态和仅去两个版本字段的投影双验 1,033 步，四流、事件、资源与现金流水零差异。不得出现 city、fallback 或派生的新 RNG 键。对新档同版严格往返，两个旧引擎的存档必须跨版拒绝 |
| A04 解析与回滚 | 先测当前合法形状被报 UNSUPPORTED_COMMAND、借款后 advance 共享 ledger 行。新命令在通用 job 检查之前解析，空 ID、未知键、重复成员、错误模式、负/小数/不安全版本先报 INVALID_CITY_COMMAND，无效保底载荷报 INVALID_CAMPAIGN_COMMAND。已知且形状合法的未开动作通过全局锁后统一 CITY_LOCKED，无效顶层类型仍 UNSUPPORTED_COMMAND。R10-3 顺序为类型 → 形状 → 破产 → 结局 → 版本 → pending → CITY_LOCKED，含两个合法保底动作。验证 pending 先于关闭态、空事件、原对象与深哈希、日志和 revision 不变。预置嵌套测试副本，篡改新状态和 100 次预览结果，旧对象不得联动。成功也断开 ledger、resources、eventHistory 每行、city、fallback、cityTerms 所有可变后代。R13 再验真实末端失败、过期标与扣款回滚 |
| A09 投影与隔离 | 先断言今天的 campaign.clarifyRng、catalog.openingJobs/starterJobs 引用会破坏公开边界。以测试哨兵替换私有字段和深层数组。逐键验 GameSession.view、体验投影、预览、错误、事件与日志，改哨兵、语言、草稿、预览次数后公开结果不泄漏，旧状态、内容与下一次视图不随写入变化。getCityView() 和 fallbackOffer 无可用数据时返回 null，不挂原始记录。可信快照仍可严格回放。R13 再验真实同行决策封存及 UI 消费 |

**实施次序**　类型和解析 → 互斥的开关检查 → 深复制与公开投影 → 独立流单测 → 版本及三端核对。只交类型、纯函数、关闭的接口和覆盖表，不接发单时钟。未开能力不给可用标记。保底归 campaign，响应只有 type/action/id，不借城市版本。新规则启用、规则哈希增量、真实来单、签约与迁移归后卡。六流按系统 §6 顺序，seed=41 首次 uint32 应为 `1671218481 3850822066 3795112965 1199434981 461064566 1589295725`，seed=0x4d360001 的 market 初值为 1。核第二抽和计数，单动某一流不影响其他五流或旧四流。只在单测显式构造，不往旧局写游标。

**A01 版本差异**　[历史校验器](../harness/phase2/a01-delta.mjs)只在 0.16.4 基线树运行，保存其通过输出。候选重跑基线页原始输入与平衡算例，另列差异。首段逐项说明新版引擎标识、版本派生哈希和实际包增量。第二段历史 aliases 为 true/true/true，R10 必须消除三项泄漏。对合法嵌套测试局三个比较必须为 false。旧哨兵仅含 sentinel，若新形状校验拒绝也须记录错误码、无写入与公开字段缺失，并用合法形状另交三项反证，不能靠拒绝全部动作过关。其余 20 行旧机制、第三段 14 行与平衡 44 行保留原对照。R10 不整改 v1 迁移，R13 单独验 v2。

**交付与回退**　`pnpm typecheck`、`pnpm build`、`pnpm exec vitest run apps/sim-cli`、受影响同域测试、`pnpm check`、`git diff --check` 和 K 全部通过。使用 `node harness/phase2/traces.mjs harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/traces.json` 和 `pnpm exec tsx harness/phase2/manifest.mjs` 保存新输出。历史 A01 首探针锁 0.16.4 与原包字节，别覆盖基准。对新版另按三段、平衡夹具和模块图逐项核版本及字节差异，所有未声明变化先停。给 T0 提交红绿日志、逐命令哈希、首差、证明无串流的向量、公开面清单、实际差异、未测项与候选 SHA。任一越界、泄漏、回放异值、原档误读、清单失配或额外开关均禁止合流。保存失败前缀，仅撤本卡未通过的子改动，回到最后通过的固定包再修。禁止改预期消差、复用正式样本、重开性能批或自行放行下一卡。

**R10 复核修订**　P2 在复核包明示双版本 UTF-8，P3 限 Core/city/preview 与同域解析、CLI 隔离测试。[修订实测](../harness/m6/R10/bf19ad3/recheck-01/summary.md)。X04 后续逐卡列核心包总量、主入口与三 Worker 增量。

### R11　T1，提取共享执行与人员约束

- **目标与依赖**　依赖 R10。在原执行结果不变的前提下，统一检查角色、席位与算力。
- **修改与禁止**　Core/model、index、economy、simulation、campaign、finale、office、events、preview、period-preview、activity-preview、experience-rules、city/model、city/scheduler、city/availability，Platform/experience-projection、experience-contract、suggestions。禁止改旧资源顺序、结算费率、茶会受益范围和画面。
- **接口与验收**　availability、restEligible、work item、同池资源、reserveOffice、possibleStops 与结槽。A02、A04–A07，覆盖外派/答辩零用量不恢复、茶会、样机停工、标准化参考产能与实际节律、精力分离和三个恢复入口一致。
- **并行与失败**　可与 R12 分离。先提交纯提取再加 owner，出现双扣或恢复异常则暂停后者，保留第一条不同的资源流水。
- **检查点**　K 加纯提取前后差异、矩阵和最低容量命令日志。
- **进度**　入口 [47c444d](../harness/reviews/m6-r10-47c444d-packet.md)。[纯提取对照](../harness/m6/R11/47c444d/extract-01/summary.md)完成，75 组无首差。[b95eed3](../harness/reviews/m6-r11-b95eed3-packet.md) 后接入人员、席位和同池执行。[R11 证据](../harness/m6/R11/b95eed3/owners-03/summary.md)含首次失败、最低容量命令和全量 643 项。[固定实现 d16a244](../harness/reviews/m6-r11-d16a244-packet.md)复验通过。
- **交接**　R13 在 Core/city/scheduler 的 reviewer 分支接入 D065 修缺增量。原 simulation 的执行循环已移入这里。R13 在平台 session 传递 activityEffects 停工明细，按真实命令再验状态、外派窗口、续答及关闭开关。

- **审查修订 D070**　[独立复核](../harness/reviews/m6-r11-d16a244-t4.md)覆盖 d16a244。用户授权在 R12 前修复两项 P2、截止边界及现有 Web 兼容、样式和文案。[R11 修订](../harness/m6/R11/12fddfe/followup-01/summary.md)全检 648，四组布局通过。R13 复测编码 Worker 及 6 MB 余量，R15 再用真实城市验证跳转和流水。

### R12　T3 最小内容，T2 独立展示样例

- **目标与依赖**　依赖 R10。将两客户、两对手、三定位、两张模板、一次尽调及一问题库做成可校验输入。
- **修改与禁止**　T3 写内容接线中本方文件和测试，含非城市保底专用模板，T2 仅写 Web 测试样例和双语展示文本。禁止改核心类型、旧值、普通池或从生产导入夹具。以[系统 §7](M6_SYSTEM_DESIGN.md)冻结类型和字段对照表为准，逐项核对单位、排序、S6 只留后续商业线索及 S7 的 10/40 金额。
- **接口与验收**　按 [内容手册](M6_GAMEPLAY_AND_CONTENT.md) 校验 minTeamSize、公告标签、证明条件、角色、报价、人设、基础 Q、公开低价参考档、满载边界 与两期 20+20 WP 保底。E01/E02 数据向量、A01/A02。独立数据先验，补 S4–S7 双语、无图与已验证/预计证明展示样例，R13 统一激活。
- **并行与失败**　分路径与 R11 并行，T2 只用冻结公开 DTO。若模拟与展示不符，以接口差异单退回 T1，不给 UI 增加猜测公式。
- **检查点**　K 加数据清单、坏引用样本、两张卡的双语预期及内容哈希。

- **进度 D071**　从[R11 固定修订 a3f3ae6](../harness/reviews/m6-r11-a3f3ae6-packet.md)进入 R12。[数据与哈希](../harness/m6/R12/a3f3ae6/content-01/inventory-final.json)、[S4–S7 双语样例](../harness/m6/R12/a3f3ae6/content-01/cards-final.md)、[R12 证据](../harness/m6/R12/a3f3ae6/content-01/summary.md)已登记。51 项定向和 699 项全检通过。[R12 固定实现 004d9b2](../harness/reviews/m6-r12-004d9b2-packet.md)复算一致。活动产品不载入三份独立数据，正式入口、保底邀请和真实交易在 R13 另验。

### R13　T1 主责，T2、T3 按步骤串行接入

2026-12-25 **R13 候选 [098abb6](../harness/reviews/m6-r13-098abb6-packet.md)已完成三步本地验证，等待 T4 独立复核。** R12 来件已按 [b5fc7bc](../harness/reviews/m6-r12-b5fc7bc-packet.md) 修订。固定候选全检 735 项，三条旧轨迹、两版旧档离线重演和中英文旧竞标关闭检查通过。生产保持 office-2。X04 核心 6,088,010 B，候选内存构建 6,103,774 B，旧版闭包计入核心 0 B。两者均超过 6 MB 观察线且低于 8 MiB 硬线。未启动 R14。

以下按实施顺序列出各步检查点。

2026-12-25 **R12 审查修订通过。** 独立来件通过 004d9b2。已修正字段隔离、计价边界与双语排版，53 项定向、701 项全检通过。下一步 R13 领域交易，生产开关关闭。 [证据](../harness/m6/R12/43c14ca/followup-01/summary.md)。

2026-12-25 **R13 第一步领域交易与保底通过本地检查。** 交易、时钟、两期邀请与合同生效已接入，生产关闭。下一步为原版验证与迁移。 [证据](../harness/m6/R13/b5fc7bc/transactions-01/summary.md)。[入口 b5fc7bc](../harness/reviews/m6-r12-b5fc7bc-packet.md)。

2026-12-25 **R13 第二步原版重演与显式 v2 转换通过本地检查。** 两版各五条真实格式合成档通过复现。Chrome 离线四组与 Node 一致。728 项通过，迁移闭包 933,056 B 全延后，核心 6,072,495 B。下一步为第三步平台与旧竞标入口核对，生产仍关闭。 [证据](../harness/m6/R13/5c2a8e3/migration-02/summary.md)。[入口 5c2a8e3](../harness/reviews/m6-r13-5c2a8e3-packet.md)。

2026-12-25 **R13 第三步平台候选通过本地检查。** 候选前缀 1,031 项逐步相等，入城首公告独立对照。731 项通过。下一步串行复核 T4-R01-06，Web 入口单独提交。生产关闭。 [证据](../harness/m6/R13/443fd8f/platform-03/summary.md)。[入口 443fd8f](../harness/reviews/m6-r13-443fd8f-packet.md)。

2026-12-25 **R13 第三步 Web 旧竞标入口独立回退点。** 六组中英文 Chrome 验收与 731 项全检通过。下一步串行核 CLI，未启用生产。 [证据](../harness/m6/R13/c3a494e/web-gate-03/summary.md)。[入口 c3a494e](../harness/reviews/m6-r13-c3a494e-packet.md)。

2026-12-25 **R13 第三步 CLI 分流与候选集成本地通过。** T4-R01-06 已在 Core、Web 与 CLI 分流。735 项全检和三端包清单通过。下一步固定候选供独立审查。 [证据](../harness/m6/R13/5c3c7ba/cli-gate-03/summary.md)。[入口 5c3c7ba](../harness/reviews/m6-r13-5c3c7ba-packet.md)。

2026-12-25 **R13 审查修订。** 098abb6 收到 HOLD。1 项 P1 与 4 项 P2 有反例和修订，P3 已校正文档、分步预览与排序，体积跟踪归 R15。36 项定向、748 项全检通过。下一步在新提交复验后接 R14 显式 full 入口，Web 默认保持 office-2。 [证据](../harness/m6/R13/21f3193/followup-01/summary.md)。[入口 098abb6](../harness/reviews/m6-r13-098abb6-packet.md)。

2026-12-25 **R13 [b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md) 固定提交复验。** 748 项全检、36 项定向、两版离线迁移、三端兼容和旧入口隔离通过。按来件与用户指令进入 R14，在显式 full 配置使用新版城市规则。Web 默认仍为 office-2。 [实测](../harness/m6/R13/b0fa06b/record-01/summary.md)。

- **目标与依赖**　R11 与 R12 合格后，按“领域交易 → 存档 → 平台 → 统一启用”串行交付。
- **修改与禁止**　城市交易、平台接线、继承接线、内容接线、包与离线组（仅迁移部分，第二步 Web 构建与包测试归 T2）。T1 另写 Core/chapter-goal、finale、projects、clock、events（仅 `applyEffects` 的 work 分支接入 §5 偶发增量，不改卡面、触发与抽数）、city/market、client-state、rival-policy、rival-economy、intelligence、scheduler、availability、clone。T1 另准串行更新 [CLI 迁移用例](../apps/sim-cli/persistence-migration.test.ts) 中跨版本的来源、严格拒绝、v2 目标与切档断言，保留其余测试。
  - **T2（T4-R01-06，仅第三步统一启用时、独立可回退提交）**写 Web/alpha-app.tsx（旧竞标外层入口）、Web/journal-hub.tsx（后备页签收费动作）及其对应测试：同时满足公开能力 `cityContract:1` 与非空 `getCityView()` 时关闭旧 bid 收费动作，残留选中态安全返回或只读历史，键盘 `4`、重载、双语旧提示均不得再派旧 bid；未入生产图的 finale-panel.tsx 不动，若重新入图则同验。
  - **T3（T4-R01-06，串行）**分流 CLI [finale.test.ts](../apps/sim-cli/finale.test.ts) 与 [finale-replay.test.ts](../apps/sim-cli/finale-replay.test.ts)：无 city 旧夹具保留成功、落标、扣 60 一次、0.85 报酬倍率及对应预付、重复拒绝与章节/结局/无尽回放；启用 city 完整内容对同形合法旧命令断言 `LEGACY_BID_DISABLED`，状态原引用、深哈希、事件、现金、流水、游标与历史均不变。
  - T0 协调版本。禁止读取真实存档、绕过严格恢复或另建计费器；T2/T3 不得改 Core、原始数据或封存日志。
- **接口与验收**　只开 public / tech-dd / standard、一问、非城市保底与旧 bid 关闭。复核外派/答辩在模拟、预览、学习投影的恢复判定，接入已冻结的 ContractTerms、首期激活、Job.work 与逐期 deadline、fallback 字段、尽调时窗、危机预览、同行信息隔离、v2 映射和原版验证导出、规则指纹与 checkpoint。A03–A12、E02 两同行、E04 一问与 E06 保底。各子提交保持关闭，三端核对后统一启用。
- **并行与失败**　上述共享接点串行，不与其他 Core 写入重叠。任一缺失令新内容保持未激活。重复签约、泄露、损坏继承为阻断。
- **检查点**　K 分三步串行，每步独立可回退。
  1. **第一步**　核首公告例外，登记过期、重复及旧邀请 ID 的拒绝码，不得复用 CITY_LOCKED。验证交易、保底、时钟和首期激活，含 §5 偶发增量 A10-W1/W2（分包和救火用定向夹具，R20 前不开放）与 events.ts 单行改动的旧轨迹零差异。
  2. **第二步**　交两版验证 Worker、v2、旧债剩余期限、缓存归属和 Node 对照；Platform/storage 增加单事务多 key 验源并仅写独立空手动槽的入口（不轮换备份、不写 auto、不在事务内 `await` Worker）；T2 在 `apps/web/vite.config.ts` 采用递归文件枚举并将 `assets/legacy/` 排除出 coreAssets，X04 断言旧版闭包对 core 贡献 0 B。
  3. **第三步**　交平台公开视图（§7 冻结 DTO）、回放、内容一致及开关证据，并附 T4-R01-06 三端同步证据：Core 对旧 bid 返回 `LEGACY_BID_DISABLED` 且无副作用、T2 两文件入口关闭及键盘 `4`/重载/双语回归、T3 两份 finale 测试分流配对日志；三端任一缺失保持新规则开关关闭。v2 开启前截断旧的 migrate:true 自动切档通路，不能让未接入新宿主的浏览器继续沿用 v1 摘要恢复，严格同版路径照常。Web 升级实操由 R15 补齐，任何子项缺失继续关闭。

**R13 测试切换点**　[现版 v1 回归](../harness/m6/R01/4463d0e/t0-delta-24ab/v1-controls/vitest.log)中的虚构 0.15.0-legacy / m5-0-legacy 用于说明历史行为。R10–R12 仍须通过旧测试。仅在 R13 切到已登记的 v2 来源时，将这个样例在 Node 与 Browser 均改为明确拒绝，保留严格恢复原拒绝与原始对照。另用两份固定真实格式的测试档接续旧测试中的进度、摘要损坏、命令、checkpoint、重开与重存检查。转换只生成新槽，明确载入该槽后，才验正常自动保存与旧行为的后半段。不得删测试、跳过旧来源对照、把伪版本注册为正式来源或关闭哈希校验。

### R14　T3，完整战役命令行

2026-12-25 **R14 完整战役命令行通过本地检查。** 在 b0fa06b 复验后以 `sim:city play/replay --profile full` 启用 office-2-city-v2。旧入口保留加载前缀。四条轨迹、110 条命令在 Node 与隔离 Chrome 对齐，58 项定向、760 项全检通过。[试玩与重放](../harness/m6/scenarios/README.md)。Web 默认、DSH、五策略与历史门禁不变。未启动 R15。 [证据](../harness/m6/R14/eb1a0a4/cli-01/summary.md)。[入口 b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md)。

2026-12-25 **R14 [719efa2](../harness/reviews/m6-r14-719efa2-packet.md) 固定提交复验。** 760 项全检、58 项定向、四条 CLI 轨迹的 110 条命令在 Node 与 Chrome 逐步比对通过。两版来源均保留原始前缀。[试玩与回放入口](../harness/m6/scenarios/README.md)。本地检查点完成，下一张为 R15，尚未启动。生产 Web 仍用 office-2，G1 未判定。 [实测](../harness/m6/R14/719efa2/record-01/summary.md)。

2026-12-25 **R13 修订和 R14 收到独立 PASS，三项 P3 已修订。** 来件覆盖 b0fa06b 与 719efa2，无 P0–P2，原 HOLD 全部关闭。完整战役的派遣简写支持到六人，领域照常判定资格。新增输出预检和中文反馈。17 项 CLI 与 763 项全检通过。X04 留在 R15。 [证据](../harness/m6/R14/fd95b28/followup-01/summary.md)。[入口 719efa2](../harness/reviews/m6-r14-719efa2-packet.md)。

2026-12-25 **R14 [01fef42](../harness/reviews/m6-r14-01fef42-packet.md) 固定提交复验。** 三项 P3 定向复验通过，完整战役仍与旧入口隔离。下一张 R15。 [实测](../harness/m6/R14/01fef42/record-01/summary.md)。

- **目标与依赖**　R13 后提供不依赖浏览器的完整命令日志、保存、恢复与核对能力。
- **修改与禁止**　CLI/src 的 city 入口、console、main.ts、replay 与测试，harness/m6/scenarios。明确允许修复既有 main.ts 加载后重存遗漏 baseSnapshot，仅透传来源前缀。T0 接 package.json 新脚本。禁止改五策略、默认内容或历史门禁。
- **接口与验收**　新增 sim:city play/replay --profile full，严格保留迁移 baseSnapshot 和合法命令。A01/A03/A05/A08/A10/A11。同一日志由 Node 与 Browser 重放，加载错内容明确拒绝。
- **并行与失败**　与 R15 并行。首处哈希不合时核对版本、模板、前缀和 baseSnapshot，不重写期望值。
- **检查点**　K 加可重演成功、失败、拒签三条轨迹及指令帮助。[输入与回放说明](../harness/m6/scenarios/README.md)另含签后自动违约。

### R15　T2，最小 Web 闭环

- **本轮接线**　D081 统一 Web 内容与原工作台建议 Worker 的版本。内容入口 content.ts、city-content.ts，工作台 commission-log、commission-workbench、experience-worker 与其 host，二级面板 secondary-panels，城市组件 city-desk 与 city.css。旧档流程含 legacy-panel、legacy-transfer、legacy-export-host、dialog、experience-ui-copy、use-game。构建及离线组含 vite.config.ts。新增 city-web.test.ts 与 R15 本地脚本。无规则、美术和旧版引擎改动。
- **X04 跟踪**　R13 核心超过 6 MB 观察线。R15 实测主包、experience-worker 与 save-encoder-worker，评估共享代码与编码依赖裁剪。继续要求旧版闭包对核心贡献 0 B、离线对照通过且低于 8 MiB。

2026-12-25 **R15 独立 Web 城市闭环本地验证通过。** 第 2 章起通过园区或原委托工作台进入名册。已核尽调与跳过、投标、听证、签约派人、交付回信、落标和拒签。两版旧档受保护。766 项全检、102 项定向通过，离线成功路线与 CLI 逐命令一致。R16 未启动，G1 未判定。 [证据](../harness/m6/R15/4d521b0/web-01/summary.md)。[入口 01fef42](../harness/reviews/m6-r14-01fef42-packet.md)。

2026-12-25 **R15 [2c0fc67](../harness/reviews/m6-r15-2c0fc67-packet.md) 固定提交复验。** 766 项全检、102 项定向及四条 Web→CLI 路线通过，双版本旧档保护和离线重演通过。独立 Web 核心 6,177,191 B。待独立复核，R16 未启动，G1 未判定。 [实测](../harness/m6/R15/2c0fc67/record-01/summary.md)。

2026-12-25 **R15 审查 HOLD 修订与视觉止血本地通过。** 修复 `R15-T4-01`（P1 `backup-*` 迁移载入不解 `held auto`）至 `R15-T4-06` 及 4 项视觉 P1，主工作树归一化 LF，767 项全检、4 组对抗探针、10 项回归与 LF `verify.mjs` 全通过。 [证据](../harness/m6/R15/2683cf9/followup-01/summary.md)。

- **目标与依赖**　R13 后让玩家在真实中期会话里读公告、调查或跳过、投标、答辩、签约、派人和查回信。
- **修改与禁止**　Web/main.tsx、alpha-app.tsx、stage-hub.tsx、use-game.ts（仅旧槽及文件的验证、取消、导出、空槽确认、只读刷新、冷启动错误分类、旧自动档保护及显式载入前确认）、legacy-export-host、ui2.css、finale-panel.tsx、journal-hub.tsx、secondary-loader、experience-adapter、advance-preview-ui.tsx、工作台与存档面板、城市组件、样式、双语文案及包与离线组。禁止自行算分、派发隐式命令、改美术或读取内部 Worker 快照。
- **接口与验收**　按 [城镇视图](M6_UX_FLOW.md) 交 S4 名册、S5 单双人筹备、S6 一问、S7 回执与签约，含原工作台保底入口、demo 流水、人槽、停工、可签性、尽调后剩余槽、首载 503。接入两版原槽及文件验证、原档导出与重试。核同源 SW 清旧、缺件、完整预热后全新离线页、另一标签激活、原槽与备份不变、确认事务失败。在 [use-game.ts](../apps/web/src/use-game.ts) 内隔离 requestMigrateSlot / requestMigrateFile，不能回调旧 load/importFile 的迁移分支或 enqueue('load'/'import')。G1 范围 U01–U03、A04/A09/A11/A12、X04 首次抽检。
- **并行与失败**　可与 R14 并行。若无法解释状态，提契约缺口。先回文字列表或无图版本，不以假数据代替真实链路。
- **检查点**　K 加中英手机和桌面录像或操作证据、命令日志、控制台与键盘记录。

**R15 存档补验**　T2 按[系统 §8](M6_SYSTEM_DESIGN.md)和 A11 区分 INCOMPATIBLE_SAVE 与存储不可用，覆盖 held 期间的写入拦截、验证取消与跨版本复核、auto/backup-* 来源导出提示、二次确认、取消及六次边界写。X04 核两版独占闭包、嵌套目录和核心字节差额。

### R16　T0 集成，T2 零字节美术与体验收口，T4 审查首玩

2026-12-26 **R16 独立审查修订固定为 [5692ff4](../harness/reviews/m6-r16-5692ff4-packet.md)（已归档 [T4 报告](../harness/reviews/m6-r16-7b2199c-t4.md)，G1 仍待真人 P01 与 `5692ff4` 独审）。** 针对 `7b2199c` 的 `CONDITIONAL PASS` 审查来件闭环全部 3 项 P2 与 2 项 P3（`R16-T4-01`~`05`）：主工作树 114 份 `w/mixed` 跟踪文件归一化纯 LF（并在 `5692ff4` 独立分离工作树复验 `verify.mjs` PASS）、受控 `SafeImg`/`CrewPortrait` 延后表情 404 回退核心默认头像且杜绝 `.hidden` 节点污染、S5 复用 `defaultMemberMode` 同步纯云端模式并补单槽双人 0 产出预警、S6/S7 接入 `happy` 表情/实际履约伙伴/`50 WP` 动态页头/单次落印动效、实装 S5 方案定位与报价分段按钮并同步升级 `surface.mjs` 选择器、`390×844` 顶栏收敛单行 `57px`。79 文件 768 项全检、两组严格 `tsc`、R16/R15 对抗探针、108 格布局、10 张实拍与全套回归全绿，新增美术 0 B。 [修订证据](../harness/m6/R16/7b2199c/followup-01/summary.md)。

2026-12-25 **R16 工程集成、零字节美术收口与 P01 工程对照本地通过（G1 待真人 P01 与 T4 独审）。** 基于 `36069f2` 完成既有美术零字节接入与紧凑顶栏收口、两单初始四人/专长路径与单决策翻转、Kimi/双人对照、9 条 CLI 重放与 16 张跨端实拍；768 项全检、108 格布局、全套回归与 LF `verify.mjs` 全绿，新增美术 0 B。 [R16 证据](../harness/m6/R16/36069f2/integration-01/summary.md)。

- **目标与依赖**　R14、R15 固定后，在 G1 试玩与评审前补齐算力城零字节既有美术复用与界面打磨，并证明切片值得扩展。
- **修改与禁止**　T2 仅限 Web 表现层（`apps/web/src/city-desk.tsx`、`city.css`、`legacy-panel.tsx`、`dialog.tsx`、`ui2.css`、`alpha-app.tsx` 仅 `onStamp` 盖章拟音与城市单主反馈接线及同域展示测试），零领域规则改动、零新增美术字节（全部复用已入库 `client-*`、`rival-*`、36 情绪差分、`stamp-seal-crest.webp` 与 `icons.tsx`），不触碰 8 MiB 核心离线门槛；升级 S5 分段按钮时同步升级共享测试助手选择器。T0 更新 harness/m6 的集成、视觉回归及匿名试玩记录和台账。禁止在取样途中改参数、把脚本冒充玩家或让 T4 修改目标。
- **R16 视觉统一与零字节美术接入（用户裁决纳入）**　（1）S4 机构名册与 S5 标书挂载既有客户圆章（`client-book-zhou.webp`、`client-tea-lin.webp`）与同行徽章（`rival-budget.webp`、`rival-boutique.webp`），保持 100% 无图等价降级；（2）S5/S6 接入 36 情绪差分头像路由（尽调/主讲 `focused`、停工/危机加项 `flustered`、命中证据/获选回信 `happy`，延后表情 404 时优先回退核心默认头像再退文字）并渲染搭档头像，同时把方案定位与报价升级为清晰分段按钮控件；（3）S7 正式签约复用 `stamp-seal-crest.webp` 叠放浅色章心+朱砂印文（配 `180ms` 单次落印反馈且遵守 `still`），获选/已签回执主位不以消极“下次可改进”压过正向反馈；（4）将算力城顶栏收敛为紧凑布局（接入人类可读 `periodText` 时段、桌面迷你现金/算力余额与 `icons.tsx` 矢量图标，保留 `.metro-language` 供弹窗内不丢草稿切语，窄屏 `390×844` 收敛单行），根治 `844×390` 横屏与 `1280×720` 首屏挤压；（5）收敛 `LegacyPanel` 内部 ID/错误码折叠展示、`Saves` 按钮主次层级及 `ui2-map-pin` 历史 `11px` / 深色压暗细节。
- **接口与验收**　同局 CLI/Web、P01、G1 全套（含 E01、U01–U03 视觉与无图对照、X04 抽检）及独立结论。两单分别提供初始四人可选阵容与专长阵容的真实获选路径，固定相同阵容仅改一项决策的输赢对照，另留双人稀释或未出勤、落标后下一步的记录。
- **并行与失败**　T2 先交付 R16 视觉与零字节美术提交并通过全检与 108 格布局复验，再由 T0/T4 开展首玩验收与只读审查。若玩家被迫调查、结果不明或闭环不可重复，回 R12/R13/R15/R16 对应修复。
- **检查点**　K 加最短失败路径、原话、未通过项、视觉对照截图及 G1 裁决。

## M6.2–M6.4 逐层扩展

### R20　T3 内容 → T1 市场与同行经营

- **R12 复核跟进**　扩容时将固定元组改为版本化数据表引用校验，保留旧版反例、严格键、双语占位及乘积检查。

- **目标与依赖**　G1 后扩至 6+4、趋势预告、压力、信任、直签、分包来单与救火。
- **修改与禁止**　城市交易、平台接线、继承接线、内容接线。T1 另写 Core/city/market、client-state、rival-policy、rival-economy、intelligence、scheduler、availability、clone 及 Core/chapter-goal、finale 的履约接点。T3 接 CLI 的 city 入口、replay 与城市场景。禁止更改普通单抽池、从私有偏好决策、增加训练依赖。
- **接口与验收**　从 R13 显式扩至 6+4，开放 coffee-chat、market-research 及 direct/rescue/subcontract 固定 offered，接 sourceId、部分 WP 与金额、能力标志、回执、存档与指纹。E01–E03、A03–A11，逐笔跑 4/40 与 10/40，再跑异价 80→10、实际 Job.work、返工和公开同模板倍率，覆盖无救火及同行退出。
- **并行与失败**　内容与只读场景可并行，接线按包串行。无源发单或策略泄露先停联调，回放锁标前缀。
- **检查点**　K 加 112 槽市场记录、四家决策向量、公开/私有差异和故障链。

### R21　T2，城市地图与故事回执

- **目标与依赖**　R20 稳定后把关系、趋势、同行负载和驻点显示在地图与等价列表中。
- **修改与禁止**　Web/alpha-app.tsx、stage-hub.tsx、ui2.css、art/story-expansion-resolver、城市组件、机会与签约面板、资源选择器、地图、周报、journal-hub.tsx、故障回退与包与离线组。禁止改变母版、四地标原义、SW 预算或领域规则。可选新图不在本卡授权内。
- **接口与验收**　同一 CityPublicView 支撑三街区、待办和名册。复用原四锚、六章、三徽章和表情，开源先用文字。实测路牌矩形、键盘与 619/620 边界，缺图或重叠回退名册。U01–U03、E03、X04 清单。
- **并行与失败**　可在 R20 契约稳定后用公开样例准备。素材超预算先撤新增展示，列表与真实经营继续可用。
- **检查点**　K 加可点击位置、双语无图路径、包变化、T4 的 G2 结论。

### R30　T1 合同与谈判，T3 条款素材

- **目标与依赖**　G2 后完成三档投入、报价、情境题、履约承诺和多阶段结算。
- **修改与禁止**　城市交易、平台接线、继承接线、内容接线。T1 另接 Core/clock、city/scheduler、city/rival-policy、city/rival-economy，T3 接专用模板、题库及 CLI 城市场景。禁止改普通项目质量线、用口才消缺或二次支付。
- **接口与验收**　DefenseState、ContractTerms、签约可行性与分期回执，A03–A12、E04。复算三笔金额、软件锁定、加范围的危机与余量、换期归零和未清预付。E02/E04 加 2/3 期独立窗口、重叠负载和公开价格参考档的低价竞争力。
- **并行与失败**　先冻效果白名单，数据与内核分路径。预付、罚金、范围任一不一致时冻结合流，按资金流水定位。
- **检查点**　K 加报价边界、谈判选择树、违约与尾款逐笔账、规则哈希变更。

### R31　T2，谈判与签约确认

- **目标与依赖**　R30 后能解释每项增减、期限与落标原因。
- **修改与禁止**　Web 城市样机、听证、合同、回执、历史和交互测试。禁止复制评分或隐式派人，不引入现实计时器。
- **接口与验收**　previewDefense、previewContract、回执 occurrence、草稿身份。U01–U03、E04、A12，按 S6/S7 核验接力来源和金额、获选与签约反馈、范围增量、人槽与可比 WP、危机禁选、临签条件变化、重新验人及过期应答。
- **并行与失败**　可并行写中英展示稿。历史事实不足回中性文案，实质条款缺失则禁止确认并报 R30。
- **检查点**　K 加 1/3 问、缺人书面、拒签、切档和手机交互证据、G3 评审。

### R40　T3 叙事 → T1 生活与复用 → T2 周报

- **目标与依赖**　G3 后实现一条自主商机、搭档补充、两类复用和五种可混合方向。
- **修改与禁止**　T3 写新增故事、证据、内容接线及 CLI 城市场景，T1 接城市交易、Core/city/leads、assets、clone、scheduler、平台接线、继承接线与命令覆盖。T2 接 Web/content.ts、信使、周报、证据入口。禁止改变茶会解锁、全局倍率、结局和普通单必经步骤。
- **接口与验收**　respond-lead、assetId、实际贡献记录、现有软件与 duo。E05–E06、A02/A04/A09–A12、P01。复核三个表情分支、回退和周报事件的真实性。对照忽略、耗尽、跨档、零公开投标路线。
- **并行与失败**　只允许分路径准备，按箭头接入。若被迫出勤、刷资产或出现章节死路，停止扩写，先复现和修正规则。
- **检查点**　K 加来源去重表、休息与工作对照、三路过章及 G4 评审。

## M6.5 校准与封板

### R50　T3，平衡与未见样本

- **目标与依赖**　G4 后按平衡协议检验多策略和非竞标经营。先训练后冻结候选，正式样本限一次。
- **修改与禁止**　T3 写 CLI 的 city 入口、city-policy、city-batch、city-report、种子校验测试、harness/m6/seed-registry.json 与独立样本目录。T0 只将台账校验接入根 package.json 的 check。训练调参仅另提城市内容提交。禁止消费 7001–8000、改旧门禁和历史结果或根据正式结果反调。
- **接口与验收**　sim:city batch、manifest、九策略、300 个训练种子、公开观测、配对分叉、主指标及 Holm 多重比较。B01、E02–E06、X02 单线程分项。验越段拒绝和正式启封一次。
- **并行与失败**　可与 R51 准备环境。正式批次和性能采样错峰。若策略支配或样本不足，保留所有行，回训练并登记新队列。
- **检查点**　K 加训练和正式分开的策略版本、首例/最差/破产回放和风险判决。

### R51　T1 确定性与存档 → T2 设备性能与离线

- **目标与依赖**　G4 后先预检，使用 R50 训练后同一冻结候选正式验证。
- **修改与禁止**　仅写隔离验收脚本、契约测试、DSH 临时测试、原始测量目录。禁止改受测产物、真实 Profile、系统运动偏好、旧 VF5 样本和门禁。
- **接口与验收**　哈希向量、checkpoint 前缀、CAS、SW 清单、可见前台性能、Host 契约。A01–A12、X01–X05 工程项。
- **并行与失败**　跨端回放可分机，VF5 必须有受控窗口。同一 SHA 禁第三批，缺硬件明确标未测。发现差异定位最短前缀，退回对应卡。
- **检查点**　K 加逐端矩阵、最早差异、冷启动与 600 秒原始样本和未验平台。

### R52　T0，匿名中期盲测

- **目标与依赖**　G4 且 R50 训练后冻结可玩候选，评估理解、失败归因、复玩与角色记忆。
- **修改与禁止**　仅写匿名记录、问卷汇总和问题台账。禁止代填、收集真实存档、擅自对外招募或改变候选。
- **接口与验收**　P02 的匿名字段、对照任务和完整分母，U01–U03。早期与中期样本分开。
- **并行与失败**　可与 R50 正式批次、R51 分机进行。无人参与或证据稀少记未测。目标失利回体验或经济卡。
- **检查点**　K 加匿名原话、退出原因、比例与限制及复验建议。

### R53　T4 独立审查 → T0 裁决

- **目标与依赖**　R50–R52 结果齐备后对同一快照复核，允许提前报阻塞，不提前宣告通过。
- **修改与禁止**　T4 不写源树。T0 仅写审查包、问题台账和状态。禁止自行补签、静默修目标或执行发布。
- **接口与验收**　base/target SHA、diff、范围矩阵、原始证据及 G0–G5 逐项复算，明确 Web、真移动和 DSH 的不同结论。
- **并行与失败**　独立快照只读。P0/P1 返回责任卡修复并换目标 SHA，P2/P3 留台账。无独立结论保留 HOLD。
- **检查点**　K 加固定 SHA 审查报告、可复现命令、证据缺口、复验条件和版本候选裁决。

## 四份可直接启动的 Prompt

### Core Simulation · T1

```text
你在当前 Codex + Astra 环境承担《Out of Tokens》M6 的 T1。先读根及受影响包的 AGENTS.md、docs/STATUS.md、ROADMAP.md、M6_BASELINE.md、M6_SYSTEM_DESIGN.md、M6_BALANCE_PROTOCOL.md、M6_ACCEPTANCE.md 和 M6_CODEX_IMPLEMENTATION_TASKS.md。核对 git status、git log、pnpm check 和 G0 目标 SHA。若尚未放行，运行基线页的只读探针，给 R01 返回旧胜标、算力映射、时钟、角色冲突和公开投影的反例，不写产品。
核对 D065 补遗并取得实施授权后按台账选择最早未完成且依赖齐备的 T1 卡，首张 R10。按 V3、原类型可变性及保底错误顺序执行。先写原轨迹、非法命令、预览和隐藏信息反例，再按任务白名单最小实现。只拥有 core、platform、persistence、命令覆盖表及 R13 明确授权的 tools/m6-legacy-export 构建适配，T3 和 T2 的接线由 T0 依次集成。模拟零依赖，只用绝对槽、隔离 RNG 与公共工作内核。严格恢复和显式继承分测，绝不双计费或篡改封存数据。
运行对应 A/E 测试和通用 K，交付基线/目标 SHA、变动路径、最小重放、状态与账本差异、失败修复和未测项。只做本地检查点，不推送，不自行签下道门。
```

### Web Experience · T2

```text
你在当前 Codex + Astra 环境承担 M6 的 T2。先读 AGENTS.md、docs/STATUS.md、ROADMAP.md、VISUAL_FREEZE_1.md、experience31/contract.md、M6_UX_FLOW.md、M6_SYSTEM_DESIGN.md、M6_ACCEPTANCE.md 和 M6_CODEX_IMPLEMENTATION_TASKS.md。核对 HEAD、工作区、当前放行范围与依赖 SHA。未过 G0 时只对 R01 做入口、焦点、只读字段、降级和预缓存差异审阅，返回缺口。
已过 G0 时先按 R12 准备 Web 展示样例，R13 第二步按 D065 接迁移包递归枚举和缓存分类，第三步单独关闭旧竞标两处收费入口并验键盘 4，R15 用真实 GameSession 打通 S4–S7 名册路径和旧档升级、重试、原档导出。后续按台账最早可执行的 T2 卡工作。只改 Web 授权路径。界面只消费公开事实并发命令，禁止自行打分、读内部快照、改规则或改美术基线。普通单路径不增步骤，支持可跳过调查、草稿过期、免费书面、拒签、失败重试、键盘、双语与保存警告。
用隔离档验证 U01–U03、A04/A09/A11/A12 和通用 K，返回命令日志、视口矩阵、操作证据、包增量与未测范围。未经受控窗口不启动正式 VF5，不宣称真机或 DSH 验收，不推送。
```

### Balance & Content · T3

```text
你在当前 Codex + Astra 环境承担 M6 的 T3。先读根和内容包 AGENTS.md、docs/STATUS.md、M0.7_PROTOCOL.md、M5_RULES.md、M6_GAMEPLAY_AND_CONTENT.md、M6_BALANCE_PROTOCOL.md、M6_ACCEPTANCE.md、M6_CODEX_IMPLEMENTATION_TASKS.md。核对 HEAD、真实角色版本、模式、软件、模板、loadFullContent 与现有 CLI 的差异。未过 G0 时只复算 R01 的评分、费用、种子隔离和可玩场景，报告矛盾，不动配置或启动正式批次。
依赖满足后按最早可执行的 T3 卡推进，先 R12 的两客户两对手双语数据与坏样本，R13 接完整内容并按 D065 串行分流两份 finale 测试，再 R14 的完整战役 CLI。仅改授权 content、oot-content、sim-cli 与新证据目录，版本和公共脚本交 T0。策略只读公开信息，禁止修改 core、Web、旧五策略门槛或消费 7001–8000。全部数值注明待校准。R50 必须训练、冻结、未见验证分离，保留负例、破产、零参与和失败轨迹。
执行 E01 及本卡验收、通用 K，交付配置哈希、样本账、回放、配对结果与不确定性。缺少真实跑批就明确未跑，不以演示数当验收，不推送。
```

### Independent Reviewer · T4

```text
你在当前 Codex + Astra 环境做 M6 独立只读评审。先读 AGENTS.md、docs/REVIEW_PROTOCOL.md、STATUS.md、M6_PRODUCT_SPEC.md 及其索引的整套文档，找 harness/reviews 中最新 M6 固定 SHA 审查包，核对基线与目标。依 D057 排除已延期的第 0–1 章外部盲测，独立判断 R01 与 G0。无包时只列缺失输入和可审的文档风险，不给通过结论。按包在独立 worktree 或 git archive 快照复验，禁止在主工作树取代固定快照或改任何产品文件。
规划复审须在独立的完整树根目录复现，先核对本次包中目标与 Git 文件、外部两份原计划和五份审查与设计输入的七个指纹。逐项列 bdaeda0 两份复审的 13 项与 0835896 的 32 项，校对现版 0.16.4 与 0.16.0 的差异、A02/A03 逐条轨迹和证据用途。重跑三段基线与平衡夹具。重点检查旧缓存被清后的浏览器验证、Job.work 与阶段重置、保底状态、旧债期限、报价与负载、S4–S7 可见性及 G1 证据。检查历史 32 项无回退。代码包另验失败轨迹、pending 只推进一次、重复签约、U02 分层和 VF5。不读取真实档，不消费任何正式或 M6 队列，不复跑任何性能批。Phase 2 的 7001–8000 已使用且关闭，复核只解析其原报告。
按 ID、P0/P1/P2/P3、SHA、file:line、最小复现、证据、影响、最小修复、阻塞依赖输出。逐门给 PASS/FAIL/HOLD/未测和适用范围。只交报告给 T0，不合并、不签未验证范围、不推送。
```

2026-12-26 **R20a · 扩展内容表**。city-v2 以独立输入扩展原切片，校验六客户、四同行、三街区、双语回信和经营参数。20 项新反例先失败，接线后两套 E01 共 60 项通过。沙箱内 DSH 回环 EACCES 三项，授权复跑 pnpm check 全部 788 项通过。尚未切换 Web 或 CLI 默认内容。

2026-12-26 **R20b · 市场与履约**。入城及三个不同时点的 112 槽预告与公告、四家同行封存、外区维护、压力、客户拜访和同行调研、三种固定来单接入独立内容。13 项市场测试、严格类型和 801 项全检通过。139 入城原探针误限所有在手维护单合计一份，已按自然周核对每周唯一来源。生产入口仍为切片。

2026-12-26 **R20 · Web、CLI 和旧档验证切换至同一规则**。独立 Web 与 full 入口启用 office-2-city-v3，DSH 沿用 office-2。老版本显式转换的两种目标同步，原切片严格拒绝。4 条合成路线共 110 步在 Node 与 Chrome 159 逐命令一致。801 项全检通过。R21 接三街区和多类情报。

2026-12-26 **R20fix · 分包履约也能获直签**。如实归档 8d38153 的 T4 HOLD 和 5 项反例。补上非公开履约来源、无样机余量、同行客户信任、休整周补助及隐藏消息测试，全部通过。Chrome 159 与 Node 逐步重放 110 步一致。首次全检遇 CSP 用例 5 秒超时，单跑 1.05 秒通过，错开 Chrome 后原阈值 805 项通过。G2 待 R21 及复审。

2026-12-26 **R21 · 三街区、名册与来信**。保留工作台与四个小院锚点，按实际裁剪计算路牌。中英、明暗、无图、键盘、619/620、双报告、封存价回载、头像恢复、离线与 503 重试通过。修复名册折叠按钮仍有布局矩形，补入展开态后 126 格及 4/12 人 36 格通过。原测误把初见名册当全量，按初见 2+2、揭榜后 6+4 分开核对。构建换文件时一次加载超时，固定产物重新验证成功。核心 6,255,604 B，新增美术 0 B。805 项全检通过。

2026-12-26 **G2 · 独审与 R21 修复**。T4 对 R20 修订 91ab3f4 为 PASS，R21 初版 491684f 为 CONDITIONAL PASS，无 P0/P1。按状态归档并合并同标待办，记住名册来源、展开项与取消前焦点，修复第二单双语部署说明。T0 对三条 UI 反例、126 格、离线履约与自然局回放复验通过，核心 6,256,704 B。805 项通过。G2 通过，R20-F01 开发档差异依 D083 在 R30 升版关单。

2026-12-26 **R30a · 条款素材和效果白名单**。新增独立 office-2-city-v4，三档、61 价、六张公告硬线、证据和条件题、三期维护与两期短片及两张独立接力模板。旧抽池不动。校验错位、越界、越权效果、金额溢出及双语键。严格类型、17 项专项和 822 项全检通过。正式入口仍为 v3。

2026-12-26 **R30b · 样机、价格与情境答辩**。仅在独立 v4 规则启用轻量、深验、800–1400‰ 步幅 10、公开软区间共同低价线、1–3 问与锁定预付。三种定位 × 三档、范围危机、出席、书面收尾、真实证明、变更预付、读档前兼容基线均通过。初次新增测试的独立严格类型检查发现预览细项推断丢失，已显式声明并通过复验。18 项专项和 840 项全检通过。

2026-12-26 **R30c · 多期履约与同行排程**。全检 846 项、严格类型和 6 项分期用例通过。各授予时点分别演算，三期 20 WP 基础峰值 66.67%，第二期再占 20 则 133.33% 拒投，成本只算 60 WP。首测修正夜间并列最早授予 146 和市场记录取值路径。三期履约实际 140 预付 212.48、145 收 849.92、173 和 198 各收 1062.4，第二期返工，信任只增一次。双期控制评审验证二期违约不追回首期，另验单期接力。

2026-12-26 **R30 · 条款进入独立 Web 和 CLI**。正式入口启用 office-2-city-v4。显式转换目标同步，R20-F01 旧开发快照在 Node 与 Web 均于重放前 INCOMPATIBLE_SAVE。CLI 标准简写不变，可指定 concept / deep。Web 按公开题库答题，候选版本增加独立预览。114 步逐命令同局，两版 0.16 转换及第二轮中途续档通过，全检 848 项。Web 档位、精细报价与分期解释交 R31。

2026-12-26 **R31 · 三档投入、报价与答辩签约页**。全检 848 项通过。双语 85 步中试算不改状态，三问同槽出席只扣一次，刷新重建出席人。第二期预付为零。另测 52 步夜间无人书面回复、拒签与离线。初测将 850 快捷档误当 900，改为键盘精调，窄屏滚动栏改用实底。R30 只读审查指出自选本地履约约束丢失，G3 等待修复与复核。

2026-12-26 **R30fix · 本地承诺和分期预算**。85e7a12 独审 HOLD 已归档。以 41 号合成局先复现 R30-T4-01，再验证信任 50 的首派、换队、换期改云均被拒绝。另修每期预算、离线证明与题目上限。按 5 分重排提示后修正旧断言，临时宿主 5 秒超时一次，原样重跑通过。全检 850 项。Chrome 159 布局、85 步双语与 114 步跨端通过。G3 待复核。

2026-12-26 **R31fix · 分期真实状态和顺延承接**。867c471 独审条件通过，2 项 P2 已修。区分待派、待续、执行、验收、交付、违约及后续取消，分别展示初选与已公开顺延方。全检 850 项。双语 120 步交付、100 步违约、86 步拒签与 99 步超时和 CLI 一致。审查曾在保存中强刷回退末条，待保存完成重建一致，保留为写入时窗风险。

2026-12-26 **G3 · 商业合同工程验收通过**。[7afac76 领域](../harness/reviews/m6-r30fix-7afac76-t4.md)与 [cb1e516 界面](../harness/reviews/m6-r31fix-cb1e516-t4.md)经两名授权只读子代理独立复核通过。R30 1 P1、1 P2、2 P3 与 R31 2 P2 均关闭。主树 850 项通过，独立复核 65 和 53 项，两套探针对照。保存中强刷可能丢最后一条未落盘命令，保存完成后通过。G5 待设备与正式采样，真实 DSH 未验。下一步 R40。

2026-12-26 **R40a · 双语留言与两类证据目录**。新增 city-v4 规则与译文，仅独立 loadLivingCityContent 加载。两版千问、四条短故事、两类证据和五种方向。六标各属一族，故事和规则无可执行内容，普通委托、研发、搭档条件未改。全检 862 项。生产仍在 office-2-city-v4.1。

2026-12-26 **R40b · 留一张靠窗的桌子**。周内首次符合条件的傍晚分享未调查的本地社区公告，忙碌、外出、疲劳或没有后续工作槽均不发。三种答复仅改留言和公开历史，同一机会不重发，不扣精力、资源或好感。初测精力从 0 休息到 15 仍被推荐，改用既有 30 点分界。接好公开字段和 CLI 语法。全检 871 项。

2026-12-26 **R40c · 落标留证、有限复用和签约扣次**。按完成时的软件、合格线和实际证据冻结资格。已提交落标或最终履约才可授予。同源不刷新，异源至多两次。样机减量在首次正产出扣次，范围加项在签约重验后扣次，同一单不可兼用。原始质量 59.55 的样机即使投标加 5 仍无模板。全检 880 项。

2026-12-26 **R40d · 真实搭档补充证明**。按正产出留角色版本，完成时验证原搭档解锁与共同证明。两人现场出席才补充一句证据，一场一次 +1，总修正上限 6。单人、不同搭档、零贡献、书面和未解锁无加分。不改茶会、亲密度或正式共同交付。全检 884 项。

2026-12-26 **R40e · 实绩周报与五种可混合方向**。在真实结槽按休息谓词记录人槽，首周从入城时截断。按合约预付、尾款和违约退款计分来源现金流，普通委托的客户档不作机构身份。每周至多一条业务变化、一件伙伴小事，记录参与者与准时交付。仅总结五种方向，不改效率与结局。全检 890 项。

2026-12-26 **R40f · 生活规则进生产与三路过章**。主入口、Web 目录和显式继承同步切换 office-2-city-v5。899 项全检通过，Chrome 159 与 Node 四线共 114 步一致。跨窗夹具初次漏保留事件目录，旧档已发现事件无法核验，改为仅禁触发；保底未出现的公开值为 null。升级后，旧胜标、城市重大履约、普通多期、禁自然单的保底均可过第三章。受控边界样本不作自然经营证据。

2026-12-26 **R40g · 千问留言与工作室周报**。留言随群聊显示，可读后查看项目、留下线索或选择休息。深链保留项目版本，双语周报展示参与者、收支、休息人槽与工作室方向。全检 899 项，Chrome 双语窄屏及键盘路径通过。

2026-12-26 **R40h · 模板留存、复用和双人答辩**。研发、专长与原始质量门槛随档位展示，复用可在首次产出或签约扣一次，周报可追溯模板来源。展示真实共作搭档的补充证明。英文 320 px 首测单词折断，改为按容器宽度纵排。899 项通过，合成档与 Chrome 五组回归一致。

2026-12-26 **R40i · 跨周人物与库存不足提示**。领域独审在 e7e9411 通过并记录一项 P2、一项 P3。周报只为本周有实际产出的同一项目成员写故事，库存耗尽在条款和命令均报 ASSET_EMPTY。内容升为 office-2-city-v5.1。900 项通过，第三期千问独立贡献获署名，金额 106240 分不变。

2026-12-26 **R40j · 留言和周报键盘返回**。领域修复 eefc5a0 独立复验通过。3a513ad 界面初审 HOLD，两个 U02 P2。保留后聚焦查看按钮，休息后聚焦回执。群聊和加载回退页都支持双向循环，返回保留周报展开状态和实际触发项。全检 900 项。

2026-12-26 **R40k · 上次样机队伍预填与入口失效回退**。B20 在样机筹备复用最近已完成样机的队伍和模式。当前版本、出勤、本地承诺和场地逐人预览，跳过不合格成员。不代选档位、报价、模板或开始制作。直接查看后原留言消失，统一回名册标题。0a84867 独立复核通过。

2026-12-26 **R50a · 九策略预登记与种子互斥**。对 ddecef3 的 4209 份跟踪文本扫描，唯一 --seeds 来自协议示例，11 个区间候选中 4 条协议、6 条 PNG 名、1 条 Git SHA 范围。未检出作为游戏输入使用。登记旧正式段关闭，训练、开发、正式均封存。pnpm check 校验登记与按用途独占的首份记录。新建手动城市局避开保留段，旧五策略不变。

2026-12-26 **R50b · 长档深复制减负**。预检长局 605 张历史卡。保持状态完全分离，改为逐键复制，避免分配两层临时键值对。A04 扩展覆盖空数组、同名键、对象原型和逐叶等值。全检 907 项。

2026-12-26 **R50c · 统一公开决策视图**。平台提供只投影未完委托的独立决策视图，城市卡按需读取。与 GameSession 在既有开发新局和五份边界档逐项比较含预览，检查隐藏字段及修改隔离。全检 909 项通过。

2026-12-26 **R50d · 普通经营与自然到章分叉**。共同推进器合并未决事件、事故、验收、过章、孵化、长期合同、研发、招募、生活与普通单。现金路线不投标、不贷款。逐槽与总步数双上限，超步、非法、破产在原处终止并保留命令。开发种子 41 发现升级预算漏留旧债，改计债务后重放三章原生前缀。全检 911 项。

2026-12-26 **R50e · 九策略的调查、应标和履约**。八条城市路线共用正式公开预览、按期答辩和首期产能复核。技术、低成本、调查、冒险、关系、本地与休息路线各有独立决定。夜间先处理同一地点用餐，减少重复移动。开发种子 41 从 B2 起点试跑，含拒签和落标，专项检查无调查、无关系策略的对照。全检 913 项。

2026-12-26 **R50f · 项目归因、角色槽和完整动态**。分开计算现金、库存和已赚项目贡献，按购入批次先进先出分摊耗用，保留免费额度和实际电费。逐槽统计招募后的工作、有效报告、答辩、恢复及停工。首轮按期末历史长度截取，在 28 条滚动上限漏行，改为逐命令追踪上一事件 ID。全检 915 项。

2026-12-26 **R50g · 108 组配对和多重校正**。主指标按同章同种子求净偿付资金分差。两路独立 xorshift32 连续消费，10,000 次配对 bootstrap、100,000 次双侧置换、含平局与加一校正，108 项 Holm 步降。缺比较按 p=1 留在族内，分支顺序与并发无关。全检 918 项。

2026-12-26 **R50h · 全矩阵起点与命令包**。按种子建立新局、第 2/3/4 章和长局。自然公共前缀仅运行一次，未达保留失败原因和原始命令。每个样本保留起止哈希、绝对槽、已用步数及分支命令。校验九路完整、初态隔离、结束槽和重复行。全检 919 项。

2026-12-26 **R50i · 分批执行与完整证据输出**。sim:city batch 接入训练、开发和互斥目录，正式入口在冻结前锁闭。按种子并行，完成即落盘摘要，按序读回校验。每轮保留现金行、项目与角色明细、配对、压缩命令、首例/最差/破产代表及失败命令。首轮 Worker 将 file URL 作普通字符串，Windows 拒绝启动，改显式 URL 后通过。全检 921 项。

2026-12-26 **R51a · 引擎、继承目标与完整回放切换 0.17.0**。引擎与原版继承目标切换 0.17.0，内容保持 office-2-city-v5.1。先在 30f0373 固定 1033 个状态的版本单变量预期。五份城市夹具由旧版原始档重新验证生成，旧开发版直接恢复拒绝。README 更新体验方式。全检 921 项通过，Chrome 与 WebKit 对照四路。

2026-12-26 **R50j · 小样机模板与配对完整性修订**。6abf080 预审的 P1 和 P2。20 WP 标准样机目标 4 WP，复用节省取整为零。预览返回 ASSET_NO_SAVING 时去掉可选模板再预览，不派发失败命令，不扣库存。配对检查完整起点和期初资金，逐种子从新局重放前缀，核对账本增量、终止原因、空值和代表终态。全检 922 项。

2026-12-26 **R50k · 分列首单与城市终交**。采纳 6abf080 独审的计量意见。原 first/next 只含城市供货，普通单的首两次终交会留空。改为四类来源的统一终交序列，另列 cityFirst/cityNext。开发 41 的新局现金路线第 6/14 槽均为普通委托，城市两列为空。全检 923 项通过。

2026-12-26 **R50k2 · 未达章的整组前缀重放**。归档 6abf080 的独立 HOLD、172fd64 的模板与配对复验和 de9b510 的首单复验。针对新增 P2，空前缀即使同时改写九路也不能申报破产、超步、到章或到期。按真实命令重新计算停止原因、过章位置和用步数。开发 41 的真实破产轨迹仍有九行缺失。训练批次 8d3ced4 按原代码继续，后续轨迹另验。全检 924 项通过。

2026-12-26 **R15b · 跨版本旧页的存档面板**。R51 首轮生产升级把问题退回 R15。3f9dd43 的第二个旧页在新页激活后加载旧存档面板时出现 404。激活前保存仅供原窗口使用的指纹模块，按原 URL 精确查询，重启 Worker 后仍能打开。新页面不可访问。更新完成后销毁临时缓存。取消跨任意旧缓存取资源的回退。独立 Chrome 159 实测两页升级、预热前断网及离线转换，全检 924 项通过。

2026-12-26 **R50 训练 01 · 第一轮 300 种子全矩阵**。8d3ced4 首开训练队列。13,500 行，1,935 行未达，118 份代表回放核对，0 个非法命令或超步。现金前缀到第 2/3/4 章为 252/241/240。新局 warm 破产 300/300，risk 破产 299/300。现有推进器尚不足以启用正式样本。按原登记修改公开策略，保留本轮负例。

2026-12-26 **R50l · 同一机会的调查、报价与替换对照**。加入 4 条消融、分宽度的立即盲投/调查/等时等待、固定答辩人的单变量变化和实际成员替换。每个样本留命令、前缀哈希和计量。分层及角色、成本、失败、救火来源按诊断解释，108 项主比较不变。决标收据另计无人参投、未决标和无中标者。全检 924 项通过。

2026-12-26 **R51c · 跨端逐命令与窗口账本对齐**。固定使用每个种子的第二章 intel 路线与现金前缀，未达才取新局 intel。每步比较阶段、事件、错误、四旧流和六条城市流。起点、周界、开标、听证、报价到期与结尾分别校验状态、账本和资源。终态需吻合原经济样本。全检 924 项通过。

2026-12-26 **R51d · 固定性能输入和服务计时**。核心用开发 41 构建 4/12 人、60/120 天、普通与周界八组。保存用 529/419/962 的三个原输入，加城市 361/1381/1884 命令三档。历史 runBot 请求报错后查明方案已在体验协议第 3 轮修订，恢复原生成器与两次破产重开。全检 924 项通过。

2026-12-26 **R14b · 边界存档只回放一次**。预检发现 120 日档冷启动一次边界保存 1,126 ms，原代码在编码前后回放同一前缀两次。先按体验协议完整采样，最长档普通/边界 p95 分别 379.8/715.1 ms。返回存档卡，仅显式前缀改为从分离日志生成一次，普通写入独立校验提供的终态，STATE_LOG_MISMATCH 不变。全检 925 项通过。

2026-12-26 **R50m · 候选封板和单线程计时入口**。正式入口只接受已登记待开矩阵、干净的候选树、训练和验证记录。冻结凭据须是目标的下一提交。实测对照源码、七个 dist 清单、规则、内容、策略和执行场景。新局 cash 真实单元按顺序定时一次，摘要校验后直接进入矩阵。正式尚未启用。全检 927 项通过。
