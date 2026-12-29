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
export type Ui5ArtFacePatchKey = 'blink_closed' | 'mouth_open' | 'smug' | 'flustered' | 'focused' | 'speechless' | 'sparkle';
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
export type Ui5ChibiAnchors = Partial<Record<'headTop' | 'faceCenter' | 'emoteLeft' | 'emoteRight' | 'propHand', [number, number]>> & {
 deskClipY?: number;
};
export interface Ui5FacePatchEntry {
 file: string;
 rectPct?: [number, number, number, number];
}
export interface Ui5OutfitArtEntry {
 base?: string;
 flagship?: string;
 avatar?: string;
 topper?: string;
 rig?: string;
}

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
 audio?: Partial<Record<Exclude<VinylTrackId, 'auto'>, string>>;
}

/** Raw `art/ui5/catalog.json` as written by the art tree (`schemaVersion 1`, `fileBase "./art/"`). */
export interface RawUi5Asset {
 file: string;
 id: string;
 category: string;
 rigId?: string;
 series?: string;
 era?: string;
 kind?: string;
 layer?: string;
}
export interface RawUi5ArtCatalog {
 schemaVersion?: number;
 fileBase?: string;
 assets?: readonly RawUi5Asset[];
 facePatches?: Record<string, {faceRectPct?: readonly number[]; tier?: string; patches?: Record<string, string>}>;
 optionalPoses?: Record<string, Record<string, {file?: string; anchors?: Record<string, unknown>}>>;
 outfits?: Record<string, Record<string, {portrait?: string; avatar?: string; topper?: string; rig?: string}>>;
}

export const EMPTY_UI5_CATALOG: Ui5ArtCatalog = Object.freeze({
 schemaVersion: 1
});

const UI5_CATALOG_REL = 'art/ui5/catalog.json';
const UI5_CATALOG_URL = './art/ui5/catalog.json';

let cachedCatalog: Ui5ArtCatalog | null = null;
let catalogPromise: Promise<Ui5ArtCatalog> | null = null;
let shippedAssetsCache: ReadonlySet<string> | null = null;
let testCatalogOverride: Ui5ArtCatalog | null = null;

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
 return v && v.length === 4 ? [v[0]!, v[1]!, v[2]!, v[3]!] : undefined;
}

function anchorsOf(raw: Record<string, unknown> | undefined): Ui5ChibiAnchors {
 const out: Ui5ChibiAnchors = {};
 if (!raw) return out;
 for (const key of ['headTop', 'faceCenter', 'emoteLeft', 'emoteRight', 'propHand'] as const) {
  const v = raw[key];
  if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number') out[key] = [v[0], v[1]];
 }
 if (typeof raw.deskClipY === 'number') out.deskClipY = raw.deskClipY;
 return out;
}

/** A-1 … A-8: converts the art tree catalog into the loader shape. Idempotent. */
export function normalizeUi5Catalog(raw: RawUi5ArtCatalog | Ui5ArtCatalog): Ui5ArtCatalog {
 const r = raw as RawUi5ArtCatalog;
 if (!Array.isArray(r.assets)) return raw as Ui5ArtCatalog;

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
 for (const [series, byChar] of Object.entries(r.outfits ?? {})) {
  if (!(OUTFIT_SERIES_IDS as readonly string[]).includes(series)) continue;
  for (const [id, o] of Object.entries(byChar)) {
   const entry: Ui5OutfitArtEntry = {
    ...(o.portrait ? {base: o.portrait} : {}),
    ...(o.avatar ? {avatar: o.avatar} : {}),
    ...(o.topper ? {topper: o.topper} : {}),
    ...(o.rig ? {rig: o.rig} : {})
   };
   (outfitPortraits[id] ??= {})[series as OutfitSeriesId] = entry;
  }
 }

 const academyChibi: NonNullable<Ui5ArtCatalog['academyChibi']> = {};
 const eraFurniture: Partial<Record<'garage' | 'studio' | 'agi', Record<string, string>>> = {};
 const world: Record<string, string> = {};
 for (const a of r.assets as readonly RawUi5Asset[]) {
  if (a.category === 'rig' && a.series === 'academy' && a.rigId) {
   academyChibi[a.rigId.replace(/_academy$/, '')] = {rigJson: a.file};
  }
  const era = a.era === 'garage' || a.era === 'studio' || a.era === 'agi' ? a.era : null;
  if (a.category === 'furniture' && era && a.kind && a.layer) {
   const table = (eraFurniture[era] ??= {});
   table[`${a.kind}-${a.layer}`] = a.file;
   if (a.layer === 'front') table[a.kind] = a.file;
  }
  if (a.id.startsWith('world/')) world[a.id.slice('world/'.length)] = a.file;
 }

 return {schemaVersion: 1, facePatches, facePatchTiers, chibiV3Frames, chibiV3Anchors, outfitPortraits, academyChibi, eraFurniture, world};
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
  [cat.facePatches, cat.chibiV3Frames, cat.outfitPortraits, cat.academyChibi, cat.eraFurniture, cat.world],
  refs
 );
 for (const f of refs) if (/\.(webp|json|png|opus|ogg|mp3)$/.test(f)) files.add(f);
 return [...files].map(toUrl).sort();
}

async function matchFromCacheStorage(url: string): Promise<Response | null> {
 if (typeof window === 'undefined' || !('caches' in window)) return null;
 try {
  const hit = await window.caches.match(url, {ignoreSearch: true});
  return hit ?? null;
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
 if (typeof window === 'undefined' || typeof fetch !== 'function') return null;
 if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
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
}

export function peekUi5ArtCatalog(): Ui5ArtCatalog {
 return testCatalogOverride ?? cachedCatalog ?? EMPTY_UI5_CATALOG;
}

export function setUi5CatalogForTest(override: Ui5ArtCatalog | RawUi5ArtCatalog | null): void {
 const normalized = override ? normalizeUi5Catalog(override) : null;
 testCatalogOverride = normalized;
 cachedCatalog = normalized;
 catalogPromise = normalized ? Promise.resolve(normalized) : null;
}

export async function loadUi5ArtCatalog(): Promise<Ui5ArtCatalog> {
 if (testCatalogOverride) return testCatalogOverride;
 if (cachedCatalog) return cachedCatalog;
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
     cachedCatalog = normalizeUi5Catalog(parsed);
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
   const res = await fetch(UI5_CATALOG_URL);
   if (res.ok) {
    const data = (await res.json()) as RawUi5ArtCatalog;
    if (data && typeof data === 'object') {
     cachedCatalog = normalizeUi5Catalog(data);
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
 return task;
}

export async function isUi5AssetAvailable(relOrUrl: string): Promise<boolean> {
 if (!relOrUrl) return false;
 if (testCatalogOverride) return true;
 const url = toUrl(relOrUrl);
 const rel = normalizeRelPath(url);

 const hit = await matchFromCacheStorage(url);
 if (hit && hit.ok) return true;
 if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

 const shipped = await loadShippedAssetSet();
 if (shipped !== null) return shipped.has(rel);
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
 if (entry.base) out.base = toUrl(entry.base);
 if (entry.flagship) out.flagship = toUrl(entry.flagship);
 if (entry.avatar) out.avatar = toUrl(entry.avatar);
 if (entry.topper) out.topper = toUrl(entry.topper);
 if (entry.rig) out.rig = toUrl(entry.rig);
 return out;
}

/** A-6b: academy workshop chibi rig shipped under `ui5/chibi/characters/<id>_academy/`. */
export function resolveUi5AcademyRig(characterId: string): string | null {
 const file = peekUi5ArtCatalog().academyChibi?.[characterId.replace(/_academy$/, '')]?.rigJson;
 return file ? toUrl(file) : null;
}

export function resolveUi5ChibiExt(characterId: string, poseKey: Ui5ChibiExtPoseKey): string | null {
 const file = peekUi5ArtCatalog().chibiV3Frames?.[characterId]?.[poseKey];
 return file ? toUrl(file) : null;
}

export function resolveUi5ChibiExtAnchors(characterId: string, poseKey: Ui5ChibiExtPoseKey): Ui5ChibiAnchors | null {
 return peekUi5ArtCatalog().chibiV3Anchors?.[characterId]?.[poseKey] ?? null;
}

/** A-7: dual-layer era furniture (`<kind>-back`, `<kind>-front`, `<kind>-preview`). */
export function resolveUi5EraFurnitureArt(
 kind: string,
 era: Exclude<FurnitureEraTheme, 'auto'>,
 layer: 'front' | 'back' | 'preview' = 'front'
): string | null {
 const table = peekUi5ArtCatalog().eraFurniture?.[era];
 const file = table?.[`${kind}-${layer}`] ?? (layer === 'front' ? table?.[kind] : undefined);
 return file ? toUrl(file) : null;
}

export function resolveUi5SkyboxArt(slotName: 'morning' | 'afternoon' | 'evening' | 'night'): string | null {
 const file = peekUi5ArtCatalog().skyboxes?.[slotName];
 return file ? toUrl(file) : null;
}

/** A-8: `world/{title-*, moving-to-*, fg-*}` keyed by basename. */
export function resolveUi5WorldArt(key: string): string | null {
 const file = peekUi5ArtCatalog().world?.[key];
 return file ? toUrl(file) : null;
}

export function resolveUi5AudioTrackUrl(trackId: Exclude<VinylTrackId, 'auto'>): string | null {
 const file = peekUi5ArtCatalog().audio?.[trackId];
 return file ? toUrl(file) : null;
}
