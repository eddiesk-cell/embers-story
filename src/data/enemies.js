// Enemy table (GDD §8) and battle rosters (GDD §12). Stats are absolute at listed level.
const e = (id, name, type, lv, hp, mp, pa, ma, pad, mad, spd, move, jump, rng, el, ai, abilities = [], extra) =>
  ({ id, name, type, lv, hp, mp, pa, ma, pad, mad, spd, move, jump, rng, el, ai, abilities, ...extra });

const R = (min, max) => ({ min, max });

const BASE = [
  e('compact-soldier', 'Compact Soldier', 'Human', [1, 4], 140, 0, 46, 0, 55, 24, 13, 5, 3, R(1, 1), 'Resist Fire', 'Aggressive: closes to the nearest unit and attacks; never retreats.'),

  e('compact-crossbow', 'Compact Crossbow', 'Human', [2, 5], 110, 0, 40, 0, 40, 18, 15, 5, 3, R(2, 5), 'Resist Fire', 'Ranged kiter: stays 3+ tiles from the nearest unit; steps back if adjacent.'),
  e('emberwolf', 'Emberwolf', 'Creature', [3, 6], 62, 0, 58, 0, 34, 20, 18, 6, 4, R(1, 1), 'Weak Ice', 'Flanker: pathfinds to the tile behind its target and attacks the back.'),
  e('moss-toad', 'Moss Toad', 'Creature', [2, 4], 44, 12, 34, 40, 22, 30, 10, 3, 2, R(1, 3), 'Weak Fire', 'Aggressive: hops to melee range, uses Tongue Lash (knock 1) when it can.', ['Tongue Lash']),
  e('compact-war-priest', 'Compact War-priest', 'Human', [4, 7], 46, 34, 30, 56, 24, 44, 14, 4, 2, R(1, 5), 'Resist Fire', 'Cautious healer: heals the lowest-HP ally within 5 with Mend before attacking; flees to 2 tiles if hurt below 40%.', ['Mend', 'Ember Bolt']),
  e('cinder-knight', 'Cinder Knight', 'Human', [6, 9], 160, 0, 74, 0, 65, 14, 12, 5, 3, R(1, 1), 'Resist Fire', 'Guards the leader: never leaves its boss within 3 tiles; intercepts any unit that comes within 2.', ['Shield Bash']),
  e('ash-wraith', 'Ash Wraith', 'Creature', [5, 8], 58, 26, 40, 62, 26, 50, 16, 5, 4, R(1, 4), 'Weak Holy', 'Aggressive: flies over rough rock and water; Chill Touch (Ice) first, melee if adjacent.', ['Chill Touch']),
  e('bridge-troll', 'Bridge Troll', 'Creature', [7, 10], 140, 0, 82, 0, 58, 26, 8, 4, 2, R(1, 1), 'Resist Fire', 'Area blocker: holds a chokepoint; Ground Slam (radius 1, knock 1) every turn.', ['Ground Slam']),
  e('ember-sentinel', 'Ember Sentinel', 'Creature', [8, 10], 120, 40, 70, 66, 60, 56, 11, 4, 2, R(1, 4), 'Resist Fire', 'Aggressive: Emberflare on clusters of 2+ allies-enemies, melee otherwise.', ['Emberflare', 'Emberfall']),

  e('hollow-warden', 'the Hollow Warden', 'Boss', [10, 10], 260, 120, 88, 92, 70, 62, 17, 5, 3, R(1, 6), 'Resist Fire',
    'Boss script: phase 1 rotates Emberflare (target the healer if visible) -> melee -> Ember Bolt. Phase 2 and 3 follow the table; it never moves more than 2 tiles from its gate.',
    ['Emberflare', 'Cinder Wall', 'Ember Bolt', 'Hearthkeeper\'s Wrath'],
    {
      phases: [
        { trigger: 'Start', speedBonus: 0 },
        { trigger: 'HP ≤ 60%', speedBonus: 6, note: 'Speed +6, gains Protect on itself, summon 2 Compact Soldiers at fixed tiles; Cinder Wall every 3rd turn.' },
        { trigger: 'HP ≤ 25%', speedBonus: 6, note: 'Speed +6, immune to Burn, Emberfall every 2nd turn, aura: all units within 3 take 6 Fire damage per turn.' },
      ],
    }),

  // Sister Ilyra: Compact War-priest with the B4 leader stats (GDD §12 B4).
  e('sister-ilyra', 'Sister Ilyra', 'Human', [6, 6], 90, 70, 44, 74, 38, 62, 15, 4, 2, R(1, 5), 'Resist Fire',
    'Leader script: Mends allies, Ember Bolt on the nearest unit, Ward on herself; the battle ends the moment she is KO\'d.',
    ['Mend', 'Ember Bolt', 'Ward']),
];

export const ENEMIES = BASE;

const byName = name => ENEMIES.find(x => x.name === name);

// wave(battleId): the roster for that battle, at the level GDD §12 places it at.
// shortcut: roster rows are name+level only; spawns/tiles live in the map files.
const ROSTERS = {
  B1: [{ name: 'Compact Soldier', lv: 1, n: 3 }],
  B2: [{ name: 'Compact Soldier', lv: 2, n: 2 }, { name: 'Compact Crossbow', lv: 2, n: 2 }, { name: 'Emberwolf', lv: 3, n: 1 }, { name: 'Moss Toad', lv: 2, n: 1 }],
  B3: [{ name: 'Compact Soldier', lv: 4, n: 3 }, { name: 'Compact Crossbow', lv: 4, n: 2 }, { name: 'Cinder Knight', lv: 5, n: 1 }, { name: 'Compact War-priest', lv: 4, n: 1 }],
  B4: [{ name: 'Cinder Knight', lv: 5, n: 2 }, { name: 'Compact Crossbow', lv: 4, n: 2 }, { name: 'Moss Toad', lv: 4, n: 2 }, { name: 'Ash Wraith', lv: 5, n: 1 }, { name: 'Emberwolf', lv: 5, n: 1 }, { name: 'Sister Ilyra', lv: 6, n: 1 }],
  B5: [{ name: 'the Hollow Warden', lv: 10, n: 1 }, { name: 'Cinder Knight', lv: 7, n: 2 }, { name: 'Ember Sentinel', lv: 7, n: 2 }, { name: 'Ash Wraith', lv: 7, n: 2 }, { name: 'Compact Soldier', lv: 6, n: 2 }, { name: 'Bridge Troll', lv: 7, n: 1 }],
};

export const wave = battleId => (ROSTERS[battleId] || []).flatMap(({ name, lv, n }) =>
  Array.from({ length: n }, () => ({ ...byName(name), lv: [lv, byName(name).lv[1]] })));