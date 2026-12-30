import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import { isNeetRelevantPart, getNeetChapterInfo } from '../src/data/neetOnly.js';
import { getRegionColorMatch, getNcertInfo } from '../src/data/ncert.js';
import { NEET_MOVEMENTS, searchMovements } from '../src/data/neetMovements.js';
import {
  registerHistoryAdapter,
  recordAction,
  undo,
  redo,
  clearHistory,
  getHistoryState
} from '../src/state/history.js';

describe('strict NCERT/NEET syllabus filtering', () => {
  it('keeps iconic NCERT Class 11 & 12 parts across all 7 systems', () => {
    expect(isNeetRelevantPart('skeletal', 'Atlas (C1)')).toBe(true);
    expect(isNeetRelevantPart('skeletal', 'Femur.r')).toBe(true);
    expect(isNeetRelevantPart('skeletal', 'Twelfth rib.l')).toBe(true);
    expect(isNeetRelevantPart('joints', 'Pubic symphysis')).toBe(true);
    expect(isNeetRelevantPart('joints', 'Anterior cruciate ligament.r')).toBe(true);
    expect(isNeetRelevantPart('muscular', 'Diaphragm')).toBe(true);
    expect(isNeetRelevantPart('muscular', 'Long head of biceps brachii.r')).toBe(true);
    expect(isNeetRelevantPart('cardiovascular', 'Right ventricle')).toBe(true);
    expect(isNeetRelevantPart('cardiovascular', 'Hepatic portal vein')).toBe(true);
    expect(isNeetRelevantPart('lymphatic', 'Spleen')).toBe(true);
    expect(isNeetRelevantPart('lymphatic', 'Left lobe of thymus')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Hypothalamus')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Superior frontal gyrus.r')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Precentral gyrus.l')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'White matter of telencephalon.r')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Amygdaloid body.l')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Fornix.r')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Lingula of cerebellum')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Tonsil of cerebellum.r')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Anterior quadrangular lobule.l')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Superior colliculus.r')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Third ventricle')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Fourth ventricle')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Retina.r')).toBe(true);
    expect(isNeetRelevantPart('nervous', 'Cochlea.l')).toBe(true);
    expect(isNeetRelevantPart('visceral', 'Liver')).toBe(true);
    expect(isNeetRelevantPart('visceral', 'Kidney.r')).toBe(true);
    expect(isNeetRelevantPart('visceral', 'Pancreas')).toBe(true);
    expect(isNeetRelevantPart('visceral', 'Testis.r')).toBe(true);
  });

  it('excludes obscure non-NCERT sub-parts', () => {
    expect(isNeetRelevantPart('skeletal', 'Anterior cells of ethmoid bone.l')).toBe(false);
    expect(isNeetRelevantPart('skeletal', 'Sesamoid bones of foot.r')).toBe(false);
    expect(isNeetRelevantPart('muscular', 'Deltoid fascia.l')).toBe(false);
    expect(isNeetRelevantPart('visceral', 'Lateral segmental bronchus of right lung (BIV)')).toBe(false);
    expect(isNeetRelevantPart('visceral', 'Anterior lateral segment of liver (VI)')).toBe(false);
  });

  it('provides chapter cards for bones and non-skeletal organs', () => {
    expect(getNcertInfo('Femur.r')?.color).toMatch(/^#/);
    expect(getRegionColorMatch('Twelfth rib.r')?.region).toBe('thorax');
    expect(getNeetChapterInfo('Spleen', 'lymphatic')?.division).toContain('Class 12');
    expect(getNeetChapterInfo('Hypothalamus', 'nervous')?.note).toContain('pituitary');
    expect(getNeetChapterInfo('Superior frontal gyrus.r', 'nervous')?.group).toContain('Cerebrum');
    expect(getNeetChapterInfo('Tonsil of cerebellum.r', 'nervous')?.group).toContain('Cerebellum');
    expect(getNeetChapterInfo('Hepatic portal vein', 'cardiovascular')?.note).toContain('liver');
  });

  it('ships pruned systems.json strictly matching the allowlist', () => {
    const sys = JSON.parse(fs.readFileSync('public/data/systems.json', 'utf8'));
    let total = 0;
    for (const [sysId, names] of Object.entries(sys)) {
      total += names.length;
      for (const n of names) {
        expect(isNeetRelevantPart(sysId, n)).toBe(true);
      }
    }
    expect(total).toBeGreaterThan(600);
    expect(total).toBeLessThan(900);
  });
});

describe('curated NCERT movements & history', () => {
  let value = 0;
  beforeEach(() => {
    value = 0;
    clearHistory();
    registerHistoryAdapter({ capture: () => ({ value }), apply: s => { value = s.value; } });
  });

  it('contains curated Yes/No, reflex, breathing, walk, and run movements', () => {
    expect(NEET_MOVEMENTS.length).toBe(24);
    expect(searchMovements('yes', 'head').length).toBeGreaterThanOrEqual(1);
    expect(searchMovements('no', 'head').length).toBeGreaterThanOrEqual(1);
    expect(searchMovements('knee-jerk', 'reflex').length).toBeGreaterThanOrEqual(2);
    expect(searchMovements('', 'reflex').length).toBeGreaterThanOrEqual(8);
  });

  it('handles undo/redo cleanly', () => {
    recordAction('A');
    value = 1;
    expect(getHistoryState().canUndo).toBe(true);
    undo();
    expect(value).toBe(0);
    redo();
    expect(value).toBe(1);
  });

  it('gives paired bilateral bones the exact same colour', () => {
    expect(getRegionColorMatch('Parietal bone.l')?.group.color).toBe(getRegionColorMatch('Parietal bone.r')?.group.color);
    expect(getRegionColorMatch('Temporal bone.l')?.group.color).toBe(getRegionColorMatch('Temporal bone.r')?.group.color);
    expect(getRegionColorMatch('Femur.l')?.group.color).toBe(getRegionColorMatch('Femur.r')?.group.color);
    expect(getRegionColorMatch('Humerus.l')?.group.color).toBe(getRegionColorMatch('Humerus.r')?.group.color);
    expect(getRegionColorMatch('Clavicle.l')?.group.color).toBe(getRegionColorMatch('Clavicle.r')?.group.color);
  });
});

import { SKELETON_TREE, findSkeletonTreeNode, matchesSkeletonNode } from '../src/data/skeletonTree.js';

describe('NCERT Axial & Appendicular skeleton tree', () => {
  it('matches exact requested hierarchy and resolves real Z-Anatomy IDs', () => {
    expect(SKELETON_TREE.map(n => n.id)).toEqual(['axial', 'appendicular']);
    expect(findSkeletonTreeNode('cranium')?.ncertCount).toBe(8);
    expect(findSkeletonTreeNode('facial')?.ncertCount).toBe(14);
    expect(findSkeletonTreeNode('ear-ossicles')?.ncertCount).toBe(6);
    expect(findSkeletonTreeNode('hyoid')?.ncertCount).toBe(1);
    expect(findSkeletonTreeNode('ribs-sternum')?.ncertCount).toBe(25);
    expect(findSkeletonTreeNode('vertebral-column')?.ncertCount).toBe(26);
    expect(findSkeletonTreeNode('pectoral')?.ncertCount).toBe(4);
    expect(findSkeletonTreeNode('pelvis')?.ncertCount).toBe(2);
    expect(findSkeletonTreeNode('forelimb')?.ncertCount).toBe(60);
    expect(findSkeletonTreeNode('hindlimb')?.ncertCount).toBe(60);

    expect(matchesSkeletonNode('head', 'Frontal bone')).toBe(true);
    expect(matchesSkeletonNode('head', 'Stapes.r')).toBe(true);
    expect(matchesSkeletonNode('head', 'Hyoid bone')).toBe(true);
    expect(matchesSkeletonNode('skull', 'Hyoid bone')).toBe(false);
    expect(matchesSkeletonNode('cranium', 'Occipital bone')).toBe(true);
    expect(matchesSkeletonNode('facial', 'Mandible')).toBe(true);
    expect(matchesSkeletonNode('vertebral-column', 'Atlas (C1)')).toBe(true);
    expect(matchesSkeletonNode('vertebral-column', 'Axis (C2)')).toBe(true);
    expect(matchesSkeletonNode('ribs-sternum', 'Twelfth rib.r')).toBe(true);
    expect(matchesSkeletonNode('girdle', 'Clavicle.l')).toBe(true);
    expect(matchesSkeletonNode('pelvis', 'Hip bone.r')).toBe(true);
    expect(matchesSkeletonNode('forelimb', 'Humerus.r')).toBe(true);
    expect(matchesSkeletonNode('hindlimb', 'Femur.l')).toBe(true);
  });
});

import { EXPLODE_REGIONS, getExplodeRegionForPart, getSpineOrderIndex } from '../src/data/ncert.js';

describe('region-specific bone separation helpers', () => {
  it('maps skull, ribs, spine, upper limb, and lower limb bones to distinct explode regions', () => {
    expect(EXPLODE_REGIONS.map(r => r.id)).toEqual(['skull', 'ribs', 'spine', 'upper', 'lower']);
    expect(getExplodeRegionForPart('Frontal bone')).toBe('skull');
    expect(getExplodeRegionForPart('Mandible')).toBe('skull');
    expect(getExplodeRegionForPart('Fifth rib.r')).toBe('ribs');
    expect(getExplodeRegionForPart('Body of sternum')).toBe('ribs');
    expect(getExplodeRegionForPart('Costal cartilage of fifth rib.l')).toBe('ribs');
    expect(getExplodeRegionForPart('Atlas (C1)')).toBe('spine');
    expect(getExplodeRegionForPart('Axis (C2)')).toBe('spine');
    expect(getExplodeRegionForPart('Vertebra T6')).toBe('spine');
    expect(getExplodeRegionForPart('Sacrum')).toBe('spine');
    expect(getExplodeRegionForPart('Humerus.r')).toBe('upper');
    expect(getExplodeRegionForPart('Clavicle.l')).toBe('upper');
    expect(getExplodeRegionForPart('Femur.r')).toBe('lower');
    expect(getExplodeRegionForPart('Patella.l')).toBe('lower');
  });

  it('orders vertebrae monotonically from Atlas (C1) to Coccyx', () => {
    expect(getSpineOrderIndex('Atlas (C1)')).toBe(0);
    expect(getSpineOrderIndex('Axis (C2)')).toBe(1);
    expect(getSpineOrderIndex('Vertebra C7')).toBe(6);
    expect(getSpineOrderIndex('Vertebra T1')).toBe(7);
    expect(getSpineOrderIndex('Vertebra T12')).toBe(18);
    expect(getSpineOrderIndex('Vertebra L1')).toBe(19);
    expect(getSpineOrderIndex('Vertebra L5')).toBe(23);
    expect(getSpineOrderIndex('Sacrum')).toBe(24);
    expect(getSpineOrderIndex('Coccyx')).toBe(25);
  });
});

