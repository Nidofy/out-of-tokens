import {sceneBackground} from './scene-background.js';
import {visualReviewEnabled} from './visual-review.js';
import {Application,Assets,Container,Graphics,Sprite,Text,Texture,WebGLRenderer,loadEnvironmentExtensions} from 'pixi.js';
import 'pixi.js/unsafe-eval';
import {isLiquid,seasonAt} from 'oot-core';
import type {CapacityExplanation,GameView} from 'oot-platform';
import {MapleChibiRig,PaperDollRigAdapter} from './art/maple-chibi-rig.js';
import {visibleOnDuty} from './art/appearance.js';
import {isFlagshipVersion} from './art/portrait-resolver.js';
import {castPosters as characterPosters} from './character-profiles.js';
import {loadChibiFxBundle,loadMapleChibiRig,resolveActorChibiRigTarget,shouldUseChibiRig,warmChibiAssets} from './art/chibi-loader.js';
import {resolveActorBrain} from './art/actor-brain.js';
import type {CharacterVisualRig,Facing,PoiKind} from './art/chibi-types.js';
import {loadVillageCharacter,characterHeight} from './village-characters.js';
import {reactionFor} from './scene-layout.js';
import {createCameraPresenter,officeCamera,clampZoom,clampOfficePan,zoomOfficeCamera,defaultCameraPan,slotPoint,actorPlacements,actorOutsideFrame,workFurnitureHitArea,separateOfficeLabels,syncWorkstationTarget,stepWorkstationTrajectory} from './office-scene-spec.js';
import type {CameraPan,CameraZone,OfficeFocus,WorkstationMotionState,WorkstationStage} from './office-scene-spec.js';
import {bakeOfficeNavGrid,extractOfficePois,findNavPath,pickRoamTarget} from './office-nav.js';
import type {NavPoint,OfficeNavGrid,OfficePoi} from './office-nav.js';
import {actorHitArea,furnitureHitArea,meetingHitArea} from './office-hit-area.js';
import {names} from './presentation.js';
import {sceneArt} from './studio-ui.js';
import {stepDampedCamera} from './ui2-logic.js';
import type {CameraTargetValues} from './ui2-logic.js';
import {fnvHash} from './living-adapter.js';
import {drawDeskTrinketPixi} from './art/desk-trinkets.js';
import {
 peekActorDrag,
 publishWorkshopDecorTap,
 publishWorkstationScreenAnchors,
 startActorDragGesture,
 subscribeWorkshopDecorTap,
 subscribeWorkstationSitBounce,
 type WorkstationScreenAnchor
} from './office-drag-dispatch.js';
import {
 extractEarnedTrophies,
 resolveActorAccessory,
 resolveActorOutfitSeries,
 resolveEffectiveFurnitureEra,
 subscribeUi5Wardrobe
} from './ui5-domain-bridge.js';
import {playFoley,readAudioPrefs} from './audio-foley.js';
import {decorPropArt} from './furniture-art.js';
import {
 ClickableDecorProp,
 FurnitureDynamicFx,
 decorPlacementsForScene,
 furnitureTintFor,
 isLegacyFurnitureFallbackActive,
 resolveFurnitureLayerUrl,
 resolveServerLoadLevel,
 warmModernFurnitureAssets
} from './art/furniture-rig.js';
import {loadUi5ArtCatalog, peekUi5ArtCatalog, resolveUi5EraFurnitureArt, resolveUi5WorldArt, subscribeUi5Catalog} from './art/ui5-art-loader.js';

const pixiEnvReady=typeof window!=='undefined'&&WebGLRenderer?loadEnvironmentExtensions(false):Promise.resolve();

export type ActorHeadAnchor={x:number;y:number;visible:boolean};

export interface StageSynergyAnchor {
 id:string;
 x:number;
 y:number;
 kind:'pair'|'whitenoise'|'thermal';
 active:boolean;
 labelZh:string;
 labelEn:string;
 titleZh:string;
 titleEn:string;
 detailZh:string;
 detailEn:string;
}

export interface StageOverlayMeta {
 board:{x:number;y:number;visible:boolean}|null;
 synergies:StageSynergyAnchor[];
 hoveredActor?:{id:string;x:number;y:number}|null|undefined;
}

export interface SceneWalkerSpawnState extends WorkstationMotionState {
 id:string;
}

const WORK_DESK_KINDS=new Set(['basic','standard','dual-coder','focus-pod','ergo-creative']);

export {subscribeWorkshopDecorTap};

/**
 * UI 5.0 2.5D Three-Layer Depth Parallax Transform Solver (`0.85× / 1.00× / 1.14×`).
 * Under `?motion=still` (or `prefers-reduced-motion: reduce`), parallax differential locks to `1.00×`
 * so zero differential drift occurs while preserving full scene legibility.
 */
export function computeWorkshopParallaxTransforms(
 cam:{x:number;y:number;scale:number},
 still:boolean,
 chapter=0
){
 const centerOffsetX=cam.x;
 const centerOffsetY=cam.y;
 const backFactor=still?1.0:0.85;
 const foreFactor=still?1.0:1.14;
 const polishedFloor=chapter>=2;
 return {
  back:{
   factor:backFactor,
   x:Math.round(centerOffsetX*backFactor*100)/100,
   y:Math.round(centerOffsetY*backFactor*100)/100,
   scale:cam.scale
  },
  mid:{
   factor:1.0,
   x:cam.x,
   y:cam.y,
   scale:cam.scale
  },
  fore:{
   factor:foreFactor,
   x:Math.round(centerOffsetX*foreFactor*100)/100,
   y:Math.round(centerOffsetY*foreFactor*100)/100,
   scale:cam.scale
  },
  planarReflectionAlpha:polishedFloor?0.11:0
 };
}

export function parseThemeHexColor(hex:string|undefined,fallback=0xd4a359):number{
 if(!hex||!/^#[0-9a-fA-F]{6}$/.test(hex))return fallback;
 return Number.parseInt(hex.slice(1),16);
}

function scaleRgbTint(rgb:number,factor:number):number{
 const r=Math.max(0,Math.min(255,Math.round(((rgb>>16)&0xff)*factor)));
 const g=Math.max(0,Math.min(255,Math.round(((rgb>>8)&0xff)*factor)));
 const b=Math.max(0,Math.min(255,Math.round((rgb&0xff)*factor)));
 return (r<<16)|(g<<8)|b;
}

/**
 * UI 4.0 Craft 3.1: De-cluttered workshop floor nameplate visibility policy.
 * Dark text pills are hidden by default (`false`, showing only soft character-colored foot aura rings)
 * and smoothly reveal on pointer hover, drawer squad hover, open radial ring, Alt-key peek, or accessibility toggle.
 */
export function shouldRevealWalkerNameplate(params:{
 actorId:string;
 pointerHoveredActorId:string|null;
 highlightActorId:string|null;
 radialActorId?:string|null|undefined;
 altPeek:boolean;
 alwaysShowNameplates:boolean;
}):boolean{
 if(params.alwaysShowNameplates||params.altPeek)return true;
 return (
  params.pointerHoveredActorId===params.actorId||
  params.highlightActorId===params.actorId||
  params.radialActorId===params.actorId
 );
}

/**
 * UI 4.0 Craft 3.2: Differential nighttime desk monitor rim-lighting & unoccupied desk power-off dimming (`-18%`).
 */
export function computeDeskNightLighting(params:{
 night:boolean;
 occupied:boolean;
 kind:string;
 baseTint:number;
}):{deskTint:number;monitorGlowColor:number|null;monitorGlowAlpha:number}{
 if(!params.night||!WORK_DESK_KINDS.has(params.kind)){
  return {deskTint:params.baseTint,monitorGlowColor:null,monitorGlowAlpha:0};
 }
 if(params.occupied){
  const glowColor=
   params.kind==='dual-coder'?0x60a5fa
   :params.kind==='ergo-creative'?0xc084fc
   :params.kind==='focus-pod'?0x38bdf8
   :0xfbbf24;
  return {
   deskTint:params.baseTint,
   monitorGlowColor:glowColor,
   monitorGlowAlpha:0.24
  };
 }
 // Empty desk at night powers off its screen and dims 18%
 return {
  deskTint:scaleRgbTint(params.baseTint,0.82),
  monitorGlowColor:null,
  monitorGlowAlpha:0
 };
}

/**
 * UI 4.0 Craft 3.2: Pure deterministic daytime volumetric sunbeam & M7 4-season window particle descriptor.
 * Consumes 0 `state.rng` — purely derived from `absoluteSlot` and `still`.
 */
export function computeWorkshopAtmosphereSpec(absoluteSlot:number,still:boolean){
 const period=absoluteSlot%4;
 const night=period>=2;
 const season=seasonAt(absoluteSlot);
 const seasonIdx=((Number(season)%4)+4)%4;
 const sunbeamColor=period===0?0xfff6d6:0xffdf9e;
 const sunbeamAlpha=night?0:(period===0?0.085:0.11);
 const sunbeamSkewX=period===0?-180:-250;
 const sunbeamCount=night?0:2;
 const dustCount=!night&&!still?24:0;
 const seasonColor=
  seasonIdx===0?0xfbcfe8
  :seasonIdx===1?0xbef264
  :seasonIdx===2?0xfde047
  :0xe0f2fe;
 const seasonParticleCount=!still?14:0;
 return {
  night,
  isDaytime:!night,
  season,
  seasonIdx,
  sunbeamColor,
  sunbeamAlpha,
  sunbeamSkewX,
  sunbeamCount,
  dustCount,
  dustMoteCount:dustCount,
  seasonColor,
  seasonParticleCount,
  seasonalParticleCount:seasonParticleCount
 };
}

/**
 * Computes the live stage camera transform, applying a smooth `-10.5%` horizontal
 * centering shift when the right-side 60:40 Tactical Drawer is open on desktop/landscape (`>= 680px`),
 * keeping `office-scene-spec.ts` `officeCamera(...)` untouched.
 */
export function computeStageCamera(
 width:number,
 height:number,
 zone:CameraZone,
 focus:OfficeFocus=null,
 zoom=1,
 pan:CameraPan=defaultCameraPan,
 chapter=0,
 drawerOpen=false,
 layout=false
){
 const base=officeCamera(width,height,layout?'overview':zone,focus,layout?1:zoom,layout?defaultCameraPan:pan,chapter);
 if(!drawerOpen||layout||focus||zone!=='overview')return base;
 if(width<680){
  // Mobile portrait (<680px): bottom 54dvh drawer covers lower screen; lift camera so working desks & teammates center in top window
  const px=Number.isFinite(pan?.x)?pan.x:0;
  const py=Number.isFinite(pan?.y)?pan.y:0;
  const minX=width-1920*base.scale;
  const minY=height-1080*base.scale-Math.round(height*0.30);
  const clamp=(n:number,min:number)=>Math.max(min,Math.min(0,n));
  return {
   scale:base.scale,
   x:clamp(base.x+px,minX),
   y:clamp(base.y-Math.round(height*0.24)+py,minY),
   clip:base.clip
  };
 }
 const boostedScale=base.scale*1.105;
 const minX=width-1920*boostedScale;
 const minY=height-1080*boostedScale;
 const clamp=(n:number,min:number)=>Math.max(min,Math.min(0,n));
 const px=Number.isFinite(pan?.x)?pan.x:0;
 const py=Number.isFinite(pan?.y)?pan.y:0;
 const shiftedX=clamp(base.x-Math.round(width*0.105)+px,minX);
 const shiftedY=clamp(height-1080*boostedScale+py,minY);
 return {
  scale:boostedScale,
  x:shiftedX,
  y:shiftedY,
  clip:base.clip
 };
}

/**
 * Shared deterministic initial/scene-switch walker position resolver (`M7-REV-P2-01` / `VG-07`).
 */
export function resolveSceneWalkerSnapPositions(
 existing:Map<string,SceneWalkerSpawnState>,
 view:GameView,
 prevScene:string,
 still:boolean
):{scene:string;sceneSwitched:boolean;activeIds:string[]}{
 const scene=view.campaign?.scene??'workshop';
 const sceneSwitched=scene!==prevScene;
 const members=view.actors.filter(a=>a.location===scene&&visibleOnDuty(view,a.id));
 const placements=actorPlacements(view);
 const placedCoords:{x:number;y:number}[]=[];

 for(const a of members){
  const placement=placements.find(p=>p.id===a.id)!;
  let w=existing.get(a.id);
  const isNew=!w;
  if(!w){
   w={
    id:a.id,
    stage:'idle',
    station:null,
    x:placement.x,
    y:placement.y,
    bx:placement.x,
    by:placement.y,
    tx:placement.x,
    ty:placement.y,
    zone:placement.zone,
    activity:placement.activity,
    arrived:1
   };
   existing.set(a.id,w);
  }
  const snapInstant=still||sceneSwitched||isNew;
  let effectivePlacement=placement;
  if(snapInstant){
   let px=placement.x,py=placement.y;
   let stepAttempt=0;
   while(placedCoords.some(o=>Math.hypot(o.x-px,o.y-py)<56)&&stepAttempt<16){
    stepAttempt++;
    const dir=stepAttempt%2===1?1:-1;
    const mag=Math.ceil(stepAttempt/2)*68;
    const candX=Math.max(150,Math.min(1790,placement.x+dir*mag));
    const candY=stepAttempt>6?Math.max(540,Math.min(980,placement.y+((stepAttempt%3)-1)*72)):placement.y;
    px=candX;
    py=candY;
   }
   effectivePlacement={...placement,x:px,y:py};
  }
  syncWorkstationTarget(w,effectivePlacement,snapInstant);
  placedCoords.push({x:w.x,y:w.y});
 }
 return {scene,sceneSwitched,activeIds:members.map(m=>m.id)};
}

type Walker=WorkstationMotionState&{
 root:Container;shadow:Graphics;auraRing:Graphics;rig?:CharacterVisualRig;requested?:string;lastLook?:string;fallback?:Graphics;
 badge:Container;badgeBg:Graphics;tag:Text;lastTag:string;lastTone:number;badgeAlpha:number;
 id:string;stage:WorkstationStage;height:number;
 facing:Facing;walkingBack:boolean;path:NavPoint[];poiId:string|null;poiKind:PoiKind;poiFacing:Facing;socialPartnerId:string|null;lastPrimaryFx:string|null;nextRoamAt:number;
};

export function warmWorkshopAssets(view:GameView){
 const scene=view.campaign?.scene??'workshop';
 warmChibiAssets(view);
 for(const a of view.actors)if(a.location===scene&&!shouldUseChibiRig(a.id))void loadVillageCharacter(a.id).catch(()=>{});
 warmModernFurnitureAssets(view);
}

export async function createWorkshop(host:HTMLElement,onSelect:(id:string)=>void,onFurniture?: (id:string)=>void,onPresence?:(ids:string[])=>void,onCamera?:(next:{zoom:number;pan:CameraPan;clearFocus?:boolean|undefined})=>void,onAnchors?:(anchors:Record<string,ActorHeadAnchor>)=>void,initialView?:GameView,onStageMeta?:(meta:StageOverlayMeta)=>void){
 const background=sceneBackground(host);
 await pixiEnvReady;
 if(initialView){
  const s0=initialView.campaign?.scene??'workshop',c0=initialView.campaign?.chapter??0,n0=initialView.absoluteSlot%4>=2;
  background.set(sceneArt(s0,c0,n0),n0);
  warmWorkshopAssets(initialView);
 }
 const app=new Application();await app.init({resizeTo:host,backgroundAlpha:0,antialias:true,resolution:Math.min(devicePixelRatio||1,2),autoDensity:true,preference:'webgl'});host.appendChild(app.canvas);app.canvas.setAttribute('aria-hidden','true');app.canvas.style.touchAction='none';
 const world=new Container(),labels=new Container();
 const backParallaxContainer=new Container(),foreParallaxContainer=new Container();
 const skyboxGfx=new Graphics(),foreDecorGfx=new Graphics();
 const shelf=new Container();
 const contactAoLayer=new Graphics(),planarReflectionLayer=new Graphics(),curioShelfLayer=new Graphics(),deskTrinketLayer=new Graphics();
 const synergyLayer=new Graphics(),highlightRing=new Graphics(),pulseRing=new Graphics();
 const seasonParticleLayer=new Graphics(),monitorLightLayer=new Graphics(),ambientLightLayer=new Graphics();
 backParallaxContainer.eventMode='none';
 foreParallaxContainer.eventMode='none';
 skyboxGfx.eventMode='none';
 foreDecorGfx.eventMode='none';
 backParallaxContainer.addChild(skyboxGfx);
 foreParallaxContainer.addChild(foreDecorGfx);
 world.sortableChildren=true;
 contactAoLayer.zIndex=4;
 planarReflectionLayer.zIndex=6;
 // Graphics draws the board and fallbacks. Sprites must be siblings, never children of Graphics.
 shelf.addChild(curioShelfLayer);
 shelf.zIndex=10;
 shelf.eventMode='none';
 synergyLayer.zIndex=11;
 highlightRing.zIndex=12;
 monitorLightLayer.zIndex=14;
 seasonParticleLayer.zIndex=16;
 deskTrinketLayer.zIndex=1850;
 ambientLightLayer.zIndex=2400;
 contactAoLayer.eventMode='none';
 planarReflectionLayer.eventMode='none';
 curioShelfLayer.eventMode='none';
 deskTrinketLayer.eventMode='none';
 seasonParticleLayer.eventMode='none';
 monitorLightLayer.eventMode='none';
 ambientLightLayer.eventMode='none';
 world.addChild(contactAoLayer,planarReflectionLayer,shelf,synergyLayer,highlightRing,pulseRing,seasonParticleLayer,monitorLightLayer,deskTrinketLayer,ambientLightLayer);
 app.stage.addChild(backParallaxContainer,world,foreParallaxContainer,labels);

 let latest:GameView|undefined,latestCapacity:Readonly<Record<string,CapacityExplanation>>|undefined,english=false,dead=false,paused=false,elapsed=0,zone:CameraZone='overview',zoom=1,pan:CameraPan=defaultCameraPan,size='',layout=false,lastScene='',layoutFocus:OfficeFocus=null,drawerOpen=false,highlightActorId:string|null=null,radialActorId:string|null=null,alwaysShowNameplates=false,pointerHoveredActorId:string|null=null,altPeek=false,gestureMoved=false,suppressTapUntil=0,pinchDist=0;
 let camDisplay:CameraTargetValues|null=null,camBypass=true,syncedOnce=false,syncQueued=false,pulseTimer=0,pulseTarget:{x:number;y:number}|null=null,lastAnchorEmit=0,anchorDirty=true,lastStageMetaKey='';
 const inputAbort=new AbortController(),sig={signal:inputAbort.signal},pointers=new Map<number,{startX:number;startY:number;x:number;y:number}>();
 const fixed=visualReviewEnabled?Number(new URLSearchParams(location.search).get('animation-time')??NaN):NaN;
 let lastPresence='';
 let ui5FurnitureEra: 'garage' | 'studio' | 'agi'='garage';
 const ornaments=new Map<string,Sprite>();
 const fallbackLayers=new Set<string>();
 const objects=new Map<string,{material:string;backKey:string|null;frontKey:string|null;back:Container;front:Container;backSprite?:Sprite|undefined;frontSprite?:Sprite|undefined;hasBack:boolean;hasFront:boolean;fx:FurnitureDynamicFx;kind:string;slot:string}>(),walkers=new Map<string,Walker>(),textures=new Map<string,Texture>(),requested=new Set<string>(),workHits=new Map<string,ReturnType<typeof workFurnitureHitArea>>();
 const decorProps=new Map<string,{scene:string;prop:ClickableDecorProp}>();
 const decorRequestedScenes=new Set<string>();
 const hitKinds=['dual-coder','ergo-creative','focus-pod','arch-board','espresso-bar','nap-pod','rice-cooker','cat-tree','mini-node','gpu-rack','liquid-rack','quantum-cluster','basic','standard','whiteboard','coffee','sofa','server','dining','reading'];
 let navKey='',navGrid:OfficeNavGrid=bakeOfficeNavGrid([]),officePois:OfficePoi[]=[];

 function ensureSceneDecor(scene:string){
  if(decorRequestedScenes.has(scene)||isLegacyFurnitureFallbackActive())return;
  decorRequestedScenes.add(scene);
  const placements=decorPlacementsForScene(scene);
  void loadChibiFxBundle().catch(()=>undefined).then(fxBundle=>{
   if(dead)return;
   for(const spec of placements){
    const mapKey=`${scene}:${spec.id}`;
    void Assets.load<Texture>(decorPropArt(spec.id)).then(tex=>{
     if(dead||decorProps.has(mapKey))return;
     const prop=new ClickableDecorProp(spec,tex,fxBundle,tapped=>{
      if(gestureMoved||performance.now()<suppressTapUntil)return false;
      playFoley(tapped.foley,readAudioPrefs().sfx);
      publishWorkshopDecorTap(tapped.id);
      return true;
     });
     prop.root.visible=(latest?.campaign?.scene??'workshop')===scene;
     decorProps.set(mapKey,{scene,prop});
     world.addChild(prop.root);
     queueSync();
    }).catch(()=>{});
   }
  });
 }

 function mountActorRig(target:Walker,id:string,rigUrl?:string,fallbackActorId?:string){
  if(target.requested===id)return;
  target.requested=id;
  if(target.lastLook===id&&target.rig)return;
  const pending=()=>!dead&&target.requested===id;
  const install=(rig:CharacterVisualRig)=>{
   if(!pending()){rig.destroy();return;}
   target.rig?.destroy();
   target.fallback?.destroy();
   delete target.fallback;
   target.rig=rig;
   target.lastLook=id;
   target.root.addChild(rig.root);
   queueSync();
  };
  const standIn=()=>{
   if(!pending())return;
   if(!target.rig&&!target.fallback){
    target.fallback=new Graphics().roundRect(-35,-85,70,84,23).fill(0x56887d).circle(0,-103,42).fill(0xf0d5ac)
     .circle(-11,-103,4).fill(0x304048).circle(11,-103,4).fill(0x304048);
    target.root.addChild(target.fallback);
   }
   const retry=()=>{if(pending()){delete target.requested;mountActorRig(target,id,rigUrl,fallbackActorId);}};
   window.addEventListener('online',retry,{once:true,signal:inputAbort.signal});
   queueSync();
  };
  const baseActor=fallbackActorId??id;
  if(shouldUseChibiRig(baseActor)){
   const primaryLoad=loadMapleChibiRig(id,rigUrl).catch(err=>{
    if(id!==baseActor)return loadMapleChibiRig(baseActor);
    throw err;
   });
   void Promise.all([primaryLoad,loadChibiFxBundle()]).then(([chibi,fx])=>{
    if(pending())install(new MapleChibiRig(chibi.data,chibi.textures,fx));
   }).catch(standIn);
  }else{
   void loadVillageCharacter(baseActor).then(rig=>{
    if(pending())install(new PaperDollRigAdapter(rig.character,rig.textures));
   }).catch(standIn);
  }
 }

 function ensureNav(scene:string,chapter:number,items:readonly {id:string;kind:string;slot:string|null}[]){
  const nextKey=`${scene}:${chapter}:${items.filter(i=>i.slot).map(i=>`${i.id}:${i.kind}:${i.slot}`).join(',')}`;
  if(nextKey===navKey)return;
  navKey=nextKey;
  const obstacles=items.filter(i=>i.slot).map(i=>({kind:i.kind,...slotPoint(i.slot!,chapter)}));
  navGrid=bakeOfficeNavGrid(obstacles);
  officePois=extractOfficePois(items,chapter,scene);
 }

 function ensureWorkHit(key:string,t:Texture){
  let hit=workHits.get(key);
  if(!hit){const canvas=document.createElement('canvas');canvas.width=280;canvas.height=240;const context=canvas.getContext('2d')!;context.drawImage(t.source.resource as CanvasImageSource,0,0,280,240);hit=workFurnitureHitArea(context.getImageData(0,0,280,240).data);workHits.set(key,hit);}
  return hit;
 }
 function mountFurniture(node:Container,t:Texture,key:string,kind:string):Sprite{
  const sprite=new Sprite(t);sprite.position.set(-140,-200);sprite.width=280;sprite.height=240;node.addChildAt(sprite,0);
  if(hitKinds.includes(kind))node.hitArea=workHits.get(key)??{contains(x:number,y:number){if(x<-140||x>=140||y<-200||y>=40)return false;const hit=ensureWorkHit(key,t);node.hitArea=hit;return hit.contains(x,y);}};
  return sprite;
 }
 // The catalog can finish after the first sync. Re-evaluate materials even
 // with a paused ticker, and ignore late textures from an earlier theme.
 void loadUi5ArtCatalog().then(queueSync);
 function ornament(url:string|null,parent:Container,x:number,y:number,width:number,height:number){
  if(!url)return false;
  let sprite=ornaments.get(url);
  if(!sprite){
   const texture=textures.get(url);
   if(!texture){
    if(!requested.has(url)){
     requested.add(url);
     void Assets.load<Texture>(url).then(t=>{
      if(!dead){textures.set(url,t);queueSync();}
     }).catch(()=>{/* The procedural layer remains available offline. */});
    }
    return false;
   }
   sprite=new Sprite(texture);
   sprite.eventMode='none';
   parent.addChild(sprite);
   ornaments.set(url,sprite);
  }
  sprite.visible=true;
  sprite.position.set(x,y);
  sprite.width=width;sprite.height=height;
  return true;
 }
 function furniture(kind:string,layer:'front'|'back'){
  const legacyResolved=resolveFurnitureLayerUrl(kind,layer);
  const ui5Url=resolveUi5EraFurnitureArt(kind,ui5FurnitureEra,layer);
  const resolved=ui5Url?{...legacyResolved,url:ui5Url,isLegacy:false}:legacyResolved;
  const node=new Container();
  if(!resolved)return {node,sprite:undefined as Sprite|undefined,key:null as string|null};
  const key=`${ui5Url?'ui5-'+ui5FurnitureEra:resolved.isLegacy?'svg':'webp'}:${kind}-${layer}`;
  if(!requested.has(key)){
   requested.add(key);
   const fallbackUrl=`./art/office/${kind}-${layer}.svg`;
   const loadTask=Assets.load<Texture>(resolved.url).catch(()=>{
    if(ui5Url&&legacyResolved){
     fallbackLayers.add(key);
     return Assets.load<Texture>(legacyResolved.url);
    }
    return resolved.isLegacy?Promise.reject(Error('SVG_LOAD_FAILED')):Assets.load<Texture>(fallbackUrl);
   });
   void loadTask.then(t=>{
    if(dead)return;
    textures.set(key,t);
    for(const obj of objects.values()){
     if((layer==='back'?obj.backKey:obj.frontKey)!==key)continue;
     const sp=mountFurniture(obj[layer],t,key,kind);
     if(layer==='back')obj.backSprite=sp;else obj.frontSprite=sp;
    }
    queueSync();
   }).catch(()=>{requested.delete(key);});
  }
  const t=textures.get(key);
  const sprite=t?mountFurniture(node,t,key,kind):undefined;
  return {node,sprite,key};
 }

 type RawSynergyWorldPoint = Omit<StageSynergyAnchor,'x'|'y'> & {wx:number;wy:number};
 let rawSynergyPoints:RawSynergyWorldPoint[]=[];

 function quadPoint(p0x:number,p0y:number,cx:number,cy:number,p2x:number,p2y:number,t:number){
  const u=1-t;
  return {
   x:u*u*p0x+2*u*t*cx+t*t*p2x,
   y:u*u*p0y+2*u*t*cy+t*t*p2y
  };
 }

 function drawAtmosphereLayers(v:GameView,scene:string,animTime:number,still:boolean){
  ambientLightLayer.clear();
  seasonParticleLayer.clear();
  if(scene!=='workshop'||layout)return;
  const spec=computeWorkshopAtmosphereSpec(v.absoluteSlot,still);

  // Layer 1: Daytime volumetric diagonal sunbeams + 24 golden dust motes
  if(!spec.night&&spec.sunbeamAlpha>0){
   const beams:[number,number][]= [[180,340],[560,260]];
   for(const [bx,bw] of beams){
    ambientLightLayer
     .poly([
      bx,0,
      bx+bw,0,
      bx+bw-spec.sunbeamSkewX,940,
      bx-spec.sunbeamSkewX,940
     ])
     .fill({color:spec.sunbeamColor,alpha:spec.sunbeamAlpha});
   }
   for(let i=0;i<spec.dustCount;i++){
    const h=fnvHash(`dust:${i}`);
    const baseX=160+(h%1180);
    const baseY=140+((h>>>8)%680);
    const phase=(animTime*(0.24+(i%5)*0.05)+(h%100)/100)%1;
    const dx=Math.sin(phase*Math.PI*2)*22+phase*28;
    const dy=-phase*46;
    const alpha=(0.22+0.55*Math.sin(phase*Math.PI))*0.75;
    ambientLightLayer.circle(baseX+dx,baseY+dy,2.2+(i%3)*0.7).fill({color:0xfff3c4,alpha});
   }
  }

  // Layer 3: M7 4-season window drift micro-particles (`seasonAt(slot)`)
  for(let i=0;i<spec.seasonParticleCount;i++){
   const h=fnvHash(`season:${spec.season}:${i}`);
   const startX=180+(h%1160);
   const speed=0.16+(i%4)*0.04;
   const t=(animTime*speed+(h%100)/100)%1;
   if(spec.seasonIdx===1){
    // Gentle firefly glow near upper windows
    const fx=startX+Math.sin(t*Math.PI*2)*28;
    const fy=120+((h>>>7)%220)+Math.cos(t*Math.PI*2)*16;
    const fa=0.2+0.6*Math.sin(t*Math.PI);
    seasonParticleLayer.circle(fx,fy,3).fill({color:spec.seasonColor,alpha:fa});
   }else{
    const px=startX-t*90+Math.sin(t*Math.PI*3)*14;
    const py=60+t*320;
    const pa=Math.sin(t*Math.PI)*0.72;
    if(spec.seasonIdx===3){
     seasonParticleLayer.circle(px,py,2.8).fill({color:spec.seasonColor,alpha:pa});
    }else{
     seasonParticleLayer.ellipse(px,py,4.6,2.6).fill({color:spec.seasonColor,alpha:pa});
    }
   }
  }
 }

 function drawSynergyFloor(v:GameView,scene:string,chapter:number,animTime=0,still=false){
  synergyLayer.clear();
  rawSynergyPoints=[];
  if(scene!=='workshop'||!v.office||layout)return;
  const items=v.office.items.filter(i=>!!i.slot);
  const reservedByItem=new Map<string,string>();
  for(const [actorId,r] of Object.entries(v.office.reservations))reservedByItem.set(r.item,actorId);

  // 1. Dual-coder row adjacency golden Bezier arcs (+6% synergy — matches `office.ts` `stationDetail`: requires `v.campaign.studio`, same job, non-stalled)
  const hasStudioRules=!!v.campaign?.studio;
  const stalledSet=new Set(v.possibleStops);
  const dualDesks=hasStudioRules
   ?items
     .filter(i=>i.kind==='dual-coder'&&i.slot!.startsWith('work-'))
     .map(i=>{
      const idx=Number(i.slot!.slice(5))-1;
      return {item:i,row:Math.floor(idx/4),col:idx%4,pt:slotPoint(i.slot!,chapter)};
     })
     .sort((a,b)=>a.row-b.row||a.col-b.col)
   :[];
  for(let idx=0;idx<dualDesks.length-1;idx++){
   const cur=dualDesks[idx]!,nxt=dualDesks[idx+1]!;
   if(cur.row===nxt.row&&nxt.col-cur.col===1){
    const occA=reservedByItem.get(cur.item.id),occB=reservedByItem.get(nxt.item.id);
    const resA=occA?v.office.reservations[occA]:undefined;
    const resB=occB?v.office.reservations[occB]:undefined;
    const sameJob=!!resA&&!!resB&&resA.job===resB.job;
    const bothActive=!!occA&&!!occB&&sameJob&&!stalledSet.has(occA)&&!stalledSet.has(occB);
    const p0x=cur.pt.x+32,p0y=cur.pt.y+6,p2x=nxt.pt.x-32,p2y=nxt.pt.y+6;
    const midX=(cur.pt.x+nxt.pt.x)/2,midY=cur.pt.y+28;
    synergyLayer
     .moveTo(p0x,p0y)
     .quadraticCurveTo(midX,midY,p2x,p2y)
     .stroke({color:0xfbbf24,width:bothActive?3.4:2,alpha:bothActive?0.72:0.26});
    const pulseT=still?0.5:((animTime*0.52+idx*0.33)%1);
    const bead=quadPoint(p0x,p0y,midX,midY,p2x,p2y,pulseT);
    synergyLayer.circle(bead.x,bead.y,bothActive?5.5:3.6).fill({color:0xfef08a,alpha:bothActive?0.94:0.38});
    const pairLabel=bothActive
     ?`${names[occA!]??occA} × ${names[occB!]??occB}`
     :`#${cur.item.slot!.slice(5)} × #${nxt.item.slot!.slice(5)}`;
    rawSynergyPoints.push({
     id:`pair:${cur.item.slot}:${nxt.item.slot}`,
     wx:midX,
     wy:midY-8,
     kind:'pair',
     active:bothActive,
     labelZh:bothActive?'✦ +6%':'◇ 联排席',
     labelEn:bothActive?'✦ +6%':'◇ Pair',
     titleZh:'双屏联排空间协同',
     titleEn:'Dual-Coder Row Synergy',
     detailZh:bothActive
      ?`${pairLabel} · 同单并肩在岗，双屏联排产出 +6% 已生效`
      :`${pairLabel} · 需两名伙伴同单并肩执行方可激活 +6% 加成`,
     detailEn:bothActive
      ?`${pairLabel} · Working together on the same job (+6% active)`
      :`${pairLabel} · Assign two teammates to the same job here for +6%`
    });
   }
  }

  // 2. Server rack -> Column-4 desk thermal / GLM white-noise resonance arcs (matches `office.ts` `soundSource` & `focus-pod` exclusion)
  if(hasStudioRules){
   const whiteNoiseSet=new Set(v.campaign?.studio?.whiteNoise??[]);
   const col4Desks=items.filter(i=>i.slot?.startsWith('work-')&&i.kind!=='focus-pod'&&Number(i.slot.slice(5))%4===0);
   for(let idx=0;idx<col4Desks.length;idx++){
    const desk=col4Desks[idx]!;
    const order=Number(desk.slot!.slice(5));
    const targetServerSlot=order<=8?'server-1':'server-2';
    const rack=items.find(x=>x.slot===targetServerSlot&&(x.kind==='gpu-rack'||(isLiquid(x.kind)&&whiteNoiseSet.has(x.id))));
    if(!rack)continue;
    const occupant=reservedByItem.get(desk.id);
    if(!occupant)continue;
    const isGlm=occupant==='glm';
    if(!isGlm&&rack.kind!=='gpu-rack')continue;
    const dPt=slotPoint(desk.slot!,chapter);
    const rPt=slotPoint(rack.slot!,chapter);
    const p0x=rPt.x-42,p0y=rPt.y-8,p2x=dPt.x+42,p2y=dPt.y-4;
    const midX=(dPt.x+rPt.x)/2,midY=(dPt.y+rPt.y)/2-24;
    synergyLayer
     .moveTo(p0x,p0y)
     .quadraticCurveTo(midX,midY,p2x,p2y)
     .stroke({color:isGlm?0xa855f7:0xf59e0b,width:isGlm?3.4:2.2,alpha:isGlm?0.74:0.4});
    const pulseT=still?0.5:((animTime*0.46+idx*0.29)%1);
    const bead=quadPoint(p0x,p0y,midX,midY,p2x,p2y,pulseT);
    synergyLayer.circle(bead.x,bead.y,isGlm?5.5:4).fill({color:isGlm?0xe9d5ff:0xfde68a,alpha:isGlm?0.92:0.65});
    if(isGlm){
     synergyLayer.circle(dPt.x,dPt.y+6,42).stroke({color:0xc084fc,width:2,alpha:0.52});
    }
    const occName=names[occupant]??occupant;
    rawSynergyPoints.push({
     id:`rack:${desk.slot}`,
     wx:midX,
     wy:midY-6,
     kind:isGlm?'whitenoise':'thermal',
     active:!stalledSet.has(occupant),
     labelZh:isGlm?'♪ +5%':'! 热噪',
     labelEn:isGlm?'♪ +5%':'! Heat',
     titleZh:isGlm?'机柜白噪音心流结界':'机柜风道热噪区',
     titleEn:isGlm?'White-Noise Flow Resonance':'Rack Exhaust Thermal Zone',
     detailZh:isGlm?`${occName} 免疫第 4 列风噪压力并反获 +5% 产出加成`:`${occName} 位于第 4 列风冷机柜旁，每班承受 +3 热噪压力`,
     detailEn:isGlm?`${occName} is stress-immune to rack hum and gains +5% output`:`${occName} sits in Col 4 near air-cooled rack (+3 shift stress)`
    });
   }
  }
 }

 const presentCamera=createCameraPresenter(values=>{
  const stillNow=isSceneStill();
  const chapterNow=latest?.campaign?.chapter??0;
  const p25d=computeWorkshopParallaxTransforms(values,stillNow,chapterNow);
  backParallaxContainer.position.set(p25d.back.x,p25d.back.y);
  backParallaxContainer.scale.set(p25d.back.scale);
  world.position.set(p25d.mid.x,p25d.mid.y);
  world.scale.set(p25d.mid.scale);
  foreParallaxContainer.position.set(p25d.fore.x,p25d.fore.y);
  foreParallaxContainer.scale.set(p25d.fore.scale);
  host.style.backgroundSize=`${1920*values.scale}px ${1080*values.scale}px`;
  host.style.backgroundPosition=`${values.x}px ${values.y}px`;
  host.style.backgroundRepeat='no-repeat';
 });

 function draw25DDioramaLayers(v:GameView,scene:string,chapter:number,still:boolean){
  skyboxGfx.clear();
  contactAoLayer.clear();
  planarReflectionLayer.clear();
  curioShelfLayer.clear();
  deskTrinketLayer.clear();
  foreDecorGfx.clear();
  for(const sprite of ornaments.values())sprite.visible=false;
  ui5FurnitureEra=resolveEffectiveFurnitureEra(v);
  if(scene!=='workshop'||layout)return;

  const period=v.absoluteSlot%4,era=ui5FurnitureEra;

  // 1. L-Back (0.85x): 4-Period Window Skybox Skyline Glow
  const skyColor=
   period===0?0xbae6fd
   :period===1?0xfde68a
   :period===2?0xfda4af
   :0x1e293b;
  const horizonColor=
   period===0?0xfef3c7
   :period===1?0xfbbf24
   :period===2?0x818cf8
   :0x38bdf8;
  for(const wx of [220,620,1020]){
   skyboxGfx
    .roundRect(wx,52,250,136,12)
    .fill({color:skyColor,alpha:period>=2?0.22:0.16})
    .roundRect(wx+8,136,234,44,6)
    .fill({color:horizonColor,alpha:0.15});
   // Distant city skyline silhouette inside window
   skyboxGfx
    .rect(wx+22,126,28,54)
    .rect(wx+58,112,34,68)
    .rect(wx+102,132,26,48)
    .rect(wx+144,104,38,76)
    .rect(wx+190,122,30,58)
    .fill({color:period>=2?0x0f172a:0x785c38,alpha:0.16});
  }

  // 2. Back-Wall Dynamic 5-Trophy & Souvenir Curio Shelf (博古架)
  const trophies=extractEarnedTrophies(v);
  const allCups=['bridge','tron','soccer','tactics','boss'] as const;
  const shelfX=0,shelfY=0,shelfW=264,shelfH=86;
  // Keep the trophy row on the wall below the task tracker in tall portraits.
  // On short phones the free strip is beside Locations, above the tracker.
  const {width,height}=app.screen;
  const phone=width<860&&height>width,compact=phone&&height<760;
  const unit=Math.max(1,height)/1080;
  const factor=compact?Math.min(1,Math.max(1,width-198)/(shelfW*unit),40/(shelfH*unit)):1;
  shelf.scale.set(factor);
  shelf.position.set(compact?960+(width/2-8)/unit-shelfW*factor:phone?828:756,
   compact?114/unit:phone?Math.max(258,Math.ceil(260/unit)):206);
  curioShelfLayer
   .roundRect(shelfX,shelfY,shelfW,shelfH,8)
   .fill({color:0x2b1c12,alpha:0.86})
   .stroke({color:0xc89b54,width:2,alpha:0.85})
   .moveTo(shelfX+8,shelfY+46)
   .lineTo(shelfX+shelfW-8,shelfY+46)
   .stroke({color:0x8c6239,width:2});
  allCups.forEach((cupId,idx)=>{
   const cx=shelfX+30+idx*46;
   const cy=shelfY+32;
   const earned=trophies.earnedCups.includes(cupId);
   if(earned){
    const textureId=cupId==='boss'?'wulin':cupId;
    if(ornament('./art/arena/trophies/trophy-'+textureId+'.webp',shelf,cx-21,shelfY+3,42,42))return;
    curioShelfLayer
     .rect(cx-6,cy+6,12,4).fill(0x78350f)
     .moveTo(cx,cy+6).lineTo(cx,cy+1).stroke({color:0xf59e0b,width:2.4})
     .poly([cx-8,cy-9,cx+8,cy-9,cx+5,cy+1,cx-5,cy+1]).fill(0xfbbf24)
     .stroke({color:0xfef3c7,width:1});
   }else{
    curioShelfLayer
     .rect(cx-5,cy+6,10,3).fill({color:0x57412d,alpha:0.55})
     .poly([cx-6,cy-7,cx+6,cy-7,cx+4,cy+1,cx-4,cy+1]).fill({color:0x57412d,alpha:0.35});
   }
  });
  if(trophies.hasAurora){
   curioShelfLayer.roundRect(shelfX+24,shelfY+56,22,20,4).fill(0x38bdf8).stroke({color:0xfde047,width:1.5});
  }
  if(trophies.hasIronBasin){
   curioShelfLayer.ellipse(shelfX+72,shelfY+68,12,6).fill(0x94a3b8).stroke({color:0x475569,width:1.2});
  }

  // 3. L-Mid (1.00x): Dual-Layer Contact AO, Polished Floor 11% Reflections, Era Accents & 26 Desk Trinkets
  const items=(v.office?.items??[]).filter(i=>!!i.slot);
  const reflectionAlpha=(chapter>=2||era!=='garage')?0.11:0;
  const actorByItemId=new Map<string,string>();
  const actorBySlot=new Map<string,string>();
  for(const [aid,rel] of Object.entries(v.campaign?.relations??{})){
   if(rel?.preferredSlot)actorBySlot.set(rel.preferredSlot,aid);
  }
  for(const [aid,res] of Object.entries(v.office?.reservations??{})){
   actorByItemId.set(res.item,aid);
  }

  for(const item of items){
   const pt=slotPoint(item.slot!,chapter);
   // Outer soft penumbra + inner tight contact AO
   contactAoLayer
    .ellipse(pt.x,pt.y+6,112,26)
    .fill({color:0x1c120a,alpha:0.10})
    .ellipse(pt.x,pt.y+4,78,15)
    .fill({color:0x140c06,alpha:0.20});

   if(era==='agi'&&WORK_DESK_KINDS.has(item.kind)){
    contactAoLayer
     .ellipse(pt.x,pt.y+5,88,18)
     .stroke({color:0x38bdf8,width:1.6,alpha:0.32});
   }

   // Polished floor 11% soft planar reflection pool
   if(reflectionAlpha>0){
    const reflColor=era==='agi'?0xbae6fd:era==='studio'?0xfde68a:0xe7d5b8;
    planarReflectionLayer
     .ellipse(pt.x,pt.y+28,74,22)
     .fill({color:reflColor,alpha:reflectionAlpha});
   }

   // 26 Character-signature soul trinket on pinned or reserved workstation corner
   if(WORK_DESK_KINDS.has(item.kind)){
    const ownerId=actorByItemId.get(item.id)??actorBySlot.get(item.slot!);
    if(ownerId){
     drawDeskTrinketPixi(deskTrinketLayer,ownerId,pt.x+56,pt.y-52);
    }
   }
  }

  // 4. L-Fore (1.14x): Foreground Out-of-Focus Pendant Lamps & Botanical Monstera Frame
  const foreground=(name:string)=>ornament(resolveUi5WorldArt('fg-'+name),foreParallaxContainer,0,0,1920,1080);
  const lamps=foreground(era==='agi'?'agi-light-arch':'brass-pendant-lamps');
  if(!lamps)for(const lx of [340,960,1540]){
   foreDecorGfx
    .moveTo(lx,-20).lineTo(lx,26).stroke({color:0x26170c,width:3,alpha:0.42})
    .poly([lx-34,48,lx+34,48,lx+18,24,lx-18,24]).fill({color:0x3b2415,alpha:0.46})
    .ellipse(lx,52,44,14).fill({color:0xfde68a,alpha:still?0.10:0.15});
  }
  // Soft foreground corner foliage silhouettes
  if(!foreground('pothos-canopy'))foreDecorGfx
   .ellipse(24,990,88,46).fill({color:0x14532d,alpha:0.18})
   .ellipse(68,1030,72,38).fill({color:0x166534,alpha:0.16})
   .ellipse(1896,995,92,48).fill({color:0x14532d,alpha:0.18});
 }

 function isSceneStill(){
  if(Number.isFinite(fixed))return true;
  const pref=document.documentElement.dataset.motion;
  if(pref==='still')return true;
  if(pref==='full')return false;
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
 }

 function queueSync(){if(syncQueued||dead)return;syncQueued=true;queueMicrotask(()=>{syncQueued=false;sync();});}
 function sync(){
  if(!latest||dead)return;
  const v=latest,scene=v.campaign?.scene??'workshop',chapter=v.campaign?.chapter??0;
  layout=host.closest('[data-mode="layout"]')!==null;
  const still=isSceneStill();
  const sceneSwitched=scene!==lastScene;
  if(sceneSwitched){
   for(const a of walkers.values()){
    a.path=[];a.poiId=null;a.poiKind=null;a.socialPartnerId=null;a.facing='right';a.walkingBack=false;a.nextRoamAt=0;
   }
   anchorDirty=true;
  }

  const targetCam=computeStageCamera(app.screen.width,app.screen.height,zone,layoutFocus,zoom,pan,chapter,drawerOpen,layout);
  if(!camDisplay||camBypass||still||layout)camDisplay={x:targetCam.x,y:targetCam.y,scale:targetCam.scale};
  presentCamera(camDisplay);
  background.set(sceneArt(scene,chapter,v.absoluteSlot%4>=2),v.absoluteSlot%4>=2);
  const items=scene==='workshop'?(v.office?.items??[]):[{id:'public-table',kind:scene==='canteen'?'dining':'reading',slot:'meeting-1'}];
  ensureNav(scene,chapter,items);
  ensureSceneDecor(scene);
  const curAnimTime=Number.isFinite(fixed)?fixed:elapsed;
  draw25DDioramaLayers(v,scene,chapter,still);
  drawSynergyFloor(v,scene,chapter,curAnimTime,still);
  drawAtmosphereLayers(v,scene,curAnimTime,still);
  for(const entry of decorProps.values())entry.prop.root.visible=entry.scene===scene;

  const present=new Set(items.filter(i=>i.slot).map(i=>i.id));
  for(const [id,o] of objects)if(!present.has(id)){o.back.destroy({children:true});o.front.destroy({children:true});objects.delete(id);}
  for(const i of items){
   if(!i.slot)continue;
   let object=objects.get(i.id);
   const material=ui5FurnitureEra+':'+(peekUi5ArtCatalog().eraFurniture?'ready':'loading');
   if(object&&(object.kind!==i.kind||object.material!==material)){object.back.destroy({children:true});object.front.destroy({children:true});objects.delete(i.id);object=undefined;}
   if(!object){
    const backRes=furniture(i.kind,'back'),frontRes=furniture(i.kind,'front'),fx=new FurnitureDynamicFx(i.kind);
    backRes.node.addChild(fx.backFx);frontRes.node.addChild(fx.frontFx);
    object={material,backKey:backRes.key,frontKey:frontRes.key,kind:i.kind,slot:i.slot,back:backRes.node,front:frontRes.node,backSprite:backRes.sprite,frontSprite:frontRes.sprite,hasBack:backRes.key!==null,hasFront:frontRes.key!==null,fx};
    objects.set(i.id,object);world.addChild(object.back,object.front);
    for(const entry of [{node:object.back,key:backRes.key,side:'back' as const},{node:object.front,key:frontRes.key,side:'front' as const}]){
     if(!entry.key){entry.node.eventMode='none';continue;}
     entry.node.eventMode='static';entry.node.cursor='pointer';
     if(!textures.has(entry.key))entry.node.hitArea=hitKinds.includes(i.kind)?(workHits.get(entry.key)??{contains:()=>false}):furnitureHitArea(i.kind,entry.side);
     else if(!hitKinds.includes(i.kind))entry.node.hitArea=furnitureHitArea(i.kind,entry.side);
     entry.node.on('pointertap',()=>{if(!gestureMoved&&performance.now()>=suppressTapUntil)onFurniture?.(i.id);});
    }
   }
   object.slot=i.slot;
   const p=slotPoint(i.slot,chapter);
   object.back.position.set(p.x,p.y);object.front.position.set(p.x,p.y);
   object.back.zIndex=p.y-2;object.front.zIndex=p.y+2;
   object.back.eventMode=layout||!object.hasBack?'none':'static';
   object.front.eventMode=layout||!object.hasFront?'none':'static';
  }

  // Expose the mounted layers, not just a requested URL or the saved theme.
  app.canvas.dataset.deskLayers=[...new Set([...objects.values()].flatMap(o=>[
   o.backSprite&&o.backKey,o.frontSprite&&o.frontKey
  ]).filter((key):key is string=>!!key&&!fallbackLayers.has(key)))].join(' ');
  app.canvas.dataset.ornaments=[...ornaments].filter(([,sp])=>sp.visible).map(([url])=>url.split('/').at(-1)).join(' ');
  const members=v.actors.filter(a=>a.location===scene&&visibleOnDuty(v,a.id));
  for(const [id,a] of walkers){a.root.visible=members.some(m=>m.id===id);a.badge.visible=a.root.visible;}
  const placements=actorPlacements(v);
  const preExistingIds=new Set(walkers.keys());

  for(const a of members){
   if(!walkers.has(a.id)){
    const placement=placements.find(p=>p.id===a.id)!;
    const root=new Container(),badge=new Container(),badgeBg=new Graphics(),tag=new Text({text:names[a.id]??a.id,style:{fontSize:12,fill:0xfff7ea,fontFamily:'PingFang SC, Microsoft YaHei, sans-serif',fontWeight:'600'}});
    tag.anchor.set(.5,0);badge.addChild(badgeBg,tag);badge.alpha=0;labels.addChild(badge);world.addChild(root);
    const shadow=new Graphics().ellipse(4,5,38,9).fill({color:0x3b2a1d,alpha:.09}).ellipse(3,4,28,6.5).fill({color:0x3b2a1d,alpha:.14}).ellipse(1,3,17,4).fill({color:0x2c1e14,alpha:.22});
    const auraRing=new Graphics();
    root.addChild(shadow,auraRing);root.eventMode='static';root.cursor='pointer';root.hitArea=actorHitArea(false);
    root.on('pointerover',()=>{pointerHoveredActorId=a.id;if(paused)queueSync();});
    root.on('pointerout',()=>{if(pointerHoveredActorId===a.id){pointerHoveredActorId=null;if(paused)queueSync();}});
    root.on('pointerdown',ev=>{
     if(dead||layout||paused||(latest?.campaign?.scene??'workshop')!=='workshop')return;
     startActorDragGesture({
      actorId:a.id,
      source:'floor',
      pointerId:ev.pointerId,
      startX:ev.clientX,
      startY:ev.clientY,
      thresholdPx:12,
      onDragActivated:()=>{
       suppressTapUntil=performance.now()+260;
       pointers.delete(ev.pointerId);
      }
     });
    });
    root.on('pointertap',()=>{if(!gestureMoved&&performance.now()>=suppressTapUntil)onSelect(a.id);});
    walkers.set(a.id,{
     id:a.id,root,shadow,auraRing,badge,badgeBg,tag,lastTag:'\0',lastTone:-1,badgeAlpha:0,
     stage:'idle',station:null,
     x:placement.x,y:placement.y,bx:placement.x,by:placement.y,tx:placement.x,ty:placement.y,
     activity:placement.activity,zone:placement.zone,arrived:1,
     height:characterHeight(a.id,placement.y),facing:'right',walkingBack:false,path:[],poiId:null,poiKind:null,poiFacing:'right',socialPartnerId:null,lastPrimaryFx:null,
     nextRoamAt:elapsed+1.4+(fnvHash(a.id)%240)/100
    });
   }
  }

  const prevTargets=new Map<string,{bx:number;by:number;tx:number;ty:number}>();
  for(const [id,w] of walkers)prevTargets.set(id,{bx:w.bx,by:w.by,tx:w.tx,ty:w.ty});

  const placedSnapCoords:{x:number;y:number}[]=[];
  for(const a of members){
   const w=walkers.get(a.id)!;
   const isNew=!preExistingIds.has(a.id);
   const placement=placements.find(p=>p.id===a.id)!;
   const snapInstant=still||sceneSwitched||isNew;
   let effPlacement=placement;
   if(snapInstant){
    let px=placement.x,py=placement.y,stepAttempt=0;
    while(placedSnapCoords.some(o=>Math.hypot(o.x-px,o.y-py)<56)&&stepAttempt<16){
     stepAttempt++;
     const dir=stepAttempt%2===1?1:-1,mag=Math.ceil(stepAttempt/2)*68;
     px=Math.max(150,Math.min(1790,placement.x+dir*mag));
     py=stepAttempt>6?Math.max(540,Math.min(980,placement.y+((stepAttempt%3)-1)*72)):placement.y;
    }
    effPlacement={...placement,x:px,y:py};
   }
   const chibiTarget=resolveActorChibiRigTarget(v,a.id);
   mountActorRig(w,chibiTarget?chibiTarget.cacheKey:a.id,chibiTarget?.rigUrl,chibiTarget?.fallbackActorId??a.id);
   w.root.visible=true;w.root.alpha=layout?.28:1;w.badge.visible=!layout;
   w.height=characterHeight(a.id,effPlacement.y);
   const prev=prevTargets.get(a.id);
   const targetChanged=!prev||prev.bx!==effPlacement.x||prev.by!==effPlacement.y;
   syncWorkstationTarget(w,effPlacement,snapInstant);
   placedSnapCoords.push({x:w.x,y:w.y});

   if(w.stage!=='idle'||snapInstant){
    w.path=[];w.poiId=null;w.poiKind=null;w.socialPartnerId=null;w.walkingBack=false;
   }else if(targetChanged){
    w.poiId=null;w.poiKind=null;w.socialPartnerId=null;
    w.path=Math.hypot(w.bx-w.x,w.by-w.y)>40?findNavPath(navGrid,{x:w.x,y:w.y},{x:w.bx,y:w.by}):[{x:w.bx,y:w.by}];
    const first=w.path[0];if(first){w.tx=first.x;w.ty=first.y;}else{w.tx=w.bx;w.ty=w.by;}
   }else if(prev){
    const head=w.path[0];
    w.tx=head?head.x:prev.tx;
    w.ty=head?head.y:prev.ty;
   }
   w.root.renderable=true;w.root.eventMode=layout?'none':'static';

   // Soft character-themed foot aura ring (replaces permanent dark pill clutter)
   const seated=effPlacement.seated;
   const bonus=latestCapacity?.[a.id]?.activeEfficiency??0;
   const lowEnergy=a.energy<35;
   const themeHex=lowEnergy?0xf59e0b:parseThemeHexColor(characterPosters[a.id]?.themeColor);
   w.auraRing.clear()
    .ellipse(0,4,34,10)
    .fill({color:themeHex,alpha:lowEnergy?0.28:0.19})
    .stroke({color:themeHex,width:1.6,alpha:lowEnergy?0.78:0.52});
   w.auraRing.visible=!layout;

   const baseName=(a.id==='bluewhale_flash'?'Flash':names[a.id]??a.id)+(v.campaign?.duty&&isFlagshipVersion(a.id,a.version)?' ★':'');
   const prefix=lowEnergy?'! ':seated?'● ':'';
   const tagText=prefix+baseName;
   const tone=lowEnergy?2:seated&&bonus>0?1:0;
   if(tagText!==w.lastTag||tone!==w.lastTone){
    w.lastTag=tagText;w.lastTone=tone;w.tag.text=tagText;
    const strokeColor=tone===2?0xfb7185:tone===1?0xfbbf24:themeHex;
    const tw=Math.max(40,w.tag.width),th=Math.max(14,w.tag.height);
    w.badgeBg.clear().roundRect(-tw/2-8,-2,tw+16,th+4,9).fill({color:0x1c140e,alpha:.92}).stroke({color:strokeColor,width:1.4,alpha:.88});
   }
  }
  lastScene=scene;
  anchorDirty=true;
  tick(0);
  if(paused)app.render();
 }

 function tick(ms:number){
  if(!latest)return;
  const still=isSceneStill();
  const chapterNow=latest.campaign?.chapter??0;
  const sceneNow=latest.campaign?.scene??'workshop';
  const targetCam=computeStageCamera(app.screen.width,app.screen.height,zone,layoutFocus,zoom,pan,chapterNow,drawerOpen,layout);
  if(ms>0){
   const damped=stepDampedCamera(camDisplay??{x:targetCam.x,y:targetCam.y,scale:targetCam.scale},{x:targetCam.x,y:targetCam.y,scale:targetCam.scale},ms,still||camBypass||pointers.size>0);
   camDisplay=damped.values;
   presentCamera(camDisplay);
   if(damped.settled)camBypass=false;
  }
  const activeCam=camDisplay??{x:targetCam.x,y:targetCam.y,scale:targetCam.scale};
  if(pulseTarget&&pulseTimer>0&&!still){
   pulseTimer=Math.max(0,pulseTimer-ms);
   const progress=1-pulseTimer/1000;
   pulseRing.visible=true;pulseRing.position.set(pulseTarget.x,pulseTarget.y+100);pulseRing.zIndex=pulseTarget.y+101;
   pulseRing.clear().ellipse(0,0,28+progress*42,10+progress*16).stroke({color:0xf2d08c,width:2.5,alpha:Math.max(0,1-progress)});
  }else{pulseRing.visible=false;pulseTarget=null;}

  const hw=highlightActorId?walkers.get(highlightActorId):undefined;
  if(hw&&hw.root.visible&&!layout){
   const pulse=still?0:Math.sin(elapsed*5)*4;
   highlightRing.visible=true;
   highlightRing.position.set(hw.x,hw.y+4);
   highlightRing.zIndex=hw.y-1;
   highlightRing.clear()
    .ellipse(0,0,46+pulse,15+pulse*0.3)
    .fill({color:0xfbbf24,alpha:0.18})
    .stroke({color:0xfde68a,width:2.6,alpha:0.9});
  }else{
   highlightRing.visible=false;
  }

  const deskRows=(sceneNow==='workshop'?(latest.office?.items??[]):[{kind:'dining',slot:'meeting-1'}]).filter(i=>i.slot&&WORK_DESK_KINDS.has(i.kind)).map(i=>slotPoint(i.slot!,chapterNow).y);
  const animTime=Number.isFinite(fixed)?fixed:elapsed;
  if(!still&&ms>0){
   drawSynergyFloor(latest,sceneNow,chapterNow,animTime,false);
   drawAtmosphereLayers(latest,sceneNow,animTime,false);
  }
  const night=latest.absoluteSlot%4>=2;
  const occupiedItems=new Set<string>();
  const overloadedItems=new Set<string>();
  let anyOverloaded=false;
  let coffeeActive=false;
  const sitOffsets=new Map<string,number>();
  const outside:string[]=[];
  for(const w of walkers.values()){
   if(!w.root.visible)continue;
   if(w.stage==='idle'){
    if(still||layout||Number.isFinite(fixed)){
     w.path=[];w.poiId=null;w.poiKind=null;w.socialPartnerId=null;w.tx=w.bx;w.ty=w.by;w.facing='right';w.walkingBack=false;
    }else if(!paused){
     if(w.path.length>0){
      while(w.path.length>1&&Math.hypot(w.path[0]!.x-w.x,w.path[0]!.y-w.y)<=8)w.path.shift();
      const head=w.path[0]!;w.tx=head.x;w.ty=head.y;
      if(w.path.length===1&&Math.hypot(head.x-w.x,head.y-w.y)<=2){
       w.path.shift();
       w.nextRoamAt=elapsed+3.2+(fnvHash(`${w.id}:dwell:${Math.floor(elapsed*10)}`)%320)/100;
       if(w.poiKind==='social'&&w.socialPartnerId){
        const buddy=walkers.get(w.socialPartnerId);
        if(buddy&&buddy.root.visible&&buddy.stage==='idle'&&buddy.path.length===0&&Math.hypot(buddy.x-w.x,buddy.y-w.y)<180){
         buddy.facing=w.x>=buddy.x?'right':'left';
         buddy.poiKind='social';buddy.poiFacing=buddy.facing;
         buddy.nextRoamAt=Math.max(buddy.nextRoamAt,elapsed+2.8);
        }
       }
      }
     }else if(w.zone==='lounge'&&(w.activity==='idle'||w.activity==='rest')&&w.arrived>=1&&elapsed>=w.nextRoamAt){
      const actor=latest.actors.find(a=>a.id===w.id);
      const preferRest=w.activity==='rest'||(actor?.energy??100)<40;
      const occupied=[...walkers.values()].filter(o=>o.id!==w.id&&o.root.visible).map(o=>({x:o.path.at(-1)?.x??o.tx,y:o.path.at(-1)?.y??o.ty}));
      const reservedPoiIds=new Set<string>();
      const socialPeers:{id:string;x:number;y:number}[]=[];
      for(const o of walkers.values()){
       if(o.id===w.id||!o.root.visible)continue;
       if(o.poiId)reservedPoiIds.add(o.poiId);
       if(o.stage==='idle'&&o.zone==='lounge'&&o.activity==='idle'&&o.path.length===0&&o.arrived>=1)socialPeers.push({id:o.id,x:o.x,y:o.y});
      }
      const choice=pickRoamTarget({actorId:w.id,seedKey:`${Math.floor(elapsed*10)}:${latest.absoluteSlot}`,preferRest,origin:{x:w.bx,y:w.by},current:{x:w.x,y:w.y},grid:navGrid,pois:officePois,occupied,reservedPoiIds,socialPeers});
      w.poiId=choice.poiId;w.poiKind=choice.poiKind;w.poiFacing=choice.facing;w.socialPartnerId=choice.socialPartnerId??null;
      w.path=findNavPath(navGrid,{x:w.x,y:w.y},choice.point);
      const first=w.path[0];if(first){w.tx=first.x;w.ty=first.y;}
      w.nextRoamAt=elapsed+3.5+(fnvHash(`${w.id}:wait:${Math.floor(elapsed)}`)%300)/100;
     }
    }
   }else{
    w.path=[];w.poiId=null;w.poiKind=null;w.socialPartnerId=null;
   }
   const prevX=w.x,prevY=w.y;
   const step=stepWorkstationTrajectory(w,ms,still,deskRows);
   const sit=step.sit,deskSeated=step.deskSeated;sitOffsets.set(w.id,sit);
   if(still){w.facing='right';w.walkingBack=false;}
   else if(step.walking){
    const stepDx=w.x-prevX,stepDy=w.y-prevY;
    if(Math.abs(stepDx)>0.75)w.facing=stepDx>0?'right':'left';
    w.walkingBack=stepDy<-0.55&&Math.abs(stepDy)>Math.abs(stepDx)*1.15;
   }else{
    w.walkingBack=false;
    if(w.poiKind&&!deskSeated)w.facing=w.poiFacing;
   }
   const atBoard=w.zone==='meeting'&&Math.hypot(w.x-w.bx,w.y-w.by)<2;
   w.height=atBoard?80:characterHeight(w.id,step.scaleY);w.root.position.set(w.x,w.y);w.root.zIndex=atBoard?step.zIndex+48:step.zIndex;w.root.hitArea=atBoard?meetingHitArea(activeCam.scale,w.bx):actorHitArea(deskSeated);w.shadow.visible=!deskSeated;
   if(!still&&!layout){
    const auraPulse=0.82+0.18*Math.sin(animTime*2.4+fnvHash(w.id)%10);
    w.auraRing.alpha=auraPulse;
   }else{
    w.auraRing.alpha=1;
   }
   const reservedItem=latest.office?.reservations[w.id]?.item;
   if(deskSeated&&reservedItem){
    occupiedItems.add(reservedItem);
   }
   if(w.rig){
    const overloaded=!!latestCapacity?.[w.id]?.overloaded;
    if(overloaded)anyOverloaded=true;
    if(deskSeated&&reservedItem&&overloaded){
     overloadedItems.add(reservedItem);
    }
    if(w.poiKind==='coffee'&&w.path.length===0)coffeeActive=true;
    const reaction=reactionFor(latest,w.id,overloaded);
    let pairedSocialRole:'lead'|'reply'|null=null;
    if(!step.walking&&!deskSeated&&(w.zone==='meeting'||w.poiKind==='coffee'||w.poiKind==='whiteboard'||w.poiKind==='social')){
     const peer=[...walkers.values()].find(o=>o.id!==w.id&&o.root.visible&&Math.hypot(o.x-w.x,o.y-w.y)<172);
     if(peer){
      pairedSocialRole=w.id<peer.id?'lead':'reply';
      if(!still&&w.poiKind==='social')w.facing=peer.x>=w.x?'right':'left';
     }
    }
    const brain=resolveActorBrain({view:latest,actorId:w.id,activity:w.activity,zone:w.zone,deskSeated,walking:step.walking,walkingBack:w.walkingBack,pairedSocialRole,reaction,overloaded,poiKind:w.poiKind,elapsed:animTime,still});
    if(!still&&ms>0&&brain.primaryFx&&brain.primaryFx!==w.lastPrimaryFx&&['emote-excited','emote-heart','emote-alert','emote-spark'].includes(brain.primaryFx)){
     playFoley('emote',readAudioPrefs().sfx);
    }
    w.lastPrimaryFx=brain.primaryFx;
    if(atBoard&&objects.get(reservedItem??'')?.kind==='arch-board')brain.poseKey='stand_3q';
    const draggedNow=peekActorDrag()?.actorId===w.id;
    w.rig.update({
     elapsed:animTime,
     dtMs:ms,
     height:w.height,
     sitOffset:sit,
     deskSeated,
     walking:step.walking,
     walkingBack:w.walkingBack,
     pickedUp:draggedNow,
     accessoryId:resolveActorAccessory(latest,w.id),
     outfitSeries:resolveActorOutfitSeries(latest,w.id),
     facing:w.facing,
     activity:w.activity,
     reaction,
     brain,
     still
    });
   }
   if(actorOutsideFrame(w.x,w.y,w.height+(deskSeated?48:0),activeCam.scale,targetCam,app.screen.width,app.screen.height,atBoard?40:48))outside.push(w.id);

   // UI 4.0 nameplate fade: hidden by default, 160ms fade-in on hover / Alt / drawer / radial / a11y toggle
   const wantLabel=shouldRevealWalkerNameplate({
    actorId:w.id,
    pointerHoveredActorId,
    highlightActorId,
    radialActorId,
    altPeek,
    alwaysShowNameplates
   });
   const targetAlpha=wantLabel?1:0;
   if(still||ms<=0){
    w.badgeAlpha=targetAlpha;
   }else{
    const stepAlpha=Math.min(1,ms/160);
    w.badgeAlpha+=Math.sign(targetAlpha-w.badgeAlpha)*Math.min(Math.abs(targetAlpha-w.badgeAlpha),stepAlpha);
   }
   w.badge.alpha=w.badgeAlpha;

   const tagOffset=step.tagOffset;w.badge.position.set(activeCam.x+w.x*activeCam.scale,Math.min(targetCam.clip.y+targetCam.clip.height-w.badge.height-4,activeCam.y+(w.y+tagOffset)*activeCam.scale+(w.zone==='meeting'&&activeCam.scale<1&&Math.round((w.x-96)/84)%2===1?23:0)));if(!outside.includes(w.id))w.badge.x=Math.max(targetCam.clip.x+w.badge.width/2,Math.min(targetCam.clip.x+targetCam.clip.width-w.badge.width/2,w.badge.x));
   w.badge.visible=!layout&&w.badge.alpha>0.02&&w.root.visible&&w.root.renderable&&w.badge.x-w.badge.width/2>=targetCam.clip.x&&w.badge.x+w.badge.width/2<=targetCam.clip.x+targetCam.clip.width;
  }

  // Layer 2: Nighttime differential desk monitor rim-lights, era material tints & unoccupied desk power-off dimming
  monitorLightLayer.clear();
  const activeEra=resolveEffectiveFurnitureEra(latest);
  const eraTintBase=activeEra==='agi'?0xf4f9ff:activeEra==='garage'?0xfff5e4:0xffffff;
  const baseFurnTint=night?furnitureTintFor(true):eraTintBase;
  const legacyFurn=isLegacyFurnitureFallbackActive();
  const serverLoad=resolveServerLoadLevel(latest,anyOverloaded);
  for(const [id,obj] of objects){
   const isOccupied=occupiedItems.has(id);
   const deskLight=computeDeskNightLighting({
    night:night&&sceneNow==='workshop',
    occupied:isOccupied,
    kind:obj.kind,
    baseTint:baseFurnTint
   });
   const finalTint=legacyFurn?0xffffff:deskLight.deskTint;
   if(obj.backSprite)obj.backSprite.tint=finalTint;
   if(obj.frontSprite)obj.frontSprite.tint=finalTint;
   if(!layout&&deskLight.monitorGlowColor!==null&&deskLight.monitorGlowAlpha>0){
    const pt=slotPoint(obj.slot,chapterNow);
    // Feathered 4-ring floor/desk ambient pool underneath characters (`zIndex = 14`), never painting solid ovals over faces
    for(const [rx,ry,alphaMul] of [[104,44,0.22],[78,32,0.30],[54,22,0.40],[34,14,0.48]] as const){
     monitorLightLayer
      .ellipse(pt.x,pt.y-12,rx,ry)
      .fill({color:deskLight.monitorGlowColor,alpha:deskLight.monitorGlowAlpha*alphaMul});
    }
   }
   if(!legacyFurn){
    obj.fx.update({
     elapsed:animTime,
     dtMs:ms,
     occupied:isOccupied,
     overloaded:overloadedItems.has(id),
     coffeeActive,
     serverLoad,
     night,
     still,
     backSprite:obj.backSprite
    });
   }
  }
  for(const entry of decorProps.values()){
   if(entry.prop.root.visible)entry.prop.update(animTime,ms,night,layout,still);
  }
  const faces=[...walkers.values()].filter(w=>w.root.visible&&w.root.renderable).flatMap(w=>{const b=w.rig?.getFaceBounds();return b?[b]:[];});
  for(const row of separateOfficeLabels([...walkers.values()].filter(w=>w.badge.visible).map(w=>({id:w.id,x:w.badge.x,y:w.badge.y-2,width:w.badge.width,height:w.badge.height})),app.screen.width,app.screen.height,faces)){const w=walkers.get(row.id)!;w.badge.position.set(row.x,row.y+2);}
  const presence=outside.join('|');if(presence!==lastPresence){lastPresence=presence;onPresence?.(outside);}
  if((onAnchors||onStageMeta)&&(anchorDirty||ms===0||elapsed-lastAnchorEmit>=0.08)){
   anchorDirty=false;lastAnchorEmit=elapsed;
   if(onAnchors){
    const anchors:Record<string,ActorHeadAnchor>={};
    const canvasRect=app.canvas.getBoundingClientRect();
    const cssScaleX=app.screen.width>0&&canvasRect.width>0?canvasRect.width/app.screen.width:1;
    const cssScaleY=app.screen.height>0&&canvasRect.height>0?canvasRect.height/app.screen.height:1;
    const boardTop=Math.min(Infinity,...[...walkers.values()]
     .filter(x=>x.zone==='meeting'&&x.badge.visible)
     .map(x=>Math.min(x.badge.y-3,x.rig?.getFaceBounds()?.y??Infinity,activeCam.y+(x.y-48)*activeCam.scale-22)-6));
    for(const w of walkers.values()){
     const sitY=sitOffsets.get(w.id)??(w.zone==='work'?-48*w.arrived:0);
     const head=w.rig?w.rig.getHeadAnchorOffset(w.height,sitY):{x:0,y:sitY-w.height};
     const localHeadX=activeCam.x+(w.x+head.x)*activeCam.scale;
     const localHeadY=Math.min(w.zone==='meeting'?boardTop:Infinity,activeCam.y+(w.y+head.y)*activeCam.scale);
     const localFootY=activeCam.y+w.y*activeCam.scale;
     const inCanvasViewport=
      localHeadX>=-24&&
      localHeadX<=app.screen.width+24&&
      localFootY>=0&&
      localHeadY<=app.screen.height+24;
     anchors[w.id]={
      x:Math.round(canvasRect.left+localHeadX*cssScaleX),
      y:Math.round(canvasRect.top+localHeadY*cssScaleY),
      visible:!layout&&w.root.visible&&w.root.renderable&&inCanvasViewport
     };
    }
    onAnchors(anchors);
   }
   if(sceneNow==='workshop'&&!layout&&latest.office){
    const cr=app.canvas.getBoundingClientRect();
    const sx=app.screen.width>0&&cr.width>0?cr.width/app.screen.width:1;
    const sy=app.screen.height>0&&cr.height>0?cr.height/app.screen.height:1;
    const occByItem=new Map<string,string>();
    for(const [aid,res] of Object.entries(latest.office.reservations))occByItem.set(res.item,aid);
    const wsAnchors:WorkstationScreenAnchor[]=latest.office.items
     .filter(i=>!!i.slot)
     .map(i=>{
      const pt=slotPoint(i.slot!,chapterNow);
      const zonePrefix=i.slot!.split('-')[0] as WorkstationScreenAnchor['zone'];
      return {
       slot:i.slot!,
       itemId:i.id,
       kind:i.kind,
       zone:zonePrefix,
       x:Math.round(cr.left+(activeCam.x+pt.x*activeCam.scale)*sx),
       y:Math.round(cr.top+(activeCam.y+(pt.y-18)*activeCam.scale)*sy),
       occupiedBy:occByItem.get(i.id)??null
      };
     });
    publishWorkstationScreenAnchors(wsAnchors);
   }else{
    publishWorkstationScreenAnchors([]);
   }
   if(onStageMeta){
    const rightSafe=drawerOpen&&app.screen.width>=680?app.screen.width-Math.min(392,Math.round(app.screen.width*0.37))-44:app.screen.width-56;
    let board:{x:number;y:number;visible:boolean}|null=null;
    if(sceneNow==='workshop'&&!layout){
     const boardItem=latest.office?.items.find(i=>i.slot&&['whiteboard','arch-board'].includes(i.kind));
     const boardWorld=slotPoint(boardItem?.slot??'meeting-1',chapterNow);
     const rawBx=activeCam.x+(boardWorld.x+36)*activeCam.scale;
     const rawBy=activeCam.y+(boardWorld.y-122)*activeCam.scale;
     board={
      x:Math.round(Math.max(56,Math.min(Math.max(56,rightSafe),rawBx))),
      y:Math.round(Math.max(76,Math.min(Math.max(76,app.screen.height-96),rawBy))),
      visible:true
     };
    }
    const synergies:StageSynergyAnchor[]=rawSynergyPoints.flatMap(sp=>{
     const sx=Math.round(activeCam.x+sp.wx*activeCam.scale);
     const sy=Math.round(activeCam.y+sp.wy*activeCam.scale);
     if(layout||sx<36||sx>rightSafe+20||sy<64||sy>app.screen.height-76)return [];
     return [{
      id:sp.id,
      x:sx,
      y:sy,
      kind:sp.kind,
      active:sp.active,
      labelZh:sp.labelZh,
      labelEn:sp.labelEn,
      titleZh:sp.titleZh,
      titleEn:sp.titleEn,
      detailZh:sp.detailZh,
      detailEn:sp.detailEn
     }];
    });
    let hoveredActor:{id:string;x:number;y:number}|null=null;
    if(!layout&&pointerHoveredActorId){
     const hw=walkers.get(pointerHoveredActorId);
     if(hw&&hw.root.visible&&hw.root.renderable&&!outside.includes(hw.id)){
      const sitY=sitOffsets.get(hw.id)??(hw.zone==='work'?-48*hw.arrived:0);
      const head=hw.rig?hw.rig.getHeadAnchorOffset(hw.height,sitY):{x:0,y:sitY-hw.height};
      hoveredActor={
       id:hw.id,
       x:Math.round(Math.max(88,Math.min(app.screen.width-88,activeCam.x+(hw.x+head.x)*activeCam.scale))),
       y:Math.round(Math.max(64,Math.min(app.screen.height-96,activeCam.y+(hw.y+head.y)*activeCam.scale)))
      };
     }
    }
    const nextMetaKey=`${board?`${board.x},${board.y},${board.visible?1:0}`:'none'}|${synergies.map(s=>`${s.id}:${s.x},${s.y}:${s.active?1:0}:${s.kind}`).join(';')}|${hoveredActor?`${hoveredActor.id}:${hoveredActor.x},${hoveredActor.y}`:'none'}`;
    if(nextMetaKey!==lastStageMetaKey){
     lastStageMetaKey=nextMetaKey;
     onStageMeta({board,synergies,hoveredActor});
    }
   }
  }
 }

 const localPt=(clientX:number,clientY:number)=>{const r=app.canvas.getBoundingClientRect();return {x:clientX-r.left,y:clientY-r.top};};
 const endPointer=(id:number)=>{if(!pointers.has(id))return;if(gestureMoved)suppressTapUntil=performance.now()+140;pointers.delete(id);if(pointers.size<2)pinchDist=0;if(pointers.size===1){const rem=[...pointers.values()][0]!;rem.startX=rem.x;rem.startY=rem.y;}try{if(app.canvas.hasPointerCapture(id))app.canvas.releasePointerCapture(id);}catch{}};
 app.canvas.addEventListener('pointerdown',e=>{if(dead||layout||paused||(e.pointerType==='mouse'&&e.button!==0&&e.button!==1))return;const pt=localPt(e.clientX,e.clientY);pointers.set(e.pointerId,{startX:pt.x,startY:pt.y,x:pt.x,y:pt.y});if(pointers.size===1){gestureMoved=false;pinchDist=0;}else if(pointers.size===2){gestureMoved=true;suppressTapUntil=performance.now()+180;const [a,b]=[...pointers.values()];pinchDist=Math.hypot(b!.x-a!.x,b!.y-a!.y);}try{app.canvas.setPointerCapture(e.pointerId);}catch{}},sig);
 app.canvas.addEventListener('pointermove',e=>{if(peekActorDrag())return;const cur=pointers.get(e.pointerId);if(!cur||dead||layout||paused)return;const pt=localPt(e.clientX,e.clientY);if(pointers.size===1){const dx=pt.x-cur.x,dy=pt.y-cur.y;if(!gestureMoved&&Math.hypot(pt.x-cur.startX,pt.y-cur.startY)>=5)gestureMoved=true;cur.x=pt.x;cur.y=pt.y;if(gestureMoved&&(dx!==0||dy!==0)){suppressTapUntil=performance.now()+150;camBypass=true;pan=clampOfficePan(app.screen.width,app.screen.height,zone,layoutFocus,zoom,{x:pan.x+dx,y:pan.y+dy},latest?.campaign?.chapter);sync();onCamera?.({zoom,pan});}}else if(pointers.size>=2){const prev=[...pointers.values()],prevMid={x:(prev[0]!.x+prev[1]!.x)/2,y:(prev[0]!.y+prev[1]!.y)/2};cur.x=pt.x;cur.y=pt.y;const next=[...pointers.values()],nextMid={x:(next[0]!.x+next[1]!.x)/2,y:(next[0]!.y+next[1]!.y)/2},nextDist=Math.hypot(next[1]!.x-next[0]!.x,next[1]!.y-next[0]!.y);suppressTapUntil=performance.now()+180;const rawZoom=pinchDist>12&&nextDist>12?zoom*(nextDist/pinchDist):zoom;pinchDist=nextDist;const clearFocus=!!(layoutFocus&&rawZoom<zoom&&zoom<=1),effFocus=clearFocus?null:layoutFocus,targetZoom=clearFocus?1.3:rawZoom;const zed=zoomOfficeCamera(app.screen.width,app.screen.height,zone,effFocus,zoom,pan,targetZoom,nextMid,latest?.campaign?.chapter);zoom=zed.zoom;pan=clampOfficePan(app.screen.width,app.screen.height,zone,effFocus,zoom,{x:zed.pan.x+(nextMid.x-prevMid.x),y:zed.pan.y+(nextMid.y-prevMid.y)},latest?.campaign?.chapter);if(clearFocus)layoutFocus=null;camBypass=true;sync();onCamera?.({zoom,pan,clearFocus});}},sig);
 app.canvas.addEventListener('pointerup',e=>endPointer(e.pointerId),sig);
 app.canvas.addEventListener('pointercancel',e=>endPointer(e.pointerId),sig);
 app.canvas.addEventListener('lostpointercapture',e=>endPointer(e.pointerId),sig);
 app.canvas.addEventListener('wheel',e=>{if(dead||layout||paused||e.ctrlKey||e.metaKey)return;e.preventDefault();const pt=localPt(e.clientX,e.clientY),delta=Math.max(-100,Math.min(100,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?app.screen.height:1))),rawZoom=zoom-delta*.002,clearFocus=!!(layoutFocus&&rawZoom<zoom&&zoom<=1),effFocus=clearFocus?null:layoutFocus,targetZoom=clearFocus?1.3:rawZoom;const zed=zoomOfficeCamera(app.screen.width,app.screen.height,zone,effFocus,zoom,pan,targetZoom,pt,latest?.campaign?.chapter);zoom=zed.zoom;pan=zed.pan;if(clearFocus)layoutFocus=null;camBypass=true;sync();onCamera?.({zoom,pan,clearFocus});},{...sig,passive:false});
 for(const evt of ['gesturestart','gesturechange'] as const)app.canvas.addEventListener(evt,e=>e.preventDefault(),{...sig,passive:false});
 window.addEventListener('keydown',e=>{if(e.key==='Alt'&&!altPeek){altPeek=true;if(paused||isSceneStill())queueSync();}},sig);
 window.addEventListener('keyup',e=>{if(e.key==='Alt'&&altPeek){altPeek=false;if(paused||isSceneStill())queueSync();}},sig);
 window.addEventListener('blur',()=>{pointers.clear();pinchDist=0;gestureMoved=false;altPeek=false;pointerHoveredActorId=null;if(paused)queueSync();},sig);
 const syncTicker=()=>{if(dead)return;if(paused||document.hidden)app.stop();else app.start();};
 document.addEventListener('visibilitychange',syncTicker,sig);
 app.renderer.on('resize',()=>{if(paused)queueSync();});
 app.canvas.addEventListener('webglcontextrestored',()=>{if(paused)queueSync();},sig);
 const unsubWardrobe=subscribeUi5Wardrobe(()=>{
  if(!dead)queueSync();
 });
 const unsubCatalog=subscribeUi5Catalog(()=>{
  if(!dead)queueSync();
 });
 const unsubSitBounce=subscribeWorkstationSitBounce((slot,droppedId)=>{
  if(dead)return;
  for(const obj of objects.values()){
   if(obj.slot===slot)obj.fx.triggerSitRecoil();
  }
  const w=walkers.get(droppedId);
  if(w&&!isSceneStill())pulseTarget={x:w.x,y:w.y-92};
  if(w&&!isSceneStill())pulseTimer=650;
  queueSync();
 });
 app.ticker.add(t=>{if(dead||document.hidden||paused)return;const current=`${app.screen.width}/${app.screen.height}/${host.closest('[data-mode="layout"]')!==null}`;if(current!==size){size=current;camBypass=true;sync();}elapsed+=Math.min(t.deltaMS,50)/1000;tick(Math.min(t.deltaMS,50));});

 return {
  update(
   view:GameView,
   locale:'zh'|'en'='zh',
   previewFocus:OfficeFocus=null,
   cameraZone:CameraZone='overview',
   cameraZoom?:number,
   cameraPan?:CameraPan,
   isPaused=false,
   capacityByActor?:Readonly<Record<string,CapacityExplanation>>,
   isDrawerOpen=false,
   hoveredActorId:string|null=null,
   activeRadialActorId:string|null=null,
   alwaysShowNames=false
  ){
   const focusChanged=(previewFocus?.x??null)!==(layoutFocus?.x??null)||(previewFocus?.y??null)!==(layoutFocus?.y??null);
   const zoneChanged=cameraZone!==zone;
   const drawerChanged=isDrawerOpen!==drawerOpen;
   const highlightChanged=hoveredActorId!==highlightActorId||activeRadialActorId!==radialActorId||alwaysShowNames!==alwaysShowNameplates;
   const nextZoom=cameraZoom!==undefined?clampZoom(cameraZoom):zoom;
   const nextPan=cameraPan!==undefined?cameraPan:pan;
   const nextEnglish=locale==='en';
   const layoutNow=host.closest('[data-mode="layout"]')!==null;
   const viewChanged=view!==latest||nextEnglish!==english||capacityByActor!==latestCapacity||layoutNow!==layout||highlightChanged;
   const camChanged=focusChanged||zoneChanged||drawerChanged||Math.abs(nextZoom-zoom)>0.0001||Math.abs(nextPan.x-pan.x)>0.01||Math.abs(nextPan.y-pan.y)>0.01;
   const instantDrag=Math.abs(nextZoom-zoom)<0.12&&(Math.abs(nextPan.x-pan.x)>0.01||Math.abs(nextPan.y-pan.y)>0.01)&&!focusChanged&&!zoneChanged&&!drawerChanged;
   layoutFocus=previewFocus;zone=cameraZone;zoom=nextZoom;pan=nextPan;latest=view;latestCapacity=capacityByActor;english=nextEnglish;
   drawerOpen=isDrawerOpen;highlightActorId=hoveredActorId;radialActorId=activeRadialActorId;alwaysShowNameplates=alwaysShowNames;
   if(paused!==isPaused){
    paused=isPaused;
    syncTicker();
   }
   camBypass=instantDrag||paused;
   if(focusChanged&&previewFocus){pulseTarget={x:previewFocus.x,y:previewFocus.y};pulseTimer=1000;}
   if(syncedOnce&&!viewChanged&&!camChanged)return;
   syncedOnce=true;
   sync();
  },
  destroy(){dead=true;unsubWardrobe();unsubCatalog();unsubSitBounce();publishWorkstationScreenAnchors([]);inputAbort.abort();decorProps.clear();background.destroy();app.destroy(true,{children:true});}
 };
}
