// safaribar.js: Safari's bar folds away on an iPhone while you are in the garden.
//
// Safari makes its bar small only when a page is scrolled, and the garden fills the screen with nothing to scroll: it lies still and takes
// every finger for itself. So on an iPhone the page is a little taller than the screen, behind the garden, which stays where it is (html.iph,
// at the head of index.html). On the title page, or over a panel, a swipe up scrolls that bit by itself, and the bar goes. In the garden the
// fingers are refused to Safari, so while the bar is there the first one to set out upward (the thumb that walks, or the one that looks) is
// let through to it as well as doing what it does here. Once the bar is gone none is; and if it is fetched back (a tap at the top edge, or
// the keyboard) it all begins again.
//
// Only in Safari's tabs on an iPhone: an iPad and an Android phone have a real full screen, and from the Home Screen there is no bar.
import { onItsOwn } from './homescreen.js';

export function createBarFold() {
  if (!/iPhone|iPod/.test(navigator.userAgent) || onItsOwn()) return { here: false, on: false, start: () => false, move: () => false, end() {} };
  const root = document.documentElement, tall = document.createElement('i'), at = new Map(); let on = false, felt = 0, down = false;
  tall.id = 'tall'; document.body.appendChild(tall); root.classList.add('iph');
  // how high the screen would be without the bar tells whether it is there. When it is back the page goes to its top again, to have the way to go once more; but not from under a finger
  const look = () => { on = tall.offsetHeight - innerHeight > 8; if (on && scrollY > 4 && performance.now() - felt > (down ? 5000 : 600)) scrollTo(0, 0); }, soon = () => { for (const t of [0, 120, 350, 800]) setTimeout(look, t); };
  for (const e of ['resize', 'orientationchange', 'pageshow']) addEventListener(e, soon); if (window.visualViewport) visualViewport.addEventListener('resize', soon);
  for (const e of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(e, ev => { felt = performance.now(); down = ev.touches.length > 0; }, { capture: true, passive: true });
  soon(); setInterval(look, 1000);
  return {
    here: true, get on() { return on; },
    /** Fingers come down on the garden. True: do not refuse them yet, which way they set out decides. */
    start(e) { if (!on) return false; for (const t of e.changedTouches) at.set(t.identifier, { x: t.clientX, y: t.clientY }); return true; },
    /** They move. True: they are going up, and are Safari's as well. */
    move(e) {
      let up = false, other = false;
      for (const t of e.changedTouches) { const q = at.get(t.identifier); if (!q) { other = true; continue; } const x = t.clientX - q.x, y = t.clientY - q.y; if (q.up === undefined && (x || y)) q.up = y < 0 && -y > Math.abs(x) * 0.6; if (q.up) up = true; else other = true; }
      return up && !other;
    },
    /** They lift. A finger that was not refused would go on to be a click as well, so that is refused here. */
    end(e) { for (const t of e.changedTouches) if (at.delete(t.identifier) && e.type === 'touchend' && e.cancelable) e.preventDefault(); },
  };
}
