import type {GameView} from 'oot-platform';
import {isUi5AssetAvailable, loadUi5ArtCatalog, resolveUi5AudioTrackUrl} from './art/ui5-art-loader.js';
import {isReducedMotionActive} from './office-drag-dispatch.js';
import type {VinylTrackId} from './ui5-domain-bridge.js';

export type ConcreteBgmTrackId = Exclude<VinylTrackId, 'auto'>;

export interface BgmTrackSpec {
 id: ConcreteBgmTrackId;
 titleZh: string;
 titleEn: string;
 subtitleZh: string;
 subtitleEn: string;
 bpm: number;
 sleeveColor: string;
 labelColor: string;
 chordsHz: readonly (readonly number[])[];
 melodyHz: readonly number[];
 wave: OscillatorType;
}

export const BGM_TRACK_CATALOG: Readonly<Record<ConcreteBgmTrackId, BgmTrackSpec>> = {
 morning_brew: {
  id: 'morning_brew',
  titleZh: '晨光手冲与键盘声',
  titleEn: 'Morning Pour-Over & Keycaps',
  subtitleZh: '暖木电钢琴 · 78 BPM Lo-Fi',
  subtitleEn: 'Warm Rhodes & Vinyl Crackle · 78 BPM',
  bpm: 78,
  sleeveColor: '#c27838',
  labelColor: '#fde68a',
  chordsHz: [
   [174.61, 220.0, 261.63, 329.63], // Fmaj7
   [164.81, 196.0, 246.94, 293.66], // Em7
   [146.83, 174.61, 220.0, 261.63], // Dm7
   [196.0, 246.94, 293.66, 329.63] // G6
  ],
  melodyHz: [523.25, 440.0, 392.0, 440.0, 587.33, 523.25, 440.0, 349.23],
  wave: 'triangle'
 },
 jade_canal: {
  id: 'jade_canal',
  titleZh: '算力城 · 玉带河晴波',
  titleEn: 'Jade Canal Ripples',
  subtitleZh: '江南五声拨弦 · 86 BPM 室内乐',
  subtitleEn: 'Pentatonic Plucked Chamber · 86 BPM',
  bpm: 86,
  sleeveColor: '#2f766e',
  labelColor: '#a7f3d0',
  chordsHz: [
   [146.83, 220.0, 293.66], // D5
   [164.81, 246.94, 329.63], // Em
   [196.0, 293.66, 392.0], // G5
   [220.0, 329.63, 440.0] // A5
  ],
  melodyHz: [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 440.0],
  wave: 'sine'
 },
 midnight_compile: {
  id: 'midnight_compile',
  titleZh: '深夜编译 · 雨落窗台',
  titleEn: 'Midnight Compile & Rain',
  subtitleZh: '醇厚夜曲电钢 · 68 BPM Chillhop',
  subtitleEn: 'Nocturne Electric Piano · 68 BPM',
  bpm: 68,
  sleeveColor: '#312e81',
  labelColor: '#bae6fd',
  chordsHz: [
   [130.81, 155.56, 196.0, 233.08], // Cm7
   [207.65, 261.63, 311.13, 392.0], // Abmaj7
   [174.61, 207.65, 261.63, 311.13], // Fm7
   [196.0, 246.94, 293.66, 349.23] // G7
  ],
  melodyHz: [392.0, 466.16, 523.25, 466.16, 392.0, 349.23, 311.13, 293.66],
  wave: 'sine'
 },
 crisis_429: {
  id: 'crisis_429',
  titleZh: 'HTTP 429 · 算力过载脉冲',
  titleEn: 'HTTP 429 Overclock Pulse',
  subtitleZh: '紧迫合成器律动 · 112 BPM',
  subtitleEn: 'Urgent Synth Pulse · 112 BPM',
  bpm: 112,
  sleeveColor: '#881337',
  labelColor: '#fda4af',
  chordsHz: [
   [110.0, 164.81, 220.0, 261.63], // Am
   [174.61, 220.0, 261.63, 349.23], // F
   [146.83, 220.0, 293.66, 349.23], // Dm
   [164.81, 246.94, 329.63, 392.0] // Em
  ],
  melodyHz: [440.0, 523.25, 659.25, 523.25, 440.0, 392.0, 440.0, 587.33],
  wave: 'triangle'
 }
};

const BGM_ENABLED_KEY = 'oot-audio-bgm';
const BGM_VOLUME_KEY = 'oot-audio-bgm-vol';

let bgmCtx: AudioContext | null = null;
let bgmMasterGain: GainNode | null = null;
let stepTimer: ReturnType<typeof globalThis.setInterval> | null = null;
let activeStreamAudio: HTMLAudioElement | null = null;
let currentPlayingTrack: ConcreteBgmTrackId | null = null;
let stepIndex = 0;

const bgmListeners = new Set<() => void>();
function notifyBgmListeners(): void {
 for (const fn of bgmListeners) fn();
}

export function subscribeBgmState(fn: () => void): () => void {
 bgmListeners.add(fn);
 return () => {
  bgmListeners.delete(fn);
 };
}

export function readBgmPrefs(): {enabled: boolean; volume: number} {
 if (typeof window === 'undefined') return {enabled: false, volume: 0.55};
 try {
  const enabled = window.localStorage.getItem(BGM_ENABLED_KEY) === 'on';
  const rawVol = Number(window.localStorage.getItem(BGM_VOLUME_KEY) ?? '0.55');
  const volume = Number.isFinite(rawVol) ? Math.max(0.1, Math.min(1, rawVol)) : 0.55;
  return {enabled, volume};
 } catch {
  return {enabled: false, volume: 0.55};
 }
}

export function writeBgmPrefs(next: {enabled?: boolean; volume?: number}): void {
 if (typeof window === 'undefined') return;
 const cur = readBgmPrefs();
 const enabled = next.enabled ?? cur.enabled;
 const volume = next.volume !== undefined ? Math.max(0.1, Math.min(1, next.volume)) : cur.volume;
 try {
  window.localStorage.setItem(BGM_ENABLED_KEY, enabled ? 'on' : 'off');
  window.localStorage.setItem(BGM_VOLUME_KEY, volume.toFixed(2));
 } catch {
  // Ignore storage restrictions.
 }
 if (bgmMasterGain && bgmCtx) {
  bgmMasterGain.gain.setTargetAtTime(volume * 0.09, bgmCtx.currentTime, 0.08);
 }
 if (activeStreamAudio) {
  activeStreamAudio.volume = volume * 0.45;
 }
 notifyBgmListeners();
}

export function resolveContextualBgmTrack(
 view: GameView,
 preferred: VinylTrackId,
 metroOpen = false
): ConcreteBgmTrackId {
 if (preferred !== 'auto') return preferred;
 if (view.liquidCash < 0 || view.crisisSince !== null || view.possibleStops.length >= 2) {
  return 'crisis_429';
 }
 if (metroOpen) return 'jade_canal';
 if (view.absoluteSlot % 4 >= 2) return 'midnight_compile';
 return 'morning_brew';
}

export function peekPlayingBgmTrack(): ConcreteBgmTrackId | null {
 return currentPlayingTrack;
}

function stopActiveLoop(): void {
 if (stepTimer !== null) {
  globalThis.clearInterval(stepTimer);
  stepTimer = null;
 }
 if (activeStreamAudio) {
  try {
   activeStreamAudio.pause();
   activeStreamAudio.src = '';
  } catch {
   // Ignore teardown issues.
  }
  activeStreamAudio = null;
 }
 currentPlayingTrack = null;
}

function ensureBgmAudioContext(): AudioContext | null {
 if (typeof window === 'undefined') return null;
 if (!bgmCtx) {
  const Ctor =
   (window as Window & {AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext})
    .AudioContext ??
   (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  try {
   bgmCtx = new Ctor();
   bgmMasterGain = bgmCtx.createGain();
   bgmMasterGain.gain.value = readBgmPrefs().volume * 0.09;
   bgmMasterGain.connect(bgmCtx.destination);
  } catch {
   return null;
  }
 }
 if (bgmCtx.state === 'suspended') {
  void bgmCtx.resume().catch(() => {});
 }
 return bgmCtx;
}

function scheduleProceduralBeat(ac: AudioContext, out: GainNode, spec: BgmTrackSpec, beatIdx: number): void {
 if (ac.state !== 'running') return;
 const now = ac.currentTime;
 const beatDur = 60 / spec.bpm;

 // 1. Chord pad on downbeats (every 4 eighth-steps)
 if (beatIdx % 4 === 0) {
  const chord = spec.chordsHz[Math.floor(beatIdx / 4) % spec.chordsHz.length]!;
  for (const freq of chord) {
   const osc = ac.createOscillator();
   const g = ac.createGain();
   const lp = ac.createBiquadFilter();
   lp.type = 'lowpass';
   lp.frequency.value = spec.id === 'crisis_429' ? 1180 : 760;
   osc.type = spec.wave;
   osc.frequency.setValueAtTime(freq, now);
   g.gain.setValueAtTime(0.0008, now);
   g.gain.linearRampToValueAtTime(0.22, now + 0.05);
   g.gain.exponentialRampToValueAtTime(0.001, now + beatDur * 1.9);
   osc.connect(lp);
   lp.connect(g);
   g.connect(out);
   osc.start(now);
   osc.stop(now + beatDur * 2.0);
  }
 }

 // 2. Delicate top melody pluck
 const noteFreq = spec.melodyHz[beatIdx % spec.melodyHz.length]!;
 if (beatIdx % 2 === 0 || spec.id === 'crisis_429') {
  const pluck = ac.createOscillator();
  const pg = ac.createGain();
  pluck.type = 'sine';
  pluck.frequency.setValueAtTime(noteFreq, now);
  pg.gain.setValueAtTime(0.0008, now);
  pg.gain.linearRampToValueAtTime(0.16, now + 0.014);
  pg.gain.exponentialRampToValueAtTime(0.0008, now + beatDur * 0.85);
  pluck.connect(pg);
  pg.connect(out);
  pluck.start(now);
  pluck.stop(now + beatDur * 0.92);
 }
}

/**
 * Synchronizes the 4-track Lo-Fi arranger (`0 B` first-load procedural WebAudio,
 * with hot-plug support for optional Thread 1 `.opus` stems when cached).
 */
export function syncStudioBgm(params: {
 view: GameView;
 preferredTrack: VinylTrackId;
 metroOpen?: boolean;
}): void {
 if (typeof window === 'undefined') return;
 const prefs = readBgmPrefs();
 if (!prefs.enabled || isReducedMotionActive() || (typeof document !== 'undefined' && document.hidden)) {
  if (currentPlayingTrack !== null) {
   stopActiveLoop();
   notifyBgmListeners();
  }
  return;
 }

 const targetTrack = resolveContextualBgmTrack(params.view, params.preferredTrack, params.metroOpen);
 if (currentPlayingTrack === targetTrack && (stepTimer !== null || activeStreamAudio !== null)) {
  return;
 }

 stopActiveLoop();
 currentPlayingTrack = targetTrack;
 stepIndex = 0;

 const spec = BGM_TRACK_CATALOG[targetTrack];
 const ac = ensureBgmAudioContext();
 if (ac && bgmMasterGain) {
  bgmMasterGain.gain.setValueAtTime(prefs.volume * 0.09, ac.currentTime);
  scheduleProceduralBeat(ac, bgmMasterGain, spec, 0);
  const eighthMs = Math.round((60 / spec.bpm / 2) * 1000);
  stepTimer = globalThis.setInterval(() => {
   if (isReducedMotionActive() || (typeof document !== 'undefined' && document.hidden)) return;
   stepIndex = (stepIndex + 1) % 32;
   scheduleProceduralBeat(ac, bgmMasterGain!, spec, stepIndex);
  }, eighthMs);
 }

 // Optional Thread 1 mastered stem hot-plug (0 404s via ui5-art-loader manifest check)
 void loadUi5ArtCatalog().then(async () => {
  if (currentPlayingTrack !== targetTrack) return;
  const stemUrl = resolveUi5AudioTrackUrl(targetTrack);
  if (stemUrl && (await isUi5AssetAvailable(stemUrl))) {
   if (currentPlayingTrack !== targetTrack) return;
   const audio = new Audio(stemUrl);
   audio.loop = true;
   audio.volume = readBgmPrefs().volume * 0.45;
   void audio.play().then(() => {
    if (currentPlayingTrack !== targetTrack) {
     audio.pause();
     return;
    }
    if (stepTimer !== null) {
     globalThis.clearInterval(stepTimer);
     stepTimer = null;
    }
    activeStreamAudio = audio;
   }).catch(() => {});
  }
 });

 notifyBgmListeners();
}

export function stopStudioBgm(): void {
 stopActiveLoop();
 notifyBgmListeners();
}
