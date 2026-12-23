# Île Sérène: image prompts (round 3)

46 photos fill the site's 60 photo slots. Written against `main` of `ltd-2005/ile-serene` on 22 Dec 2026, after the two video-effects updates (PR #29 and PR #30) and the slot cut that came with this file. No images have been generated from these prompts yet.

**Counts.** 46 photos (limit 50), 60 slots (limit 60). A slot is one place on the page where a photo shows: a card, a frame, a pill, a picture in the Stay heading's hover trail. 14 slots reuse a photo that already appears elsewhere; the index in section 6 lists all 60. The hero's two headline pills are windows cut from the hero photo itself, so they count as crops of slot 1, not as slots of their own. The gallery's lightbox shows the same 12 gallery photos larger.

**File names.** Every file is `NN-slug.jpg`: its number in this file, then a short slug from its caption, for example `22-nest-team.jpg`. Numbers run 1 to 46 with no gaps and follow the generation batches, so photos that must match each other sit next to each other. The site and `tools/make-photos.py` read whatever name is in the markup, so the number is only there to keep the files in order. The batch list lives in `tools/photo-batches.json`; to renumber, change that list and run `python3 tools/renumber-photos.py`, which renames the files and every reference to them.

---

## 1. Batches

Generate each batch in one sitting, with the same tool, model version and settings, so light, colour and materials match across it. Within a batch, use the first good result as an image reference for the rest.

| Batch | Photos | What must match across it |
|---|---|---|
| 1. The north landing and the open sea | 1 to 3 | Same jetty, boathouse and horizon line from the same shore. Day, dawn and night. |
| 2. Kaz Morne on the ridge | 4 to 8 | One house: steep red-brown tin roof, wraparound veranda, pale timber walls, grey-green shutters, the same granite ridge. |
| 3. The Takamaka Houses in the forest | 9 to 12 | Same stilted houses, louvred timber walls, boardwalk and takamaka trunks. Late afternoon into dusk. |
| 4. The Lagoon Pavilions | 13 to 15 | Same pale timber deck, granite steps, plunge pool and turquoise lagoon. Bright late morning. |
| 5. The Field Cabin and field notes | 16 to 18 | Same weathered timber, plain furniture and field gear. Soft overcast light. |
| 6. Anse Torti and the shore | 19 to 23 | Same pale sand and rounded pink granite boulders with dark rain streaks. Morning into midday. |
| 7. Baie Lanmer and the lagoon from the surface | 24 to 28 | Same shallow turquoise bay, dark seagrass patches and the island's green hills on the skyline. |
| 8. Under the water | 29 to 34 | Same clear blue-green water, coral species and sun rays, 4 to 12 m deep. Photos 33 and 34 share one viewpoint. |
| 9. Forest, granite and the summit | 35 to 41 | Same takamaka forest, latanier palms and pink granite. Damp morning cloud, then dusk on the summit. |
| 10. La Plaine tortoises | 42 to 43 | Same old plantation lawn, takamaka shade and dappled late-morning light. |
| 11. The old stone buildings at evening | 44 to 46 | Same coral-stone walls, dark timber and warm lamp light. |

---

## 2. How the pictures are cropped

Most photos are shown in frames of a different shape from the file, and several appear in two or three frames. Each prompt below lists its slots, the shape to generate, and how much the tightest crop keeps. The general rules:

- **Keep the subject in the middle half of the frame, a little off centre.** Then every crop still holds it. "Off centre" means a few percent left or right of the middle, never on the centre line.
- **Full-screen frames on phones** (hero, reef, masked headline, handoff) are tall: about 0.46:1. From a 16:10 file they keep only the middle 29% of the width.
- **Days slats** are tall strips when closed (0.25:1 on desktop, about 0.77:1 on phones). From a 3:4 file the closed strip keeps the middle 33% of the width; from a 3:2 file, the middle 17%.
- **Habitat deck cards** are 1.72:1 on desktop and 0.67:1 on phones, with a dark fade at the bottom and a title in the lower left.
- **Species cards** are 1.12:1 on desktop and 0.81:1 on phones, with a dark fade at the bottom and the name in the lower left.
- **Inline pills** sit inside a line of text (the opening paragraph, the two photo marquees). They are about 2:1 and tiny (20 to 120 px wide), and keep a middle band of the photo. Their photos need one bold, simple subject in the middle band and no people.
- **Stay heading trail**: small pictures (about 0.74:1 to 1.26:1, 70 to 120 px) pop out of the heading under the mouse. They keep the middle of the photo.
- **Footer window** is a long strip: 4.18:1 on desktop (from a 16:9 file it keeps the middle 42% of the height), 2.39:1 on phones.
- **Arched frames** (Slow evenings) round off the top corners, so nothing important goes in the top quarter's corners.

---

## 3. Rules for the edges

- Every image must fill the canvas to all four edges. No white or coloured border, frame, mat, rounded corners, drop shadow, letterbox bars, vignette box, watermark, logo, sparkle or text in a corner, and never a photo of a printed or framed picture. Each prompt ends with an EDGE TO EDGE sentence and the shared Avoid list repeats it.
- A generator's own corner mark (Gemini's sparkle, for example) can't be removed by a prompt. Regenerate or switch tool, and don't save that file. Cropping it off changes the shape and breaks the crop maths above.
- If a plain border still slips through, `tools/make-photos.py` can be given a trim step that removes a flat border before it builds the web copies. Ask for it if you need it.

---

## 4. The house look

The page is warm linen (#f6f3ec), moss green (#4f5f2b), one small orange accent (#ec9443) and a dark "night garden" (#14170f). The photos should sit on that page:

- **Colour:** warm but restrained. Highlights land on cream and linen, not pure white. Greens lean olive and moss. Turquoise water stays clear and true, never neon.
- **Tone:** soft highlight roll-off, open shadows that still reach true black at night, mid contrast. No HDR, no faded matte blacks.
- **Texture:** fine sensor noise that suits the ISO, a little natural lens falloff, real haze toward the horizon. Nothing added as an overlay.
- **Place:** a granite island in the Seychelles. Pink and grey granite with vertical rain fluting, takamaka and casuarina trees, coconut and latanier palms, white coral sand, a clear turquoise lagoon, a reef line with white surf further out.
- **No symmetry.** Every prompt has a COMPOSITION sentence asking for an off-axis viewpoint and uneven grouping, plus a small real-life imperfection.
- **People:** 7 of the 46 photos have people in them (photos 22, 23, 25, 28, 32, 43 and 44, about 15%). Always two or three people at most, doing something, small in the frame, seen from behind or from the side at a distance. No faces visible, no blurred faces, nobody looking at the camera, no portraits. No people in any photo that is also used as a pill.

---

## 5. Shared Avoid list

Add this to every prompt. In Midjourney put it after `--no`; in Flux or SDXL put it in the negative box; in Gemini, Imagen, GPT image or Ideogram add a new line that starts `Avoid:` and paste it as plain words.

```text
border, white border, coloured border, frame, picture frame, mat, passe-partout, rounded corners, drop shadow, letterbox bars, vignette box, photo of a print, photo of a framed picture, polaroid, watermark, logo, signature, sparkle icon, corner mark, text, letters, caption, signage text, symmetrical composition, mirrored halves, centred subject, subject on the centre line, matching pairs, tidy rows, one-point perspective straight on, catalogue-perfect look, perfectly made bed, staged showroom, CGI, 3D render, illustration, painting, digital art, oversaturated, neon colours, HDR, halos, over-sharpened, plastic look, glossy stock photo, teal and orange grade, Instagram filter, tilt-shift, fisheye, warped horizon, bent verticals, duplicated objects, cloned trees, portrait, close-up of a person, visible face, blurred face, face turned to camera, eye contact, posing, extra fingers, extra limbs, AI look
```

---

## 6. Slot index (60 slots)

| Slot | Section | Frame | Photo |
|---|---|---|---|
| 1 | Hero | Full-screen photo; the two headline pills and the scroll fly-through are crops of it | 1 |
| 2 | Welcome | Tall card, 4:5 (cut-out on a dusk gradient) | 4 |
| 3 | Welcome | Tall card, 4:5 | 11 |
| 4 | Welcome | Wide card, 16:10 | 19 |
| 5 | Opening paragraph | Pill after "hawksbill turtles" | 21 |
| 6 | Opening paragraph | Pill after "giant tortoises" | 42 |
| 7 | Opening paragraph | Pill after "the people who come to learn from them" | 18 |
| 8 | Island marquee | Pill before "Takamaka forest" | 35 |
| 9 | Island marquee | Pill before "38 hectares of seagrass" | 24 |
| 10 to 15 | Habitats deck | Fringing reef, nesting beach, seagrass meadow, mangrove creek, takamaka forest, granite glacis | 29, 19, 24, 36, 35, 37 |
| 16 to 21 | Species cards | Hawksbill, green turtle, giant tortoise, magpie-robin, coco de mer, fruit bat | 20, 30, 42, 38, 39, 41 |
| 22 to 25 | Stay villa cards, 4:3 | Takamaka House, Lagoon Pavilion, Kaz Morne, Field Cabin | 9, 13, 6, 16 |
| 26 to 29 | Stay heading hover trail | Four small pop-out pictures | 10, 14, 7, 8 |
| 30 to 33 | Villa drawers, 3:2 | Takamaka House, Lagoon Pavilion, Kaz Morne, Field Cabin | 12, 15, 5, 17 |
| 34 to 39 | Days photo slats | Nest watch, nursery dive, Morne Sérène, tortoise rounds, young rangers, sunset sail | 22, 31, 40, 43, 23, 28 |
| 40 | Slow evenings | Masked headline: full-screen photo shrinking into the word "evenings" | 44 |
| 41 to 42 | Slow evenings | Arched frames, 3:4 | 46, 45 |
| 43 to 45 | The reef | Full-screen media scale, steps 2011, 2017, 2026 | 33, 31, 34 |
| 46 | Monthly survey card | Small card that grows to full screen | 40 |
| 47 to 58 | Gallery reel, January to December | 4:3, 3:4, 4:3, 3:2, 1:1, 4:5, 1:1, 3:2, 4:5, 3:2, 4:5, 3:2 | 21, 27, 39, 25, 32, 18, 26, 28, 2, 20, 41, 44 |
| 59 | Work marquee | Pill after "Coral nursery" | 31 |
| 60 | Footer | Long window strip | 3 |

Photo 5 is also the social sharing image (1.91:1, keeps the middle 79% of the height).

---

## 7. Generating and replacing

- **Sizes:** 16:10 at 3200 x 2000, 16:9 at 3200 x 1800, 3:2 at 3000 x 2000, 4:3 at 2800 x 2100, 1:1 at 2400 x 2400, 4:5 at 2000 x 2500, 3:4 at 1950 x 2600. If the tool can't, upscale with a plain photo upscaler, not a "creative" one.
- **Midjourney v7:** add `--ar W:H --style raw --stylize 50 --no` and the Avoid list. Flux or SDXL: keep CFG low (3 to 4.5 for Flux, 4 to 6 for SDXL).
- **Camera words** (body, lens, exposure) are steering words. No generator obeys them exactly, but they pull the result toward real optics. Keep them in.
- **Replacing a file:** save it over the old one in `public/media/` under the same name (JPEG, quality 95, no chroma subsampling: it is the master copy, visitors get the AVIF/WebP copies), then run `python3 tools/make-photos.py NN-slug.jpg`. Two exceptions: photo 1's hero cuts (`01-jetty-hero-800/1280.avif/.webp`) are the whole of photo 1 at 800 and 1280 px wide, and photo 4 is a WebP whose sky is keyed out to transparent. Gemini images carry a sparkle mark 48 px wide, centred 120 px in from the bottom right corner; remove it before saving.

---

# Batch 1: The north landing and the open sea (photos 1 to 3)

Same shore, same jetty and boathouse, same horizon with Praslin's hills low on the left. Generate 1 first and use it as the reference for 2.

### 1 · Jetty and boathouse at the north landing (hero) · `01-jetty.jpg`

Slots: 1 (hero, full screen). Generate 16:10. Tightest crop: phones keep the middle 29% of the width. The two headline pills ("Wake up [pill] on an island", "run for [pill] its turtles") are cut from the spots 66% across and 80% down (30% of the width) and 30% across and 60% down (24% of the width), and the first pill grows into the whole photo as you scroll. No people.

```text
A real photograph of the timber jetty and small boathouse at the north landing of a granite island in the Seychelles, 07:40 on a clear morning. The jetty runs out over shallow turquoise water from the lower left toward the middle of the frame, its end and one moored wooden launch sitting just right of centre in the lower third; the boathouse with a weathered tin roof stands on the shore left of centre, a concrete helipad edge visible on the slope above it among takamaka trees and rounded pink granite. Clear water shows sand ripples and dark coral heads. Shot on a Sony A7R V with a 35mm lens at f/8, 1/500 s, ISO 100, from a granite rock slightly above the shore. COMPOSITION: an angled three-quarter view, the jetty on a diagonal rather than straight ahead, uneven spacing between the boathouse, the launch and the trees, one plank slightly warped, a coiled rope left on the deck. Keep the jetty end and the boathouse roof bold and simple so they read in a pill 40 px wide. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 2 · Night sky over the jetty · `02-night-sky.jpg`

Slots: 55 (gallery, September, 4:5) and the lightbox. Generate 4:5. Shown whole. No people.

```text
A real photograph of the Milky Way over the same timber jetty and boathouse on a moonless September night. The jetty enters from the lower left and ends a little right of centre, one wooden launch moored at its end, one warm lamp on the boathouse wall reflected in black, glassy water. The galactic core rises at a slant through the upper two thirds, sky deep blue-black with faint green airglow at the horizon, a few low clouds over Praslin lit orange from below. Shot on a Sony A7 IV with a 20mm f/1.8 lens, 15 s, ISO 3200, on a tripod, natural noise in the shadows. COMPOSITION: an off-axis viewpoint from the shore with the horizon tilted by nothing but placed low and off centre, the lamp and boat grouped unevenly to one side, one star trail slightly elongated, the jetty railing slightly crooked. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 3 · Dawn over the open sea · `03-dawn.jpg`

Slots: 60 (footer window, a long strip 4.18:1 on desktop, 2.39:1 on phones). Generate 16:9. Tightest crop: the middle 42% of the height. Keep the horizon and the islets inside that band. No people.

```text
A real photograph of first light over a calm sea from the north shore, the sky pink and lilac fading to pale gold at the horizon. Two small granite islets sit on the horizon left of centre at unequal distances, the low hills of Praslin a faint blue line further right, a band of soft cloud catching colour above them. The sea is smooth with long low swell, the light path broken and uneven. Shot on a Fujifilm GFX 100S with a 63mm lens at f/8, 1/125 s, ISO 100. COMPOSITION: the horizon sits just below the middle of the frame and every feature on it is spaced unevenly, nothing mirrored, one islet partly hidden by haze, a single seabird low over the water to the right. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 2: Kaz Morne on the ridge (photos 4 to 8)

One house throughout: a 1928 plantation house with a steep red-brown tin roof, a wraparound veranda on thin posts, pale timber walls, grey-green louvred shutters, palms and granite boulders around it on the ridge. Generate 5 first and use it as the reference for 4 and 6.

### 4 · Kaz Morne on the ridge (cut-out) · `04-kaz-ridge.webp`

Slots: 2 (welcome, tall card, 4:5, shown with the right side favoured, object position 62%). Generate 4:5. Shown whole on every screen. The sky gets keyed out and the house sits on the site's own dusk gradient, so the sky must be one flat pale colour with no clouds. No people.

```text
A real photograph of Kaz Morne, an old plantation house with a steep red-brown tin roof and a wraparound veranda, standing on a granite ridge at dusk with its veranda lamps lit, latanier and coconut palms around it and big rounded pink boulders in the foreground. The house sits right of centre in the lower half, the ridge line falling away to the left. The sky behind is a single flat, even, pale grey-blue with no clouds, no gradient and no birds, so it can be cut out cleanly. Shot on a Canon EOS R5 with a 50mm lens at f/8, 1/60 s, ISO 400. COMPOSITION: seen from below and to one side, the roof ridge on a slant, palms leaning at different angles, one shutter half open and one lamp brighter than the other. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 5 · Kaz Morne at dusk · `05-kaz-morne.jpg`

Slots: 32 (Kaz Morne drawer, 3:2). Also the social sharing image (1.91:1). Generate 3:2. Tightest crop: the sharing image keeps the middle 79% of the height. No people.

```text
A real photograph of Kaz Morne at blue hour, the old plantation house on the ridge with warm light in every window and along the veranda, its steep tin roof dark against a deep blue sky with the last orange at the horizon. The house fills the middle of the frame slightly left of centre, seen from the garden at a three-quarter angle, palms on the right, a granite boulder and a path of flat stones in the foreground. Shot on a Sony A7R V with a 35mm lens at f/5.6, 1/15 s, ISO 800, handheld against a post. COMPOSITION: an off-axis three-quarter view so the veranda recedes on a diagonal, windows lit at different brightness, a chair turned away on the veranda, one shutter hanging slightly crooked. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 6 · Veranda above the cloud · `06-kaz-veranda.jpg`

Slots: 24 (Kaz Morne villa card, 4:3). Generate 4:3. Shown whole. No people.

```text
A real photograph from the Kaz Morne veranda at 06:30, morning cloud filling the valley below like a white sea, the summit of the next ridge rising out of it, the real sea a pale line beyond. In the foreground the worn timber veranda floor, a thin post, two mismatched wooden chairs and a small table with an enamel coffee pot and one cup. The chairs sit right of centre, the cloud and ridge fill the left two thirds. Shot on a Fujifilm X-T5 with a 23mm lens at f/8, 1/250 s, ISO 160. COMPOSITION: an angled view along the veranda, the posts on a diagonal, the chairs at different angles and one pushed back, a folded blanket left on one seat. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 7 · Kaz Morne main bedroom · `07-kaz-bedroom.jpg`

Slots: 28 (Stay heading hover trail, small, 0.74:1 to 1.26:1). Generate 1:1. Tightest crop: the middle 74% of the width. No people.

```text
A real photograph of the main bedroom of Kaz Morne in late morning: a dark hardwood four-poster bed with white cotton, the sheets slightly rumpled, a tall window with grey-green louvred shutters folded open to the east reef and the sea, a ceiling fan, old timber floorboards. The window and the corner of the bed meet just left of centre. Shot on a Canon EOS R5 with a 24mm lens at f/5.6, 1/60 s, ISO 400, natural light only. COMPOSITION: seen from a corner of the room at an angle, the bed off to one side, one shutter open wider than the other, a linen shirt over a chair back. Keep the window light and the bed bold so they read in a 90 px picture. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 8 · Kaz Morne pool · `08-kaz-pool.jpg`

Slots: 29 (Stay heading hover trail, small, 0.74:1 to 1.26:1). Generate 1:1. Tightest crop: the middle 74% of the width. No people.

```text
A real photograph of the 20 m pool cut into the granite below Kaz Morne, its dark green-blue water still, the far edge meeting the sea and sky, rounded pink boulders rising on one side and a single latanier palm leaning over the water. Late afternoon light. The pool runs away from the camera on a diagonal from lower right, the waterline and the sea meeting just left of centre. Shot on a Sony A7 IV with a 24mm lens at f/8, 1/250 s, ISO 100. COMPOSITION: seen from one corner at an angle, never straight down the middle, a towel left on the granite, a few fallen leaves floating. Keep the bright pool shape bold so it reads small. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 3: The Takamaka Houses in the forest (photos 9 to 12)

Same houses on hardwood stilts, louvred timber walls, the same raised boardwalk and tall takamaka trunks. Late afternoon into dusk. Generate 9 first and use it as the reference.

### 9 · Takamaka House on the slope · `09-takamaka-house.jpg`

Slots: 22 (Takamaka House villa card, 4:3). Generate 4:3. Shown whole. No people.

```text
A real photograph of a Takamaka House at dusk: a timber house on tall hardwood stilts among huge takamaka trees on a forest slope, louvred walls half open, warm light on the deck and inside, the sky through the canopy still pale blue. The house sits right of centre in the middle of the frame, a second house just visible further up the slope on the left, the boardwalk curving up to them. Shot on a Canon EOS R5 with a 35mm lens at f/5.6, 1/30 s, ISO 800. COMPOSITION: seen from below on the slope at an angle, trunks at different distances and leaning, one louvre panel open wider than the rest, a pair of sandals left on the steps. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 10 · Boardwalk at night · `10-boardwalk.jpg`

Slots: 26 (Stay heading hover trail, small, 0.74:1 to 1.26:1). Generate 1:1. Tightest crop: the middle 74% of the width. No people.

```text
A real photograph of the raised timber boardwalk to the Takamaka Houses at night, low warm lights set into the rail every few metres, the boardwalk curving away into the dark forest, takamaka trunks and palm fronds lit softly from below. The curve bends left just above the middle of the frame. Shot on a Sony A7 IV with a 35mm lens at f/2, 1/30 s, ISO 3200, natural noise. COMPOSITION: an angled view from the side of the boardwalk so it curves away rather than running straight to a vanishing point, the lights unevenly spaced where the rail bends, one light dimmer, a leaf lying on the planks. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 11 · Takamaka House bedroom · `11-takamaka-bedroom.jpg`

Slots: 3 (welcome, tall card, 4:5). Generate 4:5. Shown whole. No people.

```text
A real photograph of a Takamaka House bedroom in late afternoon, the louvred timber walls folded open on two sides so the forest is right outside, a low king bed with white island-woven cotton, a reading lamp, warm light slanting in through the louvres in stripes. The bed sits in the lower half right of centre, green forest filling the open wall on the left. Shot on a Fujifilm X-T5 with a 16mm lens at f/5.6, 1/60 s, ISO 400. COMPOSITION: seen from a corner at an angle, the bed off-axis, the sheets turned back unevenly, a book left open face down, one louvre panel folded further than the other. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 12 · Outdoor bath · `12-takamaka-bath.jpg`

Slots: 30 (Takamaka House drawer, 3:2). Generate 3:2. Shown whole. No people.

```text
A real photograph of the outdoor bath of a Takamaka House: a deep bath carved from pink granite and a brass rain shower on a timber screen, takamaka branches overhead, late afternoon light coming through the leaves, a glimpse of sea between the trunks. The bath sits right of centre in the lower half, the shower and screen on the left. Shot on a Canon EOS R5 with a 24mm lens at f/8, 1/125 s, ISO 200. COMPOSITION: an angled view from one side, the screen boards uneven in height, a folded towel slightly askew on the granite rim, a few leaves on the water. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 4: The Lagoon Pavilions (photos 13 to 15)

Same pale timber deck, granite steps, plunge pool, white cotton and turquoise lagoon with the reef line beyond. Bright late morning. Generate 13 first and use it as the reference.

### 13 · Lagoon Pavilion terrace · `13-pavilion-terrace.jpg`

Slots: 23 (Lagoon Pavilion villa card, 4:3). Generate 4:3. Shown whole. No people.

```text
A real photograph of a Lagoon Pavilion terrace in late morning: a pale timber deck with a small dark-tiled plunge pool, two low loungers, the turquoise lagoon beyond and a white line of surf on the reef in the distance. The pool sits in the lower half left of centre, the loungers right, the lagoon filling the top half. Shot on a Sony A7R V with a 24mm lens at f/8, 1/500 s, ISO 100. COMPOSITION: seen from the pavilion doorway at an angle, the pool edge on a diagonal, the loungers turned at slightly different angles, a towel left on one, a wet footprint drying on the deck. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 14 · Steps into the lagoon · `14-pavilion-steps.jpg`

Slots: 27 (Stay heading hover trail, small, 0.74:1 to 1.26:1). Generate 1:1. Tightest crop: the middle 74% of the width. No people.

```text
A real photograph of rough pink granite steps going down from the edge of a pale timber deck into clear turquoise water, the sandy bottom and ripples visible, dark coral heads further out. The steps descend from the lower left toward the middle. Shot on a Fujifilm X-T5 with a 23mm lens at f/8, 1/500 s, ISO 125, looking down at an angle. COMPOSITION: the steps run on a diagonal, each stone a different size and one slightly tilted, sunlight broken unevenly on the water, a pair of fins left on the top step. Keep the bright water against the warm stone bold so it reads small. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 15 · Pavilion living room · `15-pavilion-living.jpg`

Slots: 31 (Lagoon Pavilion drawer, 3:2). Generate 3:2. Shown whole. No people.

```text
A real photograph of the living room of a Lagoon Pavilion: pale timber walls and ceiling, a low linen sofa and a woven rug, tall doors folded fully open to the deck and the turquoise water, bright late-morning light. The open doors and the water sit left of centre, the sofa right. Shot on a Canon EOS R5 with a 20mm lens at f/7.1, 1/60 s, ISO 320. COMPOSITION: seen from a corner at an angle, furniture grouped unevenly, a cushion fallen to one side, a glass of water on the floor by the sofa. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 5: The Field Cabin and field notes (photos 16 to 18)

Same weathered grey timber, plain furniture and working field gear beside the field station. Soft overcast light. Generate 16 first and use it as the reference.

### 16 · Field Cabin porch · `16-cabin-porch.jpg`

Slots: 25 (Field Cabin villa card, 4:3). Generate 4:3. Shown whole. No people.

```text
A real photograph of a simple Field Cabin: a small weathered timber cabin with a tin roof and a narrow porch, a faded canvas hammock strung across the porch, rubber boots by the door, dense green forest behind and a granite boulder at the corner. The cabin sits right of centre, the path to it coming in from the lower left. Shot on a Fujifilm X-T5 with a 35mm lens at f/5.6, 1/125 s, ISO 400, soft overcast light. COMPOSITION: seen from the path at an angle, the roof line on a slant, the hammock sagging unevenly, one boot fallen over, a wet towel on the rail. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 17 · Field Cabin desk · `17-cabin-desk.jpg`

Slots: 33 (Field Cabin drawer, 3:2). Generate 3:2. Shown whole. No people.

```text
A real photograph inside a Field Cabin: a plain timber desk under a window to the forest, a metal work lamp, a stack of field guides, a hand lens and a mug, a narrow bunk with a grey blanket against the far wall. The desk and window sit left of centre, the bunk right. Shot on a Sony A7 IV with a 24mm lens at f/4, 1/60 s, ISO 800, daylight from the window only. COMPOSITION: seen from the doorway at an angle, the books stacked crooked, the chair pushed back, a rain jacket on a hook. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 18 · Field notebook · `18-notebook.jpg`

Slots: 7 (opening paragraph pill after "the people who come to learn from them", about 2:1) and 52 (gallery, June, 4:5). Generate 4:5. Tightest crop: the pill keeps the middle 39% of the height, so the open pages must fill that band boldly. No people, no hands.

```text
A real photograph of an open field notebook on a weathered timber table, both pages filled with pencil sketches of cowrie and cone shells and handwritten notes too small to read, three real shells resting on the right-hand page and a pencil across the fold. The open notebook fills the middle band of the frame, tilted, slightly right of centre. Shot on a Canon EOS R5 with a 50mm lens at f/4, 1/125 s, ISO 200, soft window light from the left. COMPOSITION: seen from above at an angle, not flat-on, the notebook turned off square, the shells in an uneven cluster, one page corner curled and a grain of sand on the paper. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark. The table fills the frame; the notebook is not a framed picture.
```

---

# Batch 6: Anse Torti and the shore (photos 19 to 23)

Same pale coral sand and rounded pink granite boulders with dark vertical rain streaks. Morning into midday. Generate 19 first and use it as the reference.

### 19 · Anse Torti · `19-anse-torti.jpg`

Slots: 4 (welcome, wide card, 16:10) and 11 (Habitats, nesting beach, 1.72:1 desktop, 0.67:1 phone). Generate 16:10. Tightest crop: phones keep the middle 42% of the width. No people.

```text
A real photograph of Anse Torti at midday: a 540 m curve of pale sand between two headlands of huge rounded pink granite boulders, fresh turtle tracks crossing the sand from the waterline to the vegetation, clear turquoise water and a white line of surf on the reef. The tracks and the nearest boulders sit just right of centre, the beach curving away to the left. Shot on a Sony A7R V with a 24mm lens at f/9, 1/640 s, ISO 100, from the top of the beach. COMPOSITION: an angled view along the curve, boulders in uneven clusters of different sizes, one coconut husk half buried, the tracks wandering rather than straight. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 20 · Hawksbill nesting by day · `20-hawksbill-nesting.jpg`

Slots: 16 (Species, hawksbill, 1.12:1 desktop, 0.81:1 phone) and 56 (gallery, October, 3:2). Generate 3:2. Tightest crop: phones keep the middle 54% of the width. No people.

```text
A real photograph of a hawksbill turtle digging her nest in full daylight at the top of Anse Torti, sand flying from her back flippers, her patterned shell and hooked beak clear, beach vegetation and a granite boulder behind her. She sits just left of centre, filling the middle half of the frame. Shot from a respectful distance on a Canon EOS R5 with a 400mm lens at f/5.6, 1/1600 s, ISO 400, low to the sand. COMPOSITION: an angled view from behind and to the side, the turtle turned off-axis, sand spray uneven, one dry leaf and a broken shell in the foreground sand. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 21 · Hatchlings running to the sea · `21-hatchlings.jpg`

Slots: 5 (opening paragraph pill after "hawksbill turtles", about 2:1) and 47 (gallery, January, 4:3). Generate 4:3. Tightest crop: the pill keeps the middle 64% of the height, so the hatchlings must sit boldly in that band. No people.

```text
A real photograph of hawksbill hatchlings crossing pale wet sand toward small waves in soft early-morning light, taken at sand level. Five or six hatchlings at different distances, the nearest one slightly right of centre in the middle band, the others strung out unevenly toward the water, their tracks visible behind them. Shot on a Sony A7 IV with a 90mm macro lens at f/5.6, 1/1000 s, ISO 400, camera resting on the sand. COMPOSITION: a low angled view, the waterline on a slant, hatchlings never in a line, one flipping over a ridge of sand, a bit of seaweed in the foreground. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 22 · Measuring a nest at sunrise · `22-nest-team.jpg`

Slots: 34 (Days, hawksbill nest watch slat: 0.25:1 closed on desktop, about 1:1 open, 0.77:1 on phones). Generate 3:4. Tightest crop: the closed slat keeps the middle 33% of the width. People: yes.

```text
A real wide photograph of a researcher and two guests kneeling beside a small roped-off turtle nest at the top of Anse Torti at sunrise, measuring it with a tape and writing on a clipboard. They are seen from behind and to the side, small in the lower middle of the frame, faces not visible, heads turned down to the nest. Granite boulders and the pale sky with the first sun fill the upper part. Shot on a Fujifilm X-T5 with a 35mm lens at f/5.6, 1/500 s, ISO 200. COMPOSITION: the three people grouped unevenly, one standing up halfway, the rope sagging between stakes, footprints across the sand, the group slightly left of the centre line. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 23 · Young rangers at a rock pool · `23-young-rangers.jpg`

Slots: 38 (Days, young rangers slat: 0.25:1 closed on desktop, 0.77:1 on phones). Generate 3:4. Tightest crop: the middle 33% of the width. People: yes.

```text
A real wide photograph of two children and a guide crouched over a rock pool among pink granite at low tide, one child holding a small net and the guide holding an open field notebook. All three are seen from behind, small in the middle of the frame, no faces visible. The pool reflects the sky; the sea and a boulder fill the top third. Shot on a Canon EOS R5 with a 35mm lens at f/8, 1/500 s, ISO 200, mid-morning. COMPOSITION: the three at different heights and distances, one child leaning further in, a bucket tipped on its side, wet footprints on the rock, the group just right of the centre line. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 7: Baie Lanmer and the lagoon from the surface (photos 24 to 28)

Same shallow turquoise bay with dark seagrass patches, the island's green hills and granite on the skyline. Generate 24 first and use it as the reference.

### 24 · Baie Lanmer from above · `24-baie-lanmer.jpg`

Slots: 9 (island marquee pill before "38 hectares of seagrass", about 2:1) and 12 (Habitats, seagrass meadow, 1.72:1 desktop, 0.67:1 phone). Generate 16:10. Tightest crop: phones keep the middle 42% of the width; the pill keeps the middle 79% of the height. No people.

```text
A real drone photograph looking straight down over the seagrass meadow in Baie Lanmer: irregular dark green patches of seagrass on pale sand in shallow turquoise water, one green turtle visible as a small oval shape grazing near the middle of the frame. Light ripples and sun sparkle across the surface. Shot on a DJI Mavic 3 Pro Hasselblad camera at 24mm equivalent, f/4, 1/1000 s, ISO 100, 60 m up. COMPOSITION: the patches form uneven, organic shapes with no repeating pattern, one large dark patch just off centre, a lighter sand channel cutting across at an angle. Keep one bold dark-on-turquoise shape in the middle so the pill reads. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 25 · Kayaks on Baie Lanmer · `25-kayaks.jpg`

Slots: 50 (gallery, April, 3:2). Generate 3:2. Shown whole. People: yes.

```text
A real wide photograph of two kayakers crossing calm Baie Lanmer at sunrise, seen from behind and far away, small in the frame, their paddles mid-stroke. The two kayaks sit at different distances left of centre, the island's green hills and granite rising behind them, the water glassy with pink and gold light. Shot on a Sony A7 IV with a 70mm lens at f/5.6, 1/800 s, ISO 200, from the beach. COMPOSITION: the kayaks not side by side, one further ahead and angled differently, their wakes uneven, no faces visible. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 26 · Blacktip in the shallows · `26-blacktip.jpg`

Slots: 53 (gallery, July, 1:1). Generate 1:1. Shown whole. No people.

```text
A real photograph of a young blacktip reef shark about 60 cm long in ankle-deep clear water over white sand, seen from above, its black fin tips sharp, its shadow on the rippled sand below it. The shark is slightly left of centre, swimming on a diagonal. Shot on a Canon EOS R5 with a 70mm lens and a polarising filter at f/8, 1/1600 s, ISO 200, from the beach above. COMPOSITION: the shark turned off-axis, light ripples crossing the frame unevenly, a broken shell and a strand of seagrass on the sand near one edge. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 27 · Monsoon rain over the lagoon · `27-monsoon-rain.jpg`

Slots: 48 (gallery, February, 3:4). Generate 3:4. Shown whole. No people.

```text
A real photograph of a wall of rain sweeping across the lagoon in the north-west monsoon, dark grey cloud above, light breaking through behind it and lighting a patch of turquoise water, the island's granite headland on one side half lost in the rain. The rain wall slants down left of centre. Shot on a Fujifilm X-T5 with a 23mm lens at f/8, 1/500 s, ISO 320, from under a veranda. COMPOSITION: the light patch off centre, the cloud edge ragged, a palm frond bending in the wind at one side, drops on the water uneven. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 28 · Schooner at golden hour · `28-schooner.jpg`

Slots: 39 (Days, sunset sail slat: 0.25:1 closed on desktop, 0.77:1 on phones) and 54 (gallery, August, 3:2). Generate 3:2. Tightest crop: the closed slat keeps the middle 17% of the width, so the hull and mainsail must sit in the central vertical band. People: tiny silhouettes only.

```text
A real photograph of the 15 m wooden schooner Sérène II under full sail at golden hour, her tan sails glowing, the hills of Praslin low and blue behind her, the sea gold and calm. The schooner sits just right of the centre line, her tallest mast in the middle band. Two or three people on deck are tiny dark silhouettes. Shot on a Sony A7R V with a 135mm lens at f/5.6, 1/1000 s, ISO 200, from a tender. COMPOSITION: the hull at a three-quarter angle, heeling slightly, sails filled unevenly, a line trailing over the side, nothing lettered on the hull. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 8: Under the water (photos 29 to 34)

Same clear blue-green water, the same coral species (table and branching Acropora, brain coral), sun rays from above, 4 to 12 m deep. Photos 33 and 34 are a before/after pair: generate 34 first, then 33 with 34 as the image reference and the same viewpoint.

### 29 · Outer reef edge · `29-outer-reef.jpg`

Slots: 10 (Habitats, fringing reef, 1.72:1 desktop, 0.67:1 phone). Generate 16:10. Tightest crop: phones keep the middle 42% of the width. No people.

```text
A real underwater photograph at the outer reef edge at 10 m: table and branching corals stepping down a slope, a hawksbill turtle feeding on a sponge just right of centre, small fish scattered, blue water fading to depth on the left. Sun rays slant down from the surface. Shot on a Sony A7R V in a Nauticam housing with a 16-35mm lens at f/8, 1/200 s, ISO 400, natural light. COMPOSITION: the reef slope on a diagonal, coral heads of uneven sizes, the turtle angled away, one broken branch of coral. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 30 · Green turtle grazing · `30-green-turtle.jpg`

Slots: 17 (Species, green turtle, 1.12:1 desktop, 0.81:1 phone). Generate 1:1. Tightest crop: phones keep the middle 81% of the width. No people.

```text
A real underwater photograph of a green turtle grazing on seagrass in Baie Lanmer at 4 m, its head down among the blades, sunlight dancing on its shell and on the grass. The turtle sits slightly left of centre. Shot on a Canon EOS R5 in an Ikelite housing with a 16mm rectilinear lens at f/8, 1/250 s, ISO 320. COMPOSITION: seen from the side and a little above, the turtle turned off-axis, seagrass blades bending different ways, a remora on its shell, sand stirred up near its flipper. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 31 · Coral nursery ropes · `31-nursery.jpg`

Slots: 35 (Days, nursery dive slat: 0.25:1 closed, 0.77:1 phone), 44 (The reef, 2017 step, full screen: 1.6:1 desktop, 0.46:1 phone) and 59 (work marquee pill after "Coral nursery", about 2:1). Generate 16:10. Tightest crop: the closed slat keeps the middle 16% of the width and the phone screen the middle 29%, so the densest ropes go in the central vertical band. No people.

```text
A real underwater photograph of a coral nursery at 6 m: lines of rope strung between metal frames, young coral fragments growing along them in small brown, green and purple clusters, a parrotfish grazing nearby, light from the surface above. The ropes run at a slant across the frame, the densest cluster just left of the centre line. Shot on a Sony A7 IV in a Nauticam housing with a 16-35mm lens at f/7.1, 1/200 s, ISO 640. COMPOSITION: the ropes at different heights and slightly sagging, fragments of uneven size, one tag tied crookedly, particles drifting in the water. Keep one bold cluster in the middle band so the pill reads. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 32 · Reef survey divers · `32-survey-divers.jpg`

Slots: 51 (gallery, May, 1:1). Generate 1:1. Shown whole. People: yes.

```text
A real underwater photograph from above of two divers swimming a survey line over coral at 8 m, each holding a white slate, a yellow tape line laid across the reef. The divers are small in the frame, seen from above and behind, faces hidden by masks and angle, one ahead of the other left of centre. Shot on a Canon EOS R5 in an Ikelite housing with a 14mm lens at f/8, 1/250 s, ISO 400, natural light. COMPOSITION: the tape on a diagonal, the divers at different depths and angles, bubbles rising unevenly, coral heads of different sizes below. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 33 · East reef rubble, 2011 · `33-reef-2011.jpg`

Slots: 43 (The reef, first step, full screen: grows from an inset to 1.6:1 desktop, 0.46:1 phone; the "8%" count-up sits over it on a flat veil). Generate 16:10 from exactly the same viewpoint as photo 34. Tightest crop: phones keep the middle 29% of the width. No people.

```text
A real underwater photograph of the east reef in 2011: grey dead coral rubble and broken branches covered in short algae, a few small fish, flat grey-blue light, the same rocky outcrop and the same large dead table coral as in the matching 2026 photo, in the same places. The dead table coral sits just right of the centre line. Shot on an older Canon 5D Mark II in a housing with a 17-40mm lens at f/8, 1/125 s, ISO 400, slightly cooler and softer, an archive look but still a real photograph. COMPOSITION: identical angled viewpoint to photo 34, rubble scattered unevenly, one broken branch lying across another. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 34 · The same reef, 2026 · `34-reef-2026.jpg`

Slots: 45 (The reef, last step, full screen: 1.6:1 desktop, 0.46:1 phone; the "34%" count-up sits over it). Generate 16:10. Tightest crop: phones keep the middle 29% of the width. No people.

```text
A real underwater photograph of the east reef in 2026 from the same spot as the 2011 photo: dense living coral, table and branching corals in browns, greens and soft purple, schools of small blue and yellow fish, sun rays from above, the same rocky outcrop in the same place, a living table coral grown where the dead one stood just right of the centre line. Shot on a Sony A7R V in a Nauticam housing with a 16-35mm lens at f/8, 1/200 s, ISO 400, natural light. COMPOSITION: an angled view along the reef rather than straight on, fish grouped unevenly and some leaving the frame, coral heads of uneven sizes. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 9: Forest, granite and the summit (photos 35 to 41)

Same takamaka forest, latanier and coco de mer palms, pink granite with dark rain streaks, damp morning cloud; photos 40 and 41 are the same summit, morning and dusk. Generate 35 first and use it as the reference.

### 35 · Takamaka forest · `35-takamaka-forest.jpg`

Slots: 8 (island marquee pill before "Takamaka forest", about 2:1) and 14 (Habitats, takamaka forest, 1.72:1 desktop, 0.67:1 phone). Generate 16:10. Tightest crop: phones keep the middle 42% of the width; the pill keeps the middle 79% of the height. No people.

```text
A real photograph inside the takamaka forest: tall grey trunks, native latanier palms with fan leaves, ferns on the ground, morning light coming through the canopy in soft shafts. The brightest shaft of light falls just left of centre across one large trunk. Shot on a Fujifilm X-T5 with a 23mm lens at f/5.6, 1/125 s, ISO 640. COMPOSITION: trunks at uneven distances and leaning at different angles, one fallen branch across the ground, no clear path leading to a vanishing point. Keep the light shaft and trunk bold so the pill reads. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 36 · Mangrove creek at high tide · `36-mangrove.jpg`

Slots: 13 (Habitats, mangrove creek, 1.72:1 desktop, 0.67:1 phone). Generate 16:10. Tightest crop: phones keep the middle 42% of the width. No people.

```text
A real photograph of a narrow mangrove creek at high tide, arching roots reflected in still dark water, the bow of a green kayak just entering the lower right corner, the creek bending away left of centre. Shot on a Sony A7 IV with a 24mm lens at f/8, 1/125 s, ISO 400, soft morning light. COMPOSITION: the creek curving rather than running straight, roots in uneven clusters, a few fallen leaves floating, the reflection broken by a ripple. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 37 · Granite glacis under cloud · `37-glacis.jpg`

Slots: 15 (Habitats, granite glacis, 1.72:1 desktop, 0.67:1 phone). Generate 16:10. Tightest crop: phones keep the middle 42% of the width. No people.

```text
A real photograph of a bare pink granite slope streaked dark by rain in long vertical runnels, low grey cloud above, a white-tailed tropicbird in flight just right of centre against the cloud, a few hardy shrubs clinging to cracks. Shot on a Canon EOS R5 with a 50mm lens at f/8, 1/1000 s, ISO 400. COMPOSITION: the slope rising on a diagonal, streaks of uneven width, cloud tearing open in one place, one boulder perched off balance near the top. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 38 · Seychelles magpie-robin · `38-magpie-robin.jpg`

Slots: 19 (Species, magpie-robin, 1.12:1 desktop, 0.81:1 phone). Generate 1:1. Tightest crop: phones keep the middle 81% of the width. No people.

```text
A real wildlife photograph of a Seychelles magpie-robin, glossy black with a white wing patch, perched on a low mossy branch in the forest, coloured rings on its legs, head turned to one side. The bird sits slightly left of centre, the forest behind softly out of focus. Shot on a Sony A1 with a 600mm lens at f/5.6, 1/1000 s, ISO 1600. COMPOSITION: the branch on a diagonal, the bird off the centre line, one feather out of place, a leaf partly in front of the branch. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 39 · Coco de mer grove · `39-coco-de-mer.jpg`

Slots: 20 (Species, coco de mer, 1.12:1 desktop, 0.81:1 phone) and 49 (gallery, March, 4:3). Generate 4:3. Tightest crop: phones keep the middle 61% of the width. No people.

```text
A real photograph of young coco de mer palms in the grove below the lookout, huge pleated fan leaves catching side light, one leaf glowing translucent green just right of centre, darker palms behind. Shot on a Fujifilm GFX 100S with a 45mm lens at f/8, 1/125 s, ISO 400. COMPOSITION: leaves overlapping at different angles, one leaf split and torn at the edge, a dry brown frond hanging, no pair of matching palms. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 40 · Cloud lifting off Morne Sérène · `40-morne-summit.jpg`

Slots: 36 (Days, Morne Sérène slat: 0.25:1 closed, 0.77:1 phone) and 46 (monthly survey card that grows to full screen: about 1.5:1 desktop, tall on phones). Generate 3:2. Tightest crop: the closed slat keeps the middle 17% of the width, so the summit must sit in the central vertical band. No people.

```text
A real photograph of the bare granite summit of Morne Sérène, 241 m, above the forest at 07:30, morning cloud lifting off it in torn wisps, the sea and far islands visible beyond through gaps. The summit dome sits just left of the centre line, the cloud trailing to the right. Shot on a Sony A7R V with a 70mm lens at f/8, 1/500 s, ISO 200, from a lower ridge. COMPOSITION: the summit seen at an angle, the cloud uneven and ragged, one dead tree on the skyline, the forest below in layered haze. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 41 · Fruit bats at dusk · `41-fruit-bats.jpg`

Slots: 21 (Species, fruit bat, 1.12:1 desktop, 0.81:1 phone) and 57 (gallery, November, 4:5). Generate 4:5. Tightest crop: desktop keeps the middle 71% of the height. No people.

```text
A real photograph of Seychelles fruit bats flying out over the same granite summit at dusk, the sky still orange at the horizon and deep blue above, the bats dark shapes with wings spread, the largest one just right of centre. Shot on a Canon EOS R5 with a 100-400mm lens at 200mm, f/5.6, 1/1600 s, ISO 3200. COMPOSITION: the bats scattered unevenly at different sizes and angles, one wing blurred, the summit edge low on a slant. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 10: La Plaine tortoises (photos 42 to 43)

Same old plantation lawn at La Plaine, takamaka shade and dappled late-morning light, the same giant tortoises. Generate 42 first and use it as the reference.

### 42 · Tortoise under a takamaka · `42-tortoise.jpg`

Slots: 6 (opening paragraph pill after "giant tortoises", about 2:1) and 18 (Species, giant tortoise, 1.12:1 desktop, 0.81:1 phone). Generate 4:3. Tightest crop: phones keep the middle 61% of the width; the pill keeps the middle 64% of the height. No people.

```text
A real photograph of an Aldabra giant tortoise resting in dappled shade under a takamaka tree on the old plantation lawn, its domed shell scarred and mossy at the edges, head stretched out low over the grass. The tortoise fills the middle band just left of centre. Shot on a Fujifilm X-T5 with a 56mm lens at f/4, 1/500 s, ISO 200, low to the ground. COMPOSITION: seen from the side at an angle, the shell off the centre line, a second tortoise far behind and out of focus, fallen takamaka leaves scattered unevenly. Keep the shell and head bold so the pill reads. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 43 · Tortoise weigh-in · `43-tortoise-weigh.jpg`

Slots: 37 (Days, tortoise rounds slat: 0.25:1 closed, 0.77:1 phone). Generate 3:4. Tightest crop: the middle 33% of the width. People: yes.

```text
A real wide photograph of the keeper and a guest coaxing a giant tortoise onto a low platform scale on the plantation lawn, one holding a handful of leaves in front of it. The tortoise is the subject, in the middle of the frame; the two people stand behind it and to the side, seen from behind and cropped at the shoulders by the top of the frame, so no faces are visible. Shot on a Canon EOS R5 with a 35mm lens at f/5.6, 1/500 s, ISO 200, dappled light. COMPOSITION: the scale at an angle, the tortoise half on it, the people unevenly placed, a clipboard on the grass. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

# Batch 11: The old stone buildings at evening (photos 44 to 46)

Same coral-stone walls, dark timber, warm lamp light and clay bowls. Generate 44 first and use it as the reference.

### 44 · Kalorife at dusk · `44-kalorife.jpg`

Slots: 40 (Slow evenings masked headline: full screen 1.6:1 desktop, 0.46:1 phone, painted inside the letters of the word "evenings" before it shrinks into the heading) and 58 (gallery, December, 3:2). Generate 16:10. Tightest crop: phones keep the middle 29% of the width. Inside the word, only bold light and dark shapes read, so put the lanterns and the bright doorway across the middle band. People: yes, two or three guests far away.

```text
A real photograph inside the Kalorife, the old stone copra drier now a restaurant, at dusk: long dark wooden tables under a high timber roof, lanterns lit along them, coral-stone walls glowing warm, a wide doorway on the left showing the last blue light over the sea. Two or three guests sit at the far end of one table, small in the frame and seen from across the room, faces not visible. The lantern line runs across the middle band at a slant. Shot on a Sony A7 IV with a 24mm lens at f/2.8, 1/60 s, ISO 1600, natural noise. COMPOSITION: an angled view down the room, tables not parallel to the frame, chairs pushed out unevenly, one lantern brighter than the rest, a folded napkin dropped on a bench. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 45 · Inside the Cinnamon House · `45-cinnamon-house.jpg`

Slots: 42 (Slow evenings, arched frame, 3:4). Generate 3:4. Shown whole; the arch rounds the top corners, so keep them plain. No people.

```text
A real photograph of a stone treatment room in the old cinnamon distillery, lit by one high window, warm light falling across a timber treatment bed with a white cotton sheet, a low shelf with clay bowls of cinnamon leaf, coconut oil and coarse sea salt. The window light lands just right of centre on the middle of the room. Shot on a Canon EOS R5 with a 35mm lens at f/4, 1/30 s, ISO 800. COMPOSITION: seen from a corner at an angle, bowls of different sizes grouped unevenly, the sheet folded back crookedly, a few cinnamon leaves fallen on the floor. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

### 46 · Octopus curry (kari zourit) · `46-kari-zourit.jpg`

Slots: 41 (Slow evenings, arched frame, 3:4). Generate 3:4. Shown whole; the arch rounds the top corners, so keep them plain. No people, no hands.

```text
A real photograph from above at an angle of kari zourit, octopus in a golden coconut curry, in a dark clay bowl with a mound of white rice beside it and a fresh cinnamon leaf, on a dark scarred wooden table, warm lamp light from one side. The bowl sits just below and left of centre. Shot on a Fujifilm X-T5 with a 56mm lens at f/4, 1/60 s, ISO 800. COMPOSITION: the bowl and rice off-axis, a spoon resting crooked, a few grains of rice spilled, a small glass half out of frame at one edge. EDGE TO EDGE: the photo fills the whole canvas to all four edges, no border, frame or corner mark.
```

---

## 8. What changed from round 2

- The site went from 118 photo slots to 60. Cut: photos on the island map cards (12), photo pills in the villa drawers' marquees (16), eight of the Stay heading's twelve trail pictures, two of three photos in each villa drawer, nine of the twelve pills in the two photo marquees, and the three photos in the guest-rating dots (now plain colour dots). Every effect is still there.
- 46 photos instead of 49. Dropped: the field station lab and the long table at Kaz Morne. Brought back: the blacktip (gallery, July) and the night sky (now in the gallery, September).
- The opening paragraph's third pill now shows the field notebook, since pills carry no people. The nest-team photo moved to the Days nest-watch slat.
- All photos are renumbered in batch order. Old to new: 01 to 03, 02 to 04, 03 to 21, 04 to 42, 05 to 22, 06 to 01, 07 to 44, 08 to 09, 09 to 40, 10 to 05, 11 to 14, 12 to 31, 13 to 45, 14 to 19, 15 to 36, 16 to 24, 18 to 35, 19 to 29, 20 to 37, 21 to 20, 22 to 30, 23 to 38, 24 to 39, 25 to 41, 26 to 11, 27 to 12, 28 to 10, 29 to 13, 30 to 15, 31 to 25, 32 to 06, 34 to 07, 35 to 08, 36 to 16, 37 to 17, 38 to 32, 40 to 43, 42 to 33, 43 to 34, 44 to 46, 45 to 23, 46 to 28, 47 to 18, 48 to 27, 49 to 02, 50 to 26. No number stayed the same.
