import type {ArenaPlayer} from 'oot-core';
import type {GameView} from 'oot-platform';
import {Pawn} from '../appearance-strip.js';
import {resolveAppearanceSpecByLook} from '../art/appearance.js';
import {
 isFlagshipVersion,
 parseCharacterOutfitKey,
 resolveCharacterStageArt
} from '../art/portrait-resolver.js';
import {names} from '../presentation.js';
import {resolveActorOutfitSeries} from '../ui5-domain-bridge.js';

export const rig = (player: ArenaPlayer) =>
 player.look === 'gpt_astra_star' ? player.look : player.id;

export const expression = (player: ArenaPlayer, face: string, view?: GameView) => {
 const spec = resolveAppearanceSpecByLook(player.look, player.id, view);
 if (spec.avatar.startsWith('ui5/')) return `./art/${spec.avatar}`;
 return `./art/portraits/expressions/${rig(player)}-${face}.webp`;
};

export function portrait(player: ArenaPlayer, view?: GameView): string {
 const {series: lookSeries} = parseCharacterOutfitKey(player.look);
 const activeSeries =
  lookSeries && lookSeries !== 'base'
   ? lookSeries
   : view
     ? resolveActorOutfitSeries(view, player.id)
     : lookSeries;
 return resolveCharacterStageArt(rig(player), {
  versionId: player.version,
  ...(activeSeries ? {outfitSeries: activeSeries} : {})
 }).src;
}

export function Token({player, view, face}: {player: ArenaPlayer; view: GameView; face?: string}) {
 const look = player.look;
 const spec = resolveAppearanceSpecByLook(look, player.id, view);
 const hasCustomOutfitAvatar = spec.avatar.startsWith('ui5/') || spec.avatar.includes('/academy/');
 const src =
  face && !hasCustomOutfitAvatar
   ? expression(player, face, view)
   : spec.avatar.startsWith('./')
     ? spec.avatar
     : `./art/${spec.avatar}`;
 return (
  <Pawn
   id={player.id}
   view={view}
   expression={src}
   snapshot={{look: spec.appearanceId, advanced: isFlagshipVersion(player.id, player.version)}}
  />
 );
}

export function MedalFace({
 player,
 basin,
 won,
 view
}: {
 player: ArenaPlayer;
 basin: boolean;
 won: boolean;
 view?: GameView;
}) {
 const faceKey = basin ? 'iron_basin' : won ? 'happy' : 'speechless';
 return (
  <img
   data-face={faceKey}
   src={expression(player, faceKey, view)}
   alt={names[player.id] ?? player.id}
  />
 );
}
