// m-ui-frames — window frame shared by every menu (ART §9).
// 9-slice: one 24x24 source canvas per style, sliced 8/8/8, drawn as 9 quads.
// ART §9: 2 px border — ink outer, gold or paper inner — plus corner studs.
// UI canvases use NearestFilter; UI is drawn at 2x screen scale.
import { PALETTE } from '../art/palette.js';
import { drawText } from '../art/font.js';

export const FRAME_STYLE = { panel: { inner: PALETTE.gold }, button: { inner: PALETTE.paper }, dialogue: { inner: PALETTE.gold } };

// ART §9: the 24x24 slice source, sliced 8/8/8.
// 9-slice: [0..7]=corner, [8..15]=edge, [16..23]=corner on each axis.
// Each corner block has an L-shaped 2 px border (ink outer, inner line 1 px in) plus a gold stud.
// Each edge block has 2 px border only (ink outer, inner line 1 px in) running along its edge.
function sliceCanvas(inner) {
  const c = document.createElement('canvas');
  c.width = 24; c.height = 24;
  const g = c.getContext('2d');
  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const B = PALETTE.ink;

  // L-shaped corner borders. TL at (0,0), TR at (16,0), BL at (0,16), BR at (16,16).
  // Each: 2 px ink outer + 2 px inner line, then ink fill. Stud on the inner corner.
  const corner = (cx, cy) => {
    fill(B, cx, cy, 8, 8);                       // ink block
    fill(inner, cx + 2, cy + 2, 6, 6);           // inner ring (2 px, top-left L)
    fill(B, cx + 3, cy + 3, 5, 5);               // ink centre, leaving 1 px inner line
    fill(PALETTE.gold, cx + 4, cy + 4, 2, 2);    // gold stud
  };
  corner(0, 0); corner(16, 0); corner(0, 16); corner(16, 16);

  // Edge blocks: 2 px border along the outer edge (top row for top/bottom, left col for left/right).
  fill(B, 8, 0, 8, 8); fill(inner, 8, 0, 8, 2);  // top edge: ink + inner on top row
  fill(B, 8, 16, 8, 8); fill(inner, 8, 22, 8, 2);// bottom edge: ink + inner on bottom row
  fill(B, 0, 8, 8, 8); fill(inner, 0, 8, 2, 8);  // left edge: ink + inner on left col
  fill(B, 16, 8, 8, 8); fill(inner, 22, 8, 2, 8);// right edge: ink + inner on right col

  // Centre (8x8): ink fill only, no border.
  fill(B, 8, 8, 8, 8);

  return c;
}

const slices = new Map();

// ART §9: frame(g, x, y, w, h, title). w/h are unscaled UI px; 2x screen scale.
// Draws the 9 quads, then the title centred on the top border at 2x.
export function frame(g, x, y, w, h, title) {
  const style = FRAME_STYLE.panel;
  let c = slices.get(style.inner);
  if (!c) { c = sliceCanvas(style.inner); slices.set(style.inner, c); }

  const S = 2; // screen scale (ART §9)
  const X = Math.round(x), Y = Math.round(y);
  const W = Math.max(24, Math.round(w)), H = Math.max(24, Math.round(h));

  // Fill interior first (behind the 9-slice corners/edges)
  g.fillStyle = PALETTE.ink;
  g.fillRect(X, Y, W * S, H * S);

  // 4 corners from slice canvas, drawn at the 4 frame corners
  const cornerSrc = [[0, 0], [16, 0], [0, 16], [16, 16]];
  const cornerDst = [[0, 0], [W - 16, 0], [0, H - 16], [W - 16, H - 16]];
  for (let i = 0; i < 4; i++) {
    g.drawImage(c, cornerSrc[i][0], cornerSrc[i][1], 8, 8,
      X + cornerDst[i][0], Y + cornerDst[i][1], 16, 16);
  }

  // 4 edge strips: top and bottom (8 source px, stretched horizontally),
  // left and right (8 source px, stretched vertically)
  g.drawImage(c, 8, 0, 8, 8, X + 16, Y, W - 32, 16);        // top edge
  g.drawImage(c, 8, 16, 8, 8, X + 16, Y + H - 16, W - 32, 16); // bottom edge
  g.drawImage(c, 0, 8, 8, 8, X, Y + 16, 16, H - 32);        // left edge
  g.drawImage(c, 16, 8, 8, 8, X + W - 16, Y + 16, 16, H - 32); // right edge

  if (title) {
    // Title sits on the top border; 2x text over the frame's own ink band.
    g.imageSmoothingEnabled = false;
    drawText(g, title, X + 4 * S, Y + 3 * S, { colour: PALETTE['gold-light'], scale: 2, shadow: true });
  }
}