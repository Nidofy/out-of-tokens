import type { CityPublicView, CityTenderView, GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import { resolveAvatarArt } from './art/portrait-resolver.js';
import { resolveTownMapBackdropArt } from './art/story-expansion-resolver.js';
import { names } from './presentation.js';
import {
 buildTipText,
 formatCalendarSlot,
 formatDiscountRangePermille
} from './tooltip-copy.js';

interface LandmarkAnchor {
 xPct: number;
 yPct: number;
 roofColor: string;
}

const ORG_LANDMARKS: Readonly<Record<string, LandmarkAnchor>> = {
 'book-house': { xPct: 18, yPct: 30, roofColor: '#B45309' },
 'tea-chain': { xPct: 34, yPct: 58, roofColor: '#15803D' },
 museum: { xPct: 20, yPct: 72, roofColor: '#6D28D9' },
 infra: { xPct: 76, yPct: 26, roofColor: '#0369A1' },
 commons: { xPct: 54, yPct: 28, roofColor: '#0F766E' },
 launch: { xPct: 80, yPct: 54, roofColor: '#4338CA' },
 boutique: { xPct: 52, yPct: 68, roofColor: '#9A3412' },
 budget: { xPct: 74, yPct: 76, roofColor: '#B91C1C' },
 wrapper: { xPct: 38, yPct: 82, roofColor: '#92400E' }
};

/**
 * UI 3.1 Silicon Metro S4 3/4 Hand-Painted Watercolor Panorama (`MetroPanorama`).
 * Reuses shipped watercolor town backdrop + crisp district SVG diorama (`CORE +0 B`),
 * with live architectural affordances:
 * - Floating `✉️` envelope on open-tender rooftops
 * - Scouting teammate circular avatar hanging under eaves
 * - Rival studio red chimney smoke & `🔥` capacity load indicator
 */
export function MetroPanorama({
 city,
 view,
 english,
 labelFor,
 orgEmblemFor,
 onSelectTender,
 onSwitchToList
}: {
 city: CityPublicView;
 view: GameView;
 english: boolean;
 labelFor: (key: string) => string;
 orgEmblemFor: (orgId: string) => string | null;
 onSelectTender: (tenderId: string, origin: HTMLElement) => void;
 onSwitchToList: () => void;
}) {
 const tr = (zh: string, en: string) => (english ? en : zh);
 const mapSrc = resolveTownMapBackdropArt();
 const activeStatuses = new Set(['open', 'building', 'ready', 'submitted', 'hearing', 'offered', 'signed']);
 const openTenders = city.tenders.filter(t => activeStatuses.has(t.status));

 const trendHead = city.week.trendKeys.map(labelFor).join(' · ') || tr('市场平稳', 'Steady');
 const nextWeekText = city.week.nextWeekKeys.map(labelFor).join(' · ') || tr('常态轮转', 'Normal cycle');

 return (
  <section class="ui3-metro-panorama" aria-label={tr('算力城三大街区水彩沙盘', 'Silicon Metro watercolor district panorama')}>
   {mapSrc && <img class="ui3-metro-bg" src={mapSrc} alt="" decoding="async" onError={e => { e.currentTarget.style.display = 'none'; }} />}

   {/* Vector watercolor district diorama fallback & road overlay */}
   <svg class="ui3-metro-diorama-svg" viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true">
    <defs>
     <radialGradient id="metroSun" cx="45%" cy="38%" r="65%">
      <stop offset="0%" stop-color="rgba(255,246,222,0.34)" />
      <stop offset="100%" stop-color="rgba(32,24,18,0.46)" />
     </radialGradient>
    </defs>
    <rect width="1000" height="520" fill="url(#metroSun)" />
    <path
     d="M 120 180 Q 340 240 530 160 T 860 220 M 230 340 Q 480 390 760 385"
     fill="none"
     stroke="rgba(245, 224, 186, 0.45)"
     stroke-width="8"
     stroke-dasharray="12 8"
     stroke-linecap="round"
    />
   </svg>

   {/* Top bar: Weekly Newspaper Pill + [简表] accessible toggle */}
   <div class="ui3-metro-topbar">
    <div
     class="ui3-metro-newspaper"
     data-tip={buildTipText({
      title: tr('算力城周风向公报', 'Silicon Metro Weekly Gazette'),
      lines: [
       `${tr('本周风向', 'This week')}: ${trendHead}`,
       `${tr('下周预告', 'Next week')}: ${nextWeekText}`
      ]
     })}
    >
     <span class="ui3-news-tag">📰 {tr('早报', 'Gazette')}</span>
     <b>{trendHead}</b>
    </div>

    <button
     type="button"
     class="ui3-metro-list-switch"
     data-directory-mode="list"
     data-tip={buildTipText({
      title: tr('切换至紧凑名册简表', 'Switch to compact directory list'),
      note: tr('适合无图模式、键盘速览与历史记录展开', 'Ideal for text-only browsing & full history inspection')
     })}
     onClick={onSwitchToList}
    >
     📋 {tr('简表', 'Compact list')}
    </button>
   </div>

   {/* District watermark banners */}
   <div class="ui3-metro-district-tags" aria-hidden="true">
    <span style={{ left: '16%', top: '14%' }}>{labelFor('old-street')}</span>
    <span style={{ left: '66%', top: '13%' }}>{labelFor('cloud-valley')}</span>
    <span style={{ left: '54%', top: '88%' }}>{labelFor('workshop-row')}</span>
   </div>

   {/* Landmarks */}
   <div class="ui3-metro-landmarks">
    {city.orgs.map((org, idx) => {
     const fallbackAnchor: LandmarkAnchor = {
      xPct: 18 + (idx % 3) * 28,
      yPct: 26 + Math.floor(idx / 3) * 24,
      roofColor: '#8B5A2B'
     };
     const pos = ORG_LANDMARKS[org.orgId] ?? fallbackAnchor;
     const orgTenders = openTenders.filter(t => t.orgId === org.orgId);
     const primaryTender: CityTenderView | undefined = orgTenders[0];
     const scout = city.deployments.find(d => city.tenders.some(t => t.orgId === org.orgId && t.tenderId === d.tenderId));
     const emblem = orgEmblemFor(org.orgId);
     const isRival = org.role === 'rival';
     const hotRival = isRival && (org.publicLoad === 'full' || org.publicLoad === 'busy');

     const tipLines: (string | null)[] = [
      `${tr('所属街区', 'District')}: ${labelFor(org.districtId)}`,
      org.trust ? `♥ ${tr('客户信任度', 'Client trust')}: ${org.trust.value}` : `${tr('同行负载', 'Studio load')}: ${labelFor(org.publicLoad ?? 'unpublished')}`
     ];
     if (primaryTender) {
      tipLines.push(
       `📜 ${labelFor(primaryTender.templateId)} (${primaryTender.phaseWP.join('+')} WP)`,
       primaryTender.kind === 'public'
        ? `${tr('软预算', 'Budget range')}: ${formatDiscountRangePermille(primaryTender.priceRangePermille[0], primaryTender.priceRangePermille[1], english)}`
        : null,
       `${tr('截标时间', 'Bid deadline')}: ${formatCalendarSlot(primaryTender.lastSubmitSlot, english, city.slot, { includeDelta: true })}`
      );
     }
     if (scout) {
      tipLines.push(`🔍 ${names[scout.actorId] ?? scout.actorId} ${labelFor(scout.focus)} (${formatCalendarSlot(scout.until, english, city.slot, { compact: true })})`);
     }
     if (isRival && org.publicLoad === 'full') {
      tipLines.push(tr('🔥 排期满载，下周可能流出救火分包机会！', '🔥 Fully booked—may spill over a rescue subcontract!'));
     }

     return (
      <div
       key={org.orgId}
       class={`ui3-landmark-node${primaryTender ? ' has-tender' : ''}${hotRival ? ' is-hot-rival' : ''}`}
       style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
      >
       {primaryTender && (
        <button
         type="button"
         class="ui3-landmark-envelope"
         data-tender={primaryTender.tenderId}
         data-tip={buildTipText({
          title: `${labelFor(org.orgId)} · ${labelFor(primaryTender.templateId)}`,
          tag: labelFor(primaryTender.status),
          lines: tipLines,
          note: tr('点击进入项目筹备 / 答辩席', 'Click to open tender preparation or hearing')
         })}
         onClick={e => onSelectTender(primaryTender.tenderId, e.currentTarget)}
        >
         ✉️ {labelFor(primaryTender.status)}
        </button>
       )}

       {hotRival && (
        <span class="ui3-chimney-smoke" aria-hidden="true">
         <i>💨</i>
        </span>
       )}

       <button
        type="button"
        class="ui3-landmark-card"
        style={{ '--roof-accent': pos.roofColor } as Record<string, string>}
        data-org-pin={org.orgId}
        data-tip={buildTipText({
         title: labelFor(org.orgId),
         tag: isRival ? tr('同行工坊', 'Rival studio') : `♥ ${org.trust?.value ?? 50}`,
         lines: tipLines,
         note: primaryTender
          ? tr('点击打开当前招标书', 'Click to inspect active tender')
          : tr('点击在简表中查看往期合作记录', 'Click to view history in compact directory')
        })}
        onClick={e => {
         if (primaryTender) onSelectTender(primaryTender.tenderId, e.currentTarget);
         else onSwitchToList();
        }}
       >
        {emblem && <img class="ui3-landmark-emblem" src={emblem} alt="" />}
        <div class="ui3-landmark-body">
         <b>{labelFor(org.orgId)}</b>
         <small>
          {scout ? (
           <span class="ui3-scout-tag">
            <img src={resolveAvatarArt(rigId(view, scout.actorId))} alt="" />
            {names[scout.actorId] ?? scout.actorId}
           </span>
          ) : hotRival ? (
           <span class="ui3-rival-hot">🔥 {org.publicLoad === 'full' ? '3/3' : '2/3'}</span>
          ) : org.trust ? (
           <span>♥ {org.trust.value}</span>
          ) : (
           <span>{labelFor(org.publicLoad ?? 'unpublished')}</span>
          )}
         </small>
        </div>
       </button>
      </div>
     );
    })}
   </div>
  </section>
 );
}
