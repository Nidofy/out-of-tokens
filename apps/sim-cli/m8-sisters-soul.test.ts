import {describe, expect, test} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

type Line = [string, string];
interface Choice {label: string; labelEn: string; affinity: number; mood: number; research: number}
interface Story {id: string; character: string; affinity: number; text: string; textEn: string; choices: Choice[]}
interface Bark {stage: Record<string, Line[]>; social: Record<string, Line[]>; work: Record<string, Line>}
interface Talk {speaker: string; zh: string; en: string}
interface Duo {
    id: string; actors: string[]; title: string; titleEn: string; minDeliveries: number;
    bonus: {kind: string; value: number; mode?: string; category?: string};
    desc: string; descEn: string; banter: Talk[];
}
interface Reply {label: string; labelEn: string; targetActor: string; responseZh: string; responseEn: string}
interface Thread {id: string; title: string; titleEn: string; trigger: {kind: string; value: string | number}; messages: Talk[]; replies: Reply[]}
interface Soul {extraStories: Story[]; barks: Record<string, Bark>; duos: Duo[]; threads: Thread[]}

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (...p: string[]) => readFileSync(join(root, ...p), 'utf8');
const campaign = <T>(file: string) => JSON.parse(read('content', 'campaign', file)) as T;

const families = campaign<{members: {id: string; tone: Line[]; story: Story}[]}>('m7-families.json');
const living = campaign<{duos: Duo[]; threads: Thread[]; barks: Record<string, Bark>}>('living-m6.json');
const m5 = campaign<{stories: Story[]}>('m5.json');
const raw = read('content', 'campaign', 'm8-sisters-soul.json');
const soul = JSON.parse(raw) as Soul;

const SISTERS = [
    'gpt_sol', 'gpt_luna', 'gpt_terra', 'claude_opus', 'claude_haiku', 'claude_fable', 'gemini_neon',
    'gemini_helium', 'gemini_hydrogen', 'bluewhale_flash', 'qwen_coder', 'mistral_large', 'kimi_k2', 'glm_air'
];
const INITIAL = Object.keys(living.barks);
const ROSTER = new Set([...INITIAL, ...SISTERS]);
const STAGE = ['morning', 'work', 'tired', 'overload', 'canteen', 'library', 'win'];
const SOCIAL = ['chat', 'giftLove', 'giftNormal', 'meal', 'study'];
const WORK = ['assignWorker', 'assignPlanner', 'assignReviewer', 'assignTool', 'clarifyHit', 'clarifyMiss'];
const BONUS: Record<string, [number, number]> = {
    efficiency: [0.07, 0.1], quality: [4, 5], clarify: [0.1, 0.12], energySave: [2, 2], defectGuard: [1, 1]
};
const TRIGGERS = ['day', 'chapter', 'deliveries', 'recruit', 'overtime', 'weeklyBill', 'crisis'];
const CATEGORIES = ['code', 'write', 'research', 'design', 'media', 'data'];
const BANNED = [/陪伴：/, /记录：/, /槽/, /‰/, /\d+‰/, /槽\s*\d+/];
const BRANDS = /OpenAI|Anthropic|Google|ChatGPT|Microsoft|\bMeta\b|谷歌|阿里|百度|字节|腾讯|微软|月之暗面|智谱|深度求索/i;
const zhLen = (s: string) => [...s].length;
const isLine = (l: unknown): l is Line =>
    Array.isArray(l) && l.length === 2 && l.every(s => typeof s === 'string' && s.trim().length > 0);

// Every hard-coded bilingual pair in families.ts plus the M7 tone lines it recycles.
const legacyLines = (() => {
    const zh = new Set<string>(), en = new Set<string>();
    for (const m of read('packages', 'oot-content', 'src', 'families.ts').matchAll(/\[\s*'([^']+)'\s*,\s*'([^']+)'\s*\]/g)) {
        zh.add(m[1]!); en.add(m[2]!);
    }
    for (const member of families.members) for (const [z, e] of member.tone) { zh.add(z); en.add(e); }
    return {zh, en};
})();

describe('M8 sister soul pack contract', () => {
    test('top level and the 14-sister roster are exact', () => {
        expect(Object.keys(soul).sort()).toEqual(['barks', 'duos', 'extraStories', 'threads']);
        expect(families.members.map(m => m.id).sort()).toEqual([...SISTERS].sort());
        expect(INITIAL).toHaveLength(12);
        expect(ROSTER.size).toBe(26);
        expect(Object.keys(soul.barks).sort()).toEqual([...SISTERS].sort());
        expect(legacyLines.zh.size).toBeGreaterThan(20);
        for (const re of [/陪伴：/, /记录：/, /槽/, /‰/]) expect(raw).not.toMatch(re);
        expect(raw).not.toMatch(BRANDS);
    });

    test('42 bond stories climb 20 < 42 < 65 < 85 with balanced choices and bilingual prose', () => {
        expect(soul.extraStories).toHaveLength(42);
        const existing = new Set([...m5.stories.map(s => s.id), ...families.members.map(m => m.story.id)]);
        const ids = soul.extraStories.map(s => s.id);
        expect(new Set(ids).size).toBe(42);
        for (const id of ids) expect(existing.has(id)).toBe(false);
        const want: Record<number, number> = {2: 42, 3: 65, 4: 85};
        for (const sister of SISTERS) {
            const bond1 = families.members.find(m => m.id === sister)!.story;
            expect(bond1.id).toBe(`${sister}-bond-1`);
            let prev = bond1.affinity;
            expect(prev).toBe(20);
            for (const n of [2, 3, 4]) {
                const s = soul.extraStories.find(x => x.id === `${sister}-bond-${n}`);
                expect(s, `${sister}-bond-${n}`).toBeDefined();
                expect(s!.character).toBe(sister);
                expect(s!.affinity).toBe(want[n]);
                expect(s!.affinity).toBeGreaterThan(prev);
                prev = s!.affinity;
            }
        }
        for (const s of soul.extraStories) {
            const n = zhLen(s.text);
            expect(n, `${s.id} zh length ${n}`).toBeGreaterThanOrEqual(85);
            expect(n, `${s.id} zh length ${n}`).toBeLessThanOrEqual(135);
            expect(s.textEn.length, `${s.id} en length`).toBeGreaterThanOrEqual(180);
            expect(s.textEn.length, `${s.id} en length`).toBeLessThanOrEqual(600);
            expect(s.text).toMatch(/“[^”]+”/);
            expect(s.textEn).toMatch(/“[^”]+”/);
            for (const re of BANNED) { expect(s.text).not.toMatch(re); expect(s.textEn).not.toMatch(re); }
            expect(s.text, `${s.id} pronoun`).not.toMatch(/他(?!们)/);
            expect(s.textEn, `${s.id} pronoun`).not.toMatch(/\b(he|him|his|himself)\b/i);
            expect(s.choices).toHaveLength(2);
            for (const c of s.choices) {
                expect(c.label.trim().length).toBeGreaterThan(0);
                expect(c.labelEn.trim().length).toBeGreaterThan(0);
                for (const [v, lo, hi] of [[c.affinity, 3, 5], [c.mood, 2, 6], [c.research, 0, 2]] as const) {
                    expect(Number.isInteger(v)).toBe(true);
                    expect(v).toBeGreaterThanOrEqual(lo);
                    expect(v).toBeLessThanOrEqual(hi);
                }
            }
            const [a, b] = s.choices as [Choice, Choice];
            const [study, warm] = a.research > b.research ? [a, b] : [b, a];
            expect(study.research, `${s.id} research focus`).toBeGreaterThan(warm.research);
            expect(warm.mood, `${s.id} mood focus`).toBeGreaterThan(study.mood);
        }
    });

    test('14 bark sets are complete, tiered, and 100% unique against each other and legacy templates', () => {
        const zh: string[] = [], en: string[] = [];
        const push = (l: Line) => { zh.push(l[0]); en.push(l[1]); };
        for (const sister of SISTERS) {
            const b = soul.barks[sister]!;
            expect(Object.keys(b).sort()).toEqual(['social', 'stage', 'work']);
            expect(Object.keys(b.stage).sort()).toEqual([...STAGE].sort());
            expect(Object.keys(b.social).sort()).toEqual([...SOCIAL].sort());
            expect(Object.keys(b.work).sort()).toEqual([...WORK].sort());
            for (const k of STAGE) { expect(b.stage[k]).toHaveLength(2); for (const l of b.stage[k]!) { expect(isLine(l)).toBe(true); push(l); } }
            for (const k of SOCIAL) { expect(b.social[k]).toHaveLength(3); for (const l of b.social[k]!) { expect(isLine(l)).toBe(true); push(l); } }
            for (const k of WORK) { expect(isLine(b.work[k])).toBe(true); push(b.work[k]!); }
        }
        // 7 stage x 2 + 5 social x 3 + 6 work = 35 lines per sister.
        expect(zh).toHaveLength(14 * (STAGE.length * 2 + SOCIAL.length * 3 + WORK.length));
        const dup = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
        expect(dup(zh)).toEqual([]);
        expect(dup(en)).toEqual([]);
        expect(zh.filter(x => legacyLines.zh.has(x))).toEqual([]);
        expect(en.filter(x => legacyLines.en.has(x))).toEqual([]);
        for (const s of [...zh, ...en]) for (const re of BANNED) expect(s).not.toMatch(re);
    });

    test('14 duos are sorted, collision-free, legal and cover every sister', () => {
        expect(soul.duos).toHaveLength(14);
        const old = new Set(living.duos.map(d => d.id));
        expect(new Set(soul.duos.map(d => d.id)).size).toBe(14);
        const covered = new Set<string>();
        for (const d of soul.duos) {
            expect(d.actors).toHaveLength(2);
            expect([...d.actors].sort()).toEqual(d.actors);
            expect(d.actors[0]).not.toBe(d.actors[1]);
            expect(d.id).toBe(`${d.actors[0]}-${d.actors[1]}`);
            expect(old.has(d.id)).toBe(false);
            for (const a of d.actors) { expect(ROSTER.has(a)).toBe(true); covered.add(a); }
            expect(d.actors.some(a => SISTERS.includes(a))).toBe(true);
            expect(d.minDeliveries).toBe(2);
            const range = BONUS[d.bonus.kind];
            expect(range, d.bonus.kind).toBeDefined();
            expect(d.bonus.value).toBeGreaterThanOrEqual(range![0] - 1e-9);
            expect(d.bonus.value).toBeLessThanOrEqual(range![1] + 1e-9);
            if (d.bonus.mode !== undefined) expect(['local', 'cloud']).toContain(d.bonus.mode);
            if (d.bonus.category !== undefined) expect(CATEGORIES).toContain(d.bonus.category);
            for (const f of [d.title, d.titleEn, d.desc, d.descEn]) expect(f.trim().length).toBeGreaterThan(0);
            expect(d.banter.length).toBeGreaterThanOrEqual(2);
            expect(d.banter.length).toBeLessThanOrEqual(3);
            for (const t of d.banter) { expect(d.actors).toContain(t.speaker); expect(t.zh.trim() && t.en.trim()).toBeTruthy(); }
        }
        for (const s of SISTERS) expect(covered.has(s), s).toBe(true);
    });

    test('16 threads are collision-free, legally triggered and spoken only by the 26-person roster', () => {
        expect(soul.threads).toHaveLength(16);
        const old = new Set(living.threads.map(t => t.id));
        expect(new Set(soul.threads.map(t => t.id)).size).toBe(16);
        for (const t of soul.threads) {
            expect(old.has(t.id)).toBe(false);
            expect(TRIGGERS).toContain(t.trigger.kind);
            if (t.trigger.kind === 'recruit') expect(SISTERS).toContain(t.trigger.value);
            else expect(Number.isInteger(Number(t.trigger.value)) && Number(t.trigger.value) > 0).toBe(true);
            expect(t.title.trim() && t.titleEn.trim()).toBeTruthy();
            expect(t.messages.length).toBeGreaterThanOrEqual(3);
            expect(t.messages.length).toBeLessThanOrEqual(4);
            expect(t.replies.length).toBeGreaterThanOrEqual(2);
            expect(t.replies.length).toBeLessThanOrEqual(3);
            for (const m of t.messages) { expect(ROSTER.has(m.speaker), m.speaker).toBe(true); expect(m.zh.trim() && m.en.trim()).toBeTruthy(); }
            for (const r of t.replies) {
                expect(ROSTER.has(r.targetActor), r.targetActor).toBe(true);
                expect(r.label.trim() && r.labelEn.trim() && r.responseZh.trim() && r.responseEn.trim()).toBeTruthy();
            }
        }
        const recruits = soul.threads.filter(t => t.trigger.kind === 'recruit').map(t => String(t.trigger.value)).sort();
        expect(recruits).toEqual([...SISTERS].sort());
        expect(soul.threads.filter(t => t.trigger.kind !== 'recruit').map(t => t.trigger.kind).sort()).toEqual(['chapter', 'deliveries']);
    });
});
