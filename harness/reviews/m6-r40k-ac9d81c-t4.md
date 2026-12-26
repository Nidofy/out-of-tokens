# R40k 独立只读 T4 增量复验

**PASS。关闭上一轮 P3，B20 预填在本次范围内通过，未见新增阻塞。**

固定目标 ac9d81c734c3bc6d48ec44c5a5237036c7b7ad72，基线 0a84867881f8700bac576ae991521cfb6e039243。核对 M6_DECISIONS 第 54 行、M6_UX_FLOW 第 117 行。git archive 隔离副本，git diff --check 通过，9,029 个跟踪文件与目标 Git blob 一致。Node 24.16.0、pnpm 11.25.0、Chrome 159.0.8154.113、0.17.0-dev.r10、office-2-city-v5.1。哈希和合成输入见 verify.txt。

## 结论及证据

- **原入口失效。** apps/web/src/city-desk.tsx:220–231、254–258 保留直接 inspect 的触发来源。在 start 合成档推进至槽 130，分别从城市及群聊直接查看一次性留言，Escape 后留言消失，焦点均为弹窗内名册 H2。vanished.txt 两条路径 5 条命令，CLI 哈希相同。旧 P3 关闭。
- **仅最近已完成样机。** packages/oot-platform/src/experience-projection.ts:207–212、experience-contract.ts:234。roster.txt、rosterSmoke.txt 证实无完成样机时看不到按钮。success 夹具上一组为 Kimi 本地，在 156 槽新开样机后仍沿用上一组。完工后才出现 Qwen 云端和 Kimi 本地，读档后相同。draftK.txt 补证未完工就放弃不会覆盖上一组。两份定向 Vitest 14 项通过，含公开对象的复制隔离。
- **按当前草稿逐人复核。** apps/web/src/city-desk.tsx:319–343、489–500。在 184 槽，经普通委托 184-0 先后构造首位忙、第二位忙及两人都忙。roster.mjs 实测分别只填 Kimi 本地、只填 Qwen 云端、保留整份原草稿。若当前为本地定位，跳过 Qwen 云端，只留 Kimi 本地。双语 320 无图下，按钮热区至少 44 px、焦点保持、面板无横向溢出。
- **只改草稿。** 已完成样机采用体验、标准、1100‰，新草稿在技术、深档、810‰ 时，连续两次 Enter 只带入成员与算力模式。重载后初始草稿为技术、标准、1000‰。另在 draftK.mjs 用具有库存的样例检查本地、深档、1400‰，模板关闭和打开两种情况下有效预填均保持现有开关，读档后余 2。浏览器每次预填的命令序列、状态哈希与未操作时的 CLI 回放相同，全程没有自动派工、报价、签约或模板扣次。
- **回归。** 官方 life、kits 和前次独立 vanished 探针均通过。独立 roster、draftK 的页面异常数为零。

## 范围

commands.txt 记录构建及测试命令。脚本和日志与 tree 同级。仅隔离本机回环 Chrome、可丢弃合成档及局部命令，未修改主树、Git、任何用户存档及系统设置。未动用预留种子，未跑训练或正式采样、完整 pnpm check、全设备、真实读屏或 G5。未穷举每种版本、升级、能量线和场地组合。

[复核脚本与日志](../m6/R40k/ac9d81c/t4-01/)。归档时换算主树的相对导入与日志后缀，应在对应 SHA 的根目录执行归档脚本。
