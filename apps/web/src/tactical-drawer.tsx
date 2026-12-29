import { useEffect, useRef } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Icon } from './icons.js';
import { BrassCornerFrame } from './ornaments.js';
import { buildTipText } from './tooltip-copy.js';

/**
 * UI 4.0 60:40 Non-Blocking Cold-Press Watercolor Paper Tactical Drawer (`TacticalDrawer`).
 * Keeps `<Scene paused={false} />` alive in the left 62%+ of the viewport on desktop
 * (or top 46dvh on `<680px` mobile portrait), framed with warm brass filigree corners.
 */
export function TacticalDrawer({
 open,
 title,
 badge,
 english,
 inspectTips,
 onToggleInspectTips,
 onOpenOffice,
 backAction,
 notice,
 close,
 returnFocus,
 children
}: {
 open: boolean;
 title: string;
 badge?: string | undefined;
 english: boolean;
 inspectTips?: boolean | undefined;
 onToggleInspectTips?: (() => void) | undefined;
 onOpenOffice?: (() => void) | undefined;
 backAction?: { label: string; onClick: () => void } | null | undefined;
 notice?: ComponentChildren;
 close: () => void;
 returnFocus?: (() => HTMLElement | null) | undefined;
 children: ComponentChildren;
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const drawerRef = useRef<HTMLElement>(null);
 const cbRef = useRef({ close, backAction, returnFocus });
 cbRef.current = { close, backAction, returnFocus };

 useEffect(() => {
  if (!open) return;
  const node = drawerRef.current;
  if (node && !node.contains(document.activeElement)) {
   const firstBtn = node.querySelector<HTMLElement>('.ui3-drawer-body button:not(:disabled), .ui3-drawer-head button:not(:disabled)');
   (firstBtn ?? node).focus({ preventScroll: true });
  }
  const onKey = (e: KeyboardEvent) => {
   if (document.querySelector('dialog[open], .ui4-cinematic-theater')) return;
   if (e.key === 'Escape') {
    if (document.querySelector('#ui3-smart-tooltip.is-open')) return;
    e.preventDefault();
    e.stopPropagation();
    if (cbRef.current.backAction) {
     cbRef.current.backAction.onClick();
     return;
    }
    cbRef.current.close();
   }
  };
  window.addEventListener('keydown', onKey);
  return () => {
   window.removeEventListener('keydown', onKey);
   requestAnimationFrame(() => {
    if (!document.querySelector('dialog[open], .ui4-cinematic-theater')) {
     cbRef.current.returnFocus?.()?.focus({ preventScroll: true });
    }
   });
  };
 }, [open]);

 if (!open) return null;

 return (
  <aside
   ref={drawerRef}
   tabIndex={-1}
   class="ui3-tactical-drawer ui4-cold-press-paper"
   data-tactical-drawer="open"
   aria-label={title}
  >
   <BrassCornerFrame />
   <header class="ui3-drawer-head">
    <div class="ui3-drawer-title-group">
     {backAction && (
      <button
       type="button"
       class="ui3-drawer-icon-btn"
       data-drawer-back="true"
       aria-label={backAction.label}
       data-tip={buildTipText({ title: backAction.label })}
       onClick={backAction.onClick}
      >
       <Icon name="back" />
      </button>
     )}
     {badge && <span class="ui3-drawer-badge ui4-enamel-pill">{badge}</span>}
     <h2>{title}</h2>
    </div>
    <div class="ui3-drawer-actions">
     {!backAction && onOpenOffice && (
      <button
       type="button"
       class="ui3-drawer-icon-btn"
       aria-label={tr('空间排座与邻接布置', 'Arrange seats & adjacency')}
       data-tip={buildTipText({
        title: tr('空间排座布置', 'Spatial seat layout'),
        note: tr('调整双屏联排 (+6%) 与机柜白噪音位置', 'Arrange dual-desk pairs (+6%) & rack adjacency')
       })}
       onClick={onOpenOffice}
      >
       <Icon name="sliders" />
      </button>
     )}
     {onToggleInspectTips && (
      <button
       type="button"
       class="ui3-drawer-icon-btn"
       data-inspect-toggle="true"
       aria-pressed={!!inspectTips}
       aria-label={tr('词条点按透视开关', 'Tap-to-inspect tooltips')}
       data-tip={buildTipText({
        title: tr('词条透视模式', 'Tooltip inspect mode'),
        note: tr('开启后轻点任意带说明控件仅展示词条气泡，不执行操作', 'When enabled, tapping any labeled control previews its tooltip without executing')
       })}
       onClick={onToggleInspectTips}
      >
       <Icon name="info" />
      </button>
     )}
     <button
      type="button"
      class="ui3-drawer-icon-btn"
      data-drawer-close="true"
      aria-label={tr('收起抽屉', 'Collapse drawer')}
      data-tip={buildTipText({
       title: tr('收起战术抽屉 (Esc)', 'Collapse drawer (Esc)'),
       note: tr('回到 100% 全景活体工坊', 'Return to 100% panoramic live workshop')
      })}
      onClick={close}
     >
      <Icon name="close" />
     </button>
    </div>
   </header>
   {notice && <div class="ui3-drawer-notice">{notice}</div>}
   <div class="ui3-drawer-body">{children}</div>
  </aside>
 );
}
