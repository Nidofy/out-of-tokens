# R12 独立内容与双语样例

2026-12-25。入口 [a3f3ae6](../../../../reviews/m6-r11-a3f3ae6-packet.md)。开发引擎 0.17.0-dev.r10，活动战役 office-2。以仓库根为工作目录，使用 Node 24、项目 pnpm 和已有工作区依赖。[命令与退出码](commands.log)保留首次失败和修订顺序。

## 数据和运行边界

- [独立输入清单](inventory-final.json)覆盖三份新 JSON、组织、委托和双语哈希。独立版本 city-v1，SHA-256 对已校验的规则与模板按对象键排序，数组保序。文案单列。完整战役规则指纹仍为 `20aad5da350fdaa420786d8c4c9afc474294421712aecea8613212bc6943b067`。
- [内容校验](../../../../../packages/oot-content/src/browser.ts)与 [Node 入口](../../../../../packages/oot-content/src/index.ts)提供独立加载。先核引用、证据与乘积，再临时组装旧 Template 进行二次校验。无生产载入、普通池登记或新命令。职能画像 book-zhou 沿用旧人物的 normal，书目单的委托类别为 expert，名单与原角色不变。
- 两客户书社与茶饮、两同行 budget 与 boutique，三定位与 900/1000/1100‰ 报价。只备 tech-dd、标准样机、两道按模板择一的范围题。四项压力基准均暂取中性 500。第 3 章非城市保底 fallback-archive 对齐普通 guide，每期 20 WP、5 工作槽、基础报酬 1000，multi 两期，零需求项，无人员或部署硬线。以上为独立切片取值，激活前按 R13 另验。
- [两张卡与 S4–S7 双语预期](cards-final.md)只用公开 DTO 和独立词表。自然 WP、整数分、截止槽、文字负载、先预计后验证、无图同操作均有样例。S6 保留后续商业线索，D+1，首期和合计仍 40 WP。S7 评标、签约、10/40 救火分别取样，救火不在开放动作中。此处为文字数据样例，未接界面与真实交易。

## 验收与复现

| 用例 | 目标 | 输入 | 期望 | 实测 | 证据 | 判定 | 责任复验 |
|---|---|---|---|---|---|---|---|
| E01 | 规则与文本 | 2+2、两单和保底、36 组坏输入 | 严格拒错、文字不改规则 | 通过，另拒缺基础倍率 | [反例](../../../../../packages/oot-content/city-slice.test.ts)、focus-5.log | 本卡通过 | T3，R13 复验激活 |
| E02 | 数据向量 | 两单、四种人设和低毛利对照 | 9 行与协议一致 | 卷王 low 676/978、676/882，精品 pass 676/903 | [向量](../../../../../packages/oot-content/city-vectors.test.ts) | 本卡通过 | T1，R13 真抽样 |
| A07/E02 | 人数与负载 | 乙未出勤，可用、锁定、不支持模式 | C 100/80/80，乙不给证明或产能 | 一致。满载 wrapper 仍有一人，C 80。130.001% 拒绝 | focus-5.log | 数据通过 | T1，R13 复核冻结及临签 |
| S4–S7 | 单位、顺序、状态 | 公开 DTO，英中，缺图 | 不借私有字段补算 | 40→50 禁签，另列仍 40，获选预付 0。救火 47725/14318/33407，退 14318 另罚 12450 分，返工 2 WP | [展示断言](../../../../../apps/web/city-displays.test.ts)、cards-final.md | 样例通过 | T2，R15 |
| A01/A02 | 生产保持 | Node、Web、DSH，114 张原委托，75 组与 1,033 个历史状态 | 无差异、无新增依赖 | 严格类型、51 项定向、699 项全检通过 | types-5.log、check-5.log、manifest-5.json、verify.mjs | 本地复验 | T0 |
| X04 | 包体和资源分类 | 以 R11 修订为基线 | 不进入生产 | 357 项离线清单与 DSH 一致，core 5,968,855 B，deferred 10,866,142 B，增量 0 | budget.json | 仍观察 | R13 |

首测 e01-red 为输入和函数缺失。build-1 发现基础倍率可选，补显式拒绝。types-1 的定长断言改为显式两行。focus-2 将公开 extraWorkSlots 误判为内部 extraWork，改成完整字段匹配。第 3、4、5 轮分别通过 694、698、699 项，新增人数、倍率、信任和三档报价及过期报告对照。早期 cards.md、inventory.json 保留作第 4 轮结果。以带 final 后缀的清单为准。verify-1 在四段算例通过后检出 R11 包的一处清单链接多了一层目录，修正相对路径后重验。

```text
pnpm check
node node_modules/typescript/bin/tsc --noEmit --pretty false --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --skipLibCheck --types node --verbatimModuleSyntax --ignoreConfig packages/oot-content/city-slice.test.ts packages/oot-content/city-vectors.test.ts apps/web/city-displays.test.ts --resolveJsonModule
node node_modules/vitest/vitest.mjs run packages/oot-content/city-slice.test.ts packages/oot-content/city-vectors.test.ts apps/web/city-displays.test.ts --reporter=verbose
node --import tsx harness/m6/R12/a3f3ae6/content-01/inventory.mjs
node --import tsx harness/m6/R12/a3f3ae6/content-01/inventory.mjs --cards
node harness/m6/R12/a3f3ae6/content-01/verify.mjs
```

verify.mjs 依 R10 预先登记的版本、别名和实际包体差异规则重跑三段基线与平衡示例，复核旧回放、执行矩阵、生产构建、三端独立输入、文档链接和改动范围。历史 0.16.4 的校验器不作当前版本入口。未使用正式经营样本、真实存档或性能批。未启动 R13、G1 或外部审查。
