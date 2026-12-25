# R10 复核修订 · D067

输入 bf19ad3，固定修订 47c444d631f9de057ec953c4e0e45d71a1409cc5。原目标的[独立复核](m6-r10-ad96776-t4.md)与[原包双版本说明](m6-r10-ad96776-packet.md)。本次 T0 本地[验证与限制](../m6/R10/bf19ad3/recheck-01/summary.md)，未签新一轮 T4。

固定提交根目录运行 pnpm.cmd check，再按[命令表](../m6/R10/bf19ad3/recheck-01/commands.log)执行 typecheck、focused、traces 和 manifest。使用 Node 24.16.0 和 pnpm 11.25.0。轨迹应与 df87a9f 目录 R10 输出相同，清单对照本修订。旧 scope 和 verify 只在原树按 UTF-8 复验。R13 仍需检查非空投影、三端旧竞标与开关。
