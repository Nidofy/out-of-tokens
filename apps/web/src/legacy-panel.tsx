import {useEffect,useRef,useState} from 'preact/hooks';
import {manualSlots} from 'oot-platform';
import {Dialog} from './dialog.js';
import type {useGame} from './use-game.js';
import type {Manual,Protection} from './legacy-transfer.js';
import {exportText,saveFileErrors} from './legacy-transfer.js';
import {formatCalendarSlot} from './tooltip-copy.js';

type Game=ReturnType<typeof useGame>;
type Props={game:Game;english:boolean};
const cash=(cents:number)=>'¥'+(cents/100).toFixed(2);
const errors:Record<string,[string,string]>={
    ...saveFileErrors,
    VERIFIER_UNAVAILABLE:['旧版验证组件暂不可用，原存档已保留。','The verifier is unavailable. Your original save is intact.'],
    LEGACY_INCOMPLETE:['需要带完整命令记录的原档，只有摘要无法验证。','An original save with its command history is required. A summary alone cannot be verified.'],
    INCOMPATIBLE_SAVE:['支持 0.16.0、0.16.4、0.17.1、0.17.5、0.18.0、0.18.5、0.19.0、0.19.1、0.20.0 原版完整战役，请核对版本和内容。','Use a complete original campaign from 0.16.0, 0.16.4, 0.17.1, 0.17.5, 0.18.0, 0.18.5, 0.19.0, 0.19.1 or 0.20.0.'],
    MIGRATION_STALE:['验证环境已变化，请刷新页面后重新验证。','The verifier changed. Reload the page and verify again.'],
    MIGRATION_TIMEOUT:['验证超时，请重试。','Verification timed out. Retry when ready.'],
    LEGACY_RESOURCE_MISMATCH:['验证组件与版本清单不符，请更新后重试。','The verifier does not match this build. Update and retry.'],
    SAVE_CONFLICT:['来源或目标槽已变化。请核对后重试。','The source or destination changed. Review the slots and retry.'],
    HASH_MISMATCH:['原档重演结果不一致，请检查原始文件。','The original replay did not match. Check the source file.'],
    BAD_JSON:['文件格式不正确，请选择原始 JSON。','Choose the original JSON file.'],
    MIGRATION_UNAVAILABLE:['未能完整验证该进度，请核对原档、债务及净额。','Progress could not be verified. Check the original, debt and net cash.']
};

export function LegacyPanel({game,english}:Props){
 const tr=(a:string,b:string)=>english?b:a;
 const state=game.migration, [selected,select]=useState<Manual|null>(null);
 const empty=manualSlots.filter(id=>!game.records.some(r=>r?.id===id));
 const s=state?.phase==='review'?state.preview.baseSnapshot:null,v=s?.v2,p=s?.campaign;
 const focus=useRef<HTMLDivElement>(null);
 useEffect(()=>{select(null);focus.current?.focus()},[state]);
 if(!state)return null;
 return <Dialog english={english} system className="legacy-dialog" title={tr('继承旧版进度','Transfer legacy progress')}
  dismissible={!game.busy} close={game.cancelMigration}>
  <div class="migration-flow" data-step={state.phase} ref={focus} tabIndex={-1}>
   <small>{tr('本机验证','Local verification')} · {state.label}</small>
   {state.phase==='checking'&&<p role="status">{tr('正在重演原版命令，尚未写入。','Replaying the original commands. No writes yet.')}</p>}
   {state.phase==='failed'&&<div role="alert"><p>{errors[state.code]?.[+english]??tr('验证未完成，原档保持不变。','Verification incomplete. Original unchanged.')}</p><small>{state.code}</small></div>}
   {state.phase==='saved'&&<p role="status">{tr('已写入独立手动档，当前游戏未切换。返回存档列表，选择载入。','Saved separately. Your current game is unchanged. Return to the list to load the new slot.')} · {state.target}</p>}
   {s&&p&&v&&state.phase==='review'&&<>
    <h3>{tr(`原版 ${v.sourceEngine} → 算力城新版`,`Original ${v.sourceEngine} → Silicon Metro Edition`)} <small>({v.targetContent})</small></h3>
    <dl class="metro-facts">
     <div><dt>{tr('原现金','Original cash')}</dt><dd>{cash(v.cashCents)}</dd></div>
     {!v.fullState&&<><div><dt>{tr('偿还贷款','Loan repaid')}</dt><dd>−{cash(v.loanCents)}</dd></div>
     <div><dt>{tr('退还预付','Advances refunded')}</dt><dd>−{cash(v.advanceCents)}</dd></div>
     <div><dt>{tr('结清电费','Power bill')}</dt><dd>−{cash(v.electricityCents)}</dd></div>
     <div><dt>{tr('带入净额','Net carried')}</dt><dd>{cash(v.netCents)}</dd></div></>}
     <div><dt>{tr('章节 / 进度','Chapter / date')}</dt><dd>{p.chapter} · {formatCalendarSlot(v.sourceAbsoluteSlot,english)}</dd></div>
     <div><dt>{tr('声望 / 伙伴','Reputation / team')}</dt><dd>{s.reputation} / {p.recruited.length}</dd></div>
     <div><dt>{tr('家具 / 已摆放','Furniture / placed')}</dt><dd>{v.office.items.length} / {v.office.items.filter(i=>i.slot!==null).length}</dd></div>
     <div><dt>{tr('算力等级 / 剩余额度','Compute tier / quota')}</dt><dd>{p.hardware.compute} / {v.quota} T</dd></div>
     <div><dt>{tr('完成项目 / 聊天记录','Projects / chat entries')}</dt><dd>{v.completedProjectIds.length} / {Object.keys(v.chatLog).length}</dd></div>
     <div><dt>{tr('已核实的旧胜标','Verified legacy win')}</dt><dd>{v.legacyWin?tr('有','Yes'):tr('未证实','Unconfirmed')}</dd></div>
     <div><dt>{tr('原债务期限','Original debt due')}</dt><dd>{s.debtPaid?tr('已结清','Paid'):formatCalendarSlot(v.debtDue,english)}</dd></div>
    </dl>
    {v.fullState?<p>{tr('整局承接。保留原现金、贷款、电费、预付、排班、训练与进行中的合同和城市样机。','Full transfer keeps cash, debts, power charges, advances, duties, training, live contracts and city demos.')}</p>:<p>{tr('保留以上进度。重新生成委托、市场与随机序列。未完成项目、排班、训练、外派、预约、待选事件、谈判及历史记录不延续，伙伴精力重置。','The above progress carries over. Jobs, market, random streams and energy reset. Unfinished projects, schedules, training, trips, reservations, pending events, negotiations and history do not carry over.')}</p>}
    {empty.length?<fieldset disabled={game.busy}>
      <legend>{tr('仅写入一个空手动槽','Choose an empty manual slot')}</legend>
      {empty.map(id=><button key={id} data-target={id} aria-pressed={selected===id} onClick={()=>select(id)}>{tr('手动档 ','Manual ')+id.slice(-1)}</button>)}
      <button class="primary" data-confirm-migration disabled={!selected||!empty.includes(selected)} onClick={()=>selected&&void game.confirmMigration(selected)}>{tr('确认写入新槽','Confirm transfer')}</button>
    </fieldset>:<p>{tr('没有空手动槽。可导出转换文件或返回。','No empty slot. Export the converted file or go back.')}</p>}
    <button onClick={()=>exportText(state.preview.converted,'out-of-tokens-converted.json')}>{tr('导出转换文件','Export converted file')}</button>
   </>}
   {'source' in state&&state.source&&<button onClick={()=>exportText(state.source!,'out-of-tokens-original.json')}>{tr('导出原档 JSON','Export original JSON')}</button>}
   {state.phase==='failed'&&<button class="primary" onClick={game.retryMigration}>{tr('重新验证','Retry verification')}</button>}
   <button data-cancel-migration disabled={game.busy} onClick={game.cancelMigration}>{state.phase==='checking'?tr('取消验证','Cancel verification'):tr('返回存档列表','Back to saves')}</button>
  </div>
 </Dialog>;
}

export function ProtectOriginal({protection:q,english}:{protection:Protection;english:boolean}){
 const tr=(a:string,b:string)=>english?b:a;
 const [again,setAgain]=useState(false),[submitting,setSubmitting]=useState(false),first=useRef<HTMLButtonElement>(null),last=useRef<HTMLButtonElement>(null);
 useEffect(()=>{setAgain(false);setSubmitting(false);first.current?.focus();},[q]);
 useEffect(()=>{if(again)last.current?.focus();},[again]);
 const fresh=q.kind==='new';
 let sourceEngine='';
 try{const parsed=JSON.parse(q.source.text);if(typeof parsed?.engineVersion==='string')sourceEngine=parsed.engineVersion;}catch{/* Non-JSON source keeps generic export label. */}
 const is016=sourceEngine.startsWith('0.16');
 const exportName=is016?'out-of-tokens-0.16-original.json':sourceEngine?`out-of-tokens-${sourceEngine}-original.json`:'out-of-tokens-original.json';
 const exportLabel=is016?tr('导出 0.16 原档 JSON','Export original 0.16 JSON'):sourceEngine?tr(`导出 ${sourceEngine} 原档 JSON`,`Export original ${sourceEngine} JSON`):tr('导出原档 JSON','Export original JSON');
 return <Dialog system className="legacy-protection" title={tr('先保留原自动档','Protect your original save')} english={english} close={q.cancel}>
  <div class="migration-flow">
   <p>{tr('原档仍在自动档或五份轮换备份中。继续后可能被覆盖，请先下载原文。','The original is in autosave or a rotating backup. Continuing can overwrite it. Download the original first.')}</p>
   <button ref={first} class="primary" data-export-original onClick={()=>exportText(q.source.text,exportName)}>{exportLabel}</button>
   {!again?<button class="metro-danger-btn" data-protect-next onClick={()=>setAgain(true)}>{fresh?tr('放弃旧自动档并新开','Give up old autosave and start over'):tr('我已导出或放弃原自动档，继续载入','I exported or waive the original. Continue loading')}</button>:
    <div role="alert"><p>{tr('再次确认。当前未保存的进度也将丢失。','Confirm once more. Unsaved progress will also be lost.')}</p>
     <button ref={last} class="metro-danger-btn" data-protect-confirm disabled={submitting} onClick={()=>{if(submitting)return;setSubmitting(true);void q.confirm().finally(()=>setSubmitting(false));}}>{fresh?tr('确认新开','Confirm new game'):tr('确认载入新槽','Confirm load')}</button></div>}
   <button data-protect-cancel disabled={submitting} onClick={q.cancel}>{tr('取消','Cancel')}</button>
  </div>
 </Dialog>;
}
