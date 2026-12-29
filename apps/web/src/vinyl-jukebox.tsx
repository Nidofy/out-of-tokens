import {useEffect, useState} from 'preact/hooks';
import type {Command} from 'oot-core';
import type {GameView} from 'oot-platform';
import {
 BGM_TRACK_CATALOG,
 readBgmPrefs,
 resolveContextualBgmTrack,
 subscribeBgmState,
 syncStudioBgm,
 writeBgmPrefs
} from './audio-bgm.js';
import {Dialog} from './dialog.js';
import {UI5_VINYL_LINER_NOTES} from './narrative/ui5-soul-pack.js';
import {GameGlyph} from './game-glyphs.js';
import {
 VINYL_TRACK_IDS,
 dispatchDecorTheme,
 resolveEffectiveVinylTrack,
 useUi5WardrobeRevision,
 type VinylTrackId
} from './ui5-domain-bridge.js';

export function VinylJukeboxModal({
 open,
 view,
 english,
 still,
 metroOpen = false,
 send,
 close,
 returnFocus
}: {
 open: boolean;
 view: GameView;
 english: boolean;
 still: boolean;
 metroOpen?: boolean;
 send: (cmd: Command) => Promise<boolean>;
 close: () => void;
 returnFocus?: () => HTMLElement | null;
}) {
 useUi5WardrobeRevision();
 const [, setBgmRev] = useState(0);
 useEffect(() => subscribeBgmState(() => setBgmRev(n => n + 1)), []);

 if (!open) return null;
 const tr = (zh: string, en: string) => (english ? en : zh);
 const prefs = readBgmPrefs();
 const selectedTrack = resolveEffectiveVinylTrack(view);
 const activeConcrete = resolveContextualBgmTrack(view, selectedTrack, metroOpen);
 const activeSpec = BGM_TRACK_CATALOG[activeConcrete];
 const liner = UI5_VINYL_LINER_NOTES.find(n => n.trackId === activeConcrete);
 const spinning = prefs.enabled && !still;

 const handleTogglePlay = () => {
  const nextEnabled = !prefs.enabled;
  writeBgmPrefs({enabled: nextEnabled});
  syncStudioBgm({view, preferredTrack: selectedTrack, metroOpen});
 };

 const handleSelectTrack = async (trackId: VinylTrackId) => {
  await dispatchDecorTheme(view, send, {vinylTrack: trackId});
  if (!prefs.enabled) {
   writeBgmPrefs({enabled: true});
  }
  syncStudioBgm({view, preferredTrack: trackId, metroOpen});
 };

 return (
  <Dialog
   english={english}
   system
   className="ui5-jukebox-dialog"
   title={tr('工坊角落 · 黑胶点唱机', 'Studio Corner · Lo-Fi Vinyl Jukebox')}
   close={close}
   {...(returnFocus ? {returnFocus} : {})}
  >
   <div class="ui5-jukebox-shell" data-playing={prefs.enabled ? 'true' : 'false'}>
    <div class="ui5-turntable-stage">
     <div
      class={`ui5-vinyl-disc${spinning ? ' is-spinning' : ''}`}
      style={{'--vinyl-label': activeSpec.labelColor, '--vinyl-sleeve': activeSpec.sleeveColor} as Record<string, string>}
      aria-hidden="true"
     >
      <div class="ui5-vinyl-grooves" />
      <div class="ui5-vinyl-label">
       <span>{activeSpec.bpm}</span>
      </div>
     </div>
     <div class={`ui5-tonearm${prefs.enabled ? ' is-engaged' : ''}`} aria-hidden="true" />

     <div class="ui5-now-playing">
      <small>{selectedTrack === 'auto' ? tr('自动随昼夜/街区流转', 'Auto Day/Night & Metro Flow') : tr('手动锁曲播放', 'Locked Vinyl Selection')}</small>
      <strong>{tr(activeSpec.titleZh, activeSpec.titleEn)}</strong>
      <span>{tr(activeSpec.subtitleZh, activeSpec.subtitleEn)}</span>
      {liner && (
       <aside class="ui5-liner-notes" data-liner-track={liner.trackId}>
        <b>{tr(liner.titleZh, liner.titleEn)}</b>
        <p>{tr(liner.noteZh, liner.noteEn)}</p>
        <small>
         {tr('推荐收听：', 'Best for: ')}
         {tr(liner.listenWhenZh, liner.listenWhenEn)}
        </small>
       </aside>
      )}

      <div class="ui5-jukebox-transport">
       <button
        type="button"
        class="primary"
        data-jukebox-play
        aria-pressed={prefs.enabled}
        onClick={handleTogglePlay}
       >
        <GameGlyph name="vinyl" size={16} />{' '}
        <span>{prefs.enabled ? tr('暂停唱机', 'Pause Vinyl') : tr('落针播放', 'Drop Needle')}</span>
       </button>

       <div class="ui5-volume-pills" role="group" aria-label={tr('唱机音量', 'Turntable volume')}>
        {([
         [0.3, tr('轻柔', 'Soft')],
         [0.6, tr('适中', 'Warm')],
         [0.9, tr('饱满', 'Full')]
        ] as const).map(([vol, label]) => (
         <button
          key={vol}
          type="button"
          aria-pressed={Math.abs(prefs.volume - vol) < 0.16}
          onClick={() => {
           writeBgmPrefs({volume: vol});
           syncStudioBgm({view, preferredTrack: selectedTrack, metroOpen});
          }}
         >
          {label}
         </button>
        ))}
       </div>
      </div>
     </div>
    </div>

    <div class="ui5-vinyl-crate" role="radiogroup" aria-label={tr('选择黑胶唱片', 'Choose vinyl record')}>
     {VINYL_TRACK_IDS.map(id => {
      const isAuto = id === 'auto';
      const spec = isAuto ? activeSpec : BGM_TRACK_CATALOG[id];
      const active = selectedTrack === id;
      return (
       <button
        key={id}
        type="button"
        role="radio"
        aria-checked={active}
        data-vinyl-track={id}
        class={`ui5-vinyl-sleeve${active ? ' is-selected' : ''}`}
        style={{'--sleeve-accent': spec.sleeveColor} as Record<string, string>}
        onClick={() => void handleSelectTrack(id)}
       >
        <span class="ui5-sleeve-spine" aria-hidden="true">
         <GameGlyph name={isAuto ? 'sparkle' : 'music-note'} size={15} />
        </span>
        <span class="ui5-sleeve-copy">
         <b>
          {isAuto
           ? tr('自动随景编曲（推荐）', 'Auto Dynamic Score')
           : tr(spec.titleZh, spec.titleEn)}
         </b>
         <small>
          {isAuto
           ? tr('随晨昏、算力城与 429 危机平滑切曲', 'Crossfades with Day/Night, Metro & 429 Alert')
           : tr(spec.subtitleZh, spec.subtitleEn)}
         </small>
        </span>
       </button>
      );
     })}
    </div>
   </div>
  </Dialog>
 );
}
