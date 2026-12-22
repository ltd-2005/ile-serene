# Photos for the Île Sérène site

46 photos fill 60 photo slots, and there is no video. Several photos appear in more than one slot. Until a file exists, its slots show a tinted block with a caption that starts with the photo's number.

**Prompts:** `docs/image-prompts.md` has one prompt per photo, the generation batches, how each slot crops its photo, and the full list of 60 slots.

**Numbering:** a file name is its number, then a short slug from its caption (`22-nest-team.jpg`). Numbers run 1 to 46 with no gaps and follow the generation batches in `tools/photo-batches.json`, so photos that must match sit next to each other. To renumber, change that list and run `python3 tools/renumber-photos.py`; it renames the files and every reference to them. Round 3 (22 Dec 2026) renumbered every photo; the old-to-new list is at the end of `docs/image-prompts.md`.

**People:** no portraits and no close-ups of anyone. People appear only in wide shots of two or three people doing something, small in the frame and turned away from the camera, and never in a photo that is also used as a pill.

**To replace a photo:** save the new file in `public/media/` under the same name, then run `python3 tools/make-photos.py NN-slug.jpg` to rebuild its AVIF/WebP copies. Photo 1 also has two hand-made hero cuts, `01-jetty-hero-800` and `01-jetty-hero-1200` (.avif and .webp), preloaded as the page's first image. Photo 4 is a WebP whose sky is keyed out to transparent.

| # | File name | Caption | Generate at | Used in | People |
|---|---|---|---|---|---|
| 1- | `01-jetty.jpg` | Jetty and boathouse at the north landing (hero) | 16:10 | hero, full screen | no |
| 2- | `02-night-sky.jpg` | Night sky over the jetty | 4:5 | gallery, September, 4:5 and the lightbox | no |
| 3- | `03-dawn.jpg` | Dawn over the open sea | 16:9 | footer window, a long strip 4.18:1 on desktop, 2.39:1 on phones | no |
| 4- | `04-kaz-ridge.webp` | Kaz Morne on the ridge (cut-out) | 4:5 | welcome, tall card, 4:5, shown with the right side favoured, object position 62% | no |
| 5- | `05-kaz-morne.jpg` | Kaz Morne at dusk | 3:2 | Kaz Morne drawer, 3:2. Also the social sharing image 1.91:1 | no |
| 6- | `06-kaz-veranda.jpg` | Veranda above the cloud | 4:3 | Kaz Morne villa card, 4:3 | no |
| 7- | `07-kaz-bedroom.jpg` | Kaz Morne main bedroom | 1:1 | Stay heading hover trail, small, 0.74:1 to 1.26:1 | no |
| 8- | `08-kaz-pool.jpg` | Kaz Morne pool | 1:1 | Stay heading hover trail, small, 0.74:1 to 1.26:1 | no |
| 9- | `09-takamaka-house.jpg` | Takamaka House on the slope | 4:3 | Takamaka House villa card, 4:3 | no |
| 10- | `10-boardwalk.jpg` | Boardwalk at night | 1:1 | Stay heading hover trail, small, 0.74:1 to 1.26:1 | no |
| 11- | `11-takamaka-bedroom.jpg` | Takamaka House bedroom | 4:5 | welcome, tall card, 4:5 | no |
| 12- | `12-takamaka-bath.jpg` | Outdoor bath | 3:2 | Takamaka House drawer, 3:2 | no |
| 13- | `13-pavilion-terrace.jpg` | Lagoon Pavilion terrace | 4:3 | Lagoon Pavilion villa card, 4:3 | no |
| 14- | `14-pavilion-steps.jpg` | Steps into the lagoon | 1:1 | Stay heading hover trail, small, 0.74:1 to 1.26:1 | no |
| 15- | `15-pavilion-living.jpg` | Pavilion living room | 3:2 | Lagoon Pavilion drawer, 3:2 | no |
| 16- | `16-cabin-porch.jpg` | Field Cabin porch | 4:3 | Field Cabin villa card, 4:3 | no |
| 17- | `17-cabin-desk.jpg` | Field Cabin desk | 3:2 | Field Cabin drawer, 3:2 | no |
| 18- | `18-notebook.jpg` | Field notebook | 4:5 | opening paragraph pill after "the people who come to learn from them", about 2:1 and gallery, June, 4:5 | no |
| 19- | `19-anse-torti.jpg` | Anse Torti | 16:10 | welcome, wide card, 16:10 and Habitats, nesting beach, 1.72:1 desktop, 0.67:1 phone | no |
| 20- | `20-hawksbill-nesting.jpg` | Hawksbill nesting by day | 3:2 | Species, hawksbill, 1.12:1 desktop, 0.81:1 phone and gallery, October, 3:2 | no |
| 21- | `21-hatchlings.jpg` | Hatchlings running to the sea | 4:3 | opening paragraph pill after "hawksbill turtles", about 2:1 and gallery, January, 4:3 | no |
| 22- | `22-nest-team.jpg` | Measuring a nest at sunrise | 3:4 | Days, hawksbill nest watch slat: 0.25:1 closed on desktop, about 1:1 open, 0.77:1 on phones | yes |
| 23- | `23-young-rangers.jpg` | Young rangers at a rock pool | 3:4 | Days, young rangers slat: 0.25:1 closed on desktop, 0.77:1 on phones | yes |
| 24- | `24-baie-lanmer.jpg` | Baie Lanmer from above | 16:10 | island marquee pill before "38 hectares of seagrass", about 2:1 and Habitats, seagrass meadow, 1.72:1 desktop, 0.67:1 phone | no |
| 25- | `25-kayaks.jpg` | Kayaks on Baie Lanmer | 3:2 | gallery, April, 3:2 | yes |
| 26- | `26-blacktip.jpg` | Blacktip in the shallows | 1:1 | gallery, July, 1:1 | no |
| 27- | `27-monsoon-rain.jpg` | Monsoon rain over the lagoon | 3:4 | gallery, February, 3:4 | no |
| 28- | `28-schooner.jpg` | Schooner at golden hour | 3:2 | Days, sunset sail slat: 0.25:1 closed on desktop, 0.77:1 on phones and gallery, August, 3:2 | yes |
| 29- | `29-outer-reef.jpg` | Outer reef edge | 16:10 | Habitats, fringing reef, 1.72:1 desktop, 0.67:1 phone | no |
| 30- | `30-green-turtle.jpg` | Green turtle grazing | 1:1 | Species, green turtle, 1.12:1 desktop, 0.81:1 phone | no |
| 31- | `31-nursery.jpg` | Coral nursery ropes | 16:10 | Days, nursery dive slat: 0.25:1 closed, 0.77:1 phone, The reef, 2017 step, full screen: 1.6:1 desktop, 0.46:1 phone and work marquee pill after "Coral nursery", about 2:1 | no |
| 32- | `32-survey-divers.jpg` | Reef survey divers | 1:1 | gallery, May, 1:1 | yes |
| 33- | `33-reef-2011.jpg` | East reef rubble, 2011 | 16:10 | The reef, first step, full screen: grows from an inset to 1.6:1 desktop, 0.46:1 phone; the "8%" count-up sits over it on a flat veil | no |
| 34- | `34-reef-2026.jpg` | The same reef, 2026 | 16:10 | The reef, last step, full screen: 1.6:1 desktop, 0.46:1 phone; the "34%" count-up sits over it | no |
| 35- | `35-takamaka-forest.jpg` | Takamaka forest | 16:10 | island marquee pill before "Takamaka forest", about 2:1 and Habitats, takamaka forest, 1.72:1 desktop, 0.67:1 phone | no |
| 36- | `36-mangrove.jpg` | Mangrove creek at high tide | 16:10 | Habitats, mangrove creek, 1.72:1 desktop, 0.67:1 phone | no |
| 37- | `37-glacis.jpg` | Granite glacis under cloud | 16:10 | Habitats, granite glacis, 1.72:1 desktop, 0.67:1 phone | no |
| 38- | `38-magpie-robin.jpg` | Seychelles magpie-robin | 1:1 | Species, magpie-robin, 1.12:1 desktop, 0.81:1 phone | no |
| 39- | `39-coco-de-mer.jpg` | Coco de mer grove | 4:3 | Species, coco de mer, 1.12:1 desktop, 0.81:1 phone and gallery, March, 4:3 | no |
| 40- | `40-morne-summit.jpg` | Cloud lifting off Morne Sérène | 3:2 | Days, Morne Sérène slat: 0.25:1 closed, 0.77:1 phone and monthly survey card that grows to full screen: about 1.5:1 desktop, tall on phones | no |
| 41- | `41-fruit-bats.jpg` | Fruit bats at dusk | 4:5 | Species, fruit bat, 1.12:1 desktop, 0.81:1 phone and gallery, November, 4:5 | no |
| 42- | `42-tortoise.jpg` | Tortoise under a takamaka | 4:3 | opening paragraph pill after "giant tortoises", about 2:1 and Species, giant tortoise, 1.12:1 desktop, 0.81:1 phone | no |
| 43- | `43-tortoise-weigh.jpg` | Tortoise weigh-in | 3:4 | Days, tortoise rounds slat: 0.25:1 closed, 0.77:1 phone | yes |
| 44- | `44-kalorife.jpg` | Kalorife at dusk | 16:10 | Slow evenings masked headline: full screen 1.6:1 desktop, 0.46:1 phone, painted inside the letters of the word "evenings" before it shrinks into the heading and gallery, December, 3:2 | yes |
| 45- | `45-cinnamon-house.jpg` | Inside the Cinnamon House | 3:4 | Slow evenings, arched frame, 3:4 | no |
| 46- | `46-kari-zourit.jpg` | Octopus curry (kari zourit) | 3:4 | Slow evenings, arched frame, 3:4 | no |
