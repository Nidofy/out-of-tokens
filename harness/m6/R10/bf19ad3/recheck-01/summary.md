# D067 · R10 复核修订

输入 bf19ad3，Node 24.16.0、pnpm 11.25.0、Windows。复现见 [命令表](commands.log) 和[修正后的固定包](../../../../reviews/m6-r10-ad96776-packet.md)。ps51-red 在原产品树以 Windows PowerShell 5.1 直接管道读取 scope-input.txt，外层收到错误流 XML 解析错误，退出 1。来件另有具体乱码诊断。ps51、ps7 在同树调用固定包的 UTF-8 脚本块，分别输出两次 PASS。脚本用 UTF-16LE Base64 传给 -EncodedCommand，前置输出宿主版本。历史脚本仅用于原树。

用例 | 输入 | 预期 | 实测 | 证据 | 判定 | 责任与复验
---|---|---|---|---|---|---
基线 | bf19ad3 | 等于 ad96776 | 601 项、轨迹与清单一致 | baseline.log、traces-match.log、manifest-match.log | PASS | T0
P2 | bf19ad3 原管道 | 复现阻塞 | 退出 1 | ps51-red.log | FAIL | T0 另测 UTF-8
P2 | bf19ad3 显式编码 | 两脚本通过 | 5.1、7 通过 | ps51.log、ps7.log | PASS | T0 后续包沿用
P3 | 修订前 | 可变引用与继承属性不进入校验结果、捕捉私有字段 | 4 个失败 | focused-red.log | FAIL | T1 修订
P3 | D067 | 四预览、双层复制、禁列探针 | 定向 19、全量 605，轨迹无首差 | focused.log、typecheck.log、check.log、traces-match.log | PASS | T1 在 R13 非空投影再验
X04 | D067 | ≤8 MiB | 核心 5,955,395 B，增 708 B | manifest.json、budget.json | PASS | T0 逐卡量主包与三个 Worker

未启用城市、未测真实交易、离线或迁移。后续若超 6 MB，须实测并登记入口依赖和差距，优先核存档编码 Worker 的最小依赖，禁止通过延后关键规则绕过硬线。
