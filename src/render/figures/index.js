// p7-figure-kit: dispatcher. buildFigure(id, { team }) -> {group, play, update, setFacing, flash, dispose}.
import { HEROES } from './heroes.js';
import { BEASTS } from './beasts.js';
import { FOES } from './foes.js';

const BUILDERS = { ...HEROES, ...BEASTS, ...FOES };

export function buildFigure(id, { team } = {}) {
  const build = BUILDERS[id];
  if (!build) throw new Error(`unknown figure '${id}'`);
  return build({ team });
}