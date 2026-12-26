# T4 独立复验 · R50aa 与 R50ab

固定候选 `a6a5fc4940432bf698eab095f43bd3afed2d399e`，增量基线 `4891f8db465293f65fb1a269fae6ca1c9294abe5`。2026-12-26。独立 git archive 共 9,957 份跟踪文件，离线安装、单项目编译、读取已完成的开发原件。主树与 Git 只读。

**结论为 PASS，限上述修订及可核对的开发凭据。** 上次多破产归档 P2 和样本缺失提示 P3 均闭环。未发现本次改动引入新的正式审计阻塞。没有打开正式样本、启动任何策略批次或采集性能数据。本报告不签认真实冻结、B01 或 G5。

## P2 · 同一组多次破产的归档已闭环

`harness/m6/qualification/archive.mjs:57–83` 保留已有代表，对未列入代表的破产记录从原命令包恢复，分别登记来源与回放摘要。`bankruptcy.mjs:11–70` 逐项校验原始包、起点、前缀、后续命令数与终态。`bankruptcy.mjs:72–91` 和 `records.mjs:74–106` 要求正式数据覆盖全部破产。读取时核对回放内容、起点哈希、终态哈希、破产标记、槽位及净偿付值。给出原件目录时还逐项比对命令。历史开发档保留兼容分支。

实际证据如下。

- 解开 `harness/m6/R50aa/ba7f1ef/record-01/history`，核对 1,500 份文件和原始索引。训练 01 的 13,500 条请求中有 1,935 个未达，1,488 局破产，包含原有代表 78 份和补录 1,410 份。40 组存在多次破产，最多一组 300 次。独立脚本 `all.py` 按训练 01 的 300 个原始压缩包核对全部破产回放。含 461 个非空前缀，共 432,766 条命令逐项一致。见 `all.log`。
- 以原 `records.mjs` 读取整套附录和原件，全部 1,491 个回放恢复通过，破产覆盖 1,488/1,488，complete=true。输出与 `r50aa-verify.txt` 在换行归一后完全一致。见 `records.log`。
- `260008-chapter2-warm` 为非代表破产，公共前缀 303 条、后续 223 条，终态第 224 槽，净偿付 −76.46 元。终态为 `7c80c64645d1107d5ae0f7f83c6d9d93f8f7c122523f509877c7b4a316b7037f`。零前缀自然局与非零前缀分别重放，来源漂移、调换行、前缀与金额漂移负例均遭拒。见 `bankruptcy-test.log`。
- `exercise.mjs` 另从已完成的训练 01 提取连续四个输入的原包、180 个既有结果行及原有回放，用一次性归档夹具走真实 archive → records 流程。同组含代表 `260005-chapter2-warm` 和非代表 `260008-chapter2-warm`。12 份破产回放中原代表 2 份、补录 10 份，解压后与附录字节相同。篡改来源摘要、调换同组回放均遭拒。夹具中的统计表为占位数据，仅用于归档测试。见 `exercise.log`。

## P3 · 缺失样本可诊断，仍不能签认

`harness/m6/qualification/summary-table.mjs:45–69` 对审计、汇总和完成记录进行交叉核对，校验 45 组有效与缺失分母。`study-report.mjs:18–27,47–50` 检查核心文件摘要并插入警示。

用真实训练 01 的不完整摘要得到“证据不足，以下只作诊断”，明确 13,500 个请求和 1,935 个未达。相同输入仍被冻结的完整性和审计凭据检查分别拒绝。重复组、删组、矛盾缺失数、假完整等八种异常均遭拒。训练 02、03 的已有完整研究报告可逐字重建。见 `coverage.log`、`diagnostic.log`、`study-report-test.log`、`ready-test.log` 与 `render.log`。训练 01 无配套研究，本次核对其真实警示及资格判定，未补做研究或合成完整报告。

## 冻结前提与范围

`preflight.mjs` 将 HEAD 读取固定为审查目标，按该提交的树核实已入库文件，运行实际身份函数及 `harness/m6/qualification/ready.mjs:18–76`。训练 03 的 13,500 行和验证 02 的 9,000 行均有唯一匹配的入库归档。两组原件均通过逐文件核对，原件各有 90 条代表校验，恢复压缩样例 4 份与 5 份。训练 03 无破产，验证 02 的 1 份破产回放完整。隔离登记显示正式组仍封存，本地引用完整历史无消费凭据。见 `preflight.log`。

引擎 0.17.0，内容 office-2-city-v5.1。规则、内容、策略与场景摘要均匹配两组开发清单。策略摘要 `592c5e5639e1f7cf085aed9a01fdd571d420b6dd0d61d86aa0ebee7126abaf02`，场景摘要 `dbbb4dc524ec65319756c1ccfbebb51eff02e652eb17128ec590fdabf3bc4d1c`。

本提交尚无正式冻结文件。候选主树干净状态、七套构建清单、最终用途扫描及冻结签认需在真实候选上核验。本次未作浏览器、性能、设备、真人或 G5 审查。

## 最短复验

脚本放在与项目同父目录的 artifacts 下独立证据目录。建立 src、tmp，将固定提交 git archive 存为 src/source.tar。执行 `python snapshot.py` 后进入 tree。以下命令仅读取已完成开发原件。

```powershell
$env:TEMP=(Resolve-Path ../tmp).Path
$env:TMP=$env:TEMP
$env:COREPACK_ENABLE_NETWORK='0'
pnpm install --offline --frozen-lockfile --ignore-scripts --store-dir D:\.pnpm-store
node harness/m6/R50aa/ba7f1ef/record-01/unpack.mjs ../tmp/first
node node_modules/typescript/bin/tsc -b apps/sim-cli
node harness/m6/qualification/bankruptcy-check.mjs
node harness/m6/qualification/study-report-check.mjs
node harness/m6/qualification/ready-check.mjs
node harness/m6/R50ab/9786911/record-01/coverage.mjs ../tmp/first
node harness/m6/qualification/study-report.mjs harness/m6/R50/8ab4175/train-03
python ../all.py
node harness/m6/qualification/records.mjs ../tmp/first ../../m6-017-train-r01
node ../diagnostic.mjs
node ../exercise.mjs
node ../preflight.mjs
```

离线缓存复用 168 项，下载 0。编译退出 0，`compile.log` 为空。原有专项检查合计 11 项通过。

---

归档说明　[独立原始文件及日志](../../harness/m6/R50ab/a6a5fc4/t4-01/evidence.json.gz)采用 gzip 压缩的 JSON 文件名与 base64 字节映射，逐项与[原始校验清单](../../harness/m6/R50ab/a6a5fc4/t4-01/SHA256SUMS.txt)核对。复核应复制到独立空目录，目标树位于其 tree 子目录。命令记录中的本机绝对路径需对应替换。
