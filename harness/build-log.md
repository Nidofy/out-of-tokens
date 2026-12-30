2026-12-26 **[R16 修订固定实现 5692ff4](reviews/m6-r16-5692ff4-packet.md)**　在 `5692ff4` 独立分离工作树离线安装构建并复跑 [verify.mjs](m6/R16/7b2199c/followup-01/verify.mjs) 通过（`w/crlf=0`、`w/mixed=0`、`M0.7_PROTOCOL.md=3,925 B`、`coreAssets=6,194,194 B`、新增美术 `+0 B`），归档后置固定审查包；G1 仍待 `5692ff4` 独立复核与真人 P01 试玩。

2026-12-26 **R16 独立审查修订与分段按钮实装本地通过**　归档 [7b2199c T4 报告](reviews/m6-r16-7b2199c-t4.md)，闭环 `R16-T4-01`~`05`（归一化 114 份 `w/mixed` 跟踪文件为纯 LF、受控 `SafeImg`/`CrewPortrait` 延后表情 404 回退核心头像、S5 纯云端自动部署与双人单槽 0 产出预警、S6/S7 `happy` 表情/实际履约伙伴/`50 WP` 页头/单次落印、`390×844` 单行顶栏），并实装 S5 方案定位与报价分段按钮、同步升级 `surface.mjs` 选择器与文档口径；79 文件 768 项全检、两组严格 `tsc`、R16/R15 对抗探针、108 格布局、10 张新实拍与 LF `verify.mjs` 全绿，`coreAssets = 6,194,194 B`、新增美术 0 B。 [修订证据](m6/R16/7b2199c/followup-01/summary.md)。

2026-12-25 **R16 零字节美术收口与 P01 工程对照本地通过**　基于 `36069f2` 接入既有客户圆章、同行徽章、36 情绪差分与搭档头像、`stamp-seal-crest.webp` 火漆印章及单次盖章音效，收敛紧凑顶栏（`periodText`+资源条+矢量图标）与深色地图/12px 路牌；P01 工程对照覆盖两单初始四人/专长路径、单决策翻转、Kimi/双人贡献（含 `qwen+mistral` 空挂记录）及 9 条 CLI 重放；79 文件 768 项全检、108 格布局、16 张实拍与 LF `verify.mjs` 全绿，新增美术 0 B，真人 P01 与 T4 独审待补。[R16 证据](m6/R16/36069f2/integration-01/summary.md)。

2026-12-25 **R15 审查 HOLD 修订本地通过**　针对 `2c0fc67` 独立审查 `R15-T4-01`~`06` 完成修复（含 P1 `shouldReleaseHeldAuto` 保护、迟交隐藏表扬信、双语错误码与纯云端默认模式、`held` 态禁用轮换槽直接载入与显式错误显示、771 份 CRLF 归一化 LF、P3 文案与角标收口）。79 文件 767 项全检、两组严格 `tsc`、4 组对抗浏览器探针、10 项既有 R15 回归及 LF `verify.mjs` 全绿，零领域规则与美术改动。[修订证据](m6/R15/2683cf9/followup-01/summary.md)。

2026-12-25 **[R11 固定实现 d16a244](reviews/m6-r11-d16a244-packet.md)**　[提交后全检与复核](m6/R11/d16a244/record-01/summary.md)再次通过 643 项，清单和轨迹相同。已记录 47c444d 修订、b95eed3 纯提取与 d16a244 共用执行。

2026-12-25 **R11 第二阶段**　[纯提取 b95eed3](reviews/m6-r11-b95eed3-packet.md) 后接入占用与样机。[R11 证据](m6/R11/b95eed3/owners-03/summary.md)记录最小容量流水、首次失败、38 项定向与 70 文件 643 项全检。核心 5,966,747 B，75 组原执行与 1,033 个状态相同。未开城市。

2026-12-25 **R11 纯提取**　从 [47c444d](reviews/m6-r10-47c444d-packet.md) 出发，75 组对照、1,033 步旧轨迹与全量 605 项通过。[纯提取对照](m6/R11/47c444d/extract-01/summary.md)。

2026-12-25 **D067**　bf19ad3 原树 601 项，PS 5.1 默认管道失败，UTF-8 双版本通过。解析及隔离 4 项先红，修订后定向 19、全检 605、1,033 步轨迹相同。[修订实测](m6/R10/bf19ad3/recheck-01/summary.md)。

2026-12-25 **[R10 固定实现 ad96776](reviews/m6-r10-ad96776-packet.md)**　[提交后复核](m6/R10/ad96776/record-01/summary.md)再次通过 601 项，清单和轨迹一致。　`df87a9f` → `0.17.0-dev.r10`。见[台账](m6/R10/df87a9f/summary.md)和[命令](m6/R10/df87a9f/commands.log)。首批行为测试 14 项失败，新增测试的类型检查另列。CLI 回归缺少中文提示，依授权补三条。定向 46 项、CLI 515 项、最终全检 66 文件 601 项通过。1,033 个状态仅引擎版本变化。城市动作与保底关闭。

2026-12-25 **[D065 固定检查点 005c0d9](reviews/m6-d065-005c0d9-packet.md)**　以 `9ab411f` 为基线，核两份来源、[七项签收](../docs/M6_DECISIONS.md)和[分阶段任务](../docs/M6_CODEX_IMPLEMENTATION_TASKS.md)。`pnpm check` 通过，62 文件 574 项，Web/DSH 构建通过。[TypeScript 6.0.3 无输出检查](m6/D065/verify.mjs)将 §7 与真实平台类型在内存合编，四个尚未实现的 Draft 仅模拟共有身份字段。S6、S7、A10-W1/W2 及正负半入复算通过。`node harness/phase2/verify-planning.mjs` 核 18 张卡、29 项验收及四段示例。未写产品、未启动 R10、未运行封存批次。

2026-12-15 **[G0 c9075f7](reviews/m6-g0-c9075f7-packet.md) 固定交接。** 完整归档 7,997 文件，产品 1,427 文件与 3f9dd43 相同。预提交与[归档全检](m6/G0/c9075f7/record-24ab/verify/commands.log)各 62 文件 574 项。[清单](m6/G0/c9075f7/record-24ab/verify/full-refs.json) 118 文件、22 份原件、14 引用通过。比较 572bb80 的完整证据目录退出 1，[74 项](m6/G0/c9075f7/record-24ab/history-1/result.json)全部为后置记录新加，原件不变。登记 R10 READY，未开工。

2026-12-15 G0 · D064。独审 [8f6f6d7](reviews/m6-r01-8f6f6d7-t4.md)确认首评五项闭环，P2 06 入 R13 前台账。[T0 复验表](m6/G0/8f6f6d7/evidence-24ab/summary.md)核 13 个提交和 6 份清单。开工前 CLI 47 文件 495 项，其中旧竞标与结局 9 项单独复核。同版 1,033 个状态逐项一致。首次 portable-1 误用记录路径，修正后 portable-2 通过。原日志 5 处多写 harness/ 的链接已纠正，复查 478 处失效 0。未启用新产品、样本或性能批。

2026-12-15 [R01 修订目标 8f6f6d7](reviews/m6-r01-8f6f6d7-packet.md)和首评报告固定。两份归档均含 7,785 文件，索引与 ZIP 各自完全相同。[T0 独立导出全检](m6/R01/8f6f6d7/record-24ab/verify/commands.log) 574 项、[修订清单](m6/R01/8f6f6d7/record-24ab/refs/result.json) 127 文件、20 份原始字节与 6 项引用通过。新价格入口、AST、只读正式复算均退出 0。等待 T4 独立复审。

2026-12-15 [R01 4463d0e 独立审查](reviews/m6-r01-4463d0e-t4.md) FAIL。T0 [逐项修订](../docs/M6_DECISIONS.md)，[复核](m6/R01/4463d0e/t0-delta-24ab/summary.md)记录原清单 17/26、旧路径哈希错误与新路径业务反例。选测 4 文件 61 项，首次修订全检和收到报告后的[全检](m6/R01/4463d0e/t0-delta-24ab/after-t4/commands.log)均通过。正式经营与 VF5 只读，未用新额度。待新 SHA 独审，G0 HOLD。

2026-12-15 T0 [R01 4463d0e 定点包](reviews/m6-r01-4463d0e-packet.md)。[T0 归档验证](m6/R01/4463d0e/record-24ab/verify/commands.log) 574 项，双导出 7,588 个 blob，1,427 个产品输入与 Phase 2 相同。T4 专属归档只预装离线依赖，等待独立签审。

2026-12-15 T0 R01 送审。固定上游 b43179d，应用与三包之外的产品输入同样锁定在 3f9dd43。核 [1,033 个前缀与计价、危机、可见性](m6/R01/b43179d/contract-24ab/summary.md)，[两轮 ID 和指纹](m6/R01/b43179d/contract-24ab/sources-1/result.json)为 32+13 与 7 份。历史 850‰ 负例内部 exit 1，原版及反例检查器 exit 0。现版共享对象和游标暴露列 R10。[中途全检](m6/R01/b43179d/contract-24ab/mid-check-1/commands.log) 574 项通过。未使用正式额度，无 M6 产品写入。

2026-12-15 [R00 b43179d 固定包](reviews/m6-r00-b43179d-packet.md)。复核全检与文件摘要，应用、包、内容、图、脚本及根配置相对 3f9dd43 零差异。

2026-12-15 T0 R00 PASS。3f9dd43 对应 572bb80，两套内容及指纹、A01 原始探针差异、旧轨迹、Web 同版 VF5 和双侧长驻、正式整数复算见 [R00 汇总](../harness/m6/R00/3f9dd43/20261215-24ab/summary.md)和[指纹](../harness/m6/R00/3f9dd43/20261215-24ab/manifest.json)。登记后全检 62 文件 574 测试，生产应用与三个 Worker 的 24 个文件哈希重建一致。P2 贷款、角色未过。未用新样本。

2026-12-15 T0 [572bb80 记录包](reviews/phase2-close-572bb80-packet.md)。独立快照全检、A01–A03 及原件复算一致，行尾与摘要指纹分别记录。v1 浏览器临时双标签首轮缓存等待失败，修正探针后同版 8 项通过、交叉 8 项拒绝，离线补取与原档哈希符合预期。见[复核](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/legacy-browser-2/verdict.json)、[全检及路径](../harness/m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/close-check/commands.log)。下一步 R00。

2026-12-15 T0 Phase 2 收口，产品 3f9dd43，冻结 9ec92b5，启封 a48d3b4。[执行](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-launch-1/commands.log) 1,000/1,000 claim 和 complete，单次成功。五策略与同批配对 [汇总、整数复算](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-1/commands.log) 0，四门四专项均通过。P2 贷款、角色失败保留。[收口检查](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-formal-check/commands.log) 0，62 文件 574 测试、A01、VF5 只读、归档比对、A02/A03、清单全部通过。不得重跑正式样本。下一卡 R00。

2026-12-15　[启封原件](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-freeze/open.json)，输入 9ec92b5，启封时零认领，绑定唯一目标 harness/m07/phase2-7001-8000。后续认领与消耗只查实际 journal，不以本行推断未运行。

2026-12-15　[冻结记录](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-freeze-1/run.log)，产品 3f9dd438aef11a2e8460ff457692a301e8172c32、驱动 47487e0b7bad504988712b861b4ea8103f86b586，冻结时未消耗正式样本。清单见[固定审查包](../harness/reviews/phase2-v3-47487e0-packet.md)。

2026-12-15　[P2-V3 冻结前检查](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-v3-check/commands.log)完成。产品 3f9dd43，Web 六组短测及两端长驻重算通过。训练报告等价、独立整数分核算、21 个拒绝用例、临时目录及历史种子核查通过。未生成正式样本。

2026-12-15　[W3 重算](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-3f9dd43-proof/proof.log)通过，3f9dd438aef11a2e8460ff457692a301e8172c32 正式首批 36，确认未启用，长驻各 605 秒。下一项为 M05-03 冻结。[首轮种子核对](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/m07-seed-audit-1/inventory.json)未见 7001–8000 明确用种。

2026-12-15　[W3 快照与注册](../harness/reviews/phase2-w3-3f9dd43-packet.md)。3f9dd438aef11a2e8460ff457692a301e8172c32 归档摘要 3a88017377979c396cdaf6f39c651c5f2bd7db70696bca6e8888847b8fe07b91。冻结依赖离线安装和 574 测试成功。已核双基线生产与插桩哈希相同，当前产物不同，六场景预检通过。正式状态看对应 start 与 verdict。

2026-12-15　P2-W3 [最终检查](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-check/commands.log)，62 文件 574 测试、A01、命令轨迹与校准重算通过。两次清单 JSON SHA-256 同为 3bff5a805bff69b228c635086f8f6d37d9b4beefd36fad578f4a8b4f1da76c8c。保留 [W2 失败、W3 限定诊断和整帧差异](../docs/PHASE2_LEDGER.md)。下一项为新 SHA 独立归档复验。

2026-12-15　P2-W2 ba23fc9，注册 28a1b91。首批及唯一确认 36+36 复核完毕，帧、输入分别相对超线，未长驻。见 [W2 封账](../docs/PHASE2_LEDGER.md)及[检查现场](./m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/w3-entry/commands.log)。W3 先诊断，7001–8000 没有启动。

2026-12-15 [固定 ba23fc9](reviews/phase2-w2-ba23fc9-packet.md)。完整归档复验 570 项，三端与双基线物料已核。24 次额外诊断与 6 个可见窗口资格检查通过。新协议只绑定 ba23fc9 物料，a0810db 原失败封存。

2026-12-15 [P2-W1/W2](../docs/PHASE2_LEDGER.md)。a0810db 两批 72 个合法样本相对输入 FAIL。24 次归因观察、5 + 1 + 2 个音效先红测试，保留失败和实际浏览器复核。D059 修订后 pnpm check 61 文件 570 项。原 A01 与变化的入口哈希不符，新清单核对后通过。E5 数值与轨迹输出逐字节复现。旧产品性能封账，正式经营未启用。

2026-12-15 P2-V。a0810db [驱动校准](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/calibration-verify/summary.json)成功，六个无头场景初轮关闭按钮识别失败，修复后全通过。[前台预检](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-pre-1/run.log)通过。[三版预登记](m07/vf5-203b08367655dc9e47cb/protocol.json)，[48 个反例](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/vf5-bounds/bounds.log)均拒绝。pnpm check 60 文件 562 项、git diff --check 和 A01 通过。未启封经营样本或运行正式性能批。

2026-12-15 [固定 a0810db](reviews/phase2-e5-a0810db-packet.md)。归档离线安装和全量检查、清单与 A01–A03 复算成功。主树与归档的产品文件差异只含 CRLF 到 LF，构建、离线资源与原始轨迹一致。

2026-12-15 [Phase 2 E0–E5](../docs/PHASE2_LEDGER.md)，入场 a0a123a，执行 [D058](../docs/DECISIONS.md)。[运行目录](m07/phase2-a0a123a-24ab4751444a4b988342392a61fe6bfe/commands.log) 下 e1–e5 逐步保留 100 种子两套输出、红测、失败与诊断。E5 训练四主门四专项通过。旧 fixtures 原件不变，保留旧哈希投影断言并加新全量断言。沙箱回环 EACCES 后在获准环境重跑 DSH 9 项和全量 562 项成功。A01 在原比较失败后验证完整清单与版本投影，三段 12/21/14 行、算例 44 行通过。A02/A03 两版全量跟踪均留存。未消耗 7001–8000、M6 队列或 VF5 正式批。

2026-12-15 [Phase 2 交接](../docs/PHASE2_M6_ASTRA_PERSISTENT_PROMPT.md) 和 D057。入场 44bd30d，产品相对 2f86516 零差异。前后两次 `pnpm check` 均退出 0，各 59 文件 541 测试，Web/DSH 构建通过。PowerShell 7.7 解析两段指令无误，`node harness/phase2/verify-planning.mjs` 复算 10 页、161 个链接及 Prompt 的 24 个链接、18 卡、29 例、63 决策、32+13 审查编号、7 个现场来源指纹，基线 12/21/14 行及平衡 44 行一致。第 0–1 章外部盲测延期、非阻塞，P01/P02 保留。

[训练复算](m07/phase2-2f86516-training.json) 使用 0.16.0 和 m0.6-1，种子仅 1–100。`pnpm exec tsx apps/sim-cli/src/batch.ts 100 60 1 harness/artifacts/phase2-2f86516-cli-01 --enforce` 退出 1，500 局及 12 项诊断回放已完成，random 破产率 33% 不达标。首版专项误从选择前计 28 槽，18 拒绝胜、11 接受胜、87 平。对照原 M5 脚本（内存执行，省去末行覆写）修正为 choose 完成后另推 28 槽，种子 9 槽 28 等结果改变。`pnpm exec tsx harness/phase2/training.mjs` 修正后两跑退出 0，stdout 逐字一致。五策略结果与标准 CLI 完全一致，3 桶与原 M5 复算一致，18 拒绝胜、12 接受胜、86 平，拒绝 15.52% 未达标。历史 34/152 保留原样。`git diff --check` 通过。未修改产品、未消费正式种子和 VF5 批次、未启动 R10 或签独立审查。G0 HOLD。

2026-12-15 M6 R01 二轮复审修订。输入为 bdaeda0 两份复审及城镇 UI 与美术初稿，见[13 项处理](../docs/M6_DECISIONS.md)。在获准环境修改前后两次 `pnpm check` 均退出 0，各 59 个文件、541 项测试，Web/DSH 构建通过。主线程在 PowerShell 7 和 Windows PowerShell 5.1 的 UTF-8 管道核对 7 份输入指纹、10 页、151 个链接、18 张卡、4 份 Prompt、29 项验收、63 条原案决策、首轮 32 与二轮 13 个编号。基线三段 12/21/14 行、平衡 44 行与文档逐字一致。复算旧 850‰ 反例并检查原图、色表和资源分层。`git diff --check` 通过，产品与 2f86516 无差异。未运行 M6 实现、封存样本、正式 VF5、真人或真宿主验证。G0 HOLD。

2026-12-15 M6 R01 规划返修。收到两份 0835896 审查，按[32 个编号](../docs/M6_DECISIONS.md)归并，G0 HOLD。产品仍为 `2f86516`。沙箱内版本查询因 Corepack 网络失败，在获准环境前后两次 `pnpm check` 均退出 0，各 59 个文件、541 项测试，含 Web/DSH 构建。执行两组 0.16.0 探针及一组设计演算，12、21、24 行分别与文档一致。首次结构检查将 A11 明细标题重复计数，改为括号引用后重验 10 份规划、132 个链接、18 张任务卡、4 份 Prompt、29 个验收编号、63 条原案决策与两计划两报告的指纹。`git diff --check` 通过，产品路径无变化。未开启 R10、未运行城市引擎模拟、封存样本、正式 VF5、人测或真实 DSH。

2026-12-14 M6 Revision 2 规划核查。产品 `2f865162d9c7c657378afb3b7ce6739c87f127a2`，Node v24.16.0。沙箱内首次 Corepack 查询失败，获准环境运行 `pnpm check` 退出 0，59 文件 541 测试通过，Web/DSH 构建成功。已按[基线文档](../docs/M6_BASELINE.md)重放种子 41 的单步命令，核对规则指纹、进度继承边界和预缓存字节。十份规划文档共 114 个相对链接、18 张任务卡、四份启动 Prompt、63 条原案决策与 29 个验收编号已核对。未运行 M6 模拟、正式 VF5、人测或真实 DSH。

2026-11-21 Art-Batch 15B 资产提交 `9850ed2b152864e767847d614d7c2c2920775da7`。18 张新增 WebP 共 393,660 字节。两端复核 36 张表情及 Gemini 睁眼取样，完整 `pnpm check` 通过 57 个文件、533 项测试与两端构建。[验收记录](reviews/art-batch-15b.md)

2026-11-21 Art-Batch 15A 资产提交 `2bf75af156a61584de953a2c468b3d0abef95d0f`。18 张共 377,398 字节，21 个输出重复导出同哈希，57 个文件的 529 项测试通过。[验收与复现](reviews/art-batch-15a.md)

2026-11-21 Art-Batch 14 资产提交 `03e126890fbc22201ef3729552fa395f4884f5fa`。18 张 WebP 共 965,154 字节，23 项重复导出摘要一致，57 个文件的 527 项测试通过。[验收与图版](reviews/art-batch-14.md)

2026-11-21 Art-Batch 13 资产提交 `b22f42810940cd401a0ea00601ec8e4dbac444d7`。20 张 WebP、3 张核验图及两份目录已验收。两次导出的 48 个归档与发布文件逐项同哈希，Web 与 DSH 的 44 个离线文件副本均匹配。完整检查通过 57 个文件、525 项测试，保护路径零差异。[复现与目检记录](reviews/art-batch-13.md)

2026-11-20 Art-Batch 12A 赛璐璐重刷完成。基于用户确认的 Bluewhale V3 与头像重画其余 16 张母版，修正 R1 双肩与袖型。定调及重刷合计 23 次出图，18 张采用，5 张退选有原图与原因。18 张 WebP 共 1,617,572 字节。两次导出的 45 个 SHA256 一致，可见纯黑像素合计 0。逐一核验 7 张拼版与 32、48 px 头像，`pnpm check` 的 515 项测试及发行包专项 25 项通过。资产提交 `15680778ce2d679977aa7a873d37e51293e714ac`，详见 `harness/reviews/art-batch-12a.md`。

2026-11-20 Art-Batch 12A 归档了 18 张母版。19 次生图中入选 13 张，另有 5 张头像采用日常母版原尺寸精裁。6 张退选生成稿和 1 张 Mistral 头像精裁试样均可追溯。日常、觉醒、头像分别合计 759,546、812,390、127,052 字节。两套离线发行目录的 19 个文件校验通过，完整 `pnpm check` 通过 56 个文件中的 515 项测试。双底总览、六张个人核验图和重刷记录见 `art/art-batch-12a/`。

2026-11-19 Art-Batch 11 完成。28 张透明候选中归档 14 张原始 PNG，退选原因已写入 PROMPTS.md。10 张家具图层共 199,970 字节，8 张预览共 61,034 字节，4 件彩蛋共 44,794 字节。两张书桌依照旧 SVG 重画，单独椅背在实际角色发型两侧可见。22 张 WebP 的非零 alpha 区域纯黑像素均为 0。Chromium WebGL 使用实际 MapleChibiRig 复核六组叠合，包验证 23 项通过，完整检查 55 个文件、507 项测试通过。

2026-11-19 Art-Batch 10B 完成。内置 image_gen 共生成 57 张候选，归档 36 张原始 PNG，并记录 21 张退选稿的提示词、参考源和原因。30 张 WebP 合计 1,079,018 字节，最大 40,052 字节。站、走、背姿的鞋底水平质心最大误差 0.471 px 以内。目检六人工作姿态的手部均在桌面线上方，背姿均向右转身。Kimi 首版通过原图筛选的背姿导出后少 1 px，已重画。完整 `pnpm check` 通过 55 个文件、504 项测试。五种视口各加载 12 个 MapleChibiRig 及 72 个角色运行文件。

2026-11-19 Art-Batch 10A 完成。内置 image_gen 共生成 72 张候选，归档 30 张原始 PNG。42 张退选的实际提示词、输入溯源和原因已记录在 `art/art-batch-10a/`。25 张 WebP 共 908,514 字节，最大 41,620 字节。所有成品解码后透明度范围均为 [0, 255]，可见纯黑为零；鞋底水平质心最大误差 0.479 px。完整 `pnpm check` 通过 55 个文件、498 项测试。已目检五份六格核验图和六人站姿总览。

2026-11-13 Art-Batch 4：4类硬件与5类软件图标覆盖当前升级列表，1张低对比度插画接入委托空态、手账明天与收支；10张运行时素材合计71272字节。Tier 2/3共4张280×240透明双层原型归档art/art-batch-4/prototypes，像素(140,200)对应世界地板(0,0)，前层面部预留区alpha<96；未进商店/渲染或规则。41文件335测试及完整构建通过；192张四视口×双语×双主题截图，HTTP/破图/横向溢出/升级按钮小于44px均0失败。外部脚本第一次滚动后导航不可见超时，日志保留，修正页面切换后全量重跑通过。素材母版/提示词/哈希在art/art-batch-4，证据../commission-evidence/art-tools/art-gen-batch-4。保护路径相对1745653零diff；原型尚需未来真实骨架逐角色校准，不宣称已可直接替换封板家具。

四批独立美术实现和本地工程/截图门禁完成。本轮不解除另一个委托任务的VF5性能HOLD；无低端真机性能、独立美术复审或夜景逐纹理像素完全同一的宣称。夜景结构配准中位残差0.42–0.56px；原型仅交付参考分层。未push、部署或调用无关付费服务。

2026-11-13 Art-Batch 3：3远征纪念物、3对手徽章、现有唯一客户项目incubator封面、5类事件插画共12张接入；运行时549462字节。事件仅按既有ID分类，未知事件使用日常图；项目未虚构新章节。41文件335测试及构建通过；四视口×双语×双主题128张项目/纪念物/竞标/五类事件截图，HTTP/破图/横向溢出0失败。正文不叠图，相关按钮维持>=44px。证据 ../commission-evidence/art-tools/art-gen-batch-3；全部提示词与母版/哈希在art/art-batch-3。无领域规则、存档或原始角色素材改动。

2026-11-13 Art-Batch 2：食堂移除前景植物侵入、图书馆后方独立桌椅改为建筑书架；其余5张白天图复用。新增7张1920×1080暖光夜景，先解码再替换、过期请求忽略，移除旧夜间重复压暗，不改命中或相机坐标。SIFT/RANSAC配准内点中位残差0.42–0.56px；生成纹理不保证逐像素同一。41文件335测试及构建通过；112基线+224最终昼夜四视口双语双主题截图，最终HTTP/破图/溢出0失败。最终截图等待12角色资源并强制完成渲染。证据 ../commission-evidence/art-tools/art-gen-batch-2，溯源 art/art-batch-2。第一次并发全量测试超时已保留日志，串行复跑通过；早期加载不足/重复暗化截图被最终同名图替换，早期日志保留。完整低端性能预算不在本批闭合。

2026-11-13 Art-Batch 1：8 张模型新绘进阶立绘接入 WebP，8 张旧 SVG 原样移至 art/stage-b/legacy-svg；PWA 192/512/maskable PNG 与 favicon、离线列表对齐。41 文件334测试及完整构建通过；四视口×中英×亮暗，144张 Actors/PartnerProfile 截图，HTTP/破图/页面横向溢出失败0。证据 ../commission-evidence/art-tools/art-gen-batch-1。保护路径零diff；无规则变更。像素身份一致性为人工抽查，非独立复审；继续 Batch 2。

# 实施日志

2026-11-07 UI轮前复审集成：Gemini/Opus固定9e48510报告已归档，逐项见REVIEW_M5_INTEGRATION。0.11.0修复有效属性、远征位置/补给、章节迟到补救、Host只读对账、桌面自动保存与打包来源链。M05-03仍开放。接下来实施AI Village形式UI与现代场景；未收到本轮Sonnet报告。
2026-11-06：只读审计；原目录无Git；node24.16.0/pnpm11.25.0；npm registry核实版本，初次网络查询等待过久，短超时重试成功。
首次pnpm install沙箱EPERM，已请求工具权限重试；结果以检查点原始日志为准。
M0.0：安装初次因esbuild构建未批准退出；显式allowBuilds后成功。曾重复YAML键，修正后pnpm install、pnpm check全部通过。Vitest 1文件1测试，336ms。eslint9.39.5有上游弃用提示，当前与TS工具链兼容；升级列后续维护项。
M0首切片：实现core/content/persistence/CLI。初次事件测试暴露相邻种子相关性，加混合派生；12测试通过。
CLI真实进程存档/重载与独立replay通过。60天批量暴露负现金时免费事件选项被拒绝，修复cost=0判定并加回归；15测试通过。
25局60天运行完成：value/random/no-clarify/clear-only各100%破产，greedy80%；原始结果见harness/results/batch.json及batch.csv，日志m0-slice-batch.log。
回放：REPLAY_OK f9209084616923a0e3eee4d8a0e5e85fbc30f7313b913a58f36c0ddb57fc5962 slot=68。
补充ViewModel内容对象隔离及移除core循环导入后再次运行门禁，见最终原始日志；未收到外部审查。
最终16测试/4文件全部通过，571ms；冻结安装成功；代码检查点a6e8d93b8fcbd33bddd47d29de97c99d9fb75e1b。后续记录提交仅保存审查包和恢复SHA，无代码变更。

2026-11-06 M0.0–M0.2完成轮：恢复基线16测试通过。新增资源流水、审查排序/逐缺陷检测、busy云端条件与作用域、免费退路schema、CLI决策信息/中文错误/严格命令语法。
新增逐分支验收及真实CLI纯文本命令；唯一失败为测试未使用导入lint，移除后31测试通过，再补付费事件恢复后32测试通过。
使用固定TypeScript打印器格式化便于审查。pnpm test先构建，修复干净检出单独test依赖缺失构建产物的问题。
最终门禁见m0.2-check.log。25局14天诊断仍负现金；不调参数，不改变胜率口径。回放hash=6aded55719135ba185776e34357bcdfb5f36ed766f886d7dbc65274534362fe5，slot56。
下一任务：M0.3/B01人员调度与成本归因，再做经济校准；外部审查继续按固定SHA回交，无等待阻断。
M0.0–M0.2代码检查点：15e2775e8f9bc88ab26ecf421f7b9988c49c3104；最后门禁32测试/5文件754ms全部通过。后续提交仅记录目标SHA与审查包。
M0.3：恢复32测试基线后扩充30模板/20卡、条件/效果/冷却、多阶段/长期、贷款周息、危机累计、继承重开与加班。初次旧测试依赖生产菜单价格和固定3张日板，改为显式500元单元fixture及5张日板；修复bot遗漏waiting占用后32通过。
补经济/内容/20卡全部选项、自然加班触发上下文事件等回归：44测试/6文件通过，826ms。统计失败轨迹及冻结策略v2见BALANCE.md，正式未见种子尚未运行。

M0.4审查修复与统计检查点（2026-11-06），基准29862c2。
读取15e2775固定快照三份报告；修复澄清时序、辅助空转/永久加分、上下文边界、宽限、undefined稳定hash和预付款危机；增加模板质量线、Planner半速WP、协作损耗及资源预览。
专项回归首轮51/53：旧event账本匹配未带job、危机用例误用200WP大单；修正测试后53/53。调报酬后53/56：公式fixture继承0.81倍率，将固定500报酬测试显式设rewardScale=1，不改生产断言；失败摘要m0.4-check.log，修复后check-pass和check-final均56/56。
配额120扫描发现buy导致破产后仍advance，修复并补100种子低额度回归；失败局全部保留。
pnpm sim:batch 100 60 1 harness/training-v4：500局四门禁通过，仅训练非正式；m0.4-training-v4.log。
node scripts/review-experiments.mjs：30模板×合法岗位×20种子，另100种子×14天逐角色消融；更正（M05-02）：当时产物仅三人有最优组合，Mistral未进入，原记录错误，Qwen移除收入仅64%，保留P1复核。
pnpm sim:batch 5 14 1 harness/results：短规模和诊断回放成功。pnpm check：8文件56测试通过；m0.4-check-final.log。
下一步：固定M0.4 SHA后1001–2000未见种子验证，完成M0.5包；M1仍有P1/资产门禁。

M0.4代码提交a91a52f0a4ea2c08ab6542c993ee91a6aa5c60b0；795cc34记录审查包。
M0.5最终验证（2026-11-06）：pnpm install --frozen-lockfile --offline成功；pnpm check为8文件56测试；pnpm sim:batch 5 14 21 harness/smoke-m05成功。
pnpm sim:batch 1000 60 1001 harness/validation-v3 --enforce：5000局、四门禁全真、退出0，计算77.57秒。value章末现金1625.97/非负86.4%，random60天破产43.5%，四人参与18.31–32.56%，小白违约比10.16。
pnpm sim:replay及全部14个诊断CLI回放均REPLAY_OK；verify-m05验证行数/唯一种子/指标重算/内容与状态hash，退出0。原始日志m0.5-*.log，文件校验m0.5-manifest.json。
实现/参数在a91a52f后冻结，未用未见种子反调。M0.5工程检查点完成，不声称外部批准；Qwen消融和部分P1范围意见保留，M1未启动。

2026-11-07 M0.6整改与M1.0宿主首切片，基准a8fb63c，分支codex/m1-foundation。新报告原件均在独立worktree核对HEAD后导入。9项预期回归先红；三份报告22项逐项台账REVIEW_M05_INTEGRATION。修复危机、恢复时机、辅助计费/覆盖、事件出勤、预览、贷款负债、错误提示；更正三人最优的旧错误记录。
原报告脚本重跑复现；新训练v5偿付率71%失败保留，训练报酬0.83后v6四门禁过。正式3001–4000共5000局四主门禁全过，77.73秒；新增200配对专项贷款45%破产通过，加班现金+82.13%/+153.90%仍超目标，M05-03不关闭。
浏览器基础等待报告期间已独立实现：GameSession/WebCrypto/IndexedDB revision CAS与5备份、原创Pixi画面、Preact交互。实浏览器完成接单/派遣/事件/存读档/刷新恢复；发现手机宽634>375，canvas改绝对定位+grid子项min-width:0后375=375。无console error。
pnpm check最终74测试/10文件、lint/typecheck/生产构建通过；新证据由verify-m06校验。下一项M05-03训练疲劳取舍；无依赖宿主继续，不宣称完整M1或外部批准。下一记录提交写入固定SHA与三审查Prompt、主线程继续Prompt。
首次代码检查点e4e86f6d57445198c3e846b8f4bd10df62627056。暂存diff检查发现4份原始测试日志末尾空行，提交命令未按检查失败中止；现仅规范日志尾换行并重新记录manifest，保留全部失败内容，不改代码/参数。后续检查显式退出码阻断。
固定复审SHA=41dd3c4c2398e9cd5e706298adc8e935bb509df4，实现SHA=e4e86f6d57445198c3e846b8f4bd10df62627056；四份Prompt见harness/reviews/m0.6-handoff.md。verify-m06 --require-business实际退出1，M05-03开放；离线frozen-lock安装成功。

## 2026-11-07 M0.7复审整改
核对并归档三份41dd3c4报告；恢复74测试与verify-m06通过，business按预期1。red四项失败，疲劳红测失败；训练全部为已见1–100，保留B/AB/喘息5/10结果。收入达标但小费22.37%失败，M05-03继续开放；7001未消费。新日志harness/m07，历史不覆盖。下一任务独立M1工程，尚无人类测试批准。

M0.7工程检查点 c9aa14598ad74794476c44e7838389ce1352ca38；pnpm check 81测试及构建通过、diff --check退出0。下一任务M1三场景/找人/成长，P1小费仍开放。

## M1工程检查点
0.7.0/m1-1，三场景、8×2、成长、40事件、硬件三级/8软件。首次40事件校验失败（write触发类型遗漏），修复并保持失败日志。92测试通过；IAB验证图书馆学习防重复与手动存档恢复，截图harness/m1。只复用已核实MIT纸娃娃程序，没复制人物图片。完整M1仍欠经营P1/10真人试玩；下一步M2与M3工程。

M1工程SHA a3079a4cb2c6363651ee39287f120ad1b8b1afea；92测试、构建、diff --check退出0。下一任务M2章节1–2/12人/100委托/60事件/双语/PWA。未关闭经营P1，未代替真人验收。

## M2 Alpha工程检查点
104测试及构建通过。双语/100委托/60事件/60剧情/12角色/21软件；新失败证据check-alpha-tests.log留存，工具角色解析及中文错误提示修复后check-final.log通过。真实浏览器完成英文切换、22→24WP澄清、存储失败导入和渲染失败仍推进。用户暂无测试者，先完成工程与试玩包。下一任务M3宿主CAS/生命周期/小院工坊入口。

M2工程SHA 2e4d9159107f7234b4c6c9c73398c9ee2cb568f8；104测试与构建通过、diff --check退出0。下一任务M3；真人试玩/公测/经营P1未关闭。

## M3工程检查点
2026-11-07。DSH Host受限命名空间、跨进程CAS、单文件原子备份轮换、完整重放验证、请求取消和卸载等待；客户端地图/备用入口、iframe、逐命令自动保存、关闭确认和写入不确定只读对账。未安装真实DSH。
首轮111测试通过；浏览器暴露fetch receiver绑定与Pixi CSP路径，red-fetch-binding.log失败1/8后修复；跨进程fixture根目录包解析失败保留check-final.log，改为包内worker后check-final-v2.log全量14文件113测试、构建通过。frozen-lockfile退出0。浏览器Host恢复/卸载与IndexedDB双标签冲突保护通过；截图及证据harness/m3。
新依赖离线不可解析，保留install.log；从已核对本地DSH runtime复制MIT atomic-write原始文件/许可证并固定SHA256，不依赖不可用registry版本。打包工具仅复制构建产物/说明/许可证，manifest绑定源SHA及文件哈希；二进制artifacts不入Git。
下一任务：提交工程检查点后生成并验证试玩包、记录SHA与三审查Prompt。M05-03仍P1开放，不宣称经营、人测或真实DSH批准。
M3最终补验：CSP回归验证默认Pixi路径在禁止Function时失败，实际scene模块导入后静态uniform同步成功；check-final-v3.log为15文件114测试通过。

分发检查点b5d1365355cba2d09ae50ecde9ff382bebe1af12：ZIP863819字节，211文件解压校验通过，包内Node24启动与DSH独立模块加载通过；IAB服务停止后离线刷新/推进通过。四份固定SHA Prompt在harness/reviews/m3-*-prompt.md，入口m3-handoff.md。本轮测试服务器已停；真实DSH/Profile/旧worktree未改。下一任务M05-03/PWA-01/WEB-03及收到的新报告，真人0/10与经营P1仍未关闭。
M3代码检查点 afe87343cca5eb3460ad4b23f30b10f1346d99ca；114测试、构建与staged diff --check退出0。首次打包因artifacts父目录不存在而ENOENT（尚未生成包）；补mkdir父目录，保持目标包目录独占创建，避免覆盖已有版本。下一步打包校验与固定SHA审查。

## 2026-11-07 M3复审集成检查点
核验并原字节归档三份b5d1365报告，完整HEAD/报告hash及逐项处置见REVIEW_M3_INTEGRATION。恢复冻结安装和114测试通过。M3-02 P1保留3失败红测；最小增加图书馆同价外卖，0.8.1拒绝旧档。首次绿测2通过1失败为新测试save签名错误，日志保留；修正测试后3通过。全量pnpm check退出0：16文件117测试，integration-check-final-v1.log。所有日志另命名，历史check-final-v3/manifest/包/旧worktree不改。仅训练种子1，未消费正式或审查队列。下一任务WEB-03主线程复现与修复；M05-03不关闭，先研究低心情休息反事实，仍保留原分母。无真人/真实宿主/经营批准；不push、不付费调用。

M3复审修复检查点完整SHA：224bbbe8cda5076b759ab3788c38895a79d28b81；0.8.1/m2-1，16文件117测试，diff --check退出0。下一任务WEB-03主线程红测/最小修复；随后新SHA新目录试玩包。M05-03继续训练休息反事实设计，不消费7001–8000。主线程修复不等于外部复审批准。

M4工程检查点 9ab9281762c3689abff40ee79226f9283c866286；19文件122测试与Tauri离线构建通过，diff --check退出0。WEB-03失败日志保留，PWA两版浏览器验证未完成。桌面实测首屏/Pixi/Qwen面板/气泡开关与模板文本显示通过，未宣称存档重启/跨平台验证。下一任务按GDD继续M5；M05-03、真人0/10、真实DSH仍未验收。

## 2026-11-07 M5工程
0.10.0/m5-1；章节0–4/五结局/无尽周挑战/竞标/三世界远征，108双语委托64事件60分角色剧情草稿。check-first因Tauri target生成物被lint扫描失败；排除生成目录后check-v2暴露DSH内容夹具与CLI错误说明；修复后check-v3合成bot遗漏版本研发动作，保留失败；补策略动作后全Command贯通和重放通过。check-final-v1为22文件132测试，桌面offline locked构建通过。Host空档只读对账、在途关闭等待、错误提示与样式补正。首次脚本UTF8读取/重复export错误日志保留，均未重写旧日志。训练1–100诊断34/152=22.37%，零心情28次全平，恢复14天；不改规则或门禁、不消费正式队列。下一任务固定SHA新包、统一复审Prompt；外部批准/真人/真实DSH均未冒领。

M5工程完整SHA 9e485100dfe22e31a6894022f3664e971c4818b7（132测试、diff --check退出0）。固定新包901文件独立解压/HTTP启动校验通过；ZIP6203568字节/SHA256 88bfcf5d3259c1dd8d91ab5504a8a013ab96068257ad462c8e860759c1611259。桌面computer-use实测英文切换、手动manual-1保存、Ctrl+R重载后显式载入显示存档已载入。Windows实际依赖缺失来源0；全锁未提取169项为平台/未用项，不冒充全部检查。新包离线停止服务刷新未重测，保留为复审项。本地服务已Ctrl+C停止；三审查+集成+持续开发Prompt统一入口m5-handoff.md，后续提交仅文档记录。

Review integration checkpoint: d5f21bb7bb378aa71bdb76c03f312a9099406171; check v4 23 files/136 tests, diff-check 0. Earlier 1bbebab contains test import error; retained, corrected without rewriting history. Next UI/art.

## 2026-11-07 现代工作室 UI / 美术

2026-11-07 UI/美术检查点：已完成场景优先HUD/四入口抽屉、7场景、12角色/版本配饰、8远征结局插图、双语/深色/减少动态和离线资产。最终 pnpm check 25文件138测试及生产构建通过（harness/ui-art/check-final-v1.log）。审查来源与遗留见REVIEW_M5_INTEGRATION，界面范围与证据见UI_ART_ACCEPTANCE。下一任务固定新SHA打包/复审；M05-03、人测0/10、真实DSH、P3许可证正文与自然结局可达性保持开放。

新增25/138回归通过，包括声明桌面但缺exe和hash合法但build来源不同的包拒绝。IAB双构建双标签更新、接单派遣/事件/保存/地图、390pxiframe窄屏及英文深色验证。首次命令级Vitest在普通沙箱写.vite-temp报EPERM，属于环境权限失败；经授权全量check退出0。保留所有旧日志，不重写失败。无外部发布、付费API、真实DSH配置变更。

实浏览器最终追加：升级后手动载入成功；实际试玩服务器停止后离线刷新及推进成功；Vite预览源离线白屏另列UI-OFFLINE-01 P2。diff --check显式退出0。

提交前Sonnet新报告已核对58eba0c1f20fcbe33908c8dac47239b0679db8c5并原字节归档，两项P3按文档口径与测试SOP采纳，无新增P0/P1。

归档Sonnet后最终复查check-final-v2.log：25文件138测试及构建通过，退出0；git diff --check退出0，旧v1保留。

UI美术本地代码检查点5b7e5effbe7fe2d3ee4f001dc08cf41a25590287，随后仅记录。新包13753442字节，SHA256 aedf51e9192dcc240dd7291153ab5404db3e377279a6287c24349fce78fdfdcd；manifest972+自身1，解压复验及入口运行通过。统一审查/集成/持续开发Prompt已就位。下一项本UI新SHA复审和UI-OFFLINE-01，M05-03/真人/真实DSH保持开放。

2026-11-07角色修订：按用户要求直接采用AI Village原版12人Q版纸娃娃/头像，原服饰与身份保留；之前12张新设计角色退役归档。来源f4c2ac633d5ad5e9ee0f7c2cd66bd1af9fc90352、部件hash/许可证记录完整；engine0.11.0/contentm5-1不变。验收见VILLAGE_CHIBI_ACCEPTANCE。下一轮仅由Gemini统一审核。

Q角色最终check-final-v1：25/138及构建退出0；asset-verification-v1：179hash一致、166运行时文件全部预缓存；IAB离线刷新推进与原角色拼装通过；git diff --check退出0。当前自然初始四人实看，不夸大为12人同屏性能验收。

最新Q角色固定源码 2b47242f236683b540faa6b1885d6267cf98c9f7；原AI Village12人直接复用，25文件138测试通过，原资产哈希/离线覆盖及停服刷新推进通过。新包out-of-tokens-2b47242.zip，88904715字节，manifest1296+自身1已解压复验。本轮仅Gemini统一复审，Prompt：harness/reviews/gemini-unified-2b47242-prompt.md；前轮多审Prompt保留为历史。下一任务接收Gemini报告，再按等级集成；M05-03/人测/真实DSH及既有待办仍开放。
完整ZIP SHA256 a4319d41c30b7d78653f47c56bcb1134e9bf3dcd0208af2abb0f8260e1ca90a6；git暂存179来源文件逐字节hash一致后提交，.gitattributes保留原字节。随后仅记录提交。

2026-11-07 review1107：基线138通过；v1 139通过2失败（版本夹具），v2 141通过；最终27文件143通过，check-final日志保留。IAB自然接单/派遣/地图/时段与390px无溢出通过。详见docs/REVIEW_1107_INTEGRATION.md。只Web开发，无新宿主安装/部署/封存种子批次。

2026-11-07 Productization A2：基线143通过；v1 lint未使用导入失败；v2/最终28文件154通过。IAB自然seed1接单→事件→交付质量79.36/尾款890.34/声望2通过，error空。docs/PRODUCTIZATION_A2记录预估假设和未验收范围。

A3：a3-check-v1两处历史适配失败已修，a3-check-final 29文件158测试通过；scope回滚/重放与故事去重通过。

A3完整代码SHA：a5236794cb66650a99607d2e067735a7bc13a0b8，随后继续A4/A5。

A4/A5：a4-a5-check-v1/final/final-v2均30文件162测试及构建通过；最后一次新增枢轴差值缓存与加载重试修正。三场景原角色动作、固定名册锚点、三档office与compute灯、头像lazy、DEV-only 12人夹具。静态预算与IAB观察分别见a5-art-budget.json、a4-a5-browser.md；生产独立4196停服刷新推进通过，手机宽度390/390、error为空。git diff --check发现scene一行空白，提交前清理。未声称GPU/低端性能或所有离线旧环境已验收。

A4/A5代码SHA fa53ea2bdbbb9b647c192d4972f9564e4d2395cb。

A6：Command-only正常训练seed1–5均进入第1章并完成112时段，保存恢复与hash重放一致；16–19单交付、1–6次返工。旧v1脚本负现金免费选项过滤错误修复，v2原策略3局破产，保留原日志/结果，并重建控制回放与逐日记录逐字对齐。最终改变三项选单策略，没有改变经济数值；重开专项恢复seed2破产回放后restart再走新策略，runs2、601命令，完整重放通过。详情PRODUCTIZATION_A3_A6。a6-check-final和final-v2均30文件162测试/构建通过；v2额外修复开业手册折叠偏好，IAB4197折叠→刷新仍折叠。scope成功文案接线修正。engine0.12.0/contentm5-4，内容hash固定。仅训练已见种子，M05-03仍22.37%未过25%，不消费7001–8000。只本地检查点，无push/部署/新平台接入。

A6最终完整源码SHA：f311fcb55aa8470ba86bb3d0e329cae8bfa5bbc7。本条为独立记录提交；最终git diff --check通过。

2026-11-08 Productization B：基线162通过。第1章双路线三步项目/4新委托、项目状态/重约/反馈/归档、同源chapterGoal、分章招募与3角色档案，engine0.13.0/contentb1-2。check-v1结局夹具招募章节失败，修正夹具；v2新增测试lint失败；v3测试helper漏传content导致8失败；v4 171通过、v5 172通过、final 31文件173测试及类型/lint/Web/既有DSH构建通过。全部日志不覆盖。

B自然路径：v1/v2原型各10/10，但发现合同60及格/项目75推进的低分已付款循环；归档b1-1内容快照后统一模板与项目质量线，升b1-2。v3真实默认数值9/10到第2章，build seed5在90槽破产（现金596.48、净资金-26.02），不宣称通过；所有30条旧新回放按匹配内容hash恢复一致，harness/product-b-evidence-check.log。只使用已见seed1–5，M05-03、7001–8000不动。

B IAB独立4198：从自然命令前缀导入第15天第1章，选择系统路线/查看18WP与65及格/澄清/手存成功；正常路演前checkpoint显示4项目标满足，点击进入第2章，completed0,1。390px英文document390/390、项目卡320/320、error空。最后修正每期质量文案与澄清结果提示优先级，final检查通过。原版美术和真实存档不改；未重测低端GPU/停服离线。完整规则与下一队列PRODUCTIZATION_B。

Productization B完整源码检查点：67bc3ca350a4ea931a5be061858c173fd2f5f2e2。独立提交记录SHA；173测试，30份回放复验，diff --check通过。本轮4198服务已停止，无push/部署。
2026-11-08 review1108: baseline sandbox failed EPERM (log/cache write); controlled rerun passed. check-v1 173 tests, v2 181, final 183/32 files; typecheck/lint/Web+DSH builds passed. Last scene vertical placement: 14/2 affected tests passed. Browser verified posted assignment preview and 390x844 name/pager layout; desktop capture clipped, not accepted as complete visual matrix. Integration ledger docs/REVIEW_1108_INTEGRATION.md. No external publication, no held-out seeds consumed.

2026-11-09 O0–O3：基线183通过；office-core-first保留构建旧版本与合成结局委托引用失败；first全量183通过。新增专项v1澄清夹具已揭示完全部需求，修正测试隐藏条目；v2 29通过；check-v2 lint未使用导入，v3全量212通过。增加IndexedDB关闭/重开测试后final-v1/v2 33文件213测试、类型/lint及构建通过；最终final-v3为固定提交前检查。真实浏览器发现并修正office命令解析白名单遗漏、屏幕挡脸、680底栏重叠、手机英文标题换行、12人名牌裁切与编辑器透底；证据harness/office/acceptance.md。没有修改玩家存档/使用封存种子/外部部署。

O0–O3固定源码：2161a540c472f4610bfb1c310c3520c9bc675a45。提交前仅修正4份日志末尾多余空行，失败内容完整保留；staged diff --check通过。5173临时服务停止。后续本条仅记录。

2026-11-09 Village UI纠正：只读相邻插件f4c2ac6的Hud/Floating/content-style/ui-theme/PanelShell及实际截图。基线213通过；未使用_layout lint、旧layoutZone类型引用已修正；HMR临时slotCamera导出切换错误保留记录。check-v1/final/final-v2通过213；最终final-v3为提交前全量检查。真实浏览器核验1280场景矩阵开关看板不变、390补购保存4820/4工位、680英文暗色浮窗/详情、2560全屏cover无留白，数值材质匹配原版。详情docs/VILLAGE_UI_ALIGNMENT。

Village UI最终final-v3：33文件213测试、类型/lint/Web和DSH构建全部通过。独立新标签冷启动error/warn均空（harness/village-ui/cold-start.json）。临时5173服务已停止；仅规范本轮日志末尾空行，原记录保留。

Village UI固定源码：d285c3b5cd85efc09ef0f0025dd2c14c38a18555。staged diff --check通过；本条与handoff仅记录目标SHA，无额外实现变更。

2026-11-09 UI/美术1109复审：用户未提交修改基线213通过；实机发现入座屏幕遮脸、待命名牌压头、560英文时间0宽/More越界以及后续槽框交叠。修正后219/33通过，日志ui-art-1109-final。保留十二人中间问题截图，最终截图另存。无外部操作、原始角色资产不变。

UI/美术源码ee9dd843061b90d8dff88340d65f75100d897dc1。提交时新文档原有Markdown双空格触发diff --check但PowerShell仍继续提交；本记录提交去除该行尾空格并重验，不改实现或重写历史。

2026-11-09 O4-A：在UI基线ee9dd84上按用户选择实施效率/疲劳首闭环。首轮专项夹具错误5失败（不存在qwen.7b、空团队、工具未解锁）保留v1；修正合法夹具后13通过。全量v1与最终34文件233通过。实机标准9.73WP/85精力vs基础8.84WP/83，390英文暗色升级5000→4630及效果展示成功。修正标准单屏名称与双屏图形不符，最终截图另存。engine0.16.0/content office-2，旧档拒绝不删；O4剩余不声称完成。

O4-A固定源码：bdaa11c25bbf8616b0191ca4599b8dc4a711cd2f。最终233/34通过，staged diff --check通过；5173临时服务已停止，所有验证标签关闭。此提交仅记录目标SHA。

2026-11-09 UI工作树复审：修复前233/34、修复后234/35，typecheck/lint/build通过。代码与资产修复、实机范围和后续验收见ui-art-review-1109/integration-results.md及docs/UI_ART_DIRECTION_1109.md。

2026-11-09 附件复审规划修订：归档用户原文，源码核对头像覆盖/关键字号/相机过滤，命中风险保持待运行时复现；新增VISUAL_FREEZE_1，替换UI_ART_DIRECTION原A–F计划，更新STATUS/ROADMAP/D048。仅文档变更；未运行新的浏览器视觉验收。提交前检查记录见harness/reviews/visual-freeze-1-plan-check.log。

2026-11-09 VF1首版：基线234；新增8项命中测试，check-final与check-final-v2均36文件242测试及类型/lint/build通过。真实浏览器确认修前脸点击误进委托、修后脸/上身进档案而桌面仍进委托；验证三屏1280/1920/390、560英文暗色、844横屏与12人抽检、手机草稿跨步骤保留和真实派遣。截图与性能原始记录harness/vf1；覆盖限制及+19.1%复核触发见docs/VF1_CHECKPOINT.md。早期截图before-face-click-context仅记录点击上下文，不冒充错误弹窗截图；浏览器只读评估不支持performance/navigator，改DEV显式观测，不将响应体大小当显存。用户要求检查点暂停，未推送/部署/生成资产/改变经营规则。

VF1固定实现147ddac4d875d421fffefafdd577be091196f83f；36文件242测试通过，staged diff --check通过。当前仅记录SHA与Gemini Prompt，要求审核报告提供完整交接回Codex的Prompt。临时5181服务已停止；按用户要求暂停，未push。

2026-11-09 VF1.1：用户返修交接原文归档harness/reviews/vf11-user-handoff.txt（SHA256 1277769AF6720AC7EAF5B9DA2538E9EA03EDB53C21ADF64DBE43E5A016D61F1E），未收到另一份完整报告，不虚构。基于147ddac/46070d1，执行R-01–06/09/10；明确批准方向沿用。packages/正式内容/锁文件/资产未改，engine0.16.0/content office-2保持。

实机先复现忙碌与异地按钮矛盾、posted红错、small嵌套与设施误报、844横屏136.25px、帽顶点击落空；返修后六种S2状态各1280/390截图，横屏225.53px，四人头像方框逐张确认，1920双会议席和560英文深色12人覆盖。新增meeting夹具最初角色id误写deepseek触发LAB:UNKNOWN_ACTOR，改bluewhale；initial夜间无working委托试加班报NO_ACTIVE_ACTOR，补真实前置校验后standard夜间成功，均记入检查点。历史结算发现随当前slot漂移风险，改实际ledger，交付后推进8槽显示958.65不变。远征召回与现有core契约不符，不实现错误按钮；远征状态未实机验证。

性能调查保留所有中间批次。基线040031e独立worktree的首次pnpm启动触发workspace链接更新，主仓offline frozen-lockfile恢复，锁文件无diff；基线直接node vite启动，包构建产物相同。最终同1280×720、精确DPR1.0000000447034836、六次/组、dev与优化诊断preview共48条，standard分别-10.56%/+9.47%，twelve分别-2.80%/-2.50%。早期preview+11.34%/+11.76%与首轮dev约+31.5%均保留；提前下载scene后最终组近线，不能宣布预算通过。启动观测与全帧/GPU/冷缓存严格区分。最后单条180帧p50=8.3/p95=8.6另存，不作为对照。完整协议与复现命令见VF1_CHECKPOINT。

检查日志vf11-check-v1、final、final-v2/v3/v4均保留：final-v2因optional settled显式undefined严格类型失败，修复后v3通过；v3发现main间接常量条件虽移除运行入口但仍产出指标chunk进入离线清单，改成直接编译期条件；最终v4为36文件251测试、类型/lint/默认Web及既有DSH构建全部通过，产物/离线清单无vf-metrics。测试新增2命中+3lab自动案例+4状态/双席断言。仅清理本轮日志尾部空白，不改失败内容。

四个临时端口5181–5184已停止并查询无监听，浏览器视口恢复、验证标签关闭；保留../vf11-perf-baseline审计worktree（含依赖junction，不递归删除）。用户指定两个本地提交后暂停；无push、部署、付费调用、量产或新玩法。Gemini尚未复审本轮。

VF1.1固定实现：2bd6d40733d6ffcd575a3bbcef59d89f5887cf9f；独立记录提交提供harness/reviews/vf11-handoff.md与vf11-2bd6d40-gemini-prompt.md，要求Gemini输出完整回交Codex Prompt。本条不改实现；补充原附件CRLF与Git规范LF的双hash说明，正文未改。当前暂停等待复审，无远端操作。

2026-11-09 VF2：用户vf2-user-handoff.txt明确VF1.1通过并授权VF2，基线2bd6d40/fed8c40干净。原CRLF附件SHA256 97758f24ea527f733eea80036ae835fa8b1ed2303063f796f7214af710e11d83，Git LF文本19792f6d8d3f710197397deeabcd1192c33b24f41a05a204e1f556fb2862e3fa；未收到另一个完整报告。先复现standard两槽Qwen图书馆仍错误忙碌及档案全局消息，证据harness/vf2/before-*。

抽出commission-workbench/partner-profile/dialog/ui-labels，纯展示/预估不改命令顺序。partner-state区分lifeBusy与派遣busy，恢复普通recall；自动测试逐项比对chat/gift/meal/study/recall真实命令、白天/夜晚/加班互斥及remote/锁定/远征派生。recall现有core不消耗busyUntil，保留该例外。真实浏览器吃饭4904→4874/心情69→77、召回到工作室、加班禁用；手机试选跨步保留、接单切team、真实派遣、关闭草稿丢弃、review交付/history/waiting回归。

VF-07改单UiFeedback按origin/object ID路由，移除应用receipt队列与无条件S3首屏消息；接单/派遣/交付/存读档/角色错误均单节点。实机发现成长区错误回执滚出屏幕，增加sticky后top160.57/bottom212.57位于dialog72–648；键盘聚焦成功提示超过6秒仍保留，离开再过期。五视口三屏/下拉框/步骤/底栏/摘要焦点截图齐备；横屏最终主数字16px、内容224.13px，旧225.53px/14px中间图不覆盖。现代系统无衬线/纸面/圆角与焦点升级VF2规范，详细对比度与未验范围见VF2_CHECKPOINT。

性能：保留原040031e审计worktree，新建只读2bd6d40 worktree，复用junction/相同包产物，未安装锁依赖。12预热排除、72条三版本dev/优化诊断preview六轮同DPR1.0000000447034836；preview标准对VF1.1+3.57%，十二人-5.07%；dev十二人+15.66%超过线，另36条不改实现复核为+5.41%，不删除不利批次、不宣布全预算通过。采样后只补错误sticky/聚焦寿命/横屏16px，采样路径不触发这些行为，严格记录为收尾前工作树样本。汇总脚本首次缺括号SyntaxError保留startup-summary.log，修复后startup-summary-final与JSON可重算。

基线251，typecheck-first通过；check-first/final/final-v2/final-v3均37文件259测试、类型/lint/Web/既有DSH构建通过。最后另执行oot-web build恢复默认生产，restore-production-build-final；正常产物无vf-metrics。开发逐步落盘产生过新import暂缺，完成后恢复；临时Python读脚本GBK失败、证据写入沙箱失败已用UTF-8/允许工具完成，不覆盖失败事实。仅清理本轮日志行尾。保护路径packages/pnpm-lock/ai-village资产零改动；引擎0.16.0/内容office-2不变。浏览器结束并恢复视口，临时服务全部停止后双本地提交；用户要求暂停，不push/部署/付费调用/自动VF3或O4新玩法。

VF2固定实现61b9c7594dcf288e7cb0f136aec11911cdc7cbb6；本独立记录提交提供vf2-handoff与vf2-61b9c75-gemini-prompt，包含审查范围及必需回交Codex Prompt。实现提交前staged diff --check通过；没有后续实现修改。收尾复启5181亦已停止，状态暂停待复审，无push。


## 2026-11-10 VF2收尾 + VF3检查点

用户裁决原文归档 harness/reviews/vf3-user-handoff.txt，父e693642/VF2固定61b9c75。基线clean、pnpm check通过。按依赖先修局部反馈泄漏/全局暂停告警保留、sticky间隙、异地busy优先和遗漏字号；15项反馈/状态单测先通过，实机S3局部错误关闭无S1、visit无DONE、assign/deliver各1收据、Ctrl+Shift+F9内存夹具外部变更后chat不抹告警，desktop/mobile gap均0.4286px、展开抽屉无额外小字，然后进入VF3。

共享actorPlacements和camera state，S2/S3显式locate、S1 reset、画外/异地位置列表；初始统一overview，场景变更清过期focus，普通浮层不移镜头。实机发现GLM工位名牌与下方Seedance头相碰；下移站位试验造成窄屏靠近底栏，最终撤回并改前挡板名牌。横屏双会议席低缩放名牌错开22px，Canvas文字12px。原像素资产/领域/价格/容量/RNG零改动。新增twelve-basic/standard/meeting内存夹具；初稿五人队伍被core拒绝LAB:INVALID_TEAM，保留fixture-initial-failure，改合法三人队伍并加入回归。preview-verification包含同一旧dev URL历史错误，不是新preview报错。

38文件291测试、类型/lint/Web/DSH构建通过。42次实机点击：四人/十二人站姿、GLM电脑及双会议席、占用桌面/白板、空桌布置、透明桌角；五视口camera往返JSON及截图。若干旧位置工具/名牌中间图保留，最终图以VF3_CHECKPOINT索引为准。不冒称全角色×全姿态×全视口笛卡尔积全部实点，远征未从第0章长跑到达；共享几何有逐十二角色真实Command锚点断言。

严格时序：UTC16:28:30.958冻结全部源码/CSS，之后才12预热与72正式+72复核，同1280×720/DPR1.0000000447034836，standard/twelve、dev/优化visual-review preview，六轮正反交替，对040031e及61b9c75。150文件采样前后原始哈希一致，另列LF规范化哈希支持Git检出验证。首批dev standard对040031e+14.82%；复核对VF2+20.20%仍不利，两批保留。preview对VF2首批-2.50%/-1.89%、复核-4.78%/-4.30%。补充三个dev版本180帧p50约8.3/p95约8.4–8.5、>50ms帧0，资源数VF2/VF3均104，载荷+36720B；不能用单次较好启动值关闭风险，根因待专项profile。正常发布产物已重建无vf-metrics/vf-startup；5181–5186无监听、视口reset和标签关闭。旧基线worktree/junction保留。更新六份状态/决策文档，本地双提交后暂停；没有push、部署、付费调用、VF4或O4新玩法。

VF3固定实现 `6f3a19122f4508004aeb1ae3bfe0c1387047e9dc`；独立记录提交写入vf3-handoff与vf3-6f3a191-gemini-prompt（明确审查范围及必须回交Codex完整Prompt）。实现提交前staged diff --check通过；只清理两份新测试日志的末尾空行，源码与原始性能样本未改。记录提交不改实现，当前停止等待独立审查，未push。

## 2026-11-10 VF3.1 收尾修复与VF4准备

用户原文harness/reviews/vf31-user-handoff.txt；原CRLF SHA256 5d9491fead338b2b094a9d7f25d5c430ff253cb477784161e25654eef9c5c1bf，Git LF规范6f569f9402d966471845cbdab34d467d8ee62e3c3520bf57a6a9dbcf5bda1b02。裁决VF2四项PASS、限定VF3条件通过。父38cce8d，上一固定实现6f3a191。基线check 38/291通过。

闭环三项：相机sceneFocus/editorFocus与zone独立，编辑时overview对齐覆盖层、取消/保存恢复原S1；位置列表Escape/X焦点归还与modal自动收起/隐藏；局部反馈按对象关闭清理，函数式setter避开visit异步旧闭包，跨屏assign/deliver/global暂停告警保留。check-final与final-v2均38文件299测试、类型/lint/Web/DSH构建通过。

实机23条记录：390/560/844 overview往返，1280 Qwen定位取消及镜像保存、会议分区往返；Escape/X回触发器，地图/Saves工具隐藏；Qwen错误重开无残留，拜访901ms重开无DONE；S2接单重开清局部，assign/deliver自动关闭各1回执；隔离F9告警S3→聊天→S1→S2→Saves保留。844一次动作后即时读取处于预览帧保留pass:false，分开动作与稳定读数复核相同并截图；首次派遣已自动关窗后查找Close超时，重跑记录实际自动关闭结果，不改产品绕测试。console记录为空。

所有源码/CSS/测试于UTC17:30:50.836冻结151文件，原始与LF哈希均记录，后续零源码变更。040031e旧诊断worktree复用，新6f3a191只读worktree复用junction/包dist，未安装依赖。12预热、72正式+72确认，1280x720/DPR1.0000000447034836，六轮正反交替。首批dev twelve对040+14.40%触发唯一确认，确认对040+24.69%/VF3+24.37%，风险VF31-PERF-01开放；preview相对VF3标准-13.84%/-5.02%，十二人-0.81%/+1.59%。旧dev standard风险不被新较好样本覆盖，完整性能仍留VF5。

默认生产重新构建，19个JS无vf-metrics/vf-startup；保护路径相对VF1.1零diff，engine0.16.0/content office-2不变。5181–5186全部停止，浏览器视口reset、临时tab关闭。只清理新日志的末尾/行末空白，不改失败事实或原始JSON。VF4_PREPARATION只写组件/资产/逐屏矩阵与门禁，未量产/推送/部署/付费调用。双本地提交后暂停等待独立审查。

提交前证据核对首次漏写UTF-8，默认GBK读取中文JSON失败；修正编码后发现文档手工误计24条，实际JSON为23条，断言阻止提交。已据原始JSON改正三处文档计数，23条交互/151文件冻结核对通过，原始JSON未改。

VF3.1固定实现 `c68541da920b346b02c11b8e27540024c8ea30a5`；staged diff --check通过。独立记录提供vf31-handoff及vf31-c68541d-gemini-prompt，明确三项复审范围、性能/VF4门禁与必须回交Codex完整Prompt。151文件Git blob的LF哈希与冻结清单一致，保护路径零diff。本记录不改实现，停于检查点，未push。

## 2026-11-10 VF31-PERF-01归因与VF4-A系统弹窗试点

父d00071a，上一固定实现c68541d；用户原文harness/reviews/vf4a-user-handoff.txt。先预注册协议，再对040031e/6f3a191/c68541d采54条阶段记录与24条effect/layout-effect单因素实验。模块入口/动态导入等待解释主要可复现差异，未见稳定大幅组件/Pixi执行退化；未把scene-navigation请求误判为关键瓶颈，未改生产调度。前台校准发现visibility=visible仍可约1000ms rAF，用户确认前台后恢复8.3ms；不能据此反推历史24.37%全部由遮挡引起。attribution-gate在产品改动前写明只允许零资源弹窗试点，资产/全站/完整预算HOLD保留。初期Vite共享junction缓存rename EPERM和校准记录保留，正式阶段批晚于该错误；没有安装或递归删除依赖。

随后仅改dialog/alpha-app/vf1.css和vf2.test：Saves固定ID与3/1/5分组、空档禁载入、12px时间、顶部唯一回执与正文独立滚动；Settings三种pressed状态及稳定更多触发器；Map共享外框、28x32头像与禁用说明。Dialog layout effect提前确立模态、微任务只在无替代模态时恢复焦点。实机发现pressed旧白字导致浅色低对比，限定设置与地图卡面ink文字修正；未改S2/S3和四抽屉布局、无新美术资产。

基线38文件299测试；首次与最终38文件303测试，类型/lint/Web/DSH构建通过。31条浏览器观察覆盖1280/390/560英文深色/844矮横屏，保存/载入单反馈、空档/备份/导入控件滚动、设置往返与Settings→Saves、Map旅行、EXTERNAL_CHANGE滚动/关闭保留；390布置取消镜头同值、位置Escape焦点、Qwen错误重开清除。真实存档未触碰。文件上传下载、真实DSH/更新分支全矩阵、全部Map锁态未伪称实测。旧对比错误截图保留，final后缀为修正图；Full-motion旧选择器空记录后补有效记录。服务重启后一次对已卸载dialog发Escape定位超时，未产生新样本或产品更改。

UTC02:01:02.946冻结151文件，原始/LF SHA256均记录。固定前台1280x720/DPR1.0000000447034836、同AC/性能方案/120Hz。12组180帧预热p50均8.3，三版本040/c685/vf4a的dev+preview standard+twelve六轮正反72条；首批dev standard对040+16.85%触发唯一确认72条。确认对040+6.81/+2.10/-8.41/+4.78%，对c685+7.45/-4.08/+1.58/+1.71%；首批不利及所有离群值保留，历史风险不关闭。冻结后源码零改，未继续采到通过。

默认生产已恢复且无vf-metrics/vf-startup/vf-attribution；六端口5181–5186关闭、浏览器视口/可见性恢复与tab关闭；保护路径零diff、engine0.16.0/content office-2不变。新检查点及状态/规划文档明确候选规范、完整映射、局限与复审门禁。只修剪新日志行末/文件尾空白以通过diff检查，不删失败事实或原始样本。两个本地提交后暂停待Gemini，不push/部署/付费调用、不扩资产或新玩法。

交付证据脚本首检误把文件控件可达性的DOMRect对象当作含scrollWidth的滚动指标，导致noHorizontalOverflow假阴性；初检JSON保留。限定仅统计有数值scrollWidth的观察后通过，未修改任何产品源码或原始交互数据。

VF4-A固定实现 d3e0c87d96bf4fe3baa77ab745163d8baa9ca052；实现提交前staged diff --check通过，151文件固定Git blob的LF哈希与冻结清单一致，保护路径零diff。独立记录提供vf4a-handoff及vf4a-d3e0c87-gemini-prompt，明确归因/试点/性能/保护审查及必须回交Codex完整执行Prompt。本记录不改产品实现，双本地提交后暂停，未push。

2026-11-13 VF4-C / 阶段2本地工程验证完成：用户已允许Stage B最小解析契约调整。八进阶版本使用原部件派生独立SVG，基础/未知/跨角色版本保留原图回退；原AI Village目录与partner-profile.tsx零diff。公共场景改为两排避脸与底栏，后续章节空闲角色避开基础/标准桌面，名牌按实际面部边界避让。7背景原样复用；lounge-4保留不可达，证据覆盖chapter0–4。最终冻结批次112场景+384固定相位姿态+224真实双工位坐姿+128版本档案=848配置，四视口×双语×双主题；28真实面部点击，汇总失败0。41文件333测试、完整构建与git diff --check通过。详见docs/VF4C_CHECKPOINT.md及仓库外../commission-checkpoints-20261113/vf4c-final-verdict.json。不是独立复审PASS或完整Visual Freeze 1：新增SVG17,181,555字节，完整冷缓存/驻留/输入/字体/离线门禁留待紧接的阶段3。旧等待Stage B授权段落已被本次用户“允许”解除。


2026-11-13 委托后续阶段3 BLOCKED/HOLD：阶段2本地检查点为 1745653315e0fc50e50e8fbbfbbad8bf16611190（848配置、28真实点击、41文件333测试）。其隔离构建完成三版本×两场景×六轮首批36+唯一确认36冷HTTP缓存样本，共12,960帧/432次点击；确认批四人/十二人assetsReady对c68541d为+19.67%/+126.96%，输入与主机负载亦波动，不能可靠归因或声称最小修复闭环。早期上中位值触发确认的统计偏离、全部原始不利数据均保留。清理时发现工作区由另一工作流提交6fd5fe67537c03dbe70071094a34c025c181fd54，Stage B/PWA已变化；本轮完整保留该提交，1745653证据不能验收新HEAD。详见 docs/VF5_CHECKPOINT.md、仓库外 ../commission-checkpoints-20261113/vf5-performance-hold.json。当前委托阶段3停止，待固定新基线与受控性能复测窗口裁决；未继续阶段4。长会话、完整离线包assetsReady、200%系统字体、SW全分支、UI-OFFLINE-01仍OPEN/HOLD；真机软键盘、物理读屏器、真实DSH安装继续OPEN/HOLD。独立Art-Batch记录的“继续Batch 2”不表示本轮已解除阶段3停止条件。

阶段3停止检查点验证：在保留6fd5fe6的当前工作区运行 pnpm check，41文件334测试及类型/lint/Web/DSH构建通过；git diff --check通过。仅新增/更新状态文档，无业务源码修复。本轮自启5184、5185、5187、5188、5189端口均关闭，测试浏览器tab关闭、viewport重置、可见性恢复；未终止其他工作流进程。README/workflow/lock/scripts/packages/dialog/partner相对本轮基线零diff；初始7委托文件与README/workflow哈希另行核对。本轮未push、部署、付费API或拷入参考截图。

2026-11-16 Art-Batch 5：完成14项素材（4张Stage B、4张章节横幅、4张财务图标、揭幕舞台与火漆底章），14份原始PNG母版和14份WebP副本归档于art/art-batch-5，运行时总计701618字节。四张立绘分别传入grok/glm/minimax/seedance原版头像，记录参考SHA256；全部母版/运行时尺寸、字节、SHA256、alphaRange及实际参数在manifest.json。母版逐字节保留；横图工具实际输出1672×941（近16:9），运行时等比居中fit为严格640×360或960×540。透明图按完整画布等比缩放补边，立绘至少8%、图标/章至少12%，alpha均0–255，全部尺寸/体积上限通过。

模型偏离经用户本会话明确许可：允许内置生图并如实记录未知后端。实际调用OpenAI built-in image_gen共14次；工具未暴露准确模型版本，不声称已核实gpt-image-2.6。提示词见art/art-batch-5/PROMPTS.md；角色参考许可仍依ai-village/LICENSE.txt，不重新授予第三方权利。

仅扩展character-profiles.ts与generated-art.ts纯路径映射，Stage B清单补至12条；原内容版本、*.base及非法版本继续回退原头像。新增chapterBannerArt/projectCoverArt/financeArt/ritualBackdropArt/stampSealCrestArt；souvenirIds/eventArt/softwareArt原样保留。同步vf2/vf4c/package-verification测试：12源图与输出哈希、离线预缓存、运行时副本、分类体积限制、映射和回退均覆盖。完整pnpm check通过42文件343测试、严格类型/Lint及Web/DSH构建；git diff --check通过。14图执行者目视检查未见可读文字、数字、真实品牌水印、多肢或头饰裁切，透明背景/边距实测通过；不冒充独立美术复审。

相对入场fbaa075，packages/**、content/**、ai-village/**、office/**、Art-Batch 1–4所有既有图片及UI组件/CSS全部0 diff。未修改经营规则、存档或回放输入；没有另行声称重跑2652步自然长局。既有VF5/Visual Freeze HOLD不变。本地提交，不push或部署。仓库外检查日志与预览：../batch5-check.log、../batch5-review.png；首次普通沙箱导出被拒绝，获执行权限后成功，未替换旧资产。

2026-11-17 experience31 C0 preparation: 663071a756532a47cecaa47f71d59b8b90bd4a1f; isolated experience-core-wave1; final pnpm check 46/404 plus types/lint/build PASS; diff check PASS. Not H1 frozen or B-W1a release. Evidence ../commission-evidence/experience31/c0/663071a756532a47cecaa47f71d59b8b90bd4a1f/check-3.log; remaining scope docs/experience31/track-b.md.

2026-11-17 experience31 revision2 implementation 424045da7bfa0ddcff10f190ec5d869be5ab699e: pnpm check 47/427 PASS; staged diff check PASS after EOF fixes; full records docs/experience31/track-b.md. CPU diagnostics and retained generator failure in ../commission-evidence/experience31/c0/424045da7bfa0ddcff10f190ec5d869be5ab699e/. No H1/H2/H3 release.

2026-11-17 W1 service release 7a9f3df6f120fd8fac1c955580cc70f934a6ff03: 49/436 check PASS, 948-state preview purity + 224 no-event + 486 controlled cases, learning/receipt reconstruction, two samples 95856 bytes. Evidence ../commission-evidence/experience31/w1/7a9f3df6f120fd8fac1c955580cc70f934a6ff03/. H2/H3 not accepted; W2 next.

2026-11-17 W2 bda560cbc097d535d8462f92d6ac2a497e9e6cec: pnpm check50/444 PASS; candidate/duo/capacity/finance service and migration matrix; evidence ../commission-evidence/experience31/w2/bda560cbc097d535d8462f92d6ac2a497e9e6cec/. Integration gates still open.

2026-11-17 W3 narrative ee0c04a66b1faa731f712d5a9bbf0db133ebba87: pnpm check51/451 PASS, staged diff check PASS, seven new content tests including both natural-trace imports; no test failures. Evidence ../commission-evidence/experience31/w3/ee0c04a66b1faa731f712d5a9bbf0db133ebba87/check-1.log. A UI and six gated images still outstanding; H5 incomplete.

2026-11-17 B preflight 244018cfae492cf1196299d0fbd967f32c9b805e: check51/452 + staged diff check PASS; original activity test harness failures and offline baseline cache miss preserved, fixes/fallback documented. Three baseline saves byte-identical after import; nine corrupt/incompatible variants reject without identity loss. Protected paths zero diff. Independent integration/experience31 staged with B; no final A integration or main merge. Evidence ../commission-evidence/experience31/w4-preflight/244018cfae492cf1196299d0fbd967f32c9b805e/.

2026-11-17 Complete Art-Batch 7 29ee4781d2d637faf963e13cc652842f62b6b482: eight assets 458174 bytes, 8 PNG masters/8 WebP runtimes, six builtin image_gen calls after A APPROVE, unknown model recorded. Exact prompts and original source filenames retained, originals/runtimes visually reviewed, dimensions/hashes/offline budgets pass. pnpm check51/452 and staged diff check PASS; evidence ../commission-evidence/experience31/art-complete/29ee4781d2d637faf963e13cc652842f62b6b482/. A six-asset final viewport checks and H4-H6 still open.

2026-11-17 B b204a0770e16e8ceea2048a46d8932404a9e04d2: manual-auto-load race contract regression and actual browser service profiling; B pnpm check51/453 PASS. Probe runs once, 3inputs x 2policies x 5warm+30record; worst observed service p95=84.3ms, max measured synchronous segment3.8ms, actual Worker + IndexedDB, byte equality. Not full app/Host/return-transfer acceptance. Integration H3 461/1 and H4 464/1 fail on stale A asset assertion; two P1 A load-path findings retained. Evidence browser-profile/b204a0770e16e8ceea2048a46d8932404a9e04d2 and integration-h4/7d8843d...; no main merge or weakening of failures.

2026-11-17 Receipt-assessment checkpoint (fixed SHA recorded next): B compatible optional assessment preserves pre-delivery/rework quality and penalties; natural529/419 tests cover passed/failed/rework, next-phase quality reset and penalty reset, import reconstruction/nested detachment/canonical bytes. Focused projection3 PASS; full pnpm check51/453 PASS, protected path zero diff. Initial documentation diff check found extra EOF blank lines; normalized, retained failure note. A W3/I1-I3 merged at integration ecd9115585b12bb060879b7f38873f0a2ce13313, check52/468 PASS. New external I4 regression FAILS (actual84.96/displayed0); A-owned UI consumer fix required. Raw integration check/audit/setup failure under integration-h5/ecd911...; B logs receipt-assessment/precommit to be copied under fixed SHA. Main/Host restriction/VF5 HOLD unchanged; no push/deployment.

2026-11-17 Registered B receipt release 0912342ac296e888f1d2fb7af526069953b20d2f; evidence receipt-assessment/0912342ac296e888f1d2fb7af526069953b20d2f/. Integration 8d7dcc1fc6aa8e2c1146df7926c8dc0c46c7ca91 merges this release after A0cd7f5a and passes full pnpm check52/468 plus diff check. Supplemental actual-A payload audit still FAILS1 (receipt84.96 vs display0); retained separately, no false all-gates-green claim. Journal history audit found no displayed quality fields. Published B handoff with exact SHA/compatible API/repro and A consumer requirement. Main unchanged, no A-owned edits, no push/deployment.

2026-11-17 Final integration6e8e84804fc5bfd55d3b181a94b9448d940b4f7c: merge A66849a9/c8cf69f; full pnpm check52/469 PASS and unchanged external I4 audit1 PASS. A20configs/faults/art records inspected; recheck34 samples includes30 at768px, all4 language/theme combinations repaired. B final-SHA real Worker/nativeIDB5+30 transport plus50-command controlled queue5+30 PASS; canonical auto/backups match, syncmax3.3ms, savep95max52.9ms, returnp95~0.10ms, queue latestcommitp95 53.7ms. Bootstrap first-warmup hang retained/fixed before sampling; testDBs cleaned,4219/4220 stopped. Protected paths/diff check PASS. final-integration.md records scoped H1–H6/EXP status, evidence and Host/VF5 limits; local main merge eligible, no push.

2026-11-17 Local main merge acb2dab6d7345ba698e19b0b37a3ec5ee05c7ea3 completed after integration4608c4a/verified6e8e848; tracked tree identical. Main offline frozen install already-up-to-date, pnpm build PASS, offline package verification6 PASS. Initial pnpm temporary-file sandboxEPERM retained then fixed by authorized permissions; no dependencies/source changed. Full integrated52/469 and original I4 audit PASS referenced, not falsely relabeled as a second main full-suite run. Main release SHA recorded separately; Host/VF5 holds retained, no push/deployment.


2026-11-18 closure/experience31-visual：基线06aebde / 实现3ec1908（含6f27926），本轮无产品实现改动。离线安装与pnpm check53/474 PASS，git diff --check通过；独立生产桌面/390px全圈及DEV故障注入等补验归档commission-evidence/closure-1117。VF5 36+36相对门槛仍HOLD，Tier扩展诊断1008组仍需A时序/层级，详见docs/visual-closure-20261118.md。所有本轮4241–4248服务已停止、测试页关闭、视口恢复；独立origin可丢弃浏览器数据保留供续测，不声称清空。Windows设置未改，DSH未安装候选。用户明确延期真机触摸。仅文档checkpoint及已验PM-01本地合流，未push或部署。

2026-11-18 主线快进843e0e5完成；干净SHA运行package-playtest，Web/DSH重建PASS，verify-playtest核验819文件PASS。记录见docs/experience31/closure-merge-record.md。未发布/安装，视觉门禁仍HOLD。

2026-11-18 用户批准后实际安装843e0e5候选：819文件复验PASS；DSH0.2.2-rc.1原生安装器因engines.dsh=0.2.1-rc.5拒绝。未启用、未绕过版本保护，无游戏保存/冲突等真实宿主验收。REA静态清单及认证路由核对归档commission-evidence/dsh-native-1118；仅文档更新，无产品源码变化，未重复旧完整测试。


2026-11-18 visual-independent-1118：主线3489b3c实际pnpm check53/474 PASS，仓外编译探针与原生指针验证基础桌透明/实色及布局保存刷新恢复。原生系统reduced=true镜头10941帧8次变换；受控动画6725帧113次变换，最大差<0.0005，零超0.001；后者不作为正式性能样本。首个探针rootTarget未初始化异常保留并加守卫重验；首构建EPERM后授权成功。系统字号无可操作窗口，未改设置。维持Gemini A修复分工，无产品实现修改；DSH用户暂缓，真机触摸延期。测试页关闭/视口恢复/已核实Node24240及10352停止，独立origin测试数据保留。报告与Gemini交接更新；VF5原失败及环境证据限制保留。


2026-11-18 Gemini视觉收尾独立复验完成：交付d389b34a/实现735b0aec，保护路径零diff，pnpm check54文件479测试PASS。新发现VC-R1/P1：stand过程中重复sync会中断起身，导出函数及真实createWorkshop均复现约47px脚底跳变。VF5正式36+唯一确认36采齐，无>=250ms帧/visibility变化；确认相对c68541d四人帧p95+94.19%、四人输入+34.05%、十二人输入+60.53%，继续HOLD，禁止该SHA第三批，600s未启动。修正elapsed相位后的1152组Tier几何检查通过，原型包络可作沙箱参考，不需重画、不接生产；不能替代时序验收。A3原生命中/保存刷新/键盘遮罩/Bark/相机抽检PASS。未合流任何A实现，主线产品保持51c50b6对应内容；本轮仅文档记录。DSH暂缓、真机触控延期、200%字号及真实完整动态仍HOLD。详见visual-review-codex-20261118.md及GEMINI_VISUAL_REWORK_PROMPT_20261118.md。

2026-11-18 Track A第二次独立复验：冻结5af83704/交付088e4b11，保护路径零diff、历史295项哈希一致、pnpm check54文件482测试PASS。VC-R1旧轨迹及真实GLM重复同步零跳变，VC-R3 1152样本/72实际相位、A3正常交互PASS。VF5可见IAB正式36通过、确认0；候选/基线各605秒60窗口长驻通过，无降频/可见性变化，限实际reduced-still分支。新发现VC-R4/P1：secondary-panels一次503后失败Promise永久缓存，委托重开仍空白、保存入口modal=open却无dialog，Escape不能解除；仅刷新恢复。合流HOLD，未合入A产品，仅文档检查点；维持Gemini返修/Codex验收。DSH暂缓、200%字号、真机触控、真实系统完整动态、Tier正式接入/整体Visual Freeze仍HOLD。详见visual-rework-codex-20261118.md及GEMINI_VISUAL_LAZYLOAD_REWORK_PROMPT_20261118.md。

2026-11-19 Art-Batch 8 使用内置 image_gen 透明输出，留白返工后重建身份链，专注火焰和代码微粒分别重刷。运行态站、走、休高 400px，工位高 348px，脚底均为 y480，鞋底水平质心误差小于半像素。Pillow 解码检测到站姿眼部一个量化纯黑像素，导出时校色后复验通过。重复导出的 43 个批次与 public 文件 SHA256 一致。pnpm check 通过 53 文件、476 测试。

2026-11-19 Codex独立复验443cd699/303815b8：候选完整check54/486通过、429项历史/来件哈希一致、保护路径零diff。VC-R4旧链路及事件/破产首次加载恢复、UI引导关闭重开、保存告警保留通过。VF5可见IAB正式36通过，确认0；候选/基线各605秒60窗口长驻通过，限系统reduced-still。允许本地合流，无Codex改写A产品源码。严格页面内Tab循环仍需改善（本轮观察到原生dialog边界转移至浏览器焦点，无背景控件误入或软锁，P2）；真实完整动态、200%字号、真机触控、DSH、Tier正式接入及整体Visual Freeze继续HOLD。详见visual-vcr4-codex-20261119.md；合流SHA另记。

2026-11-19 Art-Batch 9 从 5f5efa7 开工。斜背稿重刷 4 次，定稿与站姿在 400px 等高时上方 45% 宽度为 226/235px，脚底 y480，质心 x255.97724。十张 FX 四边净距均至少 16px。11 张 WebP 解码后可见纯黑像素为零。复跑导出，批次与 public/art/chibi 文件哈希一致。完整 pnpm check 通过 55 个文件、493 项测试。

2026-12-25 · M6 [R11 修订](../harness/m6/R11/12fddfe/followup-01/summary.md)，从 12fddfe 复现原实现并修订。定向 43、全检 648、四组布局通过。旧矩阵与回放无差异，core 5,968,855 B。

2026-12-25 · M6 [R11 固定修订 a3f3ae6](../harness/reviews/m6-r11-a3f3ae6-packet.md) → [R12 证据](../harness/m6/R12/a3f3ae6/content-01/summary.md)。独立加载、51 项定向、699 项全检和三端输入通过。活动内容与离线资源未变，core 5,968,855 B，剩余 31,145 B 至观察线。[S4–S7 双语样例](../harness/m6/R12/a3f3ae6/content-01/cards-final.md)。R13 未启动。

2026-12-25 · M6 [固定 R12 004d9b2](reviews/m6-r12-004d9b2-packet.md) 的 [本地复验](m6/R12/004d9b2/record-01/verify.log)通过。pnpm check 699 项，追加严格类型检查通过。三端及回放、清单、四段探针和提交前一致。

2026-12-25 **R12 审查修订通过。** 独立来件通过 004d9b2。已修正字段隔离、计价边界与双语排版，53 项定向、701 项全检通过。下一步 R13 领域交易，生产开关关闭。 [证据](../harness/m6/R12/43c14ca/followup-01/summary.md)。

2026-12-25 **R13 第一步领域交易与保底通过本地检查。** 交易、时钟、两期邀请与合同生效已接入，生产关闭。下一步为原版验证与迁移。 [证据](../harness/m6/R13/b5fc7bc/transactions-01/summary.md)。[入口 b5fc7bc](../harness/reviews/m6-r12-b5fc7bc-packet.md)。

2026-12-25 **R13 第二步原版重演与显式 v2 转换通过本地检查。** 两版各五条真实格式合成档通过复现。Chrome 离线四组与 Node 一致。728 项通过，迁移闭包 933,056 B 全延后，核心 6,072,495 B。下一步为第三步平台与旧竞标入口核对，生产仍关闭。 [证据](../harness/m6/R13/5c2a8e3/migration-02/summary.md)。[入口 5c2a8e3](../harness/reviews/m6-r13-5c2a8e3-packet.md)。

2026-12-25 **R13 第三步平台候选通过本地检查。** 候选前缀 1,031 项逐步相等，入城首公告独立对照。731 项通过。下一步串行复核 T4-R01-06，Web 入口单独提交。生产关闭。 [证据](../harness/m6/R13/443fd8f/platform-03/summary.md)。[入口 443fd8f](../harness/reviews/m6-r13-443fd8f-packet.md)。

2026-12-25 **R13 第三步 Web 旧竞标入口独立回退点。** 六组中英文 Chrome 验收与 731 项全检通过。下一步串行核 CLI，未启用生产。 [证据](../harness/m6/R13/c3a494e/web-gate-03/summary.md)。[入口 c3a494e](../harness/reviews/m6-r13-c3a494e-packet.md)。

2026-12-25 **R13 第三步 CLI 分流与候选集成本地通过。** T4-R01-06 已在 Core、Web 与 CLI 分流。735 项全检和三端包清单通过。下一步固定候选供独立审查。 [证据](../harness/m6/R13/5c3c7ba/cli-gate-03/summary.md)。[入口 5c3c7ba](../harness/reviews/m6-r13-5c3c7ba-packet.md)。

2026-12-25 **R13 候选 [098abb6](../harness/reviews/m6-r13-098abb6-packet.md)已完成三步本地验证，等待 T4 独立复核。** R12 来件已按 [b5fc7bc](../harness/reviews/m6-r12-b5fc7bc-packet.md) 修订。固定候选全检 735 项，三条旧轨迹、两版旧档离线重演和中英文旧竞标关闭检查通过。生产保持 office-2。X04 核心 6,088,010 B，候选内存构建 6,103,774 B，旧版闭包计入核心 0 B。两者均超过 6 MB 观察线且低于 8 MiB 硬线。未启动 R14。

2026-12-25 **R13 审查修订。** 098abb6 收到 HOLD。1 项 P1 与 4 项 P2 有反例和修订，P3 已校正文档、分步预览与排序，体积跟踪归 R15。36 项定向、748 项全检通过。下一步在新提交复验后接 R14 显式 full 入口，Web 默认保持 office-2。 [证据](../harness/m6/R13/21f3193/followup-01/summary.md)。[入口 098abb6](../harness/reviews/m6-r13-098abb6-packet.md)。

2026-12-25 **R13 [b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md) 固定提交复验。** 748 项全检、36 项定向、两版离线迁移、三端兼容和旧入口隔离通过。按来件与用户指令进入 R14，在显式 full 配置使用新版城市规则。Web 默认仍为 office-2。 [实测](../harness/m6/R13/b0fa06b/record-01/summary.md)。

2026-12-25 **R14 完整战役命令行通过本地检查。** 在 b0fa06b 复验后以 `sim:city play/replay --profile full` 启用 office-2-city-v2。旧入口保留加载前缀。四条轨迹、110 条命令在 Node 与隔离 Chrome 对齐，58 项定向、760 项全检通过。[试玩与重放](../harness/m6/scenarios/README.md)。Web 默认、DSH、五策略与历史门禁不变。未启动 R15。 [证据](../harness/m6/R14/eb1a0a4/cli-01/summary.md)。[入口 b0fa06b](../harness/reviews/m6-r13-b0fa06b-packet.md)。

2026-12-25 **R14 [719efa2](../harness/reviews/m6-r14-719efa2-packet.md) 固定提交复验。** 760 项全检、58 项定向、四条 CLI 轨迹的 110 条命令在 Node 与 Chrome 逐步比对通过。两版来源均保留原始前缀。[试玩与回放入口](../harness/m6/scenarios/README.md)。本地检查点完成，下一张为 R15，尚未启动。生产 Web 仍用 office-2，G1 未判定。 [实测](../harness/m6/R14/719efa2/record-01/summary.md)。

2026-12-25 **R13 修订和 R14 收到独立 PASS，三项 P3 已修订。** 来件覆盖 b0fa06b 与 719efa2，无 P0–P2，原 HOLD 全部关闭。完整战役的派遣简写支持到六人，领域照常判定资格。新增输出预检和中文反馈。17 项 CLI 与 763 项全检通过。X04 留在 R15。 [证据](../harness/m6/R14/fd95b28/followup-01/summary.md)。[入口 719efa2](../harness/reviews/m6-r14-719efa2-packet.md)。

2026-12-25 **R14 [01fef42](../harness/reviews/m6-r14-01fef42-packet.md) 固定提交复验。** 三项 P3 定向复验通过，完整战役仍与旧入口隔离。下一张 R15。 [实测](../harness/m6/R14/01fef42/record-01/summary.md)。

2026-12-25 **R15 独立 Web 城市闭环本地验证通过。** 第 2 章起通过园区或原委托工作台进入名册。已核尽调与跳过、投标、听证、签约派人、交付回信、落标和拒签。两版旧档受保护。766 项全检、102 项定向通过，离线成功路线与 CLI 逐命令一致。R16 未启动，G1 未判定。 [证据](../harness/m6/R15/4d521b0/web-01/summary.md)。[入口 01fef42](../harness/reviews/m6-r14-01fef42-packet.md)。

2026-12-25 **R15 [2c0fc67](../harness/reviews/m6-r15-2c0fc67-packet.md) 固定提交复验。** 766 项全检、102 项定向及四条 Web→CLI 路线通过，双版本旧档保护和离线重演通过。独立 Web 核心 6,177,191 B。待独立复核，R16 未启动，G1 未判定。 [实测](../harness/m6/R15/2c0fc67/record-01/summary.md)。

2026-12-25 **R15 视觉风格止血修补与 R16 视觉范围登记。** 仅修 Web 表现层（`city.css` 全量迁入 `@layer ui2-modules` / `ui2-responsive`、修复 `.metro-invite` 浅色白底白字 1.11∶1 → 13.18∶1、统一暖胡桃/米纸/黄铜顶栏与入口、恢复 VF2 无衬线标题与 VF-05 双环焦点、补齐公开报价人民币换算与 `ProtectOriginal` 主/危险按钮层级），零规则与美术字节改动；同时将零字节既有美术复用与紧凑双层顶栏收口纳入 R16。`pnpm check`（79 文件 766 项）、`links.mjs`（600 条链接）、`layout.mjs`（108 格）、`sizes.mjs`（36 格+E06）、`browser.mjs`、`migration.mjs`、`journal.mjs` 与 `graph.mjs`（core 6,180,439 B，旧引擎核心 0 B）全部通过。

2026-12-26 **G1 工程复验**。按 [D082](../docs/DECISIONS.md) 豁免真人试玩。04748e1 对应产品 5692ff4，768 项全检、75 组历史矩阵、四组浏览器对抗、四条 Web→CLI 路径、108 格布局通过。旧规则闭包 933,056 B 全部延后。独立审查单列。

2026-12-26 **G1 [2a11c61](../harness/reviews/m6-g1-2a11c61-packet.md)**。依据 [5692ff4 独审](reviews/m6-r16-5692ff4-t4.md) 与 D082，G1 工程 PASS。P0/P1 为零，新增 1 项 P2、2 项 P3，报价回显归 R31、头像重试归 R21、对比度记录已校正。进入 R20。

2026-12-26 **R20a · 扩展内容表**。city-v2 以独立输入扩展原切片，校验六客户、四同行、三街区、双语回信和经营参数。20 项新反例先失败，接线后两套 E01 共 60 项通过。沙箱内 DSH 回环 EACCES 三项，授权复跑 pnpm check 全部 788 项通过。尚未切换 Web 或 CLI 默认内容。

2026-12-26 **R20a [2ba3521](../harness/reviews/m6-r20a-2ba3521-packet.md)**。规则指纹 182fd13d0badf261b310644525e73f76c1ac15264ff3e2ee9d5f5832d1900f00，office-2-city-v3 独立输入。60 项 E01 与 788 项全检通过。

2026-12-26 **R20b · 市场与履约**。入城及三个不同时点的 112 槽预告与公告、四家同行封存、外区维护、压力、客户拜访和同行调研、三种固定来单接入独立内容。13 项市场测试、严格类型和 801 项全检通过。139 入城原探针误限所有在手维护单合计一份，已按自然周核对每周唯一来源。生产入口仍为切片。

2026-12-26 **R20b [5853b03](../harness/reviews/m6-r20b-5853b03-packet.md)**。从 126、139、140 槽运行各 112 槽，核对预告、负载与投标封存。4/40、10/40、10/80 合同违约净扣 99.60、267.68、133.84。13 项市场用例和 801 项全检通过。

2026-12-26 **R20 · Web、CLI 和旧档验证切换至同一规则**。独立 Web 与 full 入口启用 office-2-city-v3，DSH 沿用 office-2。老版本显式转换的两种目标同步，原切片严格拒绝。4 条合成路线共 110 步在 Node 与 Chrome 159 逐命令一致。801 项全检通过。R21 接三街区和多类情报。

2026-12-26 **R20 [8d38153](../harness/reviews/m6-r20-8d38153-packet.md)**。31、18、19、42 步四路合计 110 步，Node 与 Chrome 159 一致。全检 801 项。市场原始记录见 R20b。G2 待 R21 与独审。

2026-12-26 **R20fix · 分包履约也能获直签**。如实归档 8d38153 的 T4 HOLD 和 5 项反例。补上非公开履约来源、无样机余量、同行客户信任、休整周补助及隐藏消息测试，全部通过。Chrome 159 与 Node 逐步重放 110 步一致。首次全检遇 CSP 用例 5 秒超时，单跑 1.05 秒通过，错开 Chrome 后原阈值 805 项通过。G2 待 R21 及复审。

2026-12-26 **R20fix [91ab3f4](../harness/reviews/m6-r20fix-91ab3f4-packet.md)**。805 项全检、三组 112 槽和四路 110 步回放通过。原 8d38153 HOLD 保留，G2 待 R21 独立复核。

2026-12-26 **R21 · 三街区、名册与来信**。保留工作台与四个小院锚点，按实际裁剪计算路牌。中英、明暗、无图、键盘、619/620、双报告、封存价回载、头像恢复、离线与 503 重试通过。修复名册折叠按钮仍有布局矩形，补入展开态后 126 格及 4/12 人 36 格通过。原测误把初见名册当全量，按初见 2+2、揭榜后 6+4 分开核对。构建换文件时一次加载超时，固定产物重新验证成功。核心 6,255,604 B，新增美术 0 B。805 项全检通过。

2026-12-26 **R21 [491684f](../harness/reviews/m6-r21-491684f-packet.md)**。805 项。Chrome 159 中英各 9 视口 × 7 状态，纯色正文最低 4.97∶1，另验 4/12 人 36 格与接拒保底。路牌在 620×800 为 108×46，619 和无图隐藏。冻结价 900‰ 读档不改价。离线签约履约、首次 503、拒签、落标与 546 步自然回放一致。核心 6,255,604 B，延后 11,799,198 B。模拟视口不能代替真机。

2026-12-26 **G2 · 独审与 R21 修复**。T4 对 R20 修订 91ab3f4 为 PASS，R21 初版 491684f 为 CONDITIONAL PASS，无 P0/P1。按状态归档并合并同标待办，记住名册来源、展开项与取消前焦点，修复第二单双语部署说明。T0 对三条 UI 反例、126 格、离线履约与自然局回放复验通过，核心 6,256,704 B。805 项通过。G2 通过，R20-F01 开发档差异依 D083 在 R30 升版关单。

2026-12-26 **G2 [b34593e](../harness/reviews/m6-g2-b34593e-packet.md)**。T4 于 91ab3f4 给出 PASS、491684f 为 CONDITIONAL PASS。T0 补验 R21-T4-01~03 的名册去重、机构焦点、取消焦点和茶饮文案，126 格与 805 项通过。保留开发版本 P2 负例。

2026-12-26 **R30a · 条款素材和效果白名单**。新增独立 office-2-city-v4，三档、61 价、六张公告硬线、证据和条件题、三期维护与两期短片及两张独立接力模板。旧抽池不动。校验错位、越界、越权效果、金额溢出及双语键。严格类型、17 项专项和 822 项全检通过。正式入口仍为 v3。

2026-12-26 **R30a [4a51638](../harness/reviews/m6-r30a-4a51638-packet.md)**。规则指纹 05e0f910380903ebe0bc66f634fc8149ac2fedf059d83da4bace9ff79caa9d95。独立入口 17 项、全检 822 项通过。

2026-12-26 **R30b · 样机、价格与情境答辩**。仅在独立 v4 规则启用轻量、深验、800–1400‰ 步幅 10、公开软区间共同低价线、1–3 问与锁定预付。三种定位 × 三档、范围危机、出席、书面收尾、真实证明、变更预付、读档前兼容基线均通过。初次新增测试的独立严格类型检查发现预览细项推断丢失，已显式声明并通过复验。18 项专项和 840 项全检通过。

2026-12-26 **R30b [28743af](../harness/reviews/m6-r30b-28743af-packet.md)**。18 项通过，原始样机、锁标、危机、答辩与资金逐步对照。840 项全检。生产切换待分期与 CLI 同步。

2026-12-26 **R30c · 多期履约与同行排程**。全检 846 项、严格类型和 6 项分期用例通过。各授予时点分别演算，三期 20 WP 基础峰值 66.67%，第二期再占 20 则 133.33% 拒投，成本只算 60 WP。首测修正夜间并列最早授予 146 和市场记录取值路径。三期履约实际 140 预付 212.48、145 收 849.92、173 和 198 各收 1062.4，第二期返工，信任只增一次。双期控制评审验证二期违约不追回首期，另验单期接力。

2026-12-26 **R30c [a2a5c82](../harness/reviews/m6-r30c-a2a5c82-packet.md)**。846 项通过。实际三期收款总计 3187.20 元，第二期返工基数 20 WP，履约加信任一次。另验两期违约与 4/20 单期分包。

2026-12-26 **R30 · 条款进入独立 Web 和 CLI**。正式入口启用 office-2-city-v4。显式转换目标同步，R20-F01 旧开发快照在 Node 与 Web 均于重放前 INCOMPATIBLE_SAVE。CLI 标准简写不变，可指定 concept / deep。Web 按公开题库答题，候选版本增加独立预览。114 步逐命令同局，两版 0.16 转换及第二轮中途续档通过，全检 848 项。Web 档位、精细报价与分期解释交 R31。

2026-12-26 **R30 [85e7a12](../harness/reviews/m6-r30-85e7a12-packet.md)**。848 项通过。Chrome 159 和 Node 重建 32、19、20、43 步，计 114 步，v4 指纹 05e0f910380903ebe0bc66f634fc8149ac2fedf059d83da4bace9ff79caa9d95。R20-F01 合成反例在两端明确拒绝。

2026-12-26 **R31 · 三档投入、报价与答辩签约页**。全检 848 项通过。双语 85 步中试算不改状态，三问同槽出席只扣一次，刷新重建出席人。第二期预付为零。另测 52 步夜间无人书面回复、拒签与离线。初测将 850 快捷档误当 900，改为键盘精调，窄屏滚动栏改用实底。R30 只读审查指出自选本地履约约束丢失，G3 等待修复与复核。

2026-12-26 **R31 [867c471](../harness/reviews/m6-r31-867c471-packet.md)**。全检 85 文件、848 项通过。Chrome 159 中英文手机与桌面 85 步及无主讲 52 步与 CLI 哈希一致，144 组合布局未见溢出。报价总额 1822.68 元，预付 182.27 元。目录、离线与尺寸探针完成于滚动栏改为实底前，改后重新核过布局与谈判。G3 仍待 R30 修复和两轮审查。

2026-12-26 **R30fix · 本地承诺和分期预算**。85e7a12 独审 HOLD 已归档。以 41 号合成局先复现 R30-T4-01，再验证信任 50 的首派、换队、换期改云均被拒绝。另修每期预算、离线证明与题目上限。按 5 分重排提示后修正旧断言，临时宿主 5 秒超时一次，原样重跑通过。全检 850 项。Chrome 159 布局、85 步双语与 114 步跨端通过。G3 待复核。

2026-12-26 **R30fix [7afac76](../harness/reviews/m6-r30fix-7afac76-packet.md)**。全检 850 项通过。office-2-city-v4.1 启用。初派、工作后换队、下一期均不能改用云端。Chrome 159 与 Node 114 步、三问和布局通过。原版反例、两期预算与现金记录见 R30/85e7a12/t4-01。

2026-12-26 **R31fix · 分期真实状态和顺延承接**。867c471 独审条件通过，2 项 P2 已修。区分待派、待续、执行、验收、交付、违约及后续取消，分别展示初选与已公开顺延方。全检 850 项。双语 120 步交付、100 步违约、86 步拒签与 99 步超时和 CLI 一致。审查曾在保存中强刷回退末条，待保存完成重建一致，保留为写入时窗风险。

2026-12-26 **R31fix [cb1e516](../harness/reviews/m6-r31fix-cb1e516-packet.md)**。850 项通过。85、103、119、120 步分别记录待派工、等待开工、待验收与两期结清，另验首期失败取消后期、拒签与超时公示顺延方。

2026-12-26 **G3 · 商业合同工程验收通过**。[7afac76 领域](../harness/reviews/m6-r30fix-7afac76-t4.md)与 [cb1e516 界面](../harness/reviews/m6-r31fix-cb1e516-t4.md)经两名授权只读子代理独立复核通过。R30 1 P1、1 P2、2 P3 与 R31 2 P2 均关闭。主树 850 项通过，独立复核 65 和 53 项，两套探针对照。保存中强刷可能丢最后一条未落盘命令，保存完成后通过。G5 待设备与正式采样，真实 DSH 未验。下一步 R40。

2026-12-26 **R40a · 双语留言与两类证据目录**。新增 city-v4 规则与译文，仅独立 loadLivingCityContent 加载。两版千问、四条短故事、两类证据和五种方向。六标各属一族，故事和规则无可执行内容，普通委托、研发、搭档条件未改。全检 862 项。生产仍在 office-2-city-v4.1。

2026-12-26 **R40a [188731c](../harness/reviews/m6-r40a-188731c-packet.md)**。86 文件 862 项。拒绝 11 种错误内容，载入新规则后可用两族各 3 个模板。独立入口 office-2-city-v5 规则指纹 82a37d8e92c5b655e6e22cfda96d28a8b2b2a995c2497767a53b242d47cafe1a。

2026-12-26 **R40b · 留一张靠窗的桌子**。周内首次符合条件的傍晚分享未调查的本地社区公告，忙碌、外出、疲劳或没有后续工作槽均不发。三种答复仅改留言和公开历史，同一机会不重发，不扣精力、资源或好感。初测精力从 0 休息到 15 仍被推荐，改用既有 30 点分界。接好公开字段和 CLI 语法。全检 871 项。

2026-12-26 **R40b [b08b3f6](../harness/reviews/m6-r40b-b08b3f6-packet.md)**。87 文件 871 项，9 项留言对照覆盖休息、到期、已调查、精力与错误原子性。独立候选接入，正式入口切换时再核验同档双端。

2026-12-26 **R40c · 落标留证、有限复用和签约扣次**。按完成时的软件、合格线和实际证据冻结资格。已提交落标或最终履约才可授予。同源不刷新，异源至多两次。样机减量在首次正产出扣次，范围加项在签约重验后扣次，同一单不可兼用。原始质量 59.55 的样机即使投标加 5 仍无模板。全检 880 项。

2026-12-26 **R40c [35a9d65](../harness/reviews/m6-r40c-35a9d65-packet.md)**。88 文件 880 项通过。9 个资产测试验证两族落标留证、同源防刷、撤回、拒签、过期、违约，12→10 WP 停工不扣，40→42 WP 签约扣次，署约时再验耗尽。

2026-12-26 **R40d · 真实搭档补充证明**。按正产出留角色版本，完成时验证原搭档解锁与共同证明。两人现场出席才补充一句证据，一场一次 +1，总修正上限 6。单人、不同搭档、零贡献、书面和未解锁无加分。不改茶会、亲密度或正式共同交付。全检 884 项。

2026-12-26 **R40d [7ed0221](../harness/reviews/m6-r40d-7ed0221-packet.md)**。89 文件 884 项。蓝鲸和千问同组，概念稿仅蓝鲸产出，深验两人有贡献，答辩 4+2，消耗 2 人槽，搭档交付次数仍 0。

2026-12-26 **R40e · 实绩周报与五种可混合方向**。在真实结槽按休息谓词记录人槽，首周从入城时截断。按合约预付、尾款和违约退款计分来源现金流，普通委托的客户档不作机构身份。每周至多一条业务变化、一件伙伴小事，记录参与者与准时交付。仅总结五种方向，不改效率与结局。全检 890 项。

2026-12-26 **R40e [32b381d](../harness/reviews/m6-r40e-32b381d-packet.md)**。90 文件 890 项。安静首周 48 休息人槽，普通委托 1236.70 元，准时签约交付 1660 元、自动违约净损 498 元，拒签后不再以初选做周报。

2026-12-26 **R40f · 生活规则进生产与三路过章**。主入口、Web 目录和显式继承同步切换 office-2-city-v5。899 项全检通过，Chrome 159 与 Node 四线共 114 步一致。跨窗夹具初次漏保留事件目录，旧档已发现事件无法核验，改为仅禁触发；保底未出现的公开值为 null。升级后，旧胜标、城市重大履约、普通多期、禁自然单的保底均可过第三章。受控边界样本不作自然经营证据。

2026-12-26 **R40f [e7e9411](../harness/reviews/m6-r40f-e7e9411-packet.md)**。899 项通过。规则 ba54ea9018910556009273251ea2dbc6ac23599fdef68be67386d7c6a3376e7c，两端 114 步一致。9 项受控对照含实际两期普通单 149 槽达标、保底两期 169 达标、v2 继承后 +27/+28/+32/+55/+56 恢复、过期与在手保护。

2026-12-26 **R40g · 千问留言与工作室周报**。留言随群聊显示，可读后查看项目、留下线索或选择休息。深链保留项目版本，双语周报展示参与者、收支、休息人槽与工作室方向。全检 899 项，Chrome 双语窄屏及键盘路径通过。

2026-12-26 **R40g [2ef41aa](../harness/reviews/m6-r40g-2ef41aa-packet.md)**。91 文件 899 项。Chrome 159 留言三分支刷新后逐步核对 51/47/48 步，320/390/1280、双语、图像降级和键盘焦点通过。

2026-12-26 **R40h · 模板留存、复用和双人答辩**。研发、专长与原始质量门槛随档位展示，复用可在首次产出或签约扣一次，周报可追溯模板来源。展示真实共作搭档的补充证明。英文 320 px 首测单词折断，改为按容器宽度纵排。899 项通过，合成档与 Chrome 五组回归一致。

2026-12-26 **R40h [3a513ad](../harness/reviews/m6-r40h-3a513ad-packet.md)**。全检 899 项。49.64 无模板，54.49 获 2 次。首次产出扣 1 次且禁止加项叠加，签约复用 21 WP 对照 25 WP，双人答辩一次补证。Chrome 159，筹备、加项、搭档分别 89、89、91 条签约并刷新，CLI 与保存哈希等值。

2026-12-26 **R40i · 跨周人物与库存不足提示**。领域独审在 e7e9411 通过并记录一项 P2、一项 P3。周报只为本周有实际产出的同一项目成员写故事，库存耗尽在条款和命令均报 ASSET_EMPTY。内容升为 office-2-city-v5.1。900 项通过，第三期千问独立贡献获署名，金额 106240 分不变。

2026-12-26 **R40i [eefc5a0](../harness/reviews/m6-r40i-eefc5a0-packet.md)**。91 文件 900 项。原始 multi2、stock 回归通过。规则 3190f955db57148b324e0057f4c72912d87fd310d4527d61b2fcf52f98337c10。Node 与浏览器恢复入口拒绝旧 v5 共 10 次，Chrome 159 四条 114 步通过，另跑留言、周报、双人、复用、保底和尺寸。

2026-12-26 **R40j · 留言和周报键盘返回**。领域修复 eefc5a0 独立复验通过。3a513ad 界面初审 HOLD，两个 U02 P2。保留后聚焦查看按钮，休息后聚焦回执。群聊和加载回退页都支持双向循环，返回保留周报展开状态和实际触发项。全检 900 项。

2026-12-26 **R40j [0a84867](../harness/reviews/m6-r40j-0a84867-packet.md)**。91 文件 900 项。群聊与名册保留、休息四例，周报高亮与模板来源返回，反向循环，城市名册、报价、双人答辩及窄屏恢复通过。

2026-12-26 **R40k · 上次样机队伍预填与入口失效回退**。B20 在样机筹备复用最近已完成样机的队伍和模式。当前版本、出勤、本地承诺和场地逐人预览，跳过不合格成员。不代选档位、报价、模板或开始制作。直接查看后原留言消失，统一回名册标题。0a84867 独立复核通过。

2026-12-26 **R40k [ac9d81c](../harness/reviews/m6-r40k-ac9d81c-packet.md)**。901 项全检，严格类型测试文件单查通过。Chrome 159 忙碌时保留原草稿，合法时只改人选与模式，71/73 条命令的存档与预填前一致。两种复用路线、真实搭档、周报和键盘通过。

2026-12-26 **[G4 工程通过](../harness/reviews/m6-g4-ac9d81c.md)**。生活、复用、实绩周报、保底和过章已接入。全检 901 项，领域与界面独立复验已归档。真人 P01/P02 按 D082 豁免。转 R50 种子登记、训练与 R51 准备，G5 尚未裁决。

2026-12-26 **R50a · 九策略预登记与种子互斥**。对 ddecef3 的 4209 份跟踪文本扫描，唯一 --seeds 来自协议示例，11 个区间候选中 4 条协议、6 条 PNG 名、1 条 Git SHA 范围。未检出作为游戏输入使用。登记旧正式段关闭，训练、开发、正式均封存。pnpm check 校验登记与按用途独占的首份记录。新建手动城市局避开保留段，旧五策略不变。

2026-12-26 **R50a [d1f99b8](../harness/reviews/m6-r50a-d1f99b8-packet.md)**。906 项通过。5 项专项含临时副本重复启封拒绝、部分正式段拒绝、手动保留段拒绝和越段检查。未启用任何队列。后续 batch 执行在独立卡接入。

2026-12-26 **R50b · 长档深复制减负**。预检长局 605 张历史卡。保持状态完全分离，改为逐键复制，避免分配两层临时键值对。A04 扩展覆盖空数组、同名键、对象原型和逐叶等值。全检 907 项。

2026-12-26 **R50b [8f69fea](../harness/reviews/m6-r50b-8f69fea-packet.md)**。相同既有规则、C 类夹具，1/30/60/120 日四次前后哈希一致。120 日推进 p50 0.6633→0.4093 ms，预览 1.4449→0.6818 ms。首版 Vitest 严格相等对自有 constructor 键报无可见差异，改用 Node 深严格比较并逐叶核实原型与引用。此为诊断，非 X02 正式批。

2026-12-26 **R50c · 统一公开决策视图**。平台提供只投影未完委托的独立决策视图，城市卡按需读取。与 GameSession 在既有开发新局和五份边界档逐项比较含预览，检查隐藏字段及修改隔离。全检 909 项通过。

2026-12-26 **R50c [5c62194](../harness/reviews/m6-r50c-5c62194-packet.md)**。909 项通过。五类开发档与交互视图的区别仅为排除已结普通卡和标示模拟谱系。测试文件严格类型校验通过，训练及正式未启封。

2026-12-26 **R50d · 普通经营与自然到章分叉**。共同推进器合并未决事件、事故、验收、过章、孵化、长期合同、研发、招募、生活与普通单。现金路线不投标、不贷款。逐槽与总步数双上限，超步、非法、破产在原处终止并保留命令。开发种子 41 发现升级预算漏留旧债，改计债务后重放三章原生前缀。全检 911 项。

2026-12-26 **R50d [ac3157b](../harness/reviews/m6-r50d-ac3157b-packet.md)**。911 项通过。开发种子 41 的现金前缀在第 90、153、178 槽自然到达 2/3/4 章，逐命令重放与分支哈希相同。封存队列未动。另测已破产、首条非法和同槽步数耗尽。

2026-12-26 **R50e · 九策略的调查、应标和履约**。八条城市路线共用正式公开预览、按期答辩和首期产能复核。技术、低成本、调查、冒险、关系、本地与休息路线各有独立决定。夜间先处理同一地点用餐，减少重复移动。开发种子 41 从 B2 起点试跑，含拒签和落标，专项检查无调查、无关系策略的对照。全检 913 项。

2026-12-26 **R50e [b893757](../harness/reviews/m6-r50e-b893757-packet.md)**。913 项通过。开发试跑九路均达 60 天，无超步或非法动作。专项缩短至 80 槽，情报路线留 240 槽，检查合法性、零投标、投入档、低精力和两种消融。均为开发检查，不作正式比较。

2026-12-26 **R50f · 项目归因、角色槽和完整动态**。分开计算现金、库存和已赚项目贡献，按购入批次先进先出分摊耗用，保留免费额度和实际电费。逐槽统计招募后的工作、有效报告、答辩、恢复及停工。首轮按期末历史长度截取，在 28 条滚动上限漏行，改为逐命令追踪上一事件 ID。全检 915 项。

2026-12-26 **R50f [a1ad518](../harness/reviews/m6-r50f-a1ad518-packet.md)**。915 项通过。五路开发局每路 9 次决标均与独立领域事件计数等值，情报路线从初版的 20 条恢复至 94 条招标记录。跨批扣费、库存损坏、现金损坏、角色槽和应计收入均有专测。

2026-12-26 **R50g · 108 组配对和多重校正**。主指标按同章同种子求净偿付资金分差。两路独立 xorshift32 连续消费，10,000 次配对 bootstrap、100,000 次双侧置换、含平局与加一校正，108 项 Holm 步降。缺比较按 p=1 留在族内，分支顺序与并发无关。全检 918 项。

2026-12-26 **R50g [efb3102](../harness/reviews/m6-r50g-efb3102-packet.md)**。918 项通过。专项验证小样本可手算的双尾计数、空样本、逆序输入、重复拒绝、步降首失即停。1,000 个构造值的单比较完整设置约 0.55 秒，未使用队列。

2026-12-26 **R50h · 全矩阵起点与命令包**。按种子建立新局、第 2/3/4 章和长局。自然公共前缀仅运行一次，未达保留失败原因和原始命令。每个样本保留起止哈希、绝对槽、已用步数及分支命令。校验九路完整、初态隔离、结束槽和重复行。全检 919 项。

2026-12-26 **R50h [654341b](../harness/reviews/m6-r50h-654341b-packet.md)**。919 项通过。开发种子 41 的 B2 九路样本完整，情报分支经持久层从新局重放，起点和终局哈希相同。缺行、重复行和起点漂移均被拒绝。

2026-12-26 **R50i · 分批执行与完整证据输出**。sim:city batch 接入训练、开发和互斥目录，正式入口在冻结前锁闭。按种子并行，完成即落盘摘要，按序读回校验。每轮保留现金行、项目与角色明细、配对、压缩命令、首例/最差/破产代表及失败命令。首轮 Worker 将 file URL 作普通字符串，Windows 拒绝启动，改显式 URL 后通过。全检 921 项。

2026-12-26 **R50i [6abf080](../harness/reviews/m6-r50i-6abf080-packet.md)**。921 项通过。开发种子 41 用内部执行器独立试跑矩阵共 45 局，模拟 42678 ms，含全部 45 份存档复演与汇总 62550 ms。初次 Worker 启动失败未执行模拟。封存段仍未动。

2026-12-26 **R51a · 引擎、继承目标与完整回放切换 0.17.0**。引擎与原版继承目标切换 0.17.0，内容保持 office-2-city-v5.1。先在 30f0373 固定 1033 个状态的版本单变量预期。五份城市夹具由旧版原始档重新验证生成，旧开发版直接恢复拒绝。README 更新体验方式。全检 921 项通过，Chrome 与 WebKit 对照四路。

2026-12-26 **R51a [9e172ce](../harness/reviews/m6-r51a-9e172ce-packet.md)**。921 项通过。0.16.0、0.16.4 与开发版直接读取拒绝。原版 0.16.4 经隔离验证器转换，五档复验等值，四路 114 个命令在 Node、Chrome 159、WebKit 26.5 中逐步一致。此为候选前置证据，X01 正式千种子另验。

2026-12-26 **R50j · 小样机模板与配对完整性修订**。6abf080 预审的 P1 和 P2。20 WP 标准样机目标 4 WP，复用节省取整为零。预览返回 ASSET_NO_SAVING 时去掉可选模板再预览，不派发失败命令，不扣库存。配对检查完整起点和期初资金，逐种子从新局重放前缀，核对账本增量、终止原因、空值和代表终态。全检 922 项。

2026-12-26 **R50j [172fd64](../harness/reviews/m6-r50j-172fd64-packet.md)**。922 项通过。开发 41 原错失的 infra-index 能以 4 WP 正常参标，追加 8 项专项覆盖预览和库存、前缀、槽位、已消耗步数、分数缺失、理由漂移及资金篡改。未取消任何反例。独立复验另记。

2026-12-26 **R50k · 分列首单与城市终交**。采纳 6abf080 独审的计量意见。原 first/next 只含城市供货，普通单的首两次终交会留空。改为四类来源的统一终交序列，另列 cityFirst/cityNext。开发 41 的新局现金路线第 6/14 槽均为普通委托，城市两列为空。全检 923 项通过。

2026-12-26 **R50k [de9b510](../harness/reviews/m6-r50k-de9b510-packet.md)**。923 项通过。5 项专项含全合同终交、跨批库存、滚动窗口、缺失样本和 CSV。保留原独审的 43 条口径差异用于复验，未更改决策、种子与产品规则。

2026-12-26 **R50k2 · 未达章的整组前缀重放**。归档 6abf080 的独立 HOLD、172fd64 的模板与配对复验和 de9b510 的首单复验。针对新增 P2，空前缀即使同时改写九路也不能申报破产、超步、到章或到期。按真实命令重新计算停止原因、过章位置和用步数。开发 41 的真实破产轨迹仍有九行缺失。训练批次 8d3ced4 按原代码继续，后续轨迹另验。全检 924 项通过。

2026-12-26 **R50k2 [26b122e](../harness/reviews/m6-r50k2-26b122e-packet.md)**。校验整组缺失时的真实结束条件，保留训练前 T4 反例和复验。首轮专项重复变量名已纠正，3 项复跑通过。重负载下首次全检 4 项超时，详见超时记录。矩阵 Worker 退出后原设置集成全检 924 项通过（含随后单独提交的 1 项离线回归）。

2026-12-26 **R15b · 跨版本旧页的存档面板**。R51 首轮生产升级把问题退回 R15。3f9dd43 的第二个旧页在新页激活后加载旧存档面板时出现 404。激活前保存仅供原窗口使用的指纹模块，按原 URL 精确查询，重启 Worker 后仍能打开。新页面不可访问。更新完成后销毁临时缓存。取消跨任意旧缓存取资源的回退。独立 Chrome 159 实测两页升级、预热前断网及离线转换，全检 924 项通过。

2026-12-26 **R15b [29255cc](../harness/reviews/m6-r15b-29255cc-packet.md)**。旧版 357 文件、新版 360 文件原始字节匹配，旧页 10 个指纹模块仅供在场页面使用。核心 182 项 6,338,101 B，延后 178 项 11,799,174 B。全检 924 项，隔离与重启等 4 项专测通过。临时配置的前两轮缓存跨调用读取为空，第三次预热并发使已发请求数断言不可靠。改为同一缓存句柄逐个校验 Response 原始字节并断言缺失全集，保留先前失败。随后定位和修复旧页 404。冻结后重跑 X04。

2026-12-26 **R50 训练 01 · 第一轮 300 种子全矩阵**。8d3ced4 首开训练队列。13,500 行，1,935 行未达，118 份代表回放核对，0 个非法命令或超步。现金前缀到第 2/3/4 章为 252/241/240。新局 warm 破产 300/300，risk 破产 299/300。现有推进器尚不足以启用正式样本。按原登记修改公开策略，保留本轮负例。

2026-12-26 **R50l · 同一机会的调查、报价与替换对照**。加入 4 条消融、分宽度的立即盲投/调查/等时等待、固定答辩人的单变量变化和实际成员替换。每个样本留命令、前缀哈希和计量。分层及角色、成本、失败、救火来源按诊断解释，108 项主比较不变。决标收据另计无人参投、未决标和无中标者。全检 924 项通过。

2026-12-26 **R50l [99bd570](../harness/reviews/m6-r50l-99bd570-packet.md)**。开发 41 在首次训练策略下独立重建 4 条消融、6 个调查分支和 33 个合法试验终态。primary 与分层样本按用途去重。未以开发输入代签 B01。附带报告脚本复核金额、分母和分层。全检 924 项。

2026-12-26 **R51c · 跨端逐命令与窗口账本对齐**。固定使用每个种子的第二章 intel 路线与现金前缀，未达才取新局 intel。每步比较阶段、事件、错误、四旧流和六条城市流。起点、周界、开标、听证、报价到期与结尾分别校验状态、账本和资源。终态需吻合原经济样本。全检 924 项通过。

2026-12-26 **R51c [4758fec](../harness/reviews/m6-r51c-4758fec-packet.md)**。开发 41 在 Node、Chrome 159、WebKit 26.5 三端的 1,139 步与 74 个窗口相符。正式 X01 仍需同版 1000 个种子，移动硬件另记。全检 924 项。

2026-12-26 **R51d · 固定性能输入和服务计时**。核心用开发 41 构建 4/12 人、60/120 天、普通与周界八组。保存用 529/419/962 的三个原输入，加城市 361/1381/1884 命令三档。历史 runBot 请求报错后查明方案已在体验协议第 3 轮修订，恢复原生成器与两次破产重开。全检 924 项通过。

2026-12-26 **R51d [4245d57](../harness/reviews/m6-r51d-4245d57-packet.md)**。核心合成输入 8 组，含待选结槽。历史长档 962 条命令，命令摘要 eb980244 与原始记录一致。城市长局取开发 41、首轮 intel 的第二章及第四章轨迹。保存仅在隔离服务测量，不代表完整页面或 Host。正式数据另计。全检 924 项。

2026-12-26 **R14b · 边界存档只回放一次**。预检发现 120 日档冷启动一次边界保存 1,126 ms，原代码在编码前后回放同一前缀两次。先按体验协议完整采样，最长档普通/边界 p95 分别 379.8/715.1 ms。返回存档卡，仅显式前缀改为从分离日志生成一次，普通写入独立校验提供的终态，STATE_LOG_MISMATCH 不变。全检 925 项通过。

2026-12-26 **R14b [12d9e9f](../harness/reviews/m6-r14b-12d9e9f-packet.md)**。原快照 0395323 和修订版各 6 档 × 2 写法 × 5 预热 + 30 正式。相同输入在原生 IndexedDB 落盘与 Node 全部字节相符，最长档边界 p95 从 715.1 降至 451.8 ms。保留旧版单次预跑 1,126 ms。涉及 Web 保存服务，不能推断 DSH 或整页耗时。全检 925 项通过。

2026-12-26 **R50m · 候选封板和单线程计时入口**。正式入口只接受已登记待开矩阵、干净的候选树、训练和验证记录。冻结凭据须是目标的下一提交。实测对照源码、七个 dist 清单、规则、内容、策略和执行场景。新局 cash 真实单元按顺序定时一次，摘要校验后直接进入矩阵。正式尚未启用。全检 927 项通过。

2026-12-26 **R50m [40fec8d](../harness/reviews/m6-r50m-40fec8d-packet.md)**。本机开发 41 检查预跑单元能与原矩阵逐字段一致，拒绝错误策略、摘要及冻结内容变化。自动写入只限临时目录，不产生正式凭据。全检 927 项通过。

2026-12-26 **R50n · 第二轮普通经营策略预登记**。首轮 300 个现金前缀有 60 个未到第 4 章。修订公开策略的风险余量、工时排序、供餐、工具、加班和并发。保留现金旧轨迹前两单第 6、14 槽与 4 WP 模板反例。新策略前两单变为第 2、17 槽，首测沿用旧断言失败，现分轨回放。三路普通经营各 300 个训练种子均到第 4 章。完整矩阵另跑，未动领域规则或验证与正式队列。全检 930 项通过。

2026-12-26 **R50n [25c505b](../harness/reviews/m6-r50n-25c505b-packet.md)**。全检 930 项通过。训练段的 900 行原型诊断只跑普通委托到第 4 章，不计城市分支或完整 60 日。现金、低压各用首版原型，冒险用二版。二版只改冒险加班条件。首轮负例仍在 8d3ced4。正式样本未开。

2026-12-26 **R51e · 完整拒签窗口与最早差异**。收到 12d9e9f 的[独立审查](../harness/reviews/m6-r51a-12d9e9f-t4.md)。版本、单次升级与边界保存增量通过，X01 有两项 P2。现对同槽城市操作与到期等自动转换记全状态、账本和资源，并在双方窗口与步骤间取最早命令前缀。X04 多代窗口 P3 单列跟进。全检 930 项。

2026-12-26 **R51e [48e3f69](../harness/reviews/m6-r51e-48e3f69-packet.md)**。全检 930 项，3 项专测。开发种子 41 的 1,139 步从 74 增加到 110 个校验窗口，Node、Chrome 159、WebKit 26.5 完全一致。补测第 20 条拒签后仍有命令、自动过期、缺行、多重差异和初态。T4 复验另计。正式样本与真移动均未计入。

2026-12-26 **R15c · 跨代窗口与缓存隔离**。按 12d9e9f 的 X04-1 修订。更新时按在场窗口和原模块路径保留延后加载所需资源，已有共享文件只记归属。任何一代最后一页退出后，下次加载新版模块即回收该代独占资源。三代受控 Chrome、0.16.4 真实旧版升级、离线冷启动与迁移复验通过。全检 931 项。

2026-12-26 **R15c [c19873f](../harness/reviews/m6-r15c-c19873f-packet.md)**。全检 931 项。T4 首例中 A 页遇 C 激活取不到 A 的旧模块且能取 B，修订后只取 A。模拟重启与 3 个 Chrome 页面实测独占和共享文件、退出清理。首次三代脚本在第二次查注册时 waiting 已为空，保留日志，改为持续观察同一注册对象后重测。多代场景为合成模块，另核真实 0.16.4 升级到候选。首次全检的 DSH 请求格式用例 5013 ms 超时。按原限时单独复跑 9 项通过，再跑全检 931 项通过。

2026-12-26 **R50o · 研究矩阵同版校验和独占登记**。收到[3b8fb33 独立审查](../harness/reviews/m6-r50n-3b8fb33-t4.md)。R50k2、R50m 主矩阵和 R50n 范围通过，正式研究准备度 HOLD。本步修订 P2-03，逐项核矩阵身份与完成凭据。正式研究须匹配冻结提交及七份构建清单，首个研究线程启动前排他写入凭据。P2-01、02 和停工 P3 另跟进。全检 931 项。

2026-12-26 **R50o [b1727fa](../harness/reviews/m6-r50o-b1727fa-packet.md)**。开发 41 的隔离假凭据拒绝引擎或场景错配、构建条件更改、缺冻结及重复申请。未打开正式研究。独立来件 25 份原始记录已按摘要核对。全检 931 项。

2026-12-26 **R51e 与 R15c 复验 · 固定提交 c19873f 独立审查通过**。[复验原文](../harness/reviews/m6-r51e-c19873f-t4.md)关闭 X01-1、X01-2 两项 P2 和 X04-1 一项 P3。复算拒签与自然过期的共 27 个窗口，验证 1,317 个首差异组合。在受控 Chrome 三代切换及真实双版本 357 + 360 文件中验证缓存隔离与迁移。未代签正式 X01、性能和设备。

2026-12-26 **R50p · 招募时间、样机贡献与原型停工重计**。修订 3b8fb33 独审 P2-01 与 P3-01。所有已决公开机会覆盖 12 人，公告、决标和起样分开计算。同槽加入另列。开发 41 的 GLM 在第 153 槽加入，5 次决标中 2 次尚未招募、3 次已入队。保留原型错误 ResourceStopped 列。按真实 OutOfTokens 事件重算 900 行，共 8668 次，涉及修订 899 行。全检 931 项。

2026-12-26 **R50p [0c70a12](../harness/reviews/m6-r50p-0c70a12-packet.md)**。全检 931 项，2 项定向。相同 900 行普通活动复算扣除计时与停工列后逐字段相符。归档原列和更正值。主矩阵从首轮即按 OutOfTokens 统计，未动原门槛。

2026-12-26 **R15d · 离线验收等待读回值**。解压包预检的异步返回曾早于实际落盘。同步复查当前离线脚本，改为显式读取自动档、断言完整首条推进命令。三代页面先核 A 独有模块消失且 B 的共享模块可用，最后核临时缓存消失。未改产品或历史脚本。全检 931 项。

2026-12-26 **R15d [17f46f7](../harness/reviews/m6-r15d-17f46f7-packet.md)**。Chrome 159 冷启校验 182 个核心文件，178 个可选资源预热前离线。两版 357 + 360 文件内容匹配，更新后旧自动档保留、离线迁移写到新槽。三代模块退出逐次回收通过。全检 931 项。

2026-12-26 **R50q · 逐种子重放对照研究**。修订 3b8fb33 独审 P2-02。消融、宽窄调查、主机会和角色替换按章与资格分开列缺组原因。报告在汇总前用全部已记录命令校验机会、停点、分叉收益、投入、决标与终态。通过篡改后重新计算文件摘要的反例，验证未漏掉数值污染。仅开发 41，未开正式研究。全检 931 项。

2026-12-26 **R50q [e74b2fb](../harness/reviews/m6-r50q-e74b2fb-packet.md)**。开发 41 完成 45 行，4 个消融、6 个调查分支和 27 个合法替换均可重放。4 项定向测试覆盖缺组、替换引用、改金额、改分叉边界、抹去机会、改成本，以及改金额后同步更新压缩包和日志摘要。全检 931 项。

2026-12-26 **R51f · 受控三版本性能审查工具**。保留 Phase 2 的采样、阈值、36 次交错顺序和最多一次确认条件。新增 M6 专属登记、同生产包防重、原始数据复算、同机 0.16.4 及城市切换独立对照。历史三版探针和构建摘要核过。城市切换在隔离无界面会话走 12 次，仅验点击和存档。尚无本候选性能结论。全检 931 项。

2026-12-26 **R51f [d6fd2d2](../harness/reviews/m6-r51f-d6fd2d2-packet.md)**。历史 3f9dd43、1745653、c68541d 各 362、233、223 个插桩文件按字节相符。原版生产清单摘要复核。当前脚本 4 份语法检查通过。城市开关路径在无界面配置走通，未作计时证据，未占 VF5 登记。全检 931 项。

2026-12-26 **R51h · 独立 Web 交付包与解压回归**。新增本地 Web 引导、只读启动器、逐文件清单、许可、两份体验档和可重现 ZIP。Windows 启动入口自检、独立 Chrome 导入、离线冷启、模拟听证签约和再次读档通过。预检脚本首轮在保存完成前刷新，保留失败记录并改查实际存档。封板输出须匹配候选提交和全部 Web 文件。全检 931 项。

2026-12-26 **R51h [9d45b2c](../harness/reviews/m6-r51h-9d45b2c-packet.md)**。Windows 解压 526 文件，校验 362 个 Web 文件。两档初始命令数为 279 和 0，完全离线签约到第 20 条后复载相符。预检重复构建字节一致，损坏文件、路径越界和已占目录均拒绝。预检摘要只对应封板前测试。全检 931 项。

2026-12-26 **R50r · 校验受控条件与准确执行时点**。[e74b2fb 独立复审](../harness/reviews/m6-r50q-e74b2fb-t4.md)关闭原三项 P2 和一项 P3，新增受控条件一项 P2。禁用复用时检查资产及答辩动作。用当前公开观测逐步核对调查投入、等待、报价槽和答辩，只执行原件所录命令。独审三份重算过结算的反例均被拒绝。未动经营规则、策略或统计判据。全检 936 项。

2026-12-26 **R50r [4cbe7c3](../harness/reviews/m6-r50r-4cbe7c3-packet.md)**。主树用未改的固定记录 41 通过 4/6/27。独审曾将用了 3 次复用的支放到禁用组，报价从槽 184 移到 183，标准样机改为深验并改写成绩 87 到 89。完整三份反例用各自匹配的摘要送进报告重放均拒绝。专项 8 项、全检 936 项。

2026-12-26 **R50s · 逐局表独立复算主比较**。从只读逐局表重建场景、同起点、尾部和缺失分母，重新计算 108 组配对的 10,000 次重采样区间、100,000 次置换和 Holm 校正。另按均值、存活、休息做方向筛查，无非劣性声明。首轮 13,500 行保留未达 1,935 行，复算 96 个拒绝相符。全检 936 项。

2026-12-26 **R50s [5806d06](../harness/reviews/m6-r50s-5806d06-packet.md)**。首轮训练 8d3ced4 原始逐局表和主比较直接复算。45 个场景策略组、每项配对分母与极端计数、原始和校正 p 值一致。未到达不能据此认定等价。全检 936 项。

2026-12-26 **R14c · 宿主不确定写入的只读核对**。临时 DSH 联调复现已落盘但响应丢失后再核对报 CHECKPOINT_PENDING。将核对交由保存队列，依据最后确认的修订和实际请求确认前缀，保留后续操作。只读列表不能认领别人的修订。首次修复后关闭与卸载仍重复轮换相同备份，改为同内容先只读确认。未改存档格式、规则、认证或宿主支持范围。全检 936 项。

2026-12-26 **R14c [8e528f4](../harness/reviews/m6-r14c-8e528f4-packet.md)**。三组保存测试 25 项通过，新增 5 项覆盖收不到响应、继续推进、首次写入失败、未变化的关闭与另一写入者冲突。一次全检在编译完成后增加关闭检查，旧构建缺 checkpointHost，935/936。重建后并行训练中开发矩阵 47.32 秒超时，降至一个测试进程后矩阵正常但临时 DSH 5.076 秒超时。单独宿主 9 项通过，保留原门槛再做空闲复验。全检 936 项。临时 Host 浏览器复现及契约见 R51g。

2026-12-26 **R51g · 临时宿主生产包断连与冲突回归**。以构建后的 client、iframe 和服务处理器在隔离配置联调。三次推进各一次写入，第二次落盘后主动丢响应，确认与重挂均保留修订 2。外部写入修订 4 后旧窗口得到 409，核对和卸载保留对方原档。Web 与内嵌页面 362 文件相同。按 D081，实际宿主配置仍为 office-2，非独立城市内容。未连接真实 DSH，认证共存继续 HOLD。全检 936 项。

2026-12-26 **R51g [f5b3902](../harness/reviews/m6-r51g-f5b3902-packet.md)**。Chrome 159、真实临时 FileSaves。记录第 1 次 CHECKPOINT_PENDING 失败，第 2 次只读对账通过但重复关闭写入，第 3 次三次推进严格三笔写入、他人进度保留。未变更 0.3.0-experimental 的 0.2.1-rc.5 宿主范围。全检 936 项。

2026-12-26 **R15e · 两版旧档验证资源的断网与更新竞态**。分别实测 0.16.0 和 0.16.4 的验证 Worker。先等真实缓存逐字节匹配，主动断网并移除验证资源，联网重试后再模拟缓存损坏。两个版本均可恢复原摘要。另一标签激活新 Worker 后旧预览不能写入，所有存档槽位摘要保持不变。全检 936 项。

2026-12-26 **R15e [a308082](../harness/reviews/m6-r15e-a308082-packet.md)**。两份匹配清单分别走 VERIFIER_UNAVAILABLE、LEGACY_RESOURCE_MISMATCH、MIGRATION_STALE。显式重试后两份资源摘要相符，两次拒绝写入后旧档逐槽不变。Chrome 159 无页面异常。全检 936 项。

2026-12-26 **R51i · 离线交付与练习提示**。增加可选练习路线和落标对照。解压后从第 2 章练习档签约，第 20 条命令冷刷新，再安排两人本地履约，第 32 条交付后再刷新核回执。全程断网，按实际命令和状态哈希比对。全检 936 项。

2026-12-26 **R51i [5ab5538](../harness/reviews/m6-r51i-5ab5538-packet.md)**。Chrome 159 使用 Windows 解压副本测试 527 文件，签约哈希 6a3ceb5a，交付 97ce9c25。第 38 天槽 149 查看回信和信任 +8。含独立玩家提示文件，未放入离线核心清单。全检 936 项。

2026-12-26 **R50 训练 02 · 第二轮九策略训练与交叉复算**。第二轮按更新后的公开策略完整重跑 300 个训练种子，13,500 局、45 组均无缺失或硬失败。普通单自然 60 天 294/300 到第 4 章。90 份代表重放通过。108 项主比较独立复算相符，Holm 校正后拒绝 81 项。未见同一路线在现金、存活和休息上跨场景同时领先。零破产是本轮这些策略的观察，不证明没有风险。首轮及其缺失另存，不混合。

2026-12-26 **R50t · 单份重放复核样本位置与原始清单**。[4cbe7c3 独立复验](../harness/reviews/m6-r50r-4cbe7c3-t4.md)为 PASS，三份原 P2 反例关闭。新增 P3 只影响单份诊断。单份入口现在与完整报告共用来源和清单核对，强制使用矩阵位置判断前 48 个成员替换，拒绝截短的伪清单、越界编号和省略分组条件。九项定向和全检 945 项通过。

2026-12-26 **R50t [2c45a12](../harness/reviews/m6-r50t-2c45a12-packet.md)**。独立反例把位置 0 的成员组改成普通位置，省略两种替换，原单份入口会接受。现在清单不全直接拒绝，伪造精简支无法代替成员支。训练 02 排名 48 与 49 的完整记录分别用两种口径核对。只读回放，不重新运行实验。九项定向和全检 945 项通过。

2026-12-26 **R15f · 现版迁移、原文和跨日保护**。复跑历史 R15 在开发版哈希 1db6064a 断言失败。保留原脚本。新回归以两版原件分别在 Node 转换，对照 0.17.0 浏览器从自动槽、手动槽、文件和满槽导出得到的完整文档、来源和重演状态。双标签首轮失焦超时，明确切回原标签后通过。自动保护期间手存、取消、跨标签冲突、按原文导出和六次跨日写入通过。全检 945 项。

2026-12-26 **R15f [b0cc0f8](../harness/reviews/m6-r15f-b0cc0f8-packet.md)**。0.16.0 和 0.16.4 的两份模拟 loss 档转换为相同游戏状态 0446723b，各自原件摘要独立。浏览器继续推进 24 条命令，CLI 核对槽 150、哈希 c7b7bda8。历史用例包含不再兼容的开发版输入，仅保留作拒绝对照。首轮失焦后原脚本 6.5 秒超时，改为显式激活操作页面，不调整超时。全检 945 项。

2026-12-26 **R31b · 按期对账与合计**。合同回执按实际交付、违约流水和首期预付展示本期收付合计。成功单独列出实际结算已含的金额调整，失败保留退款和罚金分项。未结算时不显示实收。练习档补充首单对账，未更改结算、存档或平衡。全检 945 项。

2026-12-26 **R31b [5826ecb](../harness/reviews/m6-r31b-5826ecb-packet.md)**。练习单预付 498 元，约定尾款 1,162 元，实际结算 1,411 元含 249 元调整，本期实收 1,909 元。违约档扣 996 元，抵回已收预付后净支 498 元。按逐项账本核对，未减项目成本。Chrome 中英文覆盖双期、等待、次期验收、首期违约和取消余期。回放与 CLI 相符，页面异常 0。全检 945 项。

2026-12-26 **R14d · 保留冷载备份与不确定写入保护**。[5ab5538 独立复核](../harness/reviews/m6-r51i-5ab5538-t4.md)为 R15e 和 R51i 通过，R14c 和 R51g 两项 P2 暂缓。成功载入自动档后只读核对原文，关闭先等在途请求，避免重复写入及挤占备份。预览或取消不再解除未决写入，完成切档与明确对账分开处理。全检 945 项。

2026-12-26 **R14d [4846f36](../harness/reviews/m6-r14d-4846f36-packet.md)**。定向三组 24 项与严格测试类型检查通过。覆盖五次重挂、同内容原文、外部改写、仅版本号的切档、在途编码和连续断连后识别新请求。独立复核保留原结论，实包验证见 R51j。全检 945 项。

2026-12-26 **R51j · 宿主五次冷载与两类连续断连**。把冷载关闭、写入已落盘但尚未返回、载入预览后取消、跨日和同日的两次连断加入临时 Host 联调。七条推进最终为修订 6，跨日留第 4 条，日内合并第 6 和 7 条。外部修订 7 触发 409，关闭与卸载保留对方记录。全检 945 项。

2026-12-26 **R51j [e7f8123](../harness/reviews/m6-r51j-e7f8123-packet.md)**。第 1 次五次冷载保持修订 2，但卸载有一次额外 GET 中断。去掉无变化保存通知后第 2 次通过。第 3 次按同日合并预期断言 5 条，实际先落第 4 条的跨日边界。第 4 次增加两类时点，保留全部失败。在途关闭不重复轮换，预览和重试未越过写入锁，对账后跨日先确认前缀再写最后进度，同日合并确认。独立 Web、内嵌构建字节一致。临时宿主不证明实机与认证。全检 945 项。

2026-12-26 **R51j 复验 · 独立复核关闭两项宿主 P2**。[e7f8123 来件](../harness/reviews/m6-r51j-e7f8123-t4.md)独立 PASS。冷载关闭、延迟回执、取消载入后再对账、切档故障、双版迁移和七个账单场景复核通过，未新增 P0 至 P3。29 件证据已核摘要，真宿主与设备范围未签。

2026-12-26 **R51k · 签章与回执实测像素**。Chrome 合成图层像素复核发现深色背景下履约双圈与浅色章底对比度 1.77，低于 3。仅修改深色主题印章描边。复测签约、交付、违约和落标，中英文、明暗、390 和 1280 宽共 16 页。56 处取样均通过，文字最低 5.92，边框最低 3.44。全检 945 项。

2026-12-26 **R51k [c4d01f9](../harness/reviews/m6-r51k-c4d01f9-packet.md)**。隐去文字或边框作为背景对照，读取同一位置两张 PNG 的实际像素。只取与标准色距离不超过 3 的实心部分，每项至少三点。首次两例失败。新版本 16 页保留无障碍树与回放，检查结果可读和结果在合计之前，未模拟真人读屏。pixels.json.gz 为文件名和 base64 字节的压缩 JSON，分列初测和复测。U02 的真机和系统字号另列。全检 945 项。

2026-12-26 **R50u · 矩阵与分支证据的离线复核**。新增只读归档检查，按原件摘要核对逐局表、种子包、命令计数、分支和报告。第一轮 118 份、第二轮 90 份代表回放与表中终态相符，各自入库的四份命令包按现版引擎重演一致。第二轮另逐件核对外部原始记录。三种修改副本均被拒绝。全检 945 项。

2026-12-26 **R50u [b2ef9f6](../harness/reviews/m6-r50u-b2ef9f6-packet.md)**。训练 01 保留 1,935 个未达。训练 02 全 300 份种子包和 300 份分支包、原值、完整事件日志、90 份代表回放、16 类研究报告与归档摘要相符。单独改动表格、种子日志与压缩样例，均被识别。运行归档检查不会调用跑批或打开新的队列。全检 945 项。

2026-12-26 **R50 对照 02 · 训练分支复演与经营风险**。[训练研究](../harness/m6/R50/3b8fb33/train-02/study.md)覆盖 300 个共同前缀、1,200 条消融、1,503 条调查分支和 2,572 个合法替换。296 组可比，定位、报价与扩围分别翻转 104、155 和 28 次。12 人均有优势与替换反例。救火和分包远低于每窗 2 至 4 次的诊断带，保留曝光风险。按原规则进入开发验证。

2026-12-26 **R50 验证 01 · 首次开发验证与低压路线的破产反例**。[开发验证 01](../harness/reviews/m6-validation-01-85a20c2-packet.md)共 9,000 局，未达及执行错误均为 0。自然组低压路线有 1 局破产，其余 44 组均无破产。45 组分布和 108 项配对比较复算一致，Holm 校正后 74 项拒绝零假设，无全场景支配预警。90 份代表回放和 200 份原件核对一致。全检 945 项。

2026-12-26 **R50u 与 R51k 独审 · 训练证据、启封条件和 Web 复核**。[统计复核](../harness/reviews/m6-r50u-85a20c2-t4.md)关闭 R50t 原 P3，R50u 归档复核通过，发现四项 P2 与一项 P3。[Web 预审](../harness/reviews/m6-r51k-85a20c2-t4.md)暂缓，两项 P2 与两项 P3。未报告 P0 或 P1。原件 25 件和 23 件核验一致，修订后另做复核。

2026-12-26 **R50v · 启封历史和冻结前的完整矩阵核验**。跨本仓库所有 Git 引用查正式主矩阵和分支的消费记录，旧快照也拒绝重复启用。准备脚本逐组核九策略、五场景、完整范围、零缺失、108 项比较、复算结论和归档的原始文件摘要。归档工具不运行实验。单线程现金组的计时日志与矩阵原件逐条对应。

2026-12-26 **R50v [60d132e](../harness/reviews/m6-r50v-60d132e-packet.md)**。四项前置负例与完整归档检查通过，另用临时 Git 分支验证回到没有凭据的旧树仍拒绝历史消费。用训练 02、验证 01 自身的历史清单逐项核对 13,500 与 9,000 局，后者 14 个重新归档文件完全一致。全检 946 项。旧清单不充当新版本冻结凭据。

2026-12-26 **R50w · 区分等待报价、截止未投与投标未决**。逐项保留截止槽。尚可投且未投的调查不再进入已知放弃分母。已投后单列未决回执，三分叉只有双方均决标才比较参与。开发 41 复现报告、等待、提交和过期，提前终止另有夹具。将用新脚本重做训练与开发验证，原清单和失败对照保留。

2026-12-26 **R50w [a7e65b7](../harness/reviews/m6-r50w-a7e65b7-packet.md)**。真实开发前缀在槽 90 已有报告、100 仍待报价、101 截止未投，另一支提交未决。4 条消融、6 条分支和 27 个替换重演成功，10 项脚本检查和 947 项全检通过。调度、游戏规则和策略未改。正式启封前需以新场景摘要复做开发矩阵。

2026-12-26 **R50x · 从归档还原调查与项目成本报告**。[训练 02 勘误](../harness/reviews/m6-train-02-3b8fb33-packet.md)保留旧版和全部机器原件。调查放弃已知分母改为 8/8,551，尚未闭标 126 次。购入 T 每百分之一单位计半分，先汇总再取整，四类项目贡献均单独勾稽。已开始样机且未投另列。

2026-12-26 **R50x [5df7685](../harness/reviews/m6-r50x-5df7685-packet.md)**。训练 02 的 90 个代表记录、4 个压缩回放和 16 份研究表通过离线复核，报告可由原件逐字节恢复。首轮测试误读 Markdown 行尾空列，修正断言后逐项核对购入成本和公开项目损失、贡献、调查分母及禁止覆写。全检 947 项通过。

2026-12-26 **R51l · 逐命令核对待选事件指向的工作**。X01 记录事件卡、槽和目标工作，待选及选择都落独立窗口。相同标题、事件和后继状态下，只有目标工作不同的两条轨迹在第一个命令即可报告差异。保留独立脚本原反例。

2026-12-26 **R51l [e1aa1aa](../harness/reviews/m6-r51l-e1aa1aa-packet.md)**。四项反例通过。开发种子 41 的 1,486 条命令、180 个状态窗口在 Node、Chrome 159 和 WebKit 26.5 完全一致，全检 947 项通过。正式矩阵和真机移动另列。

2026-12-26 **R51m · 园区、算力城回退和切档确认的键盘循环**。复现中英文地图、重试界面共六组 Tab 正反向失焦。原生对话框统一在首末可见可用操作间循环，保留强制选择和取消语义。切档确认加入两方向检查。

2026-12-26 **R51m [fc9f623](../harness/reviews/m6-r51m-fc9f623-packet.md)**。原六项失焦反例转绿。Chrome 159 十组中英弹窗和四操作的切档确认均能双向循环。地图、周报、布局和 0.16.0 / 0.16.4 迁移、冲突、六日轮换复测均无未捕获异常。全检 947 项通过。

2026-12-26 **R51n · 仅缓存核心资源时离线完成听证和签约**。生产版限制服务器只能提供核心文件，确认延后资源未缓存后断开浏览器连接，同时停服。冷启动、推进、导入练习档、调查、听证、签约和再次冷读取均离线完成。提取游戏包和升级场景共用相同签约步骤及 Node 状态检查。

2026-12-26 **R51n [d12deca](../harness/reviews/m6-r51n-d12deca-packet.md)**。Chrome 159 先核对核心清单，178 个延后资源零缓存，随后停服断网完成双答辩、签约和冷读取，20 条命令对应 6a3ceb5a…。3f9dd43 升级、双页、旧档转换通过。预览 ZIP 校验解压 527 文件，两个示例均能离线读，练习档 32 条命令完成履约。核心 6,341,509 B，未超 8 MiB，超观察线 341,509 B。全检 947 项通过。

2026-12-26 **R51o · 高刷新率驻留数据的原口径复算**。原始记录落盘后，用独立工作线程提供足够的调用栈执行既有 Phase 2 整段统计，登记并核对该线程脚本。历史两侧逐十秒窗口和裁决不变。合成 240 Hz、145,200 帧保留末帧，注入 250 ms 仍判失败。未改历史程序、样本或门限。

2026-12-26 **R51o [1cda4cf](../harness/reviews/m6-r51o-1cda4cf-packet.md)**。两套历史长测窗口、统计和结论逐项一致，三份历史构建和探针校验通过。145,200 帧合成正反例均通过，末帧达到 250 ms 触发失败。全检 947 项通过。历史和合成样本均不计入 M6 候选实测。

2026-12-26 **R50x 与 R51o 复验 · 两份独立报告核对 62 个原件**。[经济复验](../harness/reviews/m6-r50x-8ab4175-t4.md)关闭四项 P2、一项 P3。[Web 复验](../harness/reviews/m6-r51o-8ab4175-t4.md)关闭两项 P2、两项 P3。无新增 P0–P2。补记三项 P3，分别为研究凭据的完整合并历史、弹窗初始焦点和长驻登记与预检核对。两份报告均只覆盖修订，未签 G5 或正式样本。

2026-12-26 **R50y · 从完整合并历史核对正式研究凭据**。只读复验提出一种边界情况，合并时舍弃研究凭据且没有独立分支引用时，按路径简化的历史会漏掉领取。现在研究和主矩阵同查全部本地引用的完整历史。临时仓库用未挂分支的合成记录复现，不访问正式样本。

2026-12-26 **R50y [bb36cd2](../harness/reviews/m6-r50y-bb36cd2-packet.md)**。临时仓库中，舍弃旁支凭据后普通按路径查询为空，完整历史检查拒绝再次研究。冻结一致性和文件独占写反例同过，全检 947 项通过。没有实际使用正式样本。

2026-12-26 **R51p · 三端回放与经营原始记录的离线核验**。三端分别按种子校验来源、观察器、指令文本、状态窗口、摘要和终态。正式模式还核对冻结文件和 B01 原始包摘要，按第 2 章真实命令前缀加后续命令计算总数。仅无该起点时才允许回退到同种子自然组。内含首例可离线重演，其余原件可选逐包核对。

2026-12-26 **R51p [2816aaa](../harness/reviews/m6-r51p-2816aaa-packet.md)**。核对开发 41 的两种归档读取方式，三端 1,486 条命令与 180 个状态窗口一致。三项专测含错误摘要、换种子、前缀缺失和错误回退。全检 947 项通过。正式 1,000 个种子的核对在单次启封后独立归档。

2026-12-26 **R51q · 把弹窗初始焦点放在标题或重试按钮**。按 UX 流程补初焦点断言。打开园区、存档和切档确认先聚焦可见标题，标题不额外占用 Tab 次序。从标题可以双向进到操作区。算力城正常加载聚焦内容标题，加载错误仍聚焦重试，避免异步回调抢走已经移动的焦点。

2026-12-26 **R51q [53efc4c](../harness/reviews/m6-r51q-53efc4c-packet.md)**。独立 8ab4175 构建复现中英文四项焦点在容器的反例。修正后全部十组初焦点及正反向 Tab 通过，另验切档确认、迁移冲突、无图回退、跨宽布局和周报只读。全检 947 项通过。

2026-12-26 **R51r · 驻留与短测共同核对本次前台预检、环境和登记文件**。补齐 T4 发现的长驻复算遗漏。每组复核登记文件摘要、同一会话的前台预检、浏览器与机器、地址、样本身份、端口和退出记录。孤立的长驻数据和缺少开始凭据的目录不能计作合格。采样、比较、长驻算法和门槛未改。

2026-12-26 **R51r [70a8a37](../harness/reviews/m6-r51r-70a8a37-packet.md)**。原始短测及两侧驻留均可核对。篡改协议、缺预检、环境或浏览器不符、端口变更等八项负例被拒绝。四项专测与 947 项全检通过。历史控制不算作候选前台实测。

2026-12-26 **R50 训练 03 · 完整开发样本复做和调查分母复核**。[第 3 轮原件](../harness/reviews/m6-train-03-8ab4175-packet.md)含 13,500 局，0 未达、0 执行硬失败、0 破产，81/108 项经 Holm 校正后显著。18,442,317 条命令所在原件只在预定观测字段上变化。300 个研究包逐个摘要相同，1,200 条消融、1,503 条三分叉、2,572 条操作与替换、22 条不可比均已复演。无额外独立样本，正式队列保持封存。

2026-12-26 **R50y 与 R51r 复验 · 训练 03、回放及两项 Web 修复的独立复核**。[经济复验](../harness/reviews/m6-r50y-3f9e73b-t4.md)复算 108 项、300 份研究摘要并确认研究历史缺口已闭合，发现训练简报 8 个中位数显示少一分钱。[Web 复验](../harness/reviews/m6-r51r-3f9e73b-t4.md)确认焦点和驻留预检已闭合，发现回放复核会接受与未达原因矛盾的起点记录。两项新增均为 P3，未发现新的 P0 至 P2。各自证据仅限 3f9e73b，未签 G5。

2026-12-26 **R50z · 矩阵简报和研究报告统一按分取整**。采纳 3f9e73b 独审 P3。简报与研究共用同一金额显示函数。前三轮训练和首轮验证的 180 行中有 40 处中位数因先除以百再格式化向零偏差一分。逐格确认、注明勘误并保留历史原件。未修改金额、命令、分布、置信区间和试验裁决。另修正 G1 与验证 01 的五处归档链接。

2026-12-26 **R50z [9468ff8](../harness/reviews/m6-r50z-9468ff8-packet.md)**。训练三轮与验证首轮中位显示分别校正 12、8、8、12 格。180 行与各原始分布一致，训练 03 研究报告按原样还原，正负半分和异常输入专测 3 项通过。全检 947 项。

2026-12-26 **R50 验证 02 · 第二轮开发验证与破产复核**。[开发验证 02](../harness/reviews/m6-validation-02-3f9e73b-packet.md)共 9,000 局，未达与执行错误各 0，1 局低压路线在第 1 章第 84 槽破产。与首轮为同一批 200 个种子，逐种子对账覆盖 12,279,805 条命令，破产回放逐字节相同。108 项配对中 74 项经 Holm 校正后显著。无新独立样本，未启封正式队列。

2026-12-26 **R14e · 会话谱系类型和存储替身对齐真实接口**。独立严格编译工作台与保存用例时发现，构造器的可选谱系标识被推断为 UUID 模板，和已有显式字符串导入不一致。将参数明确为字符串，默认值仍为随机 UUID。两个存储替身移除不存在的 remove 方法，按当前接口显式声明无外部回调。保留暂停、外部变更和写入错误的完整输入和全部原断言。

2026-12-26 **R14e [385c43a](../harness/reviews/m6-r14e-385c43a-packet.md)**。扩展的严格编译在隔离副本最初报 23 处，清除旧方法后另暴露 2 处回调缺失，一并保留诊断。主树工作台与存储用例严格编译通过。定向 22 项、全量 947 项通过。前后 session.js 的 SHA-256 均为 e46bf7ee5e5affe4ffcc88e6610f4c991b5d6ac3f4fc3baba6966f76d2a4ccec。

2026-12-26 **R15g · 文件失效时保留进度并提示重新选择**。移动浏览器模拟暴露文件句柄失效时会显示系统错误原文。普通和跨版导入共用读取边界，空文件及超过 8 MB 单独提示。读取失败建议保留本地副本、重新选择，支持两种语言。版本、正文与哈希检查不变。验证读取失败后自动档、手动档和备份完全不变，可重试验证、取消预览再导入有效文件。

2026-12-26 **R15g [5a5da53](../harness/reviews/m6-r15g-5a5da53-packet.md)**。单测覆盖两条路径的空文件、失效和超限与 8 MB 边界。临时 Chrome 复验中英两种语言下的普通空文件与两条路径的失效文件，重试成功。失败期间自动档、手动档和备份无变化。保留初次未见 8 MB 提示和等待短时成功通知超时的记录，复测最终落盘与可恢复进度。严格编译和 948 项全检通过。

2026-12-26 **R15h · 让两个生产 Worker 与页面共用离线模块**。生产打包将派单、编码分别作为 module Worker 入口，URL 仍按当前脚本定位。主线程和两个 Worker 共用同一份纯计算模块，旧版验证宿主的动态导入留在页面，开发模式和独立计时保留 Vite 自有的 Worker 加载方式。增加生产图检查、Chrome 断网与 WebKit 子路径探针，要求两端都能收到真实 Worker 回包。未改核心、规则、存档、资产内容与离线分类。

2026-12-26 **R15h [0c039db](../harness/reviews/m6-r15h-0c039db-packet.md)**。全检 949 项与扩展严格编译通过。核心由 6,342,105 B 减至 5,689,517 B，减少 652,588 B，延后仍为 11,799,174 B。重复的城市数据模块估算量由 27,721 B 降为 0。隔离副本首探未签练习单便寻找派工卡而超时，改为走完实际签约。生产子路径下 Chrome 断网与 WebKit 均收到编码回包并评估 176 案。Vite 开发环境、旧版升级、断网重试及六组存档准备验证通过。准备验证不作正式计时。

2026-12-26 **R51s · 以真实起点和窗口哈希裁定回放路线**。采纳 3f9e73b 独审 P3。新轨迹写出初态哈希、前缀长度，核对命令窗口中的真实状态。仅有合法未达原因且起点、前缀、命令数和终态均为空才接受退回自然组。已达分支要求这些列齐全，与轨迹和逐局表一一对应。保留 R51l 早期开发夹具。

2026-12-26 **R51s [e98ddbc](../harness/reviews/m6-r51s-e98ddbc-packet.md)**。早期训练的 300 例保留 48 个未达起点的自然回退，训练 03 与两轮验证对应 300、200、200 例均无回退。矛盾原因、错列、改写起终哈希和前缀等反例均拒绝。开发种子 41 的 1,486 条命令与 180 个窗口在 Node、Chrome 和 WebKit 一致。三项专项和 949 项全检通过。以上未消费正式队列。

2026-12-26 **R51t · 两端模拟触摸完成练习单、重载和横竖屏切换**。用独立临时浏览器从解压包启动，模拟中文浅色 Chrome 与英文深色 WebKit。点按按钮逐次检查可信的触摸指针事件，从地图进城、横屏听证、回竖屏确认、读档后继续派工直至履约。文件与原生下拉由测试驱动注入，触摸场景禁用 Service Worker。普通 Chrome 另测磁盘文件和真正断网。真机、软键盘和操作系统字号未以模拟代替。

2026-12-26 **R51t [d34f4b2](../harness/reviews/m6-r51t-d34f4b2-packet.md)**。使用父提交 3dcc75e 的预检包。桌面断网和两组触摸模拟的练习单均在第 20 条签约、第 32 条履约，状态哈希一致。每端两档各 4 与 48 次可信触摸，横竖屏均无水平溢出。Windows WebKit 的 maxTouchPoints 返回 0，实际逐次核对 pointerType。空白页的 60 次磁盘路径选择出现 30 次 NotFoundError，相同文件字节注入 60 次均成功。保留失败记录和独立复现。全检 949 项。

2026-12-26 **R51u · 加入第 4 章完整城市示例档**。随包增加可选的第 4 章普通经营档。沿用开发种子 41，从新局逐条执行 698 条真实命令到第 44 天新公告，第 696 条时两份待验收项目占用默认伙伴，按原路线再交付这两份，无需推进时段即可开始制作或调查。玩家能直接查看三街区、六客户、四同行与新的三期项目。核对与第 2 章同源、重载、街区和名册等价及打开公告不改档。独立示例不计入训练和正式样本。

2026-12-26 **R51u [27e0b93](../harness/reviews/m6-r51u-27e0b93-packet.md)**。全检 949 项。工作树预检之后用固定目标重新打包。解压后三个示例在桌面断网和两组触摸模拟中读档、重载和交互结果相同。第四章 698 条命令与十个机构均可核，调查和制作按钮可用。固定提交的 532 文件预检包连续生成逐字节相同，改写文件、越界条目与已用目录被拒绝。

2026-12-26 **R50aa · 同一组多次破产时逐局补录可验证回放**。采纳 4891f8d 独审 P2。批处理原本只为每组首次、最差等代表局单独导出回放，工具却按每次破产找原文件，可能在启封后中断。保留原有代表、命令包、统计和规则。归档只对未列为代表的破产局取已核验命令包，复演章节前缀和原始动作。附录另列来源摘要，逐局核对初态、终态、时段和净偿付资金。正式和新建归档都要有完整破产回放，不以重建替代已登记但损坏的原件。

2026-12-26 **R50aa [ba7f1ef](../harness/reviews/m6-r50aa-ba7f1ef-packet.md)**。对首轮训练实际 13,500 行复算，保留 1,935 个未达和全部 1,488 局破产。其中 78 局是批次原有的代表，另 1,410 局从命令包还原，均已逐局复演并与原始命令一致。归档含 1,491 份可恢复回放，原训练证据不动。三项专项、三种损坏样例拒绝和 949 项全检通过。没有新增样本或游戏改动。

2026-12-26 **R50ab · 未到章时显示缺失分母和诊断提示**。响应 4891f8d 独审 P3。已完成的对照研究有缺失行时，在报告页首先列证据不足与未达数，保留探索性数据。逐组复核 45 组请求、起跑和缺失，汇总与独立统计、运行记录须一致。硬失败与摘要矛盾仍不生成报告。未更改任何策略、门槛或冻结前提。

2026-12-26 **R50ab [9786911](../harness/reviews/m6-r50ab-9786911-packet.md)**。用训练 01 复算的真实数据验证了 13,500 个请求、1,935 个未达的缺失提示。训练 02 和 03 的完整报告逐字不变。8 项报告和冻结前提检查、949 项全检通过。未为训练 01 新做对照研究。

2026-12-26 **R50z 和 R51u 复验 · 开发证据、回放和 Web 的固定快照复核**。[经济独审](../harness/reviews/m6-r50z-4891f8d-t4.md)确认金额显示修正和开发原件，发现同组多破产归档 P2 和未达诊断 P3。已分别提交 ba7f1ef、9786911，待复核。[Web 独审](../harness/reviews/m6-r51u-4891f8d-t4.md)确认回放起点修正，发现切换至模拟后继版本后，旧标签首次离线派工没有推荐，列 P3。留存 4891f8d 预检，未登记 VF5，未启封，不作为最终验收。

2026-12-26 **R15i · 旧标签可在升级后首次离线启动共享模块**。修复 4891f8d 独审 P3 的跨代成因。回环实测中旧页的入口请求带窗口 ID，依赖请求带新 Worker ID。离线更新为升级时已运行的同范围专用模块 Worker 保留原组。只在旧入口已获准并从缓存命中时，将浏览器提供的子 ID 记入同一组。串行更新授权与清理，重启仍能加载。新页、未授权入口、旧验证包不增加权限。

2026-12-26 **R15i [877908d](../harness/reviews/m6-r15i-877908d-packet.md)**。模拟后继版从另一标签激活，旧页首次导入、签约、派工时已断网。两类 Worker 成功回包，派工评估 176 案。新页无法读回 26 份旧 JS，关页后旧缓存已回收。保留探针修复前后记录，正式复核在无探针的生产脚本上完成。三代隔离、双标签与旧版升级通过。严格编译通过，全检 950 项。

2026-12-26 **R15j · 派单 Worker 首次加载失败时恢复当前建议**。补上 4891f8d 独审 P3 的第二道保护。Worker 异步加载、消息解码或传递失败时终止故障进程，自动复算全部待处理草稿，不要求玩家先改人选。显式规则错误继续传给调用方，已关闭的请求不再补算。时间记录区分本地与 Worker 算法，保留等待与派发成本。原有版本、谱系及草稿校验不变。

2026-12-26 **R15j [ffe8043](../harness/reviews/m6-r15j-ffe8043-packet.md)**。全检 954 项，其中存储与派工 26 项，独立严格编译通过。断网前移除临时缓存的派工入口，首次打开即同步评估 176 案并可填入草稿，保存 Worker 正常。模拟另一标签升级后，无需本地补算。Chrome 断网及 WebKit 子路径均收到有效回复。核心 5,689,689 B，延后 11,799,174 B。

2026-12-26 **R51 冻结 · 固定 0.17.0 的 7 项构建与正式运行参数**。[冻结凭据](../harness/reviews/m6-freeze-a6a5fc4-packet.md)将候选 a6a5fc4 与训练 03、开发验证 02 对齐。954 项全检、26 项专项、两份增量独审通过。结槽 p95 最高 2.368 ms，本地保存 p95 最高 499 ms。Web 核心 5,689,689 B，断网与换版复验通过。前台 6 组预检合格。下步为正式帧率、经济矩阵及跨端回放。真机、系统 200% 字号及真实 DSH 尚未验证。

2026-12-26 **R51v · 两批前台输入超限，保留未通过候选**。[原始样本与复算](../harness/reviews/m6-vf5-a6a5fc4-packet.md)记录 a6a5fc4 的 72 组结果。首批 12 人输入相对 c68541d 增加 12.24%，唯一确认中 4 人增加 17.73%。未做长驻，不开第三批。将 424dbdd0 的身份文件连同未通过结论移入原件目录。正式样本仍封存。下一步检查关闭面板与场景绘制成本。

2026-12-26 **R51w · 面板静置时停止重复绘制，按状态更新游戏视图**。打开与关闭管理面板复用当前经营、城市视图。每条成功指令的收据与页面共用同一份新视图。暂停时停止办公室绘制循环，读档、操作、素材到达、尺寸或图形上下文恢复仍能更新。返回后重启动画。未改系统与游戏动效、采样器、输入序列或基线。全检 954 项通过。隔离浏览器同一夹具对照，静置 24 帧的清屏从 24 次降至 0 次，开关面板的视图重算从 3+2 次降至 0 次，素材延迟、保存、指针与 Escape 返回通过。性能裁决另测。

2026-12-26 **R51w [f816847](../harness/reviews/m6-r51w-f816847-packet.md)**。104 个文件共 954 项通过。对照两次独立运行，面板静置 24 帧的清屏从 24 次降到 0，调整尺寸后回到 0。打开与关闭面板的游戏和城市视图重算由 3 和 2 次降至 0。延后放行的绿植图片触发 1 次重绘，面板内推进触发 1 次，指针关闭与 Escape 后均恢复绘制并返回原按钮。相同 1 条命令的存档状态摘要均为 fdadbd99bd0c8a749d0005cb40cb24a377825d12fda8e924bb2418c7a2a25286。原件 r51w-old.txt 是在 a6a5fc4 构建目录借用新脚本加 before 参数取得，r51w-late.txt 为本次修复。脚本在浏览器内对此次响应加调用计数，生产文件和冻结探针未改动。此处没有重试旧 VF5。

2026-12-26 **R51 冻结复验 · 锁定 56eec4a 的产品与采样计划**。[冻结凭据](../harness/reviews/m6-freeze-56eec4a-packet.md)与开发组 22,500 局对齐。7 项构建、独立复核及全检通过。各组中结槽 p50 最高 0.845 ms，p95 最高 2.036 ms。本地保存 p95 最高 395.7 ms，主线程单段最长 5.8 ms。新构建 Web 核心 5,689,805 B，安装、离线、更新与宿主契约通过。保留先前的输入超限记录。按新生产摘要独立验证前台表现。

2026-12-26 **R50 正式 · 首轮 45,000 条请求与共同起点缺失**。[首轮正式](../harness/reviews/m6-formal-01-56eec4a-packet.md)在冻结产品 56eec4a 上只启封一次。1,000 个自然起点，45,000 条请求，0 项执行错误。三个种子入城前破产，共 108 条未到达，B2 至 B4 和压力组各 997 个真实共同起点。108 项主比较独立复算，95 项经 Holm 校正后显著。未满足 1,000 个共同种子，首轮保留为诊断。用户授权一次新队列复验，原组封闭。

2026-12-26 **R51x · 前台短测、驻留和历史基线单次复验**。[固定样本](../harness/reviews/m6-vf5-56eec4a-packet.md)的 36 组短测通过，最差相对输入变化 +7.04%。候选 605 秒完整，首末帧耗时 p95 为 8.6 和 8.7 ms。c68541d 原样本从第 57 秒起降频，原结论无效。按 D087 单独复验一次，60 窗完整，两端均为 8.7 ms。保留所有原件。系统减少动效开启，候选动态、旧版静态。关闭系统减少动效的对照未测。

2026-12-26 **R51z · 0.17.0 本地 Web 交付验证**。[Web 交付记录](../harness/reviews/m6-delivery-56eec4a-packet.md)对应冻结产品 56eec4a。ZIP 15,769,518 字节，共 532 个文件。解压、校验、桌面离线和两种触控模拟完成。两个自然进度示例和首单练习均能载入。练习是合成开局，第 20 条命令签约，第 32 条命令交付，不进入平衡或真人样本。

2026-12-26 **R52 · 记录真人豁免与未测范围**。按 [D082](../docs/DECISIONS.md) 免做真人 P01、P02。两个阶段参与者均为 0 人，理解、归因、复玩、人物记忆与负担均未测。见[范围记录](../harness/reviews/m6-r52-56eec4a-packet.md)。止于已执行的工程核验。

2026-12-26 **R51y · 千局逐命令回放与跨引擎对照**。[X01 回放](../harness/reviews/m6-x01-56eec4a-packet.md)共享首轮 1,000 个不同种子的已记日志。Node、Chromium 与 WebKit 逐命令核对 1,480,368 条命令和 191,774 个窗口，差异与回放错误均为零。3 个未进城种子按预设回退到自然路线，同样核对至终止。真机移动仍未测。

2026-12-26 **R50ac · 预登记独立复验与共同起点判据**。[独立复验预登记](../harness/m6/scenarios/replication-v1.md)只允许一次完整的 1,100 组，专用区间 280001–281100。先回到全部 300 个训练和 200 个开发验证起点，核对原始命令包和事件。产品、规则、策略和 108 个主比较不变。真实共同起点须至少 1,000 个，按全量交集核算，保留缺失、破产与首轮结果。[登记前扫描](../harness/m6/R50ac/74842b8/reservation-01/summary.json)包含压缩表格和回放。

2026-12-26 **R50ad · 封存独立队列并复算共同起点**。按 [D088](../docs/DECISIONS.md) 登记 280001–281100，尚未启封。独立输入与分支各有专用凭据，禁止局部、跨段、改并发和历史重复启封。冻结检查核对六项产品构建、策略、原协议、首轮记录和开发样本。覆盖复算保留全体请求，另核五场景共同交集与每个主比较的样本数。原统计与原件不改。

2026-12-26 **R50ad [26bebc4](../harness/reviews/m6-r50ad-26bebc4-packet.md)**。104 个测试文件、956 项全检通过。10 项队列与冻结测试及 19 项报告、归档和历史保护检查通过。封存中的复验组尚未生成任何命令。原始六项产品构建与 56eec4a 逐文件摘要一致。本次新摘要仅涉及测量工具。

2026-12-26 **R50ae · 独立复验前再次训练与原轮命令日志核对**。[重放对照](../harness/reviews/m6-train-04-f227265-packet.md)完整复做 300 个原开发种子 × 五场景 × 九策略。与 8ab4175 的每个压缩命令包、逐局明细、全部事件、配对表和代表回放一致。覆盖完整、执行硬失败为零。保留原负例，不计作新的独立样本。

2026-12-26 **R50ad T4 · 独立审查与构建声明差异定位**。[T4 只读审查](../harness/reviews/m6-r50ad-26bebc4-t4.md)确认首轮 997 个真实共同起点和独立覆盖判据。P0、P1 为零。P2 为干净构建与既有执行目录的两套声明文件摘要不同。[逐件复核](../harness/reviews/m6-declarations-26bebc4-packet.md)确认原六项输出在执行目录仍匹配，独立编译对照的运行代码无差异。冻结不得用声明等价替代字节校验。P3 压缩 CSV 列识别需修正，独立补查 118,595 个字段未见碰撞。

2026-12-26 **R50ae1 · 分别检查跨目录 CLI 台账和保留种子**。跨目录读取台账与三个保留种子拒绝断言分别在独立临时目录运行，避免四个子进程共用一次测试时限。每条测试超时、CLI 进程超时及游戏行为不变，单独运行各需 227–231 ms。完整回归将 Vitest 并行进程限定为四个，未改产品构建和模拟线程。

2026-12-26 **R50ae1 [473e381](../harness/reviews/m6-r50ae1-473e381-packet.md)**。9 项定向、104 个文件 959 项全检通过。每次跨目录只调用一个 CLI 子进程。失败对照见训练 04 的默认并发全检日志。

2026-12-26 **R50ag · 核对普通及压缩 CSV 的种子列**。按 [T4 P3-01](../harness/reviews/m6-r50ad-26bebc4-t4.md) 修复逐列核验。读取引号、转义、换行、BOM 及 gzip，遇未闭合字段、列数不符或种子非法则停止。以修正脚本复查 26bebc4 的 28 张表，118,595 个种子字段含 103,500 个压缩表字段。候选区间无冲突。原登记和审查保留，启封前复查新增证据。

2026-12-26 **R50ag [c2e1b61](../harness/reviews/m6-r50ag-c2e1b61-packet.md)**。两项合成反例和完整检查通过。相同 26bebc4 快照的 118,595 个字段与 T4 独立统计一致。保留两份独立命令日志，启用前重查新增记录。

2026-12-26 **R50af · 独立复验前开发组复跑与原轮命令日志核对**。[重放对照](../harness/reviews/m6-validation-03-815c7fc-packet.md)完整复做 200 个原开发种子 × 五场景 × 九策略。与 3f9e73b 的每个压缩命令包、逐局明细、全部事件、配对表和代表回放一致。覆盖完整、执行硬失败为零。保留原负例，不计作新的独立样本。

2026-12-26 **R50ag T4 · 复核构建差异、压缩表与训练 04**。[独立快照](../harness/reviews/m6-r50ag-815c7fc-t4.md)复算 905 个文件和 13,500 行。895 份不变，10 份声明只有排列差异，145 份 JS 全同。P2-01 证据和原压缩表 P3-01 复验通过。独立干净编译仍由原清单拒绝。新发现的混合大小写压缩后缀漏判为 P3，两份快照都没有这类文件。

2026-12-26 **R50ag1 · 统一压缩文件后缀判断**。修复 [T4](../harness/reviews/m6-r50ag-815c7fc-t4.md) 的混合大小写 P3。识别到压缩文件后，解压和统计共用大小写无关的匹配。普通 CSV、.csv.gz 和 .CsV.GZ 均能定位同一引号及跨行字段。26bebc4 复扫与修复前逐字节一致。

2026-12-26 **R50ag1 [d77c8b5](../harness/reviews/m6-r50ag1-d77c8b5-packet.md)**。两项合成测试含混合大小写压缩文件，959 项项目回归通过。26bebc4 复扫与前次列修复一致，原件见 R50ag。

2026-12-26 **R50ah · 锁定独立复验输入、构建和开发组重跑**。[独立复验冻结](../harness/reviews/m6-replication-freeze-bfdcc76-packet.md)只验证 1,100 个新种子。产品沿用 56eec4a，六项原生产输出逐字节对齐，另锁复验 CLI。原开发阶段的 22,500 局全量复做，无摘要差异。保留首轮 997 个共同起点的证据不足结论。

2026-12-27 **R50ai · 独立复验的 49,500 行、配对检查与危机复核**。[独立复验](../harness/reviews/m6-replication-01-bfdcc76-packet.md)保留 1,100 个新种子的 49,500 行请求。五场景九策略共同起点 1,098 个，108 项主比较各有 1,098 对。未到达 72 行，实际起跑后破产 24 局，执行错误为零。逐份核对 1,100 组分支命令和全部破产路径。首轮保留 997 个共同起点的证据不足结论。

2026-12-27 **R50aj · B01 经营判定与角色、决策分母**。[B01 判定](../harness/reviews/m6-b01-bfdcc76-packet.md)使用独立复验的 1,098 个共同起点。首轮 997 个单列。两批 12 位伙伴均有优势和替换反例。普通单可过章，调查、扩范围和加人均有不利样本。前期现金危机、低频接力和单线程千局超过 60 秒列为风险。R50 结束，转 R53 独立复核。

2026-12-27 **R53 · 固定交付候选与门禁证据**。[e2ae60e 审查包](../harness/reviews/m6-r53-e2ae60e-packet.md)对应 56eec4a 的 Web 交付物。959 项全检通过，核对 ZIP 内 532 份文件，366 份 Web 输出逐字节一致。千局日志、保存、结槽、短测与驻留原件复算完成。原基线驻留无效与 D087 单次复验分列。等待两份独立审查，尚未签 G5。

2026-12-27 **R53 T4 · 同一固定提交的两份独立结论**。两名授权只读审查者分别导出 e2ae60e。[领域、经济与回放](../harness/reviews/m6-r53a-e2ae60e-t4.md)通过本职责内的工程门禁，留三项已知 P2 和一项 P3。[界面与交付](../harness/reviews/m6-r53b-e2ae60e-t4.md)通过本地 Web 工程范围，无新增 P0–P3。共 107 份原件经校验。真机、系统字号和动效、真实 DSH 保留 HOLD。

2026-12-27 **G5 · 本地 Web 交付**。[0.17.0 交付说明](../docs/M6_0170_RELEASE.md)列出启动、例档、兼容、校验值和独立审查。M6「算力城」完成，G5 仅签已测本地 Web 工程范围。959 项主树测试通过。首轮只有 997 个共同起点，保留证据不足结论。独立复验取得 1,098 个，达到预定下限。三项 P2、一项 P3 入账。真人 P01/P02 豁免，真机、系统 200% 字号、未减弱动效对照和真实 DSH 仍 HOLD。未对外发布。

2026-12-27 **0.17.1 质量与体验收口补丁**。针对 M6（`0.17.0`）独立审查完成 6 项 P1、11 项 P2 及体验抛光修复，详见[0.17.1 补丁说明](../docs/M6_0171_RELEASE.md)。产品提交 `7886b12255f4ebd5a2592a7a4562ee3449560fa8`，`VITEST_MAX_WORKERS=4 pnpm check` 104 文件 / 966 测试全绿、0 ESLint 错误。生成 `../artifacts/0.17.1/Out-of-Tokens-0.17.1-web-preview.zip`（15,781,141 B，532 份文件，366 份 Web 校验通过，SHA-256 `38c07c1ff3abf27d0abde881ed0b7e76408f9970d0788f3759d1cc1ec015ec45`，核心 5,696,726 B）。实机桌面/390×844 浏览器复验单箭头下拉、鼠尾草绿情报卡、4 槽后已核实约束保留、精准模板条件提示、移动端返回与 0 CSP/控制台错误通过。原 `0.17.0` 封板证据与产物原样保留，未推送或部署。

2026-12-27 **M7 0.17.5 · 首次审查暂缓**。三种协商对照、显式研发、轻食、事故和末班车项目通过自动化。独立 T4 发现整档迁移遗漏手账与贡献者，需先修复。 产品 `dbb38322`，107 文件 982 测试通过，CORE 5,719,088 B，清单 18,090,673 B，新增图片 0。 [固定快照](reviews/m7-0175-dbb38322-packet.md)

2026-12-27 **M7 0.17.5 · 工程放行**。T4 对新快照复核，已关闭上一版 1 项 P1 和 2 项 P2。接续原版手账、学习状态和在途贡献，协商保留原客户与澄清记录，过章释放追踪。 产品 `4676bf9a`，108 文件 984 测试通过，CORE 5,720,358 B，首次实际 20,958,290 B，全量 18,105,331 B，新增图 0。 [固定快照](reviews/m7-0175-4676bf9a-packet.md)

2026-12-27 **M7 0.18.0 · 暂缓放行**。独立复核发现迁移满库存无法再布置和服务繁忙事件使缺席者贡献双屏加成。T0 均已复现，须修复后复审。 产品 `8cfd057c`，110 文件 1,003 测试通过，CORE 5,338,027 B，首次实际 8,335,580 B，全量 20,940,724 B。 [固定快照](reviews/m7-0180-8cfd057c-packet.md)

2026-12-27 **M7 0.18.0 · 复审暂缓**。初审十二条已有对应修复，独立复核又发现未缓存旗舰图会挡住离线研发。另需核对实际资格、贡献、等待期、无尽挑战和输入路径。 产品 `32983f87`，110 文件 1,009 测试通过，CORE 5,341,463 B，首次实际 8,792,257 B，全量 20,944,160 B。 [固定快照](reviews/m7-0180-32983f87-packet.md)

2026-12-27 **M7 0.18.0 · 有条件通过**。独立 T4 确认 R2 十项复现路径已关闭，P0/P1 为零。封版前补一项非 JSON 命令字段回归。 产品 `716e3a68`，110 文件 1,013 测试通过，CORE 5,343,383 B，首次实际 8,795,523 B，全量 20,946,080 B。 [固定快照](reviews/m7-0180-716e3a68-packet.md)

2026-12-27 **M7 0.18.0 · 工程放行**。独立 T4 复核通过，关闭离线研发和重放字段风险。六人白板 120 次命中，四人完成插件上架及周结，双端真实保存与 Node 一致。 产品 `1887726b`，110 文件 1,014 测试通过，CORE 5,343,765 B，首次实际 8,796,287 B，全量 20,946,462 B。 [固定快照](reviews/m7-0180-1887726b-packet.md)

2026-12-27 **M7 0.18.5 C1 · 原 12 人原型通过**。硬证据 #3 在扩员前成立。同章同队同岗位，仅周五工作槽 3 → 4，审计含悬赏扣电费相对重写从 +¥1,148.60 翻为 −¥36.64。慢循环换人和抖动留队分别胜出。 产品 `12896fe9`，111 文件 1,024 测试通过，CORE 5,372,374 B，全量 21,599,858 B，首次流量留待完整候选实测。 [固定快照](reviews/m7-0185-old12-12896fe9-packet.md)

2026-12-27 **M7 0.18.5 · T4 暂缓**。硬证据 #2 与 #3 已核对。傍晚扫描缺加班入口，带教学徒少 6 XP，另 5 项 P2 和 1 项 P3，一并修复再审。 产品 `7687e350`，112 文件 1,033 测试通过，CORE 5,420,028 B，首次实际 8,949,499 B，全量 24,077,742 B。 [固定快照](reviews/m7-0185-7687e350-packet.md)

2026-12-27 **M7 0.18.5 · T4 复核暂缓**。首轮 8 项缺陷已闭环，11 个旧版迁移案例和加班实机通过。第二轮发现隐藏命令属性可能造成重放失败，先补规范化和保存回归。 产品 `00b47e4a`，112 文件 1,035 测试通过，CORE 5,422,388 B，首次实际 8,953,139 B，全量 24,081,848 B。 [固定快照](reviews/m7-0185-00b47e4a-packet.md)

2026-12-27 **M7 0.18.5 · 工程放行**。独立 T4 第三轮放行，前三轮 P0–P2 全部关闭。十一例旧档、原班策略反转、四试点断网、双端排班和加班深扫通过。 产品 `e69cae1f`，112 文件 1,036 测试通过，CORE 5,423,353 B，首次实际 8,955,070 B，全量 24,082,813 B。 [固定快照](reviews/m7-0185-e69cae1f-packet.md)

2026-12-27 **M7 0.19.0 D1 · 群像与起源切片通过**。26 人、双入口、5 起源、铁人、团圆合照与 0.18.5 值班表迁移通过。两批各 50 条路径重放成功。独立静态预审中，双杯与最终包另设门。 产品 `6e6e60d5`，114 文件 1,046 测试通过，CORE 5,463,725 B，首次实际 9,052,889 B，全量 31,924,779 B。 [固定快照](reviews/m7-0190-origins-6e6e60d5-packet.md)

2026-12-27 **M7 0.19.0 D1 R2 · 群像与起源复审通过**。独立 T4 已确认本切片上次 1 项 P1、3 项 P2、2 项 P3 全部关闭。接盘起源还未加入跨档预热自动化，最终包补查。 产品 `32e59121`，114 文件 1,048 测试通过，CORE 5,464,544 B，首次实际 9,054,162 B，全量 31,925,598 B。 [固定快照](reviews/m7-0190-origins-r2-32e59121-packet.md)

2026-12-27 **M7 0.19.0 D2 · 双杯原型 HOLD**。T4 确认 15 条交叉对照成立。发现 1 项 P1、2 项 P2、1 项 P3，修订前暂停集成。样本周一 ¥635.96 是账面额，扣除预付后净额 ¥399.41。 产品 `6ca8d32f`，115 文件 1,057 测试通过，CORE 5,517,384 B，首次实际 9,119,172 B，全量 31,978,438 B。 [固定快照](reviews/m7-0190-duel-6ca8d32f-packet.md)

2026-12-27 **M7 0.19.0 D2 R2 · 双杯与单周通过**。T4 独立复审通过。原有 1 项 P1、2 项 P2、1 项 P3 关闭。周一按净额核算，复测 ¥399.41 及 ¥142.38。D3 补顶栏实时比分与专属提示。 产品 `79054223`，115 文件 1,058 测试通过，CORE 5,518,611 B，首次实际 9,120,637 B，全量 31,979,665 B。 [固定快照](reviews/m7-0190-duel-r2-79054223-packet.md)

2026-12-27 **M7 0.19.0 D3 · 五杯暂缓放行**。T4 确认 #1 和 #4 的工程数据，3 项 P2 待复审。星结工具槽、跨局同类照片、写盘时提前揭榜均已复现。 产品 `ab154921`，116 文件 1,064 测试通过，CORE 5,553,212 B，首次实际 9,162,401 B，全量 32,014,266 B。 [固定快照](reviews/m7-0190-five-ab154921-packet.md)

2026-12-27 **M7 0.19.0 D3 R2 · 完整工程版通过**。T4 独立静态复审通过，前三项 P2 关闭。季度照按比赛保存，Sol 起源插槽与慢写入演出复验通过。 产品 `be6610ce`，116 文件 1,065 测试通过，CORE 5,553,527 B，首次实际 9,162,752 B，全量 32,014,581 B。 [固定快照](reviews/m7-0190-five-r2-be6610ce-packet.md)

2026-12-27 **M7 0.19.0 D3 R3 · 长档优化暂缓放行**。20 个赛季截点和 1,535 张回执通过。独立复审另发现 1 项 P2，连续训练后自动档与现场导出的字段顺序不同，已复现。 产品 `a0a90b86`，117 文件 1,070 测试通过，CORE 5,555,011 B，首次实际 9,165,714 B，全量 32,016,065 B。 [固定快照](reviews/m7-0190-long-a0a90b86-packet.md)

2026-12-27 **M7 0.19.0 D3 R4 · 整版工程放行**。独立 T4 整版复审通过。训练结束后的快照顺序已修复，20 个赛季截点、五杯和跨代导入复测完成。 产品 `13b1e3d3`，117 文件 1,072 测试通过，CORE 5,555,226 B，首次实际 9,166,144 B，全量 32,016,280 B。 [固定快照](reviews/m7-0190-ordered-13b1e3d3-packet.md)

2026-12-27 **M7 0.19.0 D4 R1 · 发行预检通过**。游戏 13b1e3d3 保持不变。T4 复核同意出包，先补齐 1 项 P3 验包器建议。 打包工具 `f19b33e6`，117 文件 1,072 测试通过，CORE 5,555,226 B，首次实际 9,166,144 B，全量 32,016,280 B。 [固定快照](reviews/m7-0190-preview-f19b33e6-packet.md)

2026-12-27 **M7 0.19.0 D4 R2 · 验包放行，静态战报需修正**。独立 T4 已关闭工具 P3。游戏 13b1e3d3 的一处减动效字幕裁切在实机复看时发现，追加修复。 打包工具 `8652a87f`，117 文件 1,072 测试通过，CORE 5,555,226 B，首次实际 9,166,144 B，全量 32,016,280 B。 [固定快照](reviews/m7-0190-verify-8652a87f-packet.md)

2026-12-27 **M7 0.19.0 D3 R5 · 最终产品放行**。静态战报 24 组 96 个标签越界归零，T4 复核通过。正常演出、战术、存档与内容规则保持一致。 产品 `80cde556`，117 文件 1,072 测试通过，CORE 5,555,255 B，首次实际 9,166,173 B，全量 32,016,309 B。 [固定快照](reviews/m7-0190-still-80cde556-packet.md)

2026-12-27 **M7 0.19.0 D4 R3 · M7 本地交付完成**。[交付说明](../docs/M7_0190_RELEASE.md) 已归档。游戏产品 `80cde556`，四个节点通过独立静态复核。两次出包逐字节相同，945 项零差异。Chrome 和 Edge 各 19 组实测均通过。真人理解度、盲认和长驻未测。 打包工具 `e8a33be4`，117 文件 1,072 测试通过，CORE 5,555,255 B，首次实际 9,166,173 B，全量 32,016,309 B。 [固定快照](reviews/m7-0190-release-e8a33be4-packet.md)

2026-12-29 **UI 4.0.2 · 0.19.1 工程与合流**。工程准备 `10a631c0` 保持 Web 源码隔离。切版初测暴露旧城市输入不兼容，仅重建五份现行样本。浏览器捕获的 Zod 编译探测触发 CSP，改用免 JIT 校验。118 文件、1,089 测试通过后，零冲突合入 Carbon `4584348c`。合流 `fcd58e95` 同步启用 VG-16，修正英文、字号、星图端点和名牌。后续 `f597ea3b` 补齐五档地标留白，`1d919b65` 修复剧场首帧按键遗漏，两端各连续三轮复测通过。[回归记录](reviews/ui402-0191-1d919b65-packet.md)

2026-12-29 **M7 0.19.1 · 本地 Web 交付**。产品 `1d919b65`，打包 `7afc1376`。118 文件、1,091 测试通过。双端各完成 34 个界面场景、21 份旧档各导入两次、19 组正式包流程、76 条委托命令与 24 组战报复核。CORE 5,759,636 B，最大 WARM 4,449,349 B，Chrome 首次实际 9,322,172 B，全量 32,389,970 B。两处新目录生成的 ZIP 及校验文件逐字节相同，947 项零差异。旧版与历史审查目录原样保留。[交付说明](../docs/M7_0191_RELEASE.md) · [验收汇总](m7/0191/delivery/summary.json)

2026-12-30 **M7 0.20.0 · UI 5.0 总合流与本地 Web 封版**。合流 `4040e49b`、`7839c43c`。四项确定性加固与内核接口接通后，候选 `c51938d0` 在两端各出现一例英文战报越界。修复并固定产品与工具 `714076bb`。工程 123 文件、1,134 项测试通过，三端 65 档迁入和续玩一致，调优后 1,063 条轨迹逐步核对零差异。Chrome、Edge 各通过 90 组 UI 5.0 矩阵、34 组旧界面回归、130 次旧档导入、19 组正式包流程、24 组标准及 156 组扩展战报、6 组触控导出与荣誉柜操作。两次独立构建与最终目录各 1,603 个文件逐字节一致。ZIP 经 Node 与 .NET 分别核验 1,601 项。四处历史发行目录和三份未跟踪原件均无变化。[发行说明](../docs/M7_0200_RELEASE.md) · [验收汇总](m7/0200/delivery/summary.json) · [复核记录](reviews/ui5-0200-release-packet.md)

2026-12-30 **M7 0.20.1 · UI 5.0.1 实机与城市再平衡**。从 `6416ed35` 新建 `release/0.20.1-ui5-closure`。先记录旧发行包、0200 证据和三份未跟踪文档的摘要及修改时间。重新生成 9 版继承 worker，修正城市合成样本和周一投标，增加工作日提前分包、维护现金预留和参与竞标的条件。旧版对照改为读取 0.19.1 的观察与分派两端，丢弃误用新版观察导致策略趋同的结果。在 576 / 1,728 窗内硬违约为 20.93% / 13.24%，九策略空标 17。轮换组 36/36 对反转，26/26 伙伴具备反例。三端 1,064 条轨迹 64,150 步差异 0。千局单线程首轮 36.365 秒，记录五次超时样本后，仅给本机测试进程指定性能核，完整千局 28.161 秒。产品提交后又在打包时用默认调度复测 33.301 秒。其余测试与构建结束后，按默认调度独立复验 23.834 秒。八次命令数、时段和终态摘要一致。[平衡与限制](reviews/core-0201-balance-packet.md)

2026-12-30 **M7 0.20.1 · 本地发行验签**。修复工位、前景与五杯、竖屏试衣、底栏与标题、实时擂台。补研发长按和重复按键、空间加成、衣橱全量、漫画、小物和长档落盘检查。旧断言只认 8 个源图，另有并行重负载下测试超时，修正数量并分开复跑后工程 123 文件 1,135 测试通过。首个候选 `a56cb458` 在 390 px 调用隐藏的地图入口，已撤下。改用移动端终端。第二个候选 `cb7256a8` 在造桥结算触发 Pixi 警告。重分奖杯图层并调整竖屏位置后，补跑全量工程、双端矩阵和两种地图入口。重新固定产品与工具 `39dbef58c7330eb5a5500a9c9efddaab6d845d51`。Chrome 和 Edge 各通过 10 + 90 + 34 项界面检查、138 次导入、14 次载入、10 份双步续玩、19 组正式包流程、24 + 156 组战报、6 组触控导出。正式 ZIP 41,039,925 字节，SHA-256 为 `6a6a6c215c1f11c7d7d15ee7076e635a29ce3439b46d3ae84ce934550c1acd02`。A/B 与最终目录逐字节相同。五处历史发行、140 份 0200 证据及三份原件复核差异 0。[发行说明](../docs/M7_0201_RELEASE.md) · [验收汇总](m7/0201/delivery/summary.json) · [复核记录](reviews/ui5-0201-release-packet.md)

2026-12-30 **M8 0.21.0 · 总合流和产品检查点**　从 `d4ef5b4b` 保留四个合并 `753d3e4e`、`28612c75`、`3cc99267`、`f85708db`，1,205 条路径互斥。启用内置姐妹内容并重算向量、场景、十代继承目标与回放。统一九人学院装预载，处理首次安装目录缓存、重连预热和 Web Audio 手势。核对第 21–30 批及 Neon 第 31 批的 15 个旧图映射和独立目录映射。早期曾命中旧测试替身、断网刷新回退、音频警告与窄屏拖拽时序。修订后 129 文件 1,195 项通过，Chrome、Edge 各通过 11/11、99/99、34/34、构建版 162 次双槽导入与 156/156 战报。三端各 81 份旧档整周续玩、1,114 条轨迹 105,250 步逐步一致。24 项经营实验全部重演。并发千局曾达 52.961 秒，正式指定调度墙钟 23.613 / 23.364 / 23.383 秒，进程总时长 24.139 / 23.872 / 23.894 秒。[内核及构建验收](m7/0210/closure.json)。

2026-12-30 **M8 0.21.0 · 本地 Web 正式发行验收**　产品与工具 `fc6ca3d7e9ef30d26599abc26b1240c991b5dd81`，锁定 `oot-alpha-3c0ae5e2ca67`。预检包 6 项负例通过。两次独立构建与正式交付目录各 2,015 个文件零差异，ZIP 57,205,121 B，SHA-256 `4b61fc2f16dce27da782ba883b631763a2a044c14674a67fde00106411968c0a`。Node、.NET 独立核对 2,013 项，双启动器自检与默认 4200 端口通过。Chrome、Edge 两端各实跑 81 份双槽、16 次载入、12 次续玩、19 个实玩流程、6 个触控导出、24 项标准战报及 156 项矩阵。首轮矩阵参数顺序有误，按使用说明更正后完整重跑。浏览器 404、错误与 CSP 违规均为零。六个旧包、三份原件和 0201 证据保持不变，历史美术锚点干净。仅本机交付。[玩家入口](../docs/M7_0210_RELEASE.md) · [发行复核](reviews/m8-0210-release-packet.md) · [验收汇总](m7/0210/delivery/summary.json)。
