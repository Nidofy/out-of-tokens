import {createSecondaryLoader} from './secondary-loader.js';
import {identifyLegacy} from 'oot-persistence/browser';
import {protectedSource,sameRecord,readLegacyFile,readSaveFile,exportText,shouldReleaseHeldAuto} from './legacy-transfer.js';
import type {Manual,MigrationState,Protection,Preview} from './legacy-transfer.js';
import {visualReviewEnabled} from './visual-review.js';
import {LabSaves,labSession} from './office-lab.js';
import {presentationEvent,commandFeedbackTarget,nextFeedback,clearLocalFeedback} from './presentation-events.js';
import type {UiFeedback,FeedbackTarget,PresentationEvent} from './presentation-events.js';
import type {SwitchConfirmRequest,UiSaveStatus} from './save-status-ui.js';
import {createSaveEncoder} from './save-encoder-host.js';
import type {ManagedSaveEncoder} from './save-encoder-host.js';
import {acceptSuggestionResult,createSuggestionClient} from './experience-worker-host.js';
import type {ManagedSuggestionClient,SuggestionTimingSample} from './experience-worker-host.js';
import {useEffect,useRef,useState} from 'preact/hooks';
import {
 BrowserSaves,
 CheckpointCoordinator,
 GameSession,
 HostLineageMap,
 HostSaves,
 manualSlots,
 matchesRevision,
 switchImportedSession
} from 'oot-platform';
import type {Draft,LineageMapStorage,SaveSlot,SaveStatus,SaveStorage,StoredSave,SuggestResult,WritableSlot} from 'oot-platform';
import type {Command} from 'oot-core';
import {content,campaignContent} from './content.js';

class StorageFeedbackError extends Error {
 constructor(error:unknown){super(error instanceof Error?error.message:String(error));}
}

const readAfterSwitch=(storage:SaveStorage)=>storage instanceof HostSaves?storage.readAfterSwitch():storage.read('auto');

export interface ManualSlotLoadParams {
 id:SaveSlot;
 confirmed:boolean;
 expected?:StoredSave;
 keepHeld?:boolean;
 protectedAutoRev?:number;
 storageUnavailable:boolean;
 session:GameSession;
 coordinator:CheckpointCoordinator;
 storage:SaveStorage;
 readSlotLineage:(slot:SaveSlot)=>string|null;
 writeSlotLineage:(slot:SaveSlot,lineageId:string)=>void;
 bindCoordinator:(expectedAutoRev:number)=>CheckpointCoordinator;
}

export interface ManualSlotLoadResult {
 nextCoordinator:CheckpointCoordinator;
 autoRev:number;
 selectedRevision:number;
 available:boolean;
 lineageReset:boolean;
 status:UiSaveStatus;
}

/**
 * Executes an explicit manual slot load safely:
 * - Reads post-drain 'auto' CAS revision after switchImportedSession commits (preventing auto drain races).
 * - A held unrelated original keeps the new coordinator paused. Otherwise enqueue the load boundary.
 * - On post-commit 'auto' read failure, binds a safe non-writing coordinator and flags storageUnavailable/imported-unsaved.
 */
export async function executeManualSlotLoad({
 id,
 confirmed,
 expected,protectedAutoRev,keepHeld,
 storageUnavailable,
 session,
 coordinator,
 storage,
 readSlotLineage,
 writeSlotLineage,
 bindCoordinator
}:ManualSlotLoadParams):Promise<ManualSlotLoadResult&{migrated:boolean}>{
 if(storageUnavailable&&!confirmed)throw Error('SWITCH_REQUIRES_CONFIRMATION');
 const row=await storage.read(id);
 if(!row)throw Error('NO_SAVE');
 if(expected&&!sameRecord(row,expected))throw Error('SAVE_CONFLICT');
 const nextLineage=row.meta?.lineageId??readSlotLineage(id)??undefined;
 const switched=await switchImportedSession(session,coordinator,row.text,{
  ...(nextLineage?{lineageId:nextLineage}:{}),
  ...(confirmed?{confirmed:true as const}:{}),
 });
 let autoRev=0,available=true;
 try{autoRev=(await readAfterSwitch(storage))?.revision??0;}catch{available=false;}
 const snap=session.workerSnapshot();
 // Do not adopt an unrelated writer's revision during a protected switch.
 if(protectedAutoRev!==undefined)autoRev=protectedAutoRev;
 const nextCoord=bindCoordinator(autoRev);
 if(!available){
  return {
   nextCoordinator:nextCoord,
   autoRev:0,
   selectedRevision:row.revision,
   available:false,
   lineageReset:!!row.lineageReset,
   migrated:!!switched.migrated,
   status:{
    kind:'imported-unsaved',
    revision:snap.revision,
    lineageId:snap.lineageId,
    code:'IMPORTED_NO_STORAGE',
    exportable:true,
    storageUnavailable:true
   }
  };
 }
 if(keepHeld){
  nextCoord.pause();
  return {nextCoordinator:nextCoord,autoRev,selectedRevision:row.revision,available:true,
   lineageReset:!!row.lineageReset,migrated:false,status:{kind:'error',code:'INCOMPATIBLE_SAVE',
   revision:snap.revision,lineageId:snap.lineageId,exportable:true,storageUnavailable:false}};
 }
 writeSlotLineage(id,session.lineageId);
 writeSlotLineage('auto',session.lineageId);
 nextCoord.enqueue('load');
 return {
  nextCoordinator:nextCoord,
  autoRev,
  selectedRevision:row.revision,
  available:true,
  lineageReset:!!row.lineageReset,
  migrated:!!switched.migrated,
  status:{
   kind:'dirty',
   revision:snap.revision,
   lineageId:snap.lineageId
  }
 };
}

export function shouldConfirmBeforeSwitch(status:Pick<UiSaveStatus,'kind'|'storageUnavailable'>):boolean{
 return status.kind==='paused'||status.kind==='error'||status.kind==='imported-unsaved'||!!status.storageUnavailable;
}

export function switchReasonFromSaveStatus(status:Pick<UiSaveStatus,'kind'|'storageUnavailable'>):'paused'|'error'|'storage-unavailable'{
 if(status.kind==='imported-unsaved'||status.storageUnavailable)return 'storage-unavailable';
 if(status.kind==='error')return 'error';
 return 'paused';
}

type PendingSwitchAction=SwitchConfirmRequest&{execute:()=>Promise<boolean>};

const SLOT_LINEAGE_PREFIX='oot-ui:__slot_lineage__:';

function safeHostLineageStorage():LineageMapStorage|undefined{
 try{
  if(typeof window==='undefined'||!window.localStorage)return undefined;
  return window.localStorage;
 }catch{return undefined;}
}

function readSlotLineage(slot:SaveSlot,isolated:boolean):string|null{
 if(isolated)return null;
 try{
  const value=localStorage.getItem(SLOT_LINEAGE_PREFIX+slot);
  return value&&value.trim()?value:null;
 }catch{return null;}
}

function writeSlotLineage(slot:SaveSlot,id:string,isolated:boolean):void{
 if(isolated||!id)return;
 try{localStorage.setItem(SLOT_LINEAGE_PREFIX+slot,id);}catch{/* Storage denied never blocks play. */}
}

function createFaultyDevFactory(fault:string|null):IDBFactory{
 if(import.meta.env.DEV&&fault==='storage'){
  return {open(){throw Error('STORAGE_UNAVAILABLE');}} as unknown as IDBFactory;
 }
 return globalThis.indexedDB;
}

const verifierLoader=createSecondaryLoader(()=>import('./legacy-export-host.js'),import.meta.url);

export function classifyColdStartError(e:unknown){
 const code=e instanceof Error?e.message:'STORAGE_UNAVAILABLE';
 return code==='INCOMPATIBLE_SAVE'
  ?{kind:'incompatible-save' as const,code,held:true,storageUnavailable:false,migratable:true}
  :{kind:'storage-unavailable' as const,code,held:false,storageUnavailable:true,migratable:false};
}

export function useGame(){
 const lab=visualReviewEnabled?new URLSearchParams(location.search).get('office-lab'):null;
 const hosted=!lab&&location.pathname.startsWith('/out-of-tokens/web/')&&new URLSearchParams(location.search).get('dsh')==='1';
 const activeContent=hosted||lab?content:campaignContent();
 const [session]=useState(()=>lab?labSession(content,lab):new GameSession(activeContent));
 const [storage]=useState<SaveStorage>(()=>{
  if(lab)return new LabSaves();
  if(hosted){
   const key=`oot-ui:__host_lineage__:${location.pathname}`;
   return new HostSaves(undefined,undefined,new HostLineageMap(safeHostLineageStorage(),key));
  }
  const fault=new URLSearchParams(location.search).get('test-fault');
  // Use the existing DB so 0.16 autosaves and every backup remain discoverable.
  return new BrowserSaves('out-of-tokens-'+content.version,createFaultyDevFactory(fault));
 });
 // Panel-only renders must not rebuild the entire campaign projection.
 const [view,setView]=useState(()=>session.view);
 const [busy,setBusy]=useState(true);
 const [records,setRecords]=useState<(StoredSave|null)[]>([]);
 const held=useRef(false);
 const [protection,setProtection]=useState<Protection|null>(null);
 const [migration,setMigration]=useState<MigrationState|null>(null);
 const migrationId=useRef(0),abortMigration=useRef<AbortController|null>(null);
 const migrationPreview=useRef<Preview|null>(null),migrationInput=useRef<SaveSlot|File|null>(null);
 const invalidateMigration=()=>{
  migrationId.current++;
  abortMigration.current?.abort();
  abortMigration.current=null;
  migrationPreview.current?.dispose();
  migrationPreview.current=null;
 };
 const cancelMigration=()=>{invalidateMigration();migrationInput.current=null;setMigration(null)};
 const [feedback,setFeedback]=useState<UiFeedback|null>(null),feedbackId=useRef(0);
 const [lineageId,setLineageId]=useState<string>(()=>session.lineageId);

 const [saveStatus,setSaveStatus]=useState<UiSaveStatus>(()=>{
  const snap=session.workerSnapshot();
  return {kind:'idle',revision:snap.revision,lineageId:snap.lineageId};
 });
 const [pendingSwitch,setPendingSwitch]=useState<PendingSwitchAction|null>(null);
 const [exportedInSwitchModal,setExportedInSwitchModal]=useState(false);

 const coordinatorRef=useRef<CheckpointCoordinator|null>(null);
 const encoderRef=useRef<ManagedSaveEncoder|null>(null);
 const suggestionClientRef=useRef<ManagedSuggestionClient|null>(null);
 const lastKnownAutoRevRef=useRef(0);
 const importedUnsavedRef=useRef(false);
 const unsubRef=useRef<(() => void)|null>(null);
 const mountedRef=useRef(true);
 const lastExternalReportRevRef=useRef<number|null>(null);

 const active=useRef<Promise<unknown>>(Promise.resolve());
 const gate=useRef(true),loadGate=useRef(false),revisions=useRef<Partial<Record<WritableSlot,number>>>({}),paused=useRef(false),storageUnavailableRef=useRef(false);
 const lastErrorRef=useRef<string|null>(null);

 const dismissFeedback=()=>setFeedback(null);
 // Read the latest state even when visit's async close callback predates its DONE report.
 const dismissLocalFeedback=(target:{surface:'job'|'actor';id:string})=>setFeedback(current=>clearLocalFeedback(current,target));
 const report=(code:string,target:FeedbackTarget={surface:'global'},error=false,receipt:PresentationEvent|null=null)=>{
  lastErrorRef.current=error?code:null;
  const next={id:++feedbackId.current,code,target,error,receipt};
  setFeedback(previous=>nextFeedback(previous,next,paused.current));
 };
 // Latest action wins; successful receipts expire, errors require dismissal or another operation.
 useEffect(()=>{if(!feedback||feedback.error)return;const expire=()=>{if(document.activeElement?.closest('.feedback-notice'))timer=setTimeout(expire,1000);else dismissFeedback();};let timer=setTimeout(expire,6000);return()=>clearTimeout(timer);},[feedback?.id]);

 const syncSlotRevisions=(rows:(StoredSave|null)[])=>{
  for(const r of rows){
   if(r&&(r.id==='auto'||manualSlots.includes(r.id as typeof manualSlots[number]))){
    revisions.current[r.id as WritableSlot]=r.revision;
    if(r.id==='auto')lastKnownAutoRevRef.current=r.revision;
   }
  }
 };

 const mapCoordinatorStatus=(raw:SaveStatus):UiSaveStatus=>{
  const live=session.workerSnapshot();
  if(raw.kind==='paused'){
   return {...raw,revision:live.revision,lineageId:live.lineageId};
  }
  if(raw.kind==='error'){
   const unavail=storageUnavailableRef.current||raw.code==='STORAGE_UNAVAILABLE'||raw.code==='STORAGE_BLOCKED';
   if(importedUnsavedRef.current&&unavail){
    return {
     kind:'imported-unsaved',
     revision:live.revision,
     lineageId:live.lineageId,
     code:'IMPORTED_NO_STORAGE',
     exportable:true,
     storageUnavailable:true
    };
   }
   return {...raw,revision:live.revision,lineageId:live.lineageId,storageUnavailable:unavail};
  }
  if(raw.kind==='saved'){
   // Monotonic revision check: older queued writes finishing after a newer command cannot mark live state saved.
   if(!matchesRevision(raw,live)){
    return importedUnsavedRef.current
     ?{kind:'imported-unsaved',revision:live.revision,lineageId:live.lineageId,code:'IMPORTED_UNSAVED',exportable:true,storageUnavailable:storageUnavailableRef.current}
     :{kind:'dirty',revision:live.revision,lineageId:live.lineageId};
   }
   return raw;
  }
  if(importedUnsavedRef.current){
   return {
    kind:'imported-unsaved',
    revision:live.revision,
    lineageId:live.lineageId,
    code:storageUnavailableRef.current?'IMPORTED_NO_STORAGE':'IMPORTED_UNSAVED',
    exportable:true,
    storageUnavailable:storageUnavailableRef.current
   };
  }
  if(!matchesRevision(raw,live)&&raw.kind==='idle'){
   return {kind:'dirty',revision:live.revision,lineageId:live.lineageId};
  }
  return {...raw,revision:live.revision,lineageId:live.lineageId};
 };

 const bindCoordinator=(source:number|{loadedAuto:StoredSave}):CheckpointCoordinator=>{
  const expectedAutoRev=typeof source==='number'?source:source.loadedAuto.revision;
  unsubRef.current?.();
  unsubRef.current=null;
  coordinatorRef.current?.dispose();
  if(!encoderRef.current)encoderRef.current=createSaveEncoder();
  lastKnownAutoRevRef.current=expectedAutoRev;
  revisions.current.auto=expectedAutoRev;
  const coord=new CheckpointCoordinator(()=>session.checkpointSnapshot(),storage,source,encoderRef.current);
  coordinatorRef.current=coord;
  let hydrating=typeof source!=='number';
  unsubRef.current=coord.subscribe(status=>{
   if(held.current||!mountedRef.current||coord!==coordinatorRef.current||status.lineageId!==session.lineageId)return;
   if(status.kind==='paused'){
    paused.current=true;
    setSaveStatus(mapCoordinatorStatus(status));
    if(status.cause==='external-change'&&lastExternalReportRevRef.current!==status.revision){
     lastExternalReportRevRef.current=status.revision;
     report('EXTERNAL_CHANGE',{surface:'global'},true);
    }
    return;
   }
   if(status.kind==='error'){
    const unavail=status.code==='STORAGE_UNAVAILABLE'||status.code==='STORAGE_BLOCKED';
    if(unavail)storageUnavailableRef.current=true;
    setSaveStatus(mapCoordinatorStatus(status));
    return;
   }
   if(status.kind==='saved'){
    if(hydrating){setSaveStatus(mapCoordinatorStatus(status));return;}
    const live=session.workerSnapshot();
    if(matchesRevision(status,live)){
     paused.current=false;
     storageUnavailableRef.current=false;
     importedUnsavedRef.current=false;
     writeSlotLineage('auto',live.lineageId,!!lab);
     void storage.list().then(rows=>{
      if(!mountedRef.current)return;
      syncSlotRevisions(rows);
      lastKnownAutoRevRef.current=revisions.current.auto??lastKnownAutoRevRef.current;
      setRecords(rows);
     }).catch(()=>{/* Listing refresh after save is non-fatal. */});
    }
    setSaveStatus(mapCoordinatorStatus(status));
    return;
   }
   setSaveStatus(mapCoordinatorStatus(status));
  });
  hydrating=false;
  return coord;
 };

 // Explicit isolated lab fault injection exercises the real notification path, never player storage.
 useEffect(()=>{
  if(!lab||!visualReviewEnabled||new URLSearchParams(location.search).get('test-fault')!=='storage-events')return;
  const inject=(e:KeyboardEvent)=>{
   if(e.ctrlKey&&e.shiftKey&&e.key==='F9'){e.preventDefault();storage.onExternalChange?.();}
   if(e.ctrlKey&&e.shiftKey&&e.key==='F10'){
    e.preventDefault();
    const coord=coordinatorRef.current;
    if(!coord)return;
    const origWrite=storage.write.bind(storage);
    storage.write=async()=>{
     storage.write=origWrite;
     throw Error('STORAGE_WRITE_FAILED');
    };
    try{coord.enqueue('command');}catch{/* Keep handler clean if already disposed. */}
   }
  };
  window.addEventListener('keydown',inject);
  return()=>window.removeEventListener('keydown',inject);
 },[lab,storage]);

 const run=(work:()=>Promise<void>,target:FeedbackTarget={surface:'global'})=>{
  if(gate.current)return Promise.resolve(false);
  gate.current=true;lastErrorRef.current=null;setBusy(true);
  const task=(async()=>{
   try{await work();return true;}
   catch(e){report(e instanceof SyntaxError?'BAD_JSON':e instanceof Error?e.message:String(e),e instanceof StorageFeedbackError?{surface:'global'}:target,true);return false;}
   finally{gate.current=false;setBusy(false);}
  })();
  active.current=task;return task;
 };

 const list=async()=>{
  const rows=await storage.list();
  syncSlotRevisions(rows);
  setRecords(rows);
 };

 useEffect(()=>{
  mountedRef.current=true;
  let live=true;
  encoderRef.current=createSaveEncoder();
  suggestionClientRef.current=createSuggestionClient();
  active.current=(async()=>{
   try{
    const rows=await storage.list();
    if(!live)return;
    syncSlotRevisions(rows);
    setRecords(rows);
    const auto=rows.find(r=>r?.id==='auto');
    if(auto){
     const hydratedLineage=auto.meta?.lineageId??readSlotLineage('auto',!!lab)??undefined;
     await session.importSave(auto.text,hydratedLineage);
     if(!live)return;
     writeSlotLineage('auto',session.lineageId,!!lab);
     setLineageId(session.lineageId);
     setView(session.view);
     bindCoordinator({loadedAuto:auto});
     if(auto.lineageReset)report('LINEAGE_RESET',{surface:'global'},false);
    }else{
     writeSlotLineage('auto',session.lineageId,!!lab);
     setLineageId(session.lineageId);
     bindCoordinator(0);
    }
   }catch(e){
    paused.current=true;
    const {code,held:protect,storageUnavailable}=classifyColdStartError(e);
    if(live){
     held.current=protect;
     storageUnavailableRef.current=storageUnavailable;
     bindCoordinator(lastKnownAutoRevRef.current).pause();
     const snap=session.workerSnapshot();
     setSaveStatus({kind:'error',revision:snap.revision,lineageId:snap.lineageId,code,exportable:true,storageUnavailable});
     report(code,{surface:'global'},true);
    }
   }finally{
    if(live){gate.current=false;setBusy(false);}
   }
  })();
  return()=>{
   live=false;
   mountedRef.current=false;
   invalidateMigration();
   unsubRef.current?.();
   unsubRef.current=null;
   coordinatorRef.current?.dispose();
   coordinatorRef.current=null;
   encoderRef.current?.dispose();
   encoderRef.current=null;
   suggestionClientRef.current?.dispose();
   suggestionClientRef.current=null;
   void storage.close().catch(()=>{});
  };
 },[session,storage]);

 useEffect(()=>{
  const onVis=()=>{
   if(document.visibilityState==='hidden'&&!storageUnavailableRef.current&&!held.current){
    void coordinatorRef.current?.drain().catch(()=>{/* Best-effort drain on backgrounding; never mark saved synthetically. */});
   }
  };
  document.addEventListener('visibilitychange',onVis);
  return()=>document.removeEventListener('visibilitychange',onVis);
 },[]);

 useEffect(()=>{
  if(!hosted)return;
  const receive=(e:MessageEvent)=>{
   if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='oot:checkpoint'||!Number.isSafeInteger(e.data.id))return;
   const id=e.data.id as number;
   void(async()=>{
    await active.current;
    const coord=coordinatorRef.current;
    if(!coord||storageUnavailableRef.current){
     parent.postMessage({type:'oot:checkpoint-result',id,ok:false},location.origin);
     return;
    }
    try{
     const status=await coord.checkpointHost();
     const ok=status.kind==='saved'||status.kind==='idle';
     parent.postMessage({type:'oot:checkpoint-result',id,ok},location.origin);
    }catch{
     parent.postMessage({type:'oot:checkpoint-result',id,ok:false},location.origin);
    }
   })();
  };
  window.addEventListener('message',receive);
  parent.postMessage({type:'oot:ready'},location.origin);
  return()=>window.removeEventListener('message',receive);
 },[hosted]);

 const performRestart=(confirmed=false,cmd:Extract<Command,{type:'career'|'restart'}>={type:'restart'})=>run(async()=>{
  if(held.current)throw Error('INCOMPATIBLE_SAVE');
  cancelMigration();
  const coord=coordinatorRef.current;
  if(!coord)throw Error('COORDINATOR_MISSING');
  const unlock=session.lockCommands();
  try{
   if(coord.canSwitchWithoutConfirm&&!storageUnavailableRef.current){
    const st=await coord.drain();
    if(st.kind!=='saved'&&st.kind!=='idle')throw Error('SWITCH_REQUIRES_CONFIRMATION');
   }else{
    if(!confirmed)throw Error('SWITCH_REQUIRES_CONFIRMATION');
    if(!coord.canSwitchWithoutConfirm)await coord.abandonPending(true);
   }
  }finally{unlock();}

  const r=session.send(cmd);
  if(r.error)throw Error(r.error);

  let autoRev=0;
  if(!storageUnavailableRef.current){
   try{autoRev=(await readAfterSwitch(storage))?.revision??0;}
   catch{storageUnavailableRef.current=true;}
  }
  paused.current=false;
  importedUnsavedRef.current=false;
  bindCoordinator(autoRev);
  writeSlotLineage('auto',session.lineageId,!!lab);
  setLineageId(session.lineageId);
  setView(session.view);
  report('Restarted',{surface:'global'});
  if(!storageUnavailableRef.current){
   coordinatorRef.current!.enqueue('restart');
  }else{
   const snap=session.workerSnapshot();
   setSaveStatus({kind:'error',revision:snap.revision,lineageId:snap.lineageId,code:'STORAGE_UNAVAILABLE',exportable:true,storageUnavailable:true});
  }
 });

 const send=(cmd:Command,target:FeedbackTarget=commandFeedbackTarget(cmd))=>{
  if(cmd.type==='restart'||cmd.type==='career')return performRestart(false,cmd);
  return run(async()=>{
   const cashBefore=session.view.cash;
   const r=session.send(cmd);
   if(r.error)throw Error(r.error);
   const nextView=session.view;
   setView(nextView);
   report(cmd.type==='arena'?(cmd.action==='enter'?'ARENA_JOINED':'ARENA_FINISHED'):cmd.type==='deliver'?'DELIVERED:'+(nextView.cash-cashBefore).toFixed(2):cmd.type==='accept'?'ACCEPTED':cmd.type==='assign'?'ASSIGNED':cmd.type==='scope'?'ScopeAgreed':r.events.filter(e=>e.type!=='CommandApplied').at(-1)?.type??r.events.at(-1)?.type??'DONE',target,false,presentationEvent(cmd,feedbackId.current+1,nextView.cash-cashBefore));
   if(held.current)return;
   const snap=session.workerSnapshot();
   if(storageUnavailableRef.current){
    setSaveStatus(importedUnsavedRef.current
     ?{kind:'imported-unsaved',revision:snap.revision,lineageId:snap.lineageId,code:'IMPORTED_NO_STORAGE',exportable:true,storageUnavailable:true}
     :{kind:'error',revision:snap.revision,lineageId:snap.lineageId,code:'STORAGE_UNAVAILABLE',exportable:true,storageUnavailable:true});
    return;
   }
   const coord=coordinatorRef.current;
   coord?.enqueue(r.events.some(e=>e.type==='DayEnd')?'day-end':'command');
   // A paid entry and the corresponding decision each own one durable snapshot.
   if(cmd.type==='arena'&&coord)await coord.drain();
  },target);
 };

 const load=(id:SaveSlot,confirmed=false,expected?:StoredSave,protectedAutoRev?:number)=>run(async()=>{
  const keepHeld=held.current&&protectedAutoRev===undefined;
  if(keepHeld&&(!confirmed||!manualSlots.some(slot=>slot===id)))throw Error('INCOMPATIBLE_SAVE');
  cancelMigration();
  const coord=coordinatorRef.current;
  if(!coord)throw Error('COORDINATOR_MISSING');
  const res=await executeManualSlotLoad({
   id,
   confirmed,
   keepHeld,...(expected?{expected}:{}),...(protectedAutoRev!==undefined?{protectedAutoRev}:{}),
   storageUnavailable:storageUnavailableRef.current,
   session,
   coordinator:coord,
   storage,
   readSlotLineage:slot=>readSlotLineage(slot,!!lab),
   writeSlotLineage:(slot,lin)=>writeSlotLineage(slot,lin,!!lab),
   bindCoordinator
  });
  held.current=keepHeld&&res.available;
  paused.current=held.current||!res.available;
  storageUnavailableRef.current=!res.available;
  importedUnsavedRef.current=!res.available;
  if(res.available){
   if(id==='auto'||manualSlots.includes(id as typeof manualSlots[number]))revisions.current[id as WritableSlot]=res.selectedRevision;
   revisions.current.auto=res.autoRev;
   lastKnownAutoRevRef.current=res.autoRev;
  }
  setLineageId(session.lineageId);
  setView(session.view);
  setSaveStatus(res.status);
  if(!res.available){
   report('IMPORTED_NO_STORAGE',{surface:'saves'},true);
   return;
  }
  report(res.migrated?'MIGRATED':res.lineageReset?'LINEAGE_RESET':'LOADED',{surface:'saves'});
  await list().catch(()=>{/* Listing refresh after switch is non-fatal; load boundary will refresh records. */});
 },{surface:'saves'});

 const save=(id:WritableSlot,confirmed=false)=>run(async()=>{
  if(storageUnavailableRef.current)throw Error('STORAGE_UNAVAILABLE');
  if(held.current&&(id==='auto'||(!confirmed&&revisions.current[id])))throw Error('SWITCH_REQUIRES_CONFIRMATION');
  const coord=coordinatorRef.current;
  if(!coord)throw Error('COORDINATOR_MISSING');
  if(id==='auto'){
   coord.enqueue('command');
   const st=await coord.drain();
   if(st.kind==='error'||st.kind==='paused')throw new StorageFeedbackError(st.kind==='error'?st.code:st.cause);
   await list();
   return;
  }
  const encoder=encoderRef.current??createSaveEncoder();
  const snap=session.checkpointSnapshot();
  const text=await encoder.encode(snap.input);
  revisions.current[id]=await storage.write(id,text,revisions.current[id]??0,'checkpoint',{lineageId:session.lineageId});
  writeSlotLineage(id,session.lineageId,!!lab);
  await list();
  report('SAVED',{surface:'saves'});
 },{surface:'saves'});

 const exportFile=()=>run(async()=>{
  const url=URL.createObjectURL(new Blob([await session.exportSave()],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='out-of-tokens-alpha.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  report('EXPORTED',{surface:'saves'});
 },{surface:'saves'});

 const importFile=(file:File|undefined,confirmed=false)=>run(async()=>{
  if(held.current)throw Error('INCOMPATIBLE_SAVE');
  cancelMigration();
  if(!file)return;
  const coord=coordinatorRef.current;
  if(!coord)throw Error('COORDINATOR_MISSING');
  if(storageUnavailableRef.current&&!confirmed)throw Error('SWITCH_REQUIRES_CONFIRMATION');
  const text=await readSaveFile(file);
  const switched=await switchImportedSession(session,coord,text,{
   ...(confirmed?{confirmed:true as const}:{}),
  });
  let autoRev=0,available=true;
  try{autoRev=(await readAfterSwitch(storage))?.revision??0;}catch{available=false;}
  paused.current=!available;
  storageUnavailableRef.current=!available;
  importedUnsavedRef.current=true;
  setLineageId(session.lineageId);
  setView(session.view);
  const nextCoord=bindCoordinator(autoRev);
  setSaveStatus({
   kind:'imported-unsaved',
   revision:session.workerSnapshot().revision,
   lineageId:session.lineageId,
   code:available?'IMPORTED_UNSAVED':'IMPORTED_NO_STORAGE',
   exportable:true,
   storageUnavailable:!available
  });
  if(available)nextCoord.enqueue('import');
  report(!available?'IMPORTED_NO_STORAGE':switched.migrated?'MIGRATED':'LOADED',{surface:'saves'});
 },{surface:'saves'});

 const reconcileHost=(empty:boolean)=>run(async()=>{
  if(!(storage instanceof HostSaves))return;
  const coord=coordinatorRef.current;
  if(!coord)throw Error('COORDINATOR_MISSING');
  const result=await coord.reconcileHost(empty);
  paused.current=false;storageUnavailableRef.current=false;
  syncSlotRevisions(result.rows);
  revisions.current.auto=result.revision;
  lastKnownAutoRevRef.current=result.revision;
  setRecords(result.rows);
  report(empty?'RECONCILED_EMPTY':'RECONCILED',{surface:'saves'});
 },{surface:'saves'});
 const reconcile=()=>reconcileHost(false);
 const reconcileEmpty=()=>reconcileHost(true);

 const retrySave=()=>run(async()=>{
  const coord=coordinatorRef.current;
  if(!coord||storageUnavailableRef.current||held.current)return;
  const st=await coord.retry();
  if(st.kind==='saved'){
   await list();
   report('SAVED',{surface:'saves'});
  }
 },{surface:'saves'});

 const slotLabel=(id:SaveSlot):[string,string]=>{
  const n=id.split('-')[1]??'';
  if(id.startsWith('manual-'))return [`手动档 ${n}`,`Manual slot ${n}`];
  if(id==='auto')return ['自动档','Autosave'];
  return [`边界备份 ${n}`,`Boundary backup ${n}`];
 };

 const needsSwitchConfirmation=()=>{
  const coord=coordinatorRef.current;
  return shouldConfirmBeforeSwitch(saveStatus)||(!!coord&&!coord.canSwitchWithoutConfirm);
 };

 const exportSlot=(id:SaveSlot)=>run(async()=>{
  const record=await storage.read(id);
  if(!record)throw Error('NO_SAVE');
  exportText(record.text,'out-of-tokens-'+id+'.json');
 },{surface:'saves'});

 // Verification is cancellable and never holds the gameplay gate. Only the final CAS enters run().
 const verifyLegacy=async(input:SaveSlot|File,repair=false)=>{
  if(!(storage instanceof BrowserSaves)||storageUnavailableRef.current||gate.current)return;
  invalidateMigration();
  migrationInput.current=input;
  const label=typeof input==='string'?input:input.name;
  const id=migrationId.current,controller=new AbortController(),lineage=session.lineageId,revision=session.getExperienceView().revision;
  abortMigration.current=controller;
  const current=()=>mountedRef.current&&migrationId.current===id&&!controller.signal.aborted&&session.lineageId===lineage&&session.getExperienceView().revision===revision;
  setMigration({phase:'checking',label});
  let source:string|undefined;
  try{
   const original=typeof input==='string'?await storage.read(input):await readLegacyFile(input);
   if(!original)throw Error('NO_SAVE');
   if(!current())return;
   source=typeof original==='string'?original:original.text;
   try{identifyLegacy(source)}catch(e){
    if(e instanceof Error&&e.message==='MIGRATION_UNAVAILABLE')throw Error('LEGACY_INCOMPLETE');
    throw e;
   }
   const verifier=await (verifierLoader.getState().status==='error'?verifierLoader.retry():verifierLoader.ensure());
   if(!verifier)throw Error('VERIFIER_UNAVAILABLE');
   const {previewLegacy}=verifier;
   if(!current())return;
   const preview=await previewLegacy(activeContent,original,{signal:controller.signal,saves:storage,current,repair,resourceError:'VERIFIER_UNAVAILABLE'});
   if(!current()){preview.dispose();return}
   migrationPreview.current=preview;
   setMigration({phase:'review',label,preview,source});
  }catch(e){
   const code=e instanceof SyntaxError?'BAD_JSON':e instanceof Error?e.message:'MIGRATION_UNAVAILABLE';
   if(current())setMigration({phase:'failed',label,code,...(source?{source}:{})});
  }
 };
 const requestMigrateSlot=(id:SaveSlot)=>void verifyLegacy(id);
 const requestMigrateFile=(file?:File)=>{if(file)void verifyLegacy(file)};
 const retryMigration=()=>{if(migrationInput.current)void verifyLegacy(migrationInput.current,migration?.phase==='failed'&&migration.code==='LEGACY_RESOURCE_MISMATCH')};
 const confirmMigration=(target:Manual)=>run(async()=>{
  if(migration?.phase!=='review'||migrationPreview.current!==migration.preview||storageUnavailableRef.current)
   throw Error('MIGRATION_STALE');
  const {preview,label,source}=migration;
  const current=()=>migrationPreview.current===preview&&mountedRef.current;
  try{
   await preview.confirm(target);
   if(current())setMigration({phase:'saved',target,label});
  }catch(e){
   if(current())setMigration({phase:'failed',label,source,code:e instanceof Error?e.message:'SAVE_CONFLICT'});
  }finally{
   if(current()){
    migrationPreview.current=null;
    await list().catch(()=>report('STORAGE_UNAVAILABLE',{surface:'saves'},true));
   }
  }
 },{surface:'saves'});

 const requestLoad=async(id:SaveSlot,afterSwitch?:()=>void)=>{
  if(gate.current||loadGate.current)return;
  loadGate.current=true;
  cancelMigration();
  const [zh,en]=slotLabel(id);
  try{
   const selected=await storage.read(id);
   if(!selected)throw Error('NO_SAVE');
   const meta=selected.meta?.migration;
   const rows=meta||held.current?await storage.list():[];
   const auto=rows.find(r=>r?.id==='auto');
   if(meta&&JSON.parse(selected.text)?.baseSnapshot?.v2?.sourceTextHash!==meta.sourceHash)
    throw Error('MIGRATION_STALE');
   const source=meta?await protectedSource(meta,rows):null;
   // Loading an unrelated same-version manual slot or a migrated backup must not release a held legacy autosave.
   if(held.current&&!source&&!manualSlots.some(slot=>slot===id))throw Error('INCOMPATIBLE_SAVE');
   const releaseHeldAuto=await shouldReleaseHeldAuto(held.current,source,auto,meta?.sourceHash);
   const execute=async(confirmed:boolean)=>{
    const ok=await load(id,confirmed,selected,releaseHeldAuto?auto?.revision??0:undefined);
    if(ok)afterSwitch?.();
    return ok;
   };
   if(source){
    let confirming=false;
    setProtection({kind:'load',source,cancel:()=>setProtection(null),confirm:async()=>{
     if(confirming||gate.current)return false;
     confirming=true;
     try{
      setProtection(null);
      const fresh=await storage.list().catch(()=>null);
      if(!fresh||!sameRecord(fresh.find(r=>r?.id===id),selected)||!sameRecord(fresh.find(r=>r?.id===source.id),source)
         ||!sameRecord(fresh.find(r=>r?.id==='auto'),auto)){
       report('SAVE_CONFLICT',{surface:'saves'},true);return false;
      }
      return await execute(true);
     }finally{confirming=false;}
    }});
   }else if(needsSwitchConfirmation()){
    setExportedInSwitchModal(false);
    setPendingSwitch({kind:'load',targetLabelZh:zh,targetLabelEn:en,reason:switchReasonFromSaveStatus(saveStatus),execute:()=>execute(true)});
   }else await execute(false);
  }catch(e){report(e instanceof SyntaxError?'BAD_JSON':e instanceof Error?e.message:'STORAGE_UNAVAILABLE',{surface:'saves'},true)}
  finally{loadGate.current=false;}
 };

 const requestFresh=(afterSwitch:()=>void)=>run(async()=>{
  const source=await storage.read('auto');
  if(!source||!held.current)throw Error('SAVE_CONFLICT');
  setProtection({kind:'new',source,cancel:()=>setProtection(null),confirm:()=>run(async()=>{
   setProtection(null);
   const fresh=new GameSession(activeContent);
   const commit=await session.prepareImport(await fresh.exportSave());
   if(!held.current||!sameRecord(source,await storage.read('auto')))throw Error('SAVE_CONFLICT');
   cancelMigration();
   commit();
   held.current=false;paused.current=false;importedUnsavedRef.current=false;
   setLineageId(session.lineageId);setView(session.view);
   bindCoordinator(source.revision).enqueue('load');
   afterSwitch();
  },{surface:'saves'})});
 },{surface:'saves'});

 const requestImportFile=(file:File|undefined,afterSwitch?:()=>void)=>{
  if(!file)return;
  const execute=async(confirmed:boolean)=>{const ok=await importFile(file,confirmed);if(ok)afterSwitch?.();return ok;};
  if(needsSwitchConfirmation()){
   setExportedInSwitchModal(false);
   setPendingSwitch({kind:'import',targetLabelZh:file.name,targetLabelEn:file.name,reason:switchReasonFromSaveStatus(saveStatus),execute:()=>execute(true)});
   return;
  }
  void execute(false);
 };

 const requestRestart=(afterSwitch?:()=>void,cmd?:Extract<Command,{type:'career'}>)=>{
  const execute=async(confirmed:boolean)=>{const ok=await performRestart(confirmed,cmd);if(ok)afterSwitch?.();return ok;};
  if(needsSwitchConfirmation()){
   setExportedInSwitchModal(false);
   setPendingSwitch({kind:'restart',targetLabelZh:cmd?'封存并进入下一周目':'继承经验重开',targetLabelEn:cmd?'Archive and start the next run':'Restart with founder XP',reason:switchReasonFromSaveStatus(saveStatus),execute:()=>execute(true)});
   return Promise.resolve(false);
  }
  return execute(false);
 };

 const confirmPendingSwitch=async()=>{
  const req=pendingSwitch;
  if(!req)return;
  const ok=await req.execute();
  if(ok)setPendingSwitch(null);
 };

 const cancelPendingSwitch=()=>{
  setPendingSwitch(null);
  setExportedInSwitchModal(false);
 };

 const exportFromSwitchModal=async()=>{
  const ok=await exportFile();
  if(ok)setExportedInSwitchModal(true);
 };

 const requestSuggestions=async(
  jobId:string,
  draft:Draft
 ):Promise<{result:SuggestResult;timing:SuggestionTimingSample}|null>=>{
  const client=suggestionClientRef.current??(suggestionClientRef.current=createSuggestionClient());
  const cloneStart=performance.now();
  const snapshot=session.workerSnapshot();
  const snapshotCloneMs=performance.now()-cloneStart;
  const {result,timing}=await client.suggest(snapshot,snapshotCloneMs,jobId,draft);
  const current=session.workerSnapshot();
  if(!acceptSuggestionResult(result,current,draft.draftKey)){
   return null;
  }
  return {result,timing};
 };

 return{
  lab,feedback,lastError:()=>lastErrorRef.current,dismissFeedback,dismissLocalFeedback,reconcile,reconcileEmpty,hosted,session,view,busy,records,
  lineageId,saveStatus,pendingSwitch,exportedInSwitchModal,
  send,save,exportFile,retrySave,requestSuggestions,exportSlot,requestFresh,
  held:held.current,canMigrate:storage instanceof BrowserSaves&&!storageUnavailableRef.current,
  migration,protection,cancelMigration,retryMigration,confirmMigration,
  requestLoad,requestMigrateSlot,requestImportFile,requestMigrateFile,requestRestart,confirmPendingSwitch,cancelPendingSwitch,exportFromSwitchModal,
  refresh:()=>run(list)
 };
}
