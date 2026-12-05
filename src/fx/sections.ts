import { $, $$, env, gsap, ScrollTrigger, Flip, Draggable, clamp, lerp, announce, scrollToTarget } from './env';
import { phFrom, hydrate } from './media';

/* ================= ISLAND MAP ================= */
export function initMap() {
  const map = $('[data-map]');
  if (!map) return;
  const panel = $('.place-card')!;
  const data = $('[data-place-data]')!;
  const spots = $$<HTMLButtonElement>('.hs', map);
  spots.forEach((b) => (b.dataset.name = b.textContent?.trim() || ''));

  const show = (id: string, animate = true) => {
    const art = $(`article[data-place="${id}"]`, data);
    if (!art) return;
    spots.forEach((s) => s.setAttribute('aria-pressed', String(s.dataset.place === id)));
    const fresh = art.cloneNode(true) as HTMLElement;
    const swap = () => { panel.replaceChildren(...Array.from(fresh.childNodes)); hydrate(panel); };
    if (!animate || env.reduced) { swap(); return; }
    gsap.timeline()
      .to(panel.children, { autoAlpha: 0, y: -12, duration: 0.25, stagger: 0.03, ease: 'quiet' })
      .add(() => {
        swap();
        gsap.fromTo(panel.children, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'settle' });
        gsap.fromTo($('.ph', panel), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'architect' });
      });
  };
  spots.forEach((b) => {
    b.addEventListener('click', () => show(b.dataset.place!));
    if (env.finePointer) b.addEventListener('mouseenter', () => { if (b.getAttribute('aria-pressed') !== 'true') show(b.dataset.place!); });
  });
  show('jetty', false);

  if (env.reduced) return;
  // the map draws itself: coast, contours, trails, then the reef and hotspots
  const tl = gsap.timeline({ scrollTrigger: { trigger: map, start: 'top 75%', once: true } });
  tl.fromTo('.m-coast', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.2, ease: 'architect' })
    .fromTo('.m-shallows, .m-land', { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'quiet' }, 0.6)
    .fromTo('.m-contours path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, stagger: 0.15, ease: 'architect' }, 0.5)
    .fromTo('.m-trails path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.1, stagger: 0.08, ease: 'settle' }, 1.2)
    .fromTo('.m-reef, .m-grass circle, .m-mangrove', { opacity: 0 }, { opacity: 1, duration: 1, stagger: 0.03, ease: 'quiet' }, 1.4)
    .fromTo(spots, { scale: 0 }, { scale: 1, duration: 0.8, stagger: 0.05, ease: 'back.out(2)' }, 1.6);

  // a walker dot follows the main trail from the jetty to the beach, on a loop
  const walker = $<SVGPathElement>('.m-walker')!, dot = $<SVGCircleElement>('.m-dot')!;
  const len = walker.getTotalLength();
  const o = { t: 0 };
  gsap.to(o, { t: 1, duration: 14, ease: 'none', repeat: -1, delay: 3, onUpdate: () => {
    const p = walker.getPointAtLength(o.t * len);
    dot.setAttribute('cx', String(p.x)); dot.setAttribute('cy', String(p.y));
  }, scrollTrigger: { trigger: map, start: 'top bottom', end: 'bottom top', toggleActions: 'play pause resume pause' } });
}

/* ================= HABITATS: pinned horizontal gallery ================= */
export function initHabitats() {
  const sec = $('[data-hscroll]');
  if (!sec) return;
  const track = $('[data-track]', sec)!;
  const cards = $$<HTMLElement>('.hab', sec);
  const odo = $('[data-odo]', sec)!;
  const setOdo = buildOdometer(odo, '01');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    const dist = () => track.scrollWidth - window.innerWidth;
    let centres: number[] = [];
    const measure = () => { centres = cards.map((c) => c.offsetLeft + c.offsetWidth / 2); };
    measure();
    const st = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: sec, pin: '.hs-pin', start: 'top top', end: () => `+=${dist()}`, scrub: 0.8, invalidateOnRefresh: true,
        onRefresh: measure,
        onUpdate: (self) => {
          gsap.set('.hs-bar i', { scaleX: self.progress });
          const x = -gsap.getProperty(track, 'x') as number + window.innerWidth / 2;
          let best = 0, bd = Infinity;
          cards.forEach((c, i) => {
            const d = Math.abs(centres[i] - x);
            if (d < bd) { bd = d; best = i; }
            const n = clamp(d / (window.innerWidth * 0.75), 0, 1);
            c.style.transform = `scale(${1 - n * 0.1})`;
            c.style.opacity = String(1 - n * 0.4);
          });
          setOdo(String(best + 1).padStart(2, '0'));
        },
      },
    });
    return () => { st.scrollTrigger?.kill(); cards.forEach((c) => (c.style.cssText = '')); };
  });
  mm.add('(max-width: 767px)', () => {
    const onScroll = () => {
      const i = Math.round(track.scrollLeft / (cards[0].offsetWidth + 16));
      setOdo(String(clamp(i + 1, 1, cards.length)).padStart(2, '0'));
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => track.removeEventListener('scroll', onScroll);
  });
  if (!env.reduced) gsap.from(cards, { x: 120, autoAlpha: 0, duration: 1.3, stagger: 0.1, ease: 'settle', scrollTrigger: { trigger: sec, start: 'top 70%', once: true } });
}

/** Rolling digits: each digit is a 0-9 column that slides to its value. */
export function buildOdometer(el: HTMLElement, initial: string) {
  el.textContent = '';
  el.setAttribute('aria-hidden', 'true');
  const cols: HTMLElement[] = [];
  initial.split('').forEach(() => {
    const c = document.createElement('span'); c.className = 'odo-col';
    for (let d = 0; d <= 9; d++) { const s = document.createElement('span'); s.textContent = String(d); c.append(s); }
    el.append(c); cols.push(c);
  });
  let cur = '';
  const set = (v: string) => {
    if (v === cur) return; cur = v;
    v.split('').forEach((ch, i) => { if (cols[i]) cols[i].style.transform = `translateY(${-10 * parseInt(ch, 10)}%)`; });
  };
  set(initial);
  return set;
}

/* ================= SPECIES: flex accordion ================= */
export function initSpecies() {
  const acc = $('[data-acc]');
  if (!acc) return;
  const items = $$<HTMLElement>('.acc-item', acc);
  const open = (item: HTMLElement) => {
    items.forEach((it) => {
      const on = it === item;
      it.classList.toggle('is-open', on);
      $('button', it)!.setAttribute('aria-expanded', String(on));
    });
  };
  items.forEach((it) => {
    const b = $('button', it)!;
    b.addEventListener('click', () => open(it));
    // opens the moment the pointer touches the card, no hover delay
    it.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || window.innerWidth < 900 || it.classList.contains('is-open')) return;
      open(it);
    });
  });
  if (!env.reduced) gsap.from(items, { y: 80, autoAlpha: 0, duration: 1.2, stagger: 0.08, ease: 'settle', scrollTrigger: { trigger: acc, start: 'top 80%', once: true } });
}

/* ================= MARQUEE: speed follows the scroll ================= */
export function initMarquee() {
  const sec = $('[data-marquee]');
  if (!sec || env.reduced) return;
  const row = $('.mq-row', sec)!;
  const set = $('.mq-set', sec)!;
  const copy = set.cloneNode(true) as HTMLElement; copy.setAttribute('aria-hidden', 'true'); row.append(copy);
  let x = 0, w = set.offsetWidth, dir = 1, boost = 0, slow = 1, on = false;
  new ResizeObserver(() => (w = set.offsetWidth)).observe(set);
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(sec);
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { const v = s.getVelocity(); dir = v < 0 ? -1 : 1; boost = Math.min(Math.abs(v) / 120, 14); } });
  sec.addEventListener('pointerenter', () => gsap.to({ v: slow }, { v: 0.25, duration: 0.6, onUpdate() { slow = this.targets()[0].v; } }));
  sec.addEventListener('pointerleave', () => gsap.to({ v: slow }, { v: 1, duration: 0.6, onUpdate() { slow = this.targets()[0].v; } }));
  gsap.ticker.add((_t, dt) => {
    if (!on) return;
    boost *= 0.94;
    x -= (0.9 + boost) * dir * slow * (dt / 16.67);
    if (x <= -w) x += w; if (x > 0) x -= w;
    row.style.transform = `translate3d(${x}px,0,0)`;
  });
}

/* ================= STAY: sticky stack ================= */
export function initStack() {
  const villas = $$<HTMLElement>('.villa');
  if (!villas.length) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const last = villas[villas.length - 1];
    const sts: ScrollTrigger[] = [];
    villas.forEach((v, i) => {
      if (i === villas.length - 1) return;
      sts.push(ScrollTrigger.create({ trigger: v, start: 'top top', endTrigger: last, end: 'top top', pin: true, pinSpacing: false }));
      const card = $('.villa-card', v)!;
      gsap.to(card, { scale: 0.88, '--dim': 0.42, ease: 'none', scrollTrigger: { trigger: villas[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
    });
    villas.forEach((v) => {
      gsap.from($$('.villa-info > *', v), { y: 40, autoAlpha: 0, duration: 1, stagger: 0.07, ease: 'settle', scrollTrigger: { trigger: v, start: 'top 60%', once: true } });
    });
  });
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', () => {
    villas.forEach((v) => gsap.from($('.villa-card', v), { y: 60, autoAlpha: 0, duration: 1.1, ease: 'settle', scrollTrigger: { trigger: v, start: 'top 88%', once: true } }));
  });
}

/* ================= DAYS: Flip filter + floating preview ================= */
export function initDays() {
  const list = $('[data-exp-list]');
  if (!list) return;
  const rows = $$<HTMLElement>('.exp', list);
  const chips = $$<HTMLButtonElement>('.chip');
  chips.forEach((c) => c.addEventListener('click', () => {
    const f = c.dataset.filter!;
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    const state = Flip.getState(rows);
    rows.forEach((r) => r.classList.toggle('is-hidden', f !== 'all' && r.dataset.cat !== f));
    const shown = rows.filter((r) => !r.classList.contains('is-hidden')).length;
    announce(`${shown} activities shown`);
    if (env.reduced) return;
    Flip.from(state, { duration: 0.7, ease: 'settle', absolute: true, stagger: 0.025, onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'settle' }), onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.3 }) });
    ScrollTrigger.refresh();
  }));
  if (!env.reduced) gsap.from(rows, { y: 36, autoAlpha: 0, duration: 1, stagger: 0.05, ease: 'settle', scrollTrigger: { trigger: list, start: 'top 85%', once: true } });

  if (!env.finePointer || env.reduced) return;
  const float = $('.exp-float')!, inner = $('.exp-float-in', float)!;
  const xTo = gsap.quickTo(float, 'x', { duration: 0.65, ease: 'power3.out' }), yTo = gsap.quickTo(float, 'y', { duration: 0.65, ease: 'power3.out' });
  const rTo = gsap.quickTo(float, 'rotate', { duration: 0.8, ease: 'power3.out' });
  let lastX = 0, current: HTMLElement | null = null;
  list.addEventListener('pointermove', (e) => {
    xTo(e.clientX + 28); yTo(e.clientY - 140);
    rTo(clamp((e.clientX - lastX) * 0.6, -8, 8)); lastX = e.clientX;
  });
  rows.forEach((r) => r.addEventListener('pointerenter', () => {
    if (current === r) return; current = r;
    const fig = phFrom(r);
    inner.replaceChildren(fig);
    gsap.fromTo(fig, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.6, ease: 'architect' });
  }));
  list.addEventListener('pointerenter', () => gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'settle' }));
  list.addEventListener('pointerleave', () => { current = null; gsap.to(float, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: 'quiet' }); });
}

/* ================= LEARN: pinned timeline with a rolling clock ================= */
export function initTimeline() {
  const pin = $('[data-timeline]');
  if (!pin) return;
  const steps = $$<HTMLElement>('.tl-step', pin);
  const setH = buildOdometer($('[data-clock-h]', pin)!, '06');
  const setM = buildOdometer($('[data-clock-m]', pin)!, '00');
  const line = $('.tl-line i', pin)!;
  let cur = 0;
  const go = (n: number) => {
    if (n === cur) return;
    const dir = n > cur ? 1 : -1;
    const from = steps[cur], to = steps[n];
    cur = n;
    const [h, m] = to.dataset.time!.split(':');
    setH(h); setM(m);
    line.style.transform = `scaleX(${(n + 1) / steps.length})`;
    steps.forEach((s) => s.classList.toggle('is-active', s === to || s === from));
    gsap.killTweensOf([from, to, $$('.ph, div > *', from), $$('.ph, div > *', to)]);
    gsap.to($$('div > *', from), { yPercent: -40 * dir, autoAlpha: 0, duration: 0.45, stagger: 0.04, ease: 'quiet' });
    gsap.to($('.ph', from), { clipPath: dir > 0 ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)', duration: 0.7, ease: 'architect', onComplete: () => { if (cur !== steps.indexOf(from)) from.classList.remove('is-active'); } });
    gsap.fromTo($('.ph', to), { clipPath: dir > 0 ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)' }, { clipPath: 'inset(0% 0 0% 0)', duration: 0.9, ease: 'architect', delay: 0.1 });
    gsap.fromTo($$('div > *', to), { yPercent: 50 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, stagger: 0.06, ease: 'settle', delay: 0.25 });
  };
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.set($$('div > *', pin), { clearProps: 'all' });
    const st = ScrollTrigger.create({
      trigger: pin, pin: true, start: 'top top', end: () => `+=${window.innerHeight * (steps.length - 1) * 0.6}`, scrub: true,
      onUpdate: (s) => go(Math.min(steps.length - 1, Math.floor(s.progress * steps.length))),
    });
    return () => { st.kill(); steps.forEach((s, i) => { s.classList.toggle('is-active', i === 0); gsap.set([s, $('.ph', s), $$('div > *', s)], { clearProps: 'all' }); }); cur = 0; };
  });
  mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
    steps.forEach((s) => gsap.from(s, { y: 50, autoAlpha: 0, duration: 1, ease: 'settle', scrollTrigger: { trigger: s, start: 'top 88%', once: true } }));
  });
}

/* ================= REEF: the frame between two words grows to full screen ================= */
export function initReef() {
  const sec = $('[data-reef]');
  if (!sec) return;
  const shots = $$<HTMLElement>('.reef-shot', sec), caps = $$<HTMLElement>('.reef-caps li', sec);
  const setFrame = (n: number) => {
    shots.forEach((s, i) => s.classList.toggle('is-on', i === n));
    caps.forEach((c, i) => c.classList.toggle('is-on', i === n));
  };
  if (env.reduced) { setFrame(2); caps.forEach((c) => c.classList.add('is-on')); return; }
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const small = window.innerWidth < 768;
    const o = { p: 0 };
    const frame = $('[data-reef-frame]', sec)!, layer = $('.reef-layer', sec)!;
    const insetY = small ? 30 : 32, insetX = small ? 18 : 34;
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, pin: '.reef-pin', start: 'top top', end: small ? '+=170%' : '+=260%', scrub: 0.8 } });
    tl.to(o, { p: 1, duration: 1, ease: 'none', onUpdate: () => {
      const g = Math.pow(Math.min(1, o.p / 0.62), 1.7);
      frame.style.clipPath = `inset(${insetY * (1 - g)}% ${insetX * (1 - g)}% ${insetY * (1 - g)}% ${insetX * (1 - g)}% round ${4 + (1 - g) * 0}px)`;
      layer.style.transform = `scale(${1.3 - 0.3 * g})`;
      gsap.set('.rw-l', small ? { yPercent: -g * 160, autoAlpha: 1 - g } : { xPercent: -g * 120, autoAlpha: 1 - g * 0.9 });
      gsap.set('.rw-r', small ? { yPercent: g * 160, autoAlpha: 1 - g } : { xPercent: g * 120, autoAlpha: 1 - g * 0.9 });
      gsap.set('.reef-shade', { opacity: clamp((o.p - 0.55) / 0.15, 0, 1) });
      setFrame(o.p < 0.6 ? 0 : o.p < 0.8 ? 1 : 2);
      if (o.p < 0.6) caps.forEach((c) => c.classList.remove('is-on'));
    } });
    return () => { frame.style.clipPath = ''; layer.style.transform = ''; };
  });
}

/* ================= GALLERY: draggable board with inertia ================= */
export function initBoard() {
  const board = $('[data-board]'), inner = $('[data-board-in]');
  if (!board || !inner) return;
  const tiles = $$<HTMLElement>('.tile', inner);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (hover: hover)', () => {
    document.documentElement.classList.remove('no-board');
    // lay tiles out on a loose 6-column grid with offsets
    const colW = 300, gap = 36, cols = 6;
    const heights: number[] = Array.from({ length: cols }, (_, i) => (i % 2 ? 120 : 20));
    tiles.forEach((t, i) => {
      const r = ($('.ph', t)!.style.getPropertyValue('--r') || '1/1').split('/').map(Number);
      const w = colW * (i % 5 === 0 ? 1.25 : 1);
      const h = (w * r[1]) / r[0];
      const c = heights.indexOf(Math.min(...heights));
      t.style.width = `${w}px`;
      gsap.set(t, { x: 40 + c * (colW + gap) + (i % 3) * 14, y: heights[c] });
      heights[c] += h + gap + (i % 4) * 18;
    });
    const W = 40 + cols * (colW + gap) + 120, H = Math.max(...heights) + 60;
    inner.style.width = `${W}px`; inner.style.height = `${H}px`;
    const bw = board.clientWidth, bh = board.clientHeight;
    gsap.set(inner, { x: -(W - bw) / 2, y: -(H - bh) / 2 });
    const d = Draggable.create(inner, {
      type: 'x,y', inertia: true, edgeResistance: 0.85, bounds: board, dragClickables: true, minimumMovement: 6,
      onDragStart: () => board.classList.add('is-dragging'),
      onDragEnd: () => setTimeout(() => board.classList.remove('is-dragging'), 50),
      onDrag: drift, onThrowUpdate: drift,
    })[0];
    // tiles drift a little with depth while the board moves
    const depth = tiles.map((_, i) => 0.02 + (i % 4) * 0.015);
    let lx = 0, ly = 0;
    function drift(this: Draggable) {
      const dx = this.x - lx, dy = this.y - ly; lx = this.x; ly = this.y;
      tiles.forEach((t, i) => gsap.to($('.tile-btn', t), { x: `+=${dx * depth[i]}`, y: `+=${dy * depth[i]}`, duration: 0.6, overwrite: 'auto', onComplete: () => { gsap.to($('.tile-btn', t), { x: 0, y: 0, duration: 1.2, ease: 'settle' }); } }));
    }
    if (!env.reduced) gsap.from(tiles, { scale: 0.4, autoAlpha: 0, duration: 1.2, ease: 'settle', stagger: { each: 0.04, from: 'center' }, scrollTrigger: { trigger: board, start: 'top 75%', once: true } });
    return () => { d.kill(); tiles.forEach((t) => { t.style.width = ''; gsap.set(t, { clearProps: 'all' }); }); inner.style.cssText = ''; document.documentElement.classList.add('no-board'); };
  });
  mm.add('(max-width: 1023px), (hover: none)', () => {
    document.documentElement.classList.add('no-board');
    if (!env.reduced) tiles.forEach((t) => gsap.from(t, { y: 40, autoAlpha: 0, duration: 0.9, ease: 'settle', scrollTrigger: { trigger: t, start: 'top 92%', once: true } }));
  });
}

/* ================= VOICES: 3D card loop ================= */
export function initLoop() {
  const loop = $('[data-loop]');
  if (!loop || env.reduced) return;
  const stage = $('[data-loop-stage]', loop)!;
  const cards = $$<HTMLElement>('.q', stage);
  const counter = $('[data-loop-i]', loop)!;
  const n = cards.length;
  cards.forEach((c) => c.insertAdjacentHTML('beforeend', '<span class="gloss" aria-hidden="true"></span>'));
  let target = 0, pos = 0, raf = 0, last = 0;
  const wrap = (v: number) => ((v % n) + n) % n;
  const render = () => {
    const w = cards[0].offsetWidth;
    cards.forEach((c, i) => {
      let a = i - pos; a = ((a + n / 2) % n + n) % n - n / 2;
      const abs = Math.abs(a);
      const s = abs < 1 ? 1 - abs * 0.26 : Math.max(0.5, 0.74 - (abs - 1) * 0.12);
      c.style.transform = `translateX(${a * w * 0.62}px) translateZ(${-abs * 70}px) rotateY(${clamp(-a * 14, -28, 28)}deg) scale(${s})`;
      c.style.zIndex = String(100 - Math.round(abs * 10));
      c.style.opacity = String(abs > 2.6 ? 0 : 1 - abs * 0.22);
      c.style.filter = abs > 0.5 && !env.lowPower ? `brightness(${1 - Math.min(abs, 2) * 0.12})` : '';
      c.setAttribute('aria-hidden', String(abs > 0.5));
      c.inert = abs > 0.5;
    });
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    pos += (target - pos) * (1 - Math.exp(-dt * 7.5));
    render();
    if (Math.abs(target - pos) > 0.001) raf = requestAnimationFrame(tick); else { pos = target; render(); raf = 0; }
  };
  const go = (d: number) => {
    target += d;
    counter.textContent = String(wrap(Math.round(target)) + 1);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  render();
  $('[data-loop-prev]', loop)?.addEventListener('click', () => go(-1));
  $('[data-loop-next]', loop)?.addEventListener('click', () => go(1));
  loop.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  cards.forEach((c, i) => c.addEventListener('click', () => { let a = i - wrap(Math.round(target)); a = ((a + n / 2) % n + n) % n - n / 2; if (a) go(Math.round(a)); }));
  // drag and fling
  let sx = 0, st = 0, dragging = false;
  stage.addEventListener('pointerdown', (e) => { dragging = true; sx = e.clientX; st = target; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    target = st - (e.clientX - sx) / (cards[0].offsetWidth * 0.62);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  const end = () => { if (!dragging) return; dragging = false; target = Math.round(target); go(0); };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  // card gloss follows the pointer
  if (env.finePointer) cards.forEach((c) => c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--gx', `${e.clientX - r.left}px`); c.style.setProperty('--gy', `${e.clientY - r.top}px`); }));
  new ResizeObserver(render).observe(stage);
  gsap.from(stage, { y: 80, autoAlpha: 0, duration: 1.3, ease: 'settle', scrollTrigger: { trigger: stage, start: 'top 85%', once: true } });
}

/* ================= SUPPORT: the band grows in; amounts explain themselves ================= */
export function initSupport() {
  const sec = $('#support');
  if (!sec) return;
  if (!env.reduced) {
    gsap.fromTo('.support-band', { scaleX: 0.9, scaleY: 0.94, borderRadius: '14px' }, { scaleX: 1, scaleY: 1, borderRadius: '6px', ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 30%', scrub: true } });
  }
  const form = $<HTMLFormElement>('[data-form="pledge"]')!;
  const impact = $('[data-impact]', form)!;
  const other = $('.field-other', form)!;
  const words: Record<string, string> = {
    '50': '€50 buys a season of nest stakes and rope for the beach team.',
    '160': '€160 guards one hawksbill nest until it hatches.',
    '500': '€500 rings and monitors one magpie-robin pair for a year.',
    '900': '€900 plants one nursery rope with 60 coral fragments.',
    other: 'Every amount goes to the beach patrols and the reef nursery.',
  };
  form.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name !== 'amount') return;
    other.hidden = t.value !== 'other';
    if (t.value === 'other') ($('input', other) as HTMLInputElement).focus();
    if (env.reduced) { impact.textContent = words[t.value]; return; }
    gsap.timeline().to(impact, { autoAlpha: 0, y: -10, duration: 0.2 }).add(() => (impact.textContent = words[t.value])).to(impact, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'settle' });
  });
}

/* ================= PLAN: months, island clock, FAQ ================= */
export function initMonths() {
  const box = $('[data-months]');
  if (!box) return;
  const tabs = $$<HTMLButtonElement>('[role=tab]', box);
  const panel = $('[data-month-panel]', box)!;
  const info = [
    ['Peak hatching', 'The north-west monsoon brings warm rain in short, heavy bursts, but the east lagoon stays calm. Nests from November hatch most days.', '27-31°C', 'Hatchlings, nest watch'],
    ['Hot and green', 'The warmest weeks of the year, with afternoon showers. The February Field Week runs mid-month.', '27-31°C', 'Field Week, hatchlings'],
    ['Last nests', 'The rain eases. The last hawksbills of the season come ashore, and their hatchlings leave in May.', '27-32°C', 'Nest watch, diving'],
    ['Calm and clear', 'Between the monsoons. Light wind, glassy water and the best visibility of the year. The April reef survey runs mid-month.', '28-32°C', 'Diving, reef survey'],
    ['Calm, then the trades', 'Still calm early in the month. The south-east trade winds arrive in the last weeks and cool the evenings.', '27-31°C', 'Diving, green turtles'],
    ['Open to the 7th', 'Breezy and dry. The island closes on 8 June for maintenance and the mid-year reef survey.', '25-29°C', 'Open to 7 Jun'],
    ['Closed to the 11th', 'Closed until 11 July. We reopen on the 12th to dry, breezy weather and the lowest rates of the year.', '25-28°C', 'Opens 12 Jul'],
    ['Dry and breezy', 'Steady south-east wind, little rain and cool nights. The east lagoon gets choppy, so snorkelling moves to Baie Lanmer.', '25-28°C', 'Walks, tortoise rounds'],
    ['Dry and bright', 'The wind starts to drop. Long clear days, a quiet island and the best light for the Morne Sérène climb.', '25-29°C', 'Walks, bat counts'],
    ['First hawksbills', 'The trades die away and the water clears. The first hawksbills come ashore in the second half of the month.', '26-30°C', 'Diving, first nests'],
    ['Nesting picks up', 'Glassy seas and a hawksbill on Anse Torti most days. The November Field Week runs early in the month.', '27-31°C', 'Nest watch, Field Week'],
    ['Peak nesting', 'Our busiest month on the beach and the most requested. Showers return with the monsoon, and festive weeks start on 20 December.', '27-31°C', 'Nest watch, festive weeks'],
  ];
  const select = (n: number, focus = false) => {
    tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === n)); t.tabIndex = i === n ? 0 : -1; });
    if (focus) tabs[n].focus();
    const [title, text, temp, best] = info[n];
    const html = `<h4>${tabs[n].textContent}: ${title}</h4><p>${text}</p><dl><div><dt>Temperature</dt><dd>${temp}</dd></div><div><dt>Best for</dt><dd>${best}</dd></div></dl>`;
    if (env.reduced) { panel.innerHTML = html; return; }
    gsap.timeline().to(panel.children, { autoAlpha: 0, y: -8, duration: 0.18 }).add(() => { panel.innerHTML = html; gsap.fromTo(panel.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'settle' }); });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % 12, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); select((i + 11) % 12, true); }
    });
  });
  select(new Date().getMonth());
  if (!env.reduced) gsap.from(tabs, { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.03, ease: 'settle', scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
}

export function initIslandClock() {
  const t = $('[data-now-time]'), next = $('[data-now-next]');
  if (!t || !next) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Indian/Mahe', hour: '2-digit', minute: '2-digit', hour12: false });
  const deps = [[10, 30, 'helicopter leaves Mahé'], [15, 15, 'helicopter leaves Mahé'], [8, 30, 'boat leaves Baie Sainte Anne'], [14, 0, 'boat leaves Baie Sainte Anne']] as const;
  const tick = () => {
    const now = fmt.format(new Date());
    t.textContent = now;
    const [h, m] = now.split(':').map(Number);
    const mins = h * 60 + m;
    const upcoming = deps.map(([dh, dm, what]) => ({ at: dh * 60 + dm, what, label: `${String(dh).padStart(2, '0')}:${String(dm).padStart(2, '0')}` })).sort((a, b) => a.at - b.at);
    const n = upcoming.find((d) => d.at > mins);
    next.textContent = n ? `Next ${n.what} at ${n.label}` : `Next departure: the boat leaves Baie Sainte Anne at 08:30 tomorrow`;
  };
  tick();
  setInterval(tick, 20000);
}

export function initFaq() {
  $$<HTMLDetailsElement>('.qa').forEach((d) => {
    const s = $('summary', d)!, a = $('.qa-a', d)!;
    s.addEventListener('click', (e) => {
      if (env.reduced) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(a, { height: 0, duration: 0.5, ease: 'architect', onComplete: () => { d.open = false; gsap.set(a, { clearProps: 'height' }); ScrollTrigger.refresh(); } });
      } else {
        d.open = true;
        gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: 0.6, ease: 'architect', onComplete: () => { ScrollTrigger.refresh(); } });
        gsap.fromTo($('p', a), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'settle', delay: 0.1 });
      }
    });
  });
}

/* ================= FOOTER: curtain and a wordmark that stands up ================= */
export function initFooter() {
  const foot = $('[data-footer]'), mark = $('[data-wordmark]');
  if (!foot || !mark) return;
  const fit = () => {
    mark.style.fontSize = '20vw';
    const target = foot.clientWidth * 0.97;
    mark.style.fontSize = `${(parseFloat(getComputedStyle(mark).fontSize) * target) / (mark.scrollWidth || 1)}px`;
    void 0;
    foot.classList.toggle('is-curtain', foot.offsetHeight < window.innerHeight * 0.95);
    ScrollTrigger.refresh();
  };
  document.fonts?.ready.then(fit);
  document.fonts?.addEventListener?.('loadingdone', fit);
  let rw = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== rw) { rw = window.innerWidth; fit(); } });
  if (env.reduced) return;
  gsap.from($$('span', mark), { yPercent: 110, rotate: 8, duration: 1.4, stagger: 0.06, ease: 'settle', scrollTrigger: { trigger: mark, start: 'top 98%', once: false, toggleActions: 'play none none reverse' } });
}


/* ================= DAYS: card file of the thirteen activities =================
   Cards stand in a row like an index drawer. The card under the pointer rises out of the file at once and
   its neighbours lift a little; the hit areas never move, so a raised card cannot slip out from under the pointer. */
export function initCardFile() {
  const cf = $('[data-cfile]');
  if (!cf) return;
  const slots = $$<HTMLElement>('.cf-slot', cf);
  const rows = $$<HTMLElement>('.exp', $('[data-exp-list]') || document);
  const LIFT = [44, 15, 5];
  let cur = -1;
  const lift = (n: number) => {
    if (n === cur) return;
    cur = n;
    slots.forEach((s, i) => {
      const d = Math.abs(i - n);
      s.style.setProperty('--lift', String(n < 0 ? 0 : LIFT[d] ?? 0));
      s.classList.toggle('is-up', i === n);
    });
  };
  slots.forEach((s, i) => {
    const hit = $('.cf-hit', s)!;
    hit.addEventListener('pointerenter', () => lift(i));
    hit.addEventListener('click', () => {
      const row = rows[i];
      if (!row) return;
      if (row.classList.contains('is-hidden')) ($('.chip[data-filter="all"]') as HTMLButtonElement | null)?.click();
      scrollToTarget(row, -window.innerHeight * 0.3);
      row.classList.remove('is-flash');
      void row.offsetWidth;
      row.classList.add('is-flash');
    });
  });
  cf.addEventListener('pointerleave', () => lift(-1));
  if (env.reduced) return;
  cf.classList.add('cf-intro');
  slots.forEach((s) => s.style.setProperty('--in', '0'));
  ScrollTrigger.create({
    trigger: cf, start: 'top 82%', once: true,
    onEnter: () => {
      const o = slots.map(() => ({ v: 0 }));
      o.forEach((x, i) => gsap.to(x, { v: 1, duration: 1.1, delay: 0.05 * i, ease: 'settle', onUpdate: () => slots[i].style.setProperty('--in', String(x.v)), onComplete: () => { if (i === slots.length - 1) cf.classList.remove('cf-intro'); } }));
    },
  });
}

/* ================= HANDOFF: picture grows to full screen, then the dark gallery panel rolls down over it ================= */
export function initHandoff() {
  const sec = $('[data-handoff]');
  if (!sec || env.reduced) return;
  const stage = $('.ho-stage', sec)!, slot = $('.ho-slot', sec)!, img = $('.ho-img', sec)!, ph = $('.ho-ph', sec)!;
  const dark = $('.ho-dark', sec)!, inner = $('.ho-dark-in', sec)!, light = $('.ho-light', sec)!;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    sec.classList.add('ho-live');
    const ease = gsap.parseEase('power2.inOut');
    const M = 8, GAP = 6;
    let W = 0, H = 0, ih = 0, S = { x: 0, y: 0, w: 0, h: 0 };
    const o = { p: 0 };
    const render = () => {
      const p = o.p;
      const a = ease(clamp(p / 0.4, 0, 1));
      const b = ease(clamp((p - 0.48) / 0.4, 0, 1));
      const c = clamp((p - 0.9) / 0.1, 0, 1);
      const m = M * (1 - c), rad = 6 * (1 - c);
      const fx = m, fy = m, fw = W - 2 * m, fh = H - 2 * m;
      const x = lerp(S.x, fx, a), w = lerp(S.w, fw, a);
      let y = lerp(S.y, fy, a), h = lerp(S.h, fh, a);
      const dh = fh * b;
      if (b > 0) { y = m + dh + GAP; h = fy + fh - y; }
      Object.assign(img.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${Math.max(0, h)}px`, borderRadius: `${rad}px`, visibility: h > 1 ? 'visible' : 'hidden' });
      ph.style.height = b > 0 ? `${fh}px` : '100%';
      ph.style.transform = `scale(${1.16 - 0.16 * a})`;
      Object.assign(dark.style, { left: `${m}px`, right: `${m}px`, top: `${m}px`, height: `${dh}px`, borderRadius: `${rad}px`, visibility: dh > 0.5 ? 'visible' : 'hidden' });
      inner.style.transform = `translate3d(0, ${Math.min(0, dh - ih)}px, 0)`;
      light.style.opacity = String(1 - a * 0.5);
    };
    const measure = () => {
      const r = stage.getBoundingClientRect(), s = slot.getBoundingClientRect();
      W = r.width; H = r.height; ih = inner.offsetHeight;
      S = { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height };
      render();
    };
    measure();
    gsap.to(o, {
      p: 1, ease: 'none', onUpdate: render,
      scrollTrigger: { trigger: sec, pin: stage, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 2.4)}`, scrub: 0.7, invalidateOnRefresh: true, onRefresh: measure },
    });
    return () => {
      sec.classList.remove('ho-live');
      [img, dark, inner, light].forEach((el) => el.removeAttribute('style'));
      ph.style.height = ''; ph.style.transform = '';
    };
  });
}
