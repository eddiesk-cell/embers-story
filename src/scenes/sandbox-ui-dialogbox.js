// m-ui-dialogbox — sandbox: shows the dialogue box alone, big and lit (ART §5/§9/§10).
import * as THREE from 'three';
import { playDialogue } from '../ui/dialogbox.js';
import { PALETTE } from '../art/palette.js';

const LINES = [
  { speaker: 'Mother Heslop', expression: 'sad', text: "The decree says every hearth gives up one ember. Ours is all that's left." },
  { speaker: 'Seryn', expression: 'neutral', text: "Step aside. We'll carry it to Redwells ourselves.", choices: [
    { text: 'Take the ember' },
    { text: 'Refuse the Compact' },
  ] },
  { speaker: 'Compact soldier', expression: 'neutral', text: 'By order of Commander Draven. The ember is claimed for the war.' },
];

export async function create(ctx) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.slate);

  const layer = document.createElement('div');
  layer.style.position = 'absolute';
  layer.style.top = '0';
  layer.style.left = '0';
  layer.style.width = '100%';
  layer.style.height = '100%';
  document.body.appendChild(layer);

  const db = playDialogue(scene, layer, () => {
    // Loop the sample so the sandbox stays alive for inspection.
    db.play(LINES);
  });
  db.play(LINES);

  const cam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  cam.position.set(0, 0, 3);

  window.__ember.ready = true;

  return {
    scene, camera: cam,
    update() {},
    dispose() {
      db.dispose();
      layer.remove();
    },
  };
}