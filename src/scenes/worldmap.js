import * as THREE from 'three';
import { getState } from '../core/state.js';
import { nextBattle } from '../core/flow.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { frame, FRAME_STYLE } from '../ui/frames.js';
import { portrait } from '../art/portraits.js';
import { playTrack } from '../audio/tracks/index.js';

// Worldmap scene: node map between battles (ARCHITECTURE §Scenes "Loop after each battle")
export function create(ctx) {
  const { ui, goto } = ctx;
  const state = getState();
  const next = nextBattle(state);
  
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  
  // 2D canvas for the map
  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ui.appendChild(canvas);
  
  const g = canvas.getContext('2d');
  
  // Node positions (screen coords, 0-1 range scaled at render)
  const NODES = [
    { id: 'S2', label: 'Redwells', type: 'town', x: 0.15, y: 0.5 },
    { id: 'B1', label: 'Village Outskirts', type: 'battle', n: 1, x: 0.3, y: 0.4 },
    { id: 'B2', label: 'Forest Ravine', type: 'battle', n: 2, x: 0.45, y: 0.5 },
    { id: 'B3', label: 'River Crossing', type: 'battle', n: 3, x: 0.6, y: 0.4 },
    { id: 'B4', label: 'Ruined Chapel', type: 'battle', n: 4, x: 0.75, y: 0.5 },
    { id: 'B5', label: 'Ember Gate', type: 'battle', n: 5, x: 0.9, y: 0.4 },
  ];
  
  let selected = 0; // index in NODES
  let t = 0;
  
  // Keyboard
  const keyHandler = (e) => {
    if (e.key === 'ArrowLeft') {
      selected = Math.max(0, selected - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      selected = Math.min(NODES.length - 1, selected + 1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      const node = NODES[selected];
      if (node.type === 'town') {
        goto('town');
      } else if (node.type === 'battle') {
        // Only allow travel to next battle
        if (node.n === next) {
          goto('battle', { battle: node.n });
        }
      }
    }
  };
  
  window.addEventListener('keydown', keyHandler);
  
  // Draw parchment background
  function drawMap() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    
    // Parchment ground (ART §1: grade-world #e8d8b0)
    g.fillStyle = PALETTE['grade-world'];
    g.fillRect(0, 0, w, h);
    
    // Texture speckle (darker)
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      g.fillStyle = PALETTE['sand-dark'];
      g.fillRect(Math.floor(x), Math.floor(y), 2, 2);
    }
    
    // River (blue wavy line)
    g.strokeStyle = PALETTE['water-mid'];
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.5, 0);
    g.bezierCurveTo(w * 0.48, h * 0.3, w * 0.52, h * 0.6, w * 0.5, h);
    g.stroke();
    
    // Forest clumps (green circles)
    const forests = [[0.25, 0.3], [0.4, 0.6], [0.7, 0.3], [0.85, 0.6]];
    g.fillStyle = PALETTE['grass-mid'];
    for (const [fx, fy] of forests) {
      for (let i = 0; i < 3; i++) {
        const cx = w * fx + (i - 1) * 15;
        const cy = h * fy + (i % 2) * 8;
        g.beginPath();
        g.arc(cx, cy, 12, 0, Math.PI * 2);
        g.fill();
      }
    }
    
    // Hills (brown bumps)
    const hills = [[0.2, 0.7], [0.6, 0.7], [0.8, 0.7]];
    g.fillStyle = PALETTE['sand-mid'];
    for (const [hx, hy] of hills) {
      g.beginPath();
      g.arc(w * hx, h * hy, 20, Math.PI, 0);
      g.fill();
    }
    
    // Dotted road joining nodes in order
    g.strokeStyle = PALETTE['dirt-mid'];
    g.lineWidth = 2;
    g.setLineDash([8, 8]);
    g.beginPath();
    for (let i = 0; i < NODES.length; i++) {
      const node = NODES[i];
      const x = w * node.x;
      const y = h * node.y;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.setLineDash([]);
    
    // Draw nodes
    for (let i = 0; i < NODES.length; i++) {
      const node = NODES[i];
      const x = w * node.x;
      const y = h * node.y;
      const r = 16;
      
      let fillColor = PALETTE['stone-mid'];
      let strokeColor = PALETTE.ink;
      
      // Cleared battles show dark seal
      const cleared = state.flags[node.id.toLowerCase()];
      if (cleared && node.type === 'battle') {
        fillColor = PALETTE.slate;
      }
      
      // Next battle pulses gold
      const isNext = node.n === next;
      if (isNext && node.type === 'battle') {
        const pulse = Math.sin(t * 3) * 0.3 + 0.7;
        g.globalAlpha = pulse;
        fillColor = PALETTE.gold;
      }
      
      // Selected node highlight
      if (i === selected) {
        strokeColor = PALETTE.gold;
        g.lineWidth = 4;
      } else {
        g.lineWidth = 2;
      }
      
      g.fillStyle = fillColor;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = strokeColor;
      g.stroke();
      
      g.globalAlpha = 1.0;
      
      // Label under node
      const m = measure(node.label);
      drawText(g, node.label, x - m.w / 2, y + r + 8, {
        colour: PALETTE.ink,
        scale: 1,
        shadow: false
      });
    }
    
    // Party token on selected node (Seryn's portrait or gold marker)
    const selNode = NODES[selected];
    const sx = w * selNode.x;
    const sy = h * selNode.y;
    const pTex = portrait('seryn', 'neutral');
    if (pTex && pTex.image) {
      g.drawImage(pTex.image, sx - 12, sy - 24, 24, 24);
    } else {
      // Fallback: gold circle
      g.fillStyle = PALETTE.gold;
      g.beginPath();
      g.arc(sx, sy, 8, 0, Math.PI * 2);
      g.fill();
    }
    
    // Bottom panel
    const panelY = h - 80;
    const panelH = 60;
    frame(g, 20, panelY, w - 40, panelH, '', 'panel');
    
    // Panel text: selected place name + "Enter: travel"
    const textY = panelY + 20;
    drawText(g, selNode.label, 40, textY, {
      colour: PALETTE.paper,
      scale: 2,
      shadow: true
    });
    
    if (selNode.type === 'town') {
      drawText(g, 'Enter: travel', 40, textY + 24, {
        colour: PALETTE.paper,
        scale: 1,
        shadow: true
      });
    } else if (selNode.type === 'battle' && selNode.n === next) {
      drawText(g, 'Enter: travel', 40, textY + 24, {
        colour: PALETTE.paper,
        scale: 1,
        shadow: true
      });
    } else if (selNode.type === 'battle') {
      drawText(g, 'Locked', 40, textY + 24, {
        colour: PALETTE['stone-light'],
        scale: 1,
        shadow: true
      });
    }
  }
  
  // Music
  playTrack('WORLDMAP');
  
  return {
    scene,
    camera,
    update(dt) {
      t += dt;
      drawMap();
    },
    dispose() {
      ui.removeChild(canvas);
      window.removeEventListener('keydown', keyHandler);
    }
  };
}