export const POOLS = {
  // STORY.md "Name pools" — 24 given names, verbatim.
  given: ['Aldric', 'Bran', 'Corwin', 'Doria', 'Edda', 'Fjorn', 'Greta', 'Halvar', 'Ingrid',
    'Jory', 'Kira', 'Leofric', 'Maren', 'Niall', 'Orla', 'Petyr', 'Quill', 'Rowan', 'Sigrid',
    'Torval', 'Una', 'Varik', 'Wenda', 'Yorn'],
  // STORY.md — surnames drawn from the town or region ("of Ashvale", "Redwells", "River-town").
  surnames: ['of Ashvale', 'Redwells', 'River-town'],
};

// GDD §10: tavern recruit levels — B1->2, B2->3, B3->4, B4->5, B5->6.
const TAVERN_LEVEL = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };

// STORY.md Cast: these join by script and cost no marks (GDD §10).
const STORY = new Set(['Kestrel', 'Marrow', 'Ash', 'Vess']);

// GDD §10: Price = 120 + (recruit level x 60).
export function recruit({ battleNumber, name, job }) {
  const level = TAVERN_LEVEL[battleNumber];
  return { cost: STORY.has(name) ? 0 : 120 + (level ?? 2) * 60, job };
}