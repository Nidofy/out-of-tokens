# T4 独立只读复验 · R50o、R50p、R50q

基线 `3b8fb33baaeef08b50497e61673dbedc803a1cd1`，固定快照 `e74b2fbfa81d18b09f33b3ae7573aa67612eb510`。2026-12-26。主线程归档，审查人仅操作独立证据目录。

**结论**　旧 P2-01、P2-02、P2-03 和 P3-01 的原始反例均已闭环。R50o、R50p 在指定范围内 PASS。R50q 的漏组、错金额、伪报无机会、时点与终态观察值检查通过。相邻的受控变量一致性另有一项 P2，正式研究准备度仍 HOLD。未发现 P0/P1。未作正式队列、B01、G5 或版本放行判定。

## 新 P2 · 命令本身偏离受控方案，仍可获得完整重放证明

`harness/m6/studies/coverage.mjs:20–32` 对 noIntel、noTrust 做基线命令比对。`replay.mjs:22–31,119–122` 对 noReuse 只重放所给命令并核对结果，未检查模板使用。`replay.mjs:42–59,123–131` 核对即投或调查动作名称、标号与调查焦点，但未对齐 `triptych.mjs:6–20,23–29,64–72` 预览选出的完整首条命令。`replay.mjs:84–110,133–147` 核验成员和报价，但未约束 `sensitivity.mjs:22–44` 规定的末槽报价。

开发 41 的原始样本通过。以下三份夹具各只改一处受控变量，按实重放并更新相应观察值和终态，在各自临时目录重算摘要。未经修改的 `verify-all.mjs:18–55` 对三份均返回 4 条消融、6 支调查、27 项合法动作或成员试验，均无不可比记录。详见 `probe41.log` 和 `verify41.log`。

| 受控项 | 变更 | 实际后果 |
|---|---|---|
| 关闭模板 | 用原 noIntel 记录填入 noReuse | 关闭支原为零次模板，替入支使用三次，配对均差由 273414 分变为 0 |
| 同时点报价 | primary.price 的 submit-bid 与前一条 advance 交换，槽 184 提至 183 | 末槽为 184，动作对照仍计入 price.n=1，得分同为 81 |
| 调查三分叉 | 宽区间立即支的首条 start-demo 从 standard 改为 deep，后续命令不变 | 第一边界评分从 87 变为 89，第一边界净差仍为 33258 分 |

这是对记录生成环节的负例测试。原始开发 41 没有出现上述错置。建议在正式研究前补齐三项约束。noReuse 禁用样机 assetId 和答辩 reuse-scope。调查机会复核同时返回公开预览产生的首个样机或调查方案，逐字段比对相应首动作与同槽等待。单变量试验约束样机、报价、答辩及其时点，其余只允许推进或必要的未决选择。保留已通过的金额及终态核对。

## 旧项复验

- **P2-01 PASS**　`recruitment.mjs:6–34` 与 `metrics.mjs:82–100` 覆盖 12 名角色。开发 41 的 45 行共 431 条已决公开机会、540 个场景策略角色组。每组按公告、决标、起样分别核对决标数、报价数、胜出数、贡献数，均与各自总数相等。三条自然路线另由真实命令重放取招募槽。cash 的 GLM 于槽 153 加入，前两次决标未招募，后三次已在队。warm 的 GLM 于槽 185 加入，同槽决标独立列出。见 `accounts41.log` 与 `recruitment-check.log`。
- **P3-01 PASS**　`retally.mjs:26–49` 采用 `OutOfTokens`，保留原型错误列。静态核对三个旧文件摘要与 900 行原值、更正值和种子顺序。cash、warm、risk 分别为 2987、2695、2986 次，合计 8668，变更 899 行。只回放普通开发输入 41 的三个自然轨迹，实发 10、5、11 次，与主矩阵完全相符。旧事件名匹配次数均为 0。没有执行训练档或重跑历史训练种子。见 `accounts41.log`。
- **P2-02 原反例 PASS**　`coverage.mjs:16–48`、`replay.mjs:22–59,115–149`、`report.mjs:35–46` 与 `verify-all.mjs:18–55` 共同拒绝整组消融与分支置空、原 noIntel 金额加 1000000 分、篡改矩阵引用、将已出现的宽机会标为无合格公告、调查中界金额加一、成员参照成本加一。原仓库四项专项通过，含为 noReuse 错金额重算摘要的独立读回。见 `study-check.log` 和 `probe41.log`。
- **P2-03 PASS**　`source.mjs:17–75`、`run.mjs:35–50`、`report.mjs:13–37` 在研究前核对身份、本次范围、源日志及冻结构建，正式占号先于派发，报告复算区分已占号。用 41 的假凭据、临时七份 dist 和模拟 Git 只读返回值实测。场景、引擎、规则、内容、策略、父提交、工人数、范围、工作树和构建差异均被拒。二次声明触发 EEXIST 并保留首份，历史已有声明时拒再研究而仍允许出报表。这项验证没有读取或写入实际注册表、没有创建真实凭据。见 `fake41.log` 与 `source-check.log`。

## 复现和边界

在独立证据目录的 src/source.tar 放固定 SHA 的完整 git archive，空 tree 与 tmp 分别作快照和临时目录。运行 `python snapshot.py` 核对 Git 清单，9,349 个文件均已提取。用明确绝对路径限定快照目录离线安装，开启 `--ignore-scripts --offline --frozen-lockfile`，未下载依赖。测试脚本与日志放在 tree 同级，以下命令从 tree 执行，输入 `../../m6-017-r50q-dev` 仅作只读开发 41 夹具。输出目录须为新目录以保留首测记录。

```powershell
$env:TEMP=(Resolve-Path '../tmp').Path
$env:TMP=$env:TEMP
node node_modules/typescript/bin/tsc -b apps/sim-cli
node harness/m6/studies/source-check.mjs
node harness/m6/studies/recruitment-check.mjs harness/m6/R50p/0c70a12/record-01/41.json.gz
node harness/m6/studies/check.mjs ../../m6-017-r50q-dev
node ../fake41.mjs
node ../accounts41.mjs
node ../probe41.mjs
node ../verify41.mjs
```

`verify41.mjs` 读取 `probe41.mjs` 在本固定点被接受的两份变体，再构造第三份。三个无法按原命令完成的改档候选均保留在 `verify41.log`。单次一条验证任务，读回 Worker 数为 1。未执行性能采样、设备批、全量检查、训练、验证、正式或旧封闭种子。未写主树、Git、真实存档或外部夹具。

---

归档说明　[独立原始文件及日志](../../harness/m6/R50q/e74b2fb/t4-01/evidence.json.gz)采用 gzip 压缩的 JSON 文件名与 base64 字节映射，逐项与[原始校验清单](../../harness/m6/R50q/e74b2fb/t4-01/SHA256SUMS.txt)核对。复核应复制到独立空目录，目标树位于其 tree 子目录。命令记录中的本机绝对路径需对应替换。
