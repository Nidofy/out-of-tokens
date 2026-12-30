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

export const BGM_CROSSFADE_SECONDS = 1.8;
const SYNTH_BUS_GAIN = 0.09;
const STEM_BUS_GAIN = 0.45;

export const BGM_TRACK_CATALOG: Readonly<Record<ConcreteBgmTrackId, BgmTrackSpec>> = {
 daylight_lofi: {
  id: 'daylight_lofi',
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
 midnight_rhodes: {
  id: 'midnight_rhodes',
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
 agi_pulse: {
  id: 'agi_pulse',
  titleZh: '通用智能脉冲 · 算力过载',
  titleEn: 'AGI Pulse · Overclock',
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

interface ActiveStemVoice {
 trackId: ConcreteBgmTrackId;
 source: AudioBufferSourceNode;
 gain: GainNode;
 targetGain: number;
 startedAt: number;
 fadingOut: boolean;
 cleanupTimer: ReturnType<typeof globalThis.setTimeout> | null;
}

const BGM_ENABLED_KEY = 'oot-audio-bgm';
const BGM_VOLUME_KEY = 'oot-audio-bgm-vol';

let bgmCtx: AudioContext | null = null;
let bgmMasterGain: GainNode | null = null;
let synthBusGain: GainNode | null = null;
let synthCurrentTarget = 0;
let synthStopTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
let stepTimer: ReturnType<typeof globalThis.setInterval> | null = null;
let activeStemVoice: ActiveStemVoice | null = null;
const fadingStemVoices = new Set<ActiveStemVoice>();
const decodedStemCache = new Map<ConcreteBgmTrackId, AudioBuffer>();
const pendingStemLoads = new Map<ConcreteBgmTrackId, Promise<AudioBuffer | null>>();

let currentPlayingTrack: ConcreteBgmTrackId | null = null;
let stepIndex = 0;
let transitionSeq = 0;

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
  if (typeof bgmMasterGain.gain.setTargetAtTime === 'function') {
   bgmMasterGain.gain.setTargetAtTime(volume, bgmCtx.currentTime, 0.08);
  } else {
   bgmMasterGain.gain.value = volume;
  }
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
  return 'agi_pulse';
 }
 if (metroOpen) return 'jade_canal';
 if (view.absoluteSlot % 4 >= 2) return 'midnight_rhodes';
 return 'daylight_lofi';
}

export function peekPlayingBgmTrack(): ConcreteBgmTrackId | null {
 return currentPlayingTrack;
}

export interface BgmMixerSnapshot {
 playingTrack: ConcreteBgmTrackId | null;
 activeMode: 'stopped' | 'synth' | 'opus';
 cachedStems: ConcreteBgmTrackId[];
 activeStemVoices: number;
 crossfadeSeconds: number;
}

export function peekBgmMixerState(): BgmMixerSnapshot {
 return {
  playingTrack: currentPlayingTrack,
  activeMode:
   currentPlayingTrack === null
    ? 'stopped'
    : activeStemVoice !== null
      ? 'opus'
      : 'synth',
  cachedStems: [...decodedStemCache.keys()],
  activeStemVoices: (activeStemVoice ? 1 : 0) + fadingStemVoices.size,
  crossfadeSeconds: BGM_CROSSFADE_SECONDS
 };
}

function disposeStemVoiceImmediate(voice: ActiveStemVoice): void {
 if (voice.cleanupTimer !== null) {
  globalThis.clearTimeout(voice.cleanupTimer);
  voice.cleanupTimer = null;
 }
 try {
  voice.source.stop();
 } catch {
  // Already stopped.
 }
 try {
  voice.source.disconnect();
  voice.gain.disconnect();
 } catch {
  // Ignore disconnect issues.
 }
 fadingStemVoices.delete(voice);
}

function clearSynthTimers(): void {
 if (synthStopTimer !== null) {
  globalThis.clearTimeout(synthStopTimer);
  synthStopTimer = null;
 }
 if (stepTimer !== null) {
  globalThis.clearInterval(stepTimer);
  stepTimer = null;
 }
}

function stopActiveLoop(): void {
 transitionSeq += 1;
 clearSynthTimers();
 if (activeStemVoice) {
  disposeStemVoiceImmediate(activeStemVoice);
  activeStemVoice = null;
 }
 for (const v of [...fadingStemVoices]) {
  disposeStemVoiceImmediate(v);
 }
 synthCurrentTarget = 0;
 if (synthBusGain && bgmCtx) {
  try {
   synthBusGain.gain.cancelScheduledValues?.(bgmCtx.currentTime);
   synthBusGain.gain.setValueAtTime(0, bgmCtx.currentTime);
  } catch {
   synthBusGain.gain.value = 0;
  }
 }
 currentPlayingTrack = null;
}

export function resetBgmForTest(): void {
 stopActiveLoop();
 decodedStemCache.clear();
 pendingStemLoads.clear();
 bgmCtx = null;
 bgmMasterGain = null;
 synthBusGain = null;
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
   bgmMasterGain.gain.value = readBgmPrefs().volume;
   bgmMasterGain.connect(bgmCtx.destination);

   synthBusGain = bgmCtx.createGain();
   synthBusGain.gain.value = 0;
   synthBusGain.connect(bgmMasterGain);
  } catch {
   bgmCtx = null;
   bgmMasterGain = null;
   synthBusGain = null;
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
   lp.frequency.value = spec.id === 'agi_pulse' ? 1180 : 760;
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
 if (beatIdx % 2 === 0 || spec.id === 'agi_pulse') {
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

function rampAudioParamLinear(
 param: AudioParam,
 fromValue: number,
 toValue: number,
 now: number,
 durationSec: number
): void {
 param.cancelScheduledValues?.(now);
 param.setValueAtTime(fromValue, now);
 param.linearRampToValueAtTime(toValue, now + durationSec);
}

function fadeOutStemVoice(ac: AudioContext, voice: ActiveStemVoice): void {
 if (voice.fadingOut) return;
 voice.fadingOut = true;
 fadingStemVoices.add(voice);
 const now = ac.currentTime;
 const elapsed = Math.max(0, now - voice.startedAt);
 const estGain =
  elapsed < BGM_CROSSFADE_SECONDS
   ? voice.targetGain * (elapsed / BGM_CROSSFADE_SECONDS)
   : voice.targetGain;
 rampAudioParamLinear(voice.gain.gain, Math.max(0, estGain), 0, now, BGM_CROSSFADE_SECONDS);
 try {
  voice.source.stop(now + BGM_CROSSFADE_SECONDS + 0.03);
 } catch {
  // Ignore stop scheduling issues on mock nodes.
 }
 voice.cleanupTimer = globalThis.setTimeout(
  () => disposeStemVoiceImmediate(voice),
  Math.round((BGM_CROSSFADE_SECONDS + 0.08) * 1000)
 );
}

function startProceduralSynthLoop(
 ac: AudioContext,
 trackId: ConcreteBgmTrackId,
 crossfadeIn: boolean
): void {
 if (!synthBusGain || !bgmMasterGain) return;
 clearSynthTimers();
 stepIndex = 0;
 const spec = BGM_TRACK_CATALOG[trackId];
 const now = ac.currentTime;
 if (crossfadeIn) {
  rampAudioParamLinear(synthBusGain.gain, 0, SYNTH_BUS_GAIN, now, BGM_CROSSFADE_SECONDS);
 } else {
  synthBusGain.gain.cancelScheduledValues?.(now);
  synthBusGain.gain.setValueAtTime(SYNTH_BUS_GAIN, now);
 }
 synthCurrentTarget = SYNTH_BUS_GAIN;

 scheduleProceduralBeat(ac, synthBusGain, spec, 0);
 const eighthMs = Math.round((60 / spec.bpm / 2) * 1000);
 stepTimer = globalThis.setInterval(() => {
  if (isReducedMotionActive() || (typeof document !== 'undefined' && document.hidden)) return;
  stepIndex = (stepIndex + 1) % 32;
  if (synthBusGain) scheduleProceduralBeat(ac, synthBusGain, spec, stepIndex);
 }, eighthMs);
}

function fadeOutProceduralSynthLoop(ac: AudioContext): void {
 if (!synthBusGain) return;
 if (stepTimer === null && synthCurrentTarget <= 0) return;
 const now = ac.currentTime;
 rampAudioParamLinear(
  synthBusGain.gain,
  synthCurrentTarget > 0 ? synthCurrentTarget : SYNTH_BUS_GAIN,
  0,
  now,
  BGM_CROSSFADE_SECONDS
 );
 synthCurrentTarget = 0;
 if (synthStopTimer !== null) globalThis.clearTimeout(synthStopTimer);
 synthStopTimer = globalThis.setTimeout(() => {
  synthStopTimer = null;
  if (synthCurrentTarget === 0 && stepTimer !== null) {
   globalThis.clearInterval(stepTimer);
   stepTimer = null;
  }
 }, Math.round((BGM_CROSSFADE_SECONDS + 0.06) * 1000));
}

/**
 * Fetches & decodes a mastered `.opus` stem into WebAudio `AudioBuffer` with memory caching.
 * Strictly uses `fetch(stemUrl)` (`connect-src 'self'`) -> `ac.decodeAudioData(arrayBuffer)`,
 * Decodes `.opus` tracks directly into WebAudio `AudioBuffer`s without HTMLMediaElement object URLs (`0` CSP `media-src` risk).
 */
async function loadAndDecodeStemBuffer(
 ac: AudioContext,
 trackId: ConcreteBgmTrackId,
 stemUrl: string
): Promise<AudioBuffer | null> {
 const cached = decodedStemCache.get(trackId);
 if (cached) return cached;

 const inflight = pendingStemLoads.get(trackId);
 if (inflight) return inflight;

 const task = (async (): Promise<AudioBuffer | null> => {
  try {
   const res = await fetch(stemUrl);
   if (!res.ok) return null;
   const rawBuf = await res.arrayBuffer();
   if (!rawBuf || rawBuf.byteLength === 0) return null;
   // Slice a copy in case `decodeAudioData` detaches the ArrayBuffer
   const copyBuf = rawBuf.slice(0);
   const decoded = await ac.decodeAudioData(copyBuf);
   if (decoded) {
    decodedStemCache.set(trackId, decoded);
    return decoded;
   }
   return null;
  } catch {
   return null;
  }
 })();

 pendingStemLoads.set(trackId, task);
 void task.finally(() => {
  if (pendingStemLoads.get(trackId) === task) pendingStemLoads.delete(trackId);
 });
 return task;
}

function mountDecodedStemWithCrossfade(
 ac: AudioContext,
 trackId: ConcreteBgmTrackId,
 buffer: AudioBuffer
): void {
 if (!bgmMasterGain) return;
 if (activeStemVoice && activeStemVoice.trackId === trackId && !activeStemVoice.fadingOut) {
  return;
 }
 if (activeStemVoice) {
  fadeOutStemVoice(ac, activeStemVoice);
  activeStemVoice = null;
 }
 fadeOutProceduralSynthLoop(ac);

 const source = ac.createBufferSource();
 source.buffer = buffer;
 source.loop = true;

 const trackGain = ac.createGain();
 const now = ac.currentTime;
 rampAudioParamLinear(trackGain.gain, 0, STEM_BUS_GAIN, now, BGM_CROSSFADE_SECONDS);

 source.connect(trackGain);
 trackGain.connect(bgmMasterGain);
 source.start(now);

 activeStemVoice = {
  trackId,
  source,
  gain: trackGain,
  targetGain: STEM_BUS_GAIN,
  startedAt: now,
  fadingOut: false,
  cleanupTimer: null
 };
 notifyBgmListeners();
}

/**
 * Synchronizes the 4-track studio soundtrack:
 * - Zero-byte immediate procedural WebAudio synth fallback (`CORE +0 B`).
 * - Seamless sample-accurate WebAudio `AudioBufferSourceNode` (`loop = true`) hot-takeover &
 *   `1.8s` `linearRampToValueAtTime` crossfade when `.opus` stems are cached/available.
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
 if (currentPlayingTrack === targetTrack && (stepTimer !== null || activeStemVoice !== null)) {
  return;
 }

 const hadPreviousAudio = currentPlayingTrack !== null && (stepTimer !== null || activeStemVoice !== null);
 currentPlayingTrack = targetTrack;
 const mySeq = ++transitionSeq;

 const ac = ensureBgmAudioContext();
 if (!ac || !bgmMasterGain) {
  notifyBgmListeners();
  return;
 }
 bgmMasterGain.gain.setValueAtTime(prefs.volume, ac.currentTime);

 // Fast path: target `.opus` stem is already decoded in memory -> immediate 1.8s crossfade!
 const alreadyDecoded = decodedStemCache.get(targetTrack);
 if (alreadyDecoded) {
  mountDecodedStemWithCrossfade(ac, targetTrack, alreadyDecoded);
  return;
 }

 // If switching from an active `.opus` stem while target stem isn't cached yet, keep outgoing stem
 // fading out over 1.8s while either target `.opus` decodes or procedural synth crossfades in.
 if (activeStemVoice) {
  fadeOutStemVoice(ac, activeStemVoice);
  activeStemVoice = null;
 }
 startProceduralSynthLoop(ac, targetTrack, hadPreviousAudio);
 notifyBgmListeners();

 // Check `ui5-art-loader` manifest (0 HTTP 404s) for mastered `.opus` stem hot-takeover
 void loadUi5ArtCatalog().then(async () => {
  if (currentPlayingTrack !== targetTrack || transitionSeq !== mySeq) return;
  const stemUrl = resolveUi5AudioTrackUrl(targetTrack);
  if (!stemUrl || !(await isUi5AssetAvailable(stemUrl))) return;
  if (currentPlayingTrack !== targetTrack || transitionSeq !== mySeq) return;

  const decoded = await loadAndDecodeStemBuffer(ac, targetTrack, stemUrl);
  if (!decoded || currentPlayingTrack !== targetTrack || transitionSeq !== mySeq) return;
  mountDecodedStemWithCrossfade(ac, targetTrack, decoded);
 });
}

export function stopStudioBgm(): void {
 stopActiveLoop();
 notifyBgmListeners();
}
