# 《Out of Tokens》M8 本地 Web 发行复核

**Engine 0.21.0 · Content m8-living-world**　[玩家入口](../../docs/M7_0210_RELEASE.md) · [ZIP](../../../artifacts/0.21.0/Out-of-Tokens-0.21.0-web.zip) · [校验清单](../../../artifacts/0.21.0/SHA256SUMS.txt) · [验收汇总](../m7/0210/delivery/summary.json) · [平衡明细](../m7/0210/delivery/balance-metrics.md) · [诊断与复测](../m7/0210/delivery/retests.json)

在 `release/0.21.0-m8` 完成本地封版。产品及工具固定在 `fc6ca3d7e9ef30d26599abc26b1240c991b5dd81`，证据在独立后续提交。ZIP 为 57,205,121 字节，SHA-256 为 `4b61fc2f16dce27da782ba883b631763a2a044c14674a67fde00106411968c0a`。交付物仅含本地 Web 站点、启动器、说明、清单、示例及来源资料。需要本机 Node.js 24 或更高版本。未上传、推送或部署。

## 合流与版本身份

从 `release/0.20.1-ui5-closure` 的 `d4ef5b4bb975f0aa5fa7fb25a077290f423175c9` 新建发布分支。按表中顺序保留四个合并提交。将每个合并相对第一父提交的文件模式、路径、对象与该分支相对起点的差异逐项核对，四组完全相同。总计 1,205 条独立路径，交集为空，未发生冲突。[逐树核验与轨迹差异](../m7/0210/delivery/integration.json)

| 顺序 | 分支 | 隔离提交 | 合并 | 文件 |
| ---: | --- | --- | --- | ---: |
| 1 | `codex/core-0.21.0-m8` | `ad6f9bd205687e13a9b75a0186a57e55c4f92259` | `753d3e4e` | 223 |
| 2 | `opus/m8-sisters-soul-pack` | `6a161c13069b323242b5723342f10fc0c5a10019` | `28612c75` | 2 |
| 3 | `art/m8-batches-26-30` | `e0204cd19dbaf1a89f57944a2535b367fa152ec2` | `3cc99267` | 944 |
| 4 | `carbon/m8-mesh-qol-web` | `073c68a6cae5dd135cd1cd46ebe1c46d72e4a698` | `f85708db` | 36 |

| 项目 | 固定值 |
| --- | --- |
| 内容指纹 | `416258ac64522ea82053a6a2d4c4d247fba96bcc6676bdce8acca0f9389558ad` |
| 规则指纹 | `481cbce9bedd24801bfd8ac5db6d0691eed7ef0013d1158189ba0bd87562688c` |
| 站点清单摘要 | `4133c056571a1e9dfec67b364a0399273e4e87d840a2aea1e1da0fcc9dcd6163` |
| 缓存 | `oot-alpha-3c0ae5e2ca67` |
| `packages` 目录树 | `76a86f225c85d7b79701a8526abc4b2531cb6b29` |
| 逐步回放摘要 | `2dbcabce284ffbdd924ac6cffa5cc6e15f03ee1de0c0bc8595e41f3067278c1c` |

[合流前内核报告](core-0210-balance-packet.md)保留当时结论。原始配套证据保存在 `ad6f9bd2:harness/m7/0210/`。本分支的[向量](../m7/0210/vectors-0.21.0.json)、算力城场景、迁移目标、轨迹与经营结果均按内置姐妹包重算。与该基线的 1,114 条轨迹比较，1,113 条的指令和逐步摘要不变。种子 723101 的 `m8-shop-win-warm` 在第 1,280 条指令触发「清单与键帽」`qwen-qwen_coder`，由 1,450 步变成 1,451 步。扩展组小店对现金路线的胜场由 98 增至 100，复测保持 84。两批策略实验各有 2,880 局，逐局起点和策略均与内核分支匹配。扩展组 1,052 局改变了指令，591 局改变了现金增量，有 2 个起点由小店负转为胜。复测组 1,082 局改变了指令，645 局改变了现金增量，有 2 个起点由负转胜、2 个由胜转负。升章和破产结果均未变化。六个起点的金额详见[前后比较](../m7/0210/delivery/balance-metrics.md#同一毕业起点在合流前后的变化)。

[姐妹包校验](../m7/0210/sisters-compatibility.json)确认加载来源为仓内文件，`external=false`。14 位伙伴新增 42 段故事、14 组独立短句、14 组双人互动与 16 条对话。原文件的第二级好感写作 42，现行加载规则归一到 40，运行时四级门槛是 20、40、65、85。三端均验证。与虚拟排除该包的相同 Web 构建比较，30 份脚本总量增加 114,392 B。[专项实玩](../m7/0210/sisters-play.json)按当前指令验证 1,138 个终态、81 个继承结果及 33 条实玩分支，共 1,817 步，覆盖 56 段故事、16 条对话与 14 个搭档，28/33 次交付。其中 5 条分支未交付。

## 启动与 M8 入口

先在旧版导出。三版 0.20.0、0.20.1、0.21.0 共用默认地址 `http://127.0.0.1:4200/`。同一个浏览器配置和地址共享存档空间。需要隔离时在新版目录运行 `node start.mjs --port 4201`。从空手动槽继承旧档，在「文件备份」里载入新版示例。后者会更新自动档。完整操作见[玩家说明](../../docs/M7_0210_RELEASE.md)。

| 操作 | 看到什么 |
| --- | --- |
| 伙伴档案 → 故事回忆、衣橱配饰 | 伙伴专属故事，9 人学院装快捷切换和抽屉试衣，16 款通用配饰 |
| 开启动效，查看 DeepSeek、星结 GPT、Gemini Neon、Claude Opus 标准形态 | WebGL 分层动态立绘。减弱动态、特殊服装或设备能力受限时使用静态表现 |
| 顶栏唱片图标或更多菜单 → 黑胶点唱机 | 自动选择和四首曲目。已保存的播放偏好在重新打开后等待用户操作 |
| 第 4 章工作室 → 布置机房与工位 | 11 类家具的三种时代主题。实机探针另用公开命令补齐示例开局缺少的成员与沙发 |
| 值班和工位 → 生成排班草稿、拖动伙伴 | 三种预设和相邻收益预览。拖动悬停不写档，落位至多增加一条指令 |
| 第 2–4 章的项目与委托 | 老街名录、微电网、开放模型评测公社各两条路线，另有排雷和性能抢救各六张轮换单 |
| 同门助教在休息室，学员白天实际开工 | 首次有效指导经验 +1，助教与学员每天各限一次 |
| 整周不排深夜，保持前线平均心情 ≥85、精力 ≥92 | 准时非城市交付一次，另有准时城市交付或茶歇。符合条件的完整周按准时合同收入返 30%，上限 4,200 元 |

## 引擎、继承与示例

| 验收 | 结果 |
| --- | --- |
| [完整工程](../m7/0210/delivery/pnpm-check.txt) | 类型、种子、静态检查、129 个文件 1,195 项测试、Web 与 DSH 构建通过 |
| [候选](../m7/0210/trace-tuned-candidate.json)、[参考](../m7/0210/trace-tuned-reference.json)、[公开分派](../m7/0210/trace-tuned-public.json) | Node 24.16.0、Chromium 151.0.7922.34、WebKit 26.5 各实现分别 1,114 条、105,250 步。1,024 个随机种子、4 次预期拒绝，[逐步状态差异 0](../m7/0210/delivery/traces.txt) |
| [边界](../m7/0210/boundaries.json)与[生涯](../m7/0210/flagship-careers.json) | 24 条边界分支 21,780 步，23 个事故。8 条跨三章生涯 6,851 步。已签保底合同跨章继续履行 |
| [读回](../m7/0210/resumes.json)与[长局](../m7/0210/long-final.json) | 32 条续玩分支，40 个生涯和 48 个边界读回点。20 季 5,350 条指令、2,464 时段、739 张收据 |
| [继承](../m7/0210/inheritance.json)与[整周续玩](../m7/0210/legacy-week.json) | 三端各 81/81。空槽导入、自动档未变、占用拒绝均全过。每档再走 28 时段，共 6,681 条指令、2,268 时段，最大 7,115,718 B |
| [跨周结算](../m7/0210/legacy-week.json) | 711 个回款阶段、11 次违约、28 个不完整周、0 笔推荐金。覆盖 2 次结局续玩、3 次选路线和 8 次选战队 |
| [正式包示例](../m7/0210/delivery/release-examples.json) | 15 个合成档，13 个本版开局、2 个迁移。独立回放 3,989 步，8 个委托选项报价与实收一致，6 场战术结算，状态与事件差异均为 0 |
| [会话级示例](../m7/0210/delivery/replay-examples.txt) | `replay-example.mjs all` 另验 174 个会话分支、读回和收据一致性 |
| [周一投标](../m7/0210/delivery/week-bid.json) | 第 140 时段提交，第 145 时段截止。投标后另存读回一致 |

源档分布依次为 `0.16.0 × 5`、`0.16.4 × 5`、`0.17.1 × 2`、`0.17.5 × 2`、`0.18.0 × 5`、`0.18.5 × 2`、`0.19.0 × 22`、`0.19.1 × 22`、`0.20.0 × 4`、`0.20.1 × 12`。使用各版冻结的源引擎核对输入，迁移后的四项版本字段与完整向量逐档比对。0.16 两版保留原完整状态，结算旧债、预付与电费后按基础战役重新发单，旧在途工作不原样接续。浏览器继承准备最慢一次为 WebKit 的 `0.19.1/champions-26`，12,980 ms，超时预算 60,000 ms。该计时只覆盖准备阶段。

## 资源、首屏与离线

| 口径 | 文件 | 字节 | 门槛或解释 |
| --- | ---: | ---: | --- |
| CORE | 162 | 6,196,815 | 上限 6,200,000，余 3,185 |
| 单次最大预热 | 按存档选取 | 4,433,633 | 上限 4,500,000，余 66,367 |
| 全部 WARM_DEFERRED | 245 | 11,758,403 | 所有可预热文件的并集 |
| ON_DEMAND_PACKS | 1,426 | 45,784,396 | 其中 UI5 共 1,063 份、28,117,061 B |
| 完整离线 | 1,833 | 63,739,614 | CORE、预热池、按需之和，另有 `offline-assets.json` 和 `sw.js` |
| 单独安装 worker | 仅取核心及启动元数据 | 6,336,225 | 新配置、空缓存 |
| 独立冷启动 | 178 个文件、252 次请求 | 12,494,091 | 安装与页面请求可重叠，两端各 3 轮 |
| 换档与恢复连接 | 36 | 1,787,409 | 第 2 章样本，两端各 3 轮重连后无缺项 |

CORE 是静态核心清单字节。首屏按本机服务实际返回的响应体累加。计入重复下载，未加协议头，未测浏览器落盘开销。UI402 的进场路径和时点不同，首屏数据另列。冷缓存离线只保证核心与安全回退。需要完整离线时在设置或存档页下载全部资源。完整下载不会自动跟随浏览器配置、端口或版本迁移。

[美术复核](../m7/0210/delivery/art-verify.txt)读取 `ac9dac16` 锚点，原 10 个测试全部通过。第 21、24、25 批与 `00865f8f` 保持一致。第 21–30 批 1,061 条运行记录含 1,000 张 WebP、57 份骨骼 JSON、4 首 Opus。另有两份目录 JSON，合计 1,063 个文件。源文件、Web、DSH 及正式包均核对字节。1,061 条解析零死链，全部 1,063 个 UI5 文件只在按需层，可见纯黑像素为 0。四套网格 308 个姿势、12,187,791 个覆盖像素，露底、三角翻折、静止缺像素均为 0。

[第 31 批映射](../../art/art-batch-31/neon-remaster-map.json)共 65 张换色图，含 50 张 UI5 和 15 张第 17 批 M7 图。65 张透明通道逐张一致。七批 M7 共 395 个文件，379 个原样匹配，15 张与 1 份第 17 批目录分别验证锚点旧值和成品新值。每条核对 SHA-256 和字节数。第 0190 资产索引只允许映射中的 15 张替换，历史预产仓未改。8 个预热文件从 426,486 B 降到 423,674 B。随包 `notices/m7-art.json` 的 `remaster` 保留映射及许可信息。

## 平衡读数与反例

[完整表格](../m7/0210/delivery/balance-metrics.md)按原始记录再生成，列出 25 份实验摘要和压缩记录的链接，包括全部 36 对策略、按起源与种子分层、26 位伙伴、37 张事件卡、12 张交接委托与 15 个战术。24 个实验均先生成再[独立重演](../m7/0210/delivery/balance-replay.txt)，另验 3 份历史对照。历史版本和本版各用当时规则。以下只解释本次合流数据。

| 经营样本 | 起点 × 策略 | 小店胜 / 负 / 平（相对现金） | 小店独占第一 | 严格互胜 | 小店与九策略平均现金增量的差额 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 固定 | 20 × 9 | 3 / 17 / 0 | 0 | 27/36 | −17,091.19 元 |
| 扩展 | 320 × 9 | 100 / 220 / 0 | 8 | 36/36 | −14,662.34 元 |
| 复测 | 320 × 9 | 84 / 236 / 0 | 13 | 36/36 | −15,640.21 元 |

两批新样本都超过 45 胜的门槛。小店在扩展与复测组的平均现金增量分别为 62,133.14 元与 60,360.08 元，均居九策末位。0.20.1 扩展组为 14 胜、落后均值 21,020.01 元。此处可支配现金扣除本金和在途预付，未预扣未来账单。

[推荐金对照](../m7/0210/referral-control.json)从同一毕业起点改为 0% 重新运行，扩展组降到 13 胜，复测降到 19 胜。恢复 30% 后分别新增 87、65 次相对胜出，两组未失去已有胜场。全部策略的 2,880 对分支里，分别有 168、167 对改变指令。净额变化分别为增 2,317 / 减 6 / 平 557 和增 2,303 / 减 4 / 平 573。[14 对实例](../m7/0210/referral-examples.json)收录全部 10 个变差个案。最差变化 −25,357.94 元，复测组小店也有一次 −1,609.07 元。现金变化让后续行动发生变化，实际增益可能低于直接入账。

| 同行样本（每窗 112 时段） | 窗数 | 平均曝光 | 零曝光 | 违约 / 已结 | 第 2 章违约 | 无人投标 | 曝光均数超界分组 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 三策略 | 576 | 2.0747 | 69，11.98% | 560/2,661，21.04% | 187/857，21.82% | 5 | 4/18 |
| 九策略 | 1,728 | 2.1597 | 195，11.28% | 951/7,171，13.26% | 267/2,291，11.65% | 17 | 14/54 |

三策略是九策略的子集。两组总体均达到平均曝光 1.8–3、零曝光 ≤15%、违约 ≤22% 的门槛。第 2 章平均曝光都只有 1.7031，零曝光分别 33/192 和 101/576。单看现金策略，同行违约 439/1,411（31.11%）。九策略 3,732 个接力机会中使用 1,610，已结 1,582，履约 1,550、失败 32，还有 28 个待结。

- **借款**　首组 3,072 局中 400 局可借，救回 5、受损 0。追加压力组 4,096 局中 1,305 局可借，救回 28、受损 4，净值降低 793。跟到 240 时段，不借破产 43，持有破产 21，尝试还款破产 19。持有救回 27 局，也有 5 局因借款而破产，1,257 对都存活的分支里仍有 763 局净值降低。
- **换人和班次**　600 个任务与部署组合，6,540 次尝试，80,760 个有方向比较。26/26 人都有同板同部署且双方交付的净胜和净负见证。白天组和本地组的 Llama 单人回款为 1,679/14,490 和 1,810/15,295。简报双方全额回款时赢 82/456，翻译为 0/660。两位推理审查员各在 6/6 张高要求排雷单上减少深扫。52 对审查中仍有项目净额下降，高于质量预估上限的 12 例均有后续事件选择。
- **范围与事件**　7,952 对派工的三选一比较中，原范围、缩单、分期独胜 1,342、653、4,323 次。要求只换人且三种范围全部交付，训练 0/493、验证 1/501 能让三种选项各有独胜。3,494 对事件中第二项更贵或更伤心情的 1,144 对，净额升 292、降 549、平 303。1,193 次限流选择中付费更快 445 次，救回 78 次，净额仅赢 244 次。1,158 组样机里 270 组结果翻转，体验、技术、在地唯一胜各 11、142、35。
- **项目和擂台**　三项旗舰项目六条路线共 18 步均可完成。12 张交接单分别实交两次。轮换组 2,880 个经营结果有 23 个未进入后续比较。独立五杯 648 组、1,944 个结果，另有 4 组不可达。15 招都能获得组内唯一最优，也都有落后样本。四车 `dash` 仅 2 次独胜，首领 `ward` 虽有 54 次组内最优，实战却是 123 平、0 胜。经营后续的两批首领样本全由 `combo` 独胜。不同样本与计分口径不可混用。

## 单线程千局

[性能记录](../m7/0210/performance.json)使用本机 Node 24.16.0，Intel Core Ultra 9 285H。固定种子 721001–722000、现金路线、自然开局，每局 60 天，单计算线程。每轮均为全新进程。独立计时含启动和退出，程序内墙钟含结果摘要。每轮 832,684 条命令、240,000 时段、29 次危机、0 破产。与带完整观测的 [1,000 条逐局结果](../m7/0210/workload-parity.json.gz)逐一对齐，另验 18 组策略与场景。终态序列摘要为 `ddf9b937b82fa3cd042dc9520816305822fe95a8a447094d0a39f9cacbcfb2cd`。

| 场景 | 程序墙钟（秒） | 独立进程总时长（秒） |
| --- | --- | --- |
| 并发诊断 | 52.961 | 未另计 |
| 清空本次其他重任务后单次诊断 | 24.217 | 未另计 |
| [默认调度](../m7/0210/timing-default.json) | 24.293 / 23.464 / 24.206 | 24.880 / 24.020 / 24.735 |
| [指定调度](../m7/0210/timing-pinned.json) | 23.613 / 23.364 / 23.383 | 24.139 / 23.872 / 23.894 |

沿用内核的正式计时协议，指定调度仅对计时进程设置处理器掩码 15363 和 `AboveNormal`。三个完整千局回合的内部和外部计时均须 ≤30.000 秒。本次默认和指定调度六轮均通过，含进程启动与退出最慢 24.880 秒。另一次重负载并发诊断为 52.961 秒，超过阈值。该结果与单独计时并列留存，未用平均值抵消。 [测量脚本](../../scripts/m7/measure-throughput.ps1)不改变游戏逻辑。计时受主机和其他进程影响，无法据此保证任意机器上的速度。

## 双浏览器和交付物

实机指本机已安装的 Chrome 和 Edge 通道。使用 Playwright 无头模式、隔离配置、回环连接、模拟触控与 SwiftShader，未使用玩家存档。设备像素比和视口由套件控制。真人试玩人数为 0，未测移动真机、物理 GPU 性能或扬声器音质。

| 项目 | Chrome 159.0.8154.113 | Edge 159.0.4402.78 |
| --- | ---: | ---: |
| [UI5 标准](../m7/0210/ui5-chrome.json)与[对端记录](../m7/0210/ui5-msedge.json) | 11/11 | 11/11 |
| [九视口矩阵](../m7/0210/ui5-chrome-matrix.json)与[对端记录](../m7/0210/ui5-msedge-matrix.json) | 99/99 | 99/99 |
| [UI402](../m7/0210/ui402-chrome.json)与[对端记录](../m7/0210/ui402-msedge.json) | 34/34，离线重载 2 次 | 34/34，离线重载 2 次 |
| UI402 首屏 | 11,310,341 B | 11,125,259 B |
| 冷装、重连、换档、补全、断网重开 | 3/3 | 3/3 |
| 正式包 [M8 实测](../m7/0210/delivery/m8-chrome.json)与[对端记录](../m7/0210/delivery/m8-msedge.json) | 4 网格、4 首音轨、4 件家具、9 人双入口 | 4 网格、4 首音轨、4 件家具、9 人双入口 |
| [正式包双槽](../m7/0210/delivery/import-summary-chrome.json)与[对端记录](../m7/0210/delivery/import-summary-msedge.json) | 81 份、162 次、载入 16、续玩 12 | 81 份、162 次、载入 16、续玩 12 |
| 另一套入口与布局 | 16 份，含 4 份冠军档 | 16 份，含 4 份冠军档 |
| [正式包实玩](../m7/0210/delivery/package-smoke-chrome.json)与[对端记录](../m7/0210/delivery/package-smoke-msedge.json) | 19/19，离线 1,833 项 | 19/19，离线 1,833 项 |
| 触控海报 | 6/6 | 6/6 |
| [中英文战报](../m7/0210/delivery/panels-matrix-chrome.json)与[对端记录](../m7/0210/delivery/panels-matrix-msedge.json) | 24/24，矩阵 156/156 | 24/24，矩阵 156/156 |
| 验收浏览器 HTTP 404 / 控制台错误 / 页面错误 / CSP 违规 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |

[画面抽查](../m7/0210/delivery/screens/README.md)与机器读数配套。四套看板均显示 `data-stage-driver="spine-webgl"`，原静态画面淡出，`canvas.ui5-stage-mesh-canvas` 的 768×1024 绘制缓冲有可见像素且两帧摘要不同。四首本地曲目各取到 HTTP 200 和 `audio/ogg; codecs=opus`，Web Audio 实际启动 48 kHz 双声道循环。第 4 章白板、机柜、沙发、咖啡台的 `ui5-agi` 纹理出现在工坊画布的图层和实际请求中。

九位学院伙伴分别实际点击快捷按钮和抽屉，核对立绘、头像、骨骼、五种动作与自动档。VG-27、VG-29 还以真实目录逐人核对立绘、工坊小人、编队立牌、擂台团子和海报的资源解析。五位沿用旧立绘，另四位用 UI5 目录，全部使用 UI5 学院小人。离线缺失不改档。构建探针延迟 worker 安装到首次目录载入之后，正式包用正常安装顺序，两次都验证断网刷新和首次输入后恢复音乐。另用 Git 旧目录及 15 张旧色图预填缓存，安装新版后 16 项在线、断网均匹配新摘要，旧手动档保持原字节。此项只构造旧缓存，不需要启动历史站点。

构建版与成品都实际跑双槽和战报。长档分别含 12,216 或 12,219 条指令，等待 IndexedDB 的 `auto` 与载入手动槽完全相同，再连续推进两步，核对 26 人、1,664 张收据与五杯奖杯。全量导入时 4 份冠军档都使用移动终端。额外的 `--probe` 中只有 0.19.0 冠军档走桌面顶栏。因此再对每份冠军档分别做桌面和移动端的[逐档复核](../m7/0210/delivery/check-honors.mjs)。在临时配置中写入已核对的转换字节，按相同步骤续玩，从顶栏或终端进入工作室。两端分别检查四份档的五杯摆件、「手账 → 履历 → 荣誉柜」五座已获奖杯和最近 12 条回放的顺序。打开荣誉柜前后的自动存档逐字节一致。详见 [Chrome](../m7/0210/delivery/honors-chrome.json) 和 [Edge](../m7/0210/delivery/honors-msedge.json) 记录。

实玩覆盖 15 份示例、8 条委托分支共 76 条命令和 6 次战术结算。战报矩阵涵盖 13 种尺寸、6 份中场、2 种语言，每项检查开场、过场与结算。每端 624 个标签和 312 个文字区域，最小边距分别为 2.26 px 和 1 px。导出 1,200×675 海报时进度保持不变。

`package-smoke.mjs` 单独用 Node 的 HEAD 请求检查非 Web 文件的访问控制。对于根清单、启动脚本和内置示例源文件，启动器按预期各返回一次 404，`sw.js` 返回 200。这些是独立的启动器负例。实际浏览器页面的请求中没有 404。

## 封版、保护范围与复核

1. 在产品提交后用 `package.mjs --lock` 固定[发行目标](../m7/0210/release-target.json)。清单绑定源码、工具、浏览器记录、示例和站点。预检包单独运行 [6 项负例](../m7/0210/delivery/preview-negatives.txt)，逐项还原并全量复验。正式目录未作负例修改。
2. A 和 B 各自重建、打包与验证。[两份产物零差异](../m7/0210/delivery/byte-compare.json)后，才新建 `../artifacts/0.21.0/`。[三目录比较](../m7/0210/delivery/byte-compare-final.json)每份 2,015 个文件共 123,192,620 字节，内容完全相同。[Node](../m7/0210/delivery/release-verify.json)与 [.NET](../m7/0210/delivery/zip-dotnet.json)分别核对 2,013 个 ZIP 条目和 65,987,404 个展开字节，缺失和内容差异均为 0。
3. 展开目录 `start.mjs --check`、`start.cmd --check` 均通过，含 1,835 个 Web 文件和十代迁移目录。两个启动器各在[默认 4200 端口](../m7/0210/delivery/live-default.json)独立启动并退出，首页、离线清单、worker、UI5 目录、四首音乐都与清单一致。另测 `.ogg` 返回 `audio/ogg`。
4. [保护基线](../m7/0210/delivery/protected.json.gz)记录每个文件的路径、字节、纳秒修改时间及 SHA-256。[复核汇总](../m7/0210/delivery/protected.json)涵盖 `0.17.0 / 0.17.1 / 0.19.0 / 0.19.1 / 0.20.0 / 0.20.1` 分别 1,066 / 534 / 947 / 949 / 1,603 / 1,604 个文件，合计 6,703 个，另含 3 份保持未跟踪的文档、18,693 个 0201 证据文件。`../out-of-tokens-m7-art` 保持 `ac9dac1646cb95b0019ab513b2d325993111ca58` 干净。
5. 最初 Corepack 的自动查找被沙盒 DNS 拒绝。后续只使用本机既有工具链、缓存和获准的回环测试。原始失败、等待条件和修订动机见[诊断与复测](../m7/0210/delivery/retests.json)。未执行 Git 远端操作。

## 本地复核顺序

在主仓根目录使用 PowerShell 7、Node 24、项目固定版本的 pnpm 及本机 Playwright 浏览器。使用本机已有的包管理器缓存，避免自动查找。以下命令重建本地输出并核对已提交的归档，不会重写本次正式发行包。请将 `PLAYWRIGHT_BROWSERS_PATH` 指向已安装的 Chromium 151 和 WebKit 26.5 所在目录。`verify.mjs` 会扫描封版机器上的历史目录和三份未跟踪文档，独立解压的用户只需看玩家说明中的启动器自检。

```powershell
$env:COREPACK_ENABLE_NETWORK = '0'
$env:npm_config_offline = 'true'
$env:GIT_OPTIONAL_LOCKS = '0'
$h = 'harness/m7/0210'
$d = "$h/delivery"
$release = '../artifacts/0.21.0'
pnpm check
git diff --check
node scripts/m7/vectors.mjs
node scripts/m7/verify-sisters.mjs
node scripts/m7/verify-sisters-budget.mjs
node scripts/m7/verify-art-suite.mjs
node scripts/ui5/art-verify.mjs --dist --check
node scripts/m7/verify-inheritance.mjs
node scripts/m7/verify-legacy-week.mjs --archived
node scripts/m7/verify-release-examples.mjs $release
node scripts/m7/replay-example.mjs all
node scripts/m7/verify-balance.mjs --archived
node scripts/m7/verify-referrals.mjs
node harness/m7/0210/delivery/metrics.mjs
node scripts/m7/verify-economy.mjs
node scripts/m7/verify-built-imports.mjs
node scripts/m7/verify-built-panels.mjs
node scripts/m7/verify-closure.mjs
node scripts/m7/verify-package.mjs $release
& "$d/zip-dotnet.ps1" -Directory $release
node "$d/verify.mjs" $release
```

若需重新执行耗时实验，`node scripts/m7/verify-balance.mjs` 不带 `--archived`，三套轨迹回放依次用 `node scripts/m7/verify-traces.mjs`、附加 `--control`、附加 `--public`。整周重跑去掉 `--archived`。另外用 `node scripts/m7/verify-boundaries.mjs --browsers`、`node scripts/m7/verify-careers.mjs`、`node scripts/m7/verify-resumes.mjs` 复核三端分支。实测千局时先等其他模拟与构建退出，再依次以 `-Series default`、`-Series pinned` 运行 `./scripts/m7/measure-throughput.ps1`，省略 `-WriteArchive` 可把新计时保留在临时目录。

下列实机命令每端使用专属输出目录。构建的 M8 探针主动延迟首次安装，发行目录用正常时序。`--skip-bridge` 保留首屏、断网、重连、预热和完整离线步骤，避开会启动历史预览站点的旧窗口实验。缓存升级由 `check-upgrade.mjs` 在一次性配置中另测。

```powershell
foreach ($channel in 'chrome','msedge') {
    $env:M7_CHANNEL = $channel
    $env:M7_OUT = "$h/.scratch/check-$channel"
    $env:M7_CAPTURE = 'fail|m8-'
    node scripts/ui5/verify-ui5-browser.mjs
    node scripts/ui5/verify-ui5-browser.mjs --matrix
    node scripts/ui4/verify-ui402-browser.mjs
    node scripts/m7/x04.mjs --skip-bridge
    $env:M8_SLOW_SW = '1'
    node scripts/ui5/verify-m8-browser.mjs
    node "$d/check-upgrade.mjs"
    $env:M8_SLOW_SW = '0'
    node scripts/m7/import-ui.mjs --all --dist
    node scripts/m7/panel-bounds.mjs --dist
    node scripts/m7/panel-bounds.mjs --dist --matrix
    $env:M7_OUT = "$h/.scratch/check-release-$channel"
    node scripts/ui5/verify-m8-browser.mjs $release
    node "$d/check-upgrade.mjs" $release
    node scripts/m7/import-ui.mjs --all $release
    node scripts/m7/package-smoke.mjs $release
    node scripts/m7/panel-bounds.mjs $release
    node scripts/m7/panel-bounds.mjs $release --matrix
    node "$d/check-actions.mjs" $release
    node "$d/check-honors.mjs" $release
    $env:M7_OUT = "$h/.scratch/check-routes-$channel"
    node scripts/m7/import-ui.mjs --probe $release
}
```

重新制作对照包时保留已提交的目标和浏览器记录，切勿重新写锁。指定新的空闲路径，两次从源构建。原正式目录只作比较输入。发行时 `node scripts/m7/package.mjs --lock` 只在产品提交之后、创建任何发行包之前运行过一次。

```powershell
$a = "$h/.scratch/recheck-A"
$b = "$h/.scratch/recheck-B"
pnpm exec tsc -b --force
pnpm build
node scripts/m7/package.mjs $a release
node scripts/m7/verify-package.mjs $a
pnpm exec tsc -b --force
pnpm build
node scripts/m7/package.mjs $b release
node scripts/m7/verify-package.mjs $b
node scripts/m7/compare-packages.mjs $a $b $release
```
