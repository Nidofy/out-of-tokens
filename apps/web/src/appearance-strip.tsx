import {useEffect,useRef,useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import type {Command} from 'oot-core';
import {outfit,appearances} from './art/appearance.js';
import {ensureArt} from './offline.js';
import {resolveCharacterStageArt} from './art/portrait-resolver.js';
import {names} from './presentation.js';

// Crop and anchor values are authored in a 200×224 preview coordinate system.
// avatarCropPx is [left, top, right, bottom], not a width / height pair.
export function Pawn({view,id,expression,snapshot}:{view:GameView;id:string;expression?:string|undefined;snapshot?:{look:string;advanced:boolean}}){
    const {spec,advanced}=snapshot?{spec:appearances[snapshot.look]!,advanced:snapshot.advanced}:outfit(view,id);
    const [x,y,r,b]=spec.avatarCropPx as [number,number,number,number];
    const [ax,ay]=spec.topperAnchorPx??[0,0];
    return <span class="m7-pawn" data-appearance={spec.appearanceId} data-advanced={advanced} aria-label={names[id]}>
        <span class="m7-round">
            <img src={expression??'./art/'+spec.avatar} alt="" style={{width:25600/(r-x)+'%',height:25600/(b-y)+'%',left:-100*x/(r-x)+'%',top:-100*y/(b-y)+'%'}}/>
        </span>
        {spec.topper&&<img alt="" class="m7-topper" src={'./art/'+spec.topper}
            style={{left:(100-ax!)/2+'%',top:(101-ay!)/2.24+'%'}}/>}
        {advanced&&<b>★</b>}
    </span>;
}

export function CutIn({view,id,src}:{view:GameView;id:string;src?:string}){
    const {spec,rig,advanced}=outfit(view,id);
    const versionId=view.actors.find(a=>a.id===id)?.version;
    return <span class="m7-cut" data-appearance={spec.appearanceId} data-advanced={advanced}>
        <img src={src??resolveCharacterStageArt(rig,{versionId}).src} alt=""/>
        <b>{advanced?'★ ':''}{id==='bluewhale_flash'?'Flash':names[id]}</b>
    </span>;
}

async function prepare(id:string,enabled:boolean){
    if(id!=='gpt'){
        const spec=appearances[id+(enabled?'_academy':'_base')]!;
        const paths=['./art/'+spec.avatar,...(spec.topper?['./art/'+spec.topper]:[]),
            ...(enabled?['./art/portraits/academy/'+id+'-base.webp']:['base','flagship'].map(t=>'./art/portraits/'+t+'/'+id+'.webp'))];
        return (await Promise.all(paths.map(ensureArt))).every(Boolean);
    }
    const dragon=enabled;
    const look=dragon?'gpt':'gpt_astra_star';
    const spec=appearances[dragon?'gpt_astra_dragon':'gpt_astra_star']!;
    const base='./art/chibi/characters/'+look+'/';
    try{
        const res=await fetch(base+'rig.json');
        if(!res.ok||(await res.json() as {id?:string}).id!==look)return false;
        const paths=['./art/'+spec.avatar,'./art/'+spec.topper,
            ...['base','flagship'].map(t=>'./art/portraits/'+t+'/'+look+'.webp'),
            ...['stand_3q','walk_3q','work_front','rest_3q','back_3q'].map(p=>base+p+'.webp')];
        return (await Promise.all(paths.map(ensureArt))).every(Boolean);
    }catch{return false;}
}

type Props={view:GameView;id:string;english:boolean;send:(cmd:Command)=>Promise<boolean>;locked:boolean};
export function AppearanceStrip({view,id,english,send,locked}:Props){
    const d=view.campaign!.duty!,dragon=!!d.dragon,academy=!!d.academy?.includes(id);
    const canDress=!!view.career&&!!appearances[id+'_academy'];
    const [status,set]=useState<'idle'|'wait'|'missing'>('idle');
    const live=useRef(true);
    useEffect(()=>{live.current=true;return ()=>{live.current=false;};},[]);
    const change=async()=>{
        set('wait');
        const enabled=id==='gpt'?!dragon:!academy;
        const ok=await prepare(id,enabled);
        if(!live.current)return;
        if(ok)await send(id==='gpt'?{type:'staff',action:'appearance',enabled}:{type:'staff',action:'academy',character:id,enabled});
        if(live.current)set(ok?'idle':'missing');
    };
    const tr=(zh:string,en:string)=>english?en:zh;
    const actorVer=view.actors.find(a=>a.id===id)?.version;
    const verDisplayName=view.catalog?.versions.find(x=>x.id===actorVer)?.name??tr('标准常服','Standard outfit');
    return <section class="m7-looks">
        <Pawn view={view} id={id}/><CutIn view={view} id={id}/>
        <small>{tr('上场外观','On duty')}<br/>{id==='gpt'?(dragon?tr('白玉龙角','Jade horns'):tr('薄荷星结','Star knot')):academy?tr('幻想学院','Academy'):verDisplayName}</small>
        {(id==='gpt'||canDress)&&<>
            <button type="button" data-outfit disabled={locked||status==='wait'} onClick={()=>void change()}>
                {status==='wait'?tr('准备中…','Loading…'):canDress?(academy?tr('换常服','Use original'):tr('换学院装','Use academy')):dragon?tr('换星结','Use star knot'):tr('换龙角','Use horns')}
            </button>
            {status==='missing'&&<small role="status">{tr('外观包未到齐，已保留当前外观。联网后再试。','Kept current outfit. Reconnect to finish loading the set.')}</small>}
        </>}
    </section>;
}
