import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { grade, PALETTE } from '../art/palette.js';
import { get as getMap } from '../data/maps/index.js';

// ART §7 per-map overrides: fog density, bloom strength, vignette edge alpha, gradeStrength, exposure multiplier, extras.
// p5-light: gradeStrength lowered across the board so the warm grade tints stop
// desaturating; per-map exposure multipliers so lava maps don't burn out and dusk maps don't go black.
const MAPS = {
  b1: { fog: 0.012, bloom: 0.5, vignette: 0.3, gradeStrength: 0.35, haze: 0.05, exposure: 1.0 },
  b2: { fog: 0.008, bloom: 0.45, vignette: 0.25, gradeStrength: 0.25, exposure: 1.0 },
  b3: { fog: 0.008, bloom: 0.45, vignette: 0.18, gradeStrength: 0.22, exposure: 1.25 }, // p5-night-light: dusk readable
  b4: { fog: 0.012, bloom: 0.5, vignette: 0.2, gradeStrength: 0.26, grain: 3 / 255, exposure: 1.25 }, // p5-night-light: night readable, vignette off the field
  b5: { fog: 0.008, bloom: 0.35, vignette: 0.16, gradeStrength: 0.2, shimmer: 1, exposure: 1.35 }, // p5-night-light: lava readable
  town: { fog: 0.006, bloom: 0.4, vignette: 0.2, gradeStrength: 0.25, exposure: 1.0 },
  world: { fog: 0, bloom: 0.3, vignette: 0.3, gradeStrength: 0.35, sepia: 1, exposure: 1.0 },
  title: { fog: 0.01, bloom: 0.5, vignette: 0.5, gradeStrength: 0.35, exposure: 1.0 },
};
const NEUTRAL = { fog: 0, bloom: 0.55, vignette: 0.35, gradeStrength: 0.5, exposure: 1.0 };

// ART §7 defaults: bloom threshold 0.72 strength 0.55 radius 0.4; vignette edge 0.35 radius 0.75.
// Tilt-shift: band 15% of screen height, blur ramps to max 3px at 30% past band edges.
// Grade: c = mix(c, c*tint, strength)*exposure then S-curve contrast +8%.
const FinalShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTint: { value: new THREE.Color('#ffffff') },
    uExposure: { value: 1 },
    uGradeStrength: { value: 0.5 },
    uVignette: { value: 0.35 },
    uVignetteRadius: { value: 0.75 },
    uGrain: { value: 0 },
    uTime: { value: 0 },
    uHaze: { value: 0 },
    uSepia: { value: 0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec3 uTint; uniform float uExposure; uniform float uGradeStrength;
    uniform float uVignette; uniform float uVignetteRadius; uniform float uGrain; uniform float uTime;
    uniform float uHaze; uniform float uSepia;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb = mix(c.rgb, c.rgb * uTint, uGradeStrength) * uExposure;
      // p5-light2: contrast moved after OutputPass (screen-space) — linear contrast crushed <0.04 to black
      // ART §7 extras: world-map sepia grade, B1 warm haze layer alpha 0.05.
      if (uHaze > 0.0) c.rgb = mix(c.rgb, vec3(1.0, 0.85, 0.6), uHaze);
      if (uSepia > 0.0) {
        float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        c.rgb = mix(c.rgb, vec3(l) * vec3(1.1, 0.95, 0.75), uSepia);
      }
      float d = distance(vUv, vec2(0.5)) / uVignetteRadius;
      c.rgb *= 1.0 - uVignette * smoothstep(0.5, 1.0, d);
      float n = fract(sin(dot(vUv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453);
      c.rgb += (n - 0.5) * uGrain;
      gl_FragColor = c;
    }
  `,
};

// ART §7 extras: B5 heat shimmer — sin warp ±1px applied below the horizon (lower screen).
const ShimmerShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      float lower = step(0.5, 1.0 - uv.y);
      float w = sin(uv.y * 40.0 + uTime * 8.0) * 1.0 / uRes.x;
      uv.x += w * lower;
      gl_FragColor = texture2D(tDiffuse, uv);
    }
  `,
};

// 2-pass box blur, masked to tilt-shift band (ART §7: band 15% of height, max 3px at 30% past edges).
const BlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    uDir: { value: new THREE.Vector2(1, 0) },
    uRes: { value: new THREE.Vector2(1, 1) },
    uFocusY: { value: 0.5 },
    uBand: { value: 0.15 },
    uMaxPx: { value: 3 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 uDir; uniform vec2 uRes;
    uniform float uFocusY; uniform float uBand; uniform float uMaxPx;
    varying vec2 vUv;
    void main() {
      float dist = abs(vUv.y - uFocusY);
      float t = clamp((dist - uBand) / 0.3, 0.0, 1.0);
      float px = uMaxPx * t;
      vec4 sum = texture2D(tDiffuse, vUv);
      if (px > 0.5) {
        vec2 step = uDir * px / uRes;
        for (int i = 1; i <= 3; i++) {
          sum += texture2D(tDiffuse, vUv + step * float(i));
          sum += texture2D(tDiffuse, vUv - step * float(i));
        }
        sum /= 7.0;
      }
      gl_FragColor = sum;
    }
  `,
};

export function createPostfx(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const bloom = new UnrealBloomPass(size, 0.55, 0.4, 0.72);
  composer.addPass(bloom);

  const blurH = new ShaderPass(BlurShader);
  const blurV = new ShaderPass(BlurShader);
  blurV.uniforms.uDir.value.set(0, 1);
  composer.addPass(blurH);
  composer.addPass(blurV);

  const shimmer = new ShaderPass(ShimmerShader);
  composer.addPass(shimmer);

  const final = new ShaderPass(FinalShader);
  composer.addPass(final);
  composer.addPass(new OutputPass());

  const fogColor = new THREE.Color();
  const ink = new THREE.Color(PALETTE.ink);
  const focusPos = new THREE.Vector3(0, 0, 0);
  const proj = new THREE.Vector3();
  let hasFocus = false;
  let boardSize = null;

  function setMap(mapId) {
    boardSize = getMap(mapId)?.size || null;
    const cfg = MAPS[String(mapId || '').toLowerCase()] || NEUTRAL;
    const g = grade(mapId);
    bloom.strength = cfg.bloom;
    final.uniforms.uGradeStrength.value = cfg.gradeStrength;
    final.uniforms.uExposure.value = g.exposure * (cfg.exposure || 1.0);
    final.uniforms.uVignette.value = cfg.vignette;
    final.uniforms.uGrain.value = cfg.grain || 0;
    final.uniforms.uTint.value.set(g.tint);
    final.uniforms.uHaze.value = cfg.haze || 0;
    final.uniforms.uSepia.value = cfg.sepia || 0;
    shimmer.enabled = !!cfg.shimmer;
    fogColor.set(g.tint).lerp(ink, 0.4);
    if (cfg.fog > 0) {
      if (!scene.fog || !scene.fog.isFogExp2) scene.fog = new THREE.FogExp2(fogColor.getHex(), cfg.fog);
      else { scene.fog.color.copy(fogColor); scene.fog.density = cfg.fog; }
    } else if (scene.fog) scene.fog = null;
  }

  function setFocus(worldPos) {
    focusPos.copy(worldPos);
    hasFocus = true;
  }

  function setSize() {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    composer.setSize(size.x, size.y);
    blurH.uniforms.uRes.value.set(size.x, size.y);
    blurV.uniforms.uRes.value.set(size.x, size.y);
    shimmer.uniforms.uRes.value.set(size.x, size.y);
  }

  setSize();
  window.addEventListener('resize', () => setSize());

  let time = 0;
  // p8-focus: sharp zone = the whole board wherever the camera looks (ART §7 tilt-shift).
  // Board size is read from the battle once when the map is set; the band then covers the
  // board's projected screen extent each frame instead of only the active unit's row.
  function boardBand() {
    if (!boardSize) return null;
    const [w, h] = boardSize;
    let minY = 1, maxY = 0;
    for (const [x, z] of [[0, 0], [w, 0], [0, h], [w, h]]) {
      const y = (proj.set(x, 0, z).project(camera).y * 0.5 + 0.5);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return { mid: (minY + maxY) / 2, half: (maxY - minY) / 2 };
  }
  function render(dt) {
    time += dt;
    setSize();
    // ART §7: focus band centred on the active unit's screen position, projected each frame.
    const focusY = hasFocus ? THREE.MathUtils.clamp(proj.copy(focusPos).project(camera).y * 0.5 + 0.5, 0, 1) : 0.5;
    const band = boardBand();
    if (band) {
      blurH.uniforms.uFocusY.value = band.mid;
      blurV.uniforms.uFocusY.value = band.mid;
      blurH.uniforms.uBand.value = band.half;
      blurV.uniforms.uBand.value = band.half;
    } else {
      blurH.uniforms.uFocusY.value = focusY;
      blurV.uniforms.uFocusY.value = focusY;
      blurH.uniforms.uBand.value = 0.15;
      blurV.uniforms.uBand.value = 0.15;
    }
    shimmer.uniforms.uTime.value = time;
    final.uniforms.uTime.value = time;
    composer.render();
  }

  return { setMap, setFocus, setSize, render };
}