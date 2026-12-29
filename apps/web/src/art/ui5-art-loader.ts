import type {
 FurnitureEraTheme,
 OutfitSeriesId,
 UniversalAccessoryId,
 VinylTrackId
} from '../ui5-domain-bridge.js';

export type Ui5FaceExpressionKey =
 | 'neutral'
 | 'blink'
 | 'happy'
 | 'confident'
 | 'flustered'
 | 'serious'
 | 'surprised';

export type Ui5ChibiExtPoseKey = 'walk_b_3q' | 'work_b_front' | 'work_sip_front' | 'react_front';

export interface Ui5ArtCatalog {
 schemaVersion: 1;
 facePatches?: Record<
  string,
  Partial<Record<Ui5FaceExpressionKey, {file: string; rectPct?: [number, number, number, number]}>>
 >;
 outfitPortraits?: Record<
  string,
  Partial<Record<OutfitSeriesId, {base?: string; flagship?: string; avatar?: string; topper?: string}>>
 >;
 academyChibi?: Record<string, {rigJson: string}>;
 chibiV3Frames?: Record<string, Partial<Record<Ui5ChibiExtPoseKey, string>>>;
 accessories?: Partial<Record<UniversalAccessoryId, string>>;
 eraFurniture?: Partial<Record<'garage' | 'studio' | 'agi', Record<string, string>>>;
 skyboxes?: Partial<Record<'morning' | 'afternoon' | 'evening' | 'night', string>>;
 trinkets?: Record<string, string>;
 world?: Record<string, string>;
 audio?: Partial<Record<Exclude<VinylTrackId, 'auto'>, string>>;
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
 * Reads `./offline-assets.json` (which is always shipped in `dist/` and whitelisted in `lab.mjs`)
 * so we know before issuing any HTTP GET whether Thread 1's `art/ui5/**` files exist in the bundle.
 * This guarantees 0 HTTP 404 requests and 0 console errors when `art/ui5/` has not merged yet
 * or when running offline without warmed on-demand packs.
 */
async function loadShippedAssetSet(): Promise<ReadonlySet<string> | null> {
 if (shippedAssetsCache) return shippedAssetsCache;
 if (typeof window === 'undefined' || typeof fetch !== 'function') return null;

 // When offline, never hit the network for `offline-assets.json` (it is not in SW CORE cache).
 if (typeof navigator !== 'undefined' && navigator.onLine === false) {
  return null;
 }

 try {
  const res = await fetch('./offline-assets.json', {cache: 'force-cache'});
  if (!res.ok) return null;
  const json = (await res.json()) as {assets?: unknown};
  if (Array.isArray(json.assets)) {
   shippedAssetsCache = new Set(json.assets.filter((x): x is string => typeof x === 'string'));
   return shippedAssetsCache;
  }
 } catch {
  // In Vite dev server or restricted test runners without offline-assets.json, fall back safely.
 }
 return null;
}

export function peekUi5ArtCatalog(): Ui5ArtCatalog {
 return testCatalogOverride ?? cachedCatalog ?? EMPTY_UI5_CATALOG;
}

export function setUi5CatalogForTest(override: Ui5ArtCatalog | null): void {
 testCatalogOverride = override;
 cachedCatalog = override;
 catalogPromise = override ? Promise.resolve(override) : null;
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

  // 1. Check ServiceWorker CacheStorage first (zero network traffic, works offline).
  const swCached = await matchFromCacheStorage(UI5_CATALOG_URL);
  if (swCached && swCached.ok) {
   try {
    const parsed = (await swCached.json()) as Ui5ArtCatalog;
    if (parsed && typeof parsed === 'object') {
     cachedCatalog = parsed;
     return parsed;
    }
   } catch {
    // Ignore malformed cache entry and continue.
   }
  }

  // 2. If offline and not in SW cache, return graceful procedural fallback immediately (0 errors).
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
   cachedCatalog = EMPTY_UI5_CATALOG;
   return cachedCatalog;
  }

  // 3. Check shipped bundle manifest so pre-merge builds never emit a 404 for `./art/ui5/catalog.json`.
  const shipped = await loadShippedAssetSet();
  if (shipped !== null && !shipped.has(UI5_CATALOG_REL)) {
   cachedCatalog = EMPTY_UI5_CATALOG;
   return cachedCatalog;
  }

  // 4. In Vite dev mode without `offline-assets.json`, only fetch if explicitly present; catch cleanly.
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
    const data = (await res.json()) as Ui5ArtCatalog;
    if (data && typeof data === 'object') {
     cachedCatalog = data;
     return data;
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
 const rel = normalizeRelPath(relOrUrl);
 const url = `./${rel}`;

 const hit = await matchFromCacheStorage(url);
 if (hit && hit.ok) return true;

 if (typeof navigator !== 'undefined' && navigator.onLine === false) {
  return false;
 }

 const shipped = await loadShippedAssetSet();
 if (shipped !== null) {
  return shipped.has(rel);
 }
 return false;
}

export function resolveUi5FacePatch(
 characterId: string,
 expression: Ui5FaceExpressionKey
): {url: string; rectPct?: [number, number, number, number]} | null {
 const cat = peekUi5ArtCatalog();
 const entry = cat.facePatches?.[characterId]?.[expression];
 if (!entry?.file) return null;
 const url = entry.file.startsWith('./') ? entry.file : `./art/ui5/${normalizeRelPath(entry.file)}`;
 return entry.rectPct ? {url, rectPct: entry.rectPct} : {url};
}

export function resolveUi5OutfitArt(
 characterId: string,
 series: OutfitSeriesId
): {base?: string; flagship?: string; avatar?: string; topper?: string} | null {
 if (series === 'base') return null;
 const cat = peekUi5ArtCatalog();
 const entry = cat.outfitPortraits?.[characterId]?.[series];
 if (!entry) return null;
 const prefix = (p: string | undefined) =>
  p ? (p.startsWith('./') ? p : `./art/ui5/${normalizeRelPath(p)}`) : undefined;
 const base = prefix(entry.base);
 const flagship = prefix(entry.flagship);
 const avatar = prefix(entry.avatar);
 const topper = prefix(entry.topper);
 return {
  ...(base ? {base} : {}),
  ...(flagship ? {flagship} : {}),
  ...(avatar ? {avatar} : {}),
  ...(topper ? {topper} : {})
 };
}

export function resolveUi5ChibiExt(
 characterId: string,
 poseKey: Ui5ChibiExtPoseKey
): string | null {
 const cat = peekUi5ArtCatalog();
 const file = cat.chibiV3Frames?.[characterId]?.[poseKey];
 if (!file) return null;
 return file.startsWith('./') ? file : `./art/ui5/${normalizeRelPath(file)}`;
}

export function resolveUi5EraFurnitureArt(
 kind: string,
 era: Exclude<FurnitureEraTheme, 'auto'>
): string | null {
 const cat = peekUi5ArtCatalog();
 const file = cat.eraFurniture?.[era]?.[kind];
 if (!file) return null;
 return file.startsWith('./') ? file : `./art/ui5/${normalizeRelPath(file)}`;
}

export function resolveUi5SkyboxArt(
 slotName: 'morning' | 'afternoon' | 'evening' | 'night'
): string | null {
 const cat = peekUi5ArtCatalog();
 const file = cat.skyboxes?.[slotName];
 if (!file) return null;
 return file.startsWith('./') ? file : `./art/ui5/${normalizeRelPath(file)}`;
}

export function resolveUi5WorldArt(key: string): string | null {
 const cat = peekUi5ArtCatalog();
 const file = cat.world?.[key];
 if (!file) return null;
 return file.startsWith('./') ? file : `./art/ui5/${normalizeRelPath(file)}`;
}

export function resolveUi5AudioTrackUrl(trackId: Exclude<VinylTrackId, 'auto'>): string | null {
 const cat = peekUi5ArtCatalog();
 const file = cat.audio?.[trackId];
 if (!file) return null;
 return file.startsWith('./') ? file : `./art/ui5/${normalizeRelPath(file)}`;
}
