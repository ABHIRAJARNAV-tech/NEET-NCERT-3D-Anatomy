// Multi-Bone Selection & Persistent Custom Bone Grouping
import { getMeshRegistry, ownMeshesOf } from './loadModel.js';
import { highlightMesh, clearHighlight, clearGhost, setPartVisibility } from './visibility.js';
import { setCustomGroupColorOverrides, focusParts } from './skullColors.js';
import { state, getPartState, setPartState, batchPartStates, notify } from '../state/store.js';

const STORAGE_KEY = 'ncert-3d-bone-groups-v1';

export const GROUP_COLORS = [
  '#0ea5e9', '#ef4444', '#10b981', '#f59e0b',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'
];

let multiSelectMode = false;
const multiSelected = new Set();
let groups = loadGroupsFromStorage();
const listeners = new Set();

function loadGroupsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(g => g && typeof g.id === 'string' && Array.isArray(g.parts));
  } catch {
    return [];
  }
}

function persistGroups() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Storage quota or restricted context
  }
}

function emit() {
  listeners.forEach(cb => cb());
}

export function subscribeBoneGroups(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isMultiSelectMode() {
  return multiSelectMode;
}

export function setMultiSelectMode(on, viewer) {
  multiSelectMode = !!on;
  if (multiSelectMode) {
    clearGhost();
    viewer?.render();
  }
  emit();
}

export function getMultiSelected() {
  return Array.from(multiSelected);
}

export function setMultiSelectedParts(partIds, viewer) {
  multiSelected.forEach(id => clearHighlight(id));
  multiSelected.clear();
  (partIds || []).forEach(id => {
    if (getMeshRegistry().has(id)) {
      multiSelected.add(id);
      highlightMesh(id, 0x0ea5e9, 0.65);
    }
  });
  viewer?.render();
  emit();
}

export function toggleMultiSelectedPart(partId, viewer) {
  if (!partId || !getMeshRegistry().has(partId)) return;
  clearGhost();
  if (multiSelected.has(partId)) {
    multiSelected.delete(partId);
    clearHighlight(partId);
  } else {
    multiSelected.add(partId);
    highlightMesh(partId, 0x0ea5e9, 0.65);
  }
  viewer?.render();
  emit();
}

export function clearMultiSelection(viewer) {
  multiSelected.forEach(id => clearHighlight(id));
  multiSelected.clear();
  viewer?.render();
  emit();
}

export function getBoneGroups() {
  return groups.map(g => ({ ...g, parts: [...g.parts] }));
}

export function setBoneGroups(nextGroups, viewer) {
  groups = (nextGroups || []).map(g => ({
    id: g.id,
    name: g.name,
    color: g.color || GROUP_COLORS[0],
    parts: [...g.parts],
    visible: g.visible !== false,
    colorized: !!g.colorized
  }));
  persistGroups();
  syncGroupColorsToViewer(viewer);
  emit();
}

export function syncGroupColorsToViewer(viewer) {
  const colorMap = new Map();
  groups.forEach(g => {
    if (!g.colorized) return;
    g.parts.forEach(partId => colorMap.set(partId, g.color));
  });
  setCustomGroupColorOverrides(colorMap, viewer);
}

export function createBoneGroup(name, color, viewer) {
  const parts = getMultiSelected();
  if (parts.length === 0) return null;
  const cleanName = (name || '').trim() || `Group ${groups.length + 1}`;
  const group = {
    id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    color: color || GROUP_COLORS[groups.length % GROUP_COLORS.length],
    parts,
    visible: true,
    colorized: true
  };
  groups.push(group);
  persistGroups();
  clearMultiSelection(viewer);
  syncGroupColorsToViewer(viewer);
  emit();
  return group;
}

export function deleteBoneGroup(groupId, viewer) {
  const before = groups.length;
  groups = groups.filter(g => g.id !== groupId);
  if (groups.length === before) return false;
  persistGroups();
  syncGroupColorsToViewer(viewer);
  emit();
  return true;
}

export function renameBoneGroup(groupId, newName) {
  const g = groups.find(item => item.id === groupId);
  if (!g) return false;
  const clean = (newName || '').trim();
  if (!clean) return false;
  g.name = clean;
  persistGroups();
  emit();
  return true;
}

export function toggleBoneGroupColor(groupId, viewer) {
  const g = groups.find(item => item.id === groupId);
  if (!g) return;
  g.colorized = !g.colorized;
  persistGroups();
  syncGroupColorsToViewer(viewer);
  emit();
}

export function setBoneGroupColor(groupId, color, viewer) {
  const g = groups.find(item => item.id === groupId);
  if (!g) return;
  g.color = color;
  g.colorized = true;
  persistGroups();
  syncGroupColorsToViewer(viewer);
  emit();
}

export function selectBoneGroup(groupId, viewer, focus = true) {
  const g = groups.find(item => item.id === groupId);
  if (!g) return;
  setMultiSelectedParts(g.parts, viewer);
  if (focus && viewer) {
    focusParts(g.parts, viewer);
  }
}

export function isolatePartsList(partIds, viewer) {
  const keep = new Set(partIds);
  clearGhost();
  batchPartStates(() => {
    getMeshRegistry().forEach((_, id) => {
      const visible = keep.has(id);
      setPartVisibility(id, visible);
      if (visible) {
        const ps = getPartState(id);
        if (ps.opacity < 1) setPartState(id, { opacity: 1 });
      }
    });
  });
  state.isolatedPart = null;
  notify('partStates', state.partStates);
  if (viewer && partIds.length) {
    focusParts(partIds, viewer);
  }
}

export function hidePartsList(partIds) {
  batchPartStates(() => {
    partIds.forEach(id => {
      if (getMeshRegistry().has(id)) {
        setPartVisibility(id, false);
      }
    });
  });
  notify('partStates', state.partStates);
}

export function toggleBoneGroupVisibility(groupId, viewer) {
  const g = groups.find(item => item.id === groupId);
  if (!g) return;
  const anyVisible = g.parts.some(id => ownMeshesOf(id).some(m => m.visible));
  const nextVisible = !anyVisible;
  g.visible = nextVisible;
  batchPartStates(() => {
    g.parts.forEach(id => {
      if (getMeshRegistry().has(id)) setPartVisibility(id, nextVisible);
    });
  });
  persistGroups();
  notify('partStates', state.partStates);
  viewer?.render();
  emit();
}
