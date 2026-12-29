import {h} from 'preact';
import type {Graphics} from 'pixi.js';
import type {UniversalAccessoryId} from '../ui5-domain-bridge.js';

const INK = '#3b2314';
const INK_HEX = 0x3b2314;
const GOLD = '#d4a72c';
const GOLD_HEX = 0xd4a72c;

function starPoints(cx: number, cy: number, outer: number, inner: number): number[] {
 const pts: number[] = [];
 for (let i = 0; i < 10; i++) {
  const r = i % 2 === 0 ? outer : inner;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  pts.push(cx + r * Math.cos(a), cy + r * Math.sin(a));
 }
 return pts;
}

function starSvg(cx: number, cy: number, outer: number, inner: number): string {
 const p = starPoints(cx, cy, outer, inner);
 const out: string[] = [];
 for (let i = 0; i < p.length; i += 2) out.push(`${p[i]!.toFixed(2)},${p[i + 1]!.toFixed(2)}`);
 return out.join(' ');
}

function rotatedEllipse(cx: number, cy: number, rx: number, ry: number, deg: number, steps = 28): number[] {
 const t = (deg * Math.PI) / 180;
 const pts: number[] = [];
 for (let i = 0; i < steps; i++) {
  const a = (i / steps) * Math.PI * 2;
  const x = rx * Math.cos(a);
  const y = ry * Math.sin(a);
  pts.push(cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t));
 }
 return pts;
}

const SAKURA_PETALS: readonly (readonly [number, number])[] = [
 [0, -3.4],
 [3.23, -1.05],
 [2.0, 2.75],
 [-2.0, 2.75],
 [-3.23, -1.05]
];
const JADE_HORN_L = 'M12.5 26 C10.2 20.5 7.6 14.2 10.4 7.4 C13 12.6 15.3 18.4 16.4 25.2 Z';
const JADE_HORN_R = 'M23.5 26 C25.8 20.5 28.4 14.2 25.6 7.4 C23 12.6 20.7 18.4 19.6 25.2 Z';

/**
 * Renders any of the 16 kernel-authoritative universal accessories as a crisp Preact `<svg>`
 * (walnut ink `#3B2314` + dual-enamel fills). Never mounts an `<img>` element.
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
  case 'acc_bluelight_glasses':
   return h(
    'svg',
    common,
    h('circle', {cx: 11, cy: 19, r: 6.2, fill: 'rgba(251,191,36,0.24)', stroke: '#d99b38', 'stroke-width': 2.2}),
    h('circle', {cx: 25, cy: 19, r: 6.2, fill: 'rgba(251,191,36,0.24)', stroke: '#d99b38', 'stroke-width': 2.2}),
    h('path', {d: 'M17.2 19h1.6M4.8 18.5 2.5 17M31.2 18.5 33.5 17', stroke: INK, 'stroke-width': 1.8, 'stroke-linecap': 'round'})
   );
  case 'acc_pixel_shades':
   return h(
    'svg',
    common,
    h('rect', {x: 4, y: 14, width: 12, height: 8, rx: 1, fill: '#1e293b', stroke: INK, 'stroke-width': 1.8}),
    h('rect', {x: 20, y: 14, width: 12, height: 8, rx: 1, fill: '#1e293b', stroke: INK, 'stroke-width': 1.8}),
    h('rect', {x: 16, y: 15, width: 4, height: 3, fill: '#1e293b'}),
    h('rect', {x: 6, y: 15.5, width: 3, height: 2, fill: '#f8fafc'}),
    h('rect', {x: 22, y: 15.5, width: 3, height: 2, fill: '#f8fafc'})
   );
  case 'acc_cat_headphones':
   return h(
    'svg',
    common,
    h('path', {d: 'M7 22a11 11 0 0 1 22 0', fill: 'none', stroke: INK, 'stroke-width': 2.6}),
    h('polygon', {points: '8,14 11,6 15,12', fill: '#f472b6', stroke: INK, 'stroke-width': 1.6}),
    h('polygon', {points: '28,14 25,6 21,12', fill: '#f472b6', stroke: INK, 'stroke-width': 1.6}),
    h('rect', {x: 4.5, y: 19, width: 4.5, height: 8, rx: 2, fill: '#fbbf24', stroke: INK, 'stroke-width': 1.6}),
    h('rect', {x: 27, y: 19, width: 4.5, height: 8, rx: 2, fill: '#fbbf24', stroke: INK, 'stroke-width': 1.6})
   );
  case 'acc_cooling_patch':
   return h(
    'svg',
    common,
    h('rect', {x: 8, y: 14, width: 20, height: 8, rx: 3.5, transform: 'rotate(-8 18 18)', fill: '#bae6fd', stroke: INK, 'stroke-width': 1.6}),
    h('rect', {x: 14.5, y: 15, width: 7, height: 6, rx: 1.2, transform: 'rotate(-8 18 18)', fill: '#f0f9ff'}),
    h('path', {d: 'M18 15.6v4.8M15.9 18h4.2', transform: 'rotate(-8 18 18)', stroke: '#38bdf8', 'stroke-width': 1.2, 'stroke-linecap': 'round'})
   );
  case 'acc_duck_clip':
   return h(
    'svg',
    common,
    h('rect', {x: 8, y: 28, width: 20, height: 3, rx: 1.5, fill: '#94a3b8', stroke: INK, 'stroke-width': 1.2}),
    h('ellipse', {cx: 18, cy: 21, rx: 9.5, ry: 6, fill: '#fde047', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 14.5, cy: 12.5, r: 5, fill: '#fde047', stroke: INK, 'stroke-width': 1.8}),
    h('polygon', {points: '9.5,12 6,13.5 9.8,14.8', fill: '#f97316', stroke: INK, 'stroke-width': 1.2}),
    h('circle', {cx: 13.5, cy: 11.6, r: 1.1, fill: INK})
   );
  case 'acc_champion_crown':
   return h(
    'svg',
    common,
    h('polygon', {points: '7,24 9,11 14.5,17 18,9 21.5,17 27,11 29,24', fill: '#fbbf24', stroke: INK, 'stroke-width': 1.8}),
    h('rect', {x: 7, y: 24, width: 22, height: 3.2, rx: 1, fill: '#f59e0b', stroke: INK, 'stroke-width': 1.4}),
    h('circle', {cx: 18, cy: 19.5, r: 1.8, fill: '#ef4444'}),
    h('circle', {cx: 11.5, cy: 21, r: 1.2, fill: '#38bdf8'}),
    h('circle', {cx: 24.5, cy: 21, r: 1.2, fill: '#38bdf8'})
   );
  case 'acc_jade_mini_horn':
   // Mutton-fat jade twin horns, double ink + gold outline, gold-wrapped bases.
   return h(
    'svg',
    common,
    h('path', {d: JADE_HORN_L, fill: 'none', stroke: INK, 'stroke-width': 3.4, 'stroke-linejoin': 'round'}),
    h('path', {d: JADE_HORN_R, fill: 'none', stroke: INK, 'stroke-width': 3.4, 'stroke-linejoin': 'round'}),
    h('path', {d: JADE_HORN_L, fill: '#f0fdf4', stroke: GOLD, 'stroke-width': 1.2}),
    h('path', {d: JADE_HORN_R, fill: '#f0fdf4', stroke: GOLD, 'stroke-width': 1.2}),
    h('path', {d: 'M11.2 13.2c1 .8 2.2 4.2 2.6 7', fill: 'none', stroke: '#bbf7d0', 'stroke-width': 1.1, 'stroke-linecap': 'round'}),
    h('path', {d: 'M24.8 13.2c-1 .8-2.2 4.2-2.6 7', fill: 'none', stroke: '#bbf7d0', 'stroke-width': 1.1, 'stroke-linecap': 'round'}),
    h('path', {d: 'M11 21.2 15.4 20.2M11.8 23.6 16 22.7M25 21.2 20.6 20.2M24.2 23.6 20 22.7', stroke: GOLD, 'stroke-width': 1.6, 'stroke-linecap': 'round'})
   );
  case 'acc_coffee_beret':
   return h(
    'svg',
    common,
    h('ellipse', {cx: 18, cy: 18, rx: 13, ry: 6.5, transform: 'rotate(-10 18 18)', fill: '#c26d3a', stroke: INK, 'stroke-width': 1.9}),
    h('path', {d: 'M17 11.5c0-2 1.5-3 2.5-3.5', fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round'}),
    h('path', {d: 'M8 21.5h19', stroke: '#f59e0b', 'stroke-width': 2})
   );
  case 'acc_star_monocle':
   return h(
    'svg',
    common,
    h('circle', {cx: 15, cy: 19, r: 6.8, fill: 'rgba(224,242,254,0.35)', stroke: INK, 'stroke-width': 3.2}),
    h('circle', {cx: 15, cy: 19, r: 6.8, fill: 'none', stroke: GOLD, 'stroke-width': 1.6}),
    h('path', {d: 'M21 23q4 4 2 9', fill: 'none', stroke: GOLD, 'stroke-width': 1.4, 'stroke-dasharray': '1.6 1.4'}),
    h('polygon', {points: starSvg(26, 10, 4.2, 1.8), fill: '#fde047', stroke: INK, 'stroke-width': 1})
   );
  case 'acc_sakura_pin':
   return h(
    'svg',
    common,
    h('path', {d: 'M6 27 21 16', stroke: '#a16207', 'stroke-width': 2.2, 'stroke-linecap': 'round'}),
    ...SAKURA_PETALS.map(([dx, dy], i) =>
     h('circle', {key: i, cx: 24 + dx, cy: 13 + dy, r: 3.1, fill: '#f9a8d4', stroke: INK, 'stroke-width': 1})
    ),
    h('circle', {cx: 24, cy: 13, r: 1.6, fill: '#fde047', stroke: INK, 'stroke-width': 0.8})
   );
  case 'acc_clover_sprout':
   return h(
    'svg',
    common,
    h('path', {d: 'M18 29V16', stroke: '#15803d', 'stroke-width': 2.2, 'stroke-linecap': 'round'}),
    h('circle', {cx: 18, cy: 9.4, r: 3.6, fill: '#4ade80', stroke: INK, 'stroke-width': 1.3}),
    h('circle', {cx: 21.6, cy: 13, r: 3.6, fill: '#86efac', stroke: INK, 'stroke-width': 1.3}),
    h('circle', {cx: 18, cy: 16.6, r: 3.6, fill: '#4ade80', stroke: INK, 'stroke-width': 1.3}),
    h('circle', {cx: 14.4, cy: 13, r: 3.6, fill: '#86efac', stroke: INK, 'stroke-width': 1.3}),
    h('circle', {cx: 18, cy: 13, r: 1.3, fill: '#166534'})
   );
  case 'acc_sleep_mask':
   return h(
    'svg',
    common,
    h('rect', {x: 5, y: 15, width: 26, height: 10, rx: 5, fill: '#6ee7b7', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 12, cy: 14, r: 3.6, fill: '#a7f3d0', stroke: INK, 'stroke-width': 1.6}),
    h('circle', {cx: 24, cy: 14, r: 3.6, fill: '#a7f3d0', stroke: INK, 'stroke-width': 1.6}),
    h('path', {d: 'M10 14.2q2 1.8 4 0M22 14.2q2 1.8 4 0', fill: 'none', stroke: INK, 'stroke-width': 1.5})
   );
  case 'acc_brass_badge':
   return h(
    'svg',
    common,
    h('polygon', {points: '12,20 9,31 14,28.5 16,32 18,22', fill: '#b91c1c', stroke: INK, 'stroke-width': 1.2}),
    h('polygon', {points: '24,20 27,31 22,28.5 20,32 18,22', fill: '#1d4ed8', stroke: INK, 'stroke-width': 1.2}),
    h('circle', {cx: 18, cy: 15, r: 8, fill: GOLD, stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 18, cy: 15, r: 5.4, fill: '#fde68a', stroke: '#a16207', 'stroke-width': 1}),
    h('path', {d: 'M15 15.2l2.2 2.2 4-4.2', fill: 'none', stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})
   );
  case 'acc_halo_ring':
   // Warm-gold halo tilted -8 degrees, orbited by two small stars.
   return h(
    'svg',
    common,
    h('ellipse', {cx: 18, cy: 15, rx: 12.5, ry: 4.4, transform: 'rotate(-8 18 15)', fill: 'none', stroke: INK, 'stroke-width': 4}),
    h('ellipse', {cx: 18, cy: 15, rx: 12.5, ry: 4.4, transform: 'rotate(-8 18 15)', fill: 'none', stroke: '#fbbf24', 'stroke-width': 2.2}),
    h('ellipse', {cx: 18, cy: 14.6, rx: 10.8, ry: 3.1, transform: 'rotate(-8 18 15)', fill: 'none', stroke: '#fef3c7', 'stroke-width': 0.8}),
    h('polygon', {points: starSvg(6.5, 12.5, 3, 1.3), fill: '#fde047', stroke: INK, 'stroke-width': 0.9}),
    h('polygon', {points: starSvg(29.5, 17.5, 2.6, 1.1), fill: '#fde047', stroke: INK, 'stroke-width': 0.9})
   );
  case 'acc_winter_earmuffs':
   // Red knit muffs, cream band and cream pompoms.
   return h(
    'svg',
    common,
    h('path', {d: 'M8.5 21a9.5 9.5 0 0 1 19 0', fill: 'none', stroke: INK, 'stroke-width': 4.2}),
    h('path', {d: 'M8.5 21a9.5 9.5 0 0 1 19 0', fill: 'none', stroke: '#fef3c7', 'stroke-width': 2.4}),
    h('circle', {cx: 8.5, cy: 22, r: 5.6, fill: '#dc2626', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 27.5, cy: 22, r: 5.6, fill: '#dc2626', stroke: INK, 'stroke-width': 1.8}),
    h('path', {d: 'M5.4 20.4h6.2M5.4 23.6h6.2M24.4 20.4h6.2M24.4 23.6h6.2', stroke: '#fca5a5', 'stroke-width': 1, 'stroke-linecap': 'round'}),
    h('circle', {cx: 8.5, cy: 15.8, r: 2.4, fill: '#fffbeb', stroke: INK, 'stroke-width': 1}),
    h('circle', {cx: 27.5, cy: 15.8, r: 2.4, fill: '#fffbeb', stroke: INK, 'stroke-width': 1})
   );
  case 'acc_cat_paw_pin':
   return h(
    'svg',
    common,
    h('circle', {cx: 18, cy: 18, r: 9, fill: '#fbcfe8', stroke: INK, 'stroke-width': 1.8}),
    h('circle', {cx: 18, cy: 18, r: 7, fill: 'none', stroke: '#f9a8d4', 'stroke-width': 1}),
    h('circle', {cx: 18, cy: 20.4, r: 3, fill: '#f472b6'}),
    h('circle', {cx: 14.2, cy: 15.6, r: 1.5, fill: '#f472b6'}),
    h('circle', {cx: 18, cy: 14, r: 1.5, fill: '#f472b6'}),
    h('circle', {cx: 21.8, cy: 15.6, r: 1.5, fill: '#f472b6'})
   );
 }
}

/**
 * Draws the equipped universal accessory onto a Pixi `Graphics` node at local `(0, 0)`
 * inside `MapleChibiRig` `L3 AccessoryLayer`.
 */
export function drawProceduralAccessoryPixi(gfx: Graphics, id: UniversalAccessoryId | null, scale = 1): void {
 gfx.clear();
 if (!id) {
  gfx.visible = false;
  return;
 }
 gfx.visible = true;
 const s = scale;

 switch (id) {
  case 'acc_bluelight_glasses':
   gfx
    .circle(-7 * s, 0, 4.8 * s)
    .fill({color: 0xfbbf24, alpha: 0.22})
    .stroke({color: 0xd99b38, width: 1.8 * s})
    .circle(7 * s, 0, 4.8 * s)
    .fill({color: 0xfbbf24, alpha: 0.22})
    .stroke({color: 0xd99b38, width: 1.8 * s})
    .moveTo(-2.2 * s, 0)
    .lineTo(2.2 * s, 0)
    .stroke({color: INK_HEX, width: 1.5 * s});
   break;
  case 'acc_pixel_shades':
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
  case 'acc_cat_headphones':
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
  case 'acc_cooling_patch':
   gfx
    .roundRect(-7.5 * s, -2.5 * s, 15 * s, 5.5 * s, 2.4 * s)
    .fill(0xbae6fd)
    .stroke({color: INK_HEX, width: 1.3 * s})
    .rect(-2.4 * s, -1.8 * s, 4.8 * s, 4.2 * s)
    .fill(0xf0f9ff);
   break;
  case 'acc_duck_clip':
   gfx
    .roundRect(-7 * s, 3.5 * s, 14 * s, 2.4 * s, 1 * s)
    .fill(0x94a3b8)
    .ellipse(0, -1 * s, 7 * s, 4.5 * s)
    .fill(0xfde047)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(-2.8 * s, -7 * s, 3.8 * s)
    .fill(0xfde047)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .poly([-6.5 * s, -7.2 * s, -9.2 * s, -6.2 * s, -6.3 * s, -5.2 * s])
    .fill(0xf97316);
   break;
  case 'acc_champion_crown':
   gfx
    .poly([-9 * s, 1 * s, -7.5 * s, -9 * s, -3 * s, -4 * s, 0, -11 * s, 3 * s, -4 * s, 7.5 * s, -9 * s, 9 * s, 1 * s])
    .fill(0xfbbf24)
    .stroke({color: INK_HEX, width: 1.5 * s})
    .circle(0, -2 * s, 1.6 * s)
    .fill(0xef4444);
   break;
  case 'acc_jade_mini_horn': {
   const left = [-5 * s, 2 * s, -8.5 * s, -4.5 * s, -7.2 * s, -11.5 * s, -4 * s, -6 * s, -2.6 * s, 1.6 * s];
   const right = [5 * s, 2 * s, 8.5 * s, -4.5 * s, 7.2 * s, -11.5 * s, 4 * s, -6 * s, 2.6 * s, 1.6 * s];
   gfx
    .poly(left)
    .stroke({color: INK_HEX, width: 2.6 * s})
    .poly(right)
    .stroke({color: INK_HEX, width: 2.6 * s})
    .poly(left)
    .fill(0xf0fdf4)
    .stroke({color: GOLD_HEX, width: 1 * s})
    .poly(right)
    .fill(0xf0fdf4)
    .stroke({color: GOLD_HEX, width: 1 * s})
    .moveTo(-7.6 * s, -2 * s)
    .lineTo(-3.4 * s, -2.6 * s)
    .moveTo(7.6 * s, -2 * s)
    .lineTo(3.4 * s, -2.6 * s)
    .stroke({color: GOLD_HEX, width: 1.3 * s});
   break;
  }
  case 'acc_coffee_beret':
   gfx
    .ellipse(0, -2 * s, 12 * s, 5.5 * s)
    .fill(0xc26d3a)
    .stroke({color: INK_HEX, width: 1.6 * s})
    .moveTo(0, -7.5 * s)
    .lineTo(2 * s, -10 * s)
    .stroke({color: INK_HEX, width: 1.6 * s});
   break;
  case 'acc_star_monocle':
   gfx
    .circle(-2 * s, 1 * s, 5 * s)
    .fill({color: 0xe0f2fe, alpha: 0.3})
    .stroke({color: GOLD_HEX, width: 1.8 * s})
    .moveTo(2.5 * s, 4 * s)
    .lineTo(5 * s, 10 * s)
    .stroke({color: GOLD_HEX, width: 1 * s})
    .poly(starPoints(6 * s, -6 * s, 3 * s, 1.3 * s))
    .fill(0xfde047)
    .stroke({color: INK_HEX, width: 0.8 * s});
   break;
  case 'acc_sakura_pin':
   gfx
    .moveTo(-9 * s, 4 * s)
    .lineTo(3 * s, -2 * s)
    .stroke({color: 0xa16207, width: 1.8 * s});
   for (const [dx, dy] of SAKURA_PETALS) {
    gfx
     .circle(5 * s + dx * 0.76 * s, -4 * s + dy * 0.76 * s, 2.2 * s)
     .fill(0xf9a8d4)
     .stroke({color: INK_HEX, width: 0.9 * s});
   }
   gfx.circle(5 * s, -4 * s, 1.1 * s).fill(0xfde047);
   break;
  case 'acc_clover_sprout':
   gfx
    .moveTo(0, 3 * s)
    .lineTo(0, -6 * s)
    .stroke({color: 0x15803d, width: 1.8 * s})
    .circle(0, -10.8 * s, 2.6 * s)
    .fill(0x4ade80)
    .stroke({color: INK_HEX, width: 1 * s})
    .circle(2.8 * s, -8 * s, 2.6 * s)
    .fill(0x86efac)
    .stroke({color: INK_HEX, width: 1 * s})
    .circle(0, -5.2 * s, 2.6 * s)
    .fill(0x4ade80)
    .stroke({color: INK_HEX, width: 1 * s})
    .circle(-2.8 * s, -8 * s, 2.6 * s)
    .fill(0x86efac)
    .stroke({color: INK_HEX, width: 1 * s});
   break;
  case 'acc_sleep_mask':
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
  case 'acc_brass_badge':
   gfx
    .poly([-4 * s, 1 * s, -6.5 * s, 9 * s, -2.5 * s, 7 * s, -1 * s, 10 * s, 0, 2 * s])
    .fill(0xb91c1c)
    .poly([4 * s, 1 * s, 6.5 * s, 9 * s, 2.5 * s, 7 * s, 1 * s, 10 * s, 0, 2 * s])
    .fill(0x1d4ed8)
    .circle(0, -3 * s, 6 * s)
    .fill(GOLD_HEX)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(0, -3 * s, 4 * s)
    .fill(0xfde68a);
   break;
  case 'acc_halo_ring': {
   const ring = rotatedEllipse(0, -2 * s, 11 * s, 3.8 * s, -8);
   gfx
    .poly(ring)
    .stroke({color: INK_HEX, width: 3.2 * s})
    .poly(ring)
    .stroke({color: 0xfbbf24, width: 1.8 * s})
    .poly(starPoints(-10 * s, -4.5 * s, 2.4 * s, 1 * s))
    .fill(0xfde047)
    .poly(starPoints(10.5 * s, 0.5 * s, 2 * s, 0.9 * s))
    .fill(0xfde047);
   break;
  }
  case 'acc_winter_earmuffs':
   gfx
    .arc(0, 4 * s, 9 * s, Math.PI * 1.08, Math.PI * 1.92)
    .stroke({color: INK_HEX, width: 3.2 * s})
    .arc(0, 4 * s, 9 * s, Math.PI * 1.08, Math.PI * 1.92)
    .stroke({color: 0xfef3c7, width: 1.8 * s})
    .circle(-9 * s, 4 * s, 4.6 * s)
    .fill(0xdc2626)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(9 * s, 4 * s, 4.6 * s)
    .fill(0xdc2626)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(-9 * s, -1.2 * s, 2 * s)
    .fill(0xfffbeb)
    .stroke({color: INK_HEX, width: 0.9 * s})
    .circle(9 * s, -1.2 * s, 2 * s)
    .fill(0xfffbeb)
    .stroke({color: INK_HEX, width: 0.9 * s});
   break;
  case 'acc_cat_paw_pin':
   gfx
    .circle(0, 0, 6.5 * s)
    .fill(0xfbcfe8)
    .stroke({color: INK_HEX, width: 1.4 * s})
    .circle(0, 1.6 * s, 2.2 * s)
    .fill(0xf472b6)
    .circle(-2.7 * s, -2 * s, 1.1 * s)
    .fill(0xf472b6)
    .circle(0, -3.2 * s, 1.1 * s)
    .fill(0xf472b6)
    .circle(2.7 * s, -2 * s, 1.1 * s)
    .fill(0xf472b6);
   break;
 }
}
