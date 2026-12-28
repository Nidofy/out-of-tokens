/**
 * UI 3.1 SmartTooltip formatting utilities & human-readable calendar/discount translators.
 * Pure presentation helpers — zero simulation state mutation, zero RNG usage.
 */

export function isDebugUiEnabled(search?: string): boolean {
 const raw = search ?? (typeof window !== 'undefined' ? window.location.search : '');
 if (!raw) return false;
 try {
  return new URLSearchParams(raw).get('debug') === '1';
 } catch {
  return false;
 }
}

const WEEKDAYS_ZH = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const;
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const PERIODS_ZH = ['上午', '下午', '傍晚', '深夜'] as const;
const PERIODS_EN = ['AM', 'PM', 'Eve', 'Night'] as const;

/**
 * Translates a raw engine `absoluteSlot` into an intuitive week-calendar label
 * (e.g. "第2周周四下午" or "周六上午 · 剩3时段"), never exposing raw "槽 N" unless `?debug=1`.
 */
export function formatCalendarSlot(
 targetSlot: number,
 english: boolean,
 currentSlot?: number,
 options?: { compact?: boolean; includeDelta?: boolean; debugSearch?: string }
): string {
 const safe = Math.max(0, Math.floor(Number.isFinite(targetSlot) ? targetSlot : 0));
 const week = Math.floor(safe / 28) + 1;
 const dayInWeek = Math.floor((safe % 28) / 4);
 const period = safe % 4;
 const curWeek = currentSlot !== undefined ? Math.floor(Math.max(0, currentSlot) / 28) + 1 : null;
 const sameWeek = curWeek !== null && curWeek === week;
 const nextWeek = curWeek !== null && week === curWeek + 1;

 let datePart: string;
 if (english) {
  const prefix = sameWeek ? '' : nextWeek && options?.compact ? 'Next ' : `Wk ${week} `;
  datePart = `${prefix}${WEEKDAYS_EN[dayInWeek]} ${PERIODS_EN[period]}`;
 } else {
  const prefix = sameWeek ? (options?.compact ? '' : '本') : nextWeek && options?.compact ? '下' : `第${week}周`;
  datePart = `${prefix}${WEEKDAYS_ZH[dayInWeek]}${PERIODS_ZH[period]}`;
 }

 let deltaPart = '';
 if (currentSlot !== undefined && (options?.includeDelta ?? false)) {
  const diff = safe - currentSlot;
  if (diff > 0) {
   deltaPart = english ? ` · ${diff}p left` : ` · 剩 ${diff} 时段`;
  } else if (diff === 0) {
   deltaPart = english ? ' · Now' : ' · 当前时段';
  }
 }

 const debugSuffix = isDebugUiEnabled(options?.debugSearch) ? ` [slot ${safe}]` : '';
 return `${datePart}${deltaPart}${debugSuffix}`;
}

/**
 * Formats a slot range `[startSlot, endSlot]` as a clean calendar span without raw "槽".
 */
export function formatCalendarRange(
 startSlot: number,
 endSlot: number,
 english: boolean,
 currentSlot?: number
): string {
 const a = formatCalendarSlot(startSlot, english, currentSlot, { compact: true });
 const b = formatCalendarSlot(endSlot, english, currentSlot, { compact: true });
 return a === b ? a : `${a}–${b}`;
}

/**
 * Converts a duration in engine slots into intuitive relative days/weeks/periods.
 */
export function formatSlotDuration(slots: number, english: boolean): string {
 const n = Math.max(0, Math.round(slots));
 if (n === 0) return english ? 'Instant' : '不耗时段';
 if (n % 28 === 0) {
  const wks = n / 28;
  return english ? `${wks} ${wks === 1 ? 'week' : 'weeks'}` : `${wks} 周`;
 }
 if (n >= 28 && n % 14 === 0) {
  const wks = (n / 28).toFixed(1);
  return english ? `${wks} weeks` : `${wks} 周`;
 }
 return english ? `${n} ${n === 1 ? 'period' : 'periods'}` : `${n} 时段`;
}

/**
 * Translates permille pricing/quote values (e.g. 900‰, 1000‰, 1100‰, 830‰)
 * into intuitive discount / percentage labels without exposing raw `‰`.
 */
export function formatDiscountPermille(
 permille: number,
 english: boolean,
 options?: { debugSearch?: string }
): string {
 const p = Math.round(Number.isFinite(permille) ? permille : 1000);
 const dbg = isDebugUiEnabled(options?.debugSearch) ? ` (${p}‰)` : '';
 if (p === 1000) return (english ? 'Base 100%' : '原价') + dbg;
 if (english) {
  const pct = p % 10 === 0 ? `${p / 10}%` : `${(p / 10).toFixed(1)}%`;
  return pct + dbg;
 }
 const fold = p / 100;
 const text = p % 100 === 0 ? `${fold} 折` : p % 10 === 0 ? `${fold.toFixed(1)} 折` : `${(p / 10).toFixed(1)}%`;
 return text + dbg;
}

export function formatDiscountRangePermille(
 lowPermille: number,
 highPermille: number,
 english: boolean
): string {
 return `${formatDiscountPermille(lowPermille, english)}–${formatDiscountPermille(highPermille, english)}`;
}

/**
 * Translates ratio permilles (like advance deposit 300‰ -> 30%) into clean percentages.
 */
export function formatRatioPermille(permille: number): string {
 const pct = permille / 10;
 return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
}

/**
 * Translates intel confidence permilles (e.g. 600‰, 800‰) into star + reliability badges.
 */
export function formatConfidencePermille(permille: number, english: boolean): string {
 const pct = Math.round(permille / 10);
 if (permille >= 800) return english ? `★★★★ Verified (${pct}%)` : `★★★★ 情报极可靠 (${pct}%)`;
 if (permille >= 600) return english ? `★★★☆ Reliable (${pct}%)` : `★★★☆ 情报可靠 (${pct}%)`;
 return english ? `★★☆☆ Rough (${pct}%)` : `★★☆☆ 仅供参考 (${pct}%)`;
}

export interface StructuredTipInput {
 title: string;
 tag?: string | undefined;
 lines?: readonly (string | null | undefined | false)[] | undefined;
 note?: string | undefined;
}

const EMOJI_TO_MONO: Readonly<Record<string, string>> = {
 '⚡': '✦',
 '😊': '♥',
 '❤️': '♥',
 '💝': '♥',
 '⚠️': '!',
 '📸': '◈',
 '🔍': '◈',
 '🖥️': '▪',
 '☁️': '◌',
 '🧪': '✦',
 '🔒': '◈',
 '🧠': '◈',
 '📍': '◈',
 '💣': '✦',
 '🔥': '✦',
 '🛡️': '◈',
 '🧰': '◈',
 '⚒️': '✦',
 '🧭': '◈',
 '🔧': '◈',
 '💡': '✦',
 '📜': '◈',
 '📋': '◈',
 '✉️': '◈',
 '🎁': '◈',
 '🍱': '◈',
 '☕': '◈',
 '✨': '✦',
 '🎬': '▸',
 '🏆': '★',
 '🏅': '★'
};

/**
 * Strips multi-color OS emoji codepoints & VS16 (`\uFE0F`) inside tooltip strings
 * so `SmartTooltip` renders 100% unified monochrome game typography.
 */
export function sanitizeGameTypography(text: string): string {
 let out = text;
 for (const [emoji, mono] of Object.entries(EMOJI_TO_MONO)) {
  if (out.includes(emoji)) out = out.split(emoji).join(mono);
 }
 return out.replace(/\uFE0F/g, '').replace(/[\u{1F300}-\u{1FAFF}]/gu, '◈');
}

/**
 * Serializes a structured RPG tooltip into `data-tip="Title[Tag]|line1\nline2\n---\nnote"`
 * consumed by `SmartTooltipHost`.
 */
export function buildTipText(input: StructuredTipInput): string {
 const cleanTitle = sanitizeGameTypography(input.title);
 const cleanTag = input.tag ? sanitizeGameTypography(input.tag) : undefined;
 const head = cleanTag ? `${cleanTitle}〔${cleanTag}〕` : cleanTitle;
 const bodyLines = (input.lines ?? [])
  .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
  .map(sanitizeGameTypography);
 if (input.note && input.note.trim().length > 0) {
  bodyLines.push(`— ${sanitizeGameTypography(input.note.trim())}`);
 }
 return bodyLines.length > 0 ? `${head}|${bodyLines.join('\n')}` : head;
}

export interface ParsedTooltipContent {
 title: string;
 tag: string | null;
 metrics: { label: string; value: string }[];
 bullets: string[];
 note: string | null;
}

/**
 * Parses any `data-tip` string (`"标题|• 指标：数值\n说明"` or `buildTipText(...)`)
 * into structured header, badge tag, tabular metric rows, and rule notes.
 */
export function parseTipText(raw: string): ParsedTooltipContent | null {
 const trimmed = raw.trim();
 if (!trimmed) return null;
 const sepIdx = trimmed.indexOf('|');
 const rawHead = (sepIdx >= 0 ? trimmed.slice(0, sepIdx) : trimmed).trim();
 const rawBody = sepIdx >= 0 ? trimmed.slice(sepIdx + 1).replace(/\\n/g, '\n').trim() : '';

 let title = rawHead;
 let tag: string | null = null;
 const tagMatch = /^(.*?)〔(.+?)〕$/.exec(rawHead);
 if (tagMatch) {
  title = tagMatch[1]!.trim();
  tag = tagMatch[2]!.trim();
 }

 const metrics: { label: string; value: string }[] = [];
 const bullets: string[] = [];
 const notes: string[] = [];

 if (rawBody) {
  for (const rawLine of rawBody.split('\n')) {
   const line = rawLine.trim();
   if (!line) continue;
   if (line.startsWith('— ')) {
    notes.push(line.slice(2).trim());
    continue;
   }
   const clean = line.replace(/^[•·▪]\s*/, '');
   if (clean.includes(' · ')) {
    const segments = clean.split(' · ').map(s => s.trim()).filter(Boolean);
    const parsedSegments = segments.map(seg => /^([^：:]{1,18})[：:]\s*([^：:]+)$/.exec(seg));
    if (
     segments.length >= 2 &&
     parsedSegments.every(
      m => m !== null && /\d|¥|%|×|\+|-|−|Lv\.|RP|WP|T|U/.test(m[2]!)
     )
    ) {
     for (const m of parsedSegments) {
      metrics.push({ label: m![1]!.trim(), value: m![2]!.trim() });
     }
     continue;
    }
   }
   const kv = /^([^：:]{1,18})[：:]\s*([^：:]+)$/.exec(clean);
   if (kv && /\d|¥|%|×|\+|-|−|Lv\.|RP|WP|T|U/.test(kv[2]!)) {
    metrics.push({ label: kv[1]!.trim(), value: kv[2]!.trim() });
   } else {
    bullets.push(clean);
   }
  }
 }

 return {
  title: title || ( rawBody.split('\n')[0] ?? '' ),
  tag,
  metrics,
  bullets,
  note: notes.length > 0 ? notes.join(' ') : null
 };
}

/**
 * Pure 4-edge viewport collision flip solver for `SmartTooltip`.
 * Exported for deterministic VG-05 multi-viewport boundary verification.
 */
export function computeTooltipPosition(
 anchorX: number,
 anchorY: number,
 tipWidth: number,
 tipHeight: number,
 viewportWidth: number,
 viewportHeight: number,
 offset = 14,
 margin = 10,
 anchorTop?: number
): { x: number; y: number; flippedX: boolean; flippedY: boolean } {
 const maxW = Math.max(120, viewportWidth - margin * 2);
 const w = Math.min(tipWidth, maxW);
 const h = Math.min(tipHeight, Math.max(60, viewportHeight - margin * 2));

 let x = anchorX + offset;
 let y = anchorY + offset;
 let flippedX = false;
 let flippedY = false;

 if (x + w + margin > viewportWidth) {
  x = anchorX - w - offset;
  flippedX = true;
 }
 if (y + h + margin > viewportHeight) {
  y = (anchorTop !== undefined ? anchorTop : anchorY) - h - Math.max(8, offset - 4);
  flippedY = true;
 }

 x = Math.max(margin, Math.min(viewportWidth - w - margin, x));
 y = Math.max(margin, Math.min(viewportHeight - h - margin, y));

 return { x: Math.round(x), y: Math.round(y), flippedX, flippedY };
}
