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
 * Manifesto: text fill wave. Letters fill from faint to ink with the scroll; a soft moss tint rides the
 * leading edge of the wave, about ten letters wide. Photo pills grow as the wave reaches them.
 */
export function scrubWords() {
  const p = $('[data-scrub-words]');
  if (!p) return;
  const walk = (node: Node) => {
    for (const n of Array.from(node.childNodes)) {
      if (n.nodeType !== 3) continue;
      const frag = document.createDocumentFragment();
      (n.textContent || '').split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(t); return; }
        const w = document.createElement('span'); w.className = 'w';
        for (const ch of Array.from(t)) { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; w.append(c); }
        frag.append(w);
      });
      n.replaceWith(frag);
    }
  };
  walk(p);
  p.setAttribute('aria-label', p.textContent!.replace(/\s+/g, ' ').trim());
  $$('.w', p).forEach((w) => w.setAttribute('aria-hidden', 'true'));
  if (env.reduced) { p.classList.add('is-filled'); return; }
  // one list in reading order: letters, and pills as a single step each
  const parts = $$<HTMLElement>('.ch, .pill', p);
  const pills = parts.filter((el) => el.classList.contains('pill'));
  gsap.set(pills, { '--ps': 0.35 });
  const N = parts.length, WAVE = 10;
  const last = new Float32Array(N).fill(-1);
  const pillDone = new Set<HTMLElement>();
  const paint = (prog: number) => {
    const head = prog * (N + WAVE);
    for (let i = 0; i < N; i++) {
      const f = Math.min(1, Math.max(0, (head - i) / WAVE));
      const q = Math.round(f * 40) / 40;
      if (q === last[i]) continue;
      last[i] = q;
      const el = parts[i];
      if (el.classList.contains('pill')) {
        if (q > 0.3 && !pillDone.has(el)) { pillDone.add(el); gsap.to(el, { '--ps': 1, duration: 0.9, ease: 'back.out(1.6)' }); }
        else if (q === 0 && pillDone.has(el)) { pillDone.delete(el); gsap.to(el, { '--ps': 0.35, duration: 0.5, ease: 'quiet' }); }
        continue;
      }
      el.style.setProperty('--f', String(q));
      el.style.setProperty('--g', String(Math.sin(Math.PI * q).toFixed(3)));
    }
  };
  paint(0);
  // the wave runs ahead of the reader: every line on screen is filled by the time the paragraph's last line is in the
  // lower fifth of the screen, so no line sits faded as if under a veil while it is being read
  ScrollTrigger.create({ trigger: p, start: 'top 92%', end: 'bottom 80%', scrub: true, onUpdate: (st) => paint(st.progress) });
}
