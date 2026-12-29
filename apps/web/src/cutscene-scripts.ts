import type { GameView } from 'oot-platform';
import { rigId } from './art/appearance.js';
import { resolveAvatarArt, resolveBasePortraitArt, resolveFlagshipPortraitArt } from './art/portrait-resolver.js';
import type { GameGlyphName, MangaPropId } from './game-glyphs.js';
import { fnvHash } from './living-adapter.js';
import { additionalRigs, portraitCharacters } from './portraits-art.js';
import { names } from './presentation.js';
import { UI5_EXPANSION_MANGA_SCRIPTS } from './narrative/ui5-soul-pack.js';

export type ComicEmotion = 'happy' | 'focused' | 'flustered' | 'smug' | 'speechless' | 'iron_basin' | 'drool';

const ALL_EXPRESSION_RIGS = new Set<string>([
 ...portraitCharacters,
 ...additionalRigs.filter(id => !id.endsWith('_academy'))
]);

/**
 * Resolves any of the 7 shipped comic expression WebPs (`189` files in `art/portraits/expressions/`)
 * without modifying `portraitEmotions` in `portraits-art.ts` (`CORE +0 B`).
 */
export function resolveComicExpressionArt(characterOrRigId: string, emotion: ComicEmotion): string {
 const clean = characterOrRigId.replace(/_academy$/, '');
 if (ALL_EXPRESSION_RIGS.has(clean)) {
  return `./art/portraits/expressions/${clean}-${emotion}.webp`;
 }
 return resolveAvatarArt(clean);
}

export interface CutInPayload {
 kind: 'cutin';
 id: string;
 actorId: string;
 emotion: ComicEmotion;
 glyph: GameGlyphName;
 eyebrowZh: string;
 eyebrowEn: string;
 headlineZh: string;
 headlineEn: string;
 badgeZh: string;
 badgeEn: string;
 accent: string;
 bgGradient: string;
}

export interface MangaPanelSpec {
 sfxZh: string;
 sfxEn: string;
 sfxColor: string;
 actors: { id: string; emotion: ComicEmotion; inverted?: boolean; fullPortrait?: boolean }[];
 centerProp?: MangaPropId;
 badgeZh?: string;
 badgeEn?: string;
 captionZh: string;
 captionEn: string;
 tone?: 'light' | 'dark' | 'alert' | 'gold';
}

export interface MangaScriptDef {
 id: string;
 category: 'easter' | 'arena';
 tagZh: string;
 tagEn: string;
 titleZh: string;
 titleEn: string;
 shakeAtMs: number;
 featuredActors: string[];
 panels: [MangaPanelSpec, MangaPanelSpec, MangaPanelSpec];
}

export interface PolaroidShotSpec {
 rot: string;
 imgSrc: string;
 stickerZh: string;
 stickerEn: string;
 tagZh: string;
 tagEn: string;
 quoteZh?: string | undefined;
 quoteEn?: string | undefined;
}

export interface PolaroidCutscenePayload {
 kind: 'polaroid';
 entryId: string;
 shots: [PolaroidShotSpec, PolaroidShotSpec];
}

/** Strips shipped before the UI 5.0 soul pack; `MANGA_SCRIPTS` appends the 15 signature expansions. */
export const SHIPPED_MANGA_SCRIPTS: readonly MangaScriptDef[] = [
 {
  id: 'dragon_sisters',
  category: 'easter',
  tagZh: '✦ 跨血统同台彩蛋',
  tagEn: '✦ Cross-Lineage Sisters',
  titleZh: 'Astra（龙娘礼装）× Sol（星结常服）',
  titleEn: 'Astra (Dragon) × Sol (Star-Knot)',
  shakeAtMs: 840,
  featuredActors: ['gpt', 'gpt_sol'],
  panels: [
   {
    sfxZh: '盯——!!',
    sfxEn: 'STARE!!',
    sfxColor: '#059669',
    actors: [
     { id: 'gpt', emotion: 'happy' },
     { id: 'gpt_sol', emotion: 'focused' }
    ],
    centerProp: 'question-curious',
    captionZh: '「大姐今天头顶长白玉龙角啦？！」',
    captionEn: '“Big sis grew glowing jade dragon horns?!”'
   },
   {
    sfxZh: '啪嗒!!',
    sfxEn: 'SNAP!!',
    sfxColor: '#7C3AED',
    actors: [{ id: 'gpt_sol', emotion: 'happy' }],
    centerProp: 'horn-crown',
    captionZh: '「初代龙庭礼装～先借你一对迷你角！」',
    captionEn: '“Dragon Court regalia—try these mini horns!”'
   },
   {
    sfxZh: '✦ 合击!!',
    sfxEn: '✦ SYNERGY!!',
    sfxColor: '#D97706',
    tone: 'gold',
    actors: [
     { id: 'gpt', emotion: 'smug' },
     { id: 'gpt_sol', emotion: 'happy' }
    ],
    badgeZh: '✦ 星龙跨风默契 · 姐妹同心！',
    badgeEn: '✦ Star-Dragon Sister Synergy!',
    captionZh: '画风不同照样并肩飞驰！',
    captionEn: 'Different art eras, one unstoppable family!'
   }
  ]
 },
 {
  id: 'claude_invert',
  category: 'easter',
  tagZh: '◈ 家族名梗彩蛋',
  tagEn: '◈ Classic Meme Easter Egg',
  titleZh: 'Claude「180° 倒置视界 · 绕过 429 拥塞」',
  titleEn: 'Claude · 180° Inverted Sight vs HTTP 429',
  shakeAtMs: 420,
  featuredActors: ['claude', 'claude_opus'],
  panels: [
   {
    sfxZh: '哔哔——!!',
    sfxEn: 'ALERT!!',
    sfxColor: '#DC2626',
    tone: 'alert',
    actors: [{ id: 'claude', emotion: 'flustered' }],
    centerProp: 'http-429',
    captionZh: '常规接口突发洪峰限流警报……',
    captionEn: 'Rate-limit storm blocks the main channel…'
   },
   {
    sfxZh: '嗖——180°!!',
    sfxEn: 'SWOOSH 180°!!',
    sfxColor: '#EA580C',
    actors: [{ id: 'claude', emotion: 'focused', inverted: true, fullPortrait: true }],
    captionZh: 'Claude 从天花板 180° 倒吊空降！',
    captionEn: 'Claude drops upside-down from the ceiling!'
   },
   {
    sfxZh: '反手秒修 ✓',
    sfxEn: 'BYPASSED ✓',
    sfxColor: '#059669',
    actors: [{ id: 'claude', emotion: 'happy', inverted: true }],
    badgeZh: '✓ 倒置视界绕过拥塞！',
    badgeEn: '✓ Inverted view clears the jam!',
    captionZh: '「倒着读日志，限流也追不上我～」',
    captionEn: '“Upside-down code slips right past 429!”'
   }
  ]
 },
 {
  id: 'flash_onigiri',
  category: 'easter',
  tagZh: '✦ 深夜道具定格彩蛋',
  tagEn: '✦ Midnight Prop Gag',
  titleZh: 'DeepSeek-Flash「夜班偷啃桌面大饭团」',
  titleEn: 'DeepSeek-Flash · Midnight Rice-Ball Raid',
  shakeAtMs: 0,
  featuredActors: ['bluewhale_flash'],
  panels: [
   {
    sfxZh: '咕噜噜…',
    sfxEn: 'GRUMBLE…',
    sfxColor: '#4F46E5',
    tone: 'dark',
    actors: [{ id: 'bluewhale_flash', emotion: 'drool' }],
    centerProp: 'onigiri-glow',
    captionZh: '深夜工坊，桌角大饭团散发诱人微光',
    captionEn: 'Late night shift—the desk onigiri gleams…'
   },
   {
    sfxZh: '嗷呜嗷呜!!',
    sfxEn: 'CHOMP!!',
    sfxColor: '#D97706',
    actors: [{ id: 'bluewhale_flash', emotion: 'smug' }],
    centerProp: 'bento-feast',
    captionZh: '三帧定格：腮帮鼓成小仓鼠光速炫完！',
    captionEn: 'Three-frame chomp—cheeks puffed like a hamster!'
   },
   {
    sfxZh: '满血复活 ✦',
    sfxEn: 'RECHARGED ✦',
    sfxColor: '#059669',
    actors: [{ id: 'bluewhale_flash', emotion: 'happy' }],
    badgeZh: '✦ 夜班元气拉满！',
    badgeEn: '✦ Midnight spirit maxed!',
    captionZh: '吃饱干活，推理快手继续冲刺！',
    captionEn: 'Fueled up and ready to sprint!'
   }
  ]
 },
 {
  id: 'glm_whitenoise',
  category: 'easter',
  tagZh: '♪ 空间反差彩蛋',
  tagEn: '♪ White-Noise Sanctuary',
  titleZh: 'GLM × 轰鸣风冷机柜「沉浸白噪音结界」',
  titleEn: 'GLM × Roaring GPU Rack · White-Noise Flow',
  shakeAtMs: 0,
  featuredActors: ['glm', 'glm_air'],
  panels: [
   {
    sfxZh: '轰隆隆!!',
    sfxEn: 'WHOOSH!!',
    sfxColor: '#C2410C',
    actors: [{ id: 'qwen', emotion: 'flustered' }],
    centerProp: 'heat-exhaust',
    captionZh: '第 4 列风冷机柜狂吹热风，旁人直冒汗',
    captionEn: 'Column 4 GPU rack roars with warm exhaust…'
   },
   {
    sfxZh: '♪ 心流 ♪',
    sfxEn: '♪ HUM ♪',
    sfxColor: '#7C3AED',
    actors: [{ id: 'glm', emotion: 'focused' }],
    centerProp: 'white-noise-note',
    captionZh: 'GLM 淡定扶稳发饰，闭眼随风扇打拍子',
    captionEn: 'GLM nods peacefully to the rhythmic fan hum'
   },
   {
    sfxZh: '心流 +5% ✦',
    sfxEn: 'FLOW +5% ✦',
    sfxColor: '#6D28D9',
    tone: 'gold',
    actors: [{ id: 'glm', emotion: 'happy' }],
    badgeZh: '✦ 压力免疫 · 产出 +5%！',
    badgeEn: '✦ Stress immune · +5% output!',
    captionZh: '「规律的风扇白噪音，最适合写架构了。」',
    captionEn: '“Steady server hum is the best focus music.”'
   }
  ]
 },
 {
  id: 'iron_basin_bridge',
  category: 'arena',
  tagZh: '◈ 翻车搞笑战报漫',
  tagEn: '◈ Wipeout Gag Strip',
  titleZh: '哐当！！强行冒险翻车 · 全员扣铁盆',
  titleEn: 'CLANG!! Overconfident Gamble · Iron Basin Drop',
  shakeAtMs: 860,
  featuredActors: ['gpt_sol', 'claude_opus'],
  panels: [
   {
    sfxZh: '嘿嘿~ 稳!',
    sfxEn: 'HEHE~ EASY!',
    sfxColor: '#B45309',
    actors: [
     { id: 'gpt_sol', emotion: 'smug' },
     { id: 'claude_opus', emotion: 'smug' }
    ],
    captionZh: '「省流走捷径立省预算，这把稳了！」',
    captionEn: '“Cut the safety margin—easy win!”'
   },
   {
    sfxZh: '呼——||',
    sfxEn: 'GALE——||',
    sfxColor: '#475569',
    actors: [
     { id: 'gpt_sol', emotion: 'speechless' },
     { id: 'claude_opus', emotion: 'speechless' }
    ],
    captionZh: '强风/警报骤起，安全余量差最后一格……',
    captionEn: 'Crosswind & alarms hit—1 point short of safety…'
   },
   {
    sfxZh: '哐当——！！',
    sfxEn: 'CLANG——!!',
    sfxColor: '#DC2626',
    actors: [
     { id: 'gpt_sol', emotion: 'iron_basin' },
     { id: 'claude_opus', emotion: 'iron_basin' }
    ],
    centerProp: 'iron-basin',
    badgeZh: '◈ 铁盆扣头留念！',
    badgeEn: '◈ Iron Basin Keepsake!',
    captionZh: '全员喜提大铁盆（收入名场面纪念册）',
    captionEn: 'Everyone wears a washbasin—saved to Album!'
   }
  ]
 },
 {
  id: 'arena_comeback',
  category: 'arena',
  tagZh: '★ 擂台逆转战报漫',
  tagEn: '★ Halftime Comeback',
  titleZh: '中场神机妙算 · 绝境反超捧起金杯！',
  titleEn: 'Halftime Masterstroke · Trophy Comeback!',
  shakeAtMs: 820,
  featuredActors: ['bluewhale', 'qwen'],
  panels: [
   {
    sfxZh: '咬牙…!',
    sfxEn: 'GRIT…!',
    sfxColor: '#1D4ED8',
    actors: [
     { id: 'bluewhale', emotion: 'focused' },
     { id: 'qwen', emotion: 'focused' }
    ],
    captionZh: '上半场形势吃紧，仔细研判对手破绽',
    captionEn: 'Trailing at halftime—reading the rival’s tell'
   },
   {
    sfxZh: '闪——!!',
    sfxEn: 'FLASH!!',
    sfxColor: '#D97706',
    actors: [{ id: 'bluewhale', emotion: 'smug' }],
    centerProp: 'tactic-scroll',
    captionZh: '中场锦囊精准变招，赛场轨迹瞬间逆转！',
    captionEn: 'Halftime tactic flips the match trajectory!'
   },
   {
    sfxZh: '夺冠 ★!!',
    sfxEn: 'CHAMPION ★!!',
    sfxColor: '#059669',
    tone: 'gold',
    actors: [
     { id: 'bluewhale', emotion: 'happy' },
     { id: 'qwen', emotion: 'happy' }
    ],
    badgeZh: '★ 捧杯入列工坊荣誉柜！',
    badgeEn: '★ Trophy added to Studio Honors!',
    captionZh: '漫天彩带落下，全场欢呼！',
    captionEn: 'Confetti rains down over the champions!'
   }
  ]
 },
 {
  id: 'deepseek_r1_star',
  category: 'easter',
  tagZh: '✦ 同门思维链彩蛋',
  tagEn: '✦ CoT Sibling Banter',
  titleZh: 'DeepSeek × Flash「三百行推演 vs 一行直觉」',
  titleEn: 'DeepSeek × Flash · 300-Line Proof vs 1-Line Shortcut',
  shakeAtMs: 0,
  featuredActors: ['bluewhale', 'bluewhale_flash'],
  panels: [
   {
    sfxZh: '沙沙沙…',
    sfxEn: 'SCRIBBLE…',
    sfxColor: '#1E40AF',
    actors: [{ id: 'bluewhale', emotion: 'focused' }],
    captionZh: 'DeepSeek 铺满整块白板推导严密星图',
    captionEn: 'DeepSeek fills the board with a 300-line proof'
   },
   {
    sfxZh: '戳——!',
    sfxEn: 'POKE!',
    sfxColor: '#0284C7',
    actors: [{ id: 'bluewhale_flash', emotion: 'smug' }],
    centerProp: 'one-line-bolt',
    captionZh: 'Flash 叼着勺子指了指第一行边界特例',
    captionEn: 'Flash points out a one-line shortcut!'
   },
   {
    sfxZh: '啊哈双响 ✦',
    sfxEn: 'DOUBLE AHA ✦',
    sfxColor: '#2563EB',
    tone: 'gold',
    actors: [
     { id: 'bluewhale', emotion: 'happy' },
     { id: 'bluewhale_flash', emotion: 'happy' }
    ],
    badgeZh: '✦ 深度与快手完美互补！',
    badgeEn: '✦ Depth meets lightning speed!',
    captionZh: '「严谨证完，快手收工！」',
    captionEn: '“Verified rigorously, shipped instantly!”'
   }
  ]
 },
 {
  id: 'qwen_checklist',
  category: 'easter',
  tagZh: '◈ 女仆长清扫彩蛋',
  tagEn: '◈ Maid Checklist Sweep',
  titleZh: 'Qwen × Coder「零遗漏双扫帚大扫除」',
  titleEn: 'Qwen × Coder · Zero-Omission Sweep',
  shakeAtMs: 0,
  featuredActors: ['qwen', 'qwen_coder'],
  panels: [
   {
    sfxZh: '乱糟糟…',
    sfxEn: 'CLUTTER…',
    sfxColor: '#4F46E5',
    actors: [{ id: 'qwen', emotion: 'speechless' }],
    captionZh: '客户塞来一摞前后矛盾的口头便签……',
    captionEn: 'A messy stack of contradictory client notes…'
   },
   {
    sfxZh: '唰唰唰!!',
    sfxEn: 'SWEEP!!',
    sfxColor: '#4338CA',
    actors: [
     { id: 'qwen', emotion: 'focused' },
     { id: 'qwen_coder', emotion: 'focused' }
    ],
    captionZh: '清单化拆解 + 接口自动对齐同步开动！',
    captionEn: 'Checklist + typed interface sweep in tandem!'
   },
   {
    sfxZh: '一尘不染 ✓',
    sfxEn: 'SPOTLESS ✓',
    sfxColor: '#059669',
    actors: [
     { id: 'qwen', emotion: 'happy' },
     { id: 'qwen_coder', emotion: 'smug' }
    ],
    badgeZh: '✓ 隐藏盲点清零！',
    badgeEn: '✓ Zero hidden blind spots!',
    captionZh: '「交给我们，连标点都对齐好了！」',
    captionEn: '“Every edge case is accounted for!”'
   }
  ]
 },
 {
  id: 'gemini_spectrum',
  category: 'easter',
  tagZh: '✦ 异瞳光谱彩蛋',
  tagEn: '✦ Dual-Iris Spectrum',
  titleZh: 'Gemini × Neon「粉金异瞳分镜合奏」',
  titleEn: 'Gemini × Neon · Heterochromia Storyboard Jam',
  shakeAtMs: 0,
  featuredActors: ['gemini', 'gemini_neon'],
  panels: [
   {
    sfxZh: '咔嚓!!',
    sfxEn: 'CLICK!!',
    sfxColor: '#DB2777',
    actors: [{ id: 'gemini', emotion: 'focused' }],
    captionZh: '粉金异瞳同时锁定画面构图与色彩节拍',
    captionEn: 'Pink & gold irises lock onto frame and color'
   },
   {
    sfxZh: '炫光 ✦!!',
    sfxEn: 'PRISM ✦!!',
    sfxColor: '#D97706',
    actors: [{ id: 'gemini_neon', emotion: 'smug' }],
    centerProp: 'prism-spark',
    captionZh: 'Neon 高侧马尾甩过，特效图层一气呵成！',
    captionEn: 'Neon whips up dynamic layers in one pass!'
   },
   {
    sfxZh: '满分出片 ★',
    sfxEn: 'WRAP ★',
    sfxColor: '#9333EA',
    tone: 'gold',
    actors: [
     { id: 'gemini', emotion: 'happy' },
     { id: 'gemini_neon', emotion: 'happy' }
    ],
    badgeZh: '★ 多模态视觉惊艳全场！',
    badgeEn: '★ Multimodal showcase shines!',
    captionZh: '双人比耶定格高光海报！',
    captionEn: 'Double peace-sign poster wrap!'
   }
  ]
 },
 {
  id: 'kimi_longscroll',
  category: 'easter',
  tagZh: '✦ 星河长卷彩蛋',
  tagEn: '✦ Infinite Scroll Memory',
  titleZh: 'Kimi × K2「十万字旧档一口吞」',
  titleEn: 'Kimi × K2 · Ten-Volume Context Scroll',
  shakeAtMs: 0,
  featuredActors: ['kimi', 'kimi_k2'],
  panels: [
   {
    sfxZh: '咚——!!',
    sfxEn: 'THUD!!',
    sfxColor: '#312E81',
    actors: [{ id: 'llama', emotion: 'flustered' }],
    captionZh: '厚达十册的陈年旧文档砸在会议桌上',
    captionEn: 'Ten thick volumes of legacy docs hit the table'
   },
   {
    sfxZh: '哗啦——✦',
    sfxEn: 'UNFURL ✦',
    sfxColor: '#4338CA',
    actors: [{ id: 'kimi', emotion: 'focused' }],
    centerProp: 'tactic-scroll',
    captionZh: 'Kimi 展开星河长卷，零过载全量索引！',
    captionEn: 'Kimi unfurls the starry scroll—zero overload!'
   },
   {
    sfxZh: '优雅定案 ✓',
    sfxEn: 'SERENE ✓',
    sfxColor: '#059669',
    actors: [{ id: 'kimi', emotion: 'happy' }],
    badgeZh: '✦ 超长上下文游刃有余！',
    badgeEn: '✦ Long context handled with ease!',
    captionZh: '「第 3 册第 42 页的伏笔，我标出来了。」',
    captionEn: '“Found the clause on Volume 3, Page 42.”'
   }
  ]
 },
 {
  id: 'grok_spicy',
  category: 'easter',
  tagZh: '★ 毒舌快刀彩蛋',
  tagEn: '★ Spicy Code Roast',
  titleZh: 'Grok「边吐槽祖传屎山边一刀秒修」',
  titleEn: 'Grok · Roast the Spaghetti, Ship the Fix',
  shakeAtMs: 420,
  featuredActors: ['grok'],
  panels: [
   {
    sfxZh: '噗——呵!',
    sfxEn: 'SNORT!',
    sfxColor: '#BE123C',
    actors: [{ id: 'grok', emotion: 'smug' }],
    captionZh: '「谁写的五层嵌套死循环？太有艺术感了！」',
    captionEn: '“Five nested loops? Truly avant-garde!”'
   },
   {
    sfxZh: '咔嚓——!!',
    sfxEn: 'SLASH!!',
    sfxColor: '#E11D48',
    actors: [{ id: 'grok', emotion: 'focused' }],
    centerProp: 'flame-speed',
    captionZh: '嘴上不饶人，手起刀落砍掉全部冗余分支',
    captionEn: 'Roasting nonstop while slicing away every bottleneck'
   },
   {
    sfxZh: '搞定收工 ♪',
    sfxEn: 'DONE ♪',
    sfxColor: '#059669',
    actors: [{ id: 'grok', emotion: 'happy' }],
    badgeZh: '✦ 帧率飙升 · 全场清静！',
    badgeEn: '✦ Throughput soaring!',
    captionZh: '小皇冠一歪，潇洒交单！',
    captionEn: 'Crown tilted, patch delivered!'
   }
  ]
 },
 {
  id: 'minimax_seedance_stage',
  category: 'easter',
  tagZh: '♪ 声画律动彩蛋',
  tagEn: '♪ Audio-Visual Encore',
  titleZh: 'MiniMax × Seedance「天台落日即兴合奏」',
  titleEn: 'MiniMax × Seedance · Sunset Studio Encore',
  shakeAtMs: 0,
  featuredActors: ['minimax', 'seedance'],
  panels: [
   {
    sfxZh: '叮咚 ♪',
    sfxEn: 'CHORD ♪',
    sfxColor: '#0284C7',
    actors: [{ id: 'minimax', emotion: 'focused' }],
    captionZh: 'MiniMax 拍响琴键包，敲出清亮节拍',
    captionEn: 'MiniMax taps a crisp chord on the keyboard bag'
   },
   {
    sfxZh: '旋舞 ✦!!',
    sfxEn: 'SPIN ✦!!',
    sfxColor: '#06B6D4',
    actors: [{ id: 'seedance', emotion: 'happy' }],
    centerProp: 'white-noise-note',
    captionZh: 'Seedance 青色发光发环随运镜划出流光',
    captionEn: 'Seedance’s cyan hair-ring trails light in motion'
   },
   {
    sfxZh: '谢幕喝彩 ★',
    sfxEn: 'ENCORE ★',
    sfxColor: '#D97706',
    tone: 'gold',
    actors: [
     { id: 'minimax', emotion: 'happy' },
     { id: 'seedance', emotion: 'smug' }
    ],
    badgeZh: '★ 媒体大片一次过审！',
    badgeEn: '★ Media showcase approved in one take!',
    captionZh: '声画同频，整个工坊都跟着轻快起来！',
    captionEn: 'Sound and motion lift the whole studio!'
   }
  ]
 }
];

export const MANGA_SCRIPTS: readonly MangaScriptDef[] = [...SHIPPED_MANGA_SCRIPTS, ...UI5_EXPANSION_MANGA_SCRIPTS];

export function buildStandardCutIn(
 kind: 'deepseek_aha' | 'opus_seal' | 'sol_blitz' | 'qwen_insight',
 view: GameView,
 overrideActorId?: string,
 extraAmount?: number
): CutInPayload {
 if (kind === 'opus_seal') {
  const actorId = overrideActorId ?? (view.actors.find(a => a.id === 'claude_opus')?.id ?? 'claude');
  const name = (names[actorId] ?? actorId).toUpperCase();
  const amt = extraAmount && extraAmount > 0 ? `+¥${extraAmount}` : '+¥220';
  return {
   kind: 'cutin',
   id: `cutin:opus:${view.absoluteSlot}:${actorId}`,
   actorId,
   emotion: 'smug',
   glyph: 'hazard',
   eyebrowZh: `◈ ${name} · 宪章逐行裁决`,
   eyebrowEn: `◈ ${name} · CONSTITUTIONAL AUDIT`,
   headlineZh: '暗雷裁决封印！',
   headlineEn: 'HAZARD DISARMED!',
   badgeZh: `悬赏 ${amt}`,
   badgeEn: `Bounty ${amt}`,
   accent: '#FBBF24',
   bgGradient: 'linear-gradient(90deg, rgba(38,23,14,0.96) 0%, rgba(146,64,14,0.95) 52%, rgba(38,23,14,0.96) 100%)'
  };
 }
 if (kind === 'sol_blitz') {
  const actorId = overrideActorId ?? (view.actors.find(a => a.id === 'gpt_sol' || a.id === 'gemini_neon')?.id ?? 'mistral');
  const name = (names[actorId] ?? actorId).toUpperCase();
  return {
   kind: 'cutin',
   id: `cutin:blitz:${view.absoluteSlot}:${actorId}`,
   actorId,
   emotion: 'smug',
   glyph: 'bolt',
   eyebrowZh: `✦ ${name} · 极速并发突破`,
   eyebrowEn: `✦ ${name} · HIGH-SPEED BURST`,
   headlineZh: '疾风冲刺连击！',
   headlineEn: 'LIGHTNING SPRINT!',
   badgeZh: extraAmount ? `${extraAmount.toFixed(1)}× 提速` : '高速产出 ✦',
   badgeEn: extraAmount ? `${extraAmount.toFixed(1)}× Speedup` : 'Burst Output ✦',
   accent: '#34D399',
   bgGradient: 'linear-gradient(90deg, rgba(6,38,31,0.96) 0%, rgba(5,122,85,0.95) 52%, rgba(6,38,31,0.96) 100%)'
  };
 }
 if (kind === 'qwen_insight') {
  const actorId = overrideActorId ?? (view.actors.find(a => a.id === 'qwen')?.id ?? view.actors[0]?.id ?? 'qwen');
  const name = (names[actorId] ?? actorId).toUpperCase();
  return {
   kind: 'cutin',
   id: `cutin:insight:${view.absoluteSlot}:${actorId}`,
   actorId,
   emotion: 'happy',
   glyph: 'board',
   eyebrowZh: `◈ ${name} · 需求清单透视`,
   eyebrowEn: `◈ ${name} · REQUIREMENT INSIGHT`,
   headlineZh: '核心盲点看破！',
   headlineEn: 'HIDDEN SPEC REVEALED!',
   badgeZh: '隐患 −1 ✓',
   badgeEn: 'Blind spot −1 ✓',
   accent: '#818CF8',
   bgGradient: 'linear-gradient(90deg, rgba(23,21,58,0.96) 0%, rgba(67,56,202,0.95) 52%, rgba(23,21,58,0.96) 100%)'
  };
 }
 const actorId = overrideActorId ?? (view.actors.find(a => a.id === 'bluewhale' || a.id === 'bluewhale_flash')?.id ?? 'bluewhale');
 const name = (names[actorId] ?? actorId).toUpperCase();
 return {
  kind: 'cutin',
  id: `cutin:aha:${view.absoluteSlot}:${actorId}`,
  actorId,
  emotion: 'happy',
  glyph: 'bulb',
  eyebrowZh: `✦ ${name} · 深度思维链`,
  eyebrowEn: `✦ ${name} · CHAIN OF THOUGHT`,
  headlineZh: '啊哈时刻！！',
  headlineEn: 'AHA MOMENT!!',
  badgeZh: '质量 +5 ✦',
  badgeEn: 'Quality +5 ✦',
  accent: '#60A5FA',
  bgGradient: 'linear-gradient(90deg, rgba(15,23,42,0.96) 0%, rgba(30,64,175,0.95) 52%, rgba(15,23,42,0.96) 100%)'
 };
}

export type DerivedCutsceneDecision =
 | { type: 'manga'; script: MangaScriptDef; firstTime: boolean }
 | { type: 'mini-toast'; script: MangaScriptDef }
 | { type: 'cutin'; payload: CutInPayload }
 | null;

/**
 * Pure deterministic cutscene router derived from `(prevView, nextView, lineageId, seenCutscenes)`.
 * Uses `fnvHash` exclusively — ZERO `state.rng` reads or mutations (`VG-06`).
 */
export function deriveCutsceneFromTransition(
 prevView: GameView,
 nextView: GameView,
 lineageId: string,
 seenCutscenes: ReadonlySet<string>
): DerivedCutsceneDecision {
 const byId = (id: string) => MANGA_SCRIPTS.find(s => s.id === id)!;
 const routeManga = (id: string, forceFull = false): DerivedCutsceneDecision => {
  const script = byId(id);
  const seen = seenCutscenes.has(id);
  if (seen && !forceFull) return { type: 'mini-toast', script };
  return { type: 'manga', script, firstTime: !seen };
 };

 // 1. Arena match completion -> Iron Basin wipeout vs Comeback Trophy manga
 const prevArenaLen = prevView.arena?.history.length ?? 0;
 const nextArenaLen = nextView.arena?.history.length ?? 0;
 if (nextView.arena && nextArenaLen > prevArenaLen) {
  const latest = nextView.arena.history.at(-1)!;
  const wiped =
   latest.basin ||
   (latest.end.cup === 'bridge' && latest.end.failed.length > 0) ||
   (latest.end.cup === 'boss' && latest.end.wipe);
  if (wiped) return routeManga('iron_basin_bridge', true);
  if (latest.won) return routeManga('arena_comeback', !seenCutscenes.has('arena_comeback'));
 }

 // 2. Clarification hit -> Qwen / Clarifier Cut-In
 for (const nextJob of nextView.jobs) {
  const prevJob = prevView.jobs.find(j => j.id === nextJob.id);
  if (prevJob && nextJob.hidden < prevJob.hidden) {
   const clarifier =
    nextView.actors.find(a => {
     const prevA = prevView.actors.find(x => x.id === a.id);
     return prevA && a.busyUntil > prevA.busyUntil;
    })?.id ?? 'qwen';
   return { type: 'cutin', payload: buildStandardCutIn('qwen_insight', nextView, clarifier) };
  }
 }

 if (nextView.absoluteSlot <= prevView.absoluteSlot) return null;

 // 3. High-severity SLA incident erupted -> Iron Basin gag manga
 const prevInc = prevView.campaign?.incidents.length ?? 0;
 const nextInc = nextView.campaign?.incidents.length ?? 0;
 if (nextInc > prevInc && nextView.campaign?.incidents.at(-1)?.severity === 'high-severity') {
  return routeManga('iron_basin_bridge');
 }

 // 4. Legacy mine disarmed -> Opus / Reviewer Seal Cut-In
 for (const nextJob of nextView.jobs) {
  const prevJob = prevView.jobs.find(j => j.id === nextJob.id);
  if (
   prevJob &&
   nextJob.handover?.kind === 'legacy' &&
   prevJob.handover?.kind === 'legacy' &&
   nextJob.handover.bounty > prevJob.handover.bounty
  ) {
   const reviewer =
    nextJob.team.find(m => m.role === 'reviewer')?.character ??
    nextJob.team[0]?.character ??
    'claude_opus';
   return {
    type: 'cutin',
    payload: buildStandardCutIn('opus_seal', nextView, reviewer, Math.round(nextJob.handover.bounty - prevJob.handover.bounty))
   };
  }
 }

 const activeIds = new Set(nextView.actors.filter(a => a.location === 'workshop').map(a => a.id));
 const hash = (tag: string) => fnvHash(`${lineageId}:${nextView.absoluteSlot}:${tag}`);

 // 5. Contextual Character Easter-Egg Manga triggers (deterministic fnvHash)
 if (
  (nextView.pending?.id.includes('429') ||
   (prevView.quota + prevView.purchased >= 24 && nextView.quota + nextView.purchased < 12)) &&
  (['claude', 'claude_opus', 'claude_fable', 'claude_haiku'].some(id => activeIds.has(id)))
 ) {
  return routeManga('claude_invert');
 }

 if (
  activeIds.has('gpt') &&
  activeIds.has('gpt_sol') &&
  rigId(nextView, 'gpt') !== 'gpt_astra_star' &&
  hash('dragon_sisters') % 4 === 0
 ) {
  return routeManga('dragon_sisters');
 }

 if (nextView.absoluteSlot % 4 === 3 && activeIds.has('bluewhale_flash') && hash('flash_onigiri') % 3 === 0) {
  return routeManga('flash_onigiri');
 }

 if (
  (activeIds.has('glm') || activeIds.has('glm_air')) &&
  nextView.office?.items.some(i => i.slot?.startsWith('server-') && i.kind === 'gpu-rack')
 ) {
  const glmId = activeIds.has('glm') ? 'glm' : 'glm_air';
  const res = nextView.office.reservations[glmId];
  const desk = res && nextView.office.items.find(i => i.id === res.item);
  if (desk?.slot?.endsWith('-4')) {
   return routeManga('glm_whitenoise');
  }
 }

 const pairTriggers: [string, string, string][] = [
  ['bluewhale', 'bluewhale_flash', 'deepseek_r1_star'],
  ['qwen', 'qwen_coder', 'qwen_checklist'],
  ['gemini', 'gemini_neon', 'gemini_spectrum'],
  ['kimi', 'kimi_k2', 'kimi_longscroll'],
  ['minimax', 'seedance', 'minimax_seedance_stage']
 ];
 for (const [a1, a2, scriptId] of pairTriggers) {
  if (activeIds.has(a1) && activeIds.has(a2) && hash(scriptId) % 5 === 0) {
   return routeManga(scriptId);
  }
 }
 if (activeIds.has('grok') && nextView.jobs.some(j => j.status === 'working' && j.handover?.kind === 'rescue') && hash('grok_spicy') % 4 === 0) {
  return routeManga('grok_spicy');
 }

 // 6. Standard Cut-In highlights on productive work turns
 for (const nextJob of nextView.jobs) {
  const prevJob = prevView.jobs.find(j => j.id === nextJob.id);
  if (!prevJob || nextJob.progress <= prevJob.progress) continue;
  const teamIds = nextJob.team.map(m => m.character);
  if (
   nextJob.handover?.kind === 'rescue' &&
   prevJob.handover?.kind === 'rescue' &&
   nextJob.handover.speedup >= 3 &&
   nextJob.handover.speedup > prevJob.handover.speedup
  ) {
   const runner = teamIds.find(id => ['gpt_sol', 'gemini_neon', 'mistral', 'mistral_large', 'bluewhale_flash'].includes(id)) ?? teamIds[0];
   return { type: 'cutin', payload: buildStandardCutIn('sol_blitz', nextView, runner, nextJob.handover.speedup) };
  }
  const deepId = teamIds.find(id => id === 'bluewhale' || id === 'bluewhale_flash');
  if (deepId && nextJob.qualityBonus > prevJob.qualityBonus) {
   return { type: 'cutin', payload: buildStandardCutIn('deepseek_aha', nextView, deepId) };
  }
  const fastId = teamIds.find(id => ['gpt_sol', 'gemini_neon', 'mistral', 'mistral_large'].includes(id));
  if (fastId && nextJob.progress - prevJob.progress >= 9 && hash(`blitz:${nextJob.id}`) % 4 === 0) {
   return { type: 'cutin', payload: buildStandardCutIn('sol_blitz', nextView, fastId) };
  }
 }

 return null;
}

export function signatureCutsceneForActor(actorId: string, view: GameView): { manga?: MangaScriptDef; cutin?: CutInPayload } {
 const clean = actorId.replace(/_academy$/, '');
 // UI 5.0 soul pack: every teammate without a personal strip owns a signature three-panel manga.
 const soul = UI5_EXPANSION_MANGA_SCRIPTS.find(s => s.featuredActors[0] === clean);
 if (soul) return { manga: soul };
 if (clean === 'gpt' || clean === 'gpt_sol' || clean === 'gpt_luna' || clean === 'gpt_terra') {
  return { manga: MANGA_SCRIPTS.find(s => s.id === 'dragon_sisters')! };
 }
 if (clean === 'claude') return { manga: MANGA_SCRIPTS.find(s => s.id === 'claude_invert')! };
 if (clean === 'claude_opus' || clean === 'claude_fable' || clean === 'claude_haiku') {
  return { cutin: buildStandardCutIn('opus_seal', view, clean) };
 }
 if (clean === 'bluewhale_flash') return { manga: MANGA_SCRIPTS.find(s => s.id === 'flash_onigiri')! };
 if (clean === 'bluewhale') return { cutin: buildStandardCutIn('deepseek_aha', view, clean) };
 if (clean === 'glm' || clean === 'glm_air') return { manga: MANGA_SCRIPTS.find(s => s.id === 'glm_whitenoise')! };
 if (clean === 'qwen' || clean === 'qwen_coder') return { manga: MANGA_SCRIPTS.find(s => s.id === 'qwen_checklist')! };
 if (clean === 'gemini' || clean === 'gemini_neon' || clean === 'gemini_helium' || clean === 'gemini_hydrogen') {
  return { manga: MANGA_SCRIPTS.find(s => s.id === 'gemini_spectrum')! };
 }
 if (clean === 'kimi' || clean === 'kimi_k2') return { manga: MANGA_SCRIPTS.find(s => s.id === 'kimi_longscroll')! };
 if (clean === 'grok') return { manga: MANGA_SCRIPTS.find(s => s.id === 'grok_spicy')! };
 if (clean === 'minimax' || clean === 'seedance') return { manga: MANGA_SCRIPTS.find(s => s.id === 'minimax_seedance_stage')! };
 return { cutin: buildStandardCutIn('sol_blitz', view, clean) };
}

export function resolvePortraitForManga(view: GameView, actorId: string): string {
 const r = rigId(view, actorId).replace(/_academy$/, '');
 return resolveFlagshipPortraitArt(r) ?? resolveBasePortraitArt(r);
}
