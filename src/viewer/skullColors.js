// Real-mesh regional Color-Coding (Skull, Ribs & Vertebral Column, Upper Limb, Lower Limb),
// custom user bone-group color overrides, smooth region framing & skull explosion
// directly on the genuine Z-Anatomy / BodyParts3D skeletal.glb geometry.
import * as THREE from 'three';
import { getMeshRegistry, ownMeshesOf } from './loadModel.js';
import { getRegionColorMatch, isSkullPart } from '../data/ncert.js';

const activeRegions = {
  skull: false,
  thorax: false,
  upper: false,
  lower: false
};

// Optional custom color overrides from user-created bone groups (partId -> hex color)
let customGroupColors = new Map();
// Temporary movement highlight overrides (e.g. Atlas C1 / Axis C2 / Occipital during Yes/No)
let movementColors = new Map();

let explodeAmount = 0;

// Store original rest local positions for lossless skull explode/reassemble
const restPositions = new Map();
const skullCentroid = new THREE.Vector3();
let centroidReady = false;

export function isSkullColorMode() {
  return activeRegions.skull;
}

export function isRegionColorActive(region) {
  return !!activeRegions[region];
}

export function getRegionColorStates() {
  return { ...activeRegions };
}

export function areAllRegionsColored() {
  return activeRegions.skull && activeRegions.thorax && activeRegions.upper && activeRegions.lower;
}

export function getSkullExplode() {
  return explodeAmount;
}

function resolveTargetColor(partId) {
  if (movementColors.has(partId)) {
    return movementColors.get(partId);
  }
  // User-created group colors take priority over regional colors
  if (customGroupColors.has(partId)) {
    return customGroupColors.get(partId);
  }
  const match = getRegionColorMatch(partId);
  if (match && activeRegions[match.region]) {
    return match.group.color;
  }
  return null;
}

export function applyAllColors(viewer) {
  const registry = getMeshRegistry();

  registry.forEach((node, partId) => {
    const color = resolveTargetColor(partId);
    const meshes = ownMeshesOf(partId);
    if (!meshes.length) return;

    meshes.forEach(mesh => {
      if (color) {
        if (!mesh.userData.__ncertOrigBase) {
          mesh.userData.__ncertOrigBase = mesh.userData.baseMaterial || mesh.material;
        }
        const prev = mesh.userData.baseMaterial;
        const orig = mesh.userData.__ncertOrigBase;

        // Avoid redundant clone/dispose if already painted this exact hex color
        if (mesh.userData.__ncertColorHex === color) return;

        const cloneMat = m => {
          const c = m.clone();
          c.color = new THREE.Color(color);
          if ('roughness' in c) c.roughness = 0.56;
          if ('metalness' in c) c.metalness = 0.04;
          c.needsUpdate = true;
          return c;
        };
        const colored = Array.isArray(orig) ? orig.map(cloneMat) : cloneMat(orig);
        mesh.userData.baseMaterial = colored;
        mesh.material = colored;
        mesh.userData.ownsMaterial = false;
        mesh.userData.__ncertColorHex = color;

        if (prev && prev !== orig) {
          (Array.isArray(prev) ? prev : [prev]).forEach(m => m.dispose());
        }
      } else if (mesh.userData.__ncertOrigBase) {
        const prev = mesh.userData.baseMaterial;
        const orig = mesh.userData.__ncertOrigBase;
        mesh.userData.baseMaterial = orig;
        mesh.material = orig;
        mesh.userData.ownsMaterial = false;
        delete mesh.userData.__ncertOrigBase;
        delete mesh.userData.__ncertColorHex;
        if (prev && prev !== orig) {
          (Array.isArray(prev) ? prev : [prev]).forEach(m => m.dispose());
        }
      }
    });
  });

  viewer?.render();
}

export function applySkullColorsToMeshes(viewer) {
  applyAllColors(viewer);
}

export function setRegionColorMode(region, on, viewer, focus = false) {
  if (!(region in activeRegions)) return;
  activeRegions[region] = !!on;
  applyAllColors(viewer);
  if (region === 'skull' && !activeRegions.skull && explodeAmount > 0) {
    setSkullExplode(0, viewer);
  }
  if (focus && viewer) {
    focusRegion(region, viewer);
  }
}

export function setRegionColorStates(states, viewer) {
  if (!states) return;
  activeRegions.skull = !!states.skull;
  activeRegions.thorax = !!states.thorax;
  activeRegions.upper = !!states.upper;
  activeRegions.lower = !!states.lower;
  applyAllColors(viewer);
}

export function setAllRegionColors(on, viewer) {
  const next = !!on;
  activeRegions.skull = next;
  activeRegions.thorax = next;
  activeRegions.upper = next;
  activeRegions.lower = next;
  applyAllColors(viewer);
  if (!next && explodeAmount > 0) {
    setSkullExplode(0, viewer);
  }
}

export function setCustomGroupColorOverrides(colorMap, viewer) {
  customGroupColors = colorMap instanceof Map ? new Map(colorMap) : new Map();
  applyAllColors(viewer);
}

export function setMovementColorOverrides(colorMap, viewer) {
  movementColors = colorMap instanceof Map ? new Map(colorMap) : new Map();
  applyAllColors(viewer);
}

export function setSkullColorMode(on, viewer, focus = false) {
  setRegionColorMode('skull', on, viewer, focus);
}

function ensureSkullRestData() {
  const registry = getMeshRegistry();
  const box = new THREE.Box3();
  let found = 0;

  registry.forEach((node, partId) => {
    if (!isSkullPart(partId)) return;
    if (!restPositions.has(partId)) {
      restPositions.set(partId, node.position.clone());
    }
    const worldBox = new THREE.Box3().setFromObject(node);
    if (!worldBox.isEmpty()) {
      box.union(worldBox);
      found++;
    }
  });

  if (found > 0 && !centroidReady) {
    box.getCenter(skullCentroid);
    centroidReady = true;
  }
  return box;
}

export function setSkullExplode(amount, viewer) {
  explodeAmount = THREE.MathUtils.clamp(amount, 0, 1);
  ensureSkullRestData();
  const registry = getMeshRegistry();

  registry.forEach((node, partId) => {
    if (!isSkullPart(partId)) return;
    const rest = restPositions.get(partId);
    if (!rest) return;

    if (explodeAmount <= 0.001) {
      node.position.copy(rest);
      return;
    }

    node.position.copy(rest);
    node.updateMatrixWorld(true);
    const trueBox = new THREE.Box3().setFromObject(node);
    const trueCenter = trueBox.getCenter(new THREE.Vector3());

    let dir = trueCenter.clone().sub(skullCentroid);
    if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
    dir.normalize();

    let mag = 0.14 * explodeAmount;
    if (partId === 'Mandible') { dir.set(0, -0.65, 0.72).normalize(); mag = 0.095 * explodeAmount; }
    else if (partId === 'Frontal bone') { dir.set(0, 0.55, 0.85).normalize(); mag = 0.15 * explodeAmount; }
    else if (partId === 'Occipital bone') { dir.set(0, 0.15, -1).normalize(); mag = 0.15 * explodeAmount; }
    else if (partId === 'Hyoid bone') { dir.set(0, -1, 0.25).normalize(); mag = 0.18 * explodeAmount; }
    else if (partId === 'Sphenoid bone') { dir.set(0, -0.05, 0.15).normalize(); mag = 0.05 * explodeAmount; }
    else if (/^(Malleus|Incus|Stapes)/.test(partId)) {
      dir.set(partId.endsWith('.l') ? 1 : -1, -0.1, 0.1).normalize();
      mag = 0.11 * explodeAmount;
    }

    if (node.parent) {
      const worldTarget = trueCenter.clone().addScaledVector(dir, mag);
      const localA = node.parent.worldToLocal(trueCenter.clone());
      const localB = node.parent.worldToLocal(worldTarget);
      node.position.copy(rest).add(localB.sub(localA));
    } else {
      node.position.copy(rest).addScaledVector(dir, mag);
    }
  });

  viewer?.render();
}

export function clearSkullRestCache() {
  restPositions.clear();
  centroidReady = false;
}

export function focusParts(partIds, viewer, viewOffset = new THREE.Vector3(0.22, 0.08, 1), pad = 2.0) {
  if (!viewer || !partIds.length) return;
  const registry = getMeshRegistry();
  const box = new THREE.Box3();
  let found = 0;

  partIds.forEach(id => {
    const node = registry.get(id);
    if (!node) return;
    const b = new THREE.Box3().setFromObject(node);
    if (!b.isEmpty()) {
      box.union(b);
      found++;
    }
  });

  if (!found || box.isEmpty()) return;

  const { camera, controls } = viewer;
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const vFov = THREE.MathUtils.degToRad(camera.fov || 50);
  const aspect = Math.max(0.35, camera.aspect || 1);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const distV = size.y / (2 * Math.tan(vFov / 2));
  const distH = Math.max(size.x, size.z * 0.8) / (2 * Math.tan(hFov / 2));
  const dist = Math.max(0.24, Math.max(distV, distH) * Math.max(1.22, pad * 0.78));

  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const targetPos = center.clone().add(viewOffset.clone().normalize().multiplyScalar(dist));

  const startTime = performance.now();
  const duration = 520;
  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const e = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(startPos, targetPos, e);
    controls.target.lerpVectors(startTarget, center, e);
    controls.update();
    viewer.render();
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

export function focusRegion(region, viewer) {
  if (!viewer) return;
  if (region === 'skull') {
    focusSkull(viewer);
    return;
  }
  const ids = [];
  getMeshRegistry().forEach((_, partId) => {
    if (region === 'all') {
      ids.push(partId);
      return;
    }
    const match = getRegionColorMatch(partId);
    if (match && match.region === region) ids.push(partId);
  });
  const offset = region === 'thorax'
    ? new THREE.Vector3(0.42, 0.12, 1)
    : region === 'upper'
      ? new THREE.Vector3(0.35, 0.08, 1)
      : region === 'lower'
        ? new THREE.Vector3(0.28, 0.08, 1)
        : new THREE.Vector3(0.18, 0.06, 1);
  focusParts(ids, viewer, offset, region === 'all' ? 1.88 : 1.75);
}

export function focusSkull(viewer) {
  if (!viewer) return;
  const box = ensureSkullRestData();
  if (box.isEmpty()) return;

  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const dist = Math.max(0.45, maxDim * 2.15);

  const { camera, controls } = viewer;
  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const targetPos = center.clone().add(new THREE.Vector3(0.22, 0.08, 1).normalize().multiplyScalar(dist));

  const startTime = performance.now();
  const duration = 520;
  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const e = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(startPos, targetPos, e);
    controls.target.lerpVectors(startTarget, center, e);
    controls.update();
    viewer.render();
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
