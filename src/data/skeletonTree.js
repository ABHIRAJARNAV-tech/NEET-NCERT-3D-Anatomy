// Exact NCERT Class 11 Skeletal System Hierarchy:
// Axial (80)
//   ├── Head (29)
//   │     ├── Skull (22)
//   │     │     ├── Cranium (8)
//   │     │     └── Facial (14)
//   │     ├── Ear Ossicles (6)
//   │     └── Hyoid (1)
//   ├── Ribs & Sternum (25)
//   └── Vertebral Column (26)
// Appendicular (126)
//   ├── Girdle (6)
//   │     ├── Pectoral (4)
//   │     └── Pelvis (2)
//   └── Limb (120)
//         ├── Forelimb (60)
//         └── Hindlimb (60)

const isCranium = n => /^(Frontal bone|Parietal bone\.[lr]|Temporal bone\.[lr]|Occipital bone|Sphenoid bone|Ethmoid bone)$/.test(n);
const isFacial = n => /^(Maxilla|Zygomatic bone|Nasal bone|Lacrimal bone|Palatine bone|Inferior nasal concha bone)\.[lr]$/.test(n) || /^(Vomer|Mandible)$/.test(n);
const isTeeth = n => /^(Upper|Lower) (medial incisor|lateral incisor|canine|first premolar|second premolar|first molar tooth|second molar tooth)\.[lr]$/.test(n);
const isEarOssicle = n => /^(Malleus|Incus|Stapes)\.[lr]$/.test(n);
const isHyoid = n => n === 'Hyoid bone';
const isRibsSternum = n => /^(Manubrium of sternum|Body of sternum|Xiphoid process)$/.test(n) || / rib\.[lr]$/.test(n);
const isVertebral = n => /^(Atlas \(C1\)|Axis \(C2\)|Vertebra (C[3-7]|T\d+|L[1-5])|Sacrum|Coccyx)$/.test(n);
const isPectoral = n => /^(Clavicle|Scapula)\.[lr]$/.test(n);
const isPelvis = n => /^Hip bone\.[lr]$/.test(n);
const isForelimb = n => /^(Humerus|Radius|Ulna)\.[lr]$/.test(n) ||
  /^(Scaphoid|Lunate|Triquetrum|Pisiform|Trapezium|Trapezoid|Capitate|Hamate) bone\.[lr]$/.test(n) ||
  /metacarpal bone\.[lr]$/.test(n) ||
  /phalanx of .+ finger of hand\.[lr]$/.test(n);
const isHindlimb = n => /^(Femur|Patella|Tibia|Fibula)\.[lr]$/.test(n) ||
  /^(Talus|Calcaneus|Navicular bone|Cuboid bone|Medial cuneiform bone|Intermediate cuneiform bone|Lateral cuneiform bone)\.[lr]$/.test(n) ||
  /metatarsal bone\.[lr]$/.test(n) ||
  /phalanx of .+ finger of foot\.[lr]$/.test(n);

export const SKELETON_TREE = [
  {
    id: 'axial',
    label: 'Axial Skeleton',
    ncertCount: 80,
    color: '#0369a1',
    children: [
      {
        id: 'head',
        label: 'Head',
        ncertCount: 29,
        children: [
          {
            id: 'skull',
            label: 'Skull',
            ncertCount: 22,
            children: [
              { id: 'cranium', label: 'Cranium', ncertCount: 8, match: isCranium },
              { id: 'facial', label: 'Facial', ncertCount: 14, match: n => isFacial(n) || isTeeth(n) }
            ]
          },
          { id: 'ear-ossicles', label: 'Ear Ossicles', ncertCount: 6, match: isEarOssicle },
          { id: 'hyoid', label: 'Hyoid', ncertCount: 1, match: isHyoid }
        ]
      },
      { id: 'ribs-sternum', label: 'Ribs & Sternum', ncertCount: 25, match: isRibsSternum },
      { id: 'vertebral-column', label: 'Vertebral Column', ncertCount: 26, match: isVertebral }
    ]
  },
  {
    id: 'appendicular',
    label: 'Appendicular Skeleton',
    ncertCount: 126,
    color: '#0f766e',
    children: [
      {
        id: 'girdle',
        label: 'Girdle',
        ncertCount: 6,
        children: [
          { id: 'pectoral', label: 'Pectoral', ncertCount: 4, match: isPectoral },
          { id: 'pelvis', label: 'Pelvis', ncertCount: 2, match: isPelvis }
        ]
      },
      {
        id: 'limb',
        label: 'Limb',
        ncertCount: 120,
        children: [
          { id: 'forelimb', label: 'Forelimb', ncertCount: 60, match: isForelimb },
          { id: 'hindlimb', label: 'Hindlimb', ncertCount: 60, match: isHindlimb }
        ]
      }
    ]
  }
];

export function collectNodePartIds(node, allSkeletalParts) {
  if (node.match) {
    return allSkeletalParts.filter(id => node.match(id));
  }
  const set = new Set();
  if (node.children) {
    node.children.forEach(ch => {
      collectNodePartIds(ch, allSkeletalParts).forEach(id => set.add(id));
    });
  }
  return Array.from(set);
}

export function findSkeletonTreeNode(nodeId, nodes = SKELETON_TREE) {
  for (const n of nodes) {
    if (n.id === nodeId) return n;
    if (n.children) {
      const hit = findSkeletonTreeNode(nodeId, n.children);
      if (hit) return hit;
    }
  }
  return null;
}

export function matchesSkeletonNode(nodeId, partId) {
  const node = findSkeletonTreeNode(nodeId);
  if (!node) return false;
  if (node.match) return node.match(partId);
  if (node.children) return node.children.some(ch => matchesSkeletonNode(ch.id, partId));
  return false;
}
