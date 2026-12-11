// m-ui-results — Victory and defeat screens with EXP, JP and loot (ARCHITECTURE.md:140).
import { frame } from './frames.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { gainExp, gainJp } from '../core/progression.js';

const S = 2;
const W = 256;

function unitLine(unit) {
  const alive = unit.hp > 0;
  const status = alive ? `${unit.hp}/${unit.maxHp} HP` : 'FALLEN';
  return `${unit.name}  Lv${unit.level || 1}  ${status}`;
}

export async function showResults(b, layer) {
  const victory = b.phase === 'victory';
  const reward = b.map?.reward || { marks: 0, exp: 0, jp: 0 };
  const players = b.units.filter((u) => u.team === 'player');
  const H = 40 + 14 * (players.length * 2 + 6);

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.left = '50%';
  canvas.style.top = '50%';
  canvas.style.transform = 'translate(-50%, -50%)';
  canvas.style.imageRendering = 'pixelated';
  layer.appendChild(canvas);

  canvas.width = W * S;
  canvas.height = H * S;
  canvas.style.width = `${W * S}px`;
  canvas.style.height = `${H * S}px`;

  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;

  frame(g, 0, 0, W, H, '', 'panel');

  const titleY = 12 * S;
  drawText(g, victory ? 'VICTORY' : 'DEFEAT', 16 * S, titleY, { colour: victory ? PALETTE['gold-light'] : PALETTE['ui-red'], scale: S, shadow: true });

  let y = 32 * S;
  const lineH = 14 * S;

  for (const unit of players) {
    drawText(g, unitLine(unit), 16 * S, y, { colour: unit.hp > 0 ? PALETTE.paper : PALETTE['stone-light'], scale: S, shadow: true });
    y += lineH;
  }

  y += lineH;

  if (victory) {
    drawText(g, `MARKS  ${reward.marks}`, 16 * S, y, { colour: PALETTE.gold, scale: S, shadow: true });
    y += lineH;

    const totalExp = reward.exp;
    const totalJp = reward.jp;

    drawText(g, `EXP  ${totalExp}`, 16 * S, y, { colour: PALETTE['ui-amber'], scale: S, shadow: true });
    y += lineH;
    drawText(g, `JP  ${totalJp}`, 16 * S, y, { colour: PALETTE['ui-blue'], scale: S, shadow: true });
    y += lineH;

    for (const unit of players) {
      const levels = gainExp(unit, totalExp);
      gainJp(unit, totalJp);
      if (levels.length) {
        const lvStr = levels.map((l) => l.level).join(',');
        drawText(g, `${unit.name} -> Lv${lvStr}`, 16 * S, y, { colour: PALETTE['gold-light'], scale: S, shadow: true });
        y += lineH;
      }
    }
  }

  y += lineH;
  drawText(g, 'PRESS ENTER', 16 * S, y, { colour: PALETTE.paper, scale: S, shadow: true });

  await new Promise((resolve) => {
    const onKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        window.removeEventListener('keydown', onKey);
        canvas.remove();
        resolve();
      }
    };
    window.addEventListener('keydown', onKey);
  });
}