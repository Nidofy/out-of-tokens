# R50s · 逐局表独立复算主比较

目标 5806d06ddeeafb7b4f411911a726a999f9a74012，父提交 4b278b59038aaa52b018bfe8266b5a614b5b8a06。

首轮训练 8d3ced4 原始逐局表和主比较直接复算。45 个场景策略组、每项配对分母与极端计数、原始和校正 p 值一致。未到达不能据此认定等价。全检 936 项。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node harness/m6/qualification/balance.mjs harness/m6/R50/8d3ced4/train-01 ../artifacts/m6-017-r50s-audit-1

独立复核另列。真人 P01、P02 按 D082 豁免。
