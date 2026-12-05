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
- `src/styles/tokens.css` colours, type, spacing, easing (bright "morning" and dark "night ocean" themes, plus per-section tones set with `data-tone`)
- `src/fx/` motion and behaviour, one file per area (`hero.ts` holds the cloud effect in the hero)
- `public/media/` photos and films; see `ASSETS.md` for every file name

## Photos and films

Drop files into `public/media/` with the names in `ASSETS.md`. Missing files show as tinted blocks with a caption, so the page never looks broken. The hero silhouettes are generated SVG until `hero-dawn.mp4` and `hero-ridge.webp` arrive.

## Forms

The enquiry, pledge and newsletter forms post to Netlify Forms (hidden honeypot included). On another host, point `send()` in `src/fx/forms.ts` at your endpoint.

## Deploy

Netlify reads `netlify.toml` (build `npm run build`, publish `dist`). Any static host works with `dist/`.

## Accessibility and motion

Reduced-motion users get every final state with no intro, loops or pinned scenes. Custom cursor, magnetic buttons and tilt only run on a mouse at 1024 px and up. Dialogs trap focus and close on Escape.
