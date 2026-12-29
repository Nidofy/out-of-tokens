# 《Out of Tokens》0.19.1 本地 Web 交付

2026-12-29 · UI 4.0.2。修复透视误操作、剧场键盘错选、科技误购、评分显示以及窄屏阅读和操作问题。沿用 0.19.0 的内容、经济与结算规则。此次交付仅在本机生成，无远端发布。

## 开始游戏

1. Windows 可直接双击 [已展开的启动器](../../artifacts/0.19.1/Out-of-Tokens-0.19.1-web/start.cmd)。也可以完整解压 [Web ZIP](../../artifacts/0.19.1/Out-of-Tokens-0.19.1-web.zip)，在解压后的游戏目录运行 `node start.mjs`。需要 Node.js 24 或更高版本，无需安装项目依赖。
2. 访问 [本机游戏](http://127.0.0.1:4191/)。保留终端，结束时等游戏显示已保存，再按 Ctrl+C 关闭。端口冲突时可以使用 `node start.mjs --port 4192`。存档和离线缓存按地址、端口和浏览器配置隔离。
3. 初次体验可从新工作室开局。要试玩 15 份合成示例，从顶栏进入「存档与备份 → 文件备份 → 导入文件」。**导入同版示例会切换工作室并更新自动档。** 请先导出已有进度。示例选法和完整离线下载步骤见 [随包说明](../../artifacts/0.19.1/Out-of-Tokens-0.19.1-web/README.txt)。

## 存档边界

**0.19.0 存档请继续用 [原版启动器](../../artifacts/0.19.0/Out-of-Tokens-0.19.0-web/start.cmd) 和原端口 4190。** 本版默认改用 4191，以隔离两版的自动档。0.19.1 不能直接读取或继承 0.19.0。已用原产品 `80cde556e517b42be7b32193b9a152dc771582dc` 的样本验证拒绝路径。沿用 [0.17.1 同内容补丁惯例](M6_0171_RELEASE.md)，不把 0.19.0 的原生回执增量套入依赖旧版观测器的继承映射，也不修改存档版本字符串来绕过校验。

| 来源 | 操作与范围 |
|---|---|
| 0.19.1 | 同版正常读写，文件备份可导入 |
| 0.16.0、0.16.4 | 在旧版导出 JSON，用「跨版本继承导入」选择空手动槽，继承基础战役进度 |
| 0.17.1、0.17.5、0.18.0、0.18.5 | 由固定旧引擎重演，核对原始状态和回执，再转换到空手动槽 |

[21 份历史源档](../harness/m7/0191/inheritance.json) 在 Node 转换及浏览器恢复函数中全部通过。实际使用 [Chrome](../harness/m7/0191/delivery/import-ui-chrome.json) 和 [Edge](../harness/m7/0191/delivery/import-ui-msedge.json) 各导入两次，分别写入两个独立手动槽，84 次导入均与 Node 摘要一致，导入期间自动档未动。另对电脑席、训练、待验收、两次研发四例确认载入后的运行状态。

## 验收结果

| 检查 | 结果 |
|---|---|
| 工程门禁 | `VITEST_MAX_WORKERS=4` 下 `pnpm check` 通过 118 个文件、1,091 项测试。`git diff --check fff2375d..HEAD` 通过 |
| 界面 | Chrome 159.0.8154.113 和 Edge 159.0.4402.78 各 34/34，包括 18 项复现、手账书脊、星图连线、算力城留白以及新档和第四章断网重载。VG-16 核对英文核心面板与 CSS 字号 |
| 正式包 | 两端各 15 个示例、19 组导入与重载、8 条委托路线和 6 场中场决策。每端 76 条委托命令按序与 Node 核对，并复算结算单和账本。控制台错误、CSP 违规、失败请求均为 0 |
| 静态战报 | 每端 24 组、96 个标签，元素框和字形框均无越界 |
| 核心与预热 | CORE 5,759,636 B，限额 6,200,000 B。最大 WARM 4,449,349 B，限额 4,500,000 B |
| 新档实际请求 | Chrome 9,322,172 B，Edge 8,906,002 B。统计含重复请求，发行清单用 Chrome 实测值 |
| 完整缓存 | 767 份缓存资源合计 32,389,970 B。加上 `sw.js` 和 `offline-assets.json` 共 769 个 Web 文件。显式全量下载后，两端断网重载通过 |

委托分支采用相同起点分别导入，以下为该示例的模拟净额。不同截止期和救援条件会改变较优方案。

| 示例 | 方案一 | 方案二 | 净额较高的一方 |
|---|---:|---:|---|
| book-a | 审校 2,024.26 | 重写 1,565.47 | 审校多 458.79 |
| book-b | 审校 2,711.50 | 重写 2,750.71 | 重写多 39.21 |
| rescue-loop | 换人 2,362.44 | 原班 1,994.60 | 换人多 367.84 |
| rescue-retry | 换人 2,005.53 | 原班 2,351.51 | 原班多 345.98 |

查看 [工程与浏览器汇总](../harness/m7/0191/delivery/summary.json)、[Chrome 包内走查](../harness/m7/0191/delivery/package-smoke-chrome.json)、[Edge 包内走查](../harness/m7/0191/delivery/package-smoke-msedge.json) 和 [逐项复现说明](../harness/reviews/ui402-0191-1d919b65-packet.md)。手机与平板尺寸采用浏览器模拟。未做实体手机、Safari、真人理解度、长时间驻留或独立外部复审。

## 固定版本与校验

| 项目 | 固定值 |
|---|---|
| 产品 | `1d919b65953204723a4a5f702e2af20a50be69d2` |
| 打包与候选锁定 | `7afc1376e1dbab18e68dad7e184f6b14efb15aaf` |
| 缓存键 | `oot-alpha-e06debe2b7d2` |
| 内容版本 | `m7-seasons` |
| contentHash | `1ae8d9348115d68469ad3879d52a59af3f5b72bcb2213196424a7dcba77fb830` |
| rulesHash | `3bb3f3d5cf1962d4201478b662cbe6e721cb540688aca3e497a217e76e9332c9` |
| Web 清单摘要 | `bd205f4399c3b1fa8cd81b58800a4756687545d180512b11dc358b6427970c08` |
| ZIP SHA-256 | `091076397dfd4181c1f21927f1717ce2787b1ccc258301a89369724d40fdcdd0` |

两处新目录分别独立打包，ZIP 与 [SHA256SUMS.txt](../../artifacts/0.19.1/SHA256SUMS.txt) 逐字节相同。ZIP 28,586,084 B，展开 33,864,173 B，共 947 项。Node 逐项解压对照和 .NET ZIP 复核均为零差异。`node start.mjs --check` 与 `start.cmd --check` 均通过。

[锁定目标](../harness/m7/0191/release-target.json) · [逐项验包](../harness/m7/0191/delivery/release-verify.json) · [.NET 复核](../harness/m7/0191/delivery/zip-dotnet.json) · [预览包反向测试](../harness/m7/0191/delivery/final-negatives.txt) · [保护范围基线](../harness/m7/0191/delivery/protected.txt)
