# R50ac / R50ad 追加队列启封前 T4 独立复核

## 裁决

**预登记、控制逻辑和覆盖判据 PASS，独立干净构建的冻结前提 HOLD。** P0 与 P1 均为 0，P2 一项，P3 一项。固定版本的两份包在独立编译后未复现首轮冻结清单，冻结检查已正确拒绝。实际执行目录若能逐项复现原六份构建并通过开发全量复跑校验，则可继续按预登记执行。若正式执行目录也发生漂移，应停止。此处未批准启封、未判定复验真实覆盖、未签 B01、R53 或 G5。

- 固定目标 `26bebc44fefff1f1487aeec138efe5f14094f2fe`，预登记 `ce59abf12792d9e86058a7fb3d675e8fc23425be`。
- 首轮产品 `56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12`，原冻结 `2c1af1a548e85861dd5286be166af8ed6850472b`。
- 独立 `git archive` 快照 10,483 个文件，与目标树逐路径相等，已核压缩包提交标识。主树及 Git 只读。另取产品提交的包和编译输入作为对照。Node v24.16.0，pnpm 11.25.0，TypeScript 6.0.3，锁文件离线安装，禁用安装脚本。

## P2-01　干净构建不能在该环境复现首轮两份冻结摘要

位置为 `apps/sim-cli/src/city-freeze.ts:21–27,45–56,80–83`、`harness/m6/frozen-candidate.json:40–43,55–58` 和 `harness/m6/qualification/prepare.mjs:16–22`。

| 项目 | 文件数 | 原冻结 SHA-256 前 16 位 | 两次干净编译 SHA-256 前 16 位 |
| --- | ---: | --- | --- |
| oot-core | 78 | 543be8deb1974626 | e6ab052bf387a1ad |
| oot-platform | 28 | 1992fb8c7ee4c839 | cc16eba21a678aac |

独立目标在常规编译和强制重编译时均于 `sameProduct` 拒绝，报 `FROZEN_CANDIDATE_DRIFT`。再将首轮产品提交单独解包并编译，这两个目录的全部文件摘要与新提交干净构建相同，也与历史冻结值不符。未发现两提交间修改产品的证据。六项中 Web、DSH、oot-content、oot-persistence 的文件数与摘要完全相符。新的 CLI 44 件，合计摘要以 `c740031cc296990d` 开头，允许单列变化。复验场景摘要为 `6e5338fbf7613b0296d1a2d53a2d24718f15233246842c4bb0833ff6ed6411da`。内容、规则、策略与运行环境相符。

最小复现是在已离线安装的独立快照执行 `node node_modules/typescript/bin/tsc -b`、Web 和 DSH 构建后执行 `node ../guards.mjs`。初测见 `guards.log`、`build-inventory.log`。再执行 `tsc -b --force`，见 `guards-force.log`、`inventory.log`。独立历史对照见 `baseline-inventory.log`。这里复现的是检查拒绝，未创建候选锁。建议在原执行目录核验两份包的原始冻结文件，记录逐文件差异以及完整的 `prepare.mjs ... 10 --check --replication` 结果并保留匹配的构建。不要覆盖原清单或放宽冻结条件。仅凭干净构建合计值无法确定旧产物中差异的具体文件。

## P3-01　扫描脚本没有按列核对压缩 CSV

`harness/m6/R50ac/74842b8/reservation-01/scan.mjs:13–16,28–30,34–47` 对压缩表解压，随后按原文件名的 `.csv$` 判断是否读列。常规 `harness/m6/scenarios/seed-scan.mjs:11–16` 也没有覆盖压缩扩展名。将同一份合成 CSV 的普通和 gzip 版本放进模拟 Git 响应，第三行 seed 字段距表头超过 80 个字符，执行 `node ../compressed-scan.mjs`。两份文件只找到了普通表的该行。此测试通过了对缺陷的确认，见 `compressed-scan.log`。

独立补查 `python ../history.py` 识别了固定目标的 28 份 CSV，其中 gzip 6 份，逐列检查 118,595 个种子字段值，含压缩表 103,500 个，目标范围碰撞为 0。原扫描解压后摘要与已登记摘要一致。这个缺口未改变当前独立性判读。建议保留原扫描和补查，正式启用前将新增记录连同压缩格式一并复核，以解压后的扩展名识别 CSV，支持引用字段。

## 已独立复算的证据

1. `harness/m6/R50/56eec4a/formal-01/` 的 45,000 行中，自然起点 1,000，B2、B3、B4、压力均为 997。每场景每个种子的九路起点相符，压力与 B2 相符。五场景交集 997。未到达的 270215、270526、270940 各有 36 行，均对应自然现金路线破产，共 108 条。按首轮规则保留诊断结论。按独立脚本重算 108 项配对均差、分母、既存置换极值计数对应的 p 和 Holm 校正，全部有效分母为 997，95 项拒绝零假设。首轮 1,000 条现金日志的终态摘要、结束原因和槽位均与表格相符。见 `sealed.log`。
2. 首轮 1,000 条研究索引、27 个归档文件、16 份报告哈希与清单相符。消融 3,988、调查分支 5,085、替换等 6,055、不可比较 24。核对 99 份有效回放的表格终态及命令数，另有 36 个诊断索引。核对全部 35 份破产文档摘要和原件来源，其中附加生成 17 份。见 `receipts-fixed.log`。
3. 原训练 03 共 13,500 行，开发验证 02 共 9,000 行，均完整。两批 300 和 200 个命令包索引、各 90 个回放索引、事件与配对原摘要见 `sealed.log` 和 `guard-controls.log`。复跑校验在 `harness/m6/qualification/development-diff.mjs:10–34`、`ready.mjs:18–76` 和 `records.mjs:37–59,69–80` 组合执行。合成元数据改变场景身份、命令包、回放索引、事件、终态、逐局表、配对、分组统计、环境或范围，都按设计拒绝。原资料直接提交也会因场景摘要旧而拒绝。上述结果只核对旧基准和比较逻辑，尚未核对新的实际复跑。
4. `history.log` 确认首轮两份占用凭据均在 e5d764d 留档，截至固定提交没有新段两份占用凭据，原冻结、首轮、预登记和训练基准均无改动。两提交间产品、既定策略、生成、统计、计时和经济规则文件没有变化。CLI 和研究源树变化限允许的 8 个文件。逐行核对 `apps/sim-cli/src/city-batch.ts:29–47`，占用发生在现金与工作线程之前。核对 `city-seeds.ts:29–65,70–115`、`city-freeze.ts:32–39,70–98`、`harness/m6/studies/source.mjs:17–83` 和 `run.mjs:38–51`，两份历史防重开和专用研究凭据路径独立。合成历史及纯参数测试拒绝旧组、子区间、跨段、手填并发、单种子、候选或起点漂移、研究漏行及重复。对虚拟占用文件的第二次独占写入遭拒。未调用任何真实占用函数或批次入口。
5. `harness/m6/qualification/replication-coverage.mjs:49–106,121–152` 的交集、108 项分母和方向判据经 `coverage-fixed.mjs` 复核。合成的 1,100、1,099、1,000 个共同起点均按完整数量保留，999 个拒绝通过。各章均为 1,000 且 108 个比较最少 1,000 时，若三章缺失集合互斥而交集仅 800，仍判证据不足。后者是集合运算反例。对缺记录、重复单元、单路前缀或资金漂移、压力与 B2 不一致、虚增配对等 14 类畸变均拒绝。显著胜出和交集上的描述性警报可分别触发。终止破产仍入分母，恢复人槽或存活更差可阻断支配警报。原全量缺失结论仍见 `study-report.mjs:28–33,71–73`。

## 重现方式与限制

在证据目录的 `tree` 下运行下列只读分析。原始命令包、运行中的资料和真实个人存档均未读取。没有恢复游戏、运行真实或开发模拟、分支、性能采样、统计重采样、设备试验、真人测试或启封。没有代替正式运行前的全引用复查、原件核验和二次冻结。

```powershell
python ../history.py
python ../sealed.py
python ../receipts-fixed.py
node ../compressed-scan.mjs
node ../coverage-fixed.mjs
node ../guard-controls.mjs
node ../inventory.mjs ../tmp/product
node ../guards.mjs
```

初始快照由 `git archive --format=tar --output=../artifacts/t4-26bebc4-26/src/source.tar 26bebc44fefff1f1487aeec138efe5f14094f2fe` 生成，在新建的证据目录执行 `python snapshot.py`。按锁文件执行 `pnpm install --offline --frozen-lockfile --ignore-scripts --store-dir D:\.pnpm-store`。先编译 `tsc -b apps/sim-cli`，再编译 `tsc -b`。Web 在 `apps/web` 内执行 `node node_modules/vite/bin/vite.js build`，DSH 在 `apps/dsh` 内执行 `node build.mjs`。隔离快照无 Git 数据，Web 旧版本构建通过 GIT_DIR 指向原仓库且 GIT_OPTIONAL_LOCKS=0，仅使用固定版本的 show、ls-tree 和 cat-file。强制编译前保存两包的 dist 至 `../tmp/dist-before/oot-core` 和 `../tmp/dist-before/oot-platform`。历史对照在 `../tmp/product` 通过第二份 git archive 提取产品提交的 packages、apps/sim-cli、根 package.json、工作区锁文件和 tsconfig 文件，再离线安装并执行 `tsc -b --pretty false packages/oot-core packages/oot-content packages/oot-persistence apps/sim-cli packages/oot-platform`。

`guards.mjs` 将只读 Git 请求限定到固定提交的可达历史，并使用内存中模拟的额外历史反例。该脚本在实际构建比较时按预期抛错。另存的 `guard-controls.mjs` 仅用合成构建元数据测后续拒绝条件，不能作为真实构建通过证据。编译器无输出时保留空日志。首版 `coverage.mjs` 将休息变更施加在缺失单元，已在修正版改为有效单元。首版 `receipts.py` 假设诊断索引也对应有效回放，经核对 `apps/sim-cli/src/city-report.ts:80–92`，修正版分开核对 36 个诊断索引。两次原始失败日志均保留。

---

归档说明　[独立原始文件及日志](../../harness/m6/R50ad/26bebc4/t4-01/evidence.json.gz)采用 gzip 压缩的 JSON 文件名与 base64 字节映射，逐项与[原始校验清单](../../harness/m6/R50ad/26bebc4/t4-01/SHA256SUMS.txt)核对。复核应复制到独立空目录，目标树位于其 tree 子目录。命令记录中的本机绝对路径需对应替换。
