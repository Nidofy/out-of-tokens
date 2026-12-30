import {visibleOnDuty,warmRigId} from './art/appearance.js';
import {isFlagshipVersion} from './art/portrait-resolver.js';
import {useEffect,useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';

interface Report {key:string;ok:boolean;fullBytes:number;bytes:number;fetched:number;total:number;progress?:number}
function request(data:object,onProgress?:(report:Report)=>void){
    return new Promise<Report>((resolve,reject)=>{
        const sw=navigator.serviceWorker.controller;
        if(!sw){reject(Error('NO_CONTROLLER'));return;}
        const {port1,port2}=new MessageChannel();
        const stop=()=>{port1.close();reject(Error('OFFLINE_TIMEOUT'));};
        let timer=window.setTimeout(stop,60_000);
        port1.onmessage=({data:r}:{data:Report})=>{
            window.clearTimeout(timer);
            if(r.progress!==undefined){onProgress?.(r);timer=window.setTimeout(stop,60_000);return;}
            port1.close();
            resolve(r);
        };
        sw.postMessage(data,[port2]);
    });
}

// The only time the initial placeholder view is visible is while useGame
// hydrates the slot. Do not warm that view, or a protected legacy autosave.
export function useOffline(view:GameView,started:boolean,enabled:boolean){
    const [ready,setReady]=useState(false);
    const [status,setStatus]=useState<'idle'|'loading'|'done'|'partial'>('idle');
    const [progress,setProgress]=useState('');
    const [size,setSize]=useState<number>();
    const [prepared,setPrepared]=useState('');
    const chapter=view.campaign!.chapter;
    const actors=view.actors.filter(a=>visibleOnDuty(view,a.id)).slice(0,12).map(a=>{
        const key=warmRigId(view,a.id);
        return key+(!key.endsWith('_academy')&&isFlagshipVersion(a.id,a.version)?'_flagship':'');
    }).join(',');
    useEffect(()=>{if(started)setReady(true);},[started]);
    useEffect(()=>{
        if(!enabled||!ready||!('serviceWorker' in navigator))return;
        let live=true;
        const warm=()=>{
            if(!live||!navigator.serviceWorker.controller)return;
            void request({type:'WARM_MANIFEST',chapter,actors:actors.split(',')}).then(r=>{
                if(live){setSize(r.fullBytes);setPrepared(r.ok?chapter+'|'+actors:'');}
            }).catch(()=>{ /* A viewer on the previous release can keep playing. */ });
        };
        warm();
        navigator.serviceWorker.addEventListener('controllerchange',warm);
        window.addEventListener('online',warm);
        return ()=>{
            live=false;
            navigator.serviceWorker.removeEventListener('controllerchange',warm);
            window.removeEventListener('online',warm);
        };
    },[ready,enabled,chapter,actors]);
    const download=async()=>{
        setStatus('loading');setProgress('');
        try{
            const report=await request({type:'DOWNLOAD_ALL'},r=>setProgress(r.progress+' / '+r.total));
            setStatus(report.ok?'done':'partial');
            setSize(report.fullBytes);
            setProgress(report.fetched+' / '+report.total);
        }catch{setStatus('partial');}
    };
    return {download,status,size,progress,prepared:enabled&&prepared===chapter+'|'+actors};
}

export function OfflineButton({state,english}:{state:ReturnType<typeof useOffline>;english:boolean}){
    if(!state.size)return null;
    const tr=(zh:string,en:string)=>english?en:zh;
    return <section class="ui2-card m7-offline">
        <button data-full-offline disabled={state.status==='loading'} onClick={()=>void state.download()}>
            {tr('下载完整离线包','Download full offline pack')} · {(state.size/1e6).toFixed(2)} MB
        </button>
        <p role="status">{{
            idle:(state.prepared?tr('当前章节、工坊动作和头像已缓存。','Chapter, workshop poses and faces cached. '):tr('当前出勤外观尚未完整缓存。','Duty outfits are not fully cached. '))+tr('完整包包含全员外观、场景和旧版导入工具。只下载缺少的文件。','Full pack includes every outfit, room and legacy verifier. Only missing files are downloaded.'),
            loading:tr('正在缓存','Downloading'),
            done:tr('本版本已可完整离线使用','All files available offline'),
            partial:tr('部分资源未就绪，请检查网络或浏览器空间后重试。','Check the network or storage and retry for missing files.')
        }[state.status]} {state.progress}</p>
    </section>;
}

/** Never treat the worker's temporary offline stand-in as a successful outfit switch. */
export async function ensureArt(src:string){
    try{
        if(!navigator.serviceWorker?.controller){
            if(!navigator.onLine)return false;
            const image=new Image();image.src=src;await image.decode();return true;
        }
        const report=await request({type:'CHECK_ART',file:src.replace(/^\.\//,'')});
        return report.ok;
    }catch{return false;}
}
