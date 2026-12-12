import gsap from 'gsap';
import { $, $$, env, lenis } from './env';
import { hydrate } from './media';

/* ================= PHOTO MARQUEES: words and photo pills that drift, and grow under the mouse =================
   Markup: section[data-pm][data-dir="-1|1"] > .pm-track > ul.pm-set > li.pm-i (.pm-w words, .pm-p photo pills).
   The set is cloned until the row covers the screen twice. The track moves with one transform (its own layer) and
   wraps by moving a whole set from one end to the other, with x shifted by that set's width, so nothing on screen
   jumps. Under a mouse, the item below the pointer gets .is-on: words turn heavier and change colour, pills widen.
   Because the item really grows in the row, everything after it is pushed to the right. The row slows down while
   the mouse is over it, and the item under a still mouse is re-checked every frame, since the row moves under it.
   Paused off screen; still for reduced motion (plain :hover there); touch screens get the drift with no hover. */

type Pm = {
  el: HTMLElement; track: HTMLElement; sets: HTMLElement[];
  dir: number; speed: number; x: number; slow: number; boost: number;
  on: boolean; hot: HTMLElement | null; last: string;
};

const list: Pm[] = [];
const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
let over: Pm | null = null, px = 0, py = 0, ticking = false;

const setHot = (m: Pm, el: HTMLElement | null) => {
  if (m.hot === el) return;
  m.hot?.classList.remove('is-on');
  el?.classList.add('is-on');
  m.hot = el;
};

const write = (m: Pm) => {
  const v = `translate3d(${m.x.toFixed(2)}px,0,0)`;
  if (v !== m.last) { m.track.style.transform = v; m.last = v; }
};

function tick(_t: number, dt: number) {
  const f = Math.min(dt, 50) / 16.67;
  const vel = Math.abs(lenis?.velocity || 0);
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (!m.el.isConnected) { if (over === m) over = null; list.splice(i, 1); continue; }
    if (!m.on) continue;
    // which item is under a still mouse: the row moves, so this cannot wait for a mousemove
    if (over === m) {
      const hit = document.elementFromPoint(px, py);
      const item = hit && m.el.contains(hit) ? (hit.closest('.pm-i') as HTMLElement | null) : null;
      if (!hit || !m.el.contains(hit)) over = null;
      setHot(m, item);
    }
    m.slow += ((over === m ? 0.16 : 1) - m.slow) * Math.min(1, 0.07 * f);
    m.boost += (Math.min(vel * 0.3, 9) - m.boost) * Math.min(1, 0.1 * f);
    m.x += (m.speed * m.slow + m.boost) * m.dir * f;
    // wrap whole sets; offsetWidth here only runs on the frame of a wrap
    if (m.dir < 0) {
      let w = m.sets[0].offsetWidth;
      while (w > 0 && m.x <= -w) {
        const s = m.sets.shift()!; m.track.append(s); m.sets.push(s); m.x += w;
        w = m.sets[0].offsetWidth;
      }
    } else {
      while (m.x > 0) {
        const s = m.sets.pop()!; m.track.prepend(s); m.sets.unshift(s);
        const w = s.offsetWidth; if (!w) break; m.x -= w;
      }
    }
    write(m);
  }
  if (!list.length && ticking) { gsap.ticker.remove(tick); ticking = false; }
}

function mount(el: HTMLElement) {
  if (el.dataset.pmOn) return;
  const track = $('.pm-track', el), first = $('.pm-set', el);
  if (!track || !first) return;
  el.dataset.pmOn = '1';
  const m: Pm = {
    el, track, sets: [first], dir: Number(el.dataset.dir) < 0 ? -1 : 1,
    speed: el.classList.contains('pm-sm') ? 0.5 : 0.8, x: 0, slow: 1, boost: 0, on: false, hot: null, last: '',
  };

  // enough copies that the row still covers the screen after one set has gone by
  const fill = () => {
    const w = first.offsetWidth;
    if (!w) return;
    const need = Math.ceil((el.clientWidth + w) / w) + 1;
    while (m.sets.length < Math.min(need, 8)) {
      const c = first.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      $$('[role="img"]', c).forEach((n) => n.removeAttribute('aria-label'));
      // a photo still loading when the set was copied has no <img> yet: let the copy load its own
      $$<HTMLElement>('[data-img]', c).forEach((n) => { if (!n.querySelector('img')) delete n.dataset.loaded; });
      track.append(c); m.sets.push(c);
    }
    if (near) hydrate(track);
  };
  let near = false;
  const nearIo = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near = true; hydrate(track); nearIo.disconnect();
  }, { rootMargin: '200% 0% 200% 0%' });
  nearIo.observe(el);
  fill();
  new ResizeObserver(fill).observe(el);

  if (env.reduced) { el.classList.add('is-still'); return; }
  if (m.dir > 0) { m.x = -first.offsetWidth; write(m); }
  new IntersectionObserver(([e]) => (m.on = e.isIntersecting), { rootMargin: '10% 0% 10% 0%' }).observe(el);

  if (hover) {
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX; py = e.clientY; over = m;
    });
    el.addEventListener('pointerleave', () => { if (over === m) over = null; setHot(m, null); });
  }
  list.push(m);
  if (!ticking) { gsap.ticker.add(tick); ticking = true; }
}

/** Start every photo marquee under root (the page at load, the villa drawer each time it opens). */
export function initPhotoMarquees(root: ParentNode = document) {
  $$<HTMLElement>('[data-pm]', root).forEach(mount);
}
