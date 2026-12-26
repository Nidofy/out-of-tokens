# B01 · 独立复验冻结凭据

测量工具 bfdcc760efb5905677b207a93efb49228dfd0b83，游戏产品 56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12。产品范围见[原冻结](m6-freeze-56eec4a-packet.md)。版本 0.17.0，内容 office-2-city-v5.1。规则 3190f955db57148b324e0057f4c72912d87fd310d4527d61b2fcf52f98337c10，策略 592c5e5639e1f7cf085aed9a01fdd571d420b6dd0d61d86aa0ebee7126abaf02。

依据[用户决定 D088](../../docs/DECISIONS.md)和[预登记](../m6/scenarios/replication-v1.md)。[首轮 1,000](m6-formal-01-56eec4a-packet.md)保留缺失，不重开。训练、开发验证、首轮和本次独立复验分别统计。

## 启用前核对

- [重走 300 个训练种子](m6-train-04-f227265-packet.md)与[重走 200 个开发验证种子](m6-validation-03-815c7fc-packet.md)。每个种子的全部命令、详细事件、终态、逐局表和主比较未变。原有破产保留。
- [工具审查](m6-r50ad-26bebc4-t4.md)、[构建差异说明](m6-declarations-26bebc4-packet.md)与[专项复核](m6-r50ag-815c7fc-t4.md)。两组分别记录首次启封，并检查历史提交以防再次运行。T4 记录的是工程与复算结论。
- [复验清单](../../harness/m6/replication-candidate.json)锁定 7 项构建，含 6 项原产品和新 CLI。原冻结产品逐件摘要完全一致，未用干净编译替换历史输出。仅本次复验的场景工具摘要变为 6e5338fbf7613b0296d1a2d53a2d24718f15233246842c4bb0833ff6ed6411da。
- [登记前检查](../../harness/m6/R50ah/bfdcc76/freeze-01/r2-check.txt)、[写入时核对](../../harness/m6/R50ah/bfdcc76/freeze-01/r2-freeze.txt)、[项目全检](../../harness/m6/R50ah/bfdcc76/freeze-01/r2-tests.txt)。

## 区间扫描

[扫描摘要](../../harness/m6/R50ah/bfdcc76/freeze-01/summary.json)覆盖 6807 个文本及压缩文件，其中 1284 份 gzip，32 份表，逐列核 141095 个 seed 字段，含压缩字段 126000。保留[原始扫描](../../harness/m6/R50ah/bfdcc76/freeze-01/scan.json.gz)。两项显式命中均为跨目录 CLI 拒绝保留种子的测试日志。22 处邻近数值中，2 处是种子 261137、261146 的耗时 280153、280251 毫秒，9 处是队列用例、合成 CSV 和拒绝日志，11 处在旧扫描归档。2,217 处区间形式中，545 处已在登记前逐类核过，1,650 处为既往扫描转录，6 处为边界测试，9 处为协议或台账，7 处为工具打印的封存状态。表格种子列无碰撞，没有发现该区间已有游戏用途。

    node harness/m6/scenarios/seed-scan.mjs bfdcc760efb5905677b207a93efb49228dfd0b83 ../artifacts/new-replication-scan.json --replication

## 运行限制

280001–281100 只运行一次完整矩阵，使用 10 个工作线程。A/cash 单线程按升序执行后直接并入本组。X01 与 X02 的千局检查仍使用首轮样本。分支另占一次凭据。不得对封存样本再次运行批量命令。只读复核使用封存原件。
