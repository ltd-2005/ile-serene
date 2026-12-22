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

/* ================= MASKED HEADLINE: a full-screen photo is masked down into one word of the heading ================= */
export function initMaskHead() {
  const box = $('[data-mask-head]');
  if (!box) return;
  const stage = $('.mh-stage', box)!, fig = $('.mh-ph', box)!, cv = $<HTMLCanvasElement>('.mh-canvas', box)!;
  const copy = $('.mh-copy', box)!, key = $('.mh-key', box)!, title = $('.mh-title', box)!;
  const fades = $$<HTMLElement>('.eyebrow, .mh-title, .mh-text', copy);
  if (env.reduced) { box.classList.add('is-still'); return; }
  box.classList.add('is-live');
  const word = fig.dataset.word || key.textContent || '';
  const ctx = cv.getContext('2d')!;
  const fallback = getComputedStyle(fig).getPropertyValue('--b').trim() || '#333';
  let img: HTMLImageElement | null = null;
  // The geometry (stage size, the word's shape at a base size, where the heading's own word sits) is measured once
  // per resize. Each frame then draws: the photo, cut to the word (destination-in), and while it is still being
  // masked, the photo again behind it at falling opacity (destination-over).
  const g = { W: 1, H: 1, k: 1, F: 100, fam: 'serif', wgt: '400', ls: 0, ww: 1, asc: 1, desc: 0, kx: 0, ky: 0, Sk: 0.2 };
  const measure = () => {
    const r = stage.getBoundingClientRect();
    g.W = r.width; g.H = r.height;
    // a sharp canvas, but never more than ~4.2 million pixels to fill per frame
    g.k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / Math.max(1, g.W * g.H)));
    cv.width = Math.round(g.W * g.k); cv.height = Math.round(g.H * g.k);
    const cs = getComputedStyle(title);
    g.fam = cs.fontFamily; g.wgt = cs.fontWeight;
    const fk = parseFloat(cs.fontSize) || 48;
    const lsEm = (parseFloat(cs.letterSpacing) || 0) / fk; // 'normal' parses as NaN -> 0
    // the base size makes the word 88% of the stage width (and never taller than 70% of it)
    const probe = (F: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = `${g.wgt} ${F}px ${g.fam}`;
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(lsEm * F).toFixed(2)}px`;
      return ctx.measureText(word);
    };
    let m = probe(100);
    g.F = Math.min((100 * g.W * 0.88) / Math.max(1, m.width), (100 * g.H * 0.7) / Math.max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent));
    m = probe(g.F);
    g.ls = lsEm * g.F; g.ww = m.width; g.asc = m.actualBoundingBoxAscent; g.desc = m.actualBoundingBoxDescent;
    // the heading's word: its left edge and baseline in stage pixels (a zero-size mark sitting on the baseline), and
    // the scale that makes the drawn word exactly as wide (the heading uses a smaller optical size than the canvas)
    const kr = key.getBoundingClientRect();
    const mark = document.createElement('i');
    mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    key.append(mark);
    const base = mark.getBoundingClientRect().top;
    mark.remove();
    g.Sk = Math.min(fk / g.F * 1.2, kr.width / Math.max(1, g.ww));
    g.kx = kr.left - r.left;
    g.ky = base - r.top;
  };
  const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const o = { p: 0 };
  const drawPhoto = (z: number) => {
    const { W, H } = g;
    if (!img) { ctx.fillStyle = fallback; ctx.fillRect(0, 0, W, H); return; }
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const c = Math.max(W / iw, H / ih) * z, dw = iw * c, dh = ih * c;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  };
  let lastP = -1, lastOp = '';
  const render = () => {
    const p = o.p;
    if (p === lastP) return;
    lastP = p;
    const { W, H, k, F, ww, asc, desc, Sk, kx, ky } = g;
    // 0-0.42: the photo is masked down into the word, which shrinks from 6x to fill the screen's width
    // 0.42-0.5: holds. 0.5-0.72: shrinks into the heading's word. 0.74-0.86: hands over to the heading.
    const m = smooth(0.04, 0.42, p), q = smooth(0.5, 0.72, p);
    const S0 = 6;
    const s1 = Math.pow(S0, 1 - m);
    const s = s1 * Math.pow(Sk, q);
    // the glyphs' centre: the middle of the screen, then the heading's word
    const c1x = W / 2, c1y = H / 2;
    const c2x = kx + (Sk * ww) / 2, c2y = ky - (Sk * (asc - desc)) / 2;
    const cx = c1x + (c2x - c1x) * q, cy = c1y + (c2y - c1y) * q;
    const x = cx - (s * ww) / 2, y = cy + (s * (asc - desc)) / 2;
    const a = 1 - m; // how much of the photo still shows outside the letters
    const z = 1.1 - 0.1 * m;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    drawPhoto(z);
    if (a < 1) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.setTransform(k * s, 0, 0, k * s, k * x, k * y);
      ctx.font = `${g.wgt} ${F}px ${g.fam}`;
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${g.ls.toFixed(2)}px`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#000';
      ctx.fillText(word, 0, 0);
      if (a > 0.001) {
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.globalAlpha = a;
        drawPhoto(z);
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    // hand-over: the drawn word fades as the heading (where the same word sits) fades in, so no line is ever
    // covered by the picture
    const h = smooth(0.74, 0.86, p);
    const op = (1 - h).toFixed(3);
    if (op !== lastOp) {
      lastOp = op;
      cv.style.opacity = op;
      cv.style.visibility = h >= 1 ? 'hidden' : '';
      fades.forEach((el) => { el.style.opacity = h.toFixed(3); });
      copy.style.visibility = h <= 0 ? 'hidden' : 'visible';
    }
  };
  const refit = () => { measure(); lastP = -1; render(); };
  refit();
  // the photo is the page's own full-size copy, loaded into the hidden frame like any other picture
  const take = () => {
    const im = $<HTMLImageElement>('img', fig);
    if (!im) return false;
    const done = () => { if (im.naturalWidth) { img = im; lastP = -1; render(); } };
    if (im.complete) done(); else im.addEventListener('load', done, { once: true });
    return true;
  };
  if (!take()) { const mo = new MutationObserver(() => { if (take()) mo.disconnect(); }); mo.observe(fig, { childList: true }); }
  ScrollTrigger.create({
    trigger: stage, pin: true, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 1.7)}`, scrub: true,
    onRefresh: refit,
    onUpdate: (s) => { o.p = s.progress; render(); },
  });
  document.fonts?.ready.then(refit);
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

/* ================= STACKING DECK: the habitat walk =================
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

/* ================= SCATTER TYPE: the getting-here facts travel across, letters dropping into line ================= */
export function initScatter() {
  const sec = $('[data-scatter]');
  if (!sec) return;
  const line = $('.sc-line', sec)!;
  // letters inside nowrap words (so a word never breaks), separators kept as they are
  const letters: HTMLElement[] = [];
  const split = (node: Node) => {
    for (const n of Array.from(node.childNodes)) {
      if (n.nodeType === 1) { if ((n as HTMLElement).tagName === 'B') split(n); continue; }
      if (n.nodeType !== 3) continue;
      const frag = document.createDocumentFragment();
      (n.textContent || '').split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(' '); return; }
        const w = document.createElement('span'); w.className = 'sc-w';
        for (const ch of Array.from(t)) { const c = document.createElement('span'); c.className = 'sc-ch'; c.textContent = ch; w.append(c); letters.push(c); }
        frag.append(w);
      });
      n.replaceWith(frag);
    }
  };
  split(line);
  if (env.reduced) { sec.classList.add('is-still'); return; }
  sec.classList.add('is-live');
  // each letter gets its own way in: above or below the line (mostly alternating, a few repeats), how far, and a tilt.
  // A fixed seed, so the scatter is the same on every visit.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const way = letters.map((_, i) => {
    const dir = (i % 2 ? 1 : -1) * (rnd() < 0.22 ? -1 : 1);
    return { dir, amp: 0.45 + rnd() * 1.75, rot: (rnd() * 2 - 1) * 34, lag: rnd() * 0.18 };
  });
  const base = new Float32Array(letters.length);
  const last: string[] = letters.map(() => '');
  const geo = { W: 1, fs: 16, w: 1, x0: 0, x1: 0 };
  const measure = () => {
    line.style.transform = 'none';
    const lr = line.getBoundingClientRect();
    letters.forEach((el, i) => { const r = el.getBoundingClientRect(); base[i] = r.left + r.width / 2 - lr.left; });
    geo.W = sec.clientWidth;
    geo.fs = parseFloat(getComputedStyle(line).fontSize) || 16;
    geo.w = line.scrollWidth;
    // the line starts with its first word just right of the middle and travels until its last word has settled
    geo.x0 = geo.W * 0.5;
    geo.x1 = geo.W * 0.42 - geo.w;
    last.fill('');
  };
  const o = { p: 0 };
  const render = () => {
    const { W, fs, x0, x1 } = geo;
    const x = x0 + (x1 - x0) * o.p;
    line.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    const from = W * 0.56, span = W * 0.44;
    for (let i = 0; i < letters.length; i++) {
      const sx = base[i] + x;
      // 0 once a letter is left of 56% of the width, 1 at the right edge and beyond
      let u = clamp((sx - from) / span + way[i].lag, 0, 1);
      u = u * u * (3 - 2 * u);
      const k = Math.round(u * 60) / 60;
      const t = k === 0 ? '' : `translate(0, ${(way[i].dir * way[i].amp * fs * k).toFixed(1)}px) rotate(${(way[i].rot * k).toFixed(1)}deg)`;
      if (t !== last[i]) { last[i] = t; letters[i].style.transform = t; }
    }
  };
  measure(); render();
  // pinned while the line crosses: a little under one pixel of travel per pixel of scroll, so it can be read
  ScrollTrigger.create({
    trigger: sec, pin: true, start: 'center center', end: () => `+=${Math.round((geo.x0 - geo.x1) * 0.85)}`,
    scrub: true, invalidateOnRefresh: true,
    onRefresh: () => { measure(); render(); },
    onUpdate: (s) => { o.p = s.progress; render(); },
  });
  document.fonts?.ready.then(() => { measure(); render(); queueRefresh(); });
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
/** Stair geometry shared by the stepped transition and the reef it climbs over: column i's top edge on screen at
    progress p (0 = the section's top at the screen's foot, 1 = at the top). The right-hand column leads. */
const stairEase = gsap.parseEase('power1.out');
const stairs = (W: number, H: number) => ({ n: W < 768 ? 4 : 6, step: H * (W < 768 ? 0.16 : 0.13) });
const stairY = (p: number, i: number, n: number, step: number, H: number) => H * (1 - p) + (n - 1 - i) * step * (1 - stairEase(p));

export function initReef() {
  const sec = $('[data-reef]');
  if (!sec) return;
  const shots = $$<HTMLElement>('.reef-shot', sec), caps = $$<HTMLElement>('.reef-caps li', sec);
  const num = $('[data-reef-num]', sec)!;
  let cur = -1, capOn = -2;
  const setFrame = (n: number) => {
    if (n === cur) return;
    cur = n;
    shots.forEach((s, i) => s.classList.toggle('is-on', i === n));
  };
  const setCap = (n: number) => {
    if (n === capOn) return;
    capOn = n;
    caps.forEach((c, i) => c.classList.toggle('is-on', i === n));
  };
  if (env.reduced) { setFrame(2); return; }
  const frame = $('[data-reef-frame]', sec)!, layer = $('.reef-layer', sec)!, shade = $('.reef-shade', sec)!, stat = $('.reef-stat', sec)!;
  // the section after the reef may climb over it in steps (initSteps): the photo then stays pinned one more screen
  const stepsAfter = !!sec.nextElementSibling?.hasAttribute('data-steps');
  const mm = gsap.matchMedia();
  mm.add({ small: '(max-width: 767px) and (prefers-reduced-motion: no-preference)', wide: '(min-width: 768px) and (prefers-reduced-motion: no-preference)' }, (ctx) => {
    if (!ctx.conditions) return;
    const small = !!ctx.conditions.small;
    if (!small && !ctx.conditions.wide) return;
    // the same numbers as the resting state in sections.css, so set-up never moves anything
    const insetY = small ? 17 : 13, insetX = small ? 5 : 11;
    const run = small ? 2 : 2.6; // screens of scroll for the scene itself
    // writes are skipped when a value has not changed (one cache per element and property)
    const was = new Map<string, string>();
    const put = (el: HTMLElement, prop: 'clipPath' | 'transform' | 'opacity', v: string, key: string) => {
      if (was.get(key) === v) return;
      was.set(key, v);
      el.style[prop] = v;
    };
    const grow = gsap.parseEase('power2.inOut'), rise = gsap.parseEase('power3.out');
    const C0 = 8, C1 = 34;
    const o = { p: 0, e: 0 };
    let lastN = '';
    // text boxes in the pinned scene (measured once per refresh): while the next section climbs in, each block of
    // words fades out before the nearest step reaches it, so no line is ever half covered
    const pin = $('.reef-pin', sec)!, capsBox = $('.reef-caps', sec)!;
    const boxes = { stat: { l: 0, r: 0, b: 0 }, caps: { l: 0, r: 0, b: 0 } };
    const measure = () => {
      const pr = pin.getBoundingClientRect(), keep = stat.style.transform;
      stat.style.transform = 'none';
      const box = (el: HTMLElement) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { l: b.left - pr.left, r: b.right - pr.left, b: b.bottom - pr.top }; };
      boxes.stat = box(stat); boxes.caps = box(capsBox);
      stat.style.transform = keep;
    };
    const clearOf = (T: { l: number; r: number; b: number }) => {
      if (o.e <= 0) return 1;
      const W = pin.clientWidth, H = pin.clientHeight, { n, step } = stairs(W, H);
      let top = H;
      for (let i = 0; i < n; i++) {
        const x0 = (W * i) / n, x1 = (W * (i + 1)) / n;
        if (x1 > T.l && x0 < T.r) top = Math.min(top, stairY(o.e, i, n, step, H));
      }
      return clamp((top - T.b - 16) / 64, 0, 1);
    };
    const render = () => {
      const p = o.p;
      // 0 -> 0.38: the inset photo grows to the screen edges while the picture inside settles from 1.22 to 1
      const g = grow(clamp(p / 0.38, 0, 1)), q = 1 - g;
      put(frame, 'clipPath', `inset(${(insetY * q).toFixed(3)}% ${(insetX * q).toFixed(3)}% round ${(8 * q).toFixed(2)}px)`, 'f');
      put(layer, 'transform', `translate3d(0,0,0) scale(${(1.22 - 0.22 * g).toFixed(4)})`, 'l');
      // 0.34 -> 0.46: the veil and the count come up over the full-screen photo (never while it is still inset)
      const s = clamp((p - 0.34) / 0.12, 0, 1);
      put(shade, 'opacity', s.toFixed(3), 's');
      put(stat, 'opacity', (s * clearOf(boxes.stat)).toFixed(3), 'o');
      put(capsBox, 'opacity', clearOf(boxes.caps).toFixed(3), 'c');
      put(stat, 'transform', `translate3d(0,${(28 * (1 - rise(s))).toFixed(1)}px,0)`, 't');
      // 0.44 -> 0.92: the cover counts up 8% -> 34% while the photo and caption step through 2011, 2017 and 2026
      const t = clamp((p - 0.44) / 0.48, 0, 1);
      const c = String(Math.round(C0 + (C1 - C0) * t));
      if (c !== lastN) { lastN = c; num.textContent = c; }
      const n = t < 0.4 ? 0 : t < 0.86 ? 1 : 2;
      setFrame(n);
      setCap(s >= 1 ? n : -1);
    };
    const pad = stepsAfter ? 1 / run : 0;
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec, pin: '.reef-pin', start: 'top top', end: () => `+=${Math.round(window.innerHeight * (run + (stepsAfter ? 1 : 0)))}`, scrub: true, invalidateOnRefresh: true, onRefresh: () => { measure(); render(); } } });
    tl.to(o, { p: 1, duration: 1, ease: 'none', onUpdate: render });
    // the last screen: the photo holds still while the next section's steps climb over it
    if (pad) tl.to(o, { e: 1, duration: pad, ease: 'none', onUpdate: render });
    measure(); render();
    document.fonts?.ready.then(() => { measure(); was.clear(); render(); });
    return () => {
      [frame, layer, shade, stat, capsBox].forEach((el) => { el.style.clipPath = ''; el.style.transform = ''; el.style.opacity = ''; });
      num.textContent = String(C1);
      cur = -1; capOn = -2; setFrame(0); setCap(0);
    };
  });
}

/* ================= STEPPED TRANSITION: the next section climbs over the pinned reef photo like a staircase =================
   The section overlaps the end of the reef by one screen (negative margin), while the reef photo stays pinned. Its top
   edge is cut into columns: the right-hand column leads and each one to its left lags a step lower, and the steps close
   up as the section reaches the top of the screen. Only clip-path changes per frame. */
export function initSteps() {
  const sec = $('[data-steps]');
  if (!sec || env.reduced) return;
  const prev = sec.previousElementSibling as HTMLElement | null;
  if (!prev?.hasAttribute('data-reef')) return;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    sec.classList.add('is-steps');
    const lift = () => { sec.style.marginTop = `${-window.innerHeight}px`; };
    lift();
    ScrollTrigger.addEventListener('refreshInit', lift);
    let last = '';
    const render = (p: number) => {
      if (p >= 1) { if (last !== 'none') { last = 'none'; sec.style.clipPath = ''; } return; }
      const W = sec.clientWidth, H = window.innerHeight, { n, step } = stairs(W, H);
      let d = '';
      for (let i = 0; i < n; i++) {
        // the column's lag below the section's own top edge
        const y = (stairY(p, i, n, step, H) - H * (1 - p)).toFixed(1), x0 = ((W * i) / n).toFixed(1), x1 = ((W * (i + 1)) / n).toFixed(1);
        d += `${x0}px ${y}px, ${x1}px ${y}px, `;
      }
      const clip = `polygon(${d}100% 100%, 0 100%)`;
      if (clip !== last) { last = clip; sec.style.clipPath = clip; }
    };
    render(0);
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'top top', scrub: true, onUpdate: (self) => render(self.progress), onRefresh: (self) => render(self.progress) });
    return () => {
      ScrollTrigger.removeEventListener('refreshInit', lift);
      sec.classList.remove('is-steps');
      sec.style.marginTop = ''; sec.style.clipPath = '';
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
  if (grid) {
    gsap.fromTo(grid, { '--rule': 0 }, { '--rule': 1, duration: 1.4, ease: 'architect', scrollTrigger: st(grid, 'top 94%') });
    gsap.from($$(':scope > *', grid), { y: 24, autoAlpha: 0, duration: 1.1, stagger: 0.08, ease: 'settle', delay: 0.2, scrollTrigger: st(grid, 'top 94%') });
  }
}


/* ================= HANDOFF: expanding card, a small card grows into a full-screen panel, then scrolls away in parallax ================= */
export function initHandoff() {
  const sec = $('[data-handoff]');
  if (!sec || env.reduced) return;
  const stage = $('.ho-stage', sec)!, card = $('.ho-card', sec)!, ph = $('.ho-ph', sec)!, copy = $('.ho-copy', sec)!;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    sec.classList.add('ho-live');
    const ease = gsap.parseEase('power2.inOut');
    const M = 14, P = 0.5; // the margin the card keeps before its last step to full bleed; extra photo height for the parallax
    let W = 0, H = 0, S = { x: 0, y: 0, w: 0, h: 0 }, T = { l: 0, r: 0, t: 0, b: 0 };
    const o = { p: 0, e: 0 };
    // The card always covers the whole stage and never changes size, so it is painted once: a clip-path is the only
    // thing that grows. Its words are laid out at full size from the start and only show once the clip holds every
    // one of them with room to spare (the card never shows a cut word). The photo settles from 1.25 to 1 as it opens.
    let last = '';
    const render = () => {
      const a = ease(clamp(o.p / 0.8, 0, 1));
      const c = clamp((o.p - 0.8) / 0.2, 0, 1);
      const m = M * (1 - c), rad = 8 * (1 - c);
      const x = lerp(S.x, m, a), y = lerp(S.y, m, a), w = lerp(S.w, W - 2 * m, a), h = lerp(S.h, H - 2 * m, a);
      // parallax: once the scene lets go, the photo trails the page (moves down inside the card) and the words lead
      const py = o.e * H * P * 0.5, ty = -o.e * H * 0.12;
      const clip = `inset(${y.toFixed(1)}px ${(W - x - w).toFixed(1)}px ${(H - y - h).toFixed(1)}px ${x.toFixed(1)}px round ${rad.toFixed(1)}px)`;
      const key = `${clip}|${py.toFixed(1)}`;
      if (key === last) return;
      last = key;
      card.style.clipPath = clip;
      ph.style.transform = `translate3d(0, ${py.toFixed(1)}px, 0) scale(${(1.25 - 0.25 * a).toFixed(4)})`;
      const inside = Math.min(T.l - x, x + w - T.r, T.t - y, y + h - T.b);
      // the room it waits for scales with the room the words have at full size (a phone's text runs nearly edge to edge)
      const need = Math.min(24, T.l * 0.25), ramp = clamp(T.l * 0.6, 12, 56);
      const f = clamp((inside - need) / ramp, 0, 1);
      copy.style.opacity = f.toFixed(3);
      copy.style.visibility = f <= 0 ? 'hidden' : '';
      copy.style.transform = `translate3d(0, ${(ty + 18 * (1 - f)).toFixed(1)}px, 0)`;
    };
    const measure = () => {
      W = stage.clientWidth; H = stage.clientHeight;
      const small = W < 768;
      const sw = small ? Math.round(W * 0.34) : clamp(Math.round(W * 0.15), 130, 260), sh = Math.round(sw * 1.3);
      S = { x: (W - sw) / 2, y: H * 0.54 - sh / 2, w: sw, h: sh };
      // the photo's box takes the photo's own shape, just big enough to cover the stage plus the parallax room
      const name = (ph.dataset.img || '').split('/').pop() || '';
      const [iw, ih] = photoSize(name) || [3, 2];
      const k = Math.max(W / iw, (H * (1 + P)) / ih), bw = iw * k, bh = ih * k;
      Object.assign(ph.style, { width: `${bw.toFixed(1)}px`, height: `${bh.toFixed(1)}px`, left: `${((W - bw) / 2).toFixed(1)}px`, top: `${((H - bh) / 2).toFixed(1)}px` });
      const keep = copy.style.transform;
      copy.style.transform = 'none';
      // the words' own box (not the padded block, which spans the whole width on a phone)
      const rg = document.createRange(); rg.selectNodeContents(copy);
      const sr = stage.getBoundingClientRect(), r = rg.getBoundingClientRect();
      T = { l: r.left - sr.left, r: r.right - sr.left, t: r.top - sr.top, b: r.bottom - sr.top };
      copy.style.transform = keep;
      last = '';
      render();
    };
    measure();
    gsap.to(o, {
      p: 1, ease: 'none', onUpdate: render,
      scrollTrigger: { trigger: sec, pin: stage, start: 'top top', end: () => `+=${Math.round(window.innerHeight * 1.4)}`, scrub: true, invalidateOnRefresh: true, onRefresh: measure },
    });
    // once the card fills the screen the pin lets go; as it scrolls away the photo moves slower than the words
    gsap.to(o, { e: 1, ease: 'none', onUpdate: render, scrollTrigger: { trigger: sec, start: 'bottom bottom', end: 'bottom top', scrub: true } });
    document.fonts?.ready.then(measure);
    return () => {
      sec.classList.remove('ho-live');
      [card, copy].forEach((el) => el.removeAttribute('style'));
      Object.assign(ph.style, { transform: '', width: '', height: '', left: '', top: '' });
    };
  });
}

