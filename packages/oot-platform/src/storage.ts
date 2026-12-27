export const manualSlots = ['manual-1', 'manual-2', 'manual-3'] as const;
export type WritableSlot = typeof manualSlots[number] | 'auto';
export const saveSlots = [...manualSlots, 'auto', 'backup-1', 'backup-2', 'backup-3', 'backup-4', 'backup-5'] as const;
export type SaveSlot = typeof saveSlots[number];
export type WritePolicy = 'checkpoint' | 'boundary';
export interface SaveMeta { lineageId: string; migration?: {sourceHash:string;slot:SaveSlot|'file';revision:number} }
export interface StoredSave {
    id: SaveSlot;
    text: string;
    revision: number;
    savedAt: number;
    meta?: SaveMeta;
    lineageReset?: boolean;
}
export class BrowserSaves {
    private readonly db: Promise<IDBDatabase>;
    private readonly channel: BroadcastChannel | null;
    onExternalChange: (() => void) | null = null;
    constructor(name = 'out-of-tokens-m1', factory: IDBFactory = globalThis.indexedDB) {
        this.channel = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(name) : null;
        if (this.channel)
            this.channel.onmessage = () => this.onExternalChange?.();
        this.db = new Promise((resolve, reject) => {
            if (!factory) {
                reject(Error('STORAGE_UNAVAILABLE'));
                return;
            }
            const request = factory.open(name, 1);
            let failed = false;
            request.onupgradeneeded = () => request.result.createObjectStore('slots', { keyPath: 'id' });
            request.onerror = () => reject(request.error ?? Error('STORAGE_UNAVAILABLE'));
            request.onblocked = () => { failed = true; reject(Error('STORAGE_BLOCKED')); };
            request.onsuccess = () => { if (failed) {
                request.result.close();
                return;
            } request.result.onversionchange = () => request.result.close(); resolve(request.result); };
        });
        // Observe immediate failure before a UI effect attaches; preserve rejection for callers.
        void this.db.catch(() => {});
    }
    async read(id: SaveSlot): Promise<StoredSave | null> {
        if (!saveSlots.includes(id))
            throw Error('INVALID_SLOT');
        const db = await this.db;
        return new Promise((resolve, reject) => { const req = db.transaction('slots', 'readonly').objectStore('slots').get(id); req.onsuccess = () => resolve((req.result as StoredSave | undefined) ?? null); req.onerror = () => reject(req.error); });
    }
    async list(): Promise<(StoredSave | null)[]> {
        const db = await this.db;
        return new Promise((resolve, reject) => {
            const tx = db.transaction('slots', 'readonly'), store = tx.objectStore('slots');
            const rows: (StoredSave | null)[] = Array(saveSlots.length).fill(null);
            tx.oncomplete = () => resolve(rows);
            tx.onerror = () => reject(tx.error ?? Error('STORAGE_UNAVAILABLE'));
            tx.onabort = () => reject(tx.error ?? Error('STORAGE_UNAVAILABLE'));
            saveSlots.forEach((id, index) => {
                const req = store.get(id);
                req.onsuccess = () => { rows[index] = (req.result as StoredSave | undefined) ?? null; };
            });
        });
    }
    async write(id: WritableSlot, text: string, expectedRevision: number, policy: WritePolicy = 'boundary', meta?: SaveMeta): Promise<number> {
        if (policy !== 'checkpoint' && policy !== 'boundary') throw Error('INVALID_WRITE_POLICY');
        if (meta && (typeof meta.lineageId !== 'string' || !meta.lineageId.trim())) throw Error('INVALID_LINEAGE');
        const capturedMeta = meta ? { lineageId: meta.lineageId } : undefined;
        if (![...manualSlots, 'auto'].includes(id) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0)
            throw Error('INVALID_SLOT');
        if (typeof text !== 'string' || text.length === 0 || text.length > 8000000)
            throw Error('INVALID_SAVE_SIZE');
        const db = await this.db;
        const revision = await new Promise<number>((resolve, reject) => {
            const transaction = db.transaction('slots', 'readwrite'), store = transaction.objectStore('slots');
            let failure: Error | null = null, next = 0;
            transaction.oncomplete = () => resolve(next);
            transaction.onerror = () => reject(failure ?? transaction.error ?? Error('STORAGE_WRITE_FAILED'));
            transaction.onabort = () => reject(failure ?? transaction.error ?? Error('STORAGE_WRITE_FAILED'));
            const read = store.get(id);
            read.onsuccess = () => {
                const previous = read.result as StoredSave | undefined;
                if ((previous?.revision ?? 0) !== expectedRevision) {
                    failure = Error('SAVE_CONFLICT');
                    transaction.abort();
                    return;
                }
                next = expectedRevision + 1;
                const nextRecord = { id, text, revision: next, savedAt: Date.now(), ...(capturedMeta ? { meta: capturedMeta } : {}) } satisfies StoredSave;
                // Keep the last boundary separately: ordinary checkpoints replace auto.
                // This private platform record never enters save text or the public slot list.
                if (id === 'auto') {
                    const head = store.get('boundary-head');
                    head.onsuccess = () => {
                        const boundary = (head.result as StoredSave | undefined) ?? previous;
                        if (boundary && policy === 'boundary') {
                            for (let i = 1; i < 5; i++) {
                                const backup = store.get(`backup-${i}`);
                                backup.onsuccess = () => {
                                    if (backup.result)
                                        store.put({ ...backup.result, id: `backup-${i + 1}` });
                                };
                            }
                            store.put({ ...boundary, id: 'backup-1' });
                        }
                        // Legacy databases have no head; preserve their known recovery point.
                        if (policy === 'boundary' || !head.result)
                            store.put({ ...(policy === 'boundary' ? nextRecord : boundary ?? nextRecord), id: 'boundary-head' });
                    };
                }
                store.put(nextRecord);
            };
        });
        this.channel?.postMessage({ id, revision });
        return revision;
    }
    /** Confirmation only. Never rotates the boundary head or replaces the current session. */
    async writeMigration(target:typeof manualSlots[number], text:string, lineageId:string, source:StoredSave|string,
                         current:()=>boolean, signal:AbortSignal, timeoutMs=10000):Promise<number> {
        if(!manualSlots.includes(target)||!lineageId.trim()||!text||text.length>8000000)throw Error('INVALID_SLOT');
        const original=typeof source==='string'?null:structuredClone(source);
        if(original&&(!saveSlots.includes(original.id)||original.id===target))throw Error('INVALID_SLOT');
        const raw=typeof source==='string'?source:source.text;
        const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
        const sourceHash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
        const envelope=JSON.parse(text);
        if(envelope.migrationVersion!==2||envelope.baseSnapshot?.v2?.sourceTextHash!==sourceHash)
            throw Error('HASH_MISMATCH');
        const meta:SaveMeta={lineageId,migration:{sourceHash,slot:original?.id??'file',revision:original?.revision??0}};
        const record:StoredSave={id:target,text,meta,revision:1,savedAt:Date.now()};
        const db=await this.db;
        if(signal.aborted||!current())throw Error('MIGRATION_STALE');
        try {
            await new Promise<void>((resolve,reject)=>{
                const tx=db.transaction('slots','readwrite'),store=tx.objectStore('slots');
                let failure:Error|undefined;
                function abort(reason:string){
                    failure=Error(reason);
                    try{tx.abort()}catch{ /* transaction may already be committing */ }
                }
                const cancel=()=>abort('MIGRATION_STALE');
                signal.addEventListener('abort',cancel,{once:true});
                const timer=setTimeout(()=>abort('STORAGE_TIMEOUT'),timeoutMs);
                const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',cancel)};
                tx.onabort=()=>{cleanup();reject(failure??tx.error??Error('STORAGE_WRITE_FAILED'))};
                tx.oncomplete=()=>{cleanup();resolve()};
                const before=original?store.get(original.id):null;
                const destination=store.get(target);
                destination.onsuccess=()=>{
                    try{
                        if(signal.aborted||!current())return cancel();
                        const live=before?.result as StoredSave|undefined;
                        if(destination.result!==undefined||original&&(!live||live.id!==original.id||
                            live.revision!==original.revision||live.text!==original.text||
                            Object.hasOwn(live.meta??{},'lineageId')!==Object.hasOwn(original.meta??{},'lineageId')||
                            live.meta?.lineageId!==original.meta?.lineageId))return abort('SAVE_CONFLICT');
                        store.add(record).onsuccess=()=>{if(signal.aborted||!current())cancel()};
                    }catch{cancel()}
                };
            });
        }catch(error){
            const after=await this.read(target);
            if(!after)throw error;
            if(after.text!==text||after.meta?.lineageId!==lineageId||after.savedAt!==record.savedAt||
                after.meta?.migration?.sourceHash!==sourceHash||after.revision!==1||
                error instanceof Error&&error.message==='SAVE_CONFLICT')throw Error('SAVE_CONFLICT');
        }
        this.channel?.postMessage({id:target,revision:1});
        return 1;
    }
    async close() { this.channel?.close(); (await this.db).close(); }
}
