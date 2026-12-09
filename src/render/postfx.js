import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { grade, PALETTE } from '../art/palette.js';

// ART §7 per-map overrides: fog density, bloom strength, vignette edge alpha, gradeStrength.
const MAPS = {
  b1: { fog: 0.012, bloom: 0.5, vignette: 0.3, gradeStrength: 0.5 },
  b2: { fog: 0.008, bloom: 0.45, vignette: 0.25, gradeStrength: 0.4 },
  b3: { fog: 0.015, bloom: 0.6, vignette: 0.35, gradeStrength: 0.7 },
  b4: { fog: 0.022, bloom: 0.7, vignette: 0.45, gradeStrength: 0.8, grain: 3 / 255 },
  b5: { fog: 0.018, bloom: 0.8, vignette: 0.4 },
  town: { fog: 0.006, bloom: 0.4, vignette: 0.2, gradeStrength: 0.4 },
  world: { fog: 0, bloom: 0.3, vignette: 0.3, gradeStrength: 0.5 },
  title: { fog: 0.01, bloom: 0.5, vignette: 0.5, gradeStrength: 0.4 },
};
const NEUTRAL = { fog: 0, bloom: 0.55, vignette: 0.35, gradeStrength: 0.5 };

// ART §7 defaults: bloom threshold 0.72 strength 0.55 radius 0.4; vignette edge 0.35 radius 0.75.
// Tilt-shift: band 12% of screen height, blur ramps to max 6px at 30% past band edges.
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
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec3 uTint; uniform float uExposure; uniform float uGradeStrength;
    uniform float uVignette; uniform float uVignetteRadius; uniform float uGrain; uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb = mix(c.rgb, c.rgb * uTint, uGradeStrength) * uExposure;
      c.rgb = (c.rgb - 0.5) * 1.08 + 0.5;
      float d = distance(vUv, vec2(0.5)) / uVignetteRadius;
      c.rgb *= 1.0 - uVignette * smoothstep(0.5, 1.0, d);
      float n = fract(sin(dot(vUv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453);
      c.rgb += (n - 0.5) * uGrain;
      gl_FragColor = c;
    }
  `,
};

// 2-pass box blur, masked to tilt-shift band (ART §7: band 12% of height, max 6px at 30% past edges).
const BlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    uDir: { value: new THREE.Vector2(1, 0) },
    uRes: { value: new THREE.Vector2(1, 1) },
    uFocusY: { value: 0.5 },
    uBand: { value: 0.06 },
    uMaxPx: { value: 6 },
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

  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.4, 0.72);
  composer.addPass(bloom);

  const blurH = new ShaderPass(BlurShader);
  const blurV = new ShaderPass(BlurShader);
  composer.addPass(blurH);
  composer.addPass(blurV);

  const final = new ShaderPass(FinalShader);
  composer.addPass(final);
  composer.addPass(new OutputPass());

  const fogColor = new THREE.Color();
  const ink = new THREE.Color(PALETTE.ink);

  function setMap(mapId) {
    const cfg = MAPS[String(mapId || '').toLowerCase()] || NEUTRAL;
    const g = grade(mapId);
    bloom.strength = cfg.bloom;
    final.uniforms.uGradeStrength.value = cfg.gradeStrength;
    final.uniforms.uExposure.value = g.exposure;
    final.uniforms.uVignette.value = cfg.vignette;
    final.uniforms.uGrain.value = cfg.grain || 0;
    final.uniforms.uTint.value.set(g.tint);
    fogColor.set(g.tint).lerp(ink, 0.4);
    if (cfg.fog > 0) {
      if (!scene.fog || scene.fog.isFogExp2 === undefined || !scene.fog.isFogExp2) scene.fog = new THREE.FogExp2(fogColor.getHex(), cfg.fog);
      else { scene.fog.color.copy(fogColor); scene.fog.density = cfg.fog; }
    } else if (scene.fog) scene.fog = null;
  }

  function setSize(w, h) {
    composer.setSize(w, h);
    blurH.uniforms.uRes.value.set(w, h);
    blurV.uniforms.uRes.value.set(w, h);
  }

  let time = 0;
  function render(dt) {
    time += dt;
    // Focus band tracks the active unit's screen position; shortcut: centre screen.
    blurH.uniforms.uFocusY.value = 0.5;
    blurV.uniforms.uFocusY.value = 0.5;
    final.uniforms.uTime.value = time;
    composer.render();
  }

  return { setMap, setSize, render };
}