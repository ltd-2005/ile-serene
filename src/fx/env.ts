import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase, Draggable, InertiaPlugin);
// force3D 'auto' (GSAP's default): a tweened element is a GPU layer only while it moves, then drops back to a plain
// 2D transform. 'true' left every element that had ever been revealed as its own layer for the rest of the visit.
gsap.config({ force3D: 'auto', nullTargetWarn: false });
ScrollTrigger.config({ ignoreMobileResize: true });

CustomEase.create('architect', '0.76,0,0.24,1');
CustomEase.create('settle', '0.16,1,0.3,1');
CustomEase.create('quiet', '0.45,0,0.55,1');
CustomEase.create('move', '0.65,0,0.35,1');

const mq = (q: string) => window.matchMedia(q);
const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string; downlink?: number } };
const conn = nav.connection || {};

export const env = {
  reduced: mq('(prefers-reduced-motion: reduce)').matches,
  finePointer: mq('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches,
  touch: mq('(hover: none)').matches,
  lowPower: (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4 || !!nav.connection?.saveData,
  saveData: !!conn.saveData || /2g/.test(conn.effectiveType || ''),
  /** A slow or far-away link (Save-Data, 2G/3G, or under 3 Mbps; ?slow forces it for testing). Photos load at 1x
      first and sharpen once the page is in. Real slow links often report as fast, so nothing may rely on this alone. */
  slowNet: !!conn.saveData || /2g|3g/.test(conn.effectiveType || '') || ((conn.downlink || 0) > 0 && (conn.downlink || 0) < 3) || /[?&]slow\b/.test(location.search),
  desktop: () => window.innerWidth >= 1024,
};

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T | null;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll(s)) as T[];
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export let lenis: Lenis | null = null;

export function startScroll() {
  if (env.reduced) return;
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, anchors: false });
  lenis.on('scroll', ScrollTrigger.update);
  // prioritized: Lenis moves the page at the very start of each tick, while the layout from the last frame is still
  // clean, so its scrollTo and ScrollTrigger's scroll read cost nothing. Added at the end (the default), they ran after
  // every tween had written its styles and each forced a full style and layout pass on every scrolling frame.
  gsap.ticker.add((t) => lenis?.raf(t * 1000), false, true);
  gsap.ticker.lagSmoothing(0);
}

export function scrollToTarget(target: string | HTMLElement | number, offset = 0) {
  const el = typeof target === 'string' ? (target === '#top' ? 0 : $(target)) : target;
  if (el === null) return;
  if (lenis) {
    lenis.scrollTo(el as HTMLElement | number, { offset, duration: 2.2, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  } else {
    const y = typeof el === 'number' ? el : (el as HTMLElement).getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top: y, behavior: env.reduced ? 'auto' : 'smooth' });
  }
}

/**
 * Layout watcher. Pinned scenes start where ScrollTrigger measured them, so any later change in page height
 * (late fonts, a filter that hides cards, an opened answer, a form that collapses) leaves every pin below it
 * starting too early. Instead of refreshing at once, mid-animation, we wait until the page height has been
 * still for a moment and refresh once. Call queueRefresh() after a deliberate layout change.
 */
let refreshTimer = 0, lastH = 0, lastMove = 0, watching = false;
export function queueRefresh(delay = 260) {
  clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => {
    const h = document.documentElement.scrollHeight;
    // wait for transitions (Flip, height tweens) to settle: if the height is still moving, try again
    if (Math.abs(h - lastH) > 1 && performance.now() - lastMove < delay) { queueRefresh(delay); return; }
    ScrollTrigger.refresh();
    lastH = document.documentElement.scrollHeight;
  }, delay);
}
export function watchLayout() {
  if (watching) return;
  watching = true;
  lastH = document.documentElement.scrollHeight;
  const main = document.querySelector('main') || document.body;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (Math.abs(h - lastH) <= 1) return;
    lastMove = performance.now();
    lastH = h;
    queueRefresh();
  }).observe(main);
  ScrollTrigger.addEventListener('refresh', () => { lastH = document.documentElement.scrollHeight; guardPins(); });
  guardPins();
}

/** A pinned element is position: fixed while active. If its spacer is off screen it must not paint at all,
    whatever ScrollTrigger believes, so a stale measurement can never lay one scene over another.
    A scene more than a screen away is hidden outright. Within a screen it stays visible, so its layers and photos
    are painted before it scrolls in, unless its pin is fixed while the spacer is off screen (checked each tick
    with a plain inline-style read, after Lenis and ScrollTrigger have run, for those few spacers only). */
const guarded = new WeakSet<Element>();
const close = new Set<HTMLElement>(); // spacers that are off screen but within a screen of it
const sync = (sp: HTMLElement) => {
  if (sp.hasAttribute('data-off') && sp.hasAttribute('data-near')) close.add(sp);
  else { close.delete(sp); sp.removeAttribute('data-stale'); }
};
const io = (attr: string, on: boolean, margin: string) => new IntersectionObserver((entries) => entries.forEach((e) => {
  const sp = e.target as HTMLElement;
  sp.toggleAttribute(attr, e.isIntersecting === on);
  sync(sp);
}), { rootMargin: margin });
const hasIO = typeof IntersectionObserver !== 'undefined';
const pinIO = hasIO ? io('data-off', false, '2px 0px') : null;
const nearIO = hasIO ? io('data-near', true, '100% 0px') : null;
let ticking = false;
function guardPins() {
  if (!pinIO || !nearIO) return;
  document.querySelectorAll('.pin-spacer').forEach((sp) => { if (!guarded.has(sp)) { guarded.add(sp); pinIO.observe(sp); nearIO.observe(sp); } });
  if (ticking) return;
  ticking = true;
  gsap.ticker.add(() => close.forEach((sp) => sp.toggleAttribute('data-stale', (sp.firstElementChild as HTMLElement | null)?.style.position === 'fixed')));
}

export const stopScroll = () => lenis?.stop();
export const resumeScroll = () => lenis?.start();

export function announce(msg: string) {
  const a = $('#announcer');
  if (a) { a.textContent = ''; requestAnimationFrame(() => (a.textContent = msg)); }
}

/** Focus trap for dialogs. Returns a release function. */
export function trapFocus(root: HTMLElement, onEscape: () => void) {
  const prev = document.activeElement as HTMLElement | null;
  const sel = 'a[href], button:not([disabled]), input:not([type=hidden]), textarea, [tabindex]:not([tabindex="-1"])';
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onEscape(); return; }
    if (e.key !== 'Tab') return;
    const items = $$<HTMLElement>(sel, root).filter((n) => n.offsetParent !== null || n === document.activeElement);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', onKey);
  return () => { document.removeEventListener('keydown', onKey); prev?.focus({ preventScroll: true }); };
}

export { gsap, ScrollTrigger, SplitText, Flip, Draggable };
