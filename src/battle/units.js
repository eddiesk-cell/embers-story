// m-battle-units: converts data (jobs, abilities, enemies) into battle shapes.
// Single source of the Ability and Unit shapes; every battle module reads only these fields.
// rad/vt/cr are not in data/abilities.js — read from GDD §5 by ability name, §8 enemy-abilities table.
import { ABILITIES } from '../data/abilities.js';
import { JOBS } from '../data/jobs.js';
import { ENEMIES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';

// GDD §5: name -> [rad, vt, cr] (cr null = no crit).
const JOB_RAD_VT = {
  Cleave: [1, 1, null], 'Guard Break': [0, 1, null], 'Ember Cleave': [1, 1, null],
  'Bulwark Slam': [1, 1, 1], 'Second Wind': [0, 0, null], 'Blade Rush': [0, 1, 2.0],
  Skyfall: [2, 4, null], Riposte: [0, 1, null], 'Iron Skin': [0, 0, null],
  'Pinning Shot': [0, 2, null], 'Twin Arrow': [0, 2, null], 'Flare Arrow': [1, 2, null],
  'Frost Arrow': [1, 2, null], 'Aimed Shot': [0, 2, 2.0], 'Skyfall, Full Power': [2, 4, null],
  'Vanish Step': [0, 0, null], 'Cover Fire': [0, 2, null], 'Hawk Eye': [0, 0, null],
  Mend: [0, 3, null], Cleanse: [0, 3, null], Ward: [1, 3, null], Smite: [0, 3, 1],
  Renewal: [2, 4, null], 'Last Rite': [0, 3, null], 'Aegis Call': [0, 3, null], 'Quiet Hands': [0, 0, null],
  'Ember Bolt': [0, 2, null], Emberflare: [1, 2, null], 'Cinder Wall': [2, 3, null],
  'Frost Lance': [0, 2, null], 'Gale Thrust': [1, 2, 2], Emberfall: [3, 4, 1.5],
  'Heat Shell': [1, 0, null], 'Kindled Blood': [0, 0, null],
  'Back Cut': [0, 1, 2.0], 'Poison Edge': [0, 1, null], 'Shadow Step': [0, 2, null],
  'Fan of Knives': [2, 1, null], Shadowbind: [0, 2, null], "Assassin's Hour": [0, 1, 2.5],
  'Hour of Reckoning': [0, 1, 2.5], 'Cut the Line': [0, 1, null], Pickpocket: [0, 0, null],
};

// GDD §8 enemy-abilities table (all rows + Hearthkeeper's Wrath): name ->
// [mp, charge, rngMin, rngMax, rad, power, element, status, statusDur, vt, cr].
const ENEMY_ABILITIES = {
  'Tongue Lash': [0, 0, 1, 2, 0, 90, 'Neutral', null, null, 0, null],
  'Mend': [6, 0, 1, 5, 0, 100, 'Holy', null, null, 3, null],
  'Ember Bolt': [5, 0, 1, 5, 0, 90, 'Fire', null, null, 2, null],
  'Shield Bash': [0, 0, 1, 1, 0, 110, 'Neutral', 'Slow', 2, 1, null],
  'Chill Touch': [0, 0, 1, 1, 0, 100, 'Ice', 'Slow', 2, 0, null],
  'Ground Slam': [0, 0, 1, 1, 1, 120, 'Neutral', null, null, 0, null],
  Emberflare: [11, 0, 1, 5, 1, 130, 'Fire', 'Burn', 2, 2, null],
  Emberfall: [26, 60, 0, 7, 3, 180, 'Fire', 'Burn', 4, 4, 1.5],
  "Hearthkeeper's Wrath": [30, 80, 0, 8, 3, 220, 'Fire', 'Burn', 5, 0, null],
};

// GDD §5 descriptions that heal.
const HEALS = new Set(['Mend', 'Cleanse', 'Renewal', 'Second Wind', 'Last Rite']);
const PA_JOBS = new Set(['Ashblade', 'Longshot', 'Silkcut']);
// GDD §5: Ward is a buff granted to allies in radius (target ally).
const ALLY_BUFFS = new Set(['Ward', 'Vanish Step', 'Shadow Step', 'Aegis Call']);

const statusSplit = (s) => {
  if (!s) return [null, null];
  const m = String(s).match(/^([A-Za-z]+)(?:\s*(\d+))?$/);
  return m ? [m[1], m[2] ? +m[2] : null] : [null, null];
};

const ENEMY_FALLBACK = new Set(['Ward', 'Cinder Wall']);

export function ability(nameOrId) {
  const key = String(nameOrId).toLowerCase();
  const src = ABILITIES.find((a) => a.id === key || a.name.toLowerCase() === key) || null;
  if (!src) {
    const e = ENEMY_ABILITIES[nameOrId];
    if (e) return {
      id: nameOrId.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: nameOrId,
      mp: e[0], charge: e[1], rngMin: e[2], rngMax: e[3], rad: e[4], vt: e[9], cr: e[10],
      power: e[5], element: e[6], status: e[7], statusDuration: e[8], kn: 0,
      stat: e[6] === 'Neutral' ? 'pa' : 'ma',
      target: e[4] > 0 ? 'any' : 'enemy',
    };
    if (ENEMY_FALLBACK.has(nameOrId) && JOB_RAD_VT[nameOrId]) {
      const [rad, vt, cr] = JOB_RAD_VT[nameOrId];
      return { id: nameOrId.toLowerCase(), name: nameOrId, mp: 0, charge: 0, rngMin: 0, rngMax: 0, rad, vt, cr, power: 0, element: null, status: null, statusDuration: null, kn: 0, stat: 'ma', target: rad > 0 ? 'any' : 'enemy' };
    }
    return null;
  }
  const [rad, vt, cr] = JOB_RAD_VT[src.name] || [0, 0, null];
  const [status, statusDuration] = statusSplit(src.status);
  const a = {
    id: src.id || src.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: src.name,
    mp: src.mp || 0,
    charge: src.charge || 0,
    rngMin: src.rng ? src.rng.min : 0,
    rngMax: src.rng ? src.rng.max : 0,
    rad, vt, cr: cr || undefined,
    power: src.power || 0,
    element: src.element || null,
    status, statusDuration,
    kn: src.kn || 0,
  };
  if (HEALS.has(src.name)) a.heal = true;
  a.stat = PA_JOBS.has(src.job) ? 'pa' : 'ma';
  a.target = a.heal || ALLY_BUFFS.has(src.name) ? 'ally' : (a.rad > 0 ? 'any' : 'enemy');
  return a;
}

export function fromMember(member, x, y) {
  const jobName = Object.keys(JOBS).find((j) => j.toLowerCase() === String(member.job).toLowerCase()) || member.job;
  const job = JOBS[jobName];
  const base = job ? job.base : {};
  const stats = member.stats || {};
  const level = member.level ?? 1;
  const maxHp = job ? job.base.HP + job.growths[4] * (level - 1) : (stats.HP ?? base.HP);
  const maxMp = job ? job.base.MP + job.growths[5] * (level - 1) : (stats.MP ?? base.MP);
  const weapon = member.equipment?.weapon ? ITEMS.find((i) => i.id === member.equipment.weapon) : null;
  const u = {
    id: member.id,
    name: member.name,
    job: jobName,
    team: 'player',
    side: 'player',
    x, y,
    facing: 'S',
    hp: maxHp,
    maxHp,
    mp: maxMp,
    maxMp,
    level,
    exp: member.exp ?? 0,
    jp: { ...(member.jp || {}) },
    pa: stats.PA ?? base.PA,
    ma: stats.MA ?? base.MA,
    paDef: stats.PAD ?? base.PAD,
    maDef: stats.MAD ?? base.MAD,
    speed: stats.Spd ?? base.Spd,
    move: job ? job.move : 0,
    jump: job ? job.jump : 0,
    rngMin: weapon ? weapon.rngMin : 1,
    rngMax: weapon ? weapon.rngMax : 1,
    resists: [],
    weak: [],
    abilities: (member.abilities?.learned || []).map((id) => ability(id)).filter(Boolean),
    ai: 'player',
    ct: 0,
    statuses: [],
  };
  return u;
}

export function fromEnemy(id, level, x, y) {
  const src = ENEMIES.find((e) => e.id === id);
  if (!src) return null;
  const listedLv = src.lv[0];
  const s = (v) => Math.round(v * (1 + 0.08 * (level - listedLv)));
  const ai = src.ai.split(':')[0];
  const enemyAbility = (name) => {
    const e = ENEMY_ABILITIES[name];
    if (e) {
      const a = {
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name,
        mp: e[0], charge: e[1], rngMin: e[2], rngMax: e[3], rad: e[4], vt: e[9], cr: e[10],
        power: e[5], element: e[6], status: e[7], statusDuration: e[8], kn: 0,
      };
      if (name === 'Mend') { a.heal = true; a.target = 'ally'; }
      a.stat = e[6] === 'Neutral' ? 'pa' : 'ma';
      a.target = a.target ?? (e[4] > 0 ? 'any' : 'enemy');
      return a;
    }
    return ability(name);
  };
  const el = src.el;
  const u = {
    id: src.id,
    name: src.name,
    job: 'Enemy',
    team: 'enemy',
    side: 'enemy',
    x, y,
    facing: 'S',
    hp: s(src.hp),
    maxHp: s(src.hp),
    mp: s(src.mp),
    maxMp: s(src.mp),
    pa: s(src.pa),
    ma: s(src.ma),
    paDef: s(src.pad),
    maDef: s(src.mad),
    speed: s(src.spd),
    move: src.move,
    jump: src.jump,
    rngMin: src.rng.min,
    rngMax: src.rng.max,
    resists: el.startsWith('Resist') ? [el.split(' ')[1]] : [],
    weak: el.startsWith('Weak') ? [el.split(' ')[1]] : [],
    abilities: (src.abilities || []).map(enemyAbility).filter(Boolean),
    ai,
    ct: 0,
    statuses: [],
  };
  return u;
}