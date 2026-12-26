# R50ad · 冻结构建与独立编译对照

对应[固定审查](m6-r50ad-26bebc4-t4.md)的 P2-01。对照提交 26bebc44fefff1f1487aeec138efe5f14094f2fe，开发复跑执行路径的代码以该提交为准。产品 56eec4ad704bd10ec75bc2178ae6f33e7b9e2f12，清单 [frozen-candidate.json](../m6/frozen-candidate.json)。

## 结论

原冻结的六项产品产物在执行目录中仍与冻结 SHA-256 完整一致。T4 在独立工作区分别干净编译原产品和本次工具修订，两次编译的六项产品一致。其中 Web、DSH、内容、持久化与原冻结也完全一致。另两个包与原冻结有下表声明差异。复验 CLI 增加了封存管理，单独记新摘要。

|范围|与本次独立编译对照的 JS|仅声明不同|
|---|---:|---:|
|Web、DSH、内容、持久化|70|0|
|核心|39|4|
|平台|14|2|
|复验 CLI|22|4|

145 份 JavaScript 全部按路径逐字节一致。10 份声明文件逐一用 TypeScript 6.0.3 语法树检查，仅有联合类型项次序或类型字面量中唯一具名属性的次序不同。比较保留全部属性字节，包括类型、可选标记和修饰符。只在内存中排列联合类型与唯一属性，其他语法、重载和方法次序不动。

这项诊断不更改原清单，不替换执行目录文件，也不改变冻结要求。干净编译在原严格检查下仍会被拒绝，不能据此在不同构建上重开队列。执行时还须核固定的全部产物、输入、环境和两次开发重跑。

## 复核

[两套清单与原声明](../../harness/m6/R50ad/26bebc4/comparison-01/inventories.json.gz)包括每件原始摘要和十对声明原文。[核验结果](../../harness/m6/R50ad/26bebc4/comparison-01/report.json)列出声明变动行。使用下列命令复算归档，不写产品。

    node harness/m6/R50ad/26bebc4/comparison-01/verify.mjs

若保留相同执行目录及 T4 干净快照，可再逐件对照。

    node harness/m6/R50ad/26bebc4/comparison-01/verify.mjs compare ../artifacts/t4-26bebc4-26/tree
