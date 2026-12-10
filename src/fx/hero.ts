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
  const shade = $('.hero-pic-shade', hero)!;
  const cap = $('.hero-pic-cap', hero)!;
  const header = $('[data-header]');
  const lines = $$('.hero-title .line > span', hero);
  const dot = $('.hero-dot', hero);

  /* ---------- the photo's window ---------- */
  const st = { p: 0, open: env.reduced ? 1 : 0 };
  let top = 0, side = 0, H = 0;
  const measure = () => {
    H = stage.clientHeight;
    side = Math.max(innerWidth * 0.04, 16);
    const gap = clamp(H * 0.05, 24, 48);
    top = Math.min(copy.offsetTop + copy.offsetHeight + gap, H - 150);
  };
  let writePan: (() => void) | null = null;
  const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const apply = () => {
    const e = ease(clamp(st.p / 0.82, 0, 1));
    const closed = H - top; // how far the window still has to rise during the intro
    const wt = (top + closed * (1 - st.open)) * (1 - e);
    const ws = side * (1 - e), wb = 24 * (1 - e), wr = 8 * (1 - e);
    pic.style.clipPath = `inset(${wt.toFixed(1)}px ${ws.toFixed(1)}px ${wb.toFixed(1)}px ${ws.toFixed(1)}px round ${wr.toFixed(1)}px)`;
    photo.style.transform = `scale(${(1.14 - 0.14 * e).toFixed(4)})`;
    const fade = clamp(st.p / 0.42, 0, 1);
    copy.style.transform = `translate3d(0, ${(-fade * 90).toFixed(1)}px, 0)`;
    copy.style.opacity = String(1 - fade);
    copy.style.visibility = fade >= 1 ? 'hidden' : '';
    shade.style.opacity = String(e);
    cap.style.opacity = String(clamp((st.p - 0.75) / 0.25, 0, 1));
    header?.classList.toggle('over-photo', st.p > 0.55);
    writePan?.();
  };
  measure();
  apply();
  const winRo = new ResizeObserver(() => { measure(); apply(); });
  winRo.observe(stage); winRo.observe(copy);
  window.addEventListener('load', () => { measure(); apply(); }, { once: true });
  document.fonts?.ready.then(() => { measure(); apply(); });

  if (!env.reduced) {
    gsap.to(st, {
      p: 1, ease: 'none', onUpdate: apply,
      scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 0.95)}`, scrub: true, invalidateOnRefresh: true },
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
  const ro = new ResizeObserver(() => { sizeWins(); draw(); });
  wins.forEach((w) => ro.observe(w.el));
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
    if (drifting && st.p < 0.6) draw();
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

  /* ---------- the photo behind the window pans gently against the pointer ---------- */
  // It moves the <picture>, so the scroll scale on the <img> stays as it is. The photo is scaled 1.14 while the
  // window is small, which leaves ~7% spare on every side; the pan fades out as the window opens to full screen.
  const picEl = $('picture', pic);
  if (picEl && env.finePointer && !env.reduced) {
    const o = { x: 0, y: 0 };
    let last = '';
    writePan = () => {
      const k = 1 - ease(clamp(st.p / 0.82, 0, 1));
      const t = `translate3d(${(o.x * k).toFixed(1)}px, ${(o.y * k).toFixed(1)}px, 0)`;
      if (t !== last) { last = t; picEl.style.transform = t; }
    };
    const qx = gsap.quickTo(o, 'x', { duration: 1.6, ease: 'power3.out', onUpdate: writePan });
    const qy = gsap.quickTo(o, 'y', { duration: 1.6, ease: 'power3.out', onUpdate: writePan });
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      qx(-nx * 44); qy(-ny * 26);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { qx(0); qy(0); });
  }

  /* ---------- headline letters shy away from the pointer and spring back ---------- */
  if (env.finePointer && !env.reduced) letterPush(hero, $('.hero-title', hero)!, () => st.p < 0.4);

  /* ---------- intro: lines rise, the pills open the words apart, the window rises ---------- */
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
    const tl = gsap.timeline({ defaults: { ease: 'settle' }, onComplete: () => { if (!narrow) gsap.set(wins.map((w) => w.el), { clearProps: 'width' }); measure(); apply(); queueRefresh(); } });
    tl.to(lines, { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.12 }, 0)
      .to(wins.map((w) => w.el), narrow
        ? { scale: 1, duration: 1.3, stagger: 0.14, clearProps: 'scale' }
        : { width: (i, el: HTMLElement) => `${parseFloat(getComputedStyle(el.closest('.hero-title')!).fontSize) * 1.72}px`, duration: 1.3, stagger: 0.14, onUpdate: () => { sizeWins(); draw(); } }, 0.35)
      .to(dot, { scale: 1, duration: 0.9, ease: 'back.out(2.4)' }, 0.9)
      .to(fades, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09 }, 0.7)
      .to(st, { open: 1, duration: 1.6, ease: 'architect', onUpdate: () => { measure(); apply(); } }, 0.5);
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
