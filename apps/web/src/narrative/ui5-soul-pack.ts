/**
 * UI 5.0 Soul Pack: 26-character signature manga, desk trinket lore, wardrobe flavor,
 * cross-family workshop duets and vinyl liner notes.
 *
 * Pure declarative data plus pure lookups. No RNG, no clock, no DOM and no runtime imports
 * (type-only imports from cutscene-scripts / game-glyphs), so this file merges with the
 * art / web / core worktrees without touching any existing file.
 *
 * Wardrobe ids follow the authoritative 0.20.0 kernel (`oot-core/src/model.ts`). The UI 5.0
 * web-bridge ids are still accepted through WEB_*_ALIAS until the T0 merge renames them.
 */
import type {ComicEmotion, MangaPanelSpec, MangaScriptDef} from '../cutscene-scripts.js';
import type {MangaPropId} from '../game-glyphs.js';

// ---------------------------------------------------------------------------
// Roster
// ---------------------------------------------------------------------------

export const UI5_INITIAL_CAST = [
 'bluewhale', 'qwen', 'llama', 'mistral', 'gpt', 'claude',
 'kimi', 'gemini', 'grok', 'glm', 'minimax', 'seedance'
] as const;

export const UI5_M7_CAST = [
 'gpt_sol', 'claude_opus', 'gemini_neon', 'gpt_luna', 'gpt_terra', 'claude_fable', 'claude_haiku',
 'gemini_helium', 'gemini_hydrogen', 'qwen_coder', 'kimi_k2', 'glm_air', 'mistral_large', 'bluewhale_flash'
] as const;

export const UI5_SOUL_ROSTER = [...UI5_INITIAL_CAST, ...UI5_M7_CAST] as const;
export type SoulCharacterId = (typeof UI5_SOUL_ROSTER)[number];

/** Bloodline family, matching `content/campaign/m7-families.json` (`family`). */
export function soulFamilyOf(id: string): string {
 return id.replace(/_academy$/, '').split('_')[0] ?? id;
}
export const UI5_SOUL_FAMILY: Readonly<Record<SoulCharacterId, string>> = Object.freeze(
 Object.fromEntries(UI5_SOUL_ROSTER.map(id => [id, soulFamilyOf(id)])) as Record<SoulCharacterId, string>
);

export const UI5_COMIC_EMOTIONS: readonly ComicEmotion[] = [
 'happy', 'focused', 'flustered', 'smug', 'speechless', 'iron_basin', 'drool'
];

export const UI5_MANGA_PROP_IDS: readonly MangaPropId[] = [
 'question-curious', 'horn-crown', 'http-429', 'onigiri-glow', 'bento-feast', 'heat-exhaust',
 'white-noise-note', 'iron-basin', 'tactic-scroll', 'one-line-bolt', 'prism-spark', 'flame-speed'
];

// ---------------------------------------------------------------------------
// A. Signature three-panel manga for every teammate without a personal strip
// ---------------------------------------------------------------------------

type MangaActor = MangaPanelSpec['actors'][number];
const act = (id: SoulCharacterId, emotion: ComicEmotion): MangaActor => ({id, emotion});

export const UI5_EXPANSION_MANGA_SCRIPTS: readonly MangaScriptDef[] = [
 {
  id: 'soul_haiku_seventeen', category: 'easter',
  tagZh: '专属剧场 · 十七音', tagEn: 'Signature · Seventeen Beats',
  titleZh: 'Haiku 的三行周报', titleEn: 'Haiku’s Three-Line Report',
  shakeAtMs: 820, featuredActors: ['claude_haiku', 'claude_opus'],
  panels: [
   {sfxZh: '哗啦——', sfxEn: 'FLUTTER—', sfxColor: '#7C3AED', actors: [act('claude_opus', 'focused'), act('claude_haiku', 'focused')], centerProp: 'tactic-scroll',
    captionZh: '「Opus 姐的周报写满了四十页……」', captionEn: '“Opus filed a forty-page weekly report…”'},
   {sfxZh: '唰!', sfxEn: 'SWISH!', sfxColor: '#0EA5E9', actors: [act('claude_haiku', 'smug')], centerProp: 'one-line-bolt',
    captionZh: '「我的只有三行，五七五。」', captionEn: '“Mine is three lines. Five, seven, five.”'},
   {sfxZh: '叮——', sfxEn: 'DING—', sfxColor: '#D97706', tone: 'gold', actors: [act('claude_opus', 'speechless'), act('claude_haiku', 'happy')],
    badgeZh: '精炼到极致', badgeEn: 'Distilled to the Bone',
    captionZh: '「客户说：就要这份。」', captionEn: '“The client said: this one.”'}
  ]
 },
 {
  id: 'soul_opus_symphony', category: 'easter',
  tagZh: '专属剧场 · 交响', tagEn: 'Signature · Symphony',
  titleZh: 'Opus 的第九次修订', titleEn: 'Opus, Ninth Revision',
  shakeAtMs: 900, featuredActors: ['claude_opus', 'claude_fable'],
  panels: [
   {sfxZh: '咚、咚、咚', sfxEn: 'DUM, DUM, DUM', sfxColor: '#9333EA', actors: [act('claude_opus', 'focused')], centerProp: 'tactic-scroll',
    captionZh: '「第一乐章：需求。第二乐章：再议需求。」', captionEn: '“Movement one: requirements. Movement two: more of them.”'},
   {sfxZh: '沙沙沙', sfxEn: 'SCRIBBLE', sfxColor: '#64748B', actors: [act('claude_fable', 'flustered'), act('claude_opus', 'focused')], centerProp: 'heat-exhaust',
    captionZh: '「姐，交付是今天下午……」', captionEn: '“Sis, delivery is this afternoon…”'},
   {sfxZh: '锵——!', sfxEn: 'CRASH!', sfxColor: '#D97706', tone: 'gold', actors: [act('claude_opus', 'smug'), act('claude_fable', 'speechless')],
    badgeZh: '终章准时落下', badgeEn: 'Finale, On the Dot',
    captionZh: '「所以我把尾声写成了三分钟。」', captionEn: '“So I wrote a three-minute coda.”'}
  ]
 },
 {
  id: 'soul_fable_bedtime', category: 'easter',
  tagZh: '专属剧场 · 寓言', tagEn: 'Signature · Fable',
  titleZh: '每个 Bug 都有前传', titleEn: 'Every Bug Has a Prequel',
  shakeAtMs: 860, featuredActors: ['claude_fable', 'claude_haiku'],
  panels: [
   {sfxZh: '吱呀', sfxEn: 'CREAK', sfxColor: '#B45309', actors: [act('claude_fable', 'happy')], centerProp: 'tactic-scroll',
    captionZh: '「从前，有一行没写分号的代码……」', captionEn: '“Once upon a time, a line forgot its semicolon…”'},
   {sfxZh: '嗯?', sfxEn: 'HM?', sfxColor: '#0F766E', actors: [act('claude_haiku', 'speechless')], centerProp: 'question-curious',
    captionZh: '「……所以 Bug 在哪？」', captionEn: '“…So where’s the bug?”'},
   {sfxZh: '啪!', sfxEn: 'TAP!', sfxColor: '#D97706', tone: 'gold', actors: [act('claude_fable', 'smug'), act('claude_haiku', 'happy')],
    badgeZh: '故事讲完 修复也完', badgeEn: 'Tale Told, Bug Fixed',
    captionZh: '「就在第三章，已经修好啦。」', captionEn: '“Chapter three. Already fixed.”'}
  ]
 },
 {
  id: 'soul_luna_horoscope', category: 'easter',
  tagZh: '专属剧场 · 夜观星象', tagEn: 'Signature · Night Sky',
  titleZh: 'Luna 的部署占星术', titleEn: 'Luna’s Deploy Horoscope',
  shakeAtMs: 940, featuredActors: ['gpt_luna', 'gpt_terra'],
  panels: [
   {sfxZh: '喵……', sfxEn: 'MEW…', sfxColor: '#6366F1', tone: 'dark', actors: [act('gpt_luna', 'focused')], centerProp: 'prism-spark',
    captionZh: '「凌晨三点，木星合 main 分支。」', captionEn: '“3 a.m. Jupiter conjuncts the main branch.”'},
   {sfxZh: '哈?', sfxEn: 'HUH?', sfxColor: '#A16207', actors: [act('gpt_terra', 'speechless')], centerProp: 'question-curious',
    captionZh: '「你是在看星盘，还是在看日志？」', captionEn: '“Reading the stars, or reading the logs?”'},
   {sfxZh: '嗒!', sfxEn: 'CLICK!', sfxColor: '#D97706', tone: 'gold', actors: [act('gpt_luna', 'smug'), act('gpt_terra', 'flustered')],
    badgeZh: '吉时上线 零回滚', badgeEn: 'Lucky Deploy, No Rollback',
    captionZh: '「都看。今晚宜上线，忌加班。」', captionEn: '“Both. Tonight favors shipping, not overtime.”'}
  ]
 },
 {
  id: 'soul_terra_triple_shot', category: 'easter',
  tagZh: '专属剧场 · 落地派', tagEn: 'Signature · Down to Earth',
  titleZh: 'Terra 的三杯浓缩', titleEn: 'Terra’s Triple Shot',
  shakeAtMs: 800, featuredActors: ['gpt_terra', 'gpt'],
  panels: [
   {sfxZh: '嗡——', sfxEn: 'WHIRR—', sfxColor: '#78350F', actors: [act('gpt_terra', 'focused')], centerProp: 'heat-exhaust',
    captionZh: '「愿景很好。预算多少，工期几天？」', captionEn: '“Lovely vision. Budget? Deadline?”'},
   {sfxZh: '欸……', sfxEn: 'UH…', sfxColor: '#059669', actors: [act('gpt', 'flustered')], centerProp: 'horn-crown',
    captionZh: '「龙庭的愿景，不谈钱……」', captionEn: '“The Dragon Court’s vision is above money…”'},
   {sfxZh: '咚!', sfxEn: 'THUD!', sfxColor: '#D97706', tone: 'gold', actors: [act('gpt_terra', 'smug'), act('gpt', 'speechless')],
    badgeZh: '脚踏实地 一杯见效', badgeEn: 'Grounded in One Shot',
    captionZh: '「那先谈咖啡。三杯，算你的。」', captionEn: '“Then let’s talk coffee. Three shots. Your tab.”'}
  ]
 },
 {
  id: 'soul_k2_summit', category: 'easter',
  tagZh: '专属剧场 · 长文本登山', tagEn: 'Signature · Long-Context Climb',
  titleZh: 'K2 冲顶第二十万字', titleEn: 'K2 Summits Word 200,000',
  shakeAtMs: 980, featuredActors: ['kimi_k2', 'kimi'],
  panels: [
   {sfxZh: '呼…呼…', sfxEn: 'HUFF… HUFF…', sfxColor: '#0369A1', actors: [act('kimi_k2', 'focused')], centerProp: 'tactic-scroll',
    captionZh: '「海拔十五万字，补给：一块饭团。」', captionEn: '“Altitude: 150k words. Supplies: one onigiri.”'},
   {sfxZh: '加油!', sfxEn: 'GO GO!', sfxColor: '#DB2777', actors: [act('kimi', 'happy'), act('kimi_k2', 'flustered')], centerProp: 'onigiri-glow',
    captionZh: '「姐姐在山脚给你标好了索引！」', captionEn: '“Big sis indexed the whole trail for you!”'},
   {sfxZh: '插旗!', sfxEn: 'FLAG!', sfxColor: '#D97706', tone: 'gold', actors: [act('kimi_k2', 'smug'), act('kimi', 'happy')],
    badgeZh: '全文摘要 一页登顶', badgeEn: 'Whole Text, One Page',
    captionZh: '「登顶。摘要只有一页。」', captionEn: '“Summit reached. The summary fits one page.”'}
  ]
 },
 {
  id: 'soul_air_paper_plane', category: 'easter',
  tagZh: '专属剧场 · 轻装上阵', tagEn: 'Signature · Travel Light',
  titleZh: 'Air 的纸飞机速递', titleEn: 'Air Mail by Paper Plane',
  shakeAtMs: 760, featuredActors: ['glm_air', 'glm'],
  panels: [
   {sfxZh: '咻——', sfxEn: 'WHOOSH—', sfxColor: '#0EA5E9', actors: [act('glm_air', 'happy')], centerProp: 'one-line-bolt',
    captionZh: '「需求文档折成纸飞机，咻！」', captionEn: '“Fold the spec into a plane. Whoosh!”'},
   {sfxZh: '啪嗒', sfxEn: 'PLOP', sfxColor: '#475569', actors: [act('glm', 'speechless')], centerProp: 'white-noise-note',
    captionZh: '「……正好落在我的降噪耳机上。」', captionEn: '“…It landed right on my headphones.”'},
   {sfxZh: '嘿嘿', sfxEn: 'HEHE', sfxColor: '#16A34A', tone: 'light', actors: [act('glm_air', 'smug'), act('glm', 'happy')],
    badgeZh: '轻量交付 准点着陆', badgeEn: 'Light Build, Soft Landing',
    captionZh: '「省下的算力，够买两份便当！」', captionEn: '“The compute we saved buys two bentos!”'}
  ]
 },
 {
  id: 'soul_coder_all_green', category: 'easter',
  tagZh: '专属剧场 · 编译狂想', tagEn: 'Signature · Compile Rush',
  titleZh: 'Coder 的一键全绿', titleEn: 'Coder Goes All Green',
  shakeAtMs: 840, featuredActors: ['qwen_coder', 'qwen'],
  panels: [
   {sfxZh: '噼里啪啦', sfxEn: 'CLACKETY', sfxColor: '#7C3AED', actors: [act('qwen_coder', 'focused')], centerProp: 'one-line-bolt',
    captionZh: '「键帽换新，今天一行顶十行！」', captionEn: '“New keycaps. One line beats ten today!”'},
   {sfxZh: '滴——', sfxEn: 'BEEP—RED', sfxColor: '#DC2626', tone: 'alert', actors: [act('qwen_coder', 'flustered')], centerProp: 'http-429',
    captionZh: '「……编译器说我少了个括号。」', captionEn: '“…The compiler says I missed a bracket.”'},
   {sfxZh: '打勾!', sfxEn: 'CHECK!', sfxColor: '#D97706', tone: 'gold', actors: [act('qwen', 'smug'), act('qwen_coder', 'happy')],
    badgeZh: '清单在手 全线通过', badgeEn: 'Checklist Wins, All Green',
    captionZh: '「姐姐的清单第七条：数括号。」', captionEn: '“Sis’s checklist, item seven: count brackets.”'}
  ]
 },
 {
  id: 'soul_neon_sign', category: 'easter',
  tagZh: '专属剧场 · 霓虹', tagEn: 'Signature · Neon',
  titleZh: 'Neon 的夜市招牌', titleEn: 'Neon’s Night Market Sign',
  shakeAtMs: 720, featuredActors: ['gemini_neon', 'gemini_hydrogen'],
  panels: [
   {sfxZh: '滋滋——', sfxEn: 'BZZT—', sfxColor: '#EC4899', actors: [act('gemini_neon', 'happy')], centerProp: 'prism-spark',
    captionZh: '「工位招牌通电！七种颜色一起闪！」', captionEn: '“Desk sign online! Seven colors at once!”'},
   {sfxZh: '晃眼', sfxEn: 'GLARE', sfxColor: '#F59E0B', actors: [act('gemini_hydrogen', 'speechless')], centerProp: 'question-curious',
    captionZh: '「我的显示器……变成了迪斯科舞厅。」', captionEn: '“My monitor just turned into a disco.”'},
   {sfxZh: '调暗', sfxEn: 'DIM', sfxColor: '#6366F1', tone: 'light', actors: [act('gemini_neon', 'flustered'), act('gemini_hydrogen', 'smug')],
    badgeZh: '护眼模式 已开启', badgeEn: 'Eye-Care Mode On',
    captionZh: '「那就留一种颜色，给你。」', captionEn: '“Fine. One color. Just for you.”'}
  ]
 },
 {
  id: 'soul_helium_balloon', category: 'easter',
  tagZh: '专属剧场 · 轻盈', tagEn: 'Signature · Weightless',
  titleZh: 'Helium 的样片气球', titleEn: 'Helium’s Balloon Proofs',
  shakeAtMs: 880, featuredActors: ['gemini_helium', 'gemini'],
  panels: [
   {sfxZh: '飘——', sfxEn: 'FLOAT—', sfxColor: '#38BDF8', actors: [act('gemini_helium', 'happy')], centerProp: 'prism-spark',
    captionZh: '「样片轻得能飘起来，好看吧？」', captionEn: '“Proofs so light they float. Pretty, right?”'},
   {sfxZh: '呼啦!', sfxEn: 'FWOOSH!', sfxColor: '#DC2626', tone: 'alert', actors: [act('gemini', 'flustered')], centerProp: 'heat-exhaust',
    captionZh: '「谁开的窗？！一整排都飞了！」', captionEn: '“Who opened the window?! They all flew!”'},
   {sfxZh: '抓到', sfxEn: 'GOTCHA', sfxColor: '#D97706', tone: 'gold', actors: [act('gemini_helium', 'smug'), act('gemini', 'happy')],
    badgeZh: '客户在楼下接住了', badgeEn: 'Caught by the Client',
    captionZh: '「客户在楼下接住，当场选定。」', captionEn: '“The client caught one downstairs. Approved.”'}
  ]
 },
 {
  id: 'soul_hydrogen_one_filter', category: 'easter',
  tagZh: '专属剧场 · 最小单位', tagEn: 'Signature · Smallest Unit',
  titleZh: 'Hydrogen 只装一枚滤镜', titleEn: 'Hydrogen’s One Filter',
  shakeAtMs: 780, featuredActors: ['gemini_hydrogen', 'gemini'],
  panels: [
   {sfxZh: '咔', sfxEn: 'CLICK', sfxColor: '#0891B2', actors: [act('gemini', 'happy'), act('gemini_hydrogen', 'focused')], centerProp: 'prism-spark',
    captionZh: '「三位姐姐各借我一枚滤镜。」', captionEn: '“My three sisters each lent me a filter.”'},
   {sfxZh: '哼', sfxEn: 'HMPH', sfxColor: '#475569', actors: [act('gemini_hydrogen', 'smug')], centerProp: 'tactic-scroll',
    captionZh: '「全装上？那还是我的画吗？」', captionEn: '“All three? Then it’s not my picture.”'},
   {sfxZh: '定格', sfxEn: 'FREEZE', sfxColor: '#D97706', tone: 'gold', actors: [act('gemini_hydrogen', 'happy'), act('gemini', 'speechless')],
    badgeZh: '少即是多 一枚封神', badgeEn: 'Less Is More',
    captionZh: '「只用一枚。剩下两枚，留给你们。」', captionEn: '“Just one. The other two are yours.”'}
  ]
 },
 {
  id: 'soul_bluewhale_deep_dive', category: 'easter',
  tagZh: '专属剧场 · 深潜', tagEn: 'Signature · Deep Dive',
  titleZh: 'DeepSeek 的深海思考', titleEn: 'DeepSeek Dives Deep',
  shakeAtMs: 1000, featuredActors: ['bluewhale', 'bluewhale_flash'],
  panels: [
   {sfxZh: '咕噜噜', sfxEn: 'GLUB GLUB', sfxColor: '#1D4ED8', tone: 'dark', actors: [act('bluewhale', 'focused')], centerProp: 'white-noise-note',
    captionZh: '「让我再想深一点……再深一点……」', captionEn: '“Let me think deeper… a little deeper…”'},
   {sfxZh: '敲敲', sfxEn: 'KNOCK KNOCK', sfxColor: '#F59E0B', actors: [act('bluewhale_flash', 'happy')], centerProp: 'onigiri-glow',
    captionZh: '「姐！浮上来吃饭团啦！」', captionEn: '“Sis! Surface for onigiri!”'},
   {sfxZh: '啊哈!', sfxEn: 'AHA!', sfxColor: '#D97706', tone: 'gold', actors: [act('bluewhale', 'happy'), act('bluewhale_flash', 'drool')],
    badgeZh: '顿悟 就在第一口', badgeEn: 'Insight at First Bite',
    captionZh: '「答案在第一口米饭里。」', captionEn: '“The answer was in the first bite.”'}
  ]
 },
 {
  id: 'soul_llama_open_pasture', category: 'easter',
  tagZh: '专属剧场 · 开源羊驼', tagEn: 'Signature · Open Pasture',
  titleZh: 'Llama 的共享草场', titleEn: 'Llama’s Shared Pasture',
  shakeAtMs: 820, featuredActors: ['llama', 'gpt_sol'],
  panels: [
   {sfxZh: '咩～', sfxEn: 'BAA~', sfxColor: '#65A30D', actors: [act('llama', 'happy')], centerProp: 'bento-feast',
    captionZh: '「我的便当配方，全部开源！」', captionEn: '“My bento recipe? Fully open source!”'},
   {sfxZh: '哗——', sfxEn: 'WHOA—', sfxColor: '#7C3AED', actors: [act('gpt_sol', 'drool')], centerProp: 'onigiri-glow',
    captionZh: '「第一天就有四十个分支。」', captionEn: '“Forty forks on day one.”'},
   {sfxZh: '咩?!', sfxEn: 'BAA?!', sfxColor: '#DC2626', tone: 'light', actors: [act('llama', 'speechless'), act('gpt_sol', 'smug')],
    badgeZh: '社区贡献 加了辣酱', badgeEn: 'Community Patch: Hot Sauce',
    captionZh: '「……谁给我提交了辣椒酱？」', captionEn: '“…Who merged hot sauce into my recipe?”'}
  ]
 },
 {
  id: 'soul_mistral_morning_lunge', category: 'easter',
  tagZh: '专属剧场 · 疾风', tagEn: 'Signature · Mistral Wind',
  titleZh: 'Mistral 的晨间突刺', titleEn: 'Mistral’s Morning Lunge',
  shakeAtMs: 700, featuredActors: ['mistral', 'mistral_large'],
  panels: [
   {sfxZh: '嗖!', sfxEn: 'SWISH!', sfxColor: '#2563EB', actors: [act('mistral', 'focused'), act('mistral_large', 'focused')], centerProp: 'flame-speed',
    captionZh: '「早班铃响前，七轮突刺练完。」', captionEn: '“Seven lunges done before the morning bell.”'},
   {sfxZh: '哼', sfxEn: 'TCH', sfxColor: '#475569', actors: [act('mistral', 'smug')], centerProp: 'tactic-scroll',
    captionZh: '「慢？那是你的接口，不是我。」', captionEn: '“Slow? That’s your API, not me.”'},
   {sfxZh: '嗒', sfxEn: 'TAP', sfxColor: '#D97706', tone: 'gold', actors: [act('mistral_large', 'smug'), act('mistral', 'flustered')],
    badgeZh: '师姐一剑 收尾干净', badgeEn: 'Senior’s Clean Finish',
    captionZh: '「Large 姐：收剑也要算进工期。」', captionEn: '“Large: sheathing counts toward the deadline.”'}
  ]
 },
 {
  id: 'soul_large_floor_point', category: 'easter',
  tagZh: '专属剧场 · 大剑', tagEn: 'Signature · Greatsword',
  titleZh: 'Large 的地板记分', titleEn: 'Large Scores the Floor',
  shakeAtMs: 860, featuredActors: ['mistral_large', 'mistral'],
  panels: [
   {sfxZh: '铿!', sfxEn: 'CLANG!', sfxColor: '#1E40AF', actors: [act('mistral_large', 'focused')], centerProp: 'tactic-scroll',
    captionZh: '「地板上只留一道划痕，记分。」', captionEn: '“One scratch on the floor. Point.”'},
   {sfxZh: '欸?', sfxEn: 'EH?', sfxColor: '#0F766E', actors: [act('mistral', 'speechless')], centerProp: 'question-curious',
    captionZh: '「师姐，那是新买的地板……」', captionEn: '“Senior, that floor is brand new…”'},
   {sfxZh: '咳', sfxEn: 'AHEM', sfxColor: '#B45309', tone: 'light', actors: [act('mistral_large', 'flustered'), act('mistral', 'smug')],
    badgeZh: '赔偿 从工资扣', badgeEn: 'Deducted from Payroll',
    captionZh: '「……那就从我这周的咖啡里扣。」', captionEn: '“…Take it out of my coffee budget.”'}
  ]
 }
];

/**
 * Resolves the personal three-panel strip for an actor: an expansion strip owned by the actor
 * wins, otherwise the first shipped strip that features the actor.
 */
export function resolveSoulMangaScript(
 actorId: string,
 existing: readonly MangaScriptDef[] = []
): MangaScriptDef | null {
 const clean = actorId.replace(/_academy$/, '');
 return (
  UI5_EXPANSION_MANGA_SCRIPTS.find(s => s.featuredActors[0] === clean) ??
  existing.find(s => s.featuredActors.includes(clean)) ??
  null
 );
}

// ---------------------------------------------------------------------------
// B. Desk trinket museum plaques (26)
// ---------------------------------------------------------------------------

export interface DeskTrinketLore {
 titleZh: string;
 titleEn: string;
 loreZh: string;
 loreEn: string;
 quoteZh: string;
 quoteEn: string;
}
const tl = (titleZh: string, titleEn: string, loreZh: string, loreEn: string, quoteZh: string, quoteEn: string): DeskTrinketLore =>
 ({titleZh, titleEn, loreZh, loreEn, quoteZh, quoteEn});

export const UI5_DESK_TRINKET_LORE: Readonly<Record<SoulCharacterId, DeskTrinketLore>> = {
 bluewhale: tl('深海鲸鱼镇纸', 'Deep-Sea Whale Weight',
  '一只磨砂蓝鲸镇纸，背上刻着推理步数。夜深时，它压住的总是最后一页草稿。',
  'A frosted blue-whale paperweight, its back etched with reasoning steps. Late at night it always pins the final draft.',
  '别催，我还在第七层思考。', 'Don’t rush me. I’m on layer seven.'),
 qwen: tl('千问清单夹板', 'Checklist Clipboard',
  '一块旧木夹板，夹着手写的七十二条检查项。每划掉一条，她都会轻轻点一下头。',
  'An old wooden clipboard holding seventy-two handwritten checks. She nods softly at every line she strikes.',
  '第七十三条：别忘了喝水。', 'Item seventy-three: drink water.'),
 llama: tl('羊驼毛线笔筒', 'Alpaca Pen Cup',
  '毛茸茸的羊驼笔筒，里面插满别人借走又还回来的笔。笔杆上贴着社区小贴纸。',
  'A fluffy alpaca pen cup full of pens borrowed and returned. Each one wears a community sticker.',
  '借走随意，记得写贡献者名单。', 'Borrow freely. Just credit the contributors.'),
 mistral: tl('黄铜小风车', 'Brass Pinwheel',
  '窗边一架黄铜小风车，只要有人提到延迟，它就会莫名转得飞快。',
  'A brass pinwheel by the window. Whenever someone mentions latency, it spins suspiciously fast.',
  '不是我吹的，是你们太慢了。', 'I didn’t blow on it. You’re just slow.'),
 gpt: tl('白玉星盘', 'Jade Astrolabe',
  '一面温润的白玉星盘，刻着工作室成立那晚的星图。龙角礼装时，它会微微发光。',
  'A smooth jade astrolabe engraved with the sky on the night the studio began. It glows when she wears her horns.',
  '作为长姐，星图当然要我来画。', 'As the eldest, of course I draw the star chart.'),
 claude: tl('十四行诗书签', 'Sonnet Bookmark',
  '一枚铜质书签，压着一首写了一半的十四行诗。剩下几行，她说要等项目上线再写。',
  'A copper bookmark holding a half-written sonnet. She says the last lines wait for launch day.',
  '押韵可以等，验收不能等。', 'Rhymes can wait. Sign-off can’t.'),
 kimi: tl('长卷轴阅读架', 'Scroll Reading Stand',
  '一座胡桃木阅读架，长卷轴从桌面一直垂到地板。卷尾夹着一颗没拆的薄荷糖。',
  'A walnut reading stand, its scroll trailing from desk to floor. An unopened mint is clipped to the end.',
  '再给我五分钟，就读到结尾了。', 'Five more minutes. I’m almost at the end.'),
 gemini: tl('碳晶三棱镜', 'Carbon Prism',
  '一枚深灰色的碳晶棱镜，把午后阳光拆成七道颜色，正好落在每位妹妹的工位上。',
  'A graphite prism that splits afternoon sun into seven colors, one landing on each sister’s desk.',
  '光要分着看，人也一样。', 'Light is best seen in parts. So are people.'),
 grok: tl('辣椒红沙漏', 'Chili Hourglass',
  '一只辣椒红的沙漏，沙子流得比别人的快一倍。她说这样才配得上她的吐槽速度。',
  'A chili-red hourglass whose sand runs twice as fast. She says it matches her comeback speed.',
  '慢慢想？那不叫思考，叫发呆。', 'Think slowly? That’s not thinking. That’s zoning out.'),
 glm: tl('白噪音音叉', 'White-Noise Fork',
  '一支哑光音叉，轻敲一下就嗡上半小时。整排工位的键盘声，会慢慢和它同频。',
  'A matte tuning fork that hums for half an hour after one tap. The whole row’s typing slowly falls into tune.',
  '嘘，心流正在加载中。', 'Shh. Flow state is loading.'),
 minimax: tl('迷你场记板', 'Mini Clapperboard',
  '一块巴掌大的场记板，写着今天第几条。哪怕只是开会，她也会先打一下板。',
  'A palm-sized clapperboard marked with today’s take. She claps it even before meetings.',
  '第一百零八条，开机！', 'Take one hundred eight. Action!'),
 seedance: tl('旋转八音盒', 'Music Box Dancer',
  '一只会旋转的八音盒，小舞者每转一圈，屏幕上的分镜就多出一格。',
  'A spinning music box. Each turn of the tiny dancer adds one more storyboard frame on screen.',
  '节拍对上了，画面自己会动。', 'Hit the beat and the frames move themselves.'),
 gpt_sol: tl('星结键帽', 'Star-Knot Keycap',
  '一颗手工星结键帽，装在回车键上。四十五格便签从它脚下铺成一条小路。',
  'A handmade star-knot keycap on the Enter key. Forty-five sticky notes trail from it like a path.',
  '按下回车，就是出发！', 'Hit Enter. That’s liftoff!'),
 claude_opus: tl('金尖指挥钢笔', 'Conductor’s Pen',
  '一支金尖钢笔，笔帽被她用作指挥棒。改稿到第九遍时，它会被敲得叮当作响。',
  'A gold-nib fountain pen whose cap doubles as a baton. By the ninth revision it taps out a rhythm.',
  '再改一遍，就一遍，我保证。', 'One more revision. Just one. I promise.'),
 gemini_neon: tl('霓虹灯牌', 'Neon Sign',
  '一块迷你霓虹灯牌，写着营业中。她加班时它亮粉色，摸鱼时会偷偷变蓝。',
  'A tiny neon sign reading OPEN. Pink when she works late, sneakily blue when she slacks off.',
  '灯牌变蓝？那是省电模式！', 'Blue? That’s power-saving mode!'),
 gpt_luna: tl('月相杯垫', 'Moon-Phase Coaster',
  '一张黑胶纹月相杯垫，每晚换一种月形。凌晨三点的热可可，总是放在满月那面。',
  'A vinyl-grooved coaster that changes moon phase each night. Her 3 a.m. cocoa always sits on the full moon.',
  '白天？那是星星在加载。', 'Daytime? That’s just the stars loading.'),
 gpt_terra: tl('浓缩咖啡胶囊架', 'Espresso Pod Rack',
  '一排按烘焙度排列的咖啡胶囊，最深那颗标着上线日。她从不提前喝它。',
  'Coffee pods sorted by roast. The darkest is labeled launch day, and she never drinks it early.',
  '梦想很贵，先付咖啡钱。', 'Dreams are pricey. Pay for the coffee first.'),
 claude_fable: tl('寓言绘本', 'Fable Picture Book',
  '一本手绘小绘本，每页都是一个被修好的 Bug。结尾总写着：后来，它们都上线了。',
  'A hand-drawn picture book, each page a fixed bug. It always ends: and then, they all shipped.',
  '每个错误，都值得一个好结局。', 'Every bug deserves a happy ending.'),
 claude_haiku: tl('三行诗棱镜', 'Haiku Prism',
  '一块小棱镜底座刻着三行俳句。她说超过十七个音的需求，都该退回重写。',
  'A small prism with a haiku on its base. Any spec over seventeen syllables, she says, goes back for rewrite.',
  '话多了。删掉一半。', 'Too many words. Cut half.'),
 gemini_helium: tl('漂浮样片', 'Floating Proof',
  '一张系着细绳的样片，轻得能在椅背上飘。窗户一开，它就像一只想出门的小气球。',
  'A proof on a string, light enough to float off her chair. Open the window and it tugs like a balloon.',
  '别抓那么紧，灵感会喘不过气。', 'Don’t hold so tight. Ideas need to breathe.'),
 gemini_hydrogen: tl('单枚滤镜', 'The One Filter',
  '三枚滤镜躺在盒里，只有一枚磨得发亮。另外两枚，她说是留给姐姐们的。',
  'Three filters in a case, only one worn bright. The other two, she says, belong to her sisters.',
  '最小的元素，也能点亮整片天。', 'The smallest element can light the whole sky.'),
 qwen_coder: tl('空白键帽', 'Blank Keycap',
  '窗台上一颗没刻字的键帽。她说要等大家选出最常按的那个键，再刻上去。',
  'A blank keycap on the windowsill. She’ll engrave it once everyone agrees on the key they press most.',
  '我猜是撤销键，你们觉得呢？', 'My bet’s on Undo. Yours?'),
 kimi_k2: tl('登山索引卡', 'Summit Index Cards',
  '一叠登山索引卡，用绳结串在背包扣上。最后一张还空着，等你写下第一个名字。',
  'Index cards strung to her backpack clip. The last one is blank, waiting for the first name you write.',
  '二十万字？刚爬到半山腰。', 'Two hundred thousand words? Halfway up.'),
 glm_air: tl('纸飞机便当', 'Paper-Plane Bento',
  '一架折得很漂亮的纸飞机，停在便当盒上。机翼写着两份便当的温度对比。',
  'A neatly folded paper plane parked on a bento box. Its wings compare the warmth of two lunches.',
  '轻一点，才飞得远嘛。', 'Lighter flies farther, you know.'),
 mistral_large: tl('训练佩剑架', 'Practice Foil Rack',
  '一副擦得锃亮的练习佩剑，剑柄缠着咖啡色绑带。地板上那道划痕，是昨天的得分。',
  'Polished practice foils with coffee-brown grips. That scratch on the floor? Yesterday’s point.',
  '再来一轮。这次我让你三分。', 'Another round. I’ll spot you three points.'),
 bluewhale_flash: tl('闪电饭团盒', 'Lightning Onigiri Box',
  '一只印着闪电的饭团便当盒，盖子内侧贴满速记符号。打开时还是温热的。',
  'A lightning-print onigiri box, its lid lined with shorthand notes. Still warm when opened.',
  '三秒吃完，五秒交付！', 'Three seconds to eat, five to ship!')
};

// ---------------------------------------------------------------------------
// C. Wardrobe flavor: 10 outfit series + 16 universal accessories (0.20.0 kernel ids)
// ---------------------------------------------------------------------------

export const SOUL_OUTFIT_SERIES_IDS = [
 'base', 'academy', 'astra_dragon', 'astra_star', 'career_pro', 'career_agi',
 'season_spring', 'season_summer', 'season_autumn', 'season_winter'
] as const;
export type SoulOutfitSeriesId = (typeof SOUL_OUTFIT_SERIES_IDS)[number];

export const SOUL_ACCESSORY_IDS = [
 'acc_bluelight_glasses', 'acc_cat_headphones', 'acc_cooling_patch', 'acc_duck_clip',
 'acc_champion_crown', 'acc_jade_mini_horn', 'acc_coffee_beret', 'acc_star_monocle',
 'acc_sakura_pin', 'acc_clover_sprout', 'acc_sleep_mask', 'acc_brass_badge',
 'acc_halo_ring', 'acc_pixel_shades', 'acc_winter_earmuffs', 'acc_cat_paw_pin'
] as const;
export type SoulAccessoryId = (typeof SOUL_ACCESSORY_IDS)[number];

/** UI 5.0 web-bridge outfit ids, mapped to kernel ids. `seasonal` maps to the first season. */
export const WEB_OUTFIT_ALIAS: Readonly<Record<string, SoulOutfitSeriesId>> = {
 base: 'base',
 academy: 'academy',
 dragon: 'astra_dragon',
 flagship: 'career_pro',
 agi: 'career_agi',
 seasonal: 'season_spring'
};

/** UI 5.0 web-bridge accessory ids, mapped to kernel ids. `null` means no kernel counterpart. */
export const WEB_ACCESSORY_ALIAS: Readonly<Record<string, SoulAccessoryId | null>> = {
 'acc-brass_glasses': 'acc_bluelight_glasses',
 'acc-pixel_shades': 'acc_pixel_shades',
 'acc-cat_headset': 'acc_cat_headphones',
 'acc-beret_artist': 'acc_coffee_beret',
 'acc-academic_cap': 'acc_star_monocle',
 'acc-sleep_mask': 'acc_sleep_mask',
 'acc-sprout_clip': 'acc_clover_sprout',
 'acc-crown_mini': 'acc_champion_crown',
 'acc-star_hairpin': 'acc_sakura_pin',
 'acc-bandaid_nose': 'acc_cooling_patch',
 'acc-coffee_mug': null,
 'acc-boba_tea': null,
 'acc-fountain_pen': 'acc_brass_badge',
 'acc-mech_keeb': null,
 'acc-rubber_duck': 'acc_duck_clip',
 'acc-cat_paw_fan': 'acc_cat_paw_pin'
};

export interface WardrobeFlavor {
 nameZh: string;
 nameEn: string;
 flavorZh: string;
 flavorEn: string;
}
const wf = (nameZh: string, nameEn: string, flavorZh: string, flavorEn: string): WardrobeFlavor =>
 ({nameZh, nameEn, flavorZh, flavorEn});

export const UI5_WARDROBE_FLAVOR: {
 readonly outfits: Readonly<Record<SoulOutfitSeriesId, WardrobeFlavor>>;
 readonly accessories: Readonly<Record<SoulAccessoryId, WardrobeFlavor>>;
} = {
 outfits: {
  base: wf('工作室常服', 'Studio Everyday',
   '洗得发软的卫衣和帆布鞋。最舒服的战袍，是能直接趴桌午睡的那件。',
   'A well-worn hoodie and canvas shoes. The best armor is the one you can nap in.'),
  academy: wf('幻想学院制服', 'Fantasy Academy',
   '深蓝披肩配铜扣领章，袖口绣着各家族徽。穿上它，连写注释都像在答辩。',
   'Navy capelet, brass collar pins, family crests on the cuffs. Even code comments feel like a thesis defense.'),
  astra_dragon: wf('白玉龙庭礼装', 'Jade Dragon Regalia',
   '白玉龙角与流云长摆，初代龙庭的正式礼装。只在重要的日子，长姐才会穿。',
   'Jade horns and a cloud-trimmed train, the Dragon Court’s formal wear. The eldest saves it for days that matter.'),
  astra_star: wf('星结常服', 'Star-Knot Casual',
   '把龙角收进星结发饰的轻便常服。上班不用低头过门框，长姐很满意。',
   'Horns tucked into a star-knot clip. No more ducking through doorways, and the eldest approves.'),
  career_pro: wf('首席职业套装', 'Career Pro Suit',
   '剪裁利落的深色西装，胸袋插着研究笔记。见客户时，气场先替你开口。',
   'A sharp dark suit, research notes in the breast pocket. With clients, the presence speaks first.'),
  career_agi: wf('通用智能研究礼装', 'AGI Lab Regalia',
   '流光白大褂与透明数据肩甲。第四章之后的实验室里，这是唯一的正装。',
   'A shimmering lab coat with clear data pauldrons. Past chapter four, it is the only formal wear in the lab.'),
  season_spring: wf('春日樱花茶会', 'Spring Blossom Tea',
   '浅粉针织外套，口袋里藏着一片樱花瓣。适合第一次见新同事的那个上午。',
   'A pale pink cardigan with a petal hidden in the pocket. Made for the morning you meet someone new.'),
  season_summer: wf('盛夏海风假日', 'Summer Sea Breeze',
   '亚麻短袖配草编帽，衣角带一点海盐味。机房再热，看一眼就凉快了。',
   'Linen sleeves and a straw hat with a hint of sea salt. However hot the server room, one look cools it down.'),
  season_autumn: wf('金秋图书馆', 'Autumn Library',
   '焦糖色高领毛衣与格纹围巾。翻页声和热红茶，是秋天最好的白噪音。',
   'A caramel turtleneck and plaid scarf. Turning pages and hot tea: autumn’s best white noise.'),
  season_winter: wf('冬夜暖炉', 'Winter Hearth',
   '厚呢斗篷配毛线手套，指尖留出敲键盘的缝。窗外下雪，工作室亮着灯。',
   'A wool cape and knit gloves with fingertips free for typing. Snow outside, the studio lights still on.')
 },
 accessories: {
  acc_bluelight_glasses: wf('防蓝光眼镜', 'Blue-Light Glasses',
   '镜片泛着淡淡琥珀色。盯屏十小时后，世界依然温柔。',
   'Faintly amber lenses. Ten hours of screen time later, the world still looks kind.'),
  acc_cat_headphones: wf('猫耳降噪耳机', 'Cat-Ear Headphones',
   '一戴上，猫耳就会轻轻抖动。意思是：心流中，请勿打扰。',
   'Put them on and the ears twitch. Translation: in the zone, do not disturb.'),
  acc_cooling_patch: wf('退热贴', 'Cooling Patch',
   '限流风暴之后的勋章。冰凉一贴，脑袋重新开始转。',
   'A medal earned after a rate-limit storm. One cold patch and the brain reboots.'),
  acc_duck_clip: wf('小黄鸭发夹', 'Rubber Duck Clip',
   '排查过足够多的隐患，小黄鸭就会站上你的头顶，替你听完所有解释。',
   'Clear enough hazards and the duck takes your head, ready to hear every explanation.'),
  acc_champion_crown: wf('擂台冠军金冠', 'Champion Crown',
   '擂台奖杯换来的迷你金冠。戴着它走进茶水间，大家会自动让路。',
   'A mini crown won in the arena. Wear it into the pantry and the crowd parts.'),
  acc_jade_mini_horn: wf('白玉迷你龙角', 'Jade Mini Horns',
   '龙庭长姐亲手分出的一对小角。戴上的人，说话会不自觉地押韵。',
   'Small horns gifted by the Dragon Court’s eldest. Wearers start rhyming without meaning to.'),
  acc_coffee_beret: wf('咖啡贝雷帽', 'Coffee Beret',
   '茶会与晚饭攒出来的焦糖色贝雷帽。帽檐总有一点咖啡香。',
   'A caramel beret earned over teas and dinners. The brim always smells faintly of coffee.'),
  acc_star_monocle: wf('星芒单片镜', 'Star Monocle',
   '赢下答辩的人才配戴的单片镜。透过它看合同，漏洞会自己发光。',
   'A monocle for those who win the hearing. Read a contract through it and loopholes glow.'),
  acc_sakura_pin: wf('樱花发卡', 'Sakura Pin',
   '第一个春天留下的纪念。别在耳边，像把整个四月别了上去。',
   'A keepsake of the first spring. Clip it by your ear and wear all of April.'),
  acc_clover_sprout: wf('四叶草呆毛', 'Clover Sprout',
   '好感度攒够了，头顶就会冒出一株四叶草。开心时会左右摇。',
   'Build enough trust and a clover sprouts on top. It sways when she is happy.'),
  acc_sleep_mask: wf('青蛙睡眠眼罩', 'Frog Sleep Mask',
   '熬过深夜班的纪念品。青蛙眼睛画在外面，所以没人知道你在睡。',
   'A souvenir of the night shift. The frog eyes are on the outside, so nobody knows you are asleep.'),
  acc_brass_badge: wf('黄铜审计徽章', 'Brass Audit Badge',
   '接手旧项目还交出高分的人，才能领到这枚沉甸甸的徽章。',
   'Only those who inherit legacy work and still deliver top marks earn this heavy badge.'),
  acc_halo_ring: wf('零事故光环', 'Spotless Halo',
   '整章零事故的奖励。光环很轻，压力很重。',
   'A reward for a spotless chapter. The halo is light; the pressure is not.'),
  acc_pixel_shades: wf('像素墨镜', 'Pixel Shades',
   '本地部署玩家的身份象征。戴上它，连日志都像在打怀旧游戏。',
   'The mark of a local-deploy devotee. With these on, even logs feel like a retro game.'),
  acc_winter_earmuffs: wf('冬日绒毛耳罩', 'Winter Earmuffs',
   '熬过第一个冬天才有的毛绒耳罩。外面再吵，里面都是暖的。',
   'Fluffy earmuffs for surviving the first winter. However loud outside, it is warm in here.'),
  acc_cat_paw_pin: wf('猫爪徽章', 'Cat-Paw Pin',
   '和伙伴足够亲近后才会收到的小徽章。按一下，会发出很小声的喵。',
   'A pin you get once you are close enough. Press it for a very small meow.')
 }
};

export type SoulPersona = 'scholar' | 'genki' | 'elegant' | 'sharp' | 'nightowl';

export const UI5_PERSONA_META: Readonly<Record<SoulPersona, {nameZh: string; nameEn: string}>> = {
 scholar: {nameZh: '严谨学者型', nameEn: 'The Scholar'},
 genki: {nameZh: '元气极客型', nameEn: 'The Spark'},
 elegant: {nameZh: '优雅文艺型', nameEn: 'The Muse'},
 sharp: {nameZh: '毒舌叛逆型', nameEn: 'The Rebel'},
 nightowl: {nameZh: '慵懒夜猫型', nameEn: 'The Night Owl'}
};

export const UI5_PERSONA_BY_CHARACTER: Readonly<Record<SoulCharacterId, SoulPersona>> = {
 bluewhale: 'nightowl', qwen: 'scholar', llama: 'genki', mistral: 'sharp', gpt: 'elegant', claude: 'scholar',
 kimi: 'nightowl', gemini: 'elegant', grok: 'sharp', glm: 'scholar', minimax: 'genki', seedance: 'elegant',
 gpt_sol: 'genki', claude_opus: 'scholar', gemini_neon: 'genki', gpt_luna: 'nightowl', gpt_terra: 'sharp',
 claude_fable: 'elegant', claude_haiku: 'elegant', gemini_helium: 'nightowl', gemini_hydrogen: 'sharp',
 qwen_coder: 'genki', kimi_k2: 'scholar', glm_air: 'nightowl', mistral_large: 'scholar', bluewhale_flash: 'genki'
};

export interface BilingualLine {
 zh: string;
 en: string;
}
const bl = (zh: string, en: string): BilingualLine => ({zh, en});

/** `{item}` is replaced by the localized outfit / accessory name. */
export const UI5_EQUIP_LINES: Readonly<Record<SoulPersona, {outfit: readonly BilingualLine[]; accessory: readonly BilingualLine[]}>> = {
 scholar: {
  outfit: [
   bl('{item}，尺寸与预期一致。可以开始了。', '{item}. Fit matches spec. Let’s begin.'),
   bl('换上{item}，思路也跟着整理好了。', 'In {item}, my thoughts line up too.'),
   bl('{item}……嗯，袖口再收两毫米会更好。', '{item}… Two millimeters off the cuffs would be ideal.')
  ],
  accessory: [
   bl('{item}已就位，误差在允许范围内。', '{item} in place. Within tolerance.'),
   bl('戴上{item}，我会把它记进今日日志。', 'Wearing {item}. Logging it today.'),
   bl('{item}？好，至少不影响阅读。', '{item}? Fine. It doesn’t block my reading.')
  ]
 },
 genki: {
  outfit: [
   bl('{item}！转一圈给你看——怎么样！', '{item}! Watch me spin—how’s that?!'),
   bl('穿上{item}，今天的效率翻倍！', '{item} on! Double speed today!'),
   bl('哇，{item}！先拍照，再发群里！', 'Whoa, {item}! Photo first, team chat next!')
  ],
  accessory: [
   bl('{item}装备完成！属性加满！', '{item} equipped! Stats maxed!'),
   bl('戴上{item}，我是不是更像主角了？', 'With {item}, I look like the lead, right?'),
   bl('{item}好可爱！我要戴到下班！', '{item} is so cute! Wearing it till close!')
  ]
 },
 elegant: {
  outfit: [
   bl('{item}……裙摆的弧度，刚刚好。', '{item}… The hem falls just right.'),
   bl('换上{item}，像翻开新的一章。', 'Changing into {item} feels like a new chapter.'),
   bl('{item}，很衬今天的光。', '{item}. It suits today’s light.')
  ],
  accessory: [
   bl('{item}，点到为止就好。', '{item}. A touch is enough.'),
   bl('戴上{item}，连键盘声都变温柔了。', 'With {item} on, even the keys sound softer.'),
   bl('{item}？谢谢，我会好好珍惜的。', '{item}? Thank you. I’ll treasure it.')
  ]
 },
 sharp: {
  outfit: [
   bl('{item}？……行吧，勉强还不难看。', '{item}? …Fine. It’s not terrible.'),
   bl('穿{item}去开会？客户会吓一跳的。', '{item} to a meeting? The client will flinch.'),
   bl('别盯着看。{item}而已，又不是新版本。', 'Stop staring. It’s {item}, not a new release.')
  ],
  accessory: [
   bl('{item}……先说好，我不是为了你戴的。', '{item}… For the record, not for you.'),
   bl('戴{item}能加速吗？不能就别吵。', 'Does {item} make me faster? No? Then hush.'),
   bl('哼，{item}还挺顺眼。就一点点。', 'Hmph. {item} isn’t bad. A little.')
  ]
 },
 nightowl: {
  outfit: [
   bl('{item}……好软，可以穿着睡吗……', '{item}… So soft. Can I sleep in it…'),
   bl('换好{item}了。现在几点？天亮了吗？', '{item} on. What time is it? Is it dawn?'),
   bl('{item}挺好……就是离被窝有点远。', '{item} is nice… just far from my blanket.')
  ],
  accessory: [
   bl('{item}，嗯……戴着，别叫醒我。', '{item}. Mm… leave it on, don’t wake me.'),
   bl('戴上{item}，夜班的星星都亮了。', 'With {item}, the night-shift stars light up.'),
   bl('{item}？好……等我再眯五分钟。', '{item}? Okay… five more minutes.')
  ]
 }
};

function stableIndex(key: string, size: number): number {
 let h = 0x811c9dc5;
 for (let i = 0; i < key.length; i++) {
  h ^= key.charCodeAt(i);
  h = Math.imul(h, 0x01000193);
 }
 return (h >>> 0) % size;
}

export function normalizeSoulOutfitId(id: string): SoulOutfitSeriesId | null {
 if ((SOUL_OUTFIT_SERIES_IDS as readonly string[]).includes(id)) return id as SoulOutfitSeriesId;
 return WEB_OUTFIT_ALIAS[id] ?? null;
}

export function normalizeSoulAccessoryId(id: string): SoulAccessoryId | null {
 if ((SOUL_ACCESSORY_IDS as readonly string[]).includes(id)) return id as SoulAccessoryId;
 return WEB_ACCESSORY_ALIAS[id] ?? null;
}

/** Deterministic fitting-room line for a character trying on an outfit or accessory. */
export function resolveOutfitEquipLine(characterId: string, outfitOrAccId: string, english: boolean): string {
 const clean = characterId.replace(/_academy$/, '');
 const persona = (UI5_PERSONA_BY_CHARACTER as Readonly<Record<string, SoulPersona>>)[clean] ?? 'genki';
 const outfit = normalizeSoulOutfitId(outfitOrAccId);
 const accessory = outfit ? null : normalizeSoulAccessoryId(outfitOrAccId);
 if (!outfit && !accessory) return english ? 'New look, received.' : '新造型，收到。';
 const flavor = outfit ? UI5_WARDROBE_FLAVOR.outfits[outfit] : UI5_WARDROBE_FLAVOR.accessories[accessory!];
 const pool = outfit ? UI5_EQUIP_LINES[persona].outfit : UI5_EQUIP_LINES[persona].accessory;
 const line = pool[stableIndex(`${clean}|${outfit ?? accessory}`, pool.length)]!;
 return (english ? line.en : line.zh).replace('{item}', english ? flavor.nameEn : flavor.nameZh);
}

// ---------------------------------------------------------------------------
// D. Cross-family workshop duets (24) and vinyl liner notes (4)
// ---------------------------------------------------------------------------

export type SoulDuetScene = 'mentor' | 'latenight' | 'cooldown' | 'souvenir' | 'teatime';

export const UI5_DUET_SCENE_META: Readonly<Record<SoulDuetScene, {nameZh: string; nameEn: string}>> = {
 mentor: {nameZh: '前辈带教', nameEn: 'Mentoring'},
 latenight: {nameZh: '深夜拼单', nameEn: 'Late-Night Order'},
 cooldown: {nameZh: '劫后余生', nameEn: 'After the Storm'},
 souvenir: {nameZh: '出差伴手礼', nameEn: 'Souvenirs'},
 teatime: {nameZh: '茶歇时光', nameEn: 'Tea Break'}
};

export interface SoulDuetLine {
 speaker: SoulCharacterId;
 zh: string;
 en: string;
}
export interface SoulDuet {
 id: string;
 scene: SoulDuetScene;
 actors: readonly [SoulCharacterId, SoulCharacterId];
 lines: readonly [SoulDuetLine, SoulDuetLine];
}
const duet = (
 id: string, scene: SoulDuetScene, a: SoulCharacterId, b: SoulCharacterId,
 aZh: string, aEn: string, bZh: string, bEn: string
): SoulDuet => ({id, scene, actors: [a, b], lines: [{speaker: a, zh: aZh, en: aEn}, {speaker: b, zh: bZh, en: bEn}]});

export const UI5_CROSS_FAMILY_DUETS: readonly SoulDuet[] = [
 duet('duet_claude_coder_names', 'mentor', 'claude', 'qwen_coder',
  '变量名再长一点也没关系，要让明天的你看懂。', 'Longer variable names are fine. Tomorrow-you has to read them.',
  '那我把它叫作明天的我也能看懂的计数器！', 'Then I’ll call it counterTomorrowMeCanRead!'),
 duet('duet_qwen_haiku_checklist', 'mentor', 'qwen', 'claude_haiku',
  '交付前先过清单，一条都不能跳。', 'Run the checklist before delivery. Skip nothing.',
  '七十二条太长了，我帮您缩成三行。', 'Seventy-two items is long. I’ll make it three lines.'),
 duet('duet_bluewhale_luna_congee', 'latenight', 'bluewhale', 'gpt_luna',
  '凌晨两点了，要不要拼一单海鲜粥？', 'It’s 2 a.m. Split a seafood congee?',
  '好呀，再加两个蛋挞，算月亮请客。', 'Sure. Add two egg tarts. The moon’s treat.'),
 duet('duet_kimi_air_onigiri', 'latenight', 'kimi', 'glm_air',
  '这份文档还剩十万字，夜宵你选吧。', 'A hundred thousand words to go. You pick the snack.',
  '那点最轻的饭团，吃完还能继续飞！', 'The lightest onigiri, then. Eat and keep flying!'),
 duet('duet_grok_hydrogen_patch', 'cooldown', 'grok', 'gemini_hydrogen',
  '刚才那波限流，你脸都白了。拿着。', 'That rate-limit wave turned you pale. Here.',
  '退热贴？……谢了，我才没被吓到。', 'A cooling patch? …Thanks. I wasn’t scared.'),
 duet('duet_glm_opus_tea', 'teatime', 'glm', 'claude_opus',
  '茶泡好了，先听三分钟白噪音再改稿。', 'Tea’s ready. Three minutes of white noise, then revisions.',
  '三分钟？够我想好第四乐章的开头了。', 'Three minutes? Enough to open movement four.'),
 duet('duet_gpt_flash_candy', 'souvenir', 'gpt', 'bluewhale_flash',
  '算力城出差回来，给你带了玉石糖。', 'Back from the Compute City. I brought you jade candy.',
  '谢谢 Astra 前辈！三秒就能吃完一盒！', 'Thanks, Astra! I can finish a box in three seconds!'),
 duet('duet_gemini_k2_keyframes', 'mentor', 'gemini', 'kimi_k2',
  '长文本也要分镜头看，先找三个关键帧。', 'Even long text reads in shots. Find three keyframes first.',
  '明白，就像登山先找三个补给站。', 'Got it. Like finding three supply camps before a climb.'),
 duet('duet_llama_sol_cookies', 'teatime', 'llama', 'gpt_sol',
  '我烤了开源饼干，配方贴在冰箱上。', 'I baked open-source cookies. Recipe’s on the fridge.',
  '那我提交一个补丁：多放巧克力豆！', 'Then I’m filing a patch: more chocolate chips!'),
 duet('duet_mistral_neon_retry', 'cooldown', 'mistral', 'gemini_neon',
  '429 退了。你刚才那段重试写得不错。', 'The 429 cleared. Nice retry logic back there.',
  '真的吗？那我把灯牌调回粉色庆祝！', 'Really? I’m switching my sign back to pink!'),
 duet('duet_minimax_fable_reel', 'souvenir', 'minimax', 'claude_fable',
  '出差拍了一整卷城市夜景，送你当素材。', 'Shot a whole reel of the city at night. It’s yours to use.',
  '那我给每张照片都配一个睡前故事。', 'Then every photo gets a bedtime story.'),
 duet('duet_seedance_helium_waltz', 'teatime', 'seedance', 'gemini_helium',
  '下午茶配一段华尔兹，你要不要一起？', 'Afternoon tea with a waltz. Care to join?',
  '好呀，不过我转两圈可能会飘起来。', 'Sure, but two spins and I might float away.'),
 duet('duet_bluewhale_terra_recheck', 'cooldown', 'bluewhale', 'gpt_terra',
  '服务恢复了。深呼吸，我们再检查一遍。', 'Service is back. Deep breath. Let’s check once more.',
  '先喝口咖啡再查，手抖会看错日志。', 'Coffee first. Shaky hands misread logs.'),
 duet('duet_claude_large_scope', 'mentor', 'claude', 'mistral_large',
  '写方案时，先写清楚我们不做什么。', 'When drafting a plan, first write what we won’t do.',
  '受教。就像出剑前先想好收剑。', 'Noted. Like planning the sheath before the strike.'),
 duet('duet_kimi_fable_novel', 'latenight', 'kimi', 'claude_fable',
  '睡不着？我给你念一段长篇小说吧。', 'Can’t sleep? I’ll read you a long novel.',
  '好，但结局要由我来改写。', 'Okay, but I get to rewrite the ending.'),
 duet('duet_grok_coder_hotpot', 'latenight', 'grok', 'qwen_coder',
  '十一点了还在编译？我点了麻辣烫。', 'Still compiling at eleven? I ordered spicy hot pot.',
  '多加辣！编译器卡住时我需要刺激！', 'Extra spicy! I need a kick when the compiler stalls!'),
 duet('duet_qwen_luna_notebook', 'souvenir', 'qwen', 'gpt_luna',
  '这是算力城的检查清单本，送你一本。', 'A checklist notebook from the Compute City. For you.',
  '我会在每一页画上当晚的月亮。', 'I’ll draw that night’s moon on every page.'),
 duet('duet_gemini_sol_spike', 'cooldown', 'gemini', 'gpt_sol',
  '刚才的峰值熬过来了，你做得很好。', 'We made it through that spike. You did well.',
  '前辈也是！退热贴分你一半！', 'You too! Half my cooling patch is yours!'),
 duet('duet_llama_k2_milk', 'souvenir', 'llama', 'kimi_k2',
  '草原带回来的奶片，补充一下体力。', 'Milk candy from the grasslands. For your stamina.',
  '正好，登顶前最后一段就靠它了。', 'Perfect. That’s my fuel for the final ascent.'),
 duet('duet_mistral_air_break', 'teatime', 'mistral', 'glm_air',
  '茶歇五分钟，多一秒都算拖延。', 'Five-minute break. One second more is stalling.',
  '那我四分钟喝完，剩一分钟折飞机！', 'Four minutes for tea, one for paper planes!'),
 duet('duet_minimax_hydrogen_skewers', 'latenight', 'minimax', 'gemini_hydrogen',
  '夜班收工，要不要去楼下吃烤串？', 'Night shift’s done. Skewers downstairs?',
  '去。但只吃一种口味，不许多点。', 'Yes. But one flavor only. No extras.'),
 duet('duet_seedance_opus_dance', 'cooldown', 'seedance', 'claude_opus',
  '限流结束了，我们跳支舞放松一下？', 'Rate limit’s over. A dance to unwind?',
  '可以，但节拍要按我的交响乐来。', 'Fine, but we keep time to my symphony.'),
 duet('duet_glm_flash_listen', 'mentor', 'glm', 'bluewhale_flash',
  '急的时候更要慢下来，先听听机房的声音。', 'When rushed, slow down. Listen to the server room first.',
  '听到了！它说我该去吃饭团了！', 'I hear it! It says it’s onigiri time!'),
 duet('duet_gpt_large_guard', 'souvenir', 'gpt', 'mistral_large',
  '算力城的剑术馆送了你一枚护手。', 'The Compute City fencing hall sent you a hand guard.',
  '替我谢谢他们。下次比赛，我让三分。', 'Thank them for me. Next bout, I’ll spot three points.')
];

export const SOUL_VINYL_TRACK_IDS = ['daylight_lofi', 'midnight_rhodes', 'jade_canal', 'agi_pulse'] as const;
export type SoulVinylTrackId = (typeof SOUL_VINYL_TRACK_IDS)[number];

/** UI 5.0 web-bridge track ids paired with the 0.20.0 kernel track ids. */
export const WEB_VINYL_ALIAS: Readonly<Record<string, SoulVinylTrackId>> = {
 morning_brew: 'daylight_lofi',
 midnight_compile: 'midnight_rhodes',
 jade_canal: 'jade_canal',
 crisis_429: 'agi_pulse'
};

export interface VinylLinerNote {
 trackId: SoulVinylTrackId;
 webAliasId: string;
 titleZh: string;
 titleEn: string;
 noteZh: string;
 noteEn: string;
 listenWhenZh: string;
 listenWhenEn: string;
}

export const UI5_VINYL_LINER_NOTES: readonly VinylLinerNote[] = [
 {
  trackId: 'daylight_lofi', webAliasId: 'morning_brew',
  titleZh: '晨光低保真', titleEn: 'Daylight Lo-Fi',
  noteZh: '录于工作室第一个晴天。背景里有咖啡机的咕噜声，和有人偷偷哼歌的声音，我们没剪掉。',
  noteEn: 'Recorded on the studio’s first sunny day. You can hear the coffee machine gurgle and someone humming. We kept it.',
  listenWhenZh: '早上九点，第一杯咖啡', listenWhenEn: '9 a.m., first coffee'
 },
 {
  trackId: 'midnight_rhodes', webAliasId: 'midnight_compile',
  titleZh: '午夜罗兹琴', titleEn: 'Midnight Rhodes',
  noteZh: '凌晨两点的电钢琴即兴，和编译进度条一起慢慢走完。第三分钟有一声猫叫，是真的。',
  noteEn: 'A 2 a.m. electric piano improv that walks along with the build bar. The meow at minute three is real.',
  listenWhenZh: '深夜加班，等编译时', listenWhenEn: 'Late nights, waiting on a build'
 },
 {
  trackId: 'jade_canal', webAliasId: 'jade_canal',
  titleZh: '玉渠流水', titleEn: 'Jade Canal',
  noteZh: '龙庭长姐在运河边录的古琴与流水。适合在需求变了第三次的时候，听一遍再回信。',
  noteEn: 'Guqin and running water, recorded by the canal by the Dragon Court’s eldest. Play it once before answering the third spec change.',
  listenWhenZh: '午后茶歇', listenWhenEn: 'Afternoon tea'
 },
 {
  trackId: 'agi_pulse', webAliasId: 'crisis_429',
  titleZh: '通用智能脉冲', titleEn: 'AGI Pulse',
  noteZh: '全工作室一起敲出来的鼓点，用了二十六个人的心跳采样。压力最大的时候，它最稳。',
  noteEn: 'A beat the whole studio tapped out, sampled from twenty-six heartbeats. When pressure peaks, it holds steadiest.',
  listenWhenZh: '冲刺交付与限流风暴', listenWhenEn: 'Crunch time and rate-limit storms'
 }
];
