# G1 工程复验 · 5692ff4577363e4355b8d19379b9013b3637220f

记录树 04748e1，与目标无产品变化。Node 24.16.0，pnpm 11.25.0，Chrome 159.0.8154.113，Windows 本地临时配置。

| 用例 | 仓库根复现命令 | 判据和结果 |
|---|---|---|
| A01 | pnpm check，git diff --check | 退出 0，79 文件 768 项 |
| A02 / X04 | node harness/m6/R16/7b2199c/followup-01/verify.mjs | 退出 0，旧轨迹与 75 组矩阵一致。核心 6,194,194 B，距 8 MiB 余 2,194,414 B，超过观察线 194,194 B。保持正常规则可离线，旧引擎核心贡献 0 B |
| U03 | node harness/m6/R16/7b2199c/followup-01/adversarial.mjs | 退出 0，分段、头像、自动模式与单次落印 4 组通过 |
| U01 | node harness/m6/R15/4d521b0/web-01/browser.mjs | 退出 0，[离线成功、失败、拒签和自然路线哈希](browser.log)与 CLI 一致 |
| U02 | node harness/m6/R15/4d521b0/web-01/layout.mjs | 退出 0，[108 格及双语键盘路径](layout.log)，无未捕获异常 |

首次沙箱内 Corepack DNS 失败，改用已安装的受控版本。Chrome 首次被沙箱拦截回环地址，授权后复验。P01 自动对照沿用 [R16 记录](../../../R16/36069f2/integration-01/summary.md)，真人按 D082 豁免，未采样。不签真机、VF5、DSH 或独立结论。
