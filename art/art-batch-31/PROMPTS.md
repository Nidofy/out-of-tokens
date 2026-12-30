# Art Batch 31 · Gemini Neon

The archive covers 65 existing textures. The 15 M7 plates live here. Batches 22, 23, 26, 27 and 30 retain their original asset IDs, folders and 50 PNG plates. Each pair appears once in `manifest.json`. The four sister portraits and 48 px heads at the top of [the lineup](review/gemini-family-lineup.png) are references. The numbered tiles below use decoded WebP files.

## Colour direction

The high ponytail should read as royal amethyst at icon scale, one value darker than Gemini. Carry the colour through the fringe, ear exteriors, roots, back views and cat tail. Let the light follow the curl like the reflection of the prism in her hands. Keep the satin blue-black of her editor's uniform distinct from the hair.

| Material | Paint |
| --- | --- |
| Hair and tail | Nebula violet, target hue 268–286 degrees |
| Inside of the ponytail and tail tuft | Orchid `#C084FC` → neon pink `#F472B6` → prism cyan `#67E8F9` → star gold `#FDE68A` |
| Costume toppers | A small spectrum reflection inside the star crystal. Keep all gold edges, crowns, ribbons and straw. |
| Reserved pigments | Skin, blush, lips, pink and gold irises, inner ear fur, white linen, jewellery and tablet graphics |

## Colour study

Source artwork belongs to this project. Retain upstream rights and project terms. No separate redistribution grant. The reference edit used ImageGen on the four project plates `portraits/base/{gemini_neon,gemini,gemini_helium,gemini_hydrogen}.webp` from `ae1beea162900778697cf2983b6a94e0afb0bbef`. The study informed the palette. All 65 final silhouettes, face cameras, costume drawings and texture coordinates come from the registered project art at that revision.

> Edit the first original Out of Tokens portrait, Gemini Neon. The other three portraits are only family palette references. Produce a clean, transparent, full-height rendition of the FIRST girl in precisely the SAME pose, head scale, crop, and clothing. This is a tightly art-directed HAIR COLOR STUDY, no new graphic elements. Keep her exact fine watercolor edges and layered painterly shading. Her current cool navy high ponytail, bangs, ear exteriors and cat tail base must change to glowing rich nebula violet, a saturated royal amethyst purple hue 272–280 degrees. Keep the deepest warm plum shadow accents and glossy soft orchid reflected lights, one step darker than her lavender-violet older sister. The smooth inner cyan band inside the long ponytail should now stream in a soft continuous four-stop rainbow, orchid #C084FC at the root into luminous warm pink #F472B6 midway, a clear prismatic cyan #67E8F9 towards the lower curl, and a small warm star gold tip #FDE68A. Repeat the corresponding sequence from purple base to gold tip along the tuft of her cat tail. This is one gracious continuous band following her swooping hair with luminous translucent highlights, never stripy or acid. Keep her dark navy video editor tuxedo uniform, cyan piping, rainbow prism tablet, white fabric, stockings, gold ornaments, hair ornaments, pink-and-gold eyes, skin, lips, blush, and fluffy white ear insides absolutely identical. Do not change these. No tint across the image, no new strands, no change in pose. ONE full-body girl isolated on transparent background. No writing, page, palette swatches, symbols, labels, logos or other characters.

Original study SHA-256 `f0953e51c5b920f58154528e3c7a61098accb3a0353ed27443f4ad15861cfe73`. The archived [colour reference](sources/neon-color-study.png) uses the project warm ink floor, with alpha below 12 cleared. It is excluded from the runtime index.

## Material separation and registration

- `art-neon-masks.py` stores the per-pose contours, protected eye ellipses, small jewel apertures and tail centrelines. The seven expressions share the registered avatar camera, with additional holdouts for tears and sweat. The 40 native masks cover 37 hair drawings and three toppers. Each numbered tile has a matching `reviewNumber` in the manifest.
- `art-neon-palette.py` isolates cool pigments inside those contours. A luminance ramp retains the original brush marks. Intermediate lavender and mint stops bridge complementary colours without muddying the cyan. The tail uses distance along the drawn curve, including the turn at the tip. The 40 directly painted PNGs retain all pixels outside the paint mask. Lossy WebP can vary decoded RGB slightly. All alpha samples are exact.
- `art-neon.py` opens the original M7 WebPs and the existing UI 5 PNG masters at the pinned commit. Both 220 px face cameras bake from the new lossless M7 plates. The three round costume portraits use the original eye marks. The cloth and shoulder studies keep reflected colour under the moving arm and beside the left curl. The glass solver sees the original shirt. Rebuild the eight cuts with the same inpainting, rectangle, vertices, pivots, UVs and weights. Seven use exact lossless WebP. The torso retains its original size cap.
- `art-neon-webp.py` stores the profiles for 43 lossy UI textures. In a copy used only for encoding, lift the brightness of dark edge samples with alpha 1–16 just enough to survive 8-bit premultiplication and compression. Compare alpha-weighted squared RGB error against each PNG and enforce the original per-file budgets. Require both raw and premultiplied WebP decodes to have zero visible pure black pixels. The lossless cuts and the M7 profiles need no edge compensation.
- The original M7 foot pivot is [256, 480], including the seated rest cel whose last visible row is 472. The airborne reaction cel ends at 444. The desk cut remains at 370. Verification compares every original alpha plane in addition to the bounding boxes. Both cameras are composited in PNG and decoded WebP, with all four outer 12 px strips compared at each expression.
- `registration.json` records the original hashes, alpha planes and mask measurements. `neon-remaster-map.json` links all 15 M7 WebPs and the old and new public catalog digests. Only the 15 image byte counts and digests change in each of the three M7 records. The independent 0185 receipt for the catalog itself still describes the original historical catalog. It does not match the remastered catalog. To verify isolation, restore the 15 pairs in memory and require each file to match its original SHA-256.

## Reproduction

Run in this worktree with the versions documented in `scripts/ui5/art-audit.py`. The first command reads the source commit from the local Git object store. The normal audit requires only this checkout.

```powershell
python -B scripts/ui5/art-neon.py --check-source
node scripts/ui5/art-verify.mjs --check
pnpm build
node scripts/ui5/art-verify.mjs --dist --check
pnpm exec vitest run apps/web/m7-art-preprod.test.ts apps/web/package-verification.test.ts
```

Launch these tests at the repository root. The package name is `oot-web`. A filter named `web` matches no project here, and running inside `apps/web` changes the tests' relative file paths.

To republish from the registered source, run `python -B scripts/ui5/art-neon.py --write` and then `node scripts/ui5/art-verify.mjs` before those checks. The proof writer limits updates to the affected Neon sheets and manifests. The face lookup table has no byte counts or hashes and must regenerate identically. The historical UI 5 indexes are reconstructed with only the registered Neon byte counts and hashes restored. Both the 651-entry and the 1,061-entry snapshots must match. The same comparison applies to the original WARM art paths and sizes after restoring the eight registered byte counts.
