# R14c · 宿主不确定写入的只读核对

目标 8e528f40a85ddb1087c5b117c0c092153a5012a1，父提交 7dbf0d2a6254539499c4c5d4919b58a336edfd0d。

三组保存测试 25 项通过，新增 5 项覆盖收不到响应、继续推进、首次写入失败、未变化的关闭与另一写入者冲突。一次全检在编译完成后增加关闭检查，旧构建缺 checkpointHost，935/936。重建后并行训练中开发矩阵 47.32 秒超时，降至一个测试进程后矩阵正常但临时 DSH 5.076 秒超时。单独宿主 9 项通过，保留原门槛再做空闲复验。全检 936 项。临时 Host 浏览器复现及契约见 R51g。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node node_modules/vitest/vitest.mjs run apps/web/host-checkpoint.test.ts apps/web/host-reconcile.test.ts apps/sim-cli/experience-checkpoint.test.ts --maxWorkers=1

独立复核另列。真人 P01、P02 按 D082 豁免。
