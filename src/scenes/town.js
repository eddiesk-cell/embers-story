import * as THREE from 'three';
import { getState } from '../core/state.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { frame, FRAME_STYLE } from '../ui/frames.js';
import { playTrack } from '../audio/tracks/index.js';

export function create(ctx) {
  const { ui, goto } = ctx;
  const state = getState();
  
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  
  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ui.appendChild(canvas);
  
  const g = canvas.getContext('2d');
  
  const buildings = [
    { id: 'shop', label: 'Shop', x: 0.25, y: 0.45, w: 60, h: 50 },
    { id: 'inn', label: 'Inn', x: 0.5, y: 0.35, w: 70, h: 60 },
    { id: 'church', label: 'Church', x: 0.75, y: 0.45, w: 65, h: 55 },
  ];
  
  let selected = 0;
  let t = 0;
  
  const keyHandler = (e) => {
    if (e.key === 'ArrowLeft') {
      selected = Math.max(0, selected - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      selected = Math.min(buildings.length - 1, selected + 1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      goto('worldmap');
    } else if (e.key === 'Escape') {
      goto('worldmap');
    }
  };
  
  window.addEventListener('keydown', keyHandler);
  
  function drawTown() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    
    // Sky gradient
    const skyGradient = g.createLinearGradient(0, 0, 0, h * 0.6);
    skyGradient.addColorStop(0, PALETTE['sky-deep']);
    skyGradient.addColorStop(1, PALETTE['sky-mid']);
    g.fillStyle = skyGradient;
    g.fillRect(0, 0, w, h);
    
    // Ground
    g.fillStyle = PALETTE['dirt-dark'];
    g.fillRect(0, h * 0.6, w, h * 0.4);
    
    // Road with stones
    g.fillStyle = PALETTE['stone-mid'];
    g.fillRect(0, h * 0.65, w, 40);
    for (let i = 0; i < 30; i++) {
      const sx = i * (w / 30) + Math.random() * 10;
      g.fillStyle = i % 2 === 0 ? PALETTE['stone-light'] : PALETTE['stone-dark'];
      g.fillRect(sx, h * 0.65, 15, 3);
    }
    
    // Trees in background
    for (let i = 0; i < 8; i++) {
      const tx = 50 + i * (w / 8);
      const ty = h * 0.6;
      
      g.fillStyle = PALETTE['dirt-dark'];
      g.fillRect(tx - 3, ty - 20, 6, 20);
      
      g.fillStyle = i % 2 === 0 ? '#5a7a4a' : '#4a6a3a';
      g.beginPath();
      g.moveTo(tx, ty - 35);
      g.lineTo(tx - 15, ty - 20);
      g.lineTo(tx + 15, ty - 20);
      g.closePath();
      g.fill();
    }
    
    // Buildings
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const bx = w * b.x;
      const by = h * b.y;
      const isSelected = i === selected;
      
      // Building shadow
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(bx + 5, by + 5, b.w, b.h);
      
      // Building walls
      g.fillStyle = isSelected ? PALETTE['paper'] : PALETTE['stone-light'];
      g.fillRect(bx, by, b.w, b.h);
      
      // Roof
      g.fillStyle = isSelected ? PALETTE.gold : PALETTE['stone-dark'];
      g.beginPath();
      g.moveTo(bx - 10, by);
      g.lineTo(bx + b.w / 2, by - 25);
      g.lineTo(bx + b.w + 10, by);
      g.closePath();
      g.fill();
      
      // Door
      g.fillStyle = PALETTE['dirt-dark'];
      g.fillRect(bx + b.w / 2 - 8, by + b.h - 25, 16, 25);
      
      // Windows
      g.fillStyle = PALETTE['sky-mid'];
      g.fillRect(bx + 8, by + 10, 12, 12);
      g.fillRect(bx + b.w - 20, by + 10, 12, 12);
      
      // Selection highlight
      if (isSelected) {
        g.strokeStyle = PALETTE.gold;
        g.lineWidth = 3;
        g.strokeRect(bx - 2, by - 2, b.w + 4, b.h + 4);
      }
      
      // Label
      const m = measure(b.label);
      drawText(g, b.label, bx + (b.w - m.w) / 2, by + b.h + 15, {
        colour: PALETTE.ink,
        scale: 2,
        shadow: true
      });
    }
    
    // Bottom panel
    const panelH = 60;
    frame(g, 20, h - 80, (w - 40) / 2, panelH / 2, '', 'panel');
    
    const textY = h - 80 + 20;
    const selBuilding = buildings[selected];
    drawText(g, selBuilding.label, 40, textY, {
      colour: PALETTE.paper,
      scale: 2,
      shadow: true
    });
    
    drawText(g, 'Enter: explore | Esc: worldmap', 40, textY + 24, {
      colour: PALETTE.paper,
      scale: 2,
      shadow: true
    });
  }
  
  playTrack('TOWN');
  
  return {
    scene,
    camera,
    update(dt) {
      t += dt;
      drawTown();
    },
    dispose() {
      ui.removeChild(canvas);
      window.removeEventListener('keydown', keyHandler);
    }
  };
}