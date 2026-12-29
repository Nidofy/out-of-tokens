export interface DisabledReason {
    readonly code:string;
    readonly zh:string;
    readonly en:string;
}

// The command gate is authoritative. A legal written answer can close a
// hearing even if the resulting contract cannot be signed in a crisis.
const messages:Record<string,readonly [string,string]>={
    TIRED:['出席者精力不足。改派精力至少为 5 的值班伙伴，或选择书面答复。','Each speaker needs 5 energy. Choose a rested partner on duty or reply in writing.'],
    SPEAKER_REQUIRED:['尚未指定主讲。选择值班伙伴，或改用书面答复。','Choose a speaker on duty or reply in writing.'],
    OFF_DUTY:['出席者不在值班表上。改派当班伙伴，或选择书面答复。','A speaker is off duty. Choose someone on duty or reply in writing.'],
    ACTOR_BUSY:['出席者正忙。请改派空闲的值班伙伴，或选择书面答复。','A speaker is busy. Choose an available partner on duty or reply in writing.'],
    UNKNOWN_ACTOR:['出席者尚未加入。请选择在队伙伴，或改用书面答复。','A speaker has not joined. Choose a recruited partner or reply in writing.'],
    NOT_WORK_SLOT:['当面答辩仅限上午或下午。现在可用书面答复，注意截止时间。','Live hearings require a morning or afternoon slot. Reply in writing now or check the deadline.'],
    NO_MEETING_SEAT:['会议席位不足。减少出席人数、腾出会议席或改用书面答复。','No meeting seat is free. Reduce the panel, free a seat or reply in writing.'],
    NO_WORKSTATION:['电脑工位不足。先腾出工位或改用书面答复。','Free a workstation or reply in writing.'],
    INVALID_CITY_COMMAND:['请核对轮次和条款。主讲与助讲应由不同的伙伴担任，书面答复无需出席。','Check this round and clause. Use distinct speakers for live answers or reply in writing without speakers.'],
    INVALID_TEAM:['出席阵容无效。主讲和助讲不能重复，书面答复无需出席。','Use distinct speakers for a live answer. A written reply needs no speakers.'],
    INVALID_OPTION:['此条款不适用于本轮问题。请改选本轮条款或书面答复。','This clause is unavailable this round. Choose a current option or reply in writing.'],
    EVIDENCE_REQUIRED:['缺少本轮所需的样机证据。请改选复测或书面答复。','The demo lacks the required evidence. Choose a retest or a written reply.'],
    ALREADY_VERIFIED:['已有验证证据，无需复测。请展示证据或改用书面答复。','This point is already verified. Show the evidence or reply in writing.'],
    ADVANCE_LIMIT:['调整后的预付比例超出允许范围。请改选其他付款条件或书面答复。','The advance would exceed the allowed range. Choose other terms or a written reply.'],
    CRISIS_SMALL_ONLY:['现金危机中不能扩至 40 WP 以上。保留较小范围或书面答复。','During a cash crisis, scope cannot expand beyond 40 WP. Keep a smaller scope or reply in writing.'],
    CRISIS_WP_CAP:['现金危机中无法当场签署超过 40 WP 的合同。先恢复可支配资金，或用书面答复结束答辩。','Contracts over 40 WP cannot be signed during a cash crisis. Restore available funds or close the hearing in writing.'],
    STALE_TENDER:['公告已更新。请重新打开公告，核对当前轮次。','The tender changed. Reopen it and check the current round.'],
    STALE_ROUND:['该轮答辩已结束。请查看最新问题或评选结果。','This round has closed. Check the latest question or selection result.'],
    OFFER_CLOSED:['当前不能签约。请返回公告核对最新结果和期限。','Signing is closed. Check the tender result and deadline.'],
    UNKNOWN_TENDER:['未找到公告。请从城市列表重新选择。','This tender is unavailable. Select it again from the city list.'],
    CITY_LOCKED:['尚未开启算力城。推进至第二章后再查看答辩。','Reach chapter 2 to open the city and its hearings.'],
    PENDING_CHOICE:['请先处理当前突发事件，再返回答辩。','Resolve the pending event before returning to the hearing.'],
    ARENA_HALFTIME:['请先完成擂台中场决策，再返回答辩。','Finish the halftime decision before returning to the hearing.'],
    BANKRUPT:['本轮工作室已经破产。请从周目记录开启下一轮。','This studio is bankrupt. Start a new run from your career record.'],
    ENDING_FINISHED:['本轮已经结局。请先进入无尽模式或开启下一轮。','This run has ended. Enter endless mode or start another run.'],
    ASSET_EMPTY:['可复用成果已耗尽。请改用其他条款或书面答复。','No reusable work remains. Choose another clause or reply in writing.'],
    ASSET_MISMATCH:['复用成果与本单不匹配。请更换条款或书面答复。','The reusable work does not match this tender. Choose another clause or reply in writing.'],
    ASSET_ALREADY_USED:['该成果已经用过。请更换条款或书面答复。','This work was already reused. Choose another clause or reply in writing.']
};
export function defenseReason(code:string,panelLocked=false):DisabledReason {
    if(code==='ACTOR_BUSY'&&panelLocked)return {code,
        zh:'本时段已锁定出席阵容。请沿用原主讲和助讲，或选择书面答复。',
        en:'The panel is locked for this slot. Keep the same speakers in their original roles or reply in writing.'};
    const [zh,en]=Object.hasOwn(messages,code)?messages[code]!:
        ['该方案当前无法提交。请核对公告状态，或选择可用的书面答复。','This answer cannot be submitted. Check the tender or use a written reply if available.'];
    return {code,zh,en};
}
