import {h} from 'preact';
import type {Graphics} from 'pixi.js';
import type {UniversalAccessoryId} from '../ui5-domain-bridge.js';

const INK = '#3b2314';
const INK_HEX = 0x3b2314;

/**
 * Renders any of the 16 cross-26-character universal accessories as a crisp Preact `<svg>`
 * (warm walnut ink `#3B2314` + dual-enamel fills). Never mounts an `<img>` element, so
 * M7 portrait dimension assertions (`querySelectorAll('img')`) remain 100% invariant.
 */
export function AccessorySvgBadge({
 id,
 size = 26,
 className
}: {
 id: UniversalAccessoryId;
 size?: number | undefined;
 className?: string | undefined;
}) {
 const common = {
  viewBox: '0 0 36 36',
  width: size,
  height: size,
  class: className ? `ui5-acc-svg ${className}` : 'ui5-acc-svg',
  'data-accessory-svg': id,
  'aria-hidden': 'true' as const
 };

 switch (id) {
  case 'acc-brass_glasses':
   return h(
    'svg',
    common,
    h('circle', {cx: 11, cy: 19, r: 6.2, fill: 'rgba(254,243,199,0.28)', stroke: '#d99b38', 'stroke-width': 2.2}),
    h('circle', {cx: 25, cy: 19, r: 6.2, fill: 'rgba(254,243,199,0.28)', stroke: '#d99b38', 'stroke-width': 2.2}),
    h('path', {d: 'M17.2 19h1.6M4.8 18.5 2.5 17M31.2 18.5 33.5 17', stroke: INK, 'stroke-width': 1.8, 'stroke-linecap': 'round'})
   );
  case 'acc-pixel_shades':
   return h(
    'svg',
    common,
    h('rect', {x: 4, y: 14, width: 12, height: 8, rx: 1, fill: '#1e293b', stroke: INK, 'stroke-width': 1.8}),
    h('rect', {x: 20, y: 14, width: 12, height: 8, rx: 1, fill: '#1e293b', stroke: INK, 'stroke-width': 1.8}),
    h('rect', {x: 16, y: 15, width: 4, height: 3, fill: '#1e293b'}),
    h('rect', {x: 6, y: 15.5, width: 3, height: 2, fill: '#f8fafc'}),
    h('rect', {x: 22, y: 15.5, width: 3, height: 2, fill: '#f8fafc'})
   );
  case 'acc-cat_headset':
   return h(
    'svg',
    common,
    h('path', {d: 'M7 22a11 11 0 0 1 22 0', fill: 'none', stroke: INK, 'stroke-width': 2.6}),
    h('polygon', {points: '8,14 11,6 15,12', fill: '#f472b6', stroke: INK, 'stroke-width': 1.6}),
    h('polygon', {points: '28,14 25,6 21,12', fill: '#f472b6', stroke: INK, 'stroke-width': 1.6}),
    h('rect', {x: 4.5, y: 19, width: 4.5, height: 8, rx: 2, fill: '#fbbf24', stroke: INK, 'stroke-width': 1.6}),
    h('rect', {x: 27, y: 19, width: 4.5, height: 8, rx: 2, fill: '#fbbf24', stroke: INK, 'stroke-width': 1.6})
   );
  case 'acc-beret_artist':
   return h(
    'svg',
    common,
    h('ellipse', {cx: 18, cy: 18, rx: 13, ry: 6.5, transform: 'rotate(-10 18 18)', fill: '#c26d3a', stroke: INK, 'stroke-width': 1.9}),
    h('path', {d: 'M17 11.5c0-2 1.5-3 2.5-3.5', fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round'}),
    h('path', {d: 'M8 21.5h19', stroke: '#f59e0b', 'stroke-width': 2})
   );
  case 'acc-academic_cap':
   return h(
    'svg',
    common,
    h('polygon', {points: '18,8 33,14.5 18,21 3,14.5', fill: '#292524', stroke: INK, 'stroke-width': 1.8}),
    h('path', {d: 'M10 17.5v5.5c2.6 2 5.3 3 8 3s5.4-1 8-3v-5.5', fill: '#44403c', stroke: INK, 'stroke-width': 1.6}),
    h('path', {d: 'M29 15v9', stroke: '#fbbf24', 'stroke-width': 2}),
    h('circle', {cx: 29, cy: 24.5, r: 1.8, fill: '#fbbf24'})
   );
  case 'acc-sleep_mask':
   return h(
    'svg',
    common,
    h('rect', {x: 5, y: 15, width: 26, height: 10, rx: 5, fill: '#6ee7b7', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 12, cy: 14, r: 3.6, fill: '#a7f3d0', stroke: INK, 'stroke-width': 1.6}),
    h('circle', {cx: 24, cy: 14, r: 3.6, fill: '#a7f3d0', stroke: INK, 'stroke-width': 1.6}),
    h('path', {d: 'M10 14.2q2 1.8 4 0M22 14.2q2 1.8 4 0', fill: 'none', stroke: INK, 'stroke-width': 1.5})
   );
  case 'acc-sprout_clip':
   return h(
    'svg',
    common,
    h('path', {d: 'M18 26V14', stroke: '#15803d', 'stroke-width': 2.2, 'stroke-linecap': 'round'}),
    h('ellipse', {cx: 13.5, cy: 12.5, rx: 5, ry: 3, transform: 'rotate(-24 13.5 12.5)', fill: '#4ade80', stroke: INK, 'stroke-width': 1.5}),
    h('ellipse', {cx: 22.8, cy: 11.8, rx: 4.8, ry: 2.8, transform: 'rotate(22 22.8 11.8)', fill: '#86efac', stroke: INK, 'stroke-width': 1.5})
   );
  case 'acc-crown_mini':
   return h(
    'svg',
    common,
    h('polygon', {points: '7,24 9,11 14.5,17 18,9 21.5,17 27,11 29,24', fill: '#fbbf24', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 18, cy: 19.5, r: 1.8, fill: '#ef4444'})
   );
  case 'acc-star_hairpin':
   return h(
    'svg',
    common,
    h('path', {d: 'M7 22 24 15', stroke: '#d97706', 'stroke-width': 2.4, 'stroke-linecap': 'round'}),
    h('polygon', {points: '24,8 25.8,12.2 30.2,12.6 26.8,15.5 27.8,19.8 24,17.5 20.2,19.8 21.2,15.5 17.8,12.6 22.2,12.2', fill: '#fde047', stroke: INK, 'stroke-width': 1.5})
   );
  case 'acc-bandaid_nose':
   return h(
    'svg',
    common,
    h('rect', {x: 9, y: 15, width: 18, height: 7, rx: 3.2, transform: 'rotate(-8 18 18.5)', fill: '#fed7aa', stroke: INK, 'stroke-width': 1.6}),
    h('rect', {x: 15, y: 15.8, width: 6, height: 5.4, rx: 1, transform: 'rotate(-8 18 18.5)', fill: '#fff7ed'})
   );
  case 'acc-coffee_mug':
   return h(
    'svg',
    common,
    h('rect', {x: 9, y: 12, width: 14, height: 15, rx: 2.6, fill: '#f59e0b', stroke: INK, 'stroke-width': 1.8}),
    h('path', {d: 'M23 15h3.2a2.8 2.8 0 0 1 0 5.6H23', fill: 'none', stroke: INK, 'stroke-width': 1.8}),
    h('path', {d: 'M13 9c0-1.5 1.5-2 1.5-3.5M18 9c0-1.5 1.5-2 1.5-3.5', fill: 'none', stroke: '#92400e', 'stroke-width': 1.5, 'stroke-linecap': 'round'})
   );
  case 'acc-boba_tea':
   return h(
    'svg',
    common,
    h('path', {d: 'M18 5 15 12', stroke: '#be123c', 'stroke-width': 2.6, 'stroke-linecap': 'round'}),
    h('polygon', {points: '10,12 26,12 23.8,28 12.2,28', fill: '#fde68a', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 15, cy: 24.5, r: 1.5, fill: INK}),
    h('circle', {cx: 18.5, cy: 25.2, r: 1.5, fill: INK}),
    h('circle', {cx: 21.5, cy: 24.2, r: 1.5, fill: INK})
   );
  case 'acc-fountain_pen':
   return h(
    'svg',
    common,
    h('path', {d: 'm25 7 4 4-13 13-6 2 2-6Z', fill: '#92400e', stroke: INK, 'stroke-width': 1.8}),
    h('polygon', {points: '10,26 14,24 12,22', fill: '#fbbf24'})
   );
  case 'acc-mech_keeb':
   return h(
    'svg',
    common,
    h('rect', {x: 5, y: 13, width: 26, height: 12, rx: 2.5, fill: '#e7e5e4', stroke: INK, 'stroke-width': 1.8}),
    h('rect', {x: 8, y: 16, width: 4, height: 3, rx: 0.6, fill: '#f59e0b'}),
    h('rect', {x: 13.5, y: 16, width: 9, height: 3, rx: 0.6, fill: '#fafaf9'}),
    h('rect', {x: 24, y: 16, width: 4, height: 3, rx: 0.6, fill: '#38bdf8'}),
    h('rect', {x: 11, y: 20.5, width: 14, height: 2.5, rx: 0.6, fill: '#d6d3d1'})
   );
  case 'acc-rubber_duck':
   return h(
    'svg',
    common,
    h('ellipse', {cx: 18, cy: 22, rx: 9.5, ry: 6, fill: '#fde047', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 14.5, cy: 13.5, r: 5, fill: '#fde047', stroke: INK, 'stroke-width': 1.8}),
    h('polygon', {points: '9.5,13 6,14.5 9.8,15.8', fill: '#f97316', stroke: INK, 'stroke-width': 1.2}),
    h('circle', {cx: 13.5, cy: 12.6, r: 1.1, fill: INK})
   );
  case 'acc-cat_paw_fan':
   return h(
    'svg',
    common,
    h('circle', {cx: 18, cy: 14.5, r: 7.5, fill: '#fbcfe8', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 18, cy: 15.2, r: 2.6, fill: '#f472b6'}),
    h('circle', {cx: 15, cy: 11.8, r: 1.3, fill: '#f472b6'}),
    h('circle', {cx: 18, cy: 10.8, r: 1.3, fill: '#f472b6'}),
    h('circle', {cx: 21, cy: 11.8, r: 1.3, fill: '#f472b6'}),
    h('rect', {x: 16, y: 22, width: 4, height: 7.5, rx: 2, fill: '#fff1f2', stroke: INK, 'stroke-width': 1.6})
   );
 }
}

/**
 * Draws the equipped universal accessory onto a Pixi `Graphics` node at local `(0, 0)`
 * inside `MapleChibiRig` `L3 AccessoryLayer`.
 */
export function drawProceduralAccessoryPixi(
 gfx: Graphics,
 id: UniversalAccessoryId | null,
 scale = 1
): void {
 gfx.clear();
 if (!id) {
  gfx.visible = false;
  return;
 }
 gfx.visible = true;
 const s = scale;

 switch (id) {
  case 'acc-brass_glasses':
   gfx
    .circle(-7 * s, 0, 4.8 * s)
    .fill({color: 0xfef3c7, alpha: 0.22})
    .stroke({color: 0xd99b38, width: 1.8 * s})
    .circle(7 * s, 0, 4.8 * s)
    .fill({color: 0xfef3c7, alpha: 0.22})
    .stroke({color: 0xd99b38, width: 1.8 * s})
    .moveTo(-2.2 * s, 0)
    .lineTo(2.2 * s, 0)
    .stroke({color: INK_HEX, width: 1.5 * s});
   break;
  case 'acc-pixel_shades':
   gfx
    .rect(-12 * s, -3.5 * s, 10 * s, 6.5 * s)
    .fill(0x1e293b)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .rect(2 * s, -3.5 * s, 10 * s, 6.5 * s)
    .fill(0x1e293b)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .rect(-2 * s, -2.5 * s, 4 * s, 2.4 * s)
    .fill(0x1e293b)
    .rect(-10 * s, -2 * s, 2.6 * s, 1.6 * s)
    .fill(0xf8fafc)
    .rect(4 * s, -2 * s, 2.6 * s, 1.6 * s)
    .fill(0xf8fafc);
   break;
  case 'acc-cat_headset':
   gfx
    .poly([-11 * s, 2 * s, -8 * s, -8 * s, -4 * s, -1 * s])
    .fill(0xf472b6)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .poly([11 * s, 2 * s, 8 * s, -8 * s, 4 * s, -1 * s])
    .fill(0xf472b6)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .arc(0, 6 * s, 12 * s, Math.PI * 1.1, Math.PI * 1.9)
    .stroke({color: INK_HEX, width: 2.2 * s});
   break;
  case 'acc-beret_artist':
   gfx
    .ellipse(0, -2 * s, 12 * s, 5.5 * s)
    .fill(0xc26d3a)
    .stroke({color: INK_HEX, width: 1.6 * s})
    .moveTo(0, -7.5 * s)
    .lineTo(2 * s, -10 * s)
    .stroke({color: INK_HEX, width: 1.6 * s});
   break;
  case 'acc-academic_cap':
   gfx
    .poly([0, -10 * s, 14 * s, -4 * s, 0, 2 * s, -14 * s, -4 * s])
    .fill(0x292524)
    .stroke({color: INK_HEX, width: 1.5 * s})
    .moveTo(11 * s, -3 * s)
    .lineTo(11 * s, 5 * s)
    .stroke({color: 0xfbbf24, width: 1.8 * s})
    .circle(11 * s, 5.5 * s, 1.8 * s)
    .fill(0xfbbf24);
   break;
  case 'acc-sleep_mask':
   gfx
    .roundRect(-11 * s, -5 * s, 22 * s, 8 * s, 4 * s)
    .fill(0x6ee7b7)
    .stroke({color: INK_HEX, width: 1.5 * s})
    .circle(-5 * s, -5.5 * s, 3 * s)
    .fill(0xa7f3d0)
    .stroke({color: INK_HEX, width: 1.3 * s})
    .circle(5 * s, -5.5 * s, 3 * s)
    .fill(0xa7f3d0)
    .stroke({color: INK_HEX, width: 1.3 * s});
   break;
  case 'acc-sprout_clip':
   gfx
    .moveTo(0, 2 * s)
    .lineTo(0, -8 * s)
    .stroke({color: 0x15803d, width: 2 * s})
    .ellipse(-4.2 * s, -9.2 * s, 4.4 * s, 2.4 * s)
    .fill(0x4ade80)
    .stroke({color: INK_HEX, width: 1.2 * s})
    .ellipse(4.2 * s, -9.5 * s, 4.2 * s, 2.3 * s)
    .fill(0x86efac)
    .stroke({color: INK_HEX, width: 1.2 * s});
   break;
  case 'acc-crown_mini':
   gfx
    .poly([-9 * s, 1 * s, -7.5 * s, -9 * s, -3 * s, -4 * s, 0, -11 * s, 3 * s, -4 * s, 7.5 * s, -9 * s, 9 * s, 1 * s])
    .fill(0xfbbf24)
    .stroke({color: INK_HEX, width: 1.5 * s})
    .circle(0, -2 * s, 1.6 * s)
    .fill(0xef4444);
   break;
  case 'acc-star_hairpin':
   gfx
    .moveTo(-8 * s, 2 * s)
    .lineTo(5 * s, -3 * s)
    .stroke({color: 0xd97706, width: 2 * s})
    .circle(6 * s, -3.5 * s, 4.2 * s)
    .fill(0xfde047)
    .stroke({color: INK_HEX, width: 1.3 * s});
   break;
  case 'acc-bandaid_nose':
   gfx
    .roundRect(-6.5 * s, -2 * s, 13 * s, 4.8 * s, 2.2 * s)
    .fill(0xfed7aa)
    .stroke({color: INK_HEX, width: 1.3 * s})
    .rect(-2.2 * s, -1.6 * s, 4.4 * s, 4 * s)
    .fill(0xfff7ed);
   break;
  case 'acc-coffee_mug':
   gfx
    .roundRect(-5 * s, -6 * s, 10 * s, 11 * s, 2 * s)
    .fill(0xf59e0b)
    .stroke({color: INK_HEX, width: 1.5 * s})
    .circle(6 * s, -0.5 * s, 2.6 * s)
    .stroke({color: INK_HEX, width: 1.5 * s});
   break;
  case 'acc-boba_tea':
   gfx
    .moveTo(1 * s, -11 * s)
    .lineTo(-1 * s, -5 * s)
    .stroke({color: 0xbe123c, width: 2.2 * s})
    .poly([-5.5 * s, -5 * s, 5.5 * s, -5 * s, 4.2 * s, 7 * s, -4.2 * s, 7 * s])
    .fill(0xfde68a)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(-1.8 * s, 4.5 * s, 1.1 * s)
    .fill(INK_HEX)
    .circle(1.6 * s, 4.8 * s, 1.1 * s)
    .fill(INK_HEX);
   break;
  case 'acc-fountain_pen':
   gfx
    .poly([5 * s, -7 * s, 8 * s, -4 * s, -3 * s, 7 * s, -7 * s, 8 * s, -6 * s, 4 * s])
    .fill(0x92400e)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(-6 * s, 7 * s, 1.4 * s)
    .fill(0xfbbf24);
   break;
  case 'acc-mech_keeb':
   gfx
    .roundRect(-9 * s, -4 * s, 18 * s, 8.5 * s, 2 * s)
    .fill(0xe7e5e4)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .rect(-6.5 * s, -2 * s, 3 * s, 2 * s)
    .fill(0xf59e0b)
    .rect(-2.5 * s, -2 * s, 6 * s, 2 * s)
    .fill(0xfafaf9)
    .rect(4.5 * s, -2 * s, 2.5 * s, 2 * s)
    .fill(0x38bdf8);
   break;
  case 'acc-rubber_duck':
   gfx
    .ellipse(0, -1 * s, 7 * s, 4.5 * s)
    .fill(0xfde047)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(-2.8 * s, -7 * s, 3.8 * s)
    .fill(0xfde047)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .poly([-6.5 * s, -7.2 * s, -9.2 * s, -6.2 * s, -6.3 * s, -5.2 * s])
    .fill(0xf97316);
   break;
  case 'acc-cat_paw_fan':
   gfx
    .circle(0, -4 * s, 5.6 * s)
    .fill(0xfbcfe8)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(0, -3.5 * s, 2.1 * s)
    .fill(0xf472b6)
    .roundRect(-1.6 * s, 1.5 * s, 3.2 * s, 6 * s, 1.5 * s)
    .fill(0xfff1f2)
    .stroke({color: INK_HEX, width: 1.3 * s});
   break;
 }
}
