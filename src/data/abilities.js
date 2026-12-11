// m-data-abilities: ability table from GDD §5. Fields: id, job, name, kind, jp, mp,
// charge, rng{min,max}|null, power, element, status, plus optional crit/kn.
const rng = (s) => {
  if (s === '—') return null;
  const m = String(s).match(/^(\d+)(?:[–-](\d+))?$/);
  return m ? { min: +m[1], max: +(m[2] ?? m[1]) } : null;
};

// [job, name, kind, jp, mp, charge, rng, power, element, status, kn, crit]
const ROWS = [
  ['Ashblade', 'Cleave', 'Active', 100, 6, 0, '1', 130, 'Neutral', null, 0],
  ['Ashblade', 'Guard Break', 'Active', 150, 8, 0, '1', 100, 'Neutral', 'PAD −25% 3', 0],
  ['Ashblade', 'Ember Cleave', 'Active', 250, 12, 0, '1', 150, 'Fire', null, 0],
  ['Ashblade', 'Bulwark Slam', 'Active', 300, 14, 0, '1–2', 120, 'Neutral', null, 1],
  ['Ashblade', 'Second Wind', 'Active', 200, 10, 0, '0', '30% max HP', 'Neutral', 'Haste 2', 0],
  ['Ashblade', 'Blade Rush', 'Active', 400, 18, 0, '1–3', 150, 'Neutral', null, 1, 2.0],
  ['Ashblade', 'Skyfall', 'Active', 500, 22, 0, '3–7', 230, 'Bolt', null, 0],
  ['Ashblade', 'Riposte', 'Reaction', 200, 0, 0, '1', 90, 'Neutral', null, 0],
  ['Ashblade', 'Iron Skin', 'Support', 250, 0, 0, '0', null, null, null, 0],

  ['Longshot', 'Pinning Shot', 'Active', 100, 5, 0, '2–5', 110, 'Neutral', 'Slow 2', 0],
  ['Longshot', 'Twin Arrow', 'Active', 200, 9, 0, '2–5', '80 ×2', 'Neutral', null, 0],
  ['Longshot', 'Flare Arrow', 'Active', 250, 12, 0, '2–5', 120, 'Fire', 'Burn 2', 0],
  ['Longshot', 'Frost Arrow', 'Active', 250, 12, 0, '2–5', 120, 'Ice', 'Slow 2', 0],
  ['Longshot', 'Aimed Shot', 'Active', 400, 20, 0, '3–7', 160, 'Neutral', null, 0, 2.0],
  ['Longshot', 'Skyfall, Full Power', 'Active', 500, 26, 40, '3–7', 245, 'Bolt', null, 0],
  ['Longshot', 'Vanish Step', 'Active', 300, 8, 0, '0', 0, 'Neutral', 'Haste 3', 0],
  ['Longshot', 'Cover Fire', 'Reaction', 200, 0, 0, '2–6', 70, 'Neutral', null, 0],
  ['Longshot', 'Hawk Eye', 'Support', 250, 0, 0, '0', null, null, null, 0],

  ['Hearthkeeper', 'Mend', 'Active', 80, 6, 0, '1–5', 110, 'Holy', null, 0],
  ['Hearthkeeper', 'Cleanse', 'Active', 120, 6, 0, '1–5', 90, 'Holy', null, 0],
  ['Hearthkeeper', 'Ward', 'Active', 150, 8, 0, '1–5', 0, 'Holy', 'Protect 3', 0],
  ['Hearthkeeper', 'Smite', 'Active', 250, 12, 0, '1–5', 70, 'Holy', null, 1],
  ['Hearthkeeper', 'Renewal', 'Active', 350, 16, 40, '0–6', 100, 'Holy', 'Regen 3', 0],
  ['Hearthkeeper', 'Last Rite', 'Active', 400, 22, 0, '1–5', 0, 'Holy', 'Revive', 0],
  ['Hearthkeeper', 'Aegis Call', 'Reaction', 250, 0, 0, '1–4', 0, 'Holy', 'Protect 2', 0],
  ['Hearthkeeper', 'Quiet Hands', 'Support', 200, 0, 0, '0', null, null, null, 0],

  ['Emberwright', 'Ember Bolt', 'Active', 80, 5, 0, '1–5', 160, 'Fire', null, 0],
  // GDD §4 line 176: Mother Heslop's charged spell, for tutorial step T7.
  ['Emberwright', 'Hearth Flare', 'Active', 0, 4, 30, '1–5', 100, 'Fire', null, 0],
  ['Emberwright', 'Emberflare', 'Active', 200, 11, 0, '1–5', 105, 'Fire', 'Burn 3', 0],
  ['Emberwright', 'Cinder Wall', 'Active', 250, 13, 30, '1–6', 60, 'Fire', null, 0],
  ['Emberwright', 'Frost Lance', 'Active', 250, 12, 0, '1–5', 100, 'Ice', 'Slow 2', 0],
  ['Emberwright', 'Gale Thrust', 'Active', 300, 14, 0, '1–4', 110, 'Bolt', null, 2],
  ['Emberwright', 'Emberfall', 'Active', 450, 26, 60, '0–7', 320, 'Fire', 'Burn 4', 0, 1.5],
  ['Emberwright', 'Heat Shell', 'Reaction', 250, 0, 0, '0', 70, 'Fire', null, 0],
  ['Emberwright', 'Kindled Blood', 'Support', 300, 0, 0, '0', null, null, null, 0],

  ['Silkcut', 'Back Cut', 'Active', 80, 5, 0, '1', 120, 'Neutral', null, 0, 2.0],
  ['Silkcut', 'Poison Edge', 'Active', 150, 7, 0, '1', 100, 'Neutral', 'Poison 4', 0],
  ['Silkcut', 'Shadow Step', 'Active', 200, 8, 0, '1–4', 0, 'Neutral', 'Haste 2', 0],
  ['Silkcut', 'Fan of Knives', 'Active', 300, 13, 0, '1–2', 90, 'Neutral', null, 0],
  ['Silkcut', 'Shadowbind', 'Active', 350, 15, 0, '1–5', 80, 'Dark', 'Stop 1', 0],
  ['Silkcut', "Assassin's Hour", 'Active', 450, 24, 0, '1', 160, 'Dark', null, 0, 2.5],
  ['Silkcut', 'Hour of Reckoning', 'Active', 500, 26, 0, '1', 230, 'Dark', null, 0, 2.5],
  ['Silkcut', 'Cut the Line', 'Reaction', 250, 0, 0, '1', 100, 'Neutral', 'Slow 2', 0],
  ['Silkcut', 'Pickpocket', 'Support', 200, 0, 0, '0', null, null, null, 0],
];

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const ABILITIES = ROWS.map(([job, name, kind, jp, mp, charge, r, power, element, status, kn, crit]) => {
  const a = {
    id: slug(name + ' ' + job),
    job, name, kind, jp, mp, charge,
    rng: rng(r),
    // shortcut: special powers ("30% max HP", "80 ×2") stored as the numeric base
    power: typeof power === 'number' ? power : parseInt(String(power), 10) || 0,
    element, status, kn,
  };
  if (crit !== undefined) a.crit = crit;
  return a;
});

export const byJob = (job) => ABILITIES.filter((a) => a.job === job);