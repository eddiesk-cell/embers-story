// m-data-story-index — registry, scene(id), battleDialogue(id). Sources: docs/STORY.md §Scenes, §Battle dialogue; docs/GDD.md §12
import { S1 } from './s1.js';
import { S2 } from './s2.js';
import { S3 } from './s3.js';
import { S4 } from './s4.js';
import { S5 } from './s5.js';
import { S6 } from './s6.js';
import { S7 } from './s7.js';
import { TUTORIAL } from './tutorial.js';
import { LINES } from './battles.js';

// STORY §Scenes — seven scenes in chapter order, location/present verbatim.
export const STORY = [
  { id: 'S1', nodes: S1, location: 'village outskirts, dawn', present: ['Seryn', 'Tomas', 'Mother Heslop', 'Kestrel', 'Compact soldiers'] },
  { id: 'S2', nodes: S2, location: 'town of Redwells — smithy yard, morning', present: ['Seryn', 'Kestrel', 'Tomas', 'Old Garren', 'Mother Heslop'] },
  { id: 'S3', nodes: S3, location: 'world map — the river road', present: ['Seryn', 'Kestrel', 'Marrow', 'The Courier'] },
  { id: 'S4', nodes: S4, location: 'world map — the river road, roadside camp', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess'] },
  { id: 'S5', nodes: S5, location: 'ruined chapel, night', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess', 'Sister Ilyra'] },
  { id: 'S6', nodes: S6, location: 'burning fortress gate, firelight', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess', 'Wren', 'Hollow Warden'] },
  { id: 'S7', nodes: S7, location: 'town of Redwells — hearth-shrine, night', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess', 'Wren', 'Mother Heslop', 'Old Garren', 'Tomas', 'villagers'] },
];

export function scene(id) {
  const s = STORY.find((x) => x.id === id);
  return s ? s.nodes : [];
}

// STORY §Battle dialogue — B1..B5, verbatim from battles.js.
const BATTLES = {
  B1: LINES.b1, B2: LINES.b2, B3: LINES.b3, B4: LINES.b4, B5: LINES.b5,
};
const EMPTY = () => ({ pre: [], mid: [], victory: [], defeat: [] });

export function battleDialogue(id) {
  return BATTLES[id] ?? EMPTY();
}

export { TUTORIAL };