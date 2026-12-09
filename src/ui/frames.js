// m-ui-frames — window frame shared by every menu (ART §9).
// 9-slice: one 24x24 source canvas per style, sliced 8/8/8, drawn as 9 quads.
// ART §9: 2 px border — ink outer, gold or paper inner — plus corner studs.
// UI canvases use NearestFilter; UI is drawn at 2x screen scale.
import { PALETTE } from '../art/palette.js';
import { drawText } from '../art/font.js';

export const FRAME_STYLE = { panel: { inner: PALETTE.gold }, button: { inner: PALETTE.paper }, dialogue: { inner: PALETTE.gold } };

// ART §9: the 24x24 slice source, sliced 8/8/8.
// Border: row/col 0 and 1 are ink, row/col 1 is inner, across corners AND edges.
// Bottom/right mirrored: rows/cols 23 ink, 22 inner.
// Corner stud: 2x2 gold at (2,2) inside each corner block (mirrored), away from title area.
function sliceCanvas(inner) {
  const c = document.createElement('canvas');
  c.width = 24; c.height = 24;
  const g = c.getContext('2d');
  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const B = PALETTE.ink;

  // Fill entire canvas with ink first
  fill(B, 0, 0, 24, 24);

  // Border rows/cols 0 and 1: ink on 0, inner on 1
  fill(inner, 0, 1, 24, 1);  // row 1
  fill(inner, 1, 0, 1, 24);  // col 1

  // Bottom/right mirrored: rows/cols 23 ink, 22 inner
  fill(inner, 0, 22, 24, 1); // row 22
  fill(inner, 22, 0, 1, 24); // col 22

  // Corner studs: 2x2 gold at (2,2) inside each corner block, mirrored.
  // (2,2) stays well inside the 8x8 corner block, away from edge strips and title.
  fill(PALETTE.gold, 2, 2, 2, 2);      // top-left
  fill(PALETTE.gold, 20, 2, 2, 2);     // top-right (mirrored: 24-2-2=20)
  fill(PALETTE.gold, 2, 20, 2, 2);     // bottom-left (mirrored: 24-2-2=20)
  fill(PALETTE.gold, 20, 20, 2, 2);    // bottom-right

  console.log('SLICE CANVAS created for inner:', inner);
  console.log('Stud positions: (2,2), (20,2), (2,20), (20,20)');

  return c;
}

const slices = new Map();

// ART §9: frame(g, x, y, w, h, title, style). w/h are UI px; draw EVERYTHING at S=2.
// style: 'panel' (default, inner gold) | 'button' (inner paper) | 'dialogue' (fill alpha 0.92).
export function frame(g, x, y, w, h, title, style) {
  const s = FRAME_STYLE[style] || FRAME_STYLE.panel;
  let c = slices.get(s.inner);
  if (!c) { c = sliceCanvas(s.inner); slices.set(s.inner, c); }

  const S = 2; // screen scale (ART §9)
  const X = Math.round(x), Y = Math.round(y);
  const W = Math.max(24, Math.round(w)), H = Math.max(24, Math.round(h));
  const WS = W * S, HS = H * S; // screen-space dimensions

  // Fill interior with ink (or alpha for dialogue style)
  if (style === 'dialogue') {
    g.globalAlpha = 0.92;
    g.fillStyle = PALETTE.ink;
    g.fillRect(X, Y, WS, HS);
    g.globalAlpha = 1.0;
  } else {
    g.fillStyle = PALETTE.ink;
    g.fillRect(X, Y, WS, HS);
  }

  // 4 corners: 16x16 screen px from 8x8 source, at the 4 frame corners
  const cornerSrc = [[0, 0], [16, 0], [0, 16], [16, 16]];
  const cornerDst = [[0, 0], [WS - 16, 0], [0, HS - 16], [WS - 16, HS - 16]];
  for (let i = 0; i < 4; i++) {
    g.drawImage(c, cornerSrc[i][0], cornerSrc[i][1], 8, 8,
      X + cornerDst[i][0], Y + cornerDst[i][1], 16, 16);
  }

  // 4 edge strips: top/bottom (stretched horizontally), left/right (stretched vertically)
  g.drawImage(c, 8, 0, 8, 8, X + 16, Y, WS - 32, 16);           // top edge
  g.drawImage(c, 8, 16, 8, 8, X + 16, Y + HS - 16, WS - 32, 16); // bottom edge
  g.drawImage(c, 0, 8, 8, 8, X, Y + 16, 16, HS - 32);            // left edge
  g.drawImage(c, 16, 8, 8, 8, X + WS - 16, Y + 16, 16, HS - 32); // right edge

  // Draw title LAST so it sits on top of all slices
  if (title) {
    g.imageSmoothingEnabled = false;
    console.log('=== FRAME DEBUG ===');
    console.log('Title parameter:', title, typeof title, 'length:', title.length);
    console.log('Title chars:', Array.from(title).map(c => c + '(' + c.charCodeAt(0) + ')').join(' '));
    console.log('Drawing at:', X + 4 * S, Y + 3 * S);
    console.log('About to call drawText with string:', JSON.stringify(String(title)));
    drawText(g, title, X + 4 * S, Y + 3 * S, { colour: PALETTE['gold-light'], scale: 2, shadow: true });
    console.log('=== END FRAME DEBUG ===');
  }
}