import type {Graphics} from 'pixi.js';
import {UI5_DESK_TRINKET_LORE, type DeskTrinketLore} from '../narrative/ui5-soul-pack.js';

/** Museum plaque for a teammate's desk trinket (soul pack lore), or null for unknown actors. */
export function deskTrinketLore(actorId: string): DeskTrinketLore | null {
 return (UI5_DESK_TRINKET_LORE as Readonly<Record<string, DeskTrinketLore>>)[actorId.replace(/_academy$/, '')] ?? null;
}

/** Bilingual hover copy: plaque title, lore line and the owner's first-person quip. */
export function deskTrinketTip(actorId: string, english: boolean): {title: string; note: string; quote: string} | null {
 const lore = deskTrinketLore(actorId);
 if (!lore) return null;
 return english
  ? {title: lore.titleEn, note: lore.loreEn, quote: `“${lore.quoteEn}”`}
  : {title: lore.titleZh, note: lore.loreZh, quote: `「${lore.quoteZh}」`};
}

export interface DeskTrinketSpec {
 actorId: string;
 nameZh: string;
 nameEn: string;
 primaryColor: number;
 accentColor: number;
 shape:
  | 'whale'
  | 'brush'
  | 'alpaca'
  | 'windmill'
  | 'astrolabe'
  | 'hourglass'
  | 'scroll'
  | 'prism'
  | 'rocket'
  | 'tuning_fork'
  | 'film_slate'
  | 'music_box';
}

/**
 * 26 Character-Signature Soul Trinkets placed automatically on the corner of each teammate's
 * reserved / pinned workstation (`reservations[actorId]` or `relations[actorId].preferredSlot`).
 */
export const DESK_TRINKETS: Readonly<Record<string, DeskTrinketSpec>> = {
 bluewhale: {actorId: 'bluewhale', nameZh: '青瓷小蓝鲸镇纸', nameEn: 'Celadon Whale Paperweight', primaryColor: 0x38bdf8, accentColor: 0xe0f2fe, shape: 'whale'},
 bluewhale_flash: {actorId: 'bluewhale_flash', nameZh: '闪电蓝鲸怀表', nameEn: 'Flash Whale Pocket Chronometer', primaryColor: 0x0ea5e9, accentColor: 0xfde047, shape: 'whale'},
 qwen: {actorId: 'qwen', nameZh: '紫毫玉搁笔架', nameEn: 'Jade Ink-Brush Rest', primaryColor: 0x8b5cf6, accentColor: 0xfef3c7, shape: 'brush'},
 qwen_coder: {actorId: 'qwen_coder', nameZh: '键轴微雕笔山', nameEn: 'Keyswitch Brush Stand', primaryColor: 0x6366f1, accentColor: 0x6ee7b7, shape: 'brush'},
 llama: {actorId: 'llama', nameZh: '毛毡小羊驼摆件', nameEn: 'Felted Alpaca Figurine', primaryColor: 0xf59e0b, accentColor: 0xfffbeb, shape: 'alpaca'},
 mistral: {actorId: 'mistral', nameZh: '黄铜微风风车', nameEn: 'Brass Breeze Pinwheel', primaryColor: 0xf97316, accentColor: 0xfef08a, shape: 'windmill'},
 mistral_large: {actorId: 'mistral_large', nameZh: '双叶航海风向标', nameEn: 'Twin-Vane Anemometer', primaryColor: 0xea580c, accentColor: 0xfde68a, shape: 'windmill'},
 gpt: {actorId: 'gpt', nameZh: '白玉龙角浑天仪', nameEn: 'Jade-Horn Mini Armillary', primaryColor: 0x10b981, accentColor: 0xfef3c7, shape: 'astrolabe'},
 gpt_luna: {actorId: 'gpt_luna', nameZh: '银月弦音星盘', nameEn: 'Crescent Moon Astrolabe', primaryColor: 0x60a5fa, accentColor: 0xf8fafc, shape: 'astrolabe'},
 gpt_sol: {actorId: 'gpt_sol', nameZh: '日冕金焰计时器', nameEn: 'Solar Corona Sundial', primaryColor: 0xf59e0b, accentColor: 0xfef08a, shape: 'astrolabe'},
 gpt_terra: {actorId: 'gpt_terra', nameZh: '苔原微缩生态瓶', nameEn: 'Moss Terrarium Globe', primaryColor: 0x22c55e, accentColor: 0xdcfce7, shape: 'astrolabe'},
 claude: {actorId: 'claude', nameZh: '倒置琥珀沙漏', nameEn: 'Inverted Amber Hourglass', primaryColor: 0xd97706, accentColor: 0xfef3c7, shape: 'hourglass'},
 claude_fable: {actorId: 'claude_fable', nameZh: '烫金童话羽毛墨瓶', nameEn: 'Storybook Quill Inkwell', primaryColor: 0xb45309, accentColor: 0xfde68a, shape: 'hourglass'},
 claude_haiku: {actorId: 'claude_haiku', nameZh: '竹简风铃短笺夹', nameEn: 'Haiku Bamboo Chime Clip', primaryColor: 0x84cc16, accentColor: 0xfef9c3, shape: 'scroll'},
 claude_opus: {actorId: 'claude_opus', nameZh: '古典黄铜排雷罗盘', nameEn: 'Grand Brass Audit Compass', primaryColor: 0xc2410c, accentColor: 0xfde047, shape: 'hourglass'},
 kimi: {actorId: 'kimi', nameZh: '万卷长轴微缩书匣', nameEn: 'Long-Context Scroll Coffer', primaryColor: 0x3b82f6, accentColor: 0xdbeafe, shape: 'scroll'},
 kimi_k2: {actorId: 'kimi_k2', nameZh: '双峰青金石书镇', nameEn: 'K2 Lapis Bookend', primaryColor: 0x2563eb, accentColor: 0xe0f2fe, shape: 'scroll'},
 gemini: {actorId: 'gemini', nameZh: '双子星牛顿摆球', nameEn: 'Twin-Star Newton Cradle', primaryColor: 0x6366f1, accentColor: 0xfde047, shape: 'prism'},
 gemini_helium: {actorId: 'gemini_helium', nameZh: '轻氦浮空玻璃球', nameEn: 'Helium Floating Sphere', primaryColor: 0x38bdf8, accentColor: 0xf0f9ff, shape: 'prism'},
 gemini_hydrogen: {actorId: 'gemini_hydrogen', nameZh: '初氢光谱三棱镜', nameEn: 'Hydrogen Spectral Prism', primaryColor: 0x818cf8, accentColor: 0xe0e7ff, shape: 'prism'},
 gemini_neon: {actorId: 'gemini_neon', nameZh: '暖霓虹电子管灯', nameEn: 'Warm Neon Nixie Tube', primaryColor: 0xf43f5e, accentColor: 0xfde047, shape: 'prism'},
 grok: {actorId: 'grok', nameZh: '复古银翼小火箭', nameEn: 'Retro Chrome Mini Rocket', primaryColor: 0xef4444, accentColor: 0xf8fafc, shape: 'rocket'},
 glm: {actorId: 'glm', nameZh: '白噪音共鸣音叉', nameEn: 'White-Noise Resonance Fork', primaryColor: 0x14b8a6, accentColor: 0xccfbf1, shape: 'tuning_fork'},
 glm_air: {actorId: 'glm_air', nameZh: '云羽气压晴雨瓶', nameEn: 'Feather Storm-Glass Bottle', primaryColor: 0x06b6d4, accentColor: 0xe0f2fe, shape: 'tuning_fork'},
 minimax: {actorId: 'minimax', nameZh: '黄金分镜小场记板', nameEn: 'Mini Brass Director Slate', primaryColor: 0xec4899, accentColor: 0xfef3c7, shape: 'film_slate'},
 seedance: {actorId: 'seedance', nameZh: '发条芭蕾八音盒', nameEn: 'Clockwork Ballet Music Box', primaryColor: 0xf472b6, accentColor: 0xfef08a, shape: 'music_box'}
};

/**
 * Draws a crisp miniature signature desk trinket at `(x, y)` on the workstation surface.
 */
export function drawDeskTrinketPixi(gfx: Graphics, actorId: string, x: number, y: number): boolean {
 const spec = DESK_TRINKETS[actorId];
 if (!spec) return false;
 const ink = 0x3b2314;

 // Subtle contact shadow on desk surface
 gfx.ellipse(x, y + 4.5, 8.5, 3).fill({color: 0x1c120a, alpha: 0.26});

 switch (spec.shape) {
  case 'whale':
   gfx
    .ellipse(x - 1, y, 7, 4.5)
    .fill(spec.primaryColor)
    .stroke({color: ink, width: 1.2})
    .poly([x + 5, y, x + 9, y - 3.5, x + 8.5, y + 3])
    .fill(spec.primaryColor)
    .circle(x - 3.5, y - 1, 1)
    .fill(0xffffff)
    .circle(x - 2, y - 6, 1.4)
    .fill(spec.accentColor);
   break;
  case 'brush':
   gfx
    .poly([x - 7, y + 3, x - 3, y - 2, x + 1, y + 3, x + 5, y - 3, x + 8, y + 3])
    .fill(spec.primaryColor)
    .stroke({color: ink, width: 1.1})
    .moveTo(x - 6, y - 4)
    .lineTo(x + 7, y - 1)
    .stroke({color: spec.accentColor, width: 1.8});
   break;
  case 'alpaca':
   gfx
    .roundRect(x - 5, y - 2, 9, 6, 2.5)
    .fill(spec.accentColor)
    .stroke({color: ink, width: 1.1})
    .circle(x - 3.5, y - 5, 3.2)
    .fill(spec.accentColor)
    .stroke({color: ink, width: 1.1})
    .circle(x - 4.2, y - 5.4, 0.9)
    .fill(ink)
    .rect(x - 2, y - 1.5, 4.5, 3)
    .fill(spec.primaryColor);
   break;
  case 'windmill':
   gfx
    .moveTo(x, y + 4)
    .lineTo(x, y - 3)
    .stroke({color: ink, width: 1.5})
    .poly([x, y - 3, x - 6, y - 7, x - 2, y - 2])
    .fill(spec.primaryColor)
    .poly([x, y - 3, x + 6, y - 7, x + 2, y - 2])
    .fill(spec.accentColor)
    .circle(x, y - 3, 1.8)
    .fill(0xffffff);
   break;
  case 'astrolabe':
   gfx
    .rect(x - 4, y + 2, 8, 2.4)
    .fill(ink)
    .circle(x, y - 3, 5.6)
    .stroke({color: spec.accentColor, width: 1.4})
    .circle(x, y - 3, 2.8)
    .fill(spec.primaryColor);
   break;
  case 'hourglass':
   gfx
    .poly([x - 4.5, y - 7, x + 4.5, y - 7, x, y - 1.5, x + 4.5, y + 4, x - 4.5, y + 4, x, y - 1.5])
    .fill(spec.primaryColor)
    .stroke({color: ink, width: 1.2})
    .moveTo(x - 5.5, y - 7)
    .lineTo(x + 5.5, y - 7)
    .moveTo(x - 5.5, y + 4)
    .lineTo(x + 5.5, y + 4)
    .stroke({color: spec.accentColor, width: 1.6});
   break;
  case 'scroll':
   gfx
    .roundRect(x - 6, y - 4, 12, 7.5, 2)
    .fill(spec.accentColor)
    .stroke({color: ink, width: 1.2})
    .rect(x - 2, y - 4, 4, 7.5)
    .fill(spec.primaryColor);
   break;
  case 'prism':
   gfx
    .poly([x, y - 8, x + 6.5, y + 3.5, x - 6.5, y + 3.5])
    .fill(spec.primaryColor)
    .stroke({color: spec.accentColor, width: 1.3});
   break;
  case 'rocket':
   gfx
    .ellipse(x, y - 2, 3.6, 6.5)
    .fill(spec.accentColor)
    .stroke({color: ink, width: 1.2})
    .poly([x - 3.6, y + 1, x - 6.5, y + 4.5, x - 2.5, y + 3.8])
    .fill(spec.primaryColor)
    .poly([x + 3.6, y + 1, x + 6.5, y + 4.5, x + 2.5, y + 3.8])
    .fill(spec.primaryColor)
    .circle(x, y - 3, 1.5)
    .fill(spec.primaryColor);
   break;
  case 'tuning_fork':
   gfx
    .moveTo(x, y + 4)
    .lineTo(x, y)
    .moveTo(x - 3.2, y - 6.5)
    .lineTo(x - 3.2, y - 0.5)
    .lineTo(x + 3.2, y - 0.5)
    .lineTo(x + 3.2, y - 6.5)
    .stroke({color: spec.primaryColor, width: 1.8});
   break;
  case 'film_slate':
   gfx
    .roundRect(x - 6, y - 4, 12, 8, 1.5)
    .fill(0x1e293b)
    .stroke({color: spec.accentColor, width: 1.1})
    .rect(x - 6, y - 6, 12, 2.5)
    .fill(spec.primaryColor);
   break;
  case 'music_box':
   gfx
    .roundRect(x - 5.5, y - 1.5, 11, 5.5, 1.8)
    .fill(spec.primaryColor)
    .stroke({color: ink, width: 1.2})
    .circle(x, y - 4.5, 2.6)
    .fill(spec.accentColor)
    .stroke({color: ink, width: 1});
   break;
 }
 return true;
}
