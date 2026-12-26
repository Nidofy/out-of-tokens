# X02 · 结槽与本地保存

候选 56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12。Intel(R) Core(TM) Ultra 9 285H，Node v24.16.0。电源计划 9381ff9a-85a1-4feb-bc3e-9fa6450ba496，记录见[开始前](s2-x02-before.txt)和[结束后](s2-x02-after.txt)。只使用开发与性能夹具。

## 结槽

[逐组统计](core/summary.json)和[机器信息](core/environment.json)。按人数、游戏日和普通或周界分组。每组预热 100 次，随后 1,000 次。若推进后遇到选项，将处理选择的耗时计入同一个槽。所有分位数按 nearest-rank，单位为毫秒。

|组|合并选择|p50|p95|p99|最大|超过 5 ms|门槛|
|---|---:|---:|---:|---:|---:|---:|---|
|4-60-ordinary|37|0.354|0.621|1.504|1.811|0|通过|
|4-60-weekly|0|0.368|0.644|1.571|1.903|0|通过|
|4-120-ordinary|111|0.625|1.646|2.052|2.632|0|通过|
|4-120-weekly|0|0.710|1.788|2.130|2.474|0|通过|
|12-60-ordinary|37|0.449|0.775|1.778|2.004|0|通过|
|12-60-weekly|0|0.471|0.727|1.914|2.800|0|通过|
|12-120-ordinary|111|0.748|1.950|2.417|3.453|0|通过|
|12-120-weekly|0|0.845|2.036|2.418|2.916|0|通过|

## 本地保存

[逐组统计](save/summary.json)和[测量环境](save/environment.json)。各组先预热 5 次，再采 30 次。p95 为真实入队至本地提交，单位为毫秒。单段最大值取构造、捕获、入队或发送给 Worker 的一次测量，并另查重叠长任务。不是 DSH 计时。

|存档与提交模式|n|端到端 p95|主线程单段最大|重叠长任务|门槛|
|---|---:|---:|---:|---:|---|
|build-2-checkpoint|30|40.600|2.100|0|通过|
|build-2-boundary|30|37.400|1.800|0|通过|
|guide-1-checkpoint|30|36.400|2.800|0|通过|
|guide-1-boundary|30|40.200|2.100|0|通过|
|restart-60-checkpoint|30|43.700|3.100|0|通过|
|restart-60-boundary|30|39.100|2.600|0|通过|
|metro-window-checkpoint|30|38.300|3.200|0|通过|
|metro-window-boundary|30|41.000|2.200|0|通过|
|metro-60-checkpoint|30|245.800|5.300|0|通过|
|metro-60-boundary|30|244.300|4.000|0|通过|
|metro-120-checkpoint|30|395.700|5.800|0|通过|
|metro-120-boundary|30|389.900|5.300|0|通过|

## 原件核对

四个子目录的 manifest.json 按文件保存长度和 SHA-256。evidence.json.gz 为原始文件名到 base64 内容的映射。输入列表、逐样本、堆记录、插桩脚本与计时环境可离线核查，使用原始数值裁决，不对表内四舍五入值作判断。

    node harness/m6/R51/56eec4a/x02-01/verify.mjs

本轮命令，在固定快照使用空输出目录。

    node harness/m6/qualification/core-performance.mjs ../artifacts/m6-017-s2-x02-pre prepare
    node harness/m6/qualification/core-performance.mjs ../artifacts/m6-017-s2-x02-core measure 0b3d4bdf47c6f9d40c3f85f7206f769c7841f40b3d9c1ffe1013581efa51765e
    node harness/m6/qualification/save-inputs.mjs ../artifacts/m6-017-s2-x02-input
    node harness/m6/qualification/save-performance.mjs ../artifacts/m6-017-s2-x02-input ../artifacts/m6-017-s2-x02-save

单线程 1,000 局计时与 B01 共用相同的普通单策略样本。见单独正式归档。
