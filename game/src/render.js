// render.js — paints the lamp room.
//
// Everything is drawn, nothing is loaded: the dusk sky, the sea, the brass
// lamp, the people. One canvas, 1280x800. The top is the room, the middle
// is the talking, the bottom is Lina's satchel. A fixed seed keeps the
// texture speckles identical every run, so two screenshots of the same
// state are the same picture.

import { SCENE_W, SCENE_H, WALK_Y } from './state.js';
import { HOTSPOTS, nextStep } from './world.js';
import { currentLine } from './dialogue.js';
import { timeToDawn } from './state.js';

// Deterministic speckles for the plaster and the wood: same seed, same wall.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261206);
const SPECKLES = Array.from({ length: 260 }, () => ({
  x: rng() * SCENE_W,
  y: rng() * 460,
  r: 0.6 + rng() * 1.8,
  a: 0.04 + rng() * 0.08,
}));
const PLANKS = Array.from({ length: 12 }, (_, i) => ({ y: 470 + i * 11, wob: (rng() - 0.5) * 3 }));

const DUSK_TOP = '#1c2340';
const DUSK_MID = '#4a3a63';
const DUSK_LOW = '#8a5570';
const DAWN_TOP = '#2c4a6e';
const DAWN_MID = '#d98a4a';
const DAWN_LOW = '#f2c078';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export function render(ctx, G, t) {
  const s = G.state;
  const lit = s.flags.lampLit;
  const dawn = s.screen === 'won';

  // --- sky through the window, and the room walls ---
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  if (dawn) {
    sky.addColorStop(0, DAWN_TOP);
    sky.addColorStop(0.55, DAWN_MID);
    sky.addColorStop(1, DAWN_LOW);
  } else {
    sky.addColorStop(0, DUSK_TOP);
    sky.addColorStop(0.55, DUSK_MID);
    sky.addColorStop(1, DUSK_LOW);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, 460);

  // plaster speckles
  ctx.fillStyle = '#ffffff';
  for (const p of SPECKLES) {
    ctx.globalAlpha = p.a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- window: the sea, the fog, the Bahari ---
  drawWindow(ctx, s, dawn, t);

  // --- floor ---
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(0, 460, SCENE_W, 140);
  ctx.fillStyle = '#6b4a30';
  for (const p of PLANKS) {
    ctx.fillRect(0, p.y + p.wob, SCENE_W, 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 460, SCENE_W, 10);

  drawRoomDressing(ctx, s, t);
  drawDrawer(ctx, s);
  drawTable(ctx, s);
  drawHook(ctx, s);
  drawLamp(ctx, s, t);
  drawOilAndCat(ctx, s, t);
  drawGrandpa(ctx, s, t);
  drawLina(ctx, s, t);
  drawHotspotGlints(ctx, G, t);
  drawHotspotLabels(ctx, G);

  // --- the lamp's light, when it burns ---
  if (lit) {
    const glow = ctx.createRadialGradient(665, 285, 20, 665, 285, 520);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 190, 90, 0.18)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SCENE_W, 600);
    // beams out of the window
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(1085, 240);
    ctx.lineTo(1280, 120);
    ctx.lineTo(1280, 380);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawDialogueBar(ctx, G);
  drawSatchel(ctx, G);
  drawTopBar(ctx, G);
  drawCursorLabel(ctx, G);
  if (dawn) drawWinPanel(ctx, s);
}

function drawRoomDressing(ctx, s, t) {
  // The wall between the door hook and the lamp was bare plaster, and the
  // floor in front of the cat was bare boards — the middle of the room felt
  // empty in the screenshots. Three quiet things fill it, all flat like the
  // rest of the room: a framed sea chart, a ship's lantern hanging by the
  // window, and a rug Kopi can sit on. None of them is a hotspot; they are
  // just the room, so they are painted before the furniture goes on top.

  // --- the sea chart, framed, on the wall ---
  ctx.fillStyle = '#3a2a1a';
  rr(ctx, 420, 110, 150, 140, 4);
  ctx.fill();
  ctx.fillStyle = '#c9b48a';
  ctx.fillRect(428, 118, 134, 124);
  // a bay, a dotted course, and the X where the rocks are
  ctx.strokeStyle = '#6b4a30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(432, 220);
  ctx.quadraticCurveTo(470, 190, 488, 205);
  ctx.quadraticCurveTo(510, 220, 540, 180);
  ctx.lineTo(558, 160);
  ctx.stroke();
  ctx.strokeStyle = '#8a2f22';
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(440, 140);
  ctx.lineTo(545, 215);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#8a2f22';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('×', 542, 220);
  // a little ship on the course
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.moveTo(486, 168);
  ctx.lineTo(498, 168);
  ctx.lineTo(494, 176);
  ctx.lineTo(490, 176);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(491, 156, 2, 12);
  ctx.beginPath();
  ctx.moveTo(493, 156);
  ctx.lineTo(503, 164);
  ctx.lineTo(493, 164);
  ctx.closePath();
  ctx.fill();

  // --- the ship's lantern, hanging unlit by the window ---
  // It hangs, it does not burn: the great lamp is the only light in this
  // room, and nothing else should pretend to be one.
  ctx.strokeStyle = '#2c2115';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(800, 0);
  ctx.lineTo(800, 108);
  ctx.stroke();
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath();
  ctx.moveTo(788, 112);
  ctx.lineTo(812, 112);
  ctx.lineTo(806, 104);
  ctx.lineTo(794, 104);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(216, 207, 168, 0.75)';
  ctx.fillRect(788, 112, 24, 40);
  ctx.strokeStyle = '#6b5220';
  ctx.lineWidth = 3;
  ctx.strokeRect(788, 112, 24, 40);
  ctx.fillStyle = '#8a6d2f';
  ctx.fillRect(784, 152, 32, 6);
  ctx.beginPath();
  ctx.arc(800, 108, 4, 0, Math.PI * 2);
  ctx.fill();

  // --- the rug: Kopi sits on it, Lina walks over it ---
  ctx.fillStyle = '#6e2f26';
  rr(ctx, 530, 545, 390, 53, 6);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  rr(ctx, 538, 551, 374, 41, 4);
  ctx.stroke();
  // a row of small diamonds down the middle
  ctx.fillStyle = '#c9a227';
  for (let i = 0; i < 5; i++) {
    const dx = 590 + i * 70;
    ctx.beginPath();
    ctx.moveTo(dx, 563);
    ctx.lineTo(dx + 8, 571);
    ctx.lineTo(dx, 579);
    ctx.lineTo(dx - 8, 571);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWindow(ctx, s, dawn, t) {
  // frame
  ctx.fillStyle = '#3a2a1a';
  rr(ctx, 940, 70, 290, 340, 60);
  ctx.fill();
  // glass: sea and sky
  const sea = ctx.createLinearGradient(0, 90, 0, 390);
  if (dawn) {
    sea.addColorStop(0, '#e8a75e');
    sea.addColorStop(0.45, '#7e9bb5');
    sea.addColorStop(1, '#274b63');
  } else {
    sea.addColorStop(0, '#3a2f5e');
    sea.addColorStop(0.45, '#2c3a5e');
    sea.addColorStop(1, '#1d2f45');
  }
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(955, 390);
  ctx.lineTo(955, 150);
  ctx.quadraticCurveTo(1085, 60, 1215, 150);
  ctx.lineTo(1215, 390);
  ctx.closePath();
  ctx.fill();
  // horizon + ship lights: the Bahari creeps closer as Lina acts
  const shipX = 1000 + Math.min(140, s.actions * 16);
  const shipY = 330 - Math.min(30, s.actions * 3);
  ctx.fillStyle = dawn ? '#ffd98a' : '#ffe9a8';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 4, 0, Math.PI * 2);
  ctx.arc(shipX + 18, shipY, 3, 0, Math.PI * 2);
  ctx.arc(shipX + 36, shipY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.fillRect(shipX - 8, shipY + 4, 56, 7);
  // fog bands
  ctx.fillStyle = dawn ? 'rgba(242, 192, 120, 0.25)' : 'rgba(190, 170, 210, 0.22)';
  for (let i = 0; i < 3; i++) {
    const fy = 250 + i * 42 + Math.sin(t / 2400 + i) * 4;
    rr(ctx, 950, fy, 270, 16, 8);
    ctx.fill();
  }
  // mullions
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(1080, 80, 10, 320);
  ctx.fillRect(950, 230, 260, 10);
}

function drawDrawer(ctx, s) {
  ctx.fillStyle = '#4c3420';
  rr(ctx, 80, 320, 210, 240, 8);
  ctx.fill();
  ctx.fillStyle = '#5d4128';
  rr(ctx, 92, 332, 186, 96, 6);
  ctx.fill();
  ctx.fillStyle = '#6b4c2e';
  rr(ctx, 92, 440, 186, 104, 6);
  ctx.fill();
  // brass handles
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(185, 380, 9, 0, Math.PI * 2);
  ctx.arc(185, 492, 9, 0, Math.PI * 2);
  ctx.fill();
  // the open drawer shows the oilcloth where the wick was
  if (s.flags.drawerOpen) {
    ctx.fillStyle = '#2c2115';
    rr(ctx, 100, 448, 170, 88, 6);
    ctx.fill();
    if (!s.flags.wickTaken) {
      ctx.fillStyle = '#cbb98a';
      rr(ctx, 130, 480, 110, 26, 6);
      ctx.fill();
    }
  }
  // lock plate
  if (!s.flags.drawerOpen) {
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(176, 432, 18, 22);
  }
}

function drawTable(ctx, s) {
  ctx.fillStyle = '#4c3420';
  ctx.fillRect(330, 470, 190, 14);
  ctx.fillRect(345, 484, 12, 76);
  ctx.fillRect(493, 484, 12, 76);
  // matches, until taken
  if (!s.flags.matchesTaken) {
    ctx.fillStyle = '#a33327';
    rr(ctx, 415, 448, 44, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(415, 448, 44, 7);
    ctx.fillStyle = '#3a2a1a';
    ctx.font = '11px Georgia, serif';
    ctx.fillText('MATCHES', 421, 464);
  }
  // a chipped mug, for the room to feel lived in
  ctx.fillStyle = '#7e9bb5';
  ctx.fillRect(480, 446, 26, 24);
}

function drawHook(ctx, s) {
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(350, 195, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(348, 195, 4, 18);
  if (!s.flags.keyTaken) {
    // the brass key, hanging
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(350, 228, 9, 0, Math.PI * 2);
    ctx.moveTo(350, 237);
    ctx.lineTo(350, 262);
    ctx.moveTo(350, 252);
    ctx.lineTo(358, 252);
    ctx.moveTo(350, 260);
    ctx.lineTo(358, 260);
    ctx.stroke();
  }
}

function drawLamp(ctx, s, t) {
  // the great lamp: brass stand, glass house, the focal point of the room
  const flick = s.flags.lampLit ? 0.9 + Math.sin(t / 130) * 0.08 : 1;
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(625, 440, 80, 20); // base
  ctx.fillStyle = '#8a6d2f';
  ctx.fillRect(648, 360, 34, 82); // stand
  ctx.fillStyle = '#a8842f';
  ctx.beginPath();
  ctx.moveTo(600, 380);
  ctx.lineTo(730, 380);
  ctx.lineTo(710, 200);
  ctx.lineTo(620, 200);
  ctx.closePath();
  ctx.fill();
  // glass
  ctx.fillStyle = s.flags.lampLit ? `rgba(255, 214, 130, ${0.85 * flick})` : 'rgba(150, 170, 195, 0.35)';
  ctx.beginPath();
  ctx.moveTo(622, 370);
  ctx.lineTo(708, 370);
  ctx.lineTo(694, 215);
  ctx.lineTo(636, 215);
  ctx.closePath();
  ctx.fill();
  // frame bars + cap
  ctx.strokeStyle = '#6b5220';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(665, 200);
  ctx.lineTo(665, 380);
  ctx.moveTo(622, 370);
  ctx.lineTo(708, 370);
  ctx.stroke();
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath();
  ctx.moveTo(615, 205);
  ctx.lineTo(715, 205);
  ctx.lineTo(690, 175);
  ctx.lineTo(640, 175);
  ctx.closePath();
  ctx.fill();
  // the flame, once lit
  if (s.flags.lampLit) {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(665, 300, 16 * flick, 34 * flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.ellipse(665, 312, 9, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.flags.wickFitted) {
    // the wick waits, pale and dry
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(665, 330);
    ctx.lineTo(665, 300);
    ctx.stroke();
  }
}

function drawOilAndCat(ctx, s, t) {
  // the oil can, half hidden until Kopi moves
  if (s.flags.catPetted || !s.flags.oilTaken) {
    const canX = 812;
    ctx.fillStyle = '#7a1f1f';
    rr(ctx, canX, 512, 46, 44, 6);
    ctx.fill();
    ctx.fillStyle = '#5d1818';
    ctx.fillRect(canX + 34, 500, 22, 10);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(canX + 8, 506, 30, 6);
  }
  // Kopi: curled on the can first, then sitting beside it, always watching
  const catX = s.flags.catPetted ? 878 : 838;
  const catY = s.flags.catPetted ? 540 : 522;
  ctx.fillStyle = '#3b3b46';
  ctx.beginPath();
  if (s.flags.catPetted) {
    ctx.ellipse(catX, catY, 26, 18, 0, 0, Math.PI * 2); // body, sitting
    ctx.arc(catX - 4, catY - 22, 13, 0, Math.PI * 2); // head
    ctx.beginPath();
    ctx.moveTo(catX - 14, catY - 30);
    ctx.lineTo(catX - 10, catY - 42);
    ctx.lineTo(catX - 4, catY - 31);
    ctx.moveTo(catX + 4, catY - 31);
    ctx.lineTo(catX + 8, catY - 42);
    ctx.lineTo(catX + 12, catY - 30);
    ctx.fill();
  } else {
    ctx.ellipse(catX, catY, 34, 16, 0, 0, Math.PI * 2); // curled asleep
    ctx.arc(catX - 26, catY - 6, 11, 0, Math.PI * 2); // head tucked
    ctx.beginPath();
    ctx.moveTo(catX - 34, catY - 14);
    ctx.lineTo(catX - 32, catY - 24);
    ctx.lineTo(catX - 26, catY - 15);
    ctx.fill();
  }
  ctx.fill();
  // tail, slow sway
  ctx.strokeStyle = '#3b3b46';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(catX + 24, catY + 8);
  ctx.quadraticCurveTo(catX + 44, catY + 2 + Math.sin(t / 700) * 4, catX + 40, catY - 14);
  ctx.stroke();
  // eyes: closed while asleep, green slits once awake
  if (s.flags.catPetted) {
    ctx.fillStyle = '#9fd67a';
    ctx.beginPath();
    ctx.arc(catX - 8, catY - 23, 2.4, 0, Math.PI * 2);
    ctx.arc(catX, catY - 23, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGrandpa(ctx, s, t) {
  // dozing in his armchair under the window, cap low, beard white
  const gx = 1080;
  ctx.fillStyle = '#5d3a22';
  rr(ctx, gx - 62, 470, 124, 90, 14);
  ctx.fill();
  ctx.fillStyle = '#6b4527';
  rr(ctx, gx - 62, 470, 124, 34, 14);
  ctx.fill();
  // head + cap
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(gx, 452, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3a28';
  ctx.beginPath();
  ctx.arc(gx, 442, 25, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(gx - 26, 438, 52, 7);
  // beard
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.moveTo(gx - 20, 458);
  ctx.quadraticCurveTo(gx, 500, gx + 20, 458);
  ctx.quadraticCurveTo(gx, 472, gx - 20, 458);
  ctx.fill();
  // eyes: closed while dozing, open once the lamp burns
  if (s.flags.lampLit) {
    ctx.fillStyle = '#2c2115';
    ctx.beginPath();
    ctx.arc(gx - 9, 450, 2.6, 0, Math.PI * 2);
    ctx.arc(gx + 9, 450, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2115';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, 462, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#2c2115';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - 13, 450);
    ctx.lineTo(gx - 5, 450);
    ctx.moveTo(gx + 5, 450);
    ctx.lineTo(gx + 13, 450);
    ctx.stroke();
    // a sleepy "z" drifting up
    const zy = 420 - ((t / 1400) % 40);
    ctx.fillStyle = `rgba(220, 210, 190, ${0.7 - ((t / 1400) % 40) / 55})`;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('z', gx + 26, zy);
  }
}

function drawLina(ctx, s, t) {
  const l = s.lina;
  const bob = l.walking ? Math.sin(t / 110) * 2.5 : Math.sin(t / 900) * 1;
  const x = l.x;
  const y = l.y + bob * 0.3;
  // cloak: deep teal, readable by silhouette
  ctx.fillStyle = '#1f6f6b';
  ctx.beginPath();
  ctx.moveTo(x - 16, y);
  ctx.lineTo(x - 11, y - 62);
  ctx.lineTo(x + 11, y - 62);
  ctx.lineTo(x + 16, y);
  ctx.closePath();
  ctx.fill();
  // legs, stepping while she walks
  ctx.strokeStyle = '#2c2115';
  ctx.lineWidth = 5;
  const swing = l.walking ? Math.sin(t / 110) * 9 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 4);
  ctx.lineTo(x - 6 + swing, y + 2);
  ctx.moveTo(x + 4, y - 4);
  ctx.lineTo(x + 6 - swing, y + 2);
  ctx.stroke();
  // head + hair
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x, y - 74, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(x, y - 77, 13.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 14, y - 80, 7, 22);
  // the red scarf — the one bright thing on her, so she reads at a glance
  ctx.strokeStyle = '#b3271e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 60);
  ctx.quadraticCurveTo(x - 26 - l.facing * 4, y - 56 + Math.sin(t / 500) * 3, x - 34, y - 48);
  ctx.stroke();
  ctx.fillStyle = '#b3271e';
  ctx.fillRect(x - 12, y - 63, 24, 7);
}

function drawHotspotGlints(ctx, G, t) {
  const s = G.state;
  for (const h of HOTSPOTS) {
    if (h.hidden && h.hidden(G)) continue;
    const pulse = 0.55 + Math.sin(t / 600 + h.x) * 0.3;
    const isHover = s.hover === h.id;
    ctx.save();
    ctx.globalAlpha = isHover ? 1 : pulse;
    // a small four-point star, so a hotspot reads as usable, not decoration.
    // Each star sits ON the thing it marks (h.gx/h.gy): the old rule hung it
    // above the hotspot's centre, which left stars floating in bare wall on
    // the key, the matches, and the cat.
    const gx = h.gx ?? h.x;
    const gy = h.gy ?? (h.y - h.r * 0.72);
    const r = isHover ? 11 : 8;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(gx, gy - r);
    ctx.quadraticCurveTo(gx, gy, gx + r, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy + r);
    ctx.quadraticCurveTo(gx, gy, gx - r, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy - r);
    ctx.fill();
    if (isHover) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawHotspotLabels(ctx, G) {
  // Every usable thing wears its name in plain sight — a new player
  // should read the room like a map, not guess what the shapes are. The
  // label sits on the far side of the glint star from the thing it names:
  // below the star when the star is high in the room, above it when the
  // star is low, so the pill never covers the thing itself.
  const s = G.state;
  ctx.font = '12px Georgia, serif';
  for (const h of HOTSPOTS) {
    if (h.hidden && h.hidden(G)) continue;
    const gx = h.gx ?? h.x;
    const gy = h.gy ?? (h.y - h.r * 0.72);
    const ly = gy + (gy < 400 ? 22 : -22);
    const w = ctx.measureText(h.name).width + 14;
    const isHover = s.hover === h.id;
    ctx.fillStyle = isHover ? 'rgba(16, 12, 20, 0.94)' : 'rgba(16, 12, 20, 0.72)';
    rr(ctx, gx - w / 2, ly - 9, w, 18, 9);
    ctx.fill();
    if (isHover) {
      ctx.strokeStyle = '#e8c85a';
      ctx.lineWidth = 1.5;
      rr(ctx, gx - w / 2, ly - 9, w, 18, 9);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(h.name, gx, ly + 4);
    ctx.textAlign = 'left';
  }
}

function drawDialogueBar(ctx, G) {
  const s = G.state;
  const line = currentLine(s);
  ctx.fillStyle = 'rgba(16, 12, 20, 0.88)';
  rr(ctx, 40, 605, 1200, 92, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 1.5;
  rr(ctx, 40, 605, 1200, 92, 12);
  ctx.stroke();
  if (!line) {
    // No one is talking — so the bar explains instead. Hovering a hotspot
    // reads it out (name + what it is for); a held-up item reads its
    // description; otherwise the bar says what to do next, so the goal is
    // never lost just because the player clicked past Grandpa's first line.
    if (s.hover) {
      const h = HOTSPOTS.find((hh) => hh.id === s.hover);
      if (h) {
        ctx.fillStyle = '#e8c85a';
        ctx.font = 'bold 16px Georgia, serif';
        ctx.fillText(h.name, 64, 636);
        ctx.fillStyle = '#f2ead8';
        ctx.font = '19px Georgia, serif';
        const lines = wrapText(ctx, h.blurb, 1150);
        lines.forEach((ln, i) => ctx.fillText(ln, 64, 664 + i * 24));
        return;
      }
    }
    if (s.selected) {
      const item = s.inventory.find((it) => it.id === s.selected);
      if (item) {
        ctx.fillStyle = '#e8c85a';
        ctx.font = 'bold 16px Georgia, serif';
        ctx.fillText(item.name, 64, 636);
        ctx.fillStyle = '#f2ead8';
        ctx.font = '19px Georgia, serif';
        const lines = wrapText(ctx, item.desc, 1150);
        lines.forEach((ln, i) => ctx.fillText(ln, 64, 664 + i * 24));
        return;
      }
    }
    ctx.fillStyle = '#e8c85a';
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillText(`Next: ${nextStep(G)}`, 64, 640);
    ctx.fillStyle = '#9a8a70';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Click a glowing spot to walk over — hover it to see what it is · M mutes the sound · R starts again', 64, 668);
    return;
  }
  ctx.fillStyle = '#e8c85a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(line.speaker, 64, 636);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '19px Georgia, serif';
  const lines = wrapText(ctx, line.text, 1150);
  lines.forEach((ln, i) => ctx.fillText(ln, 64, 664 + i * 24));
}

const ITEM_DRAW = {
  note(ctx, x, y) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x + 14, y + 12, 36, 44);
    ctx.strokeStyle = '#8a7a55';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 20, y + 24);
    ctx.lineTo(x + 44, y + 24);
    ctx.moveTo(x + 20, y + 33);
    ctx.lineTo(x + 44, y + 33);
    ctx.moveTo(x + 20, y + 42);
    ctx.lineTo(x + 36, y + 42);
    ctx.stroke();
  },
  watch(ctx, x, y) {
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(x + 32, y + 34, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.arc(x + 32, y + 34, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2115';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 32, y + 34);
    ctx.lineTo(x + 32, y + 22);
    ctx.moveTo(x + 32, y + 34);
    ctx.lineTo(x + 41, y + 38);
    ctx.stroke();
  },
  oil(ctx, x, y) {
    ctx.fillStyle = '#7a1f1f';
    rr(ctx, x + 16, y + 18, 32, 32, 5);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(x + 22, y + 26, 20, 5);
  },
  key(ctx, x, y) {
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 32, y + 26, 8, 0, Math.PI * 2);
    ctx.moveTo(x + 32, y + 34);
    ctx.lineTo(x + 32, y + 54);
    ctx.moveTo(x + 32, y + 46);
    ctx.lineTo(x + 39, y + 46);
    ctx.stroke();
  },
  wick(ctx, x, y) {
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 32, y + 34, 13, 0, Math.PI * 2);
    ctx.arc(x + 32, y + 34, 6, 0, Math.PI * 2);
    ctx.stroke();
  },
  matches(ctx, x, y) {
    ctx.fillStyle = '#a33327';
    rr(ctx, x + 14, y + 22, 36, 24, 3);
    ctx.fill();
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(x + 14, y + 22, 36, 8);
  },
};

function drawSatchel(ctx, G) {
  const s = G.state;
  ctx.fillStyle = '#241a12';
  rr(ctx, 40, 705, 1200, 88, 12);
  ctx.fill();
  ctx.strokeStyle = '#5d4128';
  ctx.lineWidth = 1.5;
  rr(ctx, 40, 705, 1200, 88, 12);
  ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('SATCHEL', 60, 730);
  ctx.fillStyle = '#9a8a70';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('click an item to read what it is for', 60, 752);
  s.inventory.forEach((item, i) => {
    const x = 330 + i * 84;
    const y = 710;
    const selected = s.selected === item.id;
    ctx.fillStyle = selected ? '#3a2c14' : '#171008';
    rr(ctx, x, y, 68, 60, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8c85a' : '#5d4128';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    rr(ctx, x, y, 68, 60, 8);
    ctx.stroke();
    const draw = ITEM_DRAW[item.id];
    if (draw) draw(ctx, x, y - 4);
    // the name sits just under its slot, inside the strip, so it is never cut
    ctx.fillStyle = selected ? '#ffe9a8' : '#cbb98a';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, x + 34, y + 74);
    ctx.textAlign = 'left';
  });
  // the watch's time, small, at the right end
  ctx.fillStyle = '#cbb98a';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(timeToDawn(s), 1216, 740);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(s.muted ? 'sound off (M)' : 'sound on (M)', 1216, 762);
  ctx.textAlign = 'left';
}

function drawTopBar(ctx, G) {
  // the win banner takes the top of the screen instead, once the lamp burns
  const s = G.state;
  if (s.screen === 'won') return;
  // three lines now: the title, the goal, and the next step — the
  // objective stays in view at all times, never only in a line of
  // dialogue the player might have skipped. The pill ends at y98, above
  // the sea chart (y110) and clear of the hanging lantern.
  ctx.fillStyle = 'rgba(16, 12, 20, 0.72)';
  rr(ctx, 40, 12, 560, 86, 10);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Tanjung Senja — the keeper’s last light', 56, 35);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('Goal: light the lamp before dawn', 56, 58);
  ctx.fillText(`Next: ${nextStep(G)}`, 56, 81);
  ctx.fillStyle = '#cbb98a';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(s.flags.lampLit ? 'The lamp burns' : 'The lamp is dark', 1224, 35);
  ctx.textAlign = 'left';
}

function drawCursorLabel(ctx, G) {
  const s = G.state;
  if (!s.mouse.inside) return;
  let label = null;
  if (s.hover) {
    const h = HOTSPOTS.find((hh) => hh.id === s.hover);
    if (h) label = h.verb(G);
  } else if (s.selected) {
    label = 'Put it away';
  }
  if (!label) return;
  ctx.font = '14px Georgia, serif';
  const w = ctx.measureText(label).width + 20;
  const x = Math.min(s.mouse.x + 14, SCENE_W - w - 8);
  const y = Math.max(8, s.mouse.y - 30);
  ctx.fillStyle = 'rgba(16, 12, 20, 0.9)';
  rr(ctx, x, y, w, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, x + 10, y + 18);
}

function drawWinPanel(ctx, s) {
  // a slim banner across the very top, so the lit lamp stays visible
  // below it — the win is about the lamp, and the picture should show it.
  ctx.fillStyle = 'rgba(20, 14, 8, 0.4)';
  ctx.fillRect(0, 0, SCENE_W, 600);
  ctx.fillStyle = 'rgba(16, 12, 20, 0.92)';
  rr(ctx, 300, 10, 680, 62, 14);
  ctx.fill();
  ctx.strokeStyle = '#e8c85a';
  ctx.lineWidth = 2;
  rr(ctx, 300, 10, 680, 62, 14);
  ctx.stroke();
  ctx.fillStyle = '#e8c85a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The lamp burns again', 640, 38);
  ctx.fillStyle = '#f2ead8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Dawn breaks over Tanjung Senja — the Bahari slides safe into the harbour. Press R to play again.', 640, 60);
  ctx.textAlign = 'left';
}
