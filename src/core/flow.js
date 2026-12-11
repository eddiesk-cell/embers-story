export const ORDER = ['S1', 'B1', 'S2', 'B2', 'S3', 'B3', 'S4', 'B4', 'S5', 'S6', 'B5', 'S7'];

const BATTLES = ORDER.filter((id) => id.startsWith('B'));

export const nextBattle = (state) =>
  BATTLES.find((id) => !state.flags[id.toLowerCase()]) ? Number(BATTLES.find((id) => !state.flags[id.toLowerCase()]).slice(1)) : null;

export const nextScene = (state) => {
  const id = ORDER.find((x) => !state.flags[x.toLowerCase()]);
  if (!id) return { name: 'title', params: {} };
  if (id === 'B1') return { name: 'battle', params: { battle: 1 } };
  if (id.startsWith('B')) return { name: 'worldmap', params: {} };
  return { name: 'story', params: { story: id } };
};