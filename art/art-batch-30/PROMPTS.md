# Art Batch 30

## 30A · Four original portrait rigs

The face, silhouette and costume cuts come from the four original 768 × 1024 project portraits. The archived facial plate contributes the eyelid brushwork and interior of the mouth. New donor paintings supply occluded fabric, hair and shoulders only. Keep the original portrait and Batch 22 unchanged. The Bluewhale wink stays on the face while her other iris moves. The cropped Bluewhale bust uses a five-pixel lower texture gutter. Neon’s tablet has a separate translucent surface. All textures have at least a five-pixel transparent border.

Rebuild registered PNGs and rig files with `python -B scripts/ui5/art-m8-mesh.py`. Only when replacing the donor studies, pass `sources` and the nine original paths in section order to the same script. It registers the fabric panels, rear hair and shoulder paintings in `sources/`. Pixel contours live in `art-m8-contours.py`. Vertices and bone pivots are absolute top-left canvas pixels. Crops are x, y, width, height. UVs begin at the upper left. Grid entries are column and row counts in quads. Anchor `pos` gives the bind pose position and `local` its offset from the named bone. A layer’s Z increases toward the viewer. Only the blink plate begins hidden.

The four proof rows are Bluewhale, Astra, Neon and Opus. In `review/mesh-rigs-envelope.png`, the columns show rest, left, right, blink, syllable, and two opposing combined stops. `review/mesh-rigs-stage.png` shows the full silhouette through those stops. The eight columns in `review/mesh-rigs-layers.png` are in draw order. The offline rasterizer in `art-m8-envelope.py` samples premultiplied WebPs on the supplied triangle mesh. It checks thirteen composed poses and the Cartesian product of six binary control extremes per actor. It tests the face, crown, jaw, collar and the resting footprint of the mobile prop with all moving facial features and the prop removed. Coverage must reach 245/255 there. Existing negative space around loose strands is excluded. Each neck column must retain at least three opaque overlapping pixels. The manifest records the count of measured pixels and minimum overlap per actor.

The hand prop has asymmetric transparent padding. Keep its registered crop intact when importing or packing. Its centre at (384, 491.5) matches the accessory pivot at (0.5 W, 0.48 H) within 0.02 canvas pixels. Trimming again can make a held accessory slip when the prop rotates.

## 30B · Original circular masters

Run `python -B scripts/ui5/art-m8-score.py` to render the four cues. Optional positional arguments are the exact track IDs. The reference environment uses Python 3.14.0, NumPy 2.3.5, SciPy 1.18.1 and FFmpeg 5.1 with libopus. All writing, voicing, performance curves, room responses and noise are generated locally. No samples from existing recordings, imported melodies or external music generators are involved.

| Cue | Meter | BPM | Bars | Arrangement |
| --- | --- | --- | --- | --- |
| daylight_lofi | 4/4 | 78 | 14 | Morning coffee, wood guitar, electric piano, brush kit and a quiet hummed answer |
| jade_canal | 3/4 | 86 | 20 | Five-note dizi phrases over qin, bent zheng, harmonics, bridge sweeps and water |
| midnight_rhodes | 4/4 | 68 | 12 | Three jazz phrases, a rainy break, electric tines with stereo chorus and walking bass |
| agi_pulse | 4/4 | 112 | 20 | Synth bass, glass ostinato, 26 synthesized heartbeat pairs and a half-time bridge |

`art-m8-instruments.py` renders the plucked string equation with two polarizations, frequency-dependent damping and a resonant bridge. Tines use inharmonic strike modes, while bamboo uses a pressure envelope, tongue, air and delayed vibrato. Short sends feed independent stereo room responses. The timeline, filtering, echoes and reverb wrap around the last frame. A linked limiter precedes triangular dither. Both ends of the 48 kHz stereo PCM16 WAV are exactly zero on both channels. At nearby quiet points an encoder audition minimizes the residual decoded step after the 3.5 ms endpoint window. The lossy stream can have non-zero boundary samples.

`art-m8-audio.py` uses `ffmpeg -c:a libopus -b:a 72k -vbr constrained` with stable Ogg serials. It measures input loudness and true peaks, compares the Opus stream to a fresh encode from the archived WAV and checks the full decoded frame count against the Ogg granule minus pre-skip. The four rows of `review/audio-loops.png` follow the table order. Each shows decoded L/R peaks and RMS above a 42 Hz to 15 kHz log-frequency spectrogram. Per-track measurements are in the manifest.

## Repair painting sources

Original Out of Tokens art direction. Created with built-in ImageGen using project references from d4ef5b4bb975f0aa5fa7fb25a077290f423175c9. The service does not expose a model revision. No external assets or new third-party licence. Preserve project terms and upstream rights. SHA-256 below identifies each original input to finishing. The registered lossless PNGs in `masters/` are the canonical WebP inputs.

Rebuild WebPs with `python -B scripts/ui5/art-m8-export.py 30`, regenerate the two indexes and proof sheets with `node scripts/ui5/art-verify.mjs`, then run `node scripts/ui5/art-verify.mjs --check`.

## fabric-bluewhale

Reference `apps/web/public/art/portraits/base/bluewhale.webp`

Transparent background true

Source SHA-256 `b4e16dcb2386cf8234136c68b4760a225511982eee753264b988f3f8231cd005`

```text
Edit our supplied original game character reference for 2.5D animation inpainting. Preserve the original exact pose, scale, camera, crop, proportions, face, expression, hair, accessories and outfit. A model sheet matching the original pixel for pixel, full uncut silhouette on transparent background. The only change is to reveal the previously hidden part of the costume under a prop for the animator. This will be used as the stationary cloth under the prop and hands. Remove only the cream-colored closed notebook with the navy band, and put the hand that held the book down at the outside right hip, so we can see the outfit under the book. Continue the white apron, white top with vertical pleats, navy blue fitted waist with two columns of gold buttons and white vertical ruffles and navy dress underneath where the book and right-side hand and cuff used to be. Keep the fountain pen in her other hand. Preserve all details of the original composition. Precisely match the original warm pen-and-watercolor rendering, delicate warm brown line, color values and fabric shading. One figure only, NO text, NO panel, NO diagram, NO writing, NO background, NO new props.
```

## fabric-gpt_astra_star

Reference `apps/web/public/art/portraits/base/gpt_astra_star.webp`

Transparent background true

Source SHA-256 `747a03a6ffaa2904e5a1a4504e351cf3822b8db08836ddc2bc73f281d0fcd695`

```text
Edit our supplied original game character reference for 2.5D animation inpainting. Preserve the original exact pose, scale, camera, crop, proportions, face, expression, hair, accessories and outfit. A model sheet matching the original pixel for pixel, full uncut silhouette on transparent background. The only change is to reveal the previously hidden part of the costume under a prop for the animator. This will be used as the stationary cloth under the prop and hands. Remove the dark green book and the hand holding it at the right of the picture. Let that arm and cuff fall to the outside along the skirt, far enough that we see the green and gold star-ornamented waist and full white pleated skirt under the book. The complete green-gold left edge of her bodice, gold edging of ivory skirt and fluttering mint side sash must be seamless. Keep the outstretched hand on the left exactly as in the original. Precisely match the original warm pen-and-watercolor rendering, delicate warm brown line, color values and fabric shading. One figure only, NO text, NO panel, NO diagram, NO writing, NO background, NO new props.
```

## fabric-gemini_neon

Reference `apps/web/public/art/portraits/base/gemini_neon.webp`

Transparent background true

Source SHA-256 `820800fb5c49d1eb0377622d084881ac4431b8630a2693cdcc68026c7922cb88`

```text
Edit our supplied original game character reference for 2.5D animation inpainting. Preserve the original exact pose, scale, camera, crop, proportions, face, expression, hair, accessories and outfit. A model sheet matching the original pixel for pixel, full uncut silhouette on transparent background. The only change is to reveal the previously hidden part of the costume under a prop for the animator. This will be used as the stationary cloth under the prop and hands. Take away the translucent turquoise crystal tablet completely and move both gloved hands toward the outside of the waist, so we see the pristine complete symmetrical clothing underneath it. Above the natural waist the white button-down shirt has a vertical row of tiny violet buttons between two ivory jacket lapels. Below this, a tailored indigo waistcoat has two columns of gold four-pointed star buttons and mint piping. Complete the garment details and lighting under the tablet exactly. Both arms are at her sides. No residual cyan glow or floating geometric shapes. Precisely match the original warm pen-and-watercolor rendering, delicate warm brown line, color values and fabric shading. One figure only, NO text, NO panel, NO diagram, NO writing, NO background, NO new props.
```

## fabric-claude_opus

Reference `apps/web/public/art/portraits/base/claude_opus.webp`

Transparent background true

Source SHA-256 `0e5d39ac44fd43ed258d3add15c1045caded802923c7f302cf34cdf9b6d20109`

```text
Edit our supplied original game character reference for 2.5D animation inpainting. Preserve the original exact pose, scale, camera, crop, proportions, face, expression, hair, accessories and outfit. A model sheet matching the original pixel for pixel, full uncut silhouette on transparent background. The only change is to reveal the previously hidden part of the costume under a prop for the animator. This will be used as the stationary cloth under the prop and hands. Remove the large burgundy book entirely and let both hands be relaxed to the outer sides, so we can clearly see the previously hidden front panel of the sober chestnut cape and cream dress. The two narrow straight gold lines emerging below the knot of the cape must continue toward both hips along the edge of the chocolate brown cape. The inner dress under the triangular cape opening is a subtly pleated ivory. The empty space between the sleeves is filled by this flowing fabric. Same cuff and sleeve style. Precisely match the original warm pen-and-watercolor rendering, delicate warm brown line, color values and fabric shading. One figure only, NO text, NO panel, NO diagram, NO writing, NO background, NO new props.
```

## tresses-bluewhale

Reference `apps/web/public/art/portraits/base/bluewhale.webp`

Transparent background true

Source SHA-256 `a56d706ea3d133dc000fc80287c73946680b46dcb22860dadb40af1ad31cbe02`

```text
Use the supplied original game portrait to create an inpainting plate for our 2.5D animation. Paint ONLY the REAR HAIR MASS as ONE continuous flowing wig seen from the viewer's normal front angle, as if the face, bangs, ears, neck and full body were removed to reveal the entire back hair underneath. Keep the exact original hair color, position of every outside ringlet, curl tips and silhouette as in the reference at the correct vertical position on the original portrait canvas. The inside must be completely filled with lovely shaded cascading locks, NO face shaped hole or cutout! Darker flowing tresses in the center and a soft cascade of curls toward the sides. Underneath the original chin, behind the head and torso, the hair is one full billowing waterfall. Sapphire blue hair with deeper indigo blue roots flowing into vivid powder blue highlights at long wavy tips. Hair occupies upper middle and middle of portrait from 18 to 78 percent height. No headband, ears, ribbons, fin or whale tail! Fine luminous warm sepia pen lines, same delicate watercolor as reference. Isolated single asset on true transparent background. NO FACE, NO HUMAN, no silhouette of a person, no body or clothing, NO HANDS, no picture frame or text, just the rear hair.
```

## tresses-gpt_astra_star

Reference `apps/web/public/art/portraits/base/gpt_astra_star.webp`

Transparent background true

Source SHA-256 `f433aae966c0d8998ae6244fdf1e0c27e83f5a4721827a0be270d2280436952e`

```text
Use the supplied original game portrait to create an inpainting plate for our 2.5D animation. Paint ONLY the REAR HAIR MASS as ONE continuous flowing wig seen from the viewer's normal front angle, as if the face, bangs, ears, neck and full body were removed to reveal the entire back hair underneath. Keep the exact original hair color, position of every outside ringlet, curl tips and silhouette as in the reference at the correct vertical position on the original portrait canvas. The inside must be completely filled with lovely shaded cascading locks, NO face shaped hole or cutout! Darker flowing tresses in the center and a soft cascade of curls toward the sides. Underneath the original chin, behind the head and torso, the hair is one full billowing waterfall. Warm pale creamy blond hair with pearly mint and ivory tips, standing out against transparency, a flowing mass of wavy hair and ringlets occupies the upper HALF of the portrait from 8 to 52 percent height. No green bow, no ornaments, no ribbons. Fine luminous warm sepia pen lines, same delicate watercolor as reference. Isolated single asset on true transparent background. NO FACE, NO HUMAN, no silhouette of a person, no body or clothing, NO HANDS, no picture frame or text, just the rear hair.
```

## jacket-bluewhale

Reference `apps/web/public/art/portraits/base/bluewhale.webp`

Transparent background true

Source SHA-256 `47cb3fa41df1b9da8a44e779726c3a59ce20d79f724826970d1c4005b79c4517`

```text
Edit this original Out of Tokens game sprite for animators to make a clean clothing underpainting. Keep the EXACT pose, scale, original camera, crop, character design, proportions and outline as in the source. The body silhouette and outermost elbows MUST stay where they are. Preserve the original face and same expression. Preserve both sleeves, their outer silhouettes, and their cuffs exactly. Two precise edits: sweep ALL strands and curls of hair behind the shoulders so the collar and bodice are completely unobstructed down to the last fold, and reveal the fabric under the foreground prop. Keep the raised fountain pen in the left of the image. Preserve her exact elbow position and her bent navy sleeve on the RIGHT of image. The hand which was holding the book is now holding the lower edge of her apron beside her waist, her arm still bent up towards her chest on the right so her elbow still shows on the right. Remove the book and its strap. There must be a navy puff sleeve and the edge of a white cloth apron with white ruffles where the book was. No gap visible between sleeve and apron. Keep the two columns of brass buttons on the fitted dark waist belt. No front hair over either shoulder, no stray blue curls by her collar, just the navy bow and blue gemstone. Finish the hidden areas with exactly matching shading and warm watercolor ink linework. Fully transparent background. Single isolated character only, NO second figure or border, no label, no new props, no words.
```

## jacket-gpt_astra_star

Reference `apps/web/public/art/portraits/base/gpt_astra_star.webp`

Transparent background true

Source SHA-256 `30a4839703c2a936e1f82b9f55c516fc413d9304fd3327a0bb7ae32d994dba00`

```text
Edit this original Out of Tokens game sprite for animators to make a clean clothing underpainting. Keep the EXACT pose, scale, original camera, crop, character design, proportions and outline as in the source. The body silhouette and outermost elbows MUST stay where they are. Preserve the original face and same expression. Preserve both sleeves, their outer silhouettes, and their cuffs exactly. Two precise edits: sweep ALL strands and curls of hair behind the shoulders so the collar and bodice are completely unobstructed down to the last fold, and reveal the fabric under the foreground prop. Remove the green book on the right of the picture. Maintain the right arm bent, alongside the body. The right hand is foreshortened resting at her hip, leaving the green jeweled waistband and ivory and mint panels beneath completely unobstructed. Her opposite arm is outstretched exactly as in the original. No curls across collar or on the shoulders. Keep all the original clothing details identical. Finish the hidden areas with exactly matching shading and warm watercolor ink linework. Fully transparent background. Single isolated character only, NO second figure or border, no label, no new props, no words.
```

## jacket-gemini_neon

Reference `apps/web/public/art/portraits/base/gemini_neon.webp`

Transparent background true

Source SHA-256 `e434d8061ee822319cf1065836e78e678c64108f726ed25143b3bc1b44fdc115`

```text
Edit this original Out of Tokens game sprite for animators to make a clean clothing underpainting. Keep the EXACT pose, scale, original camera, crop, character design, proportions and outline as in the source. The body silhouette and outermost elbows MUST stay where they are. Preserve the original face and same expression. Preserve both sleeves, their outer silhouettes, and their cuffs exactly. Two precise edits: sweep ALL strands and curls of hair behind the shoulders so the collar and bodice are completely unobstructed down to the last fold, and reveal the fabric under the foreground prop. Remove the glowing see-through tablet, but keep the same stance and the same sleeves bent toward each other at elbows with cuffs at the same height. Shift white gloves to the hips at her sides. No residual cyan light, no crystal, no color cast on clothing, the chest and midriff are clearly visible: symmetrical white shirt with small violet buttons between ivory jacket lapels and indigo bodice with golden star buttons. Keep the long dark ponytail, no locks over the collar. Finish the hidden areas with exactly matching shading and warm watercolor ink linework. Fully transparent background. Single isolated character only, NO second figure or border, no label, no new props, no words.
```
