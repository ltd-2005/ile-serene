import { $, $$, env, gsap } from './env';
import { firstScreen } from './media';

/** Curved curtain: mark draws, name rises, bar fills as fonts arrive, then the panel lifts and flattens. */
export function runIntro(onLift: () => void) {
  const el = $('.intro');
  const seen = document.documentElement.classList.contains('intro-seen');
  if (!el || seen || env.reduced) { el?.remove(); onLift(); return; }
  try { sessionStorage.setItem('serene-intro', '1'); } catch { /* ignore */ }
  el.style.animation = 'none';
  const bar = $('.intro-bar i', el)!;
  // lifts when the fonts and the first screen's photos are in, never later than 2.6 s
  const fonts = Promise.race([Promise.all([document.fonts?.ready ?? Promise.resolve(), firstScreen]), new Promise((r) => setTimeout(r, 2600))]);
  const tl = gsap.timeline();
  tl.fromTo($$('.intro-mark use', el), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: 'architect' })
    .from($$('.intro-name span', el), { yPercent: 110, duration: 1, stagger: 0.06, ease: 'settle' }, 0.2)
    .from('.intro-sub', { autoAlpha: 0, y: 10, duration: 0.8, ease: 'settle' }, 0.6);
  bar.style.transform = 'scaleX(0.4)';
  fonts.then(() => {
    bar.style.transform = 'scaleX(1)';
    const minWait = Math.max(0, 1.5 - tl.time());
    gsap.delayedCall(minWait, () => {
      gsap.timeline({ onComplete: () => el.remove() })
        .to($('.intro-inner', el), { yPercent: -40, autoAlpha: 0, duration: 0.7, ease: 'quiet' })
        .to(el, { yPercent: -118, duration: 1.15, ease: 'expo.inOut' }, 0.15)
        .fromTo(el, { '--curve': 1 }, { '--curve': 0, duration: 1.15 }, 0.15)
        .add(onLift, 0.55);
    });
  });
}
