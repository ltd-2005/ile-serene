import files from 'virtual:media';
import { $$, env } from './env';

const have = new Set(files);
const exists = (src: string) => have.has(src.split('/').pop() || '');

function show(host: HTMLElement, src: string, alt = '') {
  if (host.dataset.loaded) return;
  host.dataset.loaded = '1';
  const img = new Image();
  img.decoding = 'async';
  img.alt = alt;
  img.src = src;
  img.decode().catch(() => undefined).then(() => {
    host.appendChild(img);
    requestAnimationFrame(() => img.classList.add('is-in'));
    host.classList.add('has-img');
  });
}

/** Photo slots: tinted blocks with a caption until the real file is in /public/media. */
export function initMedia() {
  const slots = $$<HTMLElement>('[data-img]').filter((el) => exists(el.dataset.img!));
  if (slots.length) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { const el = e.target as HTMLElement; show(el, el.dataset.img!, el.getAttribute('aria-label') ? '' : el.dataset.alt || ''); io.unobserve(el); }
    }, { rootMargin: '200% 200% 200% 200%' });
    slots.forEach((s) => io.observe(s));
    // after load, quietly fetch the rest, nearest first, three at a time
    if (!env.saveData) window.addEventListener('load', () => {
      const rest = slots.filter((s) => !s.dataset.loaded).sort((a, b) => Math.abs(a.getBoundingClientRect().top) - Math.abs(b.getBoundingClientRect().top));
      const next = () => { const el = rest.shift(); if (!el) return; if (el.dataset.loaded) return next(); show(el, el.dataset.img!); setTimeout(next, 120); };
      next(); next(); next();
    }, { once: true });
  }

  // foreground cut-out for the hero
  const ridge = $$<HTMLImageElement>('[data-swap]')[0];
  if (ridge && exists(ridge.dataset.swap!)) {
    ridge.src = ridge.dataset.swap!;
    ridge.decode().then(() => ridge.closest('.hl-ridge')?.classList.add('has-img')).catch(() => undefined);
  }

  // hero film
  const video = $$<HTMLVideoElement>('[data-video]')[0];
  if (video && exists(video.dataset.video!) && !env.saveData) {
    video.src = video.dataset.video!;
    video.preload = 'auto';
    const ok = () => video.classList.add('is-playing');
    video.addEventListener('playing', ok, { once: true });
    if (!env.reduced) video.play().catch(() => undefined);
    else video.addEventListener('loadeddata', ok, { once: true });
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
