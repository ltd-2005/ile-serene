import files from 'virtual:media';
import sizes from './photo-sizes.json';
import { $, $$, env } from './env';

const have = new Set(files);
const exists = (src: string) => have.has(src.split('/').pop() || '');
/** Media paths are written as /media/...; resolve them against the site's base so a build in a subfolder still finds them. */
export const url = (src: string) => (src.startsWith('/media/') ? import.meta.env.BASE_URL + src.slice(1) : src);

/* Every .jpg has AVIF and WebP copies at full size and 720 px wide (tools/make-photos.py).
   The page asks for the smallest one that still covers its frame at the screen's pixel density. */
const SIZES = sizes as unknown as Record<string, [number, number]>;
/** Pixel size of an original photo, by file name. */
export const photoSize = (name: string): [number, number] | undefined => SIZES[name];
const avif = new Promise<boolean>((res) => {
  const t = new Image();
  t.onload = () => res(t.width > 0); t.onerror = () => res(false);
  t.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKW1kYXQSAAoIGAAGiAhoNCAyExlHh4Yhh5555oAAAJBAyRxhQr4=';
});
/* Screens sharper than 2x get the 2x file. On a slow link every photo first loads at 1x, and once the whole page is
   in, the ones that need it sharpen to 2x one at a time (sharpen() below). */
let dprMax = env.slowNet ? 1 : 2;
const dprCap = () => Math.min(window.devicePixelRatio || 1, dprMax);
/* A copy may be shown up to 10% larger than its pixels before the next one is fetched: nobody sees that, and the
   full copy is often three times the bytes of the 720 one. */
const SMALL_MAX = 720 * 1.1;
/* One copy per photo: a photo used by several frames gets the copy the largest one needs, counting every frame on
   the page that shows it (not only the one being filled), so a photo shown small at the top and large further down is
   fetched once. The largest size any frame has needed is remembered, so a frame that is hidden later (a deck card, a
   filtered tile) still counts. Once the full copy has been asked for, every frame uses it (the browser already has it).
   A photo with no measurable frame takes the full copy, or `none` if given. data-full: frames that grow to full
   screen later. */
type Tier = 'small' | 'full';
const chosen = new Map<string, Tier>();
const needOf = new Map<string, number>(); // largest CSS width a frame of this photo has needed so far
const framesOf = (src: string) => $$<HTMLElement>(`[data-img="${src}"]`);
/** CSS width a frame needs from the photo; null when it cannot be measured (hidden, detached). */
const cssNeed = (src: string, el: Element): number | null => {
  if (!el.isConnected) return null;
  if ((el as HTMLElement).dataset.full) return Infinity;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return null;
  const [iw, ih] = SIZES[src.split('/').pop() || ''] || [0, 0];
  // the frame is covered (object-fit: cover, 12% taller for the drift), so the width that matters can come from the height
  return Math.max(r.width, ih ? r.height * 1.12 * (iw / ih) : 0);
};
const tierFor = (src: string, need: number): Tier => {
  const [iw] = SIZES[src.split('/').pop() || ''] || [0];
  return iw > 720 && need * dprCap() <= SMALL_MAX ? 'small' : 'full';
};
const voteTier = (src: string, els: (Element | null | undefined)[], none: Tier = 'full'): Tier => {
  for (const e of new Set([...els, ...framesOf(src)])) {
    const n = e ? cssNeed(src, e) : null;
    if (n !== null) needOf.set(src, Math.max(n, needOf.get(src) || 0));
  }
  const n = needOf.get(src);
  return n === undefined ? chosen.get(src) || none : tierFor(src, n);
};
const fileName = (src: string, t: Tier, a: boolean) => url(src.replace(/\.jpg$/, `${t === 'small' ? '-720' : ''}.${a ? 'avif' : 'webp'}`));
const pickFor = (src: string, els: (Element | null | undefined)[], none: Tier = 'full') => avif.then((a) => {
  const name = src.split('/').pop() || '';
  if (!SIZES[name] || !name.endsWith('.jpg')) return url(src);
  // full is final, so there is nothing to measure (keeps layout reads out of scroll-time reveals)
  const t = chosen.get(src) === 'full' ? 'full' : voteTier(src, els, none);
  chosen.set(src, t);
  return fileName(src, t, a);
});
/** The file a photo uses on this page (for effects that paint it themselves, like the Stay heading's trail).
    A photo with no frame on the page takes the small copy. */
export const fileFor = (src: string) => pickFor(src, [], 'small');

function show(host: HTMLElement, src: string, alt = '', high = false): Promise<void> {
  if (host.dataset.loaded) return Promise.resolve();
  host.dataset.loaded = '1';
  return pickFor(src, [host]).then((file) => new Promise<void>((done) => {
    const img = new Image();
    img.decoding = 'async';
    if (high) img.fetchPriority = 'high';
    img.alt = alt;
    img.src = file;
    const put = () => {
      host.appendChild(img);
      requestAnimationFrame(() => img.classList.add('is-in'));
      host.classList.add('has-img');
      done();
    };
    img.decode().then(put, () => { if (img.complete && img.naturalWidth) put(); else done(); });
  }));
}

/** Fetch-and-decode once per file, shared by every slot that uses it. */
const cache = new Map<string, Promise<void>>();
function fetchFile(file: string) {
  let p = cache.get(file);
  if (!p) {
    const im = new Image();
    im.decoding = 'async';
    im.fetchPriority = 'low';
    im.src = file;
    p = im.decode().catch(() => undefined);
    cache.set(file, p);
  }
  return p;
}
export const prefetch = (src: string, els: Element[] = []) => pickFor(src, els).then(fetchFile);

/** Slow links: once every photo is in at 1x, raise the cap to 2x and fetch the full copy of each photo whose frames
    need it, nearest first, one at a time. Frames already showing it swap only after the sharper file has loaded and
    decoded (no flicker); the rest are shown later with the sharp file straight from the cache. */
async function sharpen() {
  if (!env.slowNet || env.saveData || (window.devicePixelRatio || 1) <= 1 || dprMax >= 2) return;
  dprMax = 2;
  const a = await avif;
  const vh = window.innerHeight;
  const dist = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.bottom < 0 ? -r.bottom + vh : Math.max(0, r.top - vh); };
  // every photo fetched so far at the small size, shown or only fetched ahead by the queue
  const todo = [...chosen.keys()]
    .filter((src) => chosen.get(src) === 'small' && tierFor(src, needOf.get(src) ?? Infinity) === 'full')
    .map((src) => ({ src, d: Math.min(Infinity, ...framesOf(src).map(dist)) }))
    .sort((x, y) => x.d - y.d);
  for (const { src } of todo) {
    const file = fileName(src, 'full', a);
    chosen.set(src, 'full');
    await fetchFile(file);
    // every frame showing it, marquee copies included (they are clones, made after the photo was in)
    framesOf(src).forEach((f) => { const im = f.querySelector<HTMLImageElement>(':scope > img'); if (im) im.src = file; });
  }
}

const settled = (img: HTMLImageElement | null) => new Promise<void>((res) => {
  if (!img || (img.complete && img.naturalWidth)) return res();
  img.addEventListener('load', () => res(), { once: true });
  img.addEventListener('error', () => res(), { once: true });
});
const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
};

/** Resolves once the first screen is in (the hero photo and any photo frame on screen at load), or after 2.5 s.
    Everything else waits for it, so on a slow link the photos the visitor is looking at arrive first. */
export let firstScreen: Promise<void> = Promise.resolve();

/** Photo slots: tinted blocks with a caption until the real file is in /public/media.
    First screen first: frames on screen at load start at once at high priority; everything else within three
    screens is held until those are in (or 2.5 s), then starts nearest first. A held frame that scrolls into view
    starts at once. Once the first screen is in, a background queue pulls the rest in, nearest first, four at a time,
    and on a slow link sharpens them afterwards. */
export function initMedia() {
  const slots = $$<HTMLElement>('[data-img]').filter((el) => exists(el.dataset.img!));
  const reveal = (el: HTMLElement, high = false) => show(el, el.dataset.img!, el.getAttribute('aria-label') ? '' : el.dataset.alt || '', high);
  const now = slots.filter(onScreen);
  firstScreen = Promise.race([
    Promise.all([settled($<HTMLImageElement>('.hero-photo')), ...now.map((el) => reveal(el, true))]).then(() => undefined),
    new Promise<void>((r) => setTimeout(r, 2500)),
  ]);
  if (!slots.length) return;
  let open = false;
  const held = new Set<HTMLElement>();
  // a held frame that comes on screen before the first screen is in starts at once
  const view = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { const el = e.target as HTMLElement; view.unobserve(el); held.delete(el); reveal(el, true); }
  });
  /* Frames inside a strip that clips or scrolls sideways (the gallery reel, the Days slats on phones, the loop deck
     with reduced motion) never count as near on their own, because an observer stops at a clipping ancestor: they
     would wait until they slid into the strip's window and fade in there. So such a strip is watched as one, and
     when it comes near every frame in it starts. */
  const groups = new Map<Element, HTMLElement[]>();
  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      for (const el of groups.get(e.target) || [e.target as HTMLElement]) {
        if (open) reveal(el); else { held.add(el); view.observe(el); }
      }
    }
  }, { rootMargin: '300% 300% 300% 300%' });
  slots.forEach((s) => {
    const g = s.closest('.reel, .slat-row, .loop-stage, [data-media-group]');
    if (!g) return near.observe(s);
    if (!groups.has(g)) { groups.set(g, []); near.observe(g); }
    groups.get(g)!.push(s);
  });
  firstScreen.then(() => {
    open = true;
    view.disconnect();
    const vh = window.innerHeight;
    [...held].map((el) => ({ el, r: el.getBoundingClientRect() }))
      .sort((x, y) => Math.abs(x.r.top + x.r.height / 2 - vh / 2) - Math.abs(y.r.top + y.r.height / 2 - vh / 2))
      .forEach(({ el }) => reveal(el));
    held.clear();
  });

  // background queue: every picture on the page is decoded before you scroll to it
  const urls = [...new Set(slots.map((s) => s.dataset.img!))];
  // photos that only live in the villa drawers (inside <template>) go last
  const later = [...new Set($$<HTMLTemplateElement>('template').flatMap((t) => $$<HTMLElement>('[data-img]', t.content).map((el) => el.dataset.img!)))].filter((u) => exists(u) && !urls.includes(u));
  const firstTop = new Map<string, HTMLElement>(), all = new Map<string, HTMLElement[]>();
  slots.forEach((s) => { const u = s.dataset.img!; if (!firstTop.has(u)) firstTop.set(u, s); all.set(u, [...(all.get(u) || []), s]); });
  const pending = new Set(urls);
  const pick = () => {
    let best = '', bd = Infinity;
    const vh = window.innerHeight;
    for (const u of pending) {
      const r = firstTop.get(u)!.getBoundingClientRect();
      // things below the fold come first, then anything above
      const d = r.top >= -vh ? Math.max(0, r.top - vh) : Math.abs(r.bottom) + 4 * vh;
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  };
  let running = 0;
  const worker = (): void => {
    const u = pick() || later.shift();
    if (!u) { if (!running) sharpen(); return; }
    pending.delete(u);
    running++;
    prefetch(u, all.get(u)).then(() => { running--; worker(); });
  };
  // the queue waits for the first screen, so it never competes with it, then runs four at a time (a slow link: two).
  // It does not wait for the page's load event: the near-screen frames above hold that back, and every second the
  // queue sits idle is a photo further down that might not be in when the visitor gets there.
  // On Save-Data or 2G only the near-screen observer above runs.
  if (env.saveData) return;
  const start = () => { for (let i = 0; i < (env.slowNet ? 2 : 4); i++) worker(); };
  firstScreen.then(() => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 300 }) : setTimeout(start, 50)));
}

/** Build a placeholder figure (used by the drawer, lightbox and hover preview). */
export function phFrom(src: HTMLElement | null, extra = '') {
  const fig = document.createElement('figure');
  fig.className = `ph ${extra}`.trim();
  if (!src) return fig;
  fig.setAttribute('style', src.getAttribute('style') || '');
  const label = src.dataset.label || src.querySelector('.ph-cap')?.textContent || '';
  const cap = document.createElement('span'); cap.className = 'ph-cap'; cap.textContent = label; fig.append(cap);
  const img = src.dataset.img || src.dataset.preview;
  if (img && exists(img)) show(fig, img, src.dataset.alt || src.getAttribute('aria-label') || '');
  return fig;
}

export function hydrate(root: ParentNode) {
  $$<HTMLElement>('[data-img]', root).filter((el) => exists(el.dataset.img!)).forEach((el) => show(el, el.dataset.img!));
}
