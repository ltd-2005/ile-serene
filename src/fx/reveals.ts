import { $, $$, env, gsap, ScrollTrigger, SplitText } from './env';

/** Section heads: masked lines rise from a slight skew, then the <em> inks to the accent. */
export function splitHeads() {
  const heads = $$<HTMLElement>('[data-split]');
  heads.forEach((h) => {
    if (env.reduced) { h.classList.add('is-split'); return; }
    const split = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'split-line', aria: 'auto', autoSplit: true,
      onSplit(self) {
        h.classList.add('is-split');
        self.masks?.forEach((m: Element) => m.classList.add('split-mask'));
        const ems = $$('em', h);
        gsap.set(ems, { color: 'var(--ink)' });
        return gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 86%', once: true } })
          .from(self.lines, { yPercent: 112, skewY: 5, duration: 1.15, stagger: 0.08, ease: 'settle' })
          .to(ems, { color: 'var(--accent)', duration: 0.9, ease: 'quiet' }, 0.55);
      } });
    void split;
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
  const groups = [
    { sel: '.villa-img, .tier-big .ph, .place-panel .ph', clip: 'inset(100% 0 0 0)' },
    { sel: '.tl-step .ph', clip: 'inset(0 0 0 100%)' },
    { sel: '.promise-sign .ph', clip: 'circle(0% at 50% 50%)', to: 'circle(75% at 50% 50%)' },
  ];
  if (!env.reduced) groups.forEach((g) => $$<HTMLElement>(g.sel).forEach((el) => {
    if (el.closest('.place-panel')) return;
    gsap.fromTo(el, { clipPath: g.clip }, { clipPath: g.to || 'inset(0% 0 0 0)', duration: 1.25, ease: 'architect', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  }));

  // arches open from the bottom
  $$<HTMLElement>('[data-arch]').forEach((el) => {
    el.insertAdjacentHTML('beforeend', '<span class="sweep" aria-hidden="true"></span>');
    if (env.reduced) return;
    gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0 round 50% 50% 4px 4px)' }, { clipPath: 'inset(0% 0 0 0 round 0px)', duration: 1.5, ease: 'architect', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  // drift: the tint/photo inside each frame moves against the scroll
  if (env.reduced || env.lowPower) return;
  $$<HTMLElement>('.villa-img, .arch, .tier-big .ph, .tl-step .ph').forEach((el) => {
    gsap.fromTo(el, { '--py': '-28px' }, { '--py': '28px', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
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

/** Manifesto: words light up with the scroll; photo pills grow as the light reaches them. */
export function scrubWords() {
  const p = $('[data-scrub-words]');
  if (!p) return;
  const walk = (node: Node) => {
    for (const n of Array.from(node.childNodes)) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        (n.textContent || '').split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) frag.append(t);
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s); }
        });
        n.replaceWith(frag);
      }
    }
  };
  walk(p);
  if (env.reduced) return;
  const parts = $$<HTMLElement>('.w, .pill', p);
  gsap.set($$('.pill', p), { '--ps': 0.35 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: p, start: 'top 75%', end: 'bottom 45%', scrub: 0.6 } });
  parts.forEach((el, i) => {
    if (el.classList.contains('pill')) tl.to(el, { '--ps': 1, duration: 1.6, ease: 'back.out(1.6)' }, i * 0.5);
    else tl.to(el, { opacity: 1, duration: 0.6, ease: 'none' }, i * 0.5);
  });
}
