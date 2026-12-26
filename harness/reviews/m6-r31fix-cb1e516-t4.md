# R31 修订 · 固定快照独审

基线 867c4718264f52286b443dc56c93c39950087a24，目标 cb1e5163e52f354a8400c854776844abccdc3762。独立 git archive 后按 8837 个 Git blob 逐个核验，缺失 0、差异 0，git diff --check 通过。固定快照使用已有本机离线依赖构建，Vite 旧版本提取使用原仓只读 git show。Web 预缓存核心 182 项 6289646 字节。仅使用仓内合成档及其命令后缀，未触碰训练或正式种子。

## 原始问题复核

| ID | 原等级 | 结论 | 定位 | 实测 |
|---|---|---|---|---|
| R31-T4-01 | P2 | 关闭 | packages/oot-platform/src/experience-projection.ts 128–132，apps/web/src/city-desk.tsx 532–556 | 新业务孵化组 196 签约后待派人，197 开始执行。209 完成第一期，第二期明确等待至 210，224 待验收。已派人入口只指向工作台。两次交付结款分别 729.07、838.43，第二期预付为零。另一分支在 206 首期违约扣 486.05，第二期取消，无额外结款。 |
| R31-T4-02 | P2 | 关闭 | packages/oot-platform/src/experience-projection.ts 165–166，apps/web/src/city-desk.tsx 508、521–522 | 双人第一问后跨槽换主讲，197 拒签，另一分支放置至 211。中英文都分别列初选玩家 85 分和已公开顺延卷王，没有未披露的对手分数或错误失分主因。 |

## 独立证据

主线程调整了归档相对导入，在目标仓库根目录执行 node harness/m6/R31fix/cb1e516/t4-01/recheck.mjs，Chrome 159.0.8154.113 临时配置，390×844 双语重验，分别核对真实 Job 状态、公开模型、页面文本、数字与 CLI 重放哈希。闭合 120 步、违约 100 步、拒签 86 步、超时 99 步。原始文本见 recheck.txt。与提交内的谈判探针 使用相反的界面语言，并补到开工态和完整两次入账。

定向测试 node node_modules/vitest/vitest.mjs run apps/web/city-web.test.ts packages/oot-content/city-negotiation.test.ts packages/oot-content/city-phases.test.ts packages/oot-content/city-terms.test.ts apps/sim-cli/city-experience.test.ts，5 个文件 53 项全过，见 targeted.txt。

项目探针 node harness/m6/scenarios/metro/negotiation.mjs 通过，涵盖中英双语 85 步、三问两期、历史、夜间无主讲与新增四路回归。独立探针的违约分支按 Kimi、千问顺序安排执行，项目探针顺序相反。对应回放各自在 Web、CLI 一致，两组命令不同不要求最终哈希相同。上版独审的 attendance2.mjs、switch.mjs 原样在新快照复跑，草稿切语、双人同槽、跨槽换人、保存完成后刷新、取消拒签及确认拒签、自动书面、手动切档恢复旧价和修订到 910 全部通过。未检测到未捕获的浏览器页面错误。

**G3 界面项独立结论 PASS**。两项原 P2 均已关闭，未发现新的阻塞项。受限于本机 Chrome 临时配置，未重跑完整 pnpm check、真实移动设备或其他宿主。仍需等保存完成再强刷，首次审查记录的 saving 未落盘时窗保留。

[独立复核记录](../m6/R31fix/cb1e516/t4-01)。
