# Phase 2 实施台账与复验入口

2026-12-15　T0 主实施。入口 [执行指令](PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md) 和 [D057](DECISIONS.md)。本轮只处理既有经营规则、验证工具、测试、证据与规划。产品开发止于 Phase 2，M6 只核 R00、R01，未获 G0 不得启动 R10。第 0–1 章外部盲测延期、非阻塞、未执行。

## P2-E0 入场

- 本地主树 codex/m1-foundation，HEAD `a0a123ab2ddf85ee385afa20b5f24cc1d47e7a99`。产品 `2f865162d9c7c657378afb3b7ce6739c87f127a2`，上轮契约 `d4c49e96878dcac5994a985854d982f255b84a22`，最近目标 `e1eec9e108b89b07f0fa5029848475a5b83ac39a`。仅两份用户计划原稿未跟踪，未写入。参见 [路径与指纹](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/entry.log)。
- PowerShell 7.7.0、Node v24.16.0。沙箱 Corepack 初次定位 pnpm 遇到 ENOTFOUND，使用本机既有缓存的 11.25.0，未改系统设置。[check](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/check-entry.log) 59 文件 541 测试、lint、类型、Web 与 DSH 构建通过。git diff --check 退出 0。[A01](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/a01-entry.log) 三段和算例逐行匹配，原件 7/7。[三端及构建](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/build-entry-2.json) 首次清单脚本的 Windows 路径包含多余斜杠，改为 relative 后通过，[故障](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/build-entry.json.stderr.log)保留。
- 0.16.0 的 [旧经济训练](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/training.json) 和 [CLI 报表](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/main/summary.json) 全部五策略相等，含 12 份诊断重放。[退出码](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/training-exits.log) 依次 0、1、0。后两项分别为随机破产 33% 触发 enforce 和报告比对成功。拒绝小费 18 胜、12 负、86 平。完整战役 office-2 仅签程序回归，不能用四人无战役 m0.6-1 的经营判定替它签全局平衡。
- 冻结队列账。1–100 仅训练，1001–2000、3001–4000 已用，4001–4020、5001–5200 审查者已见。7001–8000 和其子集 7001–7200 均封存，任何 M6 队列未启用。当前产品 VF5 正式 0、确认 0、长驻 0。过往不同产品的批次仍封账，含 1745653 / 735b0ae / 3ec1908 等失败。443cd699 的 reduced-still 36 和双侧 605 秒仅作方法参照。

## P2-E1 同种子诊断与预注册

只用 1–100。先运行 `node harness/phase2/history.mjs` 获取[历史反事实](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/history.json)。逐一核 9e48510、1b68b18、e7ee742、2f86516 的四个内容文件、驱动和五策略定义无差异。每版独立编译旧内核，用原驱动仅追加命令记录。不同版本自带的 engineVersion 不参与分歧定位。旧 M5 的 34/152（严格与旧容差相同）和现版每个真实分叉均已重现。危机观察于所在步结束，首危机时间取领域 crises 首项，观察净额与危机发生瞬时分开。

| 引擎 | random 破产 / 曾危机 / 槽 56 偿付 | value 槽 56 偿付 | 加班 energy60 / none 项目收入 | 小费拒绝 / 接受 / 平 |
|---|---|---|---|---|
| 0.10.0、0.13.0 | 50 / 84 / 19 | 81 | 9656.05 / 9120.99 | 34 / 10 / 108 |
| 0.14.0、0.16.0 | 33 / 73 / 28 | 86 | 9822.22 / 9833.90 | 18 / 12 / 86 |

1. 种子 1 random 的第 10 条命令后首次差异在槽 4。三流、现金 5273.90 与配额均相同，0.14 起多留 0-1、0-2、0-4。e7ee742 的 D042 为有章节的战役保护澄清尝试，实际影响无章节、澄清必成的 M0 日板。random 跨日接入 335 张旧单。value 也受益，不能只改 random。完整战役必须保留失败尝试的保护窗口和原回放。
2. 零心情 24 次中，23 次已处危机，24 次两边都破产，16 次合同两边都违约，8 次两边仍 working。种子 3 槽 61，拒绝后进度 3.98 对接受 3.05，槽 80 两边均违约且破产，净现金均 -3835.95。连续加班消耗 10，危机日结再扣 5，原睡眠只回 3，普通空闲从 0 到 40 要 14 夜。给低心情真实恢复窗口比继续提高拒绝奖励更直接。保留选择结清后 28 槽、全平局和破产扣 20000。
3. 以下为动规则前登记，红测先行。**E1 日板隔离**按现有 campaign 能力划界。无章节日板保持每天五单，战役按 D042 保留已澄清单。风险为旧经济下午澄清无法跨天接，须在 CLI 写明。比较四门、所有专项、五策略、周结及 campaign 逐命令哈希。预计重现早期 random 走势，小费仍可能失败。若战役受损或口径不同，停止集成。
4. **E2 低心情睡眠**仅在 E1 仍有低心情恢复问题时验证一次。完整睡眠最多恢复一次晚间加班的心情成本 10，晚加班后与精力恢复同样减半至 5，额外恢复封顶于产能正常线 40。原 +3 为保底，通宵、活动、普通白天和其他加减项不变。预期能离开危机内的零点，增加喘息后的交付机会。风险为加班回报上升、通宵相对风险变小、战役节奏改变。核对上述同一批和当槽、过夜、低心情、超线、饥饿、危机、账本、旧档、双语。不得用多档扫参、改小费倍率或重开 A/B 碰线。失败先保留并分析，超范围的机制另决。
5. 允许路径限已有 core 结算与版本、同一规则的展示和回归测试、harness 下 Phase 2 驱动与证据、文档及审查包。保留 [M0.7](M0.7_PROTOCOL.md) 和 [M0.6](M0.6_VALIDATION_PROTOCOL.md) 的门槛、策略与种子。动规则须 bump 引擎并确认两条自然轨迹仅有预期差异。正式前另外冻结，训练失败不得启封。独立工作继续做 Web 双基线准备和 R01。

## P2-E2 副作用与有条件的最小修订

[最初红测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/red.log) 12 项中 7 失败。E1 仅修日板后，[专项](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e1/training.json)收入 +5.8662%，拒绝 34/152，随机破产 50/100，睡眠 5 项仍红。E2 按预注册实现后 29 项针对测试通过，[专项](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e2/training.json)拒绝 125/273，平 116，收入从 9120.9938 到 10102.7932，增幅 **10.7642% FAIL**。两版的 529、419、82 命令含初态 1033 点剔除版本后差异 0。E2 试验版 0.16.1 不作最终产品。

[E2 逐夜归因](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e2/sleep.json)显示不加班在前 14 天没有额外恢复。精力门控中 93 局、491 人夜在当晚加班后仍获得低心情额外恢复，累计 945 点。每晚加班的额外恢复中 2443 点来自加班当晚。原出发点是奖励休息，实际把部分补偿发给了持续出勤者。第 89 种子第 15 槽已出现此现象。

**E3 事前登记**　仅以当晚未加班且深夜真正睡眠作为额外恢复条件。保留既有晚加班考勤、加班后基础 +3、普通夜上限 10 和 40 正常线，不添加阈值，不改收入、卡片、策略或战役留单。风险为低心情加班陷入原循环，须逐夜确认加班后额外恢复 0、普通夜仍可恢复，重跑训练全门、自然轨迹、存档及双语。若仍未达标不再搜索恢复数值，保留失败。E2 的 +5 预期在原始日志和该节留档，先写 E3 新条件红测再修。

## P2-E3 结论与节律一致性

[3 个红测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/red-e3.log)转绿，E3 的[逐夜统计](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e3/sleep.json)加班后额外恢复 0，普通休息 4 夜从 0 到 40。精力门控下周一到周日净项目收入 4838.56 对 4327.01，第二周 5219.41 对 4793.98。[14 天](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e3/training.json)增幅 **10.2728% FAIL**，小费 72/203，12 接受胜、119 平。0.16.2 不启封。此后不再改恢复量或恢复条件。

**E4 事前登记**　对照 GDD §3.3、§5.2 第四项「个人节律」，低谷是 0.8 档。M0.7 已把晚加班纳入次晨低谷。实际将系数再乘节律，1.2 的早峰到 0.96，0.8 的低谷变 0.64。该差异与睡眠独立。只修正次晨档位，保留 0.8 常量、出勤判定、其余时段及 E3 睡眠。结算、负责人/工具预检、分时投影、资源估算和已排加班的工期预测共用同一档位，角色页与 CLI 明示。验证 1.2 / 1 / 0.8、精确额度、次日下午、原回放、版本边界及全部训练。可能改变加班团队的提前交付和资源竞争，禁止动角色属性、策略或阈值补偿。若失败不再尝试倍率组合。

## P2-E4 结论与出勤时间点

0.16.3 [3 个红测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/red-e4.log)修正后 34 项通过，早峰样例从 7.39 WP 恢复到 6.16 WP。四主门通过，[收入](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e4/training.json)反增至 +10.9088% FAIL，拒绝 69/204。此项解决了档位一致性，不能据此推断总收入下降。停止改倍率。

[按指令取证](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e4/attendance.json)。精力门控 1820 次安排，activityEffects 在确认前一律显示 0 心情变化。1371 次无事件，213 次结算跌破 40，其中 119 次产生了付费服务。种子 1 第 26 槽 Qwen 心情 48，预览 0，按心情 48 生产结算，结束变 38。玩家看到的加班决定与已不可撤销的心情成本脱节。

**E5 事前登记**　沿用 D036、M0.7 的出勤必付规则，确认加班即扣当晚 10 或深夜 20 心情。费用不再拖到产出后，标准工作耗心情 1 仍在实际产出后。其余不改。工作精力与工位附加值须看当槽真实产出，仍由结算扣。指令失败不扣，入列后哪怕未产出也只付一次。既有 UI 预览能显示精确扣分。事件使用实际出勤后的心情，保留所有低心情分叉和原卡，拒绝喘息不会在同一出勤中被重复扣回。验收覆盖重复、待选、零产出、存档、通宵、低心情、实际产出、预估和主门专项。若仍失败，不继续变更加班成本、时间点或复用已废弃候选，单列裁决。

## P2-E5 训练闭环，未启封

[先验失败](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/red-e5.log)后 38 项针对性测试通过。精力门控 1,818 次确认均能看到心情成本，219 次无事件结算跨过 40 线，其中 126 次有付费服务，未显示的成本为 0。见[出勤](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5/attendance.json)和[逐夜](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5/sleep.json)。四条修正及版本边界见 [D058](DECISIONS.md)。不更改 M0.7 五策略、报表、阈值、模板数值和小费选项。E1–E5 均为同一训练集的相关比较，存在选取偏差。

[CLI](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5/main/summary.json) 和[训练](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5/training.json)的五组摘要逐字段相等。1–100 × 60 天，value/greedy/random 槽 56 净偿付 81% / 11% / 19%，连续偿付 80% / 9% / 17%，随机破产 50%。value 四人服务最低 13.81%。澄清 15/466，不澄清 291/1,095。14 天不加班、精力门控、每晚、通宵项目净收入依次 9,120.9938、9,949.1812、7,612.5773、778.5815。门控增幅 9.0800%，旧现金增幅 56.0992%。通宵破产 100%，对照 1%。拒绝严格胜 47/173（27.17%），接受胜 22，平 104。四主门与四专项均过训练，离正式门槛很近，不能外推。

[全量首跑](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-precheck/check.log.stderr.log) 8 个旧引擎哈希断言失败，3 个 DSH 测试被沙箱拒绝访问测试 origin。原 fixtures 未动。固定新哈希，同时只投影 engineVersion 复核原哈希。[独立重测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-host/host.log) 9 个测试和[全量复验](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-recheck/check.log) 60 文件 562 项通过。[A01 原比较](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-precheck/verify.log.stderr.log)退出 1，已固定两侧实际清单与首步状态推导，[重测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5-a01/verify.log)退出 0。[A02/A03](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/e5/traces.json)对照[入场](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/traces-entry.json)，1,033 个含初态的比较点剔除版本字段后完全相等。

下一张卡 P2-V。允许路径为 harness/phase2、harness/m07 此轮目录、文档与审查包。训练等价性先用 1–100 做完整驱动审计。独立快照准备见 p2-1745653-24ab-z 和 p2-c68541d-24ab-z 两份目录，早期解包编码和包存储失败原样保留。正式经营与 Web 样本消耗仍为 0，G0 HOLD。

## P2-V 校准和 VF5 预登记

产品 [a0810db](../harness/reviews/phase2-e5-a0810db-packet.md)，记录提交 a10cbe972f10c7b44376695acf32df173bd384f2。当前允许路径仅验证工具、专有日志、文档和审查包。未经公开的失败证据不得重启批次。没有 M6 实现或队列。

- [校准](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibration-verify/summary.json)读 [1–100 日志](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibrate-1/driver/journal.jsonl)及逐种子压缩包复算。原 CLI 500 行各字段、策略命令和末态、原 173 个小费分叉及四组均完全一致。1,200 条主与变体轨迹的 458,520 条命令均重放、存盘、再读；346 条分支共 19,403 条命令重放。使用原策略及带单次命令记录的 opus-lib，choose 也走同一 send 以捕获边界，正式时 value 复用作 none，random 复用作贷款对照。仅训练时另跑五策略等价核对。贷款 P2 破产 53%，减少 0 局、增加 3 局，角色 P2 0/10。均保持开放，正式队列仍封存。
- 无外部历史工具，故从固定源码重建探针。[首轮无头](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-diag-1/run.log)误判抽屉和 stage-hub 的关闭按钮，改为共用可访问名称。[二轮六场景](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-diag-2/run.log)通过，无头成绩不计。所有预构建均出自独立完整归档，生产包复建后另建 visual-review 插桩包。前后生产包逐文件一致，插桩只读 tick 实际 still 并在同一组件末尾挂观测闭包，移除插桩可还原原源码。三版同一页面脚本与闭包。旧 paper 完成依赖全套部件，新 rig 完成依赖加载器全套已配置姿态与特效，12 人每人 5 张，有名无文件的 react_front 不算。家具按有资源的层，当前 whiteboard 和 coffee 无前层。所有已创建对象和请求均检查。背景、字体、手动 render、两帧、同源唯一路径、no-store、5 ms 轮询。180 帧之外直至输入结束仍保留并检查卡顿。
- [前台预检](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-1/run.log) Chrome 158.0.8127.109、1280×720、DPR 1、中文亮色、六场景均有 180 帧和 12 可信真实点击。系统减少动效 true，游戏设置默认 full，无 motion 参数，无 animation-time。d056bb6 让候选实际 full，旧基线两版为 reduced-still。固定相同环境和偏好，按实际产品默认行为比较。不能把此对照称为同分支性能，也不能签 OS no-preference。首次 current/standard 99.4 ms 输入与 97 ms 长任务重合，保留诊断。测试窗口和服务已关闭。
- [注册](../harness/m07/vf5-203b08367655dc9e47cb/protocol.json) SHA-256 a65800646ec235789bb7fe2f008f905607d7405246671172ba5224d512ff52cd，目录按完整生产包摘要限定。正式前再做实时前台资格检查。首批完整且仅相对门槛超限时允许一批确认，不混池。首批或确认通过后顺序做两侧 605 秒。仅测适用 Web 分支。实际异常及趋势须另行人工判读。下一条唯一执行命令为 `node harness/phase2/vf5-batch.mjs first harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-2 harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-1`，只允许 T0 在注册目录不存在 first 时使用。所有复核只运行 `node harness/phase2/vf5-read.mjs harness/m07/vf5-203b08367655dc9e47cb`，不启动浏览器。

## P2-W1 Web 初测与唯一确认失败

产品 a0810db，注册提交 dbbd6164841035ea2ca1f474efa7e70986eb0cd4。两轮均为 36 样本，全部合法，逐项原始结果在 [首批](../harness/m07/vf5-203b08367655dc9e47cb/first/verdict.json)与[唯一确认](../harness/m07/vf5-203b08367655dc9e47cb/confirm/verdict.json)同目录。共 12,960 帧和 864 次输入，无 ≥250 ms、缺样或失焦。两轮所有 assetsReady 绝对与相对均过。首批 4 / 12 人帧 p95 都是 9.5 ms，对 8.6 ms 为 +10.47%。输入 19.1 / 22.7 ms 越线。确认帧 9.4 / 9.3 ms 通过，输入 19.1 / 22.8 ms 对 1745653 为 +32.64% / +58.33%，对 c68541d 为 +37.41% / +53.02%。[只读重算](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-a0810db-proof/proof.log)一致。a0810db **FAIL，正式 1/1、确认 1/1，禁止第三批，长驻未开**。服务与临时页回收。两组不得混合。

[额外因果诊断](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-a0810db-input-cost/summary.json)仅当前版，每条件 3 次，两次点击，用临时页面原生事件记录 AudioContext 构造与翻页音。对照 / 提前 Shift / 提前 hover / 两者的首次打开中位数，四人 18.1 / 11.0 / 17.5 / 13.2 ms，十二人 18.9 / 10.5 / 17.8 / 12.6 ms。同步创建音频上下文占约 10 ms，首个冷样本占 87.5 ms。在面板显示前阻塞 click，符合两批首次打开而后再开较快的分布。未证明此前所有帧抖动同源。

**P2-W2 修正前记录**　仅处理 Web 音效初始化。先红测静音、减少动态、无设备、后台、首次手势、重复调用和音效实际播放。把无声的上下文准备移至应用正常挂载后空闲时段，真实交互保留解锁，禁止提前发声、创建多份或靠关闭声音、动效、海报和渲染降耗。风险是提前启动设备、首音丢失及就绪开销。应验证无手势时无声音、关闭设置时避免分配、手势前后同一上下文复用、真实浏览器首音、完整轨迹、包增量。引擎与内容指纹必须不变。首次诊断不能代替新 SHA 的完整 VF5。

## P2-W2 复验

[首轮 5 红](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-red/red.log.stderr.log)，初次实现又发现异步挂起中重复恢复。[实页未预建](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-audio-verification-1/default.json)，原因是初始 effect 早于 DOM 动效设置。移到空闲任务实际执行时检查，等待上限 250 ms。随后[首音丢失](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-audio-verification-2/default.json)，浏览器从挂起到运行晚于发声请求。对应[红测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-red-resume/test.log.stderr.log)后复用恢复 Promise，在设备可用时重核 SFX 和动效再调度。保留原升级与旧浏览器路径。见 D059。

- [生产音频](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-audio-verification-3/run.log)在隔离页面记录真实 AudioBufferSourceNode.start。鼠标和键盘首开分别在手势后 23.3 和 22.4 ms 收到一次 start，提前准备期间 0 次，减少动效与关闭音效均 0 次。不改变系统音量，未据此声称硬件听感。静音时保留原手势解锁入口，未在挂载时申请上下文。
- [生产离线](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-offline-5/verdict.json)完整哈希通过。w2-offline-1/2 的 203 与 205 件是过早取数，显式等待 Cache API 和 activated 后完整 357。第 3 次测到委托已显示但探针选择器错误，改为实际 commission-log 与待接 5 张后第 4、5 次通过。没有对真实来源清缓存或读存档。
- [全量复验](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-check/commands.log) 570 测试通过。[三端构建](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-check/manifest.json)和 w2-resume 逐字一致。核心入口较 E5 +652 B，已核 [A01](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w2-check/planning.log)。训练 stdout、校准重算、A02/A03 轨迹与 E5 对应原件 SHA-256 逐字相同，分别为 780e6c8fce3d19a77f656ac9a01da4e7983a3cb3b7b9a2a9d7214bdf894095e3、434d5acdcf8f529838e2fbc36e08d93f17c2e045a036e8c31a8728003fdbb4f0、a04a228305195d1c7d5fad01914a437c9eaa51f3baba6c19a9c07192799a584b。仅产品 Web 与测试改变，未调整结算、策略和内容。新产品须重新核对双基线和 5 ms 等价插桩，不得直接拼接旧结果。

W2 固定 [ba23fc9](../harness/reviews/phase2-w2-ba23fc9-packet.md)。两条旧基线生产与插桩包逐字节未改，探针和统计代码相同。24 次首次打开音频构建均早于输入，均保留手势后实际发声调用。可见六场景均过资格。协议 0b3e04c106fefdf382d1d63808afb6783ee6252b01baa6da614d8d4e48fc5a9e 对应 harness/m07/vf5-fd322063950467ad6687。先看该目录 start / verdict 和 [只读脚本](../harness/phase2/vf5-read.mjs)，有 start 就不能重启同一步骤。当前 T0 下一命令仅限未开始时用 `node harness/phase2/vf5-batch.mjs first harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-w2 harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-w2`。

## P2-W2 两批封账

登记 28a1b91，产品 ba23fc9。见 [first](../harness/m07/vf5-fd322063950467ad6687/first/verdict.json)、[confirm](../harness/m07/vf5-fd322063950467ad6687/confirm/verdict.json)、[独立逐样本复算](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-ba23fc9-proof/proof.log)。2 × 36 全样本合法，独立计数。首批四人 / 十二人就绪中位数 276.75 / 334.2 ms，帧 p95 9.5 / 9.4 ms 中四人对 c68541d 8.6 ms 为 +10.47%，输入 14.1 / 15.6 ms 过。唯一确认就绪 270 / 334.35 ms，帧 9.3 / 9.3 ms 过，输入 15.2 / 16.4 ms 中十二人对 1745653 14.0 ms 为 +17.14%。实际 OS reduce，候选 full 分支，两旧版 still。两批分别 FAIL。**ba23fc9 首批 1/1、确认 1/1，无第三批，长驻不得启动**。首次打开耗时下降，确认批十二人最慢六条输入均为关闭。未证明均由同一原因导致。应用与预检服务已回收。经营尚未启封。

**P2-W3 改前假设**　仅用独立诊断构建记录场景恢复时 tick、PIXI 绘制、同一裁剪重画、角标尺寸、家具特效及父组件更新，不生成正式序列。若证实静态几何和高层 UI 重建重复，先加失败断言，再取消无变化的工作。约束为保留每帧更新、原生事件、动效、交互时序、音效、裁剪与相机和默认分支，禁止限帧、延迟恢复或改变采样。风险为几何、画面、缩放、布局和锚点不同步。用独立包比对、单测、诊断和离线回归核对，内容和结算不可变。仅有实质修正的新产品才重新登记。

## P2-W3 舞台成本与复验

- [独立成本诊断原版](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-frame-cost-2/summary.json)在 W2 归档构建，非正式，活动帧四人 208、十二人 205，裁剪重画 208、205 次。各 20 次锚点发布，主组件均渲染 25 次。家具图形重画为 0，不改家具。首次探针把按钮失焦算成页面失焦，保留 w3-frame-cost-1，按 window 本身事件更正。各场景仅 4 个真实开关操作。未归因所有尾部抖动。
- [红测](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-red/red.log.stderr.log)含两个缺失接口和 7,698 次距离求值对最多 840 个候选。[首个实现](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-frame-cost-3/summary.json)按变化缓存裁剪，十二人标签均值由 0.214 到 0.080 ms，父界面 25 → 5 次。仍有每帧两层全幅模板测试。[脱离重复裁剪试验](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-frame-cost-4/summary.json)显示可去掉该开销。最终直接用画布原边界，增加 120 组合等价断言，保留所有有效镜头更新、布局、暂停、动画、声音和场景交互。D060。[最终诊断](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-frame-cost-5/summary.json)十二人 209 活动帧，重画裁剪 0 次，21 次锚点发布、主组件 5 次。平均 tick 0.453 → 0.322 ms，活动绘制 0.469 → 0.353 ms。单次插桩诊断不作 VF5。
- [2,048 组 16,782 个标签](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-integrated/labels.json)对比 W2 位置、顺序、输入不变。固定 1.75 的四人、十二人全景 / 缩放 / 拖动 / 竖屏 [逐项比较](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-pixel-audit/summary.json)。首版工具漏设诊断钩子，第二次首次逐帧不等，后续加入同版对照并保留全部失败。最终 [直接全图等值](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-canvas-4/parity.json) 6/8，命令 exit 1，两张缩放帧仅 (0,12) 一个边缘像素的 4 通道最大差 10。[同版对照](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-canvas-3/parity.json)同坐标也有该波动，所有新版整帧哈希在 W2 对应场景中出现过。八组非空像素数、镜头、标签、背景和气泡均一致，每帧 WebGL 绘制从 6 或 7 降到 2 或 3。保留直接比较失败，未签整体视觉冻结。
- [原清单报警](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-integrated/old.log.stderr.log)后逐资源核查 [A01 新增量](M6_BASELINE.md)。[生产离线](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-offline/verdict.json)全部 357 件及单块恢复通过。[声音](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-audio/run.log)真实首音鼠标键盘各 1，静音和减少动效各 0。[首轮全量](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-integrated/commands.log) 574 测试通过，训练和自然轨迹两个 JSON 与 E5 各自逐字节相同。先独立归档，再核对 VF5 资格和批次。

[W3 登记包](../harness/reviews/phase2-w3-3f9dd43-packet.md)绑定 3f9dd438aef11a2e8460ff457692a301e8172c32。全量导出、独立检查、构建清单和 A01–A03 比对通过。前台资格 6/6，注册目录 harness/m07/vf5-ed296d3d8df470052d52。先 `node harness/phase2/vf5-read.mjs harness/m07/vf5-ed296d3d8df470052d52` 查看占用，有 start 禁止重新启动该步。当前卡 VF5，首次未开始时仅 T0 执行 `node harness/phase2/vf5-batch.mjs first harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-build-w3 harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-w3`。

## P2-W3 正式 VF5 和长驻裁决

**PASS，限本机适用分支。** 产品 3f9dd438aef11a2e8460ff457692a301e8172c32，注册 dbac0ece9321ed4b7220c572a651f7e3a7de4e10。[只读重算](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-3f9dd43-proof/proof.log)全等，协议签名一致、6 场景 × 8 个负例均被拒、每次独立预检有效、页面和窗口已关闭。生产和探针哈希见 [W3 包](../harness/reviews/phase2-w3-3f9dd43-packet.md)。操作系统 reduce，游戏 full，当前实际 full，两旧版实际 still。不能推断系统 no-preference、真机触控、200% 字号、其他硬件、整体 Visual Freeze 或原生 DSH。

[首批原件](../harness/m07/vf5-ed296d3d8df470052d52/first/verdict.json) 36/36，6,480 计量帧与 432 次真实输入。单样本就绪最大 462.4 ms，最长观察帧 20.7 ms，无缺样、可见性变化、≥250 ms 帧。下表每列均按就绪中位数 / 合帧 p95 / 合输入 p95 列毫秒。12 个对比的最大回退为 +5.814%，≤10%。首批 1/1，唯一确认 0/1，首批通过无权启用。

|人数|1745653|c68541d|3f9dd43|
|---|---|---|---|
|4|316.70 / 8.6 / 14.3|268.40 / 8.6 / 14.8|252.85 / 8.8 / 14.4|
|12|419.55 / 8.7 / 15.3|404.80 / 8.6 / 15.1|323.70 / 9.1 / 14.6|

十二人各 1/1，≥600 秒，60 个十秒窗全部 2 次真实输入，分别 120 次。零 >50 ms 帧、长任务、可见性变化和异常。下列堆为 JS 观察值，含探针记录，非泄漏排除证明。

|长驻原件|秒 / 帧|首十窗 / 末十窗 p95|输入 p95 / 最长帧 ms|堆首 / 末 / 峰值 B|61 点回落|
|---|---|---|---|---|---|
|[3f9dd43](../harness/m07/vf5-ed296d3d8df470052d52/long-current/verdict.json)|605.0003 / 72,598|8.7 / 8.6|13.9 / 19.1|18,577,416 / 32,311,547 / 32,914,839|28|
|[c68541d](../harness/m07/vf5-ed296d3d8df470052d52/long-c68541d/verdict.json)|605.0004 / 72,597|8.5 / 8.6|13.5 / 16.8|16,245,490 / 26,427,344 / 30,732,932|45|

两端均无单调堆增长，末十窗 ≤ 首十窗 ×1.10。两轮 605 秒期间只等待进程，未并行构建、训练或复核。禁止追加性能批。下一项为 P2-V3，先复查登记与冻结驱动，单次运行前不得用正式样本作训练。

## P2-V3 M05-03 单次执行约束

按[用户授权](PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md)第二节、[M0.7](M0.7_PROTOCOL.md)和[M0.6 主门](M0.6_VALIDATION_PROTOCOL.md)。产品 3f9dd438aef11a2e8460ff457692a301e8172c32，经济 m0.6-1 / 0.16.4，策略 v4。完整 office-2 只签构建、程序和轨迹。所有阶段使用 [W3 归档](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/p2-3f9dd43-24ab/snapshot.json)和本地已构建目录逐输入比对。未改引擎或统计公式。

- [首轮种子核对](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-seed-audit-1/inventory.json)检查 Git 全部引用与 reflog 内 harness 可达数据、当前及已忽略测试输出。显式 seed、范围字段、数列、CSV 表头与 gzip。3,386 份历史、3,493 份工作区、47 份已忽略证据无命中。两批 5,000 局逐策略核验 1001–2000、3001–4000。1–100 仅训练。历史另见 4001–4020、5001–5200、8101–8120、8201–8400、9101–9300、9501–9505、9601–9700。范围仅本机可见证据，不声称外部未见。启动前分别重新检查，存档目录排除。
- [固定门槛](../harness/phase2/m07-guard.mjs)依据原协议。仅一次 7001–8000，每种子五策略 60 天。7001–7200 是主批子集，value 和 random 各复用一次，外加 7 个变体。小费在真实 always 分支 <50 处，接与拒同源 choose 结槽再各 28 槽或至破产。平局计入，净现金减未结预付、贷款和破产 20000。贷款和角色 P2 另列，不能反调。原始逐命令、分叉、首次危机、日结、出勤、哈希等仅写 `harness/m07/phase2-7001-8000`，每颗种子 gzip 一个文件。
- [演练](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-guards-1/guard.json) 21 个负例和 5 格式检测。仅用训练日志截断、乱序、重复、已消耗、缺字段及门槛异常。中断和失败都跳过已认领。独立[整数分复算](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-audit-training-1/audit.json)不导入游戏、策略或原报表，核对四个主门与四个专项及 P2。退出 0 仅指一致，业务看 passed。
- T0 唯一入口 `pnpm exec tsx harness/phase2/m07-vault.mjs` 后加动作。probe 无副作用。冻结后先核 seal.json 与 Git 固定包，open 单独写 0 消耗记录，再提交。仅当记录匹配且目标不存在，方能 launch。先排他创建目录和 attempt，再在每次第一条命令之前同步刷盘 claim，写入并解压校验才记 complete。任何输出失败都不可换目录或重启同一步。正常结束后只可读 `m07-report.mjs` 和 `m07-audit.mjs`。
- 进程中断须先停止同一写进程，保留原目录、日志、未完成文件，核实 journal 整行、连续前缀和每个完成件哈希。将实际故障 reason、journalSha256 和 preserveEveryClaim 为 true 的 recovery.json 写在本轮 m07-freeze/，连同中断原件本地提交。仅在输入未变且仍有未认领后缀时 T0 可执行一次 resume。跳过每个 claim，包括孤立和失败。末行不完整、无可核对前缀、二次故障或缺样一律不签，已认领不可替补。失效只另立新协议。未使用任何 M6 样本。

P2-V3 驱动固定 [47487e0b7bad504988712b861b4ea8103f86b586](../harness/reviews/phase2-v3-47487e0-packet.md)。2026-12-15 13:37:51 上海时间，T0 按约定生成 [seal](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-freeze/seal.json)，哈希 4e8705419142a448327614a9c9345452269040e60980e3e6cc72a75d968e960b。产品 3f9dd438aef11a2e8460ff457692a301e8172c32。冻结现场 3,456 份历史数据，0 命中，0 已用。下一步核对 open.json、正式目录和日志，在二者均不存在且清单已提交时仅 T0 执行 open，无读者启动权限。

### P2-V3 启封记录

2026-12-15 13:40:05 上海时间。T0 按[冻结提交 9ec92b51cecd138912bd145682094b3fb4a097aa](../harness/reviews/phase2-v3-47487e0-packet.md)执行 [open](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-open-1/run.log)。[启封原件](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-freeze/open.json) SHA-256 e7b9e94ef70e19c9e693cdc2c86a13b65f29b5f5a30a0ab7f32d56d258bef754。现场无正式目录、既往提交或种子冲突。登记时认领 0，已完成 0。只允许在该记录正式提交后、正式目录仍不存在时 T0 一次执行 launch。若目录存在，以 attempt、journal 和 records 为准，禁止重启、删改或在新目录补测。

## P2-V3 正式结论及 Phase 2 裁决

**2026-12-15 T0 PASS**　经营范围为 M05-03 原经济片，Web 范围见上文 P2-W3。同一产品 3f9dd438aef11a2e8460ff457692a301e8172c32。禁止复用 7001–8000，禁止重开性能批。office-2 的完整经济、其他平台及整体视觉冻结没有据此放行。

- 启封提交 a48d3b42397d7d7041631b1fa2a9ef8be82cc7c2。[起始身份](../harness/m07/phase2-7001-8000/run.json)、[执行记录](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-launch-1/run.log)、[逐种子账](../harness/m07/phase2-7001-8000/journal.jsonl)、[逐命令压缩原件](../harness/m07/phase2-7001-8000/records)均保留。13:42:02–13:46:05（上海），一次尝试，1,000 个唯一 claim，1,000 个唯一 complete，无续跑或补测。journal SHA-256 `f4225739ba2a47c8081e39d0dd48e8dbe33954b1ef13944a6f4975c3282f1526`。主批 5,000 局，子集另 1,400 个变体，2,287,035 条命令。选择分叉另 41,921 条。
- [报表](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/summary.json) SHA-256 `56d2123c85d8f5fadf3a38bb9407d256383f8fee57ba11b4381e7c32e08d9765`。[独立整数复算](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/audit.json)与四门四专项一致，均 true，[退出码](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/commands.log)均 0。报表首危机、各模式诊断、命令前缀和失败全集保留。复算仅解析原件，无引擎模拟。

|各 1,000 局|56 槽净偿付|持续偿付|60 天破产|小白违约 / 终结|出现危机|
|---|---:|---:|---:|---:|---:|
|value|782|779|23|147 / 4,343|221|
|greedy|136|117|669|11 / 660|890|
|random|241|227|504|20 / 647|779|
|no-clarify|588|571|124|2,909 / 10,816|434|
|clear-only|693|682|60|0 / 0（无样本）|320|

56 槽结算后、下一命令前，78.2% ≥75%，领先 64.6、54.1 个百分点，random 风险 50.4%。value 的 218,060 次实际参与中 bluewhale、qwen、llama、mistral 分别 33.79%、30.97%、21.34%、13.89%。小白 26.8953% > 2 × 3.3848%。例 7005 的 value 前 99 命令在 56 槽现金 44.1，未结预付 273.9、贷款 0，净值 −229.8，计失败。不能拿正现金替代。

|7001–7200 各 200 局配对|14 天净项目收入均值|56 槽现金均值|60 天破产|首次危机局数|
|---|---:|---:|---:|---:|
|不加班（原 value）|9187.56455|1534.31455|5|51|
|精力 ≥60 晚加班|9711.35665|2058.26515|6|34|
|每晚加班|7847.94840|122.41190|189|194|
|通宵|874.43615|−6852.40685|200|200|

收入 +5.7011% ≤10%，精力门控 3,696 次出勤无低于 60。每晚收入更低，通宵 100% > 2.5%。旧现金 +34.1488%，按原协议仅作诊断。487 次实际小费，377 次最低心情 <50。拒绝 / 接受 / 平局为 117 / 34 / 226，严格拒绝胜 31.0345%，旧容差 1 结果相同。分桶 0 为 4 / 4 / 77，1–24 为 50 / 15 / 122，25–49 为 63 / 15 / 27。7002 的 always 命令前缀 111、槽 46、44-1、心情 19，拒绝少 49.80，前缀 152、槽 65、56-3、心情 0 为平，不剔除。

**保留 P2**　T0 经济跟踪，后续独立规则与新协议前不调参。贷款组 120/200 破产，配对 random 为 113/200，救回 0，新增破产 7007、7040、7081、7118、7130、7146、7166。角色定位实派与有酬单人均 0，目标 100。两项均未通过，按原协议另列，不进入四门四专项。角色参与主门通过不意味着上述单人定位成立。

[收口全检](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-check/commands.log)通过 62 文件 574 测试及构建。[产品比对](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-check/equal.json) 1,427 个输入同一聚合，独立归档与当前 [manifest](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-check/manifest.json) 和 [A02/A03](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-check/traces.json) 原件与 W3 分别逐字节相同。[VF5 只读复核](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-check/vf5-proof.log)通过。M6 样本 0。早期外测按 D057 延期、非阻塞、未执行。下一卡 R00 先跑 A01，R01 独审与 G0 另判。

### P2 收口复证与 v1 边界

[固定包](../harness/reviews/phase2-close-572bb80-packet.md)绑定收口 572bb80db6e57b6904eaee4c59d71a627ad6adec。上段“逐字节”指在各自相同环境生成的 W3 与收口清单、轨迹。跨环境直接比文件哈希有差异，按 [对照表](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-proof-1/proof.json)分开认定。两套 Git 归档重建清单相同，工作区源码含 CRLF，部分发布前来源摘要不同。活动产品和每个发布件逐一比对。报表原件为 Windows 行尾，Git LF 归档 SHA-256 为 79eb1869bd2ee4c6ed1dbc5baa49394d2104e0ba1e65a267eb040529f5b8f468。[原件](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-raw/summary.json.gz)一并保留。回放和性能只读输出在归档使用 pnpm exec 时多 CR，归一化全文一致。原始 1,000 个 gzip、attempt、run、journal 均未变动。

**v1 诊断**　[原产品](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-snapshots/p2-2f86516-24ab-z.json)独立构建 59 文件 541 测试，[收口产品](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-snapshots/p2-572bb80-24ab.json) 62 文件 574 测试。仅作现有入口实测。[两份独立测试入口](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/bindings.json)从归档现有 Web content、公开 BrowserSaves、Core 和 Persistence 构建在内存，不写产物。可在已备两个归档的源库按 [命令](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/commands.log)用空输出目录复核。Chrome 临时 origin，无用户档。两版严格同版回放均和 Node 一致，另测步 7 的 pending format 及 choose，55 槽贷款、胜负、无 bids 的 baseSnapshot。[原版结果](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/0.16.0.json)、[新版结果](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/0.16.4.json)。交叉 8 次都 INCOMPATIBLE_SAVE。

[首次时序失败](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-1/failure.json)保留，异步轮询未等安装完成，读到 0。改成显式等实际激活和缓存数后，[复验](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/verdict.json)两标签先旧缓存 357，waiting 时并存，另一标签 ACTIVATE 后清旧。故意令一张非核心图 404，实得 356，离线失败，联网补取校哈希后再离线成功。旧版手动档跨引擎拒绝、过期 revision 写返回 SAVE_CONFLICT，auto、backup-1、boundary-head、manual-1 升级前后和失败后哈希不变。由仍驻留的原测试入口读取原档成功。未证明已清掉的旧引擎能被真实应用离线找回，更未实现 M6 迁移。缓存测试与完整 UI 离线试验分列。两轮[退出记录](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/cleanup.json)均已关闭自建资源。
