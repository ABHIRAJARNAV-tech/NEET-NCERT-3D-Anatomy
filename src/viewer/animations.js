// Procedural Biomechanical Engine executing all 1,000 movements & reflexes
// directly on the genuine static Z-Anatomy / BodyParts3D skeletal + joint meshes.
import * as THREE from 'three';
import { getMeshRegistry } from './loadModel.js';
import { isSkullPart } from '../data/ncert.js';
import { getMovementById, NEET_MOVEMENTS } from '../data/neetMovements.js';
import { setSkullExplode, getSkullExplode, clearSkullRestCache } from './skullColors.js';

export const ANIMATION_LIST = NEET_MOVEMENTS;

let rig = null;
let activeMovement = null;
let playing = false;
let speed = 1.0;
let simTime = 0;
let lastFrameTs = 0;
let rafId = null;
let boundViewer = null;
const listeners = new Set();

function emit() {
  const s = getAnimationState();
  listeners.forEach(cb => cb(s));
}

export function subscribeAnimation(cb) {
  listeners.add(cb);
  cb(getAnimationState());
  return () => listeners.delete(cb);
}

export function getAnimationState() {
  return {
    activeAnim: activeMovement?.id || null,
    activeMovement,
    playing,
    speed
  };
}

function getBox(id) {
  const node = getMeshRegistry().get(id);
  if (!node) return null;
  node.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(node);
  return b.isEmpty() ? null : b;
}

function getCenter(id) {
  const b = getBox(id);
  return b ? b.getCenter(new THREE.Vector3()) : null;
}

function classifyBone(partId, node) {
  // Only bind skeletal bones & cleanly matching joint structures
  const sys = node?.userData?.system;
  if (sys && sys !== 'skeletal' && sys !== 'joints') return null;

  const side = partId.endsWith('.l') ? 'l' : partId.endsWith('.r') ? 'r' : null;
  const low = partId.toLowerCase();

  if (sys === 'joints') {
    if (!side) return null;
    if (/ankle|talocrural|tars|metatars|calcane|subtalar|toe|foot/.test(low)) return `ankle_${side}`;
    if (/knee|patell|tibio|menisc|cruciate|fibul/.test(low)) return `knee_${side}`;
    if (/hip|femoral|acetabul|iliofemoral|ischiofemoral|pubofemoral/.test(low)) return `hip_${side}`;
    if (/wrist|carpal|metacarp|radiocarpal|hand|finger|thumb|palmar/.test(low)) return `wrist_${side}`;
    if (/elbow|radioulnar|humeroradial|humeroulnar|annular ligament/.test(low)) return `elbow_${side}`;
    if (/shoulder|glenohumeral|coracohumeral|acromioclavicular/.test(low)) return `shoulder_${side}`;
    return null;
  }

  if (side) {
    if (/^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone|Sesamoid bones of foot)\.[lr]$/.test(partId)) {
      return `ankle_${side}`;
    }
    if (/metatarsal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of foot\.[lr]$/.test(partId)) {
      return `ankle_${side}`;
    }
    if (/^(Tibia|Fibula|Patella)\.[lr]$/.test(partId)) {
      return `knee_${side}`;
    }
    if (/^Femur\.[lr]$/.test(partId)) {
      return `hip_${side}`;
    }
    if (/^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone\.[lr]$/.test(partId)) {
      return `wrist_${side}`;
    }
    if (/metacarpal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of hand\.[lr]$/.test(partId)) {
      return `wrist_${side}`;
    }
    if (/^(Radius|Ulna)\.[lr]$/.test(partId)) {
      return `elbow_${side}`;
    }
    if (/^Humerus\.[lr]$/.test(partId)) {
      return `shoulder_${side}`;
    }
    if (/^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib\.[lr]$/.test(partId) || /^Costal cartilage of .+ rib\.[lr]$/.test(partId)) {
      return `rib_${side}`;
    }
    if (/^(Clavicle|Scapula)\.[lr]$/.test(partId)) {
      return 'spine';
    }
    if (/^Hip bone\.[lr]$/.test(partId)) {
      return 'root';
    }
  }

  if (partId === 'Axis (C2)') return 'c2';
  if (partId === 'Atlas (C1)') return 'c1';
  if (isSkullPart(partId)) return 'skull';
  if (/^(Thyroid cartilage|Cricoid cartilage|Arytenoid cartilage|Corniculate cartilage)/.test(partId)) {
    return 'spine';
  }
  if (/^(Manubrium of sternum|Body of sternum|Xiphoid process)$/.test(partId)) {
    return 'sternum';
  }
  if (/^Vertebra (C[3-7]|T\d+|L[1-5])$/.test(partId)) {
    return 'spine';
  }
  if (partId === 'Sacrum' || partId === 'Coccyx') {
    return 'root';
  }
  return null;
}

function makePivot(worldPos, parent) {
  const g = new THREE.Group();
  g.position.copy(worldPos);
  parent.add(g);
  g.updateMatrixWorld(true);
  return g;
}

function buildRig(viewer) {
  if (rig) return rig;
  if (!viewer?.scene) return null;

  if (getSkullExplode() > 0) {
    setSkullExplode(0, viewer);
  }
  viewer.scene.updateMatrixWorld(true);

  const femurL = getBox('Femur.l');
  const femurR = getBox('Femur.r');
  const tibiaL = getBox('Tibia.l');
  const tibiaR = getBox('Tibia.r');
  const talusL = getBox('Talus.l');
  const talusR = getBox('Talus.r');
  const humerusL = getBox('Humerus.l');
  const humerusR = getBox('Humerus.r');
  const radiusL = getBox('Radius.l');
  const radiusR = getBox('Radius.r');
  const scaphL = getBox('Scaphoid bone.l');
  const scaphR = getBox('Scaphoid bone.r');
  const sacrum = getBox('Sacrum');
  const l5 = getBox('Vertebra L5');
  const atlas = getBox('Atlas (C1)');
  const sternum = getCenter('Body of sternum');
  const t6 = getCenter('Vertebra T6');

  if (!femurL || !femurR || !humerusL || !humerusR || !sacrum) {
    return null;
  }

  const hLC = humerusL.getCenter(new THREE.Vector3());
  const hRC = humerusR.getCenter(new THREE.Vector3());
  const leftSign = hLC.x >= hRC.x ? 1 : -1;
  const frontSign = (sternum && t6 && sternum.z < t6.z) ? -1 : 1;

  const rootPos = sacrum.getCenter(new THREE.Vector3());
  rootPos.y = (femurL.max.y + femurR.max.y) * 0.5 + 0.04;

  const spinePos = l5
    ? new THREE.Vector3(l5.getCenter(new THREE.Vector3()).x, l5.min.y, l5.getCenter(new THREE.Vector3()).z)
    : rootPos.clone().add(new THREE.Vector3(0, 0.09, 0));

  const neckPos = atlas
    ? atlas.getCenter(new THREE.Vector3())
    : new THREE.Vector3(spinePos.x, Math.max(humerusL.max.y, humerusR.max.y) + 0.14, spinePos.z);

  const hipPos = (box, sideSign) => {
    const c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return new THREE.Vector3(c.x - sideSign * size.x * 0.25, box.max.y - size.y * 0.06, c.z);
  };
  const kneePos = (fBox, tBox) => {
    const fc = fBox.getCenter(new THREE.Vector3());
    const tc = tBox ? tBox.getCenter(new THREE.Vector3()) : fc;
    return new THREE.Vector3((fc.x + tc.x) * 0.5, tBox ? tBox.max.y - 0.01 : fBox.min.y, (fc.z + tc.z) * 0.5);
  };
  const anklePos = (tBox, taBox) => {
    const c = taBox ? taBox.getCenter(new THREE.Vector3()) : tBox.getCenter(new THREE.Vector3());
    return new THREE.Vector3(c.x, taBox ? taBox.max.y - 0.01 : tBox.min.y, c.z);
  };
  const shoulderPos = (box, sideSign) => {
    const c = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    return new THREE.Vector3(c.x - sideSign * size.x * 0.16, box.max.y - size.y * 0.09, c.z);
  };
  const elbowPos = (hBox, rBox) => {
    const hc = hBox.getCenter(new THREE.Vector3());
    return new THREE.Vector3(hc.x, rBox ? (hBox.min.y + rBox.max.y) * 0.5 : hBox.min.y, hc.z);
  };
  const wristPos = (rBox, sBox) => {
    const c = sBox ? sBox.getCenter(new THREE.Vector3()) : rBox.getCenter(new THREE.Vector3());
    return new THREE.Vector3(c.x, sBox ? sBox.max.y : rBox.min.y, c.z);
  };

  const ribCenterY = sternum ? sternum.y : (neckPos.y + spinePos.y) * 0.58;
  const ribZ = t6 ? t6.z : spinePos.z;
  const ribLPos = new THREE.Vector3(spinePos.x + leftSign * 0.025, ribCenterY, ribZ);
  const ribRPos = new THREE.Vector3(spinePos.x - leftSign * 0.025, ribCenterY, ribZ);

  const rootHolder = new THREE.Group();
  rootHolder.name = '__ncertAnimRig';
  viewer.scene.add(rootHolder);
  rootHolder.updateMatrixWorld(true);

  const root = makePivot(rootPos, rootHolder);
  const spine = makePivot(spinePos.clone().sub(rootPos), root);
  const axisBox = getBox('Axis (C2)');
  const c2Pos = axisBox
    ? axisBox.getCenter(new THREE.Vector3())
    : neckPos.clone().add(new THREE.Vector3(0, -0.022, 0));
  const c1Pos = atlas
    ? atlas.getCenter(new THREE.Vector3())
    : neckPos.clone();
  const skullPos = atlas
    ? new THREE.Vector3(c1Pos.x, atlas.max.y, c1Pos.z)
    : neckPos.clone().add(new THREE.Vector3(0, 0.015, 0));

  const c2 = makePivot(c2Pos.clone().sub(spinePos), spine);
  const c1 = makePivot(c1Pos.clone().sub(c2Pos), c2);
  const skull = makePivot(skullPos.clone().sub(c1Pos), c1);
  const neck = skull;
  const ribL = makePivot(ribLPos.clone().sub(spinePos), spine);
  const ribR = makePivot(ribRPos.clone().sub(spinePos), spine);
  const sternumPivot = makePivot(
    (sternum || spinePos.clone().add(new THREE.Vector3(0, 0.3, frontSign * 0.12))).clone().sub(spinePos),
    spine
  );

  const sLPos = shoulderPos(humerusL, leftSign);
  const sRPos = shoulderPos(humerusR, -leftSign);
  const eLPos = elbowPos(humerusL, radiusL);
  const eRPos = elbowPos(humerusR, radiusR);
  const wLPos = radiusL ? wristPos(radiusL, scaphL) : eLPos.clone().add(new THREE.Vector3(0, -0.25, 0));
  const wRPos = radiusR ? wristPos(radiusR, scaphR) : eRPos.clone().add(new THREE.Vector3(0, -0.25, 0));

  const shoulderL = makePivot(sLPos.clone().sub(spinePos), spine);
  const elbowL = makePivot(eLPos.clone().sub(sLPos), shoulderL);
  const wristL = makePivot(wLPos.clone().sub(eLPos), elbowL);

  const shoulderR = makePivot(sRPos.clone().sub(spinePos), spine);
  const elbowR = makePivot(eRPos.clone().sub(sRPos), shoulderR);
  const wristR = makePivot(wRPos.clone().sub(eRPos), elbowR);

  const hLPos = hipPos(femurL, leftSign);
  const hRPos = hipPos(femurR, -leftSign);
  const kLPos = kneePos(femurL, tibiaL);
  const kRPos = kneePos(femurR, tibiaR);
  const aLPos = tibiaL ? anklePos(tibiaL, talusL) : kLPos.clone().add(new THREE.Vector3(0, -0.4, 0));
  const aRPos = tibiaR ? anklePos(tibiaR, talusR) : kRPos.clone().add(new THREE.Vector3(0, -0.4, 0));

  const hipL = makePivot(hLPos.clone().sub(rootPos), root);
  const kneeL = makePivot(kLPos.clone().sub(hLPos), hipL);
  const ankleL = makePivot(aLPos.clone().sub(kLPos), kneeL);

  const hipR = makePivot(hRPos.clone().sub(rootPos), root);
  const kneeR = makePivot(kRPos.clone().sub(hRPos), hipR);
  const ankleR = makePivot(aRPos.clone().sub(kRPos), kneeR);

  const pivots = {
    root, spine, c2, c1, skull, neck, rib_l: ribL, rib_r: ribR, sternum: sternumPivot,
    shoulder_l: shoulderL, elbow_l: elbowL, wrist_l: wristL,
    shoulder_r: shoulderR, elbow_r: elbowR, wrist_r: wristR,
    hip_l: hipL, knee_l: kneeL, ankle_l: ankleL,
    hip_r: hipR, knee_r: kneeR, ankle_r: ankleR
  };

  const saved = [];
  getMeshRegistry().forEach((node, partId) => {
    const slot = classifyBone(partId, node);
    if (!slot || !pivots[slot] || !node.parent) return;

    saved.push({
      node,
      parent: node.parent,
      position: node.position.clone(),
      quaternion: node.quaternion.clone(),
      scale: node.scale.clone()
    });
    pivots[slot].attach(node);
  });

  rig = {
    holder: rootHolder,
    pivots,
    saved,
    leftSign,
    frontSign,
    restRootPos: root.position.clone(),
    restSternumPos: sternumPivot.position.clone(),
    swingFwdAxis: new THREE.Vector3(-frontSign, 0, 0),
    pitchFwdAxis: new THREE.Vector3(frontSign, 0, 0),
    abductLeftAxis: new THREE.Vector3(0, 0, leftSign),
    abductRightAxis: new THREE.Vector3(0, 0, -leftSign),
    yawAxis: new THREE.Vector3(0, 1, 0)
  };
  return rig;
}

function resetPivots(r) {
  Object.values(r.pivots).forEach(p => p.quaternion.identity());
  r.pivots.root.position.copy(r.restRootPos);
  r.pivots.sternum.position.copy(r.restSternumPos);
}

const _q = new THREE.Quaternion();
function rot(pivot, axis, angle) {
  if (!angle) return;
  _q.setFromAxisAngle(axis, angle);
  pivot.quaternion.multiply(_q);
}

// Sharp spike pulse (0..1) mimicking real reflex arcs (tap -> instant jerk -> relax)
function reflexPulse(t, period = 1.6) {
  const u = ((t % period) + period) % period;
  if (u < 0.14) return Math.sin((u / 0.14) * (Math.PI / 2));
  if (u < 0.65) return Math.exp(-(u - 0.14) * 5.2);
  return 0;
}

function sideWeights(side, t, freq = 1) {
  if (side === 'l') return { l: 1, r: 0, sL: Math.sin(t), sR: 0 };
  if (side === 'r') return { l: 0, r: 1, sL: 0, sR: Math.sin(t) };
  if (side === 'alt') return { l: 1, r: 1, sL: Math.sin(t), sR: Math.sin(t + Math.PI * (freq < 0 ? -1 : 1)) };
  return { l: 1, r: 1, sL: Math.sin(t), sR: Math.sin(t) };
}

function applyRecipe(r, recipe, rawT) {
  resetPivots(r);
  const { pivots: p, swingFwdAxis: sf, pitchFwdAxis: pf, abductLeftAxis: abL, abductRightAxis: abR, yawAxis: yw } = r;
  const mode = recipe?.mode || 'walk';
  const side = recipe?.side || 'both';
  const amp = recipe?.amp ?? 1.0;
  const freq = recipe?.freq ?? 1.0;
  const lean = recipe?.lean ?? 0;
  const sec = recipe?.secondary ?? 0;
  const t = rawT * freq;

  // --- HEAD & NECK (TRUE Atlanto-occipital / Atlanto-axial / Subaxial biomechanics) ---
  if (mode === 'yesNod') {
    // YES = Atlanto-occipital condyloid joint: ONLY Skull nods on Atlas (C1). C1 & C2 stay 100% FIXED!
    const k = sec ? Math.sin(t * 4.4) * Math.max(0, Math.sin(t * 1.4)) : Math.sin(t * 3.2);
    rot(p.skull, pf, lean + k * 0.34 * amp);
  } else if (mode === 'noShake') {
    // NO = Atlanto-axial pivot joint: Atlas (C1) + Skull pivot around Axis (C2) dens. C2 stays 100% FIXED!
    rot(p.c1, yw, Math.sin(t * 3.6) * 0.56 * amp);
  } else if (mode === 'headTurn') {
    const dir = side === 'l' ? 1 : -1;
    const k = (Math.sin(t * 2.1 - Math.PI / 2) + 1) * 0.5;
    rot(p.c1, yw, dir * k * 0.72 * amp);
    if (sec) rot(p.spine, yw, dir * k * 0.28 * sec * amp);
  } else if (mode === 'headTilt') {
    const k = side === 'alt' ? Math.sin(t * 2.2) : (side === 'l' ? 1 : -1) * (Math.sin(t * 2.2 - Math.PI / 2) + 1) * 0.5;
    rot(p.c2, abL, k * 0.18 * amp);
    rot(p.c1, abL, k * 0.10 * amp);
    rot(p.skull, abL, k * 0.14 * amp);
  } else if (mode === 'headCircle') {
    const dir = side === 'l' ? -1 : 1;
    rot(p.skull, pf, Math.sin(t * 2.2) * 0.26 * amp);
    rot(p.c2, abL, dir * Math.cos(t * 2.2) * 0.22 * amp);
  } else if (mode === 'headDiag') {
    const dir = side === 'l' ? 1 : -1;
    const k = (Math.sin(t * 2.4 - Math.PI / 2) + 1) * 0.5;
    rot(p.c1, yw, dir * k * 0.48 * amp);
    rot(p.skull, pf, lean * k * amp);
  } else if (mode === 'headCombo') {
    const phase = ((t % 6) + 6) % 6;
    if (phase < 3) rot(p.skull, pf, Math.sin(phase * Math.PI * 1.33) * 0.34 * amp);
    else rot(p.c1, yw, Math.sin((phase - 3) * Math.PI * 1.33) * 0.55 * amp);

  // --- REFLEXES ---
  } else if (mode === 'reflexKnee') {
    const k = reflexPulse(t, 1.5);
    if (side !== 'l') {
      rot(p.hip_r, sf, 0.72);
      rot(p.knee_r, sf, -0.92 + k * 0.88 * amp);
    }
    if (side !== 'r') {
      rot(p.hip_l, sf, 0.72);
      rot(p.knee_l, sf, -0.92 + k * 0.88 * amp);
    }
    p.root.position.y = r.restRootPos.y - 0.14;
  } else if (mode === 'reflexAnkle') {
    const k = reflexPulse(t, 1.5);
    if (side !== 'l') rot(p.ankle_r, sf, -k * 0.65 * amp);
    if (side !== 'r') rot(p.ankle_l, sf, -k * 0.65 * amp);
  } else if (mode === 'reflexBiceps') {
    const k = reflexPulse(t, 1.4);
    if (side !== 'l') {
      rot(p.shoulder_r, sf, 0.25);
      rot(p.elbow_r, sf, 0.35 + k * 1.15 * amp);
    }
    if (side !== 'r') {
      rot(p.shoulder_l, sf, 0.25);
      rot(p.elbow_l, sf, 0.35 + k * 1.15 * amp);
    }
  } else if (mode === 'reflexTriceps') {
    const k = reflexPulse(t, 1.4);
    if (side !== 'l') {
      rot(p.shoulder_r, sf, 0.55);
      rot(p.elbow_r, sf, 1.35 - k * 1.1 * amp);
    }
    if (side !== 'r') {
      rot(p.shoulder_l, sf, 0.55);
      rot(p.elbow_l, sf, 1.35 - k * 1.1 * amp);
    }
  } else if (mode === 'reflexWithdrawHand') {
    const k = reflexPulse(t, 1.8);
    if (side !== 'l') {
      rot(p.shoulder_r, sf, 0.9 - k * 1.15 * amp);
      rot(p.elbow_r, sf, 0.15 + k * 1.55 * amp);
      rot(p.spine, yw, k * 0.2 * amp);
    }
    if (side !== 'r') {
      rot(p.shoulder_l, sf, 0.9 - k * 1.15 * amp);
      rot(p.elbow_l, sf, 0.15 + k * 1.55 * amp);
      rot(p.spine, yw, -k * 0.2 * amp);
    }
  } else if (mode === 'reflexWithdrawFoot') {
    const k = reflexPulse(t, 1.8);
    if (side === 'r') {
      rot(p.hip_r, sf, k * 1.05 * amp);
      rot(p.knee_r, sf, -k * 1.25 * amp);
      rot(p.ankle_r, sf, k * 0.35 * amp);
      rot(p.spine, pf, k * 0.12 * amp);
    } else {
      rot(p.hip_l, sf, k * 1.05 * amp);
      rot(p.knee_l, sf, -k * 1.25 * amp);
      rot(p.ankle_l, sf, k * 0.35 * amp);
      rot(p.spine, pf, k * 0.12 * amp);
    }
  } else if (mode === 'reflexCrossed') {
    const k = reflexPulse(t, 2.0);
    if (side === 'r') {
      rot(p.hip_r, sf, k * 1.0 * amp);
      rot(p.knee_r, sf, -k * 1.3 * amp);
      rot(p.hip_l, sf, -k * 0.25 * amp);
      rot(p.knee_l, sf, k * 0.05);
      rot(p.shoulder_l, abL, k * 0.65 * amp);
      rot(p.shoulder_r, abR, k * 0.45 * amp);
    } else {
      rot(p.hip_l, sf, k * 1.0 * amp);
      rot(p.knee_l, sf, -k * 1.3 * amp);
      rot(p.hip_r, sf, -k * 0.25 * amp);
      rot(p.shoulder_r, abR, k * 0.65 * amp);
      rot(p.shoulder_l, abL, k * 0.45 * amp);
    }
  } else if (mode === 'reflexStartle') {
    const k = reflexPulse(t, 2.0);
    rot(p.shoulder_l, abL, k * 1.65 * amp);
    rot(p.shoulder_r, abR, k * 1.65 * amp);
    rot(p.elbow_l, sf, k * 0.85 * amp);
    rot(p.elbow_r, sf, k * 0.85 * amp);
    rot(p.knee_l, sf, -k * 0.35 * amp);
    rot(p.knee_r, sf, -k * 0.35 * amp);
    rot(p.spine, pf, k * 0.25 * amp);
    p.root.position.y = r.restRootPos.y - k * 0.08 * amp;
  } else if (mode === 'reflexParachute') {
    const k = reflexPulse(t, 2.1);
    rot(p.spine, pf, k * 0.45 * amp);
    rot(p.shoulder_l, sf, k * 1.55 * amp);
    rot(p.shoulder_r, sf, k * 1.55 * amp);
    rot(p.shoulder_l, abL, k * 0.3 * amp);
    rot(p.shoulder_r, abR, k * 0.3 * amp);
    rot(p.neck, pf, -k * 0.35 * amp);
  } else if (mode === 'reflexRighting') {
    const dir = side === 'l' ? 1 : -1;
    const k = Math.sin(t * 2.1);
    rot(p.root, abL, dir * k * 0.18 * amp);
    rot(p.neck, abL, -dir * k * 0.26 * amp);
    rot(p.shoulder_l, abL, Math.max(0, -dir * k) * 0.5 * amp);
    rot(p.shoulder_r, abR, Math.max(0, dir * k) * 0.5 * amp);
  } else if (mode === 'reflexSneeze' || mode === 'cough') {
    const u = ((t % 2.4) + 2.4) % 2.4;
    if (u < 0.8) {
      const k = u / 0.8;
      rot(p.spine, pf, -k * 0.28 * amp);
      rot(p.neck, pf, -k * 0.22 * amp);
      rot(p.rib_l, abL, k * 0.11 * amp);
      rot(p.rib_r, abR, k * 0.11 * amp);
      p.sternum.position.y = r.restSternumPos.y + k * 0.025 * amp;
    } else if (u < 1.35) {
      const k = Math.sin(((u - 0.8) / 0.55) * Math.PI);
      const mult = mode === 'reflexSneeze' ? 1.0 : 0.65;
      rot(p.spine, pf, k * 0.55 * mult * amp);
      rot(p.neck, pf, k * 0.42 * mult * amp);
      rot(p.shoulder_l, sf, k * 0.6 * mult * amp);
      rot(p.shoulder_r, sf, k * 0.6 * mult * amp);
      rot(p.elbow_l, sf, k * 1.1 * mult * amp);
      rot(p.elbow_r, sf, k * 1.1 * mult * amp);
    }
  } else if (mode === 'reflexHiccup') {
    const k = reflexPulse(t, 1.3);
    p.sternum.position.y = r.restSternumPos.y + k * 0.03 * amp;
    rot(p.rib_l, abL, k * 0.1 * amp);
    rot(p.rib_r, abR, k * 0.1 * amp);
    rot(p.spine, pf, -k * 0.12 * amp);
    rot(p.neck, pf, -k * 0.1 * amp);
  } else if (mode === 'reflexDuck') {
    const k = reflexPulse(t, 1.9);
    rot(p.spine, pf, k * 0.42 * amp);
    rot(p.hip_l, sf, k * 0.55 * amp);
    rot(p.hip_r, sf, k * 0.55 * amp);
    rot(p.knee_l, sf, -k * 0.72 * amp);
    rot(p.knee_r, sf, -k * 0.72 * amp);
    rot(p.shoulder_l, sf, k * 1.2 * amp);
    rot(p.shoulder_r, sf, k * 1.2 * amp);
    rot(p.elbow_l, sf, k * 1.6 * amp);
    rot(p.elbow_r, sf, k * 1.6 * amp);
    p.root.position.y = r.restRootPos.y - k * 0.16 * amp;

  // --- LOCOMOTION ---
  } else if (mode === 'walk' || mode === 'march') {
    const w = t * (mode === 'march' ? 4.4 : 5.0);
    const s = Math.sin(w);
    const c = Math.cos(w);
    const lift = mode === 'march' ? 1.55 : 1.0;
    const limpR = (side === 'r' && sec) ? 0.55 : 1.0;
    const limpL = (side === 'l' && sec) ? 0.55 : 1.0;

    rot(p.spine, pf, lean);
    rot(p.hip_l, sf, s * 0.44 * amp * lift * limpL);
    rot(p.hip_r, sf, -s * 0.44 * amp * lift * limpR);
    rot(p.knee_l, sf, -Math.max(0, c * 0.65 + 0.14) * amp * (mode === 'march' ? 1.35 : 1));
    rot(p.knee_r, sf, -Math.max(0, -c * 0.65 + 0.14) * amp * (mode === 'march' ? 1.35 : 1));
    rot(p.ankle_l, sf, Math.sin(w - 0.5) * 0.22 + (sec < 0 ? sec : 0));
    rot(p.ankle_r, sf, Math.sin(w + Math.PI - 0.5) * 0.22 + (sec < 0 ? sec : 0));
    rot(p.shoulder_l, sf, -s * 0.46 * amp * lift);
    rot(p.shoulder_r, sf, s * 0.46 * amp * lift);
    rot(p.elbow_l, sf, 0.25 + Math.max(0, -s) * 0.35 + (sec > 0 ? sec * 0.4 : 0));
    rot(p.elbow_r, sf, 0.25 + Math.max(0, s) * 0.35 + (sec > 0 ? sec * 0.4 : 0));
    p.root.position.y = r.restRootPos.y + Math.abs(s) * 0.032 * amp - 0.012;
    rot(p.root, yw, s * 0.08 * amp);
    rot(p.spine, yw, -s * 0.14 * amp);
    rot(p.neck, yw, s * 0.06 * amp);
  } else if (mode === 'run') {
    const w = t * 8.5;
    const s = Math.sin(w);
    const c = Math.cos(w);
    rot(p.spine, pf, 0.18 + lean);
    rot(p.neck, pf, -0.14);
    rot(p.hip_l, sf, s * 0.78 * amp + 0.12);
    rot(p.hip_r, sf, -s * 0.78 * amp + 0.12);
    rot(p.knee_l, sf, -(0.28 + Math.max(0, c) * (1.15 + sec * 0.45)) * amp);
    rot(p.knee_r, sf, -(0.28 + Math.max(0, -c) * (1.15 + sec * 0.45)) * amp);
    rot(p.ankle_l, sf, Math.sin(w - 0.4) * 0.3);
    rot(p.ankle_r, sf, Math.sin(w + Math.PI - 0.4) * 0.3);
    rot(p.shoulder_l, sf, -s * 0.85 * amp);
    rot(p.shoulder_r, sf, s * 0.85 * amp);
    rot(p.elbow_l, sf, 1.35 + Math.max(0, -s) * 0.25);
    rot(p.elbow_r, sf, 1.35 + Math.max(0, s) * 0.25);
    p.root.position.y = r.restRootPos.y + Math.abs(s) * 0.075 * amp - 0.025;
    rot(p.root, yw, s * 0.11 * amp);
    rot(p.spine, yw, -s * 0.2 * amp);
  } else if (mode === 'sideStep') {
    const k = (Math.sin(t * 4.2) + 1) * 0.5;
    const dir = side === 'alt' ? Math.sin(t * 2.1) : (side === 'l' ? -1 : 1) * k;
    p.root.position.x = r.restRootPos.x + r.leftSign * dir * 0.14 * amp;
    p.root.position.y = r.restRootPos.y + Math.abs(Math.sin(t * 4.2)) * 0.03 * amp;
    rot(p.hip_l, abL, k * 0.36 * amp);
    rot(p.hip_r, abR, k * 0.36 * amp);
    rot(p.shoulder_l, abL, 0.25 + k * 0.5 * amp);
    rot(p.shoulder_r, abR, 0.25 + k * 0.5 * amp);
  } else if (mode === 'hop') {
    const k = Math.max(0, Math.sin(t * 6.0));
    p.root.position.y = r.restRootPos.y + k * 0.11 * amp;
    if (side === 'r') {
      rot(p.hip_l, sf, 0.55);
      rot(p.knee_l, sf, -1.1);
      rot(p.knee_r, sf, -k * 0.22);
    } else if (side === 'l') {
      rot(p.hip_r, sf, 0.55);
      rot(p.knee_r, sf, -1.1);
      rot(p.knee_l, sf, -k * 0.22);
    } else {
      const s = Math.sin(t * 3.0);
      rot(p.hip_l, sf, Math.max(0, s) * 0.9 * amp);
      rot(p.hip_r, sf, Math.max(0, -s) * 0.9 * amp);
      rot(p.knee_l, sf, -Math.max(0, s) * 0.95 * amp);
      rot(p.knee_r, sf, -Math.max(0, -s) * 0.95 * amp);
    }
    rot(p.shoulder_l, sf, k * 0.65 * amp);
    rot(p.shoulder_r, sf, k * 0.65 * amp);

  // --- UPPER LIMB ---
  } else if (mode === 'wave') {
    const w = t * 5.6;
    if (side !== 'l') {
      rot(p.shoulder_r, abR, 2.05);
      rot(p.elbow_r, abR, 0.75 + Math.sin(w) * 0.45 * amp);
      rot(p.wrist_r, abR, Math.sin(w - 0.3) * 0.25 * amp);
    }
    if (side !== 'r') {
      rot(p.shoulder_l, abL, 2.05);
      rot(p.elbow_l, abL, 0.75 + Math.sin(w + 0.5) * 0.45 * amp);
      rot(p.wrist_l, abL, Math.sin(w + 0.2) * 0.25 * amp);
    }
    rot(p.neck, yw, 0.1 * Math.sin(t * 1.6));
  } else if (mode === 'armRaise') {
    const w = sideWeights(side, t * 2.5, freq);
    if (w.l) rot(p.shoulder_l, sf, ((w.sL + 1) * 0.5) * 1.75 * amp);
    if (w.r) rot(p.shoulder_r, sf, ((w.sR + 1) * 0.5) * 1.75 * amp);
    if (sec) {
      if (w.l) rot(p.elbow_l, sf, sec * 0.7);
      if (w.r) rot(p.elbow_r, sf, sec * 0.7);
    }
  } else if (mode === 'armAbduct') {
    const w = sideWeights(side, t * 2.6, freq);
    if (w.l) rot(p.shoulder_l, abL, ((w.sL + 1) * 0.5) * 1.85 * amp);
    if (w.r) rot(p.shoulder_r, abR, ((w.sR + 1) * 0.5) * 1.85 * amp);
    if (sec) rot(p.spine, abL, Math.sin(t * 2.6) * 0.1 * sec);
  } else if (mode === 'armCircle' || mode === 'swim') {
    const sp = mode === 'swim' ? 3.8 : 2.8;
    const w = t * sp;
    if (side !== 'l') {
      rot(p.shoulder_r, sf, w);
      rot(p.shoulder_r, abR, 0.22 * amp);
    }
    if (side !== 'r') {
      rot(p.shoulder_l, sf, side === 'alt' ? w + Math.PI : w);
      rot(p.shoulder_l, abL, 0.22 * amp);
    }
    if (mode === 'swim') rot(p.spine, yw, Math.sin(w) * 0.18 * amp);
  } else if (mode === 'elbowFlex') {
    const w = sideWeights(side, t * 3.0, freq);
    if (w.l) rot(p.elbow_l, sf, ((w.sL + 1) * 0.5) * 1.95 * amp);
    if (w.r) rot(p.elbow_r, sf, ((w.sR + 1) * 0.5) * 1.95 * amp);
    if (sec) rot(p.neck, pf, 0.22 * sec);
  } else if (mode === 'wristFlex') {
    const w = sideWeights(side, t * 4.5, freq);
    if (w.l) { rot(p.shoulder_l, sf, 0.55); rot(p.elbow_l, sf, 1.0); rot(p.wrist_l, sf, w.sL * 0.9 * amp); }
    if (w.r) { rot(p.shoulder_r, sf, 0.55); rot(p.elbow_r, sf, 1.0); rot(p.wrist_r, sf, w.sR * 0.9 * amp); }
  } else if (mode === 'punch' || mode === 'throw') {
    const w = sideWeights(side, t * 5.2, freq);
    if (w.r) {
      const k = (w.sR + 1) * 0.5;
      rot(p.shoulder_r, sf, (0.4 + k * (1.2 + lean)) * amp);
      rot(p.elbow_r, sf, (1 - k) * 1.65 * amp);
      if (side !== 'both') rot(p.spine, yw, k * 0.22 * amp);
    }
    if (w.l) {
      const k = (w.sL + 1) * 0.5;
      rot(p.shoulder_l, sf, (0.4 + k * (1.2 + lean)) * amp);
      rot(p.elbow_l, sf, (1 - k) * 1.65 * amp);
      if (side !== 'both') rot(p.spine, yw, -k * 0.22 * amp);
    }
  } else if (mode === 'row') {
    const k = (Math.sin(t * 3.0) + 1) * 0.5;
    if (side !== 'l') {
      rot(p.shoulder_r, sf, 1.25 - k * 1.2 * amp);
      rot(p.elbow_r, sf, k * 1.45 * amp);
    }
    if (side !== 'r') {
      rot(p.shoulder_l, sf, 1.25 - k * 1.2 * amp);
      rot(p.elbow_l, sf, k * 1.45 * amp);
    }
    rot(p.spine, pf, (1 - k) * 0.14 * amp);
  } else if (mode === 'shrug') {
    const k = (Math.sin(t * 3.2 - Math.PI / 2) + 1) * 0.5;
    if (side !== 'l') rot(p.shoulder_r, abR, k * 0.32 * amp);
    if (side !== 'r') rot(p.shoulder_l, abL, k * 0.32 * amp);
    rot(p.neck, pf, k * 0.12);
  } else if (mode === 'clap') {
    const k = (Math.sin(t * 5.2) + 1) * 0.5;
    rot(p.shoulder_l, sf, 1.35 + lean * 1.2);
    rot(p.shoulder_r, sf, 1.35 + lean * 1.2);
    rot(p.shoulder_l, abL, 0.12 + k * 0.72 * amp);
    rot(p.shoulder_r, abR, 0.12 + k * 0.72 * amp);
    rot(p.elbow_l, sf, 0.3 + sec * 0.4);
    rot(p.elbow_r, sf, 0.3 + sec * 0.4);
  } else if (mode === 'armSwing') {
    const s = Math.sin(t * 3.4);
    if (side !== 'l') { rot(p.shoulder_r, sf, s * 0.75 * amp); rot(p.elbow_r, sf, sec * 0.5); }
    if (side !== 'r') { rot(p.shoulder_l, sf, -s * 0.75 * amp); rot(p.elbow_l, sf, sec * 0.5); }
  } else if (mode === 'reach') {
    const k = (Math.sin(t * 2.4 - Math.PI / 2) + 1) * 0.5;
    if (side === 'r') { rot(p.shoulder_r, sf, k * 1.25 * amp); rot(p.shoulder_r, abL, k * 0.65 * amp); rot(p.spine, yw, k * 0.25 * amp); }
    else { rot(p.shoulder_l, sf, k * 1.25 * amp); rot(p.shoulder_l, abR, k * 0.65 * amp); rot(p.spine, yw, -k * 0.25 * amp); }
  } else if (mode === 'salute') {
    const k = (Math.sin(t * 1.8 - Math.PI / 2) + 1) * 0.5;
    rot(p.shoulder_r, abR, k * 1.35 * amp);
    rot(p.shoulder_r, sf, k * 0.35);
    rot(p.elbow_r, sf, k * 1.75 * amp);
  } else if (mode === 'overheadPress') {
    const k = (Math.sin(t * 2.6 - Math.PI / 2) + 1) * 0.5;
    if (side !== 'l') { rot(p.shoulder_r, abR, (1.4 + k * 1.35) * amp); rot(p.elbow_r, abR, (1 - k) * 1.3); }
    if (side !== 'r') { rot(p.shoulder_l, abL, (1.4 + k * 1.35) * amp); rot(p.elbow_l, abL, (1 - k) * 1.3); }

  // --- LOWER LIMB ---
  } else if (mode === 'kick' || mode === 'kickBack') {
    const dir = mode === 'kickBack' ? -1 : 1;
    const w = sideWeights(side, t * 3.0, freq);
    if (w.r) {
      const k = Math.pow((w.sR + 1) * 0.5, 1.3);
      rot(p.hip_r, sf, dir * k * 1.05 * amp);
      if (dir > 0) rot(p.knee_r, sf, -(1 - k) * 0.5 * k);
      rot(p.shoulder_l, sf, dir * k * 0.48 * amp);
    }
    if (w.l) {
      const k = Math.pow((w.sL + 1) * 0.5, 1.3);
      rot(p.hip_l, sf, dir * k * 1.05 * amp);
      if (dir > 0) rot(p.knee_l, sf, -(1 - k) * 0.5 * k);
      rot(p.shoulder_r, sf, dir * k * 0.48 * amp);
    }
  } else if (mode === 'legAbduct') {
    const w = sideWeights(side, t * 2.6, freq);
    if (w.l) rot(p.hip_l, abL, ((w.sL + 1) * 0.5) * 0.72 * amp);
    if (w.r) rot(p.hip_r, abR, ((w.sR + 1) * 0.5) * 0.72 * amp);
  } else if (mode === 'legSwing') {
    const s = Math.sin(t * 2.8);
    if (side !== 'l') rot(p.hip_r, sf, s * 0.68 * amp);
    if (side !== 'r') rot(p.hip_l, sf, (side === 'alt' ? -s : s) * 0.68 * amp);
  } else if (mode === 'kneeFlex') {
    const w = sideWeights(side, t * 3.0, freq);
    if (w.l) rot(p.knee_l, sf, -((w.sL + 1) * 0.5) * 1.65 * amp);
    if (w.r) rot(p.knee_r, sf, -((w.sR + 1) * 0.5) * 1.65 * amp);
  } else if (mode === 'kneeLift') {
    const w = sideWeights(side, t * 3.2, freq);
    if (w.l) {
      const k = (w.sL + 1) * 0.5;
      rot(p.hip_l, sf, k * 1.25 * amp);
      rot(p.knee_l, sf, -k * 1.35 * amp);
    }
    if (w.r) {
      const k = (w.sR + 1) * 0.5;
      rot(p.hip_r, sf, k * 1.25 * amp);
      rot(p.knee_r, sf, -k * 1.35 * amp);
    }
  } else if (mode === 'ankleFlex') {
    const w = sideWeights(side, t * 3.6, freq);
    if (w.l) rot(p.ankle_l, sf, w.sL * 0.45 * amp);
    if (w.r) rot(p.ankle_r, sf, w.sR * 0.45 * amp);
  } else if (mode === 'squat' || mode === 'jumpSquat') {
    const depth = (Math.sin(t * 2.2 - Math.PI / 2) + 1) * 0.5 * Math.min(1.15, amp);
    rot(p.hip_l, sf, depth * 1.12);
    rot(p.hip_r, sf, depth * 1.12);
    if (sec) { rot(p.hip_l, abL, sec * 0.5); rot(p.hip_r, abR, sec * 0.5); }
    rot(p.knee_l, sf, -depth * 1.25);
    rot(p.knee_r, sf, -depth * 1.25);
    rot(p.ankle_l, sf, depth * 0.35);
    rot(p.ankle_r, sf, depth * 0.35);
    rot(p.spine, pf, depth * 0.35);
    rot(p.neck, pf, -depth * 0.28);
    rot(p.shoulder_l, sf, depth * (1.45 + lean * 1.1));
    rot(p.shoulder_r, sf, depth * (1.45 + lean * 1.1));
    const hop = mode === 'jumpSquat' ? Math.max(0, -Math.sin(t * 2.2 - Math.PI / 2)) * 0.14 : 0;
    p.root.position.y = r.restRootPos.y - depth * 0.28 + hop;
  } else if (mode === 'lunge') {
    const k = (Math.sin(t * 2.2 - Math.PI / 2) + 1) * 0.5;
    const isL = side === 'l' || (side === 'alt' && Math.sin(t * 1.1) < 0);
    if (isL) {
      rot(p.hip_l, sf, k * 1.05 * amp);
      rot(p.knee_l, sf, -k * 1.15 * amp);
      rot(p.hip_r, sf, -k * 0.5 * amp);
      rot(p.knee_r, sf, -k * 0.75 * amp);
    } else {
      rot(p.hip_r, sf, k * 1.05 * amp);
      rot(p.knee_r, sf, -k * 1.15 * amp);
      rot(p.hip_l, sf, -k * 0.5 * amp);
      rot(p.knee_l, sf, -k * 0.75 * amp);
    }
    p.root.position.y = r.restRootPos.y - k * 0.18 * amp;
  } else if (mode === 'deadlift') {
    const k = (Math.sin(t * 2.0 - Math.PI / 2) + 1) * 0.5;
    rot(p.spine, pf, k * 0.95 * amp);
    rot(p.neck, pf, -k * 0.45 * amp);
    rot(p.hip_l, sf, -k * 0.2 * amp);
    rot(p.hip_r, sf, -k * 0.2 * amp);
    rot(p.knee_l, sf, -k * 0.22 * amp);
    rot(p.knee_r, sf, -k * 0.22 * amp);
    rot(p.shoulder_l, sf, -k * (0.25 + sec * 0.4));
    rot(p.shoulder_r, sf, -k * (0.25 + sec * 0.4));
  } else if (mode === 'cycle') {
    const w = t * 4.6;
    if (side !== 'l') {
      rot(p.hip_r, sf, 0.55 + Math.sin(w) * 0.55 * amp);
      rot(p.knee_r, sf, -(0.65 + Math.cos(w) * 0.55) * amp);
    }
    if (side !== 'r') {
      rot(p.hip_l, sf, 0.55 + Math.sin(w + Math.PI) * 0.55 * amp);
      rot(p.knee_l, sf, -(0.65 + Math.cos(w + Math.PI) * 0.55) * amp);
    }
  } else if (mode === 'legCircle') {
    const dir = side === 'l' ? -1 : 1;
    const w = t * 2.6;
    if (side !== 'l') {
      rot(p.hip_r, sf, Math.sin(w) * 0.45 * amp);
      rot(p.hip_r, abR, dir * (Math.cos(w) * 0.35 + 0.35) * amp);
    } else {
      rot(p.hip_l, sf, Math.sin(w) * 0.45 * amp);
      rot(p.hip_l, abL, -dir * (Math.cos(w) * 0.35 + 0.35) * amp);
    }

  // --- SPINE, THORAX, BREATH & FULL BODY ---
  } else if (mode === 'jumpjack') {
    const k = (Math.sin(t * 4.8 - Math.PI / 2) + 1) * 0.5;
    rot(p.shoulder_l, abL, 0.1 + k * 2.65 * Math.min(1.15, amp));
    rot(p.shoulder_r, abR, 0.1 + k * 2.65 * Math.min(1.15, amp));
    rot(p.elbow_l, sf, 0.12);
    rot(p.elbow_r, sf, 0.12);
    rot(p.hip_l, abL, k * 0.42 * amp);
    rot(p.hip_r, abR, k * 0.42 * amp);
    p.root.position.y = r.restRootPos.y + Math.sin(k * Math.PI) * 0.09 * amp;
  } else if (mode === 'breathe') {
    const inhale = (Math.sin(t * 1.9 - Math.PI / 2) + 1) * 0.5;
    rot(p.rib_l, abL, inhale * 0.095 * amp);
    rot(p.rib_r, abR, inhale * 0.095 * amp);
    rot(p.rib_l, pf, -inhale * 0.07 * amp);
    rot(p.rib_r, pf, -inhale * 0.07 * amp);
    p.sternum.position.set(
      r.restSternumPos.x,
      r.restSternumPos.y + inhale * 0.022 * amp,
      r.restSternumPos.z + r.frontSign * inhale * 0.028 * amp
    );
    rot(p.shoulder_l, abL, inhale * (0.045 + sec * 0.14) * amp);
    rot(p.shoulder_r, abR, inhale * (0.045 + sec * 0.14) * amp);
  } else if (mode === 'trunkBend') {
    const k = (Math.sin(t * 1.8 - Math.PI / 2) + 1) * 0.5;
    const dir = lean < 0 ? -1 : 1;
    rot(p.spine, pf, dir * k * 0.65 * amp);
    rot(p.neck, pf, dir * k * 0.25 * amp);
    rot(p.shoulder_l, sf, dir < 0 ? k * 0.8 : k * 0.6);
    rot(p.shoulder_r, sf, dir < 0 ? k * 0.8 : k * 0.6);
  } else if (mode === 'trunkSide') {
    const k = side === 'alt' ? Math.sin(t * 2.0) : (side === 'l' ? 1 : -1) * (Math.sin(t * 2.0 - Math.PI / 2) + 1) * 0.5;
    rot(p.spine, abL, k * 0.42 * amp);
    rot(p.shoulder_l, abL, Math.max(0, -k) * 0.9);
    rot(p.shoulder_r, abR, Math.max(0, k) * 0.9);
  } else if (mode === 'trunkTwist') {
    const k = side === 'alt' ? Math.sin(t * 2.4) : (side === 'l' ? 1 : -1) * (Math.sin(t * 2.4 - Math.PI / 2) + 1) * 0.5;
    rot(p.spine, yw, k * 0.62 * amp);
    rot(p.neck, yw, k * 0.25 * amp);
    if (sec) {
      rot(p.shoulder_l, sf, 0.85 * sec);
      rot(p.shoulder_r, sf, 0.85 * sec);
    }
  } else if (mode === 'hipCircle') {
    const dir = side === 'l' ? -1 : 1;
    const w = t * 2.8;
    p.root.position.x = r.restRootPos.x + Math.cos(w) * 0.08 * amp;
    p.root.position.z = r.restRootPos.z + dir * Math.sin(w) * 0.08 * amp;
    rot(p.spine, abL, -Math.cos(w) * 0.16 * amp);
    rot(p.spine, pf, -dir * Math.sin(w) * 0.14 * amp);
  } else if (mode === 'catCow') {
    const s = Math.sin(t * 2.2);
    rot(p.spine, pf, s * 0.36 * amp);
    rot(p.neck, pf, -s * 0.32 * amp);
    rot(p.shoulder_l, abL, Math.max(0, -s) * 0.35);
    rot(p.shoulder_r, abR, Math.max(0, -s) * 0.35);
  } else if (mode === 'stretch') {
    const k = (Math.sin(t * 1.6 - Math.PI / 2) + 1) * 0.5;
    rot(p.shoulder_l, abL, k * 2.75 * amp);
    rot(p.shoulder_r, abR, k * 2.75 * amp);
    rot(p.spine, pf, -k * 0.22 * amp);
    rot(p.rib_l, abL, k * 0.11 * amp);
    rot(p.rib_r, abR, k * 0.11 * amp);
  } else {
    // Fallback smooth walk
    applyRecipe(r, { mode: 'walk', amp, freq }, rawT);
  }
}

function tick(ts) {
  if (!playing || !activeMovement || !rig || !boundViewer) {
    rafId = null;
    return;
  }
  const dt = lastFrameTs ? Math.min(0.05, (ts - lastFrameTs) / 1000) : 0.016;
  lastFrameTs = ts;
  simTime += dt * speed;
  applyRecipe(rig, activeMovement.recipe, simTime);
  boundViewer.render();
  rafId = requestAnimationFrame(tick);
}

export function startMovement(movement, viewer) {
  boundViewer = viewer;
  if (!viewer || !movement) return false;
  const r = buildRig(viewer);
  if (!r) return false;

  if (activeMovement?.id !== movement.id) {
    simTime = 0;
  }
  activeMovement = movement;
  playing = true;
  lastFrameTs = 0;
  applyRecipe(r, movement.recipe, simTime);
  viewer.render();

  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
  emit();
  return true;
}

export function startAnimation(animId, viewer) {
  const m = typeof animId === 'object' ? animId : (getMovementById(animId) || NEET_MOVEMENTS[0]);
  return startMovement(m, viewer);
}

export function toggleAnimationPlay(viewer) {
  if (!activeMovement) return;
  boundViewer = viewer || boundViewer;
  playing = !playing;
  if (playing) {
    lastFrameTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  } else if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  emit();
}

export function setAnimationSpeed(nextSpeed) {
  speed = THREE.MathUtils.clamp(Number(nextSpeed) || 1, 0.25, 2.5);
  emit();
}

export function stopAndResetAnimation(viewer) {
  playing = false;
  activeMovement = null;
  simTime = 0;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (rig) {
    const activeScene = viewer?.scene || boundViewer?.scene;
    activeScene?.updateMatrixWorld(true);
    rig.saved.forEach(item => {
      item.parent.attach(item.node);
      item.node.position.copy(item.position);
      item.node.quaternion.copy(item.quaternion);
      item.node.scale.copy(item.scale);
    });
    rig.holder.parent?.remove(rig.holder);
    rig = null;
    clearSkullRestCache();
  }
  (viewer || boundViewer)?.render();
  emit();
}

// Returns the exact list of bone/joint IDs participating in a movement
// so "Show Only Moving Bones" isolates just those bones with zero manual grouping.
export function getMovingPartIds(movement) {
  if (!movement) return [];
  const mode = movement.recipe?.mode || '';
  const side = movement.recipe?.side || 'both';
  const matchSide = id => side === 'both' || side === 'alt' || id.endsWith(`.${side}`);

  const ids = [];
  getMeshRegistry().forEach((node, partId) => {
    const sys = node?.userData?.system;
    if (sys !== 'skeletal' && sys !== 'joints') return;

    if (mode === 'yesNod' || mode === 'noShake' || mode === 'headTurn' || mode === 'headCombo' || mode === 'headDiag') {
      if (isSkullPart(partId) || partId === 'Atlas (C1)' || partId === 'Axis (C2)') ids.push(partId);
      return;
    }
    if (mode === 'headTilt' || mode === 'headCircle') {
      if (isSkullPart(partId) || partId === 'Atlas (C1)' || partId === 'Axis (C2)' || /^Vertebra C[3-7]$/.test(partId)) ids.push(partId);
      return;
    }
    if (mode === 'breathe' || mode === 'cough' || mode === 'reflexHiccup') {
      if (/^(Manubrium of sternum|Body of sternum|Xiphoid process|Vertebra T\d+)$/.test(partId) || / rib\.[lr]$/.test(partId)) ids.push(partId);
      return;
    }
    if (mode === 'reflexKnee') {
      if ((/^(Hip bone|Femur|Patella|Tibia|Fibula)\.[lr]$/.test(partId) || /^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone)\.[lr]$/.test(partId) || /metatarsal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of foot\.[lr]$/.test(partId)) && matchSide(partId)) ids.push(partId);
      return;
    }
    if (mode === 'reflexAnkle' || mode === 'ankleFlex') {
      if ((/^(Tibia|Fibula)\.[lr]$/.test(partId) || /^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone)\.[lr]$/.test(partId) || /metatarsal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of foot\.[lr]$/.test(partId)) && matchSide(partId)) ids.push(partId);
      return;
    }
    if (mode === 'reflexBiceps' || mode === 'reflexTriceps' || mode === 'elbowFlex' || mode === 'wave' || mode === 'reflexWithdrawHand') {
      if ((/^(Clavicle|Scapula|Humerus|Radius|Ulna)\.[lr]$/.test(partId) || /^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone\.[lr]$/.test(partId) || /metacarpal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of hand\.[lr]$/.test(partId)) && matchSide(partId)) ids.push(partId);
      return;
    }
    if (mode === 'armAbduct' || mode === 'armRaise' || mode === 'armCircle' || mode === 'overheadPress' || mode === 'salute') {
      if ((/^(Clavicle|Scapula|Humerus|Radius|Ulna)\.[lr]$/.test(partId) || /^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone\.[lr]$/.test(partId) || /metacarpal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of hand\.[lr]$/.test(partId)) && matchSide(partId)) ids.push(partId);
      return;
    }
    if (mode === 'kick' || mode === 'kickBack' || mode === 'reflexWithdrawFoot' || mode === 'legAbduct' || mode === 'legSwing' || mode === 'kneeFlex' || mode === 'kneeLift') {
      if ((/^(Hip bone|Femur|Patella|Tibia|Fibula)\.[lr]$/.test(partId) || /^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone)\.[lr]$/.test(partId) || /metatarsal bone\.[lr]$/.test(partId) || /phalanx of .+ finger of foot\.[lr]$/.test(partId)) && matchSide(partId)) ids.push(partId);
      return;
    }
    if (mode === 'trunkTwist' || mode === 'trunkBend' || mode === 'trunkSide' || mode === 'catCow') {
      if (/^(Atlas \(C1\)|Axis \(C2\)|Vertebra |Sacrum|Coccyx|Hip bone|Manubrium|Body of sternum|Xiphoid)/.test(partId) || / rib\.[lr]$/.test(partId)) ids.push(partId);
      return;
    }
    if (sys === 'skeletal') ids.push(partId);
  });
  return ids;
}

export function getMovementBadge(movement) {
  if (!movement) return null;
  const mode = movement.recipe?.mode;
  if (mode === 'yesNod') {
    return {
      title: 'YES Movement — Atlanto-occipital Joint',
      detail: 'ONLY Skull nods on Atlas (C1). Atlas (C1) & Axis (C2) stay FIXED!'
    };
  }
  if (mode === 'noShake' || mode === 'headTurn') {
    return {
      title: 'NO Movement — Atlanto-axial Pivot Joint',
      detail: 'Skull + Atlas (C1) pivot around Axis (C2) dens. Axis (C2) stays FIXED!'
    };
  }
  if (mode === 'headTilt') {
    return {
      title: 'Lateral Neck Tilt — Cervical Spine',
      detail: 'Shared across C2–C7, Atlas (C1) & Skull.'
    };
  }
  return {
    title: `${movement.icon || ''} ${movement.name}`,
    detail: movement.joint || ''
  };
}

export function getMovementHighlightColors(movement) {
  const mode = movement?.recipe?.mode;
  if (mode === 'yesNod' || mode === 'noShake' || mode === 'headTurn' || mode === 'headTilt') {
    return new Map([
      ['Atlas (C1)', '#ef476f'],
      ['Axis (C2)', '#f59e0b'],
      ['Occipital bone', '#10b981']
    ]);
  }
  return null;
}

