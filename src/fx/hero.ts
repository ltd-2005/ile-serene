import { $, $$, env, gsap, clamp } from './env';

type Puff = { x: number; y: number; r: number; vx: number; a: number; ph: number };
type Mark = { x: number; y: number; life: number; r: number };

/**
 * Signature: mist (sương) lies over the hill. The pointer clears it, and it drifts back in
 * about a second and a half. When nobody touches it, a slow "ghost hand" clears a path to hint.
 */
export function initHero() {
  const hero = $('[data-hero]');
  if (!hero) return { intro: () => undefined };
  const canvas = $<HTMLCanvasElement>('.hero-mist', hero)!;
  const ctx = canvas.getContext('2d', { alpha: true })!;
  const word = $('.hero-word', hero)!;
  const letters = $$('.hero-word span', hero);
  const layers = $$<HTMLElement>('.hl[data-depth]', hero);

  /* ---------- fit the name to the width ---------- */
  const fit = () => {
    word.style.fontSize = '20vw';
    const target = hero.clientWidth * (window.innerWidth < 768 ? 0.94 : 0.9);
    const w = word.scrollWidth || 1;
    word.style.fontSize = `${(parseFloat(getComputedStyle(word).fontSize) * target) / w}px`;
  };
  fit();
  document.fonts?.ready.then(fit);
  document.fonts?.addEventListener?.('loadingdone', fit);
  // fonts.ready can resolve before the display face is even requested, so ask for it by name.
  document.fonts?.load?.(`780 100px "Anybody Variable"`, 'SÉRÈNE').then(fit).catch(() => {});
  window.addEventListener('load', fit);
  new ResizeObserver(fit).observe(hero);

  /* ---------- mist ---------- */
  const scale = env.lowPower ? 5 : 4;
  let W = 0, H = 0, cssW = 0, cssH = 0;
  const puffs: Puff[] = [];
  const marks: Mark[] = [];
  const state = { density: env.reduced ? 1 : 1.35, scrollFog: 0 };
  const count = env.lowPower ? 9 : 15;
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    puffs.push({ x: rnd() * 1.3 - 0.15, y: 0.34 + rnd() * 0.34, r: 0.14 + rnd() * 0.2, vx: (0.004 + rnd() * 0.01) * (rnd() > 0.5 ? 1 : -1), a: 0.18 + rnd() * 0.22, ph: rnd() * 6.28 });
  }
  const size = () => {
    cssW = hero.clientWidth; cssH = hero.clientHeight;
    W = Math.ceil(cssW / scale); H = Math.ceil(cssH / scale);
    canvas.width = W; canvas.height = H;
  };
  size();
  new ResizeObserver(size).observe(hero);

  let last = performance.now(), running = false, visible = true, lastPointer = performance.now(), t0 = 0;
  const ghost = { on: false, t: 0 };

  /* The brush eases toward the pointer every frame and stamps soft marks at a fixed spacing
     along its path, so a fast swipe leaves one continuous clearing instead of separate holes. */
  const HEAL = 2.4; // seconds for a mark to close again (was 1.6)
  const BRUSH = 0.095;
  const brush = { x: -1, y: -1, tx: -1, ty: -1, on: false, power: 1 };
  const stamp = (cx: number, cy: number, strength: number) => {
    marks.push({ x: cx, y: cy, life: strength, r: BRUSH });
    if (marks.length > 420) marks.shift();
  };
  const stroke = (ax: number, ay: number, bx: number, by: number, strength: number) => {
    const R = BRUSH * Math.max(W, H);
    const d = Math.hypot((bx - ax) * W, (by - ay) * H);
    const step = Math.max(1, R * 0.22);
    const n = Math.max(1, Math.ceil(d / step));
    for (let i = 1; i <= n; i++) stamp(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, strength);
  };
  const aim = (nx: number, ny: number, power: number) => {
    if (brush.x < 0) { brush.x = nx; brush.y = ny; stamp(nx, ny, power); }
    brush.tx = nx; brush.ty = ny; brush.on = true; brush.power = power;
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t0 += dt;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    const dens = state.density + state.scrollFog;
    for (const p of puffs) {
      p.x += p.vx * dt; if (p.x > 1.35) p.x = -0.35; if (p.x < -0.35) p.x = 1.35;
      const y = p.y + Math.sin(t0 * 0.25 + p.ph) * 0.015;
      const R = p.r * Math.max(W, H);
      const g = ctx.createRadialGradient(p.x * W, y * H, 0, p.x * W, y * H, R);
      const a = clamp(p.a * dens, 0, 0.9);
      g.addColorStop(0, `rgba(232,238,234,${a})`);
      g.addColorStop(0.55, `rgba(226,233,230,${a * 0.45})`);
      g.addColorStop(1, 'rgba(226,233,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x * W - R, y * H - R, R * 2, R * 2);
    }
    // a low bank along the valley floor
    const bank = ctx.createLinearGradient(0, H * 0.38, 0, H * 0.8);
    bank.addColorStop(0, 'rgba(230,236,232,0)');
    bank.addColorStop(0.2, `rgba(230,236,232,${0.16 * dens})`);
    bank.addColorStop(1, 'rgba(230,236,232,0)');
    ctx.fillStyle = bank; ctx.fillRect(0, H * 0.38, W, H * 0.42);

    // idle hint: a ghost hand drifts across the hill
    if (ghost.on) {
      ghost.t += dt * 0.22;
      const gx = 0.15 + 0.7 * ((Math.sin(ghost.t * 2.1) + 1) / 2);
      const gy = 0.62 + Math.sin(ghost.t * 3.3) * 0.08;
      aim(gx, gy, 0.55);
    }
    // move the brush toward its target and paint the path it covered
    if (brush.on) {
      const k = 1 - Math.exp(-dt * 22);
      const nx = brush.x + (brush.tx - brush.x) * k, ny = brush.y + (brush.ty - brush.y) * k;
      if (Math.hypot((nx - brush.x) * W, (ny - brush.y) * H) > 0.5) stroke(brush.x, brush.y, nx, ny, brush.power);
      brush.x = nx; brush.y = ny;
    }

    // clear where the hand has been; marks heal over HEAL seconds with an eased fade
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      m.life -= dt / HEAL;
      if (m.life <= 0) { marks.splice(i, 1); continue; }
      const e = m.life * m.life * (3 - 2 * m.life);
      const R = m.r * Math.max(W, H) * (1.12 - e * 0.12);
      const g = ctx.createRadialGradient(m.x * W, m.y * H, 0, m.x * W, m.y * H, R);
      g.addColorStop(0, `rgba(0,0,0,${0.32 * e})`);
      g.addColorStop(0.45, `rgba(0,0,0,${0.2 * e})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(m.x * W - R, m.y * H - R, R * 2, R * 2);
    }
    if (!env.reduced && now - lastPointer > 3500 && !ghost.on && env.finePointer) ghost.on = true;
  };

  const loop = (now: number) => { if (!running) return; draw(now); requestAnimationFrame(loop); };
  const play = () => { if (running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); };
  const pause = () => { running = false; };
  if (env.reduced) { draw(performance.now()); }
  else {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
    play();
  }

  /* ---------- pointer: depth parallax + clearing ---------- */
  const movers = layers.map((el) => {
    const d = parseFloat(el.dataset.depth || '0');
    return { d, x: gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' }) };
  });
  const onMove = (cx: number, cy: number) => {
    const r = hero.getBoundingClientRect();
    const nx = (cx - r.left) / r.width, ny = (cy - r.top) / r.height;
    lastPointer = performance.now();
    if (ghost.on) { ghost.on = false; brush.x = -1; }
    if (!env.reduced) {
      aim(nx, ny, 1);
      if (env.finePointer) movers.forEach((m) => { m.x(-(nx - 0.5) * m.d * r.width); m.y(-(ny - 0.5) * m.d * r.height * 0.6); });
    }
  };
  hero.addEventListener('pointermove', (e) => onMove(e.clientX, e.clientY), { passive: true });
  hero.addEventListener('pointerleave', () => { brush.on = false; brush.x = -1; movers.forEach((m) => { m.x(0); m.y(0); }); });

  /* ---------- scroll: the hero sinks under the reading sheet ---------- */
  if (!env.reduced) {
    const stage = $('[data-hero-stage]', hero)!;
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    tl.to(stage, { yPercent: 38, ease: 'none' }, 0)
      .to('.hl-word', { yPercent: -16, ease: 'none' }, 0)
      .to('.hl-ridge', { yPercent: 6, scale: 1.04, ease: 'none' }, 0)
      .to('.hero-dim', { opacity: 0.55, ease: 'none' }, 0)
      .to(state, { scrollFog: 0.7, ease: 'none' }, 0)
      .to('.hero-copy', { yPercent: -30, autoAlpha: 0, ease: 'none' }, 0)
      .to('.hero-hint', { autoAlpha: 0, ease: 'none', duration: 0.2 }, 0);
  }

  /* ---------- intro: letters rise from behind the hill ---------- */
  const lines = $$('.hero-title .line > span', hero);
  if (!env.reduced) {
    gsap.set(letters, { yPercent: 105 });
    gsap.set(lines, { yPercent: 115, rotate: 3 });
    gsap.set(['.hero-lead', '.hero-actions', '.hero-hint'], { autoAlpha: 0, y: 24 });
  }
  const intro = () => {
    if (env.reduced) return;
    const tl = gsap.timeline({ defaults: { ease: 'settle' } });
    tl.to(letters, { yPercent: 0, duration: 2, stagger: 0.09 }, 0)
      .to(state, { density: 1, duration: 3, ease: 'quiet' }, 0)
      .fromTo('.hl-sky', { scale: 1.12 }, { scale: 1, duration: 3.2, ease: 'settle' }, 0)
      .to(lines, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.1 }, 0.55)
      .to(['.hero-lead', '.hero-actions', '.hero-hint'], { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.95);
  };
  return { intro };
}
