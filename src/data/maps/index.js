// Map registry: exports MAPS object and get(id) for all battle maps (B1–B5).
import B1 from './b1.js';
import B2 from './b2.js';
import B3 from './b3.js';
import B4 from './b4.js';
import B5 from './b5.js';

export const MAPS = { b1: B1, b2: B2, b3: B3, b4: B4, b5: B5 };

export const get = (id) => (typeof id === 'string' ? MAPS[id.toLowerCase()] : undefined);