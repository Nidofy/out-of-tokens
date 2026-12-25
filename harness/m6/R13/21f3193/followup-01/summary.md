# R13 审查修订

来件针对 098abb64ee842187ac3c6e7e7a74e402a238f453，结论 HOLD。用户所附文本 SHA-256 为 202b08dc7f59c1813f105b83aeb47482c88a0adebac410f33d764e9311d71e1e。基线 21f3193。以下是实施方实测，不替代新的独立签审。

| 用例 | 目标 | 输入 | 期望 | 实测 | 证据 | 判定 | 责任复验 |
|---|---|---|---|---|---|---|---|
| P1 / A09 | 尽调 | 槽 128 派 qwen | 129 有报告，133 到期 | 首偏好 technical、限制 local-only 和 max-1100、风险 book-offline.risk、证明 dedup、来源 qwen，改副本不回写 | red.log、target.log | PASS | T1 |
| P2 / S5、S7 | 标书与回执 | 实际答辩 | 简介与加权贡献 | book-offline.brief，Q 20.3/35，D 3/3，总分 78，按缺口排序 | target.log | PASS | T1 |
| P2 / A10 | 迟交 | 47725 分 | 末端半入 | 14318、4773、21954、25772 分，含 CRM 的 72 个组合通过 | target.log | PASS | T1 |
| P2 / A03 | 保底 | 第 3 章目标已达或超期 | 双空或关闭邀请 | 已达双空，未达过期保留下一检查槽 | target.log | PASS | T1 |
| P2 / A08 | 信用 | 违约后两期中间交付、同单终结、另单完成 | 前两者保留罚分 | 仅独立两单完成才清除 | target.log | PASS | T1 |
| P3 | 草稿、事件与顺序 | 缺档位和团队、缺报价、逆序外派 | 给条件、公开区间、稳定顺序 | 900–1100，缺项可辨，事件名见系统 §7 | target.log、types.log | PASS | T1 |
| X04 | 生产与内存候选 | 两版离线资源 | 核心低于 8 MiB | 6090443 / 6106207 B，旧版核心 0 B | budget.log | 观察 | T2 在 R15 评估三个入口 |
| A01 / A11 | 兼容 | 旧重放、矩阵、双版转换 | 旧结果不变 | 1033 步、75 行与两版各 5 档一致，748 测试通过 | verify.log、vectors.log、check.log | PASS | T0 |

首次定向运行 10 项失败见 red.log。切换候选版本后仅编译 TS，旧 dist 清单与迁移目标不合，green.log 和 legacy.log 保留 LEGACY_RESOURCE_MISMATCH。重建 Web 后重跑通过，未写封存来源。冷检出先运行 pnpm check。

参见 [执行命令与退出码](commands.log)。仅为本地检查，未读真实存档，未启动经营或设备性能批次。
