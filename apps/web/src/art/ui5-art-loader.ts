import type {
 FurnitureEraTheme,
 OutfitSeriesId,
 UniversalAccessoryId,
 VinylTrackId
} from '../ui5-domain-bridge.js';
import {OUTFIT_SERIES_IDS} from '../ui5-domain-bridge.js';

export type Ui5FaceExpressionKey =
 | 'neutral'
 | 'blink'
 | 'happy'
 | 'confident'
 | 'flustered'
 | 'serious'
 | 'surprised';

/** Patch names actually shipped by the art tree (`face-patches/<rigKey>/<name>.webp`). */
export type Ui5ArtFacePatchKey =
 | 'blink_closed'
 | 'mouth_open'
 | 'smug'
 | 'flustered'
 | 'focused'
 | 'speechless'
 | 'sparkle';

export const UI5_FACE_EXPRESSION_MAP: Readonly<Record<Ui5ArtFacePatchKey, Ui5FaceExpressionKey>> = {
 blink_closed: 'blink',
 mouth_open: 'neutral',
 smug: 'confident',
 flustered: 'flustered',
 focused: 'serious',
 speechless: 'surprised',
 sparkle: 'happy'
};

export type Ui5ChibiExtPoseKey = 'walk_b_3q' | 'work_b_front' | 'work_sip_front' | 'react_front';
export type Ui5ChibiAnchors = Partial<
 Record<'headTop' | 'faceCenter' | 'emoteLeft' | 'emoteRight' | 'propHand', [number, number]>
> & {
 deskClipY?: number;
};

export interface Ui5FacePatchEntry {
 file: string;
 rectPct?: [number, number, number, number];
}

export interface Ui5OutfitArtEntry {
 rigId?: string;
 base?: string;
 flagship?: string;
 avatar?: string;
 topper?: string;
 rig?: string;
 avatarCropPx?: [number, number, number, number];
 topperAnchorPx?: [number, number];
 suppressTopEarPatch?: boolean;
}

export interface Ui5MeshRigCatalogEntry {
 rigJson: string;
 parts?: Record<string, string>;
}

export type ConcreteUi5AudioTrackId = Exclude<VinylTrackId, 'auto'>;

const VALID_AUDIO_TRACK_IDS: ReadonlySet<string> = new Set<ConcreteUi5AudioTrackId>([
 'daylight_lofi',
 'jade_canal',
 'midnight_rhodes',
 'agi_pulse'
]);

/** Single-layer back-anchored furniture kinds from `furniture-art.ts`. */
const SINGLE_BACK_LAYER_FURNITURE_KINDS: ReadonlySet<string> = new Set([
 'whiteboard',
 'arch-board',
 'coffee',
 'espresso-bar',
 'sofa',
 'nap-pod',
 'rice-cooker',
 'cat-tree',
 'server',
 'mini-node',
 'gpu-rack',
 'liquid-rack',
 'quantum-cluster'
]);

/** Loader-facing catalog shape. `normalizeUi5Catalog` builds it from the art tree's raw catalog. */
export interface Ui5ArtCatalog {
 schemaVersion: 1;
 facePatches?: Record<string, Partial<Record<Ui5FaceExpressionKey, Ui5FacePatchEntry>>>;
 facePatchTiers?: Record<string, 'base' | 'flagship'>;
 outfitPortraits?: Record<string, Partial<Record<OutfitSeriesId, Ui5OutfitArtEntry>>>;
 academyChibi?: Record<string, {rigJson: string}>;
 chibiV3Frames?: Record<string, Partial<Record<Ui5ChibiExtPoseKey, string>>>;
 chibiV3Anchors?: Record<string, Partial<Record<Ui5ChibiExtPoseKey, Ui5ChibiAnchors>>>;
 accessories?: Partial<Record<UniversalAccessoryId, string>>;
 eraFurniture?: Partial<Record<'garage' | 'studio' | 'agi', Record<string, string>>>;
 skyboxes?: Partial<Record<'morning' | 'afternoon' | 'evening' | 'night', string>>;
 trinkets?: Record<string, string>;
 world?: Record<string, string>;
 outcomes?: Record<string, string>;
 meshRigs?: Record<string, Ui5MeshRigCatalogEntry>;
 audio?: Partial<Record<ConcreteUi5AudioTrackId, string>>;
}

/** Raw `art/ui5/catalog.json` as written by the art tree (`schemaVersion 1`, `fileBase "./art/"`). */
export interface RawUi5Asset {
 file: string;
 id: string;
 category: string;
 characterId?: string;
 rigId?: string;
 series?: string;
 era?: string;
 kind?: string;
 layer?: string;
}

export interface RawUi5OutfitRecord {
 rigId?: string;
 portrait?: string;
 flagship?: string;
 avatar?: string;
 topper?: string;
 rig?: string;
 avatarCropPx?: readonly number[];
 topperAnchorPx?: readonly number[];
 suppressTopEarPatch?: boolean;
}

export interface RawUi5MeshRigRecord {
 rigJson?: string;
 file?: string;
 parts?: Record<string, string>;
}

export interface RawUi5ArtCatalog {
 schemaVersion?: number;
 fileBase?: string;
 assets?: readonly RawUi5Asset[];
 facePatches?: Record<string, {faceRectPct?: readonly number[]; tier?: string; patches?: Record<string, string>}>;
 optionalPoses?: Record<string, Record<string, {file?: string; anchors?: Record<string, unknown>}>>;
 outfits?: Record<string, Record<string, RawUi5OutfitRecord>>;
 meshRigs?: Record<string, string | RawUi5MeshRigRecord>;
 audio?: Record<string, string | {file?: string}>;
 outcomes?: Record<string, string | {file?: string}>;
}

export const EMPTY_UI5_CATALOG: Ui5ArtCatalog = Object.freeze({
 schemaVersion: 1
});

const UI5_CATALOG_REL = 'art/ui5/catalog.json';
const UI5_CATALOG_URL = './art/ui5/catalog.json';

let cachedCatalog: Ui5ArtCatalog | null = null;
let catalogPromise: Promise<Ui5ArtCatalog> | null = null;
let shippedAssetsCache: ReadonlySet<string> | null = null;
let shippedAssetsPromise: Promise<ReadonlySet<string> | null> | null = null;
let testCatalogOverride: Ui5ArtCatalog | null = null;
let testAssetAvailabilityOverride: ((url: string) => boolean) | null = null;
const swVerifiedUrls = new Set<string>();
const catalogListeners = new Set<() => void>();
let catalogRevision = 0;

function notifyCatalogListeners(): void {
 catalogRevision += 1;
 for (const fn of catalogListeners) fn();
}

export function subscribeUi5Catalog(listener: () => void): () => void {
 catalogListeners.add(listener);
 return () => {
  catalogListeners.delete(listener);
 };
}

export function peekUi5CatalogRevision(): number {
 return catalogRevision;
}

function normalizeRelPath(urlOrRel: string): string {
 return urlOrRel.replace(/^\.\//, '').replace(/^\//, '');
}

/**
 * A-3: single source of truth for UI5 URLs. Art paths already carry `ui5/` relative to
 * `fileBase "./art/"`, so they must never be prefixed with `./art/ui5/` a second time.
 */
export function toUrl(p: string): string {
 if (p.startsWith('./')) return p;
 const rel = normalizeRelPath(p);
 if (rel.startsWith('art/')) return `./${rel}`;
 if (rel.startsWith('ui5/')) return `./art/${rel}`;
 return `./art/ui5/${rel}`;
}

function rect4(v: readonly number[] | undefined): [number, number, number, number] | undefined {
 return v && v.length === 4 && v.every(n => typeof n === 'number')
  ? [v[0]!, v[1]!, v[2]!, v[3]!]
  : undefined;
}

function pair2(v: readonly number[] | undefined): [number, number] | undefined {
 return v && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number'
  ? [v[0], v[1]]
  : undefined;
}

function anchorsOf(raw: Record<string, unknown> | undefined): Ui5ChibiAnchors {
 const out: Ui5ChibiAnchors = {};
 if (!raw) return out;
 for (const key of ['headTop', 'faceCenter', 'emoteLeft', 'emoteRight', 'propHand'] as const) {
  const v = raw[key];
  if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number') {
   out[key] = [v[0], v[1]];
  }
 }
 if (typeof raw.deskClipY === 'number') out.deskClipY = raw.deskClipY;
 return out;
}

function stripExt(name: string): string {
 return name.replace(/\.(webp|png|json|opus|ogg|mp3|wav)$/i, '');
}

/** A-1 … A-8 + M8 (`meshRigs`, `audio`, `outcomes`, outfit crops): converts raw art catalog into loader shape. Idempotent. */
export function normalizeUi5Catalog(raw: RawUi5ArtCatalog | Ui5ArtCatalog): Ui5ArtCatalog {
 const r = raw as RawUi5ArtCatalog;
 const isRawCatalog = Array.isArray(r.assets) || 'outfits' in r;
 if (!isRawCatalog) return raw as Ui5ArtCatalog;

 const facePatches: NonNullable<Ui5ArtCatalog['facePatches']> = {};
 const facePatchTiers: NonNullable<Ui5ArtCatalog['facePatchTiers']> = {};
 for (const [rigKey, fp] of Object.entries(r.facePatches ?? {})) {
  const row: Partial<Record<Ui5FaceExpressionKey, Ui5FacePatchEntry>> = {};
  const rectPct = rect4(fp.faceRectPct);
  for (const [expr, file] of Object.entries(fp.patches ?? {})) {
   const key = UI5_FACE_EXPRESSION_MAP[expr as Ui5ArtFacePatchKey];
   if (key && !row[key]) row[key] = rectPct ? {file, rectPct} : {file};
  }
  facePatches[rigKey] = row;
  facePatchTiers[rigKey] = fp.tier === 'flagship' || rigKey.endsWith('_flagship') ? 'flagship' : 'base';
 }

 const chibiV3Frames: NonNullable<Ui5ArtCatalog['chibiV3Frames']> = {};
 const chibiV3Anchors: NonNullable<Ui5ArtCatalog['chibiV3Anchors']> = {};
 for (const [id, poses] of Object.entries(r.optionalPoses ?? {})) {
  const frames: Partial<Record<Ui5ChibiExtPoseKey, string>> = {};
  const anchors: Partial<Record<Ui5ChibiExtPoseKey, Ui5ChibiAnchors>> = {};
  for (const [pose, spec] of Object.entries(poses)) {
   if (!spec?.file) continue;
   frames[pose as Ui5ChibiExtPoseKey] = spec.file;
   anchors[pose as Ui5ChibiExtPoseKey] = anchorsOf(spec.anchors);
  }
  chibiV3Frames[id] = frames;
  chibiV3Anchors[id] = anchors;
 }

 const outfitPortraits: NonNullable<Ui5ArtCatalog['outfitPortraits']> = {};
 for (const [charId, bySeries] of Object.entries((raw as Ui5ArtCatalog).outfitPortraits ?? {})) {
  if (!bySeries || typeof bySeries !== 'object') continue;
  for (const [series, o] of Object.entries(bySeries)) {
   if (!(OUTFIT_SERIES_IDS as readonly string[]).includes(series) || !o) continue;
   const rawEntry = o as Ui5OutfitArtEntry & {portrait?: string};
   const baseFile = rawEntry.base ?? rawEntry.portrait;
   const crop = rect4(rawEntry.avatarCropPx);
   const anchor = pair2(rawEntry.topperAnchorPx);
   (outfitPortraits[charId] ??= {})[series as OutfitSeriesId] = {
    ...(rawEntry.rigId ? {rigId: rawEntry.rigId} : {}),
    ...(baseFile ? {base: baseFile} : {}),
    ...(rawEntry.flagship ? {flagship: rawEntry.flagship} : {}),
    ...(rawEntry.avatar ? {avatar: rawEntry.avatar} : {}),
    ...(rawEntry.topper ? {topper: rawEntry.topper} : {}),
    ...(rawEntry.rig ? {rig: rawEntry.rig} : {}),
    ...(crop ? {avatarCropPx: crop} : {}),
    ...(anchor ? {topperAnchorPx: anchor} : {}),
    ...(typeof rawEntry.suppressTopEarPatch === 'boolean'
     ? {suppressTopEarPatch: rawEntry.suppressTopEarPatch}
     : {})
   };
  }
 }
 for (const [series, byChar] of Object.entries(r.outfits ?? {})) {
  if (!(OUTFIT_SERIES_IDS as readonly string[]).includes(series)) continue;
  for (const [id, o] of Object.entries(byChar)) {
   const crop = rect4(o.avatarCropPx);
   const anchor = pair2(o.topperAnchorPx);
   const prev = outfitPortraits[id]?.[series as OutfitSeriesId];
   const entry: Ui5OutfitArtEntry = {
    ...prev,
    ...(o.rigId ? {rigId: o.rigId} : {}),
    ...(o.portrait ? {base: o.portrait} : {}),
    ...(o.flagship ? {flagship: o.flagship} : {}),
    ...(o.avatar ? {avatar: o.avatar} : {}),
    ...(o.topper ? {topper: o.topper} : {}),
    ...(o.rig ? {rig: o.rig} : {}),
    ...(crop ? {avatarCropPx: crop} : {}),
    ...(anchor ? {topperAnchorPx: anchor} : {}),
    ...(typeof o.suppressTopEarPatch === 'boolean' ? {suppressTopEarPatch: o.suppressTopEarPatch} : {})
   };
   (outfitPortraits[id] ??= {})[series as OutfitSeriesId] = entry;
  }
 }

 const meshRigs: NonNullable<Ui5ArtCatalog['meshRigs']> = {};
 for (const [rigKey, val] of Object.entries(r.meshRigs ?? {})) {
  if (typeof val === 'string' && val) {
   meshRigs[rigKey] = {rigJson: val};
  } else if (val && typeof val === 'object') {
   const rj = val.rigJson ?? val.file;
   if (rj) {
    meshRigs[rigKey] = {
     rigJson: rj,
     ...(val.parts ? {parts: {...val.parts}} : {})
    };
   }
  }
 }

 const audio: NonNullable<Ui5ArtCatalog['audio']> = {};
 for (const [trackId, val] of Object.entries(r.audio ?? {})) {
  if (!VALID_AUDIO_TRACK_IDS.has(trackId)) continue;
  const f = typeof val === 'string' ? val : val?.file;
  if (f) audio[trackId as ConcreteUi5AudioTrackId] = f;
 }

 const outcomes: NonNullable<Ui5ArtCatalog['outcomes']> = {};
 for (const [k, val] of Object.entries(r.outcomes ?? {})) {
  const f = typeof val === 'string' ? val : val?.file;
  if (f) outcomes[stripExt(k)] = f;
 }

 const academyChibi: NonNullable<Ui5ArtCatalog['academyChibi']> = {};
 const eraFurniture: Partial<Record<'garage' | 'studio' | 'agi', Record<string, string>>> = {};
 const world: Record<string, string> = {};

 for (const a of (r.assets ?? []) as readonly RawUi5Asset[]) {
  if (a.category === 'rig' && a.series === 'academy' && (a.rigId || a.characterId)) {
   const charKey = (a.characterId ?? a.rigId!).replace(/_academy$/, '');
   academyChibi[charKey] = {rigJson: a.file};
   const acadEntry = ((outfitPortraits[charKey] ??= {}).academy ??= {});
   if (!acadEntry.rig) acadEntry.rig = a.file;
  }

  const era = a.era === 'garage' || a.era === 'studio' || a.era === 'agi' ? a.era : null;
  if (a.category === 'furniture' && era && a.kind && a.layer) {
   const table = (eraFurniture[era] ??= {});
   table[`${a.kind}-${a.layer}`] = a.file;
   if (a.layer === 'front') table[a.kind] = a.file;
  }

  if (a.id.startsWith('world/')) {
   const wKey = stripExt(a.id.slice('world/'.length));
   world[wKey] = a.file;
   if (wKey.startsWith('outcome-')) outcomes[wKey] ??= a.file;
  }

  if (a.category === 'outcome' || a.id.startsWith('outcomes/') || a.file.includes('outcomes/outcome-')) {
   const rawKey = a.kind ?? a.id.split('/').at(-1) ?? a.file.split('/').at(-1) ?? '';
   const oKey = stripExt(rawKey);
   if (oKey) outcomes[oKey] = a.file;
  }

  if (a.category === 'mesh-rig') {
   const matchRig = /mesh-rigs\/([^/]+)\//.exec(a.file)?.[1];
   const rigKey = a.rigId ?? matchRig ?? a.characterId;
   if (rigKey) {
    if (a.file.endsWith('.json')) {
     const cur = (meshRigs[rigKey] ??= {rigJson: a.file});
     cur.rigJson = a.file;
    } else if (/\.(webp|png)$/i.test(a.file)) {
     const partKey = stripExt(a.layer ?? a.kind ?? a.file.split('/').at(-1) ?? '');
     if (partKey) {
      const cur = (meshRigs[rigKey] ??= {rigJson: `ui5/mesh-rigs/${rigKey}/mesh-rig.json`});
      (cur.parts ??= {})[partKey] = a.file;
     }
    }
   }
  }

  if (a.category === 'audio') {
   const rawTrack = stripExt(a.kind ?? a.id.split('/').at(-1) ?? a.file.split('/').at(-1) ?? '');
   if (VALID_AUDIO_TRACK_IDS.has(rawTrack)) {
    audio[rawTrack as ConcreteUi5AudioTrackId] ??= a.file;
   }
  }
 }

 return {
  schemaVersion: 1,
  facePatches,
  facePatchTiers,
  chibiV3Frames,
  chibiV3Anchors,
  outfitPortraits,
  academyChibi,
  eraFurniture,
  world,
  ...(Object.keys(outcomes).length > 0 ? {outcomes} : {}),
  ...(Object.keys(meshRigs).length > 0 ? {meshRigs} : {}),
  ...(Object.keys(audio).length > 0 ? {audio} : {})
 };
}

function collectStrings(v: unknown, out: Set<string>): void {
 if (typeof v === 'string') out.add(v);
 else if (Array.isArray(v)) for (const x of v) collectStrings(x, out);
 else if (v && typeof v === 'object') for (const x of Object.values(v)) collectStrings(x, out);
}

/** Every URL the loader can emit for a raw catalog: all assets plus every normalized lookup value. */
export function ui5CatalogAssetUrls(raw: RawUi5ArtCatalog): string[] {
 const files = new Set<string>((raw.assets ?? []).map(a => a.file));
 const cat = normalizeUi5Catalog(raw);
 const refs = new Set<string>();
 collectStrings(
  [
   cat.facePatches,
   cat.chibiV3Frames,
   cat.outfitPortraits,
   cat.academyChibi,
   cat.eraFurniture,
   cat.world,
   cat.outcomes,
   cat.meshRigs,
   cat.audio
  ],
  refs
 );
 for (const f of refs) if (/\.(webp|json|png|opus|ogg|mp3)$/i.test(f)) files.add(f);
 return [...files].map(toUrl).sort();
}

async function matchFromCacheStorage(url: string): Promise<Response | null> {
 if (typeof window === 'undefined' || !('caches' in window)) return null;
 try {
  const hit = await window.caches.match(url, {ignoreSearch: true});
  if (hit && hit.ok) {
   swVerifiedUrls.add(url);
   return hit;
  }
  return null;
 } catch {
  return null;
 }
}

/**
 * Reads `./offline-assets.json` so we know before issuing any HTTP GET whether `art/ui5/**`
 * exists in the bundle (0 HTTP 404s, 0 console errors offline).
 */
async function loadShippedAssetSet(): Promise<ReadonlySet<string> | null> {
 if (shippedAssetsCache) return shippedAssetsCache;
 if (shippedAssetsPromise) return shippedAssetsPromise;
 if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
 if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

 const task = (async (): Promise<ReadonlySet<string> | null> => {
  try {
   const res = await fetch('./offline-assets.json', {cache: 'force-cache'});
   if (!res.ok) return null;
   const json = (await res.json()) as {assets?: unknown};
   if (Array.isArray(json.assets)) {
    shippedAssetsCache = new Set(json.assets.filter((x): x is string => typeof x === 'string'));
    return shippedAssetsCache;
   }
  } catch {
   // Vite dev server or restricted runners without offline-assets.json fall back safely.
  }
  return null;
 })();

 shippedAssetsPromise = task;
 void task.finally(() => {
  if (shippedAssetsPromise === task) shippedAssetsPromise = null;
 });
 return task;
}

export function peekUi5ArtCatalog(): Ui5ArtCatalog {
 return testCatalogOverride ?? cachedCatalog ?? EMPTY_UI5_CATALOG;
}

// A first visit can load the on-demand catalog before sw.js owns the page.
// Let the new worker cache that same URL so it can resolve saved outfits on
// an offline reload. Don't populate another version's cache from the page.
async function cacheCatalogAfterInstall(): Promise<void> {
 if (!navigator.onLine) {
  window.addEventListener('online', cacheCatalogAfterInstall, {once: true});
  return;
 }
 try {
  if (!await matchFromCacheStorage(UI5_CATALOG_URL)) {
   const res = await fetch(UI5_CATALOG_URL);
   if (res.ok) await res.arrayBuffer();
  }
 } catch {
  // Installed art stays optional when storage or connectivity is unavailable.
 }
}

export function setUi5CatalogForTest(
 override: Ui5ArtCatalog | RawUi5ArtCatalog | null,
 availabilityPredicate?: ((url: string) => boolean) | null
): void {
 const normalized = override ? normalizeUi5Catalog(override) : null;
 testCatalogOverride = normalized;
 testAssetAvailabilityOverride = availabilityPredicate ?? null;
 cachedCatalog = normalized;
 catalogPromise = normalized ? Promise.resolve(normalized) : null;
 notifyCatalogListeners();
}

export async function loadUi5ArtCatalog(): Promise<Ui5ArtCatalog> {
 if (testCatalogOverride) return testCatalogOverride;
 if (cachedCatalog && cachedCatalog !== EMPTY_UI5_CATALOG) {
  // A cached catalog loaded while offline has no online inventory until we reconnect.
  if (!shippedAssetsCache && typeof navigator !== 'undefined' && navigator.onLine) await loadShippedAssetSet();
  return cachedCatalog;
 }
 if (catalogPromise) return catalogPromise;

 const task = (async (): Promise<Ui5ArtCatalog> => {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
   cachedCatalog = EMPTY_UI5_CATALOG;
   return cachedCatalog;
  }

  // 1. ServiceWorker CacheStorage first (zero network traffic, works offline).
  const swCached = await matchFromCacheStorage(UI5_CATALOG_URL);
  if (swCached && swCached.ok) {
   try {
    const parsed = (await swCached.json()) as RawUi5ArtCatalog;
    if (parsed && typeof parsed === 'object') {
     if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      await loadShippedAssetSet();
     } else {
      // On an offline reload, synchronous wardrobe and furniture lookups may use only
      // entries actually present in the game cache. Missing packs stay on base art.
      const prefix = new URL('./art/ui5/', location.href).href;
      for (const name of await window.caches.keys()) {
       if (!name.startsWith('oot-alpha-')) continue;
       const cache = await window.caches.open(name);
       if (!await cache.match(UI5_CATALOG_URL)) continue;
       for (const {url} of await cache.keys()) {
        if (url.startsWith(prefix)) swVerifiedUrls.add('./art/ui5/' + url.slice(prefix.length));
       }
      }
     }
     cachedCatalog = normalizeUi5Catalog(parsed);
     notifyCatalogListeners();
     return cachedCatalog;
    }
   } catch {
    // Ignore malformed cache entry and continue.
   }
  }

  // 2. Offline and not cached: graceful procedural fallback.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
   cachedCatalog = EMPTY_UI5_CATALOG;
   return cachedCatalog;
  }

  // 3. Shipped bundle manifest guard.
  const shipped = await loadShippedAssetSet();
  if (shipped !== null && !shipped.has(UI5_CATALOG_REL)) {
   cachedCatalog = EMPTY_UI5_CATALOG;
   return cachedCatalog;
  }

  // 4. Vite dev mode without `offline-assets.json`.
  if (shipped === null) {
   const isDev = Boolean((import.meta as unknown as {env?: {DEV?: boolean}}).env?.DEV);
   if (!isDev) {
    cachedCatalog = EMPTY_UI5_CATALOG;
    return cachedCatalog;
   }
  }

  try {
   const sw = navigator.serviceWorker;
   const controlled = !!sw?.controller;
   const res = await fetch(UI5_CATALOG_URL);
   if (res.ok) {
    const data = (await res.json()) as RawUi5ArtCatalog;
    if (data && typeof data === 'object') {
     cachedCatalog = normalizeUi5Catalog(data);
     if (sw && !controlled) {
      if (sw.controller) void cacheCatalogAfterInstall();
      else sw.addEventListener('controllerchange', cacheCatalogAfterInstall, {once: true});
     }
     notifyCatalogListeners();
     return cachedCatalog;
    }
   }
  } catch {
   // Fall back cleanly to procedural rendering.
  }

  cachedCatalog = EMPTY_UI5_CATALOG;
  return cachedCatalog;
 })();

 catalogPromise = task;
 try {
  return await task;
 } finally {
  // A cold offline miss must not prevent an in-place retry once the pack is available.
  if (catalogPromise === task) catalogPromise = null;
 }
}

/**
 * Synchronous zero-404 availability guard backed by `testCatalogOverride`, verified SW CacheStorage hits,
 * and `offline-assets.json` (`shippedAssetsCache`).
 */
export function isUi5AssetAvailableSync(relOrUrl: string): boolean {
 if (!relOrUrl) return false;
 const url = toUrl(relOrUrl);
 if (testAssetAvailabilityOverride) return testAssetAvailabilityOverride(url);
 if (testCatalogOverride) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
 }
 if (swVerifiedUrls.has(url)) return true;
 if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
 const rel = normalizeRelPath(url);
 if (shippedAssetsCache !== null) return shippedAssetsCache.has(rel);
 if (cachedCatalog && cachedCatalog !== EMPTY_UI5_CATALOG) {
  return Boolean((import.meta as unknown as {env?: {DEV?: boolean}}).env?.DEV);
 }
 return false;
}

export async function isUi5AssetAvailable(relOrUrl: string): Promise<boolean> {
 if (!relOrUrl) return false;
 const url = toUrl(relOrUrl);
 if (testAssetAvailabilityOverride) return testAssetAvailabilityOverride(url);
 if (testCatalogOverride) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
 }
 const rel = normalizeRelPath(url);

 const hit = await matchFromCacheStorage(url);
 if (hit && hit.ok) return true;
 if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

 const shipped = await loadShippedAssetSet();
 if (shipped !== null) return shipped.has(rel);
 if (Boolean((import.meta as unknown as {env?: {DEV?: boolean}}).env?.DEV) && cachedCatalog && cachedCatalog !== EMPTY_UI5_CATALOG) {
  return true;
 }
 return false;
}

/** A-2 / A-4: `tier='flagship'` prefers the `<id>_flagship` patch set and falls back to base. */
export function resolveUi5FacePatch(
 characterId: string,
 expression: Ui5FaceExpressionKey,
 tier: 'base' | 'flagship' = 'base'
): {url: string; rectPct?: [number, number, number, number]} | null {
 const cat = peekUi5ArtCatalog();
 const flagshipKey = `${characterId}_flagship`;
 const entry =
  (tier === 'flagship' ? cat.facePatches?.[flagshipKey]?.[expression] : undefined) ??
  cat.facePatches?.[characterId]?.[expression];
 if (!entry?.file) return null;
 const url = toUrl(entry.file);
 return entry.rectPct ? {url, rectPct: entry.rectPct} : {url};
}

export function resolveUi5OutfitArt(characterId: string, series: OutfitSeriesId): Ui5OutfitArtEntry | null {
 if (series === 'base') return null;
 const entry = peekUi5ArtCatalog().outfitPortraits?.[characterId]?.[series];
 if (!entry) return null;
 const out: Ui5OutfitArtEntry = {};
 if (entry.rigId) out.rigId = entry.rigId;
 if (entry.base) out.base = toUrl(entry.base);
 if (entry.flagship) out.flagship = toUrl(entry.flagship);
 if (entry.avatar) out.avatar = toUrl(entry.avatar);
 if (entry.topper) out.topper = toUrl(entry.topper);
 if (entry.rig) out.rig = toUrl(entry.rig);
 if (entry.avatarCropPx) out.avatarCropPx = entry.avatarCropPx;
 if (entry.topperAnchorPx) out.topperAnchorPx = entry.topperAnchorPx;
 if (typeof entry.suppressTopEarPatch === 'boolean') out.suppressTopEarPatch = entry.suppressTopEarPatch;
 return out;
}

/** A-6b: academy workshop chibi rig shipped under `ui5/chibi/characters/<id>_academy/`. */
export function resolveUi5AcademyRig(characterId: string): string | null {
 const clean = characterId.replace(/_academy$/, '');
 const file =
  peekUi5ArtCatalog().academyChibi?.[clean]?.rigJson ??
  peekUi5ArtCatalog().outfitPortraits?.[clean]?.academy?.rig;
 return file ? toUrl(file) : null;
}

export function resolveUi5ChibiExt(characterId: string, poseKey: Ui5ChibiExtPoseKey): string | null {
 const file = peekUi5ArtCatalog().chibiV3Frames?.[characterId]?.[poseKey];
 return file ? toUrl(file) : null;
}

export function resolveUi5ChibiExtAnchors(characterId: string, poseKey: Ui5ChibiExtPoseKey): Ui5ChibiAnchors | null {
 return peekUi5ArtCatalog().chibiV3Anchors?.[characterId]?.[poseKey] ?? null;
}

/**
 * A-7 + Batch 28: dual-layer & single-layer era furniture (`<kind>-back`, `<kind>-front`, `<kind>-preview`).
 * Prevents double-mounting single-layer props when a catalog lists `<kind>-front` instead of `<kind>-back`.
 */
export function resolveUi5EraFurnitureArt(
 kind: string,
 era: Exclude<FurnitureEraTheme, 'auto'>,
 layer: 'front' | 'back' | 'preview' = 'front'
): string | null {
 const table = peekUi5ArtCatalog().eraFurniture?.[era];
 if (!table) return null;
 const isSingleBack = SINGLE_BACK_LAYER_FURNITURE_KINDS.has(kind);
 let file: string | undefined;
 if (layer === 'preview') {
  file = table[`${kind}-preview`] ?? table[`${kind}-front`] ?? table[`${kind}-back`] ?? table[kind];
 } else if (isSingleBack) {
  if (layer === 'back') {
   file = table[`${kind}-back`] ?? table[`${kind}-front`] ?? table[kind];
  } else {
   // Only emit a `front` layer for a single-layer kind if the catalog explicitly provides BOTH `back` and `front`.
   file = table[`${kind}-back`] && table[`${kind}-front`] ? table[`${kind}-front`] : undefined;
  }
 } else {
  file = table[`${kind}-${layer}`] ?? (layer === 'front' ? table[kind] : undefined);
 }
 if (!file) return null;
 const url = toUrl(file);
 return isUi5AssetAvailableSync(url) ? url : null;
}

export function resolveUi5SkyboxArt(slotName: 'morning' | 'afternoon' | 'evening' | 'night'): string | null {
 const file = peekUi5ArtCatalog().skyboxes?.[slotName];
 if (!file) return null;
 const url = toUrl(file);
 return isUi5AssetAvailableSync(url) ? url : null;
}

/** A-8: `world/{title-*, moving-to-*, fg-*}` keyed by basename. */
export function resolveUi5WorldArt(key: string): string | null {
 const clean = stripExt(key);
 const file = peekUi5ArtCatalog().world?.[clean];
 if (!file) return null;
 const url = toUrl(file);
 return isUi5AssetAvailableSync(url) ? url : null;
}

/** Batch 29: `outcomes/outcome-*.webp` keyed by basename (`outcome-m8-clinic`, `outcome-project-winter-grid`, etc.). */
export function resolveUi5OutcomeArt(slotOrKey: string): string | null {
 const clean = stripExt(slotOrKey);
 const cat = peekUi5ArtCatalog();
 const file =
  cat.outcomes?.[clean] ??
  (clean.startsWith('outcome-') ? undefined : cat.outcomes?.[`outcome-${clean}`]) ??
  cat.world?.[clean];
 if (!file) return null;
 const url = toUrl(file);
 return isUi5AssetAvailableSync(url) ? url : null;
}

/** Batch 30A: Plan B 4-character 2.5D micro-skeletal mesh rig entry (`mesh-rigs/<rigKey>/mesh-rig.json`). */
export function resolveUi5MeshRig(
 rigKey: string
): {rigJsonUrl: string; parts: Record<string, string>} | null {
 const entry = peekUi5ArtCatalog().meshRigs?.[rigKey];
 if (!entry?.rigJson) return null;
 const parts: Record<string, string> = {};
 for (const [k, f] of Object.entries(entry.parts ?? {})) {
  if (f) parts[k] = toUrl(f);
 }
 return {
  rigJsonUrl: toUrl(entry.rigJson),
  parts
 };
}

/** Batch 30B: 4 mastered `.opus` BGM tracks (`ui5/audio/<trackId>.opus`). */
export function resolveUi5AudioTrackUrl(trackId: ConcreteUi5AudioTrackId): string | null {
 const file = peekUi5ArtCatalog().audio?.[trackId];
 return file ? toUrl(file) : null;
}
