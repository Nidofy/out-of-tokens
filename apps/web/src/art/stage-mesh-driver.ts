import {fnvHash} from '../living-adapter.js';
import type {OutfitSeriesId} from '../ui5-domain-bridge.js';
import {resolveBustCrop} from './bust-crops.js';
import {
 isUi5AssetAvailable,
 resolveUi5MeshRig,
 toUrl,
 type Ui5FaceExpressionKey
} from './ui5-art-loader.js';

/**
 * M8 Plan B (`spine-webgl`) 4 Core Poster Characters 2.5D Micro-Skeletal Mesh Rig Engine.
 * Zero third-party runtime dependencies (`CORE +0 B`), supporting:
 * - Hierarchical bone kinematics:
 *   `root -> chest (0.36Hz breathing) -> neck_head (±4° smooth pointer turn & speech nod)`
 *   `-> hair_back / hair_front (2nd-order damped spring soft-body grid deformation)`
 *   `+ eye_gaze (pointer micro-tracking + 3.2..5.6s smooth eyelid blink)`
 *   `+ jaw_mouth (syllable lip-sync + emotion morphing)`
 *   `+ prop_float (signature floating prop harmonic orbit)`
 * - Real-time universal accessory bone tracking (`headTop / faceCenter / propHand`).
 * - WebGL premultiplied-alpha textured triangle mesh renderer with seamless 2D Canvas strip-warp fallback.
 */

export const STAGE_MESH_RIG_KEYS = [
 'bluewhale',
 'gpt_astra_star',
 'gemini_neon',
 'claude_opus'
] as const;

export type StageMeshRigKey = (typeof STAGE_MESH_RIG_KEYS)[number];

export type StageMeshBoneId =
 | 'root'
 | 'chest'
 | 'neck_head'
 | 'hair_back'
 | 'hair_back_chain'
 | 'hair_front'
 | 'hair_front_chain'
 | 'eye_gaze'
 | 'jaw_mouth'
 | 'prop_float';

export type StageMeshLayerRole =
 | 'hair_back'
 | 'torso'
 | 'prop'
 | 'head'
 | 'iris'
 | 'eyelid'
 | 'mouth'
 | 'hair_front';

export type StageAccessoryAnchorName = 'headTop' | 'faceCenter' | 'propHand';

export interface StageMeshLayerSpec {
 id: string;
 file: string;
 rect: readonly [number, number, number, number];
 zIndex: number;
 bone: StageMeshBoneId;
 role: StageMeshLayerRole;
 gridCols: number;
 gridRows: number;
 stiffness: number;
 damping: number;
 amplitude: number;
}

export interface StageMeshAccessoryAnchorSpec {
 bone: StageMeshBoneId;
 x: number;
 y: number;
}

export interface NormalizedStageMeshRigSpec {
 schemaVersion: 1;
 rigKey: StageMeshRigKey;
 canvas: readonly [number, number];
 neckPivot: readonly [number, number];
 chestPivot: readonly [number, number];
 eyeCenter: readonly [number, number];
 mouthCenter: readonly [number, number];
 layers: readonly StageMeshLayerSpec[];
 accessoryAnchors: Readonly<Record<StageAccessoryAnchorName, StageMeshAccessoryAnchorSpec>>;
}

export interface StageMeshKinematicState {
 rigKey: StageMeshRigKey;
 elapsedSec: number;
 pointerTargetX: number; // [-1..1]
 pointerTargetY: number; // [-1..1]
 gazeX: number;
 gazeY: number;
 prevHeadDx: number;
 prevHeadDy: number;
 prevHeadRot: number;
 hairFrontX: number;
 hairFrontVx: number;
 hairFrontY: number;
 hairFrontVy: number;
 hairBackX: number;
 hairBackVx: number;
 hairBackY: number;
 hairBackVy: number;
 blinkTimerSec: number;
 nextBlinkPeriodSec: number;
 blinkStep: number;
 blinkAmount: number; // [0..1]
 speechRemainingSec: number;
 speechElapsedSec: number;
 mouthOpen: number; // [0..1]
 emotion: Ui5FaceExpressionKey;
}

export interface StageMeshSolvedPose {
 breathPhase: number;
 chestDy: number;
 chestScaleX: number;
 chestScaleY: number;
 headDx: number;
 headDy: number;
 headRotRad: number;
 irisDx: number;
 irisDy: number;
 irisScaleY: number;
 eyelidAlpha: number;
 mouthOpen: number;
 mouthScaleY: number;
 mouthDy: number;
 propDx: number;
 propDy: number;
 propRotRad: number;
 hairFrontDispX: number;
 hairFrontDispY: number;
 hairBackDispX: number;
 hairBackDispY: number;
}

export interface StageAccessoryFrameTransform {
 leftPct: number;
 topPct: number;
 rotDeg: number;
 scale: number;
}

const RIG_KEY_SET: ReadonlySet<string> = new Set(STAGE_MESH_RIG_KEYS);

const DEFAULT_LAYER_ORDER: readonly {
 id: string;
 role: StageMeshLayerRole;
 bone: StageMeshBoneId;
 z: number;
 cols: number;
 rows: number;
}[] = [
 {id: 'hair_back', role: 'hair_back', bone: 'hair_back_chain', z: 10, cols: 6, rows: 8},
 {id: 'body_torso', role: 'torso', bone: 'chest', z: 20, cols: 4, rows: 6},
 {id: 'prop_accent', role: 'prop', bone: 'prop_float', z: 30, cols: 2, rows: 2},
 {id: 'head_face', role: 'head', bone: 'neck_head', z: 40, cols: 2, rows: 2},
 {id: 'eye_iris', role: 'iris', bone: 'eye_gaze', z: 50, cols: 2, rows: 2},
 {id: 'eyelid_blink', role: 'eyelid', bone: 'eye_gaze', z: 55, cols: 2, rows: 2},
 {id: 'mouth_parts', role: 'mouth', bone: 'jaw_mouth', z: 60, cols: 2, rows: 3},
 {id: 'hair_front', role: 'hair_front', bone: 'hair_front_chain', z: 70, cols: 6, rows: 8}
];

export function resolveCandidateMeshRigKey(
 characterId: string,
 rig: string,
 outfitSeries: OutfitSeriesId,
 tier: 'base' | 'flagship' = 'base'
): StageMeshRigKey | null {
 if (tier !== 'base') return null;
 if (characterId === 'gpt') {
  if (rig === 'gpt_astra_star' && (outfitSeries === 'astra_star' || outfitSeries === 'base')) {
   return 'gpt_astra_star';
  }
  return null;
 }
 if (outfitSeries !== 'base') return null;
 return RIG_KEY_SET.has(characterId) ? (characterId as StageMeshRigKey) : null;
}

function inferRole(idOrFile: string, bone: string): StageMeshLayerRole {
 const s = `${idOrFile}:${bone}`.toLowerCase();
 if (s.includes('hair_back')) return 'hair_back';
 if (s.includes('hair_front')) return 'hair_front';
 if (s.includes('eyelid') || s.includes('blink')) return 'eyelid';
 if (s.includes('iris') || s.includes('eye')) return 'iris';
 if (s.includes('mouth') || s.includes('jaw')) return 'mouth';
 if (s.includes('prop')) return 'prop';
 if (s.includes('head') || s.includes('face')) return 'head';
 return 'torso';
}

function inferBone(role: StageMeshLayerRole, rawBone?: unknown): StageMeshBoneId {
 if (typeof rawBone === 'string') {
  const b = rawBone as StageMeshBoneId;
  if (
   [
    'root',
    'chest',
    'neck_head',
    'hair_back',
    'hair_back_chain',
    'hair_front',
    'hair_front_chain',
    'eye_gaze',
    'jaw_mouth',
    'prop_float'
   ].includes(b)
  ) {
   return b;
  }
 }
 switch (role) {
  case 'hair_back':
   return 'hair_back_chain';
  case 'hair_front':
   return 'hair_front_chain';
  case 'head':
   return 'neck_head';
  case 'iris':
  case 'eyelid':
   return 'eye_gaze';
  case 'mouth':
   return 'jaw_mouth';
  case 'prop':
   return 'prop_float';
  default:
   return 'chest';
 }
}

function numPair(v: unknown, fallback: readonly [number, number]): readonly [number, number] {
 return Array.isArray(v) && v.length >= 2 && typeof v[0] === 'number' && typeof v[1] === 'number'
  ? [v[0], v[1]]
  : fallback;
}

function numRect(
 v: unknown,
 fallback: readonly [number, number, number, number]
): readonly [number, number, number, number] {
 return Array.isArray(v) &&
  v.length === 4 &&
  typeof v[0] === 'number' &&
  typeof v[1] === 'number' &&
  typeof v[2] === 'number' &&
  typeof v[3] === 'number' &&
  Number.isFinite(v[0]) &&
  Number.isFinite(v[1]) &&
  Number.isFinite(v[2]) &&
  Number.isFinite(v[3])
  ? [v[0], v[1], v[2], v[3]]
  : fallback;
}

/**
 * Normalizes Thread 1's `mesh-rig.json` (or partial mock specs in tests) into a deterministic runtime rig spec.
 */
export function normalizeStageMeshRigSpec(
 rigKey: StageMeshRigKey,
 raw: Record<string, unknown>,
 catalogParts: Record<string, string> = {}
): NormalizedStageMeshRigSpec {
 const canvas = numPair(raw.canvas, [768, 1024]);
 const [cw, ch] = canvas;
 const calib = resolveBustCrop(rigKey, 'base');
 const defaultEyeX = (calib.eyePct[0] / 100) * cw;
 const defaultEyeY = (calib.eyePct[1] / 100) * ch;
 const defaultTopY = (calib.headTopPct / 100) * ch;

 const eyeCenter = numPair(raw.eyeCenter, [defaultEyeX, defaultEyeY]);
 const mouthCenter = numPair(raw.mouthCenter, [defaultEyeX, defaultEyeY + ch * 0.048]);
 const neckPivot = numPair(raw.neckPivot, [defaultEyeX, defaultEyeY + ch * 0.105]);
 const chestPivot = numPair(raw.chestPivot, [defaultEyeX, ch * 0.62]);

 const baseDir = `./art/ui5/mesh-rigs/${rigKey}/`;
 const rawLayers = raw.layers;
 const parsedLayers: StageMeshLayerSpec[] = [];

 const resolveLayerFile = (partId: string, explicitFile?: unknown): string => {
  if (typeof explicitFile === 'string' && explicitFile.length > 0) {
   if (explicitFile.includes('/')) return toUrl(explicitFile);
   return `${baseDir}${explicitFile}`;
  }
  if (catalogParts[partId]) return toUrl(catalogParts[partId]);
  return `${baseDir}${partId}.webp`;
 };

 if (Array.isArray(rawLayers) && rawLayers.length > 0) {
  rawLayers.forEach((item, idx) => {
   if (!item || typeof item !== 'object') return;
   const obj = item as Record<string, unknown>;
   const id =
    typeof obj.id === 'string'
     ? obj.id
     : typeof obj.part === 'string'
       ? obj.part
       : typeof obj.file === 'string'
         ? obj.file.replace(/\.(webp|png)$/i, '').split('/').at(-1)!
         : `layer_${idx}`;
   const role =
    typeof obj.role === 'string'
     ? inferRole(obj.role, String(obj.bone ?? ''))
     : inferRole(id, String(obj.bone ?? ''));
   const bone = inferBone(role, obj.bone);
   const grid = Array.isArray(obj.grid) ? obj.grid : undefined;
   const soft = (obj.softBody ?? obj.physics ?? {}) as Record<string, unknown>;
   const isHair = role === 'hair_back' || role === 'hair_front';
   parsedLayers.push({
    id,
    file: resolveLayerFile(id, obj.file),
    rect: numRect(obj.rect ?? obj.crop ?? obj.bounds, [0, 0, cw, ch]),
    zIndex: typeof obj.zIndex === 'number' ? obj.zIndex : typeof obj.z === 'number' ? obj.z : (idx + 1) * 10,
    bone,
    role,
    gridCols:
     typeof grid?.[0] === 'number'
      ? Math.max(1, Math.min(16, Math.round(grid[0])))
      : typeof obj.cols === 'number'
        ? Math.max(1, Math.min(16, Math.round(obj.cols)))
        : isHair
          ? 6
          : 2,
    gridRows:
     typeof grid?.[1] === 'number'
      ? Math.max(1, Math.min(20, Math.round(grid[1])))
      : typeof obj.rows === 'number'
        ? Math.max(1, Math.min(20, Math.round(obj.rows)))
        : isHair
          ? 8
          : 2,
    stiffness: typeof soft.stiffness === 'number' ? soft.stiffness : role === 'hair_front' ? 132 : 88,
    damping: typeof soft.damping === 'number' ? soft.damping : role === 'hair_front' ? 12 : 9,
    amplitude: typeof soft.amplitude === 'number' ? soft.amplitude : 1
   });
  });
 } else if (rawLayers && typeof rawLayers === 'object') {
  Object.entries(rawLayers as Record<string, unknown>).forEach(([id, item], idx) => {
   const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
   const role = inferRole(id, String(obj.bone ?? ''));
   const bone = inferBone(role, obj.bone);
   const isHair = role === 'hair_back' || role === 'hair_front';
   parsedLayers.push({
    id,
    file: resolveLayerFile(id, typeof item === 'string' ? item : obj.file),
    rect: numRect(obj.rect ?? obj.crop ?? obj.bounds, [0, 0, cw, ch]),
    zIndex: typeof obj.zIndex === 'number' ? obj.zIndex : typeof obj.z === 'number' ? obj.z : (idx + 1) * 10,
    bone,
    role,
    gridCols: isHair ? 6 : 2,
    gridRows: isHair ? 8 : 2,
    stiffness: role === 'hair_front' ? 132 : 88,
    damping: role === 'hair_front' ? 12 : 9,
    amplitude: 1
   });
  });
 } else {
  for (const def of DEFAULT_LAYER_ORDER) {
   parsedLayers.push({
    id: def.id,
    file: resolveLayerFile(def.id),
    rect: [0, 0, cw, ch],
    zIndex: def.z,
    bone: def.bone,
    role: def.role,
    gridCols: def.cols,
    gridRows: def.rows,
    stiffness: def.role === 'hair_front' ? 132 : 88,
    damping: def.role === 'hair_front' ? 12 : 9,
    amplitude: 1
   });
  }
 }

 parsedLayers.sort((a, b) => a.zIndex - b.zIndex);

 const rawAcc = (raw.accessoryAnchors ?? {}) as Record<string, unknown>;
 const parseAccAnchor = (
  name: StageAccessoryAnchorName,
  defaultBone: StageMeshBoneId,
  defX: number,
  defY: number
 ): StageMeshAccessoryAnchorSpec => {
  const entry = rawAcc[name];
  if (Array.isArray(entry) && entry.length >= 2 && typeof entry[0] === 'number' && typeof entry[1] === 'number') {
   return {bone: defaultBone, x: entry[0], y: entry[1]};
  }
  if (entry && typeof entry === 'object') {
   const o = entry as Record<string, unknown>;
   const pos = Array.isArray(o.pos) ? o.pos : Array.isArray(o.xy) ? o.xy : undefined;
   const x = typeof o.x === 'number' ? o.x : typeof pos?.[0] === 'number' ? pos[0] : defX;
   const y = typeof o.y === 'number' ? o.y : typeof pos?.[1] === 'number' ? pos[1] : defY;
   const bone = inferBone(defaultBone === 'neck_head' ? 'head' : 'torso', o.bone ?? defaultBone);
   return {bone, x, y};
  }
  return {bone: defaultBone, x: defX, y: defY};
 };

 const accessoryAnchors: Record<StageAccessoryAnchorName, StageMeshAccessoryAnchorSpec> = {
  headTop: parseAccAnchor('headTop', 'neck_head', defaultEyeX, Math.max(20, defaultTopY + ch * 0.025)),
  faceCenter: parseAccAnchor('faceCenter', 'neck_head', defaultEyeX, defaultEyeY + ch * 0.006),
  propHand: parseAccAnchor(
   'propHand',
   'chest',
   Math.min(cw * 0.82, defaultEyeX + cw * 0.14),
   Math.min(ch * 0.78, defaultEyeY + ch * 0.24)
  )
 };

 return {
  schemaVersion: 1,
  rigKey,
  canvas,
  neckPivot,
  chestPivot,
  eyeCenter,
  mouthCenter,
  layers: parsedLayers,
  accessoryAnchors
 };
}

function nextBlinkDelaySec(rigKey: string, step: number): number {
 return 3.2 + (fnvHash(`${rigKey}:mesh-blink:${step}`) % 2400) / 1000;
}

export function createInitialMeshKinematicState(
 rigKey: StageMeshRigKey,
 emotion: Ui5FaceExpressionKey = 'neutral'
): StageMeshKinematicState {
 return {
  rigKey,
  elapsedSec: 0,
  pointerTargetX: 0,
  pointerTargetY: 0,
  gazeX: 0,
  gazeY: 0,
  prevHeadDx: 0,
  prevHeadDy: 0,
  prevHeadRot: 0,
  hairFrontX: 0,
  hairFrontVx: 0,
  hairFrontY: 0,
  hairFrontVy: 0,
  hairBackX: 0,
  hairBackVx: 0,
  hairBackY: 0,
  hairBackVy: 0,
  blinkTimerSec: 0,
  nextBlinkPeriodSec: nextBlinkDelaySec(rigKey, 1),
  blinkStep: 1,
  blinkAmount: emotion === 'blink' ? 1 : 0,
  speechRemainingSec: 0,
  speechElapsedSec: 0,
  mouthOpen: 0,
  emotion
 };
}

/**
 * Pure deterministic 2.5D skeletal & 2nd-order soft-body spring step (`0` `state.rng` cost).
 */
export function stepStageMeshKinematics(
 state: StageMeshKinematicState,
 dtSec: number
): StageMeshSolvedPose {
 const clampedDt = Math.max(0, Math.min(0.1, dtSec));
 state.elapsedSec += clampedDt;

 // 1. Smooth pointer tracking
 const gazeLerp = clampedDt > 0 ? 1 - Math.exp(-clampedDt * 8.5) : 1;
 state.gazeX += (state.pointerTargetX - state.gazeX) * gazeLerp;
 state.gazeY += (state.pointerTargetY - state.gazeY) * gazeLerp;

 // 2. Chest 0.36Hz breathing harmonic
 const breathPhase = state.elapsedSec * Math.PI * 2 * 0.36;
 const breathWave = Math.sin(breathPhase);
 const chestDy = -breathWave * 3.4;
 const chestScaleX = 1 + breathWave * 0.006;
 const chestScaleY = 1 + breathWave * 0.008;

 // 3. Speech syllable lip-sync & gentle speaking nod
 let nodWave = 0;
 let targetMouthOpen =
  state.emotion === 'surprised'
   ? 0.56
   : state.emotion === 'happy' || state.emotion === 'confident'
     ? 0.16
     : state.emotion === 'flustered'
       ? 0.12
       : 0;
 if (state.speechRemainingSec > 0) {
  state.speechRemainingSec = Math.max(0, state.speechRemainingSec - clampedDt);
  state.speechElapsedSec += clampedDt;
  nodWave = Math.sin(state.speechElapsedSec * Math.PI * 2 * 5.4);
  const syllableEnv = Math.abs(Math.sin(state.speechElapsedSec * Math.PI * 7.2));
  targetMouthOpen = Math.max(targetMouthOpen, 0.25 + 0.72 * syllableEnv);
 }
 const mouthLerp = clampedDt > 0 ? 1 - Math.exp(-clampedDt * 22) : 1;
 state.mouthOpen += (targetMouthOpen - state.mouthOpen) * mouthLerp;

 // 4. Neck & Head (±4° pointer deflection + emotion posture + speaking nod)
 const maxTurnRad = (4 * Math.PI) / 180; // ±4°
 const emoRot =
  state.emotion === 'happy' || state.emotion === 'confident'
   ? 0.013
   : state.emotion === 'flustered'
     ? Math.sin(state.elapsedSec * 16) * 0.008
     : state.emotion === 'serious'
       ? -0.007
       : 0;
 const emoDy =
  state.emotion === 'happy'
   ? -1.6
   : state.emotion === 'surprised'
     ? -2.6
     : state.emotion === 'flustered'
       ? 1.1
       : 0;

 const headRotRad = state.gazeX * maxTurnRad + nodWave * 0.018 + emoRot;
 const headDx = state.gazeX * 5.2;
 const headDy = chestDy + state.gazeY * 3.4 - Math.abs(nodWave) * 2.1 + emoDy;

 // 5. Second-order damped spring soft-body hair chains (sub-stepped for unconditional stability)
 const invDt = clampedDt > 1e-4 ? 1 / clampedDt : 0;
 const headVelX = (headDx - state.prevHeadDx) * invDt;
 const headVelY = (headDy - state.prevHeadDy) * invDt;
 const headAngVel = (headRotRad - state.prevHeadRot) * invDt;
 state.prevHeadDx = headDx;
 state.prevHeadDy = headDy;
 state.prevHeadRot = headRotRad;

 if (clampedDt > 0) {
  const steps = Math.max(1, Math.ceil(clampedDt / (1 / 120)));
  const h = clampedDt / steps;
  const seedPhase = (fnvHash(state.rigKey) % 314) / 100;
  const breezeX = Math.sin(breathPhase * 1.5 + seedPhase) * 18;
  const breezeY = Math.cos(breathPhase + seedPhase) * 12;
  const inertiaX = Math.max(-240, Math.min(240, -headVelX * 1.65 - headAngVel * 210));
  const inertiaY = Math.max(-180, Math.min(180, -headVelY * 1.25));

  for (let s = 0; s < steps; s++) {
   // Front hair spring (k = 132, c = 12.0)
   const axF = inertiaX + breezeX - 132 * state.hairFrontX - 12.0 * state.hairFrontVx;
   const ayF = inertiaY + breezeY - 132 * state.hairFrontY - 12.0 * state.hairFrontVy;
   state.hairFrontVx += axF * h;
   state.hairFrontVy += ayF * h;
   state.hairFrontX = Math.max(-18, Math.min(18, state.hairFrontX + state.hairFrontVx * h));
   state.hairFrontY = Math.max(-12, Math.min(12, state.hairFrontY + state.hairFrontVy * h));

   // Back hair spring (k = 86, c = 8.8 — deeper follow-through lag)
   const axB = inertiaX * 1.15 + breezeX * 1.1 - 86 * state.hairBackX - 8.8 * state.hairBackVx;
   const ayB = inertiaY * 1.1 + breezeY - 86 * state.hairBackY - 8.8 * state.hairBackVy;
   state.hairBackVx += axB * h;
   state.hairBackVy += ayB * h;
   state.hairBackX = Math.max(-22, Math.min(22, state.hairBackX + state.hairBackVx * h));
   state.hairBackY = Math.max(-14, Math.min(14, state.hairBackY + state.hairBackVy * h));
  }
 }

 // 6. Deterministic 3.2s ~ 5.6s smooth eyelid blink
 if (state.emotion === 'blink') {
  state.blinkAmount = 1;
 } else {
  state.blinkTimerSec += clampedDt;
  const blinkDuration = 0.16;
  if (state.blinkTimerSec >= state.nextBlinkPeriodSec) {
   const intoBlink = state.blinkTimerSec - state.nextBlinkPeriodSec;
   if (intoBlink <= blinkDuration) {
    state.blinkAmount = Math.sin((intoBlink / blinkDuration) * Math.PI);
   } else {
    state.blinkAmount = 0;
    state.blinkStep += 1;
    state.blinkTimerSec = 0;
    state.nextBlinkPeriodSec = nextBlinkDelaySec(state.rigKey, state.blinkStep);
   }
  } else {
   state.blinkAmount = 0;
  }
 }

 // 7. Eye gaze & floating signature prop
 const irisDx = state.gazeX * 3.8;
 const irisDy = state.gazeY * 2.4;
 const irisScaleY = Math.max(0.08, 1 - state.blinkAmount * 0.92);
 const eyelidAlpha = Math.min(1, state.blinkAmount * 1.15);

 const propPhase = (fnvHash(`${state.rigKey}:prop`) % 628) / 100;
 const propDx = Math.cos(state.elapsedSec * 1.15 + propPhase) * 3.4 - state.gazeX * 2.8;
 const propDy = chestDy * 0.4 + Math.sin(state.elapsedSec * 1.72 + propPhase) * 6.2 - state.gazeY * 2.0;
 const propRotRad = Math.sin(state.elapsedSec * 1.35 + propPhase) * 0.036;

 return {
  breathPhase,
  chestDy,
  chestScaleX,
  chestScaleY,
  headDx,
  headDy,
  headRotRad,
  irisDx,
  irisDy,
  irisScaleY,
  eyelidAlpha,
  mouthOpen: state.mouthOpen,
  mouthScaleY: 1 + state.mouthOpen * 0.36,
  mouthDy: state.mouthOpen * 2.5,
  propDx,
  propDy,
  propRotRad,
  hairFrontDispX: state.hairFrontX,
  hairFrontDispY: state.hairFrontY,
  hairBackDispX: state.hairBackX,
  hairBackDispY: state.hairBackY
 };
}

function transformPointAroundPivot(
 x: number,
 y: number,
 pivotX: number,
 pivotY: number,
 dx: number,
 dy: number,
 rotRad: number,
 scaleX = 1,
 scaleY = 1
): [number, number] {
 const lx = (x - pivotX) * scaleX;
 const ly = (y - pivotY) * scaleY;
 const c = Math.cos(rotRad);
 const s = Math.sin(rotRad);
 return [pivotX + dx + lx * c - ly * s, pivotY + dy + lx * s + ly * c];
}

/**
 * Evaluates the live frame transform for any universal accessory (`headTop / faceCenter / propHand`),
 * expressed in `[0..100]%` of the canonical `768×1024` portrait box so it aligns across all viewports.
 */
export function resolveStageMeshAccessoryTransform(
 spec: NormalizedStageMeshRigSpec,
 pose: StageMeshSolvedPose,
 anchorName: StageAccessoryAnchorName
): StageAccessoryFrameTransform {
 const anchor = spec.accessoryAnchors[anchorName];
 const [cw, ch] = spec.canvas;
 let wx = anchor.x;
 let wy = anchor.y;
 let rotRad = 0;
 let scale = 1;

 if (
  anchor.bone === 'neck_head' ||
  anchor.bone === 'eye_gaze' ||
  anchor.bone === 'jaw_mouth' ||
  anchor.bone === 'hair_front' ||
  anchor.bone === 'hair_front_chain'
 ) {
  [wx, wy] = transformPointAroundPivot(
   anchor.x,
   anchor.y,
   spec.neckPivot[0],
   spec.neckPivot[1],
   pose.headDx,
   pose.headDy,
   pose.headRotRad
  );
  rotRad = pose.headRotRad;
 } else if (anchor.bone === 'prop_float') {
  [wx, wy] = transformPointAroundPivot(
   anchor.x,
   anchor.y,
   cw * 0.5,
   ch * 0.48,
   pose.propDx,
   pose.propDy,
   pose.propRotRad
  );
  rotRad = pose.propRotRad;
 } else {
  [wx, wy] = transformPointAroundPivot(
   anchor.x,
   anchor.y,
   spec.chestPivot[0],
   spec.chestPivot[1],
   0,
   pose.chestDy,
   0,
   pose.chestScaleX,
   pose.chestScaleY
  );
  scale = (pose.chestScaleX + pose.chestScaleY) * 0.5;
 }

 return {
  leftPct: (wx / cw) * 100,
  topPct: (wy / ch) * 100,
  rotDeg: (rotRad * 180) / Math.PI,
  scale
 };
}

/**
 * Evaluates a deformed vertex `(wx, wy)` in canonical `768×1024` space for `(u, v) in [0..1]²` of `layer`.
 */
export function evaluateLayerMeshVertex(
 spec: NormalizedStageMeshRigSpec,
 layer: StageMeshLayerSpec,
 pose: StageMeshSolvedPose,
 u: number,
 v: number
): [number, number] {
 const [rx, ry, rw, rh] = layer.rect;
 const px = rx + u * rw;
 const py = ry + v * rh;

 switch (layer.role) {
  case 'torso': {
   // Pin lower hem (`v -> 1`) smoothly while upper chest breathes
   const w = 1 - Math.pow(v, 1.8) * 0.65;
   return transformPointAroundPivot(
    px,
    py,
    spec.chestPivot[0],
    spec.chestPivot[1],
    0,
    pose.chestDy * w,
    0,
    1 + (pose.chestScaleX - 1) * w,
    1 + (pose.chestScaleY - 1) * w
   );
  }
  case 'prop': {
   const cx = rx + rw * 0.5;
   const cy = ry + rh * 0.5;
   return transformPointAroundPivot(px, py, cx, cy, pose.propDx, pose.propDy, pose.propRotRad);
  }
  case 'head': {
   return transformPointAroundPivot(
    px,
    py,
    spec.neckPivot[0],
    spec.neckPivot[1],
    pose.headDx,
    pose.headDy,
    pose.headRotRad
   );
  }
  case 'iris': {
   const [ex, ey] = spec.eyeCenter;
   const [sx, sy] = transformPointAroundPivot(px, py, ex, ey, pose.irisDx, pose.irisDy, 0, 1, pose.irisScaleY);
   return transformPointAroundPivot(
    sx,
    sy,
    spec.neckPivot[0],
    spec.neckPivot[1],
    pose.headDx,
    pose.headDy,
    pose.headRotRad
   );
  }
  case 'eyelid': {
   return transformPointAroundPivot(
    px,
    py,
    spec.neckPivot[0],
    spec.neckPivot[1],
    pose.headDx,
    pose.headDy,
    pose.headRotRad
   );
  }
  case 'mouth': {
   const [mx, my] = spec.mouthCenter;
   const [sx, sy] = transformPointAroundPivot(px, py, mx, my, 0, pose.mouthDy, 0, 1, pose.mouthScaleY);
   return transformPointAroundPivot(
    sx,
    sy,
    spec.neckPivot[0],
    spec.neckPivot[1],
    pose.headDx,
    pose.headDy,
    pose.headRotRad
   );
  }
  case 'hair_back':
  case 'hair_front': {
   const [hx, hy] = transformPointAroundPivot(
    px,
    py,
    spec.neckPivot[0],
    spec.neckPivot[1],
    pose.headDx,
    pose.headDy,
    pose.headRotRad
   );
   const weight = Math.pow(v, 1.55) * layer.amplitude;
   const dispX = layer.role === 'hair_front' ? pose.hairFrontDispX : pose.hairBackDispX;
   const dispY = layer.role === 'hair_front' ? pose.hairFrontDispY : pose.hairBackDispY;
   const waveLag = Math.sin(pose.breathPhase * 1.5 - v * 1.6 + (u - 0.5) * 0.8) * 2.3;
   return [
    hx + (dispX + waveLag) * weight,
    hy + (dispY * 0.65 + Math.abs(dispX) * 0.08) * weight
   ];
  }
 }
}

interface LoadedLayerAsset {
 spec: StageMeshLayerSpec;
 image: CanvasImageSource;
 width: number;
 height: number;
 glTexture?: WebGLTexture | null;
}

interface WebGlMeshPipeline {
 gl: WebGLRenderingContext;
 program: WebGLProgram;
 posBuf: WebGLBuffer;
 uvBuf: WebGLBuffer;
 idxBuf: WebGLBuffer;
 aPos: number;
 aUv: number;
 uAlpha: WebGLUniformLocation | null;
 uCanvas: WebGLUniformLocation | null;
}

const rigJsonCache = new Map<string, Promise<NormalizedStageMeshRigSpec | null>>();
const imageAssetCache = new Map<string, Promise<{image: CanvasImageSource; width: number; height: number} | null>>();

export function resetStageMeshCachesForTest(): void {
 rigJsonCache.clear();
 imageAssetCache.clear();
}

type CustomImageLoader = (
 url: string
) => Promise<{image: CanvasImageSource; width: number; height: number} | null>;

let testImageLoaderOverride: CustomImageLoader | null = null;

export function setStageMeshImageLoaderForTest(loader: CustomImageLoader | null): void {
 testImageLoaderOverride = loader;
 imageAssetCache.clear();
}

async function loadMeshRigJson(rigKey: StageMeshRigKey): Promise<NormalizedStageMeshRigSpec | null> {
 const entry = resolveUi5MeshRig(rigKey);
 if (!entry) return null;
 if (!(await isUi5AssetAvailable(entry.rigJsonUrl))) return null;

 const hit = rigJsonCache.get(entry.rigJsonUrl);
 if (hit) return hit;

 const task = (async (): Promise<NormalizedStageMeshRigSpec | null> => {
  try {
   const res = await fetch(entry.rigJsonUrl);
   if (!res.ok) return null;
   const json = (await res.json()) as Record<string, unknown>;
   if (!json || typeof json !== 'object') return null;
   return normalizeStageMeshRigSpec(rigKey, json, entry.parts);
  } catch {
   return null;
  }
 })();

 rigJsonCache.set(entry.rigJsonUrl, task);
 void task.then(val => {
  if (!val && rigJsonCache.get(entry.rigJsonUrl) === task) rigJsonCache.delete(entry.rigJsonUrl);
 });
 return task;
}

async function loadLayerImage(
 url: string
): Promise<{image: CanvasImageSource; width: number; height: number} | null> {
 if (!(await isUi5AssetAvailable(url))) return null;
 const cached = imageAssetCache.get(url);
 if (cached) return cached;

 const task = (async () => {
  if (testImageLoaderOverride) return testImageLoaderOverride(url);
  if (typeof Image === 'undefined') return null;
  return new Promise<{image: CanvasImageSource; width: number; height: number} | null>(resolve => {
   const img = new Image();
   img.onload = () =>
    resolve({
     image: img,
     width: img.naturalWidth || 768,
     height: img.naturalHeight || 1024
    });
   img.onerror = () => resolve(null);
   img.src = url;
  });
 })();

 imageAssetCache.set(url, task);
 void task.then(val => {
  if (!val && imageAssetCache.get(url) === task) imageAssetCache.delete(url);
 });
 return task;
}

function initWebGlPipeline(canvas: HTMLCanvasElement): WebGlMeshPipeline | null {
 let gl: WebGLRenderingContext | null = null;
 try {
  gl =
   (canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true
   }) as WebGLRenderingContext | null) ?? null;
 } catch {
  return null;
 }
 if (!gl) return null;

 const vsSource = `
  attribute vec2 a_pos;
  attribute vec2 a_uv;
  uniform vec2 u_canvas;
  varying vec2 v_uv;
  void main() {
   vec2 ndc = vec2((a_pos.x / u_canvas.x) * 2.0 - 1.0, 1.0 - (a_pos.y / u_canvas.y) * 2.0);
   gl_Position = vec4(ndc, 0.0, 1.0);
   v_uv = a_uv;
  }
 `;
 const fsSource = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform float u_alpha;
  void main() {
   vec4 c = texture2D(u_tex, v_uv);
   gl_FragColor = c * u_alpha;
  }
 `;

 const compile = (type: number, src: string): WebGLShader | null => {
  const sh = gl!.createShader(type);
  if (!sh) return null;
  gl!.shaderSource(sh, src);
  gl!.compileShader(sh);
  if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
   gl!.deleteShader(sh);
   return null;
  }
  return sh;
 };

 const vs = compile(gl.VERTEX_SHADER, vsSource);
 const fs = compile(gl.FRAGMENT_SHADER, fsSource);
 if (!vs || !fs) return null;

 const program = gl.createProgram();
 if (!program) return null;
 gl.attachShader(program, vs);
 gl.attachShader(program, fs);
 gl.linkProgram(program);
 gl.deleteShader(vs);
 gl.deleteShader(fs);
 if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
  gl.deleteProgram(program);
  return null;
 }

 const posBuf = gl.createBuffer();
 const uvBuf = gl.createBuffer();
 const idxBuf = gl.createBuffer();
 if (!posBuf || !uvBuf || !idxBuf) return null;

 gl.enable(gl.BLEND);
 gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

 return {
  gl,
  program,
  posBuf,
  uvBuf,
  idxBuf,
  aPos: gl.getAttribLocation(program, 'a_pos'),
  aUv: gl.getAttribLocation(program, 'a_uv'),
  uAlpha: gl.getUniformLocation(program, 'u_alpha'),
  uCanvas: gl.getUniformLocation(program, 'u_canvas')
 };
}

function drawLayerWebGl(
 pipe: WebGlMeshPipeline,
 spec: NormalizedStageMeshRigSpec,
 asset: LoadedLayerAsset,
 pose: StageMeshSolvedPose,
 alpha: number
): void {
 if (alpha <= 0.005 || !asset.glTexture) return;
 const {gl} = pipe;
 const cols = Math.max(1, asset.spec.gridCols);
 const rows = Math.max(1, asset.spec.gridRows);
 const vertCount = (cols + 1) * (rows + 1);
 const positions = new Float32Array(vertCount * 2);
 const uvs = new Float32Array(vertCount * 2);

 let ptr = 0;
 for (let r = 0; r <= rows; r++) {
  const v = r / rows;
  for (let c = 0; c <= cols; c++) {
   const u = c / cols;
   const [wx, wy] = evaluateLayerMeshVertex(spec, asset.spec, pose, u, v);
   positions[ptr] = wx;
   positions[ptr + 1] = wy;
   uvs[ptr] = u;
   uvs[ptr + 1] = v;
   ptr += 2;
  }
 }

 const quadCount = cols * rows;
 const indices = new Uint16Array(quadCount * 6);
 let ip = 0;
 for (let r = 0; r < rows; r++) {
  for (let c = 0; c < cols; c++) {
   const i0 = r * (cols + 1) + c;
   const i1 = i0 + 1;
   const i2 = i0 + (cols + 1);
   const i3 = i2 + 1;
   indices[ip++] = i0;
   indices[ip++] = i2;
   indices[ip++] = i1;
   indices[ip++] = i1;
   indices[ip++] = i2;
   indices[ip++] = i3;
  }
 }

 gl.bindTexture(gl.TEXTURE_2D, asset.glTexture);
 gl.uniform1f(pipe.uAlpha, alpha);

 gl.bindBuffer(gl.ARRAY_BUFFER, pipe.posBuf);
 gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
 gl.enableVertexAttribArray(pipe.aPos);
 gl.vertexAttribPointer(pipe.aPos, 2, gl.FLOAT, false, 0, 0);

 gl.bindBuffer(gl.ARRAY_BUFFER, pipe.uvBuf);
 gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.DYNAMIC_DRAW);
 gl.enableVertexAttribArray(pipe.aUv);
 gl.vertexAttribPointer(pipe.aUv, 2, gl.FLOAT, false, 0, 0);

 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pipe.idxBuf);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.DYNAMIC_DRAW);

 gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
}

/**
 * High-speed 2D Canvas strip-mesh renderer fallback (used when WebGL context is unavailable or stubbed in unit tests).
 */
function drawLayerCanvas2d(
 ctx: CanvasRenderingContext2D,
 spec: NormalizedStageMeshRigSpec,
 asset: LoadedLayerAsset,
 pose: StageMeshSolvedPose,
 alpha: number
): void {
 if (alpha <= 0.005) return;
 const rows = Math.max(1, asset.spec.gridRows);
 const srcW = asset.width;
 const srcH = asset.height;

 ctx.save();
 ctx.globalAlpha = alpha;
 for (let r = 0; r < rows; r++) {
  const v0 = r / rows;
  const v1 = (r + 1) / rows;
  const pTL = evaluateLayerMeshVertex(spec, asset.spec, pose, 0, v0);
  const pTR = evaluateLayerMeshVertex(spec, asset.spec, pose, 1, v0);
  const pBL = evaluateLayerMeshVertex(spec, asset.spec, pose, 0, v1);

  const sy = v0 * srcH;
  const sh = Math.max(1, (v1 - v0) * srcH);
  // Slight 0.4px vertical overlap eliminates horizontal subpixel strip seams
  const pad = r < rows - 1 ? 0.4 : 0;

  // Affine mapping from strip local `[0..rw] × [0..stripH]` to `[pTL, pTR, pBL]`
  const ax = (pTR[0] - pTL[0]) / Math.max(1, srcW);
  const ay = (pTR[1] - pTL[1]) / Math.max(1, srcW);
  const bx = (pBL[0] - pTL[0]) / Math.max(1, sh);
  const by = (pBL[1] - pTL[1]) / Math.max(1, sh);

  ctx.save();
  ctx.transform(ax, ay, bx, by, pTL[0], pTL[1]);
  ctx.drawImage(asset.image, 0, sy, srcW, Math.min(srcH - sy, sh + pad), 0, 0, srcW, sh + pad);
  ctx.restore();
 }
 ctx.restore();
}

export interface StageMeshDriverCallbacks {
 onReady?: (driver: ActiveStageMeshController) => void;
 onFrameAccessory?: (
  resolver: (anchor: StageAccessoryAnchorName) => StageAccessoryFrameTransform
 ) => void;
 onFallback?: () => void;
}

export interface ActiveStageMeshController {
 readonly kind: 'spine-webgl';
 readonly rigKey: StageMeshRigKey;
 readonly canvas: HTMLCanvasElement;
 setEmotion(emotion: Ui5FaceExpressionKey): void;
 triggerSpeech(syllables: number): void;
 setPointerNormalized(nx: number, ny: number): void;
 stepFrameForTest(dtSec: number): StageMeshSolvedPose;
 getAccessoryTransform(anchor: StageAccessoryAnchorName): StageAccessoryFrameTransform;
 isReady(): boolean;
 destroy(): void;
}

export function mountStageMeshController(
 host: HTMLElement,
 rigKey: StageMeshRigKey,
 initialEmotion: Ui5FaceExpressionKey = 'neutral',
 callbacks?: StageMeshDriverCallbacks
): ActiveStageMeshController {
 const doc = host.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
 if (!doc) {
  callbacks?.onFallback?.();
  return {
   kind: 'spine-webgl',
   rigKey,
   canvas: null as unknown as HTMLCanvasElement,
   setEmotion() {},
   triggerSpeech() {},
   setPointerNormalized() {},
   stepFrameForTest: dt => stepStageMeshKinematics(createInitialMeshKinematicState(rigKey, initialEmotion), dt),
   getAccessoryTransform: () => ({leftPct: 50, topPct: 20, rotDeg: 0, scale: 1}),
   isReady: () => false,
   destroy() {}
  };
 }
 const canvas = doc.createElement('canvas');
 canvas.className = 'ui5-stage-mesh-canvas';
 canvas.setAttribute('aria-hidden', 'true');
 canvas.dataset.rigKey = rigKey;

 const kState = createInitialMeshKinematicState(rigKey, initialEmotion);
 let rigSpec: NormalizedStageMeshRigSpec | null = null;
 let latestPose: StageMeshSolvedPose = stepStageMeshKinematics(kState, 0);
 let loadedAssets: LoadedLayerAsset[] = [];
 let glPipe: WebGlMeshPipeline | null = null;
 let ctx2d: CanvasRenderingContext2D | null = null;
 let destroyed = false;
 let ready = false;
 let rafId = 0;
 let lastFrameMs = 0;

 const renderPose = (pose: StageMeshSolvedPose) => {
  if (!rigSpec || destroyed) return;
  const [cw, ch] = rigSpec.canvas;
  if (glPipe) {
   const {gl} = glPipe;
   gl.viewport(0, 0, canvas.width, canvas.height);
   gl.clearColor(0, 0, 0, 0);
   gl.clear(gl.COLOR_BUFFER_BIT);
   gl.useProgram(glPipe.program);
   gl.uniform2f(glPipe.uCanvas, cw, ch);
   for (const asset of loadedAssets) {
    const alpha = asset.spec.role === 'eyelid' ? pose.eyelidAlpha : 1;
    drawLayerWebGl(glPipe, rigSpec, asset, pose, alpha);
   }
  } else if (ctx2d) {
   const sx = canvas.width / cw;
   const sy = canvas.height / ch;
   ctx2d.clearRect(0, 0, canvas.width, canvas.height);
   ctx2d.save();
   ctx2d.scale(sx, sy);
   for (const asset of loadedAssets) {
    const alpha = asset.spec.role === 'eyelid' ? pose.eyelidAlpha : 1;
    drawLayerCanvas2d(ctx2d, rigSpec, asset, pose, alpha);
   }
   ctx2d.restore();
  }
 };

 const emitAccessoryUpdate = () => {
  if (!rigSpec || !callbacks?.onFrameAccessory) return;
  callbacks.onFrameAccessory(anchor => resolveStageMeshAccessoryTransform(rigSpec!, latestPose, anchor));
 };

 const controller: ActiveStageMeshController = {
  kind: 'spine-webgl',
  rigKey,
  canvas,
  setEmotion(emotion) {
   kState.emotion = emotion;
   if (emotion === 'blink') kState.blinkAmount = 1;
  },
  triggerSpeech(syllables) {
   const dur = Math.min(0.75, Math.max(0.22, syllables * 0.11));
   kState.speechRemainingSec = Math.max(kState.speechRemainingSec, dur);
  },
  setPointerNormalized(nx, ny) {
   kState.pointerTargetX = Math.max(-1, Math.min(1, nx));
   kState.pointerTargetY = Math.max(-1, Math.min(1, ny));
  },
  stepFrameForTest(dtSec) {
   latestPose = stepStageMeshKinematics(kState, dtSec);
   if (ready) {
    renderPose(latestPose);
    emitAccessoryUpdate();
   }
   return latestPose;
  },
  getAccessoryTransform(anchor) {
   const spec =
    rigSpec ??
    normalizeStageMeshRigSpec(rigKey, {
     schemaVersion: 1,
     rigKey,
     canvas: [768, 1024]
    });
   return resolveStageMeshAccessoryTransform(spec, latestPose, anchor);
  },
  isReady() {
   return ready && !destroyed;
  },
  destroy() {
   if (destroyed) return;
   destroyed = true;
   ready = false;
   if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(rafId);
   }
   if (glPipe) {
    const {gl} = glPipe;
    for (const a of loadedAssets) {
     if (a.glTexture) gl.deleteTexture(a.glTexture);
    }
    gl.deleteBuffer(glPipe.posBuf);
    gl.deleteBuffer(glPipe.uvBuf);
    gl.deleteBuffer(glPipe.idxBuf);
    gl.deleteProgram(glPipe.program);
    glPipe = null;
   }
   loadedAssets = [];
   canvas.remove();
  }
 };

 void (async () => {
  const spec = await loadMeshRigJson(rigKey);
  if (!spec || destroyed) {
   if (!destroyed) callbacks?.onFallback?.();
   return;
  }

  const fetched = await Promise.all(
   spec.layers.map(async layerSpec => {
    const img = await loadLayerImage(layerSpec.file);
    return img ? {spec: layerSpec, image: img.image, width: img.width, height: img.height} : null;
   })
  );

  // Every required body/head layer must have loaded cleanly; otherwise stay gracefully on Plan A.
  if (destroyed || fetched.some(item => item === null) || fetched.length === 0) {
   if (!destroyed) callbacks?.onFallback?.();
   return;
  }

  rigSpec = spec;
  const [cw, ch] = spec.canvas;
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  canvas.width = Math.round(cw * (dpr > 1 ? 1 : 1));
  canvas.height = Math.round(ch * (dpr > 1 ? 1 : 1));

  glPipe = initWebGlPipeline(canvas);
  if (glPipe) {
   const {gl} = glPipe;
   loadedAssets = (fetched as LoadedLayerAsset[]).map(item => {
    const tex = gl.createTexture();
    if (tex) {
     gl.bindTexture(gl.TEXTURE_2D, tex);
     gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
     gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
     gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, item.image as TexImageSource);
    }
    return {...item, glTexture: tex};
   });
  } else {
   ctx2d = canvas.getContext('2d');
   if (!ctx2d) {
    callbacks?.onFallback?.();
    return;
   }
   loadedAssets = fetched as LoadedLayerAsset[];
  }

  if (destroyed) return;
  host.appendChild(canvas);
  ready = true;
  latestPose = stepStageMeshKinematics(kState, 0);
  renderPose(latestPose);
  emitAccessoryUpdate();
  callbacks?.onReady?.(controller);

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
   lastFrameMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
   const loop = (nowMs: number) => {
    if (destroyed) return;
    const dtSec = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    latestPose = stepStageMeshKinematics(kState, dtSec);
    renderPose(latestPose);
    emitAccessoryUpdate();
    rafId = window.requestAnimationFrame(loop);
   };
   rafId = window.requestAnimationFrame(loop);
  }
 })();

 return controller;
}
