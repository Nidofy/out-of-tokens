# R53a · 0.17.0 独立只读审查

2026-12-27。基线 `04748e11a746e3f818912776523521e9f3eba378`。唯一目标 `e2ae60e8f5d31b08ffe21200a99d95d3c50e6fc1`。产品 `56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12`，复验工具 `bfdcc760efb5905677b207a93efb49228dfd0b83`。用户授权的独立子代理 t4_r16 复核。执行依据为 `docs/M6_CODEX_IMPLEMENTATION_TASKS.md:287–293`、`docs/M6_ACCEPTANCE.md:5,19–24,115–130` 及 `docs/DECISIONS.md:139,149,151`。

**本职责内 PASS，未发现新增 P0/P1。** 建议接纳桌面 Web 已测范围的领域与 CLI、D088 下 B01、X01 三个已测执行端、X02 核心和本地保存。G5 尚需 T0 合并界面和 X03–X05 的独立结论。完整真移动、系统 200% 字号、关闭系统减弱动效时的表现、真实 DSH 保持 HOLD。P01/P02 真人各 0 人，按 D082 豁免未执行。没有真人可读性、乐趣或复玩结论。

## 审查边界和关口

独立 Git 归档对全树 10,656 个受控文件逐件比对 Git blob，构建后共 1,076,841,449 字节一致。基线至目标 2,032 个变更文件，`git diff --check` 通过。20 份历史 T4 归档共 504 个文件解压核对原始摘要一致。只读对象库与隔离快照，不读主工作区、不改历史、不访问玩家档、不新开对局或分支、不重新采集性能。构建和复演在隔离目录。证据见 `snapshot.log`、`history-04.log`、`source-delivery.log`。

| 关口 | 本次判断 | 核验范围及固定点 |
|---|---|---|
| G0 | 保持 PASS | `harness/reviews/m6-g0-c9075f7-packet.md:3–10`。确认该点先于基线，R01 报告 SHA-256 为 `683f9e6eb100e9beabb9ae87b3dee6219743ea85989ffcbc673b3da3d9c2b1c7`。沿用已签历史美术与驻留，不复测。 |
| G1 | 工程 PASS | `harness/reviews/m6-g1-2a11c61-packet.md:3–5`。9 个变更路径和目标复核，重验首次切片、命令隔离、旧档转入与回放。 |
| G2 | 领域 PASS | `harness/reviews/m6-g2-b34593e-packet.md:3–5`。26 个路径相符。六客户、四同行、六模板、签约和容量窗、故障派生、信任与调查回归。界面沿用 491684f 后续修订记录。 |
| G3 | 领域及接口 PASS | `harness/reviews/m6-r30fix-7afac76-t4.md:3–7`、`harness/reviews/m6-r31fix-cb1e516-t4.md:9–10`。三定位、61 档合法报价、预留、答辩、分期、拒签与账本取舍。 |
| G4 | 工程 PASS | `harness/reviews/m6-g4-ac9d81c.md:3–11`。休息、到场、搭档、库存与周报、跨章及迁移回归。B01 独立证实普通单可过章。 |
| G5 | 分项 PASS，范围外 HOLD | 见下列复算。`harness/reviews/m6-r52-56eec4a-packet.md:3–8` 的真人豁免不外推至设备或真人体验。 |

`packages/oot-core/src/version.ts:1`、`packages/oot-content/src/index.ts:32–41` 和 `packages/oot-content/src/life.ts:42` 分别确认引擎 0.17.0、活动内容 office-2-city-v5.1 和旧内容 office-2 的隔离。规则、内容、策略摘要与两冻结相符。`identity.log` 核七目录 905 文件与既有独立干净构建逐件一致，145 个 JS 均与追加执行清单相同。两冻结的六个产品构建相同，CLI 单列换版。重新构建 Web 366 个文件与正式包清单逐件一致，核心 5,689,805 字节。三份随库交付记录的 21 张截图及摘要逐件核对，第 20 条签约、32 条交付，三路终态一致。未打开外部 ZIP，未自行实机验收。

本次 tsc 与 23 文件 267 项定向测试通过，含 0.16.0/0.16.4 各竞标阶段恢复。见 `domain-02.log`。全检 959 项是 `harness/m6/R50/bfdcc76/b01-01/check.txt:71–72` 的历史结果。训练阶段三项超时原件仍在 `harness/m6/R50/f227265/train-04/logs/train-r04-check.txt:76–109`。

## D088 与防重开

- 两次源树摘要由各自 Git 树独立重算。冻结 `2c1af1a`、`95191a9` 各自直接继承产品和工具。目标祖先及审查时全部本地引用中，首轮与复验的主记录、研究记录各出现一次，分别为 `e5d764d`、`0697d8a`。台账、主清单与研究来源一致，均为十工作线程。`registry.log` 显示旧组及两正式组 closed。`apps/sim-cli/src/city-freeze.ts:32–38,62–86` 与 `apps/sim-cli/src/city-batch.ts:29–45` 在计算前检查历史、冻结和独占登记。无法从本地历史证明不存在外部副本。
- `ce59abf` 的 `harness/m6/scenarios/replication-v1.md` 至目标未改。产品到目标的受控差异限定为八个 CLI、入口校验和测试路径。策略摘要同为 `592c5e56…`，场景摘要由 `dbbb4dc5…` 变为 `6e5338fb…`，统计主体和策略源未改。旧扫描逐项复原。用新扫描器补查旧产品 6,412 文件 26 表，无首轮显式种子命中。复验冻结前复扫 6,807 文件、32 表、141,095 个种子字段，与档案相同。两处显式命中均为拒绝测试。见 `scan-compare.log`。
- `development.log` 对比 train-03/04 和 validation-02/03。300+200 个命令包索引、各 90 份回放索引及 runs、pairs、event-trace、verified 四份确定性摘要逐组一致。共 22,500 局独立留在开发组。训练零破产，验证一例破产留存。未重新训练。

## 两批经营复算

独立 Python 按每个种子、场景和策略查唯一性、起点四元组、压力与第二章同源、终值、配对均差、中位数、置换 p 和 Holm。另对封存 CSV 重算原登记的统计流，10,000 次 bootstrap、100,000 次配对置换及各批 108 项 Holm，完整结果与各自 audit 一致。两轮分列。对应 `docs/M6_BALANCE_PROTOCOL.md:125–130`、`paired.log` 和 `balance-proof.log`。

| 组 | 请求行 | 启动行 | 未到 | 破产局 / 种子 / 路径 | 交集及每对有效 n | Holm 拒绝 |
|---|---:|---:|---:|---:|---:|---:|
| 首轮 1,000 | 45,000 | 44,892 | 108 | 35 / 12 / 14 | 997 | 95/108 |
| 复验 1,100 | 49,500 | 49,428 | 72 | 24 / 9 / 10 | 1,098 | 96/108 |

首轮 270215、270526、270940 与复验 280297、280765 的现金前缀在进城前破产，每个保留 36 条未达记录。全请求完整性两组均为 false。首轮仍为证据不足。复验使用全部 1,098 个共同起点，达到事前 1,000 下限。三章各 36 对无漏组。全请求警告保留。逐场景匹配与五场景交集两个方向筛查均无预登记警报，追加组逐对手重算与 `coverage.json` 完全相符。不能推断等价或排除支配。全部 59 条破产记录对应的命令已核，均零投标、进城前第三次危机。现金路线自然复验 1,098 条进第二章、1,085 条进第四章，到达第四章者中位 42.25 日。另八条路线均有自然投标和中标。

- 复验关系路线相对普通单第二、三、四章均差分别为 +6,687.27、+3,714.65、+3,668.42 元，均显著，五场景恢复人槽较少。低压第二章多休息，较关系路线少 47,265.29 元。
- 每批 45 组核回运行表，160 个项目成本单元以半分精度调和。复验 364,547 笔签约分为成功 340,906、失败 3,548、未决 20,093。公开项目 80,906 项零收入，负贡献合计 2,910,331.73 元。连续落标 12,186 例，末期未恢复 34。未重复扣购入消耗和电费。
- 复验 1,100 次申请中 2 次未到、5 次不可比。定位、指定价格变动、扩大范围、加成员在 1,093 个有效机会分别翻转 369、517、120、387 个，改后失标 279、517、8、380。475,433 个已决公开机会中 10 个无人报价。两批各 540 个角色分组的决标分母闭合。12 人均有正反替换例，逐件核 109 和 106 个带符号差值。替换限前 48 个位置。没有缺席样本的角色不推断必要性。
- 复验宽区间 1,098 组，调查相对立即投期末平均 +656.71 元，中位数 0，419 例为负。窄区间 765 组，333 个无合适公告、2 个未到、142 例为负。全策略调查相对关闭均差 −144.11 元，描述区间跨零。单次机会与全程效果分列。
- 研究归档每组 16 份报告。对照、分叉、替换、不可用分别为首轮 3,988 / 5,085 / 6,055 / 24，复验 4,392 / 5,589 / 6,587 / 32。证据见 `records-*.log`、`study-check.log`、`costs-03.log`、`risk-verify.log`、`ratios.log`。本次核在库原件与索引，未打开库外全量种子包、事件长表或研究分支原始目录。未重新生成分叉。

## X01 和 X02

- `harness/reviews/m6-x01-56eec4a-packet.md:3–17`。Node 24.16.0、Chrome 159.0.8154.113、WebKit 26.5 各 1,000 个逐种子签名相等，1,480,368 条命令、191,774 个窗口。997 个第二章调查和原 3 个未到种子的同种子自然调查回退。随库首条 270001 复演，1,538 条、190 窗口，核四旧流、六城市流和状态、账本及资源。原始审计核 1,000 包，本次独立复演 1 包。未重跑浏览器或真机。详见 `x01-replay.log`、`x01-x02.log`。
- `harness/m6/R51/56eec4a/x02-01/summary.md:3–17`。原件按人数、天数与普通或周界共 8 组，每组预热 100 后 1,000 次。含当槽选择，p50 和 p95 最高 0.845 与 2.036 ms。12 组本地保存各预热 5 后 30 次，端到端 p95 最高 395.7 ms，主线程单段最长 5.8 ms，重叠长任务为零。硬线通过，单线程吞吐另列。证据 `x02-verify.log`、`x01-x02.log`。
- X03–X05 只查交叉引用。`harness/reviews/m6-vf5-56eec4a-packet.md:3–15` 和 D087 仍保留历史驻留异常及单次补充记录。未将触控模拟认作真机。参见 `harness/reviews/m6-delivery-56eec4a-packet.md:3–17`。

## 已知风险与建议

下表均为已披露事项，未发现新的阻塞问题。SHA 均指唯一受审目标的路径。

| ID | 级别 | SHA 与位置 | 最短复现 | 影响 | 最小处理 | 阻塞 |
|---|---|---|---|---|---|---|
| R53a-01 | P2 | `e2ae60e:harness/reviews/m6-b01-bfdcc76-packet.md:29,41` | `python ../paired.py`，核 `crises-replication.log` 的 280297 | 开局周结与旧债叠加可在进城前失败 | 保留风险说明，下一轮开发组复看现金预警与恢复路径 | 不阻塞已测范围 |
| R53a-02 | P2 | `e2ae60e:harness/reviews/m6-b01-bfdcc76-packet.md:59` | `python ../study-check.py` | 复验自然组 19,752 窗中 18,683 窗无接力，均值 0.06546，低于诊断带 | 下一轮开发组核来源、容量、可见性，不回调锁定策略 | 不阻塞 |
| R53a-03 | P2 | `e2ae60e:harness/reviews/m6-b01-bfdcc76-packet.md:61` | 查两份 `records-*.log` 的 timed 及 `risk-*.log` | 首轮单线程千局 338.112 秒，含写盘 343.330 秒，超过 60 秒诊断值。追加 1,100 局另计 462.942 秒 | 优化另立开发基线，保留本轮结果 | 不阻塞 X02 硬线 |
| R53a-04 | P3 | `e2ae60e:apps/sim-cli/src/city-freeze.ts:23–27,80–86` | `node ../identity.mjs` | 干净编译的 CLI 4、core 4、platform 2 个声明排序与执行清单有差，完整冻结仍会拒绝 | 保留原构建及逐文件对照，后续从统一干净环境冻结 | 不阻塞现有 Web 包，不能用新产物替代冻结执行件 |

## 在新的空隔离目录复现

保留脚本与日志顶层同级，建立 `src`、`tmp` 和 `tree`。只给 Git 对象库只读路径，默认目录结构为 `ai-game/artifacts/t4-e2ae60e-26`。以下从证据目录运行，历史核验和扫描仅读 Git。执行归档命令回放时不传外部原件路径。

```powershell
$env:GIT_DIR=(Resolve-Path ../../out-of-tokens/.git).Path
$env:GIT_OPTIONAL_LOCKS='0'
$env:TEMP=(Resolve-Path ./tmp).Path
$env:TMP=$env:TEMP
git archive --format=tar --output=src/source.tar e2ae60e8f5d31b08ffe21200a99d95d3c50e6fc1
python -X utf8 snapshot.py
Set-Location tree
pnpm install --offline --frozen-lockfile --ignore-scripts --store-dir D:\.pnpm-store
node node_modules/typescript/bin/tsc -b --pretty false
Set-Location apps/web
node node_modules/vite/bin/vite.js build
Set-Location ../dsh
node build.mjs
Set-Location ../..
$cases=Get-Content ../domain-files.txt
node node_modules/vitest/vitest.mjs run --maxWorkers=1 --no-file-parallelism --reporter=verbose @cases
node apps/sim-cli/dist/city.js seeds
node harness/m6/R50ad/26bebc4/comparison-01/verify.mjs > ../declarations.log
node ../identity.mjs
python -X utf8 ../history.py
python -X utf8 ../source-and-delivery.py
python -X utf8 -c "import subprocess,pathlib; pathlib.Path('../tmp/old-scan.mjs').write_bytes(subprocess.check_output(['git','show','56eec4a:harness/m6/scenarios/seed-scan.mjs']))"
node ../tmp/old-scan.mjs 56eec4a ../tmp/old-formal.json
node harness/m6/scenarios/seed-scan.mjs 56eec4a ../tmp/new-formal.json
node harness/m6/scenarios/seed-scan.mjs bfdcc76 ../tmp/rescan.json --replication
python -X utf8 ../scan-compare.py
node --input-type=module -e "import {checkDevelopment} from './harness/m6/qualification/development-diff.mjs'; for(const dir of ['harness/m6/R50/f227265/train-04','harness/m6/R50/815c7fc/validation-03'])console.log(checkDevelopment(dir))"
foreach($p in 'f227265/train-04','815c7fc/validation-03','56eec4a/formal-01','bfdcc76/replication-01'){
  node harness/m6/qualification/records.mjs "harness/m6/R50/$p"
}
foreach($p in '56eec4a/formal-01','bfdcc76/replication-01'){
  node harness/m6/qualification/study-report.mjs "harness/m6/R50/$p"
  node "harness/m6/R50/$p/crises.mjs"
  node "harness/m6/R50/$p/risk.mjs"
}
node harness/m6/R50/bfdcc76/b01-01/ratios.mjs
node ../balance-proof.mjs
python -X utf8 ../paired.py
python -X utf8 ../study-check.py
python -X utf8 ../costs.py
node harness/m6/qualification/replay-audit.mjs harness/m6/R51/56eec4a/x01-01/replay harness/m6/R50/56eec4a/formal-01
node harness/m6/R51/56eec4a/x02-01/verify.mjs
python -X utf8 ../x01-x02.py
```

首次定向测试在 Web 打包前执行，`domain.log` 记录缺少 offline-assets.json 的两次失败，补齐构建后相同用例全过。历史探针初版误排 G0 与基线、误把文档也列为冻结控制路径、按散文件查找压缩证据。`history.log` 至 `history-03.log` 保留这些探针失败。费用探针初版未处理稀疏零值，`costs.log` 和 `costs-02.log` 保留原输出。末次核验为 `history-04.log` 和 `costs-03.log`。全过程没有改动受审文件或覆盖原始实验结果。

---

归档说明　[独立原始文件及日志](../../harness/m6/R53a/e2ae60e/t4-01/evidence.json.gz)采用 gzip 压缩的 JSON 文件名与 base64 字节映射，逐项与[原始校验清单](../../harness/m6/R53a/e2ae60e/t4-01/SHA256SUMS.txt)核对。复核应复制到独立空目录，目标树位于其 tree 子目录。命令记录中的本机绝对路径需对应替换。
