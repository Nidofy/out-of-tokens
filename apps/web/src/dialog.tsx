import {useLayoutEffect,useRef,useState} from 'preact/hooks';
import type {ComponentChildren} from 'preact';
import {manualSlots,saveSlots} from 'oot-platform';
import type {SaveSlot,StoredSave,WritableSlot} from 'oot-platform';
import {backupPolicyCopy} from './experience-ui-copy.js';

export interface NonDismissibleDialogLike {
 open:boolean;
 isConnected:boolean;
 showModal:()=>void;
 focus:(options?:FocusOptions)=>void;
 querySelector:<E extends HTMLElement=HTMLElement>(selectors:string)=>E|null;
}

export interface FocusableElementLike {
 isConnected:boolean;
 focus:(options?:FocusOptions)=>void;
 closest:(selector:string)=>unknown;
 getClientRects?:()=>ArrayLike<unknown>;
}

export interface OpenDialogLike extends FocusableElementLike {
 contains:(node:Node|null)=>boolean;
 querySelector:<E extends FocusableElementLike=FocusableElementLike>(selector:string)=>E|null;
}

export function restoreDialogFocus(
 previous:FocusableElementLike|null,
 activeElement:Node|null,
 openDialogs:readonly OpenDialogLike[]
):FocusableElementLike|null{
 // A replacement modal already holds focus; restoring an old trigger would steal it.
 if(openDialogs.some(el=>el.contains(activeElement)))return null;
 if(previous?.isConnected&&!previous.closest('[inert],[hidden],dialog:not([open])')){
  previous.focus({preventScroll:true});
  return previous;
 }
 const top=openDialogs.at(-1);
 if(!top)return null;
 const heading=top.querySelector('.dialog-head h2,[data-heading]');
 const target=heading&&(heading.getClientRects?.().length??1)>0?heading:top;
 target.focus({preventScroll:true});
 return target;
}

/** Re-opens mandatory modal dialogs when Chromium CloseWatcher forces native Escape dismissal without prior user activation. */
export function guardNonDismissibleDialog(dialog:NonDismissibleDialogLike|null,mounted:boolean,dismissible:boolean):boolean{
 if(!mounted||dismissible||!dialog?.isConnected||dialog.open)return false;
 dialog.showModal();
 const focusTarget=dialog.querySelector<HTMLElement>('.ui2-secondary-retry:not(:disabled),button:not(:disabled),[tabindex]:not([tabindex="-1"])')??dialog;
 focusTarget.focus({preventScroll:true});
 return true;
}

export function Dialog({english,title,close,children,dismissible=true,className='',layout,system=false,notice,returnFocus}:{english:boolean;title:string;close:()=>void;children:ComponentChildren;dismissible?:boolean;className?:string;layout?:'tri'|'single';system?:boolean;notice?:ComponentChildren;returnFocus?:()=>HTMLElement|null}){
 const ref=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
 const mountedRef=useRef(false);
 const dismissibleRef=useRef(dismissible);
 dismissibleRef.current=dismissible;
 const restoreMandatoryOpen=()=>{guardNonDismissibleDialog(ref.current,mountedRef.current,dismissibleRef.current);};
 useLayoutEffect(()=>{
  const previous=returnFocus?.()??document.activeElement as HTMLElement|null,dialog=ref.current!;
  mountedRef.current=true;
  if(!dialog.open)dialog.showModal();
  // A visible title is a neutral starting point even in a confirmation.
  // Some full-screen panels render their own title and hide the dialog head.
  const start=heading.current;
  (start?.getClientRects().length?start:dialog).focus({preventScroll:true});
  return()=>{mountedRef.current=false;if(dialog.open)dialog.close();queueMicrotask(()=>{
   restoreDialogFocus(
    previous,
    document.activeElement,
    Array.from(document.querySelectorAll<HTMLElement>('dialog[open],[role="dialog"][aria-modal="true"]'))
   );
  });};
 },[]);
 return <dialog data-layout={layout} class={`${className}${system?' system-dialog':''}`} ref={ref} tabIndex={-1} aria-label={title} onKeyDown={e=>{
  if(e.key==='Tab'&&!e.defaultPrevented&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   // A modal makes the surrounding page inert, but native Tab can still
   // leave the document. Keep the same loop while a panel loads or fails.
   const box=e.currentTarget;
   const nodes=Array.from(box.querySelectorAll<HTMLElement>('button,select,input,textarea,summary,a[href],[tabindex],[contenteditable="true"]'))
    .filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&el.getClientRects().length&&
     !el.closest('[hidden],[inert]')&&getComputedStyle(el).visibility==='visible');
   const first=nodes[0],last=nodes.at(-1);
   if(!first||!last||e.target===box||e.target===heading.current||(e.shiftKey?e.target===first:e.target===last)){
    e.preventDefault();
    ((e.shiftKey?last:first)??box).focus();
   }
  }
  if(e.key==='Escape'&&dismissible&&/^(metro-|legacy-|saves-dialog|ui2-messenger-dialog|messenger-fallback-dialog)/.test(className)){
   e.preventDefault();e.stopPropagation();close();return
  }
  if(!dismissible&&e.key==='Escape'){e.preventDefault();e.stopPropagation();}}} onCancel={e=>{e.preventDefault();if(dismissible)close();else queueMicrotask(restoreMandatoryOpen);}} onClose={restoreMandatoryOpen}><div class="dialog-head"><h2 tabIndex={-1} ref={heading}>{title}</h2>{dismissible&&<button aria-label={english?'Close':'关闭'} onClick={close}>×</button>}</div>{system?<>{notice&&<div class="system-notice">{notice}</div>}<div class="system-body">{children}</div></>:children}</dialog>;
}

/** Stable slot IDs own records; partial or reordered storage responses never relabel a save. */
export function saveSlotRows(records:readonly (StoredSave|null)[],busy:boolean,held=false){
 return saveSlots.map(id=>{const record=records.find(r=>r?.id===id)??null,manual=manualSlots.includes(id as typeof manualSlots[number]);return {id,record,manual,canSave:manual&&!busy,canLoad:!!record&&!busy&&(!held||manual)};});
}
export function SaveSlots({records,busy,english,hosted=false,save,load,held=false,verify,download}:{records:readonly (StoredSave|null)[];busy:boolean;english:boolean;hosted?:boolean;save:(id:WritableSlot,confirmed?:boolean)=>void;load:(id:SaveSlot)=>void;held?:boolean;verify?:((id:SaveSlot)=>void)|undefined;download?:(id:SaveSlot)=>void}){
 const [replace,setReplace]=useState<StoredSave|null>(null);
 const tr=(zh:string,en:string)=>english?en:zh,rows=saveSlotRows(records,busy,held),backupCopy=backupPolicyCopy(english,hosted);
 const heldRotateHint=tr('旧版自动/备份档请先点击“验证旧档”迁移至空手动槽后再载入。','Legacy rotating saves are protected; use Verify legacy to transfer to an empty manual slot before loading.');
 const renderRows=(kind:'manual'|'auto'|'backup')=>rows.filter(r=>kind==='manual'?r.manual:kind==='auto'?r.id==='auto':r.id.startsWith('backup-')).map(row=>{
  const number=row.id.split('-')[1],label=row.manual?tr(`手动档 ${number}`,`Manual slot ${number}`):row.id==='auto'?tr('自动档','Autosave'):hosted?tr(`宿主备份 ${number}`,`Host backup ${number}`):tr(`边界备份 ${number}`,`Boundary backup ${number}`);
  return <li class="save-row" key={row.id} data-slot={row.id}><div class="save-meta"><b>{label}</b>{row.record?<time dateTime={new Date(row.record.savedAt).toISOString()}>{new Date(row.record.savedAt).toLocaleString(english?'en':'zh-CN')}</time>:<span class="save-empty">{tr('空','Empty')}</span>}</div><div class="save-actions">{row.manual&&<button disabled={!row.canSave} aria-label={`${tr('保存','Save')} · ${label}`} onClick={()=>held&&row.record?setReplace(row.record):save(row.id as WritableSlot)}>{tr('保存','Save')}</button>}<button disabled={!row.canLoad} title={held&&!row.manual&&row.record?heldRotateHint:undefined} aria-label={`${tr('载入','Load')} · ${label}`} onClick={()=>load(row.id)}>{tr('载入','Load')}</button>
    {row.record&&download&&!hosted&&<button data-export-slot disabled={busy} onClick={()=>download(row.id)}>{tr('导出原文','Export original')}</button>}
    {row.record&&verify&&<button data-verify-slot disabled={busy} onClick={()=>verify(row.id)}>{tr('验证旧档','Verify legacy')}</button>}
    {row.record&&row.record===replace&&<div role="alert">{tr('覆盖原手动档？','Replace this manual save?')}
      <button disabled={busy} onClick={()=>{setReplace(null);save(row.id as WritableSlot,true)}}>{tr('确认覆盖','Confirm overwrite')}</button>
      <button onClick={()=>setReplace(null)}>{tr('取消','Cancel')}</button></div>}
   </div></li>;
 });
 return <div class="save-groups"><section aria-label={tr('手动存档','Manual saves')}><h3>{tr('手动存档','Manual saves')}</h3><ul>{renderRows('manual')}</ul></section><section aria-label={tr('自动存档','Automatic save')}><h3>{tr('自动存档','Automatic save')}</h3><p class="system-caption">{held?heldRotateHint:tr('由游戏自动保存；有记录后可载入。','Saved by the game. Load is available when a record exists.')}</p><ul>{renderRows('auto')}</ul></section><details class="save-backups"><summary>{backupCopy.summaryTitle}</summary><p class="system-caption">{held?heldRotateHint:backupCopy.summaryHint}</p><ul>{renderRows('backup')}</ul></details></div>;
}
