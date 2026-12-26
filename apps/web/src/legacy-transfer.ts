import {digestBytes,digestText} from 'oot-persistence/browser';
import type {StoredSave,manualSlots} from 'oot-platform';
import type {previewLegacy} from './legacy-export-host.js';

type Origin = NonNullable<NonNullable<StoredSave['meta']>['migration']>;
export type Manual = typeof manualSlots[number];
export type Preview = Awaited<ReturnType<typeof previewLegacy>>;
export const rotating=(id:string)=>id==='auto'||id.startsWith('backup-');

export async function protectedSource(meta:Origin,rows:readonly (StoredSave|null)[]){
    if(!rotating(meta.slot))return null;
    if(!/^[a-f0-9]{64}$/.test(meta.sourceHash)||!Number.isSafeInteger(meta.revision)||meta.revision<1)
        throw Error('MIGRATION_STALE');
    // A boundary write may move the old record to a different backup index.
    for(const row of rows){
        if(row&&rotating(row.id)&&await digestText(row.text)===meta.sourceHash)return row;
    }
    return null;
}

/** A held legacy autosave is released only when the protected source matches that exact autosave record. */
export async function shouldReleaseHeldAuto(
    held:boolean,
    source:StoredSave|null,
    auto:StoredSave|null|undefined,
    sourceHash?:string
){
    if(!source)return false;
    if(!held)return true;
    if(!auto||!sourceHash)return false;
    return await digestText(auto.text)===sourceHash;
}

export function sameRecord(a:StoredSave|null|undefined,b:StoredSave|null|undefined){
    return a?.id===b?.id&&a?.revision===b?.revision&&a?.text===b?.text&&
        a?.meta?.lineageId===b?.meta?.lineageId&&JSON.stringify(a?.meta?.migration)===JSON.stringify(b?.meta?.migration);
}

export const saveFileErrors:Record<string,[string,string]>={
    SAVE_FILE_UNREADABLE:['无法读取文件，当前进度不变。请将文件保存到本机后重新选择。','Could not read the file. Your progress is unchanged. Save a local copy and select it again.'],
    INVALID_SAVE_SIZE:['请选择非空且不超过 8 MB 的存档。','Choose a nonempty save file of up to 8 MB.']
};

// A file handle can become stale between selection and import confirmation.
// Keep OS errors separate from JSON, version and integrity errors.
async function fromDevice<T>(file:File,read:()=>Promise<T>){
    if(!file.size||file.size>8000000)throw Error('INVALID_SAVE_SIZE');
    try{return await read()}
    catch{throw Error('SAVE_FILE_UNREADABLE')}
}

export const readSaveFile=(file:File)=>fromDevice(file,()=>file.text());

export async function readLegacyFile(file:File){
    const bytes=await fromDevice(file,()=>file.arrayBuffer());
    let text:string;
    try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}
    catch{throw Error('BAD_JSON')}
    if(await digestBytes(bytes)!==await digestText(text))throw Error('HASH_MISMATCH');
    return text;
}

export function exportText(text:string,name:string){
    const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export type MigrationState =
    | {phase:'checking';label:string}
    | {phase:'review';label:string;preview:Preview;source:string}
    | {phase:'failed';label:string;code:string;source?:string}
    | {phase:'saved';label:string;target:Manual};
export type Protection = {
    kind:'load'|'new';
    source:StoredSave;
    confirm:()=>Promise<boolean>;
    cancel:()=>void;
};
