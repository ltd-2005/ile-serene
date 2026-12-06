import { $, $$, env, gsap, ScrollTrigger, SplitText, Flip, Draggable, clamp, lerp, announce, scrollToTarget, queueRefresh } from './env';
import { phFrom, hydrate, url } from './media';

/* ================= ISLAND MAP ================= */
/* ================= HOVER IMAGE HEADLINE: a trail of pictures pops out of the words ================= */
export function initTrails() {
  if (env.reduced || !env.finePointer) return;
  $$<HTMLElement>('[data-trail]').forEach((head) => {
    const srcs = head.dataset.trail!.split(',').map((x) => url(x.trim()));
    srcs.forEach((u) => { const im = new Image(); im.decoding = 'async'; im.src = u; });
    let k = 0, lx = -1e3, ly = -1e3;
    const live: HTMLElement[] = [];
    head.addEventListener('pointermove', (e) => {
      const r = head.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const fs = parseFloat(getComputedStyle(head).fontSize);
      if (Math.hypot(x - lx, y - ly) < fs * 0.55) return;
      lx = x; ly = y;
      const el = document.createElement('span');
      el.className = 'trail-img';
      el.setAttribute('aria-hidden', 'true');
      el.style.backgroundImage = `url("${srcs[k++ % srcs.length]}")`;
      el.style.setProperty('--w', `${(0.85 + ((k * 37) % 7) / 10).toFixed(2)}em`);
      head.append(el);
      live.push(el);
      gsap.set(el, { x, y, rotate: ((k * 53) % 11) - 5 });
      gsap.fromTo(el, { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)' });
      gsap.to(el, { scale: 0.6, autoAlpha: 0, duration: 0.5, delay: 0.75, ease: 'quiet', onComplete: () => { live.splice(live.indexOf(el), 1); el.parentNode?.removeChild(el); } });
      while (live.length > 9) { const old = live.shift()!; gsap.killTweensOf(old); old.parentNode?.removeChild(old); }
    });
    head.addEventListener('pointerleave', () => { lx = ly = -1e3; });
  });
}

/* ================= TYPEWRITER: the second line of a head types, holds, deletes, types the next ================= */
export function initTypewriter() {
  $$<HTMLElement>('[data-type]').forEach((el) => {
    const words = el.dataset.type!.split('|');
    const caret = el.nextElementSibling as HTMLElement | null;
    if (env.reduced) { el.textContent = words[0]; return; }
    let i = 0, n = words[0].length, del = false, on = false, t = 0, wrapped = false, finished = false;
    const tick = () => {
      if (!on) return;
      const w = words[i];
      if (!del) {
        n++;
        el.textContent = w.slice(0, n);
        caret?.classList.add('is-typing');
        if (n >= w.length) {
          caret?.classList.remove('is-typing');
          // one pass through the phrases, then it rests on the first one for good
          if (wrapped && i === 0) { on = false; finished = true; return; }
          del = true; t = window.setTimeout(tick, 1900); return;
        }
        t = window.setTimeout(tick, 52 + Math.random() * 46);
      } else {
        n--;
        el.textContent = w.slice(0, Math.max(0, n));
        caret?.classList.add('is-typing');
        if (n <= 0) { del = false; i = (i + 1) % words.length; if (i === 0) wrapped = true; caret?.classList.remove('is-typing'); t = window.setTimeout(tick, 380); return; }
        t = window.setTimeout(tick, 26);
      }
    };
    // starts on the full first phrase, so the head reads complete before it begins to change
    new IntersectionObserver(([e]) => {
      if (finished) return;
      on = e.isIntersecting;
      clearTimeout(t);
      if (on) t = window.setTimeout(tick, 1600);
    }, { threshold: 0.6 }).observe(el);
  });
}

/* ================= IMAGE TABS: field school programmes ================= */
export function initTabs() {
  $$<HTMLElement>('[data-tabs]').forEach((box) => {
    const tabs = $$<HTMLButtonElement>('[role=tab]', box);
    const panels = tabs.map((t) => $('#' + t.getAttribute('aria-controls'))!);
    const pics = $$<HTMLElement>('.pt-ph', box);
    let cur = 0;
    const go = (i: number, focus = false) => {
      if (i === cur) return;
      const prev = cur, dir = i > prev ? 1 : -1; cur = i;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      if (focus) tabs[i].focus();
      const np = panels[i], op = panels[prev];
      np.hidden = false; np.classList.add('is-on');
      pics.forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.toggle('was-on', k === prev); });
      if (env.reduced) { op.hidden = true; op.classList.remove('is-on'); pics[prev].classList.remove('was-on'); return; }
      // picture: the new one rises over the old behind a clean edge while settling from a slight zoom
      gsap.fromTo(pics[i], { clipPath: dir > 0 ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)' }, { clipPath: 'inset(0% 0 0% 0)', duration: 0.85, ease: 'architect', overwrite: true, onComplete: () => { pics[prev].classList.remove('was-on'); gsap.set(pics[i], { clearProps: 'clipPath' }); } });
      gsap.fromTo($('img', pics[i]) || pics[i], { scale: 1.12 }, { scale: 1, duration: 1.2, ease: 'settle' });
      // title and text: old lines leave upward, new ones arrive from below
      gsap.to($$('.pt-title > *, .pt-text, .pt-dl', op), { yPercent: -40 * dir, autoAlpha: 0, duration: 0.3, stagger: 0.03, ease: 'quiet', overwrite: true, onComplete: () => { if (cur !== prev) { op.hidden = true; op.classList.remove('is-on'); } } });
      gsap.fromTo($$('.pt-title > *, .pt-text, .pt-dl', np), { yPercent: 50 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, stagger: 0.05, ease: 'settle', delay: 0.12, overwrite: true });
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => go(k));
      t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') go(k); });
      t.addEventListener('keydown', (e) => {
        const n = tabs.length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go((cur + 1) % n, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go((cur - 1 + n) % n, true); }
      });
    });
  });
}

/* ================= PARTING TEXT: lines open around a picture that holds still ================= */
export function initParting() {
  const box = $('[data-part]');
  if (!box || env.reduced) return;
  const text = $('[data-part-text]', box)!, img = $('.part-img', box)!;
  let halves: { l: HTMLElement; r: HTMLElement; line: HTMLElement }[] = [];
  const moved = new WeakMap<HTMLElement, number>();
  // every line within reach of the picture opens a gap exactly as wide as the picture plus a margin, so no
  // letter can ever sit on it. Natural positions are the measured ones minus the shift applied last time.
  const render = () => {
    const ib = img.getBoundingClientRect(), bb = box.getBoundingClientRect();
    const pad = Math.max(18, ib.width * 0.12);
    const gapL = ib.left - pad, gapR = ib.right + pad;
    halves.forEach(({ l, r, line }) => {
      const lb = line.getBoundingClientRect();
      // 1 while the line overlaps the picture's height (plus a little), easing to 0 within most of a line
      const over = Math.max(ib.top - 6 - lb.bottom, lb.top - (ib.bottom + 6), 0);
      let a = 1 - Math.min(1, over / (lb.height * 0.7));
      a = a * a * (3 - 2 * a);
      if (a < 0.03) a = 0;
      const lRight = l.getBoundingClientRect().right + (moved.get(l) || 0);
      const rLeft = r.getBoundingClientRect().left - (moved.get(r) || 0);
      // never push a half past the edge of the section; on narrow phones this eats into the margin, not the picture
      const lLeft = l.getBoundingClientRect().left + (moved.get(l) || 0), rRight = r.getBoundingClientRect().right - (moved.get(r) || 0);
      const pl = Math.min(Math.max(0, lRight - gapL), Math.max(0, lLeft - bb.left - 4)) * a;
      const pr = Math.min(Math.max(0, gapR - rLeft), Math.max(0, bb.right - 4 - rRight)) * a;
      moved.set(l, pl); moved.set(r, pr);
      l.style.transform = `translate3d(${(-pl).toFixed(1)}px,0,0)`;
      r.style.transform = `translate3d(${pr.toFixed(1)}px,0,0)`;
    });
  };
  SplitText.create(text, {
    type: 'lines,words', linesClass: 'part-line', wordsClass: 'part-w', autoSplit: true, aria: 'auto',
    onSplit(self) {
      halves = [];
      // halves are built from single words (a bold run is unwrapped into bold words), so a line always
      // divides near its middle and each half stays narrow enough to fit beside the picture
      (self.lines as HTMLElement[]).forEach((line) => {
        const words = $$<HTMLElement>('.part-w', line).filter((w) => w.textContent!.trim());
        words.forEach((w) => { if (w.parentElement?.closest('b') && line.contains(w.parentElement.closest('b'))) w.classList.add('is-b'); });
        const total = words.reduce((acc, w) => acc + w.offsetWidth, 0);
        const l = document.createElement('span'), r = document.createElement('span');
        l.className = 'pl'; r.className = 'pr';
        let acc = 0;
        words.forEach((w) => {
          const width = w.offsetWidth;
          const side = acc + width / 2 <= total / 2 ? l : r;
          if (side.childNodes.length) side.append(' ');
          side.append(w);
          acc += width;
        });
        line.replaceChildren(l, ' ', r);
        halves.push({ l, r, line });
      });
      render();
    },
  });
  ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onUpdate: render, onRefresh: render });
}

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

  // a walker dot follows the main trail from the jetty to the beach once, then rests there
  const walker = $<SVGPathElement>('.m-walker')!, dot = $<SVGCircleElement>('.m-dot')!;
  const len = walker.getTotalLength();
  const o = { t: 0 };
  gsap.to(o, { t: 1, duration: 14, ease: 'none', delay: 3, onUpdate: () => {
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
  const blind = (p: HTMLElement, d = 1.45) => {
    const fig = $('.walk-fig', p)!;
    fig.classList.add('blind');
    return gsap.fromTo(fig, { '--m': 0 }, { '--m': 100, duration: d, ease: 'power2.inOut', onComplete: () => fig.classList.remove('blind') });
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
      gsap.fromTo($('.walk-ph', p), { scale: 1.14 }, { scale: 1.06, duration: 1.9, ease: 'settle' });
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
      .add(blind(plates[0], 1.6), 0.1)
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
      ScrollTrigger.create({ trigger: p, start: 'top 82%', once: true, onEnter: () => { blind(p, 1.5); gsap.from($$('.walk-body > *', p), { y: 26, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'settle' }); } });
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

/* ================= SPECIES: field guide cards, swipe to read =================
   Six cards, photo on top, field notes underneath. Pointing at a card swipes the photo away, out the
   side opposite to where the pointer came in, and the notes slide in after it. Leaving swipes it back.
   A click only tugs the card toward the pointer, a small tactile answer; on touch a tap opens or closes.
   Keyboard focus opens the card, so the notes are always reachable. */
export function initSpecies() {
  const grid = $('[data-sp]');
  if (!grid) return;
  const cards = $$<HTMLElement>('.spc', grid);
  const set = (card: HTMLElement, on: boolean) => {
    card.classList.toggle('is-open', on);
    $('.spc-btn', card)!.setAttribute('aria-expanded', String(on));
  };
  // -1 swipes the photo out to the left, 1 to the right: away from the side the pointer entered
  const aim = (card: HTMLElement, x: number) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--dir', x < r.left + r.width / 2 ? '1' : '-1');
  };
  const tug = (card: HTMLElement, x: number, y: number) => {
    if (env.reduced) return;
    const r = card.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy) || 1;
    gsap.killTweensOf(card, 'x,y,scale');
    gsap.timeline()
      .to(card, { x: (dx / len) * 7, y: (dy / len) * 7, scale: 0.985, duration: 0.11, ease: 'power2.out' })
      .to(card, { x: 0, y: 0, scale: 1, duration: 0.75, ease: 'elastic.out(1, 0.42)', clearProps: 'x,y,scale' });
  };
  cards.forEach((card) => {
    const btn = $<HTMLButtonElement>('.spc-btn', card)!;
    let t: ReturnType<typeof setTimeout> | undefined;
    let lastType = 'mouse';
    card.addEventListener('pointerdown', (e) => { lastType = e.pointerType; });
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(t);
      if (!card.classList.contains('is-open')) aim(card, e.clientX);
      t = setTimeout(() => set(card, true), 40);
    });
    card.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(t);
      if (document.activeElement !== btn || !btn.matches(':focus-visible')) set(card, false);
    });
    btn.addEventListener('click', (e) => {
      const r = card.getBoundingClientRect();
      const x = e.detail ? e.clientX : r.left + r.width / 2, y = e.detail ? e.clientY : r.bottom;
      // touch has no hover, so a tap is what opens and closes the card there
      if (lastType !== 'mouse' && e.detail) {
        if (!card.classList.contains('is-open')) aim(card, x);
        set(card, !card.classList.contains('is-open'));
      }
      tug(card, x, y);
      lastType = 'mouse';
    });
    btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) { card.style.setProperty('--dir', '-1'); set(card, true); } });
    btn.addEventListener('blur', () => { if (!card.matches(':hover')) set(card, false); });
  });

  if (env.reduced) return;
  gsap.fromTo(cards, { clipPath: 'inset(100% 0% 0% 0% round 8px)', y: 40 }, {
    clipPath: 'inset(0% 0% 0% 0% round 8px)', y: 0, duration: 1.2, ease: 'architect', stagger: { each: 0.09, grid: 'auto', from: 'start' }, clearProps: 'clipPath,transform',
    scrollTrigger: { trigger: grid, start: 'top 82%', once: true },
  });
  gsap.from($$('.spc-ph', grid), { scale: 1.25, duration: 1.8, ease: 'settle', stagger: 0.09, clearProps: 'scale', scrollTrigger: { trigger: grid, start: 'top 82%', once: true } });
}

/* ================= MARQUEE: speed follows the scroll ================= */
export function initMarquee() {
  const sec = $('[data-marquee]');
  if (!sec) return;
  const mm = gsap.matchMedia();
  /* wide screens: the facts sit on a swell. The mask stroke draws along the path as you scroll in
     (letters appear one after another, soft at the edge) and wipes off from the start as you leave. */
  mm.add('(min-width: 768px)', () => {
    const tp = $<SVGTextPathElement>('[data-mq-tp]', sec)!, path = $<SVGPathElement>('#mq-path', sec)!;
    const reveal = $<SVGUseElement>('.mq-reveal', sec)!, text = $<SVGTextElement>('.mq-text', sec)!;
    // fit the sentence to the path once the face is in
    const fit = () => {
      text.style.fontSize = '40px';
      const len = path.getTotalLength(), w = (tp as unknown as SVGTextContentElement).getComputedTextLength() || 1;
      text.style.fontSize = `${Math.min(48, (40 * len * 0.9) / w).toFixed(1)}px`;
    };
    fit(); document.fonts?.ready.then(fit);
    const set = (a: number, b: number) => { reveal.style.strokeDasharray = `${Math.max(0, b - a).toFixed(4)} 3`; reveal.style.strokeDashoffset = String((-a).toFixed(4)); };
    if (env.reduced) { set(0, 1.2); return; }
    set(0, 0);
    const st = ScrollTrigger.create({
      trigger: sec, start: 'top 85%', end: 'bottom 10%', scrub: 0.6,
      onUpdate: (s) => {
        const p = s.progress;
        const head = clamp(p / 0.5, 0, 1) * 1.25, tail = clamp((p - 0.62) / 0.38, 0, 1) * 1.25;
        set(tail - 0.12, head);
        tp.setAttribute('startOffset', `${(2 - p * 4).toFixed(2)}%`);
      },
    });
    return () => st.kill();
  });
  /* phones: the plain velocity marquee */
  mm.add('(max-width: 767px)', () => {
    if (env.reduced) return;
    const row = $('.mq-row', sec)!;
    const set = $('.mq-set', sec)!;
    const copy = set.cloneNode(true) as HTMLElement; copy.setAttribute('aria-hidden', 'true'); row.append(copy);
    let x = 0, w = set.offsetWidth, dir = 1, boost = 0, on = false;
    const ro = new ResizeObserver(() => (w = set.offsetWidth)); ro.observe(set);
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting)); io.observe(sec);
    const st = ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: (s) => { const v = s.getVelocity(); dir = v < 0 ? -1 : 1; boost = Math.min(Math.abs(v) / 120, 14); } });
    const tick = (_t: number, dt: number) => {
      if (!on) return;
      boost *= 0.94;
      x -= (0.9 + boost) * dir * (dt / 16.67);
      if (x <= -w) x += w; if (x > 0) x -= w;
      row.style.transform = `translate3d(${x}px,0,0)`;
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); io.disconnect(); st.kill(); copy.parentNode?.removeChild(copy); row.style.transform = ''; };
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
      gsap.to(card, { scale: 0.88, '--dim': 0.62, ease: 'none', scrollTrigger: { trigger: villas[i + 1], start: 'top bottom', end: 'top top', scrub: true } });
    });
    villas.forEach((v) => {
      gsap.from($$('.villa-info > *', v), { y: 40, autoAlpha: 0, duration: 1, stagger: 0.07, ease: 'settle', scrollTrigger: { trigger: v, start: 'top 60%', once: true } });
    });
  });
  mm.add('(max-width: 899px) and (prefers-reduced-motion: no-preference)', () => {
    villas.forEach((v) => gsap.from($('.villa-card', v), { y: 60, autoAlpha: 0, duration: 1.1, ease: 'settle', scrollTrigger: { trigger: v, start: 'top 88%', once: true } }));
  });
}

/* ================= DAYS: programme board (filters, photo slats, detail panel) ================= */
const CAT: Record<string, string> = { sea: 'Sea', forest: 'Land', learn: 'Learn', rest: 'Rest' };
export function initDays() {
  const list = $('[data-exp-list]');
  const cf = $('[data-slats]');
  if (!list || !cf) return;
  const rows = $$<HTMLElement>('.exp', list);
  const slots = $$<HTMLElement>('.slat', cf);
  const hits = slots.map((s) => $<HTMLButtonElement>('.slat-hit', s)!);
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

  /* ---- slats: the one under the pointer opens wide, otherwise the pinned one, otherwise the first shown ---- */
  let hover = -1;
  const visible = () => slots.filter((s) => !s.classList.contains('is-out'));
  const openIdx = () => (hover >= 0 ? hover : pinned >= 0 ? pinned : slots.indexOf(visible()[0]));
  // the open slat's text is laid out at the width the slat will reach once open, so titles wrap
  // cleanly instead of being cut off at the slat's edge
  const rowEl = $('.slat-row', cf)!;
  const measure = () => {
    if (!wide()) { rowEl.style.removeProperty('--ow'); return; }
    const n = slots.filter((s) => !s.classList.contains('is-out')).length || 1;
    const avail = rowEl.clientWidth - (n - 1) * 6;
    rowEl.style.setProperty('--ow', `${Math.floor((avail * 6.2) / (6.2 + n - 1))}px`);
  };
  new ResizeObserver(measure).observe(rowEl);
  const sync = () => {
    measure();
    const o = openIdx();
    slots.forEach((s, i) => s.classList.toggle('is-open', i === o));
    if (o >= 0) fill(o);
  };
  const pin = (i: number) => {
    pinned = pinned === i ? -1 : i;
    slots.forEach((s, k) => s.classList.toggle('is-pinned', k === pinned));
    hits.forEach((h, k) => h.setAttribute('aria-pressed', String(k === pinned)));
    dp.classList.toggle('is-locked', pinned >= 0);
  };
  // a short delay stops the row from flapping while the pointer sweeps across several slats
  let hoverT: ReturnType<typeof setTimeout> | undefined;
  const setHover = (i: number, now = false) => {
    clearTimeout(hoverT);
    if (now) { hover = i; sync(); return; }
    hoverT = setTimeout(() => { hover = i; sync(); }, 70);
  };
  slots.forEach((s, i) => {
    const hit = hits[i];
    hit.addEventListener('pointerenter', (e) => { if (wide() && e.pointerType !== 'touch') setHover(i); });
    hit.addEventListener('focus', () => { if (wide()) setHover(i, true); });
    hit.addEventListener('blur', () => { if (wide()) setHover(-1, true); });
    hit.addEventListener('click', () => {
      if (wide()) { pin(i); setHover(i, true); return; }
      const row = rows[i];
      scrollToTarget(row, -window.innerHeight * 0.3);
      row.classList.remove('is-flash'); void row.offsetWidth; row.classList.add('is-flash');
    });
  });
  cf.addEventListener('pointerleave', () => setHover(-1));
  cf.addEventListener('keydown', (e) => {
    if (!wide() || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const vis = visible(), at = vis.indexOf(slots[openIdx()]);
    const next = vis[(at + (e.key === 'ArrowRight' ? 1 : -1) + vis.length) % vis.length];
    e.preventDefault(); hits[slots.indexOf(next)].focus();
  });
  sync();
  const tabs = () => hits.forEach((h, i) => (h.tabIndex = wide() && !slots[i].classList.contains('is-out') ? 0 : -1));
  tabs();
  window.addEventListener('resize', tabs);

  /* ---- filters: gooey chips. A picked chip turns solid and melts into the count pill; the cards close up ---- */
  const restack = () => sync();
  const box = $('[data-chips]')!, goo = $('.gc-goo', box)!, pill = $('[data-gc-pill]', box)!, rest = $('[data-gc-rest]', box)!;
  const clear = $<HTMLButtonElement>('[data-gc-clear]', box)!, num = $('[data-gc-num]', box)!;
  const picked = new Set<string>();
  let shownN = rows.length;
  const roll = (n: number) => {
    if (n === shownN) return;
    const up = n < shownN; shownN = n;
    const prev = $$('b', num), nb = document.createElement('b'); nb.textContent = String(n);
    if (env.reduced) { num.replaceChildren(nb); return; }
    num.append(nb);
    gsap.fromTo(nb, { yPercent: up ? 100 : -100 }, { yPercent: 0, duration: 0.5, ease: 'settle' });
    gsap.to(prev, { yPercent: up ? -100 : 100, duration: 0.5, ease: 'settle', onComplete: () => prev.forEach((o) => o.parentNode && num.removeChild(o)) });
  };
  const apply = () => {
    const state = env.reduced || wide() ? null : Flip.getState(rows);
    rows.forEach((r) => r.classList.toggle('is-hidden', picked.size > 0 && !picked.has(r.dataset.cat!)));
    slots.forEach((s, i) => s.classList.toggle('is-out', rows[i].classList.contains('is-hidden')));
    tabs();
    if (pinned >= 0 && slots[pinned].classList.contains('is-out')) pin(pinned);
    if (hover >= 0 && slots[hover].classList.contains('is-out')) hover = -1;
    sync();
    const n = rows.filter((r) => !r.classList.contains('is-hidden')).length;
    roll(n);
    announce(n + ' activities shown');
    if (state) Flip.from(state, { duration: 0.7, ease: 'settle', absolute: true, stagger: 0.025, onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'settle' }), onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.3 }) });
    queueRefresh(600);
  };
  const order = (c: HTMLElement) => +(c.dataset.order || 0);
  const place = (c: HTMLElement, into: HTMLElement) => {
    const after = $$<HTMLElement>('.chip', into).find((x) => order(x) > order(c));
    into.insertBefore(c, after || null);
  };
  const chipsNow = () => [pill, ...$$<HTMLElement>('.chip', box), clear];
  const travel = (change: () => void) => {
    const state = env.reduced ? null : Flip.getState(chipsNow());
    change();
    if (!state) return;
    goo.classList.add('is-gooing');
    Flip.from(state, {
      duration: 0.62, ease: 'settle', nested: true, scale: false,
      onEnter: (e) => gsap.fromTo(e, { autoAlpha: 0, x: 10 }, { autoAlpha: 1, x: 0, duration: 0.4 }),
      onComplete: () => goo.classList.remove('is-gooing'),
    });
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    const k = c.dataset.filter!;
    const on = !picked.has(k);
    if (on) picked.add(k); else picked.delete(k);
    c.setAttribute('aria-pressed', String(on));
    const go = () => travel(() => { place(c, on ? pill : rest); clear.hidden = picked.size === 0; });
    if (on) {
      // the chip goes solid first, then travels into the pill: the same beat as the reference
      c.classList.add('is-solid');
      if (env.reduced) go(); else gsap.delayedCall(0.14, go);
    } else { c.classList.remove('is-solid'); go(); }
    apply();
  }));
  clear.addEventListener('click', () => {
    picked.clear();
    travel(() => {
      $$<HTMLButtonElement>('.chip', pill).forEach((c) => { c.setAttribute('aria-pressed', 'false'); c.classList.remove('is-solid'); place(c, rest); });
      clear.hidden = true;
    });
    apply();
    $<HTMLButtonElement>('.chip', rest)?.focus();
  });
  restack();

  if (env.reduced) return;
  /* ---- entrance: the slats rise out of the floor one after another, then the first one opens ---- */
  if (wide()) {
    const cards = slots.map((s) => $('.slat-card', s)!);
    gsap.set(cards, { clipPath: 'inset(100% 0% 0% 0% round 8px)' });
    slots.forEach((s) => s.classList.remove('is-open'));
    ScrollTrigger.create({
      trigger: cf, start: 'top 80%', once: true,
      onEnter: () => {
        gsap.to(cards, { clipPath: 'inset(0% 0% 0% 0% round 8px)', duration: 1.1, ease: 'architect', stagger: 0.045, onComplete: () => gsap.set(cards, { clearProps: 'clipPath' }) });
        gsap.delayedCall(0.55, sync);
      },
    });
  }
  gsap.from([pill, ...$$('.chip', rest), dp], { y: 28, autoAlpha: 0, duration: 1, stagger: 0.05, ease: 'settle', scrollTrigger: { trigger: dp.parentElement!, start: 'top 70%', once: true } });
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
    gsap.fromTo(ph, { '--w': 0 }, { '--w': 1, duration: 0.9, ease: 'move', overwrite: true, onComplete: () => { ph.classList.remove('wipe'); const o = photos[prev]; if (o) { o.classList.remove('was-on'); gsap.set(o, { yPercent: 0 }); } } });
    gsap.fromTo(ph, { scale: 1.2, yPercent: 6 }, { scale: 1.08, yPercent: 0, duration: 1.2, ease: 'settle' });
    if (photos[prev]) gsap.to(photos[prev], { yPercent: -10, duration: 0.9, ease: 'move' });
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
    const colW = 300, gap = 48, cols = 6;
    const heights: number[] = Array.from({ length: cols }, (_, i) => (i % 2 ? 120 : 20));
    tiles.forEach((t, i) => {
      const r = ($('.ph', t)!.style.getPropertyValue('--r') || '1/1').split('/').map(Number);
      const w = colW * (i % 5 === 0 ? 1.1 : 1);
      const h = ((w - 20) * r[1]) / r[0] + 10 + 41; // photo inside the polaroid frame plus its caption strip
      const c = heights.indexOf(Math.min(...heights));
      t.style.width = `${w}px`;
      gsap.set(t, { x: 40 + c * (colW + gap) + (i % 3) * 8, y: heights[c] });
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
    // tiles nearest the visible middle arrive first, and only once most of the board is on screen
    if (!env.reduced) {
      gsap.set(tiles, { scale: 0.6, autoAlpha: 0 });
      ScrollTrigger.create({ trigger: board, start: 'top 96%', once: true, onEnter: () => gsap.to(tiles, { scale: 1, autoAlpha: 1, duration: 0.9, ease: 'settle', stagger: { each: 0.03, from: 'start' } }) });
    }
    // keep the board centred and inside its bounds when the window changes size
    let bw0 = bw, bh0 = bh;
    const ro = new ResizeObserver(() => {
      const nw = board.clientWidth, nh = board.clientHeight;
      if (nw === bw0 && nh === bh0) return;
      gsap.set(inner, { x: (gsap.getProperty(inner, 'x') as number) + (nw - bw0) / 2, y: (gsap.getProperty(inner, 'y') as number) + (nh - bh0) / 2 });
      bw0 = nw; bh0 = nh; d.applyBounds(board);
    });
    ro.observe(board);
    return () => { ro.disconnect(); d.kill(); tiles.forEach((t) => { t.style.width = ''; gsap.set(t, { clearProps: 'all' }); }); inner.style.cssText = ''; document.documentElement.classList.add('no-board'); };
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
  // morphing accordion: each question is its own tile; opening one darkens it, lets the answer tile
  // split away below it with a gap, and closes whichever was open before
  const items = $$<HTMLDetailsElement>('.qa');
  const close = (d: HTMLDetailsElement) => {
    const a = $('.qa-a', d)!;
    d.classList.remove('is-on');
    if (env.reduced) { d.open = false; return; }
    gsap.to(a, { height: 0, marginTop: 0, duration: 0.45, ease: 'architect', overwrite: true, onComplete: () => { d.open = false; gsap.set(a, { clearProps: 'height,marginTop' }); queueRefresh(); } });
  };
  const open = (d: HTMLDetailsElement) => {
    const a = $('.qa-a', d)!;
    d.open = true; d.classList.add('is-on');
    if (env.reduced) return;
    gsap.fromTo(a, { height: 0, marginTop: 0 }, { height: 'auto', marginTop: 6, duration: 0.6, ease: 'architect', overwrite: true, onComplete: () => { gsap.set(a, { clearProps: 'height' }); queueRefresh(); } });
    gsap.fromTo($('p', a), { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, ease: 'settle', delay: 0.12 });
  };
  items.forEach((d) => {
    if (d.open) d.classList.add('is-on');
    $('summary', d)!.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.classList.contains('is-on')) { close(d); return; }
      items.forEach((o) => { if (o !== d && o.classList.contains('is-on')) close(o); });
      open(d);
    });
  });
}

/* ================= FOOTER: curtain and a wordmark that stands up ================= */
export function initFooter() {
  const foot = $('[data-footer]'), mark = $('[data-wordmark]');
  if (!foot || !mark) return;
  const wm = $('.wm', mark) as HTMLElement, brand = mark.parentElement as HTMLElement, grid = $('.foot-grid', foot) as HTMLElement | null;
  // the wordmark fills its own column (top left), not the whole footer
  const fit = () => {
    mark.style.fontSize = '100px';
    const w = wm.getBoundingClientRect().width || 1;
    mark.style.fontSize = `${Math.min(240, (100 * brand.clientWidth * 0.995) / w)}px`;
    foot.classList.toggle('is-curtain', foot.offsetHeight < window.innerHeight * 0.95);
    queueRefresh();
  };
  fit();
  document.fonts?.ready.then(fit);
  document.fonts?.addEventListener?.('loadingdone', fit);
  let rw = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== rw) { rw = window.innerWidth; fit(); } });
  if (env.reduced) return;
  const st = (trigger: Element, start: string) => ({ trigger, start, toggleActions: 'play none none reverse' });
  gsap.from($$('span', wm), { yPercent: 110, rotate: 8, duration: 1.4, stagger: 0.06, ease: 'settle', scrollTrigger: st(mark, 'top 96%') });
  gsap.from([$('.foot-line', foot), $('.foot-coord', foot)], { y: 18, autoAlpha: 0, duration: 1.1, stagger: 0.1, ease: 'settle', delay: 0.35, scrollTrigger: st(mark, 'top 96%') });
  if (grid) {
    gsap.fromTo(grid, { '--rule': 0 }, { '--rule': 1, duration: 1.4, ease: 'architect', scrollTrigger: st(grid, 'top 94%') });
    gsap.from($$(':scope > *', grid), { y: 24, autoAlpha: 0, duration: 1.1, stagger: 0.08, ease: 'settle', delay: 0.2, scrollTrigger: st(grid, 'top 94%') });
  }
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
      // the light page fades out completely under the full-screen picture, so nothing shows in the gaps later
      light.style.opacity = String(1 - a);
      light.style.visibility = a >= 1 ? 'hidden' : '';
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
