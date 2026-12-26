# R51n · 仅缓存核心资源时离线完成听证和签约

目标 d12decab5c3699538e86a66d9474040157c9309b，父提交 cbf4fee9dec6f5f98713272aa7c744299a26bb00。

Chrome 159 先核对核心清单，178 个延后资源零缓存，随后停服断网完成双答辩、签约和冷读取，20 条命令对应 6a3ceb5a…。3f9dd43 升级、双页、旧档转换通过。预览 ZIP 校验解压 527 文件，两个示例均能离线读，练习档 32 条命令完成履约。核心 6,341,509 B，未超 8 MiB，超观察线 341,509 B。全检 947 项通过。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/offline.mjs ../artifacts/p2-3f9dd43-24ab/tree/apps/web/dist
    node scripts/city/package.mjs ../artifacts/demo preview
    node harness/m6/qualification/web-archive.mjs ../artifacts/demo/verified/Out-of-Tokens-0.17.0-web-preview ../artifacts/demo-smoke

独立复核另列。真人 P01、P02 按 D082 豁免。
