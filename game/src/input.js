// input.js — mouse, touch and keys.
//
// Clicking is the whole game: a click on a hotspot walks Lina over, a
// click on a satchel slot picks an item up or puts it away, a click on a
// dialogue line hurries it along. Hovering a hotspot shows its verb beside
// the cursor, so the player always knows what a click will do.

import { hotspotAt, readItem } from './world.js';
import { clickDialogue } from './dialogue.js';
import { startWalk } from './walk.js';

// Satchel slots, laid out exactly as render.js draws them.
function slotAt(x, y) {
  if (y < 710 || y > 770) return -1;
  const i = Math.floor((x - 330) / 84);
  return i >= 0 && i < 8 ? i : -1;
}

export function attachInput(canvas, G) {
  const s = G.state;

  function toScene(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 800,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toScene(e);
    s.mouse.x = p.x;
    s.mouse.y = p.y;
    s.mouse.inside = true;
    const h = hotspotAt(G, p.x, p.y);
    s.hover = h ? h.id : null;
    canvas.style.cursor = h ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    s.mouse.inside = false;
    s.hover = null;
  });

  canvas.addEventListener('click', (e) => {
    const p = toScene(e);
    // Dialogue first: a click hurries the talking, never walks past it.
    if (clickDialogue(s)) return;
    // The satchel: pick an item up, or put it away.
    const slot = slotAt(p.x, p.y);
    if (slot >= 0 && slot < s.inventory.length) {
      const item = s.inventory[slot];
      if (s.selected === item.id) {
        s.selected = null;
      } else {
        s.selected = item.id;
        readItem(G, item.id);
      }
      G.sfx('click');
      return;
    }
    if (slot >= 0) return; // an empty slot: nothing to do
    // The room: walk to the hotspot, then do its thing.
    const h = hotspotAt(G, p.x, p.y);
    if (!h) {
      // Clicking bare floor just walks Lina over — she likes the exercise.
      startWalk(s, p.x, null);
      return;
    }
    G.sfx('click');
    startWalk(s, h.x, () => h.arrive(G));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      s.muted = !s.muted;
      G.setMuted(s.muted);
    }
    if ((e.key === 'r' || e.key === 'R') && s.screen === 'won') {
      G.restart();
    }
    if (e.key === 'Escape' && s.selected) s.selected = null;
  });
}
