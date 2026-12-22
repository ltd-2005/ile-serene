import { $, $$, env, gsap, clamp, queueRefresh } from './env';

type Win = { el: HTMLElement; c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; cx: number; cy: number; zw: number; ox: number; oy: number; tx: number; ty: number };

/**
 * Hero: one photo sits full-bleed behind the linen page and shows through a window under the headline.
 * Two pill windows inside the headline show the same photo, zoomed on two spots (drawn from the one decoded image).
 * Scrolling opens the window until the photo fills the screen; the page sheet then slides up over it.
 */
export function initHero() {
  const hero = $('[data-hero]');
  if (!hero) return { intro: () => undefined };
  const stage = $('[data-hero-stage]', hero)!;
  const pic = $('[data-hero-pic]', hero)!;
  const photo = $<HTMLImageElement>('.hero-photo', hero)!;
  const copy = $('[data-hero-copy]', hero)!;
  const title = $('.hero-title', hero)!;
  const more = $('.hero-more', hero);
  const shade = $('.hero-pic-shade', hero)!;
  const cap = $('.hero-pic-cap', hero)!;
  const header = $('[data-header]');
  const lines = $$('.hero-title .line > span', hero);
  const dot = $('.hero-dot', hero);
  const flyEl = $('.hero-win[data-fly]', hero) || $('.hero-win', hero)!;
  const st = { p: 0 };
  let flyWin: Win | undefined; // set once the pills are built below

  /* ---------- reduced motion: a still window under the copy ---------- */
  const still = () => {
    const H = stage.clientHeight, side = Math.max(innerWidth * 0.04, 16);
    const top = Math.min(copy.offsetTop + copy.offsetHeight + clamp(H * 0.05, 24, 48), H - 150);
    pic.style.clipPath = `inset(${top.toFixed(1)}px ${side.toFixed(1)}px 24px ${side.toFixed(1)}px round 8px)`;
  };

  /* ---------- the fly-through ---------- */
  // Geometry is measured with the headline at rest (no transform), once per resize, never per frame. Everything is
  // in stage pixels. The photo's aspect comes from the file's own width and height attributes.
  const A = (Number(photo.getAttribute('width')) || 3) / (Number(photo.getAttribute('height')) || 2);
  const g = { W: 1, H: 1, px: 0, py: 0, pw: 1, ph: 1, ox: 0, oy: 0, Smax: 1, Dc: 1, Lc: 0, Tc: 0 };
  const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const sine = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;
  const measure = () => {
    const prev = title.style.transform;
    title.style.transform = 'none';
    const sr = stage.getBoundingClientRect(), fr = flyEl.getBoundingClientRect(), tr = title.getBoundingClientRect();
    title.style.transform = prev;
    g.W = sr.width; g.H = sr.height;
    g.px = fr.left - sr.left; g.py = fr.top - sr.top; g.pw = Math.max(1, fr.width); g.ph = Math.max(1, fr.height);
    // the pill's centre relative to the headline's own box: the point the headline scales around
    g.ox = fr.left + fr.width / 2 - tr.left; g.oy = fr.top + fr.height / 2 - tr.top;
    // big enough that the pill's straight middle covers the screen once its round ends have squared off
    g.Smax = 1.06 * Math.max(g.W / g.pw, g.H / g.ph);
    // the photo at cover size, placed where object-position 58% 60% would place it
    g.Dc = Math.max(g.W, g.H * A); g.Lc = (g.W - g.Dc) * 0.58; g.Tc = (g.H - g.Dc / A) * 0.6;
    Object.assign(photo.style, { inset: 'auto', left: `${g.Lc.toFixed(1)}px`, top: `${g.Tc.toFixed(1)}px`, width: `${g.Dc.toFixed(1)}px`, height: `${(g.Dc / A).toFixed(1)}px`, objectFit: 'fill', transformOrigin: '0 0' });
    lastT = lastClip = lastPh = '';
  };
  let lastClip = '', lastT = '', lastPh = '', flying = false;
  const apply = () => {
    if (env.reduced) { still(); return; }
    const p = st.p;
    const t = clamp(p / 0.86, 0, 1);
    if (flying !== p > 0.0005) {
      flying = p > 0.0005;
      hero.classList.toggle('is-flying', flying);
    }
    // the zoom is exponential, so the flight keeps one speed instead of rushing at the end
    const S = Math.pow(g.Smax, sine(t));
    const m = smooth(0, 0.62, t);
    const c0x = g.px + g.pw / 2, c0y = g.py + g.ph / 2;
    const cx = c0x + (g.W / 2 - c0x) * m, cy = c0y + (g.H / 2 - c0y) * m;
    const tf = t > 0 ? `translate(${(cx - c0x).toFixed(2)}px, ${(cy - c0y).toFixed(2)}px) scale(${S.toFixed(4)})` : '';
    if (tf !== lastT) {
      lastT = tf;
      title.style.transformOrigin = `${g.ox.toFixed(1)}px ${g.oy.toFixed(1)}px`;
      title.style.transform = tf;
    }
    // the window is the pill's box at this scale; its round ends square off in the last part of the flight
    const w = g.pw * S, h = g.ph * S, l = cx - w / 2, tp = cy - h / 2;
    const r = (h / 2) * (1 - smooth(0.5, 0.94, t));
    const lim = (v: number) => Math.max(-g.W, v).toFixed(1);
    const clip = t >= 1 ? 'inset(0px)' : `inset(${lim(tp)}px ${lim(g.W - l - w)}px ${lim(g.H - tp - h)}px ${lim(l)}px round ${r.toFixed(1)}px)`;
    if (clip !== lastClip) { lastClip = clip; pic.style.clipPath = clip; }
    // the photo inside starts as exactly the pill's crop, carried along with the pill, and widens to the whole photo
    // at cover size. Its edges are blended linearly, so the photo covers the window at every step.
    const cw = flyWin || { cx: 0.5, cy: 0.5, zw: 0.3, ox: 0, oy: 0 };
    const sw = cw.zw, sh = sw * A * (g.ph / g.pw);
    const sx = clamp(cw.cx - sw / 2 + cw.ox * sw, 0, 1 - sw), sy = clamp(cw.cy - sh / 2 + cw.oy * sh, 0, 1 - sh);
    const D0 = g.pw / sw;
    const D1 = D0 * S, L1 = cx + (g.px - sx * D0 - c0x) * S, T1 = cy + (g.py - (sy * D0) / A - c0y) * S;
    const b = smooth(0.08, 0.96, t);
    const D = D1 + (g.Dc - D1) * b, L = L1 + (g.Lc - L1) * b, T = T1 + (g.Tc - T1) * b;
    const ph = `translate(${(L - g.Lc).toFixed(1)}px, ${(T - g.Tc).toFixed(1)}px) scale(${(D / g.Dc).toFixed(4)})`;
    if (ph !== lastPh) { lastPh = ph; photo.style.transform = ph; }
    // the rest of the copy is gone before the growing headline can reach it; the headline flies on past the edges
    const f = clamp(p / 0.06, 0, 1);
    if (more) { more.style.opacity = String(1 - f); more.style.transform = f ? `translate3d(0, ${(f * 24).toFixed(1)}px, 0)` : ''; more.style.visibility = f >= 1 ? 'hidden' : ''; }
    copy.style.visibility = t >= 1 ? 'hidden' : '';
    shade.style.opacity = String(smooth(0.72, 1, t));
    cap.style.opacity = String(clamp((p - 0.86) / 0.14, 0, 1));
    // the header turns light only once the photo is behind all of it
    header?.classList.toggle('over-photo', tp <= 0 && l <= 0 && l + w >= g.W);
  };
  const refit = () => { if (!env.reduced) measure(); apply(); };

  if (!env.reduced) {
    gsap.to(st, {
      p: 1, ease: 'none', onUpdate: apply,
      scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 1.05)}`, scrub: true, invalidateOnRefresh: true },
    });
  }

  /* ---------- pill windows: crops of the same photo ---------- */
  const wins: Win[] = $$<HTMLElement>('.hero-win', hero).map((el) => {
    // data-crop: the spot's centre (x, y as fractions of the photo) and the crop width as a fraction of the photo
    const [cx, cy, zw] = (el.dataset.crop || '0.5 0.5 0.3').split(/\s+/).map(Number);
    const c = el.querySelector('canvas')!;
    return { el, c, ctx: c.getContext('2d', { alpha: false })!, cx, cy, zw, ox: 0, oy: 0, tx: 0, ty: 0 };
  });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const sizeWins = () => wins.forEach((w) => { w.c.width = Math.max(1, Math.round(w.el.clientWidth * dpr)); w.c.height = Math.max(1, Math.round(w.el.clientHeight * dpr)); });
  sizeWins();

  // the pills read from a plain copy of the file the page chose: an <img> with srcset reports a density-corrected
  // natural size, which does not match the pixels drawImage reads. Same URL, so it comes from the cache.
  const src = new Image();
  const draw = () => {
    if (!src.complete || !src.naturalWidth) return;
    const sw0 = src.naturalWidth, sh0 = src.naturalHeight;
    for (const w of wins) {
      const cw = w.c.width, ch = w.c.height;
      if (cw < 2 || ch < 2) continue;
      w.ox += (w.tx - w.ox) * 0.08; w.oy += (w.ty - w.oy) * 0.08;
      const sw = w.zw * sw0, sh = (sw * ch) / cw;
      const sx = clamp(w.cx * sw0 - sw / 2 + w.ox * sw, 0, sw0 - sw);
      const sy = clamp(w.cy * sh0 - sh / 2 + w.oy * sh, 0, sh0 - sh);
      w.ctx.drawImage(src, sx, sy, sw, sh, 0, 0, cw, ch);
    }
  };
  flyWin = wins.find((w) => w.el === flyEl);
  const ro = new ResizeObserver(() => { sizeWins(); draw(); refit(); });
  wins.forEach((w) => ro.observe(w.el));
  refit();
  const winRo = new ResizeObserver(refit);
  winRo.observe(stage); winRo.observe(copy);
  window.addEventListener('load', refit, { once: true });
  document.fonts?.ready.then(refit);
  const shown = () => {
    pic.classList.add('is-in');
    src.decoding = 'async';
    src.src = photo.currentSrc || photo.src;
    src.decode().then(draw).catch(() => undefined);
  };
  if (photo.complete && photo.naturalWidth) shown();
  else photo.addEventListener('load', shown, { once: true });

  // the pills redraw only while the pointer drift is still settling, on the shared ticker
  let running = false;
  const loop = () => {
    const drifting = wins.some((w) => Math.abs(w.tx - w.ox) > 0.0004 || Math.abs(w.ty - w.oy) > 0.0004);
    if (drifting && st.p < 0.002) draw();
    else { running = false; gsap.ticker.remove(loop); }
  };
  const wake = () => { if (!running) { running = true; gsap.ticker.add(loop); } };

  // the pill windows look a little toward the pointer
  if (env.finePointer && !env.reduced) {
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      wins.forEach((w, i) => { w.tx = nx * (i ? -0.18 : 0.18); w.ty = ny * 0.14; });
      wake();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { wins.forEach((w) => { w.tx = 0; w.ty = 0; }); wake(); });
  }

  /* ---------- headline letters shy away from the pointer and spring back ---------- */
  if (env.finePointer && !env.reduced) letterPush(hero, title, () => st.p < 0.002);

  /* ---------- intro: lines rise, the pills open the words apart ---------- */
  const fades = $$('.hero-lead, .hero-actions, .hero-tags', hero);
  const narrow = innerWidth < 768;
  if (!env.reduced) {
    gsap.set(lines, { yPercent: 60, autoAlpha: 0 });
    // wide screens: the pills grow and push the words apart (the lines never wrap there). Phones wrap the
    // headline, so a growing pill would re-wrap it and shove the copy below down: there the pill keeps its
    // width and opens with a transform instead.
    gsap.set(wins.map((w) => w.el), narrow ? { scale: 0 } : { width: 0 });
    if (dot) gsap.set(dot, { scale: 0 });
    gsap.set(fades, { autoAlpha: 0, y: 20 });
  }
  const intro = () => {
    if (env.reduced) return;
    const tl = gsap.timeline({ defaults: { ease: 'settle' }, onComplete: () => { if (!narrow) gsap.set(wins.map((w) => w.el), { clearProps: 'width' }); refit(); queueRefresh(); } });
    tl.to(lines, { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.12 }, 0)
      .to(wins.map((w) => w.el), narrow
        ? { scale: 1, duration: 1.3, stagger: 0.14, clearProps: 'scale' }
        : { width: (i, el: HTMLElement) => `${parseFloat(getComputedStyle(el.closest('.hero-title')!).fontSize) * 1.72}px`, duration: 1.3, stagger: 0.14, onUpdate: () => { sizeWins(); draw(); } }, 0.35)
      .to(dot, { scale: 1, duration: 0.9, ease: 'back.out(2.4)' }, 0.9)
      .to(fades, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09 }, 0.7);
  };
  return { intro };
}

/**
 * Splits the headline's words into letters (the pills and the dot stay as they are) and pushes each letter
 * away from the pointer with a little tilt; letters spring back when it leaves. Transforms only, no layout shift.
 */
function letterPush(hero: HTMLElement, title: HTMLElement, live: () => boolean) {
  title.setAttribute('aria-label', (title.textContent || '').replace(/\s+/g, ' ').trim());
  const letters: HTMLElement[] = [];
  $$<HTMLElement>('.line > span', title).forEach((line) => {
    [...line.childNodes].forEach((n) => {
      if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim()) return;
      // one run per text node keeps it a single flex item, so spacing and wrapping match the plain text
      const run = document.createElement('span');
      run.className = 'hl-run';
      run.setAttribute('aria-hidden', 'true');
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { run.append(' '); return; }
        const word = document.createElement('span');
        word.className = 'hl-word';
        for (const ch of part) {
          const l = document.createElement('span');
          l.className = 'hl';
          l.textContent = ch;
          word.append(l);
          letters.push(l);
        }
        run.append(word);
      });
      line.replaceChild(run, n);
    });
  });

  type L = { el: HTMLElement; x: number; y: number; on: boolean; qx: (v: number) => void; qy: (v: number) => void; qr: (v: number) => void };
  const spring = { duration: 0.9, ease: 'elastic.out(1, 0.42)' };
  const ls: L[] = letters.map((el) => ({
    el, x: 0, y: 0, on: false,
    qx: gsap.quickTo(el, 'x', spring), qy: gsap.quickTo(el, 'y', spring), qr: gsap.quickTo(el, 'rotation', spring),
  }));

  // letter centres relative to the title, measured without the current push
  let fs = 100;
  const measure = () => {
    const t = title.getBoundingClientRect();
    fs = parseFloat(getComputedStyle(title).fontSize) || 100;
    for (const l of ls) {
      const r = l.el.getBoundingClientRect();
      const tx = Number(gsap.getProperty(l.el, 'x')) || 0, ty = Number(gsap.getProperty(l.el, 'y')) || 0;
      l.x = r.left + r.width / 2 - tx - t.left; l.y = r.top + r.height / 2 - ty - t.top;
    }
  };
  let dirty = true;
  new ResizeObserver(() => (dirty = true)).observe(title);
  document.fonts?.ready.then(() => (dirty = true));
  hero.addEventListener('pointerenter', () => (dirty = true));
  setTimeout(() => (dirty = true), 3200); // after the intro has settled the lines

  let px = 0, py = 0, queued = false;
  const frame = () => {
    queued = false;
    if (!live()) return release();
    if (dirty) { measure(); dirty = false; }
    const t = title.getBoundingClientRect();
    const R = fs * 1.1, push = fs * 0.3;
    for (const l of ls) {
      const dx = l.x + t.left - px, dy = l.y + t.top - py;
      const d = Math.hypot(dx, dy);
      if (d < R) {
        const f = (1 - d / R) ** 2, k = d > 0.01 ? 1 / d : 0;
        l.qx(dx * k * f * push); l.qy(dy * k * f * push); l.qr(dx * k * f * 14);
        l.on = true;
      } else if (l.on) { l.qx(0); l.qy(0); l.qr(0); l.on = false; }
    }
  };
  const release = () => { for (const l of ls) if (l.on) { l.qx(0); l.qy(0); l.qr(0); l.on = false; } };
  hero.addEventListener('pointermove', (e) => {
    px = e.clientX; py = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }, { passive: true });
  hero.addEventListener('pointerleave', release);
}
