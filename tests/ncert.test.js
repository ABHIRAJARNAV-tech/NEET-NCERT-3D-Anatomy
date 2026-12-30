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
    expect(total).toBeGreaterThan(400);
    expect(total).toBeLessThan(700);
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
});
