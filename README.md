**Live site: https://ltd-2005.github.io/ile-serene/**

# Île Sérène website

The website for Île Sérène, a fictional protected granite island and nature sanctuary in the Seychelles, with fourteen villas, a field station and a reef restoration programme. Every name, figure, price and contact detail on the page is invented and should be checked before launch.

One long page with 15 sections, built with Vite, TypeScript, GSAP (ScrollTrigger, SplitText, Flip, Draggable, Inertia) and Lenis smooth scroll. All copy is static HTML in `src/partials/`, so the page reads without JavaScript and is indexable.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/
```

## Where things live

- `index.html` page shell; sections are pulled in from `src/partials/*.html` at build time
- `src/styles/tokens.css` colours, type, spacing, easing (light "linen and moss" and dark "night garden" themes, plus per-section tones set with `data-tone`; Newsreader for headings, Outfit for text)
- `src/fx/` motion and behaviour, one file per area (`hero.ts` holds the hero photo window and its two pill crops)
- `public/media/` photos; see `ASSETS.md` for every file name

## Photos

Drop files into `public/media/` with the names in `ASSETS.md`. Missing files show as tinted blocks with a caption, so the page never looks broken. The site uses 46 photos in 60 slots; `docs/image-prompts.md` has the prompt for each one, its batch and how every slot crops it.

File names start with the photo's number, then a slug from its caption (`22-nest-team.jpg`). The numbers follow the generation batches listed in `tools/photo-batches.json`; to renumber, edit that list and run `python3 tools/renumber-photos.py`, which renames the files and rewrites every reference. `tools/make-photos.py` reads names as they are, so the number is only for keeping the files in order.

The hero uses one photo, photo 1 (the north landing), served as `01-jetty-hero-800` and `01-jetty-hero-1280` (.avif and .webp) and preloaded in `index.html`; the two pill windows in the headline are drawn from that same photo. The site has no video.

## Forms

The enquiry and newsletter forms post to Netlify Forms (hidden honeypot included). On another host, point `send()` in `src/fx/forms.ts` at your endpoint.

## Deploy

The live site is on GitHub Pages. `.github/workflows/pages.yml` builds the site with `BASE=/ile-serene/` and publishes `dist/` on every push to `main`; it can also be run by hand from the Actions tab. In the repository settings, Pages must have its source set to **GitHub Actions**.

GitHub Pages only serves files, so the forms cannot submit there: they show their error message with the email address instead. Netlify reads `netlify.toml` (build `npm run build`, publish `dist`) and handles the forms. Any static host works with `dist/`.

## Accessibility and motion

Reduced-motion users get every final state with no intro, loops or pinned scenes. Custom cursor, magnetic buttons and tilt only run on a mouse at 1024 px and up. Dialogs trap focus and close on Escape.
