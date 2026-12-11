import { env, gsap, lenis, scrollToTarget } from './env';

/**
 * Site-wide scrollbar that never disappears.
 * The native page scrollbar is hidden (so it takes no width), and this thin bar floats over the right edge instead.
 * Because nothing in the layout depends on a scrollbar any more, locking the page for the menu, a villa drawer or the
 * lightbox (Lenis adds overflow: hidden) can no longer change the page width, so nothing shifts when they open or close.
 * Drag the thumb to scroll, or click the track to glide there. Without JS the native scrollbar stays (class is never set).
 */
export function initScrollbar() {
  const root = document.documentElement;
  const bar = document.createElement('div');
  bar.className = 'sb';
  bar.setAttribute('aria-hidden', 'true'); // keyboard and assistive tech keep using the page's own scrolling
  bar.innerHTML = '<span class="sb-thumb"></span>';
  document.body.append(bar);
  root.classList.add('has-sb');
  const thumb = bar.firstElementChild as HTMLElement;

  let trackH = 0, thumbH = 0, max = 0, lastY = -1, lastH = -1;
  const measure = () => {
    trackH = bar.clientHeight;
    max = Math.max(0, root.scrollHeight - window.innerHeight);
    const h = max > 0 ? Math.max(44, Math.round((trackH * window.innerHeight) / root.scrollHeight)) : trackH;
    if (h !== thumbH) { thumbH = h; thumb.style.height = `${h}px`; }
    lastY = -1;
  };
  const place = () => {
    const y = max > 0 ? Math.round(((trackH - thumbH) * Math.min(max, Math.max(0, lenis ? lenis.animatedScroll : nativeY))) / max) : 0;
    if (y === lastY) return; // skip writes when nothing moved
    lastY = y;
    thumb.style.transform = `translate3d(0, ${y}px, 0)`;
  };

  // The thumb follows the scroll position Lenis already knows (or the one the last scroll event saw), and the page
  // height is re-measured only when a ResizeObserver says it changed (late photos, an opened answer, Days slats).
  // Reading scrollHeight or scrollY here, after the tweens have written their styles, forced a layout every frame.
  let nativeY = window.scrollY, dirty = true;
  window.addEventListener('scroll', () => { nativeY = window.scrollY; }, { passive: true });
  const ro = new ResizeObserver(() => { dirty = true; });
  ro.observe(document.body);
  window.addEventListener('resize', () => { dirty = true; }, { passive: true });
  const tick = () => {
    if (dirty) { dirty = false; const h = root.scrollHeight; if (h !== lastH) { lastH = h; measure(); } }
    place();
  };
  gsap.ticker.add(tick);

  const locked = () => !!lenis?.isStopped || root.classList.contains('lenis-stopped');
  const toY = (y: number) => {
    const t = Math.min(max, Math.max(0, y));
    if (lenis) lenis.scrollTo(t, { immediate: true, force: true });
    else window.scrollTo(0, t);
  };

  // drag the thumb
  let startPointer = 0, startScroll = 0, dragging = false;
  thumb.addEventListener('pointerdown', (e) => {
    if (locked() || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    startPointer = e.clientY;
    startScroll = window.scrollY;
    thumb.setPointerCapture(e.pointerId);
    bar.classList.add('is-drag');
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const room = trackH - thumbH;
    if (room > 0) toY(startScroll + ((e.clientY - startPointer) * max) / room);
  });
  const end = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    bar.classList.remove('is-drag');
    if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId);
  };
  thumb.addEventListener('pointerup', end);
  thumb.addEventListener('pointercancel', end);

  // click the track: glide so the thumb centres on the click
  bar.addEventListener('pointerdown', (e) => {
    if (e.target !== bar || locked() || e.button !== 0) return;
    e.preventDefault();
    const r = bar.getBoundingClientRect();
    const room = trackH - thumbH;
    if (room <= 0) return;
    const t = ((e.clientY - r.top - thumbH / 2) / room) * max;
    if (env.reduced) toY(t);
    else scrollToTarget(Math.min(max, Math.max(0, t)));
  });

  measure();
  place();
}
