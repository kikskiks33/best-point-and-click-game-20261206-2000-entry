// world.js — the lamp room: its hotspots and what happens at each one.
//
// Every hotspot is a circle in the scene with a verb the cursor shows.
// Clicking one walks Lina over (walk.js) and then runs `arrive` here. The
// puzzle is a short chain told by the story, not a combination lock: oil,
// then wick, then flame — and the people in the room remember what you did.

import { hasItem, takeItem, tickWatch, useUpItem } from './state.js';

export const ITEMS = {
  note: { id: 'note', name: "Grandpa's note" },
  watch: { id: 'watch', name: 'Pocket watch' },
  oil: { id: 'oil', name: 'Oil can' },
  key: { id: 'key', name: 'Brass key' },
  wick: { id: 'wick', name: 'Spare wick' },
  matches: { id: 'matches', name: 'Matches' },
};

// G is the little context main.js hands around: { state, say, sfx }.
function say(G, speaker, text) {
  G.say(speaker, text);
}

export const HOTSPOTS = [
  {
    id: 'lamp',
    name: 'the great lamp',
    x: 665, y: 285, r: 105,
    gx: 665, gy: 205, // the star sits on the brass cap, not above the lamp
    verb: (G) => (G.state.selected ? `Use ${nameOf(G.state.selected)} on the lamp` : 'Look at the great lamp'),
    arrive(G) {
      const s = G.state;
      const held = s.selected;
      if (held === 'oil' && !s.flags.lampOiled) {
        s.flags.lampOiled = true;
        useUpItem(s, 'oil');
        tickWatch(s);
        G.sfx('pour');
        say(G, 'Lina', 'You pour the oil in, slow and steady. The lamp drinks it down.');
        return;
      }
      if (held === 'wick' && s.flags.lampOiled && !s.flags.wickFitted) {
        s.flags.wickFitted = true;
        useUpItem(s, 'wick');
        tickWatch(s);
        G.sfx('fit');
        say(G, 'Lina', 'The spare wick slides into place. It only needs a flame now.');
        return;
      }
      if (held === 'matches' && s.flags.lampOiled && s.flags.wickFitted) {
        s.flags.lampLit = true;
        s.screen = 'won';
        s.wonAt = s.actions + 1;
        useUpItem(s, 'matches');
        tickWatch(s);
        G.sfx('light');
        say(G, 'Lina', 'The match catches — and the great lamp wakes. Light pours out over the water like sunrise arriving early.');
        return;
      }
      if (held === 'matches') {
        say(G, 'Lina', 'Nothing to light yet. The lamp needs oil and a wick before a flame means anything.');
        return;
      }
      if (held === 'oil') {
        say(G, 'Lina', 'The lamp is already oiled. It wants a wick next — the drawer keeps the spare.');
        return;
      }
      if (held === 'wick') {
        say(G, 'Lina', 'The lamp has no oil in it yet. A dry wick burns down to nothing — oil first.');
        return;
      }
      if (held) {
        say(G, 'Lina', `That won't help the lamp. It wants oil, a wick, and a flame — in that order.`);
        return;
      }
      if (!s.flags.lampOiled) {
        say(G, 'Lina', 'The great lamp stands cold. Its glass is clean, its belly empty — it wants oil, a wick, and a flame, in that order.');
      } else if (!s.flags.wickFitted) {
        say(G, 'Lina', 'The lamp is oiled and waiting. The spare wick is in the drawer — the key hangs by the door.');
      } else {
        say(G, 'Lina', 'Oil in, wick in. One strike of a match and the whole bay will see us.');
      }
    },
  },
  {
    id: 'drawer',
    name: 'the drawer',
    x: 185, y: 445, r: 72,
    gx: 185, gy: 380, // on the brass handle of the top drawer
    verb: () => 'Open the drawer',
    arrive(G) {
      const s = G.state;
      if (!s.flags.drawerOpen) {
        if (s.selected === 'key') {
          s.flags.drawerOpen = true;
          useUpItem(s, 'key');
          tickWatch(s);
          G.sfx('unlock');
          say(G, 'Lina', 'The key turns with a soft click. Inside, wrapped in oilcloth: the spare wick.');
        } else {
          say(G, 'Lina', 'Locked tight. The brass key hangs on its hook by the door — Grandpa never locks anything he means to keep.');
        }
        return;
      }
      if (!s.flags.wickTaken) {
        s.flags.wickTaken = true;
        takeItem(s, ITEMS.wick);
        tickWatch(s);
        G.sfx('take');
        say(G, 'Lina', 'You take the spare wick, soft as a moth’s wing. The lamp will need this.');
        return;
      }
      say(G, 'Lina', 'Only dust now, and a spare bulb that has waited years for its turn.');
    },
  },
  {
    id: 'hook',
    name: 'the brass key',
    x: 350, y: 205, r: 42,
    gx: 350, gy: 200, // on the peg the key hangs from
    verb: () => 'Take the brass key',
    hidden: (G) => G.state.flags.keyTaken,
    arrive(G) {
      const s = G.state;
      s.flags.keyTaken = true;
      takeItem(s, ITEMS.key);
      tickWatch(s);
      G.sfx('take');
      say(G, 'Lina', 'The brass key, warm from the lamp room. It fits the drawer — it always has.');
    },
  },
  {
    id: 'cat',
    name: 'Kopi the cat',
    x: 852, y: 528, r: 58,
    gx: 866, gy: 512, // on Kopi herself — reads in both poses, curled and sitting
    verb: (G) => (G.state.flags.catPetted ? 'Pet Kopi again' : 'Pet Kopi'),
    arrive(G) {
      const s = G.state;
      if (!s.flags.catPetted) {
        s.flags.catPetted = true;
        tickWatch(s);
        G.sfx('purr');
        say(G, 'Lina', 'Kopi lifts her head, blinks once, and hops down with great dignity. The oil can is free — and she purrs, just once, so you know it was her idea.');
      } else {
        say(G, 'Kopi', 'Purr. She remembers you. She always remembers a kind hand.');
      }
    },
  },
  {
    id: 'oilcan',
    name: 'the oil can',
    x: 812, y: 548, r: 40,
    gx: 835, gy: 530, // middle of the can
    verb: () => 'Take the oil can',
    hidden: (G) => G.state.flags.oilTaken || !G.state.flags.catPetted,
    arrive(G) {
      const s = G.state;
      s.flags.oilTaken = true;
      takeItem(s, ITEMS.oil);
      tickWatch(s);
      G.sfx('take');
      say(G, 'Lina', 'The oil can, heavy and sloshing. Enough for one good burn — enough for tonight.');
    },
  },
  {
    id: 'matches',
    name: 'the matches',
    x: 432, y: 448, r: 36,
    gx: 437, gy: 459, // on the matchbox itself, not above the table
    verb: () => 'Take the matches',
    hidden: (G) => G.state.flags.matchesTaken,
    arrive(G) {
      const s = G.state;
      s.flags.matchesTaken = true;
      takeItem(s, ITEMS.matches);
      tickWatch(s);
      G.sfx('take');
      say(G, 'Lina', 'A box of matches, dry as bone. One of these is the whole night, if you spend it right.');
    },
  },
  {
    id: 'window',
    name: 'the window',
    x: 1085, y: 245, r: 115,
    gx: 1085, gy: 235, // where the mullions cross
    verb: () => 'Look out to sea',
    arrive(G) {
      const s = G.state;
      if (s.flags.lampLit) {
        say(G, 'Lina', 'Through the glass: the Bahari, turning safe toward the harbour light. Home.');
      } else if (s.actions >= 5) {
        say(G, 'Lina', 'The fog is thinning. The Bahari’s lights are closer now — and the rocks are closer still.');
      } else {
        say(G, 'Lina', 'Fog lies thick on the water. Somewhere out there, the Bahari’s lights crawl toward the rocks.');
      }
    },
  },
  {
    id: 'grandpa',
    name: 'Grandpa Darmo',
    x: 1080, y: 492, r: 72,
    gx: 1080, gy: 438, // on the cap brim
    verb: () => 'Talk to Grandpa',
    arrive(G) {
      const s = G.state;
      if (s.flags.lampLit) {
        say(G, 'Grandpa', 'There she burns! Ha — the Bahari will see us home. Your grandmother would be proud, Lina.');
        return;
      }
      if (!s.flags.grandpaMet) {
        s.flags.grandpaMet = true;
        say(G, 'Grandpa', 'Lina... is that you? The lamp’s gone dark, child. The Bahari comes before dawn, and without the light she’ll find the rocks, not the harbour.');
        return;
      }
      if (s.flags.lampOiled && s.flags.wickFitted) {
        say(G, 'Grandpa', 'Oil in, wick in. Strike a match, girl — and mind your fingers. The whole bay is waiting.');
      } else if (s.flags.oilTaken) {
        say(G, 'Grandpa', 'Good. Oil first, then the wick. The drawer keeps the spare — the key hangs by the door, where it always has.');
      } else {
        say(G, 'Grandpa', 'Oil in the can, wick in the drawer. Light before dawn. That’s the whole of it — and the whole of me, these days.');
      }
    },
  },
];

function nameOf(id) {
  return (ITEMS[id] && ITEMS[id].name) || id;
}

// The hotspot under a point, nearest first. Hidden ones (key already taken,
// oil can still under the cat) don't count.
export function hotspotAt(G, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const h of HOTSPOTS) {
    if (h.hidden && h.hidden(G)) continue;
    const dx = x - h.x;
    const dy = y - h.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= h.r && d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best;
}

// Clicking an inventory item with nothing to use it on reads it instead:
// the note and the watch both have something to say.
export function readItem(G, id) {
  const s = G.state;
  if (id === 'note') {
    s.flags.noteRead = true;
    say(G, 'Note', 'Grandpa’s note, in his careful hand: “Oil in the can. Wick in the drawer. Light before dawn. — D.”');
  } else if (id === 'watch') {
    const left = Math.max(0, 9 - s.actions);
    say(G, 'Watch', left === 0 ? 'The pocket watch ticks softly. Dawn is here — and the lamp is burning.' : `The pocket watch ticks softly. ${left} step${left === 1 ? '' : 's'} to dawn, if you don’t dawdle.`);
  } else {
    say(G, 'Lina', `${nameOf(id)} — held and ready. Click a hotspot to use it there.`);
  }
}
