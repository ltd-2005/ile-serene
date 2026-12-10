import { $, $$, env, gsap, clamp } from './env';

/* =====================================================================================================
   Depth and print: four effects, each in one or two chosen places, never site-wide.
   - Halftone: the 2011 reef photo is an archive print (ink dots on paper) until the living reef takes over;
     the Tide Letter panel carries a corner of printed dots.
   - Cursor parallax: the footer window's view shifts against the pointer, like looking out past a frame
     (the hero photo's pan lives in hero.ts, next to its scroll scale).
   - Scroll parallax: photos marked data-depth drift at their own speed against the page.
   - Kinetic type: the footer wordmark rises stretched out of its baseline with the scroll, and its letters
     stretch up under the pointer and spring back.
   Transforms and opacity only; every canvas is painted once (and again only when its size or theme changes).
   Reduced motion: none of the motion; the halftone print stays, because it is a still image.
   ===================================================================================================== */

type Lum = (u: number, v: number) => number; // brightness 0..1 at a point given as fractions of the box
type Dots = { cell: number; angle?: number; ink: string; paper?: string; max?: number };

/** Paints a halftone of `lum` into the canvas at CSS size w x h: one dot per cell of a rotated grid, the dot's
    area following the darkness, so the shading is made of dot size alone (as in print). */
export function paintHalftone(c: HTMLCanvasElement, w: number, h: number, lum: Lum, o: Dots) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
  if (c.width !== W) c.width = W;
  if (c.height !== H) c.height = H;
  const ctx = c.getContext('2d', { alpha: !o.paper })!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (o.paper) { ctx.fillStyle = o.paper; ctx.fillRect(0, 0, w, h); } else ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = o.ink;
  const s = o.cell, a = ((o.angle ?? 45) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  const cx = w / 2, cy = h / 2, n = Math.ceil(Math.hypot(w, h) / 2 / s) + 1;
  // full darkness gives a dot of 0.66 cell: neighbours just merge, as solid ink does in a real screen
  const rMax = s * (o.max ?? 0.66);
  ctx.beginPath();
  for (let j = -n; j <= n; j++) {
    for (let i = -n; i <= n; i++) {
      const gx = i * s, gy = j * s;
      const x = cx + gx * ca - gy * sa, y = cy + gx * sa + gy * ca;
      if (x < -s || y < -s || x > w + s || y > h + s) continue;
      const d = 1 - lum(clamp(x / w, 0, 1), clamp(y / h, 0, 1));
      const r = rMax * Math.sqrt(Math.max(0, d));
      if (r < 0.3) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

/** Brightness sampler for an image drawn with object-fit: cover into a w x h box, levels stretched so a flat,
    grey photo still prints with real blacks and clean paper. */
function imageLum(img: HTMLImageElement, w: number, h: number, cell: number): Lum {
  const sw = Math.max(8, Math.ceil((w / cell) * 2)), sh = Math.max(8, Math.ceil((h / cell) * 2));
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  const iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(sw / iw, sh / ih);
  ctx.drawImage(img, (sw - iw * k) / 2, (sh - ih * k) / 2, iw * k, ih * k);
  const px = ctx.getImageData(0, 0, sw, sh).data;
  const L = new Float32Array(sw * sh), hist = new Uint32Array(256);
  for (let i = 0; i < L.length; i++) {
    const l = 0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2];
    L[i] = l; hist[Math.min(255, l | 0)]++;
  }
  const pct = (q: number) => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= q * L.length) return v; } return 255; };
  const lo = pct(0.01), hi = Math.max(lo + 1, pct(0.995));
  return (u, v) => {
    const l = L[Math.min(sh - 1, (v * sh) | 0) * sw + Math.min(sw - 1, (u * sw) | 0)];
    return clamp((l - lo) / (hi - lo), 0, 1) ** 0.8;
  };
}

/** Figures with data-halftone get a canvas over their photo, printed from it once the photo has loaded. */
function printPhotos() {
  $$<HTMLElement>('[data-halftone]').forEach((fig) => {
    const c = document.createElement('canvas');
    c.className = 'ht';
    c.setAttribute('aria-hidden', 'true');
    fig.append(c);
    let img: HTMLImageElement | null = null, lastW = 0, lastH = 0, queued = 0;
    const paint = () => {
      queued = 0;
      // the canvas covers the same box as the photo (.ph > img is 112% tall for the drift)
      const w = fig.clientWidth, h = Math.round(fig.clientHeight * 1.12);
      if (!img || w < 2 || h < 2 || (w === lastW && h === lastH)) return;
      lastW = w; lastH = h;
      const cell = clamp(w / 190, 5, 8);
      const [ink, paper] = (fig.dataset.halftone || '#17302e #ebe5d6').split(/\s+/);
      paintHalftone(c, w, h, imageLum(img, w, h, cell), { cell, ink, paper });
      fig.classList.add('is-printed');
    };
    const later = () => {
      if (queued) return;
      const idle = window.requestIdleCallback ? (f: () => void) => window.requestIdleCallback(f, { timeout: 600 }) : (f: () => void) => window.setTimeout(f, 60);
      queued = 1;
      idle(paint);
    };
    const found = () => {
      const i = fig.querySelector(':scope > img') as HTMLImageElement | null;
      if (!i || img) return;
      img = i;
      (i.complete && i.naturalWidth ? Promise.resolve() : i.decode()).then(later, () => undefined);
    };
    found();
    if (!img) {
      const mo = new MutationObserver(() => { found(); if (img) mo.disconnect(); });
      mo.observe(fig, { childList: true });
    }
    let rw = window.innerWidth;
    new ResizeObserver(() => { if (img && (Math.abs(window.innerWidth - rw) > 40 || !lastW)) { rw = window.innerWidth; later(); } }).observe(fig);
  });
}

/** A corner of printed dots behind the Tide Letter panel: heavy at the top right, thinning to nothing. */
function printPanel() {
  const panel = $('[data-dots]');
  if (!panel) return;
  const c = document.createElement('canvas');
  c.className = 'ht-dots';
  c.setAttribute('aria-hidden', 'true');
  panel.prepend(c);
  let last = '';
  const paint = () => {
    const w = panel.clientWidth, h = panel.clientHeight;
    const ink = getComputedStyle(c).color;
    const key = `${w}x${h}:${ink}`;
    if (w < 2 || h < 2 || key === last) return;
    last = key;
    const R = Math.min(w * 0.9, h * 1.1);
    paintHalftone(c, w, h, (u, v) => {
      const d = Math.hypot((1 - u) * w, v * h * 1.15) / R;
      const t = clamp(d, 0, 1);
      return 0.12 + 0.88 * (t * t * (3 - 2 * t)); // smoothstep: darkest in the corner
    }, { cell: 9, angle: 45, ink, max: 0.6 });
  };
  new ResizeObserver(paint).observe(panel);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
}

/** Elements marked data-depth drift against the scroll: positive numbers lag behind the page (far away),
    bigger numbers move more. Distances are a share of the screen height, halved on phones. */
function scrollDepth() {
  if (env.reduced || env.lowPower) return;
  $$<HTMLElement>('[data-depth]').forEach((el) => {
    const d = parseFloat(el.dataset.depth || '0');
    if (!d) return;
    const amt = () => d * window.innerHeight * (window.innerWidth < 768 ? 0.5 : 1);
    el.style.willChange = 'transform';
    gsap.fromTo(el, { y: () => amt() * 0.5 }, {
      y: () => -amt() * 0.5, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
  });
}

/** The footer window: the view behind the frame shifts against the pointer anywhere over the footer, as if
    you moved your head. Desktop pointers only; the scroll pan on the photo itself is untouched (this moves
    the photo inside it, on the separate `translate` property). */
function windowPan() {
  const foot = $('[data-footer]'), win = $('[data-window]');
  if (!foot || !win || env.reduced || !env.finePointer) return;
  const ph = $('.fw-ph', win)!;
  win.classList.add('is-pan');
  const o = { x: 0, y: 0 };
  let img: HTMLElement | null = null;
  const write = () => {
    img ||= ph.querySelector(':scope > img');
    if (img) img.style.translate = `${o.x.toFixed(2)}% ${o.y.toFixed(2)}%`;
  };
  const tx = gsap.quickTo(o, 'x', { duration: 1.4, ease: 'power3.out', onUpdate: write });
  const ty = gsap.quickTo(o, 'y', { duration: 1.4, ease: 'power3.out', onUpdate: write });
  let r: DOMRect | null = null;
  foot.addEventListener('pointerenter', () => (r = null));
  foot.addEventListener('pointermove', (e) => {
    r ||= win.getBoundingClientRect();
    const nx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
    const ny = clamp((e.clientY - (r.top + r.height / 2)) / Math.max(r.height, window.innerHeight / 2), -1, 1);
    tx(-nx * 2.2); ty(-ny * 2.6);
  }, { passive: true });
  window.addEventListener('scroll', () => (r = null), { passive: true });
  foot.addEventListener('pointerleave', () => { tx(0); ty(0); });
}

/** Footer wordmark: letters rise out of their baseline stretched tall and settle as the footer scrolls in
    (scrubbed, so they answer the scroll both ways); under the pointer they stretch up and spring back. */
function kineticWordmark() {
  const mark = $('[data-wordmark]');
  if (!mark || env.reduced) return;
  const letters = $$<HTMLElement>('.wm > span', mark).filter((l) => (l.textContent || '').trim());
  // each letter gets an inner span: the scroll moves the outer, the pointer stretches the inner
  const inner = letters.map((l) => {
    const i = document.createElement('span');
    i.className = 'wm-i';
    i.append(...Array.from(l.childNodes));
    l.append(i);
    return i;
  });
  mark.classList.add('is-kinetic');
  const tl = gsap.timeline({ scrollTrigger: { trigger: mark, start: 'top bottom', end: 'top 38%', scrub: true } });
  letters.forEach((l, i) => tl.fromTo(l, { yPercent: 104, scaleY: 1.9 }, { yPercent: 0, scaleY: 1, duration: 0.55, ease: 'power3.out' }, i * 0.05));

  if (!env.finePointer) return;
  const spring = { duration: 0.8, ease: 'elastic.out(1, 0.45)' };
  const q = inner.map((el) => ({ el, sy: gsap.quickTo(el, 'scaleY', spring), on: false, x: 0 }));
  let fs = 100, queued = false, px = 0, dirty = true;
  const measure = () => {
    fs = parseFloat(getComputedStyle(mark).fontSize) || 100;
    q.forEach((l) => { const r = l.el.parentElement!.getBoundingClientRect(); l.x = r.left + r.width / 2; });
    dirty = false;
  };
  const frame = () => {
    queued = false;
    if (dirty) measure();
    const R = fs * 0.95;
    for (const l of q) {
      const d = Math.abs(l.x - px);
      if (d < R) { const f = (1 - d / R) ** 2; l.sy(1 + 0.24 * f); l.on = true; }
      else if (l.on) { l.sy(1); l.on = false; }
    }
  };
  mark.addEventListener('pointerenter', () => (dirty = true));
  window.addEventListener('scroll', () => (dirty = true), { passive: true });
  window.addEventListener('resize', () => (dirty = true));
  mark.addEventListener('pointermove', (e) => { px = e.clientX; if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
  mark.addEventListener('pointerleave', () => q.forEach((l) => { if (l.on) { l.sy(1); l.on = false; } }));
}

export function initDepth() {
  printPhotos();
  printPanel();
  scrollDepth();
  windowPan();
  kineticWordmark();
}
