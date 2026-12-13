import { $, $$, env, gsap, ScrollTrigger, SplitText, Flip, Draggable, clamp, lerp, announce, scrollToTarget, queueRefresh, lenis } from './env';
import { phFrom, hydrate, fileFor, photoSize } from './media';

/* ================= ISLAND MAP ================= */
/* ================= HOVER IMAGE HEADLINE: a trail of pictures pops out of the words ================= */
export function initTrails() {
  if (env.reduced || !env.finePointer) return;
  $$<HTMLElement>('[data-trail]').forEach((head) => {
    // the trail reuses the files the page already shows for these photos (no extra downloads), and only asks for
    // them once the heading is within a screen, so they never compete with the first screen
    let srcs: string[] = [];
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      Promise.all(head.dataset.trail!.split(',').map((x) => fileFor(x.trim()))).then((files) => {
        files.forEach((u) => { const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'low'; im.src = u; });
        srcs = files;
      });
    }, { rootMargin: '100% 0px' });
    io.observe(head);
    let k = 0, lx = -1e3, ly = -1e3;
    const live: HTMLElement[] = [];
    head.addEventListener('pointermove', (e) => {
      if (!srcs.length) return;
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
    let cur = 0, intent = 0;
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
      gsap.to($$('.pt-title, .pt-text, .pt-dl', op), { yPercent: -40 * dir, autoAlpha: 0, duration: 0.3, stagger: 0.03, ease: 'quiet', overwrite: true, onComplete: () => { if (cur !== prev) { op.hidden = true; op.classList.remove('is-on'); } } });
      gsap.fromTo($$('.pt-title, .pt-text, .pt-dl', np), { yPercent: 50 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, stagger: 0.05, ease: 'settle', delay: 0.12, overwrite: true });
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => go(k));
      // pointing swaps the programme, but only when the mouse itself moves onto a row and rests there a moment:
      // rows sliding under a still pointer while the page scrolls must not flick the title in and out
      t.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY) || k === cur) return;
        clearTimeout(intent);
        intent = window.setTimeout(() => { if (t.matches(':hover')) go(k); }, 110);
      });
      t.addEventListener('pointerleave', () => clearTimeout(intent));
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
  const cur = new WeakMap<HTMLElement, number>();
  // Each line parts around an oval drawn around the picture (an ellipse that contains its corners, plus a margin),
  // so the gap is widest level with the picture's middle and narrows above and below it. The words ease out toward
  // that target, but never less than the rectangle rule, so no letter ever sits on the picture.
  let raf = 0, last = 0, live = false;
  // the words' resting boxes are measured once per split or resize (relative to the section, with their own shift
  // taken out), so each frame reads only two rectangles and then writes every transform in one pass: no layout thrash
  type Geo = { top: number; bottom: number; h: number; lL: number; lR: number; rL: number; rR: number };
  let geo: Geo[] = [];
  const measure = () => {
    const bb = box.getBoundingClientRect();
    geo = halves.map(({ l, r, line }) => {
      const lb = line.getBoundingClientRect(), a = l.getBoundingClientRect(), c = r.getBoundingClientRect();
      const ml = moved.get(l) || 0, mr = moved.get(r) || 0;
      return { top: lb.top - bb.top, bottom: lb.bottom - bb.top, h: lb.height, lL: a.left + ml - bb.left, lR: a.right + ml - bb.left, rL: c.left - mr - bb.left, rR: c.right - mr - bb.left };
    });
  };
  const step = (dt: number) => {
    const ib = img.getBoundingClientRect(), bb = box.getBoundingClientRect();
    const pad = Math.max(18, ib.width * 0.12);
    const cx = (ib.left + ib.right) / 2, cy = (ib.top + ib.bottom) / 2;
    const A = (ib.width / 2) * Math.SQRT2 + pad, k = 1 - Math.exp(-dt * 9);
    let moving = false;
    const out: [HTMLElement, number][] = [];
    halves.forEach(({ l, r }, i) => {
      const g = geo[i];
      if (!g) return;
      const top = bb.top + g.top, bottom = bb.top + g.bottom;
      const B = (ib.height / 2) * Math.SQRT2 + g.h * 0.35;
      const dy = Math.max(0, top - cy, cy - bottom);
      const half = dy < B ? A * Math.sqrt(1 - (dy / B) ** 2) : 0;
      const hit = bottom > ib.top - 6 && top < ib.bottom + 6;
      const lRight = bb.left + g.lR, rLeft = bb.left + g.rL;
      // never push a half past the edge of the section; on narrow phones this eats into the margin, not the picture
      const roomL = Math.max(0, g.lL - 4), roomR = Math.max(0, bb.width - 4 - g.rR);
      const tl = half ? Math.min(Math.max(0, lRight - (cx - half)), roomL) : 0;
      const tr = half ? Math.min(Math.max(0, cx + half - rLeft), roomR) : 0;
      const ml = hit ? Math.min(Math.max(0, lRight - (ib.left - pad)), roomL) : 0;
      const mr = hit ? Math.min(Math.max(0, ib.right + pad - rLeft), roomR) : 0;
      ([[l, tl, ml, -1], [r, tr, mr, 1]] as [HTMLElement, number, number, number][]).forEach(([e, t, m, sign]) => {
        let c = cur.get(e) ?? t;
        c += (t - c) * (dt ? k : 1);
        if (Math.abs(t - c) < 0.2) c = t; else moving = true;
        cur.set(e, c);
        const v = Math.max(c, m);
        if (v !== moved.get(e)) { moved.set(e, v); out.push([e, sign * v]); }
      });
    });
    out.forEach(([e, x]) => (e.style.transform = `translateX(${x.toFixed(1)}px)`)); // 2D: a layer only while live (will-change)
    return moving;
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const moving = step(dt);
    raf = live || moving ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const render = () => { measure(); step(0); };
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
  ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onToggle: (self) => { live = self.isActive; box.classList.toggle('is-live', live); wake(); }, onUpdate: wake, onRefresh: render });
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

/* ================= STACKING DECKS: the habitat walk and the field team's day =================
   Pinned. Each card rises from below over the one before, which sinks back (scale 0.9, tips away, dims) and
   hands over its label. The deck rests on whole cards. Reduced motion: a plain column of cards. */
export function initDecks() {
  $$('[data-deck]').forEach((deck) => {
    const cards = $$<HTMLElement>('.dc', deck), n = cards.length;
    const frame = $('.deck-cards', deck)!, num = $('[data-deck-i]', deck)!;
    const dashes = $$<HTMLButtonElement>('.deck-dash button', deck);
    const phs = cards.map((c) => $('.dc-ph', c)!), bodies = cards.map((c) => $('.dc-body', c)!), nos = cards.map((c) => $('.dc-n', c)!);
    // the dimming veil is its own layer so the deck only ever changes transform and opacity while it plays
    const dims = cards.map((c) => { const d = document.createElement('span'); d.className = 'dc-dim'; d.setAttribute('aria-hidden', 'true'); c.querySelector('.dc-body')!.before(d); return d; });
    let shown = -1, st: ScrollTrigger | null = null;
    const mark = (k: number) => {
      if (k === shown) return;
      shown = k;
      num.textContent = String(k + 1).padStart(2, '0');
      dashes.forEach((d, i) => d.setAttribute('aria-current', i === k ? 'step' : 'false'));
    };
    mark(0);
    const at = (i: number) => (st ? st.start + (i / (n - 1)) * (st.end - st.start) : 0);
    dashes.forEach((d, i) => d.addEventListener('click', () => {
      if (st) lenis ? lenis.scrollTo(at(i) + 1, { duration: 0.6 + 0.25 * Math.abs(i - shown), easing: (t) => 1 - Math.pow(1 - t, 3) }) : window.scrollTo({ top: at(i) + 1 });
      else scrollToTarget(cards[i], -window.innerHeight * 0.15);
    }));
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      deck.classList.add('is-live');
      const o = { p: 0 };
      let H = frame.offsetHeight;
      const was: boolean[] = [];
      const render = () => {
        const p = o.p;
        cards.forEach((c, i) => {
          const t = p - i;
          const off = t <= -1 || t >= 1;
          // a card that was already off and still is needs no writes this frame
          if (off && was[i] === true) return;
          was[i] = off;
          c.style.opacity = off ? '0' : '1';
          c.style.pointerEvents = off ? 'none' : '';
          if (off) return;
          let y = 0, s = 1, rx = 0, dim = 0, label = 1, zoom = 1;
          if (t < 0) {
            const u = -t; // 1 = waiting below the frame, 0 = in place
            y = u * (H + 48);
            zoom = 1 + 0.14 * u;
            label = clamp(1 - u * 3, 0, 1);
          } else {
            s = 1 - 0.1 * t; rx = 9 * t; y = -0.015 * H * t; dim = 0.55 * t;
            label = clamp(1 - t * 3, 0, 1);
          }
          c.style.zIndex = String(i + 1);
          c.style.transform = `translate3d(0,${y.toFixed(1)}px,0) perspective(1600px) rotateX(${rx.toFixed(2)}deg) scale(${s.toFixed(4)})`;
          dims[i].style.opacity = dim.toFixed(3);
          phs[i].style.transform = `scale(${zoom.toFixed(4)})`;
          bodies[i].style.opacity = nos[i].style.opacity = label.toFixed(3);
          bodies[i].style.transform = `translate3d(0,${((1 - label) * 14).toFixed(1)}px,0)`;
        });
      };
      const tw = gsap.to(o, {
        p: n - 1, ease: 'none', onUpdate: () => { render(); mark(Math.round(o.p)); },
        scrollTrigger: {
          trigger: deck, pin: true, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 0.9 * (n - 1))}`, scrub: true, invalidateOnRefresh: true,
          onRefresh: () => { H = frame.offsetHeight; was.length = 0; render(); },
        },
      });
      st = tw.scrollTrigger!;
      // rest on a whole card once scrolling stops inside the deck
      const settle = () => {
        if (!st || !st.isActive || deck.matches(':hover:active')) return;
        const k = Math.round(o.p), y = at(k);
        if (Math.abs(window.scrollY - y) > 2) lenis ? lenis.scrollTo(y, { duration: 0.55, easing: (t) => 1 - Math.pow(1 - t, 3) }) : window.scrollTo({ top: y });
      };
      ScrollTrigger.addEventListener('scrollEnd', settle);
      render();
      return () => {
        ScrollTrigger.removeEventListener('scrollEnd', settle);
        deck.classList.remove('is-live'); st = null;
        [...cards, ...phs, ...bodies, ...nos, ...dims].forEach((el) => el.removeAttribute('style'));
      };
    });
  });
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
      trigger: sec, start: 'top 85%', end: 'bottom 10%', scrub: true,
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
      let veil = $('.vc-dim', card);
      if (!veil) { veil = document.createElement('span'); veil.className = 'vc-dim'; veil.setAttribute('aria-hidden', 'true'); card.append(veil); }
      // the card underneath lets its words go before the next card's edge reaches them, so no line of text is
      // ever half under the card on top (the photo can be covered; words can't)
      const info = $('.villa-info', card)!;
      gsap.timeline({ scrollTrigger: { trigger: villas[i + 1], start: 'top bottom', end: 'top top', scrub: true } })
        .to(card, { scale: 0.88, ease: 'none' }, 0).to(veil, { opacity: 0.62, ease: 'none' }, 0)
        .fromTo(info, { opacity: 1 }, { opacity: 0, duration: 0.11, ease: 'none', immediateRender: false }, 0);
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
  const chips = $$<HTMLButtonElement>('[data-chips] .chip');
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
    // the old text fades out and the new one fades in whole: nothing slides behind a mask, so a line is never cut
    const parts = [f('title'), f('what'), $('.dp-meta', dp)];
    gsap.timeline()
      .to(parts, { autoAlpha: 0, y: -8, duration: 0.18, ease: 'quiet' })
      .call(set)
      .fromTo(parts, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05, ease: 'settle' });
  };
  fill(0, false);

  /* ---- the section never changes height: the panel keeps room for its longest entry, so a longer title or
     description can't push the green band's bottom edge (and everything below it) up and down while you browse ---- */
  const side = dp.parentElement!;
  let sideW = -1;
  const reserve = () => {
    if (!wide()) { dp.style.removeProperty('min-height'); sideW = -1; return; }
    const w = side.clientWidth;
    if (w === sideW) return;
    sideW = w;
    const keep = [f('cat'), f('title'), f('what'), f('when'), f('len'), f('price')].map((el) => el.textContent);
    dp.style.minHeight = '0px';
    let tall = 0;
    data.forEach((d) => {
      f('cat').textContent = d.cat; f('title').textContent = d.title; f('what').textContent = d.what;
      f('when').textContent = d.when; f('len').textContent = d.len; f('price').textContent = d.price;
      tall = Math.max(tall, dp.getBoundingClientRect().height);
    });
    ['cat', 'title', 'what', 'when', 'len', 'price'].forEach((k, i) => (f(k).textContent = keep[i]));
    dp.style.minHeight = `${Math.ceil(tall)}px`;
  };
  reserve();
  new ResizeObserver(reserve).observe(side);
  document.fonts?.ready.then(() => { sideW = -1; reserve(); });
  document.fonts?.addEventListener?.('loadingdone', () => { sideW = -1; reserve(); });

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

  /* ---- filters: chips stay where they are; a picked chip fills in light, the count rolls, the cards close up ---- */
  const restack = () => sync();
  const box = $('[data-chips]')!;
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
    clear.hidden = picked.size === 0;
    announce(n + ' activities shown');
    if (state) Flip.from(state, { duration: 0.7, ease: 'settle', absolute: true, stagger: 0.025, onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'settle' }), onLeave: (els) => gsap.to(els, { autoAlpha: 0, duration: 0.3 }) });
    queueRefresh(600);
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    const k = c.dataset.filter!;
    const on = !picked.has(k);
    if (on) picked.add(k); else picked.delete(k);
    c.setAttribute('aria-pressed', String(on));
    apply();
  }));
  clear.addEventListener('click', () => {
    picked.clear();
    chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
    apply();
    chips[0]?.focus();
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
  gsap.from([$('.gc-count', box)!, ...chips, dp], { y: 28, autoAlpha: 0, duration: 1, stagger: 0.05, ease: 'settle', scrollTrigger: { trigger: dp.parentElement!, start: 'top 70%', once: true } });
  if (!wide()) gsap.from(rows, { y: 36, autoAlpha: 0, duration: 1, stagger: 0.05, ease: 'settle', scrollTrigger: { trigger: list, start: 'top 85%', once: true } });
}

/* ================= REEF: the frame between two words grows to full screen =================
   Everything the scene needs is ready before it scrolls into view: the photos are decoded by the media queue,
   the layers are promoted in CSS (and the pin guard lets them paint a screen early), and the first frame of the
   timeline is written at set-up, so the first scroll inside the pin moves on from exactly what is on screen.
   Each frame then writes only transform, opacity and the frame's clip, and only the values that changed. */
export function initReef() {
  const sec = $('[data-reef]');
  if (!sec) return;
  const shots = $$<HTMLElement>('.reef-shot', sec), caps = $$<HTMLElement>('.reef-caps li', sec);
  let cur = -1;
  const setFrame = (n: number) => {
    if (n === cur) return;
    cur = n;
    shots.forEach((s, i) => s.classList.toggle('is-on', i === n));
    caps.forEach((c, i) => c.classList.toggle('is-on', i === n && n > 0));
  };
  if (env.reduced) { setFrame(2); caps.forEach((c) => c.classList.add('is-on')); return; }
  const frame = $('[data-reef-frame]', sec)!, layer = $('.reef-layer', sec)!;
  const wl = $('.rw-l', sec)!, wr = $('.rw-r', sec)!, shade = $('.reef-shade', sec)!;
  const mm = gsap.matchMedia();
  mm.add({ small: '(max-width: 767px) and (prefers-reduced-motion: no-preference)', wide: '(min-width: 768px) and (prefers-reduced-motion: no-preference)' }, (ctx) => {
    if (!ctx.conditions) return;
    const small = !!ctx.conditions.small;
    if (!small && !ctx.conditions.wide) return;
    // the same numbers as the resting state in sections.css, so set-up never moves anything
    const insetY = small ? 30 : 32, insetX = small ? 18 : 34;
    // writes are skipped when a value has not changed (one cache per property)
    const was = { clipPath: new Map<HTMLElement, string>(), transform: new Map<HTMLElement, string>(), opacity: new Map<HTMLElement, string>() };
    const put = (el: HTMLElement, prop: keyof typeof was, v: string) => {
      if (was[prop].get(el) === v) return;
      was[prop].set(el, v);
      el.style[prop] = v;
    };
    const op = (el: HTMLElement, v: string) => put(el, 'opacity', v);
    // The words' resting boxes (relative to the scene) are measured once per refresh, never per frame. Each word
    // then moves by its own slide or by what keeps it a fixed gap ahead of the growing frame, whichever is more,
    // so the photo never reaches a letter at any width.
    const pin = $('.reef-pin', sec)!;
    const geo = { W: 1, H: 1, lEdge: 0, rEdge: 0, lSize: 0, rSize: 0, gap: 0 };
    const measure = () => {
      wl.style.transform = wr.style.transform = 'none';
      const pb = pin.getBoundingClientRect();
      const box = (el: HTMLElement) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
      const a = box(wl), c = box(wr);
      geo.W = pb.width; geo.H = pb.height;
      if (small) {
        geo.lEdge = a.bottom - pb.top; geo.rEdge = c.top - pb.top; geo.lSize = a.height; geo.rSize = c.height;
        geo.gap = Math.max(12, Math.min(geo.H * insetY / 100 - geo.lEdge, geo.rEdge - geo.H * (1 - insetY / 100)));
      } else {
        geo.lEdge = a.right - pb.left; geo.rEdge = c.left - pb.left; geo.lSize = a.width; geo.rSize = c.width;
        geo.gap = Math.max(12, Math.min(geo.W * insetX / 100 - geo.lEdge, geo.rEdge - geo.W * (1 - insetX / 100)));
      }
      was.transform.delete(wl); was.transform.delete(wr);
    };
    const o = { p: 0 };
    // room left between a word's outer edge and the screen edge -> opacity: fully faded while a little room remains
    const edgeFade = (room: number, size: number) => { const m = Math.max(24, size * 0.35); return clamp((room - 8) / m, 0, 1); };
    const render = () => {
      const p = o.p;
      const g = Math.pow(Math.min(1, p / 0.62), 1.7), q = 1 - g;
      put(frame, 'clipPath', `inset(${(insetY * q).toFixed(3)}% ${(insetX * q).toFixed(3)}% round 4px)`);
      put(layer, 'transform', `translate3d(0,0,0) scale(${(1.3 - 0.3 * g).toFixed(4)})`);
      const { W, H, lEdge, rEdge, lSize, rSize, gap } = geo;
      if (small) {
        const top = H * insetY * q / 100, bottom = H - top;
        const up = Math.max(g * 1.6 * lSize, lEdge - (top - gap)), down = Math.max(g * 1.6 * rSize, bottom + gap - rEdge);
        put(wl, 'transform', `translate3d(0,${(-up).toFixed(1)}px,0)`);
        put(wr, 'transform', `translate3d(0,${down.toFixed(1)}px,0)`);
        // a word is gone before any of it reaches the screen edge, so it is never shown cut in half
        op(wl, Math.min(q, edgeFade(lEdge - lSize - up - 72, lSize)).toFixed(3));
        op(wr, Math.min(q, edgeFade(H - (rEdge + rSize + down), rSize)).toFixed(3));
      } else {
        const left = W * insetX * q / 100, right = W - left;
        const l = Math.max(g * 1.2 * lSize, lEdge - (left - gap)), r = Math.max(g * 1.2 * rSize, right + gap - rEdge);
        put(wl, 'transform', `translate3d(${(-l).toFixed(1)}px,0,0)`);
        put(wr, 'transform', `translate3d(${r.toFixed(1)}px,0,0)`);
        op(wl, Math.min(1 - g * 0.9, edgeFade(lEdge - lSize - l, lSize)).toFixed(3));
        op(wr, Math.min(1 - g * 0.9, edgeFade(W - (rEdge + rSize + r), rSize)).toFixed(3));
      }
      op(shade, clamp((p - 0.55) / 0.15, 0, 1).toFixed(3));
      setFrame(p < 0.6 ? 0 : p < 0.8 ? 1 : 2);
    };
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, pin: '.reef-pin', start: 'top top', end: small ? '+=170%' : '+=260%', scrub: true, onRefresh: () => { measure(); render(); } } });
    tl.to(o, { p: 1, duration: 1, ease: 'none', onUpdate: render });
    measure(); render();
    // late fonts change the words' widths: measure again once they are in
    document.fonts?.ready.then(() => { measure(); render(); });
    return () => {
      [frame, layer, wl, wr, shade].forEach((el) => { el.style.clipPath = ''; el.style.transform = ''; el.style.opacity = ''; });
      cur = -1; setFrame(0);
    };
  });
}

/* ================= GALLERY: the year drifting past, left to right ================= */
export function initReel() {
  const reel = $('[data-reel]');
  if (!reel) return;
  const track = $('[data-reel-track]', reel)!, set = $('.reel-set', track)!;
  const play = $<HTMLButtonElement>('[data-reel-play]');
  if (env.reduced) return;
  // a copy of the set on either side of the real one, so the strip never shows an end. The copies are for the eye
  // only: hidden from assistive tech and the tab order, and a click on one opens the same picture as the original.
  const originals = $$<HTMLButtonElement>('.reel-btn', set);
  const copy = () => {
    const c = set.cloneNode(true) as HTMLElement;
    c.removeAttribute('aria-label'); c.setAttribute('aria-hidden', 'true');
    $$<HTMLElement>('.ph', c).forEach((f) => { delete f.dataset.loaded; f.classList.remove('has-img'); $$('img', f).forEach((im) => f.removeChild(im)); });
    $$<HTMLButtonElement>('.reel-btn', c).forEach((b, i) => { b.removeAttribute('data-lightbox'); b.tabIndex = -1; b.addEventListener('click', () => originals[i].click()); });
    hydrate(c);
    return c;
  };
  // x runs from -2W to -W (W = one set plus its gap), so the middle set is the one in view
  let W = 0, x = 0, v = 0, on = false, held = false, paused = false, focusX: number | null = null, built = false;
  // the copies (and their pictures) are only made once the strip is a couple of screens away, so they never
  // compete with the hero for the network at load
  const build = () => {
    if (built) return;
    built = true;
    track.prepend(copy()); track.append(copy());
    W = 0; measure(); write();
  };
  const measure = () => {
    const g = parseFloat(getComputedStyle(track).columnGap) || 0, nW = set.offsetWidth + g;
    x = W ? -2 * nW + ((x + 2 * W) / W) * nW : -1.5 * nW; W = nW;
  };
  const speed = () => (window.innerWidth < 600 ? 22 : 30); // px per second: slow enough to read the captions
  const write = () => { track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`; };
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { build(); near.disconnect(); } }, { rootMargin: '200% 0px' });
  near.observe(reel);
  const tick = (_t: number, dms: number) => {
    const dt = Math.min(0.05, dms / 1000);
    if (focusX !== null) { x += (focusX - x) * (1 - Math.exp(-dt * 6)); v = 0; write(); return; }
    // speed eases in and out, so holding and letting go glide rather than stop dead
    const want = held || paused || document.hidden ? 0 : speed();
    v += (want - v) * (1 - Math.exp(-dt * 3.2));
    if (want === 0 && v < 0.05) { v = 0; return; }
    x += v * dt;
    if (x >= -W) x -= W;
    write();
  };
  const sync = () => { if (on) { build(); gsap.ticker.add(tick); } else gsap.ticker.remove(tick); track.style.willChange = on ? 'transform' : ''; };
  new IntersectionObserver(([e]) => { if (e.isIntersecting !== on) { on = e.isIntersecting; sync(); } }, { rootMargin: '10% 0px' }).observe(reel);
  new ResizeObserver(() => { if (built) { measure(); write(); } }).observe(set);
  // hold under a mouse; on touch the strip keeps drifting and a tap opens the picture
  reel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  reel.addEventListener('pointerleave', () => (held = false));
  // keyboard: bring the focused picture fully into view and wait there
  reel.addEventListener('focusin', (e) => {
    const it = (e.target as HTMLElement).closest<HTMLElement>('.reel-item');
    if (!it || !set.contains(it)) return;
    build();
    const vw = reel.clientWidth, left = W + it.offsetLeft, w = it.offsetWidth, m = vw * 0.08;
    // the smallest move that shows the whole picture with a margin
    focusX = clamp(x, m - left, vw - m - left - w);
  });
  reel.addEventListener('focusout', (e) => {
    if (reel.contains(e.relatedTarget as Node)) return;
    focusX = null;
    while (x >= -W) x -= W;
    while (x < -2 * W) x += W;
  });
  if (play) {
    play.hidden = false;
    play.addEventListener('click', () => {
      paused = !paused;
      play.setAttribute('aria-pressed', String(paused));
      play.setAttribute('aria-label', paused ? 'Play the pictures' : 'Pause the pictures');
    });
  }
}

/* ================= VOICES: 3D card loop ================= */
export function initLoop() {
  const loop = $('[data-loop]');
  if (!loop || env.reduced) return;
  const stage = $('[data-loop-stage]', loop)!;
  const cards = $$<HTMLElement>('.q', stage);
  const counter = $('[data-loop-i]', loop)!;
  const n = cards.length;
  let target = 0, pos = 0, raf = 0, last = 0, dragging = false;
  const wrap = (v: number) => ((v % n) + n) % n;
  const render = () => {
    const w = cards[0].offsetWidth;
    cards.forEach((c, i) => {
      let a = i - pos; a = ((a + n / 2) % n + n) % n - n / 2;
      const abs = Math.abs(a);
      const s = abs < 1 ? 1 - abs * 0.26 : Math.max(0.5, 0.74 - (abs - 1) * 0.12);
      c.style.transform = `translateX(${a * w * 0.62}px) translateZ(${-abs * 70}px) rotateY(${clamp(-a * 14, -28, 28)}deg) scale(${s})`;
      c.style.zIndex = String(100 - Math.round(abs * 10));
      // cards stay solid paper (never see-through), and only the front card shows its words: a quote that would sit
      // half under its neighbour fades out before the neighbour reaches it, so no line is ever partly covered
      c.style.opacity = String(clamp((2.6 - abs) / 0.9, 0, 1));
      c.style.setProperty('--qt', clamp(1 - abs * 1.8, 0, 1).toFixed(3));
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
  // one quote every 2.5 s while the carousel is on screen; it holds while pointed at, focused, dragged or paused
  const play = $<HTMLButtonElement>('[data-loop-play]', loop);
  let auto = 0, paused = false, held = false, seen = false;
  const schedule = () => {
    clearTimeout(auto);
    auto = window.setTimeout(() => { if (!paused && !held && seen && !dragging && !document.hidden) go(1); else schedule(); }, 2500);
  };
  const go = (d: number) => {
    target += d;
    counter.textContent = String(wrap(Math.round(target)) + 1);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    schedule();
  };
  render();
  $('[data-loop-prev]', loop)?.addEventListener('click', () => go(-1));
  $('[data-loop-next]', loop)?.addEventListener('click', () => go(1));
  loop.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  cards.forEach((c, i) => c.addEventListener('click', () => { let a = i - wrap(Math.round(target)); a = ((a + n / 2) % n + n) % n - n / 2; if (a) go(Math.round(a)); }));
  // drag and fling
  let sx = 0, st = 0;
  stage.addEventListener('pointerdown', (e) => { dragging = true; sx = e.clientX; st = target; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    target = st - (e.clientX - sx) / (cards[0].offsetWidth * 0.62);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  const end = () => { if (!dragging) return; dragging = false; target = Math.round(target); go(0); };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  new ResizeObserver(render).observe(stage);
  const hold = (v: boolean) => () => { held = v; if (!v) schedule(); };
  loop.addEventListener('pointerenter', hold(true)); loop.addEventListener('pointerleave', hold(false));
  loop.addEventListener('focusin', hold(true)); loop.addEventListener('focusout', (e) => { if (!loop.contains(e.relatedTarget as Node)) hold(false)(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) schedule(); }, { threshold: 0.4 }).observe(stage);
  if (play) {
    play.hidden = false;
    play.addEventListener('click', () => {
      paused = !paused;
      play.setAttribute('aria-pressed', String(paused));
      play.setAttribute('aria-label', paused ? 'Play the quotes' : 'Pause the quotes');
      if (!paused) schedule();
    });
  }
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
  // the wordmark's letters are moved by the scroll itself (kineticWordmark in depth.ts)
  gsap.from([$('.foot-line', foot), $('.foot-coord', foot)], { y: 18, autoAlpha: 0, duration: 1.1, stagger: 0.1, ease: 'settle', delay: 0.35, scrollTrigger: st(mark, 'top 96%') });
  initWindow();
  if (grid) {
    gsap.fromTo(grid, { '--rule': 0 }, { '--rule': 1, duration: 1.4, ease: 'architect', scrollTrigger: st(grid, 'top 94%') });
    gsap.from($$(':scope > *', grid), { y: 24, autoAlpha: 0, duration: 1.1, stagger: 0.08, ease: 'settle', delay: 0.2, scrollTrigger: st(grid, 'top 94%') });
  }
}


/* ================= HANDOFF: the picture grows to full screen, then the page scrolls on ================= */
export function initHandoff() {
  const sec = $('[data-handoff]');
  if (!sec || env.reduced) return;
  const stage = $('.ho-stage', sec)!, slot = $('.ho-slot', sec)!, img = $('.ho-img', sec)!, ph = $('.ho-ph', sec)!, light = $('.ho-light', sec)!;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    sec.classList.add('ho-live');
    const ease = gsap.parseEase('power2.inOut');
    const M = 8;
    let W = 0, H = 0, S = { x: 0, y: 0, w: 0, h: 0 };
    const o = { p: 0 };
    // The picture layer always covers the whole stage and never changes size, so it is painted once. The growing
    // frame is a clip-path on it, and the photo inside is moved and scaled so it covers the frame exactly as it
    // would at that size (object-fit: cover), zoomed 1.16 -> 1 from the frame's bottom edge. Only clip and
    // transform change per frame: no layout, no repaint of the photo.
    img.classList.add('is-clip');
    const name = (ph.dataset.img || '').split('/').pop() || '';
    const [iw, ih] = photoSize(name) || [3, 2];
    const cover = (bw: number, bh: number) => Math.max(bw / iw, (bh * 1.12) / ih); // the img is 112% tall for the drift
    let last = '';
    const render = () => {
      const a = ease(clamp(o.p / 0.82, 0, 1));
      const c = clamp((o.p - 0.82) / 0.18, 0, 1);
      const m = M * (1 - c), rad = 6 * (1 - c);
      const x = lerp(S.x, m, a), y = lerp(S.y, m, a), w = lerp(S.w, W - 2 * m, a), h = lerp(S.h, H - 2 * m, a);
      const z = 1.16 - 0.16 * a, k = (cover(w, h) / cover(W, H)) * z;
      const clip = `inset(${y.toFixed(1)}px ${(W - x - w).toFixed(1)}px ${(H - y - h).toFixed(1)}px ${x.toFixed(1)}px round ${rad.toFixed(1)}px)`;
      if (clip === last) return;
      last = clip;
      img.style.clipPath = clip;
      ph.style.transform = `translate3d(${(x + w / 2 - W / 2).toFixed(1)}px, ${(y + h - (z * h) / 2 - H / 2).toFixed(1)}px, 0) scale(${k.toFixed(4)})`;
      // the words fade out before the growing picture reaches any of them, so the photo never covers part of a line
      let f = 1 - a;
      for (const T of texts) {
        const gap = Math.max(T.l - (x + w), x - T.r, T.t - (y + h), y - T.b);
        f = Math.min(f, clamp(gap / T.m, 0, 1));
      }
      light.style.opacity = f.toFixed(3);
      light.style.visibility = f <= 0 ? 'hidden' : '';
    };
    let texts: { l: number; r: number; t: number; b: number; m: number }[] = [];
    const measureTexts = () => {
      const st = stage.getBoundingClientRect();
      texts = $$<HTMLElement>('.ho-title, .ho-note', sec).map((el) => {
        const rg = document.createRange(); rg.selectNodeContents(el);
        const b = rg.getBoundingClientRect(), dy = Number(gsap.getProperty(el, 'y')) || 0;
        const T = { l: b.left - st.left, r: b.right - st.left, t: b.top - st.top - dy, b: b.bottom - st.top - dy, m: 40 };
        // the fade starts at the room the text has while the picture is still small, at most 40px
        const gap0 = Math.max(T.l - (S.x + S.w), S.x - T.r, T.t - (S.y + S.h), S.y - T.b);
        T.m = Math.max(1, Math.min(40, gap0));
        return T;
      });
    };
    const measure = () => {
      const r = stage.getBoundingClientRect(), s = slot.getBoundingClientRect();
      W = r.width; H = r.height;
      S = { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height };
      // the photo's box takes the photo's own shape, just big enough to cover the stage, so nothing inside it is
      // cropped: the clip alone decides what shows, and any frame can be covered by moving and scaling the box
      const c = cover(W, H), bw = iw * c, bh = (ih * c) / 1.12;
      Object.assign(ph.style, { width: `${bw.toFixed(1)}px`, height: `${bh.toFixed(1)}px`, left: `${((W - bw) / 2).toFixed(1)}px`, top: `${((H - bh) / 2).toFixed(1)}px` });
      measureTexts();
      last = '';
      render();
    };
    measure();
    // once the picture fills the screen the pin lets go and it scrolls away like any other section
    gsap.to(o, {
      p: 1, ease: 'none', onUpdate: render,
      scrollTrigger: { trigger: sec, pin: stage, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 1.3)}`, scrub: true, invalidateOnRefresh: true, onRefresh: measure },
    });
    return () => {
      sec.classList.remove('ho-live');
      img.classList.remove('is-clip');
      [img, light].forEach((el) => el.removeAttribute('style'));
      Object.assign(ph.style, { transform: '', width: '', height: '', left: '', top: '' });
    };
  });
}

/* ================= SUPPORT: metal plaques tip toward the pointer, with a glare and a sliding sheen =================
   The article is the reveal wrapper; only the plate inside it moves. One small spring per plate runs only while
   the pointer is on it or it is settling back, writes transforms only, and drops its layers (.is-live) at rest.
   Every plate also gets one slow sheen sweep as it comes into view (touch included). Reduced motion: none of it. */
export function initTiers() {
  const plates = $$<HTMLElement>('.tier-plate');
  if (!plates.length || env.reduced) return;
  const sweeps = new Map<HTMLElement, gsap.core.Tween>();
  plates.forEach((plate) => {
    const sheen = $<HTMLElement>('.tier-sheen', plate)!;
    sweeps.set(plate, gsap.fromTo(sheen, { xPercent: -34 }, { xPercent: -10, duration: 2.2, ease: 'power2.out', paused: true,
      onComplete: () => { sheen.style.transform = ''; } }));
    ScrollTrigger.create({ trigger: plate, start: 'top 82%', once: true, onEnter: () => sweeps.get(plate)?.play() });
  });

  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  plates.forEach((plate) => {
    const card = plate.parentElement!;
    const glare = $<HTMLElement>('.tier-glare', plate)!;
    const sheen = $<HTMLElement>('.tier-sheen', plate)!;
    card.classList.add('is-tilt');
    let tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0;
    const f = (n: number) => n.toFixed(2);
    const tick = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      plate.style.transform = `perspective(1100px) rotateX(${f(-y * 5)}deg) rotateY(${f(x * 7)}deg)`;
      glare.style.transform = `translate(${f(x * 26)}%, ${f(y * 26)}%)`;
      sheen.style.transform = `translateX(${f(-10 - x * 12)}%)`;
      if (!on && Math.abs(x) < 0.003 && Math.abs(y) < 0.003) {
        raf = 0;
        plate.classList.remove('is-live');
        plate.style.transform = glare.style.transform = sheen.style.transform = '';
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const aim = (e: PointerEvent) => {
      // the wrapper is never tilted, so its box is the true footprint of the plate
      const r = card.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      on = true;
      sweeps.get(plate)?.progress(1);
      plate.classList.add('is-live');
      aim(e);
    });
    card.addEventListener('pointermove', (e) => { if (on) aim(e); });
    card.addEventListener('pointerleave', () => { on = false; tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  });
}

/* ================= FOOTER WINDOW: a wide view of the island that pans as the page moves ================= */
export function initWindow() {
  const win = $('[data-window]');
  if (!win || env.reduced) return;
  gsap.fromTo($('.fw-ph', win), { xPercent: 0 }, { xPercent: -16, ease: 'none', scrollTrigger: { trigger: win, start: 'top bottom', end: 'bottom top', scrub: true } });
}
