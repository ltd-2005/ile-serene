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
/* ================= HABITATS: the twenty-minute walk ================= */
export function initHabitats() {
  const sec = $('[data-walk]');
  if (!sec) return;
  const walk = $('.walk', sec)!;
  const plates = $$<HTMLElement>('.walk-plate', sec);
  const stops = $$<HTMLButtonElement>('.walk-route button', sec);
  const mins = plates.map((p) => +p.dataset.min!);
  const total = mins[mins.length - 1];
  const fill = $('.walk-fill', sec)!;
  const dot = $('.walk-dot', sec)!;
  const setMin = buildOdometer($('[data-walk-min]', sec)!, '00');
  const blind = (p: HTMLElement, d = 1.05) => {
    const fig = $('.walk-fig', p)!;
    fig.classList.add('blind');
    return gsap.fromTo(fig, { '--m': 0 }, { '--m': 100, duration: d, ease: 'architect', onComplete: () => fig.classList.remove('blind') });
  };

  // pointer pans the picture a little
  if (env.finePointer && !env.reduced) plates.forEach((p) => {
    const fig = $('.walk-fig', p)!;
    fig.addEventListener('pointermove', (e) => {
      const b = fig.getBoundingClientRect();
      p.style.setProperty('--px', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
      p.style.setProperty('--py', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
    });
    fig.addEventListener('pointerleave', () => { p.style.setProperty('--px', '0'); p.style.setProperty('--py', '0'); });
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    walk.classList.add('is-pinned');
    let cur = -1;
    const show = (i: number) => {
      if (i === cur) return;
      const prev = cur; cur = i;
      stops.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('is-past', k < i); s.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      plates.forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.toggle('was-on', k === prev); });
      if (prev < 0) return;
      const p = plates[i];
      blind(p).eventCallback('onComplete', () => { $('.walk-fig', p)!.classList.remove('blind'); plates[prev]?.classList.remove('was-on'); });
      gsap.fromTo($('.walk-ph', p), { scale: 1.2 }, { scale: 1.06, duration: 1.6, ease: 'settle' });
      gsap.fromTo($$('.walk-body > *', p), { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.06, ease: 'settle', delay: 0.2, overwrite: true });
      gsap.to($$('.walk-body > *', plates[prev]), { y: -20, autoAlpha: 0, duration: 0.3, ease: 'quiet', overwrite: true });
    };
    show(0);
    const st = ScrollTrigger.create({
      trigger: sec, pin: walk, start: 'top top', end: () => '+=' + window.innerHeight * 4.2, invalidateOnRefresh: true,
      onUpdate: (self) => {
        const m = self.progress * total;
        setMin(String(Math.round(m)).padStart(2, '0'));
        fill.style.transform = 'scaleY(' + self.progress + ')';
        dot.style.top = self.progress * 100 + '%';
        let i = 0;
        mins.forEach((v, k) => { if (m >= v - 1.2) i = k; });
        show(i);
      },
    });
    const go = (k: number) => scrollToTarget(st.start + (Math.max(0, mins[k] - 1) / total) * (st.end - st.start) + 2);
    const onClick = (e: Event) => go(+(e.currentTarget as HTMLElement).dataset.stop!);
    stops.forEach((s) => s.addEventListener('click', onClick));
    // entrance: the route draws and the first plate opens
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 70%', once: true } });
    tl.from('.walk-line', { scaleY: 0, transformOrigin: '50% 0', duration: 1.3, ease: 'architect' })
      .from(stops, { x: -24, autoAlpha: 0, duration: 0.8, stagger: 0.07, ease: 'settle' }, 0.3)
      .add(blind(plates[0], 1.3), 0.1)
      .from($$('.walk-body > *', plates[0]), { y: 34, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'settle' }, 0.5)
      .from('.walk-clock', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'settle' }, 0.2);
    return () => {
      walk.classList.remove('is-pinned');
      stops.forEach((s) => { s.removeEventListener('click', onClick); s.classList.remove('is-on', 'is-past'); });
      plates.forEach((p) => p.classList.remove('is-on', 'was-on'));
      gsap.set($$('.walk-body > *', sec), { clearProps: 'all' });
    };
  });
  mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
    plates.forEach((p) => {
      const fig = $('.walk-fig', p)!;
      fig.classList.add('blind'); gsap.set(fig, { '--m': 0 });
      ScrollTrigger.create({ trigger: p, start: 'top 82%', once: true, onEnter: () => { blind(p, 1.2); gsap.from($$('.walk-body > *', p), { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'settle' }); } });
    });
  });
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

/* ================= SPECIES: field index grid ================= */
const IUCN = ['LC', 'NT', 'VU', 'EN', 'CR'];
const ST_COL: Record<string, string> = { CR: '#ff8fb4', EN: '#ffb36b', VU: '#f6d36b', LC: '#7fe0cf', NT: '#cfe07f' };
export function initSpecies() {
  const grid = $('[data-sp]');
  if (!grid) return;
  const cards = $$<HTMLElement>('.sp-card', grid);
  const read = $('.sp-read', grid);
  const latin = $('[data-read-latin]', grid)!;
  const status = $('[data-read-status]', grid)!;
  const mark = $('[data-read-mark]', grid)!;
  const scale = $$<HTMLElement>('.sp-scale span', grid);
  const wide = () => window.innerWidth >= 1024;
  let cur: HTMLElement | null = null;

  const layout = (card: HTMLElement) => {
    if (!wide()) { grid.style.gridTemplateColumns = ''; grid.style.gridTemplateRows = ''; return; }
    const c = +card.dataset.col!, r = +card.dataset.row!;
    const cols = [1.25, 1, 1, 1].map((v, i) => (i + 1 === c ? 2.4 : v));
    grid.style.gridTemplateColumns = cols.map((v) => `${v}fr`).join(' ');
    grid.style.gridTemplateRows = r === 1 ? '1.55fr 1fr' : '1fr 1.55fr';
  };
  const readout = (card: HTMLElement, animate: boolean) => {
    const st = card.dataset.status!;
    const k = IUCN.indexOf(st);
    read?.style.setProperty('--k', String(k));
    read?.style.setProperty('--st', ST_COL[st]);
    scale.forEach((s, i) => s.classList.toggle('on', i === k));
    status.textContent = card.dataset.label!;
    if (!animate || env.reduced) { latin.textContent = card.dataset.latin!; return; }
    gsap.timeline()
      .to(latin, { yPercent: -110, duration: 0.25, ease: 'quiet' })
      .call(() => { latin.textContent = card.dataset.latin!; })
      .fromTo(latin, { yPercent: 110 }, { yPercent: 0, duration: 0.55, ease: 'settle' });
    gsap.fromTo(status, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'settle', delay: 0.15 });
  };
  const open = (card: HTMLElement, animate = true) => {
    if (cur === card) return;
    cur = card;
    cards.forEach((c) => {
      const on = c === card;
      c.classList.toggle('is-open', on);
      $('button', c)!.setAttribute('aria-expanded', String(on));
    });
    layout(card);
    readout(card, animate);
  };
  open(cards.find((c) => c.classList.contains('is-open')) || cards[0], false);
  window.addEventListener('resize', () => cur && layout(cur));

  cards.forEach((card) => {
    $('button', card)!.addEventListener('click', () => open(card));
    // opens on first pointer contact, no hover delay
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && wide()) open(card); });
    if (env.finePointer && !env.reduced) {
      card.addEventListener('pointermove', (e) => {
        const b = card.getBoundingClientRect();
        card.style.setProperty('--px', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
        card.style.setProperty('--py', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
      });
      card.addEventListener('pointerleave', () => { card.style.setProperty('--px', '0'); card.style.setProperty('--py', '0'); });
    }
  });

  if (env.reduced) return;
  // diagonal wipe: a triangle whose long edge sweeps from the top-left corner, staggered by grid position
  const order = [...cards].sort((a, b) => (+a.dataset.col! + +a.dataset.row!) - (+b.dataset.col! + +b.dataset.row!));
  const tl = gsap.timeline({ scrollTrigger: { trigger: grid, start: 'top 78%', once: true } });
  order.forEach((c) => {
    const d = (+c.dataset.col! + +c.dataset.row! - 2) * 0.11;
    tl.fromTo(c, { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%)' }, { clipPath: 'polygon(0% 0%, 210% 0%, 0% 210%)', duration: 1.25, ease: 'architect', clearProps: 'clipPath' }, d);
    tl.from($('.sp-ph', c), { scale: 1.35, duration: 1.7, ease: 'settle', clearProps: 'scale' }, d);
    tl.from($('.sp-h button', c), { y: 30, autoAlpha: 0, duration: 0.9, ease: 'settle' }, d + 0.45);
  });
  if (read) tl.from(read, { clipPath: 'inset(100% 0 0 0)', duration: 1, ease: 'architect', clearProps: 'clipPath' }, 0.5)
    .from(mark, { xPercent: -400, duration: 1.4, ease: 'settle' }, 1.0);
  tl.from('.sp-lead', { y: 24, autoAlpha: 0, duration: 1, ease: 'settle' }, 0.3);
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

/* ================= DAYS: programme board (filters, card file, detail panel) ================= */
const CAT: Record<string, string> = { sea: 'Sea', forest: 'Land', learn: 'Learn', rest: 'Rest' };
export function initDays() {
  const list = $('[data-exp-list]');
  const cf = $('[data-cfile]');
  if (!list || !cf) return;
  const rows = $$<HTMLElement>('.exp', list);
  const slots = $$<HTMLElement>('.cf-slot', cf);
  const hits = slots.map((s) => $<HTMLButtonElement>('.cf-hit', s)!);
  const chips = $$<HTMLButtonElement>('.chip');
  const dp = $('[data-dp]')!;
  const f = (k: string) => $('[data-dp-' + k + ']', dp)!;
  const wide = () => window.innerWidth >= 1024;
  const data = rows.map((r) => ({
    cat: CAT[r.dataset.cat!] || '',
    title: $('h3', r)!.textContent!,
    what: $('.exp-what', r)!.textContent!,
    when: $('.exp-when', r)!.textContent!,
    len: $('.exp-len', r)!.textContent!,
    price: $('.exp-price', r)!.textContent!,
  }));

  /* ---- detail panel ---- */
  let shown = -1, pinned = -1;
  const fill = (i: number, animate = true) => {
    if (i === shown || i < 0) return;
    shown = i;
    const d = data[i];
    const set = () => { f('cat').textContent = d.cat; f('title').textContent = d.title; f('what').textContent = d.what; f('when').textContent = d.when; f('len').textContent = d.len; f('price').textContent = d.price; };
    if (!animate || env.reduced) { set(); return; }
    gsap.killTweensOf([f('title'), f('what'), $('.dp-meta', dp)]);
    gsap.timeline()
      .to(f('title'), { yPercent: -105, duration: 0.2, ease: 'quiet' })
      .to([f('what'), $('.dp-meta', dp)], { autoAlpha: 0, y: -8, duration: 0.18, ease: 'quiet' }, 0)
      .call(set)
      .fromTo(f('title'), { yPercent: 105 }, { yPercent: 0, duration: 0.6, ease: 'settle' })
      .fromTo([f('what'), $('.dp-meta', dp)], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'settle' }, '<0.06');
  };
  fill(0, false);

  /* ---- card lift ---- */
  const LIFT = [44, 15, 5];
  let up = -1;
  const visible = () => slots.filter((s) => !s.classList.contains('is-out'));
  const lift = (n: number) => {
    if (n === up) return;
    up = n;
    const vis = visible();
    const at = n < 0 ? -1 : vis.indexOf(slots[n]);
    slots.forEach((s, i) => {
      const k = vis.indexOf(s);
      const d = at < 0 || k < 0 ? 99 : Math.abs(k - at);
      s.style.setProperty('--lift', String(LIFT[d] ?? 0));
      s.classList.toggle('is-up', i === n);
    });
  };
  const pin = (i: number) => {
    pinned = pinned === i ? -1 : i;
    slots.forEach((s, k) => s.classList.toggle('is-pinned', k === pinned));
    dp.classList.toggle('is-locked', pinned >= 0);
  };
  slots.forEach((s, i) => {
    const hit = hits[i];
    hit.addEventListener('pointerenter', () => { lift(i); if (wide()) fill(i); });
    hit.addEventListener('focus', () => { lift(i); fill(i); });
    hit.addEventListener('blur', () => lift(-1));
    hit.addEventListener('click', () => {
      if (wide()) { pin(i); fill(i); return; }
      const row = rows[i];
      scrollToTarget(row, -window.innerHeight * 0.3);
      row.classList.remove('is-flash'); void row.offsetWidth; row.classList.add('is-flash');
    });
  });
  cf.addEventListener('pointerleave', () => { lift(-1); if (pinned >= 0) fill(pinned); });
  const tabs = () => hits.forEach((h, i) => (h.tabIndex = wide() && !slots[i].classList.contains('is-out') ? 0 : -1));
  tabs();
  window.addEventListener('resize', tabs);

  /* ---- filters: rows hide, cards sink and the rest close up ---- */
  const restack = () => {
    const vis = visible();
    vis.forEach((s, k) => s.style.setProperty('--i', String(k)));
    cf.style.setProperty('--mid', String((vis.length - 1) / 2));
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    const fl = c.dataset.filter!;
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    const state = env.reduced || wide() ? null : Flip.getState(rows);
    rows.forEach((r) => r.classList.toggle('is-hidden', fl !== 'all' && r.dataset.cat !== fl));
    slots.forEach((s, i) => s.classList.toggle('is-out', rows[i].classList.contains('is-hidden')));
    restack(); tabs();
    if (pinned >= 0 && slots[pinned].classList.contains('is-out')) pin(pinned);
    const first = slots.findIndex((s) => !s.classList.contains('is-out'));
    if (pinned < 0) fill(first);
    const n = rows.filter((r) => !r.classList.contains('is-hidden')).length;
    announce(n + ' activities shown');
    if (state) Flip.from(state, { duration: 0.7, ease: 'settle', absolute: true, stagger: 0.025, onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'settle' }), onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.3 }) });
    ScrollTrigger.refresh();
  }));
  restack();

  if (env.reduced) return;
  /* ---- entrance: cards are dealt in from the right, panel rises ---- */
  cf.classList.add('cf-intro');
  slots.forEach((s) => s.style.setProperty('--in', '0'));
  ScrollTrigger.create({
    trigger: cf, start: 'top 78%', once: true,
    onEnter: () => {
      slots.forEach((s, i) => {
        const o = { v: 0 };
        gsap.to(o, { v: 1, duration: 1.15, delay: 0.06 * (slots.length - 1 - i), ease: 'settle', onUpdate: () => s.style.setProperty('--in', o.v.toFixed(4)), onComplete: () => { if (i === 0) cf.classList.remove('cf-intro'); } });
      });
    },
  });
  gsap.from([...$$('.chip'), dp], { y: 28, autoAlpha: 0, duration: 1, stagger: 0.05, ease: 'settle', scrollTrigger: { trigger: dp.parentElement!, start: 'top 70%', once: true } });
  if (!wide()) gsap.from(rows, { y: 36, autoAlpha: 0, duration: 1, stagger: 0.05, ease: 'settle', scrollTrigger: { trigger: list, start: 'top 85%', once: true } });
}

/* ================= LEARN: the day dial ================= */
export function initTimeline() {
  const pin = $('[data-dial]');
  if (!pin) return;
  const steps = $$<HTMLElement>('.tl-step', pin);
  const photos = $$<HTMLElement>('.dial-ph', pin);
  const marks = $$<HTMLButtonElement>('.dial-marks button', pin);
  const dial = $('.dial', pin)!;
  const fill = $('.dial-fill', pin)!;
  const ptr = $('.dial-ptr', pin)!;
  const ghost = $('.dial-ghost', pin)!;
  const nextT = $('[data-next-time]', pin)!, nextN = $('[data-next-title]', pin)!;
  const times = steps.map((s) => { const [h, m] = s.dataset.time!.split(':').map(Number); return h + m / 60; });
  const T0 = 6, SPAN = 15, n = steps.length, PAD = 0.6;
  const ang = (t: number) => (t - T0) * 18 - 135; // pointer is drawn at 12 o'clock
  const setH = buildOdometer($('[data-clock-h]', pin)!, '06');
  const setM = buildOdometer($('[data-clock-m]', pin)!, '00');
  const text = (s: HTMLElement) => $$('.tl-text > *', s);

  const setTime = (t: number) => {
    fill.style.strokeDashoffset = String(1 - (t - T0) / SPAN);
    ptr.setAttribute('transform', 'rotate(' + ang(t).toFixed(2) + ' 300 300)');
    let h = Math.floor(t), m = Math.round(((t - h) * 60) / 5) * 5;
    if (m === 60) { h += 1; m = 0; }
    setH(String(h).padStart(2, '0')); setM(String(m).padStart(2, '0'));
  };

  let cur = -1;
  const go = (i: number, animate = true) => {
    if (i === cur) return;
    const prev = cur, dir = i > prev ? 1 : -1;
    cur = i;
    marks.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.classList.toggle('is-past', k < i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i || k === prev));
    photos.forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.toggle('was-on', k === prev); });
    const nx = steps[i + 1];
    nextT.textContent = nx ? nx.dataset.time! : '21:00';
    nextN.textContent = nx ? $('h3', nx)!.textContent! : 'Lights out at the field station';
    if (!animate || prev < 0) { steps.forEach((s, k) => s.classList.toggle('is-active', k === i)); return; }
    const ph = photos[i];
    ph.classList.add('wipe');
    gsap.fromTo(ph, { '--w': 0 }, { '--w': 1, duration: 0.95, ease: 'move', overwrite: true, onComplete: () => { ph.classList.remove('wipe'); photos[prev]?.classList.remove('was-on'); } });
    gsap.fromTo(ph, { scale: 1.2 }, { scale: 1.08, duration: 1.4, ease: 'settle' });
    gsap.to(text(steps[prev]), { yPercent: -60 * dir, autoAlpha: 0, duration: 0.35, stagger: 0.03, ease: 'quiet', overwrite: true, onComplete: () => { if (cur !== prev) steps[prev].classList.remove('is-active'); } });
    gsap.fromTo(text(steps[i]), { yPercent: 70 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, stagger: 0.06, ease: 'settle', delay: 0.18, overwrite: true });
  };

  // pointer pans the picture a little
  if (env.finePointer && !env.reduced) {
    dial.addEventListener('pointermove', (e) => {
      const b = dial.getBoundingClientRect();
      dial.style.setProperty('--px', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
      dial.style.setProperty('--py', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
    });
    dial.addEventListener('pointerleave', () => { dial.style.setProperty('--px', '0'); dial.style.setProperty('--py', '0'); });
  }
  // hovering a marker swings a ghost pointer to it
  marks.forEach((b, k) => {
    const on = () => { ghost.setAttribute('transform', 'rotate(' + ang(times[k]).toFixed(2) + ' 300 300)'); ghost.classList.add('on'); };
    const off = () => ghost.classList.remove('on');
    b.addEventListener('pointerenter', on); b.addEventListener('focus', on);
    b.addEventListener('pointerleave', off); b.addEventListener('blur', off);
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    pin.classList.add('is-dial');
    go(0, false); setTime(times[0]);
    const st = ScrollTrigger.create({
      trigger: pin, pin: true, start: 'top top', end: () => '+=' + window.innerHeight * (n - 1) * 0.62, invalidateOnRefresh: true,
      onUpdate: (s) => {
        const k = clamp(s.progress * (n - 1 + PAD * 2) - PAD, 0, n - 1);
        const i = Math.min(n - 1, Math.floor(k + 0.001));
        const t = i >= n - 1 ? times[n - 1] : lerp(times[i], times[i + 1], k - i);
        setTime(t); go(i);
      },
    });
    const onClick = (e: Event) => {
      const k = +(e.currentTarget as HTMLElement).dataset.step!;
      scrollToTarget(st.start + ((k + 0.02 + PAD) / (n - 1 + PAD * 2)) * (st.end - st.start));
    };
    marks.forEach((b) => b.addEventListener('click', onClick));
    // entrance: the ring draws, ticks and markers appear, the first picture wipes in
    const tl = gsap.timeline({ scrollTrigger: { trigger: pin, start: 'top 65%', once: true } });
    tl.fromTo('.dial-track', { strokeDashoffset: 1, strokeDasharray: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'architect' })
      .from('.dial-ticks line', { autoAlpha: 0, duration: 0.4, stagger: 0.02, ease: 'quiet' }, 0.2)
      .from('.dial-labels text', { autoAlpha: 0, duration: 0.5, stagger: 0.05 }, 0.5)
      .from(marks, { scale: 0, duration: 0.6, stagger: 0.07, ease: 'back.out(2)' }, 0.6)
      .fromTo(photos[0], { '--w': 0 }, { '--w': 1, duration: 1.1, ease: 'move', onStart: () => photos[0].classList.add('wipe'), onComplete: () => photos[0].classList.remove('wipe') }, 0.4)
      .from('.dial-clock', { y: 30, autoAlpha: 0, duration: 0.9, ease: 'settle' }, 0.7)
      .from(text(steps[0]), { yPercent: 60, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'settle' }, 0.6)
      .from('.dial-next', { autoAlpha: 0, duration: 0.6 }, 1.1);
    return () => {
      pin.classList.remove('is-dial');
      marks.forEach((b) => b.removeEventListener('click', onClick));
      steps.forEach((s) => { s.classList.remove('is-active'); gsap.set(text(s), { clearProps: 'all' }); });
      cur = -1;
    };
  });
  mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
    steps.forEach((s) => {
      const ph = $('.ph', s);
      const tl = gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 85%', once: true } });
      if (ph) tl.fromTo(ph, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.1, ease: 'architect', clearProps: 'clipPath' });
      tl.from(text(s), { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'settle' }, 0.3);
    });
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
  // tier tiles preselect their amount in the pledge form
  $$<HTMLButtonElement>('[data-pick]', sec).forEach((b) => b.addEventListener('click', () => {
    const r = $<HTMLInputElement>(`input[name="amount"][value="${b.dataset.pick}"]`, form);
    if (!r) return;
    r.checked = true;
    r.dispatchEvent(new Event('change', { bubbles: true }));
    scrollToTarget(form, -window.innerHeight * 0.2);
    setTimeout(() => r.focus({ preventScroll: true }), env.reduced ? 0 : 900);
  }));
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
