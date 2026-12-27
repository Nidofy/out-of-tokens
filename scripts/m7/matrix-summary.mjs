import {readFileSync,writeFileSync} from 'node:fs';
const base='harness/m7/0190/';
const read=n=>JSON.parse(readFileSync(base+n+'/matrix.json','utf8'));
const names={garage:'开源车库',star:'星结先锋',audit:'星芒审计',spectrum:'光谱创意',rescue:'逆境接盘'};
const ends=['independent','acquired','open-source','warm-shop','paperclip'];
const table=(data)=>[
'|起源|难度|开源人数|两次周费合计|槽 56 账面额|槽 56 净偿付额|独立|收购|开源|小店|回形针|',
'|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
...data.lines.map(l=>'|'+[names[l.origin],l.iron?'铁人':'常规',l.local.length,(-l.debt.bills.slice(0,2).reduce((a,b)=>a+b.amount,0)).toFixed(2),
  l.debt.cash.toFixed(2),l.debt.liquidCash.toFixed(2),...ends.map(id=>'✓ '+l.endings[id].slot)].join('|')+'|')].join('\n');
const text=`# 硬证据 1 · 五起源，两种难度，五个结局

每格给出实际触发结局的槽号。金额单位为元。两次周费包含用电等浮动费用，每次至少 2,300 元。余额取第 56 槽扣除当周费用和 8,000 元旧债后的状态，早于任何新操作。净偿付额继续扣除贷款本金和未结预付款，与现金流危机判定一致。铁人起步 3,600 元，整局未执行贷款。

## 训练 · 710011

${table(read('origins'))}

## 独立验证 · 720001

${table(read('validation'))}

## 复核

在目标产品根目录先完成构建与检查，然后逐条运行。命令仅重放已有轨迹。

\`\`\`powershell
$env:M7_OUT='harness/m7/0190/origins'
node scripts/m7/origins.mjs --verify
$env:M7_OUT='harness/m7/0190/validation'
node scripts/m7/origins.mjs --verify
Remove-Item Env:M7_OUT
\`\`\`

[训练轨迹](commands.json)和[验证轨迹](../validation/commands.json)以索引压缩。完整命令为 entry + runs[i].shared + runs[i].paths[结局]，各项按原顺序映射至 dictionary。前导段是同一颗种子第一局车库的自然通关，用结业命令解锁新起源。各难度从自己的第二局开局推进，在真实分岔点选择目标结局。查还债前缀时只展开 entry 和 shared，取前 debt.prefixLength 条。报告 [训练](matrix.json) 与 [验证](../validation/matrix.json) 记录逐行扣费、状态哈希、命令哈希、结局时槽、成员和好感依据。模拟只派发正常命令，不写状态、资源或随机游标。

[初测](../baseline/matrix.json)单独保留。其接盘路线耗时明显偏长，调整项目和科技决策顺序后用独立种子复验。初测与当前规则指纹不同，不用于当前达标数。两颗种子证明存在合法可行路径，不能据此推断一般玩家通关率、主观偏好或所有种子可达。
`;
writeFileSync(base+'origins/README.md',text);