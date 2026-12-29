# Art Batch 22

Both portrait tiers have their own camera. Base keys use the unmodified rig id. The second camera uses the suffix _flagship. Rectangles are percentages on [0,100], with an integer faceRectPx counterpart. The crop is centered at cxPct, cyPct with a source height of 1024/scale. Each review row starts with the unaltered original followed by blink, speech, smug, flustered, focused, speechless and sparkle. Camera guides use a 25 px measurement grid at origin (234,40).

The image_gen facial cel sheet in review/feature-plate.png supplies the lashes, irises, mouth shapes and highlights. The script registers them to each portrait separately, samples iris pigments from that side, and feathers the surrounding original pixels to transparent. The original backgrounds and all exterior silhouettes stay untouched. A visual review is required for hair, frames and eyelid intersections. The automated seam check covers the 12-pixel exterior band.

Generated with built-in image_gen. Model identifier not exposed. References are local Out of Tokens artwork from 3f9b6af9 assembled on paper for registration. Project use under the original project terms. No external art or new third-party license. Source SHA-256 values identify the original tool sheets. The normalized lossless PNGs in masters are the export inputs. Run `python -B scripts/ui5/art-common.py 22` to re-encode and `node scripts/ui5/art-verify.mjs` to rebuild indexes and proofs.

## features

Transparent background true

Source SHA-256 `2e24a326d99e2e503f1a69d187dd2347ee21bd59539f298df540aa559dc1c2ba`

```text
A production game asset, transparent cel sheet of anime facial animation parts. Six separate horizontal PAIRS of perfectly symmetrical edge-free facial features in a precise regular grid TWO equal columns and THREE equal rows. Each cell only two floating eyes aligned horizontally with a small centered anime mouth below them, as if the rest of the head were invisible. No head, no face outline, no hair, absolutely no eyebrows, no nose, no cheeks or colored skin, nothing else. Ultra-fine Japanese anime visual novel cel art, tapered elegant deep walnut warm brown eyelashes #40222a and soft pink lips, muted rose shaded mouth cavity with tongue in soft salmon watercolor. Top left closed eyes with downcurving relaxed eyelash arcs and tiny neutral closed mouth, top right happy upward curved closed eyes and delighted large open pink mouth with small white upper teeth. Mid left lovely half-lidded smug eyes with glistening purple irises and tiny cat-like mischievous asymmetric smirk; mid right wide astonished blue gem eyes with a small vertically open O shaped gasping mouth. Bottom left sharp serious focused green eyes and slightly downturned tight mouth line; bottom right wide twinkling golden star-highlighted eyes and a tiny open pink smile. Legs, head and body completely absent, only isolated eyes and mouths. Maintain large clean transparent margins between features. Horizontal pairs, even spacing. No words, background, facial contours, borders, labels, letters, digits or shadows.
```
