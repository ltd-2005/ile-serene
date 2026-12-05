import files from 'virtual:media';
import { $$, env } from './env';

const have = new Set(files);
const exists = (src: string) => have.has(src.split('/').pop() || '');
/** Media paths are written as /media/...; resolve them against the site's base so a build in a subfolder still finds them. */
export const url = (src: string) => (src.startsWith('/media/') ? import.meta.env.BASE_URL + src.slice(1) : src);

function show(host: HTMLElement, src: string, alt = '') {
  if (host.dataset.loaded) return;
  host.dataset.loaded = '1';
  const img = new Image();
  img.decoding = 'async';
  img.alt = alt;
  img.src = url(src);
  img.decode().catch(() => undefined).then(() => {
    host.appendChild(img);
    requestAnimationFrame(() => img.classList.add('is-in'));
    host.classList.add('has-img');
  });
}

/** Fetch-and-decode once per file, shared by every slot that uses it. */
const cache = new Map<string, Promise<void>>();
export function prefetch(src: string) {
  let p = cache.get(src);
  if (!p) {
    const im = new Image();
    im.decoding = 'async';
    im.src = url(src);
    p = im.decode().catch(() => undefined);
    cache.set(src, p);
  }
  return p;
}

/** Photo slots: tinted blocks with a caption until the real file is in /public/media.
    Pictures are fetched well ahead of the reader: anything within three screens is shown at once,
    and a background queue pulls the rest in, nearest first, four at a time, as soon as the hero is up. */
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
    const firstTop = new Map<string, HTMLElement>();
    slots.forEach((s) => { if (!firstTop.has(s.dataset.img!)) firstTop.set(s.dataset.img!, s); });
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
      prefetch(u).then(worker);
    };
    const start = () => { for (let i = 0; i < (env.saveData ? 1 : 4); i++) worker(); };
    const kick = () => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 200));
    if (document.readyState === 'complete') kick(); else window.addEventListener('DOMContentLoaded', kick, { once: true });
  }

  // foreground cut-out for the hero
  const ridge = $$<HTMLImageElement>('[data-swap]')[0];
  if (ridge && exists(ridge.dataset.swap!)) {
    ridge.fetchPriority = 'high';
    ridge.src = url(ridge.dataset.swap!);
    ridge.decode().then(() => ridge.closest('.hl-ridge')?.classList.add('has-img')).catch(() => undefined);
  }

  // hero film: plays once from first light until the sun is up, then holds the last frame.
  // With reduced motion or data saver on, the still of the same dawn is shown instead.
  const video = $$<HTMLVideoElement>('[data-video]')[0];
  if (video && exists(video.dataset.video!)) {
    const still = video.dataset.still, poster = video.dataset.poster;
    const ok = () => video.classList.add('is-playing');
    if ((env.reduced || env.saveData) && still && exists(still)) {
      video.poster = url(still);
      video.preload = 'none';
      prefetch(still).then(ok);
    } else if (!env.saveData) {
      if (poster && exists(poster)) { video.poster = url(poster); prefetch(poster).then(ok); }
      video.src = url(video.dataset.video!);
      video.preload = 'auto';
      video.addEventListener('playing', ok, { once: true });
      if (!env.reduced) video.play().catch(() => undefined);
      else video.addEventListener('loadeddata', ok, { once: true });
    }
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
