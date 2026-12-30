import type {GameView} from 'oot-platform';
import {academyLooks} from './portraits-art.js';
import {isUi5AssetAvailableSync, resolveUi5OutfitArt} from './art/ui5-art-loader.js';
import {resolveActorOutfitSeries} from './ui5-domain-bridge.js';

/**
 * UI 5.0 / M8 Pure Local Offscreen/HTML5 Canvas Commemorative Share Poster Exporter (`.png`).
 * 100% compliant with strict CSP (`img-src 'self' data: blob:`): uses pure Canvas 2D primitives
 * and same-origin shipped WebP portraits/avatars — zero external fonts, zero `foreignObject` SVG tainting.
 */

export function resolveSharePosterAvatarArt(
 view: GameView | null | undefined,
 actorId: string,
 fallbackSrc: string
): string {
 if (!view) return fallbackSrc;
 const series = resolveActorOutfitSeries(view, actorId);
 if (series !== 'base' && series !== 'astra_dragon' && series !== 'astra_star') {
  const outfitArt = resolveUi5OutfitArt(actorId, series);
  if (outfitArt?.avatar && isUi5AssetAvailableSync(outfitArt.avatar)) {
   return outfitArt.avatar;
  }
  if (series === 'academy' && academyLooks.includes(`${actorId}_academy`)) {
   return `./art/portraits/academy/${actorId}-avatar.webp`;
  }
 }
 if (actorId === 'gpt' && series === 'astra_star') {
  return './art/portraits/avatars/gpt_astra_star.webp';
 }
 return fallbackSrc;
}

export interface ShareCardSpec {
 kind: 'delivery' | 'polaroid' | 'arena';
 english: boolean;
 headline: string;
 subtitle: string;
 badgeText: string;
 metrics: readonly {label: string; value: string}[];
 quote?: string | undefined;
 avatarUrls?: readonly string[] | undefined;
 dayLabel: string;
 sealText?: string | undefined;
 filenameSlug?: string | undefined;
}

export interface ExportedShareCardMeta {
 filename: string;
 width: number;
 height: number;
 bytes: number;
 kind: ShareCardSpec['kind'];
}

let lastExportedMeta: ExportedShareCardMeta | null = null;

export function peekLastExportedShareCard(): ExportedShareCardMeta | null {
 return lastExportedMeta;
}

async function loadSameOriginImage(src: string): Promise<HTMLImageElement | null> {
 if (typeof Image === 'undefined' || !src) return null;
 return new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
 });
}

function drawRoundedRect(
 ctx: CanvasRenderingContext2D,
 x: number,
 y: number,
 w: number,
 h: number,
 r: number
): void {
 ctx.beginPath();
 if (typeof ctx.roundRect === 'function') {
  ctx.roundRect(x, y, w, h, r);
 } else {
  ctx.rect(x, y, w, h);
 }
 ctx.closePath();
}

function wrapCanvasText(
 ctx: CanvasRenderingContext2D,
 text: string,
 maxWidth: number,
 maxLines = 2
): string[] {
 if (!text) return [];
 const chars = [...text];
 const lines: string[] = [];
 let cur = '';
 for (const ch of chars) {
  const next = cur + ch;
  if (ctx.measureText(next).width > maxWidth && cur.length > 0) {
   lines.push(cur);
   cur = ch;
   if (lines.length >= maxLines) break;
  } else {
   cur = next;
  }
 }
 if (cur && lines.length < maxLines) lines.push(cur);
 return lines;
}

export async function renderShareCardBlob(spec: ShareCardSpec): Promise<Blob> {
 const width = 1200;
 const height = 675;
 const canvas = document.createElement('canvas');
 canvas.width = width;
 canvas.height = height;
 const ctx = canvas.getContext('2d');
 if (!ctx) throw Error('CANVAS_2D_UNAVAILABLE');

 // 1. Rich Hand-Rubbed Walnut Frame Background
 const walnutGrad = ctx.createLinearGradient(0, 0, width, height);
 walnutGrad.addColorStop(0, '#3a2416');
 walnutGrad.addColorStop(0.5, '#26170e');
 walnutGrad.addColorStop(1, '#180e08');
 ctx.fillStyle = walnutGrad;
 ctx.fillRect(0, 0, width, height);

 // Brushed Brass Outer Filigree Border
 drawRoundedRect(ctx, 22, 22, width - 44, height - 44, 24);
 ctx.strokeStyle = '#d4a359';
 ctx.lineWidth = 3;
 ctx.stroke();

 // 2. Inner Cold-Press Cream Watercolor Paper Sheet
 const paperGrad = ctx.createLinearGradient(44, 44, 44, height - 44);
 paperGrad.addColorStop(0, '#fffaf0');
 paperGrad.addColorStop(1, '#f3e5cb');
 drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 18);
 ctx.fillStyle = paperGrad;
 ctx.fill();
 ctx.strokeStyle = '#b88944';
 ctx.lineWidth = 2;
 ctx.stroke();

 // Brass Corner Ornaments
 for (const [cx, cy] of [
  [58, 58],
  [width - 58, 58],
  [58, height - 58],
  [width - 58, height - 58]
 ] as const) {
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#c89b54';
  ctx.fill();
 }

 const fontStack = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

 // 3. Header Crest & Day Stamp
 ctx.fillStyle = '#78350f';
 ctx.font = `800 18px ${fontStack}`;
 ctx.fillText(`✦ OUT OF TOKENS · ${spec.badgeText.toUpperCase()}`, 84, 102);

 ctx.textAlign = 'right';
 ctx.fillStyle = '#7c5c3b';
 ctx.font = `700 18px ${fontStack}`;
 ctx.fillText(spec.dayLabel, width - 84, 102);
 ctx.textAlign = 'left';

 // Divider line
 ctx.beginPath();
 ctx.moveTo(84, 122);
 ctx.lineTo(width - 84, 122);
 ctx.strokeStyle = 'rgba(184, 137, 68, 0.45)';
 ctx.lineWidth = 1.5;
 ctx.stroke();

 // 4. Headline & Subtitle
 ctx.fillStyle = '#26170c';
 ctx.font = `900 42px ${fontStack}`;
 const titleLines = wrapCanvasText(ctx, spec.headline, 760, 2);
 titleLines.forEach((line, i) => {
  ctx.fillText(line, 84, 182 + i * 50);
 });

 const subY = 182 + titleLines.length * 50 + 10;
 ctx.fillStyle = '#5c432d';
 ctx.font = `700 22px ${fontStack}`;
 const subLines = wrapCanvasText(ctx, spec.subtitle, 760, 2);
 subLines.forEach((line, i) => {
  ctx.fillText(line, 84, subY + i * 30);
 });

 // 5. Quote Coffer (if present)
 if (spec.quote) {
  drawRoundedRect(ctx, 84, 308, 740, 96, 14);
  ctx.fillStyle = 'rgba(184, 137, 68, 0.13)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(184, 137, 68, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#3b2514';
  ctx.font = `italic 700 21px ${fontStack}`;
  const qLines = wrapCanvasText(ctx, `“${spec.quote}”`, 696, 2);
  qLines.forEach((line, i) => {
   ctx.fillText(line, 106, 348 + i * 30);
  });
 }

 // 6. Metrics Brass Plaque Strip
 const metricY = 434;
 spec.metrics.slice(0, 4).forEach((m, idx) => {
  const mx = 84 + idx * 190;
  drawRoundedRect(ctx, mx, metricY, 176, 86, 12);
  ctx.fillStyle = '#2b1c12';
  ctx.fill();
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#ebd5b3';
  ctx.font = `700 15px ${fontStack}`;
  ctx.fillText(m.label, mx + 16, metricY + 30);

  ctx.fillStyle = '#fde68a';
  ctx.font = `900 26px ${fontStack}`;
  ctx.fillText(m.value, mx + 16, metricY + 66);
 });

 // 7. Featured Crew Enamel Medallions
 const imgs = await Promise.all((spec.avatarUrls ?? []).slice(0, 5).map(loadSameOriginImage));
 imgs.forEach((img, idx) => {
  const cx = 122 + idx * 78;
  const cy = 580;
  ctx.beginPath();
  ctx.arc(cx, cy, 31, 0, Math.PI * 2);
  ctx.fillStyle = '#d9a452';
  ctx.fill();
  if (img) {
   ctx.save();
   ctx.beginPath();
   ctx.arc(cx, cy, 27, 0, Math.PI * 2);
   ctx.clip();
   ctx.drawImage(img, cx - 27, cy - 27, 54, 54);
   ctx.restore();
  }
 });

 // 8. Right-Side Crimson & Gold Anti-Counterfeit Wax Seal Stamp
 const sealX = 1005;
 const sealY = 490;
 ctx.save();
 ctx.translate(sealX, sealY);
 ctx.rotate(-0.14);
 ctx.beginPath();
 ctx.arc(0, 0, 86, 0, Math.PI * 2);
 ctx.fillStyle = '#991b1b';
 ctx.fill();
 ctx.strokeStyle = '#fde68a';
 ctx.lineWidth = 4;
 ctx.stroke();

 ctx.beginPath();
 ctx.arc(0, 0, 72, 0, Math.PI * 2);
 ctx.setLineDash([7, 5]);
 ctx.strokeStyle = '#fef3c7';
 ctx.lineWidth = 2;
 ctx.stroke();
 ctx.setLineDash([]);

 ctx.textAlign = 'center';
 ctx.fillStyle = '#fef3c7';
 ctx.font = `900 16px ${fontStack}`;
 ctx.fillText(spec.english ? 'STUDIO SEAL' : '事务所火漆验印', 0, -24);
 ctx.font = `900 32px ${fontStack}`;
 ctx.fillStyle = '#fde047';
 ctx.fillText(spec.sealText ?? 'VERIFIED', 0, 12);
 ctx.font = `700 14px ${fontStack}`;
 ctx.fillStyle = '#fde68a';
 ctx.fillText('OUT OF TOKENS', 0, 38);
 ctx.restore();

 return new Promise<Blob>((resolve, reject) => {
  canvas.toBlob(blob => {
   if (blob) resolve(blob);
   else reject(Error('SHARE_CARD_BLOB_FAILED'));
  }, 'image/png');
 });
}

export async function downloadShareCardPng(spec: ShareCardSpec): Promise<ExportedShareCardMeta> {
 const blob = await renderShareCardBlob(spec);
 const slug = (spec.filenameSlug ?? spec.kind).replace(/[^a-zA-Z0-9_-]+/g, '-');
 const filename = `out-of-tokens-${slug}.png`;
 const meta: ExportedShareCardMeta = {
  filename,
  width: 1200,
  height: 675,
  bytes: blob.size,
  kind: spec.kind
 };
 lastExportedMeta = meta;

 const url = URL.createObjectURL(blob);
 try {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
 } finally {
  globalThis.setTimeout(() => URL.revokeObjectURL(url), 1800);
 }
 return meta;
}
