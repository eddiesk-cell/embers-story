import { ABILITIES } from '../data/abilities.js';

const byJobId = (job) => {
  const key = String(job).toLowerCase();
  return ABILITIES.filter((a) => a.job.toLowerCase() === key);
};

// GDD §5: a newcomer knows the cheapest active ability of their job
// (lowest JP, then lowest MP).
export const starterAbilities = (job) => {
  const actives = byJobId(job).filter((a) => a.kind === 'Active').sort((a, b) => a.jp - b.jp || a.mp - b.mp);
  return actives.length ? [actives[0].id] : [];
};

const fresh = () => ({
  v: 1,
  chapter: 1,
  flags: {},
  party: [
    {
      id: 'seryn', name: 'Seryn', job: 'ashblade',
      level: 1, exp: 0,
      jp: { ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0 },
      secondaryJob: null,
      abilities: { learned: starterAbilities('ashblade'), equipped: { actives: [], reaction: null, support: null } },
      equipment: { weapon: null, armor: null, helm: null, accessory: null },
      hp: 62, mp: 12, lost: false, recruit: false
    },
    {
      id: 'tomas', name: 'Tomas', job: 'ashblade',
      level: 1, exp: 0,
      jp: { ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0 },
      secondaryJob: null,
      abilities: { learned: starterAbilities('ashblade'), equipped: { actives: [], reaction: null, support: null } },
      equipment: { weapon: null, armor: null, helm: null, accessory: null },
      hp: 62, mp: 12, lost: false, recruit: false
    },
    {
      id: 'heslop', name: 'Mother Heslop', job: 'emberwright',
      level: 1, exp: 0,
      jp: { ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0 },
      secondaryJob: null,
      // GDD §4: Mother Heslop knows Hearth Flare (tutorial step T7).
      abilities: { learned: ['hearth-flare-emberwright'], equipped: { actives: [], reaction: null, support: null } },
      equipment: { weapon: null, armor: null, helm: null, accessory: null },
      hp: 44, mp: 44, lost: false, recruit: false
    }
  ],
  marks: 500,
  inventory: { items: {} },
  shopStock: {
    afterB1: [],
    afterB2: [],
    afterB3: [],
    afterB4: []
  },
  tavern: { battle: 0, offers: ['r1', 'r2', 'r3'] },
  progress: { battle: 0, stage: 0 },
  settings: { volume: 0.8, sfxVolume: 0.8, speed: 1 }
});

let held = fresh();

export const newState = () => fresh();
export const getState = () => held;
export const resetState = () => { held = fresh(); };