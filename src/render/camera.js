const BATTLE_PITCH_DEG = 37;
const ROTATE_DURATION = 0.3;
const ZOOM_LEVELS = [8, 12, 16, 22];
const ZOOM_DURATION = 0.25;
const TOWN_LERP = 0.05;

function ease(t) { return t * t * (3 - 2 * t); }

function createCamera() {
  const position = { x: 0, y: 0, z: 0 };
  Object.defineProperty(position, 'length', {
    value: function() { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); },
    enumerable: false,
  });
  Object.defineProperty(position, 'set', {
    value: function(x, y, z) { this.x = x; this.y = y; this.z = z; },
    enumerable: false,
  });
  Object.defineProperty(position, 'lerp', {
    value: function(v, t) {
      this.x += (v.x - this.x) * t;
      this.y += (v.y - this.y) * t;
      this.z += (v.z - this.z) * t;
    },
    enumerable: false,
  });

  return {
    position,
    aspect: 1,
    updateProjectionMatrix() {},
    lookAt(target) {},
  };
}

export function battleCamera(scene) {
  const camera = createCamera();
  let target = { x: 0, y: 0, z: 0 };
  let angle = Math.PI / 4;
  const pitch = BATTLE_PITCH_DEG * Math.PI / 180;
  let dist = 14;
  let rotateFrom = angle, rotateTo = angle, rotateT = 1;
  let zoomLevel = 1, zoomFrom = dist, zoomTo = dist, zoomT = 1;
  let disposed = false;

  function apply() {
    const h = dist * Math.cos(pitch);
    camera.position.x = target.x + h * Math.cos(angle);
    camera.position.y = target.y + dist * Math.sin(pitch);
    camera.position.z = target.z + h * Math.sin(angle);
    camera.lookAt(target);
    scene.lookAt?.(target.x, target.y, target.z);
  }

  apply();

  return {
    scene,
    camera,
    frame(t) {
      target = { x: t.x, y: t.y, z: t.z };
      apply();
    },
    update(dt) {
      if (disposed) return;
      let needsApply = false;
      if (rotateT < 1) {
        rotateT += dt / ROTATE_DURATION;
        if (rotateT >= 1) {
          rotateT = 1;
          angle = rotateTo;
        } else {
          angle = rotateFrom + (rotateTo - rotateFrom) * ease(rotateT);
        }
        needsApply = true;
      }
      if (zoomT < 1) {
        zoomT += dt / ZOOM_DURATION;
        if (zoomT >= 1) {
          zoomT = 1;
          dist = zoomTo;
        } else {
          dist = zoomFrom + (zoomTo - zoomFrom) * ease(zoomT);
        }
        needsApply = true;
      }
      if (needsApply) apply();
    },
    resize(w, h) {
      camera.aspect = w / h || 1;
      camera.updateProjectionMatrix();
    },
    dispose() { disposed = true; },
    rotate(dir) {
      if (disposed) return;
      rotateFrom = angle;
      rotateTo = angle + dir * Math.PI / 2;
      rotateT = 0;
    },
    zoom(dir) {
      if (disposed) return;
      zoomLevel = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, zoomLevel + dir));
      zoomFrom = dist;
      zoomTo = ZOOM_LEVELS[zoomLevel];
      zoomT = 0;
    },
  };
}

export function townCamera(scene) {
  const camera = createCamera();
  let target = { x: 0, y: 0, z: 0 };
  let disposed = false;

  return {
    scene,
    camera,
    frame(t) {
      target = { x: t.x, y: t.y, z: t.z };
    },
    update(dt) {
      if (disposed) return;
      camera.position.lerp(target, TOWN_LERP);
      camera.lookAt(target);
      scene.lookAt?.(target.x, target.y, target.z);
    },
    resize(w, h) {
      camera.aspect = w / h || 1;
      camera.updateProjectionMatrix();
    },
    dispose() { disposed = true; },
    rotate() {},
    zoom() {},
  };
}