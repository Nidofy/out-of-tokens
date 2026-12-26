# R50aa · 同一组多次破产时逐局补录可验证回放

目标 ba7f1efb671301d1a595ab72fb1602520d9095ff，父提交 4891f8db465293f65fb1a269fae6ca1c9294abe5。

对首轮训练实际 13,500 行复算，保留 1,935 个未达和全部 1,488 局破产。其中 78 局是批次原有的代表，另 1,410 局从命令包还原，均已逐局复演并与原始命令一致。归档含 1,491 份可恢复回放，原训练证据不动。三项专项、三种损坏样例拒绝和 949 项全检通过。没有新增样本或游戏改动。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/qualification/bankruptcy-check.mjs
    node harness/m6/R50aa/ba7f1ef/record-01/unpack.mjs ../artifacts/bankruptcy-audit-copy
    node harness/m6/qualification/records.mjs ../artifacts/bankruptcy-audit-copy
    node harness/m6/qualification/records.mjs ../artifacts/bankruptcy-audit-copy ../artifacts/m6-017-train-r01
    node harness/m6/qualification/records-check.mjs ../artifacts/bankruptcy-corruption
    node harness/m6/qualification/balance.mjs ../artifacts/m6-017-train-r01 ../artifacts/bankruptcy-proof
    node harness/m6/qualification/archive.mjs ../artifacts/bankruptcy-copy ../artifacts/m6-017-train-r01 ../artifacts/bankruptcy-proof

独立复核另列。真人 P01、P02 按 D082 豁免。
