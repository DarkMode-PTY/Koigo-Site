import { ICONS, METAL, PATHS } from './art.js';
import { s, h } from './dom.js';
let n = 0;
function art(b, ink, dark, light) {
  const cut = (dx, dy, color, o = 1) => {
    const i = ICONS[b.art];
    if (Object.hasOwn(ICONS, b.art)) return s('g', { opacity: o, transform: `translate(${30.8 + dx} ${30.8 + dy}) scale(1.6)` }, (i.f ?? []).map((d) => s('path', { d, fill: color })), (i.s ?? []).map((d) => s('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })), (i.c ?? []).map(([cx, cy, r]) => s('circle', { cx, cy, r, fill: 'none', stroke: color, 'stroke-width': 2.2 })));
    const len = [...(b.art ?? '')].length, size = len <= 1 ? 40 : len === 2 ? 26 : 17, t = s('text', { opacity: o, x: 50 + dx, y: 50 + size * 0.36 + dy, 'font-size': size, 'font-family': 'Zen', 'font-weight': 900, 'text-anchor': 'middle', fill: color });
    t.textContent = b.art ?? ''; return t;
  };
  return [cut(-0.7, -1, dark, 0.75), cut(0.7, 1.1, light, 0.8), cut(0, 0, ink)];
}
export function face(b) {
  const id = 'b' + ++n, [light, mid, dark, , ink] = METAL[b.metal] ?? METAL.gold, d = PATHS[b.shape] ?? PATHS.coin, stop = (offset, c, o) => s('stop', { offset, 'stop-color': c, 'stop-opacity': o });
  const ring = (k, fill) => s('g', { transform: `translate(50 50) scale(${k}) translate(-50 -50)` }, s('path', { d, fill }));
  return s('svg', { viewBox: '0 0 100 100' }, s('defs', {},
    s('linearGradient', { id: id + 'a', x1: 0.1, y1: 0, x2: 0.9, y2: 1 }, stop(0, light), stop(0.45, mid), stop(1, dark)),
    s('linearGradient', { id: id + 'b', x1: 0.1, y1: 0, x2: 0.9, y2: 1 }, stop(0, dark), stop(0.55, mid), stop(1, light)),
    s('radialGradient', { id: id + 'c', cx: 0.36, cy: 0.28, r: 0.85 }, stop(0, light, 0.95), stop(0.42, mid), stop(1, dark))),
    ring(1, `url(#${id}a)`), ring(0.9, `url(#${id}b)`), ring(0.84, `url(#${id}c)`), art(b, ink, dark, light));
}
/** The same trick as in the app: thin slices stacked in depth, which the browser turns as one solid piece. */
export function badge3d(b, big) {
  const [, , mid, edge] = METAL[b.metal] ?? METAL.gold, deep = big ? 9 : 5.5, body = h('div'), el = h('div', { class: 'badge' + (big ? ' big' : '') }, body), LAYERS = 9;
  for (let i = 0; i < LAYERS; i++) { const x = s('svg', { viewBox: '0 0 100 100' }, s('path', { d: PATHS[b.shape] ?? PATHS.coin, fill: i % 2 ? edge : mid })); x.style.transform = `translateZ(${deep * ((2 * i) / (LAYERS - 1) - 1)}px)`; body.append(x); }
  for (const back of [0, 1]) { const x = face(b); x.style.transform = `rotateY(${back * 180}deg) translateZ(${deep + 0.4}px)`; x.style.backfaceVisibility = 'hidden'; body.append(x); }
  let turn = 0, tilt = 0, speed = 0, held = null, t0 = performance.now() - Math.random() * 4000, shown = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = () => { body.style.transform = `rotateX(${tilt}deg) rotateY(${turn}deg)`; };
  const step = (t) => {
    if (!shown) return;
    if (!held) { const rest = Math.round(turn / 180) * 180 + (still.matches ? 0 : Math.sin((t - t0) / 1300) * 24); speed = speed * 0.92 + (rest - turn) * 0.012; turn += speed; tilt *= 0.9; }
    draw(); requestAnimationFrame(step);
  };
  new IntersectionObserver(([e]) => { const was = shown; shown = e.isIntersecting; if (shown && !was) requestAnimationFrame(step); }).observe(el);
  el.addEventListener('pointerdown', (e) => { held = [e.clientX, e.clientY, turn]; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!held) return; const next = held[2] + (e.clientX - held[0]) * 1.1; speed = next - turn; turn = next; tilt = Math.max(-28, Math.min(28, (held[1] - e.clientY) * 0.35)); });
  for (const x of ['pointerup', 'pointercancel']) el.addEventListener(x, (e) => { if (held && Math.abs(e.clientX - held[0]) < 4) speed = 15; held = null; });
  draw(); return el;
}
