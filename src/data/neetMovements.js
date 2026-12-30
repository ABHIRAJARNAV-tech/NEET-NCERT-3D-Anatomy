// Curated NCERT Class 11 & 12 / NEET-UG High-Yield Movements & Reflex Arcs
// Every movement maps to a real biomechanical recipe on Z-Anatomy skeletal + joint meshes.

export const NEET_MOVEMENTS = [
  { id: 'yes-nod', name: 'Yes Movement (Head Nod)', category: 'head', icon: '✅', joint: 'Atlanto-occipital (Condyloid)', note: 'NCERT Ch. 20: Dicondylic skull nodding flexion/extension on Atlas (C1).', recipe: { mode: 'yesNod', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'no-shake', name: 'No Movement (Head Shake)', category: 'head', icon: '↔️', joint: 'Atlanto-axial (Pivot Joint)', note: 'NCERT Ch. 20: Classic Pivot Joint — Atlas (C1) rotates on Axis (C2) dens.', recipe: { mode: 'noShake', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'head-tilt', name: 'Neck Lateral Tilt', category: 'head', icon: '🗣️', joint: 'Cervical Intervertebral', note: 'Cartilaginous discs permit limited lateral flexion between C2–C7.', recipe: { mode: 'headTilt', side: 'alt', amp: 1.0, freq: 1.0 } },
  { id: 'patellar-r', name: 'Patellar Knee-Jerk Reflex (R)', category: 'reflex', icon: '⚡', joint: 'L2–L4 Monosynaptic Reflex Arc', note: 'NCERT Ch. 21: Classic textbook reflex — patellar tap triggers quadriceps contraction.', recipe: { mode: 'reflexKnee', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'patellar-l', name: 'Patellar Knee-Jerk Reflex (L)', category: 'reflex', icon: '⚡', joint: 'L2–L4 Monosynaptic Reflex Arc', note: 'Left knee-jerk stretch reflex (afferent → spinal cord → efferent).', recipe: { mode: 'reflexKnee', side: 'l', amp: 1.0, freq: 1.0 } },
  { id: 'achilles-r', name: 'Achilles Ankle-Jerk Reflex (R)', category: 'reflex', icon: '⚡', joint: 'S1–S2 Tibial Reflex Arc', note: 'Calcaneal tendon tap triggers involuntary plantarflexion.', recipe: { mode: 'reflexAnkle', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'biceps-r', name: 'Biceps Tendon Reflex (R)', category: 'reflex', icon: '💪', joint: 'C5–C6 Musculocutaneous Arc', note: 'Quick involuntary elbow flexion following biceps tendon tap.', recipe: { mode: 'reflexBiceps', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'triceps-r', name: 'Triceps Tendon Reflex (R)', category: 'reflex', icon: '💪', joint: 'C7 Radial Nerve Arc', note: 'Quick involuntary elbow extension following triceps tendon tap.', recipe: { mode: 'reflexTriceps', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'withdraw-hand', name: 'Hot-Stove Hand Withdrawal', category: 'reflex', icon: '🔥', joint: 'Polysynaptic Flexor Reflex', note: 'NCERT Ch. 21: Sudden withdrawal of limb away from painful stimulus.', recipe: { mode: 'reflexWithdrawHand', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'withdraw-foot', name: 'Pin-Prick Foot Withdrawal', category: 'reflex', icon: '📌', joint: 'Polysynaptic Flexor Reflex', note: 'Rapid hip, knee & ankle flexion withdrawing foot from sharp pain.', recipe: { mode: 'reflexWithdrawFoot', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'crossed-extensor', name: 'Crossed-Extensor Reflex', category: 'reflex', icon: '🛡️', joint: 'Contralateral Spinal Reflex', note: 'Right foot withdraws while left leg extends forcefully for balance.', recipe: { mode: 'reflexCrossed', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'startle', name: 'Startle / Moro Reflex', category: 'reflex', icon: '😲', joint: 'Brainstem Reticulospinal Reflex', note: 'Involuntary sudden arm abduction & brace on loud noise/shock.', recipe: { mode: 'reflexStartle', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'sneeze', name: 'Sneeze Reflex', category: 'reflex', icon: '🤧', joint: 'Medullary Sneeze Center', note: 'Sharp inspiratory gasp followed by forceful ribcage & trunk flexion.', recipe: { mode: 'reflexSneeze', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'cough', name: 'Cough Reflex', category: 'reflex', icon: '💨', joint: 'Vagus (CN X) Reflex Arc', note: 'Protective forced expiration clearing airways.', recipe: { mode: 'cough', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'breathe', name: 'Breathing (Ribcage Mechanics)', category: 'breath', icon: '🫁', joint: 'Costovertebral & Sternocostal', note: 'NCERT Ch. 17: Bucket-handle rib expansion + pump-handle sternum rise.', recipe: { mode: 'breathe', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'walk', name: 'Walk (Normal Bipedal Gait)', category: 'locomotion', icon: '🚶', joint: 'Hip, Knee, Ankle & Shoulder', note: 'Opposite arm-leg swing, posterior knee bend, pelvis twist & bob.', recipe: { mode: 'walk', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'run', name: 'Run (Steady Stride)', category: 'locomotion', icon: '🏃', joint: 'Multi-Joint Locomotion', note: 'Forward trunk lean, higher knee lift, bent pumping elbows.', recipe: { mode: 'run', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'shoulder-abduct', name: 'Shoulder Ball & Socket Raise', category: 'joints', icon: '🙌', joint: 'Glenohumeral (Ball & Socket)', note: 'NCERT Ch. 20: Multi-axial humerus abduction in glenoid cavity.', recipe: { mode: 'armAbduct', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'elbow-hinge', name: 'Elbow Hinge Curl', category: 'joints', icon: '💪', joint: 'Humeroulnar (Hinge Joint)', note: 'NCERT Ch. 20: Uniaxial flexion/extension via biceps & triceps.', recipe: { mode: 'elbowFlex', side: 'alt', amp: 1.0, freq: 1.0 } },
  { id: 'wrist-wave', name: 'Hand Wave (Wrist + Elbow)', category: 'joints', icon: '👋', joint: 'Radiocarpal & Humeroulnar', note: 'Smooth gliding/condyloid wrist + elbow wave.', recipe: { mode: 'wave', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'knee-squat', name: 'Squat (Knee & Hip Hinge)', category: 'joints', icon: '🏋️', joint: 'Hip Ball & Socket + Knee Hinge', note: 'Coordinated flexion/extension of lower-limb synovial joints.', recipe: { mode: 'squat', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'hip-kick', name: 'Leg Kick (Hip Flexion)', category: 'joints', icon: '🦵', joint: 'Hip (Acetabulum) + Knee Hinge', note: 'Femoral head pivots smoothly inside pelvic acetabulum.', recipe: { mode: 'kick', side: 'r', amp: 1.0, freq: 1.0 } },
  { id: 'ankle-hinge', name: 'Ankle Hinge Pump', category: 'joints', icon: '🦶', joint: 'Talocrural (Hinge Joint)', note: 'Dorsiflexion and plantarflexion around the talus bone.', recipe: { mode: 'ankleFlex', side: 'both', amp: 1.0, freq: 1.0 } },
  { id: 'spine-twist', name: 'Torso Twist (Vertebral)', category: 'joints', icon: '🔄', joint: 'Intervertebral Cartilaginous', note: 'Combined slight rotation across thoracic/lumbar discs.', recipe: { mode: 'trunkTwist', side: 'alt', amp: 1.0, freq: 1.0 } }
];

export const NEET_MOVEMENT_CATEGORIES = [
  { id: 'all', label: 'All (24)' },
  { id: 'head', label: 'Yes / No' },
  { id: 'reflex', label: 'Reflexes' },
  { id: 'joints', label: 'Joints' },
  { id: 'locomotion', label: 'Walk / Run' },
  { id: 'breath', label: 'Breathing' }
];

export function searchMovements(query, category = 'all') {
  const q = (query || '').trim().toLowerCase();
  return NEET_MOVEMENTS.filter(m => {
    if (category !== 'all' && m.category !== category) return false;
    if (!q) return true;
    return `${m.name} ${m.joint} ${m.note} ${m.category}`.toLowerCase().includes(q);
  });
}

export function getMovementById(id) {
  return NEET_MOVEMENTS.find(m => m.id === id) || null;
}
