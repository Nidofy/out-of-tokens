# R51s · 以真实起点和窗口哈希裁定回放路线

目标 e98ddbcd00449b09e3dc43f2fc2544c1784c06c1，父提交 4c19faf4798be3f7cf60f0537655deb279d7924b。

早期训练的 300 例保留 48 个未达起点的自然回退，训练 03 与两轮验证对应 300、200、200 例均无回退。矛盾原因、错列、改写起终哈希和前缀等反例均拒绝。开发种子 41 的 1,486 条命令与 180 个窗口在 Node、Chrome 和 WebKit 一致。三项专项和 949 项全检通过。以上未消费正式队列。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/replay-audit-check.mjs
    node harness/m6/R51s/e98ddbc/record-01/audit-history.mjs ../artifacts/m6-017-train-r01
    node harness/m6/qualification/node-replay.mjs ../artifacts/m6-017-r50w-dev ../artifacts/new-node 1 development
    node harness/m6/qualification/browser-replay.mjs ../artifacts/new-node ../artifacts/new-chrome chrome 1
    node harness/m6/qualification/browser-replay.mjs ../artifacts/new-node ../artifacts/new-webkit webkit 1
    node harness/m6/qualification/replay-audit.mjs harness/m6/R51s/e98ddbc/record-01/replay development ../artifacts/new-node

独立复核另列。真人 P01、P02 按 D082 豁免。
