# R51h · 独立 Web 交付包与解压回归

目标 9d45b2cc014f14d26095e6c6d4900f916d4f7005，基线 2691b23a2fd8999b1b3b2d4dc23edf109f738c87。见[复验说明](../../harness/m6/R51h/9d45b2c/record-01/summary.md)与[改动清单](../../harness/m6/R51h/9d45b2c/record-01/manifest.json)。

Windows 解压 526 文件，校验 362 个 Web 文件。两档初始命令数为 279 和 0，完全离线签约到第 20 条后复载相符。预检重复构建字节一致，损坏文件、路径越界和已占目录均拒绝。预检摘要只对应封板前测试。全检 931 项。
