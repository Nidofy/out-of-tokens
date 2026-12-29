import {useEffect, useRef, useState} from 'preact/hooks';
import {isUi5AssetAvailable, loadUi5ArtCatalog, resolveUi5WorldArt} from './art/ui5-art-loader.js';
import type {GameView} from 'oot-platform';
import {GameGlyph} from './game-glyphs.js';
import {chapterBannerArt} from './generated-art.js';
import {visualReviewEnabled} from './visual-review.js';

const TITLE_SEEN_SESSION_KEY = 'oot-ui5-title-seen';
const MOVING_WORLD_ART: Readonly<Record<number, string>> = {
 1: 'moving-to-incubator',
 2: 'moving-to-office',
 3: 'moving-to-campus',
 4: 'moving-to-lab'
};

/**
 * Prefers a UI 5.0 `world/*` illustration once it is cached or shipped; otherwise keeps the CORE
 * fallback, so the first frame never waits on a deferred asset and offline play degrades silently.
 */
function useUi5WorldArt(key: string | null, fallback: string): string {
 const [src, setSrc] = useState(fallback);
 useEffect(() => {
  setSrc(fallback);
  if (!key) return;
  let alive = true;
  void loadUi5ArtCatalog().then(async () => {
   const url = resolveUi5WorldArt(key);
   if (url && alive && (await isUi5AssetAvailable(url)) && alive) setSrc(url);
  });
  return () => {
   alive = false;
  };
 }, [key, fallback]);
 return src;
}

/**
 * Determines whether to present the dynamic cast Title Screen on initial load.
 * - `?title=1` explicitly forces the Title Screen open (for UI 5.0 browser verification & manual preview).
 * - `?autostart=1`, `visualReviewEnabled`, `isLab`, `?animation-time`, or automated `navigator.webdriver`
 *   bypass seamlessly into the workshop so existing regression harnesses have zero friction.
 */
export function shouldShowInitialTitleScreen(isLab = false): boolean {
 if (typeof window === 'undefined') return false;
 try {
  const sp = new URLSearchParams(window.location.search);
  if (sp.get('title') === '1') return true;
  if (
   sp.get('autostart') === '1' ||
   sp.has('animation-time') ||
   isLab ||
   visualReviewEnabled ||
   (typeof navigator !== 'undefined' && navigator.webdriver === true)
  ) {
   return false;
  }
  return window.sessionStorage.getItem(TITLE_SEEN_SESSION_KEY) !== '1';
 } catch {
  return false;
 }
}

export function markTitleScreenEntered(): void {
 if (typeof window === 'undefined') return;
 try {
  window.sessionStorage.setItem(TITLE_SEEN_SESSION_KEY, '1');
 } catch {
  // Ignore private-mode storage limits.
 }
}

/**
 * UI 5.0 Commercial Dynamic Cast Title Screen (`TitleScreenOverlay`).
 * Exclusively uses starter CORE assets (`garage.webp` + `bluewhale`, `qwen`, `llama`, `mistral` chibis)
 * so zero deferred neighbor assets are ever fetched before entering a save (`0` neighbor cache leaks!).
 */
export function TitleScreenOverlay({
 open,
 view,
 english,
 dark,
 still,
 onContinue,
 onNewRun,
 onOpenSaves,
 onToggleLocale,
 onToggleTheme
}: {
 open: boolean;
 view: GameView;
 english: boolean;
 dark: boolean;
 still: boolean;
 onContinue: () => void;
 onNewRun: () => void;
 onOpenSaves: () => void;
 onToggleLocale: () => void;
 onToggleTheme: () => void;
}) {
 const primaryBtnRef = useRef<HTMLButtonElement>(null);
 const backdrop = useUi5WorldArt(open ? 'title-studio-golden-hour-bg' : null, './art/garage.webp');
 const castFgSrc = useUi5WorldArt(open ? 'title-cast-foreground' : null, '');
 const castForeground = castFgSrc.length > 0 ? castFgSrc : null;

 useEffect(() => {
  if (!open || typeof window === 'undefined') return;
  const frame = window.requestAnimationFrame(() => {
   primaryBtnRef.current?.focus({preventScroll: true});
  });
  const onKey = (e: KeyboardEvent) => {
   if (e.key === 'Escape') {
    e.preventDefault();
    markTitleScreenEntered();
    onContinue();
   }
  };
  window.addEventListener('keydown', onKey);
  return () => {
   if (typeof window !== 'undefined') {
    window.cancelAnimationFrame(frame);
    window.removeEventListener('keydown', onKey);
   }
  };
 }, [open]);

 if (!open) return null;
 const tr = (zh: string, en: string) => (english ? en : zh);
 const chapter = view.campaign?.chapter ?? 0;
 const hasProgress = view.absoluteSlot > 0 || view.jobs.some(j => j.status === 'delivered');

 return (
  <div
   class={`ui5-title-screen${still ? ' is-still' : ''}`}
   role="dialog"
   aria-modal="true"
   aria-label={tr('《Out of Tokens》主菜单', 'Out of Tokens Main Menu')}
  >
   <img class="ui5-title-backdrop" src={backdrop} alt="" aria-hidden="true" />
   {castForeground && <img class="ui5-title-cast-fg" src={castForeground} alt="" aria-hidden="true" />}
   <div class="ui5-title-scrim" aria-hidden="true" />

   {/* Starter CORE Cast Ensemble Diorama (0 deferred neighbor fetches) */}
   <div class="ui5-title-cast" aria-hidden="true">
    <img class="ui5-cast-chibi is-c0" src="./art/chibi/characters/bluewhale/stand_3q.webp" alt="" />
    <img class="ui5-cast-chibi is-c1" src="./art/chibi/characters/qwen/stand_3q.webp" alt="" />
    <img class="ui5-cast-chibi is-c2" src="./art/chibi/characters/llama/walk_3q.webp" alt="" />
    <img class="ui5-cast-chibi is-c3" src="./art/chibi/characters/mistral/stand_3q.webp" alt="" />
   </div>

   <div class="ui5-title-content">
    <div class="ui5-title-crest">
     <span class="ui5-title-eyebrow">
      ✦ STUDIO MANAGEMENT &amp; AI TEAMBUILDING RPG ✦
     </span>
     <h1>OUT OF TOKENS</h1>
     <p class="ui5-title-sub">
      {tr(
       '从开源车库到最后一个 Token —— 与 26 位模型伙伴并肩交付的温暖经营物语',
       'From an open-source garage to the very last token — build a warm studio with 26 model teammates'
      )}
     </p>
    </div>

    <nav class="ui5-title-menu" aria-label={tr('开屏主菜单', 'Title menu actions')}>
     <button
      ref={primaryBtnRef}
      type="button"
      class="primary ui5-title-btn"
      data-title-continue
      onClick={() => {
       markTitleScreenEntered();
       onContinue();
      }}
     >
      <GameGlyph name="home" size={18} />
      <span>
       {hasProgress
        ? tr(`继续经营 · 第 ${view.day} 天 (Ch.${chapter})`, `Continue · Day ${view.day} (Ch.${chapter})`)
        : tr('推门进入工坊', 'Enter Workshop')}
      </span>
     </button>

     <button
      type="button"
      class="ui5-title-btn"
      data-title-saves
      onClick={() => {
       markTitleScreenEntered();
       onContinue();
       onOpenSaves();
      }}
     >
      <GameGlyph name="book" size={17} />
      <span>{tr('载入存档 / 跨版本继承', 'Load & Migrate Saves')}</span>
     </button>

     <button
      type="button"
      class="ui5-title-btn"
      data-title-new
      onClick={() => {
       markTitleScreenEntered();
       onContinue();
       onNewRun();
      }}
     >
      <GameGlyph name="sparkle" size={17} />
      <span>{tr('开启新一轮创业', 'Start Fresh Studio')}</span>
     </button>

     <div class="ui5-title-quick-prefs">
      <button type="button" data-title-locale onClick={onToggleLocale}>
       {english ? '中文 / EN' : 'EN / 中文'}
      </button>
      <button type="button" data-title-theme onClick={onToggleTheme}>
       <GameGlyph name="moon" size={15} />{' '}
       <span>{dark ? tr('深色胡桃', 'Dark Walnut') : tr('暖阳水彩', 'Warm Paper')}</span>
      </button>
     </div>
    </nav>
   </div>
  </div>
 );
}

/**
 * UI 5.0 3.2s Chapter-Advance Moving-Day Parade Montage (`MovingDayCutscene`).
 * Shows starter teammates carrying packed studio boxes from the previous venue to the new chapter studio.
 */
export function MovingDayCutscene({
 fromChapter,
 toChapter,
 chapterTitle,
 english,
 still,
 onDone
}: {
 fromChapter: number;
 toChapter: number;
 chapterTitle: string;
 english: boolean;
 still: boolean;
 onDone: () => void;
}) {
 useEffect(() => {
  if (typeof window === 'undefined' || still) return;
  const t = globalThis.setTimeout(() => onDone(), 3200);
  return () => globalThis.clearTimeout(t);
 }, [still, toChapter]);
 const banner = useUi5WorldArt(MOVING_WORLD_ART[toChapter] ?? null, chapterBannerArt(toChapter));

 const tr = (zh: string, en: string) => (english ? en : zh);

 return (
  <div
   class={`ui5-moving-cutscene${still ? ' is-still' : ''}`}
   role="dialog"
   aria-modal="true"
   aria-label={tr('工作室乔迁新址过场', 'Studio Moving Day Montage')}
   onClick={onDone}
  >
   <div class="ui5-moving-card" onClick={e => e.stopPropagation()}>
    <header class="ui5-moving-head">
     <span>
      <GameGlyph name="home" size={16} /> CHAPTER {fromChapter} → CHAPTER {toChapter}
     </span>
     <button type="button" data-skip-moving onClick={onDone}>
      {tr('跳过搬家', 'Skip')}
     </button>
    </header>

    <div class="ui5-moving-stage">
     <img class="ui5-moving-banner" src={banner} alt="" />
     <div class="ui5-moving-parade" aria-hidden="true">
      {(['bluewhale', 'qwen', 'llama', 'mistral'] as const).map((id, idx) => (
       <div key={id} class="ui5-moving-mover" style={{'--mover-i': String(idx)} as Record<string, string>}>
        <img src={`./art/chibi/characters/${id}/walk_3q.webp`} alt="" />
        <span class="ui5-moving-crate">
         <GameGlyph name="gift" size={14} />
        </span>
       </div>
      ))}
     </div>
    </div>

    <div class="ui5-moving-copy">
     <h2>{tr(`乔迁大吉 · ${chapterTitle}`, `Moving Day · ${chapterTitle}`)}</h2>
     <p>
      {tr(
       '伙伴们抱起绿萝、白板磁贴与服务器机箱，把工坊招牌挂上了更大的新房间！',
       'Teammates pack the monstera pot, whiteboard magnets, and server racks into your expanded new studio!'
      )}
     </p>
    </div>
   </div>
  </div>
 );
}
