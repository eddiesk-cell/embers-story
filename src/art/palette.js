export const PALETTE = {
  'black (outline)': '#16101c', ink: '#241c2c', slate: '#3a3444',
  stoneMid: '#5c5670', stoneLight: '#8a84a0', paper: '#efe6d8',
  woodDark: '#4a2e1e', woodMid: '#6e4a2f', woodLight: '#a5744a',
  'grass-dark': '#2e4a2a', 'grass-mid': '#4a7a3a', 'grass-light': '#7aa85c',
  mossDark: '#2a4430', mossMid: '#41634a', mossLight: '#6a8a62',
  dirtDark: '#4a3428', dirtMid: '#6a5038', dirtLight: '#9a7a52',
  sandDark: '#8a6a44', sandMid: '#b8985c', sandLight: '#e8cc8a',
  waterDark: '#1e3a52', waterMid: '#2e6a8a', waterLight: '#6ab4d0',
  waterFoam: '#d8f0f4', lavaDark: '#5a1408', lavaMid: '#c23c14',
  lavaLight: '#ffa02e',   'ember-glow': '#ffd766', red: '#b03030',
  redLight: '#e06050', blue: '#2e4a9a', blueLight: '#5c82d0',
  teal: '#2e7a6a', tealLight: '#5cb49a', gold: '#d0a030',
  goldLight: '#f0d070', purple: '#5c2e6e', purpleLight: '#8a5aa0',
  bone: '#d8ccb4', boneDark: '#a09478', skinL1: '#f6d8bc',
  skinL2: '#e8b890', skinL3: '#c89060', skinL4: '#9a6440',
  white: '#ffffff', paleGold: '#fff0c0', holy: '#fff6d8',
  uiBlue: '#4aa8ff', uiRed: '#ff4a3a', uiAmber: '#ffb02e',
  uiHp: '#4ae05a', uiMp: '#4a8aff', clothNavy: '#1e2c5a',
  clothGreen: '#1e4a40', clothPlum: '#301a44', skyLight: '#8aa8d8',
  groundWarm: '#4a3a2e', sunDawn: '#ffb46e', skyNoon: '#cfe0e8',
  groundNoon: '#3a4a34', sunNoon: '#fff2d0', skyDusk: '#7a6a9a',
  groundDusk: '#3a2e2e', sunDusk: '#ff8a50', skyNight: '#2e3a5c',
  sunNight: '#4a5a9a', sunFire: '#ff6a30', hemiFireSky: '#5a2e1e',
  groundFire: '#2e1408', sunTown: '#ffd8a0', hemiTownSky: '#a8c0e0',
  groundTown: '#5a4a3a', gradeB1: '#ffdcb0', gradeB2: '#cfe8d8',
  gradeB3: '#ffb090', gradeB4: '#7080c0', gradeB5: '#ff9060',
  gradeTown: '#ffe8c8', gradeWorld: '#e8d8b0', gradeTitle: '#ffd8a8',
};

const GRADES = {
  b1: { tint: PALETTE.gradeB1, exposure: 1.15, fog: 0.012 },
  b2: { tint: PALETTE.gradeB2, exposure: 1.0, fog: 0.008 },
  b3: { tint: PALETTE.gradeB3, exposure: 0.95, fog: 0.015 },
  b4: { tint: PALETTE.gradeB4, exposure: 0.8, fog: 0.022 },
  b5: { tint: PALETTE.gradeB5, exposure: 1.0, fog: 0.018 },
  town: { tint: PALETTE.gradeTown, exposure: 1.05, fog: 0.006 },
  world: { tint: PALETTE.gradeWorld, exposure: 1.0, fog: 0 },
  title: { tint: PALETTE.gradeTitle, exposure: 1.0, fog: 0.01 },
};

const NEUTRAL = { tint: '#ffffff', exposure: 1.0, fog: 0 };

export function grade(mapId) {
  return GRADES[String(mapId || '').toLowerCase()] || NEUTRAL;
}