import { $, $$, env, gsap, clamp, queueRefresh } from './env';
import { url } from './media';

type Win = { el: HTMLElement; c: HTMLCanvasElement; ctx: CanvasRenderingContext2D; cx: number; cy: number; zw: number; ex: number; ey: number; ez: number; ox: number; oy: number; tx: number; ty: number };

/**
 * Hero: one film plays full-bleed behind the linen page and shows through a window under the headline.
 * Two pill windows inside the headline show the same film, zoomed on two spots (drawn from the one video, no second decode).
 * Scrolling opens the window until the film fills the screen; the page sheet then slides up over it.
 */
export function initHero() {
  const hero = $('[data-hero]');
  if (!hero) return { intro: () => undefined };
  const stage = $('[data-hero-stage]', hero)!;
  const film = $('[data-hero-film]', hero)!;
  const video = $<HTMLVideoElement>('.hero-video', hero)!;
  const copy = $('[data-hero-copy]', hero)!;
  const shade = $('.hero-film-shade', hero)!;
  const cap = $('.hero-film-cap', hero)!;
  const header = $('[data-header]');
  const lines = $$('.hero-title .line > span', hero);
  const dot = $('.hero-dot', hero);

  /* ---------- the film's window ---------- */
  const st = { p: 0, open: env.reduced ? 1 : 0 };
  let top = 0, side = 0, H = 0;
  const measure = () => {
    H = stage.clientHeight;
    side = Math.max(innerWidth * 0.04, 16);
    const gap = clamp(H * 0.05, 24, 48);
    top = Math.min(copy.offsetTop + copy.offsetHeight + gap, H - 150);
  };
  const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const apply = () => {
    const e = ease(clamp(st.p / 0.82, 0, 1));
    const closed = H - top; // how far the window still has to rise during the intro
    const wt = (top + closed * (1 - st.open)) * (1 - e);
    const ws = side * (1 - e), wb = 24 * (1 - e), wr = 8 * (1 - e);
    film.style.clipPath = `inset(${wt.toFixed(1)}px ${ws.toFixed(1)}px ${wb.toFixed(1)}px ${ws.toFixed(1)}px round ${wr.toFixed(1)}px)`;
    video.style.transform = `scale(${(1.14 - 0.14 * e).toFixed(4)})`;
    const fade = clamp(st.p / 0.42, 0, 1);
    copy.style.transform = `translate3d(0, ${(-fade * 90).toFixed(1)}px, 0)`;
    copy.style.opacity = String(1 - fade);
    copy.style.visibility = fade >= 1 ? 'hidden' : '';
    shade.style.opacity = String(e);
    cap.style.opacity = String(clamp((st.p - 0.75) / 0.25, 0, 1));
    header?.classList.toggle('over-film', st.p > 0.55);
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

  /* ---------- pill windows: crops of the same film ---------- */
  const wins: Win[] = $$<HTMLElement>('.hero-win', hero).map((el) => {
    // the crop follows the camera: data-crop is where the spot sits on the first frame, data-crop-end on the last
    const [cx, cy, zw] = (el.dataset.crop || '0.5 0.5 0.3').split(/\s+/).map(Number);
    const [ex, ey, ez] = (el.dataset.cropEnd || el.dataset.crop || '0.5 0.5 0.3').split(/\s+/).map(Number);
    const c = el.querySelector('canvas')!;
    return { el, c, ctx: c.getContext('2d', { alpha: false })!, cx, cy, zw, ex, ey, ez, ox: 0, oy: 0, tx: 0, ty: 0 };
  });
  const still = new Image();
  const stillSrc = (env.reduced || env.saveData) ? video.dataset.still : video.dataset.poster;
  if (stillSrc) { still.decoding = 'async'; still.src = url(stillSrc); still.decode().then(() => draw()).catch(() => undefined); }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const sizeWins = () => wins.forEach((w) => { w.c.width = Math.max(1, Math.round(w.el.clientWidth * dpr)); w.c.height = Math.max(1, Math.round(w.el.clientHeight * dpr)); });
  sizeWins();
  const ro = new ResizeObserver(() => { sizeWins(); draw(); });
  wins.forEach((w) => ro.observe(w.el));

  const draw = () => {
    const live = video.readyState >= 2 && video.videoWidth > 0;
    const src: CanvasImageSource | null = live ? video : still.complete && still.naturalWidth ? still : null;
    if (!src) return;
    const sw0 = live ? video.videoWidth : still.naturalWidth, sh0 = live ? video.videoHeight : still.naturalHeight;
    const k = live && video.duration ? clamp(video.currentTime / video.duration, 0, 1) : 0;
    for (const w of wins) {
      const cw = w.c.width, ch = w.c.height;
      if (cw < 2 || ch < 2) continue;
      w.ox += (w.tx - w.ox) * 0.08; w.oy += (w.ty - w.oy) * 0.08;
      const zx = w.zw + (w.ez - w.zw) * k, px = w.cx + (w.ex - w.cx) * k, py = w.cy + (w.ey - w.cy) * k;
      const sw = zx * sw0, sh = (sw * ch) / cw;
      const sx = clamp(px * sw0 - sw / 2 + w.ox * sw, 0, sw0 - sw);
      const sy = clamp(py * sh0 - sh / 2 + w.oy * sh, 0, sh0 - sh);
      w.ctx.drawImage(src, sx, sy, sw, sh, 0, 0, cw, ch);
    }
  };

  // the windows redraw only when the film has a new frame or the pointer drift is still moving, on the shared ticker
  let running = false, visible = true, fresh = true, chained = false;
  type RVFC = (cb: () => void) => number;
  const rvfc = (video as unknown as { requestVideoFrameCallback?: RVFC }).requestVideoFrameCallback?.bind(video);
  const onFrame = () => { fresh = true; chained = !!(running && rvfc); if (chained) rvfc!(onFrame); };
  const loop = () => {
    if (st.p >= 0.6) return;
    const drifting = wins.some((w) => Math.abs(w.tx - w.ox) > 0.0004 || Math.abs(w.ty - w.oy) > 0.0004);
    if (!rvfc || fresh || drifting) { fresh = false; draw(); }
  };
  const play = () => {
    if (running || !visible || document.hidden || env.reduced) return;
    running = true; gsap.ticker.add(loop); if (rvfc && !chained) { chained = true; rvfc(onFrame); }
    if (video.src && video.paused && !env.saveData) video.play().catch(() => undefined);
  };
  const pause = () => { running = false; gsap.ticker.remove(loop); if (!video.paused) video.pause(); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  video.addEventListener('loadeddata', draw);
  play();

  // the pill windows look a little toward the pointer
  if (env.finePointer && !env.reduced) {
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      wins.forEach((w, i) => { w.tx = nx * (i ? -0.18 : 0.18); w.ty = ny * 0.14; });
    }, { passive: true });
    hero.addEventListener('pointerleave', () => wins.forEach((w) => { w.tx = 0; w.ty = 0; }));
  }

  /* ---------- intro: lines rise, the pills open the words apart, the window rises ---------- */
  const fades = $$('.hero-lead, .hero-actions, .hero-tags', hero);
  if (!env.reduced) {
    gsap.set(lines, { yPercent: 60, autoAlpha: 0 });
    gsap.set(wins.map((w) => w.el), { width: 0 });
    if (dot) gsap.set(dot, { scale: 0 });
    gsap.set(fades, { autoAlpha: 0, y: 20 });
  }
  const intro = () => {
    if (env.reduced) return;
    const tl = gsap.timeline({ defaults: { ease: 'settle' }, onComplete: () => { gsap.set(wins.map((w) => w.el), { clearProps: 'width' }); measure(); apply(); queueRefresh(); } });
    tl.to(lines, { yPercent: 0, autoAlpha: 1, duration: 1.2, stagger: 0.12 }, 0)
      .to(wins.map((w) => w.el), { width: (i, el: HTMLElement) => `${parseFloat(getComputedStyle(el.closest('.hero-title')!).fontSize) * (innerWidth < 768 ? 1.6 : 1.72)}px`, duration: 1.3, stagger: 0.14, onUpdate: () => { sizeWins(); draw(); } }, 0.35)
      .to(dot, { scale: 1, duration: 0.9, ease: 'back.out(2.4)' }, 0.9)
      .to(fades, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09 }, 0.7)
      .to(st, { open: 1, duration: 1.6, ease: 'architect', onUpdate: () => { measure(); apply(); } }, 0.5);
  };
  return { intro };
}
