import files from 'virtual:media';
import sizes from './photo-sizes.json';
import { $$, env } from './env';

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
const dprCap = () => Math.min(window.devicePixelRatio || 1, 2);
/** Which copy of a photo to load for a frame of the given CSS size (0 x 0 = unknown, take the full one). */
export function variant(src: string, w = 0, h = 0, fmt: 'avif' | 'webp' = 'webp') {
  const name = src.split('/').pop() || '';
  const sz = SIZES[name];
  if (!sz || !name.endsWith('.jpg')) return src;
  const [iw, ih] = sz;
  // the frame is covered (object-fit: cover, 12% taller for the drift), so the width that matters can come from the height
  const need = Math.max(w, ih ? h * 1.12 * (iw / ih) : 0) * dprCap();
  const small = w > 0 && iw > 720 && need <= 760;
  return src.replace(/\.jpg$/, `${small ? '-720' : ''}.${fmt}`);
}
/* One copy per photo: a photo used by several frames gets the copy the largest visible one needs, and once the
   full copy has been asked for, every frame uses it (the browser already has it). Hidden frames (0 x 0) do not
   vote; a photo with no visible frame takes the full copy. data-full: frames that grow to full screen later. */
type Tier = 'small' | 'full';
const chosen = new Map<string, Tier>();
const tierOf = (src: string, el: Element): Tier | null => {
  if (!el.isConnected) return null;
  if ((el as HTMLElement).dataset.full) return 'full';
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return null;
  return variant(src, r.width, r.height).includes('-720.') ? 'small' : 'full';
};
const pickFor = (src: string, els: (Element | null | undefined)[]) => avif.then((a) => {
  const name = src.split('/').pop() || '';
  if (!SIZES[name] || !name.endsWith('.jpg')) return url(src);
  const votes = els.flatMap((e) => (e ? [tierOf(src, e)] : [])).filter((t): t is Tier => !!t);
  let t: Tier = votes.length ? (votes.includes('full') ? 'full' : 'small') : chosen.get(src) || 'full';
  if (chosen.get(src) === 'full') t = 'full';
  chosen.set(src, t);
  return url(src.replace(/\.jpg$/, `${t === 'small' ? '-720' : ''}.${a ? 'avif' : 'webp'}`));
});

function show(host: HTMLElement, src: string, alt = '') {
  if (host.dataset.loaded) return;
  host.dataset.loaded = '1';
  pickFor(src, [host]).then((file) => {
    const img = new Image();
    img.decoding = 'async';
    img.alt = alt;
    img.src = file;
    const put = () => {
      host.appendChild(img);
      requestAnimationFrame(() => img.classList.add('is-in'));
      host.classList.add('has-img');
    };
    img.decode().then(put, () => (img.complete && img.naturalWidth ? put() : undefined));
  });
}

/** Fetch-and-decode once per file, shared by every slot that uses it. */
const cache = new Map<string, Promise<void>>();
function fetchFile(file: string) {
  let p = cache.get(file);
  if (!p) {
    const im = new Image();
    im.decoding = 'async';
    im.src = file;
    p = im.decode().catch(() => undefined);
    cache.set(file, p);
  }
  return p;
}
export const prefetch = (src: string, els: Element[] = []) => pickFor(src, els).then(fetchFile);

/** Photo slots: tinted blocks with a caption until the real file is in /public/media.
    Pictures are fetched well ahead of the reader: anything within three screens is shown at once,
    and once the page has loaded a background queue pulls the rest in, nearest first, three at a time. */
export function initMedia() {
  const slots = $$<HTMLElement>('[data-img]').filter((el) => exists(el.dataset.img!));
  const reveal = (el: HTMLElement) => show(el, el.dataset.img!, el.getAttribute('aria-label') ? '' : el.dataset.alt || '');
  if (slots.length) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { const el = e.target as HTMLElement; reveal(el); io.unobserve(el); }
    }, { rootMargin: '300% 300% 300% 300%' });
    slots.forEach((s) => io.observe(s));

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
    const worker = (): void => {
      const u = pick() || later.shift();
      if (!u) return;
      pending.delete(u);
      prefetch(u, all.get(u)).then(worker);
    };
    // the queue waits for the page's own load (hero photo, fonts, near-screen photos) so it never competes with
    // the first screen, then runs three at a time; on Save-Data or 2G only the near-screen observer above runs
    if (env.saveData) return;
    const start = () => { for (let i = 0; i < 3; i++) worker(); };
    const kick = () => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 400 }) : setTimeout(start, 50));
    if (document.readyState === 'complete') kick(); else window.addEventListener('load', kick, { once: true });
  }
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
