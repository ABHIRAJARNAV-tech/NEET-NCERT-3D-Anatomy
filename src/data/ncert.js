// NCERT Class 11 Biology (Locomotion and Movement) osteology mappings
// keyed directly to real Z-Anatomy / BodyParts3D mesh names (extras.za_name).

export const SKULL_COLOR_GROUPS = [
  {
    id: 'frontal',
    label: 'Frontal (1)',
    division: 'Axial — Cranial (8)',
    color: '#e0856d',
    primaryId: 'Frontal bone',
    match: name => name === 'Frontal bone' || name === 'Sinus of frontal bone',
    note: 'Forms the forehead and upper orbital rims; meets the parietals at the immovable coronal suture (fibrous joint).'
  },
  {
    id: 'parietal',
    label: 'Parietal (2)',
    division: 'Axial — Cranial (8)',
    color: '#5e8fb8',
    primaryId: 'Parietal bone.l',
    match: name => name === 'Parietal bone.l' || name === 'Parietal bone.r',
    note: 'Paired cranial vault bones forming the upper roof of the skull; meet at the sagittal suture (same bone = same colour).'
  },
  {
    id: 'temporal',
    label: 'Temporal (2)',
    division: 'Axial — Cranial (8)',
    color: '#e2b15c',
    primaryId: 'Temporal bone.l',
    match: name => name === 'Temporal bone.l' || name === 'Temporal bone.r',
    note: 'Paired bones housing the middle & inner ear cavities (malleus, incus, stapes) and forming the TMJ sockets.'
  },
  {
    id: 'occipital',
    label: 'Occipital (1)',
    division: 'Axial — Cranial (8)',
    color: '#6ca37b',
    primaryId: 'Occipital bone',
    match: name => name === 'Occipital bone',
    note: 'HIGH-YIELD: Human skull is DICONDYLIC — two occipital condyles articulate with Atlas (C1) vertebra.'
  },
  {
    id: 'sphenoid',
    label: 'Sphenoid (1)',
    division: 'Axial — Cranial (8)',
    color: '#8f72b0',
    primaryId: 'Sphenoid bone',
    match: name => name === 'Sphenoid bone' || name === 'Sinus of sphenoid bone',
    note: 'Butterfly-shaped cranial keystone containing the sella turcica (houses the pituitary gland).'
  },
  {
    id: 'ethmoid',
    label: 'Ethmoid (1)',
    division: 'Axial — Cranial (8)',
    color: '#5ba69e',
    primaryId: 'Ethmoid bone',
    match: name => name === 'Ethmoid bone' || /cells of ethmoid bone/i.test(name),
    note: 'Delicate spongy cranial bone between the orbits; cribriform plate transmits olfactory nerve fibers.'
  },
  {
    id: 'maxilla',
    label: 'Maxilla (2)',
    division: 'Axial — Facial (14)',
    color: '#d17d9a',
    primaryId: 'Maxilla.l',
    match: name => name === 'Maxilla.l' || name === 'Maxilla.r',
    note: 'Paired upper jaw bones holding upper teeth inside alveolar sockets (gomphosis fibrous joint).'
  },
  {
    id: 'zygomatic',
    label: 'Zygomatic (2)',
    division: 'Axial — Facial (14)',
    color: '#9eb86a',
    primaryId: 'Zygomatic bone.l',
    match: name => name === 'Zygomatic bone.l' || name === 'Zygomatic bone.r',
    note: 'Paired cheekbones forming the lateral orbital walls and zygomatic arches.'
  },
  {
    id: 'nasal',
    label: 'Nasal (2)',
    division: 'Axial — Facial (14)',
    color: '#7585bf',
    primaryId: 'Nasal bone.l',
    match: name => name === 'Nasal bone.l' || name === 'Nasal bone.r',
    note: 'Paired small oblong bones forming the upper bony bridge of the nose.'
  },
  {
    id: 'lacrimal',
    label: 'Lacrimal (2)',
    division: 'Axial — Facial (14)',
    color: '#4ecdc4',
    primaryId: 'Lacrimal bone.l',
    match: name => name === 'Lacrimal bone.l' || name === 'Lacrimal bone.r',
    note: 'Smallest paired facial bones sitting in the medial wall of each eye orbit.'
  },
  {
    id: 'palatine',
    label: 'Palatine (2)',
    division: 'Axial — Facial (14)',
    color: '#f4a261',
    primaryId: 'Palatine bone.l',
    match: name => name === 'Palatine bone.l' || name === 'Palatine bone.r',
    note: 'L-shaped paired bones forming the posterior third of the hard palate.'
  },
  {
    id: 'concha',
    label: 'Inf. Concha (2)',
    division: 'Axial — Facial (14)',
    color: '#e76f51',
    primaryId: 'Inferior nasal concha bone.l',
    match: name => name === 'Inferior nasal concha bone.l' || name === 'Inferior nasal concha bone.r',
    note: 'Paired curved scroll bones on the lateral wall of the nasal cavity.'
  },
  {
    id: 'vomer',
    label: 'Vomer (1)',
    division: 'Axial — Facial (14)',
    color: '#9b5de5',
    primaryId: 'Vomer',
    match: name => name === 'Vomer',
    note: 'Single ploughshare-shaped facial bone forming the lower posterior nasal septum.'
  },
  {
    id: 'mandible',
    label: 'Mandible (1)',
    division: 'Axial — Facial (14)',
    color: '#e3c062',
    primaryId: 'Mandible',
    match: name => name === 'Mandible',
    note: 'HIGH-YIELD: Largest, strongest, and ONLY movable bone of the skull (TMJ synovial joint).'
  },
  {
    id: 'ossicles',
    label: 'Ear Ossicles (6)',
    division: 'Axial — Middle Ear (6)',
    color: '#eef2f6',
    primaryId: 'Stapes.r',
    match: name => /^(Malleus|Incus|Stapes)\.[lr]$/.test(name),
    note: 'HIGH-YIELD: Malleus (2), Incus (2), Stapes (2 — SMALLEST bone in the human body!).'
  },
  {
    id: 'hyoid',
    label: 'Hyoid (1)',
    division: 'Axial — Hyoid (1)',
    color: '#bf6fb8',
    primaryId: 'Hyoid bone',
    match: name => name === 'Hyoid bone',
    note: 'HIGH-YIELD: Single U-shaped bone at the base of the buccal cavity — does NOT articulate with any other bone!'
  }
];

export function getSkullGroupForPart(partId) {
  if (!partId) return null;
  for (const group of SKULL_COLOR_GROUPS) {
    if (group.match(partId)) return group;
  }
  return null;
}

export function isSkullPart(partId) {
  if (!partId) return false;
  if (getSkullGroupForPart(partId)) return true;
  return /tooth|incisor|canine|premolar|molar|nasal septal|alar cartilage/i.test(partId);
}

// Ribs, Costal Cartilages, Sternum & Vertebral Column (Axial Skeleton)
export const THORAX_SPINE_COLOR_GROUPS = [
  {
    id: 'cervical_atlas',
    label: 'Atlas C1 (1)',
    division: 'Vertebral Column — Cervical',
    region: 'thorax',
    color: '#ef476f',
    primaryId: 'Atlas (C1)',
    match: name => name === 'Atlas (C1)',
    note: 'Supports the dicondylic skull (Atlanto-occipital condyloid joint).'
  },
  {
    id: 'cervical_axis',
    label: 'Axis C2 (1)',
    division: 'Vertebral Column — Cervical',
    region: 'thorax',
    color: '#f78c6b',
    primaryId: 'Axis (C2)',
    match: name => name === 'Axis (C2)',
    note: 'Pivot joint with Atlas via the odontoid process (dens).'
  },
  {
    id: 'cervical_rest',
    label: 'Cervical C3–C7 (5)',
    division: 'Vertebral Column — Cervical',
    region: 'thorax',
    color: '#ffd166',
    primaryId: 'Vertebra C4',
    match: name => /^Vertebra C[3-7]$/.test(name),
    note: '7 cervical vertebrae total in almost all mammals.'
  },
  {
    id: 'thoracic_spine',
    label: 'Thoracic T1–T12 (12)',
    division: 'Vertebral Column — Thoracic',
    region: 'thorax',
    color: '#06d6a0',
    primaryId: 'Vertebra T6',
    match: name => /^Vertebra T\d+$/.test(name),
    note: 'Articulate dorsally with the 12 pairs of bicephalic ribs.'
  },
  {
    id: 'lumbar_spine',
    label: 'Lumbar L1–L5 (5)',
    division: 'Vertebral Column — Lumbar',
    region: 'thorax',
    color: '#118ab2',
    primaryId: 'Vertebra L3',
    match: name => /^Vertebra L[1-5]$/.test(name),
    note: 'Largest weight-bearing vertebrae in the lower back.'
  },
  {
    id: 'sacrum',
    label: 'Sacrum (1 fused)',
    division: 'Vertebral Column — Sacral',
    region: 'thorax',
    color: '#6c5ce7',
    primaryId: 'Sacrum',
    match: name => name === 'Sacrum',
    note: '5 fused sacral vertebrae joining the pelvic girdle.'
  },
  {
    id: 'coccyx',
    label: 'Coccyx (1 fused)',
    division: 'Vertebral Column — Coccygeal',
    region: 'thorax',
    color: '#a29bfe',
    primaryId: 'Coccyx',
    match: name => name === 'Coccyx',
    note: '4 fused vestigial tailbone vertebrae.'
  },
  {
    id: 'sternum_manubrium',
    label: 'Manubrium',
    division: 'Thoracic Cage — Sternum',
    region: 'thorax',
    color: '#e07a5f',
    primaryId: 'Manubrium of sternum',
    match: name => name === 'Manubrium of sternum',
    note: 'Upper flat shield of sternum; meets clavicles & 1st ribs.'
  },
  {
    id: 'sternum_body',
    label: 'Sternum Body & Xiphoid',
    division: 'Thoracic Cage — Sternum',
    region: 'thorax',
    color: '#c85a3b',
    primaryId: 'Body of sternum',
    match: name => name === 'Body of sternum' || name === 'Xiphoid process',
    note: 'Ventral midline flat bone anchoring true ribs 2–7.'
  },
  {
    id: 'true_ribs',
    label: 'True Ribs 1–7 (14)',
    division: 'Thoracic Cage — Ribs',
    region: 'thorax',
    color: '#4ea8de',
    primaryId: 'Fifth rib.r',
    match: name => /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh) rib\.[lr]$/.test(name),
    note: 'Vertebrosternal ribs connected directly to sternum via hyaline cartilage.'
  },
  {
    id: 'false_ribs',
    label: 'False Ribs 8–10 (6)',
    division: 'Thoracic Cage — Ribs',
    region: 'thorax',
    color: '#f4a261',
    primaryId: 'Ninth rib.r',
    match: name => /^(Eighth|Ninth|Tenth) rib\.[lr]$/.test(name),
    note: 'Vertebrochondral ribs joining the 7th rib cartilage ventrally.'
  },
  {
    id: 'floating_ribs',
    label: 'Floating Ribs 11–12 (4)',
    division: 'Thoracic Cage — Ribs',
    region: 'thorax',
    color: '#e63946',
    primaryId: 'Twelfth rib.r',
    match: name => /^(Eleventh|Twelfth) rib\.[lr]$/.test(name),
    note: 'Not connected ventrally; protect the kidneys dorsally.'
  },
  {
    id: 'costal_cartilage',
    label: 'Costal Cartilages',
    division: 'Thoracic Cage — Cartilage',
    region: 'thorax',
    color: '#90e0ef',
    primaryId: 'Costal cartilage of fifth rib.r',
    match: name => /^Costal cartilage of .+ rib\.[lr]$/.test(name),
    note: 'Hyaline cartilage bridges enabling ribcage elasticity during breathing.'
  }
];

// Pectoral Girdle & Upper Limb (64 bones) + Pelvic Girdle & Lower Limb (62 bones)
export const UPPER_LIMB_COLOR_GROUPS = [
  {
    id: 'clavicle',
    label: 'Clavicle (2)',
    division: 'Pectoral Girdle',
    region: 'upper',
    color: '#e9c46a',
    primaryId: 'Clavicle.r',
    match: name => /^Clavicle\.[lr]$/.test(name),
    note: 'S-shaped collar bone with two curvatures.'
  },
  {
    id: 'scapula',
    label: 'Scapula (2)',
    division: 'Pectoral Girdle',
    region: 'upper',
    color: '#f4a261',
    primaryId: 'Scapula.r',
    match: name => /^Scapula\.[lr]$/.test(name),
    note: 'Triangular blade with Acromion spine & Glenoid cavity.'
  },
  {
    id: 'humerus',
    label: 'Humerus (2)',
    division: 'Upper Limb — Arm',
    region: 'upper',
    color: '#457b9d',
    primaryId: 'Humerus.r',
    match: name => /^Humerus\.[lr]$/.test(name),
    note: 'Upper arm long bone forming shoulder ball-and-socket & elbow hinge.'
  },
  {
    id: 'radius',
    label: 'Radius (2)',
    division: 'Upper Limb — Forearm',
    region: 'upper',
    color: '#2a9d8f',
    primaryId: 'Radius.r',
    match: name => /^Radius\.[lr]$/.test(name),
    note: 'Thumb-side forearm bone rotating during pronation & supination.'
  },
  {
    id: 'ulna',
    label: 'Ulna (2)',
    division: 'Upper Limb — Forearm',
    region: 'upper',
    color: '#e76f51',
    primaryId: 'Ulna.r',
    match: name => /^Ulna\.[lr]$/.test(name),
    note: 'Medial forearm bone forming the elbow hinge notch.'
  },
  {
    id: 'carpals',
    label: 'Carpals (16)',
    division: 'Upper Limb — Wrist',
    region: 'upper',
    color: '#9b5de5',
    primaryId: 'Trapezium bone.r',
    match: name => /^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone\.[lr]$/.test(name),
    note: '8 wrist bones per hand; gliding intercarpal joints & thumb saddle joint.'
  },
  {
    id: 'metacarpals',
    label: 'Metacarpals (10)',
    division: 'Upper Limb — Palm',
    region: 'upper',
    color: '#00bbf9',
    primaryId: 'First metacarpal bone.r',
    match: name => /metacarpal bone\.[lr]$/.test(name),
    note: '5 palm bones per hand; 1st forms saddle joint with trapezium.'
  },
  {
    id: 'hand_phalanges',
    label: 'Hand Phalanges (28)',
    division: 'Upper Limb — Digits',
    region: 'upper',
    color: '#f15bb5',
    primaryId: 'Proximal phalanx of first finger of hand.r',
    match: name => /phalanx of .+ finger of hand\.[lr]$/.test(name),
    note: 'Formula 2-3-3-3-3 (14 per hand).'
  }
];

export const LOWER_LIMB_COLOR_GROUPS = [
  {
    id: 'hip_bone',
    label: 'Coxal / Hip (2)',
    division: 'Pelvic Girdle',
    region: 'lower',
    color: '#bc6c25',
    primaryId: 'Hip bone.r',
    match: name => /^Hip bone\.[lr]$/.test(name),
    note: 'Fused Ilium + Ischium + Pubis with Acetabulum socket.'
  },
  {
    id: 'femur',
    label: 'Femur (2)',
    division: 'Lower Limb — Thigh',
    region: 'lower',
    color: '#3b6998',
    primaryId: 'Femur.r',
    match: name => /^Femur\.[lr]$/.test(name),
    note: 'Longest & strongest bone in the human body.'
  },
  {
    id: 'patella',
    label: 'Patella (2)',
    division: 'Lower Limb — Knee',
    region: 'lower',
    color: '#ff9f1c',
    primaryId: 'Patella.r',
    match: name => /^Patella\.[lr]$/.test(name),
    note: 'Cup-shaped sesamoid kneecap.'
  },
  {
    id: 'tibia',
    label: 'Tibia (2)',
    division: 'Lower Limb — Shin',
    region: 'lower',
    color: '#2ec4b6',
    primaryId: 'Tibia.r',
    match: name => /^Tibia\.[lr]$/.test(name),
    note: 'Medial weight-bearing lower leg bone.'
  },
  {
    id: 'fibula',
    label: 'Fibula (2)',
    division: 'Lower Limb — Calf',
    region: 'lower',
    color: '#e71d36',
    primaryId: 'Fibula.r',
    match: name => /^Fibula\.[lr]$/.test(name),
    note: 'Slender lateral lower leg bone stabilizing the ankle.'
  },
  {
    id: 'tarsals',
    label: 'Tarsals (14)',
    division: 'Lower Limb — Ankle',
    region: 'lower',
    color: '#7209b7',
    primaryId: 'Calcaneus.r',
    match: name => /^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone|Sesamoid bones of foot)\.[lr]$/.test(name),
    note: '7 ankle bones per foot (14 total); Calcaneus forms heel.'
  },
  {
    id: 'metatarsals',
    label: 'Metatarsals (10)',
    division: 'Lower Limb — Foot Arch',
    region: 'lower',
    color: '#4361ee',
    primaryId: 'First metatarsal bone.r',
    match: name => /metatarsal bone\.[lr]$/.test(name),
    note: '5 arch-forming foot bones per foot.'
  },
  {
    id: 'foot_phalanges',
    label: 'Foot Phalanges (28)',
    division: 'Lower Limb — Toes',
    region: 'lower',
    color: '#f72585',
    primaryId: 'Proximal phalanx of first finger of foot.r',
    match: name => /phalanx of .+ finger of foot\.[lr]$/.test(name),
    note: '14 toe phalanges per foot (formula 2-3-3-3-3).'
  }
];

export const REGION_COLOR_GROUPS = {
  skull: SKULL_COLOR_GROUPS,
  thorax: THORAX_SPINE_COLOR_GROUPS,
  upper: UPPER_LIMB_COLOR_GROUPS,
  lower: LOWER_LIMB_COLOR_GROUPS
};

export function getRegionColorMatch(partId) {
  if (!partId) return null;
  for (const [region, groups] of Object.entries(REGION_COLOR_GROUPS)) {
    for (const group of groups) {
      if (group.match(partId)) return { region, group };
    }
  }
  return null;
}

// Complete NCERT Class 11 bone & joint metadata resolver for any Z-Anatomy partId
export function getNcertInfo(partId) {
  if (!partId) return null;

  const skullGroup = getSkullGroupForPart(partId);
  if (skullGroup) {
    return {
      title: skullGroup.label.replace(/\s*\(\d+\)$/, ''),
      division: 'Axial (80 Bones)',
      group: skullGroup.division,
      count: skullGroup.label.match(/\((\d+)\)/)?.[1] || '1',
      joint: skullGroup.id === 'mandible'
        ? 'Synovial — TMJ (Hinge + Gliding); Teeth: Fibrous (Gomphosis)'
        : skullGroup.id === 'occipital'
          ? 'Synovial — Atlanto-occipital (Condyloid); Lambdoid Suture (Fibrous)'
          : skullGroup.id === 'hyoid'
            ? 'None — Suspended by muscles & ligaments'
            : skullGroup.id === 'ossicles'
              ? 'Synovial — Tiny ossicular joints'
              : 'Fibrous — Skull Sutures (Immovable)',
      note: skullGroup.note,
      color: skullGroup.color,
      region: 'skull',
      isSkull: true
    };
  }

  const regMatch = getRegionColorMatch(partId);
  const info = getNcertNonSkullInfo(partId);
  if (!info) return null;
  return regMatch ? { ...info, color: regMatch.group.color, region: regMatch.region } : info;
}

function getNcertNonSkullInfo(partId) {

  if (partId === 'Atlas (C1)') {
    return {
      title: 'Atlas (C1 Vertebra)', division: 'Axial (80 Bones)', group: 'Vertebral Column — Cervical (7)', count: '1st of 7',
      joint: 'Synovial — Condyloid (Skull "Yes") & Pivot (with Axis C2 "No")',
      note: 'HIGH-YIELD: Ring-shaped vertebra with no body; supports the dicondylic skull directly.'
    };
  }
  if (partId === 'Axis (C2)') {
    return {
      title: 'Axis (C2 Vertebra)', division: 'Axial (80 Bones)', group: 'Vertebral Column — Cervical (7)', count: '2nd of 7',
      joint: 'Synovial — PIVOT JOINT (Atlas–Axis)',
      note: 'HIGH-YIELD: Classic NCERT textbook example of a Pivot Joint via its peg-like odontoid process (dens).'
    };
  }
  if (/^Vertebra C[3-7]$/.test(partId)) {
    return {
      title: `${partId} (Cervical Vertebra)`, division: 'Axial (80 Bones)', group: 'Vertebral Column — Cervical (7)', count: '7 cervical total',
      joint: 'Cartilaginous — Intervertebral Discs (Slightly Movable)',
      note: 'NCERT FACT: Number of cervical vertebrae is 7 in almost ALL mammals including humans!'
    };
  }
  if (/^Vertebra T\d+$/.test(partId)) {
    return {
      title: `${partId} (Thoracic Vertebra)`, division: 'Axial (80 Bones)', group: 'Vertebral Column — Thoracic (12)', count: '12 thoracic total',
      joint: 'Cartilaginous (IV discs) & Synovial (Costovertebral w/ ribs)',
      note: 'Articulates dorsally with the 12 pairs of bicephalic ribs forming the thoracic ribcage.'
    };
  }
  if (/^Vertebra L[1-5]$/.test(partId)) {
    return {
      title: `${partId} (Lumbar Vertebra)`, division: 'Axial (80 Bones)', group: 'Vertebral Column — Lumbar (5)', count: '5 lumbar total',
      joint: 'Cartilaginous — Intervertebral Discs (Slightly Movable)',
      note: 'Largest and strongest vertebrae bearing upper body weight. Adult formula: C7 T12 L5 S(1) C(1) = 26.'
    };
  }
  if (partId === 'Sacrum') {
    return {
      title: 'Sacrum (5 Fused)', division: 'Axial (80 Bones)', group: 'Vertebral Column (26 units)', count: '1 fused unit',
      joint: 'Sacroiliac Joint (with pelvic coxal bones)',
      note: 'Triangular wedge formed by fusion of 5 sacral vertebrae; transmits trunk weight into pelvis.'
    };
  }
  if (partId === 'Coccyx') {
    return {
      title: 'Coccyx (Tailbone — 4 Fused)', division: 'Axial (80 Bones)', group: 'Vertebral Column (26 units)', count: '1 fused unit',
      joint: 'Sacrococcygeal Joint',
      note: 'Vestigial tailbone formed by fusion of 4 coccygeal vertebrae.'
    };
  }
  if (/^(Manubrium|Body of sternum|Xiphoid process)/.test(partId)) {
    return {
      title: `Sternum — ${partId}`, division: 'Axial (80 Bones)', group: 'Thoracic Cage (25)', count: '1 flat bone total',
      joint: 'Cartilaginous — Sternocostal (True ribs 1–7); Synovial — Sternoclavicular',
      note: 'Flat dagger-shaped bone on the ventral midline of thorax protecting heart and great vessels.'
    };
  }
  if (/(First|Second|Third|Fourth|Fifth|Sixth|Seventh) rib/i.test(partId)) {
    return {
      title: `${partId} (True Rib)`, division: 'Axial (80 Bones)', group: 'Ribs — True / Vertebrosternal (1–7)', count: '14 bones (7 pairs)',
      joint: 'Dorsal: Thoracic vertebrae (bicephalic); Ventral: Sternum via hyaline cartilage',
      note: 'HIGH-YIELD: First 7 pairs are TRUE (vertebrosternal) bicephalic ribs attached directly to sternum.'
    };
  }
  if (/(Eighth|Ninth|Tenth) rib/i.test(partId)) {
    return {
      title: `${partId} (False Rib)`, division: 'Axial (80 Bones)', group: 'Ribs — False / Vertebrochondral (8–10)', count: '6 bones (3 pairs)',
      joint: 'Join the 7th rib ventrally via hyaline cartilage',
      note: 'HIGH-YIELD: 8th, 9th & 10th pairs are FALSE (vertebrochondral) ribs — do NOT reach sternum directly.'
    };
  }
  if (/(Eleventh|Twelfth) rib/i.test(partId)) {
    return {
      title: `${partId} (Floating Rib)`, division: 'Axial (80 Bones)', group: 'Ribs — Floating (11–12)', count: '4 bones (2 pairs)',
      joint: 'Dorsal only (T11–T12); free ventrally',
      note: 'HIGH-YIELD: 11th & 12th pairs are FLOATING ribs — not connected ventrally; protect kidneys.'
    };
  }
  if (/^Clavicle\./.test(partId)) {
    return {
      title: 'Clavicle (Collar Bone)', division: 'Appendicular (126 Bones)', group: 'Pectoral Girdle (4)', count: '2 (1 each half)',
      joint: 'Sternoclavicular & Acromioclavicular (Gliding)',
      note: 'Long slender S-shaped bone with two curvatures. Each half of pectoral girdle = 1 Clavicle + 1 Scapula.'
    };
  }
  if (/^Scapula\./.test(partId)) {
    return {
      title: 'Scapula (Shoulder Blade)', division: 'Appendicular (126 Bones)', group: 'Pectoral Girdle (4)', count: '2 (1 each half)',
      joint: 'Synovial — Ball & Socket Shoulder (Glenoid cavity + Humerus head)',
      note: 'HIGH-YIELD: Large triangular flat bone between 2nd & 7th ribs. Dorsal spine projects as Acromion; below it is the Glenoid cavity.'
    };
  }
  if (/^Humerus\./.test(partId)) {
    return {
      title: 'Humerus (Upper Arm Bone)', division: 'Appendicular (126 Bones)', group: 'Upper Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Shoulder: Ball & Socket; Elbow: Hinge Joint',
      note: 'Head fits into glenoid cavity of scapula; distal trochlea forms elbow hinge with ulna.'
    };
  }
  if (/^Radius\./.test(partId)) {
    return {
      title: 'Radius (Thumb-side Forearm)', division: 'Appendicular (126 Bones)', group: 'Upper Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Elbow (Hinge), Radioulnar (Pivot), Wrist (Condyloid)',
      note: 'Lateral forearm bone rotating around ulna during pronation & supination.'
    };
  }
  if (/^Ulna\./.test(partId)) {
    return {
      title: 'Ulna (Medial Forearm)', division: 'Appendicular (126 Bones)', group: 'Upper Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Elbow: Hinge Joint (Olecranon & Trochlear notch)',
      note: 'Medial forearm bone forming the bony point of the elbow.'
    };
  }
  if (/(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate)/.test(partId)) {
    const isTrap = /Trapezium/.test(partId);
    return {
      title: `${partId.replace(/\.[lr]$/, '')} (Carpal)`, division: 'Appendicular (126 Bones)', group: 'Upper Limb — Wrist Carpals (8 each / 16 total)', count: '16 total',
      joint: isTrap ? 'Synovial — GLIDING (intercarpal) & SADDLE (Thumb CMC1!)' : 'Synovial — GLIDING JOINT (between carpals)',
      note: isTrap
        ? 'SUPER HIGH-YIELD: Trapezium + 1st Metacarpal of thumb = textbook NCERT SADDLE JOINT!'
        : 'HIGH-YIELD: Intercarpal articulations are textbook NCERT examples of GLIDING JOINTS.'
    };
  }
  if (/metacarpal bone/i.test(partId)) {
    const isFirst = /First metacarpal/.test(partId);
    return {
      title: `${partId.replace(/\.[lr]$/, '')} (Palm)`, division: 'Appendicular (126 Bones)', group: 'Upper Limb — Metacarpals (5 each / 10 total)', count: '10 total',
      joint: isFirst ? 'Synovial — SADDLE JOINT (with Trapezium carpal!)' : 'Synovial — Condyloid (MCP knuckles)',
      note: isFirst
        ? 'SUPER HIGH-YIELD: 1st Metacarpal + Carpal (Trapezium) forms the SADDLE JOINT enabling opposable thumb!'
        : 'Each palm has 5 slender metacarpal bones.'
    };
  }
  if (/phalanx.*hand/i.test(partId)) {
    return {
      title: 'Phalanx (Finger Digit)', division: 'Appendicular (126 Bones)', group: 'Upper Limb — Phalanges (14 each / 28 total)', count: '28 hand phalanges',
      joint: 'Synovial — HINGE (Interphalangeal)',
      note: 'Thumb has 2 phalanges; each of the other 4 fingers has 3 (formula 2-3-3-3-3).'
    };
  }
  if (/^Hip bone\./.test(partId)) {
    return {
      title: 'Coxal / Hip Bone (Ilium + Ischium + Pubis)', division: 'Appendicular (126 Bones)', group: 'Pelvic Girdle (2)', count: '2 coxal bones',
      joint: 'Hip: Ball & Socket (Acetabulum + Femur); Ventral: Pubic Symphysis (Cartilaginous)',
      note: 'SUPER HIGH-YIELD: Formed by fusion of ILIUM, ISCHIUM & PUBIS at the ACETABULUM cavity. Two halves meet ventrally at PUBIC SYMPHYSIS (fibrous cartilage)!'
    };
  }
  if (/^Femur\./.test(partId)) {
    return {
      title: 'Femur (Thigh Bone)', division: 'Appendicular (126 Bones)', group: 'Lower Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Hip: Ball & Socket (Acetabulum); Knee: Hinge Joint',
      note: 'HIGH-YIELD: LONGEST and strongest bone in the human body!'
    };
  }
  if (/^Patella\./.test(partId)) {
    return {
      title: 'Patella (Knee Cap)', division: 'Appendicular (126 Bones)', group: 'Lower Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Patellofemoral (Knee ventral sesamoid)',
      note: 'HIGH-YIELD: Cup-shaped SESAMOID bone covering the knee ventrally.'
    };
  }
  if (/^Tibia\./.test(partId)) {
    return {
      title: 'Tibia (Shin Bone)', division: 'Appendicular (126 Bones)', group: 'Lower Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Knee: Hinge Joint; Ankle: Hinge Joint',
      note: 'Larger medial weight-bearing bone of the lower leg.'
    };
  }
  if (/^Fibula\./.test(partId)) {
    return {
      title: 'Fibula (Lateral Leg Bone)', division: 'Appendicular (126 Bones)', group: 'Lower Limb (30 each / 60 total)', count: '2 (paired)',
      joint: 'Ankle mortise stabilizer; distal syndesmosis',
      note: 'Slender lateral calf bone; forms the outer ankle bump (lateral malleolus).'
    };
  }
  if (/(Talus|Calcaneus|Navicular|Cuboid|cuneiform)/i.test(partId)) {
    return {
      title: `${partId.replace(/\.[lr]$/, '')} (Tarsal)`, division: 'Appendicular (126 Bones)', group: 'Lower Limb — Ankle Tarsals (7 each / 14 total)', count: '14 total',
      joint: 'Ankle: Hinge (Talus); Intertarsal: GLIDING JOINT',
      note: 'HIGH-YIELD: 7 tarsals per foot (14 total) vs 8 carpals per hand (16 total). Calcaneus = heel bone.'
    };
  }
  if (/metatarsal bone/i.test(partId)) {
    return {
      title: `${partId.replace(/\.[lr]$/, '')} (Foot)`, division: 'Appendicular (126 Bones)', group: 'Lower Limb — Metatarsals (5 each / 10 total)', count: '10 total',
      joint: 'Tarsometatarsal & MTP joints',
      note: 'Each foot has 5 arch-forming metatarsal bones.'
    };
  }
  if (/phalanx.*foot/i.test(partId)) {
    return {
      title: 'Phalanx (Toe Digit)', division: 'Appendicular (126 Bones)', group: 'Lower Limb — Phalanges (14 each / 28 total)', count: '28 foot phalanges',
      joint: 'Synovial — HINGE (Interphalangeal)',
      note: 'Per hindlimb = 1 Femur + 1 Patella + 1 Tibia + 1 Fibula + 7 Tarsals + 5 Metatarsals + 14 Phalanges = 30 bones!'
    };
  }
  return null;
}

export const NCERT_QUICK_LIST = [
  { label: 'Skull (Color-Coded 29)', id: 'Frontal bone', action: 'skull' },
  { label: 'Atlas C1 (Pivot/Nod)', id: 'Atlas (C1)' },
  { label: 'Axis C2 (Pivot Dens)', id: 'Axis (C2)' },
  { label: 'Sternum (Manubrium)', id: 'Manubrium of sternum' },
  { label: 'True Rib (1st–7th)', id: 'Fifth rib.r' },
  { label: 'Floating Rib (11th–12th)', id: 'Twelfth rib.r' },
  { label: 'Clavicle (Collar Bone)', id: 'Clavicle.r' },
  { label: 'Scapula (Glenoid)', id: 'Scapula.r' },
  { label: 'Humerus (Upper Arm)', id: 'Humerus.r' },
  { label: 'Radius (Thumb Side)', id: 'Radius.r' },
  { label: 'Ulna (Elbow)', id: 'Ulna.r' },
  { label: 'Trapezium (Thumb Saddle)', id: 'Trapezium bone.r' },
  { label: 'Coxal / Hip Bone', id: 'Hip bone.r' },
  { label: 'Sacrum (5 Fused)', id: 'Sacrum' },
  { label: 'Femur (Longest Bone)', id: 'Femur.r' },
  { label: 'Patella (Knee Cap)', id: 'Patella.r' },
  { label: 'Tibia (Shin Bone)', id: 'Tibia.r' },
  { label: 'Calcaneus (Heel)', id: 'Calcaneus.r' }
];

export const EXPLODE_REGIONS = [
  { id: 'skull', label: 'Skull', colorRegion: 'skull' },
  { id: 'ribs', label: 'Ribs', colorRegion: 'thorax' },
  { id: 'spine', label: 'Vertebral Column', colorRegion: 'thorax' },
  { id: 'upper', label: 'Upper Limb', colorRegion: 'upper' },
  { id: 'lower', label: 'Lower Limb', colorRegion: 'lower' }
];

export function isRibPart(partId) {
  if (!partId) return false;
  return /^(Manubrium of sternum|Body of sternum|Xiphoid process)$/.test(partId)
    || /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib\.[lr]$/.test(partId)
    || /^Costal cartilage of .+ rib\.[lr]$/.test(partId);
}

export function isSpinePart(partId) {
  if (!partId) return false;
  return /^(Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Sacrum|Coccyx)$/.test(partId);
}

export function getSpineOrderIndex(partId) {
  if (partId === 'Atlas (C1)') return 0;
  if (partId === 'Axis (C2)') return 1;
  const c = /^Vertebra C(\d+)$/.exec(partId);
  if (c) return Number(c[1]) - 1;
  const t = /^Vertebra T(\d+)$/.exec(partId);
  if (t) return 6 + Number(t[1]);
  const l = /^Vertebra L(\d+)$/.exec(partId);
  if (l) return 18 + Number(l[1]);
  if (partId === 'Sacrum') return 24;
  if (partId === 'Coccyx') return 25;
  return -1;
}

export function getExplodeRegionForPart(partId) {
  if (!partId) return null;
  if (isSkullPart(partId)) return 'skull';
  if (isRibPart(partId)) return 'ribs';
  if (isSpinePart(partId)) return 'spine';
  const match = getRegionColorMatch(partId);
  if (match?.region === 'upper') return 'upper';
  if (match?.region === 'lower') return 'lower';
  return null;
}

