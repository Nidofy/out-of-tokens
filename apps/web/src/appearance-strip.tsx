import {useEffect,useRef,useState} from 'preact/hooks';
import type {GameView} from 'oot-platform';
import type {Command} from 'oot-core';
import {AccessorySvgBadge} from './art/accessories-procedural.js';
import {outfit,appearances,resolveAppearanceSpecByLook} from './art/appearance.js';
import {ensureArt} from './offline.js';
import {resolveCharacterStageArt} from './art/portrait-resolver.js';
import {isUi5AssetAvailable,loadUi5ArtCatalog,resolveUi5AcademyRig,resolveUi5OutfitArt} from './art/ui5-art-loader.js';
import {GameGlyph} from './game-glyphs.js';
import {names} from './presentation.js';
import {resolveOutfitEquipLine} from './narrative/ui5-soul-pack.js';
import {buildTipText} from './tooltip-copy.js';
import {
 OUTFIT_SERIES_META,
 SHIPPED_ACADEMY_ACTORS,
 UNIVERSAL_ACCESSORY_META,
 dispatchWardrobeAccessory,
 dispatchWardrobeOutfit,
 isAccessoryUnlocked,
 isOutfitUnlocked,
 listAvailableOutfitsForActor,
 listUnlockedAccessories,
 resolveActorAccessory,
 resolveActorOutfitSeries,
 useUi5WardrobeRevision,
 type OutfitSeriesId,
 type UniversalAccessoryId
} from './ui5-domain-bridge.js';

// Crop and anchor values are authored in a 200×224 preview coordinate system.
// avatarCropPx is [left, top, right, bottom], not a width / height pair.
export function Pawn({view,id,expression,snapshot}:{view:GameView;id:string;expression?:string|undefined;snapshot?:{look:string;advanced:boolean}}){
    useUi5WardrobeRevision();
    const {spec,advanced}=snapshot
        ?{spec:resolveAppearanceSpecByLook(snapshot.look,id,view),advanced:snapshot.advanced}
        :outfit(view,id);
    const [x,y,r,b]=spec.avatarCropPx as [number,number,number,number];
    const [ax,ay]=spec.topperAnchorPx??[0,0];
    const equippedAcc=!snapshot?resolveActorAccessory(view,id):null;
    const avatarSrc=expression??(spec.avatar.startsWith('./')?spec.avatar:'./art/'+spec.avatar);
    const topperSrc=spec.topper?(spec.topper.startsWith('./')?spec.topper:'./art/'+spec.topper):null;
    return <span class="m7-pawn" data-appearance={spec.appearanceId} data-advanced={advanced} data-accessory={equippedAcc??undefined} aria-label={names[id]}>
        <span class="m7-round">
            <img src={avatarSrc} alt="" style={{width:25600/(r-x)+'%',height:25600/(b-y)+'%',left:-100*x/(r-x)+'%',top:-100*y/(b-y)+'%'}}/>
        </span>
        {topperSrc&&<img alt="" class="m7-topper" src={topperSrc}
            style={{left:(100-ax!)/2+'%',top:(101-ay!)/2.24+'%'}}/>}
        {equippedAcc&&<span class="ui5-pawn-accessory" aria-hidden="true"><AccessorySvgBadge id={equippedAcc} size={22}/></span>}
        {advanced&&<b>★</b>}
    </span>;
}

export function CutIn({view,id,src}:{view:GameView;id:string;src?:string}){
    useUi5WardrobeRevision();
    const {spec,rig,advanced}=outfit(view,id);
    const versionId=view.actors.find(a=>a.id===id)?.version;
    const outfitSeries=resolveActorOutfitSeries(view,id);
    return <span class="m7-cut" data-appearance={spec.appearanceId} data-advanced={advanced}>
        <img src={src??resolveCharacterStageArt(rig,{versionId,outfitSeries}).src} alt=""/>
        <b>{advanced?'★ ':''}{id==='bluewhale_flash'?'Flash':names[id]}</b>
    </span>;
}

async function prepare(id:string,enabled:boolean){
    try{
        const academy=id!=='gpt'&&enabled;
        const look=academy?id+'_academy':id==='gpt'&&!enabled?'gpt_astra_star':id;
        const spec=appearances[id==='gpt'?(enabled?'gpt_astra_dragon':look):academy?look:id+'_base'];
        const paths:string[]=[];
        if(academy){
            // All nine use UI5 chibis. Only the first five have legacy portraits and arena toppers.
            await loadUi5ArtCatalog();
            const rig=resolveUi5AcademyRig(id);
            if(!rig||!await isUi5AssetAvailable(rig))return false;
            const res=await fetch(rig);
            if(!res.ok||(await res.json() as {id?:string}).id!==look)return false;
            if(spec)paths.push('./art/portraits/academy/'+id+'-base.webp');
            else{
                const art=resolveUi5OutfitArt(id,'academy');
                if(!art?.base||!art.avatar||!art.topper)return false;
                paths.push(art.base,art.avatar,art.topper);
            }
            for(const pose of ['stand_3q','walk_3q','work_front','rest_3q','back_3q']){
                paths.push(rig.slice(0,rig.lastIndexOf('/')+1)+pose+'.webp');
            }
            // Prime the synchronous resolvers before the command changes the view.
            if(!(await Promise.all(paths.filter(p=>p.startsWith('./art/ui5/')).map(isUi5AssetAvailable))).every(Boolean))return false;
        }else{
            if(!spec)return false;
            for(const tier of ['base','flagship'])paths.push('./art/portraits/'+tier+'/'+look+'.webp');
            if(id==='gpt'){
                const base='./art/chibi/characters/'+look+'/';
                const res=await fetch(base+'rig.json');
                if(!res.ok||(await res.json() as {id?:string}).id!==look)return false;
                for(const pose of ['stand_3q','walk_3q','work_front','rest_3q','back_3q'])paths.push(base+pose+'.webp');
            }
        }
        if(spec){
            paths.push('./art/'+spec.avatar);
            if(spec.topper)paths.push('./art/'+spec.topper);
        }
        if(!(await Promise.all(paths.map(ensureArt))).every(Boolean))return false;
        // The first online check only proved the files were shipped. Record actual
        // cache hits before an immediate offline re-render can revert the outfit.
        if(academy&&navigator.serviceWorker?.controller){
            return (await Promise.all(paths.filter(p=>p.startsWith('./art/ui5/')).map(isUi5AssetAvailable))).every(Boolean);
        }
        return true;
    }catch{return false;}
}

type Props={view:GameView;id:string;english:boolean;send:(cmd:Command)=>Promise<boolean>;locked:boolean;drawerOpen:boolean;setDrawerOpen:(open:boolean)=>void};
export function AppearanceStrip({view,id,english,send,locked,drawerOpen,setDrawerOpen}:Props){
    useUi5WardrobeRevision();
    const d=view.campaign!.duty!,dragon=!!d.dragon,academy=!!d.academy?.includes(id);
    const canDress=!!view.career&&SHIPPED_ACADEMY_ACTORS.has(id)&&isOutfitUnlocked(view,id,'academy');
    useEffect(()=>{if(canDress)void loadUi5ArtCatalog();},[canDress,id]);
    const [status,set]=useState<'idle'|'wait'|'missing'>('idle');
    const live=useRef(true);
    useEffect(()=>{live.current=true;return ()=>{live.current=false;};},[]);
    const [equipLine,setEquipLine]=useState<string|null>(null);
    useEffect(()=>{if(!equipLine)return;const t=setTimeout(()=>setEquipLine(null),3600);return ()=>clearTimeout(t);},[equipLine]);
    const announce=(item:string)=>{if(live.current)setEquipLine(resolveOutfitEquipLine(id,item,english));};

    const change=async()=>{
        set('wait');
        const enabled=id==='gpt'?!dragon:!academy;
        const ok=await prepare(id,enabled);
        if(!live.current)return;
        if(ok){
            const nextSeries:OutfitSeriesId=id==='gpt'?(enabled?'astra_dragon':'astra_star'):(enabled?'academy':'base');
            if(await dispatchWardrobeOutfit(view,send,id,nextSeries))announce(nextSeries);
        }
        if(live.current)set(ok?'idle':'missing');
    };

    const tr=(zh:string,en:string)=>english?en:zh;
    const activeOutfit=resolveActorOutfitSeries(view,id);
    const activeAcc=resolveActorAccessory(view,id);
    const activeAccMeta=activeAcc?UNIVERSAL_ACCESSORY_META.find(m=>m.id===activeAcc):undefined;
    const availableOutfits=listAvailableOutfitsForActor(id);
    const unlockedAccCount=listUnlockedAccessories(view).length;

    const outfitLabel=
        id==='gpt'&&(activeOutfit==='astra_star'||activeOutfit==='astra_dragon')
            ?(dragon?tr('白玉龙角','Jade horns'):tr('薄荷星结','Star knot'))
            :activeOutfit==='academy'||academy
                ?tr('幻想学院','Academy')
                :tr(OUTFIT_SERIES_META[activeOutfit].nameZh,OUTFIT_SERIES_META[activeOutfit].nameEn);

    const pickOutfitSeries=async(series:OutfitSeriesId)=>{
        if(locked||status==='wait')return;
        if(id==='gpt'&&(series==='astra_dragon'||series==='astra_star')){
            const wantDragon=series==='astra_dragon';
            if(wantDragon!==dragon){
                await change();
                return;
            }
        }
        if(canDress&&(series==='academy'||series==='base')){
            const wantAcademy=series==='academy';
            if(wantAcademy!==academy){
                await change();
                return;
            }
        }
        if(await dispatchWardrobeOutfit(view,send,id,series,{skipLegacySync:true}))announce(series);
    };

    const pickAccessory=async(accId:UniversalAccessoryId|null)=>{
        if(locked)return;
        if(await dispatchWardrobeAccessory(view,send,id,accId)&&accId)announce(accId);
    };

    return <section class="m7-looks ui5-looks-strip">
        <Pawn view={view} id={id}/><CutIn view={view} id={id}/>
        <small>
            {tr('上场外观','On duty')}<br/>
            {outfitLabel}{activeAccMeta?` · ${tr(activeAccMeta.nameZh,activeAccMeta.nameEn)}`:''}
        </small>
        {equipLine&&<p class="ui5-equip-line" role="status" aria-live="polite" data-equip-line>{equipLine}</p>}
        {(id==='gpt'||canDress)&&<>
            <button type="button" data-outfit disabled={locked||status==='wait'} onClick={()=>void change()}>
                {status==='wait'?tr('准备中…','Loading…'):canDress?(academy?tr('换常服','Use original'):tr('换学院装','Use academy')):dragon?tr('换星结','Use star knot'):tr('换龙角','Use horns')}
            </button>
            {status==='missing'&&<small role="status">{tr('外观包未到齐，已保留当前外观。联网后再试。','Kept current outfit. Reconnect to finish loading the set.')}</small>}
        </>}
        <button
            type="button"
            class="ui5-wardrobe-toggle"
            data-wardrobe-toggle
            aria-expanded={drawerOpen}
            data-tip={buildTipText({
                title:tr('事务所衣橱与 16 款通用配饰柜','Studio Wardrobe & 16 Accessories'),
                tag:`${unlockedAccCount}/16`,
                note:tr('自由混搭常服 / 学院装 / 首席风衣 / AGI 礼装与 16 款锚点小配饰（零随机推进）','Mix outfit series & 16 universal accessories with 0 simulation RNG cost')
            })}
            onClick={()=>setDrawerOpen(!drawerOpen)}
        >
            <GameGlyph name="wardrobe" size={14}/> <span>{drawerOpen?tr('收起衣橱','Hide'):tr('衣橱配饰','Wardrobe')}</span>
        </button>

        {drawerOpen&&(
            <div class="ui5-wardrobe-drawer" role="region" aria-label={tr('衣橱与配饰陈列柜','Wardrobe & accessories')}>
                <div class="ui5-wardrobe-outfits" role="group" aria-label={tr('时装系列','Outfit series')}>
                    {availableOutfits.map(series=>{
                        const unlocked=isOutfitUnlocked(view,id,series);
                        const meta=OUTFIT_SERIES_META[series];
                        const selected=activeOutfit===series;
                        return (
                            <button
                                key={series}
                                type="button"
                                class={`ui5-outfit-pill${selected?' is-selected':''}`}
                                data-wardrobe-outfit={series}
                                aria-pressed={selected}
                                disabled={locked||!unlocked||status==='wait'}
                                data-tip={buildTipText({
                                    title:tr(meta.nameZh,meta.nameEn),
                                    tag:selected?tr('穿戴中','Equipped'):unlocked?tr('已解锁','Unlocked'):tr('未解锁','Locked'),
                                    note:tr(`${meta.flavorZh} ${meta.hintZh}`,`${meta.flavorEn} ${meta.hintEn}`)
                                })}
                                onClick={()=>void pickOutfitSeries(series)}
                            >
                                <span>{tr(meta.nameZh,meta.nameEn)}</span>
                            </button>
                        );
                    })}
                </div>

                <div class="ui5-wardrobe-accessories" role="group" aria-label={tr('通用小配饰','Universal accessories')}>
                    <button
                        type="button"
                        class={`ui5-acc-tile${activeAcc===null?' is-selected':''}`}
                        data-wardrobe-accessory="none"
                        aria-pressed={activeAcc===null}
                        disabled={locked}
                        data-tip={buildTipText({
                            title:tr('不佩戴配饰','No Accessory'),
                            note:tr('恢复角色纯净原版外观','Clear equipped universal accessory')
                        })}
                        onClick={()=>void pickAccessory(null)}
                    >
                        <span>∅</span>
                        <small>{tr('无','None')}</small>
                    </button>
                    {UNIVERSAL_ACCESSORY_META.map(acc=>{
                        const unlocked=isAccessoryUnlocked(view,acc.id);
                        const selected=activeAcc===acc.id;
                        return (
                            <button
                                key={acc.id}
                                type="button"
                                class={`ui5-acc-tile${selected?' is-selected':''}${!unlocked?' is-locked':''}`}
                                data-wardrobe-accessory={acc.id}
                                aria-pressed={selected}
                                disabled={locked||!unlocked}
                                data-tip={buildTipText({
                                    title:tr(acc.nameZh,acc.nameEn),
                                    tag:selected?tr('佩戴中','Equipped'):unlocked?tr('可佩戴','Ready'):tr('待解锁','Locked'),
                                    note:tr(`${acc.flavorZh} ${acc.unlockHintZh}`,`${acc.flavorEn} ${acc.unlockHintEn}`)
                                })}
                                onClick={()=>void pickAccessory(acc.id)}
                            >
                                <AccessorySvgBadge id={acc.id} size={24}/>
                                <small>{tr(acc.nameZh,acc.nameEn)}</small>
                            </button>
                        );
                    })}
                </div>
            </div>
        )}
    </section>;
}
