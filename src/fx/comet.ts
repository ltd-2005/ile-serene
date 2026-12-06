import { gsap } from './env';

/**
 * Fluid comet trail behind the custom cursor.
 *
 * A short chain of points follows the pointer, each one easing toward the one ahead of it, so the tail stretches
 * when the pointer moves fast, curls on turns and draws itself back into the dot when the pointer rests.
 * Colour flows down the chain the same way: the head eases toward the --accent of whatever sits under the pointer,
 * the tip toward its --lagoon, and every point eases toward its neighbour, so crossing from a linen band into a moss
 * or lagoon band pours the new colour down the tail like ink. A thin ring in the section's --bg keeps it legible
 * over photos, matching the dot's own ring.
 *
 * Cost: one canvas, DPR capped at 2, drawn from the GSAP ticker (the same single rAF as the cursor and Lenis).
 * Colour is read from computed styles only when the element under the pointer changes, the page scrolls or the
 * theme flips, and at most every 60 ms. Once the tail has settled into the dot, nothing is drawn until the next move.
 */

type RGB = [number, number, number];

const N = 20; // points in the chain
const SUB = 4; // spline samples between two points
const SEG = 10; // longest gap between two points, so a flick never stretches the tail past ~N * SEG px
const FOLLOW = 0.4; // how much of the gap each point closes per 60 fps frame
const FLOW = 0.3; // how fast colour runs down the tail per frame
const TINT = 0.16; // how fast the head takes on a new section colour
const RING = 1.5; // px of --bg around the body, like the dot's ring

const probe = document.createElement('canvas').getContext('2d')!;
function parse(v: string, fallback: RGB): RGB {
  v = v.trim();
  if (!v) return fallback;
  probe.fillStyle = '#000';
  probe.fillStyle = v;
  const s = probe.fillStyle as string;
  if (s[0] === '#') return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const m = s.match(/[\d.]+/g);
  return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : fallback;
}
const css = (c: Float32Array, i: number) => `rgb(${c[i] | 0} ${c[i + 1] | 0} ${c[i + 2] | 0})`;

export function initComet(host: HTMLElement, pos: { x: number; y: number }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  host.prepend(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  let dpr = 1, vw = 0, vh = 0;
  const size = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    drawn = true; // force one clear on the next frame
    awake = true;
  };

  const px = new Float32Array(N), py = new Float32Array(N);
  const head = new Float32Array(N * 3), tip = new Float32Array(N * 3), ring = new Float32Array(N * 3);
  let tHead: RGB = [79, 95, 43], tTip: RGB = [95, 122, 90], tRing: RGB = [246, 243, 236];
  let width = 10; // current head width, eased toward the cursor state
  let drawn = false, awake = true, seen = false, dirty = true, lastSample = 0, lastKey = '';

  const fill = (arr: Float32Array, c: RGB) => { for (let i = 0; i < N; i++) arr.set(c, i * 3); };
  const snap = () => { px.fill(pos.x); py.fill(pos.y); };

  // Read the palette of whatever is under the pointer. Custom properties inherit, so the element itself knows
  // its section's --accent, --lagoon and --bg. The cursor's own dot and label pill take the same colours.
  const sample = () => {
    const el = document.elementFromPoint(pos.x, pos.y);
    if (!el) return;
    const cs = getComputedStyle(el);
    const accent = cs.getPropertyValue('--accent'), bg = cs.getPropertyValue('--bg');
    tHead = parse(accent, tHead);
    tTip = parse(cs.getPropertyValue('--lagoon'), tTip);
    tRing = parse(bg, tRing);
    // write only on a real change: a custom property write restyles the cursor every time, even with the same value
    const ink = cs.getPropertyValue('--accent-ink').trim(), key = `${accent}|${ink}|${bg}`;
    if (key === lastKey) return;
    lastKey = key;
    host.style.setProperty('--accent', accent.trim());
    host.style.setProperty('--accent-ink', ink);
    host.style.setProperty('--bg', bg.trim());
  };

  snap(); fill(head, tHead); fill(tip, tTip); fill(ring, tRing); size();
  sample(); fill(head, tHead); fill(tip, tTip); fill(ring, tRing);

  const wake = () => { dirty = true; awake = true; };
  window.addEventListener('resize', size, { passive: true });
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('pointermove', () => { if (!seen) { seen = true; snap(); } awake = true; }, { passive: true });
  document.addEventListener('pointerover', wake, { passive: true });
  document.addEventListener('click', () => setTimeout(wake, 50)); // theme toggle, drawers
  document.addEventListener('pointerenter', () => { seen = false; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { snap(); wake(); } });

  // Spline samples, reused every frame.
  const M = (N - 1) * SUB + 1;
  const sx = new Float32Array(M), sy = new Float32Array(M), w = new Float32Array(M);

  const halo = (j: number, side: number) => {
    const a = Math.max(j - 1, 0), b = Math.min(j + 1, sx.length - 1);
    let nx = sy[a] - sy[b], ny = sx[b] - sx[a];
    const l = Math.hypot(nx, ny) || 1;
    const r = (w[j] * 0.85 + 2.5 * (1 - j / (sx.length - 1))) * side;
    nx = (nx / l) * r; ny = (ny / l) * r;
    if (side > 0) { if (j === 0) ctx.moveTo(sx[j] + nx, sy[j] + ny); else ctx.lineTo(sx[j] + nx, sy[j] + ny); }
    else ctx.lineTo(sx[j] + nx, sy[j] + ny);
  };

  gsap.ticker.add(() => {
    if (!awake) return;
    const now = performance.now();
    if (dirty && now - lastSample > 60) { dirty = false; lastSample = now; sample(); }

    const r = gsap.ticker.deltaRatio(60);
    const k = 1 - Math.pow(1 - FOLLOW, r), kc = 1 - Math.pow(1 - FLOW, r), kt = 1 - Math.pow(1 - TINT, r);

    // Chain: each point eases toward the one ahead, then is held within SEG of it.
    px[0] = pos.x; py[0] = pos.y;
    let spread = 0, length = 0;
    for (let i = 1; i < N; i++) {
      px[i] += (px[i - 1] - px[i]) * k;
      py[i] += (py[i - 1] - py[i]) * k;
      let dx = px[i] - px[i - 1], dy = py[i] - py[i - 1];
      const d = Math.hypot(dx, dy);
      if (d > SEG) { dx *= SEG / d; dy *= SEG / d; px[i] = px[i - 1] + dx; py[i] = py[i - 1] + dy; }
      length += Math.min(d, SEG);
      spread = Math.max(spread, Math.abs(px[i] - pos.x) + Math.abs(py[i] - pos.y));
    }

    // Colour: the first point eases toward the section, every other point toward the one ahead of it.
    for (let c = 0; c < 3; c++) {
      head[c] += (tHead[c] - head[c]) * kt; tip[c] += (tTip[c] - tip[c]) * kt; ring[c] += (tRing[c] - ring[c]) * kt;
      for (let i = N - 1; i > 0; i--) {
        const j = i * 3 + c, h = j - 3;
        head[j] += (head[h] - head[j]) * kc; tip[j] += (tip[h] - tip[j]) * kc; ring[j] += (ring[h] - ring[j]) * kc;
      }
    }

    // Head width follows the cursor state: full over text and space, slimmer behind a label, gone in a field.
    const cl = host.classList;
    const want = cl.contains('is-text') ? 0 : cl.contains('is-label') ? 7 : cl.contains('is-link') ? 9 : 11;
    width += (want - width) * kt;

    if (spread < 0.5) {
      // Settled into the dot: clear once and sleep until the pointer moves again.
      for (let i = 1; i < N; i++) { px[i] = pos.x; py[i] = pos.y; }
      if (drawn) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); drawn = false; }
      if (!dirty) awake = false;
      return;
    }

    // Catmull-Rom through the chain, so turns stay round instead of kinked.
    let m = 0;
    for (let i = 0; i < N - 1; i++) {
      const i0 = Math.max(i - 1, 0), i2 = i + 1, i3 = Math.min(i + 2, N - 1);
      for (let s = 0; s < SUB; s++) {
        const t = s / SUB, t2 = t * t, t3 = t2 * t;
        const a = -0.5 * t3 + t2 - 0.5 * t, b = 1.5 * t3 - 2.5 * t2 + 1, c = -1.5 * t3 + 2 * t2 + 0.5 * t, d = 0.5 * t3 - 0.5 * t2;
        sx[m] = a * px[i0] + b * px[i] + c * px[i2] + d * px[i3];
        sy[m] = a * py[i0] + b * py[i] + c * py[i2] + d * py[i3];
        m++;
      }
    }
    sx[m] = px[N - 1]; sy[m] = py[N - 1]; m++;

    // A liquid keeps its volume: the longer the tail, the slimmer it runs.
    const body = width * Math.min(1, Math.max(0.74, 1.1 - length / 600));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    ctx.lineCap = 'round';
    drawn = true;
    if (body < 0.2) return;

    for (let j = 0; j < m; j++) { const t = j / (m - 1); w[j] = body * Math.pow(1 - t, 1.35); }

    // Halo: one soft, wider outline of the whole tail filled in a single pass, so it never doubles up where the
    // tail crosses itself. It gives the body a wet, glowing edge without a blur filter.
    ctx.beginPath();
    for (let j = 0; j < m; j++) halo(j, 1);
    for (let j = m - 1; j >= 0; j--) halo(j, -1);
    {
      // Round cap around the head, swinging through the side that faces away from the tail.
      let nx = sy[0] - sy[1], ny = sx[1] - sx[0];
      const l = Math.hypot(nx, ny) || 1, r = w[0] * 0.85 + 2.5;
      nx /= l; ny /= l;
      const from = Math.atan2(-ny, -nx), mid = from + Math.PI / 2;
      const fx = sx[0] - sx[1], fy = sy[0] - sy[1];
      ctx.arc(sx[0], sy[0], r, from, from + Math.PI, Math.cos(mid) * fx + Math.sin(mid) * fy < 0);
    }
    ctx.closePath();
    ctx.fillStyle = `rgb(${head[0] | 0} ${head[1] | 0} ${head[2] | 0} / 0.14)`;
    ctx.fill();

    // Ring first, then body on top, so neighbouring segments never cut into each other's outline.
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < m - 1; j++) {
        const lw = w[j] + (pass === 0 ? RING * 2 : 0);
        if (w[j] < 0.25) break;
        const t = j / (m - 1), f = j / SUB, i = Math.min(N - 1, Math.round(f)) * 3;
        if (pass === 0) ctx.strokeStyle = css(ring, i);
        else {
          // Head colour along the front, easing into the section's softer --lagoon toward the tip.
          const e = t * t * (3 - 2 * t);
          ctx.strokeStyle = `rgb(${(head[i] + (tip[i] - head[i]) * e) | 0} ${(head[i + 1] + (tip[i + 1] - head[i + 1]) * e) | 0} ${(head[i + 2] + (tip[i + 2] - head[i + 2]) * e) | 0})`;
        }
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(sx[j], sy[j]);
        ctx.lineTo(sx[j + 1], sy[j + 1]);
        ctx.stroke();
      }
    }
  });
}
