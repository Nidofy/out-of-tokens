# R50y · 从完整合并历史核对正式研究凭据

目标 bb36cd25d6f45cc7abf6f69dbdcd51ff89f112eb，父提交 4e06e4633b1b22a5d85ba4fc9633a0ebb749b140。

临时仓库中，舍弃旁支凭据后普通按路径查询为空，完整历史检查拒绝再次研究。冻结一致性和文件独占写反例同过，全检 947 项通过。没有实际使用正式样本。

复核命令

    pnpm check
    git diff --check HEAD^ HEAD
    node --test harness/m6/studies/source-check.mjs

独立复核另列。真人 P01、P02 按 D082 豁免。
