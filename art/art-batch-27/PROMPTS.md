# Art Batch 27

Four academy additions and two new looks for each season. Bluewhale wears the oceanography colours, Kimi the astronomy cape, Minimax the music society blazer and Seedance the film society beret. The academy rigs use `ui5/chibi/characters/<actor>_academy`. The five existing academy rigs remain in Batch 21. The four seasons share the flower crown, boater, ginkgo beret and pompom cap motifs of Batch 24. Identity guides already archived in Batch 26 are referenced directly.

Each identity sheet combines the original flagship and five workshop poses. Generate the guides with `python -B scripts/ui5/art-m8-outfits.py guides N`. For a fresh intake, pass `plates N` followed by the source sheets in the order below. Use `finish N` to make the circular avatar, export all eight cels per costume and write the MapleChibi v2 rig. Replace N with the batch number. The portrait, avatar and topper are grouped by series and actor. The registry retains the Batch 24 fields and 64 × 108 topper socket.

Eye centres and hand contacts were measured after shoe registration. The 22 numbers per costume in `art-m8-points.py` describe the portrait eye midpoint followed by five groups of face x/y and prop x/y in pose order. A rear view uses a virtual face inside the forward side of the head. Each rig takes its motion profile directly from the original actor. Standing, stride and rear cels are 400 px high, seated cels 392 px. Every lowest shoe is y=480. The last 15% of visible pixels centre on x=256 to within half a pixel. Desk masks cut at y=370.

Original Out of Tokens art direction. Created with built-in ImageGen using project references from d4ef5b4bb975f0aa5fa7fb25a077290f423175c9. The service does not expose a model revision. No external assets or new third-party licence. Preserve project terms and upstream rights. SHA-256 below identifies each original input to finishing. The registered lossless PNGs in `masters/` are the canonical WebP inputs.

Rebuild WebPs with `python -B scripts/ui5/art-m8-export.py 27`, regenerate the two indexes and proof sheets with `node scripts/ui5/art-verify.mjs`, then run `node scripts/ui5/art-verify.mjs --check`.

## academy-bluewhale

Reference `art/art-batch-27/review/bluewhale-guide.png`

Transparent background true

Source SHA-256 `bfd3e68bccb4d44d9c2c18ca6c12642fe741cdb60d7ccf582415095f8527b6d9`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Fantasy academy honours society uniform. Ivory collared shirt, ribbon and gemstone cravat, individual tartan skirt, gold-edged capelet with striped trim and laced loafers; matching beret.
Navy oceanography house, sea green and ink tartan, short cape with a sailor collar and gold wave embroidery, turquoise bow, navy beret.
Blue hair and long cyan-tipped curls, floppy whale fins as ears, blue eyes, curled blue antenna and whale tail. A tiny enamel whale with a gold tassel on the beret. No maid frills or apron, no books, magical trails or water effects.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## academy-kimi

Reference `art/art-batch-26/review/kimi-guide.png`

Transparent background true

Source SHA-256 `493d9442c8075a35d5a8b313c8906fb93529a0a283b80f9950825ff838b2f1ef`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Fantasy academy honours society uniform. Ivory collared shirt, ribbon and gemstone cravat, individual tartan skirt, gold-edged capelet with striped trim and laced loafers; matching beret.
Astronomy club. Violet tartan, a long midnight constellation-embroidered cape, navy beret, pearl chain and star brooch. No maid accessories, no magic effects.
Pale silver-lavender long ripples of hair, blue eyes, coiled hair bun on the right, midnight blue bow with a gold star and sapphire droplet on her hat.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## academy-minimax

Reference `art/art-batch-26/review/minimax-guide.png`

Transparent background true

Source SHA-256 `4f6cf78657a6df871cafe000178ae7f501bb6d267032baedb422fe02d417f4eb`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Fantasy academy honours society uniform. Ivory collared shirt, ribbon and gemstone cravat, individual tartan skirt, gold-edged capelet with striped trim and laced loafers; matching beret.
Music prefect. Rose-madder and caramel plaid skirt, burgundy tailored blazer with cream braiding at cuffs, short shoulder cape, wine beret with pink bow, no baton.
Coral-orange loose curls, one side plait with pink bow, honey eyes, tiny ivory piano-key purse on a rose strap. Pink rose and slim velvet bow on her new headwear.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## academy-seedance

Reference `art/art-batch-26/review/seedance-guide.png`

Transparent background true

Source SHA-256 `08402929c04d81d0b8d6c21248b786bd51d03c14dd2be72715fe42f023c00ba1`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Fantasy academy honours society uniform. Ivory collared shirt, ribbon and gemstone cravat, individual tartan skirt, gold-edged capelet with striped trim and laced loafers; matching beret.
Film arts society. A flowing dark teal shoulder cape with a tiny golden filmstrip hem over a cream cable knit vest, plum neck ribbon, teal plaid pleats, a teal beret with a reel ornament.
Purple to aqua ombre hair, one high side ponytail on viewer right with turquoise ring, curled top strand, violet eyes. A curling strip of film and a teal glass ring on her new headwear.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_spring-claude

Reference `art/art-batch-26/review/claude-guide.png`

Transparent background true

Source SHA-256 `d71db649ead57b32690f0592d3baa0413029a61aaa8f383dedd25992c68841aa`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Spring tea party. Cherry blossom embroidery on a rose pink tea dress, scalloped sheer capelet, cream lace petticoat, soft sage-green sash. A lush crown of sakura and rose satin ribbons with a little tassel.
Long copper-orange curls, amber eyes, a large orange daisy and coffee ribbon on the hat. Gold quill on one lapel.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_spring-gpt_sol

Reference `art/art-batch-26/review/gpt_sol-guide.png`

Transparent background true

Source SHA-256 `68ebde2629931304f5e206c87bd1586db227f4087a1a0b20e85d2de9f6c9968c`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Spring tea party. Cherry blossom embroidery on a rose pink tea dress, scalloped sheer capelet, cream lace petticoat, soft sage-green sash. A lush crown of sakura and rose satin ribbons with a little tassel.
Short cream blonde hair with two short outward braids with mint tips, big looping cowlick, leaf green eyes, forest green star bow on the headwear. No hourglass.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_summer-gemini_neon

Reference `art/art-batch-26/review/gemini_neon-guide.png`

Transparent background true

Source SHA-256 `bcaf8751f06de6a2b71eaece0dfaebd2595ea510e06e84e8906ba9b0df896bee`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Summer sea breeze. A breezy ivory, sky and navy striped sailor dress with ruffled wave hem, brass anchor brooch, coral bow, little sandals and a woven straw boater with striped ribbon and pearly sea shells.
Tall indigo cat ears, very long high ponytail to viewer LEFT with a single vivid cyan streak, indigo cat tail with turquoise tip. Left iris a blue-to-pink gradient, right iris golden. Gold framed turquoise four-point star with white streamers on headwear. No trophies.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_summer-bluewhale_flash

Reference `art/art-batch-26/review/bluewhale_flash-guide.png`

Transparent background true

Source SHA-256 `f52729f125f945abe6f62e02ba657f174b3fa980441d48aa82ae174bcca797c0`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Summer sea breeze. A breezy ivory, sky and navy striped sailor dress with ruffled wave hem, brass anchor brooch, coral bow, little sandals and a woven straw boater with striped ribbon and pearly sea shells.
Short cobalt bob with cyan tips flipped outwards, blue eyes, tiny curled whale tail. A blue whale fluke enamel pin with brass bell on the headwear. No books or rice.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_autumn-claude_opus

Reference `art/art-batch-26/review/claude_opus-guide.png`

Transparent background true

Source SHA-256 `22bec535f1586cfd725553bae4d1d2604143fb2a967906badfb0b69ed0c32813`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Autumn gingko lane. Rich ochre and burnt sienna belted coat with an embroidered ginkgo-leaf border, russet plaid lining, cream cableknit sweater and lace boots. Soft golden tilted beret with golden leaves, white feather and burgundy ribbon.
Chestnut brown hair swept into her tall round bun, amber irises, slender gold pin, star sapphire ornament with tiny gold tassel on her new headwear. Sophisticated and composed, no books or scales.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_autumn-kimi

Reference `art/art-batch-26/review/kimi-guide.png`

Transparent background true

Source SHA-256 `40092ec908196b253707c99522d26e9430f83e3dcf6208f2ee70f2051edde4ed`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Autumn gingko lane. Rich ochre and burnt sienna belted coat with an embroidered ginkgo-leaf border, russet plaid lining, cream cableknit sweater and lace boots. Soft golden tilted beret with golden leaves, white feather and burgundy ribbon.
Pale silver-lavender long ripples of hair, blue eyes, coiled hair bun on the right, midnight blue bow with a gold star and sapphire droplet on her hat.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_winter-minimax

Reference `art/art-batch-26/review/minimax-guide.png`

Transparent background true

Source SHA-256 `1d4be3269cc70115e43f5b666e6dae971c92592dde403236bb57087aa8ee5848`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Winter cocoa market. A cranberry duffel coat with ivory fur cuffs and hem, wooden toggles, an ivory knitted scarf with a little fringe, winter boots, and a berry-red textured knit cap with snowflake brooch, sprig of holly and white pompom.
Coral-orange loose curls, one side plait with pink bow, honey eyes, tiny ivory piano-key purse on a rose strap. Pink rose and slim velvet bow on her new headwear.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```

## season_winter-seedance

Reference `art/art-batch-26/review/seedance-guide.png`

Transparent background true

Source SHA-256 `da320692b9884912c533bf0f3042bb1dd167a072bdc4fdbb461f185ae35d19c3`

```text
Identity-preserve. Image 1 is the exact character and pose layout to redress for our original RPG. Change the outfit on EVERY figure. Keep the same face, irises, hairstyle, species, proportions and layout.
Winter cocoa market. A cranberry duffel coat with ivory fur cuffs and hem, wooden toggles, an ivory knitted scarf with a little fringe, winter boots, and a berry-red textured knit cap with snowflake brooch, sprig of holly and white pompom.
Purple to aqua ombre hair, one high side ponytail on viewer right with turquoise ring, curled top strand, violet eyes. A curling strip of film and a teal glass ring on her new headwear.
One landscape 3:2 transparent PNG production turnaround sheet. LEFT HALF one large, highly detailed anime portrait through mid-thigh, elegant hands, warm smile, visible embroidered hem, no floating effects. RIGHT HALF exactly two columns by three equal rows. Five matching super cute 2-head-tall full chibis, in identical new outfit AND headwear. Top row idle 3/4 turned right, then a long walking stride toward right. Middle row front seated typing in midair with both hands below chin, then seated resting eyes closed cradling a tiny cream cup. Bottom left REAR view standing looking away to right, showing back of hair and outfit. Bottom right an isolated matching headpiece icon alone without a face, hair, or body. Leave wide clear gutters and transparent margins all around every individual piece, including around shoes and hair. No overlaps, ground shadows, chair, keyboard or scenery. Rich warm cel watercolor and delicate dark walnut #3b2314 contours, crisp sparkling highlights, amber bounce. No sticker borders, no black ink, no lettering, writing, symbols, logos or numbers anywhere. True transparent alpha.
```
