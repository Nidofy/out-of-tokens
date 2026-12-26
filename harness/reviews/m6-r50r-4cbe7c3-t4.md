# R50r · T4 受控试验增量复验

2026-12-26。基线 `e74b2fbfa81d18b09f33b3ae7573aa67612eb510`，复验快照 `4cbe7c394dd9c7684fa0104b9bbc1ce35a08a6b7`。独立只读复验，只使用开发输入 41 和一次性夹具。

**结论**　R50r 在本次增量范围内 PASS。上轮 P2 的三项反例均已实际被批量报告读回器拒绝。正常样本重放 4 条消融、6 条调查和 27 条动作或角色分支，0 条不可用。原仓库 8 项定向检查全过。无 P0、P1 或 P2，另有 1 项 P3 影响单独诊断入口。

## 旧 P2 已闭环

`read41.mjs` 逐字节比对上轮独立目录的三份 41 反例、固定快照的归档和登记摘要。三份一致。先前已重新计算各自观察值、终态及文件摘要。本次使用未修改的 `harness/m6/studies/controls-check.mjs:14–36`，经单 Worker 的 `verify-all.mjs:18–55` 加载原件，每次都重新读取命令包与分支字节。正常记录通过，下表三份异常记录均在汇总前终止，interrupted.json 的 done 均为 0。

| 既有反例 | 实际拒绝点 | 源码位置 |
|---|---|---|
| 用含 3 次模板复用的 blind 轨迹替换 noReuse | REUSE_IN_DISABLED_ARM | `coverage.mjs:27–28` |
| 报价从末槽 184 提前至 183 | SWAP_PROTOCOL step 11 | `replay.mjs:47–54`、`sensitivity.mjs:22–30` |
| 宽区间立即支将标准档换为深验，首界评分 87 变 89 | FORK_PROTOCOL step 0 | `replay.mjs:39–45`、`triptych.mjs:23–29` |

表中源码相对 `harness/m6/studies/`。证据见 `controls-check.log`、`read41.log`、`reject-noReuse-substitution.json`、`reject-early-quote.json`、`reject-immediate-tier.json`。

## 实际派发和相邻边界

- `shared.mjs:24–42` 先从记录取指令，逐字段与所需动作对齐，再派发。独立探针用两个值相等、引用不同的对象验证，执行器收到记录里的对象。缺失或不匹配的动作均未进入执行器。
- `replay.mjs:22–37` 检查消融分支的公开策略、时限和结果，`coverage.mjs:29–34` 核对两个 blind 对照的完整命令。删去参照命令、空 assetId、添加未知字段、终点多推进一槽均被拒。
- `replay.mjs:39–54,67–92` 复核公开起点与完整命令序列。错换调查人、删除等时等待、书面答辩后多加命令、删去首轮答复均被拒。显式指定样本位于角色替换范围外时，缩减记录合法，保留 5 条主动作。详见 `edge41.log` 与 `check.log`。

## P3 · 独立 replay.mjs 可接受首行漏掉角色分层

`replay.mjs:59,95–101` 使用记录自报的 full 作为默认值，命令行入口只从清单读取 stamp。一次性假清单的范围为 41 至 41，首行本应入选前 48 个角色样本。把 full 置为 false，清空主样本的替换名册，移除 local 与 flexible 分组，按缩减样本重算 coverage。单独执行 replay.mjs 退出 0，给出 4/6/5。对同一记录，`verify-all.mjs:51–54` 依据样本位置显式传入 true，在 `coverage.mjs:18` 拒绝，批量报告不受影响。

建议单份命令行入口检查所选种子与包内编号、清单范围是否一致，按相对位置显式传入 full。证据见 `edge41.mjs`、`reject-reduced.json` 和 `replay-cli41.log`。

## 最小复现

独立目录 src/source.tar 为上述固定 SHA 的完整 git archive，`snapshot.py` 对照 Git 清单提取 9,395 个文件。依赖使用核验过的独立绝对目录、离线锁文件和禁用安装脚本的 pnpm 安装。以下命令从独立 tree 目录运行，脚本及输出在上一级。read41.mjs 另比对上轮只读目录 `../../t4-e74b2fb-26/verify41` 下原始开发 41 反例。使用新空输出目录保留每轮结果。

```powershell
$env:TEMP=(Resolve-Path '../tmp').Path
$env:TMP=$env:TEMP
node node_modules/typescript/bin/tsc -b apps/sim-cli
node harness/m6/studies/controls-check.mjs ../recheck41
node ../read41.mjs
node harness/m6/studies/check.mjs ../pilot
node ../edge41.mjs
node harness/m6/studies/replay.mjs ../edge41 ../edge41 41
```

编译退出 0，无诊断文本。最后一条复现 P3。未跑全量检查、性能试验、其他输入、实际队列或封板，未读取真实存档与注册表。未改主树、Git 或旧证据。本结论不代签 B01、G5、真人体验或发行。

---

归档说明　[独立原始文件及日志](../../harness/m6/R50r/4cbe7c3/t4-01/evidence.json.gz)采用 gzip 压缩的 JSON 文件名与 base64 字节映射，逐项与[原始校验清单](../../harness/m6/R50r/4cbe7c3/t4-01/SHA256SUMS.txt)核对。复核应复制到独立空目录，目标树位于其 tree 子目录。命令记录中的本机绝对路径需对应替换。
