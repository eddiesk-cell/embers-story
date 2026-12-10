export const PALETTE = {
  black: '#16101c', ink: '#241c2c', slate: '#3a3444',
  'stone-mid': '#5c5670', 'stone-light': '#8a84a0', paper: '#efe6d8',
  'wood-dark': '#4a2e1e', 'wood-mid': '#6e4a2f', 'wood-light': '#a5744a',
  'grass-dark': '#2e4a2a', 'grass-mid': '#4a7a3a', 'grass-light': '#7aa85c',
  'moss-dark': '#2a4430', 'moss-mid': '#41634a', 'moss-light': '#6a8a62',
  'dirt-dark': '#4a3428', 'dirt-mid': '#6a5038', 'dirt-light': '#9a7a52',
  'sand-dark': '#8a6a44', 'sand-mid': '#b8985c', 'sand-light': '#e8cc8a',
  'water-dark': '#1e3a52', 'water-mid': '#2e6a8a', 'water-light': '#6ab4d0',
  'water-foam': '#d8f0f4', 'lava-dark': '#5a1408', 'lava-mid': '#c23c14',
  'lava-light': '#ffa02e', 'ember-glow': '#ffd766', red: '#b03030',
  'red-light': '#e06050', blue: '#2e4a9a', 'blue-light': '#5c82d0',
  teal: '#2e7a6a', 'teal-light': '#5cb49a', gold: '#d0a030',
  'gold-light': '#f0d070', purple: '#5c2e6e', 'purple-light': '#8a5aa0',
  bone: '#d8ccb4', 'bone-dark': '#a09478', 'skin-l1': '#f6d8bc',
  'skin-l2': '#e8b890', 'skin-l3': '#c89060', 'skin-l4': '#9a6440',
  white: '#ffffff', 'pale-gold': '#fff0c0', holy: '#fff6d8',
  'ui-blue': '#4aa8ff', 'ui-red': '#ff4a3a', 'ui-amber': '#ffb02e',
  'ui-hp': '#4ae05a', 'ui-mp': '#4a8aff', 'cloth-navy': '#1e2c5a',
  'cloth-green': '#1e4a40', 'cloth-plum': '#301a44', 'sky-light': '#8aa8d8',
  'ground-warm': '#4a3a2e', 'sun-dawn': '#ffb46e', 'sky-noon': '#cfe0e8',
  'ground-noon': '#3a4a34', 'sun-noon': '#fff2d0', 'sky-dusk': '#7a6a9a',
  'ground-dusk': '#3a2e2e', 'sun-dusk': '#ff8a50', 'sky-night': '#2e3a5c',
  'sun-night': '#4a5a9a', 'sun-fire': '#ff6a30', 'hemi-fire-sky': '#5a2e1e',
  'ground-fire': '#2e1408', 'sun-town': '#ffd8a0', 'hemi-town-sky': '#a8c0e0',
  'ground-town': '#5a4a3a', 'grade-b1': '#ffdcb0', 'grade-b2': '#cfe8d8',
  'grade-b3': '#ffb090', 'grade-b4': '#7080c0', 'grade-b5': '#ff9060',
  'grade-town': '#ffe8c8', 'grade-world': '#e8d8b0', 'grade-title': '#ffd8a8',
  // shortcut: sky-deep/sky-mid/stone-dark are extension slots absent from ART.md §1.
  // sky-deep was a dup of cloth-navy; re-pointed to the darkest unused blue in ART.md §1
  // (blue #2e4a9a's family, one step darker: #24305c). Upgrade: give sky-deep its own ART.md §1 row.
  'sky-deep': '#24305c', 'sky-mid': '#4a5a8a', 'stone-dark': '#3a3450',
};

const GRADES = {
  b1: { tint: PALETTE['grade-b1'], exposure: 1.15, fog: 0.012 },
  b2: { tint: PALETTE['grade-b2'], exposure: 1.0, fog: 0.008 },
  b3: { tint: PALETTE['grade-b3'], exposure: 0.95, fog: 0.015 },
  b4: { tint: PALETTE['grade-b4'], exposure: 0.8, fog: 0.022 },
  b5: { tint: PALETTE['grade-b5'], exposure: 1.0, fog: 0.018 },
  town: { tint: PALETTE['grade-town'], exposure: 1.05, fog: 0.006 },
  world: { tint: PALETTE['grade-world'], exposure: 1.0, fog: 0 },
  title: { tint: PALETTE['grade-title'], exposure: 1.0, fog: 0.01 },
};

const NEUTRAL = { tint: '#ffffff', exposure: 1.0, fog: 0 };

export function grade(mapId) {
  return GRADES[String(mapId || '').toLowerCase()] || NEUTRAL;
}