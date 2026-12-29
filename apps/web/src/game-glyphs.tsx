import { h } from 'preact';

export type GameGlyphName =
 | 'camera'
 | 'envelope'
 | 'chat-letter'
 | 'bento'
 | 'stage-prism'
 | 'role-worker'
 | 'role-reviewer'
 | 'role-planner'
 | 'role-tool'
 | 'mode-local'
 | 'mode-cloud'
 | 'team'
 | 'board'
 | 'coin'
 | 'ruler'
 | 'clock'
 | 'target'
 | 'question'
 | 'pin'
 | 'shield'
 | 'hazard'
 | 'flame'
 | 'bolt'
 | 'bulb'
 | 'seal'
 | 'mentor'
 | 'clapper'
 | 'gazette'
 | 'map'
 | 'link'
 | 'warning'
 | 'gift'
 | 'moon'
 | 'book'
 | 'home'
 | 'medal'
 | 'smoke'
 | 'event-crest'
 | 'vinyl'
 | 'music-note'
 | 'wardrobe'
 | 'accessory'
 | 'sparkle'
 | 'crown'
 | 'boat'
 | 'trophy'
 | 'paperclip'
 | 'share-poster'
 | 'drag-hand';

/**
 * Hand-crafted warm-ink (`#4A3123` / `currentColor`) + brass/sage/vermilion game emblems.
 * Eliminates all OS system color emojis across HUD, Tactical Drawer, Radial Ring, Metro & Theater.
 */
export function GameGlyph({
 name,
 size = 16,
 className
}: {
 name: GameGlyphName;
 size?: number | undefined;
 className?: string | undefined;
}) {
 const cls = className ? `ui3-glyph ${className}` : 'ui3-glyph';
 const common = {
  viewBox: '0 0 24 24',
  width: size,
  height: size,
  class: cls,
  'aria-hidden': 'true' as const,
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': '1.75',
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const
 };

 switch (name) {
  case 'camera':
   return (
    <svg {...common}>
     <rect x="3" y="6.5" width="18" height="13" rx="3" fill="rgba(200,155,84,0.2)" />
     <path d="M8 6.5 9.6 4h4.8L16 6.5" />
     <circle cx="12" cy="13" r="3.6" fill="rgba(251,191,36,0.28)" />
     <circle cx="17.5" cy="9.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'envelope':
   return (
    <svg {...common}>
     <rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="rgba(254,243,199,0.28)" />
     <path d="m3.5 6.5 8.5 6 8.5-6" />
     <circle cx="12" cy="13.2" r="2.5" fill="#c95b48" stroke="#fef3c7" stroke-width="1.2" />
    </svg>
   );
  case 'chat-letter':
   return (
    <svg {...common}>
     <path
      d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H10l-4.5 3.5V16H6.5A2.5 2.5 0 0 1 4 13.5Z"
      fill="rgba(200,155,84,0.22)"
     />
     <path d="M8 9h8M8 12h5" />
     <circle cx="16.5" cy="12" r="1.4" fill="#c95b48" stroke="none" />
    </svg>
   );
  case 'bento':
   return (
    <svg {...common}>
     <rect x="3" y="7" width="18" height="12" rx="2.6" fill="rgba(92,138,107,0.22)" />
     <path d="M3 12h18M12 7v12" />
     <path d="M8.5 7c0-2 1.6-3 3.5-3s3.5 1 3.5 3" />
     <circle cx="7.5" cy="9.6" r="1.1" fill="#c95b48" stroke="none" />
    </svg>
   );
  case 'stage-prism':
   return (
    <svg {...common}>
     <path
      d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5 9.4 14.6 2.5 12l6.9-2.6Z"
      fill="rgba(245,158,11,0.34)"
     />
     <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'role-worker':
   return (
    <svg {...common}>
     <path d="m14.5 4.5 5 5-9.5 9.5H5v-5Z" fill="rgba(200,155,84,0.26)" />
     <path d="m12.5 6.5 5 5M5 19l3.5-3.5" />
    </svg>
   );
  case 'role-reviewer':
   return (
    <svg {...common}>
     <circle cx="10.5" cy="10.5" r="5.5" fill="rgba(96,165,250,0.2)" />
     <path d="m14.6 14.6 5.4 5.4M8.5 10.5l1.5 1.5 3-3" />
    </svg>
   );
  case 'role-planner':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="8.5" fill="rgba(200,155,84,0.18)" />
     <polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6" fill="rgba(217,119,6,0.38)" />
    </svg>
   );
  case 'role-tool':
   return (
    <svg {...common}>
     <rect x="3.5" y="7.5" width="17" height="12" rx="2.4" fill="rgba(200,155,84,0.22)" />
     <path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17M12 11v3" />
    </svg>
   );
  case 'mode-local':
   return (
    <svg {...common}>
     <rect x="4" y="4" width="16" height="6.5" rx="1.6" fill="rgba(92,138,107,0.24)" />
     <rect x="4" y="13.5" width="16" height="6.5" rx="1.6" fill="rgba(92,138,107,0.24)" />
     <circle cx="7.5" cy="7.25" r="1" fill="currentColor" stroke="none" />
     <circle cx="7.5" cy="16.75" r="1" fill="currentColor" stroke="none" />
     <path d="M11 7.25h5.5M11 16.75h5.5" />
    </svg>
   );
  case 'mode-cloud':
   return (
    <svg {...common}>
     <path
      d="M7 18.5h10.2a4.3 4.3 0 0 0 .6-8.55A5.8 5.8 0 0 0 6.6 8.6 4.6 4.6 0 0 0 7 18.5Z"
      fill="rgba(96,165,250,0.24)"
     />
     <path d="m12.6 10.2-2.1 3.5h2.6l-1.3 3.3" />
    </svg>
   );
  case 'team':
   return (
    <svg {...common}>
     <circle cx="9" cy="8" r="3" fill="rgba(200,155,84,0.25)" />
     <path d="M3.8 18.5a5.2 5.2 0 0 1 10.4 0" />
     <circle cx="16.2" cy="9" r="2.3" />
     <path d="M15 18.5a4 4 0 0 1 5.5-3.6" />
    </svg>
   );
  case 'board':
   return (
    <svg {...common}>
     <rect x="5" y="4.5" width="14" height="16" rx="2.2" fill="rgba(200,155,84,0.18)" />
     <path d="M9 4.5V3h6v1.5M8.5 9.5h7M8.5 13h7M8.5 16.5h4.5" />
    </svg>
   );
  case 'coin':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="8.5" fill="rgba(245,158,11,0.28)" />
     <path d="M9.5 8.5 12 11.5l2.5-3M9 12h6M9 14.8h6M12 11.5v5.5" />
    </svg>
   );
  case 'ruler':
   return (
    <svg {...common}>
     <polygon points="4,4 20,20 4,20" fill="rgba(200,155,84,0.22)" />
     <polygon points="7.5,12.5 11.5,16.5 7.5,16.5" fill="currentColor" stroke="none" opacity="0.35" />
     <path d="M4 9.5h2M4 13.5h2.5M4 17h2" />
    </svg>
   );
  case 'clock':
   return (
    <svg {...common}>
     <circle cx="12" cy="12.5" r="8" fill="rgba(200,155,84,0.18)" />
     <path d="M10 2.5h4M12 8.5v4.2l2.8 1.8" />
    </svg>
   );
  case 'target':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="8.5" fill="rgba(92,138,107,0.18)" />
     <circle cx="12" cy="12" r="4.5" />
     <circle cx="12" cy="12" r="1.5" fill="#c95b48" stroke="none" />
    </svg>
   );
  case 'question':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="8.5" fill="rgba(225,29,72,0.18)" />
     <path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8" />
     <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'pin':
   return (
    <svg {...common}>
     <path d="M12 20.5s6-5.1 6-9.8a6 6 0 1 0-12 0c0 4.7 6 9.8 6 9.8Z" fill="rgba(201,91,72,0.24)" />
     <circle cx="12" cy="10.5" r="2.2" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'shield':
   return (
    <svg {...common}>
     <path d="M12 3 5 6v5.6C5 16.2 8 19.6 12 21c4-1.4 7-4.8 7-9.4V6Z" fill="rgba(92,138,107,0.24)" />
     <path d="m9 12 2 2 4-4" />
    </svg>
   );
  case 'hazard':
   return (
    <svg {...common}>
     <circle cx="11.5" cy="13" r="6" fill="rgba(225,29,72,0.26)" />
     <path d="M15.8 8.7 18 6.5M18 6.5c1.5-.3 2.5.5 2.5 1.8M11.5 5v2M5.5 13h-2M17.5 13h2M7.2 8.8 5.8 7.4" />
     <circle cx="9.8" cy="11.4" r="1.1" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'flame':
   return (
    <svg {...common}>
     <path
      d="M12.5 3c.8 3.2-1.8 4.8-1.2 7.2.5 1.8 2.4 2.1 2.9.2 1.8 1.5 2.8 3.6 2.8 5.6a5 5 0 0 1-10 0c0-3.1 2.1-5.8 5.5-13Z"
      fill="rgba(245,158,11,0.34)"
     />
    </svg>
   );
  case 'bolt':
   return (
    <svg {...common}>
     <polygon points="13.2,2.5 5,13.5 11.4,13.5 10.2,21.5 19,10.5 12.6,10.5" fill="rgba(251,191,36,0.36)" />
    </svg>
   );
  case 'bulb':
   return (
    <svg {...common}>
     <path d="M9 17h6M10 20h4" />
     <path
      d="M8.8 14.2A5.8 5.8 0 1 1 15.2 14.2c-.6.6-1 1.4-1.1 2.3H9.9c-.1-.9-.5-1.7-1.1-2.3Z"
      fill="rgba(251,191,36,0.3)"
     />
    </svg>
   );
  case 'seal':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="8.5" fill="rgba(201,91,72,0.28)" stroke-dasharray="3 2" />
     <circle cx="12" cy="12" r="5.2" fill="rgba(201,91,72,0.2)" />
     <path d="m9.6 12 1.7 1.7 3.3-3.4" />
    </svg>
   );
  case 'mentor':
   return (
    <svg {...common}>
     <polygon points="12,4 21,8.5 12,13 3,8.5" fill="rgba(200,155,84,0.28)" />
     <path d="M6.5 10.5v5c1.8 1.5 3.6 2.2 5.5 2.2s3.7-.7 5.5-2.2v-5M20 9v6" />
    </svg>
   );
  case 'clapper':
   return (
    <svg {...common}>
     <rect x="3.5" y="8.5" width="17" height="11.5" rx="2" fill="rgba(200,155,84,0.22)" />
     <path d="M3.5 8.5 5 4.5h14l1.5 4ZM8 4.5l2 4M13.5 4.5l2 4" />
     <polygon points="10.5,11.8 15,14.2 10.5,16.6" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'gazette':
   return (
    <svg {...common}>
     <rect x="3.5" y="4.5" width="14" height="15" rx="2" fill="rgba(200,155,84,0.22)" />
     <path d="M17.5 8.5H20a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2h-1.5M7 8.5h7M7 12h7M7 15.5h4.5" />
    </svg>
   );
  case 'map':
   return (
    <svg {...common}>
     <polygon points="3,5.5 9,3.5 15,5.5 21,3.5 21,18.5 15,20.5 9,18.5 3,20.5" fill="rgba(200,155,84,0.22)" />
     <path d="M9 3.5v15M15 5.5v15" />
    </svg>
   );
  case 'link':
   return (
    <svg {...common}>
     <circle cx="9" cy="12" r="4.5" fill="rgba(200,155,84,0.18)" />
     <circle cx="15" cy="12" r="4.5" fill="rgba(92,138,107,0.18)" />
    </svg>
   );
  case 'warning':
   return (
    <svg {...common}>
     <polygon points="12,3.5 21,19.5 3,19.5" fill="rgba(245,158,11,0.28)" />
     <path d="M12 9.5v4.5" />
     <circle cx="12" cy="16.8" r="1" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'gift':
   return (
    <svg {...common}>
     <rect x="4" y="10" width="16" height="10" rx="1.8" fill="rgba(201,91,72,0.22)" />
     <rect x="3" y="6.8" width="18" height="3.4" rx="1.2" fill="rgba(200,155,84,0.28)" />
     <path d="M12 6.8V20M12 6.8c-1.5-2.6-4.5-2.8-4.5-.8S9.8 6.8 12 6.8Zm0 0c1.5-2.6 4.5-2.8 4.5-.8S14.2 6.8 12 6.8Z" />
    </svg>
   );
  case 'moon':
   return (
    <svg {...common}>
     <path
      d="M19.5 14.5A7.8 7.8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"
      fill="rgba(129,140,248,0.28)"
     />
    </svg>
   );
  case 'book':
   return (
    <svg {...common}>
     <path d="M12 5.5c-2.8-1.6-5.8-1.6-9-.8v13.5c3.2-.8 6.2-.8 9 .8 2.8-1.6 5.8-1.6 9-.8V4.7c-3.2-.8-6.2-.8-9 .8Z" fill="rgba(200,155,84,0.2)" />
     <path d="M12 5.5V19" />
    </svg>
   );
  case 'home':
   return (
    <svg {...common}>
     <path d="M3.5 10.5 12 3.5l8.5 7" />
     <path d="M5.5 9.5V20h13V9.5" fill="rgba(200,155,84,0.2)" />
     <path d="M10 20v-5.5h4V20" />
    </svg>
   );
  case 'medal':
   return (
    <svg {...common}>
     <path d="m8 3 2.5 5.5M16 3l-2.5 5.5" />
     <circle cx="12" cy="14" r="6" fill="rgba(245,158,11,0.34)" />
     <path d="m12 11 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5L11 13Z" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'smoke':
   return (
    <svg {...common}>
     <path d="M8 19c0-2.5 3-3 3-5.5S8.5 10 9.5 7M14.5 18c0-2 2.5-2.5 2.5-4.8S15 10 16 7.5" />
    </svg>
   );
  case 'event-crest':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="9.2" fill="rgba(201,91,72,0.22)" stroke="#c89b54" />
     <polygon points="12,5 14.3,9.8 19.5,10.5 15.7,14.1 16.6,19.2 12,16.8 7.4,19.2 8.3,14.1 4.5,10.5 9.7,9.8" fill="rgba(245,158,11,0.38)" />
    </svg>
   );
  case 'vinyl':
   return (
    <svg {...common}>
     <circle cx="12" cy="12" r="8.8" fill="rgba(44,32,21,0.36)" />
     <circle cx="12" cy="12" r="5.6" stroke-dasharray="3 2" />
     <circle cx="12" cy="12" r="2.6" fill="rgba(245,158,11,0.45)" />
     <circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none" />
    </svg>
   );
  case 'music-note':
   return (
    <svg {...common}>
     <path d="M9 17.5V6.5l10-2v11" />
     <circle cx="6.8" cy="17.5" r="2.3" fill="rgba(245,158,11,0.35)" />
     <circle cx="16.8" cy="15.5" r="2.3" fill="rgba(245,158,11,0.35)" />
    </svg>
   );
  case 'wardrobe':
   return (
    <svg {...common}>
     <path d="M12 6.5a2 2 0 1 1 2-2c0 1.2-2 1.6-2 2.8L4 13.5a1.5 1.5 0 0 0 .9 2.7h14.2a1.5 1.5 0 0 0 .9-2.7Z" fill="rgba(200,155,84,0.24)" />
     <path d="M8.5 16.2v3.3h7v-3.3" />
    </svg>
   );
  case 'accessory':
   return (
    <svg {...common}>
     <circle cx="7.5" cy="13.5" r="3.2" fill="rgba(200,155,84,0.22)" />
     <circle cx="16.5" cy="13.5" r="3.2" fill="rgba(200,155,84,0.22)" />
     <path d="M10.7 13.5h2.6M4.3 13.2 3 11M19.7 13.2 21 11" />
    </svg>
   );
  case 'sparkle':
   return (
    <svg {...common}>
     <path d="M12 3 14.2 9.8 21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z" fill="rgba(251,191,36,0.36)" />
    </svg>
   );
  case 'crown':
   return (
    <svg {...common}>
     <polygon points="3.5,18 5,8 9.5,12 12,6 14.5,12 19,8 20.5,18" fill="rgba(245,158,11,0.36)" />
     <path d="M3.5 18h17" />
    </svg>
   );
  case 'boat':
   return (
    <svg {...common}>
     <path d="M12 4v10M12 4l6 6.5H12Z" fill="rgba(200,155,84,0.26)" />
     <path d="M3.5 15.5h17l-2.4 4H5.9Z" fill="rgba(92,138,107,0.26)" />
    </svg>
   );
  case 'trophy':
   return (
    <svg {...common}>
     <path d="M7 4.5h10v5a5 5 0 0 1-10 0Z" fill="rgba(245,158,11,0.34)" />
     <path d="M7 6.5H4.5a2 2 0 0 0 0 4H7M17 6.5h2.5a2 2 0 0 1 0 4H17M12 14.5v4M8.5 19.5h7" />
    </svg>
   );
  case 'paperclip':
   return (
    <svg {...common}>
     <path d="m15.5 6.5-6.8 6.8a2.4 2.4 0 0 0 3.4 3.4l7.2-7.2a4.2 4.2 0 0 0-6-6L5.8 11a6 6 0 0 0 8.5 8.5l5.2-5.2" />
    </svg>
   );
  case 'share-poster':
   return (
    <svg {...common}>
     <rect x="4" y="3.5" width="16" height="17" rx="2.2" fill="rgba(200,155,84,0.2)" />
     <circle cx="9" cy="9" r="1.8" fill="rgba(245,158,11,0.4)" />
     <path d="m5.5 17 4.5-4 3 2.6 3.5-3.6 2 2" />
    </svg>
   );
  case 'drag-hand':
   return (
    <svg {...common}>
     <path d="M9 11V6.5a1.2 1.2 0 0 1 2.4 0V10M11.4 10V5.5a1.2 1.2 0 0 1 2.4 0V10M13.8 10V6.8a1.2 1.2 0 0 1 2.4 0V12c0 4-2.4 7-6 7-2.6 0-4.6-1.6-5.7-4.2l-1-2.2a1.3 1.3 0 0 1 2.2-1.2L9 13Z" fill="rgba(200,155,84,0.24)" />
    </svg>
   );
 }
}

export type MangaPropId =
 | 'question-curious'
 | 'horn-crown'
 | 'http-429'
 | 'onigiri-glow'
 | 'bento-feast'
 | 'heat-exhaust'
 | 'white-noise-note'
 | 'iron-basin'
 | 'tactic-scroll'
 | 'one-line-bolt'
 | 'prism-spark'
 | 'flame-speed';

export const MANGA_PROP_SPECS: Readonly<
 Record<MangaPropId, { imgSrc: string; labelZh?: string; labelEn?: string }>
> = {
 'question-curious': { imgSrc: './art/chibi/fx/emote-daze.webp', labelZh: '?!', labelEn: '?!' },
 'horn-crown': { imgSrc: './art/chibi/fx/emote-spark.webp', labelZh: '✦ 礼装', labelEn: '✦ Regalia' },
 'http-429': { imgSrc: './art/chibi/fx/emote-alert.webp', labelZh: 'HTTP 429', labelEn: 'HTTP 429' },
 'onigiri-glow': { imgSrc: './art/living/emote-rice.webp', labelZh: '✦ 夜宵', labelEn: '✦ Snack' },
 'bento-feast': { imgSrc: './art/living/gift-rice-bento.webp', labelZh: '光盘!', labelEn: 'Chomp!' },
 'heat-exhaust': { imgSrc: './art/chibi/fx/emote-sweat.webp', labelZh: '热风', labelEn: 'Exhaust' },
 'white-noise-note': { imgSrc: './art/chibi/fx/emote-focus.webp', labelZh: '♪ 心流', labelEn: '♪ Flow' },
 'iron-basin': { imgSrc: './art/m7-expansion/souvenirs/souvenir-iron_basin.webp', labelZh: '嘎…', labelEn: 'Clang…' },
 'tactic-scroll': { imgSrc: './art/chibi/fx/prop-doc_page.webp', labelZh: '✦ 变招', labelEn: '✦ Tactic' },
 'one-line-bolt': { imgSrc: './art/chibi/fx/prop-code_bit.webp', labelZh: '1 行!', labelEn: '1-Liner!' },
 'prism-spark': { imgSrc: './art/chibi/fx/emote-excited.webp', labelZh: '✦ 炫光', labelEn: '✦ Prism' },
 'flame-speed': { imgSrc: './art/m7-expansion/souvenirs/souvenir-flamegraph_scroll.webp', labelZh: '3.6×', labelEn: '3.6×' }
};

/**
 * Renders a real shipped hand-painted WebP prop inside a jagged manga burst badge
 * instead of oversized system font color emojis.
 */
export function MangaCenterProp({
 id,
 english
}: {
 id: MangaPropId;
 english: boolean;
}) {
 const spec = MANGA_PROP_SPECS[id];
 const label = english ? spec.labelEn : spec.labelZh;
 return h(
  'span',
  { class: 'ui3-manga-prop-burst', 'data-manga-prop': id },
  h('img', { src: spec.imgSrc, alt: '', class: 'ui3-manga-prop-img' }),
  label ? h('b', { class: 'ui3-manga-prop-label' }, label) : null
 );
}

/**
 * Jagged comic-book burst callout tag for panel SFX (`哐当——!!`, `嗖!!`, `盯——`).
 */
export function MangaSfxBurst({
 text,
 color
}: {
 text: string;
 color: string;
}) {
 return (
  <span class="ui3-manga-sfx-burst" style={{ '--sfx-bg': color } as Record<string, string>}>
   <svg class="ui3-manga-sfx-bg" viewBox="0 0 120 38" preserveAspectRatio="none" aria-hidden="true">
    <polygon
     points="6,6 22,2 38,6 58,1 78,6 98,2 115,7 112,19 118,31 99,35 80,32 60,37 40,32 19,36 3,30 8,18"
     fill={color}
     stroke="#1c1917"
     stroke-width="2.4"
    />
   </svg>
   <span class="ui3-manga-sfx-text">{text}</span>
  </span>
 );
}
