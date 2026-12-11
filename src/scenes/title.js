import * as THREE from 'three';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';
import { buildScenery } from '../render/scenery.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { createPostfx } from '../render/postfx.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { frame } from '../ui/frames.js';
import { openOptions } from '../ui/options.js';
import { hasSave, load } from '../core/save.js';
import { getState, resetState } from '../core/state.js';
import { nextScene } from '../core/flow.js';
import { playTrack } from '../audio/tracks/index.js';
import { bindMenuMouse } from '../ui/mouse.js';

export async function create(ctx) {
  const { ui, goto } = ctx;
  const mapId = 'b1';
  const map = get(mapId);

  const scene3 = new THREE.Scene();
  // p7-scenery-story: dawn sky (B1's time of day, per ART.md §1 sky-dawn) instead of one flat colour.
  scene3.background = new THREE.Color(PALETTE['sun-dawn']);

  const terrain = buildTerrain(map, scene3);
  buildScenery(map, scene3);
  const rig = lightRig(scene3, mapId);

  const battle = battleCamera({ lookAt: () => {} });
  const [w, h] = map.size;
  const mid = { x: (w - 1) / 2, y: 0, z: (h - 1) / 2 };
  battle.frame(mid);

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  let angle = 0;
  cam.position.set(mid.x + 16, 11, mid.z);
  cam.lookAt(mid.x, 0, mid.z);

  const postfx = createPostfx(ctx.renderer, scene3, cam);
  postfx.setMap(mapId);
  postfx.setFocus(new THREE.Vector3(mid.x, 1, mid.z));
  postfx.setSize(window.innerWidth, window.innerHeight);

  const onResize = () => {
    postfx.setSize(window.innerWidth, window.innerHeight);
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
  };
  window.addEventListener('resize', onResize);

  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'auto';
  ui.appendChild(canvas);
  const g = canvas.getContext('2d');

  const ITEMS = ['New Game', 'Continue', 'Options'];
  let selected = 0;

  const canContinue = () => hasSave();
  const availableItems = () => {
    if (canContinue()) return ITEMS.map((_, i) => i);
    return [0, 2];
  };

  function draw() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);

    const title = "EMBER'S STORY";
    const titleW = measure(title).w * 6;
    drawText(g, title, (width - titleW) / 2, 120, {
      colour: PALETTE['gold-light'],
      scale: 6,
      shadow: true,
    });

    const chapter = 'Chapter 1';
    const chapterW = measure(chapter).w * 3;
    drawText(g, chapter, (width - chapterW) / 2, 210, {
      colour: PALETTE.paper,
      scale: 3,
      shadow: true,
    });

    frame(g, width / 2 - 140, 330, 140, 100, '', 'panel');

    const keys = 'Arrows: choose  Enter: confirm  Esc: back';
    drawText(g, keys, (width - measure(keys).w * 2) / 2, height - 56, {
      colour: PALETTE['stone-light'],
      scale: 2,
      shadow: true,
    });

    const avail = availableItems();
    for (let i = 0; i < ITEMS.length; i++) {
      const y = 360 + i * 36;
      const isSel = avail.includes(selected) && avail[avail.indexOf(selected)] === i;
      const isAvail = avail.includes(i);
      let colour = PALETTE.paper;
      if (!isAvail) colour = PALETTE['stone-light'];
      else if (isSel) colour = PALETTE['gold-light'];

      if (isSel) {
        g.fillStyle = PALETTE['gold-light'];
        g.beginPath();
        g.moveTo(width / 2 - 120, y + 14);
        g.lineTo(width / 2 - 132, y + 4);
        g.lineTo(width / 2 - 132, y + 24);
        g.closePath();
        g.fill();
      }

      drawText(g, ITEMS[i], width / 2 - 100, y, {
        colour,
        scale: 3,
        shadow: true,
      });
    }
  }

  draw();

  const keyHandler = (e) => {
    const avail = availableItems();
    if (e.key === 'ArrowUp') {
      const idx = avail.indexOf(selected);
      selected = avail[(idx - 1 + avail.length) % avail.length];
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      const idx = avail.indexOf(selected);
      selected = avail[(idx + 1) % avail.length];
      e.preventDefault();
    } else if (e.key === 'Enter' || e.key === ' ') {
      confirm();
      e.preventDefault();
    } else return;
    draw();
  };

  const confirm = () => {
    if (selected === 0) {
      resetState();
      const n = nextScene(getState());
      goto(n.name, n.params);
    } else if (selected === 1 && canContinue()) {
      Object.assign(getState(), load());
      const n = nextScene(getState());
      goto(n.name, n.params);
    } else if (selected === 2) {
      canvas.style.display = 'none';
      window.removeEventListener('keydown', keyHandler);
      openOptions(ctx.ui).then(() => {
        canvas.style.display = '';
        selected = 0;
        draw();
        setTimeout(() => window.addEventListener('keydown', keyHandler), 0);
      });
    }
  };

  // Mouse: hover selects, left click confirms, right click is Esc (no back
  // action at the title, so it only suppresses the context menu).
  const offMouse = bindMenuMouse(canvas, {
    itemsAt: (px, py) => {
      const items = [];
      for (const i of availableItems()) {
        const x = window.innerWidth / 2 - 100;
        const y = 360 + i * 36;
        const { w } = measure(ITEMS[i]);
        if (px >= x - 20 && px <= x - 20 + w + 40 && py >= y - 4 && py <= y - 4 + 36) items.push({ t: i, x: x - 20, y: y - 4, w: w + 40, h: 36 });
      }
      return items;
    },
    onPick: (t, click) => {
      if (click) { selected = t; draw(); confirm(); }
      else if (selected !== t) { selected = t; draw(); }
    },
    onCancel: () => {},
  });

  window.addEventListener('keydown', keyHandler);

  playTrack('TITLE');

  return {
    scene: scene3,
    camera: cam,
    postfx,
    update(dt) {
      angle += dt * 0.08;
      cam.position.set(mid.x + 16 * Math.cos(angle), 11, mid.z + 16 * Math.sin(angle));
      cam.lookAt(mid.x, 0, mid.z);
      rig.update(dt);
      postfx.render(dt);
    },
    dispose() {
      offMouse();
      window.removeEventListener('keydown', keyHandler);
      window.removeEventListener('resize', onResize);
      ui.removeChild(canvas);
      terrain.dispose();
      rig.dispose();
      postfx.render(0);
    },
  };
}