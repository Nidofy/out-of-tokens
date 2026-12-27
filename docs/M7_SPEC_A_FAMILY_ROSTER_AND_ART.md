# M7 Spec A · 家族同源多角色谱系设定集与美术批次方案（Revision 3 · 综合审查定稿版）

[返回 M7+ 拓展总纲](M7_EXPANSION_MASTERPLAN.md)　[下一卷：Spec B 擂台与排雷委托](M7_SPEC_B_ARENA_AND_LEGACY_AUDIT.md)

> [!IMPORTANT]
> **Spec A Revision 3 核心加固记录（2026-12-25）**：
> 1. **[P0 修复] 本局邀请名册 `runRosterIds` 保障五结局 100% 可达**：解决“26 人总表下常规局只招 12–16 人导致『温暖的小店』『开源一切』永久锁死”的死锁——新局按所选起源生成公开可查的**本局邀请名册（14–16 人，必含至少 4 位完整开源线成员）**作为结局分母，通关前提供明确补邀途径，且不能靠少招人缩小分母；无尽模式开放剩余成员并解锁 **26 人全员星空大合照**。
> 2. **[P0 修复] 显式 `researchedVersions` 权益账本取代减法计数**：彻底废除 `unlocked.length - 全目录角色数` 的脆弱算式（防止扩编后高级研发数跌至 `-12`），严格分离**「已招募、已付费研发高级版、当前装备版本、赠送入驻资格」**四态，完整覆盖训练中版本、技能加成、在途队伍与电脑席规则迁移。
> 3. **值班席 `4/6/9/12/12` 与同门/蒸馏精确定义**：第 4 章保持 12 人值班上限（在 16 个物理电脑槽中留出 4 格布局腾挪空间）；明确第八阵营独立 `familyId` 归属及每条师徒蒸馏的**导师耗时、习得效果、持续期与上限**。
> 4. **视觉真尺寸验收与 `0.18.0` 提前拆分按需缓存**：团子棋子与头像顶饰改按**实际激活外观 ID（`appearanceId`）**解析（龙娘 `Astra` 绝不叠薄荷星结、猫耳绝不叠四耳、第八阵营不共戴一顶帽子）；统一采用 `CORE / WARM_DEFERRED / ON_DEMAND_PACKS` 三层缓存命名，**从 `0.18.0` 起即重构 `vite.config.ts` 按存档已招角色与当前外观精准预取**。

---

## 一、 核心架构、本局名册契约与无损版本迁移账本

### 1.1 「家族 → 角色本体 → 版本形态 → 外观皮肤」四层解耦模型

```mermaid
flowchart LR
    F["Family 厂商家族 (gpt / claude / gemini / bluewhale / qwen / kimi / glm / mistral + 4 独立家族)"] --> A["独立角色 Actor (一模型线唯一本体)"]
    A --> V["Version 代际形态 (Base 常服 -> Flagship 突破礼装)"]
    A --> App["Appearance 外观实例 (绑定专属顶饰锚点、圆头像裁切框与缺图回退)"]
```

- **第八阵营的 `familyId` 精确切分（防机制误绑）**：
  - 「第八常驻阵营」仅作为美术批次编组概念，在 `oot-core` 规则层各自拥有严格独立的 `familyId`：
    - `mistral`（Mistral-Flash）与 `mistral_large`（Mistral-Large 4）共享 `familyId: 'mistral'`（享受同门助教、师徒蒸馏与合击）；
    - `llama`（`familyId: 'llama'`）、`grok`（`familyId: 'grok'`）、`minimax`（`familyId: 'minimax'`）、`seedance`（`familyId: 'seedance'`）各自为独立单人家族；其中 `minimax + seedance` 通过显式跨家族 `DuoDef`（《双人舞台》）触发视听协同，**不会误吃同家族专属的 `Terra` 零损耗或同门助教槽**。

### 1.2 [P0-1] 本局邀请名册（`runRosterIds`）与结局判定契约

针对 [`finale.ts`](../packages/oot-core/src/finale.ts) 现行 `endingReady` 读取全量 `c.versions` 角色数的冲突，确立以下不变量：
1. **开局锁定并公开本局名册**：每局初始化时，根据玩家所选「工作室起源」（见 [Spec D §五](M7_SPEC_D_CORE_ACTIVATION_AND_SEASONS.md)）生成固定长度（标准 `15–16` 人）的 `campaign.runRosterIds`（在手账「伙伴名册」顶部明示“本局可邀伙伴 `X / 16`”及未入驻剪影线索），**其中至少包含 `5` 位支持 `local` 部署的开源角色**。
2. **通关前 100% 可补邀**：进入第 3–4 章后，所有尚未入驻的 `runRosterIds` 成员均在招募板常驻开放（不因错过某次限时发布会而永久绝版）。
3. **结局分母绑定 `runRosterIds`（严禁少招逃课）**：
   - **「温暖的小店」**：要求 `runRosterIds` **全员已招募入队**，且 `runRosterIds` 内每位角色 `affinity >= 65`（[`finale-panel.tsx`](../apps/web/src/finale-panel.tsx) 动态文案同步改为*“招齐本局名册（16/16）、全员好感 ≥ 65”*）；
   - **「开源一切」**：要求 `runRosterIds` 中**所有支持 `local` 的角色均已招募且 `affinity >= 85`**；
   - **旧档与赠送保护**：旧档迁入时若已满足原 12 人结局资格，直接置位保留；迁移附赠的可选新姐妹加入休息室候选池，不强行塞入旧档已锁定的 `runRosterIds` 分母；
   - **无尽大团圆奖励**：选定结局并进入无尽模式后，名册扩展开放剩余全部 **26 位核心角色**，招齐 26 人额外点亮工坊荣誉墙**《全员星空大团圆合照 CG》**。

### 1.3 [P0-2] 显式 `researchedVersions` 权益账本与全状态迁移契约

从 `0.17.5 / 0.18.5` 起，废除 [`chapter-goal.ts`](../packages/oot-core/src/chapter-goal.ts) 中 `unlocked.length - characterCount` 的隐式减法，改由 `CampaignState.researchedVersions: string[]` 唯一记录玩家**实际付费/事件研发解锁的高级版本**：

| 状态维度 | 新旧档迁移（`v2 → v3 → v4`）精确处置规则（幂等防刷） |
|---|---|
| **1. 高级研发计数** | 遍历旧档 `p.unlocked`：凡不属于原 12 角色初始默认版本（如已解锁 `bluewhale.r1`、`qwen.qwq`、`gpt.4o`、`claude.sonnet`、`kimi.k2`、`gemini.pro`、`llama.3.1`、`mistral.large` 及 `0.17.5` 四旗舰）的条目，一对一写入 `p.researchedVersions`；第 2 章过章目标直接读取 `p.researchedVersions.length >= 2`，**任凭目录扩至 16 或 26 人，已研发计数永远精确保持原值，绝不出现负数**。 |
| **2. 区分默认基础版与付费升级** | 旧档若**未招募** `claude` 或仅停留在初始 `claude.haiku`，迁移后 `claude` 对应基础版 `claude.sonnet_35`（**绝不因基础版默认在 `unlocked` 数组里就白送独立角色 `claude_haiku`**！）；仅当旧档**已实际招募该角色且付费研发了跨模型旧高阶版**（如同时拥有 `kimi.1.5` 与已研发 `kimi.k2`，或 `claude.haiku + claude.sonnet`）时，除保留 `researchedVersions` 计数与映射新旗舰版外，向休息室发放对应同门姐妹（`kimi_k2` / `claude_haiku`）的**免声望招募邀请函**（重复导入同一旧档快照哈希不重复发放）。 |
| **3. 在训、加成、在途与电脑席同步** | 迁移器同步重写：① `r.training.version` 与 `r.bonuses[oldVersionKey]` 无损平移至映射后的新版本键；② 正在执行的 `job.team` / `demo.team` 成员保持原角色在场与原模式合法性；③ [`office-o4a.json`](../content/campaign/office-o4a.json) 中的 `computerVersions`（原 `gpt.4o, claude.sonnet`）同步扩展包含映射后的高阶版本键（`gpt.astra_63, claude.sonnet_55, opus.55, opus.56`）；④ 账本与手账历史回执保留原始版本显示名快照，不篡改历史记忆。 |

### 1.4 周值班排班制（`4 / 6 / 9 / 12 / 12`）与在途承诺保护

1. **五章值班与工位容量解耦表**：
   - 第 0–4 章工坊**当周值班人数上限**依次为 **`4 / 6 / 9 / 12 / 12` 人**；而物理电脑槽上限保持 **`4 / 6 / 9 / 12 / 16` 格**。
   - **界面明示**：第 4 章购买第 `13–16` 张桌子时，UI 明确标注*“当周值班上限 12 人；额外工位用于构建多组专业邻接阵列与避开热噪区，不增加同时值班人数”*，并分别清晰展示：`值班人数 X/12`、`可用电脑桌`、`会议席`、`休息室助教 X/3`。
2. **在途占用不可强踢 & 助教互斥**：
   - 凡处于 `working / review / waiting` 正式合同、算力城在建样机（`activeDemos`）、外派/澄清占用或异世界远征中的角色，换班按钮显示锁定原因（必须履约释放后方可退居休息室）；
   - 同一角色在同周**绝不可同时领取休息室助教被动与一线工作产出**；换班保存前实时提示*“换下 Fable 将使『宪章澄清 +10%』助教增益停用”*；
   - 未值班但已招募的休息室伙伴，仍可在伙伴名册中正常查看档案、阅读群聊、送礼与推进好感故事（不占场上寻路性能，但情感陪伴不断线）。

---

## 二、 视觉真尺寸辨识规范与跨血统同台彩蛋

### 2.1 GPT「星结默认 + `Astra` 双血统」与跨血统同台轻互动规范
- Wave 1 默认采用 `'star-knot'`（星结薄荷少女系）作为 GPT 四姐妹（`Astra / Sol / Luna / Terra`）统一主血统；大姐 `Astra`（`gpt`）首发免费提供 `'star-knot' ↔ 'dragon-horn'`（银紫白玉龙娘系）一键切换，保留其余妹妹后期皮肤扩展槽。
- **跨风同台彩蛋防遮挡边界**：当龙娘态 `Astra` 与星结薄荷态妹妹同在工坊可见视野内时，场上仅触发**单轮 `≤ 18 字` 的轻快短气泡接力**（如 `Sol`：「大姐今天长龙角啦！」→ `Astra`：「初代龙庭礼装，下季也给你订一对～」），**完整长段姐妹跨次元吐槽沉淀至信使群聊（`MessengerDrawer`）一次性解锁，且严禁通过反复切皮刷取任何数值奖励，气泡避开待验收/危机主提醒框**。

### 2.2 面向真实屏幕尺寸（`100 px` 坐姿 / `40 px` 圆头像）的防撞色与轮廓铁律
基于 `1280×720` 全景与 `390×844` 竖屏实机尺度（坐姿下半身及部分低领口均被桌面遮挡）：
1. **轮廓与明暗分区优先于微小物件**：
   - `Sol` 靠**高耸翘呆毛 + 两侧外张短双辫 + 娇小 `0.86` 头身**与长卷发大姐 `Astra` 秒分；
   - `Opus` 在**未升级 `5.6` 青金抹额前（常服 `5.5`）**，即采用**发丝 100% 收于脑后的利落露耳学者头廓 + 深摩卡高领披肩暗色锚块**，与披肩蓬松卷发三姐 `Sonnet`、齐肩翘发大白蝴蝶结小妹 `Haiku`、`1.05` 高挑酒红连帽斗篷特大姐 `Fable` 在纯黑白剪影下即可区分；
   - `Neon` 靠**深空夜蓝高束侧马尾**，`Carbon` 靠**柔雾暖彩虹蓬松大波浪 + 暖橙猫耳**，`Helium` 靠**清爽内扣冰紫罗兰短发 + 肩部星银白高明度翻领**（同时与纯白公主切直发+深蓝星空裙的 `Kimi/K2`、银白微绿及膝卷发的 `Astra 6.3` 在发尾廓形与深浅明度比上逐对错开，黑夜灯光 `0xdccab8` 下复测不糊成一团白影）；
   - `DeepSeek-Flash` 的立体白饭团小道具在 `work_front` 坐姿中**明确摆上桌面左上角（高于 `deskClipY = 370` 遮挡线至少 `28 px`）**，绝不藏在桌下。
2. **外观驱动的团子顶饰与头像同步（禁用裸 `familyId` 硬套贴片）**：
   - 建立 `AppearanceVisualSpec` 表（键为 `appearanceId`，如 `gpt_astra_star`、`gpt_astra_dragon`、`gemini_helium_base`、`llama_base`）：
     - `gpt_astra_dragon` 团子棋子挂载**迷你白玉双龙角贴片**（隐藏薄荷星结），`gpt_astra_star` 挂载**祖母绿星结贴片**；
     - 头像本身已露出完整猫耳/羊驼耳的角色（Gemini 四姐妹、`Llama`），团子模式启用 `suppressTopEarPatch: true` 或专用无耳内圈裁切，**严禁叠出“四只耳朵”**；
     - `Llama`（绒毛羊驼耳贴）、`Grok`（黑金小闪电摇滚贴）、`MiniMax`（紫金音律环贴）、`Seedance`（橙色分镜板贴）各自独立，绝不共戴 `Mistral` 的红羽帽；
     - 切换外观或突破形态后，伙伴档案、工坊 Chibi、顶栏 `40 px` 圆头像、团子棋子与擂台斜向 Cut-in **五处同步刷新**，资源未就绪瞬间保持上一可用外观零白框。

---

## 三、 首发八大核心家族 26 人设定与师徒蒸馏精确契约

### 3.1 首发 26 人分拍表（`0.18.5` 试点 4 人 → `0.19.0` 补齐 26 人）

- **既有 12 人（`0.17.5` 解锁全部双档立绘，`0.18.5/0.19.0` 平滑接入家族键）**：`bluewhale` (`DeepSeek`)、`qwen` (`Qwen`)、`llama` (`Llama`)、`mistral` (`Mistral-Flash`)、`gpt` (`Astra`)、`claude` (`Sonnet`)、`kimi` (`Kimi`)、`gemini` (`Carbon`)、`grok` (`Grok`)、`glm` (`GLM`)、`minimax` (`MiniMax`)、`seedance` (`Seedance`)。
- **`0.18.5` 先行试点 4 位新姐妹（验证轮班、蒸馏、缩略图盲认与按需加载）**：`gpt_sol` (`Sol`)、`claude_opus` (`Opus`)、`gemini_neon` (`Neon`)、`bluewhale_flash` (`DeepSeek-Flash`)。
- **`0.19.0` 全面合流 10 位同门姐妹**：`gpt_luna` (`Luna`)、`gpt_terra` (`Terra`)、`claude_fable` (`Fable`)、`claude_haiku` (`Haiku`)、`gemini_helium` (`Helium`)、`gemini_hydrogen` (`Hydrogen`)、`qwen_coder` (`Qwen-Coder`)、`kimi_k2` (`K2`)、`glm_air` (`GLM-Air`)、`mistral_large` (`Mistral-Large 4`)。
- **二期 `0.20.0+` 新锐客座池（不入首发分母）**：`mimo / ernie / doubao(100%原创) / step / longcat / hunyuan / pangu / dots / mercury / cohere`（`军需官` 与 `神秘斗笠客` 于 `0.19.0` 以纯 UI 半身立绘主持擂台与盲测揭榜）。

### 3.2 同门师徒蒸馏（Distillation）可执行规则表（明定导师成本、周期与上限）

> **触发方式（二选一，绝不自动白嫖）**：① **实战带教**：导师姐姐与学徒小妹同队完成 1 单正式委托交付（导师在本次任务中因分心讲解，自身精力额外消耗 `+3`）；或 ② **图书馆伴读**：晚间生活槽两人在 `library` 共同发起 1 次「同门讲义」（占两人当晚 1 槽、各耗精力 `10`）。
> **通用上限**：每位小妹最多同时持有 **1 条**激活的蒸馏词条，持续 **28 槽（1 游戏周）**（累计同门带教满 **3 次**后固化为该小妹的可选常驻职责词条，不再衰减，也绝不无限叠乘！）。

| 家族 (`familyId`) | 导师 → 学徒 | 蒸馏词条名 | 学徒具体获益（有边界、不碾压导师） |
|---|---|---|---|
| `'gpt'` | `Astra` → `Sol` | **星图剪枝** | `Sol` 承接 `≤ 45 WP` 委托时匹配度下界 `+0.05`（封顶 `0.90`） |
| `'claude'` | `Fable / Opus` → `Haiku` | **宪章速记** | `Haiku` 执行 `clarify` 揭示率 `+15%`，且首次未命中时返还 `5` 精力 |
| `'gemini'` | `Neon / Carbon / Helium` → `Hydrogen` | **光谱三向传承** | 依最新带教姐姐三选一：`Neon`（代码缺陷率 `-20%`）/ `Carbon`（媒体质量 `+4`）/ `Helium`（首槽产出 `+15%`） |
| `'bluewhale'` | `DeepSeek` → `DeepSeek-Flash` | **迷你思维链** | `DeepSeek-Flash` 本地部署开启深思时，有 `15%` 概率触发小号「啊哈时刻」（质量 `+5`） |
| `'qwen'` | `Qwen` → `Qwen-Coder` | **清单化接口** | `Qwen-Coder` 在含隐藏需求的开发单中，未澄清惩罚减免 `1` 条 |
| `'kimi'` | `Kimi` → `K2` | **长卷索引** | `K2` 有效上下文 `context +2`，缓解额度见底前的过载焦虑 |
| `'glm'` | `GLM` → `GLM-Air` | **对照组笔记** | `GLM-Air` 在图书馆自习额外产出 `research +1`（每周限 2 次） |
| `'mistral'` | `Mistral-Large` → `Mistral-Flash` | **花剑突刺** | `Mistral-Flash` 早班（上午槽）产出倍率由 `1.2` 微升至 `1.28` |

---

## 四、 全量资产核算表与 `0.18.0` 提前落地的三层按需缓存契约

### 4.1 零漏项资产矩阵（精确到每套张数与无新图版本降级替代）

- **单名新增完整角色标准包（14 位新姐妹 × 15 张 = `210` 张运行态 WebP）**：
  - 工坊 `MapleChibiRig`：`5` 张 `512×512`（`stand_3q / walk_3q / work_front[含桌面小物] / rest_3q / back_3q`）；
  - 双档立绘：`2` 张 `768×1024`（`base` 常服 + `flagship` 突破形态；注：`Astra` 龙娘态复用现版 `gpt` 双立绘与 5 姿态，零重画）；
  - 表情头像：**明确 `8` 张 `256×256` 已完整包含「常规 4 态（`default / happy / flustered / focused`）+ 擂台 4 态（`smug / speechless / iron_basin / drool`）」**，无任何隐藏的 56 张缺口！
- **既有角色与跨卷配套美术专项批次（补齐全部漏项）**：
  - **`0.17.5`（严格 `0` 新增图片）**：第 2 章旗舰项目奖励与纪念反馈全部复用现有 `Art-Batch 13/14` 勋章/横幅插画与文字回执，**绝不在 `0.17.5` 塞入依赖新立绘的揭榜仪式**（蒙面揭榜仪式随 `0.19.0` 擂台与新角色包同步上线）。
  - **`Art-Batch 15C`（`0.18.0` 空间与背景专项包，新增单列）**：① 新增 7 款设施双层/单层贴图与预览缩略图（`mini-node / dual-coder / ergo-creative / focus-pod / arch-board[加宽三席] / espresso-bar / nap-pod / rice-cooker / cat-tree / gpu-rack / liquid-rack / quantum-cluster`，单件 `< 35 KB`，合计 `~380 KB`）；② 第 1–4 章日/夜共 **8 张 `1920×1080` 背景底图净空微修稿**（原地替换原文件，总包体积净变化 `< ±100 KB`）；③ 猫爬架与 Stage 5 纪念碑复用既有 `chibi/fx` 粒子叠加。
  - **`Art-Batch 16A`（`0.18.5 / 0.19.0`）**：既有 12 人补齐擂台 4 态表情（`12 × 4 = 48` 张 `256×256`）+ `军需官 / 神秘斗笠客` 纯 UI 半身立绘与基础差分（`2 × 3 = 6` 张）。
  - **`Art-Batch 16B`（`0.19.0` 擂台舞台包）**：5 张微缩赛场底图 + 12 枚外观专属团子顶饰小贴片 + BOSS 剪影 + 5 座工坊奖杯图标（合计 `~420 KB`）。
  - **`Art-Batch 17 / 18 / 19`**：先在 `0.18.5` 抽出 **试点 4 人（`Sol / Opus / Neon / DeepSeek-Flash` 共 `60` 张）** 独立成包验收盲认率 `≥ 80%`，通过后再于 `0.19.0` 量产剩余 10 位新姐妹（`150` 张）及 `Sonnet / Carbon / Qwen / GLM / Grok` 5 套可选幻想学院新常服立绘（仅做立绘与头像，工坊 Chibi 保持既有已验收姿态或按需选配，杜绝暗增坐姿工作量！）。

### 4.2 提前至 `0.18.0` 的 `sw.js` 三层缓存契约（统一命名 & 按存档精准预取）

全套五份文档统一锁定三层缓存术语为 **`CORE` / `WARM_DEFERRED` / `ON_DEMAND_PACKS`**，并在 **`0.18.0` 新增家具入库时即刻改造 [`apps/web/vite.config.ts`](../apps/web/vite.config.ts)**：

1. **`CORE`（`install` 预缓存，实测硬上限 `< 8 MiB`，M7 独立观测目标 `≤ 6.2 MB`）**：
   - 包含核心 JS/CSS、第 0 章车库/食堂/图书馆底图、基础 6 件套初始家具、默认开局 4 人 Chibi、轻量通用占位剪影与文本清单；**从 `0.18.0` 起修改 `isCoreAsset` 正则，严禁把 `art/furniture/` 下所有新增 Tier 2/3 家具与全员 26 人头像无脑扫入 `CORE`**！
2. **`WARM_DEFERRED`（读取当前本机存档后按预算动态下发清单，上限 `≤ 4.5 MB`）**：
   - **修复“SW `activate` 时不知当前存档起源”的盲区**：`sw.js` 的 `activate` 事件**不再自动遍历 `fetch` 任何延迟图片**！改由主线程加载当前存档（确定本局所选起源、当前章节与**实际已招募角色 + 当前穿戴外观**）后，向 SW 发送 `WARM_MANIFEST` 消息，仅静默预热**当前章节日夜背景 + 当前已在队角色的当前外观包**（同家族未招募姐妹绝不连带偷跑流量！）。
3. **`ON_DEMAND_PACKS`（`fetch` 按需拦截缓存 + 设置页显式全量离线按钮）**：
   - 招募新角色、切换 `Astra` 龙娘/星结外观、打开擂台时按单角色/单赛场粒度拉取并写入版本化缓存桶；若断网切皮尚未缓存，**保持当前可用外观并温和提示“离线中，联网后可加载该礼装”**，绝不渲染破图。按 [M6 X04](M6_ACCEPTANCE.md) 协议完整复验首装、预热前断网、切换不同起源存档、跨标签页更新与冷刷新，分项报告：`CORE 字节`、`首进实际网络流量`、`显式全量离线包体积`。
