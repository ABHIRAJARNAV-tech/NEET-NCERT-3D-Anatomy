// Curated NEET / NCERT Starting Views
export const PRESETS = [
  {
    id: 'skeleton-206',
    label: { en: 'Skeleton (206)', it: 'Skeleton (206)' },
    hash: 'sys=skeletal&cam=0,0.86,2.6,0,0.86,0'
  },
  {
    id: 'joints-bones',
    label: { en: 'Joints & Bones', it: 'Joints & Bones' },
    hash: 'sys=skeletal,joints&cam=0,0.86,2.6,0,0.86,0'
  },
  {
    id: 'heart-vessels',
    label: { en: 'Heart & Vessels', it: 'Heart & Vessels' },
    hash: 'sys=cardiovascular&cam=0,1.28,0.85,0,1.28,0'
  },
  {
    id: 'brain-eye-ear',
    label: { en: 'Brain, Eye & Ear', it: 'Brain, Eye & Ear' },
    hash: 'sys=nervous&cam=0,1.56,0.6,0,1.56,0'
  },
  {
    id: 'visceral-organs',
    label: { en: 'Organs (NCERT)', it: 'Organs (NCERT)' },
    hash: 'sys=visceral&cam=0,1.12,1.15,0,1.12,0'
  }
];

export function applyPreset(preset) {
  window.location.hash = preset.hash;
  window.location.reload();
}
