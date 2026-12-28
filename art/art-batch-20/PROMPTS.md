# Art-Batch 20 · 算力城三街区水彩沙盘

《Out of Tokens》项目原创委托美术。使用内置 image_gen，工具未披露具体模型版本。三次调用均指定 `transparent_background=false`。

## 构图与溯源

初稿以按九个机构锚点绘制的 1280 × 720 色块构图稿为第一张输入图，以项目内 `apps/web/public/art/expansion/world-town-map.webp` 为第二张输入图，参考纸纹、线条和光色。第一次修订调整运河远景。按锚点和双桥位置重新取样后，将 1280 × 720 构图送入最后一次修订，柔化顶部留白。各阶段输入和生成结果的 SHA-256 见 `manifest.json`。

最终生成图为 1672 × 941。以 Lanczos3 重采样至 1920 × 1080，在顶部 88 个运行时像素内平滑校准远端水道入口，RGB 通道下限分别为 6、5、5。无损 PNG 母版保留笔触与纸纹。画内不含 UI 与文字。

## 文件记录

| 文件 | 尺寸 | 模式 | 字节 | SHA-256 |
| --- | --- | --- | ---: | --- |
| `art/art-batch-20/masters/world-silicon-metro-map.png` | 1920 × 1080 | RGB | 5841829 | `b137286ffdded4e5b7048ff107754031086efedefba0a1f61ee8e58fdb939079` |
| `apps/web/public/art/ui4/world-silicon-metro-map.webp` | 1280 × 720 | RGB | 167486 | `d5d7e76742ec1636443e0d57d24aa1b3d01a3b9a3c7bc2ab65b87e740c473373` |

运行图用 sharp 0.35.5、libvips 8.18.7 和 libwebp 1.6.0 导出。质量 82 需要更强的预滤波才能达标。对照窗格、铜管和石桥的细节后选用质量 70。重新解码并检查全部 921,600 个像素，纯黑像素为 0。

```js
await sharp(masterPng).resize(1280, 720, { kernel: "lanczos3" })
  .blur(0.6).webp({ quality: 70, effort: 6 }).toBuffer()
```

## 地标中心

从左上角起算，横向与纵向按完整画幅归一化。双桥中心为 (0.40, 0.36) 和 (0.37, 0.66)，运河由 (0.41, 0.02) 流向 (0.25, 0.98)。地标文字、信封和人物由游戏绘制。

| 机构 | x | y | 1280 × 720 像素位置 |
| --- | ---: | ---: | ---: |
| `book-house` | 0.18 | 0.30 | 230.4, 216.0 |
| `tea-chain` | 0.34 | 0.58 | 435.2, 417.6 |
| `museum` | 0.20 | 0.74 | 256.0, 532.8 |
| `commons` | 0.54 | 0.27 | 691.2, 194.4 |
| `infra` | 0.77 | 0.25 | 985.6, 180.0 |
| `launch` | 0.81 | 0.53 | 1036.8, 381.6 |
| `boutique` | 0.52 | 0.70 | 665.6, 504.0 |
| `budget` | 0.74 | 0.77 | 947.2, 554.4 |
| `wrapper` | 0.39 | 0.83 | 499.2, 597.6 |

## 生成与修订原文

### District painting

```text
Use case: sketch-to-render. Paint the FIRST image into a polished, original, full-bleed 16:9 panoramic watercolor game environment for Out of Tokens. First image is the strict architectural site plan / blocking to repaint. Second image is ONLY a reference for the professional artist's materials, delicacy, warm sunlit colors and brushwork, NEVER use its layout, subject matter or viewing angle.
Keep the FIRST image's exact high three-quarter bird's-eye view, crop, river, bridge positions, building sizes and all nine building centers. This is a precise game board. Transform every single flat shape into a beautifully realized miniature urban district. Replace crude geometry entirely with sophisticated and convincing three-dimensional architecture in consistent axonometric perspective, hand-painted fine warm sepia fountain-pen contours (#4A3123), luminous transparent pigment on fine cold-pressed watercolor paper, thoughtful highlights, dappled shadows in indigo ink and warm walnut. Enchanting hand-painted animation background, golden afternoon light from upper left. Detailed but airy and readable at small size. Make it feel lived in with book-lined windows, planters, warm lanterns, small café tables, garden stairways, canalside railings, tiny brass details, cobbled plazas and gentle steam. A near-future merchant city where artisans and science meet. Low secondary shop roofs and tree canopies glimpsed at the outer edges, not an isolated lawn or park. No characters.
Exact positions below are measured as percentages of the full image from top left, for placement only. Match the shapes in the FIRST image with corresponding landmarks, one per location. Crucially don't center the river or rearrange any district. Jade turquoise glinting canal with warm stone quay walls enters at (41%,2%) and bends as drawn, exiting bottom at (25%,98%). Exactly two little arched warm stone bridges at (40%,36%) and (37%,66%). Warm pale honey flagstone streets connect all doors, with little open aprons and quiet space just above each roof for future overlay. The uppermost 11% extremely soft, low contrast atmospheric treetops, pale sunlit hills and hazy washes.
WEST of water, old merchant street with rich green deciduous canopies:
• (18%,30%) red brick two-story corner bookshop, terracotta gable roof, timber eaves, great golden arched book windows with visible shelves, canvas awning and wood porch.
• (34%,58%) the SMALL green roof immediately against the west bank just UPSTREAM of the lower bridge is a charming Chinese green tiled tea pavilion with pine-green timber, glowing round yellow lanterns and outdoor wooden tea seats. Keep right up against that bridge on the left side of canal.
• (20%,74%) stately cultural hall with violet-grey pitched slate roof, stained glass tall arched windows and fan of pale stone steps.
NORTHEAST pine terraces with warm brass and glass:
• (54%,27%) round ring-shaped timber and translucent emerald glass collaboration center with a planted courtyard visible through the open center.
• (77%,25%) flagship elegant TWIN sky-blue glass science domes, intricate gold/brass ribs and connected gallery.
• (81%,53%) indigo curved glass auditorium with broad warm cedar tiered theater stairs, separate from the factory below.
SOUTHEAST inventors' alley with fine copper plumbing:
• (52%,70%) caramel brick artisan workshop with brass-framed sloping glass skylight and a little loft terrace.
• (74%,77%) brick-red sawtooth-roof factory with three roof ridges, TWO short cute copper chimneys and warm copper piping.
• (39%,83%) at the lower east quay the small quick repair kiosk with red and ivory striped awning, stacks of wooden crates.
ZERO lettering anywhere. Do not paint any signs, hanging signboards, inscriptions, pseudo-writing, scribbles, banners, flags, symbols, titles, badges, UI, markers or labels. No numbers, logos, watermark, border or empty margins. No pure black, synthetic vector shapes, neon, 3D renders or extreme darks. Deliver just the completed painting.
```

### Canal perspective

```text
Use case: precise-object-edit. Refine the supplied finished 16:9 watercolor architectural painting. Keep identical image framing, scale, EXACTLY the same nine distinctive buildings in their relative placements, their architecture, path network, lower city, and the two bridges. It is for a precise game board.
Fix the UPPER MARGIN of the painting. Currently the distant canal looks like a vertical waterfall hanging from the sky. Make the entire scene a consistent high aerial view of the ground, looking down. Replace that thin strip of sky and horizon and that tall end of the river with receding pale misty distant tree canopies, faint layers of low city rooftops and a narrowing canal curving away on the ground plane into the light hazy valley at 41% of image width. The canal should be gentle and flat, its distant banks gradually vanishing into luminous mist behind trees. Let the very top 11 percent of the canvas be very low contrast soft light morning-gold and pale sage watercolor washes right across the image including the top left tree. No abrupt edge. Leave a little air over the bookstore and twin domes for overlay. Preserve rich colors, fine warm-sepia pen drawing and luminous cold-press watercolor texture throughout the rest of the sunlit miniature city.
Preserve every original shape and detail in the main city, from the little green tea pavilion and lanterns, the three stained glass windows of the slate roof museum and ring-shaped atrium down to the striped awning of the little repair kiosk and the copper pipes, with no new landmarks. No people. Absolutely no signs, letters, inscriptions, pseudo-text, marks, numbers, logos, watermarks, UI or borders. Full bleed landscape.
```

### Upper margin

```text
Use case: precise-object-edit. This is a finished high-angle 16:9 illustrated game map. Make a subtle localized repair ONLY in the TOP 11 percent of the image for a quiet interface area. Keep the whole lower 89% pixel-faithful including vivid fine inked watercolor architecture, texture, colors, geometry, exact image bounds and every location, even the edges. Do not recompose or zoom.
In the very top strip correct the stretched streaks around the distant end of the river. Show a continuous, level misty valley with no visible horizon line. At 41 percent from left along the upper edge, a very narrow pale winding silver-jade stream enters, meandering away between distant pale tiny groves, in a gentle airy watercolor wash. The pale tree canopy on the left edge should recede into the same soft haze at the upper left. A veil of warm light, very low contrast, no high contrast details anywhere across that far top strip. Delicate watercolor texture. Keep all foreground trees untouched and the exact nine buildings and two bridges fixed, every window and lantern. Strictly preserve the locations and sizes. Keep the softly illuminated archival watercolor and thin warm brown pen lines, brass and glowing windows and detailed tiled roofs. Absolutely no writing, letters, numbers, pseudo-lettering, signs, logos, symbols, people, border, watermark, UI, or black shapes. One full-bleed painting.
```
