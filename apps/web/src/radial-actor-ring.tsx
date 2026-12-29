import { useEffect, useState } from 'preact/hooks';
import type { Command } from 'oot-core';
import type { ActivityPreview, GameView } from 'oot-platform';
import type { GiftDef, LivingContent, LivingView } from './living-adapter.js';
import type { ActorHeadAnchor } from './office-scene.js';
import { partnerAvailability } from './partner-state.js';
import { names } from './presentation.js';
import { buildTipText } from './tooltip-copy.js';
import { describeActivityPreview } from './experience-adapter.js';
import { GameGlyph } from './game-glyphs.js';

/**
 * Petit Planet / 星布谷地–inspired 3-icon in-place Radial Actor Ring (Chat / Bento / Stage).
 * Zero permanent button text — full cost & gain breakdown lives inside `SmartTooltip`.
 */
export function RadialActorRing({
 actorId,
 view,
 english,
 locked,
 anchors,
 livingCatalog,
 livingView,
 previewActivity,
 onChat,
 onMeal,
 onGift,
 onOpenStage,
 onClose
}: {
 actorId: string | null;
 view: GameView;
 english: boolean;
 locked: boolean;
 anchors: { subscribe: (fn: (m: Record<string, ActorHeadAnchor>) => void) => () => void; read: () => Record<string, ActorHeadAnchor> };
 livingCatalog: LivingContent;
 livingView: LivingView;
 previewActivity?: ((cmd: Command) => ActivityPreview) | undefined;
 onChat: (actorId: string) => void;
 onMeal: (actorId: string) => void;
 onGift: (actorId: string, gift: GiftDef) => void;
 onOpenStage: (actorId: string) => void;
 onClose: () => void;
}) {
 const [headMap, setHeadMap] = useState<Record<string, ActorHeadAnchor>>(() => anchors.read());
 useEffect(() => anchors.subscribe(setHeadMap), [anchors]);

 useEffect(() => {
  if (!actorId) return;
  const onKey = (e: KeyboardEvent) => {
   if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    onClose();
   }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
 }, [actorId, onClose]);

 if (!actorId) return null;
 const actor = view.actors.find(a => a.id === actorId);
 if (!actor) return null;
 const anchor = headMap[actorId];
 const tr = (zh: string, en: string) => (english ? en : zh);
 const p = view.campaign!;
 const { sameScene, lifeBusy } = partnerAvailability(view, actor, locked);
 const actorName = names[actorId] ?? actorId;

 const canDirectMeal = ['canteen', 'library'].includes(p.scene);
 const giftedIds = livingView.gifted[actorId] ?? [];
 const quickGift =
  livingCatalog.gifts.find(g => !giftedIds.includes(g.id) && g.id === 'rice-bento') ??
  livingCatalog.gifts.find(g => !giftedIds.includes(g.id)) ??
  livingCatalog.gifts[0];

 const chatPreview = previewActivity ? describeActivityPreview(previewActivity({ type: 'campaign', action: 'chat', id: actorId }), english) : null;
 const mealPreview =
  canDirectMeal && previewActivity
   ? describeActivityPreview(previewActivity({ type: 'campaign', action: 'meal', id: actorId }), english)
   : null;

 const canChat = !locked && !lifeBusy && sameScene;
 const canTreat = canDirectMeal
  ? !locked && !lifeBusy && sameScene && view.cash >= 30
  : !!quickGift && !locked && !lifeBusy && sameScene && !giftedIds.includes(quickGift.id) && view.cash >= quickGift.cost;

 const cx = anchor?.visible ? Math.max(132, Math.min(window.innerWidth - 132, anchor.x)) : Math.round(window.innerWidth * 0.46);
 const cy = anchor?.visible ? Math.max(122, Math.min(window.innerHeight - 138, anchor.y - 8)) : Math.round(window.innerHeight * 0.48);

 return (
  <div class="ui3-radial-backdrop" onClick={onClose}>
   <div
    class="ui3-radial-ring"
    role="toolbar"
    aria-label={`${actorName} ${tr('快捷互动', 'Quick actions')}`}
    style={{ left: `${cx}px`, top: `${cy}px` }}
    onClick={e => e.stopPropagation()}
   >
    <span class="ui4-radial-actor-pill" aria-hidden="true">{actorName}</span>
    <button
     type="button"
     class="ui3-radial-btn is-chat"
     disabled={!canChat}
     aria-label={`${actorName} · ${tr('日常寒暄', 'Daily chat')}`}
     data-tip={buildTipText({
      title: `${actorName} · ${tr('日常寒暄', 'Daily chat')}`,
      tag: tr('免费', 'Free'),
      lines: [
       `${tr('心情', 'Mood')}: +5 · ${tr('好感', 'Affinity')}: +3`,
       `${tr('压力', 'Stress')}: -10`,
       chatPreview?.skipsNightRecovery ? tr('⚠️ 深夜互动将跳过今晚睡眠恢复', '⚠️ Night action skips sleep') : null
      ],
      note: !canChat ? tr('伙伴当前忙碌或正在执勤中', 'Teammate is currently busy or on shift') : undefined
     })}
     onClick={() => {
      onClose();
      onChat(actorId);
     }}
    >
     <GameGlyph name="chat-letter" size={20} />
     <small class="ui4-radial-label">{tr('寒暄', 'Chat')}</small>
    </button>

    <button
     type="button"
     class="ui3-radial-btn is-treat"
     disabled={!canTreat}
     aria-label={`${actorName} · ${canDirectMeal ? tr('请吃招牌餐', 'Treat meal') : tr('赠送心意餐礼', 'Send treat gift')}`}
     data-tip={
      canDirectMeal
       ? buildTipText({
          title: `${actorName} · ${tr('请吃招牌热餐', 'Signature hot meal')}`,
          tag: '¥30',
          lines: [
           `⚡ ${tr('精力', 'Energy')}: +25 · 😊 ${tr('心情', 'Mood')}: +10`,
           `${tr('饥饿', 'Hunger')}: -60 · ${tr('压力', 'Stress')}: -8`,
           mealPreview?.skipsNightRecovery ? tr('⚠️ 深夜聚餐将跳过睡眠', '⚠️ Night meal skips sleep') : null
          ],
          note: !canTreat
           ? view.cash < 30
             ? tr('现金不足 ¥30', 'Needs ¥30 cash')
             : tr('伙伴当前忙碌中', 'Teammate is currently busy')
           : tr('📸 触发拍立得定格两连拍合照！', '📸 Triggers Polaroid two-shot snapshot!')
         })
       : buildTipText({
          title: `${actorName} · ${quickGift ? tr(quickGift.name, quickGift.nameEn) : tr('心意便当', 'Bento gift')}`,
          tag: quickGift ? `¥${quickGift.cost}` : '¥45',
          lines: [
           `😊 ${tr('心情', 'Mood')}: +8~+16 · ❤️ ${tr('好感', 'Affinity')}: +4~+10`,
           tr('工坊内可直接投喂心意礼（食堂/图书馆可请 ¥30 热餐）', 'Gift directly in workshop (visit Canteen/Library for ¥30 meal)')
          ],
          note: !canTreat
           ? quickGift && giftedIds.includes(quickGift.id)
             ? tr('全部心意礼已送齐，前往食堂可请热餐', 'All gifts given — visit Canteen for a meal')
             : tr('伙伴忙碌或现金不足', 'Teammate busy or insufficient cash')
           : tr('📸 触发拍立得定格纪念照！', '📸 Triggers Polaroid snapshot!')
         })
     }
     onClick={() => {
      onClose();
      if (canDirectMeal) onMeal(actorId);
      else if (quickGift) onGift(actorId, quickGift);
     }}
    >
     <GameGlyph name="bento" size={20} />
     <small class="ui4-radial-label">{canDirectMeal ? tr('热餐', 'Meal') : tr('心意', 'Gift')}</small>
    </button>

    <button
     type="button"
     class="ui3-radial-btn is-stage"
     aria-label={`${actorName} · ${tr('角色破框舞台', 'Character stage')}`}
     data-tip={buildTipText({
      title: `${actorName} · ${tr('55% 破框角色舞台', 'Character stage')}`,
      lines: [
       `⚡ ${actor.energy} · 😊 ${actor.mood} · 🧠 ${actor.load}`,
       tr('查看高清双档立绘、镶嵌 M7 工具卡匣与专属故事', 'View full portrait, equip M7 harness & read stories')
      ]
     })}
     onClick={() => {
      onClose();
      onOpenStage(actorId);
     }}
    >
     <GameGlyph name="stage-prism" size={20} />
     <small class="ui4-radial-label">{tr('档案', 'Stage')}</small>
    </button>
   </div>
  </div>
 );
}
