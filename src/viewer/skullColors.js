// Real-mesh regional Color-Coding (Skull, Ribs & Vertebral Column, Upper Limb, Lower Limb),
// custom user bone-group color overrides, smooth region framing & skull explosion
// directly on the genuine Z-Anatomy / BodyParts3D skeletal.glb geometry.
import * as THREE from 'three';
import { getMeshRegistry, ownMeshesOf } from './loadModel.js';
import { getRegionColorMatch, getExplodeRegionForPart, getSpineOrderIndex } from '../data/ncert.js';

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

const EXPLODE_KEYS = ['skull', 'ribs', 'spine', 'upper', 'lower'];
const explodeAmounts = {
  skull: 0,
  ribs: 0,
  spine: 0,
  upper: 0,
  lower: 0
};

// Store original rest local positions & region centroids for lossless explode/reassemble
const restPositions = new Map();
const regionCentroids = new Map();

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
  return explodeAmounts.skull;
}

export function getRegionExplode(region) {
  return explodeAmounts[region] ?? 0;
}

export function getAllExplodeStates() {
  return { ...explodeAmounts };
}

export function hasAnyExplode() {
  return EXPLODE_KEYS.some(k => explodeAmounts[k] > 0.001);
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
  if (!activeRegions[region]) {
    if (region === 'skull' && explodeAmounts.skull > 0) setRegionExplode('skull', 0, viewer);
    if (region === 'thorax') {
      if (explodeAmounts.ribs > 0) setRegionExplode('ribs', 0, viewer);
      if (explodeAmounts.spine > 0) setRegionExplode('spine', 0, viewer);
    }
    if (region === 'upper' && explodeAmounts.upper > 0) setRegionExplode('upper', 0, viewer);
    if (region === 'lower' && explodeAmounts.lower > 0) setRegionExplode('lower', 0, viewer);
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
  if (!next && hasAnyExplode()) {
    resetAllExplodes(viewer);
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

function ensureRegionRestData(region) {
  const registry = getMeshRegistry();
  const box = new THREE.Box3();
  const sideBoxes = { l: new THREE.Box3(), r: new THREE.Box3() };
  let found = 0;

  registry.forEach((node, partId) => {
    if (getExplodeRegionForPart(partId) !== region) return;
    if (!restPositions.has(partId)) {
      restPositions.set(partId, node.position.clone());
    }
    const worldBox = new THREE.Box3().setFromObject(node);
    if (!worldBox.isEmpty()) {
      box.union(worldBox);
      if (partId.endsWith('.l')) sideBoxes.l.union(worldBox);
      else if (partId.endsWith('.r')) sideBoxes.r.union(worldBox);
      found++;
    }
  });

  if (found > 0 && !regionCentroids.has(region)) {
    regionCentroids.set(region, box.getCenter(new THREE.Vector3()));
    if (!sideBoxes.l.isEmpty()) regionCentroids.set(`${region}_l`, sideBoxes.l.getCenter(new THREE.Vector3()));
    if (!sideBoxes.r.isEmpty()) regionCentroids.set(`${region}_r`, sideBoxes.r.getCenter(new THREE.Vector3()));
  }
  return box;
}

function ensureSkullRestData() {
  return ensureRegionRestData('skull');
}

function applyWorldDelta(node, rest, trueCenter, dir, mag) {
  if (node.parent) {
    const worldTarget = trueCenter.clone().addScaledVector(dir, mag);
    const localA = node.parent.worldToLocal(trueCenter.clone());
    const localB = node.parent.worldToLocal(worldTarget);
    node.position.copy(rest).add(localB.sub(localA));
  } else {
    node.position.copy(rest).addScaledVector(dir, mag);
  }
}

export function setRegionExplode(region, amount, viewer) {
  if (!EXPLODE_KEYS.includes(region)) return;
  const clamped = THREE.MathUtils.clamp(amount, 0, 1);
  explodeAmounts[region] = clamped;
  ensureRegionRestData(region);
  const registry = getMeshRegistry();
  const baseCentroid = regionCentroids.get(region) || new THREE.Vector3();

  registry.forEach((node, partId) => {
    if (getExplodeRegionForPart(partId) !== region) return;
    const rest = restPositions.get(partId);
    if (!rest) return;

    if (clamped <= 0.001) {
      node.position.copy(rest);
      return;
    }

    node.position.copy(rest);
    node.updateMatrixWorld(true);
    const trueBox = new THREE.Box3().setFromObject(node);
    const trueCenter = trueBox.getCenter(new THREE.Vector3());

    let dir = new THREE.Vector3(0, 1, 0);
    let mag = 0.14 * clamped;

    if (region === 'skull') {
      dir.copy(trueCenter).sub(baseCentroid);
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
      dir.normalize();
      if (partId === 'Mandible') { dir.set(0, -0.65, 0.72).normalize(); mag = 0.095 * clamped; }
      else if (partId === 'Frontal bone') { dir.set(0, 0.55, 0.85).normalize(); mag = 0.15 * clamped; }
      else if (partId === 'Occipital bone') { dir.set(0, 0.15, -1).normalize(); mag = 0.15 * clamped; }
      else if (partId === 'Hyoid bone') { dir.set(0, -1, 0.25).normalize(); mag = 0.18 * clamped; }
      else if (partId === 'Sphenoid bone') { dir.set(0, -0.05, 0.15).normalize(); mag = 0.05 * clamped; }
      else if (/^(Malleus|Incus|Stapes)/.test(partId)) {
        const sideSign = Math.sign(trueCenter.x - baseCentroid.x) || (partId.endsWith('.l') ? 1 : -1);
        dir.set(sideSign, -0.1, 0.1).normalize();
        mag = 0.11 * clamped;
      }
    } else if (region === 'ribs') {
      if (partId === 'Manubrium of sternum') {
        dir.set(0, 0.25, 1).normalize();
        mag = 0.18 * clamped;
      } else if (partId === 'Body of sternum') {
        dir.set(0, 0, 1).normalize();
        mag = 0.21 * clamped;
      } else if (partId === 'Xiphoid process') {
        dir.set(0, -0.25, 1).normalize();
        mag = 0.19 * clamped;
      } else {
        const sideSign = Math.sign(trueCenter.x - baseCentroid.x) || (partId.endsWith('.l') ? 1 : -1);
        const yRel = (trueCenter.y - baseCentroid.y);
        if (/^Costal cartilage/i.test(partId)) {
          dir.set(sideSign * 0.65, yRel * 0.7, 0.88).normalize();
          mag = 0.16 * clamped;
        } else {
          dir.set(sideSign * 1.0, yRel * 0.85, (trueCenter.z - baseCentroid.z) * 0.45).normalize();
          mag = 0.14 * clamped;
        }
      }
    } else if (region === 'spine') {
      const idx = getSpineOrderIndex(partId);
      const offsetUnits = idx >= 0 ? (12.5 - idx) : ((trueCenter.y - baseCentroid.y) * 40);
      dir.set(0, offsetUnits >= 0 ? 1 : -1, 0);
      mag = Math.abs(offsetUnits) * 0.016 * clamped;
    } else if (region === 'upper') {
      const side = partId.endsWith('.l') ? 'l' : 'r';
      const limbCentroid = regionCentroids.get(`upper_${side}`) || baseCentroid;
      const outSign = Math.sign(limbCentroid.x - baseCentroid.x) || (side === 'l' ? 1 : -1);
      if (/^Clavicle\./.test(partId)) {
        dir.set(outSign * 0.35, 0.9, 0.35).normalize();
        mag = 0.12 * clamped;
      } else if (/^Scapula\./.test(partId)) {
        dir.set(outSign * 0.55, 0.25, -0.82).normalize();
        mag = 0.14 * clamped;
      } else if (/^Humerus\./.test(partId)) {
        dir.set(outSign * 0.92, 0.28, 0).normalize();
        mag = 0.11 * clamped;
      } else if (/^Radius\./.test(partId)) {
        dir.set(outSign * 0.85, -0.45, 0.25).normalize();
        mag = 0.15 * clamped;
      } else if (/^Ulna\./.test(partId)) {
        dir.set(-outSign * 0.45, -0.48, -0.3).normalize();
        mag = 0.14 * clamped;
      } else if (/^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate)/.test(partId)) {
        dir.copy(trueCenter).sub(limbCentroid);
        dir.y = Math.min(dir.y, -0.35);
        if (dir.lengthSq() < 1e-6) dir.set(outSign * 0.4, -1, 0);
        dir.normalize();
        mag = 0.19 * clamped;
      } else if (/metacarpal bone\./.test(partId)) {
        dir.set(outSign * 0.35 + (trueCenter.x - limbCentroid.x) * 2.5, -0.85, 0.18).normalize();
        mag = 0.24 * clamped;
      } else {
        dir.set(outSign * 0.4 + (trueCenter.x - limbCentroid.x) * 3.0, -0.95, 0.22).normalize();
        mag = 0.30 * clamped;
      }
    } else if (region === 'lower') {
      const side = partId.endsWith('.l') ? 'l' : 'r';
      const limbCentroid = regionCentroids.get(`lower_${side}`) || baseCentroid;
      const outSign = Math.sign(limbCentroid.x - baseCentroid.x) || (side === 'l' ? 1 : -1);
      if (/^Hip bone\./.test(partId)) {
        dir.set(outSign * 0.9, 0.45, 0.08).normalize();
        mag = 0.12 * clamped;
      } else if (/^Femur\./.test(partId)) {
        dir.set(outSign * 0.96, 0.12, 0).normalize();
        mag = 0.12 * clamped;
      } else if (/^Patella\./.test(partId)) {
        dir.set(outSign * 0.12, 0.05, 1).normalize();
        mag = 0.14 * clamped;
      } else if (/^Tibia\./.test(partId)) {
        dir.set(-outSign * 0.25, -0.75, 0).normalize();
        mag = 0.13 * clamped;
      } else if (/^Fibula\./.test(partId)) {
        dir.set(outSign * 0.85, -0.65, -0.15).normalize();
        mag = 0.17 * clamped;
      } else if (/^(Talus|Calcaneus|Navicular|Cuboid|Medial cuneiform|Intermediate cuneiform|Lateral cuneiform|Sesamoid)/.test(partId)) {
        dir.set(outSign * 0.25, -0.92, 0.25).normalize();
        mag = 0.20 * clamped;
      } else if (/metatarsal bone\./.test(partId)) {
        dir.set(outSign * 0.28, -0.82, 0.52).normalize();
        mag = 0.25 * clamped;
      } else {
        dir.set(outSign * 0.3, -0.78, 0.65).normalize();
        mag = 0.31 * clamped;
      }
    }

    applyWorldDelta(node, rest, trueCenter, dir, mag);
  });

  viewer?.render();
}

export function setAllExplodeStates(states, viewer) {
  EXPLODE_KEYS.forEach(key => {
    const val = states && typeof states[key] === 'number' ? states[key] : 0;
    setRegionExplode(key, val, null);
  });
  viewer?.render();
}

export function resetAllExplodes(viewer) {
  EXPLODE_KEYS.forEach(key => {
    if (explodeAmounts[key] > 0.001) {
      setRegionExplode(key, 0, null);
    } else {
      explodeAmounts[key] = 0;
    }
  });
  viewer?.render();
}

export function setSkullExplode(amount, viewer) {
  setRegionExplode('skull', amount, viewer);
}

export function clearSkullRestCache() {
  restPositions.clear();
  regionCentroids.clear();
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
    if (region === 'ribs' || region === 'spine') {
      if (getExplodeRegionForPart(partId) === region) ids.push(partId);
      return;
    }
    const match = getRegionColorMatch(partId);
    if (match && match.region === region) ids.push(partId);
  });
  const offset = region === 'spine'
    ? new THREE.Vector3(0.75, 0.08, 0.65)
    : (region === 'thorax' || region === 'ribs')
      ? new THREE.Vector3(0.42, 0.12, 1)
      : region === 'upper'
        ? new THREE.Vector3(0.35, 0.08, 1)
        : region === 'lower'
          ? new THREE.Vector3(0.28, 0.08, 1)
          : new THREE.Vector3(0.18, 0.06, 1);
  focusParts(ids, viewer, offset, region === 'all' ? 1.88 : region === 'spine' ? 2.0 : 1.75);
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
