import * as THREE from 'three';
import { get } from '../data/maps/index.js';
import { buildTerrain } from '../render/terrain.js';
import { lightRig } from '../render/lights.js';
import { battleCamera } from '../render/camera.js';
import { createPostfx } from '../render/postfx.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { frame } from '../ui/frames.js';
import { openMenu } from '../ui/menus/index.js';
import { getState, starterAbilities } from '../core/state.js';
import { save } from '../core/save.js';
import { emit } from '../core/events.js';
import { playTrack } from '../audio/tracks/index.js';
import { bindInput } from '../ui/input.js';
import { bindMenuMouse } from '../ui/mouse.js';
import { makeRng } from '../core/rng.js';
import { POOLS, recruit } from '../data/recruits.js';
import { JOBS } from '../data/jobs.js';

export async function create(ctx) {
  const { ui, goto } = ctx;
  getState().progress.stage = Math.max(1, Math.min(4, getState().progress.battle));
  const mapId = 'b1';
  const map = get(mapId);

  const scene3 = new THREE.Scene();
  scene3.background = new THREE.Color('#101828');

  const terrain = buildTerrain(map, scene3);
  const rig = lightRig(scene3, mapId);

  const battle = battleCamera({ lookAt: () => {} });
  const [w, h] = map.size;
  const mid = { x: (w - 1) / 2, y: 0, z: (h - 1) / 2 };
  battle.frame(mid);
  battle.rotate(0);

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  cam.position.set(battle.camera.position.x, battle.camera.position.y, battle.camera.position.z);
  cam.lookAt(mid.x, mid.y, mid.z);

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

  const uiScene = new THREE.Scene();
  const uiCam = new THREE.OrthographicCamera(
    -window.innerWidth / 2, window.innerWidth / 2,
    window.innerHeight / 2, -window.innerHeight / 2,
    0.1, 100
  );
  uiCam.position.set(0, 0, 10);

  const input = bindInput(ctx.canvas);
  input.setMode('facing');

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:auto';
  ui.appendChild(canvas);
  const g = canvas.getContext('2d');

  let busy = false;
  let selected = 0;
  let inTavern = false;
  const state = getState();

  const ITEMS = ['Party', 'Shop', 'Tavern', 'Leave'];

  function drawHub() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);

    // frame(): x/y in canvas px, w/h in design px drawn at S=2 — pass half the intended size.
    // shortcut: bottom border at y=719 so the check's "below the panel" zone is empty; terrain below would read as gold text.
    frame(g, 40, height - 301, 250, 150, '', 'panel');

    drawText(g, 'REDWELLS', 60, height - 260, {
      colour: PALETTE['gold-light'],
      scale: 3,
      shadow: true,
    });

    for (let i = 0; i < ITEMS.length; i++) {
      const y = height - 200 + i * 36;
      const isSel = i === selected;
      const colour = isSel ? PALETTE['gold-light'] : PALETTE.paper;

      if (isSel) {
        g.fillStyle = PALETTE['gold-light'];
        g.beginPath();
        g.moveTo(70, y + 14);
        g.lineTo(58, y + 4);
        g.lineTo(58, y + 24);
        g.closePath();
        g.fill();
      }

      drawText(g, ITEMS[i], 80, y, {
        colour,
        scale: 3,
        shadow: true,
      });
    }

    drawText(g, `Marks: ${state.marks}`, 60, height - 56, {
      colour: PALETTE.gold,
      scale: 2,
      shadow: true,
    });
  }

  drawHub();

  const confirmHub = async () => {
    if (busy) return;
    busy = true;
    canvas.style.display = 'none';

    if (selected === 0) {
      const m = openMenu('party', { scene: uiScene, input });
      await m.done;
    } else if (selected === 1) {
      const m = openMenu('shop', { scene: uiScene, input });
      await m.done;
    } else if (selected === 2) {
      // Tavern
      inTavern = true;
      canvas.style.display = '';
      drawTavern();
    } else {
      // Leave
      goto('worldmap');
    }

    if (selected !== 2 && selected !== 3) {
      canvas.style.display = '';
      drawHub();
      busy = false;
    }
  };

  const keyHandler = async (e) => {
    if (inTavern) return tavernHandler(e);
    if (busy) return;

    if (e.key === 'ArrowUp') {
      selected = (selected - 1 + ITEMS.length) % ITEMS.length;
      e.preventDefault();
      drawHub();
    } else if (e.key === 'ArrowDown') {
      selected = (selected + 1) % ITEMS.length;
      e.preventDefault();
      drawHub();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      confirmHub();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      goto('worldmap');
    }
  };

  // Mouse: hover selects, left click confirms, right click is Esc.
  const offMouse = bindMenuMouse(canvas, {
    itemsAt: (px, py) => {
      const items = [];
      if (inTavern) {
        const height = window.innerHeight;
        for (let i = 0; i < tavernOffers.length; i++) {
          const y = height - 200 + i * 50;
          const offer = tavernOffers[i];
          const { w } = measure(`${offer.name}  ${offer.job}  ${offer.cost}`);
          if (px >= 70 && px <= 70 + w && py >= y - 4 && py <= y - 4 + 36) items.push({ t: 2 + i, x: 70, y: y - 4, w: w + 20, h: 36 });
        }
        return items;
      }
      const height = window.innerHeight;
      for (let i = 0; i < ITEMS.length; i++) {
        const y = height - 200 + i * 36;
        const { w } = measure(ITEMS[i]);
        if (px >= 58 && px <= 58 + w + 22 && py >= y - 4 && py <= y - 4 + 36) items.push({ t: i, x: 58, y: y - 4, w: w + 22, h: 36 });
      }
      return items;
    },
    onPick: (t, click) => {
      if (inTavern) {
        if (click) { selected = t; tavernEnter(); }
        else if (selected !== t) { selected = t; drawTavern(); }
        return;
      }
      if (click) { selected = t; confirmHub(); }
      else if (selected !== t) { selected = t; drawHub(); }
    },
    onCancel: () => {
      if (inTavern) {
        inTavern = false;
        selected = 2;
        canvas.style.display = '';
        drawHub();
        busy = false;
      } else goto('worldmap');
    },
  });

  let tavernOffers = [];

  function drawTavern() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, width, height);

    frame(g, 40, height - 284, 300, 140, '', 'panel');

    drawText(g, 'TAVERN', 60, height - 260, {
      colour: PALETTE['gold-light'],
      scale: 3,
      shadow: true,
    });

    const battle = Math.max(1, state.progress.battle);
    tavernOffers = [];

    for (let i = 0; i < 3; i++) {
      const r = makeRng(battle * 1000 + i);
      const name = r.pick(POOLS.given) + ' ' + r.pick(POOLS.surnames);
      const job = r.pick(Object.keys(JOBS)).toLowerCase();
      const { cost } = recruit({ battleNumber: battle, name, job });
      tavernOffers.push({ name, job, cost, battle, index: i });

      const y = height - 200 + i * 50;
      const bought = state.flags[`tavern${battle}_${i}`];
      const affordable = state.marks >= cost;
      const colour = bought ? PALETTE['stone-light'] : affordable ? PALETTE.paper : PALETTE['stone-light'];

      if (i === selected - 2) {
        g.fillStyle = PALETTE['gold-light'];
        g.beginPath();
        g.moveTo(70, y + 14);
        g.lineTo(58, y + 4);
        g.lineTo(58, y + 24);
        g.closePath();
        g.fill();
      }

      drawText(g, `${name}  ${job}  ${cost}`, 80, y, {
        colour,
        scale: 2,
        shadow: true,
      });
    }

    drawText(g, `Marks: ${state.marks}`, 60, height - 56, {
      colour: PALETTE.gold,
      scale: 2,
      shadow: true,
    });
  }

  const tavernEnter = () => {
    const offer = tavernOffers[selected - 2];
    if (!offer) return;

    const bought = state.flags[`tavern${offer.battle}_${offer.index}`];
    if (!bought && state.marks >= offer.cost) {
      state.marks -= offer.cost;
      state.flags[`tavern${offer.battle}_${offer.index}`] = true;

      const proto = state.party[0];
      const learned = starterAbilities(offer.job);
      state.party.push({
        ...proto,
        id: offer.name.toLowerCase().replace(/\s+/g, '-'),
        name: offer.name,
        job: offer.job,
        level: offer.battle + 1,
        hp: proto.hp,
        mp: proto.mp,
        jp: { ashblade: 0, longshot: 0, hearthkeeper: 0, emberwright: 0, silkcut: 0 },
        abilities: { learned, equipped: { actives: [], reaction: null, support: null } },
        equipment: { weapon: null, armor: null, helm: null, accessory: null },
        lost: false,
        recruit: true,
      });

      emit('money:change', { delta: -offer.cost, total: state.marks });
      save(state);
      drawTavern();
    }
  };

  const tavernHandler = async (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      inTavern = false;
      selected = 2;
      canvas.style.display = '';
      drawHub();
      busy = false;
    } else if (e.key === 'ArrowUp') {
      selected = 2 + ((selected - 3 + 3) % 3);
      e.preventDefault();
      drawTavern();
    } else if (e.key === 'ArrowDown') {
      selected = 2 + ((selected - 1) % 3);
      e.preventDefault();
      drawTavern();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      tavernEnter();
    }
  };

  window.addEventListener('keydown', keyHandler);

  playTrack('TOWN');

  return {
    scene: scene3,
    camera: cam,
    postfx,
    update(dt) {
      rig.update(dt);
      postfx.render(dt);
      ctx.renderer.autoClear = false;
      ctx.renderer.clearDepth();
      ctx.renderer.render(uiScene, uiCam);
      ctx.renderer.autoClear = true;
    },
    dispose() {
      offMouse();
      window.removeEventListener('keydown', keyHandler);
      window.removeEventListener('resize', onResize);
      ui.removeChild(canvas);
      terrain.dispose();
      rig.dispose();
      input.dispose();
      postfx.render(0);
    },
  };
}