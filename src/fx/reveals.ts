import { $, $$, env, gsap, ScrollTrigger } from './env';

/**
 * Section heads come in as one piece: the whole head, the <em> part included, fades and rises together, so a
 * two-colour head ("Fill the days, <em>or don't</em>") shows both colours at the same moment, from the first frame.
 * Nothing is split into letters, so no part of a line can arrive later than the rest.
 */
export function splitHeads() {
  $$<HTMLElement>('[data-split]').forEach((h) => {
    h.classList.add('is-split');
    if (env.reduced) return;
    gsap.fromTo(h, { opacity: 0, y: 24 }, {
      opacity: 1, y: 0, duration: 0.9, ease: 'settle', clearProps: 'transform',
      scrollTrigger: { trigger: h, start: 'top 88%', once: true },
    });
  });
}

const kinds: Record<string, gsap.TweenVars> = {
  up: { y: 48, autoAlpha: 0 },
  left: { x: -70, autoAlpha: 0 },
  right: { x: 70, autoAlpha: 0 },
  grow: { scale: 0.86, autoAlpha: 0 },
  dropTilt: { y: -40, rotate: -4, autoAlpha: 0, ease: 'back.out(1.4)' },
  blur: { autoAlpha: 0, filter: 'blur(10px)', y: 20 },
};

/** Declarative reveals: data-r="up|left|right|grow|dropTilt|blur"; siblings stagger .09 */
export function standardReveals(root: ParentNode = document) {
  const els = $$<HTMLElement>('[data-r]', root);
  if (env.reduced) { gsap.set(els, { autoAlpha: 1 }); return; }
  ScrollTrigger.batch(els, {
    start: 'top 90%', once: true,
    onEnter: (batch) => batch.forEach((el, i) => {
      const k = kinds[(el as HTMLElement).dataset.r || 'up'] || kinds.up;
      const useBlur = k.filter && !env.lowPower;
      gsap.fromTo(el, { ...k, filter: useBlur ? k.filter : undefined }, { x: 0, y: 0, scale: 1, rotate: 0, autoAlpha: 1, filter: useBlur ? 'blur(0px)' : undefined, duration: 1.1, ease: (k.ease as string) || 'settle', delay: i * 0.09, clearProps: 'filter' });
    }),
  });
}

/** Photo slots: clip reveal from below while the inner tint settles; parallax drift after. */
export function photoReveals() {
  const groups: { sel: string; clip: string; to?: string }[] = [
    { sel: '.villa-img, .place-panel .ph', clip: 'inset(100% 0 0 0)' },
  ];
  if (!env.reduced) groups.forEach((g) => $$<HTMLElement>(g.sel).forEach((el) => {
    if (el.closest('.place-panel')) return;
    gsap.fromTo(el, { clipPath: g.clip }, { clipPath: g.to || 'inset(0% 0 0 0)', duration: 1.25, ease: 'architect', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  }));

  // arches open from the bottom
  $$<HTMLElement>('[data-arch]').forEach((el) => {
    el.insertAdjacentHTML('beforeend', '<span class="sweep" aria-hidden="true"></span>');
    if (env.reduced) return;
    gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0 round 6px)' }, { clipPath: 'inset(0% 0 0 0 round 6px)', duration: 1.5, ease: 'architect', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  // drift: the tint/photo inside each frame moves against the scroll
  if (env.reduced || env.lowPower) return;
  $$<HTMLElement>('.villa-img, .arch').forEach((el) => {
    gsap.fromTo(el, { '--py': '-28px' }, { '--py': '28px', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true,
      // the tint and photo get their own layers only while the frame is on screen and drifting
      onToggle: (self) => el.classList.toggle('is-drift', self.isActive) } });
  });
}

/** Count-ups keep the final value in the HTML. */
export function counters() {
  $$<HTMLElement>('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count || '0');
    if (env.reduced) return;
    const o = { v: 0 };
    el.textContent = '0';
    gsap.to(o, { v: end, duration: 2, ease: 'settle', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('en-US')) });
  });
}

/**
 * Highlight flicker (opening paragraph): the words wait dim, and a band of light runs through them as you scroll.
 * Each word flickers on, holds bright for a few words' worth of scroll, then fades back to a readable soft tone.
 * The order is a little shuffled (each word is up to ~1.5 words early or late), so it lights in a staggered way
 * rather than marching. Pills pop open as the light reaches them.
 */
export function flickerWords() {
  const p = $('[data-flicker]');
  if (!p) return;
  const walk = (node: Node) => {
    for (const n of Array.from(node.childNodes)) {
      if (n.nodeType !== 3) continue;
      const frag = document.createDocumentFragment();
      (n.textContent || '').split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(t); return; }
        const w = document.createElement('span'); w.className = 'w'; w.textContent = t;
        frag.append(w);
      });
      n.replaceWith(frag);
    }
  };
  walk(p);
  p.setAttribute('aria-label', p.textContent!.replace(/\s+/g, ' ').trim());
  $$('.w', p).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  if (env.reduced) { p.classList.add('is-lit'); return; }
  const parts = $$<HTMLElement>('.w, .pill', p);
  const pills = parts.filter((el) => el.classList.contains('pill'));
  gsap.set(pills, { '--ps': 0.35 });
  // DIM before the light, ON while lit, REST after it has passed (opacity of the head colour)
  const DIM = 0.14, ON = 1, REST = 0.66;
  const FLICK = 0.7, HOLD = 2.2, FADE = 5; // in words of travel
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const at = parts.map((_, i) => i + (rnd() * 2 - 1) * 1.8);
  const N = parts.length, SPAN = N + 1.8 + FLICK + HOLD + FADE;
  const last = new Float32Array(N).fill(-1);
  const popped = new Set<HTMLElement>();
  const level = (d: number) => {
    if (d < 0) return DIM;
    if (d < FLICK) {
      // on, off, on: a quick flicker as it catches
      const f = d / FLICK;
      return f < 0.3 ? ON : f < 0.55 ? 0.3 : ON;
    }
    if (d < FLICK + HOLD) return ON;
    const f = Math.min(1, (d - FLICK - HOLD) / FADE);
    return ON + (REST - ON) * f * f * (3 - 2 * f);
  };
  const paint = (prog: number) => {
    const head = prog * SPAN - 1.8;
    for (let i = 0; i < N; i++) {
      const d = head - at[i];
      const el = parts[i];
      if (el.classList.contains('pill')) {
        if (d > 0 && !popped.has(el)) { popped.add(el); gsap.to(el, { '--ps': 1, duration: 0.9, ease: 'back.out(1.6)' }); }
        else if (d <= 0 && popped.has(el)) { popped.delete(el); gsap.to(el, { '--ps': 0.35, duration: 0.5, ease: 'quiet' }); }
        continue;
      }
      const q = Math.round(level(d) * 50) / 50;
      if (q === last[i]) continue;
      last[i] = q;
      el.style.opacity = String(q);
    }
  };
  paint(0);
  // the light runs ahead of the reader: it has crossed the last line by the time that line is two fifths up the screen
  ScrollTrigger.create({ trigger: p, start: 'top 90%', end: 'bottom 62%', scrub: true, onUpdate: (st) => paint(st.progress) });
}
