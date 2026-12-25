# R14 固定复验 719efa2396cb2e32204ae49c70527338dd8c91f1

工作区从 eb1a0a4 推进，固定实现 719efa2。依据 [R13 复验](../../../R13/b0fa06b/record-01/summary.md) 与 [R14 检查点](../../eb1a0a4/cli-01/summary.md) 复核。全检 78 个测试文件共 760 项，定向 6 个文件 58 项，独立类型检查通过。历史轨迹 1033 步与 75 行对照一致，Web、DSH 和原有策略清单自 b0fa06b 无变化。

| 路线 | 命令数 | 终槽 | 结果 | Node 与 Chrome 159 状态哈希前缀 |
|---|---|---|---|---|
| 交付 | 31 | 149 | fulfilled | c461643afe63 |
| 落标 | 18 | 140 | not-selected | 7e36dcd8b948 |
| 拒签 | 19 | 140 | declined | 113da0531225 |
| 违约 | 42 | 163 | failed | 2c8d99dde620 |

[Chrome 记录](browser.log)及各路线 CLI 的 REPLAY_OK 分别记录完整值。管道输入 [交付路线](../../../scenarios/success.txt) 验到槽 149 的 CityDeliveryRecorded。将 full 日志交给 Web 原版 office-2 恢复，得到 INCOMPATIBLE_SAVE。R14 只为城市战役提供显式游玩与回放。Web 产品接入、X04 体积优化评估及 G1 验收另按后续卡推进。无新的外部签审。

[检查命令与退出码](commands.log)。未读取真实存档，未使用正式集。
