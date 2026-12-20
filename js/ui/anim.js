// Animated pixel canvas: frame(t) returns a Pix; drawn at ~8 fps while the canvas is on screen.
import { draw } from '../art/pixel.js';
import { h } from './dom.js';

export function animCanvas(w, h_, frame, { fps = 8, cls = '' } = {}) {
  const c = h('canvas', { width: w, height: h_, class: 'pix ' + cls });
  const ctx = c.getContext('2d');
  let t = 0, last = 0, raf = 0;
  const paint = () => draw(ctx, frame(t));
  const loop = now => {
    if (!c.isConnected) { if (t > 0) return; } // stop once removed (first frame may run before insertion)
    if (now - last >= 1000 / fps) { last = now; paint(); t++; }
    raf = requestAnimationFrame(loop);
  };
  paint(); t++;
  if (!(typeof window !== 'undefined' && window.__noAnim)) raf = requestAnimationFrame(loop);
  c.stop = () => cancelAnimationFrame(raf);
  return c;
}
