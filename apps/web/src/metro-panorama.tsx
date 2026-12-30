import type { CityPublicView, CityTenderView, GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import { resolveActorChibiRigTarget } from './art/chibi-loader.js';
import { resolveAvatarArt } from './art/portrait-resolver.js';
import { isUi5AssetAvailableSync } from './art/ui5-art-loader.js';
import {
 SILICON_METRO_MAP_PINS,
 resolveSiliconMetroBackdropArt
} from './art/story-expansion-resolver.js';
import { hasChibiRig } from './chibi-art.js';
import { resolveComicExpressionArt } from './cutscene-scripts.js';
import { GameGlyph } from './game-glyphs.js';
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
 ...Object.fromEntries(
  Object.entries(SILICON_METRO_MAP_PINS).map(([id, pin]) => [
   id,
   { xPct: Math.round(pin.x * 100), yPct: Math.round(pin.y * 100), roofColor: pin.roofColor }
  ])
 ),
 collective: { xPct: 58, yPct: 48, roofColor: '#5c8a6b' }
};

import {chibiCharacterBase} from './chibi-art.js';

/**
 * Resolves the live standing/working Chibi sprite for a teammate deployed on field scouting in Silicon Metro.
 */
export function resolveMetroScoutChibiArt(
 view: GameView,
 actorId: string,
 focus?: string
): string {
 const pose = focus === 'tech-dd' ? 'work_front' : 'stand_3q';
 const target = resolveActorChibiRigTarget(view, actorId);
 if (target) {
  const candidate = `${target.baseDir}${pose}.webp`;
  if (!target.isOutfitOverride || isUi5AssetAvailableSync(candidate)) {
   return candidate;
  }
  const fallbackBase = chibiCharacterBase(target.fallbackActorId);
  return `${fallbackBase}${pose}.webp`;
 }
 const cleanRig = actorId.replace(/_academy$/, '');
 if (hasChibiRig(cleanRig)) {
  return `${chibiCharacterBase(cleanRig)}${pose}.webp`;
 }
 return resolveComicExpressionArt(cleanRig, 'focused');
}

/**
 * UI 3.1.1 / UI 4.0 Craft 5 Silicon Metro S4 3/4 Hand-Painted Watercolor Panorama (`MetroPanorama`).
 * Never reuses the Campus 4-building lawn/pond backdrop (`world-town-map.webp`).
 * Renders a bespoke 3-district warm watercolor & brass architectural SVG diorama (`CORE +0 B`)
 * and automatically layers `world-silicon-metro-map.webp` once shipped.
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
 const mapSrc = resolveSiliconMetroBackdropArt();
 const isNight = city.slot % 4 >= 2;
 const activeStatuses = new Set(['open', 'building', 'ready', 'submitted', 'hearing', 'offered', 'signed']);
 const openTenders = city.tenders.filter(t => activeStatuses.has(t.status));

 const trendHead = city.week.trendKeys.map(labelFor).join(' · ') || tr('市场平稳', 'Steady');
 const nextWeekText = city.week.nextWeekKeys.map(labelFor).join(' · ') || tr('常态轮转', 'Normal cycle');

 return (
  <section
   class="ui3-metro-panorama"
   data-night={isNight ? 'true' : 'false'}
   aria-label={tr('算力城三大街区水彩沙盘', 'Silicon Metro watercolor district panorama')}
  >
   {mapSrc && <img class="ui3-metro-bg" src={mapSrc} alt="" decoding="async" onError={e => { e.currentTarget.style.display = 'none'; }} />}
   {isNight && <div class="ui4-metro-night-veil" aria-hidden="true" />}

   {/* Bespoke 3-District Watercolor-Palette Architectural Diorama (Old Street / Cloud Valley / Maker Alley) */}
   <svg class="ui3-metro-diorama-svg" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
     <linearGradient id="metroPaperBase" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e8d8bc" />
      <stop offset="48%" stop-color="#dfd2ba" />
      <stop offset="100%" stop-color="#cbb899" />
     </linearGradient>
     <radialGradient id="metroOldStreetWash" cx="22%" cy="52%" r="36%">
      <stop offset="0%" stop-color="rgba(196, 114, 64, 0.28)" />
      <stop offset="100%" stop-color="rgba(196, 114, 64, 0)" />
     </radialGradient>
     <radialGradient id="metroCloudValleyWash" cx="72%" cy="32%" r="38%">
      <stop offset="0%" stop-color="rgba(56, 134, 152, 0.28)" />
      <stop offset="100%" stop-color="rgba(56, 134, 152, 0)" />
     </radialGradient>
     <radialGradient id="metroMakerAlleyWash" cx="62%" cy="78%" r="35%">
      <stop offset="0%" stop-color="rgba(168, 92, 46, 0.30)" />
      <stop offset="100%" stop-color="rgba(168, 92, 46, 0)" />
     </radialGradient>
     <linearGradient id="metroCanal" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#7fa9a3" />
      <stop offset="55%" stop-color="#699592" />
      <stop offset="100%" stop-color="#537c7b" />
     </linearGradient>
    </defs>

    <rect width="1000" height="520" fill="url(#metroPaperBase)" />
    <rect width="1000" height="520" fill="url(#metroOldStreetWash)" />
    <rect width="1000" height="520" fill="url(#metroCloudValleyWash)" />
    <rect width="1000" height="520" fill="url(#metroMakerAlleyWash)" />

    {/* Jade Canal meandering between Old Street (west bank) and Cloud Valley / Maker Alley (east bank) */}
    <path
     id="ui5-jade-canal-route"
     d="M 410 -10 C 375 110, 445 215, 395 315 C 350 405, 290 465, 245 535"
     fill="none"
     stroke="url(#metroCanal)"
     stroke-width="46"
     stroke-linecap="round"
    />
    <path
     class="ui5-canal-ripples"
     d="M 410 -10 C 375 110, 445 215, 395 315 C 350 405, 290 465, 245 535"
     fill="none"
     stroke="rgba(255,250,238,0.46)"
     stroke-width="3"
     stroke-dasharray="18 14"
    />
    {/* UI 5.0 Animated Jade Canal Awning Boats */}
    <g class="ui5-canal-boat is-boat-a">
     <ellipse cx="404" cy="126" rx="14" ry="5.5" fill="rgba(255,252,240,0.34)" />
     <polygon points="391,124 417,124 413,130 395,130" fill="#6b4226" stroke="#3b2314" stroke-width="1.2" />
     <rect x="397" y="118" width="13" height="6" rx="2" fill="#e7cfa8" stroke="#3b2314" stroke-width="1" />
     <circle cx="412" cy="122" r="2" fill="#fbbf24" />
    </g>
    <g class="ui5-canal-boat is-boat-b">
     <ellipse cx="332" cy="414" rx="13" ry="5" fill="rgba(255,252,240,0.32)" />
     <polygon points="320,412 344,412 340,418 324,418" fill="#5c3a21" stroke="#3b2314" stroke-width="1.2" />
     <rect x="326" y="406" width="11" height="6" rx="2" fill="#f3e3c6" stroke="#3b2314" stroke-width="1" />
    </g>

    {/* Cobble & avenue road network + two arched stone canal bridges */}
    <path
     d="M 150 155 Q 290 205 402 195 Q 540 185 775 140 M 195 365 Q 345 345 520 355 Q 655 365 765 395 M 545 150 L 530 355 M 780 145 L 805 280 L 745 395"
     fill="none"
     stroke="rgba(110, 79, 49, 0.34)"
     stroke-width="14"
     stroke-linecap="round"
    />
    <path
     d="M 150 155 Q 290 205 402 195 Q 540 185 775 140 M 195 365 Q 345 345 520 355 Q 655 365 765 395"
     fill="none"
     stroke="rgba(253, 245, 226, 0.65)"
     stroke-width="3"
     stroke-dasharray="9 7"
     stroke-linecap="round"
    />
    {/* Stone bridges */}
    <rect x="380" y="182" width="46" height="22" rx="6" fill="#d9c39e" stroke="#6e4f31" stroke-width="2" />
    <rect x="352" y="336" width="48" height="22" rx="6" fill="#d9c39e" stroke="#6e4f31" stroke-width="2" />

    {/* Architectural block silhouettes for the 3 urban districts */}
    {/* West Bank: Old Street red-brick gables & courtyard eaves */}
    <g fill="#c98a5b" stroke="#6b442a" stroke-width="1.8" opacity="0.62">
     <polygon points="135,145 180,118 225,145 225,178 135,178" />
     <polygon points="295,285 340,258 382,285 382,318 295,318" fill="#84a97c" />
     <polygon points="150,362 200,332 248,362 248,398 150,398" fill="#a88db8" />
    </g>
    {/* North-East: Cloud Valley glass atrium domes & pine terrace */}
    <g fill="#8ab6c4" stroke="#3b5f6e" stroke-width="1.8" opacity="0.62">
     <path d="M 495 152 A 42 32 0 0 1 579 152 L 579 172 L 495 172 Z" />
     <path d="M 718 142 A 48 36 0 0 1 814 142 L 814 166 L 718 166 Z" />
     <rect x="760" y="255" width="84" height="44" rx="10" fill="#9ba8d4" />
    </g>
    {/* South-East: Maker Alley sawtooth workshop skylights & copper pipes */}
    <g fill="#c79265" stroke="#6b4226" stroke-width="1.8" opacity="0.64">
     <polygon points="478,368 505,342 532,368 558,342 585,368 585,396 478,396" />
     <polygon points="695,395 724,368 752,395 780,368 806,395 806,422 695,422" fill="#cb7e72" />
     <rect x="348" y="412" width="76" height="36" rx="6" fill="#ba9468" />
    </g>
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
     <span class="ui3-news-tag">
      <GameGlyph name="gazette" size={14} /> {tr('早报', 'Gazette')}
     </span>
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
     <GameGlyph name="board" size={15} /> {tr('简表', 'Compact list')}
    </button>
   </div>

   {/* District watermark banners */}
   <div class="ui3-metro-district-tags" aria-hidden="true">
    <span style={{ left: '16%', top: '14%' }}>{labelFor('old-street')}</span>
    <span style={{ left: '66%', top: '13%' }}>{labelFor('cloud-valley')}</span>
    <span style={{ left: '54%', top: '89%' }}>{labelFor('workshop-row')}</span>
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
       `◈ ${labelFor(primaryTender.templateId)} (${primaryTender.phaseWP.join('+')} WP)`,
       primaryTender.kind === 'public'
        ? `${tr('软预算', 'Budget range')}: ${formatDiscountRangePermille(primaryTender.priceRangePermille[0], primaryTender.priceRangePermille[1], english)}`
        : null,
       `${tr('截标时间', 'Bid deadline')}: ${formatCalendarSlot(primaryTender.lastSubmitSlot, english, city.slot, { includeDelta: true })}`
      );
     }
     if (scout) {
      tipLines.push(`◈ ${names[scout.actorId] ?? scout.actorId} ${labelFor(scout.focus)} (${formatCalendarSlot(scout.until, english, city.slot, { compact: true })})`);
     }
     if (isRival && org.publicLoad === 'full') {
      tipLines.push(tr('✦ 排期满载，下周可能流出救火分包机会！', '✦ Fully booked—may spill over a rescue subcontract!'));
     }

     const warmNightLit = isNight && (!!primaryTender || hotRival);
     return (
      <div
       key={org.orgId}
       class={`ui3-landmark-node${primaryTender ? ' has-tender' : ''}${scout ? ' has-scout' : ''}${hotRival ? ' is-hot-rival' : ''}${warmNightLit ? ' is-warm-lit' : ''}`}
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
         <GameGlyph name="envelope" size={15} /> {labelFor(primaryTender.status)}
        </button>
       )}

       {hotRival && (
        <span class="ui3-chimney-smoke ui5-chimney-steam" aria-hidden="true">
         <i class="ui5-steam-puff is-p1" />
         <i class="ui5-steam-puff is-p2" />
         <GameGlyph name="smoke" size={16} />
        </span>
       )}

       {scout && (
        <div
         class="ui4-porch-chibi"
         data-scout-chibi={scout.actorId}
         data-tip={buildTipText({
          title: `${names[scout.actorId] ?? scout.actorId} · ${labelFor(scout.focus)}`,
          tag: formatCalendarSlot(scout.until, english, city.slot, { compact: true })
         })}
        >
         <i class="ui4-chibi-shadow" aria-hidden="true" />
         <img
          src={resolveMetroScoutChibiArt(view, scout.actorId, scout.focus)}
          alt={names[scout.actorId] ?? scout.actorId}
         />
        </div>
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
        {emblem ? (
         <img class="ui3-landmark-emblem" src={emblem} alt="" />
        ) : (
         <span class="ui3-landmark-emblem is-crest" aria-hidden="true">
          <GameGlyph name={isRival ? 'flame' : 'team'} size={18} />
         </span>
        )}
        <div class="ui3-landmark-body">
         <b>{labelFor(org.orgId)}</b>
         <small>
          {scout ? (
           <span class="ui3-scout-tag">
            <img src={resolveAvatarArt(rigId(view, scout.actorId))} alt="" />
            {names[scout.actorId] ?? scout.actorId}
           </span>
          ) : hotRival ? (
           <span class="ui3-rival-hot">
            <GameGlyph name="flame" size={13} /> {org.publicLoad === 'full' ? '3/3' : '2/3'}
           </span>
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
