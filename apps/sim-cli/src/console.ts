import type { CityPublicView, GameSession } from 'oot-platform';
import { getViewModel } from 'oot-core';
import type { Content, State } from 'oot-core';
const commands = `status | advance | accept/reject/deliver/rework JOB
clarify JOB ACTOR | assign JOB ACTOR:worker:cloud ACTOR:reviewer:local
choose INDEX（从0开始）| buy T | loan 金额 | repay 金额 | overtime ACTOR | restart | save | load | quit`;
export const help = commands + `
查看委托及权重→澄清或拒绝→接受→派遣→advance→选择事件→交付/返工。
澄清占角色一个时段。上午/下午工作，晚间/深夜休息；期限使用绝对时段。
单局日板每天换五单，已澄清的单也要在次日刷新前接下。
The daily board replaces all five offers each morning. Accept clarified jobs before the refresh.
睡眠恢复 3 点心情。晚间不加班且心情低于 40，睡眠最多恢复 10 点，额外恢复只到 40。通宵不恢复。
Sleep restores 3 mood. Skip evening overtime to recover up to 10 below 40. Extra recovery stops at 40. Working overnight skips sleep.
加班确认即扣心情，晚间 10、深夜 20。次晨节律变为 ×0.8。
Overtime costs mood on confirmation, 10 in the evening or 20 at night. Next morning's rhythm is ×0.8.
云额度每天刷新，临时购额保留；本地算力每槽重置、按用量周结电费。`;
export function parseLine(line: string, teamLimit:4|6=4): unknown {
    if (line.trim().startsWith('{'))
        return JSON.parse(line);
    const [type, ...args] = line.trim().split(/\s+/);
    const arity: Record<string, number> = { restart: 0, overtime: 1, loan: 1, repay: 1, advance: 0, accept: 1, reject: 1, deliver: 1, rework: 1, clarify: 2, choose: 1, buy: 1 };
    if (type === 'assign') {
        if (args.length < 2 || args.length > teamLimit+1)
            throw Error('用法：assign JOB ACTOR:ROLE:MODE ...');
        return { type, job: args[0], team: args.slice(1).map(x => {
                const parts = x.split(':');
                if (parts.length > 3 || parts.some(p => !p))
                    throw Error('角色格式错误');
                const [character, role = 'worker', mode = 'cloud'] = parts;
                return { character, role, mode };
            }) };
    }
    if (!type || !(type in arity))
        throw Error('未知命令，输入 help 查看命令');
    if (args.length !== arity[type])
        throw Error('参数数量错误，输入 help 查看用法');
    if (type === 'overtime')
        return { type, character: args[0] };
    if (type === 'advance' || type === 'restart')
        return { type };
    if (type === 'choose' || type === 'buy' || type === 'loan' || type === 'repay') {
        if (!/^\d+$/.test(args[0]!))
            throw Error('请输入非负整数');
        return type === 'choose' ? { type, index: Number(args[0]) } : { type, amount: Number(args[0]) };
    }
    return type === 'clarify' ? { type, job: args[0], character: args[1] } : { type, job: args[0] };
}
export function render(s: State, c: Content): string {
    return renderView(getViewModel(s,c));
}
function renderView(v: ReturnType<typeof getViewModel>) {
    const lines = [`第${v.day}天 ${v.slot} / 绝对时段${v.absoluteSlot} | 资金¥${v.cash} | 云${v.quota}T + 购额${v.purchased}T | 本地${v.localCapacity}/槽`,
        `下次周结预计¥${v.nextWeeklyBill} | 贷款本金¥${v.loan} | 危机${v.crises}次 | 声望${v.reputation} | 旧债¥${v.debtDue}（时段${v.debtSlot}到期）${v.bankrupt ? ' | 已破产，可restart继承重开' : v.crisisSince !== null ? ' | 现金流危机' : ''}`];
    for (const a of v.actors)
        lines.push(`${a.id} ${a.busy ? '占用' : '空闲'} 精力${a.energy} 心情${a.mood} 上下文${a.load} 单价${a.price}T/WP 能力${JSON.stringify(a.skills)}`);
    for (const j of v.jobs.filter(j => !['delivered', 'breached'].includes(j.status)).concat(v.jobs.filter(j => ['delivered', 'breached'].includes(j.status)).slice(-3))) {
        lines.push(`[${j.id}] ${j.title} (${j.status}${j.overdue ? ' / 逾期' : ''}) ${j.progress}/${j.work}WP，报酬¥${j.reward}，质量${j.quality}/及格${j.passQuality}`, `  ${j.description} 权重${JSON.stringify(j.weights)}；隐藏${j.hidden}条；${j.status === 'posted' ? `接单后${j.workSlots}工作时段` : `截止${j.deadline}`}；团队${j.team.map(m => m.character + ':' + m.role + ':' + m.mode).join(',') || '未派遣'}`);
    }
    const estimates = v.jobs.filter(j => j.status === 'working').reduce((n, j) => ({ cloud: n.cloud + j.resourceEstimate.cloud, local: n.local + j.resourceEstimate.local }), { cloud: 0, local: 0 });
    lines.push('下槽资源上限估计：云 ' + estimates.cloud.toFixed(2) + 'T / 本地 ' + estimates.local.toFixed(2) + '；短尾、事件与岗位跳过会降低实耗。');
    if (estimates.local > v.localCapacity || estimates.cloud > v.quota + v.purchased)
        lines.push('资源预警：可能停工；按接单顺序分配，同单负责人→执行→审查，同岗位按角色ID。可购额或调整部署。');
    if (v.pending) {
        lines.push(`事件：${v.pending.title}`);
        v.pending.choices.forEach((x, i) => lines.push(` choose ${i}: ${x.label}（¥${x.cost}，产出倍率${x.multiplier}，效果${JSON.stringify(x.effects ?? [])}）`));
    }
    lines.push('输入 help 查看操作。');
    return lines.join('\n');
}
export function explain(error: string): string {
    if(error==='INVALID_RESPONSE')return '请指定有效的事故处理方式、隐患和部署模式';
    if(error==='KIT_LIMIT')return '同款最多两套。'
    if(error==='KIT_CHAPTER')return '第 3 章起可以做第二套。'
    if(error==='KIT_RECIPE')return '先取得图纸或满足制作条件。'
    if(error==='KIT_LEVEL')return '28 XP 后可以装备。'
    if(error==='KIT_OCCUPIED')return '该工具已经装备，请换一件。'
    if(error==='KIT_LOCKED')return '周一可换装，周中新造只能填空位。'
    if(error==='EXPERTISE_LOCKED')return '80 XP 后可以选择一次专精。'
    if(error==='INVALID_POLICY')return '请核对法案和开关。'
    if(error==='POLICY_LOCKED')return '请在下周一安排法案。'
    if(error==='PLUGIN_LOCKED')return '请先研发版本管理并完成插件。'
    if(error==='PLUGIN_WEEKEND')return '请在周末晚间或深夜制作。'
    if(error==='PLUGIN_COMPLETE')return '这款插件已经发布。'
    if(error==='FACILITY_CHAPTER')return '本章尚未开放这款设施。'
    if(error==='WEEKEND_REST')return '本周实行双休，周末晚间禁止加班。'
    if(error==='INVALID_ROUTE')return '这份委托不支持该路线'
    if(error==='ROUTE_LOCKED')return '已锁定路线与团队'
    if(error==='CHOOSE_ROUTE')return '先选择审计或重写'
    if(error==='NOT_SEALABLE')return '尚不能封版，先完成预约'
    if(error==='NO_SCAN')return '没有可深扫的隐患'
    if(error==='SCAN_TOO_LATE')return '深扫将导致超时违约，不可选'
    if(error==='INVALID_HANDOVER')return '交接委托数据异常'
    if(error==='INVALID_HAZARDS')return '隐患定义重复'
    if(error==='INVALID_ROSTER')return '请核对值班与助教人数，同一人只能选一个岗位。'
    if(error==='DUTY_LOCKED')return '伙伴还有在途安排，履约后再换班。'
    if(error==='WEEK_CONFLICT')return '本周已出勤或提供助教加成，周一再换。'
    if(error==='INVALID_LESSON')return '带教需要符合关系且共同出勤的师徒。'
    if(error==='OFF_DUTY')return '该伙伴本周未值班，请先调整排班。'
    if(error==='READ_AT_NIGHT')return '请在晚间前往图书馆伴读。'
    if(error==='INVALID_FAMILY')return '家族成员或版本引用错误'
    if(error==='INVALID_CAREER')return '请选择有效的起源和难度'
    if(error==='CAREER_LOCKED')return '先达成结局或完成破产清算'
    if(error==='ORIGIN_LOCKED')return '所选起源或铁人挑战尚未解锁'
    if(error==='INVALID_ARENA')return '赛事报名或锦囊无效。'
    if(error==='ARENA_LOCKED')return '本战役未开放擂台。'
    if(error==='ARENA_CLOSED')return '双数周的周六、周日傍晚开赛。'
    if(error==='ARENA_PLAYED')return '这周末已完赛，可以回看录像。'
    if(error==='ARENA_TEAM')return '请按赛制选出不同的一线成员。'
    if(error==='ARENA_HALFTIME')return '正在中场休息。请先回到擂台选择锦囊。'
    if(error==='ARENA_EXPIRED')return '这个中场已结束。'
    if(error==='ARENA_TICKET')return '第 2 章起每季有一张 TPU 券。'
    if(error==='ARENA_CASH')return '周一预计余额不足。可选免费闪电档或跳过。'
    if(error==='SLA_SKILL')return '处理技能不足，可改派伙伴或请顾问';
    if(error==='OUT_OF_TOKENS')return '可用额度或本地算力不足';
    if (error.startsWith('REPLAY_COMMAND:'))return '回放中的命令被拒绝 ['+error+']';
    if (error==='EEXIST'||error.startsWith('EEXIST:'))return '输出路径已存在，请另选新文件 [EEXIST]';
    if (error === 'VERSION_MISMATCH')
        return '引擎或内容版本不兼容，请用对应检查点打开';
    if (/JSON|Unexpected token|Unexpected end/.test(error))
        return 'JSON 数据损坏或格式无效，请检查输入或存档文件';
    const added: Record<string, string> = {
        OFFER_CLOSED:'签约期已结束或已有处理结果，请查看回执',
        BID_CLOSED:'当前无法提交或修改报价，请查看标的状态和截止时段',
        DEMO_CLOSED:'当前不能制作或放弃样机，请核对标的阶段',
        UNKNOWN_FALLBACK:'没有找到该保底邀请，请核对最新编号',
        FALLBACK_INELIGIBLE:'暂不符合保底条件，请检查重大合作目标和在手合同',
        FALLBACK_EXPIRED:'保底邀请已过期，请等待下一次检查',
        FALLBACK_CLOSED:'这份保底邀请已经处理',
        INVALID_FALLBACK:'保底邀请的模板无效，请核对战役版本',
        STALE_TENDER: '公告已更新，输入 city 核对编号和版本',
        UNKNOWN_TENDER: '未找到这个标的，请核对公告编号',
        BUDGET_CAP: '报价超出客户预算上限',
        DEMO_INCOMPLETE: '样机尚未就绪或缺少所需证明',
        LEGACY_BID_DISABLED: '已进入城市，请改用公告投标',
        HASH_MISMATCH: '存档校验失败，请核对迁移起点和命令序列',
        CITY_LOCKED: '城市业务和保底邀请尚未开放，请继续处理工作台委托',
        INVALID_CITY_COMMAND: '城市指令格式有误，请检查动作、编号、版本和参数',
        INVALID_CAMPAIGN_COMMAND: '战役指令格式有误，请检查动作、编号和附加字段',
        NOT_LIFE_SLOT: '只能在晚上或深夜加班', NO_ACTIVE_ACTOR: '该角色未在执行中的团队内', ALREADY_OVERTIME: '该角色本时段已在加班', INVALID_TEAM: '团队须包含1至4位角色，战役研发 multiagent 后上限为6位', CRISIS_SMALL_ONLY: '危机中只能接合同总工作量不超过40WP的小单', UNSUPPORTED_COMMAND: '不支持该命令类型', INVALID_JOB: '委托编号须为字符串', INVALID_ACTOR: '角色编号须为字符串', INVALID_COMMAND: '请使用可保存的普通命令对象', STALE_CHOICE: '事件时段已失效', UNSUPPORTED_DEPLOYMENT: '角色不支持该部署方式', INVALID_SEED: '种子须为32位非负整数', EMPTY_CONTENT: '内容缺少角色或委托' };
    if (added[error])
        return `${added[error]} [${error}]`;
    if (error.includes('ENOENT'))
        return '尚无存档，请先 save';
    const extra: Record<string, string> = { PROJECT_LOCKED:'项目尚未开放或尚未开始',PROJECT_ACTIVE:'已选择项目路线',PROJECT_ROUTE:'未知项目路线',PROJECT_NOT_READY:'先完成当前委托并达到验收要求',PROJECT_COMPLETE:'项目已经完成', INVALID_OPTION:'范围方案不存在', SCOPE_NOT_CLARIFIED:'先澄清全部需求并等待下个时段', ENDING_FINISHED:'本周目已结束，可继续无尽经营', CHALLENGE_TEAM:'队伍不符合本周挑战', FINALE_LOCKED:'当前版本未开放终章', ENDING_LOCKED:'结局条件未满足', ENDLESS_LOCKED:'请先选择结局', EXPEDITION_LOCKED:'远征需第3章及有效目的地', BID_LOCKED:'竞标未开放或已投标', CHALLENGE_LOCKED:'挑战未完成或已领取', UNKNOWN_RIVAL:'未知对手', NO_INCIDENT:'当前没有可响应的维护事故', TOOL_LOCKED:'请先研发MCP市场且最多一位工具人', UNKNOWN_ACTOR: '找不到角色ID，请查看status', POSITIVE_AMOUNT_REQUIRED: '数量必须大于0', STILL_CLARIFYING: '澄清尚未完成，请推进一个时段', NOT_WORK_SLOT: '只能在上午或下午澄清', INVALID_CHOICE: '选项序号超出范围', INVALID_NUMBER: '请输入范围内的整数', INVALID_OFFICE: '工坊布局字段无效，请重新打开布局编辑器', INVALID_MEMBER: '角色岗位或部署方式无效', LOAN_LIMIT: '超过贷款上限', INVALID_REPAYMENT: '还款不得超过本金或可用资金', NOT_BANKRUPT: '尚未破产，不能继承重开' };
    if (extra[error])
        return `${extra[error]} [${error}]`;
    const labels: Record<string, string> = { ACTOR_BUSY: '角色正在执行委托或澄清，请推进时段或换人', PENDING_CHOICE: '请先 choose 事件选项', NOT_READY: '委托尚未完成执行', REWORK_AVAILABLE: '质量不足，请使用 rework 返工一次', NO_REWORK: '无法返工：需低于该模板及格线、尚未返工且未过截止', NOT_POSTED: '委托已不在可接受/拒绝状态', INSUFFICIENT_CASH: '资金不足', UNKNOWN_JOB: '找不到该委托编号', BANKRUPT: '工作室已破产，仍可存档或读取存档', NOT_ASSIGNABLE: '先接受委托，完成验收的委托不可重新派遣', DUPLICATE_ACTOR: '同一角色不能兼岗', INVALID_ROLES: '至少一位执行者，最多一位负责人和一位审查者', NOT_CLARIFIABLE: '只能澄清待接委托中尚未揭示的需求', NO_PENDING_CHOICE: '当前没有待选事件', INCOMPATIBLE_SAVE: '存档版本或内容不兼容，请使用对应检查点打开' };
    return labels[error] ? `${labels[error]} [${error}]` : error;
}


// Short forms only construct commands. Validation and costs remain in GameSession.send.
export const fullHelp = `pnpm sim:city play --profile full [--seed N | --file INPUT] [--out NEW]
pnpm sim:city replay --profile full --file INPUT
pnpm sim:city batch --profile full --scenario matrix --seeds FIRST..LAST --days 60 --policies all --out NEW
pnpm sim:city seeds   查看城市跑批区间。手动新局请避开保留种子。

status 查看工作台和本章目标，view 查看完整公开战役，city 查看公告、尽调结论和回执。
campaign ACTION ID [TARGET]   任意合法战役、办公室或城市指令也可逐行输入 JSON
respond-lead LEAD_ID inspect|keep|rest   留言不自动派工，查看后另行决定。
scout ID ACTOR [FOCUS]        tech-dd 技术尽调 / coffee-chat 客户拜访 / market-research 同行调研
start-demo ID STYLE [TIER] ACTOR:MODE [ACTOR:MODE] [asset=ID]  例 start-demo city:1:1 technical deep kimi:local
TIER 可用 concept、standard（默认）或 deep。报价 800–1400‰，步幅 10‰，以每单公开上限为准。
abandon-demo ID | submit-bid ID PRICE | revise-bid ID PRICE | withdraw-bid ID
defend-round ID OPTION [SPEAKER [LEAD]]   例 defend-round city:1:1 accept-scope qwen
confirm-contract ID | decline-contract ID
accept-fallback ID | decline-fallback ID
preview intel|demo|defense|contract ID [JSON]   例 preview demo city:1:1 {"style":"technical"}
ID 是标的编号，可加 @版本锁定旧报价。报价单位为千分比，答辩使用当前轮次。
save [NEW] 写入新文件，默认 saves/city-manual.json。load [INPUT] 读取指定或最近的文件。
--file 只读起点。--out 在无错结束时写新文件，已有文件受保护。预览和被拒命令不入档。
战役默认至多四人，研发 multiagent 后可派五至六人。assign 使用 角色:岗位:部署方式。
` + commands;

function tenderKey(value:string,city:CityPublicView|null){
    if(!city)throw Error('CITY_LOCKED');
    const [tenderId,revision,...extra]=value.split('@');
    if(extra.length||revision!==undefined&&!/^\d+$/.test(revision))throw Error('INVALID_CITY_COMMAND');
    const tender=city.tenders.find(t=>t.tenderId===tenderId);
    if(!tender)throw Error('UNKNOWN_TENDER');
    return {tenderId:tender.tenderId,expectedVersion:revision===undefined?tender.tenderVersion:Number(revision)};
}

export function previewLine(line:string,game:GameSession){
    const match=/^preview\s+(intel|demo|defense|contract)\s+(\S+)(?:\s+(.+))?$/.exec(line);
    if(!match)throw Error('用法为 preview 类型 标的编号 [JSON]');
    const [,kind,id,body]=match;
    const values=JSON.parse(body??'{}');
    if(!values||Array.isArray(values)||typeof values!=='object')throw Error('INVALID_CITY_COMMAND');
    const draft={...values,...tenderKey(id!,game.getCityView()),draftKey:'cli'};
    switch(kind){
        case 'intel':return game.previewIntelAction(draft);
        case 'demo':return game.previewDemoBid(draft);
        case 'defense':return game.previewDefense(draft);
        default:return game.previewContract(draft);
    }
}

const tenderActions=['scout','start-demo','abandon-demo','submit-bid','revise-bid','withdraw-bid',
    'defend-round','confirm-contract','decline-contract'];

export function parseFullLine(line:string,game:GameSession):unknown{
    const [verb,...words]=line.trim().split(/\s+/);
    if(verb==='campaign'){
        if(words.length<2||words.length>3)throw Error('INVALID_CAMPAIGN_COMMAND');
        const [action,id,target]=words;
        return {type:'campaign',action,id,...(target===undefined?{}:{target})};
    }
    if(verb==='accept-fallback'||verb==='decline-fallback'){
        if(words.length!==1)throw Error('INVALID_CAMPAIGN_COMMAND');
        return {type:'campaign',action:verb,id:words[0]};
    }
    if(verb==='respond-lead'){
        const [id,choice]=words;
        if(!id||!choice||words.length!==2)throw Error('INVALID_CITY_COMMAND');
        const [leadId,version,...extra]=id.split('@'),lead=game.getCityView()?.lead;
        if(extra.length||version!==undefined&&!/^\d+$/.test(version))throw Error('INVALID_CITY_COMMAND');
        if(!lead||lead.leadId!==leadId)throw Error('UNKNOWN_LEAD');
        return {type:'city',action:verb,leadId,expectedVersion:version===undefined?lead.leadVersion:Number(version),choice};
    }
    if(!verb||!tenderActions.includes(verb))return parseLine(line,6);
    const [id,...args]=words;
    if(!id)throw Error('INVALID_CITY_COMMAND');
    const city=game.getCityView();
    const base={type:'city',action:verb,...tenderKey(id,city)};
    const count=(min:number,max=min)=>{
        if(args.length<min||args.length>max)throw Error('INVALID_CITY_COMMAND');
    };
    switch(verb){
        case 'scout':
            count(1,2);
            return {...base,actorId:args[0],focus:args[1]??'tech-dd'};
        case 'start-demo':{
            const assetId=args.at(-1)?.startsWith('asset=')?args.pop()!.slice(6):undefined;
            if(assetId==='')throw Error('INVALID_CITY_COMMAND');
            const tier=['concept','standard','deep'].includes(args[1]??'')?args[1]:undefined;
            count(tier?3:2,tier?4:3);
            return {...base,style:args[0],tier:tier??'standard',...(assetId?{assetId}:{}),team:args.slice(tier?2:1).map(member=>{
                const [character,mode,...extra]=member.split(':');
                if(extra.length)throw Error('INVALID_CITY_COMMAND');
                return {character,role:'worker',mode};
            })};
        }
        case 'submit-bid':
        case 'revise-bid':
            count(1);
            if(!/^\d+$/.test(args[0]!))throw Error('INVALID_CITY_COMMAND');
            return {...base,pricePermille:Number(args[0])};
        case 'defend-round':{
            count(1,3);
            const round=city!.tenders.find(t=>t.tenderId===base.tenderId)!.hearing?.round;
            return {...base,round:round??1,optionId:args[0],...(args[1]?{speakerId:args[1]}:{}),...(args[2]?{leadId:args[2]}:{})};
        }
        default:
            count(0);
            return base;
    }
}

export function fullStatus(game:GameSession){
    const v=game.view,city=game.getCityView();
    const lines=[renderView(v),'章节 '+v.campaign?.chapter+'  '+v.chapterGoal.requirements.map(
        r=>r.label+' '+r.current+'/'+r.target).join('  ')];
    if(v.fallbackOffer)lines.push('保底邀请 '+JSON.stringify(v.fallbackOffer));
    if(v.nextFallbackCheckSlot!==null)lines.push('下次保底检查 '+v.nextFallbackCheckSlot);
    if(!city)lines.push('城市尚未解锁。输入 view 查看战役、伙伴和项目。');
    else{
        if(city.lastWeek)lines.push('上周实绩 '+JSON.stringify(city.lastWeek));
        for(const a of city.assets??[])lines.push('可复用 '+a.id+' 剩余 '+a.remaining+' 次');
        if(city.lead)lines.push('千问的留言 '+city.lead.leadId+' → '+city.lead.tenderId+' 截止槽 '+city.lead.expiresAt+(city.lead.kept?' 已保留':''));
        for(const t of city.tenders.filter(t=>t.actions.length||t.closeSlot>city.slot)){
            lines.push(t.tenderId+'@'+t.tenderVersion+' '+t.deliverableKey+' '+t.status+
                (t.kind==='public'?' 最后投标槽 '+t.lastSubmitSlot:'')+'  '+t.actions.join(' '));
            if(t.pricing)lines.push('  报价 '+t.pricing.min+'–'+t.pricing.max+'‰，低价参考 '+t.publicLowPermille+'‰，分期 '+t.phaseWP.join(' + ')+' WP');
            if(t.hearing)lines.push('  答辩 '+t.hearing.round+'/'+t.hearing.maxRounds+' '+t.hearing.promptId+' '+t.hearing.options?.join(' '));
        }
        for(const r of city.reports.filter(r=>!r.expired))lines.push('尽调 '+JSON.stringify(r));
        const receipt=city.receipts.at(-1);
        if(receipt)lines.push('最新回执 '+receipt.tenderId+' '+receipt.outcome+'，输入 city 查看详情。');
    }
    return lines.join('\n');
}
