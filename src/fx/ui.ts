import { $, $$, env, gsap, ScrollTrigger, scrollToTarget, stopScroll, resumeScroll, trapFocus, announce, lerp } from './env';
import { phFrom, hydrate } from './media';

/* ---------- theme ---------- */
export function initTheme() {
  const root = document.documentElement;
  const btn = $<HTMLButtonElement>('[data-theme-toggle]');
  const sys = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && sys.matches);
  const sync = () => {
    const d = isDark();
    root.classList.toggle('is-dark', d);
    btn?.setAttribute('aria-label', d ? 'Switch to light theme' : 'Switch to dark theme');
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', d ? '#0E1716' : '#E3E8E4'));
  };
  sync();
  sys.addEventListener('change', sync);
  btn?.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('serene-theme', next); } catch { /* private mode */ }
    sync();
    announce(`${next === 'dark' ? 'Dark' : 'Light'} theme on`);
  });
}

/* ---------- anchors, header, nav pill, scroll spy, progress ---------- */
export function initNav() {
  const header = $('[data-header]')!;
  const links = $$<HTMLAnchorElement>('[data-spy]');
  const pill = $('.nav-pill');

  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null;
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute('href')!;
    if (id === '#' || id === '#main') return;
    e.preventDefault();
    closeMenu(false);
    scrollToTarget(id, id === '#top' ? 0 : -8);
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
    const target = $(id);
    if (target) setTimeout(() => { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }, env.reduced ? 50 : 1400);
  });

  // roll-swap labels
  $$('[data-roll]').forEach((el) => {
    const t = el.textContent || '';
    el.innerHTML = `<span class="roll"><span>${t}</span><span aria-hidden="true">${t}</span></span>`;
  });

  // hide on fast scroll down, return on up; frost after leaving the hero
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      const hero = window.innerHeight * 0.85;
      header.classList.toggle('is-solid', y > hero - 72);
      const v = self.getVelocity();
      if (y > hero && v > 300) header.classList.add('is-hidden');
      else if (v < -120 || y < hero) header.classList.remove('is-hidden');
      lastY = y;
    },
  });
  void lastY;
  gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  // sliding pill under the active section
  const movePill = (a: HTMLElement | null) => {
    if (!pill) return;
    if (!a) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.width = `${a.offsetWidth}px`;
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  let current: HTMLElement | null = null;
  links.forEach((a) => {
    const sec = $(`#${a.dataset.spy}`);
    if (!sec) return;
    ScrollTrigger.create({
      trigger: sec, start: 'top 45%', end: 'bottom 45%',
      onToggle: (s) => {
        if (s.isActive) { links.forEach((l) => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); current = a; movePill(a); }
        else if (current === a) { a.removeAttribute('aria-current'); current = null; movePill(null); }
      },
    });
    a.addEventListener('mouseenter', () => movePill(a));
    a.addEventListener('focus', () => movePill(a));
  });
  $('[data-nav]')?.addEventListener('mouseleave', () => movePill(current));
}

/* ---------- menu (opens as a circle from the button) ---------- */
let releaseMenu: (() => void) | null = null;
function closeMenu(restore = true) {
  const menu = $('#menu');
  const btn = $('[data-menu-open]');
  if (!menu || menu.hidden) return;
  btn?.setAttribute('aria-expanded', 'false');
  const done = () => { menu.hidden = true; resumeScroll(); };
  if (env.reduced) done();
  else gsap.to(menu, { clipPath: `circle(0% at ${menu.style.getPropertyValue('--mx')} ${menu.style.getPropertyValue('--my')})`, duration: 0.7, ease: 'architect', onComplete: done });
  const r = releaseMenu; releaseMenu = null;
  r?.();
  void restore;
}
export function initMenu() {
  const menu = $('#menu')!;
  const btn = $<HTMLButtonElement>('[data-menu-open]')!;
  btn.addEventListener('click', () => {
    const r = btn.getBoundingClientRect();
    menu.style.setProperty('--mx', `${r.left + r.width / 2}px`);
    menu.style.setProperty('--my', `${r.top + r.height / 2}px`);
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    stopScroll();
    if (env.reduced) menu.style.clipPath = 'none';
    else {
      gsap.fromTo(menu, { clipPath: `circle(0% at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)` }, { clipPath: `circle(150% at ${r.left + r.width / 2}px ${r.top + r.height / 2}px)`, duration: 0.9, ease: 'architect' });
      gsap.from($$('.menu-list li', menu), { yPercent: 60, autoAlpha: 0, duration: 0.9, stagger: 0.05, ease: 'settle', delay: 0.2 });
    }
    releaseMenu = trapFocus(menu, () => closeMenu());
    ($('.menu-list a', menu) as HTMLElement)?.focus();
  });
  $('[data-menu-close]')?.addEventListener('click', () => closeMenu());
  window.addEventListener('resize', () => { if (window.innerWidth >= 1024) closeMenu(false); });
}

/* ---------- custom cursor (fine pointers, 1024px and up) ---------- */
export function initCursor() {
  if (!env.finePointer || env.reduced) return;
  document.documentElement.classList.add('has-cursor');
  const c = $('.cursor')!, dot = $('.cursor-dot', c)!, disc = $('.cursor-disc', c)!, label = $('b', disc)!;
  const pos = { x: innerWidth / 2, y: innerHeight / 2 }, at = { ...pos };
  const setD = gsap.quickSetter(dot, 'css') as (v: object) => void;
  const setC = gsap.quickSetter(disc, 'css') as (v: object) => void;
  window.addEventListener('pointermove', (e) => { pos.x = e.clientX; pos.y = e.clientY; }, { passive: true });
  gsap.ticker.add(() => {
    at.x = lerp(at.x, pos.x, 0.32); at.y = lerp(at.y, pos.y, 0.32);
    setD({ x: pos.x, y: pos.y }); setC({ x: at.x, y: at.y });
  });
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const lab = t.closest('[data-cursor]') as HTMLElement | null;
    const link = t.closest('a, button, label, summary, [role=tab]');
    const text = t.closest('input, textarea');
    c.classList.toggle('is-label', !!lab && !text);
    if (lab) label.textContent = lab.dataset.cursor || '';
    c.classList.toggle('is-link', !!link && !lab);
    c.classList.toggle('is-text', !!text);
  });
  document.addEventListener('pointerleave', () => gsap.to(c, { autoAlpha: 0, duration: 0.2 }));
  document.addEventListener('pointerenter', () => gsap.to(c, { autoAlpha: 1, duration: 0.2 }));
}

/* ---------- magnetic buttons with a fill that grows from the entry point ---------- */
export function initButtons() {
  $$<HTMLElement>('.btn').forEach((b) => {
    b.addEventListener('pointerenter', (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--fx', `${e.clientX - r.left}px`);
      b.style.setProperty('--fy', `${e.clientY - r.top}px`);
      b.style.setProperty('--fs', `${(Math.hypot(r.width, r.height) / 10) * 2.2}`);
    });
    b.addEventListener('pointerleave', (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--fx', `${e.clientX - r.left}px`);
      b.style.setProperty('--fy', `${e.clientY - r.top}px`);
    });
  });
  if (!env.finePointer || env.reduced) return;
  $$<HTMLElement>('[data-magnetic]').forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3.out' }), y = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3.out' });
    const lx = gsap.quickTo($('.btn-label', b), 'x', { duration: 0.6, ease: 'power3.out' }), ly = gsap.quickTo($('.btn-label', b), 'y', { duration: 0.6, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      x(dx * 0.28); y(dy * 0.38); lx(dx * 0.12); ly(dy * 0.16);
    });
    b.addEventListener('pointerleave', () => {
      gsap.to(b, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
      gsap.to($('.btn-label', b), { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
    });
  });
}

/* ---------- pointer light on panels; tilt with gloss ---------- */
export function initGlowAndTilt() {
  if (env.touch) return;
  $$<HTMLElement>('[data-glow]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--gx', `${e.clientX - r.left}px`);
      el.style.setProperty('--gy', `${e.clientY - r.top}px`);
    });
  });
  if (env.reduced || !env.finePointer) return;
  $$<HTMLElement>('[data-tilt]').forEach((el) => {
    const isPhoto = el.classList.contains('ph');
    if (!isPhoto) el.insertAdjacentHTML('beforeend', '<span class="gloss" aria-hidden="true"></span>');
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.8, ease: 'power3.out' });
    const max = isPhoto ? 4 : 7;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      ry(nx * max * 2); rx(-ny * max * 2);
      el.style.setProperty('--gx', `${e.clientX - r.left}px`);
      el.style.setProperty('--gy', `${e.clientY - r.top}px`);
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });
}

/* ---------- villa drawer ---------- */
export function initDrawer() {
  const box = $('[data-drawer]')!;
  const panel = $('.drawer-panel', box)!;
  const body = $('[data-drawer-body]', box)!;
  let release: (() => void) | null = null;
  const close = () => {
    if (box.hidden) return;
    const done = () => { box.hidden = true; resumeScroll(); };
    if (env.reduced) done();
    else gsap.timeline({ onComplete: done }).to(panel, { xPercent: 100, duration: 0.6, ease: 'architect' }).to($('.drawer-scrim', box), { autoAlpha: 0, duration: 0.4 }, 0.1);
    release?.(); release = null;
  };
  $$<HTMLButtonElement>('[data-drawer-open]').forEach((b) => b.addEventListener('click', () => {
    const tpl = $<HTMLTemplateElement>(`#drawer-${b.dataset.drawerOpen}`);
    if (!tpl) return;
    body.replaceChildren(tpl.content.cloneNode(true));
    const title = $('.dr-title', body); if (title) title.id = 'drawer-title';
    hydrate(body);
    box.hidden = false;
    panel.scrollTop = 0;
    stopScroll();
    if (!env.reduced) {
      gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.9, ease: 'architect' });
      gsap.fromTo($('.drawer-scrim', box), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 });
      gsap.from($$('.dr-gallery .ph, .dr-title, .drawer-body > p, .dr-list, .dr-rates', body), { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.06, ease: 'settle', delay: 0.35 });
    }
    release = trapFocus(box, close);
    ($('.drawer-close', box) as HTMLElement).focus();
  }));
  $$('[data-drawer-close]', box).forEach((el) => el.addEventListener('click', close));
  $('[data-drawer-plan]', box)?.addEventListener('click', () => close());
}

/* ---------- lightbox with directional wipes ---------- */
export function initLightbox() {
  const box = $('[data-lightbox-box]')!;
  const media = $('[data-lb-media]', box)!, cap = $('[data-lb-cap]', box)!, count = $('[data-lb-count]', box)!;
  const items = $$<HTMLElement>('[data-lightbox]');
  let i = 0, release: (() => void) | null = null;
  const render = (dir = 0) => {
    const src = $<HTMLElement>('.ph', items[i]);
    const fig = phFrom(src);
    fig.style.setProperty('--r', src?.style.getPropertyValue('--r') || '3/2');
    const old = media.firstElementChild;
    media.append(fig);
    cap.textContent = src?.dataset.alt || '';
    count.textContent = `${i + 1} of ${items.length}`;
    if (old) {
      if (env.reduced || dir === 0) old.remove();
      else {
        gsap.set(fig, { position: 'absolute', inset: 0 });
        gsap.fromTo(fig, { clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 0.8, ease: 'architect', onComplete: () => { old.remove(); gsap.set(fig, { clearProps: 'position,inset,clipPath' }); } });
      }
    }
  };
  const close = () => {
    if (box.hidden) return;
    const done = () => { box.hidden = true; media.replaceChildren(); resumeScroll(); };
    env.reduced ? done() : gsap.to(box, { autoAlpha: 0, duration: 0.35, onComplete: () => { gsap.set(box, { clearProps: 'all' }); done(); } });
    release?.(); release = null;
  };
  const go = (d: number) => { i = (i + d + items.length) % items.length; render(d); };
  items.forEach((b, n) => b.addEventListener('click', () => {
    i = n; box.hidden = false; render(0); stopScroll();
    if (!env.reduced) {
      gsap.fromTo(box, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
      gsap.fromTo('.lb-fig', { scale: 0.92, y: 30 }, { scale: 1, y: 0, duration: 0.9, ease: 'settle' });
    }
    release = trapFocus(box, close);
    ($('.lb-close', box) as HTMLElement).focus();
  }));
  $$('[data-lb-close]', box).forEach((el) => el.addEventListener('click', close));
  $('[data-lb-prev]', box)?.addEventListener('click', () => go(-1));
  $('[data-lb-next]', box)?.addEventListener('click', () => go(1));
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
}
