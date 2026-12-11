import * as THREE from 'three';
import { getState } from '../core/state.js';
import { nextBattle } from '../core/flow.js';
import { drawText, measure } from '../art/font.js';
import { PALETTE } from '../art/palette.js';
import { frame, FRAME_STYLE } from '../ui/frames.js';
import { portrait } from '../art/portraits.js';
import { playTrack } from '../audio/tracks/index.js';
import { bindMenuMouse } from '../ui/mouse.js';

export function create(ctx) {
  const { ui, goto } = ctx;
  const state = getState();
  const next = nextBattle(state);
  
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  
  const canvas = document.createElement('canvas');
  canvas.style.position = 'absolute';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'auto';
  ui.appendChild(canvas);
  
  const g = canvas.getContext('2d');
  
  const NODES = [
    { id: 'S2', label: 'Redwells', type: 'town', x: 0.15, y: 0.5 },
    { id: 'B1', label: 'Village Outskirts', type: 'battle', n: 1, x: 0.3, y: 0.4 },
    { id: 'B2', label: 'Forest Ravine', type: 'battle', n: 2, x: 0.45, y: 0.5 },
    { id: 'B3', label: 'River Crossing', type: 'battle', n: 3, x: 0.6, y: 0.4 },
    { id: 'B4', label: 'Ruined Chapel', type: 'battle', n: 4, x: 0.75, y: 0.5 },
    { id: 'B5', label: 'Ember Gate', type: 'battle', n: 5, x: 0.9, y: 0.4 },
  ];
  
  // Cursor starts on the next battle (the glowing node) so Enter alone starts it.
  let selected = Math.max(0, NODES.findIndex((n) => n.type === 'battle' && n.n === next));
  let t = 0;
  let mapCache = null;
  
  const travel = () => {
    const node = NODES[selected];
    if (node.type === 'town') {
      goto('town');
    } else if (node.type === 'battle' && node.n === next) {
      goto('battle', { battle: node.n });
    }
  };

  const keyHandler = (e) => {
    if (e.key === 'ArrowLeft') {
      selected = Math.max(0, selected - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      selected = Math.min(NODES.length - 1, selected + 1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      travel();
    }
  };

  window.addEventListener('keydown', keyHandler);

  // Mouse: hover selects a node, left click travels, right click does nothing
  // (no Esc action here) but suppresses the browser context menu.
  const offMouse = bindMenuMouse(canvas, {
    itemsAt: (px, py) => {
      const items = [];
      const w = window.innerWidth, h = window.innerHeight;
      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const x = w * node.x;
        const y = h * node.y;
        const r = 16;
        const { w: lw } = measure(node.label);
        const lx = x - lw / 2;
        const ly = y + r + 8;
        if ((px - x) ** 2 + (py - y) ** 2 <= (r + 4) ** 2) {
          items.push({ t: i, x: x - r - 4, y: y - r - 4, w: (r + 4) * 2, h: (r + 4) * 2 });
        } else if (px >= lx - 4 && px <= lx + lw + 4 && py >= ly - 4 && py <= ly + 20) {
          items.push({ t: i, x: lx - 4, y: ly - 4, w: lw + 8, h: 24 });
        }
      }
      // HUD label at bottom (shows selected node)
      const selNode = NODES[selected];
      const { w: slw } = measure(selNode.label);
      const hudY = h - 60;
      if (px >= 36 && px <= 40 + slw + 4 && py >= hudY - 4 && py <= hudY + 20) {
        items.push({ t: selected, x: 36, y: hudY - 4, w: slw + 8, h: 24 });
      }
      return items;
    },
    onPick: (t, click) => {
      if (click) { selected = t; travel(); }
      else if (selected !== t) { selected = t; }
    },
    onCancel: () => {},
  });
  
  function drawMap() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    
    // Cache the static map layer
    if (!mapCache) {
      mapCache = document.createElement('canvas');
      mapCache.width = w;
      mapCache.height = h;
      const mg = mapCache.getContext('2d');
      
      // Parchment ground with vignette
      mg.fillStyle = PALETTE['grade-world'];
      mg.fillRect(0, 0, w, h);
      
      // Darker vignette toward edges
      const gradient = mg.createRadialGradient(w/2, h/2, 0, w/2, h/2, w*0.6);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(1, 'rgba(139,115,85,0.3)');
      mg.fillStyle = gradient;
      mg.fillRect(0, 0, w, h);
      
      // Two fold creases
      mg.strokeStyle = PALETTE['sand-dark'];
      mg.lineWidth = 1;
      mg.globalAlpha = 0.3;
      mg.beginPath();
      mg.moveTo(w * 0.33, 0);
      mg.lineTo(w * 0.33, h);
      mg.stroke();
      mg.beginPath();
      mg.moveTo(w * 0.66, 0);
      mg.lineTo(w * 0.66, h);
      mg.stroke();
      mg.globalAlpha = 1.0;
      
      // Fibre speckle in two tones
      for (let i = 0; i < 300; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        mg.fillStyle = i % 2 === 0 ? PALETTE['sand-dark'] : PALETTE['sand-mid'];
        mg.fillRect(Math.floor(x), Math.floor(y), 2, 2);
      }
      
      // River with lake at one end and lighter highlight
      mg.strokeStyle = PALETTE['water-mid'];
      mg.lineWidth = 3;
      mg.beginPath();
      mg.moveTo(w * 0.5, 0);
      mg.bezierCurveTo(w * 0.48, h * 0.3, w * 0.52, h * 0.6, w * 0.5, h * 0.85);
      mg.stroke();
      
      // Lake at bottom
      mg.fillStyle = PALETTE['water-mid'];
      mg.beginPath();
      mg.ellipse(w * 0.5, h * 0.85, 30, 20, 0, 0, Math.PI * 2);
      mg.fill();
      
      // River highlight
      mg.strokeStyle = '#6b9db8';
      mg.lineWidth = 1;
      mg.beginPath();
      mg.moveTo(w * 0.5 + 1, 0);
      mg.bezierCurveTo(w * 0.48 + 1, h * 0.3, w * 0.52 + 1, h * 0.6, w * 0.5 + 1, h * 0.8);
      mg.stroke();
      
      // Plank bridge at the road-river crossing: intersect the road segment
      // (B2->B3) with the same bezier the river is drawn from.
      // shortcut: solves only the B2-B3 segment; other river crossings not drawn.
      const b = [
        [w * 0.5, 0], [w * 0.48, h * 0.3], [w * 0.52, h * 0.6], [w * 0.5, h * 0.85],
      ];
      const bx = (t) => {
        const u = 1 - t;
        return u * u * u * b[0][0] + 3 * u * u * t * b[1][0] + 3 * u * t * t * b[2][0] + t * t * t * b[3][0];
      };
      const by = (t) => {
        const u = 1 - t;
        return u * u * u * b[0][1] + 3 * u * u * t * b[1][1] + 3 * u * t * t * b[2][1] + t * t * t * b[3][1];
      };
      let bridgeT = 0.5;
      for (let t = 0.5; t <= 0.6; t += 0.001) {
        const x = bx(t), y = by(t);
        const s = (x - w * 0.45) / (w * 0.15);
        if (s >= 0 && s <= 1) {
          const ry = h * 0.5 - h * 0.1 * s;
          if (Math.abs(y - ry) < 0.5) { bridgeT = t; break; }
        }
      }
      const bridgeX = bx(bridgeT);
      const bridgeY = by(bridgeT);
      mg.save();
      mg.translate(bridgeX, bridgeY);
      mg.rotate(-0.15);
      mg.fillStyle = PALETTE['sand-dark'];
      for (let i = -4; i <= 4; i++) {
        mg.fillRect(i * 8 - 3, -8, 6, 16);
      }
      mg.strokeStyle = PALETTE.ink;
      mg.lineWidth = 1;
      mg.strokeRect(-36, -10, 72, 20);
      mg.restore();
      
      // Forest clumps with pixel pines (triangles in two greens)
      const forestPositions = [
        [0.25, 0.3], [0.4, 0.6], [0.45, 0.5], [0.7, 0.3], [0.85, 0.6]
      ];
      for (const [fx, fy] of forestPositions) {
        for (let clump = 0; clump < 8; clump++) {
          const cx = w * fx + (Math.random() - 0.5) * 40;
          const cy = h * fy + (Math.random() - 0.5) * 30;
          
          // Shadow under tree
          mg.fillStyle = 'rgba(0,0,0,0.2)';
          mg.beginPath();
          mg.ellipse(cx + 3, cy + 12, 6, 3, 0, 0, Math.PI * 2);
          mg.fill();
          
          // Two-tone pine triangle
          mg.fillStyle = clump % 2 === 0 ? '#5a7a4a' : '#4a6a3a';
          mg.beginPath();
          mg.moveTo(cx, cy - 8);
          mg.lineTo(cx - 6, cy + 4);
          mg.lineTo(cx + 6, cy + 4);
          mg.closePath();
          mg.fill();
          
          mg.strokeStyle = PALETTE.ink;
          mg.lineWidth = 1;
          mg.stroke();
        }
      }
      
      // Hills with lit and shaded sides
      const hills = [[0.2, 0.7], [0.6, 0.7], [0.75, 0.65]];
      for (const [hx, hy] of hills) {
        const x = w * hx;
        const y = h * hy;
        
        // Base shadow
        mg.fillStyle = 'rgba(0,0,0,0.3)';
        mg.beginPath();
        mg.ellipse(x, y + 2, 28, 8, 0, 0, Math.PI * 2);
        mg.fill();
        
        // Lit side (left)
        mg.fillStyle = PALETTE['sand-mid'];
        mg.beginPath();
        mg.moveTo(x - 25, y);
        mg.quadraticCurveTo(x - 12, y - 30, x, y - 25);
        mg.lineTo(x, y);
        mg.closePath();
        mg.fill();
        
        // Shaded side (right)
        mg.fillStyle = PALETTE['sand-dark'];
        mg.beginPath();
        mg.moveTo(x, y);
        mg.lineTo(x, y - 25);
        mg.quadraticCurveTo(x + 12, y - 30, x + 25, y);
        mg.closePath();
        mg.fill();
      }
      
      // Snow-capped peaks behind Ember Gate
      for (let i = 0; i < 3; i++) {
        const px = w * 0.85 + i * 20;
        const py = h * 0.35;
        
        mg.fillStyle = PALETTE['stone-mid'];
        mg.beginPath();
        mg.moveTo(px, py);
        mg.lineTo(px - 12, py + 20);
        mg.lineTo(px + 12, py + 20);
        mg.closePath();
        mg.fill();
        
        mg.fillStyle = '#d8d8e0';
        mg.beginPath();
        mg.moveTo(px, py);
        mg.lineTo(px - 6, py + 8);
        mg.lineTo(px + 6, py + 8);
        mg.closePath();
        mg.fill();
        
        mg.strokeStyle = PALETTE.ink;
        mg.lineWidth = 1;
        mg.stroke();
      }
      
      // Dotted road with shadow offset
      mg.strokeStyle = 'rgba(0,0,0,0.3)';
      mg.lineWidth = 2;
      mg.setLineDash([8, 8]);
      mg.beginPath();
      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const x = w * node.x + 1;
        const y = h * node.y + 1;
        if (i === 0) mg.moveTo(x, y);
        else mg.lineTo(x, y);
      }
      mg.stroke();
      
      mg.strokeStyle = PALETTE['dirt-mid'];
      mg.lineWidth = 2;
      mg.beginPath();
      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const x = w * node.x;
        const y = h * node.y;
        if (i === 0) mg.moveTo(x, y);
        else mg.lineTo(x, y);
      }
      mg.stroke();
      mg.setLineDash([]);
      
      // Compass rose in top-right
      const compX = w - 80;
      const compY = 80;
      mg.strokeStyle = PALETTE.ink;
      mg.lineWidth = 2;
      mg.beginPath();
      mg.moveTo(compX, compY - 20);
      mg.lineTo(compX, compY + 20);
      mg.stroke();
      mg.beginPath();
      mg.moveTo(compX - 20, compY);
      mg.lineTo(compX + 20, compY);
      mg.stroke();
      
      mg.fillStyle = PALETTE.gold;
      mg.beginPath();
      mg.moveTo(compX, compY - 15);
      mg.lineTo(compX - 8, compY);
      mg.lineTo(compX + 8, compY);
      mg.closePath();
      mg.fill();
      
      // Node icons (village, outskirts, forest, river, chapel, gate)
      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const x = w * node.x;
        const y = h * node.y;
        
        mg.fillStyle = PALETTE.ink;
        if (i === 0) {
          // Village (house)
          mg.fillRect(x - 8, y - 4, 16, 12);
          mg.beginPath();
          mg.moveTo(x, y - 12);
          mg.lineTo(x - 10, y - 4);
          mg.lineTo(x + 10, y - 4);
          mg.closePath();
          mg.fill();
        } else if (i === 1) {
          // Outskirts (tents)
          mg.beginPath();
          mg.moveTo(x - 8, y);
          mg.lineTo(x, y - 10);
          mg.lineTo(x + 8, y);
          mg.closePath();
          mg.fill();
        } else if (i === 2) {
          // Forest (pines)
          for (let j = 0; j < 3; j++) {
            mg.beginPath();
            mg.moveTo(x + j * 6, y);
            mg.lineTo(x + j * 6 - 3, y - 8);
            mg.lineTo(x + j * 6 + 3, y - 8);
            mg.closePath();
            mg.fill();
          }
        } else if (i === 3) {
          // River (waves)
          for (let j = 0; j < 3; j++) {
            mg.beginPath();
            mg.moveTo(x - 8, y + j * 4 - 4);
            mg.lineTo(x - 4, y + j * 4 - 7);
            mg.lineTo(x, y + j * 4 - 4);
            mg.lineTo(x + 4, y + j * 4 - 7);
            mg.lineTo(x + 8, y + j * 4 - 4);
            mg.stroke();
          }
        } else if (i === 4) {
          // Chapel with cross
          mg.fillRect(x - 6, y - 4, 12, 10);
          mg.fillRect(x - 1, y - 10, 2, 6);
          mg.fillRect(x - 4, y - 8, 8, 2);
        } else if (i === 5) {
          // Gate
          mg.fillRect(x - 8, y - 6, 16, 12);
          mg.fillStyle = PALETTE['sand-dark'];
          mg.fillRect(x - 5, y - 3, 10, 8);
        }
      }
    }
    
    // Draw cached map
    g.drawImage(mapCache, 0, 0);
    
    // Draw nodes (dynamic layer)
    for (let i = 0; i < NODES.length; i++) {
      const node = NODES[i];
      const x = w * node.x;
      const y = h * node.y;
      const r = 16;
      
      let fillColor = PALETTE['stone-mid'];
      let strokeColor = PALETTE.ink;
      
      const cleared = state.flags[node.id.toLowerCase()];
      if (cleared && node.type === 'battle') {
        fillColor = PALETTE.slate;
      }
      
      const isNext = node.n === next;
      if (isNext && node.type === 'battle') {
        const pulse = Math.sin(t * 3) * 0.3 + 0.7;
        g.globalAlpha = pulse;
        fillColor = PALETTE.gold;
      }
      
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
      
      // Draw icon on top of disc
      g.fillStyle = PALETTE.paper;
      if (i === 0) {
        // Village (house)
        g.fillRect(x - 8, y - 4, 16, 12);
        g.beginPath();
        g.moveTo(x, y - 12);
        g.lineTo(x - 10, y - 4);
        g.lineTo(x + 10, y - 4);
        g.closePath();
        g.fill();
      } else if (i === 1) {
        // Outskirts (tents)
        g.beginPath();
        g.moveTo(x - 8, y);
        g.lineTo(x, y - 10);
        g.lineTo(x + 8, y);
        g.closePath();
        g.fill();
      } else if (i === 2) {
        // Forest (pines)
        for (let j = 0; j < 3; j++) {
          g.beginPath();
          g.moveTo(x + j * 6, y);
          g.lineTo(x + j * 6 - 3, y - 8);
          g.lineTo(x + j * 6 + 3, y - 8);
          g.closePath();
          g.fill();
        }
      } else if (i === 3) {
        // River (waves)
        g.strokeStyle = PALETTE.paper;
        g.lineWidth = 2;
        for (let j = 0; j < 3; j++) {
          g.beginPath();
          g.moveTo(x - 8, y + j * 4 - 4);
          g.lineTo(x - 4, y + j * 4 - 7);
          g.lineTo(x, y + j * 4 - 4);
          g.lineTo(x + 4, y + j * 4 - 7);
          g.lineTo(x + 8, y + j * 4 - 4);
          g.stroke();
        }
      } else if (i === 4) {
        // Chapel with cross
        g.fillRect(x - 6, y - 4, 12, 10);
        g.fillRect(x - 1, y - 10, 2, 6);
        g.fillRect(x - 4, y - 8, 8, 2);
      } else if (i === 5) {
        // Gate
        g.fillRect(x - 8, y - 6, 16, 12);
        g.fillStyle = PALETTE['sand-dark'];
        g.fillRect(x - 5, y - 3, 10, 8);
      }
      
      g.globalAlpha = 1.0;
      
      const m = measure(node.label);
      drawText(g, node.label, x - m.w / 2, y + r + 8, {
        colour: PALETTE.paper,
        scale: 2,
        shadow: true
      });
    }
    
    // Party token on selected node
    const selNode = NODES[selected];
    const sx = w * selNode.x;
    const sy = h * selNode.y;
    const pTex = portrait('seryn', 'neutral');
    if (pTex && pTex.image) {
      g.drawImage(pTex.image, sx - 12, sy - 24, 24, 24);
    } else {
      g.fillStyle = PALETTE.gold;
      g.beginPath();
      g.arc(sx, sy, 8, 0, Math.PI * 2);
      g.fill();
    }
    
    // Bottom panel (w and h are canvas pixels; frame helper expects design pixels at 2x scale)
    frame(g, 20, h - 100, (w - 40) / 2, 50, '', 'panel');
    
    const textY = h - 80 + 20;
    drawText(g, selNode.label, 40, textY, {
      colour: PALETTE.paper,
      scale: 2,
      shadow: true
    });
    
    // Show controls: left/right arrows choose, Enter travels.
    drawText(g, 'Arrows: choose  Enter: travel', 40, textY + 24, {
      colour: PALETTE.paper,
      scale: 2,
      shadow: true
    });
  }
  
  playTrack('WORLDMAP');
  
  return {
    scene,
    camera,
    update(dt) {
      t += dt;
      drawMap();
    },
    dispose() {
      offMouse();
      ui.removeChild(canvas);
      window.removeEventListener('keydown', keyHandler);
    }
  };
}// p5-worldmap touch
