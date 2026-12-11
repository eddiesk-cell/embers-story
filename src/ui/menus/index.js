// m-ui-menus-index — menu router and shared list navigation (ARCHITECTURE.md src/ui).
// openMenu(kind, ctx) -> { mesh, key(name), dispose(), done }: opens one menu, listens on ctx.input
// (bindInput), plays sfx, and resolves done when the player cancels at the menu's top level.
import { sfx } from '../../audio/sfx.js';
import { open as openParty } from './party.js';
import { open as openJobs } from './jobs.js';
import { open as openEquipment } from './equipment.js';
import { open as openLearn } from './learn.js';
import { open as openItems } from './items.js';
import { open as openShop } from './shop.js';

// GDD §2 facing -> menu key. bindInput fires move with facing N/S/W/E.
const FACING_KEY = { N: 'up', S: 'down', W: 'left', E: 'right' };

export function openMenu(kind, ctx) {
  const menu = { party: openParty, jobs: openJobs, equipment: openEquipment, learn: openLearn, items: openItems, shop: openShop }[kind]({ scene: ctx.scene, input: ctx.input, memberIdx: ctx.memberIdx });
  let closed = false;
  let resolveDone;
  const done = new Promise((res) => { resolveDone = res; });

  const press = (name) => {
    if (closed) return;
    sfx({ up: 'Cursor move', down: 'Cursor move', left: 'Cursor move', right: 'Cursor move' }[name] || (name === 'confirm' ? 'Confirm' : 'Cancel'));
    if (menu.key(name) === 'close') {
      closed = true;
      offMove(); offConfirm(); offCancel();
      menu.dispose();
      resolveDone();
    }
  };

  const onMove = (e) => {
    if (e && e.facing && FACING_KEY[e.facing]) press(FACING_KEY[e.facing]);
  };
  const offMove = ctx.input.on('move', onMove);
  const offConfirm = ctx.input.on('confirm', () => press('confirm'));
  const offCancel = ctx.input.on('cancel', () => press('cancel'));

  return {
    mesh: menu.mesh,
    key: menu.key,
    dispose() {
      if (!closed) { closed = true; offMove(); offConfirm(); offCancel(); menu.dispose(); resolveDone(); }
    },
    done,
  };
}